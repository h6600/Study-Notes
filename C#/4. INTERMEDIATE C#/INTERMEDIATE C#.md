Notes are prepared by Harshal Dhake

<pre>
<a href="#i-root">4. INTERMEDIATE C#</a>
│   │
│   ├── <a href="#i-properties">4.1 Properties</a>
│   │   ├── <a href="#i-get-set">get and set</a>
│   │   ├── <a href="#i-auto">Auto-Implemented Properties</a>
│   │   ├── <a href="#i-read-only">Read-Only Properties</a>
│   │   ├── <a href="#i-init">init Accessor</a>
│   │   ├── <a href="#i-required">Required Properties</a>
│   │   └── <a href="#i-indexers">Indexers</a>
│   │
│   ├── <a href="#i-types">4.2 Special Types</a>
│   │   ├── <a href="#i-struct">struct</a>
│   │   ├── <a href="#i-enum">enum</a>
│   │   ├── <a href="#i-record">record</a>
│   │   ├── <a href="#i-record-struct">record struct</a>
│   │   ├── <a href="#i-tuple">Tuple</a>
│   │   ├── <a href="#i-value-tuple">ValueTuple</a>
│   │   ├── <a href="#i-anonymous">Anonymous Types</a>
│   │   └── <a href="#i-nullable">Nullable Reference Types</a>
│   │
│   ├── <a href="#i-keywords">4.3 Keywords</a>
│   │   ├── <a href="#i-this">this</a>
│   │   ├── <a href="#i-base">base</a>
│   │   ├── <a href="#i-static">static</a>
│   │   ├── <a href="#i-const">const</a>
│   │   ├── <a href="#i-readonly">readonly</a>
│   │   ├── <a href="#i-sealed">sealed</a>
│   │   ├── <a href="#i-partial">partial</a>
│   │   ├── <a href="#i-is">is</a>
│   │   └── <a href="#i-as">as</a>
│   │
│   ├── <a href="#i-exceptions">4.4 Exception Handling</a>
│   │   ├── <a href="#i-try">try</a>
│   │   ├── <a href="#i-catch">catch</a>
│   │   ├── <a href="#i-finally">finally</a>
│   │   ├── <a href="#i-throw">throw</a>
│   │   ├── <a href="#i-custom">Custom Exceptions</a>
│   │   ├── <a href="#i-filters">Exception Filters</a>
│   │   └── <a href="#i-best">Best Practices</a>
│   │
│   └── <a href="#i-memory">4.5 Memory Management</a>
│       ├── <a href="#i-stack-heap">Stack vs Heap</a>
│       ├── <a href="#i-value-reference">Value vs Reference Types</a>
│       ├── <a href="#i-boxing">Boxing and Unboxing</a>
│       ├── <a href="#i-gc">Garbage Collection</a>
│       ├── <a href="#i-disposable">IDisposable</a>
│       ├── <a href="#i-using">using Statement</a>
│       └── <a href="#i-finalizers">Finalizers</a>
│
</pre>

<a id="i-root"></a>
# 4. INTERMEDIATE C#

**Simplest Definition:** Intermediate C# connects object design, type semantics, error handling, and resource lifetime to predictable application behavior.

**How to Explain in an Interview:** I think intermediate C# is about understanding the contracts behind familiar syntax. A property controls access, a type determines copying and equality, and an exception changes control flow. I choose these features based on the guarantees a caller needs rather than on brevity alone. For example, an immutable-looking object can still contain a mutable list. The trade-off is that concise language features reduce boilerplate, but I still need to understand their generated behavior and runtime costs.

**Real-World Analogy or Example:** A checkout amount should reject negative values even if the caller uses a convenient object initializer.

**Implementation Details:** Baseline: C# 12/.NET 8. Each fenced C# block is an independent example, not concatenated with other blocks. Put declaration-only snippets in their own file; blocks with top-level statements belong in a console `Program.cs`. Imports are explicit; no external packages are needed. Nullable examples enable their own context.

```csharp
using System;

var item = new CheckoutItem { Price = 12.50m };
Console.WriteLine(item.Price);

public sealed class CheckoutItem
{
    private decimal _price;
    public required decimal Price
    {
        get => _price;
        init => _price = value >= 0
            ? value
            : throw new ArgumentOutOfRangeException(nameof(value));
    }
}
```

`required` obliges source callers to initialize; the accessor, not `required`, validates the value.

<a id="i-properties"></a>
## 4.1 Properties

**Simplest Definition:** A property exposes accessor methods using field-like syntax while allowing the type to control reads and writes.

**How to Explain in an Interview:** I use properties to expose an object's state without exposing its storage directly. That gives me a place to validate assignments, compute a value, or restrict mutation later. I keep getters cheap and unsurprising because callers normally treat property access like reading data. A method is clearer for expensive work or an operation with significant side effects. The main trade-off is convenience versus hidden behavior: a property can execute arbitrary code, so its contract matters more than its syntax.

**Real-World Analogy or Example:** A thermostat exposes a target temperature but rejects values outside its operating range.

**Implementation Details:**

```csharp
using System;

public sealed class Thermostat
{
    private int _target = 20;
    public int Target
    {
        get => _target;
        set => _target = value is >= 5 and <= 35
            ? value
            : throw new ArgumentOutOfRangeException(nameof(value));
    }
    public string Display => $"{Target} C";
}
```

Properties are not variables: ordinary properties cannot be passed as `ref` or `out`. Accessor accessibility can be narrower than the property's accessibility.

| Shape | Caller mutation | Primary purpose |
|---|---|---|
| `get; set;` | Anytime | Mutable state |
| `get; private set;` | Only declaring type writes | Controlled transitions |
| `get; init;` | Initialization contexts | Construction-time setup |
| `get;` | No caller assignment | Constructor-set or computed data |

<a id="i-get-set"></a>
### get and set

**Simplest Definition:** The get accessor returns a property's value; the set accessor accepts an assignment through its implicit value parameter.

**How to Explain in an Interview:** I use a getter to expose state and a setter when changing that state is part of the public contract. A custom setter can enforce an invariant before modifying a backing field. I prefer rejecting invalid input over silently correcting it unless normalization is explicitly documented. I also avoid calling unrelated services from setters because assignments should be predictable. The trade-off is flexibility versus discoverability: accessor logic protects the object, but complicated transitions are usually clearer as named methods.

**Real-World Analogy or Example:** An account allows setting a daily limit but never permits a negative limit.

**Implementation Details:**

```csharp
using System;

public sealed class Account
{
    private decimal _dailyLimit;
    public decimal DailyLimit
    {
        get => _dailyLimit;
        set
        {
            if (value < 0)
                throw new ArgumentOutOfRangeException(nameof(value));
            _dailyLimit = value;
        }
    }
}
```

Validate before assignment to avoid leaving invalid state. Getter/setter pairs do not make compound operations such as `Count++` thread-safe.

<a id="i-auto"></a>
### Auto-Implemented Properties

**Simplest Definition:** An auto-implemented property lets the compiler generate an inaccessible backing field for simple storage.

**How to Explain in an Interview:** I choose an auto-property when I need ordinary storage without custom accessor behavior. It makes a simple data contract easy to read, and I can restrict a setter to keep updates inside the class. If validation becomes necessary, I replace it with explicit accessors and a backing field while keeping normal caller syntax unchanged. The trade-off is simplicity versus enforcement: an unrestricted auto-property accepts every value its type permits, so it is not automatically a valid domain model.

**Real-World Analogy or Example:** A download exposes its current progress publicly but only the download object updates it.

**Implementation Details:**

```csharp
using System;

public sealed class Download
{
    public string Name { get; set; } = "untitled";
    public int Progress { get; private set; }

    public void Report(int percent)
    {
        if (percent is < 0 or > 100)
            throw new ArgumentOutOfRangeException(nameof(percent));
        Progress = percent;
    }
}
```

Initializers run during instance initialization. C# 12 needs an explicit backing field for custom storage logic; do not assume newer contextual `field` syntax is available.

<a id="i-read-only"></a>
### Read-Only Properties

**Simplest Definition:** A read-only property has no ordinary setter available to its caller; it may be computed or assigned during construction.

**How to Explain in an Interview:** I use read-only properties when callers should observe state without assigning it. A getter-only auto-property is useful for constructor-established data, while an expression-bodied getter can calculate a result. I distinguish this from full immutability: a getter can return a mutable object, and the containing object can change through other methods. The trade-off is a narrower public API versus flexibility. For collection properties, I consider exposing a read-only view or a defensive copy depending on ownership requirements.

**Real-World Analogy or Example:** An invoice exposes its number and calculated total without allowing arbitrary reassignment.

**Implementation Details:**

```csharp
public sealed class Invoice
{
    public string Number { get; }
    public decimal Net { get; }
    public decimal Tax => Net * 0.20m;
    public decimal Total => Net + Tax;

    public Invoice(string number, decimal net)
        => (Number, Net) = (number, net);
}
```

Getter-only auto-properties can be assigned in their declaring constructor. A computed getter is reevaluated on every access. `IReadOnlyList<T>` alone does not guarantee its underlying collection cannot change.

<a id="i-init"></a>
### init Accessor

**Simplest Definition:** An init accessor permits assignment in allowed initialization contexts rather than arbitrary later assignments.

**How to Explain in an Interview:** I use init-only properties when an object should support initializer syntax but not ordinary reassignment after construction. This makes configuration and data transfer objects easier to build without exposing ongoing mutation. It is a compiler-enforced restriction for normal C# usage, not a validation rule or a deep-freezing mechanism. I still validate values and consider mutable nested objects. The trade-off is convenient construction versus update flexibility; changes may require creating another object rather than editing the existing instance.

**Real-World Analogy or Example:** A shipping label's destination is chosen when the label is created, not overwritten during delivery.

**Implementation Details:**

```csharp
using System;

var label = new ShippingLabel { Destination = "Pune" };
Console.WriteLine(label.Destination);
// label.Destination = "Delhi"; // Compile-time error.

public sealed class ShippingLabel
{
    private string _destination = "";
    public string Destination
    {
        get => _destination;
        init => _destination = string.IsNullOrWhiteSpace(value)
            ? throw new ArgumentException("Destination is required.")
            : value;
    }
}
```

Other permitted contexts include appropriate constructors and `with` initializers. An `init` reference property does not prevent mutation of the referenced object.

<a id="i-required"></a>
### Required Properties

**Simplest Definition:** The required modifier tells the C# compiler that a member must be initialized when an instance is created, unless the constructor claims to satisfy that contract.

**How to Explain in an Interview:** I use required properties to make missing initialization visible at compile time, especially for objects built with initializers. Required does not mean nonempty, nonzero, or even nonnull at runtime. I combine it with nullable analysis and actual validation where those guarantees matter. A constructor marked as setting required members transfers responsibility to its author, so that annotation deserves review. The trade-off is clearer construction requirements versus more demanding call sites and potential compatibility impacts when adding a required member.

**Real-World Analogy or Example:** A registration form must include an email field, but separate validation determines whether its contents are acceptable.

**Implementation Details:**

```csharp
#nullable enable
using System;

var user = new Registration { Email = "person@example.test" };
Console.WriteLine(user.Email);

public sealed class Registration
{
    private string _email = "";
    public required string Email
    {
        get => _email;
        init => _email = !string.IsNullOrWhiteSpace(value)
            ? value
            : throw new ArgumentException("Email cannot be blank.");
    }
}
```

`[SetsRequiredMembers]` is a constructor assertion, not compiler verification of its body. `required string?` can intentionally require an assignment while allowing null. Serializers have their own enforcement behavior.

<a id="i-indexers"></a>
### Indexers

**Simplest Definition:** An indexer exposes parameterized access to an object using square brackets.

**How to Explain in an Interview:** I use an indexer when an object naturally represents a collection or lookup, so bracket syntax communicates the operation clearly. Its parameters do not have to be integers; a string key can be appropriate for a directory or settings container. I document missing-key and invalid-index behavior because callers need to know whether access throws or returns a default. The trade-off is concise access versus explicit intent: an expensive remote lookup should usually be a method rather than a surprising indexer.

**Real-World Analogy or Example:** A small seating row lets callers read or assign the occupant at a numbered seat.

**Implementation Details:**

```csharp
#nullable enable
using System;

public sealed class SeatRow
{
    private readonly string?[] _seats = new string?[4];
    public string? this[int index]
    {
        get => _seats[Check(index)];
        set => _seats[Check(index)] = value;
    }
    private int Check(int index) => index >= 0 && index < _seats.Length
        ? index
        : throw new ArgumentOutOfRangeException(nameof(index));
}
```

An unoccupied seat returns null. Indexers compile to accessor methods and can be overloaded by parameter signatures. They do not automatically provide enumeration, bounds policy, or thread safety.

<a id="i-types"></a>
## 4.2 Special Types

**Simplest Definition:** C# provides specialized type forms for value data, named alternatives, grouped results, projections, and nullability contracts.

**How to Explain in an Interview:** I choose a type by its semantics before considering its syntax. A small value can be a struct, a named set of options can be an enum, and a data object with generated value equality can be a record. Tuples suit short-lived grouped results, while named types make durable public contracts clearer. Nullable annotations communicate expectations to static analysis. The trade-off is reduced boilerplate versus implicit behavior, particularly around copying, equality, allocation, and mutable members inside otherwise immutable-looking containers.

**Real-World Analogy or Example:** A weather reader returns a named tuple internally but publishes a named record in its application API.

**Implementation Details:**

```csharp
using System;

(decimal temperature, bool valid) reading = (22.5m, true);
var report = new WeatherReport(reading.temperature, Condition.Clear);
Console.WriteLine(report);

public enum Condition { Unknown, Clear, Rain }
public sealed record WeatherReport(decimal Celsius, Condition Condition);
```

| Form | Category | Typical equality |
|---|---|---|
| `class` | Reference | Identity unless overridden |
| `struct` | Value | Field-based default; override for deliberate semantics |
| `record` | Reference | Generated member-based equality |
| `record struct` | Value | Generated member-based equality |
| Value tuple | Value | Element-wise equality |

Allocation location is not determined solely by this category.

<a id="i-struct"></a>
### struct

**Simplest Definition:** A struct defines a value type whose value is copied on ordinary assignment and argument passing.

**How to Explain in an Interview:** I use structs for small values that have no independent identity, such as a coordinate or measurement. Copying should be cheap and should make sense to callers. I generally make them immutable because mutable structs can produce surprising behavior when returned from properties or copied through interfaces. A struct is not synonymous with stack allocation; it can be embedded inside heap objects or boxed. The trade-off is value semantics and potentially fewer allocations versus copying costs and default-value constraints.

**Real-World Analogy or Example:** Copying a coordinate should give another coordinate, not a shared object whose position changes elsewhere.

**Implementation Details:**

```csharp
using System;

var first = new Point(2, 3);
var second = first;
Console.WriteLine(second.X);

public readonly struct Point
{
    public int X { get; }
    public int Y { get; }
    public Point(int x, int y) => (X, Y) = (x, y);
}
```

`default(Point)` zero-initializes fields without invoking this parameterized constructor. Structs cannot inherit from another class or struct but can implement interfaces. Large structs may be expensive to copy.

<a id="i-enum"></a>
### enum

**Simplest Definition:** An enum is a value type that gives names to values of an underlying integral type.

**How to Explain in an Interview:** I use enums for a stable set of named states or options instead of unexplained numeric values. They improve readability and allow meaningful switches, but they do not restrict runtime values to the declared names. External numeric input therefore needs validation. For combinations, I use a flags enum with power-of-two values and a zero member. The trade-off is a convenient finite vocabulary versus versioning and validation concerns when protocols, databases, or callers introduce values my code does not recognize.

**Real-World Analogy or Example:** A permission mask combines read and write access without inventing separate names for every possible combination.

**Implementation Details:**

```csharp
using System;

var access = Access.Read | Access.Write;
Console.WriteLine((access & Access.Write) != 0);
var incoming = (Access)8;
bool valid = (incoming & ~(Access.Read | Access.Write)) == 0;
Console.WriteLine(valid);

[Flags]
public enum Access : byte { None = 0, Read = 1, Write = 2 }
```

`[Flags]` affects formatting and intent, not bit validation. `Enum.IsDefined` is useful for nonflags named values but rejects unnamed valid flag combinations.

<a id="i-record"></a>
### record

**Simplest Definition:** A record class is a reference type with compiler-generated member-based equality, formatting, and nondestructive copying support.

**How to Explain in an Interview:** I use record classes for data whose meaning comes from its contents rather than object identity. Generated equality and with-expressions make snapshots and messages concise. Positional properties are init-only by default, but that is shallow immutability: a referenced list can still change, and a with-expression shares that list. Equality also follows each member's own equality rules, so arrays are not automatically compared element by element. The trade-off is convenient data modeling versus assumptions about deep copying, collections, and inheritance.

**Real-World Analogy or Example:** Two customer snapshots can share the same tags list even when they are different record instances.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var original = new Customer("Asha", new List<string> { "new" });
var renamed = original with { Name = "Asha Rao" };
renamed.Tags.Add("verified");
Console.WriteLine(original.Tags.Count); // 2: shared reference.
Console.WriteLine(original == renamed); // False: different Name.

public sealed record Customer(string Name, List<string> Tags);
```

Generated equality includes runtime record-type compatibility and member equality. Mutable equality-relevant data is hazardous for dictionary keys. Use immutable collections or deliberate copies when deep snapshot isolation is required.

<a id="i-record-struct"></a>
### record struct

**Simplest Definition:** A record struct is a value type with generated equality and record conveniences; its positional properties are mutable unless it is declared readonly.

**How to Explain in an Interview:** I choose a record struct for a small data value when I want generated equality, deconstruction, and with-expressions without reference identity. Unlike a record class, assignment copies the value, and a default instance is always possible. A plain positional record struct exposes setters, so I often use readonly record struct to express stable values. Reference members still remain shared after copying. The trade-off is concise value modeling versus copy costs and the need to accommodate zero-initialized defaults.

**Real-World Analogy or Example:** A money value can be copied and adjusted while leaving the original amount unchanged.

**Implementation Details:**

```csharp
using System;

var original = new Money(12m, "USD");
var adjusted = original with { Amount = 15m };
Console.WriteLine(original.Amount); // 12
Console.WriteLine(adjusted.Amount); // 15

public readonly record struct Money(decimal Amount, string Currency);
```

`default(Money).Currency` is null despite the nonnullable declaration; validate before relying on meaningful domain defaults. `readonly` does not recursively freeze referenced objects. Generated equality uses each field's equality implementation.

<a id="i-tuple"></a>
### Tuple

**Simplest Definition:** System.Tuple is a family of reference types that groups values in read-only Item1, Item2, and similar properties.

**How to Explain in an Interview:** I recognize System.Tuple mainly in older APIs and code written before value tuple syntax became common. It groups multiple values and supports structural equality, but its Item names communicate less intent than a named result type. Because it is a reference type, an instance normally involves allocation, although its members can still reference mutable objects. For new local results I usually prefer value tuples. The trade-off is compatibility and read-only slots versus allocation overhead and weaker readability at call sites.

**Real-World Analogy or Example:** A legacy parser returns a parsed number and a success flag in a two-slot result.

**Implementation Details:**

```csharp
using System;

Tuple<int, bool> result = Parse("42");
Console.WriteLine(result.Item2 ? result.Item1 : -1);

static Tuple<int, bool> Parse(string text)
{
    bool ok = int.TryParse(text, out int number);
    return Tuple.Create(number, ok);
}
```

Read-only tuple slots do not make referenced values immutable. This is different from tuple syntax `(int number, bool ok)`, which uses `System.ValueTuple`.

<a id="i-value-tuple"></a>
### ValueTuple

**Simplest Definition:** System.ValueTuple provides value-type tuples, usually written with tuple syntax and optional element names.

**How to Explain in an Interview:** I use value tuples to return a few related values when a dedicated type would add little clarity. Names such as minimum and maximum improve local readability, and deconstruction keeps consumers concise. They are mutable value types, so assignment copies their fields, although referenced objects inside them remain shared. Element names do not create different runtime types or affect equality. The trade-off is lightweight grouping versus discoverability and versioning, which is why durable public contracts often deserve named types.

**Real-World Analogy or Example:** A range calculation returns both endpoints without allocating a custom result object.

**Implementation Details:**

```csharp
using System;

(int min, int max) range = Bounds(new[] { 4, 1, 9 });
var (low, high) = range;
Console.WriteLine($"{low}..{high}");

static (int min, int max) Bounds(int[] values)
{
    if (values.Length == 0) throw new ArgumentException("Empty input.");
    int min = values[0], max = values[0];
    foreach (int value in values)
        (min, max) = (Math.Min(min, value), Math.Max(max, value));
    return (min, max);
}
```

Tuple fields are also accessible as `Item1`, `Item2`. Boxing or capture can still allocate; value type does not promise allocation-free execution.

<a id="i-anonymous"></a>
### Anonymous Types

**Simplest Definition:** An anonymous type is a compiler-generated reference type with inferred, read-only properties and generated equality.

**How to Explain in an Interview:** I use anonymous types for local projections, especially when selecting only a few fields in a query. They reduce ceremony when the shape never needs a public name. Their properties are read-only, but any referenced mutable values remain mutable. Equality compares corresponding property values for compatible generated anonymous types. I avoid exposing them through object or dynamic because that loses useful static contracts. The trade-off is excellent local convenience versus poor suitability for public APIs, long-lived models, and cross-layer boundaries.

**Real-World Analogy or Example:** A screen projects full product records into just a display label and a tax-inclusive price.

**Implementation Details:**

```csharp
using System;
using System.Linq;

var products = new[] { (Name: "Notebook", Net: 10m) };
var display = products.Select(p => new
{
    Label = p.Name,
    Gross = p.Net * 1.20m
});
foreach (var row in display)
    Console.WriteLine($"{row.Label}: {row.Gross}");
```

Within an assembly, the same property names, types, and order share an anonymous type. `var` preserves static typing; it is not `dynamic`. Query projection here is deferred until enumeration.

<a id="i-nullable"></a>
### Nullable Reference Types

**Simplest Definition:** Nullable reference annotations describe whether references may be null and enable compiler flow-analysis warnings.

**How to Explain in an Interview:** I enable nullable reference types to catch likely null dereferences during development and make API contracts explicit. A string annotation says a value should be nonnull, while string question mark tells callers to handle absence. These annotations do not introduce runtime checks or a distinct runtime reference type. External data, older code, and suppression can still violate the contract. The trade-off is extra analysis and migration effort versus earlier feedback; I keep runtime validation at trust boundaries instead of relying on annotations alone.

**Real-World Analogy or Example:** A customer lookup can return no result, but sending a message requires an actual recipient.

**Implementation Details:**

```csharp
#nullable enable
using System;

string? name = FindName(7);
Console.WriteLine(name?.Length ?? 0);
Send("Asha");

static string? FindName(int id) => id == 7 ? "Asha" : null;
static void Send(string recipient)
{
    ArgumentNullException.ThrowIfNull(recipient);
    Console.WriteLine(recipient.ToUpperInvariant());
}
```

The null-forgiving operator `!` suppresses warnings, not null values. `string?` differs from `int?`: the latter is `Nullable<int>`, a value-type wrapper.

<a id="i-keywords"></a>
## 4.3 Keywords

**Simplest Definition:** Keywords express language rules about identity, access, lifetime, inheritance, and type compatibility.

**How to Explain in an Interview:** I explain keywords in terms of the guarantees they provide rather than memorized definitions. Static removes the need for an instance, readonly restricts assignment, and sealed closes an inheritance point. Pattern keywords help inspect values safely without abandoning static typing. These choices shape maintainability because they tell future callers what can vary and what cannot. The trade-off is intentional restriction versus extensibility, so I apply the narrowest rule that fits the design rather than adding modifiers without a reason.

**Real-World Analogy or Example:** A sealed identifier object has a shared prefix and a per-instance identifier that cannot be reassigned.

**Implementation Details:**

```csharp
using System;

public sealed class Ticket
{
    public const string Prefix = "T";
    private readonly Guid _id = Guid.NewGuid();
    public static string Describe(Ticket ticket)
        => $"{Prefix}-{ticket._id}";
}
```

Modifiers govern different dimensions: `sealed` does not imply immutability, `static` does not imply thread safety, and `readonly` on a reference field does not freeze its target.

<a id="i-this"></a>
### this

**Simplest Definition:** The this keyword refers to the current instance and can also introduce constructor chaining, indexers, or extension-method receiver syntax.

**How to Explain in an Interview:** I use this when referring explicitly to the current object improves clarity, especially when a constructor parameter has the same name as a field. Constructor chaining through this centralizes initialization and reduces duplicated validation. It is unavailable in a static member because there is no current instance. I avoid publishing this from a constructor because other code could observe a partially initialized object. The trade-off is explicitness versus noise; I use it where it disambiguates or communicates intent.

**Real-World Analogy or Example:** A badge constructor distinguishes the badge's stored name from the incoming name parameter.

**Implementation Details:**

```csharp
using System;

public sealed class Badge
{
    private readonly string name;
    public Badge() : this("Visitor") { }
    public Badge(string name)
    {
        ArgumentNullException.ThrowIfNull(name);
        this.name = name;
    }
    public string Label => this.name;
}
```

A `this(...)` constructor initializer delegates to another constructor on the same type; cycles are rejected. Extension-method `this` is a separate syntactic use, not access to a hidden containing instance.

<a id="i-base"></a>
### base

**Simplest Definition:** The base keyword accesses accessible base-class members or selects a base-class constructor.

**How to Explain in an Interview:** I use base when a derived class needs to extend inherited behavior instead of replacing it completely. A constructor initializer passes the information required to establish the base portion of the object. Calling a base implementation from an override can preserve common rules, but it should be a deliberate part of the contract. The trade-off is reuse versus coupling: derived classes depend on base behavior, so composition may be safer when that relationship is not truly an is-a relationship.

**Real-World Analogy or Example:** An audited job keeps the standard job description and adds an audit marker.

**Implementation Details:**

```csharp
public class Job
{
    protected string Name { get; }
    public Job(string name) => Name = name;
    public virtual string Describe() => $"Job: {Name}";
}

public sealed class AuditedJob : Job
{
    public AuditedJob(string name) : base(name) { }
    public override string Describe() => base.Describe() + " [audited]";
}
```

`base` cannot access private base members. Avoid calling overridable methods from constructors: derived initialization may not be complete when the override runs.

<a id="i-static"></a>
### static

**Simplest Definition:** A static member belongs to its type rather than a particular instance.

**How to Explain in an Interview:** I use static methods for operations that do not depend on instance state, and static fields only when shared lifetime is intentional. Pure static helpers are easy to reason about, while mutable static state can introduce test coupling and concurrency bugs. Static initialization is managed by the runtime, but later reads and writes are not automatically synchronized. The trade-off is convenient shared access versus hidden dependencies and lifetime control, especially for services that would be easier to substitute through dependency injection.

**Real-World Analogy or Example:** A process-wide ticket sequence needs atomic increments when multiple threads request numbers.

**Implementation Details:**

```csharp
using System.Threading;

public static class TicketSequence
{
    private static int _next;
    public static int Next() => Interlocked.Increment(ref _next);
}
```

Static classes cannot be instantiated or inherited. Generic types have separate static fields per closed type, such as `Cache<int>` versus `Cache<string>`. This sequence is process-local, can overflow, and is not a distributed identifier generator.

<a id="i-const"></a>
### const

**Simplest Definition:** A constant is a compile-time value that cannot be reassigned and is implicitly static when declared as a member.

**How to Explain in an Interview:** I use const for values that are genuinely fixed at compile time, such as a mathematical conversion factor or an internal protocol marker. The compiler substitutes constant values into consuming code, which is efficient but important for versioning. If a public constant changes, already compiled consumers can retain the old value until rebuilt. I use static readonly for runtime-initialized or independently versioned values. The trade-off is compile-time availability versus flexibility and the risk of stale values across assembly boundaries.

**Real-World Analogy or Example:** The number of seconds in a minute is fixed; a deployment-specific timeout is not.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(TimeUnits.MinutesToSeconds(3));

public static class TimeUnits
{
    public const int SecondsPerMinute = 60;
    public static int MinutesToSeconds(int minutes)
        => checked(minutes * SecondsPerMinute);
}
```

Constants support a limited set of compile-time expressions and types. `DateTime.Now` cannot initialize a constant. Do not write `static const`; `const` members already have static semantics.

<a id="i-readonly"></a>
### readonly

**Simplest Definition:** The readonly modifier restricts field assignment or declares that a struct or struct member does not mutate its own instance state.

**How to Explain in an Interview:** I use readonly fields to establish references or values during construction and prevent later reassignment. For a reference field, the object behind that reference can still mutate. With structs, readonly also affects defensive copies: invoking a potentially mutating member through a readonly receiver may require a copy, while a readonly member can avoid it. I prefer immutable small structs where appropriate. The trade-off is clearer invariants versus subtle copying costs if mutable structs and readonly access paths are mixed.

**Real-World Analogy or Example:** A fixed reference to a notebook cannot be replaced, but pages can still be added to that notebook.

**Implementation Details:**

```csharp
using System.Collections.Generic;

public sealed class Notebook
{
    private readonly List<string> _pages = new();
    private readonly Counter _counter = new();
    public void Add(string page) => _pages.Add(page);
    public int Observe() => _counter.Read();
}

public struct Counter
{
    private int _value;
    public int Increment() => ++_value;
    public readonly int Read() => _value;
}
```

`Read` avoids a defensive receiver copy. Calling `Increment` through `_counter` would operate on a defensive copy rather than persist a change to the readonly field. The JIT may optimize copies, but semantics remain.

<a id="i-sealed"></a>
### sealed

**Simplest Definition:** A sealed class cannot be inherited, and a sealed override cannot be overridden again.

**How to Explain in an Interview:** I use sealed when inheritance is not an intended extension mechanism. It prevents derived code from changing behavior that callers or maintainers rely on and reduces the number of cases a class author must support. A sealed override is more selective: the class can still be inherited, but that particular virtual behavior is closed. The trade-off is stronger design boundaries versus inheritance-based customization and some mocking approaches. I provide interfaces or composition where substitution is a real requirement.

**Real-World Analogy or Example:** A validated fee implementation can prevent later subclasses from bypassing the agreed calculation.

**Implementation Details:**

```csharp
public abstract class FeePolicy
{
    public abstract decimal Calculate(decimal amount);
}

public class FixedRatePolicy : FeePolicy
{
    public sealed override decimal Calculate(decimal amount) => amount * 0.02m;
}

public sealed class PolicyLabel : FixedRatePolicy
{
    public string Label => "Standard";
}
```

Sealing does not make instances immutable or methods thread-safe. It can enable optimization, but performance should not be claimed without measurement. A nonvirtual class member is already non-overridable.

<a id="i-partial"></a>
### partial

**Simplest Definition:** The partial modifier lets compatible declarations contribute to a single type, typically across source files.

**How to Explain in an Interview:** I use partial types when generated code and handwritten code need to form one class without editing generated output. The compiler combines the declarations, so this is not inheritance and does not create multiple runtime objects. Partial methods can provide controlled hooks between those pieces. I avoid splitting ordinary classes arbitrarily because navigation can become harder. The trade-off is clean ownership of generated and manual code versus reduced locality, and all pieces must still agree on the type's identity and modifiers.

**Real-World Analogy or Example:** A generated data model exposes a hook where handwritten code validates a name.

**Implementation Details:**

```csharp
using System;

public partial class Person
{
    public void Rename(string name) => Validate(name);
    partial void Validate(string name);
}

public partial class Person
{
    partial void Validate(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required.", nameof(name));
    }
}
```

Both pieces must compile into the same assembly and module. Traditional optional partial methods return `void`, omit accessibility, and cannot have `out` parameters; more explicit signatures require an implementation.

<a id="i-is"></a>
### is

**Simplest Definition:** The is operator tests a value against a type or pattern and can bind a safely narrowed variable.

**How to Explain in an Interview:** I use is patterns to combine a compatibility check with safe access to the matched value. They are useful for heterogeneous inputs, nullable flow analysis, and readable validation. Property and relational patterns let me describe the data shape I need rather than repeatedly casting. A type pattern does not match null, and an is-null check avoids overloaded equality behavior. The trade-off is concise branching versus overly complicated patterns; if a condition needs extensive explanation, I extract a named method.

**Real-World Analogy or Example:** A message router accepts only nonblank text messages from a mixed collection of inputs.

**Implementation Details:**

```csharp
#nullable enable
using System;

object? message = "ready";
if (message is string { Length: > 0 } text)
    Console.WriteLine(text.ToUpperInvariant());
if (message is null)
    Console.WriteLine("Missing message");
```

Pattern variables are definitely assigned only on matching control-flow paths. Type patterns test compatible runtime types, not conversion operators; a numeric conversion is not implied by `is`.

<a id="i-as"></a>
### as

**Simplest Definition:** The as operator attempts a compatible reference or nullable conversion and returns null if the conversion cannot succeed.

**How to Explain in an Interview:** I use as when a failed conversion is expected and I want to keep the converted reference for later null-aware use. It avoids an InvalidCastException for incompatible values, but it does not eliminate the need to handle null. When I immediately branch on success, an is pattern is often clearer. It also does not invoke user-defined conversion operators. The trade-off is a convenient optional conversion versus ambiguity, since both an incompatible value and a null input produce null.

**Real-World Analogy or Example:** A formatter tries to use `IFormattable` when an incoming object supports richer formatting.

**Implementation Details:**

```csharp
#nullable enable
using System;
using System.Globalization;

object value = 12.5m;
IFormattable? formatted = value as IFormattable;
Console.WriteLine(formatted?.ToString("F2", CultureInfo.InvariantCulture)
    ?? value.ToString());
object number = 42;
int? optional = number as int?;
Console.WriteLine(optional);
```

The target must be a reference type, a nullable value type, or an appropriately constrained type parameter. `number as int` is invalid because plain `int` cannot represent conversion failure.

<a id="i-exceptions"></a>
## 4.4 Exception Handling

**Simplest Definition:** Exception handling separates failure propagation from the normal return path and provides structured recovery and cleanup.

**How to Explain in an Interview:** I use exceptions for failures that an operation cannot complete normally, not as the routine branch for predictable input choices. I catch an exception where I can recover, translate it meaningfully, or establish a process boundary. Cleanup belongs in using or finally, while normal validation may use Try-style APIs. I preserve diagnostic information when rethrowing. The trade-off is clear failure propagation versus expensive exceptional paths and the risk of hiding defects through broad catches that pretend the operation succeeded.

**Real-World Analogy or Example:** A parser distinguishes malformed input from a programming defect instead of turning every failure into zero.

**Implementation Details:**

```csharp
using System;
using System.Globalization;

try
{
    Console.WriteLine(int.Parse("not-a-number", CultureInfo.InvariantCulture));
}
catch (FormatException ex)
{
    Console.Error.WriteLine($"Expected a whole number: {ex.Message}");
}
```

This boundary reports a rejected input; it does not claim success. Prefer `TryParse` for frequent expected invalid input.

```mermaid
flowchart LR
    A[Operation] --> B{Successful?}
    B -->|Yes| C[Return result]
    B -->|No| D[Find matching handler]
    D --> E[Cleanup during unwinding]
    E --> F[Recover or propagate]
```

Filters are evaluated during handler search, before stack unwinding.

<a id="i-try"></a>
### try

**Simplest Definition:** A try block identifies code whose exceptions may be handled by associated catches or whose cleanup is guaranteed by an associated finally.

**How to Explain in an Interview:** I keep a try block focused on the operation whose failure I actually understand. That makes each catch's meaning clear and avoids accidentally treating a later programming error as an expected operational problem. A try must be followed by catch, finally, or both. It does not prevent exceptions, and it does not automatically roll back partially completed work. The trade-off is structured control flow versus misplaced confidence; transactional behavior and compensation still need explicit design when several side effects are involved.

**Real-World Analogy or Example:** A bounded arithmetic operation is checked for overflow without wrapping unrelated application work in the same handler.

**Implementation Details:**

```csharp
using System;

int input = int.MaxValue;
try
{
    int next = checked(input + 1);
    Console.WriteLine(next);
}
catch (OverflowException)
{
    Console.Error.WriteLine("Cannot allocate the next numeric identifier.");
}
```

The arithmetic intentionally exercises a handled failure. Exceptions from methods called inside the block can also propagate into its handlers. For asynchronous work, `await` the task inside the intended `try`; creating a task alone does not observe its later failure.

<a id="i-catch"></a>
### catch

**Simplest Definition:** A catch block handles an exception matching its declared type and optional filter.

**How to Explain in an Interview:** I catch the narrowest exception that represents a failure I can handle meaningfully. More specific catches belong before general ones, and recovery must be explicit, such as rejecting an input or retrying a transient operation safely. I avoid returning a normal-looking result after an unknown failure. Catching Exception can be appropriate at a top-level boundary that records failure and terminates or reports it. The trade-off is resilience versus masking defects, so logging alone is not the same as recovery.

**Real-World Analogy or Example:** A command-line converter reports an out-of-range value differently from text that is not numeric.

**Implementation Details:**

```csharp
using System;
using System.Globalization;

try
{
    Console.WriteLine(int.Parse("999999999999", CultureInfo.InvariantCulture));
}
catch (FormatException)
{
    Console.Error.WriteLine("The input is not a whole number.");
}
catch (OverflowException)
{
    Console.Error.WriteLine("The number does not fit in Int32.");
}
```

A catch for a base exception type also matches derived exceptions. Exceptions thrown inside a catch are not handled by sibling catches attached to the same `try`.

<a id="i-finally"></a>
### finally

**Simplest Definition:** A finally block performs cleanup when control leaves its associated try, whether by normal completion, return, or exception unwinding.

**How to Explain in an Interview:** I use finally to restore state that must be restored even when an operation fails. Typical examples include releasing a synchronization primitive or resetting a temporary flag. For disposable resources, using expresses the same intent more directly. I keep cleanup small and avoid throwing from it because a cleanup exception can hide the original failure. The trade-off is reliable structured cleanup versus complexity if cleanup itself can fail, and it is not a guarantee against process termination or catastrophic runtime failure.

**Real-World Analogy or Example:** A machine's busy indicator must be cleared even when its work operation throws.

**Implementation Details:**

```csharp
using System;

public sealed class Machine
{
    public bool IsBusy { get; private set; }
    public void Run(Action operation)
    {
        ArgumentNullException.ThrowIfNull(operation);
        IsBusy = true;
        try { operation(); }
        finally { IsBusy = false; }
    }
}
```

This example is not a concurrency guard; simultaneous calls need synchronization. `Environment.FailFast`, forced process termination, and power loss can bypass managed cleanup. A finally block cannot be left with `return`.

<a id="i-throw"></a>
### throw

**Simplest Definition:** The throw statement raises an exception; a bare rethrow inside a catch preserves the current exception's original stack information.

**How to Explain in an Interview:** I throw when a method cannot honor its contract, and I choose an exception type that describes the failure. If I catch only to add local diagnostics and then propagate, I use bare throw so the original stack remains useful. Throwing the caught variable resets the visible stack origin to the rethrow point. If an abstraction boundary requires translation, I wrap the original as the inner exception. The trade-off is a clearer domain contract versus additional exception layers and potentially duplicated logging.

**Real-World Analogy or Example:** A reservation boundary logs the failed operation while preserving the original validation failure for its caller.

**Implementation Details:**

```csharp
using System;

public static class Reservation
{
    public static void Reserve(int seats)
    {
        try
        {
            if (seats <= 0)
                throw new ArgumentOutOfRangeException(nameof(seats));
        }
        catch (ArgumentOutOfRangeException ex)
        {
            Console.Error.WriteLine($"Reservation rejected: {ex.ParamName}");
            throw; // Preserves the original throw site; not "throw ex;".
        }
    }
}
```

Avoid redundant logging at every layer. For deferred rethrow outside a catch, `ExceptionDispatchInfo` preserves exception dispatch information.

<a id="i-custom"></a>
### Custom Exceptions

**Simplest Definition:** A custom exception is an application-defined exception type representing a failure callers need to distinguish programmatically.

**How to Explain in an Interview:** I create a custom exception when existing exception types cannot communicate a meaningful domain failure to callers. It should carry stable structured details rather than forcing consumers to parse its message. I derive from Exception, use the Exception suffix, and preserve an inner exception when translating a lower-level failure. I do not create a new exception for every method or use one for ordinary validation results. The trade-off is a clearer recovery contract versus more public types and compatibility responsibilities.

**Real-World Analogy or Example:** A booking service reports insufficient capacity with requested and available seat counts.

**Implementation Details:**

```csharp
#nullable enable
using System;

public sealed class CapacityExceededException : Exception
{
    public int Requested { get; }
    public int Available { get; }
    public CapacityExceededException(int requested, int available,
        Exception? inner = null)
        : base($"Requested {requested} seats; only {available} available.", inner)
        => (Requested, Available) = (requested, available);
}

public static class Capacity
{
    public static void Ensure(int requested, int available)
    {
        if (requested > available)
            throw new CapacityExceededException(requested, available);
    }
}
```

The nullable inner parameter permits creating a domain exception without an underlying failure. On .NET 8, do not add obsolete formatter-based exception serialization boilerplate to new code.

<a id="i-filters"></a>
### Exception Filters

**Simplest Definition:** A catch filter uses the when keyword to handle an exception only when an additional condition is true.

**How to Explain in an Interview:** I use exception filters when the same exception type can represent failures with different handling policies. A filter keeps the decision next to the catch and lets unmatched exceptions continue to an outer handler without catching and rethrowing them first. Filters run during handler search before stack unwinding, which matters for diagnostics and cleanup ordering. I keep filters side-effect free and cheap. The trade-off is precise handling versus complexity if filtering embeds business logic or depends on mutable state.

**Real-World Analogy or Example:** A batch processor handles a known missing item but lets missing critical configuration propagate.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var optional = new Dictionary<string, string>();
string key = "display-name";
try
{
    Console.WriteLine(optional[key]);
}
catch (KeyNotFoundException) when (key == "display-name")
{
    Console.WriteLine("Display name: anonymous");
}
```

The fallback is explicit and limited to an optional value. For ordinary dictionary lookups, prefer `TryGetValue`; this demonstrates filtering. A filter that throws is treated as false, so it must not be used for essential side effects.

<a id="i-best"></a>
### Best Practices

**Simplest Definition:** Good exception handling preserves evidence, makes recovery explicit, and avoids disguising failures as success.

**How to Explain in an Interview:** I validate contracts early, use Try-style APIs for expected alternatives, and catch failures only where I can make a meaningful decision. I preserve the original exception when propagating or translating it and avoid empty catches. For asynchronous operations I observe tasks and respect cancellation rather than reporting it as an unexpected defect. Retries need bounded policies and safe operations, not just another catch. The trade-off is robust recovery versus extra complexity, so my first question is whether recovery is actually correct.

**Real-World Analogy or Example:** A cancellable calculation lets the caller distinguish cancellation from an invalid request or a genuine computation failure.

**Implementation Details:**

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

public static class Calculator
{
    public static async Task<int> DoubleAsync(int value, CancellationToken token)
    {
        if (value < 0)
            throw new ArgumentOutOfRangeException(nameof(value));
        token.ThrowIfCancellationRequested();
        await Task.Delay(10, token);
        return checked(value * 2);
    }
}
```

The caller should await this task and decide how to report cancellation. Avoid `async void` except event handlers, broad swallowing, parsing exception messages, and retries of nonidempotent operations without safeguards. Do not expose secrets in error logs.

<a id="i-memory"></a>
## 4.5 Memory Management

**Simplest Definition:** Managed memory is reclaimed by the garbage collector, while resource ownership determines when external resources must be released.

**How to Explain in an Interview:** I separate memory lifetime from resource lifetime. The garbage collector traces reachable objects and eventually reclaims managed memory, but it does not promise timely release of file handles, locks, or other scarce resources. I use deterministic disposal for those resources and avoid treating finalizers as normal cleanup. Type semantics also matter: copying a value and copying a reference are different operations regardless of storage location. The trade-off is convenient automatic memory management versus allocation pressure and explicit resource ownership responsibilities.

**Real-World Analogy or Example:** An in-memory writer needs clear ownership even though no operating-system file is involved.

**Implementation Details:**

```csharp
using System;
using System.IO;
using System.Text;

using var buffer = new MemoryStream();
using (var writer = new StreamWriter(buffer, Encoding.UTF8, 1024, leaveOpen: true))
{
    writer.Write("toy payload");
}
Console.WriteLine(buffer.Length);
```

`leaveOpen` makes the stream owner explicit. The writer flushes on disposal; the buffer is disposed at scope exit. No file or external service is accessed.

```mermaid
flowchart LR
    A[Managed roots] --> B[Reachable object graph]
    B --> C[Survives collection]
    D[Unreachable managed objects] --> E[GC reclaims eventually]
    F[Owned disposable resource] --> G[Dispose at scope boundary]
```

<a id="i-stack-heap"></a>
### Stack vs Heap

**Simplest Definition:** Stack storage supports call-related lifetimes; the managed heap supports garbage-collected objects whose lifetimes are not tied to one call frame.

**How to Explain in an Interview:** I avoid saying that all value types live on the stack and all reference types live on the heap. A struct field can be embedded in a heap object, an array stores value elements inline, and a local may live in a register or be captured into a heap object. Stack allocation is useful for small bounded scratch buffers, but it has lifetime and size restrictions. The trade-off is reduced allocation pressure versus safety constraints and limited stack space.

**Real-World Analogy or Example:** A short formatting operation uses a tiny scratch buffer without creating a separate managed array.

**Implementation Details:**

```csharp
using System;

Span<int> scratch = stackalloc int[4];
scratch.Clear();
scratch[0] = 7;
int[] retained = scratch.ToArray();
Console.WriteLine(retained[0]);
```

`Span<T>` is a ref struct; stack-backed storage cannot escape its valid lifetime. In C# 12, ref-struct locals cannot be used in async methods. Bound `stackalloc` sizes and avoid repeated allocation inside loops. `ToArray` intentionally allocates managed storage.

<a id="i-value-reference"></a>
### Value vs Reference Types

**Simplest Definition:** Value-type assignment copies the value's fields; reference-type assignment copies a reference to the same object.

**How to Explain in an Interview:** I distinguish copying semantics from allocation location. Assigning a struct produces a separate value, but any references inside it still point to shared objects. Assigning a class reference creates an alias, not a new instance. Method parameters are passed by value by default in both cases, so a class parameter receives a copy of the reference. Ref and out change parameter passing explicitly. The trade-off is independent values versus shared identity, with copying costs and aliasing risks guiding the design.

**Real-World Analogy or Example:** Copying a parcel label separates its numeric fields but can still share its mutable notes list.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var first = new Label { Number = 1, Notes = new List<string>() };
var second = first;
second.Number = 2;
second.Notes.Add("fragile");
Console.WriteLine($"{first.Number}, {first.Notes.Count}"); // 1, 1

public struct Label
{
    public int Number;
    public List<string> Notes;
}
```

This is a shallow field copy, not deep cloning. Strings are reference types with immutable contents, illustrating that reference semantics and mutability are separate concerns.

<a id="i-boxing"></a>
### Boxing and Unboxing

**Simplest Definition:** Boxing copies a value type into an object representation; unboxing extracts a value of its exact boxed value type.

**How to Explain in an Interview:** I watch for boxing when value types flow through object-based APIs or interfaces, particularly in hot loops. Boxing normally allocates an object and copies the value, while unboxing copies the stored value back after checking its type. It is not the same as numeric conversion, so a boxed int cannot be directly unboxed as a long. Generic collections often avoid unnecessary boxing. The trade-off is interoperability with object-oriented APIs versus allocation pressure, copying, and possible runtime cast failures.

**Real-World Analogy or Example:** Putting a score into an object container preserves the score at that moment even if the original variable changes.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

int score = 10;
object boxed = score;
score = 20;
int restored = (int)boxed;
long widened = (long)(int)boxed;
var scores = new List<int> { restored };
Console.WriteLine($"{boxed}, {score}, {widened}, {scores.Count}");
```

`(long)boxed` would throw `InvalidCastException`. Boxing a nullable value with no value produces null; one with a value boxes the underlying value, not a `Nullable<T>` wrapper.

<a id="i-gc"></a>
### Garbage Collection

**Simplest Definition:** The .NET garbage collector reclaims managed memory occupied by objects that are no longer reachable from managed roots.

**How to Explain in an Interview:** I rely on the GC for managed memory rather than manually freeing objects. It traces reachability from roots such as active references and statics, so cycles can be collected but reachable unused objects remain alive. Generations make common short-lived allocations efficient, while long-lived retention and large allocations can increase collection costs. Collection timing is nondeterministic and unrelated to lexical scope alone. The trade-off is memory safety and convenience versus pauses and allocation pressure, which I investigate with measurements rather than forced collections.

**Real-World Analogy or Example:** A static event subscription can keep a listener alive until the listener unsubscribes.

**Implementation Details:**

```csharp
#nullable enable
using System;

public static class Notifications
{
    public static event Action? Changed;
    public static void Raise() => Changed?.Invoke();
}

public sealed class Listener : IDisposable
{
    public Listener() => Notifications.Changed += OnChanged;
    private void OnChanged() => Console.WriteLine("Changed");
    public void Dispose() => Notifications.Changed -= OnChanged;
}
```

The nullable event has no subscribers initially. Dispose the listener to detach its root path. Avoid routine `GC.Collect()`; it usually worsens throughput and does not fix retained references.

<a id="i-disposable"></a>
### IDisposable

**Simplest Definition:** IDisposable expresses deterministic cleanup of owned resources through a Dispose method.

**How to Explain in an Interview:** I implement IDisposable when a type owns disposable resources or directly manages a resource that needs timely release. Ownership is the key question: borrowing a dependency does not automatically mean I should dispose it. Dispose should normally be safe to call more than once, and public operations should reject use after disposal. The GC still reclaims the wrapper's managed memory separately. The trade-off is an explicit lifecycle for callers versus predictable release; asynchronous cleanup may instead require IAsyncDisposable and await using.

**Real-World Analogy or Example:** A toy payload reader owns its buffer and closes it when the reader's scope ends.

**Implementation Details:**

```csharp
using System;
using System.IO;
using System.Text;

public sealed class Payload : IDisposable
{
    private readonly MemoryStream _stream = new(Encoding.UTF8.GetBytes("toy"));
    private bool _disposed;
    public int ReadByte()
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        return _stream.ReadByte();
    }
    public void Dispose()
    {
        if (_disposed) return;
        _stream.Dispose();
        _disposed = true;
    }
}
```

A sealed type owning only managed disposable resources needs no finalizer or elaborate inheritance pattern. This implementation is not thread-safe. Prefer `SafeHandle` when wrapping native handles.

<a id="i-using"></a>
### using Statement

**Simplest Definition:** A using statement or declaration arranges disposal when control leaves the resource's scope.

**How to Explain in an Interview:** I use using to make ownership and cleanup visible at the point where a resource is acquired. The compiler generates try-finally-style cleanup, so disposal still occurs when the body returns or throws. A using declaration lasts until the enclosing scope ends, while a using block lets me shorten that lifetime. Multiple resources are disposed in reverse acquisition order. The trade-off is concise reliable cleanup versus accidentally keeping a resource open too long when the enclosing scope is large.

**Real-World Analogy or Example:** A toy file is read and its stream is closed before the file is deleted.

**Implementation Details:**

```csharp
using System;
using System.IO;

string path = Path.Combine(Environment.CurrentDirectory,
    $"csharp-using-toy-{Guid.NewGuid():N}.txt");
try
{
    File.WriteAllText(path, "toy data");
    using (var reader = new StreamReader(path))
        Console.WriteLine(reader.ReadToEnd());
}
finally
{
    if (File.Exists(path)) File.Delete(path);
}
```

Only a newly named toy file is touched, never repository source. `using System;` is an import, not resource management. `await using` requires asynchronous disposal support and an async context.

<a id="i-finalizers"></a>
### Finalizers

**Simplest Definition:** A finalizer is nondeterministic fallback cleanup for an unreachable object, primarily relevant when it directly owns unmanaged resources.

**How to Explain in an Interview:** I rarely write finalizers because most resource wrappers should own a SafeHandle instead. Finalization runs later on runtime-managed machinery, adds lifetime overhead, and cannot be relied on at process exit. It must not depend on other managed objects still being usable or let exceptions escape. Dispose remains the normal path, and a manual finalizable wrapper suppresses finalization after successful explicit cleanup. The trade-off is a last-resort safety net versus complexity and delayed release, not an alternative to deterministic ownership.

**Real-World Analogy or Example:** A handle wrapper has a safety net, but callers still close it promptly rather than waiting for a cleanup crew.

**Implementation Details:** This complete declaration wraps an externally supplied Windows file handle; the snippet itself opens no file and makes no native call.

```csharp
using System;
using Microsoft.Win32.SafeHandles;

public sealed class OwnedFileHandle : IDisposable
{
    private readonly SafeFileHandle _handle;
    public OwnedFileHandle(IntPtr handle)
    {
        if (handle == IntPtr.Zero || handle == new IntPtr(-1))
            throw new ArgumentException("Invalid Windows file handle.", nameof(handle));
        _handle = new SafeFileHandle(handle, ownsHandle: true);
    }
    public bool IsClosed => _handle.IsClosed;
    public void Dispose() => _handle.Dispose();
}
```

Transfer only a valid, exclusively owned OS file handle; never fabricate one or give the same owning handle to two wrappers. `SafeFileHandle` supplies native-release finalization, so this owner deliberately has no `~OwnedFileHandle()`. A handwritten finalizer uses `~TypeName()` and, with explicit disposal, `GC.SuppressFinalize(this)`; it should release only directly owned unmanaged state.
