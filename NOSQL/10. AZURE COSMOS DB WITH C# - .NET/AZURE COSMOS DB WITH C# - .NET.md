Notes are prepared by Harshal Dhake

<pre>
<a href="#n10">10. AZURE COSMOS DB WITH C# / .NET</a>
│   │
│   ├── <a href="#n10-1">10.1 Cosmos DB .NET SDK</a>
│   │   ├── <a href="#n10-1-1">Microsoft.Azure.Cosmos</a>
│   │   ├── <a href="#n10-1-2">CosmosClient</a>
│   │   ├── <a href="#n10-1-3">Database</a>
│   │   ├── <a href="#n10-1-4">Container</a>
│   │   ├── <a href="#n10-1-5">ItemResponse&lt;T&gt;</a>
│   │   └── <a href="#n10-1-6">Dependency Injection</a>
│   │
│   ├── <a href="#n10-2">10.2 CRUD Operations</a>
│   │   ├── <a href="#n10-2-1">CreateItemAsync()</a>
│   │   ├── <a href="#n10-2-2">ReadItemAsync()</a>
│   │   ├── <a href="#n10-2-3">UpsertItemAsync()</a>
│   │   ├── <a href="#n10-2-4">ReplaceItemAsync()</a>
│   │   ├── <a href="#n10-2-5">PatchItemAsync()</a>
│   │   └── <a href="#n10-2-6">DeleteItemAsync()</a>
│   │
│   ├── <a href="#n10-3">10.3 Query Execution</a>
│   │   ├── <a href="#n10-3-1">QueryDefinition</a>
│   │   ├── <a href="#n10-3-2">GetItemQueryIterator&lt;T&gt;()</a>
│   │   ├── <a href="#n10-3-3">FeedIterator&lt;T&gt;</a>
│   │   ├── <a href="#n10-3-4">FeedResponse&lt;T&gt;</a>
│   │   ├── <a href="#n10-3-5">Parameterized Queries</a>
│   │   ├── <a href="#n10-3-6">LINQ Queries</a>
│   │   └── <a href="#n10-3-7">Async Operations</a>
│   │
│   ├── <a href="#n10-4">10.4 Advanced Integration</a>
│   │   ├── <a href="#n10-4-1">TransactionalBatch</a>
│   │   ├── <a href="#n10-4-2">Patch Operations</a>
│   │   ├── <a href="#n10-4-3">Bulk Operations</a>
│   │   ├── <a href="#n10-4-4">Change Feed Processor</a>
│   │   ├── <a href="#n10-4-5">ETag Concurrency</a>
│   │   ├── <a href="#n10-4-6">Retry Handling</a>
│   │   └── <a href="#n10-4-7">Diagnostics</a>
│   │
│   └── <a href="#n10-5">10.5 ASP.NET Core Integration</a>
│       ├── <a href="#n10-5-1">Configuration</a>
│       ├── <a href="#n10-5-2">Service Registration</a>
│       ├── <a href="#n10-5-3">Repository Layer</a>
│       ├── <a href="#n10-5-4">CRUD Web API</a>
│       ├── <a href="#n10-5-5">Managed Identity</a>
│       ├── <a href="#n10-5-6">Error Handling</a>
│       └── <a href="#n10-5-7">Unit Testing</a>
│
</pre>

> **Scope:** Cosmos DB for NoSQL, .NET 10, and the supported `Microsoft.Azure.Cosmos` v3 SDK. Also reference `Azure.Identity` and explicit compatible `Newtonsoft.Json` 13.0.4+. Do not substitute the abandoned `Azure.Cosmos` preview package.
>
> Sections 10.1-10.4 are independent console exercises using the fixture below. They are alternatives, not one concatenated script. Resources are precreated in an authorized sandbox; write/delete examples would change real data if manually run. Nothing was run, installed, or deployed. Section 10.5 describes a separate ASP.NET Core application.

<a id="n10"></a>
# 10. AZURE COSMOS DB WITH C# / .NET

**Simplest Definition:** The .NET SDK provides typed, asynchronous access to Cosmos items, queries, metadata, and supported transaction features.

**How to Explain in an Interview:** I integrate Cosmos through one long-lived client, correctly serialized models, partition-aware operations, cancellation, and explicit error mapping. I use point reads for known addresses, bounded query iterators for lists, and conditional writes for concurrency. The SDK manages connections and eligible retries, but it does not authorize business ownership or make every multi-call operation transactional. The trade-off is a productive typed API versus needing to understand what requests it sends and what the returned metadata and failures actually mean.

**Real-World Analogy or Example:** A shared dispatch service translates typed delivery requests while still requiring correct addresses and permission checks.

**Implementation Details:** Shared console fixture. Place records in their own files in a real project.

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;
using Microsoft.Azure.Cosmos.Linq;
using Newtonsoft.Json;

string endpoint = Environment.GetEnvironmentVariable("COSMOS_ENDPOINT")
    ?? throw new InvalidOperationException("COSMOS_ENDPOINT is required.");
using var client = new CosmosClient(endpoint, new DefaultAzureCredential());
var database = client.GetDatabase("interview_sandbox");
var container = database.GetContainer("sdkOrdersDemo"); // /tenantId
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
var ct = deadline.Token;
var demo = new OrderDoc("dotnet-order-42", "demo", "open", 10000,
    DateTimeOffset.UtcNow, 1);

public sealed record OrderDoc(
    [property: JsonProperty("id")] string Id,
    [property: JsonProperty("tenantId")] string TenantId,
    [property: JsonProperty("status")] string Status,
    [property: JsonProperty("totalMinor")] long TotalMinor,
    [property: JsonProperty("createdAt")] DateTimeOffset CreatedAt,
    [property: JsonProperty("version")] int Version);

public sealed record OrderSummary(
    [property: JsonProperty("id")] string Id,
    [property: JsonProperty("status")] string Status);
```

`totalMinor` is a synthetic fixed-currency minor-unit amount; validate currency and numeric bounds in real systems. Reads assume the demo item already exists. The record owns the complete demo schema; do not replace richer documents through a partial model that discards unknown properties.

```mermaid
flowchart LR
    H[HTTP or worker boundary] --> S[Business validation and authorization]
    S --> R[Partition-aware repository]
    R --> C[Singleton CosmosClient and container handle]
    C --> D[(NoSQL container)]
    D --> M[Result, ETag, RU, diagnostics]
```

---

<a id="n10-1"></a>
## 10.1 Cosmos DB .NET SDK

**Simplest Definition:** The SDK maps .NET operations and models to Cosmos NoSQL requests.

**How to Explain in an Interview:** I distinguish the client, database handle, container handle, and operation response. The client owns connectivity, while handles identify destinations and responses carry data plus metadata. Constructing a handle does not verify connectivity or create a resource. The trade-off is convenient abstractions versus hidden network assumptions if they are misunderstood. I pin and maintain compatible packages, propagate cancellation, and inspect response semantics instead of treating every awaited task as proof that the intended business change happened.

**Real-World Analogy or Example:** A courier company, depot address, locker address, and delivery receipt have different responsibilities.

**Implementation Details:** Inspect the referenced SDK assembly rather than guessing its version.

```csharp
Console.WriteLine(typeof(CosmosClient).Assembly.GetName().Version);
```

Use package release notes for supported features; assembly version alone is not a compatibility test.

<a id="n10-1-1"></a>
### Microsoft.Azure.Cosmos

**Simplest Definition:** Microsoft.Azure.Cosmos is the supported .NET package for the NoSQL API's v3 client.

**How to Explain in an Interview:** I use this package rather than a similarly named preview or a MongoDB driver. It provides CosmosClient, item APIs, queries, batches, and diagnostics with documented version-specific behavior. I also explicitly reference a compatible Newtonsoft.Json dependency even when using a supported custom serializer. The trade-off is staying current with an SDK and its dependencies versus missing fixes and capabilities. Package identity matters: a familiar namespace or an old blog's preview name is not proof of a supported release.

**Real-World Analogy or Example:** Install the correct manufacturer's adapter, not another product with a similar label.

**Implementation Details:** Dependency fragment; select and pin a current compatible v3 version in the real project's package-management file.

```xml
<ItemGroup>
  <PackageReference Include="Microsoft.Azure.Cosmos" Version="3.54.0" />
  <PackageReference Include="Newtonsoft.Json" Version="13.0.4" />
</ItemGroup>
```

This illustrates explicit dependency names, not an instruction to downgrade a newer supported project.

<a id="n10-1-2"></a>
### CosmosClient

**Simplest Definition:** CosmosClient is the reusable entry point that manages account connectivity and SDK behavior.

**How to Explain in an Interview:** I construct one client per distinct application/account configuration and reuse it across requests. Rebuilding it repeatedly wastes connections, metadata caches, and warm-up work. I choose credentials, region preferences, retry settings, and connection mode at composition time. The trade-off is long-lived shared infrastructure versus the need for deliberate lifecycle management. The client is thread-safe, but that does not make mutable request options safe to share between concurrent calls. It implements IDisposable, not IAsyncDisposable.

**Real-World Analogy or Example:** Maintain one dispatch center instead of rebuilding it for every parcel.

**Implementation Details:** Obtaining another handle reuses the fixture's client.

```csharp
var sameContainer = client.GetContainer(
    "interview_sandbox", "sdkOrdersDemo");
Console.WriteLine(sameContainer.Id);
```

Use `using`, not `await using`, when a console program owns the client.

<a id="n10-1-3"></a>
### Database

**Simplest Definition:** Database is a handle for one named Cosmos database and its database-scoped operations.

**How to Explain in an Interview:** I obtain the database handle from the existing client and use it to identify containers or read metadata. GetDatabase is local handle creation, not a network request or provisioning step. Shared throughput belongs to the database only when that model was explicitly configured. The trade-off is convenient grouping versus assuming the grouping provides relational joins, shared transactions, or independent capacity that it does not. I keep database names in trusted configuration and separate deployment rights from runtime data access.

**Real-World Analogy or Example:** A building address identifies a destination without proving that the building exists or that the visitor can enter.

**Implementation Details:**

```csharp
Database db = client.GetDatabase("interview_sandbox");
var metadata = await db.ReadAsync(cancellationToken: ct);
Console.WriteLine(metadata.Resource.Id);
```

An authorized metadata read, not handle construction, contacts the service.

<a id="n10-1-4"></a>
### Container

**Simplest Definition:** Container is a handle for item, query, policy, and supported batch operations on one container.

**How to Explain in an Interview:** I reuse a container handle from the long-lived client and treat its partition-key and schema contract as part of the repository design. The handle is not an open transaction, and obtaining it does not provision the container. The trade-off is a focused API surface versus still needing request options and correct serialization for each operation. I avoid accepting arbitrary container names from an HTTP caller because that can bypass the application's intended data and authorization boundaries.

**Real-World Analogy or Example:** A storage-section address identifies which handling rules and routing scheme apply.

**Implementation Details:**

```csharp
Container orders = database.GetContainer("sdkOrdersDemo");
var metadata = await orders.ReadContainerAsync(cancellationToken: ct);
Console.WriteLine(string.Join(", ", metadata.Resource.PartitionKeyPaths));
```

Runtime permissions should cover required operations, not unrestricted container administration.

<a id="n10-1-5"></a>
### ItemResponse&lt;T&gt;

**Simplest Definition:** ItemResponse carries an item's result and metadata such as status, ETag, charge, and diagnostics.

**How to Explain in an Interview:** I read Resource for the returned document and metadata for concurrency, cost, and correlation. A successful response is not just the model object. Some operations, such as deletion or writes configured without response content, do not provide a useful resource body. The trade-off is a richer response contract versus needing to understand operation-specific behavior. I keep relevant metadata in application results without leaking raw diagnostics or assuming that every response body can be dereferenced safely.

**Real-World Analogy or Example:** A delivery receipt contains both the delivered item information and a versioned tracking record.

**Implementation Details:**

```csharp
ItemResponse<OrderDoc> response = await container.ReadItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId), cancellationToken: ct);
Console.WriteLine($"{response.Resource.Status}; RU={response.RequestCharge}");
string etag = response.ETag;
```

Carry the ETag when the next operation must protect this observed version.

<a id="n10-1-6"></a>
### Dependency Injection

**Simplest Definition:** DI registers a shared Cosmos client and supplies it to the application components that need it.

**How to Explain in an Interview:** I create the client through the host's composition root and inject container or repository abstractions into request handlers. The DI container owns a client it creates through a singleton factory and disposes it at shutdown. The trade-off is a little setup versus explicit lifecycle, testability, and consistent configuration. I do not make a client scoped per request or dispose an injected singleton inside a repository method. Data authorization and network access remain separate from successful service registration.

**Real-World Analogy or Example:** Teams share the company's transport service instead of buying a new fleet for each assignment.

**Implementation Details:** ASP.NET Core registration fragment, separate from the console fixture:

```csharp
builder.Services.AddSingleton<CosmosClient>(_ =>
    new CosmosClient(endpoint, new ManagedIdentityCredential()));
builder.Services.AddSingleton<Container>(services =>
    services.GetRequiredService<CosmosClient>()
        .GetContainer("interview_sandbox", "sdkOrdersDemo"));
```

Configure `endpoint` at startup and do not register a duplicate client elsewhere.

---

<a id="n10-2"></a>
## 10.2 CRUD Operations

**Simplest Definition:** CRUD operations create, read, modify, and delete individual items.

**How to Explain in an Interview:** I choose the operation by its semantics: create rejects an existing full address, upsert may create or replace, replace writes the full document, and patch changes selected paths. Every targeted operation needs the correct ID and partition. The trade-off is convenience versus overwrite, concurrency, and idempotency behavior. I validate input and use explicit conditions where the workflow needs them. Retrying a timed-out create, patch increment, and unconditional upsert are not equivalent business actions.

**Real-World Analogy or Example:** Filing a new form, reading it, replacing it, editing one box, and shredding it have different rules.

**Implementation Details:** The fixture provides a bounded full item address.

```csharp
string id = demo.Id;
PartitionKey key = new(demo.TenantId);
```

Each operation below is a separate sandbox exercise.

<a id="n10-2-1"></a>
### CreateItemAsync()

**Simplest Definition:** CreateItemAsync inserts a new item and rejects an existing ID in the same partition.

**How to Explain in an Interview:** I use create when an existing item must be treated as a conflict rather than overwritten. I supply a stable ID for operations that need retry-safe identity and inspect conflicts according to the business contract. The trade-off is explicit duplicate handling versus the convenience of unconditional replacement. A timeout does not prove that the item was never committed, so a retry may legitimately encounter a conflict. I do not switch to upsert merely to conceal that uncertainty.

**Real-World Analogy or Example:** Issue a new numbered ticket only if that exact ticket does not already exist.

**Implementation Details:**

```csharp
var response = await container.CreateItemAsync(
    demo, new PartitionKey(demo.TenantId), cancellationToken: ct);
Console.WriteLine($"Created {response.Resource.Id}");
```

Re-running against the same ID/key normally produces HTTP 409.

<a id="n10-2-2"></a>
### ReadItemAsync()

**Simplest Definition:** ReadItemAsync performs a point read using the complete item address.

**How to Explain in an Interview:** I prefer a point read when the ID and full partition key are known because it avoids query-engine selection work. The key must match both value and JSON type. The trade-off is efficient direct access versus needing to retain routing information. A missing item is distinct from authorization, throttling, or connectivity failure, so I catch only expected not-found outcomes where the application contract calls for them. I also enforce ownership before using caller-supplied addresses.

**Real-World Analogy or Example:** Open a known locker using the correct building and locker number.

**Implementation Details:**

```csharp
var response = await container.ReadItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId), cancellationToken: ct);
Console.WriteLine(response.Resource.Status);
```

A wrong key can look like not-found; do not use that ambiguity to bypass tenant validation.

<a id="n10-2-3"></a>
### UpsertItemAsync()

**Simplest Definition:** UpsertItemAsync creates an absent item or replaces the existing item at that address.

**How to Explain in an Interview:** I use upsert when the caller intentionally supplies the complete desired document and create-or-replace semantics are correct. It is not a partial update or an automatic merge. The trade-off is simpler synchronization versus accidentally overwriting data or concealing duplicates. It also does not by itself solve all idempotency or concurrency requirements. I use create for uniqueness, patch for selected fields, or conditional replace when a stale writer must not overwrite a newer version.

**Real-World Analogy or Example:** Replace the entire labeled folder if present, otherwise create it.

**Implementation Details:** Deliberately unconditional desired-state write to the sandbox:

```csharp
var desired = demo with { Status = "open" };
await container.UpsertItemAsync(
    desired, new PartitionKey(desired.TenantId), cancellationToken: ct);
```

The fixture's complete schema is required; omitted properties from an existing richer document would not be preserved.

<a id="n10-2-4"></a>
### ReplaceItemAsync()

**Simplest Definition:** ReplaceItemAsync writes a complete replacement for an existing item.

**How to Explain in an Interview:** I choose replace when the application owns the complete document shape and intentionally sends all of it. I protect read-modify-write with the observed ETag so a concurrent change is not lost. The trade-off is a clear full-state write versus payload size and the risk of dropping fields that a partial model did not deserialize. The ID and partition remain the addressed item; moving an item to another partition is not an ordinary replace.

**Real-World Analogy or Example:** Submit a new complete edition of a form, but only if the previous edition has not changed.

**Implementation Details:**

```csharp
var read = await container.ReadItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId), cancellationToken: ct);
var replacement = read.Resource with
{
    Status = "closed", Version = read.Resource.Version + 1
};
await container.ReplaceItemAsync(replacement, replacement.Id,
    new PartitionKey(replacement.TenantId),
    new ItemRequestOptions { IfMatchEtag = read.ETag }, ct);
```

A stale ETag produces HTTP 412.

<a id="n10-2-5"></a>
### PatchItemAsync()

**Simplest Definition:** PatchItemAsync modifies selected JSON paths without sending a full replacement document.

**How to Explain in an Interview:** Patch is useful for focused changes and atomic increments, but I still reason about concurrency and repetition. Setting a value and incrementing a value have different retry/idempotency behavior. The trade-off is smaller request payload and targeted semantics versus path correctness and operation limits. I do not promise every patch consumes fewer RUs than replace; I measure. Supported conditional predicates or version controls can protect a state transition without requiring a naive client-side read and overwrite.

**Real-World Analogy or Example:** Edit one approved box rather than reprinting the entire form.

**Implementation Details:** This state transition runs only while status is open.

```csharp
await container.PatchItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId),
    [PatchOperation.Set("/status", "closed"),
     PatchOperation.Increment("/version", 1)],
    new PatchItemRequestOptions
    {
        FilterPredicate = "FROM c WHERE c.status = \"open\""
    }, ct);
```

After a successful close, repeating the transition fails its predicate rather than incrementing again.

<a id="n10-2-6"></a>
### DeleteItemAsync()

**Simplest Definition:** DeleteItemAsync removes one addressed item.

**How to Explain in an Interview:** I require the full key and decide whether the API treats an already missing item as not-found or an idempotent success. If deletion must apply only to an observed version, I send its ETag. The trade-off is simple removal versus retention, audit, recovery, and concurrent-update concerns. I do not expect a deleted response to contain the old document, and I avoid using broad query-and-delete loops when the request is supposed to remove exactly one authorized item.

**Real-World Analogy or Example:** Remove one identified folder, not every folder matching an unchecked label.

**Implementation Details:** Destructive sandbox exercise if manually run:

```csharp
var read = await container.ReadItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId), cancellationToken: ct);
await container.DeleteItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId),
    new ItemRequestOptions { IfMatchEtag = read.ETag }, ct);
```

Backup and retention requirements must be decided before exposing deletion.

---

<a id="n10-3"></a>
## 10.3 Query Execution

**Simplest Definition:** Query execution binds a query, requests pages, and deserializes each result into the appropriate type.

**How to Explain in an Interview:** I separate query definition from execution. An iterator advances through service pages; a page contains results and metadata, not necessarily every matching document. I set partition scope, bounded page size, and cancellation and choose a result model that matches the projection. The trade-off is streaming efficiency versus explicit paging state. I avoid materializing unbounded lists or stopping on an empty page while the iterator says more work remains, and I account for charge across all pages.

**Real-World Analogy or Example:** A search request, a bookmark, and one delivered batch of files are different objects.

**Implementation Details:** Reusable query factory with values bound separately:

```csharp
var query = new QueryDefinition(
    "SELECT c.id, c.status FROM c WHERE c.tenantId = @tenant")
    .WithParameter("@tenant", "demo");
```

This constructs the query but does not execute it.

<a id="n10-3-1"></a>
### QueryDefinition

**Simplest Definition:** QueryDefinition holds query text and its parameter values.

**How to Explain in an Interview:** I use QueryDefinition rather than concatenating values into a string. It keeps values separate from syntax and makes expected types explicit at the call site. Parameters do not replace arbitrary property names or enforce a tenant permission by themselves. The trade-off is a small amount of query-construction code versus injection resistance and clearer reuse. I construct per-operation definitions when values differ and avoid sharing mutable parameter state between concurrent requests.

**Real-World Analogy or Example:** An approved form has labeled blanks for data, not a blank area for rewriting its instructions.

**Implementation Details:**

```csharp
var query = new QueryDefinition(
    "SELECT c.id, c.status FROM c " +
    "WHERE c.tenantId = @tenant AND c.status = @state")
    .WithParameter("@tenant", "demo")
    .WithParameter("@state", "open");
```

The plus operator combines fixed literals, not request-provided syntax.

<a id="n10-3-2"></a>
### GetItemQueryIterator&lt;T&gt;()

**Simplest Definition:** This method creates a typed iterator for a query's results.

**How to Explain in an Interview:** I choose T from the projected JSON shape rather than always using the full item model. Creating the iterator prepares access; reading a page performs the network work. Request options set known partition scope and preferred page size. The trade-off is convenient typed deserialization versus an explicit contract that can be wrong if field names or scalar/object shape differ. I dispose iterators and pass cancellation to page reads instead of using synchronous blocking over asynchronous operations.

**Real-World Analogy or Example:** Specify whether a delivery contains full folders or small summary cards before opening the batch.

**Implementation Details:**

```csharp
using var iterator = container.GetItemQueryIterator<OrderSummary>(
    "SELECT c.id, c.status FROM c",
    requestOptions: new QueryRequestOptions
    {
        PartitionKey = new PartitionKey("demo"), MaxItemCount = 20
    });
var page = await iterator.ReadNextAsync(ct);
```

A scalar VALUE query would require a scalar T instead.

<a id="n10-3-3"></a>
### FeedIterator&lt;T&gt;

**Simplest Definition:** FeedIterator tracks progress through typed service result pages.

**How to Explain in an Interview:** I advance the iterator while HasMoreResults is true and process pages incrementally. A page may be empty or shorter than requested while more results remain, so row count is not the completion signal. The trade-off is explicit iteration versus bounded memory and cancellation. The iterator is not a stable database snapshot or a permission boundary, and concurrent modifications can affect a listing according to the service's semantics. I also avoid reading several pages concurrently from one mutable iterator.

**Real-World Analogy or Example:** Follow the clerk's continuation bookmark, not an assumption that every tray contains exactly twenty files.

**Implementation Details:** Bounded query, streamed without a growing in-memory list:

```csharp
using FeedIterator<OrderDoc> iterator =
    container.GetItemQueryIterator<OrderDoc>(
        "SELECT TOP 100 * FROM c",
        requestOptions: new QueryRequestOptions
        {
            PartitionKey = new PartitionKey("demo"), MaxItemCount = 20
        });
while (iterator.HasMoreResults)
{
    foreach (var order in await iterator.ReadNextAsync(ct))
        Console.WriteLine(order.Id);
}
```

<a id="n10-3-4"></a>
### FeedResponse&lt;T&gt;

**Simplest Definition:** FeedResponse is one query page containing typed results and page-level metadata.

**How to Explain in an Interview:** I read its Count, RequestCharge, ContinuationToken, and diagnostics alongside the results. Count is the number on this service page, not the total number matching the query. The trade-off is useful metadata versus needing to aggregate it correctly: charges sum across pages, while latency statistics require their own measurement. I keep tokens opaque and return an application pagination contract rather than leaking an entire SDK response object through an HTTP API.

**Real-World Analogy or Example:** One delivery manifest reports that batch's contents and cost, not the whole warehouse's inventory.

**Implementation Details:**

```csharp
using var iterator = container.GetItemQueryIterator<OrderSummary>(
    "SELECT TOP 20 c.id, c.status FROM c",
    requestOptions: new QueryRequestOptions
    {
        PartitionKey = new PartitionKey("demo"), MaxItemCount = 20
    });
FeedResponse<OrderSummary> page = await iterator.ReadNextAsync(ct);
Console.WriteLine($"Rows={page.Count}, RU={page.RequestCharge}");
string? next = page.ContinuationToken;
```

<a id="n10-3-5"></a>
### Parameterized Queries

**Simplest Definition:** Parameterized queries bind caller values without inserting them into executable query text.

**How to Explain in an Interview:** I parameterize tenant identifiers, statuses, and numeric limits where supported, while selecting any dynamic query structure from trusted code. I still validate input and authorize the requested scope. The trade-off is a stable safe query contract versus the false belief that parameterization automatically fixes cost or access control. A parameterized full-container scan can remain expensive, and a parameterized tenant supplied by an unauthorized caller is still the wrong data boundary.

**Real-World Analogy or Example:** Safely filling the wrong customer's form is still an authorization error.

**Implementation Details:**

```csharp
var query = new QueryDefinition(
    "SELECT TOP 20 c.id, c.status FROM c " +
    "WHERE c.tenantId = @tenant AND c.totalMinor >= @minimum")
    .WithParameter("@tenant", "demo")
    .WithParameter("@minimum", 10000L);
```

Also set the known partition in QueryRequestOptions.

<a id="n10-3-6"></a>
### LINQ Queries

**Simplest Definition:** The SDK LINQ provider translates supported expression trees into Cosmos queries.

**How to Explain in an Interview:** I use LINQ for readable typed filters when the provider supports their translation. It is not LINQ-to-Objects running arbitrary .NET methods on the server. I inspect generated query text and metrics and execute through the asynchronous feed iterator. The trade-off is refactoring support versus translation constraints and possible surprises from serialization names or unsupported expressions. I do not call AsEnumerable early and accidentally pull a large container into memory just to apply a local predicate.

**Real-World Analogy or Example:** A translator understands a supported vocabulary, not every sentence that can be written in the source language.

**Implementation Details:** Uses the root's `Microsoft.Azure.Cosmos.Linq` import and explicit JSON mappings.

```csharp
var linq = container.GetItemLinqQueryable<OrderDoc>(
    requestOptions: new QueryRequestOptions
    {
        PartitionKey = new PartitionKey("demo"), MaxItemCount = 20
    })
    .Where(o => o.Status == "open")
    .OrderByDescending(o => o.CreatedAt)
    .Take(20);
Console.WriteLine(linq.ToString());
using var iterator = linq.ToFeedIterator();
var page = await iterator.ReadNextAsync(ct);
```

Review generated text before logging if values might be sensitive.

<a id="n10-3-7"></a>
### Async Operations

**Simplest Definition:** Async operations await network I/O without blocking a thread for the entire wait.

**How to Explain in an Interview:** I await SDK methods directly and propagate the caller's cancellation token. Async does not make the database operation free or automatically parallel, and cancellation does not prove a write was never committed. The trade-off is efficient concurrency versus needing deadlines, bounded parallelism, and correct exception propagation. I avoid Result, Wait, and Task.Run around ordinary SDK I/O. For independent operations I parallelize only within downstream capacity and preserve each operation's result and failure semantics.

**Real-World Analogy or Example:** A clerk can serve other work while awaiting a courier, but the courier still has a capacity limit.

**Implementation Details:**

```csharp
using var operationDeadline =
    CancellationTokenSource.CreateLinkedTokenSource(ct);
operationDeadline.CancelAfter(TimeSpan.FromSeconds(3));
var response = await container.ReadItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId),
    cancellationToken: operationDeadline.Token);
```

Handle cancellation deliberately at the request/job boundary; do not substitute a successful empty item.

---

<a id="n10-4"></a>
## 10.4 Advanced Integration

**Simplest Definition:** Advanced integration applies transactions, partial updates, bounded bulk work, change processing, and diagnostics safely.

**How to Explain in an Interview:** I choose features from the required semantics rather than treating them as interchangeable speed options. Batch provides partition-scoped atomicity, bulk improves independent-operation throughput, patch changes paths, and change feed supports incremental consumers. ETags and retry budgets preserve correctness under concurrency and failures. The trade-off is richer capabilities versus more explicit operational contracts. I verify limits, partial failures, idempotency, and lifecycle because using an advanced API does not automatically produce a resilient application.

**Real-World Analogy or Example:** A freight company distinguishes one sealed transaction packet from many independent deliveries.

**Implementation Details:** Bulk capability is a startup option for the reused client.

```csharp
var options = new CosmosClientOptions { AllowBulkExecution = true };
```

Do not rebuild the client merely to enable it for one request.

<a id="n10-4-1"></a>
### TransactionalBatch

**Simplest Definition:** TransactionalBatch commits supported operations atomically within one container and full partition key.

**How to Explain in an Interview:** I use batch for a bounded business aggregate and related records, such as an order and outbox event. Every operation must share the complete logical key, and the response must be checked for failure. The trade-off is efficient local atomicity versus operation, payload, time, and partition limits. It is different from bulk execution, which does not make all operations one transaction. I also design retry identity because a lost acknowledgment can leave the client unsure whether the batch committed.

**Real-World Analogy or Example:** One sealed envelope is accepted as a unit rather than delivered piecemeal.

**Implementation Details:**

```csharp
using var response = await container.CreateTransactionalBatch(
        new PartitionKey(demo.TenantId))
    .CreateItem(demo)
    .CreateItem(new
    {
        id = "evt-dotnet-order-42-created", tenantId = demo.TenantId,
        type = "outbox", eventType = "OrderCreated"
    })
    .ExecuteAsync(ct);
if (!response.IsSuccessStatusCode)
    throw new InvalidOperationException($"Batch failed: {response.StatusCode}");
```

Re-running the same create batch conflicts instead of replacing existing data.

<a id="n10-4-2"></a>
### Patch Operations

**Simplest Definition:** Patch operations describe supported path-level changes such as setting, adding, removing, or incrementing values.

**How to Explain in an Interview:** I choose the operation whose semantics match the field: setting status is not the same as incrementing a counter, and adding to an array is not a whole-document merge. JSON Pointer escaping and path existence rules matter. The trade-off is a targeted payload versus path-level correctness and limits. I protect state transitions where needed and remember that a retry of an increment can apply twice unless the workflow has a suitable condition or durable idempotency mechanism.

**Real-World Analogy or Example:** Instructions to set a quantity to five differ from instructions to add five more.

**Implementation Details:** This update uses the observed version as a business precondition.

```csharp
await container.PatchItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId),
    [PatchOperation.Set("/status", "closed"),
     PatchOperation.Increment("/version", 1)],
    new PatchItemRequestOptions
    {
        FilterPredicate = "FROM c WHERE c.version = 1"
    }, ct);
```

For general caller-supplied predicates, do not interpolate unchecked syntax.

<a id="n10-4-3"></a>
### Bulk Operations

**Simplest Definition:** Bulk execution improves throughput for many independent item operations without making them one transaction.

**How to Explain in an Interview:** I enable the SDK bulk option on a long-lived client and submit bounded concurrent operations. Some can succeed while others fail, so I retain stable IDs and reconcile partial outcomes. The trade-off is throughput versus memory, throttling, and error-management complexity. I do not create an unbounded Task.WhenAll over millions of items or assume bulk makes retries safe for every mutation. Concurrency should fit RU capacity, request deadlines, and the shape of the partition distribution.

**Real-World Analogy or Example:** Many parcels share a truck, but each still has its own delivery result.

**Implementation Details:** Requires a client configured with `AllowBulkExecution = true`; synthetic creates can partially persist if the loop fails.

```csharp
var documents = Enumerable.Range(1, 20)
    .Select(i => demo with { Id = $"bulk-order-{i}" });
await Parallel.ForEachAsync(documents, new ParallelOptions
{
    MaxDegreeOfParallelism = 4,
    CancellationToken = ct
}, async (document, token) =>
{
    await container.CreateItemAsync(document,
        new PartitionKey(document.TenantId), cancellationToken: token);
});
```

Use operation-level result tracking for a production import and report partial failure explicitly.

<a id="n10-4-4"></a>
### Change Feed Processor

**Simplest Definition:** The change-feed processor coordinates incremental item-change consumption across workers.

**How to Explain in an Interview:** I use a processor for read projections and integration, with a preprovisioned lease container and a stable processor identity. Callbacks await durable work before returning, and consumers tolerate repeats after failures. The trade-off is managed distribution versus lifecycle, permissions, and replay semantics. I distinguish latest-version changes from a full audit stream and choose the supported mode explicitly. A worker that only logs the batch is an observer, not proof that business side effects are reliable.

**Real-World Analogy or Example:** Dispatchers divide routes and record progress, with repeat-safe delivery handling.

**Implementation Details:** Builds an observer only; the host must start/stop it.

```csharp
var leases = database.GetContainer("leases");
var processor = container.GetChangeFeedProcessorBuilder<OrderDoc>(
        "sdk-order-observer",
        (IReadOnlyCollection<OrderDoc> changes, CancellationToken token) =>
        {
            Console.WriteLine($"Observed {changes.Count} changes.");
            return Task.CompletedTask;
        })
    .WithInstanceName("worker-1")
    .WithLeaseContainer(leases)
    .Build();
```

See section 9 for lifecycle, lease requirements, and failure handling.

<a id="n10-4-5"></a>
### ETag Concurrency

**Simplest Definition:** ETag concurrency uses a previously observed version to prevent stale mutations.

**How to Explain in an Interview:** I return an ETag with an editable resource and require it back for protected updates or deletes. The repository passes it unchanged as an If-Match precondition. A conflict is a meaningful outcome, not a generic service outage or a reason to retry the same stale document forever. The trade-off is explicit client conflict handling versus avoiding lost updates. ETags are opaque version tokens, not timestamps, permissions, or a substitute for validating the business transition itself.

**Real-World Analogy or Example:** Save only against the exact document revision that was reviewed.

**Implementation Details:**

```csharp
var read = await container.ReadItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId), cancellationToken: ct);
await container.ReplaceItemAsync(read.Resource with { Status = "closed" },
    demo.Id, new PartitionKey(demo.TenantId),
    new ItemRequestOptions { IfMatchEtag = read.ETag }, ct);
```

If a retry is appropriate after 412, re-read and recompute rather than dropping the condition.

<a id="n10-4-6"></a>
### Retry Handling

**Simplest Definition:** Retry handling decides which failures can be repeated safely and within what total budget.

**How to Explain in an Interview:** I rely on SDK retry support for eligible transient cases and align its budget with the request deadline. Authorization, invalid documents, and stale ETags need different handling, not a universal retry loop. The trade-off is recovering from brief failures versus increasing latency and load. For uncertain write outcomes I use stable IDs or a deliberate idempotency design. I log meaningful failures and expose backpressure rather than turning all exceptions into a missing document or a successful empty response.

**Real-World Analogy or Example:** Retry a temporarily blocked delivery, not a permanently invalid address or an already completed transfer.

**Implementation Details:** Startup options, not a repository-level retry wrapper:

```csharp
var options = new CosmosClientOptions
{
    MaxRetryAttemptsOnRateLimitedRequests = 3,
    MaxRetryWaitTimeOnRateLimitedRequests = TimeSpan.FromSeconds(5)
};
```

Avoid stacked retry policies that multiply attempts across callers and service layers.

<a id="n10-4-7"></a>
### Diagnostics

**Simplest Definition:** Diagnostics provide operation evidence such as charge, duration, activity IDs, and execution details.

**How to Explain in an Interview:** I collect safe structured metadata for normal monitoring and richer diagnostics for selected slow or failed operations. I correlate the database activity ID with the application's request trace and review information sensitivity before logging raw details. The trade-off is troubleshooting depth versus telemetry volume, overhead, and privacy. I do not parse diagnostic text as a stable protocol, and I distinguish client-observed duration from server execution and the user's complete request latency.

**Real-World Analogy or Example:** A tracking receipt helps locate a delayed delivery without publishing the contents of the parcel.

**Implementation Details:**

```csharp
var response = await container.ReadItemAsync<OrderDoc>(
    demo.Id, new PartitionKey(demo.TenantId), cancellationToken: ct);
Console.WriteLine(
    $"ActivityId={response.ActivityId}, RU={response.RequestCharge}, " +
    $"ClientElapsed={response.Diagnostics.GetClientElapsedTime()}");
```

Use structured repository-standard logging in an actual host rather than unbounded console output.

---

<a id="n10-5"></a>
## 10.5 ASP.NET Core Integration

**Simplest Definition:** ASP.NET Core integration composes Cosmos access with validated configuration, authentication, authorization, HTTP contracts, and error handling.

**How to Explain in an Interview:** I separate request DTOs from stored documents, derive the data scope from trusted identity context, and register one client. Repositories preserve partition and ETag semantics, while endpoints map expected outcomes to HTTP. The trade-off is more explicit boundaries versus accidentally exposing infrastructure details or tenant-controlled access. I validate required settings at startup and test negative paths, not just happy-path CRUD. Authentication alone does not grant data permission, so the API needs an actual role or scope policy as well.

**Real-World Analogy or Example:** Reception validates the visitor and request before a trusted clerk accesses the correct archive.

**Implementation Details:** Separate host setup. Additional packages: compatible `Microsoft.Identity.Web` and JWT bearer support. Models from the root and types in the repository/error sections belong in separate files. The demo assumes **one data tenant per Entra directory**, using the validated `tid` claim as `/tenantId`. Other tenancy models need a trusted mapping.

```csharp
using Azure.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Azure.Cosmos;
using Microsoft.Identity.Web;

var builder = WebApplication.CreateBuilder(args);
string endpoint = builder.Configuration["Cosmos:Endpoint"]
    ?? throw new InvalidOperationException("Cosmos:Endpoint is required.");
builder.Services.AddSingleton(_ =>
    new CosmosClient(endpoint, new ManagedIdentityCredential()));
builder.Services.AddSingleton<Container>(services =>
    services.GetRequiredService<CosmosClient>()
        .GetContainer("interview_sandbox", "sdkOrdersDemo"));
builder.Services.AddScoped<IOrderRepository, CosmosOrderRepository>();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<CosmosFailureHandler>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(builder.Configuration.GetSection("AzureAd"));
builder.Services.Configure<JwtBearerOptions>(
    JwtBearerDefaults.AuthenticationScheme,
    options => options.MapInboundClaims = false);
builder.Services.AddAuthorization(options =>
    options.AddPolicy("OrdersAccess", policy => policy
        .RequireAuthenticatedUser()
        .RequireClaim("tid")
        .RequireClaim("roles", "Orders.ReadWrite")));
var app = builder.Build();
app.UseExceptionHandler();
app.UseAuthentication();
app.UseAuthorization();
// Insert the CRUD endpoint block below before app.Run().
app.Run();
```

Configure the API registration and deliberately assign the `Orders.ReadWrite` app role. Do not copy the console `demo` tenant into the authenticated API's partition selection.

<a id="n10-5-1"></a>
### Configuration

**Simplest Definition:** Configuration supplies environment-specific endpoints and identity settings outside the application artifact.

**How to Explain in an Interview:** I validate required settings at startup so a deployment fails clearly instead of failing unpredictably on its first database call. Endpoints and application IDs are normally nonsecret, while credentials and tokens must not be embedded in configuration committed to source. The trade-off is deployment flexibility versus configuration drift. I also distinguish an Entra tenant or API audience from a database account endpoint; mixing valid-looking identifiers can still produce authentication or routing failures.

**Real-World Analogy or Example:** The same office software receives the correct branch address and access policy at installation.

**Implementation Details:** Nonsecret configuration shape for the host:

```json
{
  "Cosmos": { "Endpoint": "https://studycosmos.documents.azure.com:443/" },
  "AzureAd": {
    "Instance": "https://login.microsoftonline.com/",
    "TenantId": "<tenant-id>",
    "ClientId": "<api-application-client-id>"
  }
}
```

Use environment variable `Cosmos__Endpoint` for an override. Replace identity placeholders and configure the expected API token audience according to the registration.

<a id="n10-5-2"></a>
### Service Registration

**Simplest Definition:** Service registration declares client lifetime and the application's data-access dependencies.

**How to Explain in an Interview:** I register one client through a singleton factory so the host owns its lifetime. Container handles can also be reused; request-specific business services can be scoped without creating new client pools. The trade-off is a little composition code versus predictable disposal and testability. I keep request state out of singletons and avoid registering an externally created disposable client without deciding who owns it. Registration does not prove that permissions, networking, or the container schema are correct.

**Real-World Analogy or Example:** A shared transport office supports many caseworkers without storing one customer's current case as global state.

**Implementation Details:** These are the relevant registrations from the host, not an additional second registration set.

```csharp
builder.Services.AddSingleton<CosmosClient>(_ =>
    new CosmosClient(endpoint, new ManagedIdentityCredential()));
builder.Services.AddSingleton<Container>(services =>
    services.GetRequiredService<CosmosClient>()
        .GetContainer("interview_sandbox", "sdkOrdersDemo"));
builder.Services.AddScoped<IOrderRepository, CosmosOrderRepository>();
```

Do not dispose an injected client inside a repository method.

<a id="n10-5-3"></a>
### Repository Layer

**Simplest Definition:** A repository exposes application-specific operations while preserving required database semantics.

**How to Explain in an Interview:** I keep the interface focused on the aggregate rather than hiding every Cosmos operation behind a generic CRUD abstraction. It carries tenant scope, cancellation, and version requirements so callers cannot accidentally drop them. Expected not-found can be a nullable result, while other failures remain explicit. The trade-off is a testable boundary versus abstraction cost. I do not make the repository promise cross-partition transactions or hide all errors as null, because that would erase information the application needs for correct HTTP behavior.

**Real-World Analogy or Example:** A records clerk accepts a complete authorized address and returns both the document and its revision.

**Implementation Details:** Uses root `OrderDoc`. Only an actual item 404 becomes a nullable read result.

```csharp
using System.Net;
using Microsoft.Azure.Cosmos;

public sealed record StoredOrder(OrderDoc Document, string ETag);

public interface IOrderRepository
{
    Task<StoredOrder?> GetAsync(string id, string tenant, CancellationToken ct);
    Task<StoredOrder> CreateAsync(OrderDoc document, CancellationToken ct);
    Task<StoredOrder> ReplaceAsync(
        OrderDoc document, string etag, CancellationToken ct);
    Task DeleteAsync(string id, string tenant, string etag, CancellationToken ct);
}

public sealed class CosmosOrderRepository(Container container) : IOrderRepository
{
    public async Task<StoredOrder?> GetAsync(
        string id, string tenant, CancellationToken ct)
    {
        try
        {
            var response = await container.ReadItemAsync<OrderDoc>(
                id, new PartitionKey(tenant), cancellationToken: ct);
            return new(response.Resource, response.ETag);
        }
        catch (CosmosException ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task<StoredOrder> CreateAsync(OrderDoc document, CancellationToken ct)
    {
        var response = await container.CreateItemAsync(document,
            new PartitionKey(document.TenantId), cancellationToken: ct);
        return new(response.Resource, response.ETag);
    }

    public async Task<StoredOrder> ReplaceAsync(
        OrderDoc document, string etag, CancellationToken ct)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(etag);
        var response = await container.ReplaceItemAsync(document, document.Id,
            new PartitionKey(document.TenantId),
            new ItemRequestOptions { IfMatchEtag = etag }, ct);
        return new(response.Resource, response.ETag);
    }

    public async Task DeleteAsync(
        string id, string tenant, string etag, CancellationToken ct)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(etag);
        await container.DeleteItemAsync<OrderDoc>(id, new PartitionKey(tenant),
            new ItemRequestOptions { IfMatchEtag = etag }, ct);
    }
}
```

The repository does not authorize arbitrary tenant strings; its endpoint/service caller must derive them from trusted context.

<a id="n10-5-4"></a>
### CRUD Web API

**Simplest Definition:** CRUD endpoints map validated HTTP requests to authorized create, read, update, and delete operations.

**How to Explain in an Interview:** I generate IDs server-side, derive tenant scope from validated identity, validate request DTOs, and keep storage-only fields out of caller control. Reads return an ETag, and mutations require an If-Match version so stale edits do not silently win. The trade-off is an explicit client contract versus predictable conflict behavior. I return meaningful status codes and rely on a centralized handler for dependency errors rather than catching everything and returning empty data. Each endpoint still needs business-specific permissions and rules.

**Real-World Analogy or Example:** A service desk accepts only the fields a customer may change and checks the current form revision.

**Implementation Details:** Insert before `app.Run()` in the host; put DTOs in separate files. The example uses one assigned role for all demo operations and a bounded fixed-currency amount.

```csharp
var orders = app.MapGroup("/orders").RequireAuthorization("OrdersAccess");

orders.MapGet("/{id:guid}", async (
    Guid id, System.Security.Claims.ClaimsPrincipal user,
    HttpContext context, IOrderRepository repository, CancellationToken ct) =>
{
    string tenant = user.FindFirst("tid")?.Value
        ?? throw new InvalidOperationException("Validated tid claim is required.");
    var stored = await repository.GetAsync(id.ToString("D"), tenant, ct);
    if (stored is null) return Results.NotFound();
    context.Response.Headers.ETag = stored.ETag;
    return Results.Ok(stored.Document);
});

orders.MapPost("/", async (
    CreateOrderInput input, System.Security.Claims.ClaimsPrincipal user,
    HttpContext context, IOrderRepository repository, CancellationToken ct) =>
{
    if (input.TotalMinor is <= 0 or > 1_000_000_000)
        return Results.BadRequest(new { Error = "TotalMinor is outside the allowed range." });
    string tenant = user.FindFirst("tid")?.Value
        ?? throw new InvalidOperationException("Validated tid claim is required.");
    var document = new OrderDoc(Guid.NewGuid().ToString("D"), tenant, "open",
        input.TotalMinor, DateTimeOffset.UtcNow, 1);
    var stored = await repository.CreateAsync(document, ct);
    context.Response.Headers.ETag = stored.ETag;
    return Results.Created($"/orders/{document.Id}", stored.Document);
});

orders.MapPut("/{id:guid}", async (
    Guid id, UpdateOrderInput input,
    System.Security.Claims.ClaimsPrincipal user, HttpContext context,
    IOrderRepository repository, CancellationToken ct) =>
{
    if (!TryReadStrongETag(context.Request, out string etag))
        return Results.Problem(statusCode: 428, title: "A specific If-Match version is required.");
    if (input.Status is not ("open" or "closed")
        || input.TotalMinor is <= 0 or > 1_000_000_000)
        return Results.BadRequest(new { Error = "Invalid order fields." });
    string tenant = user.FindFirst("tid")?.Value
        ?? throw new InvalidOperationException("Validated tid claim is required.");
    var current = await repository.GetAsync(id.ToString("D"), tenant, ct);
    if (current is null) return Results.NotFound();
    var changed = current.Document with
    {
        Status = input.Status, TotalMinor = input.TotalMinor,
        Version = checked(current.Document.Version + 1)
    };
    var stored = await repository.ReplaceAsync(changed, etag, ct);
    context.Response.Headers.ETag = stored.ETag;
    return Results.Ok(stored.Document);
});

orders.MapDelete("/{id:guid}", async (
    Guid id, System.Security.Claims.ClaimsPrincipal user,
    HttpContext context, IOrderRepository repository, CancellationToken ct) =>
{
    if (!TryReadStrongETag(context.Request, out string etag))
        return Results.Problem(statusCode: 428, title: "A specific If-Match version is required.");
    string tenant = user.FindFirst("tid")?.Value
        ?? throw new InvalidOperationException("Validated tid claim is required.");
    await repository.DeleteAsync(id.ToString("D"), tenant, etag, ct);
    return Results.NoContent();
});

static bool TryReadStrongETag(HttpRequest request, out string etag)
{
    etag = request.Headers.IfMatch.ToString();
    return System.Net.Http.Headers.EntityTagHeaderValue.TryParse(etag, out var parsed)
        && !parsed.IsWeak && parsed.Tag != "*";
}
```

```csharp
public sealed record CreateOrderInput(long TotalMinor);
public sealed record UpdateOrderInput(string Status, long TotalMinor);
```

The helper rejects missing, malformed, multiple, weak, and wildcard ETags rather than weakening the version contract. Add permitted state-transition rules and ownership within a directory where the domain requires them; a valid role is not automatically permission to read every customer's order.

<a id="n10-5-5"></a>
### Managed Identity

**Simplest Definition:** Managed identity authenticates the deployed API to Cosmos without storing a database password.

**How to Explain in an Interview:** I enable the intended identity on the Azure host, assign the minimum Cosmos data role at the proper scope, and ensure the network path works. The SDK then requests tokens through that identity. The trade-off is less secret rotation versus explicit deployment setup and lifecycle. A system-assigned identity may change with host replacement, and a user-assigned setup needs explicit selection. The API's user token and its database workload token are different credentials with different audiences and permissions.

**Real-World Analogy or Example:** A service employee uses a company badge to access the archive on behalf of an authorized customer.

**Implementation Details:** This is the credential used once in the host's client factory.

```csharp
var credential = new ManagedIdentityCredential();
```

Local development needs an explicitly authorized developer alternative. Do not store an account key simply to make the cloud-only credential work on a laptop.

<a id="n10-5-6"></a>
### Error Handling

**Simplest Definition:** Error handling preserves meaningful outcomes while hiding sensitive infrastructure details from API callers.

**How to Explain in an Interview:** I distinguish missing items, conflicts, stale versions, throttling, and unexpected dependency failures. I log safe correlation metadata and map expected outcomes to documented HTTP responses. The trade-off is a deliberate error contract versus leaking raw SDK messages or erasing every failure as not-found. I preserve cancellation and avoid broad success fallbacks. If Cosmos denies the application's own credential, that is a server dependency/configuration problem, not necessarily proof that the API caller lacks a business permission.

**Real-World Analogy or Example:** A service desk reports an unavailable records system without exposing internal keys or blaming the customer for the clerk's expired badge.

**Implementation Details:** Registered by the host. This handler handles Cosmos exceptions only; standard exception middleware handles other failures.

```csharp
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Cosmos;

public sealed class CosmosFailureHandler(
    ILogger<CosmosFailureHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken ct)
    {
        if (exception is not CosmosException error) return false;
        int status = (int)error.StatusCode switch
        {
            404 => 404,
            409 => 409,
            412 => 412,
            429 => 429,
            _ => 503
        };
        logger.LogWarning(
            "Cosmos operation failed. Status={Status}, ActivityId={ActivityId}",
            (int)error.StatusCode, error.ActivityId);
        context.Response.StatusCode = status;
        if (status == 429 && error.RetryAfter is { } retryAfter)
            context.Response.Headers.RetryAfter =
                Math.Ceiling(retryAfter.TotalSeconds)
                    .ToString(System.Globalization.CultureInfo.InvariantCulture);
        await context.Response.WriteAsJsonAsync(new ProblemDetails
        {
            Status = status,
            Title = status switch
            {
                404 => "Order not found.",
                409 => "Order conflict.",
                412 => "Order changed; refresh before retrying.",
                429 => "Database capacity is temporarily limited.",
                _ => "Database dependency is unavailable."
            }
        }, cancellationToken: ct);
        return true;
    }
}
```

Do not include tokens, full documents, or raw exception diagnostics in the public problem response.

<a id="n10-5-7"></a>
### Unit Testing

**Simplest Definition:** Unit tests check application decisions and request contracts without depending on a live database.

**How to Explain in an Interview:** I test business validation, tenant propagation, ETag requirements, and error mapping through narrow boundaries. Mocks can verify that the repository forwards a concurrency condition, but they cannot prove Cosmos query translation, partition behavior, or real 429 handling. The trade-off is fast focused feedback versus limited fidelity. I add emulator or sandbox integration tests for service semantics and keep their credentials and data isolated. A mocked success response is not evidence that the actual database accepted the same request.

**Real-World Analogy or Example:** A rehearsal checks the clerk follows the version rule; a live drill checks the archive enforces it.

**Implementation Details:** Illustrative xUnit/Moq test of the repository's ETag and tenant boundary, using the root record and repository types.

```csharp
using Microsoft.Azure.Cosmos;
using Moq;
using Xunit;

public sealed class RepositoryTests
{
    [Fact]
    public async Task Replace_preserves_tenant_and_expected_version()
    {
        var document = new OrderDoc("id-1", "tenant-a", "closed",
            100, DateTimeOffset.UnixEpoch, 2);
        var response = new Mock<ItemResponse<OrderDoc>>();
        response.SetupGet(r => r.Resource).Returns(document);
        response.SetupGet(r => r.ETag).Returns("\"v2\"");
        var container = new Mock<Container>();
        container.Setup(c => c.ReplaceItemAsync(
            document, document.Id, new PartitionKey("tenant-a"),
            It.Is<ItemRequestOptions>(o => o.IfMatchEtag == "\"v1\""),
            CancellationToken.None)).ReturnsAsync(response.Object);
        var repository = new CosmosOrderRepository(container.Object);

        var stored = await repository.ReplaceAsync(
            document, "\"v1\"", CancellationToken.None);

        Assert.Equal("\"v2\"", stored.ETag);
        container.Verify(c => c.ReplaceItemAsync(
            document, document.Id, new PartitionKey("tenant-a"),
            It.Is<ItemRequestOptions>(o => o.IfMatchEtag == "\"v1\""),
            CancellationToken.None), Times.Once);
    }
}
```

This test fails if the repository loses the tenant key or ETag. Separately test missing/stale versions and real API authorization with integration tests; examples here have not been compiled or run.

**References:** [.NET SDK practices](https://learn.microsoft.com/azure/cosmos-db/nosql/best-practice-dotnet), [SDK source and API](https://learn.microsoft.com/dotnet/api/microsoft.azure.cosmos), [item operations](https://learn.microsoft.com/azure/cosmos-db/nosql/how-to-dotnet-create-item), [LINQ](https://learn.microsoft.com/azure/cosmos-db/nosql/query/linq-to-sql), [transactional batch](https://learn.microsoft.com/azure/cosmos-db/nosql/transactional-batch), [patch](https://learn.microsoft.com/azure/cosmos-db/partial-document-update), [protected web APIs](https://learn.microsoft.com/entra/identity-platform/scenario-protected-web-api-overview).
