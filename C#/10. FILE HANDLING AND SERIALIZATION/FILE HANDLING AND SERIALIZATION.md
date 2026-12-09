Notes are prepared by Harshal Dhake

<pre>
<a href="#n10">10. FILE HANDLING AND SERIALIZATION</a>
│   │
│   ├── <a href="#n10-1">10.1 File Handling</a>
│   │   ├── <a href="#file">File</a>
│   │   ├── <a href="#fileinfo">FileInfo</a>
│   │   ├── <a href="#directory">Directory</a>
│   │   ├── <a href="#streamreader">StreamReader</a>
│   │   ├── <a href="#streamwriter">StreamWriter</a>
│   │   ├── <a href="#filestream">FileStream</a>
│   │   └── <a href="#async-file-operations">Async File Operations</a>
│   │
│   └── <a href="#n10-2">10.2 Serialization</a>
│       ├── <a href="#json-serialization">JSON Serialization</a>
│       ├── <a href="#json-deserialization">JSON Deserialization</a>
│       ├── <a href="#system-text-json">System.Text.Json</a>
│       ├── <a href="#xml-serialization">XML Serialization</a>
│       └── <a href="#custom-converters">Custom Converters</a>
│
</pre>

Independent examples target C# 12/.NET 8 with console SDK implicit usings (`System`, `System.IO`, `System.Threading`, `System.Threading.Tasks`, etc.); extra namespaces are shown. No packages are needed. Type declarations follow top-level statements. **These examples are illustrative: no filesystem examples were executed while preparing these notes.**

Every filesystem example uses its own uniquely named temporary directory and fixed filenames, never user-supplied paths. “Private” here means isolated sample-owned paths; uniqueness is not an authorization boundary. Production code must also enforce appropriate OS permissions/ACLs and defend against untrusted shared-directory or symbolic-link manipulation. Examples dispose handles before best-effort cleanup and report cleanup failures. Synchronous APIs only check cancellation before work; cancellation cannot interrupt a synchronous call already in progress. Async cancellation is cooperative and can leave partial files.

<a id="n10"></a>
# 10. FILE HANDLING AND SERIALIZATION

**Simplest Definition:** File handling moves bytes between an application and storage. Serialization converts application values into a format that can be stored or exchanged.

**How to Explain in an Interview:** I separate storage concerns from representation concerns. A stream transports bytes, an encoding converts text to bytes, and a serializer maps structured values into a defined format. Each layer has distinct failure modes, ownership rules, and validation needs. I use deterministic disposal for resources, cancellation for cooperative asynchronous operations, and explicit contracts for incoming data. A successful parse does not establish business validity or trust. For large inputs I also consider streaming, size limits, depth limits, and whether writes need stronger durability or atomic replacement guarantees.

**Real-World Analogy or Example:** A shipping system separates the truck carrying a parcel from the packing format and the checks on its contents.

**Implementation Details:**
```csharp
using System.Text.Json;
using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
await using var buffer = new MemoryStream();
try
{
    await JsonSerializer.SerializeAsync(buffer, new Message("ready"), cancellationToken: cancellation.Token);
    buffer.Position = 0;
    Message? message = await JsonSerializer.DeserializeAsync<Message>(
        buffer, cancellationToken: cancellation.Token);
    if (message is null || string.IsNullOrWhiteSpace(message.Text))
        throw new JsonException("A nonempty message is required.");
    Console.WriteLine(message.Text);
}
catch (OperationCanceledException) { Console.WriteLine("Cancelled"); }
catch (JsonException error) { Console.WriteLine($"Invalid data: {error.Message}"); }

sealed record Message(string Text);
```
This in-memory example separates byte transport from JSON validation. Files, sockets, and HTTP bodies add their own I/O exceptions and ownership contracts.

```mermaid
flowchart LR
    A[Domain value] --> V[Validate outgoing contract]
    V --> S[Serializer and encoding]
    S --> B[Bytes in stream]
    B --> I[Storage or transport]
    I --> L[Input size and depth limits]
    L --> D[Deserialize known type]
    D --> R[Validate required data and business rules]
    R --> U[Use trusted domain value]
```

| Concern | Primary tool | Pitfall |
|---|---|---|
| Whole small files | `File` | Allocates the complete content |
| Reused metadata/path object | `FileInfo` | Cached metadata can be stale |
| Incremental text | `StreamReader` / `StreamWriter` | Encoding, buffering, and disposal |
| Raw bytes | `FileStream` | Partial reads and partial writes after failure |
| JSON contract | `System.Text.Json` | Nulls, enums, cycles, and validation |
| XML contract | `XmlSerializer` | Public-member model differs from JSON |

<a id="n10-1"></a>
## 10.1 File Handling

**Simplest Definition:** File handling creates, reads, changes, and removes filesystem data. Streams provide incremental access while convenience APIs handle common complete-file operations.

**How to Explain in an Interview:** I choose an API according to file size, access pattern, encoding, and ownership. Whole-file helpers are concise but allocate the entire content, whereas streams support bounded-memory processing. I specify file mode and sharing intentionally, dispose handles even on failure, and handle expected I/O and permission errors. Existence checks do not make a later open safe because another process can change the path. Cancellation may leave partial output, so important persistence workflows need a deliberate staging, replacement, cleanup, and recovery strategy rather than assuming a write is transactional.

**Real-World Analogy or Example:** A filing clerk chooses between copying a complete small document and processing a huge ledger one page at a time.

**Implementation Details:**
```csharp
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-files-");
    string path = Path.Combine(folder.FullName, "record.bin");
    await using (var stream = new FileStream(path, new FileStreamOptions
    {
        Mode = FileMode.CreateNew, Access = FileAccess.Write,
        Share = FileShare.None, Options = FileOptions.Asynchronous
    }))
    {
        await stream.WriteAsync(new byte[] { 1, 2, 3 }, cancellation.Token);
        await stream.FlushAsync(cancellation.Token);
    }
}
catch (OperationCanceledException) { Console.WriteLine("Cancelled; output may be partial."); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"File operation failed: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
`CreateNew` fails rather than overwriting an existing file. `FlushAsync` is not a universal guarantee of power-loss durability; flushing device caches and atomic replacement are separate concerns.

<a id="file"></a>
### File

**Simplest Definition:** `File` supplies static convenience methods for common file operations. It can read or write complete text or byte content and manage paths.

**How to Explain in an Interview:** File is a good starting point for small configuration files and simple one-shot operations because its helpers open and close handles internally. ReadAllText and ReadAllBytes load the whole file, so they are not appropriate for arbitrarily large or untrusted inputs without limits. I choose encoding explicitly when the format requires it and use asynchronous helpers when waiting should not block a caller. File.Exists is only a best-effort observation, not an authorization check or a guarantee that a subsequent operation will succeed.

**Real-World Analogy or Example:** A photocopier's one-button operation handles an entire short document without exposing its internal rollers.

**Implementation Details:**
```csharp
using System.Text;
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-file-");
    string path = Path.Combine(folder.FullName, "note.txt");
    var utf8 = new UTF8Encoding(false, true);
    await File.WriteAllTextAsync(path, "Interview practice", utf8, cancellation.Token);
    string text = await File.ReadAllTextAsync(path, utf8, cancellation.Token);
    Console.WriteLine(text);
}
catch (OperationCanceledException) { Console.WriteLine("Cancelled; write may be incomplete."); }
catch (DecoderFallbackException error) { Console.WriteLine($"Invalid encoding: {error.Message}"); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"File failure: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
The write helper overwrites an existing file; the isolated directory prevents collisions between these examples. Helpers dispose their streams even if awaiting fails.

<a id="fileinfo"></a>
### FileInfo

**Simplest Definition:** `FileInfo` is an object-oriented wrapper around one file path and its metadata. It offers instance operations such as opening, copying, and deleting.

**How to Explain in an Interview:** FileInfo is convenient when several operations concern the same path or when metadata is part of the workflow. Constructing it does not open a file or prove the file exists. Some metadata is cached, so Refresh is important when I need to observe external changes, although even refreshed information can become stale immediately. I still handle failure on the actual operation instead of relying on Exists. FileInfo is not itself a disposable file handle; streams it creates must be disposed by their owner.

**Real-World Analogy or Example:** A library catalogue card records where a document lives but is not the document or an open reading session.

**Implementation Details:**
```csharp
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource();
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-fileinfo-");
    var info = new FileInfo(Path.Combine(folder.FullName, "sample.bin"));
    using (FileStream stream = info.Open(FileMode.CreateNew, FileAccess.Write, FileShare.None))
    {
        stream.Write(new byte[] { 10, 20, 30 });
    }
    cancellation.Token.ThrowIfCancellationRequested();
    info.Refresh();
    Console.WriteLine($"{info.Name}: {info.Length} bytes");
}
catch (OperationCanceledException) { Console.WriteLine("Cancelled between synchronous operations."); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"Metadata or write failure: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
Reading `Length` can fail if the file disappears. Cancellation checkpoints do not interrupt `Open`, `Write`, or metadata retrieval once those synchronous calls have begun.

<a id="directory"></a>
### Directory

**Simplest Definition:** `Directory` supplies static operations for directories and path enumeration. It creates folders, discovers entries, and removes directory trees.

**How to Explain in an Interview:** Directory handles groups of filesystem entries rather than file contents. EnumerateFiles can yield incrementally, while GetFiles allocates an array of all matches. Lazy enumeration means failures can occur while iterating, not only when obtaining the enumerable. I avoid recursively deleting a path unless my application clearly owns it, and treat symlinks, permissions, and directory changes as important boundaries. Combining a base path with untrusted input does not prevent traversal. Safe upload systems need normalization, containment checks, and protection from filesystem races and reparse points.

**Real-World Analogy or Example:** A records manager creates cabinets and lists their folders without necessarily opening every document.

**Implementation Details:**
```csharp
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource();
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-directory-");
    string child = Path.Combine(folder.FullName, "incoming");
    Directory.CreateDirectory(child);
    await File.WriteAllTextAsync(Path.Combine(child, "item.txt"), "ready", cancellation.Token);
    foreach (string path in Directory.EnumerateFiles(child, "*.txt", SearchOption.TopDirectoryOnly))
    {
        cancellation.Token.ThrowIfCancellationRequested();
        Console.WriteLine(Path.GetFileName(path));
    }
}
catch (OperationCanceledException) { Console.WriteLine("Enumeration cancelled."); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"Directory failure: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
This deletes only the sample-owned directory. Enumeration is not a stable snapshot; entries can disappear before a later open, and synchronous enumeration only observes cancellation between entries.

<a id="streamreader"></a>
### StreamReader

**Simplest Definition:** `StreamReader` decodes bytes from a stream into characters. It buffers input and supports incremental text and line reading.

**How to Explain in an Interview:** StreamReader is useful when text is too large to load completely or should be processed line by line. It separates character decoding from the underlying byte stream, and its buffering improves efficiency. I specify encoding and decide whether byte-order marks may override it. ReadLine returning null means end of input, while an empty string represents a real blank line. Disposal normally closes the underlying stream unless leaveOpen is requested. Line-based processing still needs limits because one maliciously long line can allocate substantial memory.

**Real-World Analogy or Example:** A translator reads a long encoded scroll one line at a time rather than transcribing it all first.

**Implementation Details:**
```csharp
using System.Text;
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-reader-");
    string path = Path.Combine(folder.FullName, "lines.txt");
    var utf8 = new UTF8Encoding(false, true);
    await File.WriteAllTextAsync(path, "first\n\nthird", utf8, cancellation.Token);
    await using var stream = new FileStream(path, FileMode.Open, FileAccess.Read,
        FileShare.Read, 4096, FileOptions.Asynchronous | FileOptions.SequentialScan);
    using var reader = new StreamReader(stream, utf8,
        detectEncodingFromByteOrderMarks: false, bufferSize: 4096, leaveOpen: true);
    while (await reader.ReadLineAsync(cancellation.Token) is string line)
        Console.WriteLine($"[{line}]");
}
catch (OperationCanceledException) { Console.WriteLine("Read cancelled."); }
catch (DecoderFallbackException error) { Console.WriteLine($"Invalid UTF-8: {error.Message}"); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"Read failure: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
The reader is disposed before its separately owned stream. Do not mix direct stream reads with buffered reader operations or rely on the underlying byte position matching the character position.

<a id="streamwriter"></a>
### StreamWriter

**Simplest Definition:** `StreamWriter` encodes characters and buffers their bytes into a stream. Flushing or disposing transfers buffered data to the underlying stream.

**How to Explain in an Interview:** StreamWriter is appropriate for incremental text generation such as exports or logs. I choose encoding, newline conventions, append versus replacement, and stream ownership explicitly. Buffering reduces small writes, but it means returning from WriteLine does not necessarily mean bytes are on disk. Disposal can itself fail while flushing, so error handling must include the resource scope. AutoFlush reduces buffering latency but is not a disk-durability guarantee. Concurrent writers require coordination, and cancellation may leave a file containing only a prefix of the intended text.

**Real-World Analogy or Example:** A clerk accumulates several written lines before sending a page to the archive.

**Implementation Details:**
```csharp
using System.Text;
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-writer-");
    string path = Path.Combine(folder.FullName, "export.txt");
    await using var stream = new FileStream(path, FileMode.CreateNew, FileAccess.Write,
        FileShare.None, 4096, FileOptions.Asynchronous);
    await using var writer = new StreamWriter(stream, new UTF8Encoding(false, true),
        bufferSize: 4096, leaveOpen: true) { NewLine = "\n" };
    await writer.WriteLineAsync("id,name".AsMemory(), cancellation.Token);
    await writer.WriteLineAsync("7,Ada".AsMemory(), cancellation.Token);
    await writer.FlushAsync(cancellation.Token);
}
catch (OperationCanceledException) { Console.WriteLine("Cancelled; export may be partial."); }
catch (EncoderFallbackException error) { Console.WriteLine($"Invalid text: {error.Message}"); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"Write or flush failure: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
Async disposal flushes without taking a cancellation token; cancellation of a prior operation does not guarantee disposal will skip pending output. Real CSV values also require proper quoting and escaping.

<a id="filestream"></a>
### FileStream

**Simplest Definition:** `FileStream` reads and writes raw bytes in a file. It exposes position, seeking, access mode, sharing, and buffering options.

**How to Explain in an Interview:** FileStream gives control when convenience helpers or text abstractions are insufficient. I choose whether to create, open, append, or truncate, and whether other handles may read or write concurrently. Raw reads can return fewer bytes than requested without reaching the desired record boundary, so binary protocols need loops or ReadExactly. Async options and cancellation support responsive callers, but do not make every disk operation faster. I also distinguish managed-buffer flushing, device durability, and atomic replacement, because none is automatically guaranteed by merely closing a stream.

**Real-World Analogy or Example:** A tape machine handles raw recorded units and positioning without knowing whether the content is text or images.

**Implementation Details:**
```csharp
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-stream-");
    string path = Path.Combine(folder.FullName, "record.bin");
    await using var stream = new FileStream(path, new FileStreamOptions
    {
        Mode = FileMode.CreateNew, Access = FileAccess.ReadWrite,
        Share = FileShare.None, Options = FileOptions.Asynchronous
    });
    await stream.WriteAsync(new byte[] { 4, 8, 15, 16 }, cancellation.Token);
    await stream.FlushAsync(cancellation.Token);
    stream.Seek(0, SeekOrigin.Begin);
    byte[] record = new byte[4];
    await stream.ReadExactlyAsync(record, cancellation.Token);
    Console.WriteLine(Convert.ToHexString(record));
}
catch (OperationCanceledException) { Console.WriteLine("Binary operation cancelled."); }
catch (EndOfStreamException) { Console.WriteLine("Truncated record."); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"Stream failure: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
`ReadExactlyAsync` throws on premature EOF. Real binary formats must define byte order, lengths, and versioning; never allocate a buffer directly from an unchecked input length.

<a id="async-file-operations"></a>
### Async File Operations

**Simplest Definition:** Async file operations let a caller await I/O completion without synchronously occupying that caller's thread. Cancellation requests cooperative termination, not rollback.

**How to Explain in an Interview:** Async file APIs help responsiveness and scalability when work spends time waiting for storage. I await operations directly and pass CancellationToken through the call chain instead of wrapping ordinary I/O in Task.Run by default. Async does not guarantee higher throughput, parallel execution, or hardware-level nonblocking behavior on every platform. I keep streams alive until awaited operations finish and do not overlap unsupported operations on one stream. Cancellation or failure can leave partial output, so critical writes need explicit commit and recovery semantics designed for the target filesystem.

**Real-World Analogy or Example:** A receptionist submits a copying job and handles other work until completion rather than standing beside the machine.

**Implementation Details:**
```csharp
DirectoryInfo? folder = null;
using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    cancellation.Token.ThrowIfCancellationRequested();
    folder = Directory.CreateTempSubdirectory("study-async-");
    string source = Path.Combine(folder.FullName, "source.bin");
    string destination = Path.Combine(folder.FullName, "copy.bin");
    await File.WriteAllBytesAsync(source, new byte[] { 1, 3, 5 }, cancellation.Token);
    await using var input = new FileStream(source, FileMode.Open, FileAccess.Read,
        FileShare.Read, 4096, FileOptions.Asynchronous | FileOptions.SequentialScan);
    await using var output = new FileStream(destination, FileMode.CreateNew, FileAccess.Write,
        FileShare.None, 4096, FileOptions.Asynchronous);
    await input.CopyToAsync(output, 81920, cancellation.Token);
    await output.FlushAsync(cancellation.Token);
}
catch (OperationCanceledException) { Console.WriteLine("Copy cancelled; destination may be partial."); }
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{ Console.WriteLine($"Copy failure: {error.Message}"); }
finally
{
    try { folder?.Delete(recursive: true); }
    catch (Exception error) when (error is IOException or UnauthorizedAccessException)
    { Console.WriteLine($"Cleanup failed: {error.Message}"); }
}
```
All work finishes or fails before disposal and cleanup. For application-wide concurrency, bound the number of copies; launching thousands simultaneously can exhaust handles and degrade storage throughput.

<a id="n10-2"></a>
## 10.2 Serialization

**Simplest Definition:** Serialization turns structured values into an exchange format. Deserialization reconstructs typed values, which must still be validated before use.

**How to Explain in an Interview:** I treat serialization as an explicit contract rather than a dump of arbitrary runtime objects. The contract defines names, required data, numeric ranges, enum representation, null behavior, and versioning rules. JSON is common for web APIs, while XML remains useful when integrations require its document model or schemas. Neither format automatically establishes trust. I deserialize only known types, limit resource use, and validate the reconstructed result. I also avoid unsafe runtime type resolution and review reference cycles, unsupported members, and constructor behavior when selecting serializer options.

**Real-World Analogy or Example:** Customs forms describe a parcel in an agreed format, but the receiving office still inspects whether the declared contents are acceptable.

**Implementation Details:**
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;
var options = new JsonSerializerOptions
{
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
    MaxDepth = 16
};
try
{
    string json = JsonSerializer.Serialize(new Product { Name = "Pen", Price = 2m }, options);
    Product? product = JsonSerializer.Deserialize<Product>(json, options);
    if (product is null || string.IsNullOrWhiteSpace(product.Name) || product.Price < 0)
        throw new JsonException("Invalid product.");
    Console.WriteLine(product.Name);
}
catch (JsonException error) { Console.WriteLine($"Rejected payload: {error.Message}"); }

sealed class Product
{
    public required string Name { get; init; }
    public required decimal Price { get; init; }
}
```
`required` enforces member presence during JSON deserialization, not non-null strings or valid prices. Rejecting unknown members helps strict contracts but reduces forward compatibility.

| Aspect | `System.Text.Json` (.NET 8 defaults) | `XmlSerializer` |
|---|---|---|
| Normal members | Public properties; fields require opt-in | Public fields and public read/write properties; collections have special rules |
| Construction | Supported public parameterized constructors and `[JsonConstructor]` patterns | Ordinary classes generally require a parameterless constructor |
| Visibility | Configurable member inclusion; not arbitrary private-state persistence | Public contract types/members; not arbitrary private state |
| Enum representation | Numeric by default; optional string converter | Named XML enum values by default |
| Null and missing | Distinct; required/nullability need care | Omission and `xsi:nil` depend on attributes/schema |
| Reference graphs | Default rejects cycles; explicit strategies available | No general automatic identity/cycle preservation |
| Untrusted input | Limit bytes/depth; known types; validate | Prohibit DTDs/external resolution; limit document; validate |

<a id="json-serialization"></a>
### JSON Serialization

**Simplest Definition:** JSON serialization writes .NET values as JSON objects, arrays, strings, numbers, booleans, or null. Options and attributes define the external shape.

**How to Explain in an Interview:** I serialize a deliberate transport model so internal implementation details do not accidentally become a public contract. System.Text.Json writes public properties by default, represents enums numerically unless configured otherwise, and includes null properties unless instructed to omit them. Omitting null can reduce payloads but may erase a meaningful distinction between missing and explicitly cleared values. Cycles throw by default; ignoring cycles writes null at cyclic references, while preservation emits metadata and changes the wire format. I choose these policies based on interoperability rather than merely silencing exceptions.

**Real-World Analogy or Example:** A product label prints selected fields in a standard format instead of exposing the factory's entire internal database.

**Implementation Details:**
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;
var options = new JsonSerializerOptions
{
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    WriteIndented = true
};
options.Converters.Add(new JsonStringEnumConverter<ShippingState>(allowIntegerValues: false));
var shipment = new Shipment("PK-7", ShippingState.Ready, null);
if (string.IsNullOrWhiteSpace(shipment.Id) || !Enum.IsDefined(shipment.State))
    throw new ArgumentException("Invalid outgoing shipment.");
try { Console.WriteLine(JsonSerializer.Serialize(shipment, options)); }
catch (JsonException error) { Console.WriteLine($"Serialization failed: {error.Message}"); }

enum ShippingState { Ready, Delivered }
sealed record Shipment(string Id, ShippingState State, string? Note);
```
Null omission does not omit every default value. String enums change compatibility and need an explicit unknown-value policy; validate defined values as well as configuring numeric-token acceptance.

<a id="json-deserialization"></a>
### JSON Deserialization

**Simplest Definition:** JSON deserialization maps JSON tokens into a requested .NET type. Parsing success does not imply the resulting object satisfies business rules.

**How to Explain in an Interview:** I deserialize only an expected DTO type and then validate required fields, null values, ranges, and cross-field relationships. In .NET 8, nullable reference annotations alone do not reject null JSON, while required members check presence rather than domain validity. Unknown fields are normally ignored, which helps version tolerance but may hide misspellings; strict contracts can reject them. I also set depth limits and enforce input-byte limits outside the serializer. Cancellation applies to asynchronous reads, while malformed JSON and incompatible values are reported through JsonException.

**Real-World Analogy or Example:** Filling a form into database fields is only the first step; the clerk still checks names, dates, and permitted quantities.

**Implementation Details:**
```csharp
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
const string json = """{"name":"Notebook","quantity":3}""";
var options = new JsonSerializerOptions
{
    PropertyNameCaseInsensitive = true,
    UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
    MaxDepth = 8
};
try
{
    if (Encoding.UTF8.GetByteCount(json) > 4096)
        throw new JsonException("Payload too large.");
    Purchase? purchase = JsonSerializer.Deserialize<Purchase>(json, options);
    if (purchase is null || string.IsNullOrWhiteSpace(purchase.Name) ||
        purchase.Quantity is < 1 or > 100)
        throw new JsonException("Invalid purchase.");
    Console.WriteLine($"{purchase.Quantity} x {purchase.Name}");
}
catch (JsonException error) { Console.WriteLine($"Rejected: {error.Message}"); }

sealed class Purchase
{
    public required string Name { get; init; }
    public required int Quantity { get; init; }
}
```
The literal is already in memory; enforce limits while receiving real network bodies, before allocating unlimited content. Do not use a supplied type name to resolve arbitrary CLR types.

<a id="system-text-json"></a>
### System.Text.Json

**Simplest Definition:** `System.Text.Json` is the built-in .NET JSON library. It includes typed serialization, a document model, and low-level UTF-8 token APIs.

**How to Explain in an Interview:** I use JsonSerializer for known contracts, JsonDocument for read-only inspection, JsonNode for mutable document editing, and Utf8JsonReader or Writer for specialized low-allocation processing. JsonDocument owns disposable backing storage, so a JsonElement must be cloned before it outlives that document. Serializer options should be configured once and reused; they become read-only after use. Features such as reference preservation or custom converters change compatibility and allocation behavior. For trimming or ahead-of-time scenarios, source-generated metadata can avoid relying exclusively on reflection-based contract discovery.

**Real-World Analogy or Example:** A document toolkit offers ready-made forms, a read-only viewer, an editor, and individual token tools.

**Implementation Details:**
```csharp
using System.Text.Json;
JsonElement detached;
try
{
    using (JsonDocument document = JsonDocument.Parse(
        """{"status":"ready","attempts":2}""",
        new JsonDocumentOptions { MaxDepth = 8 }))
    {
        JsonElement root = document.RootElement;
        if (root.ValueKind != JsonValueKind.Object ||
            !root.TryGetProperty("attempts", out JsonElement attempts) ||
            attempts.ValueKind != JsonValueKind.Number ||
            !attempts.TryGetInt32(out int count) || count < 0)
            throw new JsonException("Invalid attempts.");
        detached = root.Clone();
    }
    Console.WriteLine(detached.GetProperty("attempts").GetInt32());
}
catch (JsonException error) { Console.WriteLine($"Invalid document: {error.Message}"); }
```
`TryGetInt32` requires a number token, so the token-kind check must precede it. Missing, null, string, overflowing, and negative values are rejected without treating document shape errors as application crashes.

| Reference option | Behavior | Trade-off |
|---|---|---|
| Default | Repeated noncyclic references serialize again; cycles/depth overflow fail | Simple interoperable JSON, no identity preservation |
| `ReferenceHandler.IgnoreCycles` | Cyclic references serialize as null | Information loss; null omission policies can affect shape |
| `ReferenceHandler.Preserve` | Emits `$id`, `$ref`, and collection metadata | Consumers must understand metadata; value/immutable types have limitations |

<a id="xml-serialization"></a>
### XML Serialization

**Simplest Definition:** XML serialization maps public data contracts to XML elements and attributes. `XmlSerializer` reconstructs supported public objects from that XML.

**How to Explain in an Interview:** XmlSerializer is useful for integrations that require XML contracts, but it differs from JSON serialization in member discovery and construction. Ordinary serialized classes should be public with a parameterless constructor; public fields and public read-write properties participate, with special collection rules and attributes controlling names. It does not generally preserve arbitrary private state or cyclic object identity. For untrusted XML, I prohibit DTD processing, disable external resolution, limit document size, and validate after deserialization. Schema validation, when required, is an additional explicit step rather than an automatic guarantee.

**Real-World Analogy or Example:** A government form uses named boxes and labelled attributes that must match an agreed document template.

**Implementation Details:**
```csharp
using System.Xml;
using System.Xml.Serialization;
var serializer = new XmlSerializer(typeof(Customer));
try
{
    using var output = new StringWriter(System.Globalization.CultureInfo.InvariantCulture);
    serializer.Serialize(output, new Customer { Name = "Ada" });
    using var input = new StringReader(output.ToString());
    using var reader = XmlReader.Create(input, new XmlReaderSettings
    {
        DtdProcessing = DtdProcessing.Prohibit,
        XmlResolver = null,
        MaxCharactersInDocument = 4096
    });
    if (serializer.Deserialize(reader) is not Customer customer ||
        string.IsNullOrWhiteSpace(customer.Name))
        throw new InvalidOperationException("Invalid customer.");
    Console.WriteLine(customer.Name);
}
catch (InvalidOperationException error)
{ Console.WriteLine($"XML contract failure: {error.InnerException?.Message ?? error.Message}"); }
catch (XmlException error) { Console.WriteLine($"Invalid XML: {error.Message}"); }

public class Customer
{
    public Customer() { }
    public string Name { get; set; } = "";
}
```
String readers/writers own no filesystem paths. Their XML declaration reflects text-writer encoding; when producing real UTF-8 bytes use an appropriately configured `XmlWriter` over a byte stream. XML schema constraints are not checked here.

<a id="custom-converters"></a>
### Custom Converters

**Simplest Definition:** A custom JSON converter defines how one .NET type reads and writes JSON tokens. It is useful when the wire format differs from the default object shape.

**How to Explain in an Interview:** I add a converter when a contract needs a special representation, such as a money value encoded as a currency-and-amount string. Its Read method must check token kinds, parse using explicit culture, validate ranges, and consume exactly the value it owns. Write must produce the reciprocal representation and reject invalid outgoing values too. Null behavior depends on whether the type is a value or reference type and the converter's null-handling policy. I avoid arbitrary type-name resolution and favor a small, explicit allowlist for any supported polymorphic contract.

**Real-World Analogy or Example:** A customs translator converts one precisely defined local measurement into a foreign label and rejects labels outside the agreed grammar.

**Implementation Details:**
```csharp
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
var options = new JsonSerializerOptions();
options.Converters.Add(new MoneyConverter());
foreach (string json in new[] { "\"USD 12.50\"", "null", "42", "\"USD -1\"" })
{
    try
    {
        Money money = JsonSerializer.Deserialize<Money>(json, options);
        if (!MoneyConverter.IsValid(money))
            throw new JsonException("Invalid money after deserialization.");
        Console.WriteLine(JsonSerializer.Serialize(money, options));
    }
    catch (JsonException error) { Console.WriteLine($"Rejected: {error.Message}"); }
}

readonly record struct Money(string Currency, decimal Amount);

sealed class MoneyConverter : JsonConverter<Money>
{
    public override bool HandleNull => true;
    public static bool IsValid(Money value) =>
        value.Currency is { Length: 3 } currency &&
        currency.All(character => character is >= 'A' and <= 'Z') &&
        value.Amount >= 0;

    public override Money Read(ref Utf8JsonReader reader, Type typeToConvert,
        JsonSerializerOptions options)
    {
        if (reader.TokenType != JsonTokenType.String)
            throw new JsonException("Money must be a non-null JSON string.");
        string? text = reader.GetString();
        if (text is null || text.Length < 5 || text[3] != ' ')
            throw new JsonException("Expected CCC amount.");
        string amountText = text[4..];
        if (!decimal.TryParse(amountText,
            NumberStyles.AllowLeadingSign | NumberStyles.AllowDecimalPoint,
            CultureInfo.InvariantCulture, out decimal amount))
            throw new JsonException("Amount must be an invariant decimal.");
        var result = new Money(text[..3], amount);
        if (!IsValid(result))
            throw new JsonException("Currency must be three uppercase letters; amount must be nonnegative.");
        return result;
    }

    public override void Write(Utf8JsonWriter writer, Money value,
        JsonSerializerOptions options)
    {
        if (!IsValid(value))
            throw new JsonException("Cannot serialize invalid money.");
        writer.WriteStringValue(value.Currency + " " +
            value.Amount.ToString(CultureInfo.InvariantCulture));
    }
}
```
This converter accepts only a string token; null, numeric, Boolean, array, and object tokens fail explicitly. A scalar converter does not advance past its token; the serializer manages that boundary. No recursive call serializes `Money` from inside its own converter. Three uppercase letters are a format rule, not proof of an ISO currency: production validation should use a business allowlist and scale rules.
