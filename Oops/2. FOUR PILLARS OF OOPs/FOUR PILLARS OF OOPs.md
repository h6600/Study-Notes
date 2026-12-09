Notes are prepared by Harshal Dhake

<pre>
<a href="#topic-2-four-pillars-of-oops">2. FOUR PILLARS OF OOPs</a>
│   │
│   ├── <a href="#topic-2-1-encapsulation">2.1 Encapsulation</a>
│   │   ├── <a href="#topic-data-hiding">Data Hiding</a>
│   │   ├── <a href="#topic-getters-and-setters">Getters and Setters</a>
│   │   └── <a href="#topic-properties">Properties</a>
│   │
│   ├── <a href="#topic-2-2-abstraction">2.2 Abstraction</a>
│   │   ├── <a href="#topic-abstract-class">Abstract Class</a>
│   │   ├── <a href="#topic-abstract-methods">Abstract Methods</a>
│   │   ├── <a href="#topic-interface">Interface</a>
│   │   └── <a href="#topic-abstract-class-vs-interface">Abstract Class vs Interface</a>
│   │
│   ├── <a href="#topic-2-3-inheritance">2.3 Inheritance</a>
│   │   ├── <a href="#topic-single-inheritance">Single Inheritance</a>
│   │   ├── <a href="#topic-multilevel-inheritance">Multilevel Inheritance</a>
│   │   ├── <a href="#topic-hierarchical-inheritance">Hierarchical Inheritance</a>
│   │   ├── <a href="#topic-multiple-interfaces">Multiple Interfaces</a>
│   │   ├── <a href="#topic-base-keyword">base Keyword</a>
│   │   └── <a href="#topic-sealed-class">sealed Class</a>
│   │
│   └── <a href="#topic-2-4-polymorphism">2.4 Polymorphism</a>
│       ├── <a href="#topic-compile-time-polymorphism">Compile-Time Polymorphism</a>
│       │   ├── <a href="#topic-method-overloading">Method Overloading</a>
│       │   └── <a href="#topic-operator-overloading">Operator Overloading</a>
│       │
│       └── <a href="#topic-runtime-polymorphism">Runtime Polymorphism</a>
│           ├── <a href="#topic-method-overriding">Method Overriding</a>
│           ├── <a href="#topic-virtual-keyword">virtual Keyword</a>
│           ├── <a href="#topic-override-keyword">override Keyword</a>
│           └── <a href="#topic-method-hiding-new">Method Hiding (new)</a>
│
</pre>

Snippet setup: use C# 12 or later with .NET 8 or later and nullable reference types enabled (`<Nullable>enable</Nullable>` in the project file). Each `csharp` block is an independent console `Program.cs`; replace the file rather than combining examples. Top-level statements precede type declarations. All dependencies are in the BCL; no packages are needed. Mermaid blocks are diagrams, not C#.

<a id="topic-2-four-pillars-of-oops"></a>
# 2. FOUR PILLARS OF OOPs

**Simplest Definition:** Encapsulation protects state, abstraction exposes essential operations, inheritance specializes a type, and polymorphism allows interchangeable implementations.

**How to Explain in an Interview:** “I use the four pillars together to keep software understandable as requirements change. Encapsulation keeps an object's state valid, while abstraction lets callers depend on a small contract. Inheritance expresses a genuine specialization, and polymorphism lets the same caller work with different implementations. For example, a checkout can accept any payment method without knowing its internals. I do not force inheritance into every design: composition is often simpler when I only need to reuse behavior rather than model an actual subtype.”

**Real-World Analogy or Example:** A checkout sees a payment contract; a wallet hides its balance, specializes a payment base class, and supplies its own payment behavior.

**Implementation Details:**

```csharp
using System;

Payment payment = new Wallet(50m);
Console.WriteLine(payment.TryPay(20m)); // True

abstract class Payment
{
    public abstract bool TryPay(decimal amount);
}
sealed class Wallet(decimal initialBalance) : Payment
{
    private decimal balance = initialBalance >= 0
        ? initialBalance : throw new ArgumentOutOfRangeException(nameof(initialBalance));

    public override bool TryPay(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        if (amount > balance) return false;
        balance -= amount;
        return true;
    }
}
```

The base reference still refers to a `Wallet`; it does not slice the object. Private state is not automatically thread-safe, and access modifiers are not a security sandbox.

```mermaid
flowchart LR
    Caller -->|abstraction: Payment| Contract
    Contract -->|polymorphic call| Wallet
    Wallet -->|inherits| Payment
    Wallet -->|encapsulates| Balance[Private balance]
```

| Pillar | Main question | Typical C# tools |
|---|---|---|
| Encapsulation | Who may change this state? | `private`, properties, methods |
| Abstraction | What must callers know? | Interfaces, abstract classes |
| Inheritance | Is this genuinely a subtype? | `: BaseType`, `base` |
| Polymorphism | Which implementation should run? | Overloads, `virtual`, `override` |

---

<a id="topic-2-1-encapsulation"></a>
## 2.1 Encapsulation

**Simplest Definition:** Encapsulation groups state with the operations that keep it valid and controls how callers interact with it.

**How to Explain in an Interview:** “Encapsulation is about preserving an object's rules, not just making fields private. I expose operations that describe allowed changes and prevent callers from bypassing validation. A bank account should offer withdrawal rather than unrestricted access to its balance. That concentrates business rules in one place and makes later implementation changes safer. The trade-off is that the public API needs careful design: exposing too many setters weakens the boundary, but exposing too little can make legitimate workflows unnecessarily difficult.”

**Real-World Analogy or Example:** A turnstile controls entry through a ticket check instead of allowing callers to increment its internal visitor count.

**Implementation Details:**

```csharp
using System;

var gate = new Turnstile();
gate.Enter(hasValidTicket: true);
Console.WriteLine(gate.Entries); // 1

sealed class Turnstile
{
    public int Entries { get; private set; }
    public void Enter(bool hasValidTicket)
    {
        if (!hasValidTicket) throw new InvalidOperationException("Ticket required.");
        Entries = checked(Entries + 1);
    }
}
```

Validation happens before mutation. A private setter prevents external assignment, but concurrent calls still require synchronization; `checked` detects integer overflow.

<a id="topic-data-hiding"></a>
### Data Hiding

**Simplest Definition:** Data hiding prevents callers from directly accessing implementation state that should remain under the object's control.

**How to Explain in an Interview:** “Data hiding is the access-control side of encapsulation. I normally keep fields private and expose only information callers actually need. It prevents accidental coupling to storage details and stops callers from creating invalid combinations of values. I also check whether I am leaking a mutable collection through a getter, because a private field alone is not enough. The trade-off is that snapshots can allocate and defensive copies cost time, so I choose between copies, immutable data, and carefully documented read-only views.”

**Real-World Analogy or Example:** A restaurant publishes a menu snapshot, not an editable reference to the kitchen's order ledger.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var orders = new OrderBook();
orders.Add("Soup");
string[] snapshot = orders.Snapshot();
snapshot[0] = "Changed outside";
Console.WriteLine(orders.Snapshot()[0]); // Soup

sealed class OrderBook
{
    private readonly List<string> items = new();
    public void Add(string item)
    {
        if (string.IsNullOrWhiteSpace(item))
            throw new ArgumentException("Item is required.", nameof(item));
        items.Add(item);
    }
    public string[] Snapshot() => items.ToArray();
}
```

The array is a copy; strings are immutable. With mutable element objects, copying the array alone would still share those objects. `readonly` prevents field reassignment, not list mutation.

<a id="topic-getters-and-setters"></a>
### Getters and Setters

**Simplest Definition:** Getters read a value; setters control replacement of a value, often validating it before storing it.

**How to Explain in an Interview:** “Getters and setters provide a controlled access point around state. In C# I usually express them as property accessors rather than Java-style methods. A setter can reject an invalid age, normalize input, or restrict writes to the class itself. I keep getters cheap and unsurprising, because callers often treat property access like reading data. If a change has substantial side effects or needs several inputs, I prefer a named method. Validation adds safety, but unrestricted setters can still expose too much.”

**Real-World Analogy or Example:** A thermostat displays the selected temperature but rejects a new setting outside its supported range.

**Implementation Details:**

```csharp
using System;

var thermostat = new Thermostat();
thermostat.TargetCelsius = 23;
Console.WriteLine(thermostat.TargetCelsius);

sealed class Thermostat
{
    private int targetCelsius = 20;
    public int TargetCelsius
    {
        get => targetCelsius;
        set
        {
            if (value is < 5 or > 35)
                throw new ArgumentOutOfRangeException(nameof(value));
            targetCelsius = value;
        }
    }
}
```

`value` is the accessor's implicit input parameter. Check before assigning so a failed setter leaves the old value intact. A read-modify-write expression such as `TargetCelsius++` is not an atomic operation.

<a id="topic-properties"></a>
### Properties

**Simplest Definition:** A property exposes data-like syntax while executing accessors; it may store a value or calculate one.

**How to Explain in an Interview:** “A property is part of a type's public contract, not necessarily a field. Auto-properties are useful for simple storage, computed properties derive values, and restricted setters or init accessors limit changes. I use properties when access should feel like reading or assigning data, reserving methods for expensive operations or commands. An init-only reference does not make the referenced object immutable. I also avoid introducing unexpected I/O into a getter, since callers may read a property repeatedly without anticipating that cost.”

**Real-World Analogy or Example:** A parcel label stores dimensions, while its volume is calculated from them rather than stored separately and allowed to become stale.

**Implementation Details:**

```csharp
using System;

var box = new Box(2m, 3m, 4m) { Label = "Books" };
Console.WriteLine($"{box.Label}: {box.Volume}"); // Books: 24

sealed class Box
{
    public Box(decimal length, decimal width, decimal height)
    {
        if (length <= 0 || width <= 0 || height <= 0)
            throw new ArgumentOutOfRangeException(nameof(length), "Dimensions must be positive.");
        Length = length;
        Width = width;
        Height = height;
    }
    public string Label { get; init; } = "";
    public decimal Length { get; }
    public decimal Width { get; }
    public decimal Height { get; }
    public decimal Volume => Length * Width * Height;
}
```

Computed properties need not have backing fields. Decimal multiplication can overflow. Get-only scalar properties support immutability here; a get-only `List<T>` would still expose mutable contents.

---

<a id="topic-2-2-abstraction"></a>
## 2.2 Abstraction

**Simplest Definition:** Abstraction presents the useful capabilities of something while leaving unnecessary implementation details out of the caller's view.

**How to Explain in an Interview:** “Abstraction lets me program against what a component does instead of how it does it. A report service can request a timestamp from a clock contract without depending on the machine clock directly. That gives tests a predictable replacement and reduces coupling to infrastructure. The important part is choosing a meaningful boundary, not adding interfaces everywhere. Every extra abstraction has a navigation and maintenance cost, so I introduce one when implementations vary, external dependencies need isolation, or the domain has a stable capability to describe.”

**Real-World Analogy or Example:** A report asks a clock for the current time; it does not need to understand operating-system timekeeping.

**Implementation Details:**

```csharp
using System;

IClock clock = new FixedClock(new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero));
Console.WriteLine(new Report(clock).Create());

interface IClock { DateTimeOffset UtcNow { get; } }
sealed class FixedClock(DateTimeOffset now) : IClock
{
    public DateTimeOffset UtcNow => now;
}
sealed class Report(IClock clock)
{
    public string Create() => $"Report generated at {clock.UtcNow:O}";
}
```

The caller supplies the dependency; no dependency-injection package is required. A contract should describe behavior and semantics, including time zone and error expectations, not merely method signatures.

<a id="topic-abstract-class"></a>
### Abstract Class

**Simplest Definition:** An abstract class cannot be instantiated directly and can combine shared state or implementation with operations that subclasses must provide.

**How to Explain in an Interview:** “I choose an abstract class when related types share a meaningful identity and common implementation or state. It can enforce construction rules, implement a workflow, and leave selected steps abstract. A concrete subclass must supply those steps before it can be created. The cost is tighter coupling and the single-class-inheritance limit in C#. I avoid treating a base class as a miscellaneous utility container, and I avoid calling overridable members in its constructor because derived initialization may not have happened yet.”

**Real-World Analogy or Example:** Every shipping option has a validated name, but each shipping method calculates its own charge.

**Implementation Details:**

```csharp
using System;

Shipping shipping = new FlatShipping();
Console.WriteLine($"{shipping.Name}: {shipping.Cost(2m)}");

abstract class Shipping
{
    protected Shipping(string name)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Name required.");
        Name = name;
    }
    public string Name { get; }
    public abstract decimal Cost(decimal kilograms);
}
sealed class FlatShipping() : Shipping("Standard")
{
    public override decimal Cost(decimal kilograms) =>
        kilograms > 0 ? 5m : throw new ArgumentOutOfRangeException(nameof(kilograms));
}
```

The abstract base contributes an instance field through its property. It can have constructors even though `new Shipping(...)` is illegal. Abstract classes may also contain fully implemented nonvirtual methods.

<a id="topic-abstract-methods"></a>
### Abstract Methods

**Simplest Definition:** An abstract method declares an operation without a body and requires a concrete derived class to implement it.

**How to Explain in an Interview:** “An abstract method marks a required variation point in an abstract class. The base type knows that an operation must exist but cannot provide a sensible default. A concrete derived class implements it with override, and callers invoke it through the base contract. I use this when silently inheriting a default would hide an incomplete implementation. The trade-off is that adding a new abstract member breaks existing concrete subclasses, so I design these extension points conservatively and keep their behavioral expectations explicit.”

**Real-World Analogy or Example:** A document exporter can add common framing, but each format must supply its own rendering step.

**Implementation Details:**

```csharp
using System;

Exporter exporter = new TextExporter();
Console.WriteLine(exporter.Export("Monthly sales"));

abstract class Exporter
{
    public string Export(string title)
    {
        ArgumentNullException.ThrowIfNull(title);
        return $"BEGIN\n{Render(title)}\nEND";
    }
    protected abstract string Render(string title);
}
sealed class TextExporter : Exporter
{
    protected override string Render(string title) => title.ToUpperInvariant();
}
```

Abstract instance methods are implicitly virtual; do not combine `abstract` with `virtual` or give them a body. Every nonabstract subclass must implement inherited abstract members. Keep user-supplied rendering separate from real format escaping requirements.

<a id="topic-interface"></a>
### Interface

**Simplest Definition:** An interface names a contract that different types can implement without sharing a base class.

**How to Explain in an Interview:** “An interface describes a capability that callers can rely on, such as sending a notification. Unrelated types can implement it, and one class can implement several interfaces. That makes interfaces useful for interchangeable services and testing boundaries. Modern C# interfaces can include default implementations and static members, but they do not provide per-instance fields or instance constructors. I keep contracts small and cohesive: a large interface forces implementers to support operations they may not naturally have and makes changes expensive for many consumers.”

**Real-World Analogy or Example:** An alarm only needs a notification channel; a console notifier can satisfy that role without inheriting an alarm-specific class.

**Implementation Details:**

```csharp
using System;

INotifier notifier = new ConsoleNotifier();
new Alarm(notifier).Trigger();

interface INotifier { void Send(string message); }
sealed class ConsoleNotifier : INotifier
{
    public void Send(string message) => Console.WriteLine(message);
}
sealed class Alarm(INotifier notifier)
{
    public void Trigger() => notifier.Send("Temperature threshold exceeded.");
}
```

Implicit implementations must be public with a compatible signature. Passing a class through an interface copies its reference, not its object. Passing a struct as an interface can box it; generic constraints can avoid many such allocations.

<a id="topic-abstract-class-vs-interface"></a>
### Abstract Class vs Interface

**Simplest Definition:** An abstract class shares a base implementation and identity; an interface shares a capability contract across potentially unrelated types.

**How to Explain in an Interview:** “I decide between an abstract class and an interface based on what needs to be shared. If closely related types need common instance state, protected helpers, and constructor rules, an abstract class may fit. If callers need a capability that unrelated types can supply, I prefer an interface. A class can inherit only one class but implement many interfaces, and the two approaches can work together. Default interface methods do not erase this distinction: they do not give an interface ordinary per-object fields or base-class construction.”

**Real-World Analogy or Example:** A sensor belongs to a device family with serial-number state while also advertising the independently usable calibration capability.

**Implementation Details:**

```csharp
using System;

var sensor = new Sensor("S-17");
sensor.Calibrate();
Console.WriteLine($"{sensor.Serial}: {sensor.Read()}");

interface ICalibratable { void Calibrate(); }
abstract class Device(string serial)
{
    public string Serial { get; } = serial;
    public abstract double Read();
}
sealed class Sensor(string serial) : Device(serial), ICalibratable
{
    private double offset;
    public void Calibrate() => offset = 0.5;
    public override double Read() => 20.0 - offset;
}
```

| Decision | Abstract class | Interface |
|---|---|---|
| Instance storage | Fields and properties | No instance fields |
| Construction | Instance constructors | No instance constructors |
| Multiplicity | One direct base class | Multiple implemented contracts |
| Reuse | Shared implementation and state | Contract; optional default implementations |

Both require behavioral compatibility, not just matching signatures. The sample calibration is deterministic illustration, not hardware I/O.

---

<a id="topic-2-3-inheritance"></a>
## 2.3 Inheritance

**Simplest Definition:** Inheritance creates a specialized type from a base type, reusing accessible members and preserving a base-type contract.

**How to Explain in an Interview:** “Inheritance represents an is-a relationship, so I should be able to use a derived object wherever the base contract is expected without surprising the caller. It can share behavior and support polymorphic extension, but it also couples subclasses to the base design. In C#, classes have one direct base class and can implement multiple interfaces. I prefer composition for simple code reuse, especially when behavior changes independently. A hierarchy should describe stable substitutability, not just exploit a few convenient inherited methods.”

**Real-World Analogy or Example:** A priority ticket is still a ticket with an identifier; priority adds specialized information rather than changing what ticket identity means.

**Implementation Details:**

```csharp
using System;

Ticket ticket = new PriorityTicket(42, 1);
Console.WriteLine(ticket.Id); // 42

class Ticket
{
    public Ticket(int id)
    {
        if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
        Id = id;
    }
    public int Id { get; }
}
sealed class PriorityTicket(int id, int priority) : Ticket(id)
{
    public int Priority { get; } = priority;
}
```

Construction initializes the base portion as well as derived state. Constructors are not inherited. Base private state still exists within the object but is not directly accessible from derived source code.

```mermaid
classDiagram
    Ticket <|-- PriorityTicket
    Ticket : +int Id
    PriorityTicket : +int Priority
```

<a id="topic-single-inheritance"></a>
### Single Inheritance

**Simplest Definition:** Single inheritance means a class directly derives from one base class.

**How to Explain in an Interview:** “Single inheritance gives a derived class one direct class parent. In C# that is the class-inheritance model, which avoids conflicts between multiple inherited implementations and instance layouts. A derived class can still implement several interfaces. I use a short hierarchy when the subtype has a clear relationship to its parent, such as a delivery van being a vehicle. The limitation is that choosing a base class consumes the one class-inheritance slot, so a reusable capability often belongs in an interface or composed helper instead.”

**Real-World Analogy or Example:** A delivery van inherits the common registration identity of a vehicle and adds cargo capacity.

**Implementation Details:**

```csharp
using System;

var van = new DeliveryVan("AB-123", 900);
Console.WriteLine($"{van.Registration}: {van.CapacityKg} kg");

class Vehicle(string registration)
{
    public string Registration { get; } = registration;
}
sealed class DeliveryVan(string registration, int capacityKg) : Vehicle(registration)
{
    public int CapacityKg { get; } = capacityKg > 0
        ? capacityKg : throw new ArgumentOutOfRangeException(nameof(capacityKg));
}
```

Omitting a class base implicitly uses `object`. A base class appears before interfaces in a type's base list. Public inheritance does not expose base private fields as public members.

<a id="topic-multilevel-inheritance"></a>
### Multilevel Inheritance

**Simplest Definition:** Multilevel inheritance forms a chain in which a derived class becomes the base of another class.

**How to Explain in an Interview:** “Multilevel inheritance extends a specialization across several steps, such as asset, vehicle, and electric vehicle. The most-derived object can be viewed through any compatible base type in that chain. Constructors initialize base levels before derived constructor bodies, and virtual calls still choose the most-derived applicable override. It can express a real taxonomy, but deeper chains make behavior and invariants harder to trace. I keep them shallow and avoid adding levels purely to organize files or share incidental helper code.”

**Real-World Analogy or Example:** An electric vehicle is a vehicle, and a vehicle is a tracked asset; each level adds distinct information.

**Implementation Details:**

```csharp
using System;

var car = new ElectricVehicle("Asset-7", "EV-1", 60);
Asset asset = car;
Console.WriteLine($"{asset.Tag}: {car.BatteryKWh} kWh");

class Asset(string tag)
{
    public string Tag { get; } = tag;
}
class Vehicle(string tag, string registration) : Asset(tag)
{
    public string Registration { get; } = registration;
}
sealed class ElectricVehicle(string tag, string registration, int batteryKWh)
    : Vehicle(tag, registration)
{
    public int BatteryKWh { get; } = batteryKWh;
}
```

An upcast does not create another object or remove derived data. A downcast needs runtime compatibility; use a type pattern when the actual subtype is uncertain.

<a id="topic-hierarchical-inheritance"></a>
### Hierarchical Inheritance

**Simplest Definition:** Hierarchical inheritance means several classes derive from the same base class.

**How to Explain in an Interview:** “Hierarchical inheritance gives sibling types a shared contract or implementation while allowing specialized behavior. For example, email and SMS alerts can both be alerts without one inheriting from the other. A caller can work with an alert collection and use polymorphism instead of checking every concrete type. The trade-off is pressure on the base class: if it accumulates features that only some children need, the model becomes brittle. I keep shared members genuinely common and move optional capabilities into smaller interfaces.”

**Real-World Analogy or Example:** Email and SMS are sibling alert channels with the same formatting contract but different destination conventions.

**Implementation Details:**

```csharp
using System;

Alert[] alerts = { new EmailAlert(), new SmsAlert() };
foreach (Alert alert in alerts) Console.WriteLine(alert.Format("Ready"));

abstract class Alert
{
    public abstract string Format(string message);
}
sealed class EmailAlert : Alert
{
    public override string Format(string message) => $"Email subject: {message}";
}
sealed class SmsAlert : Alert
{
    public override string Format(string message) => $"SMS: {message}";
}
```

The array stores references to separate objects. Siblings are not implicitly convertible to one another; the shared base enables common operations, not interchangeable sibling-specific members.

<a id="topic-multiple-interfaces"></a>
### Multiple Interfaces

**Simplest Definition:** A C# class can implement several interface contracts even though it can inherit only one class.

**How to Explain in an Interview:** “Multiple interfaces let a type offer independent capabilities without inheriting multiple class implementations. A document might support printing and exporting, while each consumer depends on only the capability it needs. If contracts contain clashing members with different meanings, explicit implementation can separate them and require an interface-typed reference to select one. This is not multiple class inheritance and does not combine instance fields from several parents. The trade-off is more contracts to maintain, so I keep each capability cohesive and avoid redundant interface layers.”

**Real-World Analogy or Example:** One document can be printed as a summary or exported as full text; the shared method name does not require the same output.

**Implementation Details:**

```csharp
using System;

var document = new Document();
Console.WriteLine(((IPrintable)document).Render());
Console.WriteLine(((IExportable)document).Render());

interface IPrintable { string Render(); }
interface IExportable { string Render(); }
sealed class Document : IPrintable, IExportable
{
    string IPrintable.Render() => "One-page summary";
    string IExportable.Render() => "Complete document text";
}
```

Explicit implementations have no `public` modifier and are accessible through the corresponding interface, not `document.Render()`. Both interface references still identify the same class object; the casts do not clone it.

<a id="topic-base-keyword"></a>
### base Keyword

**Simplest Definition:** `base` accesses an accessible base implementation or selects a base constructor from a derived class.

**How to Explain in an Interview:** “I use base in two main situations: passing initialization arguments to a parent constructor and extending a parent's behavior inside an override. A base call deliberately uses that base implementation rather than redispatching to the current override. It helps retain common logic while adding a specialized step, but it also couples the subclass to how its parent works. I avoid relying on undocumented side effects of base methods, and I cannot use base to bypass access restrictions or invoke an abstract method body that does not exist.”

**Real-World Analogy or Example:** An audit logger preserves the standard log prefix and adds an audit marker instead of duplicating the parent's formatting.

**Implementation Details:**

```csharp
using System;

var logger = new AuditLogger("Orders");
Console.WriteLine(logger.Format("Created")); // [Orders] Created [AUDIT]

class Logger(string category)
{
    public virtual string Format(string message) => $"[{category}] {message}";
}
sealed class AuditLogger(string category) : Logger(category)
{
    public override string Format(string message) => base.Format(message) + " [AUDIT]";
}
```

The primary-constructor base argument above corresponds to a conventional constructor initializer `: base(category)`. Base private members remain inaccessible. Avoid base constructor calls to overridable instance members.

<a id="topic-sealed-class"></a>
### sealed Class

**Simplest Definition:** A sealed class cannot be used as a base class.

**How to Explain in an Interview:** “Sealing a class says that inheritance is not a supported extension mechanism for that implementation. This can protect carefully designed invariants and reduce the compatibility burden of supporting arbitrary subclasses. It does not make the object immutable, prevent interface implementation, or stop callers from composing it into another object. The runtime may optimize some calls when it can prove the target, but I do not seal primarily as a performance trick. If extensibility is needed, I expose a deliberate interface or composition boundary.”

**Real-World Analogy or Example:** A checksum calculator is a complete implementation that callers may use or wrap, but not redefine by subclassing.

**Implementation Details:**

```csharp
using System;

var calculator = new ChecksumCalculator();
Console.WriteLine(calculator.Compute(new byte[] { 10, 20, 250 })); // 24

sealed class ChecksumCalculator
{
    public byte Compute(ReadOnlySpan<byte> bytes)
    {
        byte sum = 0;
        foreach (byte value in bytes) sum = unchecked((byte)(sum + value));
        return sum;
    }
}
```

Wrapping the sum modulo 256 is intentional; this is not a cryptographic checksum. `sealed override` closes one inherited virtual member while leaving its containing class inheritable; that differs from sealing the entire class.

---

<a id="topic-2-4-polymorphism"></a>
## 2.4 Polymorphism

**Simplest Definition:** Polymorphism lets a common operation work with different types or implementations; C# supports both compile-time selection and runtime dispatch.

**How to Explain in an Interview:** “Polymorphism means a caller can express an operation without hard-coding every implementation. In C#, overloading selects a member using compile-time information, while virtual or interface calls can select an implementation using the runtime object. I use runtime polymorphism for strategies such as discounts and compile-time overloads for related inputs with different shapes. The benefit is less branching and easier extension. The trade-off is indirection and a contract that all implementations must honor; it should not become an excuse for unnecessary hierarchies.”

**Real-World Analogy or Example:** A checkout asks a discount policy for its result; a seasonal policy can replace a no-discount policy without changing checkout code.

**Implementation Details:**

```csharp
using System;

IDiscount discount = new SeasonalDiscount();
Console.WriteLine(Checkout.Total(100m, discount)); // 90.0

interface IDiscount { decimal Apply(decimal price); }
sealed class SeasonalDiscount : IDiscount
{
    public decimal Apply(decimal price) => price * 0.9m;
}
static class Checkout
{
    public static decimal Total(decimal price, IDiscount discount)
    {
        if (price < 0) throw new ArgumentOutOfRangeException(nameof(price));
        ArgumentNullException.ThrowIfNull(discount);
        return discount.Apply(price);
    }
}
```

| Mechanism | Selection basis | Typical tool |
|---|---|---|
| Overloading | Static argument types and applicable conversions | Same name, different parameters |
| Overriding | Runtime receiver type within a virtual slot | `virtual` / `override` |
| Hiding | Static receiver type for a nonvirtual hidden member | `new` |

Interface implementations must uphold domain rules such as nonnegative results; signatures alone cannot enforce them.

<a id="topic-compile-time-polymorphism"></a>
### Compile-Time Polymorphism

**Simplest Definition:** Compile-time polymorphism chooses an applicable operation before execution, commonly through method or operator overloading.

**How to Explain in an Interview:** “With compile-time polymorphism, the compiler resolves which overload to call from the available signatures, static argument types, and conversion rules. This gives related operations a familiar name without requiring a shared virtual hierarchy. For example, a formatter can accept either a quantity or a label. The trade-off is that many similar overloads can become ambiguous or surprising, especially with null and implicit conversions. I distinguish this from virtual dispatch: a variable holding a string but typed as object normally selects the object overload.”

**Real-World Analogy or Example:** A label printer selects its number template or general-object template based on the input contract known at the call site.

**Implementation Details:**

```csharp
using System;

object value = 12;
Console.WriteLine(Label.Print(12));    // quantity: 12
Console.WriteLine(Label.Print(value)); // object: 12

static class Label
{
    public static string Print(int value) => $"quantity: {value}";
    public static string Print(object value) => $"object: {value}";
}
```

Assigning the integer to `object` boxes a copy. Runtime contents do not rerun ordinary overload resolution. `dynamic` is a separate feature that can defer binding to runtime.

<a id="topic-method-overloading"></a>
#### Method Overloading

**Simplest Definition:** Method overloading defines methods with the same name but different parameter signatures.

**How to Explain in an Interview:** “I overload a method when several input shapes represent the same conceptual operation. The compiler chooses an applicable overload, ideally with an obvious best match. Methods can differ by parameter types, count, or supported parameter-passing distinctions, but not only by return type or parameter names. I often delegate overloads to one core implementation so rules remain consistent. Too many optional parameters, nullable reference inputs, or numeric conversions can make selection confusing, so I keep the overload family small and test boundary calls.”

**Real-World Analogy or Example:** A shipping desk can quote by weight alone or by weight and an express option; both requests follow the same pricing rules.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(ShippingQuote.Calculate(2m));       // 4
Console.WriteLine(ShippingQuote.Calculate(2m, true)); // 14

static class ShippingQuote
{
    public static decimal Calculate(decimal kilograms) => Calculate(kilograms, false);
    public static decimal Calculate(decimal kilograms, bool express)
    {
        if (kilograms <= 0) throw new ArgumentOutOfRangeException(nameof(kilograms));
        return kilograms * 2m + (express ? 10m : 0m);
    }
}
```

`Calculate(decimal)` and `Calculate(decimal, bool)` are distinct signatures. You cannot overload solely on `ref` versus `out`, or solely on nullable annotations such as `string` versus `string?`.

<a id="topic-operator-overloading"></a>
#### Operator Overloading

**Simplest Definition:** Operator overloading defines how supported operators behave for a user-defined type.

**How to Explain in an Interview:** “Operator overloading lets a domain type use familiar notation when that notation has a natural meaning, such as adding two distances. For conventional binary operators I declare a public static operator, with at least one operand belonging to the containing type. I preserve expected semantics and avoid hidden mutation. Some operators have pairing requirements, and overloading equality also requires a consistent equality and hash-code design. The trade-off is readability: clever but surprising operators make maintenance harder than a clearly named method would.”

**Real-World Analogy or Example:** Adding two measured distances produces a new distance, just as joining two road segments adds their lengths.

**Implementation Details:**

```csharp
using System;

Distance total = new Distance(120m) + new Distance(80m);
Console.WriteLine(total.Metres); // 200

readonly record struct Distance
{
    public Distance(decimal metres)
    {
        if (metres < 0) throw new ArgumentOutOfRangeException(nameof(metres));
        Metres = metres;
    }
    public decimal Metres { get; }
    public static Distance operator +(Distance left, Distance right) =>
        new(left.Metres + right.Metres);
}
```

The operands are value copies and remain unchanged. `default(Distance)` is a valid zero distance, since struct default initialization bypasses this constructor. Decimal addition can overflow. This example uses conventional operators supported by C# 12.

<a id="topic-runtime-polymorphism"></a>
### Runtime Polymorphism

**Simplest Definition:** Runtime polymorphism selects an overriding or interface implementation based on the actual receiver object during execution.

**How to Explain in an Interview:** “Runtime polymorphism lets a stable caller work with behavior chosen at runtime. A renderer can accept a collection of shapes and call the same area contract on each without a switch on concrete types. In C#, this comes from virtual or abstract class members and interface implementations, not from making another method with the same name. The design supports extension, but the implementations must preserve the contract. Dispatch has some indirection, although the JIT may devirtualize calls when it can safely prove the concrete target.”

**Real-World Analogy or Example:** A measuring application requests area from either a circle or rectangle through the same shape abstraction.

**Implementation Details:**

```csharp
using System;

Shape[] shapes = { new Circle(2), new Rectangle(3, 4) };
foreach (Shape shape in shapes) Console.WriteLine(shape.Area);

abstract class Shape { public abstract double Area { get; } }
sealed class Circle(double radius) : Shape
{
    public override double Area => Math.PI * radius * radius;
}
sealed class Rectangle(double width, double height) : Shape
{
    public override double Area => width * height;
}
```

This geometry sample assumes nonnegative finite dimensions; production constructors should enforce that domain. Static overload selection happens before virtual dispatch if the selected member is virtual.

```mermaid
flowchart TD
    Call["shape.Area"] --> Actual{Runtime object}
    Actual -->|Circle| C["Circle.Area"]
    Actual -->|Rectangle| R["Rectangle.Area"]
```

<a id="topic-method-overriding"></a>
#### Method Overriding

**Simplest Definition:** Overriding replaces the implementation of an inherited virtual or abstract member while keeping its dispatch contract.

**How to Explain in an Interview:** “An override specializes an existing virtual operation, so a call through the base type still reaches the derived implementation. I use it when the subtype fulfills the same promise differently, such as calculating a premium customer's fee. The base member must be virtual, abstract, or already overriding, and the derived declaration uses override. I preserve the original behavioral expectations rather than strengthen preconditions unexpectedly. If the operation is not genuinely substitutable, composition or a separate method is clearer than forcing an override.”

**Real-World Analogy or Example:** A premium customer's fee calculation supplies a lower fee while still accepting every nonnegative amount accepted by the base customer.

**Implementation Details:**

```csharp
using System;

Customer customer = new PremiumCustomer();
Console.WriteLine(customer.Fee(100m)); // 1.00

class Customer
{
    public virtual decimal Fee(decimal amount)
    {
        if (amount < 0) throw new ArgumentOutOfRangeException(nameof(amount));
        return amount * 0.02m;
    }
}
sealed class PremiumCustomer : Customer
{
    public override decimal Fee(decimal amount) => base.Fee(amount) / 2m;
}
```

Ordinary overrides preserve accessibility and compatible signatures; covariant reference return types are supported in applicable cases. Constructors and static methods cannot be overridden. `base.Fee` explicitly calls the base implementation.

<a id="topic-virtual-keyword"></a>
#### virtual Keyword

**Simplest Definition:** `virtual` supplies a base implementation that derived classes may override.

**How to Explain in an Interview:** “Virtual marks an intentional extension point with a usable default implementation. C# instance methods are nonvirtual by default, so I choose virtual only when subclass customization is part of the design. A call to a virtual member through a base reference can reach a derived override. That flexibility creates a compatibility obligation: subclasses may rely on call order and protected state. I keep extension points narrow and avoid calling virtual members during construction, when derived state may not yet be initialized.”

**Real-World Analogy or Example:** A standard support ticket has a default response deadline, while an urgent ticket supplies a shorter one through the same operation.

**Implementation Details:**

```csharp
using System;

SupportTicket[] tickets = { new SupportTicket(), new UrgentTicket() };
foreach (SupportTicket ticket in tickets)
    Console.WriteLine(ticket.ResponseWindow().TotalHours); // 24, then 1

class SupportTicket
{
    public virtual TimeSpan ResponseWindow() => TimeSpan.FromHours(24);
}
sealed class UrgentTicket : SupportTicket
{
    public override TimeSpan ResponseWindow() => TimeSpan.FromHours(1);
}
```

A virtual member need not be overridden. Private instance methods cannot be virtual. Virtual dispatch describes observable behavior, not a guarantee of a particular machine-code lookup after JIT optimization.

<a id="topic-override-keyword"></a>
#### override Keyword

**Simplest Definition:** `override` tells the compiler that a member implements or replaces an inherited virtual member rather than declaring an unrelated one.

**How to Explain in an Interview:** “Override makes the intent to participate in inherited runtime dispatch explicit and compiler-checked. If I misspell the name or use an incompatible signature, the compiler rejects the declaration instead of silently creating another operation. An override normally remains overridable by further subclasses unless it is sealed. I use sealed override when an intermediate class must finalize one algorithm while still permitting other extensions. The trade-off is deliberately restricting future specialization, so that decision should follow the contract rather than a blanket coding rule.”

**Real-World Analogy or Example:** A regulated pricing policy finalizes its fee calculation, but a regional subtype may still add descriptive metadata.

**Implementation Details:**

```csharp
using System;

PricePolicy policy = new RegionalPolicy();
Console.WriteLine(policy.Fee(100m)); // 3.00

abstract class PricePolicy
{
    public abstract decimal Fee(decimal amount);
}
class RegulatedPolicy : PricePolicy
{
    public sealed override decimal Fee(decimal amount)
    {
        if (amount < 0) throw new ArgumentOutOfRangeException(nameof(amount));
        return amount * 0.03m;
    }
}
sealed class RegionalPolicy : RegulatedPolicy
{
    public string Region => "North";
}
```

`RegionalPolicy` cannot override `Fee`, although `RegulatedPolicy` itself is not sealed. `override` reuses a virtual slot; `new` creates a hiding declaration and does not provide equivalent base-reference behavior.

<a id="topic-method-hiding-new"></a>
#### Method Hiding (new)

**Simplest Definition:** A `new` member intentionally hides an inherited member; for nonvirtual members, the receiver's compile-time type determines which member is called.

**How to Explain in an Interview:** “Method hiding is different from overriding. With new, a derived declaration hides the inherited name, but it does not replace the base virtual contract. For a nonvirtual example, a base-typed variable calls the base member even when it refers to a derived object, while a derived-typed variable calls the hidden member. I mainly encounter this in compatibility scenarios and avoid it for ordinary polymorphic design because it is easy to misread. The new modifier acknowledges hiding; omitting it usually produces a warning, not overriding.”

**Real-World Analogy or Example:** A detailed report offers a new summary view, but a consumer holding the original report contract continues to receive the original summary.

**Implementation Details:**

```csharp
using System;

var detailed = new DetailedReport();
Report originalView = detailed;
Console.WriteLine(detailed.Summary());    // Detailed summary
Console.WriteLine(originalView.Summary()); // Basic summary

class Report
{
    public string Summary() => "Basic summary";
}
sealed class DetailedReport : Report
{
    public new string Summary() => "Detailed summary";
}
```

Both variables refer to the same object; changing reference type does not change it. If a hidden declaration is itself `new virtual`, it starts a separate virtual dispatch chain; overriding that chain still does not override the original base slot.
