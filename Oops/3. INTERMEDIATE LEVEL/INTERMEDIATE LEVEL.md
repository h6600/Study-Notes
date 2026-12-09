Notes are prepared by Harshal Dhake

<pre>
<a href="#topic-3-intermediate-level">3. INTERMEDIATE LEVEL</a>
│   │
│   ├── <a href="#topic-3-1-class-relationships">3.1 Class Relationships</a>
│   │   ├── <a href="#topic-association">Association</a>
│   │   ├── <a href="#topic-aggregation">Aggregation</a>
│   │   ├── <a href="#topic-composition">Composition</a>
│   │   ├── <a href="#topic-is-a-relationship">IS-A Relationship</a>
│   │   └── <a href="#topic-has-a-relationship">HAS-A Relationship</a>
│   │
│   ├── <a href="#topic-3-2-advanced-class-concepts">3.2 Advanced Class Concepts</a>
│   │   ├── <a href="#topic-static-class">Static Class</a>
│   │   ├── <a href="#topic-partial-class">Partial Class</a>
│   │   ├── <a href="#topic-nested-class">Nested Class</a>
│   │   ├── <a href="#topic-sealed-class">Sealed Class</a>
│   │   └── <a href="#topic-constructor-chaining">Constructor Chaining</a>
│   │
│   ├── <a href="#topic-3-3-object-concepts">3.3 Object Concepts</a>
│   │   ├── <a href="#topic-value-type-vs-reference-type">Value Type vs Reference Type</a>
│   │   ├── <a href="#topic-object-lifecycle">Object Lifecycle</a>
│   │   ├── <a href="#topic-shallow-copy">Shallow Copy</a>
│   │   ├── <a href="#topic-deep-copy">Deep Copy</a>
│   │   └── <a href="#topic-immutable-objects">Immutable Objects</a>
│   │
│   └── <a href="#topic-3-4-additional-concepts">3.4 Additional Concepts</a>
│       ├── <a href="#topic-generics">Generics</a>
│       ├── <a href="#topic-reflection">Reflection</a>
│       ├── <a href="#topic-boxing-and-unboxing">Boxing and Unboxing</a>
│       └── <a href="#topic-garbage-collection">Garbage Collection</a>
│
</pre>

Snippet setup: use C# 12 or later and .NET 8 or later with nullable reference types enabled (`<Nullable>enable</Nullable>` in the project file). Each `csharp` block independently replaces a console project's `Program.cs`; do not concatenate blocks because names repeat. Required namespaces and types appear in each block. All examples use the BCL, with no external packages. Diagrams require a Markdown renderer with Mermaid support.

<a id="topic-3-intermediate-level"></a>
# 3. INTERMEDIATE LEVEL

**Simplest Definition:** Intermediate OOP connects type design to relationships, construction, copying, runtime inspection, and object lifetime.

**How to Explain in an Interview:** “At the intermediate level, I move beyond defining classes and ask how objects collaborate and remain correct over time. I distinguish ownership from a simple reference, choose inheritance only for valid substitutability, and understand what copying actually duplicates. I also use generics to preserve type safety and know when reflection or boxing introduces runtime costs. The goal is predictable behavior, not more language features. I favor explicit ownership, small contracts, and immutable values where they simplify reasoning, while accepting the allocation or design costs they introduce.”

**Real-World Analogy or Example:** A catalog owns its dictionary structure, stores immutable product values, and returns a replacement value rather than changing a product another caller already holds.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var catalog = new Catalog<Product>();
catalog.Add("P1", new Product("Notebook", 5m));
Product original = catalog.Get("P1");
Product revised = original with { Price = 6m };
Console.WriteLine($"{original.Price}, {revised.Price}"); // 5, 6

sealed record Product(string Name, decimal Price);
sealed class Catalog<T> where T : notnull
{
    private readonly Dictionary<string, T> items = new(StringComparer.Ordinal);
    public void Add(string id, T item) => items.Add(id, item);
    public T Get(string id) => items[id];
}
```

The generic catalog does not make arbitrary `T` values immutable. This record contains only immutable members; a record containing a mutable list would share that list after `with`. Duplicate and missing keys throw in this deliberately small API.

---

<a id="topic-3-1-class-relationships"></a>
## 3.1 Class Relationships

**Simplest Definition:** Class relationships describe how objects know about, contain, own, or specialize other objects.

**How to Explain in an Interview:** “I describe a relationship by asking whether one type is another type or merely uses or contains it. Inheritance expresses is-a, while association covers collaboration and has-a relationships. Aggregation and composition refine has-a by describing ownership and conceptual lifetime. In C#, references alone do not enforce those UML distinctions; construction and API design communicate them. Choosing accurately prevents awkward hierarchies and accidental sharing. The trade-off is that ownership must be documented and enforced deliberately, especially when shared components or disposable resources are involved.”

**Real-World Analogy or Example:** An order references an independently existing customer but privately owns the line objects created through its API.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var customer = new Customer("Mina");
var order = new Order(customer);
order.AddLine("Pen", 2);
Console.WriteLine($"{order.Buyer.Name}: {order.LineCount} line");

sealed record Customer(string Name);
sealed class Order(Customer buyer)
{
    private readonly List<Line> lines = new();
    public Customer Buyer { get; } = buyer;
    public int LineCount => lines.Count;
    public void AddLine(string product, int quantity)
    {
        if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity));
        lines.Add(new Line(product, quantity));
    }
    private sealed record Line(string Product, int Quantity);
}
```

The customer reference is an association; private line creation models composition. A reference does not itself specify ownership or trigger disposal when its owner becomes unreachable.

```mermaid
classDiagram
    Customer "1" <-- "*" Order : associated buyer
    Order "1" *-- "*" Line : owns
    Team "1" o-- "*" Player : groups independently existing players
    Vehicle <|-- Van : is-a
```

| Relationship | Central meaning | Lifetime/ownership |
|---|---|---|
| Association | Knows or uses | Not specified |
| Aggregation | Groups independent parts | Parts may outlive group |
| Composition | Owns conceptual parts | Owner controls parts |
| IS-A | Substitutability | Not an ownership claim |
| HAS-A | Contains or references | May be aggregation or composition |

<a id="topic-association"></a>
### Association

**Simplest Definition:** Association means one object is connected to or collaborates with another, without implying ownership.

**How to Explain in an Interview:** “Association is the general relationship where objects know about each other or collaborate. It can be one-way or two-way and can involve one or many objects. A doctor can consult a patient without owning the patient's lifecycle. I keep navigation only where it is useful, because bidirectional references require consistency and can complicate serialization. Cycles are not inherently memory leaks in .NET, but objects remain live if something reachable still references them. Association alone says nothing about who must dispose a shared resource.”

**Real-World Analogy or Example:** A consultation links a doctor to a patient; deleting the appointment should not conceptually delete either person.

**Implementation Details:**

```csharp
using System;

var doctor = new Doctor("Dr. Lee");
var patient = new Patient("Arun");
var visit = new Consultation(doctor, patient);
Console.WriteLine(visit.Describe());

sealed record Doctor(string Name);
sealed record Patient(string Name);
sealed class Consultation(Doctor doctor, Patient patient)
{
    public string Describe() => $"{doctor.Name} consults {patient.Name}";
}
```

The consultation stores references, not copies of the people. In this example both participants are immutable records; association does not require immutability. Long-lived association owners can unintentionally retain otherwise unused objects.

<a id="topic-aggregation"></a>
### Aggregation

**Simplest Definition:** Aggregation is a whole-part relationship in which the parts can exist independently of the whole.

**How to Explain in an Interview:** “Aggregation describes a container or group that uses independently existing parts. A team has players, but a player still exists after leaving that team and may participate in another grouping. I usually represent this by accepting existing objects and managing membership rather than creating and owning their entire lifecycle. The distinction from composition is conceptual ownership, not a special C# keyword. Sharing is useful, but it means mutations to a part may be visible through several groups, so ownership and synchronization rules must remain explicit.”

**Real-World Analogy or Example:** Removing a player from a team changes membership, not the existence or identity of the player.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var player = new Player("Asha");
var team = new Team();
team.Add(player);
team.Remove(player);
Console.WriteLine($"{team.Count}, {player.Name}"); // 0, Asha

sealed class Player(string name)
{
    public string Name { get; } = name;
}
sealed class Team
{
    private readonly HashSet<Player> players = new();
    public int Count => players.Count;
    public bool Add(Player player)
    {
        ArgumentNullException.ThrowIfNull(player);
        return players.Add(player);
    }
    public bool Remove(Player player) => players.Remove(player);
}
```

`Player` uses reference identity here, so two separate instances with the same name are distinct members. Removing a reference is not disposal and does not guarantee immediate garbage collection.

<a id="topic-composition"></a>
### Composition

**Simplest Definition:** Composition is a strong whole-part relationship in which an object controls the creation and use of its conceptual parts.

**How to Explain in an Interview:** “Composition means an owner is responsible for a part as part of its own design. I create the part inside the owner, keep it private, and expose operations rather than handing out unrestricted access. This helps protect invariants and makes replacement an internal implementation detail. If the part is disposable, the owner normally disposes it deterministically. However, composition is not automatic cascading destruction in .NET: garbage collection follows reachability, and escaped references can keep a part alive. The trade-off is reduced independent access to owned parts.”

**Real-World Analogy or Example:** A shopping basket creates and updates its private entries; callers request additions instead of directly editing an entry collection.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var basket = new Basket();
basket.Add("Tea");
basket.Add("Tea");
Console.WriteLine(basket.QuantityOf("Tea")); // 2

sealed class Basket
{
    private readonly Dictionary<string, Entry> entries = new(StringComparer.Ordinal);
    public void Add(string product)
    {
        if (string.IsNullOrWhiteSpace(product)) throw new ArgumentException("Product required.");
        if (entries.TryGetValue(product, out Entry? entry))
            entry.Quantity = checked(entry.Quantity + 1);
        else
            entries.Add(product, new Entry());
    }
    public int QuantityOf(string product) =>
        entries.TryGetValue(product, out Entry? entry) ? entry.Quantity : 0;
    private sealed class Entry { public int Quantity { get; set; } = 1; }
}
```

Entries cannot escape through this API. C# has no composition modifier; private access and ownership conventions implement the design. Concurrent basket access would require synchronization.

<a id="topic-is-a-relationship"></a>
### IS-A Relationship

**Simplest Definition:** IS-A means a specialized type can be used wherever a more general type or contract is expected.

**How to Explain in an Interview:** “An is-a relationship should mean behavioral substitutability, not just that one class can inherit another syntactically. If a method accepts a read-only document, every subtype should support that document contract without surprising new restrictions. Interfaces can express the same substitutable capability without sharing class state. I avoid inheritance when the derived type would throw for normal base operations or need to weaken promises. The advantage is reusable callers; the cost is that every subtype must preserve the contract as the hierarchy evolves.”

**Real-World Analogy or Example:** An invoice is a printable document, so a print routine can accept it without knowing invoice-specific fields.

**Implementation Details:**

```csharp
using System;

Print(new Invoice("INV-7", 25m));
static void Print(Document document) => Console.WriteLine(document.Text());

abstract class Document
{
    public abstract string Text();
}
sealed class Invoice(string number, decimal total) : Document
{
    public override string Text() => $"Invoice {number}: {total:F2}";
}
```

Upcasting the invoice to `Document` preserves object identity and uses virtual dispatch. A taxonomy label is insufficient evidence of substitutability; define accepted inputs, returned results, and error behavior as part of the contract.

<a id="topic-has-a-relationship"></a>
### HAS-A Relationship

**Simplest Definition:** HAS-A means an object holds or uses another object as a component rather than being a subtype of it.

**How to Explain in an Interview:** “Has-a usually points me toward composition or aggregation instead of inheritance. A car has an engine; it is not an engine. By delegating to a component, I can vary that behavior without building a larger class hierarchy. If the component is supplied and shared, the relationship may be aggregation; if it is privately owned, it may be composition. The trade-off is extra delegation and ownership decisions. I state who creates, replaces, and disposes the component so callers do not accidentally invalidate shared dependencies.”

**Real-World Analogy or Example:** A music player has an audio output; replacing the output changes where sound goes without changing the player's identity.

**Implementation Details:**

```csharp
using System;

var player = new MusicPlayer(new ConsoleOutput());
player.Play("Morning theme");

interface IAudioOutput { void Write(string track); }
sealed class ConsoleOutput : IAudioOutput
{
    public void Write(string track) => Console.WriteLine($"Playing: {track}");
}
sealed class MusicPlayer(IAudioOutput output)
{
    public void Play(string track)
    {
        if (string.IsNullOrWhiteSpace(track)) throw new ArgumentException("Track required.");
        output.Write(track);
    }
}
```

The output is supplied externally and could be shared. This player does not claim ownership or dispose it. Holding an interface reference does not remove access to the underlying object's mutable state elsewhere.

---

<a id="topic-3-2-advanced-class-concepts"></a>
## 3.2 Advanced Class Concepts

**Simplest Definition:** Advanced class features control how classes are constructed, organized, scoped, and extended.

**How to Explain in an Interview:** “I choose class features to communicate intent rather than simply to use language syntax. A static helper has no instance identity, a partial class separates source contributions, and a nested type can hide an implementation detail. Sealing limits inheritance, while constructor chaining centralizes initialization rules. These features solve different problems and do not automatically improve a design when combined. I look at discoverability, testability, and invariants: for example, a named factory can make construction clearer, but a global mutable singleton can make tests and concurrency much harder.”

**Real-World Analogy or Example:** A validated retry policy uses a static factory to describe a common configuration while preserving one constructor as the source of validation rules.

**Implementation Details:**

```csharp
using System;

var policy = RetryPolicy.Standard();
Console.WriteLine($"{policy.Attempts} attempts, {policy.Delay.TotalSeconds} seconds");

sealed class RetryPolicy
{
    public RetryPolicy(int attempts) : this(attempts, TimeSpan.FromSeconds(1)) { }
    public RetryPolicy(int attempts, TimeSpan delay)
    {
        if (attempts < 1) throw new ArgumentOutOfRangeException(nameof(attempts));
        if (delay < TimeSpan.Zero) throw new ArgumentOutOfRangeException(nameof(delay));
        Attempts = attempts;
        Delay = delay;
    }
    public int Attempts { get; }
    public TimeSpan Delay { get; }
    public static RetryPolicy Standard() => new(3);
}
```

This class is sealed but not static: it has independent instances. The factory creates a new immutable policy per call. Configuration alone does not implement retries or determine whether an operation is safe to repeat.

<a id="topic-static-class"></a>
### Static Class

**Simplest Definition:** A static class groups static members and cannot be instantiated or inherited.

**How to Explain in an Interview:** “I use a static class for operations that do not need per-instance state, such as a pure conversion function. It cannot be constructed, used as a base class, or implement an interface as an instance type. Static does not mean singleton: a singleton is still an object with an identity and potentially interfaces. The main risk is global mutable state, which complicates concurrency and test isolation. I keep utility methods deterministic where possible and use injectable instances when behavior depends on time, configuration, or external services.”

**Real-World Analogy or Example:** A unit conversion chart applies the same formula to every caller and does not need its own object identity.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Temperature.CelsiusToFahrenheit(100)); // 212

static class Temperature
{
    public static double CelsiusToFahrenheit(double celsius)
    {
        if (!double.IsFinite(celsius))
            throw new ArgumentOutOfRangeException(nameof(celsius));
        double result = celsius * 9.0 / 5.0 + 32.0;
        if (!double.IsFinite(result)) throw new OverflowException("Conversion overflowed.");
        return result;
    }
}
```

No instance is allocated for calling this method. Static mutable fields, if added, would need synchronization; static initialization safety does not make later mutations thread-safe. Static fields of a generic type are separate for each closed constructed type.

<a id="topic-partial-class"></a>
### Partial Class

**Simplest Definition:** A partial class splits one type declaration across multiple source declarations that the compiler combines.

**How to Explain in an Interview:** “Partial classes let several source files contribute to one compiled type. They are especially useful when generated code and handwritten code need to coexist without editing the generated file. All parts belong to the same type, so they can access the same private members; this is not inheritance or multiple objects. The trade-off is discoverability because behavior is spread across files. I keep partial boundaries purposeful and avoid splitting a class merely to hide that it has become too large or taken on unrelated responsibilities.”

**Real-World Analogy or Example:** A generated customer schema declares storage, while handwritten code adds display behavior using that same private state.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new CustomerCard("  Maya  ").DisplayName); // Maya

partial class CustomerCard
{
    private readonly string name;
    public CustomerCard(string name)
    {
        ArgumentNullException.ThrowIfNull(name);
        this.name = name;
    }
}
partial class CustomerCard
{
    public string DisplayName => name.Trim();
}
```

Both parts are kept in one file here so the snippet is independent; they may be in different files in the same compilation. They must have matching type identity and compatible modifiers. Partial declarations cannot extend a type from a separately compiled assembly.

<a id="topic-nested-class"></a>
### Nested Class

**Simplest Definition:** A nested class is declared inside another type, often to keep a closely related implementation detail private.

**How to Explain in an Interview:** “I nest a class when its meaning and visibility belong inside another type. A private node type in a stack is a good example: callers should interact with stack operations, not link nodes themselves. Nested types can access private members of the containing type, but C# does not automatically give a nested instance a reference to an outer instance. I pass that reference explicitly if needed. The trade-off is tighter coupling and potentially crowded source files, so independently useful domain types usually deserve their own top-level declarations.”

**Real-World Analogy or Example:** A linked stack owns internal nodes like a cabinet owns hidden drawer tracks; callers use the cabinet, not its mechanism.

**Implementation Details:**

```csharp
using System;

var stack = new IntStack();
stack.Push(10);
stack.Push(20);
Console.WriteLine(stack.Pop()); // 20

sealed class IntStack
{
    private Node? head;
    public void Push(int value) => head = new Node(value, head);
    public int Pop()
    {
        Node node = head ?? throw new InvalidOperationException("Stack is empty.");
        head = node.Next;
        return node.Value;
    }
    private sealed class Node(int value, Node? next)
    {
        public int Value { get; } = value;
        public Node? Next { get; } = next;
    }
}
```

Each push allocates a node. Once popped and otherwise unreferenced, a node becomes eligible for collection, not immediately destroyed. Enable nullable reference types to get full checking for the `Node?` annotations.

<a id="topic-sealed-class"></a>
### Sealed Class

**Simplest Definition:** A sealed class is a class whose implementation cannot be extended through class inheritance.

**How to Explain in an Interview:** “I seal an implementation when subclassing is not part of its supported design. This reduces the number of extension interactions I must preserve and can help protect invariants. It does not prevent the class from implementing interfaces, and it does not make its state immutable or its methods automatically thread-safe. I can still substitute another implementation through an interface or compose the sealed object into a wrapper. The trade-off is losing subclass-based customization, so I provide a deliberate alternative when consumers need interchangeable behavior.”

**Real-World Analogy or Example:** A tax calculator implements a replaceable contract, but its specific calculation algorithm cannot be altered by a subclass.

**Implementation Details:**

```csharp
using System;

ITaxCalculator calculator = new FlatTaxCalculator(0.20m);
Console.WriteLine(calculator.TaxOn(50m)); // 10.00

interface ITaxCalculator { decimal TaxOn(decimal net); }
sealed class FlatTaxCalculator : ITaxCalculator
{
    private readonly decimal rate;
    public FlatTaxCalculator(decimal rate)
    {
        if (rate is < 0 or > 1) throw new ArgumentOutOfRangeException(nameof(rate));
        this.rate = rate;
    }
    public decimal TaxOn(decimal net) => net >= 0
        ? net * rate : throw new ArgumentOutOfRangeException(nameof(net));
}
```

Sealing does not block interface dispatch. This simplified calculator omits jurisdiction-specific rounding; production monetary rules must define it. JIT devirtualization is a possible optimization, not the semantic reason to use `sealed`.

<a id="topic-constructor-chaining"></a>
### Constructor Chaining

**Simplest Definition:** Constructor chaining delegates initialization to another constructor using `this(...)` or initializes the base class using `base(...)`.

**How to Explain in an Interview:** “Constructor chaining gives related construction paths one place to establish invariants. I use this to route convenient overloads into a complete constructor, and base to pass required initialization to a parent. The delegated constructor completes before the delegating constructor body runs; a this chain must eventually reach base construction and cannot be cyclic. This reduces duplicated validation, but long chains can obscure initialization order. I keep constructors focused, avoid overridable calls during construction, and use named factories when overloads stop conveying meaning clearly.”

**Real-World Analogy or Example:** A network endpoint can default to port 443, while a more explicit construction path still uses the same host and port validation.

**Implementation Details:**

```csharp
using System;

var endpoint = new Endpoint("example.test");
Console.WriteLine($"{endpoint.Host}:{endpoint.Port}"); // example.test:443

class NamedResource
{
    protected NamedResource(string name)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Name required.");
        Name = name;
    }
    public string Name { get; }
}
sealed class Endpoint : NamedResource
{
    public Endpoint(string host) : this(host, 443) { }
    public Endpoint(string host, int port) : base(host)
    {
        if (port is < 1 or > 65535) throw new ArgumentOutOfRangeException(nameof(port));
        Port = port;
    }
    public string Host => Name;
    public int Port { get; }
}
```

The call reaches `NamedResource`, then the two-argument body, then the one-argument body. Field initializers have additional ordering rules; “the base body runs first” is not a claim that every base field initializer precedes every derived initializer. No network connection is opened.

---

<a id="topic-3-3-object-concepts"></a>
## 3.3 Object Concepts

**Simplest Definition:** Object concepts describe identity, state, copying, mutability, and how managed objects become reachable or unreachable.

**How to Explain in an Interview:** “When reasoning about objects, I separate identity from value and a variable from the object it references. Assigning a class variable copies a reference, while copying a struct copies its fields, which may themselves contain references. A new top-level object does not guarantee independent nested data. I decide which state may be shared, which must be copied, and which should be immutable. Those choices affect correctness and allocation costs. Finally, managed memory lifetime is controlled by reachability, while resource cleanup often requires explicit disposal.”

**Real-World Analogy or Example:** Two variables can point to the same draft document, while a newly constructed draft has a separate identity even if its text initially matches.

**Implementation Details:**

```csharp
using System;

var first = new Draft("Initial");
Draft alias = first;
var independent = new Draft(first.Text);
alias.Text = "Edited";
Console.WriteLine(first.Text);                    // Edited
Console.WriteLine(independent.Text);              // Initial
Console.WriteLine(ReferenceEquals(first, alias));  // True
Console.WriteLine(ReferenceEquals(first, independent)); // False

sealed class Draft(string text)
{
    public string Text { get; set; } = text;
}
```

Sharing the initial string is safe because strings are immutable; the mutable property can later reference another string. Garbage collection does not distinguish an “owner variable”; it considers reachability through the managed object graph.

<a id="topic-value-type-vs-reference-type"></a>
### Value Type vs Reference Type

**Simplest Definition:** A value-type variable holds a value whose fields are copied on ordinary assignment; a reference-type variable holds a reference that is copied on ordinary assignment.

**How to Explain in an Interview:** “The key difference is copy semantics, not simply stack versus heap. Assigning a struct copies its fields, while assigning a class variable copies a reference to the same object. A struct containing a reference still shares the referenced object after a copy. Value types can live inside heap objects or arrays and can be boxed; reference locals may be optimized into registers. I choose value types for small value-like data and classes for identity or shared mutable state, balancing copy costs, aliasing, and intended equality semantics.”

**Real-World Analogy or Example:** Copying a form duplicates its quantity box, but if the form includes a pointer to a shared note list, both copies still reference that same list.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var first = new Parcel { Quantity = 1, Notes = new List<string>() };
Parcel second = first;
second.Quantity = 2;
second.Notes.Add("Shared note");
Console.WriteLine($"{first.Quantity}, {first.Notes.Count}"); // 1, 1

var customer = new Customer { Name = "Ana" };
Customer alias = customer;
alias.Name = "Bea";
Console.WriteLine(customer.Name); // Bea

struct Parcel
{
    public int Quantity;
    public List<string> Notes;
}
sealed class Customer
{
    public string Name { get; set; } = "";
}
```

| Aspect | Value type | Reference type |
|---|---|---|
| Assignment | Copies value fields | Copies reference |
| Typical examples | `int`, `decimal`, structs | Classes, arrays, strings |
| Null | Via `Nullable<T>` for ordinary structs | Possible reference value |
| Physical location | Context-dependent | Object normally managed on heap; reference storage varies |

Both categories pass arguments by value unless a by-reference modifier applies. `default(Parcel).Notes` is null; custom struct initialization does not change all default-value cases.

<a id="topic-object-lifecycle"></a>
### Object Lifecycle

**Simplest Definition:** An object's lifecycle includes allocation, initialization, use, possible disposal, and eventual memory reclamation after it becomes unreachable.

**How to Explain in an Interview:** “For a managed class, creation allocates and initializes an object before normal use. When it owns disposable resources, I use using or try-finally to end resource usage deterministically. Disposal is separate from garbage collection: Dispose does not delete the managed object, and the collector does not generally call Dispose for me. Once the object is unreachable, its memory becomes eligible for collection at an unspecified time. Finalizers are a specialized fallback for directly owned unmanaged resources, usually better handled through SafeHandle, not routine application cleanup.”

**Real-World Analogy or Example:** Checking out a reusable writing board creates an active session; returning it ends permission to use it even if a receipt referring to that session still exists.

**Implementation Details:**

```csharp
using System;
using System.IO;

using (var buffer = new OwnedBuffer())
{
    buffer.Write(42);
    Console.WriteLine(buffer.Length); // 1
}

sealed class OwnedBuffer : IDisposable
{
    private readonly MemoryStream stream = new();
    private bool disposed;
    public long Length
    {
        get { ObjectDisposedException.ThrowIf(disposed, this); return stream.Length; }
    }
    public void Write(byte value)
    {
        ObjectDisposedException.ThrowIf(disposed, this);
        stream.WriteByte(value);
    }
    public void Dispose()
    {
        if (disposed) return;
        stream.Dispose();
        disposed = true;
    }
}
```

`using` ensures disposal on exceptions. `MemoryStream` has no native file handle; it demonstrates ownership and closed-state semantics, not immediate release of unmanaged memory. The disposed object and its backing array may remain allocated while reachable. This example is not thread-safe.

```mermaid
flowchart LR
    A[Allocate and initialize] --> B[Use while reachable]
    B --> C[Dispose owned resources]
    B --> D[Becomes unreachable]
    C --> D
    D --> E[Eligible for GC]
    E --> F[Memory reclaimed at a later collection]
```

Disposal is optional for types without resource ownership; it is not an automatic step performed by the GC.

<a id="topic-shallow-copy"></a>
### Shallow Copy

**Simplest Definition:** A shallow copy creates a new outer object but copies its reference-valued fields without cloning their target objects.

**How to Explain in an Interview:** “A shallow copy duplicates the top-level object's field values. Value fields get copied, and reference fields still point to the same nested objects. MemberwiseClone is a common protected mechanism for class instances, while record with expressions also perform shallow member copying unless customized. This is efficient and often correct when nested state is immutable. It is unsafe to assume independence when nested state can change. I distinguish a shallow clone from plain class assignment, which does not create even a new outer object.”

**Real-World Analogy or Example:** Two folder covers can have different labels but still contain references to the same shared checklist.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var original = new Folder { Name = "Original" };
original.Tasks.Add("Review");
Folder copy = original.ShallowCopy();
copy.Name = "Copy";
copy.Tasks.Add("Publish");
Console.WriteLine($"{original.Name}: {original.Tasks.Count}"); // Original: 2
Console.WriteLine(ReferenceEquals(original, copy)); // False

sealed class Folder
{
    public string Name { get; set; } = "";
    public List<string> Tasks { get; } = new();
    public Folder ShallowCopy() => (Folder)MemberwiseClone();
}
```

`MemberwiseClone` does not run constructors and copies the list reference, including its backing-field value despite the get-only property. Avoid blindly cloning objects that own handles, subscriptions, or locks; two owners may then share resources incorrectly.

<a id="topic-deep-copy"></a>
### Deep Copy

**Simplest Definition:** A deep copy creates independent copies of the mutable objects that the chosen copy boundary includes.

**How to Explain in an Interview:** “A deep copy is about independent mutable state, not just calling new at the top level. I define which nested objects belong to the copy and recursively duplicate them, while safely sharing immutable values such as strings. Explicit copy constructors or named methods are often clearer than a generic cloning trick. Real object graphs can contain cycles and shared references, so a general copier needs identity tracking to preserve structure. Deep copying costs time and allocations, and external resources such as database connections usually should not be cloned at all.”

**Real-World Analogy or Example:** Copying a shipping form duplicates the editable destination address, so changing the copy's city does not reroute the original shipment.

**Implementation Details:**

```csharp
using System;

var original = new Shipment("S1", new Address("Pune"));
Shipment copy = original.DeepCopy();
copy.Destination.City = "Mumbai";
Console.WriteLine(original.Destination.City); // Pune
Console.WriteLine(copy.Destination.City);     // Mumbai

sealed class Address(string city)
{
    public string City { get; set; } = city;
    public Address DeepCopy() => new(City);
}
sealed class Shipment(string id, Address destination)
{
    public string Id { get; } = id;
    public Address Destination { get; } = destination;
    public Shipment DeepCopy() => new(Id, Destination.DeepCopy());
}
```

The immutable ID string is intentionally shared; the mutable address is not. This graph has no cycles. `ICloneable` does not specify shallow versus deep semantics, and serialization round-trips are not universally correct or efficient cloning mechanisms.

```mermaid
flowchart TD
    O[Original shipment] --> A[Original mutable address]
    S[Hypothetical shallow copy] --> A
    D[Deep copy] --> B[Independent mutable address]
```

<a id="topic-immutable-objects"></a>
### Immutable Objects

**Simplest Definition:** An immutable object's observable state cannot change after construction.

**How to Explain in an Interview:** “Immutability makes sharing easier because callers cannot change a value behind each other's backs. I establish valid state during construction, avoid mutating methods, and ensure mutable internals neither escape nor remain shared with caller-owned inputs. Readonly fields, get-only properties, and init accessors help, but none guarantees deep immutability when it references a mutable collection. Updates typically return new values, which can increase allocations, though structural sharing can reduce costs. I still consider safe publication and external side effects; immutable data does not make every surrounding operation thread-safe.”

**Real-World Analogy or Example:** A published exam score sheet takes a snapshot of submitted scores; changing the teacher's input array cannot alter the published result.

**Implementation Details:**

```csharp
using System;

int[] input = { 80, 90 };
var sheet = new ScoreSheet(input);
input[0] = 0;
Console.WriteLine(sheet.ScoreAt(0)); // 80
ScoreSheet revised = sheet.WithScore(0, 85);
Console.WriteLine($"{sheet.ScoreAt(0)}, {revised.ScoreAt(0)}"); // 80, 85

sealed class ScoreSheet
{
    private readonly int[] scores;
    public ScoreSheet(int[] scores)
    {
        ArgumentNullException.ThrowIfNull(scores);
        foreach (int score in scores)
            if (score is < 0 or > 100) throw new ArgumentOutOfRangeException(nameof(scores));
        this.scores = (int[])scores.Clone();
    }
    public int Count => scores.Length;
    public int ScoreAt(int index) => scores[index];
    public ScoreSheet WithScore(int index, int score)
    {
        int[] updated = (int[])scores.Clone();
        updated[index] = score;
        return new ScoreSheet(updated);
    }
}
```

No mutable array is returned. The simple update path copies twice to keep defensive-copy rules clear; an internal ownership-taking constructor could avoid the second copy. Concurrent mutation of the input during construction is not supported. Invalid indexes throw.

---

<a id="topic-3-4-additional-concepts"></a>
## 3.4 Additional Concepts

**Simplest Definition:** Generics, reflection, boxing, and garbage collection explain important connections between C# type design and runtime behavior.

**How to Explain in an Interview:** “These features help me explain why an object-oriented design behaves the way it does at runtime. Generics retain type information and often avoid boxing. Reflection inspects metadata but moves some errors and costs to runtime. Boxing creates an object representation of a value, while garbage collection reclaims unreachable managed objects. I do not optimize based on slogans such as all structs are cheap or reflection is always too slow. I select the simplest correct design, understand likely costs, and measure realistic workloads before introducing specialized machinery.”

**Real-World Analogy or Example:** A typed batch processor stores integers without converting each one into an `object`, while still being able to inspect the batch's runtime metadata.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var batch = new Batch<int>();
batch.Add(10);
batch.Add(20);
Console.WriteLine($"{batch.GetType().Name}: {batch.Count}, first={batch.First}");

sealed class Batch<T>
{
    private readonly List<T> values = new();
    public int Count => values.Count;
    public T First => values.Count > 0
        ? values[0] : throw new InvalidOperationException("Batch is empty.");
    public void Add(T value) => values.Add(value);
}
```

`List<int>` stores integer elements in its array without per-element boxing, but the list and backing array still allocate. `GetType()` exposes runtime type metadata. Objects are not collected merely because a method finished; remaining reachability determines eligibility.

<a id="topic-generics"></a>
### Generics

**Simplest Definition:** Generics define reusable types and methods with type parameters while retaining compile-time type checking.

**How to Explain in an Interview:** “Generics let me write an algorithm or container once without reducing every value to object. A generic dictionary checks key and value types at compile time, and value-type elements often avoid boxing. Constraints describe required capabilities, such as an interface or a non-null key, so the implementation can use those guarantees. The trade-off is more complex signatures and sometimes extra generated code for value-type specializations. I also remember that ordinary generic classes are invariant; variance is restricted to suitable interface and delegate type parameters.”

**Real-World Analogy or Example:** A lookup cabinet has a key format chosen when it is built; a cabinet keyed by integers rejects string keys before the program runs.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var users = new Index<int, string>();
users.Put(7, "Ravi");
if (users.TryGet(7, out string name)) Console.WriteLine(name);

sealed class Index<TKey, TValue> where TKey : notnull
{
    private readonly Dictionary<TKey, TValue> entries = new();
    public void Put(TKey key, TValue value) => entries[key] = value;
    public bool TryGet(TKey key, out TValue value)
    {
        if (entries.TryGetValue(key, out TValue? found))
        {
            value = found;
            return true;
        }
        value = default!;
        return false;
    }
}
```

`default!` only suppresses a nullable warning; the caller must check the boolean before using a missing result. The `notnull` constraint supports static analysis but is not runtime null validation. Constraints do not imply thread safety or deep immutability.

<a id="topic-reflection"></a>
### Reflection

**Simplest Definition:** Reflection inspects runtime type metadata and can dynamically read members, create objects, or invoke methods.

**How to Explain in an Interview:** “Reflection is useful when types are discovered dynamically, such as serializers, plugin systems, or diagnostic tools. It lets code inspect properties and attributes without naming every operation in advance. The cost is reduced compile-time checking, metadata lookup overhead, and extra care around trimming or ahead-of-time compilation. I prefer direct calls or generated code when the type is already known and performance matters. When reflection is necessary, I validate member shape, cache metadata where useful, and avoid treating private-member access as a legitimate public extension contract.”

**Real-World Analogy or Example:** A diagnostic screen reads a model's labeled property using metadata instead of hard-coding the property's getter call into every display routine.

**Implementation Details:**

```csharp
using System;
using System.Reflection;

var status = new JobStatus { State = "Ready" };
PropertyInfo property = typeof(JobStatus).GetProperty(nameof(JobStatus.State))
    ?? throw new InvalidOperationException("Property not found.");
if (property.PropertyType != typeof(string) || !property.CanRead)
    throw new InvalidOperationException("Expected a readable string property.");
Console.WriteLine(property.GetValue(status)); // Ready

sealed class JobStatus
{
    public string State { get; init; } = "";
}
```

This constant `typeof`/`nameof` lookup is easier for trimming tools to analyze than arbitrary type-name input. Reflection-driven frameworks may need preservation annotations or generated metadata. Invoked getters can execute code and throw; never assume inspection is side-effect-free.

<a id="topic-boxing-and-unboxing"></a>
### Boxing and Unboxing

**Simplest Definition:** Boxing creates an object containing a copy of a value-type value; unboxing extracts a value of the matching value type from that box.

**How to Explain in an Interview:** “Boxing happens when a value type needs an object or interface representation, which usually allocates and copies the value. Unboxing checks the boxed runtime value type and copies the value out; it is not a general numeric conversion. A boxed int cannot be directly unboxed as long, although I can unbox int and then convert it. Repeated boxing in hot loops adds allocation and collection pressure, so I use generic collections and suitable constrained methods. I still measure because not every apparent source-level allocation survives optimization.”

**Real-World Analogy or Example:** Boxing seals a snapshot of a number into a labeled container; changing the original number does not change the snapshot inside.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

int original = 7;
object boxed = original;
original = 9;
int restored = (int)boxed;
long widened = (long)(int)boxed;
Console.WriteLine($"{original}, {restored}, {widened}"); // 9, 7, 7

var typed = new List<int> { restored };
Console.WriteLine(typed[0]); // Elements are not boxed by storage in List<int>.

try { _ = (long)boxed; }
catch (InvalidCastException) { Console.WriteLine("Box contains Int32, not Int64."); }
```

Unboxing `null` to a nonnullable value type throws `NullReferenceException`. Boxing an empty `Nullable<int>` produces null; boxing a nonempty one boxes the underlying `int`. A struct converted to an interface can box; not every constrained generic interface call does.

<a id="topic-garbage-collection"></a>
### Garbage Collection

**Simplest Definition:** Garbage collection automatically reclaims managed memory occupied by objects that are no longer reachable from GC roots.

**How to Explain in an Interview:** “The .NET collector traces reachable objects from roots such as active references and static fields, then reclaims unreachable managed memory. It is generational because most objects die young; survivors may be promoted, while the large object heap has different collection and compaction behavior. Collection timing is nondeterministic, and cycles can be collected if the whole cycle is unreachable. The GC does not generally call Dispose or close my resources promptly. I reduce unnecessary allocations and unintended retention, use deterministic disposal for resources, and avoid forcing collections as a routine optimization.”

**Real-World Analogy or Example:** A library clears abandoned storage only when no active catalog or reader can reach it; a forgotten entry in a permanent catalog can keep a huge allocation alive.

**Implementation Details:**

```csharp
using System;

long before = GC.GetTotalAllocatedBytes(precise: true);
byte[] buffer = new byte[200_000];
buffer[0] = 42;
long after = GC.GetTotalAllocatedBytes(precise: true);
Console.WriteLine($"Allocated-byte counter change: {after - before}");
Console.WriteLine($"Current generation: {GC.GetGeneration(buffer)}");
GC.KeepAlive(buffer);
```

The allocation counter is cumulative process allocation, not currently live memory; other activity may contribute. A 200,000-byte array is normally on the large object heap, reported as generation 2. `KeepAlive` preserves liveness through that point; lexical scope alone does not guarantee it. No collection is forced.

| Area | Key behavior | Interview caution |
|---|---|---|
| Generation 0 | New small managed objects generally start here | Fast allocation is not free overall |
| Generations 1 and 2 | Surviving objects may be promoted | Long-lived roots can retain entire graphs |
| Large object heap | Large allocations, collected with generation 2 | Not compacted on every collection |
| Finalization | Special fallback for finalizable objects | Nondeterministic; can delay reclamation |
| Disposal | Explicit resource-lifetime protocol | Does not itself reclaim managed object memory |

Static events, unbounded caches, and long-lived delegates can cause retention without any native leak. Use allocation profiles and heap analysis before changing GC settings.
