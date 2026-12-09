Notes are prepared by Harshal Dhake

<pre>
<a href="#o-root">3. OBJECT-ORIENTED PROGRAMMING (OOPs)</a>
│   │
│   ├── <a href="#o-class-object">3.1 Class and Object</a>
│   │   ├── <a href="#o-class">Class</a>
│   │   ├── <a href="#o-object">Object</a>
│   │   ├── <a href="#o-fields">Fields</a>
│   │   ├── <a href="#o-properties">Properties</a>
│   │   └── <a href="#o-methods">Methods</a>
│   │
│   ├── <a href="#o-constructors">3.2 Constructors</a>
│   │   ├── <a href="#o-default-ctor">Default Constructor</a>
│   │   ├── <a href="#o-parameterized-ctor">Parameterized Constructor</a>
│   │   ├── <a href="#o-copy-ctor">Copy Constructor</a>
│   │   ├── <a href="#o-static-ctor">Static Constructor</a>
│   │   ├── <a href="#o-private-ctor">Private Constructor</a>
│   │   └── <a href="#o-chaining">Constructor Chaining</a>
│   │
│   ├── <a href="#o-access">3.3 Access Modifiers</a>
│   │   ├── <a href="#o-public">public</a>
│   │   ├── <a href="#o-private">private</a>
│   │   ├── <a href="#o-protected">protected</a>
│   │   ├── <a href="#o-internal">internal</a>
│   │   ├── <a href="#o-protected-internal">protected internal</a>
│   │   └── <a href="#o-private-protected">private protected</a>
│   │
│   ├── <a href="#o-pillars">3.4 Four Pillars of OOPs</a>
│   │   │
│   │   ├── <a href="#o-encapsulation">Encapsulation</a>
│   │   │   ├── <a href="#o-data-hiding">Data Hiding</a>
│   │   │   └── <a href="#o-getters-setters">Getters and Setters</a>
│   │   │
│   │   ├── <a href="#o-abstraction">Abstraction</a>
│   │   │   ├── <a href="#o-abstract-class">Abstract Class</a>
│   │   │   ├── <a href="#o-abstract-method">Abstract Method</a>
│   │   │   └── <a href="#o-interface">Interface</a>
│   │   │
│   │   ├── <a href="#o-inheritance">Inheritance</a>
│   │   │   ├── <a href="#o-single">Single Inheritance</a>
│   │   │   ├── <a href="#o-multilevel">Multilevel Inheritance</a>
│   │   │   ├── <a href="#o-hierarchical">Hierarchical Inheritance</a>
│   │   │   ├── <a href="#o-base">base Keyword</a>
│   │   │   └── <a href="#o-sealed">sealed Keyword</a>
│   │   │
│   │   └── <a href="#o-polymorphism">Polymorphism</a>
│   │       ├── <a href="#o-compile-time">Compile-Time Polymorphism</a>
│   │       ├── <a href="#o-runtime">Runtime Polymorphism</a>
│   │       ├── <a href="#o-overloading">Method Overloading</a>
│   │       ├── <a href="#o-overriding">Method Overriding</a>
│   │       ├── <a href="#o-virtual">virtual Keyword</a>
│   │       ├── <a href="#o-override">override Keyword</a>
│   │       └── <a href="#o-hiding">Method Hiding</a>
│   │
│   └── <a href="#o-relationships">3.5 Class Relationships</a>
│       ├── <a href="#o-association">Association</a>
│       ├── <a href="#o-aggregation">Aggregation</a>
│       ├── <a href="#o-composition">Composition</a>
│       ├── <a href="#o-is-a">IS-A Relationship</a>
│       └── <a href="#o-has-a">HAS-A Relationship</a>
│
</pre>

Examples are independent console programs for **C# 12 / .NET 8**. Each C# fence supplies its required imports and entry point; compile fences separately, not as one file. No packages beyond the BCL are needed. Invalid code is commented out. Examples intentionally omit production persistence, concurrency, and exhaustive domain validation; ownership diagrams describe design contracts, not garbage-collector rules.

<a id="o-root"></a>
# 3. OBJECT-ORIENTED PROGRAMMING (OOPs)

**Simplest Definition:** Object-oriented programming organizes software around objects that combine state with behavior and collaborate through contracts.

**How to Explain in an Interview:** I explain OOP as a way to assign responsibilities and protect valid state, rather than simply a list of language keywords. Classes describe objects, encapsulation guards their invariants, abstraction limits what callers need to know, inheritance models a valid subtype, and polymorphism allows implementations to vary behind a contract. I prefer composition when reuse does not require substitutability. OOP helps manage change, but excessive hierarchies and objects with too many responsibilities can make a design harder to understand.

**Real-World Analogy or Example:** A bank account accepts deposits through operations instead of exposing an editable balance cell.

**Implementation Details:**

```csharp
using System;

var account = new Account();
account.Deposit(50m);
Console.WriteLine(account.Balance); // 50
public sealed class Account
{
    public decimal Balance { get; private set; }
    public void Deposit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        Balance += amount;
    }
}
```

Private mutation protects one invariant in ordinary code; this account does not implement thread safety or monetary currency rules.

```mermaid
flowchart LR
    C[Caller] --> A[Public contract]
    A --> V[Validate invariant]
    V --> S[Private object state]
    A --> D[Collaborating dependency]
```

<a id="o-class-object"></a>
## 3.1 Class and Object

**Simplest Definition:** A class defines a reference type; an object is a runtime instance containing the state described by that type.

**How to Explain in an Interview:** A class is the definition of a kind of thing, while each object is a particular instance with its own identity and instance state. Variables of a class type hold references, so assigning one variable to another normally creates another reference to the same object. It does not duplicate that object's fields. I distinguish shared aliases from independent instances because this affects mutation, equality, and debugging. Static members belong to the type, whereas instance members participate in each object's behavior.

**Real-World Analogy or Example:** Two labels can identify the same suitcase, while two separately purchased suitcases remain distinct.

**Implementation Details:**

```csharp
using System;

var original = new Ticket { Status = "Open" };
Ticket alias = original;
var independent = new Ticket { Status = "Open" };
alias.Status = "Closed";
Console.WriteLine(original.Status); // Closed
Console.WriteLine(ReferenceEquals(original, independent)); // False
public sealed class Ticket
{
    public string Status { get; set; } = "Open";
}
```

Reference identity is not the same as domain equality. Overriding equality or using records can change value comparisons without making assignments deep copies.

<a id="o-class"></a>
### Class

**Simplest Definition:** A class declares a reference type with members such as fields, properties, constructors, and methods.

**How to Explain in an Interview:** I design a class around one coherent responsibility and the invariants it must maintain. Its public surface should express useful operations rather than expose every internal field. Constructors establish valid starting state, methods implement behavior, and properties expose appropriate observations or controlled updates. A class may inherit one direct base class and implement multiple interfaces. I avoid creating classes solely to wrap unrelated static helpers in mutable state, because an object should have a meaningful role rather than just satisfy a naming convention.

**Real-World Analogy or Example:** A thermostat class defines how a temperature setting is validated and adjusted.

**Implementation Details:**

```csharp
using System;

var thermostat = new Thermostat(21);
thermostat.SetTarget(23);
Console.WriteLine(thermostat.Target);
public sealed class Thermostat
{
    public Thermostat(int target) => SetTarget(target);
    public int Target { get; private set; }
    public void SetTarget(int target)
    {
        if (target < 5 || target > 35)
            throw new ArgumentOutOfRangeException(nameof(target));
        Target = target;
    }
}
```

Top-level classes default to internal accessibility if no modifier is given. Sealed is a design choice here, not a requirement for classes.

<a id="o-object"></a>
### Object

**Simplest Definition:** An object is a runtime instance with identity, state, and behavior.

**How to Explain in an Interview:** Creating an object with new allocates an instance and runs its initialization, while storing the result gives the caller a reference to it. Several variables may reference that same instance, and a null variable references no object. The garbage collector manages reclaiming unreachable managed objects, but it does not determine business ownership or promptly release external resources. I separate identity from equality: two objects can represent equal values while remaining different instances. This distinction matters for caching, updates, and object graphs.

**Real-World Analogy or Example:** Two library cards may have matching display names but still be separate physical cards.

**Implementation Details:**

```csharp
using System;

var first = new Badge("Asha");
var second = new Badge("Asha");
var alias = first;
Console.WriteLine(ReferenceEquals(first, second)); // False
Console.WriteLine(ReferenceEquals(first, alias));  // True
public sealed class Badge
{
    public Badge(string name) => Name = name;
    public string Name { get; }
}
```

Class assignment copies a reference. Use IDisposable and deterministic disposal for owned disposable resources; collection timing is not a resource-management contract.

<a id="o-fields"></a>
### Fields

**Simplest Definition:** A field is a variable declared directly in a type that stores instance or static state.

**How to Explain in an Interview:** Fields are the storage behind an object's implementation, so I normally keep mutable fields private and expose meaningful operations. Instance fields belong to each instance, while static fields are shared by the type. Readonly restricts reassignment of a field after its allowed initialization points; it does not make the referenced object deeply immutable. Const represents a compile-time constant and has different versioning behavior. Choosing the right storage form helps protect invariants, but access modifiers and readonly alone do not provide thread safety.

**Real-World Analogy or Example:** A readonly clipboard attachment cannot be replaced, but the pages clipped to it may still be edited.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var history = new History();
history.Add("Created");
Console.WriteLine(history.Count); // 1
public sealed class History
{
    private readonly List<string> _entries = new();
    public int Count => _entries.Count;
    public void Add(string entry) => _entries.Add(entry);
    // void Reset() => _entries = new(); // Invalid outside initialization.
}
```

Fields receive default values before constructors run. The list remains mutable; readonly protects the reference assignment, not its contents.

<a id="o-properties"></a>
### Properties

**Simplest Definition:** A property exposes a value through get, set, or init accessors rather than exposing storage directly.

**How to Explain in an Interview:** Properties provide field-like syntax while allowing validation, computed values, and controlled write access. An auto-property supplies compiler-generated storage, whereas a calculated property may store nothing. I keep getters inexpensive and unsurprising; a property that performs network I/O is usually better expressed as a method. A private setter or init accessor narrows mutation opportunities but does not automatically make referenced data immutable. Validation must also consider initialization and updates that span several properties, because independent setters cannot always protect a larger invariant.

**Real-World Analogy or Example:** A ticket gate accepts a valid passenger count instead of letting callers edit its internal counter unchecked.

**Implementation Details:**

```csharp
using System;

var booking = new Booking { Seats = 2 };
Console.WriteLine(booking.Seats);
public sealed class Booking
{
    private int _seats = 1;
    public int Seats
    {
        get => _seats;
        set
        {
            if (value < 1) throw new ArgumentOutOfRangeException(nameof(value));
            _seats = value;
        }
    }
}
```

This uses an explicit backing field compatible with C# 12. An ordinary property is not a variable that can be passed directly as ref or out.

<a id="o-methods"></a>
### Methods

**Simplest Definition:** A method defines an operation that a type or one of its instances can perform.

**How to Explain in an Interview:** In an object-oriented design, methods should represent responsibilities rather than arbitrary access to internal fields. A withdrawal method can validate an amount and preserve a balance invariant in one place. Instance methods can use the receiver's state; static methods have no implicit receiver. I make side effects clear and return useful results when callers need them. Methods do not automatically make a sequence of state updates transactional or thread safe, so consistency across threads or external systems needs an additional design.

**Real-World Analogy or Example:** A warehouse offers Reserve rather than allowing every caller to subtract directly from stock.

**Implementation Details:**

```csharp
using System;

var stock = new Stock(5);
Console.WriteLine(stock.TryReserve(3)); // True
Console.WriteLine(stock.Available);   // 2
public sealed class Stock
{
    public Stock(int initial)
    {
        if (initial < 0) throw new ArgumentOutOfRangeException(nameof(initial));
        Available = initial;
    }
    public int Available { get; private set; }
    public bool TryReserve(int count)
    {
        if (count <= 0) throw new ArgumentOutOfRangeException(nameof(count));
        if (count > Available) return false;
        Available -= count;
        return true;
    }
}
```

Expected insufficient stock is represented by false; invalid requests throw. This check-then-update is deliberately single-threaded.

<a id="o-constructors"></a>
## 3.2 Constructors

**Simplest Definition:** A constructor initializes a new instance and establishes the state required for valid use.

**How to Explain in an Interview:** I use constructors to make invalid initial states difficult to represent. They have the type's name and no return type, and they can validate inputs or establish dependencies. Constructors are not inherited; a derived constructor must invoke an accessible base constructor, explicitly or implicitly. I keep construction predictable and avoid virtual calls because overrides can observe partially initialized state. Expensive asynchronous setup often belongs in a factory or explicit initialization workflow rather than being hidden in a constructor that callers expect to finish promptly.

**Real-World Analogy or Example:** A transit pass must receive a valid owner before it can leave the issuing desk.

**Implementation Details:**

```csharp
using System;

var pass = new TravelPass("Mira");
Console.WriteLine(pass.Owner);
public sealed class TravelPass
{
    public TravelPass(string owner)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(owner);
        Owner = owner;
    }
    public string Owner { get; }
}
```

| Constructor form | Purpose | Important rule |
|---|---|---|
| Parameterless | No caller-supplied arguments | Compiler supplies one only if no instance constructor is declared |
| Parameterized | Require initial inputs | Validate before exposing usable state |
| Copy | Define explicit duplication | Ordinary classes get no automatic public copy constructor |
| Static | Initialize type-wide state | Runtime invokes; failure usually prevents later use |
| Private | Restrict direct creation | Factories can call it from inside the type |
| Chained | Reuse initialization | `this(...)` or `base(...)`, not both directly |

<a id="o-default-ctor"></a>
### Default Constructor

**Simplest Definition:** For an ordinary class with no declared instance constructors, the compiler supplies a parameterless constructor, often called the default constructor.

**How to Explain in an Interview:** I clarify whether default means compiler-generated or simply a constructor with no parameters. An explicitly written parameterless constructor is not compiler-generated and may run custom logic. For an ordinary non-abstract class, the implicit constructor is public, limited by the containing type's visibility, and calls the base parameterless constructor. Declaring any instance constructor suppresses this implicit one. Field default values are separate from constructor synthesis, so a constructor with an empty body does not imply useful domain defaults. Struct construction has additional rules and should not be generalized from classes.

**Real-World Analogy or Example:** An uncustomized counter starts at zero without requiring a special initialization form.

**Implementation Details:**

```csharp
using System;

var counter = new Counter(); // Compiler-provided parameterless constructor.
Console.WriteLine(counter.Count); // 0
var named = new NamedCounter("Requests");
Console.WriteLine(named.Name);
public class Counter
{
    public int Count { get; set; }
}
public class NamedCounter
{
    public NamedCounter(string name) => Name = name;
    public string Name { get; }
}
// var invalid = new NamedCounter(); // No implicit parameterless constructor.
```

An inaccessible or missing base parameterless constructor makes implicit base construction fail to compile. Abstract classes receive a protected implicit constructor.

<a id="o-parameterized-ctor"></a>
### Parameterized Constructor

**Simplest Definition:** A parameterized constructor requires or accepts inputs used to initialize a new object.

**How to Explain in an Interview:** A parameterized constructor lets a type state which information is required before an instance is useful. I use it for validated domain values and required dependencies, instead of creating an empty object and hoping callers remember several setters. Construction should reject invalid input early without leaking a partially initialized object. Too many constructor parameters can indicate that the class owns too many responsibilities, although some immutable value objects legitimately have several components. Optional parameters are convenient but retain their usual call-site default versioning behavior.

**Real-World Analogy or Example:** A parcel cannot be created for shipping until its destination and positive weight are known.

**Implementation Details:**

```csharp
using System;

var parcel = new Parcel("Delhi", 2m);
Console.WriteLine($"{parcel.Destination}: {parcel.Kilograms} kg");
public sealed class Parcel
{
    public Parcel(string destination, decimal kilograms)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(destination);
        if (kilograms <= 0) throw new ArgumentOutOfRangeException(nameof(kilograms));
        Destination = destination;
        Kilograms = kilograms;
    }
    public string Destination { get; }
    public decimal Kilograms { get; }
}
```

Get-only properties can be assigned during construction. These primitive inputs give this object immutable exposed state; that would not follow automatically for mutable reference inputs.

<a id="o-copy-ctor"></a>
### Copy Constructor

**Simplest Definition:** A copy constructor explicitly initializes an object from another object of the same type.

**How to Explain in an Interview:** Ordinary classes do not automatically receive a public copy constructor, so I define one when duplication has a clear domain meaning. The key question is whether the copy shares referenced objects or duplicates them. A shallow copy preserves references, while a deep copy must deliberately handle mutable descendants and possibly cycles. I document this policy rather than claiming that a constructor guarantees independence. Immutable components can safely be shared. Records have compiler-supported copying behavior, but even their typical copies are not automatically deep.

**Real-World Analogy or Example:** Duplicating a playlist should create a separate song list while safely reusing immutable song names.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var original = new Playlist();
original.Add("Intro");
var copy = new Playlist(original);
copy.Add("Finale");
Console.WriteLine($"{original.Count}, {copy.Count}"); // 1, 2
public sealed class Playlist
{
    private readonly List<string> _songs;
    public Playlist() => _songs = new();
    public Playlist(Playlist source)
    {
        ArgumentNullException.ThrowIfNull(source);
        _songs = new List<string>(source._songs);
    }
    public int Count => _songs.Count;
    public void Add(string song) => _songs.Add(song);
}
```

The list is copied, but elements are shared strings, which are immutable. Replacing strings with mutable Song objects would require a separate element-copy policy.

<a id="o-static-ctor"></a>
### Static Constructor

**Simplest Definition:** A static constructor runs type-wide initialization under runtime control, without parameters or an access modifier.

**How to Explain in an Interview:** A static constructor initializes shared state once for a particular runtime type, with separate initialization for different closed generic types. The runtime coordinates execution; callers cannot invoke it directly. I keep it short and deterministic because blocking or circular initialization can cause serious problems. If it throws, callers generally receive TypeInitializationException, and the runtime does not simply retry that initializer on the next access. I avoid fragile network or configuration discovery here because a transient failure can make the type unusable for the remaining lifetime of that loaded type.

**Real-World Analogy or Example:** A shared conversion table is prepared before the service first uses it.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Codec.Header);
Console.WriteLine(Codec.Header); // Initialization message appears only once.
public static class Codec
{
    public static readonly string Header;
    static Codec()
    {
        Console.WriteLine("Initializing Codec");
        Header = Convert.ToHexString(new byte[] { 0x43, 0x53 });
    }
}
```

An explicit static constructor restricts the runtime's early-initialization freedom compared with a type marked beforefieldinit. Accessing a const alone does not trigger type initialization.

<a id="o-private-ctor"></a>
### Private Constructor

**Simplest Definition:** A private constructor restricts direct construction to code with access inside its containing type.

**How to Explain in an Interview:** I use a private constructor when callers should obtain instances through a named factory, cached instance, or controlled creation policy. The constructor still runs normally; its accessibility only restricts who can invoke it. A private constructor by itself does not implement a singleton, because methods inside the type may create many instances. A static class is usually clearer for a type that must never have instances. Factories can improve naming and validation, but they add indirection and should not obscure ownership or failure behavior.

**Real-World Analogy or Example:** An identification office issues validated IDs instead of allowing callers to stamp arbitrary raw values.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(CustomerId.Create(7).Value);
public sealed class CustomerId
{
    private CustomerId(int value) => Value = value;
    public int Value { get; }
    public static CustomerId Create(int value)
    {
        if (value <= 0) throw new ArgumentOutOfRangeException(nameof(value));
        return new CustomerId(value);
    }
}
// var invalid = new CustomerId(7); // Constructor is inaccessible here.
```

Each successful factory call above returns a fresh object. Private construction is an API boundary, not a security guarantee against reflection or privileged runtime mechanisms.

<a id="o-chaining"></a>
### Constructor Chaining

**Simplest Definition:** Constructor chaining delegates initialization to another constructor using `this(...)` or an immediate base constructor using `base(...)`.

**How to Explain in an Interview:** I use constructor chaining to centralize initialization rules and avoid duplicating validation across overloads. This delegates to another constructor of the same class, while base selects a constructor on the immediate base class. Every chain eventually reaches base construction, and constructor bodies complete from base toward derived after their initializers have run. A constructor cannot directly specify both this and base, and circular this chains are invalid. I avoid virtual calls during construction because dispatch can reach a derived override before its constructor body establishes invariants.

**Real-World Analogy or Example:** A short application form forwards to the complete form, which first establishes the shared identity record.

**Implementation Details:**

```csharp
using System;

var user = new User();
Console.WriteLine(user.Name);
public class Entity
{
    public Entity(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Name = name;
        Console.WriteLine("Entity body");
    }
    public string Name { get; }
}
public sealed class User : Entity
{
    public User() : this("Guest") => Console.WriteLine("User() body");
    public User(string name) : base(name) => Console.WriteLine("User(name) body");
}
```

Output bodies: Entity, User(name), User(). Instance field initializers have separate ordering rules: derived field initializers run before the base constructor body, so this body sequence is not the entire initialization sequence.

```mermaid
flowchart LR
    A["User()"] --> B["this: User(name)"]
    B --> C["base: Entity(name)"]
    C --> D["Entity body"]
    D --> E["User(name) body"]
    E --> F["User() body"]
```

<a id="o-access"></a>
## 3.3 Access Modifiers

**Simplest Definition:** Access modifiers define which source-code contexts can access a type or member.

**How to Explain in an Interview:** I start with the narrowest accessibility that supports the intended collaboration. Public defines an external contract, private hides implementation, internal supports assembly-local collaboration, and protected creates an extension surface for derived types. Protected internal is an OR combination, while private protected is an AND combination. These rules describe code accessibility, not user authorization or a security sandbox. The containing type also limits effective visibility, so a public member inside an internal class does not become an independently public API.

**Real-World Analogy or Example:** A building has public reception, staff-only rooms, and rooms reserved for specialized staff.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new Order().Describe());
public sealed class Order
{
    private readonly Guid _id = Guid.NewGuid();
    internal string ShortId => _id.ToString("N")[..8];
    public string Describe() => $"Order {ShortId}";
}
```

| Modifier | Declaring type | Unrelated, same assembly | Derived, other assembly | Unrelated, other assembly |
|---|---|---|---|---|
| public | Yes | Yes | Yes | Yes |
| private | Yes | No | No | No |
| protected | Yes | No | Yes, with receiver rules | No |
| internal | Yes | Yes | No | No |
| protected internal | Yes | Yes | Yes, protected rules | No |
| private protected | Yes | No (unless derived) | No | No |

This table assumes public containing types and no friend assemblies. Protected access through an instance in derived code is restricted by that receiver's compile-time type.

<a id="o-public"></a>
### public

**Simplest Definition:** Public makes a member accessible wherever its containing type is accessible.

**How to Explain in an Interview:** I treat public members as promises to external callers, not simply as the easiest way to make code compile. A public API should expose stable domain operations, validate untrusted inputs, and avoid returning mutable implementation details accidentally. Making a member public does not override the accessibility of its containing type, and public signatures cannot expose less accessible types. A small public surface is easier to document and evolve. Access checks are also unrelated to whether a particular authenticated user may perform an operation.

**Real-World Analogy or Example:** A restaurant's menu exposes ordering choices, not arbitrary access to the kitchen's storage.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new Greeter().Greet("Asha"));
public sealed class Greeter
{
    public string Greet(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return $"Hello, {name}";
    }
}
```

The caller can invoke Greet but gets no implied authorization in a real service. Changing or removing this public signature can break consumers.

<a id="o-private"></a>
### private

**Simplest Definition:** Private limits member access to its declaring type and contexts such as its nested types that have private access.

**How to Explain in an Interview:** Private members allow a class to change its internal representation without forcing every caller to change. I use private fields and helpers to maintain invariants behind a focused public interface. Derived classes cannot directly access a base class's private members, even though the base portion still holds its own state and behavior. Private is the default for class members when accessibility is omitted. I do not equate private with cryptographic secrecy, and I avoid exposing a mutable private collection through a public getter that defeats the boundary.

**Real-World Analogy or Example:** A safe's dial mechanism is hidden while a controlled unlock operation remains available.

**Implementation Details:**

```csharp
using System;

var meter = new Meter();
meter.Record();
Console.WriteLine(meter.Reading); // 1
public sealed class Meter
{
    private int _reading;
    public int Reading => _reading;
    public void Record() => _reading = checked(_reading + 1);
}
// meter._reading = -1; // Invalid: private member.
```

Private access does not stop methods inside Meter from corrupting its state; the implementation must still be correct.

<a id="o-protected"></a>
### protected

**Simplest Definition:** Protected makes a member available inside its declaring class and eligible derived-class contexts.

**How to Explain in an Interview:** Protected is a contract for inheritance rather than general public consumption. I expose protected hooks only when subclasses genuinely need them, because derived code becomes coupled to that extension surface. Access can cross assembly boundaries, but a derived class cannot use an arbitrary base-typed receiver to access a protected instance member. The receiver must satisfy the derived-access rules. I often prefer protected methods over protected mutable fields, so the base class can retain control over validation and representation while still enabling specialization.

**Real-World Analogy or Example:** A training supervisor grants specialized employees access to a calibration operation, not to all customers.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new Sensor().Sample()); // 1
public class Device
{
    private int _sequence;
    protected int NextSequence() => ++_sequence;
}
public sealed class Sensor : Device
{
    public int Sample() => NextSequence();
    public int SampleOther(Sensor other) => other.NextSequence();
    // int Invalid(Device other) => other.NextSequence(); // Invalid receiver.
}
```

A consumer outside the hierarchy cannot call NextSequence. Protected does not require a member to be virtual; accessibility and overriding are independent decisions.

<a id="o-internal"></a>
### internal

**Simplest Definition:** Internal normally permits access only within the assembly that defines the type or member.

**How to Explain in an Interview:** Internal is useful for collaborating implementation types that should not become a package's public API. The boundary is an assembly, not a namespace, directory, project folder, or solution. Two namespaces in one assembly can access internal members, while matching namespaces in different assemblies cannot by default. Friend assemblies configured with InternalsVisibleTo are a deliberate exception, commonly used for tests. I avoid using that exception casually because it expands coupling. Internal controls source accessibility but does not make sensitive values secret at runtime.

**Real-World Analogy or Example:** Employees in different departments of one company can use an internal directory unavailable to other companies.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new PublicFormatter().Format(7));
internal static class Padding
{
    internal static string Apply(int number) => number.ToString("D4");
}
public sealed class PublicFormatter
{
    public string Format(int number) => Padding.Apply(number);
}
```

The public method returns string, not the internal helper type. An ordinary top-level class with no accessibility modifier is internal.

<a id="o-protected-internal"></a>
### protected internal

**Simplest Definition:** Protected internal permits access from the same assembly OR from eligible derived-class contexts in another assembly.

**How to Explain in an Interview:** I emphasize the OR rule because the name is often misread as a restriction requiring both conditions. Unrelated code in the same assembly can access a protected internal member. Derived code in another assembly can also access it through the protected route and must obey protected receiver restrictions. This is a wider surface than either modifier alone. I use it only when both assembly collaboration and external subclass extension are intentional, since narrowing it later can break either kind of consumer.

**Real-World Analogy or Example:** A workshop is open to any employee at headquarters or to certified specialists from branch offices.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new LibraryBase().Describe()); // Same-assembly, unrelated caller.
Console.WriteLine(new Plugin().Run());
public class LibraryBase
{
    protected internal string Describe() => "library operation";
}
public sealed class Plugin : LibraryBase
{
    public string Run() => Describe();
}
```

All types here compile in one assembly. In a separate assembly, Plugin can use the inherited member, but an unrelated caller cannot use `new LibraryBase().Describe()`.

<a id="o-private-protected"></a>
### private protected

**Simplest Definition:** Private protected permits access inside the declaring class or eligible derived classes within the same assembly.

**How to Explain in an Interview:** Private protected combines inheritance and assembly membership with an AND rule. A subclass in the same assembly can access the member, but an unrelated class in that assembly cannot, and a subclass in another ordinary assembly cannot either. This lets a library share internal extension hooks without promising them to external inheritors. I contrast it directly with protected internal, which uses OR and is much broader. Protected receiver restrictions still apply, so it is not unrestricted access to every base instance.

**Real-World Analogy or Example:** A specialized maintenance room requires both employment at this site and membership in the maintenance team.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new InternalWorker().Run());
public class FrameworkBase
{
    private protected string Core() => "same-assembly subclass hook";
}
public sealed class InternalWorker : FrameworkBase
{
    public string Run() => Core();
}
// new FrameworkBase().Core(); // Invalid: unrelated caller, even in this assembly.
```

The external-subclass restriction assumes no friend-assembly arrangement. Unlike protected internal, same-assembly membership alone is not sufficient.

<a id="o-pillars"></a>
## 3.4 Four Pillars of OOPs

**Simplest Definition:** Encapsulation, abstraction, inheritance, and polymorphism are complementary ways to organize and vary object behavior.

**How to Explain in an Interview:** I distinguish the pillars by the problem each solves. Encapsulation protects state and invariants, abstraction exposes a useful contract while hiding irrelevant mechanics, inheritance models a subtype relationship, and polymorphism lets callers work through a contract with varied implementations. They work together but do not require deep class hierarchies. Interfaces and composition often provide variation with less coupling. I explain a concrete use case and its trade-offs rather than claiming every object-oriented design must maximize all four features in every class.

**Real-World Analogy or Example:** A payment terminal exposes Pay while hiding balance rules and supporting different payment implementations.

**Implementation Details:**

```csharp
using System;

IPayment payment = new Wallet(20m);
Console.WriteLine(payment.Pay(5m)); // True
public interface IPayment
{
    bool Pay(decimal amount);
}
public sealed class Wallet : IPayment
{
    private decimal _balance;
    public Wallet(decimal balance)
    {
        if (balance < 0) throw new ArgumentOutOfRangeException(nameof(balance));
        _balance = balance;
    }
    public bool Pay(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        if (amount > _balance) return false;
        _balance -= amount;
        return true;
    }
}
```

This example uses interface subtyping, not class implementation inheritance. It is intentionally single-threaded and omits payment-system durability.

| Pillar | Central question | Common mistake |
|---|---|---|
| Encapsulation | Who may change valid state? | Public setters for every field |
| Abstraction | What must the caller know? | Confusing abstraction only with abstract classes |
| Inheritance | Is the subtype substitutable? | Reusing code despite incompatible behavior |
| Polymorphism | Which implementation honors the contract? | Confusing overload selection with overriding |

<a id="o-encapsulation"></a>
### Encapsulation

**Simplest Definition:** Encapsulation groups state with behavior and controls how that state can be observed or changed.

**How to Explain in an Interview:** Encapsulation is more than adding private fields and automatic properties. The goal is to preserve invariants by exposing operations that represent valid domain actions. A balance property with an unrestricted setter may hide a field syntactically while still allowing invalid balances. I prefer methods such as Deposit and Withdraw when transitions have rules. Encapsulation reduces the number of places that must understand internal representation, but the object must also avoid leaking mutable references that let callers bypass those rules indirectly.

**Real-World Analogy or Example:** A vending machine accepts valid purchases instead of exposing the motor and cash drawer.

**Implementation Details:**

```csharp
using System;

var machine = new VendingMachine(2);
machine.Dispense();
Console.WriteLine(machine.Remaining); // 1
public sealed class VendingMachine
{
    public VendingMachine(int count)
    {
        if (count < 0) throw new ArgumentOutOfRangeException(nameof(count));
        Remaining = count;
    }
    public int Remaining { get; private set; }
    public void Dispense()
    {
        if (Remaining == 0) throw new InvalidOperationException("Empty.");
        Remaining--;
    }
}
```

The invariant is Remaining >= 0. Encapsulation alone does not synchronize simultaneous callers.

<a id="o-data-hiding"></a>
#### Data Hiding

**Simplest Definition:** Data hiding prevents callers from directly depending on or mutating a type's internal representation.

**How to Explain in an Interview:** I use data hiding to keep implementation decisions changeable and protect state from accidental corruption. Private storage is a starting point, but returning the same mutable list through a public member can expose it again. Even a readonly field or read-only interface does not necessarily mean the underlying object is immutable. Depending on the contract, I return a snapshot, immutable data, or a controlled read-only view. Each option has costs in allocation, freshness, and complexity, so I choose deliberately rather than rely on labels.

**Real-World Analogy or Example:** A museum shares a catalog copy rather than handing visitors the editable inventory ledger.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var roster = new Roster();
roster.Add("Mira");
string[] snapshot = roster.Snapshot();
snapshot[0] = "Changed outside";
Console.WriteLine(roster.Snapshot()[0]); // Mira
public sealed class Roster
{
    private readonly List<string> _names = new();
    public void Add(string name) => _names.Add(name);
    public string[] Snapshot() => _names.ToArray();
}
```

Each snapshot allocates a new array. This isolates the collection structure and uses immutable string elements; mutable element objects would still be shared.

<a id="o-getters-setters"></a>
#### Getters and Setters

**Simplest Definition:** Getters read a property's value, while setters control assignments to it.

**How to Explain in an Interview:** Accessors let a type expose convenient value syntax without giving up all control over storage. A getter can calculate a value, and a setter can validate a proposed update or restrict who may perform it. I avoid putting slow or surprising side effects in getters. Public setters are appropriate for some data-transfer models, but domain objects often need narrower mutation methods. An init accessor limits normal assignment to initialization contexts; it does not deep-freeze referenced objects or guarantee that all combinations of property values are valid.

**Real-World Analogy or Example:** A volume knob displays the current setting and rejects values outside the device's supported range.

**Implementation Details:**

```csharp
using System;

var speaker = new Speaker { Volume = 30 };
Console.WriteLine(speaker.Volume);
public sealed class Speaker
{
    private int _volume;
    public int Volume
    {
        get => _volume;
        set
        {
            if (value is < 0 or > 100)
                throw new ArgumentOutOfRangeException(nameof(value));
            _volume = value;
        }
    }
}
```

The setter's implicit value parameter holds the proposed assignment. Validate before mutating backing state so a failed assignment leaves the old value intact.

<a id="o-abstraction"></a>
### Abstraction

**Simplest Definition:** Abstraction exposes the essential operations a caller needs while hiding irrelevant implementation details.

**How to Explain in an Interview:** I describe abstraction as choosing the right level of detail for a consumer. A message sender contract tells a caller how to request delivery without exposing whether delivery uses a file, console, or remote service. Interfaces and abstract classes support this, but even a well-named method can be an abstraction. The benefit is reduced coupling and easier substitution; the risk is designing vague contracts that conceal important guarantees such as ordering, failure, or latency. A useful abstraction hides mechanics without hiding obligations.

**Real-World Analogy or Example:** A doorbell button exposes Ring without requiring visitors to understand its wiring.

**Implementation Details:**

```csharp
using System;

SendWelcome(new ConsoleSender(), "Mira");
static void SendWelcome(IMessageSender sender, string name) =>
    sender.Send($"Welcome, {name}");
public interface IMessageSender
{
    void Send(string message);
}
public sealed class ConsoleSender : IMessageSender
{
    public void Send(string message) => Console.WriteLine(message);
}
```

The caller depends on the interface, but the contract still needs real-system delivery and failure semantics. A console implementation does not prove a network sender has identical reliability.

<a id="o-abstract-class"></a>
#### Abstract Class

**Simplest Definition:** An abstract class cannot be instantiated directly and can combine shared implementation with members subclasses must implement.

**How to Explain in an Interview:** I choose an abstract class when related subtypes need shared state, constructor-enforced invariants, or a common implementation framework. It can contain concrete methods, abstract methods, properties, and protected hooks. An interface is often better for a capability spanning unrelated types because a class can inherit only one base class. Abstract classes still run constructors when a concrete subclass is created. I avoid overloading the base with assumptions that some subclasses cannot honor, because shared code is not enough to justify an inheritance relationship.

**Real-World Analogy or Example:** All shipment types share an identifier, but each computes its own delivery cost.

**Implementation Details:**

```csharp
using System;

Shipment shipment = new LocalShipment("S-1");
Console.WriteLine($"{shipment.Id}: {shipment.Cost()}");
public abstract class Shipment
{
    protected Shipment(string id)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        Id = id;
    }
    public string Id { get; }
    public abstract decimal Cost();
}
public sealed class LocalShipment : Shipment
{
    public LocalShipment(string id) : base(id) { }
    public override decimal Cost() => 5m;
}
```

`new Shipment(...)` is invalid. The abstract class's constructor initializes the base portion of LocalShipment.

<a id="o-abstract-method"></a>
#### Abstract Method

**Simplest Definition:** An abstract method declares an operation without a body and requires an implementation in a concrete derived class.

**How to Explain in an Interview:** An abstract method marks behavior that the base class cannot sensibly implement but can require as part of its contract. It is implicitly virtual, so derived concrete classes implement it with override rather than introducing an unrelated new member. An abstract derived class may defer that obligation further. I use abstract methods when a meaningful default would be misleading; if a sensible reusable default exists, virtual may be more appropriate. The base class can call the method during normal operations, but should avoid constructor-time virtual dispatch.

**Real-World Analogy or Example:** Every geometric shape must report area, but the common shape definition cannot supply one universal formula.

**Implementation Details:**

```csharp
using System;

Shape shape = new Square(3);
Console.WriteLine(shape.Area()); // 9
public abstract class Shape
{
    public abstract double Area();
}
public sealed class Square : Shape
{
    private readonly double _side;
    public Square(double side)
    {
        if (!double.IsFinite(side) || side < 0)
            throw new ArgumentOutOfRangeException(nameof(side));
        _side = side;
    }
    public override double Area() => _side * _side;
}
```

An ordinary abstract instance method ends with a semicolon and must be declared in an abstract class. This floating-point example does not guarantee exact arithmetic for all magnitudes.

<a id="o-interface"></a>
#### Interface

**Simplest Definition:** An interface defines a contract that implementing types agree to provide without requiring a shared class base.

**How to Explain in an Interview:** I use interfaces for capabilities that multiple unrelated types can implement and consumers can depend on independently of concrete classes. A class can implement several interfaces while inheriting only one class. Interfaces do not provide per-instance fields or instance constructors. Modern C# allows features such as default implementations and static abstract members, so saying interfaces contain only abstract methods is outdated. I keep contracts focused and document semantics, because matching signatures alone does not ensure implementations honor ordering, ownership, or failure expectations.

**Real-World Analogy or Example:** Several kinds of devices support a common printable contract even though their internal mechanisms differ.

**Implementation Details:**

```csharp
using System;

IPrintable printable = new Invoice("INV-7");
printable.Print();
public interface IPrintable
{
    void Print();
}
public sealed class Invoice : IPrintable
{
    private readonly string _number;
    public Invoice(string number) => _number = number;
    public void Print() => Console.WriteLine($"Invoice {_number}");
}
```

| Interface | Abstract class |
|---|---|
| Multiple interfaces per implementing class | One direct class base |
| Models a capability/contract | Can share instance state and constructors |
| No instance fields | Can contain instance fields |
| May have default members in modern C# | May have concrete and abstract members |

Implicit implementation of this interface method is public. Explicit implementation is another option and is accessed through the interface.

<a id="o-inheritance"></a>
### Inheritance

**Simplest Definition:** Inheritance creates a derived class that specializes a base class and can be used through the base type's contract.

**How to Explain in an Interview:** I justify inheritance with substitutability, not only code reuse. A derived instance should honor the base contract so callers do not need special cases for it. C# supports one direct class base and multiple implemented interfaces. Constructors are not inherited, and private base state remains controlled by the base implementation. Inheritance introduces coupling to base behavior, so changes to a base class can affect many subclasses. When there is no genuine IS-A relationship, composing an object from collaborators is usually a safer reuse strategy.

**Real-World Analogy or Example:** A savings account is an account only if it preserves the account operations and their promised rules.

**Implementation Details:**

```csharp
using System;

Document document = new SignedDocument("Proposal", "Mira");
Console.WriteLine(document.Title);
public class Document
{
    public Document(string title) => Title = title;
    public string Title { get; }
}
public sealed class SignedDocument : Document
{
    public SignedDocument(string title, string signer) : base(title) => Signer = signer;
    public string Signer { get; }
}
```

The implicit conversion to Document does not create another object or remove the signer state. Access through the base type exposes only that type's accessible contract.

<a id="o-single"></a>
#### Single Inheritance

**Simplest Definition:** Single class inheritance means a class has one immediate class base.

**How to Explain in an Interview:** C# allows a class to inherit from one direct class base, which avoids multiple competing sources of instance state and inherited implementation. The class may still implement multiple interfaces, so single class inheritance does not mean only one contract. I choose a base type that represents a stable common responsibility and supports valid substitution. If two unrelated implementation families both seem necessary, that often suggests delegating to collaborators rather than forcing one hierarchy. A class with no explicit base ultimately derives from object.

**Real-World Analogy or Example:** A taxi specializes one vehicle definition while also being able to support several capabilities.

**Implementation Details:**

```csharp
using System;

var taxi = new Taxi("MH-01");
Console.WriteLine(taxi.Registration);
Console.WriteLine(taxi.Fare(3m));
public class Vehicle
{
    public Vehicle(string registration) => Registration = registration;
    public string Registration { get; }
}
public sealed class Taxi : Vehicle
{
    public Taxi(string registration) : base(registration) { }
    public decimal Fare(decimal kilometers)
    {
        if (kilometers < 0) throw new ArgumentOutOfRangeException(nameof(kilometers));
        return 30m + kilometers * 15m;
    }
}
```

This class has one direct base, Vehicle. Real fare rules require more domain policy; the example illustrates structure rather than a production tariff.

<a id="o-multilevel"></a>
#### Multilevel Inheritance

**Simplest Definition:** Multilevel inheritance forms a chain in which a class derives from another derived class.

**How to Explain in an Interview:** A multilevel hierarchy passes inherited contracts through several levels, such as Entity to Employee to Manager. Each level can add behavior or override inherited virtual behavior, and construction ultimately initializes the base portions before derived constructor bodies complete. This can express a real progression of specialization, but it increases the number of places a maintainer must inspect to understand one object. I keep hierarchies shallow when possible and avoid putting unrelated policy decisions at different levels simply to maximize reuse.

**Real-World Analogy or Example:** A manager has employee identity, and an employee has the shared identity of an organizational entity.

**Implementation Details:**

```csharp
using System;

var manager = new Manager(7, "Platform");
Console.WriteLine($"{manager.Id}: {manager.Team}");
public class Entity
{
    public Entity(int id) => Id = id;
    public int Id { get; }
}
public class Employee : Entity
{
    public Employee(int id) : base(id) { }
}
public sealed class Manager : Employee
{
    public Manager(int id, string team) : base(id) => Team = team;
    public string Team { get; }
}
```

Manager remains assignable to Employee and Entity. It does not inherit their constructors; each shown constructor forwards required arguments explicitly.

<a id="o-hierarchical"></a>
#### Hierarchical Inheritance

**Simplest Definition:** Hierarchical inheritance occurs when multiple classes derive from the same base class.

**How to Explain in an Interview:** I use a shared base when sibling types genuinely share a contract and possibly a small amount of stable implementation. Each sibling can specialize virtual or abstract behavior independently, letting callers handle a collection through the base type. Siblings are not subtypes of each other, and shared ancestry does not guarantee identical additional capabilities. The risk is a growing base class full of features needed by only some children. Interfaces and composition can keep those optional capabilities separate instead of forcing them onto every subtype.

**Real-World Analogy or Example:** Email and SMS notifications share a send operation while using different delivery mechanisms.

**Implementation Details:**

```csharp
using System;

Notification[] messages = { new EmailNotice(), new SmsNotice() };
foreach (Notification message in messages) message.Send("Ready");
public abstract class Notification
{
    public abstract void Send(string text);
}
public sealed class EmailNotice : Notification
{
    public override void Send(string text) => Console.WriteLine($"Email: {text}");
}
public sealed class SmsNotice : Notification
{
    public override void Send(string text) => Console.WriteLine($"SMS: {text}");
}
```

These are console simulations, not actual delivery services. Each sibling overrides the same contract; neither can be implicitly converted to the other.

```mermaid
classDiagram
    Notification <|-- EmailNotice
    Notification <|-- SmsNotice
    class Notification {
        <<abstract>>
        +Send(text) void
    }
```

<a id="o-base"></a>
#### base Keyword

**Simplest Definition:** Base accesses eligible immediate-base members or selects a base constructor from a derived class.

**How to Explain in an Interview:** Base lets a derived class explicitly reuse accessible behavior from its base class. In a constructor initializer, base supplies required initialization arguments. In an override, base.Method calls the base implementation rather than redispatching to the same override, which is useful when extending a default behavior. It does not grant access to private base members or refer to a separate object. I use it carefully because tightly sequencing base and derived implementations can increase coupling and make later changes to the base contract more difficult.

**Real-World Analogy or Example:** A priority label adds a marker after obtaining the ordinary label text from the shared implementation.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new PriorityLabel("Box").Render()); // [Priority] Box
public class Label
{
    private readonly string _text;
    public Label(string text) => _text = text;
    public virtual string Render() => _text;
}
public sealed class PriorityLabel : Label
{
    public PriorityLabel(string text) : base(text) { }
    public override string Render() => $"[Priority] {base.Render()}";
}
```

Base selects Label.Render here. Writing `Render()` inside the override instead would recurse into the override and eventually exhaust the stack.

<a id="o-sealed"></a>
#### sealed Keyword

**Simplest Definition:** Sealed prevents deriving from a class, or prevents further overriding of a particular overridden member.

**How to Explain in an Interview:** I seal a class when extension through inheritance is not an intended contract, which helps keep invariants and future changes manageable. A sealed override is more selective: subclasses may still exist, but they cannot replace that virtual slot's implementation again. Sealed does not make an object immutable, prohibit interfaces, or prevent composition. The runtime may optimize some calls when it can prove their target, but I do not use speculative performance claims as the main design reason for closing an inheritance surface.

**Real-World Analogy or Example:** A certified processing step cannot be replaced by a downstream specialization, even when other customization remains possible.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new FinalReport().Format());
public class Report
{
    public virtual string Format() => "raw";
}
public class AuditedReport : Report
{
    public sealed override string Format() => "audited";
}
public sealed class FinalReport : AuditedReport
{
    // public override string Format() => "changed"; // Invalid: sealed override.
}
```

FinalReport cannot have subclasses. AuditedReport can, but its Format slot cannot be overridden; a separately hidden member would not replace virtual dispatch through Report.

<a id="o-polymorphism"></a>
### Polymorphism

**Simplest Definition:** Polymorphism lets related operations or contracts work with different forms or implementations.

**How to Explain in an Interview:** In C# interviews, I separate compile-time overload selection from runtime virtual or interface dispatch. Overloading chooses a signature from static argument information in ordinary calls. Runtime polymorphism then lets a base or interface reference invoke a concrete implementation without the caller checking its exact type. This reduces branching in clients and supports substitution, but only when implementations honor the same semantic contract. I avoid claiming that every same-named method participates in runtime polymorphism, because method hiding creates a different behavior.

**Real-World Analogy or Example:** A common shipping desk requests a price without needing a type check for each shipping strategy.

**Implementation Details:**

```csharp
using System;

IShipping[] options = { new Economy(), new Express() };
foreach (IShipping option in options) Console.WriteLine(option.Price());
public interface IShipping
{
    decimal Price();
}
public sealed class Economy : IShipping
{
    public decimal Price() => 5m;
}
public sealed class Express : IShipping
{
    public decimal Price() => 12m;
}
```

| Mechanism | What selects behavior? | Requires inheritance/interface? |
|---|---|---|
| Overloading | Static argument types and conversions, normally | No |
| Overriding | Runtime receiver type for selected virtual slot | Class inheritance |
| Interface dispatch | Runtime implementation of selected contract member | Interface implementation |
| Hiding | Member lookup from static receiver type, then any slot dispatch | Same-named inherited member |

<a id="o-compile-time"></a>
#### Compile-Time Polymorphism

**Simplest Definition:** Compile-time polymorphism commonly refers to selecting an overload from information available during compilation.

**How to Explain in an Interview:** I explain compile-time polymorphism using overloaded methods or operators whose applicable form is determined by static types and conversion rules. The compiler does not inspect the future runtime contents of an object variable to choose a more specific overload. This enables useful APIs with consistent names, but excessive conversions or optional parameters can make resolution ambiguous. It differs from overriding: a bound virtual signature can still dispatch at runtime afterward. Dynamic arguments introduce runtime binding and are a separate case from ordinary static overload resolution.

**Real-World Analogy or Example:** The intake form's declared category determines which desk processes it, even if its contents could fit a narrower category.

**Implementation Details:**

```csharp
using System;

string text = "hello";
object general = text;
Console.WriteLine(Inspector.Kind(text));    // string
Console.WriteLine(Inspector.Kind(general)); // object
public static class Inspector
{
    public static string Kind(string value) => "string";
    public static string Kind(object value) => "object";
}
```

Both variables contain references to the same string, but their declared types select different overloads. This example does not use dynamic.

<a id="o-runtime"></a>
#### Runtime Polymorphism

**Simplest Definition:** Runtime polymorphism selects an overridden or interface implementation based on the actual receiver object.

**How to Explain in an Interview:** Runtime polymorphism lets a caller use a stable base or interface contract while concrete behavior varies with the object provided. The compiler first checks that the operation exists on the reference's type. For a virtual call, runtime dispatch follows the object's override chain for that selected member. This is useful for strategies, plugins, and testing boundaries without repeated type switches. It introduces an extension contract that must remain coherent, so implementations should preserve the promises callers rely on rather than merely share a method name.

**Real-World Analogy or Example:** The same Draw request produces a circle or rectangle according to the shape actually supplied.

**Implementation Details:**

```csharp
using System;

Shape shape = new Circle();
shape.Draw(); // Circle
public abstract class Shape
{
    public abstract void Draw();
}
public sealed class Circle : Shape
{
    public override void Draw() => Console.WriteLine("Circle");
}
```

The variable's static type makes Draw available; the object's type supplies Circle.Draw. The runtime may devirtualize machine code while preserving these observable semantics.

```mermaid
flowchart LR
    A["Shape reference"] --> B["Compile: bind Draw contract"]
    B --> C["Runtime receiver: Circle"]
    C --> D["Circle.Draw implementation"]
```

<a id="o-overloading"></a>
#### Method Overloading

**Simplest Definition:** Method overloading provides several methods with one name and different permitted parameter signatures.

**How to Explain in an Interview:** I use overloads to support related ways of requesting the same operation, such as searching by numeric identifier or textual code. Selection normally uses argument types at compile time, so overloads should be intuitive under conversion rules. Return types, parameter names, and default values alone cannot distinguish overloads. Ref versus out or in alone is also insufficient for otherwise identical declarations. I avoid unrelated meanings behind the same name and check common null calls, because multiple reference-type overloads can make those calls ambiguous.

**Real-World Analogy or Example:** A ticket office accepts either a ticket number or a booking code through clearly related lookup operations.

**Implementation Details:**

```csharp
using System;

var lookup = new TicketLookup();
Console.WriteLine(lookup.Find(7));
Console.WriteLine(lookup.Find("ABC"));
public sealed class TicketLookup
{
    public string Find(int id) => $"Ticket number {id}";
    public string Find(string code)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(code);
        return $"Booking {code}";
    }
}
```

These overloads have different parameter types. Their return type is deliberately the same; this is not virtual dispatch or replacement of inherited behavior.

<a id="o-overriding"></a>
#### Method Overriding

**Simplest Definition:** Overriding replaces the implementation of an inherited virtual or abstract member for a derived type.

**How to Explain in an Interview:** An override participates in the same virtual member slot as its base declaration. A call through a base reference can therefore execute the derived implementation when the actual object is derived. The base member must support overriding, and the derived declaration must use override with a compatible signature and accessibility. I preserve the base contract rather than strengthen requirements unexpectedly. Base.Method can reuse the previous implementation when appropriate. New hiding is different because it creates a separate lookup result instead of overriding that inherited slot.

**Real-World Analogy or Example:** A weekend pricing policy specializes the normal pricing rule while retaining the same Price operation.

**Implementation Details:**

```csharp
using System;

Pricing pricing = new WeekendPricing();
Console.WriteLine(pricing.Price(100m)); // 90
public class Pricing
{
    public virtual decimal Price(decimal subtotal)
    {
        if (subtotal < 0) throw new ArgumentOutOfRangeException(nameof(subtotal));
        return subtotal;
    }
}
public sealed class WeekendPricing : Pricing
{
    public override decimal Price(decimal subtotal) => base.Price(subtotal) * 0.9m;
}
```

The override keeps base validation and changes the result. Ordinary non-virtual methods cannot be overridden.

<a id="o-virtual"></a>
#### virtual Keyword

**Simplest Definition:** Virtual supplies a default instance-member implementation that derived classes may override.

**How to Explain in an Interview:** I mark behavior virtual when replacing it is an intentional and supported extension point. Unlike an abstract member, a virtual member has a usable implementation, so a subclass does not have to override it. Calls through the base contract dispatch to the most specific override for the runtime object. This flexibility increases design obligations because subclasses may depend on when and how hooks are called. I avoid making every method virtual automatically, especially constructor-invoked methods that could run against incomplete derived state.

**Real-World Analogy or Example:** A report template supplies a normal heading that specialized reports can replace.

**Implementation Details:**

```csharp
using System;

Report regular = new Report();
Report urgent = new UrgentReport();
Console.WriteLine(regular.Header());
Console.WriteLine(urgent.Header());
public class Report
{
    public virtual string Header() => "Report";
}
public sealed class UrgentReport : Report
{
    public override string Header() => "Urgent report";
}
```

Virtual is an opt-in for ordinary class methods; they are non-virtual by default. Static methods do not use ordinary instance virtual dispatch.

<a id="o-override"></a>
#### override Keyword

**Simplest Definition:** Override explicitly implements or replaces an inherited abstract, virtual, or already overridden member.

**How to Explain in an Interview:** Override asks the compiler to verify that this declaration belongs to an inherited overridable contract. That catches mistakes where a changed signature would otherwise introduce an unrelated method. The override normally preserves accessibility and has a compatible return type; supported covariant reference returns are a special case, not arbitrary return-type changes. An override remains overridable unless sealed. I distinguish this declaration intent from virtual on the base, and from new, which intentionally hides a member instead of continuing the same virtual slot.

**Real-World Analogy or Example:** A named replacement part must fit the existing interface rather than merely look similar.

**Implementation Details:**

```csharp
using System;

Operation operation = new ValidatedOperation();
Console.WriteLine(operation.Describe());
public class Operation
{
    public virtual string Describe() => "operation";
}
public class ValidatedOperation : Operation
{
    public override string Describe() => "validated operation";
    // public override string Describe(int level) => "x";
    // Invalid: no inherited overridable member with that signature.
}
```

The successful declaration is compiler-checked against Operation.Describe. An override cannot reduce accessibility from public to protected.

<a id="o-hiding"></a>
#### Method Hiding

**Simplest Definition:** Method hiding introduces a derived member with the same name as an inherited member without replacing its virtual slot.

**How to Explain in an Interview:** Hiding is mainly about member lookup through the reference's static type. A derived-typed reference can select the new member while a base-typed reference still selects the inherited one. The new keyword documents that this is intentional; omitting it generally produces a warning rather than turning hiding into overriding. I use hiding sparingly because the same object can appear to behave differently after an upcast. If callers need substitutable runtime behavior, a virtual member with an override is usually the appropriate design.

**Real-World Analogy or Example:** Two instruction manuals label different buttons Start; the manual being consulted determines which button name is selected.

**Implementation Details:**

```csharp
using System;

var derived = new Derived();
Base upcast = derived;
Console.WriteLine(derived.Name()); // Derived
Console.WriteLine(upcast.Name());  // Base
Console.WriteLine(upcast.Run());   // Derived run
public class Base
{
    public string Name() => "Base";
    public virtual string Run() => "Base run";
}
public sealed class Derived : Base
{
    public new string Name() => "Derived";
    public override string Run() => "Derived run";
}
```

The same instance demonstrates both lookup-based hiding and runtime overriding. A hidden member can itself be virtual, creating a separate slot; new never replaces the inherited slot.

<a id="o-relationships"></a>
## 3.5 Class Relationships

**Simplest Definition:** Class relationships describe how types specialize, use, reference, or own other types and objects.

**How to Explain in an Interview:** I distinguish structural relationships from lifetime promises. IS-A usually corresponds to inheritance or interface subtyping, while HAS-A usually means a field or property references a collaborator. Association is a general connection, aggregation describes independently existing parts, and composition expresses stronger ownership. C# has no aggregation or composition keyword, and the garbage collector does not enforce UML ownership semantics. I make those semantics explicit through construction, exposure, and disposal policies. This prevents diagrams from promising more isolation or deterministic lifetime control than the code provides.

**Real-World Analogy or Example:** A driver uses a car, a fleet groups cars, and a car may own its internal control module.

**Implementation Details:**

```csharp
using System;

var driver = new Driver("Mira");
var trip = new Trip(driver);
Console.WriteLine(trip.DriverName);
public sealed class Driver
{
    public Driver(string name) => Name = name;
    public string Name { get; }
}
public sealed class Trip
{
    private readonly Driver _driver;
    public Trip(Driver driver)
    {
        ArgumentNullException.ThrowIfNull(driver);
        _driver = driver;
    }
    public string DriverName => _driver.Name;
}
```

| Relationship | Meaning | Typical C# expression | Lifetime implication |
|---|---|---|---|
| Association | Knows/uses | Reference or method parameter | None by itself |
| Aggregation | Groups independent parts | Collection of supplied objects | Parts may outlive group |
| Composition | Owns implementation parts | Private creation and controlled exposure | Owner defines lifecycle policy |
| IS-A | Substitutable specialization | `: Base` or `: IContract` | No ownership implication |
| HAS-A | Contains/references collaborator | Field or property | Depends on contract |

```mermaid
classDiagram
    Vehicle <|-- Car : IS-A
    Driver --> Car : association
    Fleet o-- Car : aggregation
    Car *-- ControlModule : composition by design
```

The diagram is conceptual. Removing an owner reference does not force collection or disposal of any referenced part.

<a id="o-association"></a>
### Association

**Simplest Definition:** Association is a connection in which one object knows about or uses another without necessarily owning it.

**How to Explain in an Interview:** Association describes collaboration, such as a booking referring to a customer. It may be one-way or bidirectional and may connect one or many objects. A stored field creates a lasting navigation link, while a short-lived parameter use is often modeled more specifically as a dependency. Neither form automatically transfers ownership. I keep links unidirectional unless both navigation directions are needed, because bidirectional relationships require consistency rules. The garbage collector follows references for reachability but does not interpret their business meaning or enforce relationship multiplicities.

**Real-World Analogy or Example:** An appointment refers to a patient, but cancelling the appointment does not mean deleting the patient.

**Implementation Details:**

```csharp
using System;

var patient = new Patient("Asha");
var appointment = new Appointment(patient);
Console.WriteLine(appointment.Patient.Name);
public sealed class Patient
{
    public Patient(string name) => Name = name;
    public string Name { get; }
}
public sealed class Appointment
{
    public Appointment(Patient patient)
    {
        ArgumentNullException.ThrowIfNull(patient);
        Patient = patient;
    }
    public Patient Patient { get; }
}
```

The readonly navigation does not imply ownership. Reference cycles are collectable when unreachable, but reachable accidental links can keep objects alive.

<a id="o-aggregation"></a>
### Aggregation

**Simplest Definition:** Aggregation groups objects that are conceptually independent of the grouping object's lifetime.

**How to Explain in an Interview:** I describe aggregation as a weak whole-part relationship, such as a team containing players who can exist before or after that team. The grouping object typically receives references rather than exclusively creating the parts. C# does not enforce that distinction, so the contract must state whether parts are shared, removable, or disposable by someone else. I avoid disposing externally owned dependencies unless ownership transfer is explicit. UML aggregation can be interpreted differently across teams, so concrete construction and lifecycle rules matter more than the diagram's diamond alone.

**Real-World Analogy or Example:** Removing a player from a team roster does not end the player's existence or career.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var player = new Player("Mira");
var team = new Team();
team.Add(player);
team.Remove(player);
Console.WriteLine(player.Name); // Still independently usable.
public sealed class Player
{
    public Player(string name) => Name = name;
    public string Name { get; }
}
public sealed class Team
{
    private readonly List<Player> _players = new();
    public void Add(Player player)
    {
        ArgumentNullException.ThrowIfNull(player);
        _players.Add(player);
    }
    public bool Remove(Player player) => _players.Remove(player);
}
```

Team does not create or dispose Player. The collection has its own lifetime, and duplicate membership would need a domain rule if forbidden.

<a id="o-composition"></a>
### Composition

**Simplest Definition:** Composition models strong ownership in which an object controls the lifecycle and exposure of its implementation parts.

**How to Explain in an Interview:** Composition is useful when a part is an implementation detail of its owner rather than an independently shared collaborator. I express that intent by constructing the part privately, not leaking mutable ownership, and propagating disposal when the part owns disposable resources. The relationship is a design contract, not a C# keyword or a garbage-collector guarantee. The collector does not call Dispose just because the owner becomes unreachable. Composition also enables reuse without an IS-A hierarchy, often making dependencies easier to replace or reason about.

**Real-World Analogy or Example:** A report builder owns the writing buffer it creates and prevents clients from using it after closure.

**Implementation Details:**

```csharp
using System;
using System.IO;

using var report = new Report();
report.Append("Sales: 10");
Console.WriteLine(report.Text());
public sealed class Report : IDisposable
{
    private readonly StringWriter _writer = new();
    private bool _disposed;
    public void Append(string line)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        _writer.WriteLine(line);
    }
    public string Text()
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        return _writer.ToString();
    }
    public void Dispose()
    {
        if (_disposed) return;
        _writer.Dispose();
        _disposed = true;
    }
}
```

StringWriter has no unmanaged handle here; disposal demonstrates owner policy. `using` provides deterministic cleanup, not GC-enforced composition, and this wrapper is not thread safe.

<a id="o-is-a"></a>
### IS-A Relationship

**Simplest Definition:** IS-A means a subtype can be used where its base type or interface contract is expected.

**How to Explain in an Interview:** I validate IS-A with behavior, not just grammar. A subtype should preserve the expectations of callers using the base contract, including meaningful preconditions and results. A class deriving from another class establishes an assignability relationship in the language, but it does not prove good substitution in the domain. Interfaces provide another form of subtyping without sharing class implementation. If a proposed subtype must reject central base operations or surprise existing callers, I reconsider the model and often prefer a HAS-A relationship.

**Real-World Analogy or Example:** A bicycle is a vehicle for a contract that requires movement, but not for one that assumes every vehicle burns fuel.

**Implementation Details:**

```csharp
using System;

Vehicle vehicle = new Bicycle();
Travel(vehicle);
static void Travel(Vehicle vehicle) => vehicle.Move();
public abstract class Vehicle
{
    public abstract void Move();
}
public sealed class Bicycle : Vehicle
{
    public override void Move() => Console.WriteLine("Pedaling");
}
```

The base promises movement only, so the subtype does not have to invent fuel behavior. Substitutability is a semantic design obligation beyond compilation.

<a id="o-has-a"></a>
### HAS-A Relationship

**Simplest Definition:** HAS-A means an object holds or uses another object as a collaborator or part.

**How to Explain in an Interview:** I use HAS-A to compose behavior from collaborators instead of inheriting implementation unnecessarily. A checkout has a tax policy; it is not itself a tax policy. Supplying the collaborator through a constructor makes the dependency explicit and allows alternative implementations through an interface. The relationship alone does not decide ownership: a supplied service may be shared, while a privately created resource may be owned. Composition and aggregation refine those lifecycle expectations. I document that difference so clients know who may replace, mutate, or dispose the collaborator.

**Real-World Analogy or Example:** A checkout uses a tax calculator but does not become a specialized calculator through inheritance.

**Implementation Details:**

```csharp
using System;

var checkout = new Checkout(new FixedTax());
Console.WriteLine(checkout.Total(100m)); // 105
public interface ITax
{
    decimal Calculate(decimal subtotal);
}
public sealed class FixedTax : ITax
{
    public decimal Calculate(decimal subtotal) => subtotal * 0.05m;
}
public sealed class Checkout
{
    private readonly ITax _tax;
    public Checkout(ITax tax)
    {
        ArgumentNullException.ThrowIfNull(tax);
        _tax = tax;
    }
    public decimal Total(decimal subtotal)
    {
        if (subtotal < 0) throw new ArgumentOutOfRangeException(nameof(subtotal));
        return subtotal + _tax.Calculate(subtotal);
    }
}
```

Checkout stores an externally supplied reference and makes no disposal claim. Readonly prevents replacing that field later, not mutation inside the policy object.
