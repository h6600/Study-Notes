Notes are prepared by Harshal Dhake

<pre>
<a href="#advanced-csharp">9. ADVANCED C#</a>
│   │
│   ├── <a href="#advanced-language-features">9.1 Advanced Language Features</a>
│   │   ├── <a href="#pattern-matching">Pattern Matching</a>
│   │   ├── <a href="#switch-expressions">Switch Expressions</a>
│   │   ├── <a href="#records">Records</a>
│   │   ├── <a href="#deconstruction">Deconstruction</a>
│   │   ├── <a href="#tuples">Tuples</a>
│   │   ├── <a href="#extension-methods">Extension Methods</a>
│   │   ├── <a href="#local-functions">Local Functions</a>
│   │   └── <a href="#attributes">Attributes</a>
│   │
│   ├── <a href="#reflection">9.2 Reflection</a>
│   │   ├── <a href="#type-class">Type Class</a>
│   │   ├── <a href="#assembly">Assembly</a>
│   │   ├── <a href="#gettype">GetType()</a>
│   │   ├── <a href="#getmethods">GetMethods()</a>
│   │   ├── <a href="#getproperties">GetProperties()</a>
│   │   └── <a href="#dynamic-object-creation">Dynamic Object Creation</a>
│   │
│   ├── <a href="#advanced-memory-concepts">9.3 Advanced Memory Concepts</a>
│   │   ├── <a href="#span-t">Span&lt;T&gt;</a>
│   │   ├── <a href="#readonlyspan-t">ReadOnlySpan&lt;T&gt;</a>
│   │   ├── <a href="#memory-t">Memory&lt;T&gt;</a>
│   │   ├── <a href="#ref-struct">ref struct</a>
│   │   ├── <a href="#ref-return">ref return</a>
│   │   ├── <a href="#unsafe-code">unsafe Code</a>
│   │   └── <a href="#pointers">Pointers</a>
│   │
│   └── <a href="#performance-optimization">9.4 Performance Optimization</a>
│       ├── <a href="#memory-allocation">Memory Allocation</a>
│       ├── <a href="#garbage-collection-tuning">Garbage Collection Tuning</a>
│       ├── <a href="#benchmarking">Benchmarking</a>
│       ├── <a href="#profiling">Profiling</a>
│       ├── <a href="#caching">Caching</a>
│       └── <a href="#performance-best-practices">Performance Best Practices</a>
│
</pre>

<a id="advanced-csharp"></a>
# 9. ADVANCED C#

**Simplest Definition:** Advanced C# combines expressive language features, runtime inspection, memory control, and evidence-based performance work.

**How to Explain in an Interview:** I think of advanced C# as choosing the right level of abstraction rather than using the most complicated syntax. Records and patterns can make business rules clearer, while spans can reduce copying in measured hot paths. Reflection helps when types are discovered at runtime, but it introduces deployment and performance constraints. I start with readable, safe code, measure realistic workloads, and introduce specialized techniques only when their benefits justify the extra lifetime rules, testing effort, and maintenance cost.

**Real-World Analogy or Example:** A toolbox includes precision instruments, but a normal screwdriver remains the right tool for most screws.

**Implementation Details:** Every C# fence in this document is an **independent console `Program.cs`**, targeting **C# 12 / .NET 8**, with nullable reference types enabled. Imports are explicit; examples use only the BCL. Unsafe examples additionally require `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` in the project. XML settings are instructions, not installation steps.

```csharp
using System;

ReadOnlySpan<char> input = "invoice:42".AsSpan();
int separator = input.IndexOf(':');
if (separator >= 0 &&
    int.TryParse(input[(separator + 1)..], out int id))
{
    Console.WriteLine($"Invoice {id}");
}
```

Parsing uses a view rather than allocating a substring. The interpolated output still allocates; this is not an allocation-free program.

<a id="advanced-language-features"></a>
## 9.1 Advanced Language Features

**Simplest Definition:** These features express common data transformations and decisions with less repetitive code.

**How to Explain in an Interview:** I use modern language features to make intent visible. A record can describe a value, a pattern can validate its shape, and a switch expression can translate it into a result. These constructs are useful when they remove accidental complexity from ordinary business logic. They do not replace good domain modeling or error handling. My trade-off is readability for the whole team: I prefer a short, explicit expression over clever nesting, and I check equality and null behavior instead of assuming concise syntax guarantees correctness.

**Real-World Analogy or Example:** An order-routing rule reads like a concise decision card instead of a pile of procedural instructions.

**Implementation Details:**

```csharp
using System;

var order = new Order(120m, true);
string route = order switch
{
    { Paid: false } => "Await payment",
    { Total: >= 100m } => "Priority",
    _ => "Standard"
};
Console.WriteLine(route);

public sealed record Order(decimal Total, bool Paid);
```

The first matching arm wins, so unpaid orders cannot accidentally take the priority route. Patterns describe decisions, not validation of all possible domain invariants.

<a id="pattern-matching"></a>
### Pattern Matching

**Simplest Definition:** Pattern matching tests a value's type, structure, or relationship to constants and can extract values.

**How to Explain in an Interview:** I use pattern matching when a decision depends on both what a value is and what data it contains. It combines checks that would otherwise be scattered across casts, null guards, and comparisons. Property and relational patterns are particularly useful at application boundaries. The trade-off is that complex nested patterns can become harder to read than named predicates. I keep rules small, remember that null does not match an ordinary property pattern, and avoid using type switches as a substitute for appropriate polymorphism.

**Real-World Analogy or Example:** A mail sorter recognizes both the package type and whether its weight qualifies for a particular lane.

**Implementation Details:**

```csharp
using System;

object? candidate = new Parcel(3.5m);
if (candidate is Parcel { WeightKg: > 0m and <= 5m } parcel)
{
    Console.WriteLine($"Small parcel: {parcel.WeightKg} kg");
}
else
{
    Console.WriteLine("Not an eligible parcel");
}

public sealed record Parcel(decimal WeightKg);
```

The variable `parcel` is definitely assigned only in the matching branch. A null candidate safely takes the `else` branch.

<a id="switch-expressions"></a>
### Switch Expressions

**Simplest Definition:** A switch expression selects and returns one value from ordered pattern-based arms.

**How to Explain in an Interview:** I reach for a switch expression when I need to map an input into a result without maintaining a mutable temporary variable. It is useful for status translation, pricing bands, and other compact decision tables. Arms are evaluated in order, and guards can refine a pattern. The main trade-off is that large expressions become difficult to debug and should move into named methods. I provide an intentional fallback or exception because an unhandled runtime value can otherwise cause a switch expression to fail.

**Real-World Analogy or Example:** A shipping tariff table maps package weight directly to a charge.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Shipping(2.5m));

static decimal Shipping(decimal kilograms) => kilograms switch
{
    <= 0m => throw new ArgumentOutOfRangeException(nameof(kilograms)),
    <= 1m => 4m,
    <= 5m => 8m,
    _ => 15m
};
```

Decimal ranges are covered by the final arm. With enums, a fallback is still important because callers can cast undefined numeric values.

<a id="records"></a>
### Records

**Simplest Definition:** Records provide compiler-generated value-oriented equality and convenient copying syntax.

**How to Explain in an Interview:** I use records for data whose identity is defined mainly by its values, such as messages, query results, and configuration snapshots. The compiler supplies equality, useful formatting, and support for nondestructive updates with a with expression. A record class is still a reference type, and its members are not automatically deeply immutable. That is the important trade-off: concise value semantics can be misleading when properties contain mutable collections. For entities with lifecycle identity or complicated invariants, an ordinary class may communicate the model more clearly.

**Real-World Analogy or Example:** Two address labels can have equal contents even when they are printed on different pieces of paper.

**Implementation Details:**

```csharp
using System;

var original = new Address("Pune", "411001");
var moved = original with { PostalCode = "411002" };
Console.WriteLine(original == new Address("Pune", "411001")); // True
Console.WriteLine(ReferenceEquals(original, moved)); // False
Console.WriteLine(original.PostalCode); // 411001

public sealed record Address(string City, string PostalCode);
```

`with` performs a shallow copy. An array-valued property would share the same array unless explicitly copied, and array equality is not element-by-element by default.

<a id="deconstruction"></a>
### Deconstruction

**Simplest Definition:** Deconstruction assigns the components of a value to separate local variables.

**How to Explain in an Interview:** Deconstruction is a convenient way to unpack a small result when the individual components matter more than the wrapper. Tuples support it naturally, records can generate it, and custom types can expose a Deconstruct method. It is useful for coordinates, dictionary entries, and small multi-value computations. The trade-off is that position becomes part of the reading experience, so a long list of outputs is fragile. I use meaningful variable names, discard irrelevant components explicitly, and prefer property access when it is clearer.

**Real-World Analogy or Example:** Opening a labeled kit and placing its two useful tools on the workbench.

**Implementation Details:**

```csharp
using System;

var point = new Point(3, 4);
var (x, y) = point;
Console.WriteLine(x * x + y * y);

public readonly struct Point(int x, int y)
{
    public void Deconstruct(out int first, out int second)
    {
        first = x;
        second = y;
    }
}
```

The compiler resolves the accessible `Deconstruct` method by its output parameters. Deconstruction is not runtime reflection and does not change ownership of referenced components.

<a id="tuples"></a>
### Tuples

**Simplest Definition:** A tuple groups a small, ordered set of values without declaring a dedicated type.

**How to Explain in an Interview:** I use named tuples for small local results, such as returning both a minimum and a maximum. Modern C# tuple syntax normally uses ValueTuple structs, so creating a tuple does not inherently create a separate heap object. Element names improve source readability, but they do not establish a strong domain contract or distinct runtime type. The trade-off is convenience versus clarity as APIs grow. For public contracts, validation rules, or many fields, I usually introduce a named record or class instead.

**Real-World Analogy or Example:** A quick note containing a temperature's low and high readings.

**Implementation Details:**

```csharp
using System;

var bounds = Bounds(new[] { 8, 2, 9 });
Console.WriteLine($"{bounds.Min}..{bounds.Max}");

static (int Min, int Max) Bounds(ReadOnlySpan<int> values)
{
    if (values.IsEmpty) throw new ArgumentException("Values required.");
    int min = values[0], max = values[0];
    foreach (int value in values)
        (min, max) = (Math.Min(min, value), Math.Max(max, value));
    return (min, max);
}
```

The result contains two integers by value. Boxing a tuple into `object` can allocate; a tuple containing references copies those references, not their objects.

<a id="extension-methods"></a>
### Extension Methods

**Simplest Definition:** Extension methods are static methods callable with instance-style syntax on an existing type.

**How to Explain in an Interview:** Extension methods let me add discoverable helper operations without modifying or inheriting from the original type. LINQ is the familiar example, but the same technique works for focused domain utilities. Resolution happens at compile time, so extensions do not add virtual behavior or grant access to private state. Their trade-off is discoverability versus namespace clutter and surprising naming collisions. I keep them cohesive, import their namespace explicitly, and remember that an applicable instance method takes precedence over an extension with the same name.

**Real-World Analogy or Example:** A detachable measuring guide adds convenience to a tool without changing the tool's internal mechanism.

**Implementation Details:**

```csharp
using System;

Console.WriteLine("  Ada   Lovelace ".CollapseSpaces());

public static class TextExtensions
{
    public static string CollapseSpaces(this string value)
    {
        ArgumentNullException.ThrowIfNull(value);
        return string.Join(" ",
            value.Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }
}
```

The call is compiled as a static call. A null receiver can reach an extension method, so the method explicitly validates it. This helper allocates; it is not a hot-path optimization.

<a id="local-functions"></a>
### Local Functions

**Simplest Definition:** A local function is a named method declared inside another method or local scope.

**How to Explain in an Interview:** I use local functions to give a small algorithm step a meaningful name without expanding the containing type's public or private surface. They are useful for validation helpers, recursive traversal, and calculations used only in one operation. Unlike a delegate variable, a local function can often be called directly without allocating a delegate. Capturing surrounding variables still requires care, especially when delegates escape. A static local function prevents captures and makes dependencies explicit, which is a useful trade-off when clarity matters more than brevity.

**Real-World Analogy or Example:** A recipe includes a short sauce-making instruction that is meaningful only within that recipe.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Total(100m, 0.18m));

static decimal Total(decimal subtotal, decimal taxRate)
{
    if (subtotal < 0m || taxRate < 0m)
        throw new ArgumentOutOfRangeException(nameof(subtotal));
    return subtotal + Tax(subtotal, taxRate);

    static decimal Tax(decimal amount, decimal rate) => amount * rate;
}
```

`Tax` cannot capture the surrounding parameters because it is static. Local functions are not inherently asynchronous or lazily evaluated.

<a id="attributes"></a>
### Attributes

**Simplest Definition:** Attributes attach structured metadata to code elements for tools or runtime consumers to inspect.

**How to Explain in an Interview:** An attribute declares information about a type or member; it does not execute a policy just by existing. Compilers, frameworks, source generators, or my own code decide how to interpret it. I use attributes for concerns such as serialization contracts or endpoint metadata when the consuming mechanism is explicit. The trade-off is a declarative surface that can hide behavior elsewhere. Reflection-based consumers also need trimming and Native AOT planning, while source-generated consumers can move discovery to build time and improve deployment predictability.

**Real-World Analogy or Example:** A fragile sticker describes a package, but a handler must actually read and honor it.

**Implementation Details:**

```csharp
using System;
using System.Reflection;

var metadata = typeof(CreateInvoice).GetCustomAttribute<AuditAttribute>();
Console.WriteLine(metadata?.Action);

[AttributeUsage(AttributeTargets.Class, Inherited = false)]
public sealed class AuditAttribute(string action) : Attribute
{
    public string Action { get; } = action;
}

[Audit("invoice-created")]
public sealed class CreateInvoice { }
```

Reading custom attributes may instantiate attribute objects and run their constructors. Keep constructors side-effect free. Dynamically discovered attribute targets may need preservation annotations or generated metadata when publishing trimmed/AOT.

<a id="reflection"></a>
## 9.2 Reflection

**Simplest Definition:** Reflection inspects runtime type metadata and can access members dynamically.

**How to Explain in an Interview:** Reflection is useful when code must work with types it did not statically name, such as a serializer, diagnostic tool, or controlled plugin system. I can inspect constructors, properties, and methods, then choose an operation at runtime. The cost is weaker compile-time checking, metadata lookup overhead, and deployment sensitivity. I prefer ordinary interfaces or generated code when the type set is known. If reflection is necessary, I constrain the allowed types, cache only bounded metadata, and test the actual trimmed or Native AOT publish configuration.

**Real-World Analogy or Example:** A building inspector reads a blueprint rather than relying on a previously memorized room layout.

**Implementation Details:**

```csharp
using System;
using System.Reflection;

Type model = typeof(Invoice);
foreach (PropertyInfo property in model.GetProperties(
    BindingFlags.Instance | BindingFlags.Public))
{
    Console.WriteLine($"{property.Name}: {property.PropertyType.Name}");
}

public sealed record Invoice(int Number, decimal Total);
```

This uses a statically visible type. Runtime-selected types require separate preservation analysis; broad assembly scanning can trigger trim warnings. Never suppress warnings without proving the required metadata is retained.

```mermaid
flowchart LR
    Known["Known type set"] --> Generated["Interfaces or generated code"]
    Dynamic["Runtime-selected type"] --> Allowlist["Allowlisted metadata"]
    Allowlist --> Inspect["Inspect and validate"]
    Inspect --> Publish["Test trimmed / AOT publish"]
```

<a id="type-class"></a>
### Type Class

**Simplest Definition:** `System.Type` represents metadata describing a runtime type.

**How to Explain in an Interview:** Type is the entry point when I need to ask structural questions about a runtime type, such as whether it implements an interface or has generic arguments. I use typeof when the type is known in source and GetType when I have an instance. A Type object describes a type, not an instance of that type. The trade-off is that runtime checks can move errors later than ordinary generic constraints. I prefer assignability checks over comparing type-name strings, especially across inheritance and generic types.

**Real-World Analogy or Example:** A vehicle specification sheet describes every vehicle of that model, not one particular car.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

Type type = typeof(List<int>);
Console.WriteLine(type.IsGenericType);
Console.WriteLine(type.GetGenericTypeDefinition() == typeof(List<>));
Console.WriteLine(typeof(IEnumerable<int>).IsAssignableFrom(type));
foreach (Type argument in type.GetGenericArguments())
    Console.WriteLine(argument.Name);
```

`IsAssignableFrom` asks whether a value of the argument type can be assigned to the receiver type. Generic metadata availability under AOT does not imply arbitrary closed generic code can be generated at runtime.

<a id="assembly"></a>
### Assembly

**Simplest Definition:** An assembly is a deployment and metadata unit containing managed types and associated resources.

**How to Explain in an Interview:** I think of an assembly as the runtime's packaged unit of managed code and metadata, typically a DLL. Reflection can inspect its identity and discover types, which is useful for diagnostics or carefully controlled extensibility. It is different from a namespace, which is only a naming organization. The trade-off is that loading assemblies adds dependency, versioning, and trust concerns. I do not load arbitrary uploaded binaries, and I avoid relying on physical assembly paths because single-file publishing and other deployment modes can change those assumptions.

**Real-World Analogy or Example:** A library volume contains many chapters; a namespace is more like a subject label that can span multiple volumes.

**Implementation Details:**

```csharp
using System;
using System.Reflection;

Assembly assembly = typeof(AssemblyMarker).Assembly;
AssemblyName identity = assembly.GetName();
Console.WriteLine(identity.Name);
Console.WriteLine(identity.Version);
Console.WriteLine(assembly == Assembly.GetExecutingAssembly());

public sealed class AssemblyMarker { }
```

This inspects an already loaded application assembly. Broad `GetTypes()` discovery can fail with `ReflectionTypeLoadException` when dependencies are missing and is trimming-sensitive. Native AOT does not support arbitrary dynamic managed assembly loading.

<a id="gettype"></a>
### GetType()

**Simplest Definition:** `object.GetType()` returns the actual runtime type of a non-null object.

**How to Explain in an Interview:** GetType answers the exact runtime-type question, whereas typeof names a type directly in source. This matters when a base-class variable refers to a derived object. I use it for diagnostics or metadata inspection, but usually use an is pattern when I want to accept a type and its subtypes. The trade-off is that exact comparisons can make code brittle against inheritance or generated proxies. I also distinguish object.GetType from Type.GetType, which resolves a type name and introduces separate loading and deployment concerns.

**Real-World Analogy or Example:** A badge may say employee, while a personnel record identifies the actual role as engineer.

**Implementation Details:**

```csharp
using System;

Animal animal = new Dog();
Console.WriteLine(animal.GetType() == typeof(Dog)); // True
Console.WriteLine(animal.GetType() == typeof(Animal)); // False
Console.WriteLine(animal is Animal); // True
Animal? absent = null;
Console.WriteLine(absent?.GetType().Name ?? "missing");

public abstract class Animal { }
public sealed class Dog : Animal { }
```

Calling `GetType()` directly on null throws. The null-conditional expression avoids that call. Exact identity is not interchangeable with assignability.

<a id="getmethods"></a>
### GetMethods()

**Simplest Definition:** `Type.GetMethods()` returns method metadata selected by binding flags.

**How to Explain in an Interview:** GetMethods is useful when building tooling that must inspect available operations rather than invoke a known interface directly. Binding flags control visibility and whether I inspect static or instance methods, and DeclaredOnly can exclude inherited members. I never assume the returned order is a meaningful application contract. The trade-off is losing compiler-checked invocation and paying discovery costs. I select overloads by signature, validate the target, and consider a cached delegate for repeated calls, while keeping metadata caches bounded and deployment requirements explicit.

**Real-World Analogy or Example:** Reading a machine's supported command list before deciding which command signature is appropriate.

**Implementation Details:**

```csharp
using System;
using System.Reflection;

foreach (MethodInfo method in typeof(Calculator).GetMethods(
    BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly))
    Console.WriteLine(method.Name);

MethodInfo add = typeof(Calculator).GetMethod(
    nameof(Calculator.Add), new[] { typeof(int), typeof(int) })!;
Console.WriteLine(add.Invoke(new Calculator(), new object[] { 2, 3 }));

public sealed class Calculator
{
    public int Add(int left, int right) => left + right;
}
```

`Invoke` boxes value arguments/results and wraps target exceptions in `TargetInvocationException`. Dynamic type inputs need public-method preservation, for example appropriate `DynamicallyAccessedMembers` annotations.

<a id="getproperties"></a>
### GetProperties()

**Simplest Definition:** `Type.GetProperties()` returns property metadata, including accessors, property types, and index parameters.

**How to Explain in an Interview:** I use GetProperties for generic inspection tools and controlled mapping scenarios, not as the default way to access a known model. A property is behavior behind accessor methods, so reading it can execute code or throw. Public discovery can also return indexers and properties without a public getter, which need explicit handling. The trade-off is flexibility versus hidden execution and runtime errors. I filter precisely, avoid logging secrets, and preserve required metadata when types reach the inspector through runtime rather than static references.

**Real-World Analogy or Example:** An instrument panel exposes readings, but pressing a read button may still trigger work inside the machine.

**Implementation Details:**

```csharp
using System;
using System.Reflection;

var sample = new Reading(23);
foreach (PropertyInfo property in typeof(Reading).GetProperties(
    BindingFlags.Public | BindingFlags.Instance))
{
    if (property.GetIndexParameters().Length != 0 ||
        property.GetMethod?.IsPublic != true) continue;
    Console.WriteLine($"{property.Name}={property.GetValue(sample)}");
}

public sealed record Reading(int Celsius);
```

This logs an explicitly safe toy model. Production inspectors should allowlist fields, handle accessor failures deliberately, and never assume property inspection is a harmless memory read.

<a id="dynamic-object-creation"></a>
### Dynamic Object Creation

**Simplest Definition:** Dynamic object creation selects a type or factory at runtime and produces an instance.

**How to Explain in an Interview:** Sometimes configuration selects which implementation to construct, so creation cannot be a single fixed new expression at the call site. I prefer a registry of trusted factories because it keeps the allowed implementations explicit and works predictably with trimming and AOT. Activator can construct a selected Type when reflection is genuinely required, but constructors and dependencies still need validation. The trade-off is runtime flexibility versus compile-time guarantees and security. I never treat an arbitrary type name supplied by an untrusted caller as permission to activate code.

**Real-World Analogy or Example:** A menu lets customers choose approved dishes, not enter arbitrary instructions for the kitchen to execute.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var factories = new Dictionary<string, Func<IExporter>>(StringComparer.Ordinal)
{
    ["csv"] = static () => new CsvExporter()
};
string requested = "csv";
if (!factories.TryGetValue(requested, out var factory))
    throw new ArgumentException("Unsupported format.");
Console.WriteLine(factory().Export());

public interface IExporter { string Export(); }
public sealed class CsvExporter : IExporter
{
    public string Export() => "id,total";
}
```

The allowlist avoids arbitrary activation and roots the implementation statically. `Activator.CreateInstance` with dynamic inputs requires preserved constructors; Native AOT cannot generate arbitrary missing runtime code.

<a id="advanced-memory-concepts"></a>
## 9.3 Advanced Memory Concepts

**Simplest Definition:** These concepts control how code views, shares, owns, and accesses memory.

**How to Explain in an Interview:** I separate a memory view from the storage that owns the data. A span gives fast synchronous access to a contiguous region, while Memory can be stored and passed through asynchronous code. Neither automatically owns the buffer. This distinction matters for pooling, where a reference may still exist after the storage has been returned for reuse. The trade-off is fewer copies and allocations in exchange for stricter lifetime reasoning. I keep ownership explicit, stay in safe code when possible, and measure whether the added complexity helps.

**Real-World Analogy or Example:** A hotel key gives access to a room but does not mean you own the room after checkout.

**Implementation Details:**

```csharp
using System;
using System.Buffers;

using IMemoryOwner<byte> owner = MemoryPool<byte>.Shared.Rent(16);
Memory<byte> message = owner.Memory[..16];
message.Span.Clear();
message.Span[0] = 42;
Console.WriteLine(message.Span[0]);
```

The owner may rent more than requested, so slice to the logical length. Do not retain or use `message` after `owner.Dispose()`.

| Construct | Heap-storable view? | Writable through view? | Owns storage? |
|---|---|---|---|
| `Span<T>` | No | Yes | No |
| `ReadOnlySpan<T>` | No | No | No |
| `Memory<T>` | Yes | Via `.Span` | No |
| `IMemoryOwner<T>` | Yes | Usually via `.Memory` | Controls rented lifetime |

<a id="span-t"></a>
### Span&lt;T&gt;

**Simplest Definition:** `Span<T>` is a stack-restricted view over contiguous memory that supports safe indexed access and slicing.

**How to Explain in an Interview:** Span lets me operate on part of an array, stack buffer, or other contiguous storage without copying it. It is useful in parsing and buffer processing where allocation shows up in measurements. The span itself does not imply that the underlying data is on the stack, and it does not own that data. In our C# twelve baseline it cannot be a normal class field, be boxed, or be a local in an async method. Those restrictions are the trade-off for lifetime safety.

**Real-World Analogy or Example:** A movable window reveals part of a long worksheet without photocopying the cells.

**Implementation Details:**

```csharp
using System;

int[] readings = { 10, 20, 30, 40 };
Span<int> middle = readings.AsSpan(1, 2);
for (int i = 0; i < middle.Length; i++)
    middle[i] *= 2;
Console.WriteLine(string.Join(", ", readings)); // 10, 40, 60, 40

Span<int> scratch = stackalloc int[4];
scratch.Clear();
scratch[0] = middle[0];
Console.WriteLine(scratch[0]);
```

Slicing aliases the original array. Keep `stackalloc` bounded and outside repeated loops; do not assume its contents are initialized. C# 13 relaxes some async/ref-struct rules, not permission to keep spans across suspension.

<a id="readonlyspan-t"></a>
### ReadOnlySpan&lt;T&gt;

**Simplest Definition:** `ReadOnlySpan<T>` is a contiguous memory view that prevents replacing elements through that view.

**How to Explain in an Interview:** I accept ReadOnlySpan when a synchronous operation only needs to read a contiguous sequence. It works well for parsing characters or computing a checksum without demanding a new array or substring. Read-only describes access through this view, not deep immutability or exclusive ownership. Another alias may change the backing array, and referenced objects may themselves remain mutable. The trade-off is flexible, allocation-conscious input handling with ref-struct lifetime restrictions, so I avoid retaining the view and document any concurrency assumptions about the underlying storage.

**Real-World Analogy or Example:** A read-only dashboard cannot edit the database, but another user can still update the data it displays.

**Implementation Details:**

```csharp
using System;

int[] source = { 1, 2, 3 };
ReadOnlySpan<int> view = source;
Console.WriteLine(Sum(view));
source[0] = 10;
Console.WriteLine(Sum(view)); // 15: backing data changed

static int Sum(ReadOnlySpan<int> values)
{
    int total = 0;
    foreach (int value in values) total = checked(total + value);
    return total;
}
```

The span cannot be stored on an ordinary object or boxed in C# 12. It is not a synchronization mechanism or immutable snapshot.

<a id="memory-t"></a>
### Memory&lt;T&gt;

**Simplest Definition:** `Memory<T>` is a storable view over contiguous storage, with synchronous access available through `.Span`.

**How to Explain in an Interview:** Memory is useful when a buffer must travel through an asynchronous API or be stored on an object. Unlike Span, it is not a ref struct, so the view can survive an await. That does not extend the owner's lifetime automatically. If storage is pooled, the owner must keep it leased until all consumers finish. The trade-off is more explicit ownership coordination. I use ReadOnlyMemory when callers should not write through the view, and I use an owner or clear contract to determine disposal.

**Real-World Analogy or Example:** A reservation can persist in an email while work is delayed, but it is valid only while the booking remains active.

**Implementation Details:**

```csharp
using System;
using System.Buffers;
using System.IO;
using System.Threading.Tasks;

using var source = new MemoryStream(new byte[] { 7, 8, 9 });
using IMemoryOwner<byte> owner = MemoryPool<byte>.Shared.Rent(8);
Memory<byte> buffer = owner.Memory[..8];
int count = await source.ReadAsync(buffer);
Console.WriteLine(First(buffer[..count]));

static byte First(ReadOnlyMemory<byte> bytes) =>
    bytes.IsEmpty ? (byte)0 : bytes.Span[0];
```

The helper keeps span access outside the async top-level method for C# 12. The owner remains alive until the asynchronous read and synchronous consumer finish; no buffer is returned early.

<a id="ref-struct"></a>
### ref struct

**Simplest Definition:** A `ref struct` is a value type with restrictions that prevent it from escaping into ordinary managed heap storage.

**How to Explain in an Interview:** I use a ref struct when a type must carry stack-sensitive references, such as a parser holding a span. The compiler limits where instances can live so references do not outlast their storage. In C# twelve, the type cannot implement interfaces, be boxed, become a normal class field, or be used as an ordinary generic type argument. The trade-off is reduced composability in exchange for safety. Newer language versions relax selected rules, so I always state the language baseline rather than describing every restriction as permanent.

**Real-World Analogy or Example:** A visitor pass is usable within a controlled area and cannot be transferred into a permanent employee credential.

**Implementation Details:**

```csharp
using System;

var cursor = new ByteCursor(new byte[] { 4, 5 });
while (cursor.TryRead(out byte value))
    Console.WriteLine(value);

public ref struct ByteCursor(ReadOnlySpan<byte> remaining)
{
    private ReadOnlySpan<byte> _remaining = remaining;
    public bool TryRead(out byte value)
    {
        if (_remaining.IsEmpty) { value = default; return false; }
        value = _remaining[0];
        _remaining = _remaining[1..];
        return true;
    }
}
```

The cursor borrows its buffer and never owns it. C# 13 adds interface implementation and constrained generic support in selected cases; boxing remains prohibited.

<a id="ref-return"></a>
### ref return

**Simplest Definition:** A ref return returns an alias to existing storage instead of copying its value.

**How to Explain in an Interview:** Ref returns are useful when a caller must update a selected element in place or avoid copying a large value type. The caller needs ref syntax to keep the alias; an ordinary assignment copies the value instead. The central obligation is lifetime safety: I cannot return a reference to a local that disappears on return. The trade-off is exposing internal mutable storage and making aliasing harder to reason about. I use the smallest possible API surface and consider ref readonly when mutation is not required.

**Real-World Analogy or Example:** Giving someone the exact drawer location lets them change its contents instead of handing them a photocopy.

**Implementation Details:**

```csharp
using System;

int[] balances = { 10, 20 };
ref int selected = ref At(balances, 1);
selected += 5;
Console.WriteLine(balances[1]); // 25

static ref int At(int[] values, int index)
{
    ArgumentNullException.ThrowIfNull(values);
    return ref values[index];
}
```

The reference targets an array element, not a local variable. Bounds checking still applies. Do not expose references into pooled storage after its owner returns the buffer.

<a id="unsafe-code"></a>
### unsafe Code

**Simplest Definition:** Unsafe code permits pointer operations that bypass parts of C#'s normal memory-safety checking.

**How to Explain in an Interview:** Unsafe code is an escape hatch for interop and specialized low-level work, not an automatic speed improvement. I first look for safe APIs such as Span, BinaryPrimitives, or existing framework interop support. If pointers are genuinely necessary, I isolate them behind a small safe boundary and prove bounds, ownership, and pinning requirements. The trade-off is taking responsibility for errors the compiler and runtime normally prevent. I benchmark the alternative and review the code carefully because a pointer bug can corrupt memory rather than throw a helpful exception.

**Real-World Analogy or Example:** Removing a machine guard may permit specialized maintenance, but the operator now carries the safety responsibility.

**Implementation Details:** Educational, bounded stack-only example; explicitly requires `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>`.

```csharp
using System;

unsafe
{
    const int length = 4;
    int* buffer = stackalloc int[length];
    for (int i = 0; i < length; i++) buffer[i] = i + 1;
    int sum = 0;
    for (int i = 0; i < length; i++) sum += buffer[i];
    Console.WriteLine(sum); // 10
}
```

Every read follows initialization and every index is bounded. Pointer indexing has no managed bounds checks. No pointer escapes the block, and safe `Span<int>` is preferable for this task.

<a id="pointers"></a>
### Pointers

**Simplest Definition:** A pointer contains a memory address and allows indirect access to unmanaged data.

**How to Explain in an Interview:** Pointers are mainly relevant when calling native code or implementing carefully reviewed low-level routines. Managed objects can move during garbage collection, so taking an address into an array requires pinning for the entire pointer-use interval. A fixed statement provides that bounded pin. The trade-off is that pinned objects can interfere with compaction, while pointer arithmetic lacks automatic bounds checks. I never retain the pointer beyond the pin, never free managed memory myself, and distinguish borrowing an address from owning an unmanaged allocation.

**Real-World Analogy or Example:** A street address is useful only while the building stays at that location; pinning temporarily prevents relocation.

**Implementation Details:** Educational, bounded example; explicitly requires `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>`.

```csharp
using System;

int[] values = { 10, 20, 30 };
unsafe
{
    fixed (int* first = values)
    {
        for (int i = 0; i < values.Length; i++)
            first[i] += 1;
    }
}
Console.WriteLine(string.Join(", ", values));
```

`fixed` pins only for its lexical block. The pointer is neither returned nor stored. Empty arrays need special care before dereferencing; this example explicitly uses a nonempty array and bounds every access.

<a id="performance-optimization"></a>
## 9.4 Performance Optimization

**Simplest Definition:** Performance optimization improves a measured resource or response-time goal without breaking required behavior.

**How to Explain in an Interview:** I begin with a concrete target, such as reducing a particular endpoint's tail latency at a specified load. Then I profile to locate the bottleneck, make one focused change, and compare equivalent workloads. Algorithm choice, database access, and unnecessary work often matter more than syntax. The trade-off is that optimizations can increase memory use, complexity, or stale data risk. I include correctness tests and operational metrics, keep changes only when the evidence supports them, and avoid treating a microbenchmark win as proof of production impact.

**Real-World Analogy or Example:** Improving the busiest checkout lane helps more than polishing an unused shopping cart.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

int[] allowedIds = { 3, 7, 11 };
var allowed = new HashSet<int>(allowedIds);
int[] requests = { 7, 8, 11, 12 };
int accepted = 0;
foreach (int id in requests)
    if (allowed.Contains(id)) accepted++;
Console.WriteLine(accepted);
```

Building a set pays allocation and hashing costs. It may help repeated large membership checks but lose to a simple scan for tiny inputs; measure representative sizes.

```mermaid
flowchart LR
    Goal["Define latency / throughput / memory goal"] --> Measure["Profile representative load"]
    Measure --> Change["Change one bottleneck"]
    Change --> Verify["Check correctness and compare"]
    Verify --> Observe["Observe production impact"]
    Observe --> Measure
```

<a id="memory-allocation"></a>
### Memory Allocation

**Simplest Definition:** Memory allocation reserves storage for values and objects; short-lived managed objects create garbage-collection work.

**How to Explain in an Interview:** I investigate allocation when profiling shows that object creation or garbage collection contributes materially to a performance problem. Common sources include temporary strings, boxing, closures, and repeated collection growth. Reducing unnecessary copies or pre-sizing a collection can help without radically changing the design. The trade-off is that pooling and reuse introduce ownership and retained-memory costs. I do not claim that every struct lives on the stack or that every allocation is bad; I measure allocation rate together with latency and total live memory.

**Real-World Analogy or Example:** Reusing a suitable packing tray can reduce waste, but keeping thousands of trays consumes warehouse space.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

int[] source = { 1, 2, 3, 4 };
var doubled = new List<int>(source.Length);
foreach (int number in source)
    doubled.Add(checked(number * 2));
Console.WriteLine(string.Join(", ", doubled));
```

Capacity avoids repeated backing-array growth for this known-size result. The list and output string still allocate. Overestimating large capacities can increase retained memory, so avoid speculative over-allocation.

<a id="garbage-collection-tuning"></a>
### Garbage Collection Tuning

**Simplest Definition:** GC tuning adjusts runtime collection behavior only after measuring allocation, retention, and pause requirements.

**How to Explain in an Interview:** The garbage collector already adapts to application behavior, so my first response to pauses is to inspect allocation rate and retained objects rather than force collections. I look at latency distributions, generation counts, heap size, and container memory limits under representative load. Server GC and latency modes have workload-specific trade-offs between throughput, pauses, and memory use. I test runtime configuration changes in the actual deployment environment. Routine GC.Collect calls are not a tuning strategy, and disposal releases owned resources rather than guaranteeing immediate managed-memory reclamation.

**Real-World Analogy or Example:** Adjusting a city's waste collection schedule requires evidence about demand, not ringing every truck whenever one bin fills.

**Implementation Details:**

```csharp
using System;
using System.Runtime;

GCMemoryInfo info = GC.GetGCMemoryInfo();
Console.WriteLine($"Server GC: {GCSettings.IsServerGC}");
Console.WriteLine($"Last collection heap bytes: {info.HeapSizeBytes}");
Console.WriteLine($"Available budget: {info.TotalAvailableMemoryBytes}");
Console.WriteLine($"Gen 0 collections: {GC.CollectionCount(0)}");
Console.WriteLine($"Gen 2 collections: {GC.CollectionCount(2)}");
```

These are diagnostic snapshots, not a complete pause profile. Heap information describes the last collection and may initially be zero. Evaluate `<ServerGarbageCollection>true</ServerGarbageCollection>` only with measured deployment-specific evidence; no forced collection is needed here.

<a id="benchmarking"></a>
### Benchmarking

**Simplest Definition:** Benchmarking compares implementations under a controlled, repeatable workload.

**How to Explain in an Interview:** A benchmark answers a narrow performance question, so I make the workload, build configuration, and measured boundary explicit. I warm up code, avoid debugger overhead, consume results, and repeat measurements to understand noise. For serious microbenchmarks, a framework can handle process isolation, warmup, and statistical reporting better than a handwritten timer. The trade-off is that even a well-run microbenchmark may not represent production contention or I/O. I use it to test a specific hypothesis and then validate the change with realistic end-to-end measurements.

**Real-World Analogy or Example:** Testing two engines on the same track helps comparison, but it does not fully predict rush-hour commuting.

**Implementation Details:** BCL-only illustrative timing, not a statistically rigorous benchmark. Run Release without a debugger. BenchmarkDotNet is an optional external package for rigorous work; it is not required or installed here.

```csharp
using System;
using System.Diagnostics;

Console.WriteLine(Sum(100_000)); // Warmup and observable result
for (int sample = 0; sample < 5; sample++)
{
    long start = Stopwatch.GetTimestamp();
    long result = Sum(1_000_000);
    TimeSpan elapsed = Stopwatch.GetElapsedTime(start);
    Console.WriteLine($"{result}: {elapsed.TotalMilliseconds:F3} ms");
}

static long Sum(int count)
{
    long total = 0;
    for (int i = 0; i < count; i++) total += i;
    return total;
}
```

Tiered JIT, CPU scheduling, and frequency changes still affect this example. Do not report its fastest sample as a universal performance guarantee.

<a id="profiling"></a>
### Profiling

**Simplest Definition:** Profiling observes where an application spends time or allocates and retains resources.

**How to Explain in an Interview:** Profiling helps me decide what to optimize before changing code. A CPU profile identifies executing hot paths, while allocation and heap profiles answer different questions about creation and retention. For latency problems, I also inspect waits, database calls, locks, and distributed traces because low CPU usage does not imply a healthy service. The trade-off is collection overhead and sampling limitations. I profile representative traffic, correlate evidence across tools, and avoid concluding that a method is slow merely because an inclusive call-tree entry contains expensive descendants.

**Real-World Analogy or Example:** A traffic map distinguishes cars moving slowly from cars waiting at a blocked junction.

**Implementation Details:**

```csharp
using System;
using System.Diagnostics;

using var source = new ActivitySource("StudyNotes.Checkout");
using var listener = new ActivityListener
{
    ShouldListenTo = s => s.Name == "StudyNotes.Checkout",
    Sample = (ref ActivityCreationOptions<ActivityContext> _) =>
        ActivitySamplingResult.AllData
};
ActivitySource.AddActivityListener(listener);
using (Activity? activity = source.StartActivity("price-order"))
{
    decimal total = 3 * 19.95m;
    activity?.SetTag("order.total", (double)total);
    Console.WriteLine(total);
}
```

This adds a diagnostic boundary, not a CPU profiler or exporter. Use an existing profiler or runtime counters/traces for actual evidence; production sampling and tag cardinality must be controlled, and sensitive data must not be tagged.

<a id="caching"></a>
### Caching

**Simplest Definition:** Caching stores a result for reuse to avoid repeating a more expensive operation.

**How to Explain in an Interview:** I add a cache when repeated work is expensive and the application can define an acceptable freshness contract. A useful design specifies keys, capacity, expiration, invalidation, and what happens on concurrent misses or failures. The trade-off is that lower latency costs memory and can return stale data. I bound retained entries, measure hit rate, and avoid caching unbounded user input or request-scoped objects. For multiple service instances, I explicitly decide whether independent local caches are acceptable or coordinated distributed invalidation is required.

**Real-World Analogy or Example:** A restaurant prepares a small batch ahead of time, but discards it after its freshness window.

**Implementation Details:** This deliberately bounded, single-entry cache is single-threaded; replace it with a synchronized production cache for shared use.

```csharp
using System;

var cache = new QuoteCache(TimeSpan.FromSeconds(30), () => 99.95m);
Console.WriteLine(cache.Get());
Console.WriteLine(cache.Get());

public sealed class QuoteCache(TimeSpan ttl, Func<decimal> load)
{
    private (decimal Value, DateTimeOffset Expires)? _entry;
    public decimal Get()
    {
        var now = DateTimeOffset.UtcNow;
        if (_entry is { } hit && now < hit.Expires) return hit.Value;
        decimal value = load();
        _entry = (value, DateTimeOffset.UtcNow + ttl);
        return value;
    }
}
```

At most one value is retained for this object's lifetime. Values may be stale for the TTL; price-sensitive checkout must revalidate. Validate positive TTLs in production and consider monotonic time/testable `TimeProvider` and miss coalescing.

<a id="performance-best-practices"></a>
### Performance Best Practices

**Simplest Definition:** Good performance practice combines realistic measurement, efficient algorithms, and explicit resource limits.

**How to Explain in an Interview:** My default is clear code with appropriate algorithms and bounded work. I use asynchronous I/O to avoid blocking threads during waits, pass cancellation where supported, and limit concurrency instead of launching unlimited tasks. I look for repeated enumeration, chatty remote calls, and unnecessary materialization before reaching for unsafe code. The trade-off is that batching, parallelism, or caching can increase latency, memory, or operational complexity elsewhere. I track end-to-end results and preserve correctness, because faster code that overloads a dependency or changes behavior is not an improvement.

**Real-World Analogy or Example:** A warehouse improves flow by limiting work in progress instead of opening every loading gate at once.

**Implementation Details:**

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

int processed = 0;
var options = new ParallelOptions { MaxDegreeOfParallelism = 4 };
await Parallel.ForEachAsync(new[] { 1, 2, 3, 4, 5 }, options,
    async (id, cancellationToken) =>
    {
        await Task.Delay(TimeSpan.FromMilliseconds(10), cancellationToken);
        Interlocked.Increment(ref processed);
    });
Console.WriteLine(processed);
```

The delay simulates I/O; no extra `Task.Run` is needed. The cap is illustrative, not optimal. Set it from measured dependency capacity, and add caller cancellation and explicit failure policy in a real pipeline.

| Evidence | First investigation | Avoid assuming |
|---|---|---|
| High CPU | Hot paths and algorithmic work | More async means faster CPU work |
| Frequent collections | Allocation rate and live heap | Forced GC fixes retention |
| High latency, low CPU | I/O, locks, thread-pool waits | A faster loop fixes the endpoint |
| Cache growth | Capacity, keys, expiry, ownership | Expiration alone bounds all growth |
