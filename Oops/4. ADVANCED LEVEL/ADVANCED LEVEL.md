Notes are prepared by Harshal Dhake

<pre>
<a href="#advanced-level">4. ADVANCED LEVEL</a>
│   │
│   ├── <a href="#solid-principles">4.1 SOLID Principles</a>
│   │   ├── <a href="#single-responsibility">S - Single Responsibility Principle</a>
│   │   ├── <a href="#open-closed">O - Open/Closed Principle</a>
│   │   ├── <a href="#liskov-substitution">L - Liskov Substitution Principle</a>
│   │   ├── <a href="#interface-segregation">I - Interface Segregation Principle</a>
│   │   └── <a href="#dependency-inversion">D - Dependency Inversion Principle</a>
│   │
│   ├── <a href="#software-design-concepts">4.2 Software Design Concepts</a>
│   │   ├── <a href="#tight-coupling">Tight Coupling</a>
│   │   ├── <a href="#loose-coupling">Loose Coupling</a>
│   │   ├── <a href="#high-cohesion">High Cohesion</a>
│   │   ├── <a href="#low-cohesion">Low Cohesion</a>
│   │   └── <a href="#separation-of-concerns">Separation of Concerns</a>
│   │
│   ├── <a href="#dependency-management">4.3 Dependency Management</a>
│   │   ├── <a href="#dependency-injection">Dependency Injection (DI)</a>
│   │   ├── <a href="#constructor-injection">Constructor Injection</a>
│   │   ├── <a href="#property-injection">Property Injection</a>
│   │   ├── <a href="#method-injection">Method Injection</a>
│   │   └── <a href="#inversion-of-control">Inversion of Control (IoC)</a>
│   │
│   └── <a href="#object-oriented-design">4.4 Object-Oriented Design</a>
│       ├── <a href="#dry-principle">DRY Principle</a>
│       ├── <a href="#kiss-principle">KISS Principle</a>
│       ├── <a href="#yagni-principle">YAGNI Principle</a>
│       ├── <a href="#composition-vs-inheritance">Composition vs Inheritance</a>
│       └── <a href="#uml-class-diagrams">UML Class Diagrams</a>
│
</pre>

Snippet setup: These are independent, teaching-sized examples, not production-complete systems. Use C# 12 or later with .NET 8 or later and nullable reference types enabled. Each `csharp` block stands alone: compile it as a library, or add a console entry point that calls the shown public methods. Do not combine blocks, because names may repeat. Imports needed beyond language keywords appear in each block. No DI container or third-party package is required.

<a id="advanced-level"></a>
# 4. ADVANCED LEVEL

**Simplest Definition:** Advanced object-oriented design is organizing responsibilities and dependencies so software stays understandable as requirements change.

**How to Explain in an Interview:** “I think of advanced object-oriented design as managing change, not collecting clever class hierarchies. I identify the business rules that should remain stable, separate infrastructure decisions, and make dependencies explicit. SOLID, cohesion, and composition help me choose boundaries, but I apply them to actual change pressure rather than every possible future feature. I would explain a design using a concrete change request, show which classes it touches, and discuss whether the extra interfaces and objects earn their maintenance cost.”

**Real-World Analogy or Example:** A checkout counter calculates a bill while interchangeable payment terminals handle different payment networks. Replacing the terminal should not change how the bill is calculated.

**Implementation Details:**

```csharp
using System;

public interface IPayment
{
    bool Charge(decimal amount);
}

public sealed class Checkout(IPayment payment)
{
    private readonly IPayment _payment =
        payment ?? throw new ArgumentNullException(nameof(payment));

    public bool Complete(decimal subtotal, decimal discount)
    {
        if (subtotal < 0 || discount < 0 || discount > subtotal)
            throw new ArgumentOutOfRangeException(nameof(discount));
        return _payment.Charge(subtotal - discount);
    }
}

public sealed class CashPayment : IPayment
{
    public bool Charge(decimal amount) => amount >= 0;
}
```

The interface isolates payment behavior; constructor injection exposes the dependency. `decimal` avoids binary floating-point surprises for this money calculation, but currency and rounding policies remain explicit production decisions. Real charges need idempotency, failure handling, and transaction boundaries; an interface alone supplies none of those.

```mermaid
flowchart LR
    Checkout --> Contract[IPayment contract]
    Cash[CashPayment] -. implements .-> Contract
    Card[Card implementation] -. implements .-> Contract
    Root[Composition root] --> Checkout
    Root --> Cash
```

---

<a id="solid-principles"></a>
## 4.1 SOLID Principles

**Simplest Definition:** SOLID is a set of five design principles for keeping responsibilities focused and collaborations replaceable.

**How to Explain in an Interview:** “SOLID gives me questions to ask during design review. Does this class have one coherent reason to change? Can a new behavior be added without repeatedly editing stable logic? Do implementations honor their contracts? Are clients depending only on what they use, and do business policies avoid infrastructure details? These principles reinforce each other, but they are not a requirement to create an interface for every class. I use them when they reduce the cost of realistic changes and testing.”

**Real-World Analogy or Example:** A receipt workflow depends on a small delivery contract; formatting and transport can evolve separately, and every transport must preserve the promise to accept a receipt or report failure.

**Implementation Details:**

```csharp
using System;

public sealed record Receipt(decimal Total);
public interface IReceiptDelivery
{
    void Deliver(string text);
}

public sealed class ReceiptWorkflow(IReceiptDelivery delivery)
{
    public void Finish(Receipt receipt)
    {
        if (receipt.Total < 0)
            throw new ArgumentOutOfRangeException(nameof(receipt));
        delivery.Deliver($"Total: {receipt.Total:0.00}");
    }
}

public sealed class ConsoleDelivery : IReceiptDelivery
{
    public void Deliver(string text) => Console.WriteLine(text);
}
```

This combines focused policy, a narrow contract, and substitutable delivery implementations. The contract still needs documented failure semantics. Additional abstractions add indirection and allocations; introduce them at meaningful boundaries, not mechanically.

| Principle | Review question | Common misinterpretation |
|---|---|---|
| SRP | Which stakeholder or policy causes change? | One method per class |
| OCP | Can this expected variation be extended? | Never modify existing code |
| LSP | Can clients rely on the same behavior? | Matching signatures is enough |
| ISP | What does this client actually need? | Every interface needs one member |
| DIP | Which direction do source dependencies point? | Using any DI container guarantees DIP |

<a id="single-responsibility"></a>
### S - Single Responsibility Principle

**Simplest Definition:** A module should have one coherent reason to change, usually one responsibility to a stakeholder or policy.

**How to Explain in an Interview:** “Single responsibility is about reasons for change, not counting methods. An invoice calculator may have several methods that all implement pricing policy, while saving invoices and emailing them introduce different policies and failure modes. I would separate those responsibilities so a storage migration does not risk tax calculations. The trade-off is more collaborating types, so I avoid splitting code that always changes together. I look at actual ownership, test setup, and change history to decide where the useful boundary lies.”

**Real-World Analogy or Example:** A finance team defines tax rules; a records team decides where invoices are stored. One team's change should not require editing the other's module.

**Implementation Details:**

```csharp
using System;
using System.IO;

public sealed record Invoice(decimal Net, decimal TaxRate);
public static class InvoiceCalculator
{
    public static decimal Total(Invoice invoice)
    {
        if (invoice.Net < 0 || invoice.TaxRate < 0)
            throw new ArgumentOutOfRangeException(nameof(invoice));
        return decimal.Round(invoice.Net * (1 + invoice.TaxRate), 2);
    }
}

public sealed class InvoiceArchive
{
    public void Save(string path, Invoice invoice) =>
        File.WriteAllText(path, InvoiceCalculator.Total(invoice).ToString(
            System.Globalization.CultureInfo.InvariantCulture));
}
```

Calculation can be tested without disk access. File I/O is blocking and may throw; the caller must supply a trusted path and define overwrite behavior. The rounding mode defaults to midpoint-to-even; financial rules may require a different policy.

<a id="open-closed"></a>
### O - Open/Closed Principle

**Simplest Definition:** Stable code should allow expected new behavior through extension without repeatedly changing its core implementation.

**How to Explain in an Interview:** “Open/closed means I establish an extension point around a real source of variation. If shipping providers keep changing, checkout should delegate shipping cost to a contract instead of growing a provider switch. Adding a provider then adds an implementation and changes composition, not the checkout algorithm. It does not mean existing code is untouchable: bugs, new requirements, and a wrong abstraction still justify edits. The trade-off is indirection and the need to keep the shared contract expressive without becoming overly general.”

**Real-World Analogy or Example:** A wall outlet stays unchanged while different appliances use its agreed electrical interface.

**Implementation Details:**

```csharp
using System;

public interface IShippingRate
{
    decimal Quote(decimal kilograms);
}
public sealed class StandardRate : IShippingRate
{
    public decimal Quote(decimal kilograms) => kilograms * 2m;
}
public sealed class ExpressRate : IShippingRate
{
    public decimal Quote(decimal kilograms) => 10m + kilograms * 4m;
}
public static class OrderPricing
{
    public static decimal Total(decimal items, decimal kilograms, IShippingRate rate)
    {
        if (items < 0 || kilograms < 0)
            throw new ArgumentOutOfRangeException(nameof(kilograms));
        return items + rate.Quote(kilograms);
    }
}
```

New rate strategies do not modify `OrderPricing`. Composition must still select one. Define valid units, nonnegative results, and error semantics for all implementations; otherwise an extension point can conceal incompatible behavior.

<a id="liskov-substitution"></a>
### L - Liskov Substitution Principle

**Simplest Definition:** Any implementation or subtype must be usable wherever its contract is expected without breaking the client's behavioral assumptions.

**How to Explain in an Interview:** “Liskov substitution is a behavioral contract, not just successful compilation. A subtype must not demand stricter preconditions, weaken promised results, or violate invariants and history constraints. For example, if an account abstraction promises withdrawals up to its balance, a fixed-term account that always rejects withdrawals is not a valid replacement. I would instead expose a separate withdrawal capability. The trade-off is a slightly richer model, but clients no longer need type checks or surprising exceptions to discover what an object really supports.”

**Real-World Analogy or Example:** A replacement cash machine must honor advertised withdrawal limits and balance updates, not merely have a button labeled “withdraw.”

**Implementation Details:**

```csharp
using System;

public interface IWithdrawable
{
    decimal Balance { get; }
    // Positive amount <= Balance succeeds and subtracts exactly amount.
    bool TryWithdraw(decimal amount);
}
public sealed class Wallet(decimal initialBalance) : IWithdrawable
{
    public decimal Balance { get; private set; } = initialBalance >= 0
        ? initialBalance : throw new ArgumentOutOfRangeException(nameof(initialBalance));

    public bool TryWithdraw(decimal amount)
    {
        if (amount <= 0 || amount > Balance) return false;
        Balance -= amount;
        return true;
    }
}
public static class ContractCheck
{
    public static void Verify(IWithdrawable account, decimal amount)
    {
        decimal before = account.Balance;
        if (amount <= 0 || amount > before)
            throw new ArgumentOutOfRangeException(nameof(amount));
        if (!account.TryWithdraw(amount) || account.Balance != before - amount)
            throw new InvalidOperationException("Withdrawal contract violated.");
    }
}
```

The check makes the promised postcondition observable; run equivalent contract tests against every implementation. This mutable wallet is not thread-safe. A fixed-term deposit should omit `IWithdrawable` rather than implement it by throwing `NotSupportedException`.

<a id="interface-segregation"></a>
### I - Interface Segregation Principle

**Simplest Definition:** Clients should depend on focused interfaces rather than being forced to depend on operations they do not need.

**How to Explain in an Interview:** “Interface segregation shapes contracts around client capabilities. A document reader needs reading, not deletion or administrative backup, so I would not give it a giant storage interface. Separate read and write contracts also let implementations support only valid operations instead of throwing for unsupported members. The aim is to reduce accidental coupling, not maximize interface count. If methods form one stable capability and all clients use them together, splitting them further can make the design harder to navigate without delivering isolation.”

**Real-World Analogy or Example:** A visitor badge grants access to reception, not a master key to the entire building.

**Implementation Details:**

```csharp
using System.Collections.Generic;

public interface IReadNotes
{
    string? Find(int id);
}
public interface IWriteNotes
{
    void Save(int id, string text);
}
public sealed class MemoryNotes : IReadNotes, IWriteNotes
{
    private readonly Dictionary<int, string> _notes = new();
    public string? Find(int id) => _notes.GetValueOrDefault(id);
    public void Save(int id, string text) => _notes[id] = text;
}
public sealed class NotePreview(IReadNotes notes)
{
    public string Show(int id) => notes.Find(id) ?? "(missing)";
}
```

`NotePreview` cannot accidentally write through its declared dependency. This is a source-level capability boundary, not a security sandbox: runtime casts may expose more. The dictionary is mutable and requires synchronization if shared across concurrent writers.

<a id="dependency-inversion"></a>
### D - Dependency Inversion Principle

**Simplest Definition:** High-level policy and low-level details should depend on suitable abstractions; infrastructure implements the contracts policy needs.

**How to Explain in an Interview:** “Dependency inversion is about source-code dependency direction. My order-processing policy should not import a specific database library just to record an order. It defines or uses an application-facing repository contract, and the database adapter implements it. Dependency injection can supply that adapter, but injection alone is not DIP if I still depend on a concrete database type. The benefit is isolated policy and replaceable infrastructure; the cost is maintaining an abstraction that should express business needs rather than copy every database operation.”

**Real-World Analogy or Example:** A restaurant specifies the ingredients it needs; individual suppliers adapt to that specification rather than dictating the menu through their inventory APIs.

**Implementation Details:**

```csharp
using System.Collections.Generic;

// Application-facing contract.
public interface IOrderLog
{
    void Record(string orderId);
}
public sealed class PlaceOrder(IOrderLog log)
{
    public void Execute(string orderId) => log.Record(orderId);
}
// Infrastructure detail implements the application contract.
public sealed class MemoryOrderLog : IOrderLog
{
    private readonly HashSet<string> _ids = new();
    public void Record(string orderId) => _ids.Add(orderId);
}
public static class Composition
{
    public static PlaceOrder Create() => new(new MemoryOrderLog());
}
```

In a multi-project solution, put the contract with application policy and reference it from infrastructure. Runtime calls still flow toward the implementation; DIP reverses source dependencies, not necessarily execution flow. The in-memory adapter loses data on restart and needs a concurrency policy if shared.

---

<a id="software-design-concepts"></a>
## 4.2 Software Design Concepts

**Simplest Definition:** Software design concepts describe how responsibilities belong together and how strongly modules rely on one another.

**How to Explain in an Interview:** “I evaluate a design along two related dimensions: cohesion inside a module and coupling between modules. I want a pricing component whose members support one pricing purpose, and I want callers to know only the pricing contract they need. Separation of concerns helps identify those boundaries. Some coupling is unavoidable because useful software collaborates; the goal is appropriate, explicit coupling rather than zero dependencies. I judge success by understandable tests, localized changes, and clear ownership, not by the number of layers.”

**Real-World Analogy or Example:** A delivery service groups route calculations together while exposing only a quote operation to checkout.

**Implementation Details:**

```csharp
using System;

public interface IDeliveryQuote
{
    decimal ForDistance(int kilometers);
}
public sealed class DistancePricing : IDeliveryQuote
{
    private const decimal BaseFee = 3m;
    public decimal ForDistance(int kilometers)
    {
        if (kilometers < 0)
            throw new ArgumentOutOfRangeException(nameof(kilometers));
        return BaseFee + kilometers * 0.5m;
    }
}
public sealed class DeliveryPage(IDeliveryQuote quotes)
{
    public string Display(int kilometers) => $"Delivery: {quotes.ForDistance(kilometers):0.00}";
}
```

Pricing and presentation have separate change reasons. The interface hides pricing implementation but not its semantics, units, or possible failures. Extra layers increase navigation and object count; they should protect a useful boundary.

| Concept | Desirable direction | Warning sign |
|---|---|---|
| Coupling | Few explicit, stable dependencies | Constructing infrastructure deep in policy |
| Cohesion | Related state and operations together | A utility class with unrelated jobs |
| Separation of concerns | Distinct policies have distinct owners | UI methods calculating taxes and writing files |

<a id="tight-coupling"></a>
### Tight Coupling

**Simplest Definition:** Tight coupling means a component knows or assumes many details about another component, making independent changes difficult.

**How to Explain in an Interview:** “A tightly coupled service might construct its own file writer, choose the output path, and depend on a particular format. That is simple initially, but testing the business behavior now touches the filesystem, and changing storage requires editing business code. Tight coupling is not automatically wrong: a small private helper can reasonably depend on its owning class. I look for coupling across independently changing boundaries, where dependency injection, narrower contracts, or moving construction to the application entry point would make change safer.”

**Real-World Analogy or Example:** A desk with a power cable permanently wired into one building is harder to move than one using a standard plug.

**Implementation Details:**

```csharp
using System;
using System.IO;

// Deliberate counterexample: policy owns a concrete storage decision.
public sealed class Registration
{
    public void Register(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new ArgumentException("Email required.", nameof(email));
        File.AppendAllText("registrations.log", email + Environment.NewLine);
    }
}
```

This small example genuinely works, but its relative path depends on the process working directory, writes block, concurrent appends may conflict, and disk errors surface directly. An injected registration store would isolate those choices. Avoid claiming all concrete dependencies are harmful; BCL value types are often perfectly stable dependencies.

<a id="loose-coupling"></a>
### Loose Coupling

**Simplest Definition:** Loose coupling limits a component's knowledge of collaborators to small, explicit contracts.

**How to Explain in an Interview:** “Loose coupling lets collaborators evolve independently as long as their contract remains stable. I would give a registration service a small user-store interface rather than a database connection and SQL details. A test can supply an in-memory implementation, while production supplies persistent storage. The dependency still exists, including its semantics and failure modes, so loose coupling does not mean no coupling. The trade-off is indirection and contract design; wrapping every trivial operation can add more complexity than the future change is worth.”

**Real-World Analogy or Example:** A parcel locker accepts packages through a standard compartment without needing to know which van delivered them.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

public interface IUserStore
{
    bool TryAdd(string email);
}
public sealed class Registration(IUserStore store)
{
    public bool Register(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new ArgumentException("Email required.", nameof(email));
        return store.TryAdd(email.Trim());
    }
}
public sealed class MemoryUsers : IUserStore
{
    private readonly HashSet<string> _emails = new(StringComparer.OrdinalIgnoreCase);
    public bool TryAdd(string email) => _emails.Add(email);
}
```

The store contract defines duplicate handling through `bool`. An actual database needs a unique constraint, not a separate “check then insert.” The memory store consumes space proportional to registered users and is not safe for concurrent mutation.

<a id="high-cohesion"></a>
### High Cohesion

**Simplest Definition:** High cohesion means a module's data and operations work together toward one focused purpose.

**How to Explain in an Interview:** “A highly cohesive class puts related rules next to the state they protect. A shopping basket can own adding items, removing items, and calculating its subtotal because those operations preserve the same concept. Email delivery and authentication would not belong there just because checkout uses them later. Cohesion improves discoverability and makes invariants easier to enforce. The trade-off is deciding the right size: splitting every operation into a separate class can scatter one business concept and actually make changes harder to understand.”

**Real-World Analogy or Example:** A toolbox drawer containing matching sockets and a ratchet supports one job better than a drawer mixing sockets, invoices, and kitchen utensils.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed class Basket
{
    private readonly List<decimal> _prices = new();
    public void Add(decimal price)
    {
        if (price < 0) throw new ArgumentOutOfRangeException(nameof(price));
        _prices.Add(price);
    }
    public bool Remove(decimal price) => _prices.Remove(price);
    public decimal Subtotal => _prices.Sum();
}
```

All members manage basket prices; persistence and payment are intentionally absent. Returning the mutable list would weaken invariant control. `Subtotal` is O(n), `Remove` removes one matching price, and `Sum` can overflow `decimal` for extreme totals.

<a id="low-cohesion"></a>
### Low Cohesion

**Simplest Definition:** Low cohesion means a module contains unrelated responsibilities that do not form one understandable purpose.

**How to Explain in an Interview:** “Low cohesion often appears as a manager or utility class that calculates discounts, writes backups, and validates passwords. Each capability may be correct, but unrelated changes and dependencies accumulate in one place. I would split it by business concern and ownership, not arbitrarily by method size. The trade-off is that small applications can tolerate some grouping, and extracting classes too early adds navigation cost. I look for unrelated tests, many injected dependencies, and changes from different stakeholders as practical evidence of low cohesion.”

**Real-World Analogy or Example:** A single office desk used for payroll, soldering, and food preparation forces unrelated tools and procedures into one workspace.

**Implementation Details:**

```csharp
using System.IO;

// Deliberate counterexample: unrelated pricing and storage policies.
public sealed class EverythingService
{
    public decimal ApplyDiscount(decimal price) => price * 0.9m;
    public void Backup(string source, string destination) =>
        File.Copy(source, destination, overwrite: false);
}

// More cohesive destinations for those responsibilities.
public sealed class DiscountPolicy
{
    public decimal Apply(decimal price) => price * 0.9m;
}
public sealed class FileBackup
{
    public void Copy(string source, string destination) =>
        File.Copy(source, destination, overwrite: false);
}
```

The refactoring changes organization, not the demonstrated behavior. File copying can fail for missing paths, permissions, or an existing destination; pricing validation belongs to the pricing contract. Cohesion is qualitative, not a runtime optimization or a method-count threshold.

<a id="separation-of-concerns"></a>
### Separation of Concerns

**Simplest Definition:** Separation of concerns divides a system so distinct kinds of work and policy can be understood and changed independently.

**How to Explain in an Interview:** “Separation of concerns means presentation, business decisions, and infrastructure do not become tangled in the same code path. For example, a command-line handler parses input, a policy decides eligibility, and an adapter stores the outcome. These concerns can collaborate without knowing one another's internal details. It is broader than single responsibility because it applies across an entire architecture, including cross-cutting concerns like logging. The trade-off is coordination across boundaries, so I avoid layers that only forward calls and protect no actual policy.”

**Real-World Analogy or Example:** A restaurant separates taking an order, cooking it, and processing payment while coordinating them through a shared order.

**Implementation Details:**

```csharp
using System;
using System.Globalization;

public static class LoanPolicy
{
    public static bool IsEligible(decimal annualIncome) => annualIncome >= 30_000m;
}
public sealed class LoanConsole
{
    public void Handle(string input)
    {
        if (!decimal.TryParse(input, NumberStyles.Number,
                CultureInfo.InvariantCulture, out decimal income) || income < 0)
        {
            Console.WriteLine("Enter a nonnegative income.");
            return;
        }
        Console.WriteLine(LoanPolicy.IsEligible(income) ? "Eligible" : "Not eligible");
    }
}
```

Parsing and display are separated from the eligibility rule, so policy tests need no console. The threshold is teaching-only, not a lending model. Culture, validation boundaries, accessibility, and persistence are independent production concerns rather than reasons to enlarge `LoanPolicy`.

---

<a id="dependency-management"></a>
## 4.3 Dependency Management

**Simplest Definition:** Dependency management controls how objects receive collaborators and who creates, owns, shares, and disposes them.

**How to Explain in an Interview:** “Managing dependencies is more than replacing new expressions with a container. I decide which objects need each other, where the graph is assembled, and how long each instance should live. Constructor injection makes required dependencies visible, while a composition root centralizes construction. Ownership matters just as much: a short-lived dependency must not accidentally be retained by a long-lived service. The trade-off is configuration and lifetime complexity, so manual wiring is often the clearest option for a small application.”

**Real-World Analogy or Example:** An event organizer rents one sound system, gives speakers access to it, and returns it after the event; individual speakers should not independently dispose of it.

**Implementation Details:**

```csharp
using System;
using System.IO;

public sealed class ReportWriter(TextWriter output)
{
    public void Write(string report) => output.WriteLine(report);
}
public static class ReportJob
{
    public static void Run(string path)
    {
        using var output = new StreamWriter(path);
        var writer = new ReportWriter(output);
        writer.Write("Daily totals");
    }
}
```

The composition method owns and disposes the stream; the consumer borrows it. Calling `Write` after disposal fails. Shared mutable dependencies need synchronization, and retaining a scoped resource in a singleton can prolong its lifetime or expose disposed objects.

| Term | Main question | Relationship |
|---|---|---|
| IoC | Who controls execution or construction? | Broad control-flow/design idea |
| DI | Who supplies collaborators? | One technique for IoC |
| DIP | Which modules depend on which abstractions? | Architectural dependency principle |
| Container | Who automates graph assembly and lifetimes? | Optional DI tool, not DI itself |

<a id="dependency-injection"></a>
### Dependency Injection (DI)

**Simplest Definition:** Dependency injection supplies an object's collaborators from outside instead of having the object create or locate them itself.

**How to Explain in an Interview:** “Dependency injection makes collaboration explicit. A billing service receives a clock or payment gateway rather than creating one internally, so tests can provide deterministic behavior and production can choose the real implementation. Injection can use constructors, methods, or properties; it does not require a framework. DI is a construction technique, while dependency inversion concerns architectural dependency direction and inversion of control is the broader idea. The trade-off is assembling the object graph and managing lifetimes correctly rather than hiding those responsibilities.”

**Real-World Analogy or Example:** A camera accepts an externally supplied lens rather than manufacturing a fixed lens whenever a photo is taken.

**Implementation Details:**

```csharp
using System;

public interface IClock
{
    DateTimeOffset UtcNow { get; }
}
public sealed class SystemClock : IClock
{
    public DateTimeOffset UtcNow => DateTimeOffset.UtcNow;
}
public sealed class FixedClock(DateTimeOffset now) : IClock
{
    public DateTimeOffset UtcNow => now;
}
public sealed class ExpiryService(IClock clock)
{
    public bool HasExpired(DateTimeOffset expiry) => expiry <= clock.UtcNow;
}
public static class Example
{
    public static bool DeterministicCheck() =>
        new ExpiryService(new FixedClock(DateTimeOffset.UnixEpoch))
            .HasExpired(DateTimeOffset.UnixEpoch);
}
```

The test clock makes the exact-boundary rule reproducible. Wall-clock time can move backward and is unsuitable for precise elapsed-time measurement; use a monotonic timer for durations. A service locator called inside `ExpiryService` would hide dependencies rather than inject them.

<a id="constructor-injection"></a>
### Constructor Injection

**Simplest Definition:** Constructor injection supplies required dependencies when an object is created, so the object starts in a usable state.

**How to Explain in an Interview:** “Constructor injection is my default for dependencies required throughout an object's lifetime. The constructor advertises what the object needs and lets me keep collaborators readonly, so callers cannot forget a later initialization step. It also makes unit tests straightforward because test doubles are ordinary constructor arguments. Many parameters may signal excessive responsibilities, though they are not proof by themselves. The trade-off is that object graphs must be assembled up front, and genuine dependency cycles should usually be redesigned rather than hidden with late lookup.”

**Real-World Analogy or Example:** A car must receive an engine during assembly; installing one is not an optional step after attempting to drive.

**Implementation Details:**

```csharp
using System;

public interface IMessageSender
{
    void Send(string message);
}
public sealed class AlertService
{
    private readonly IMessageSender _sender;
    public AlertService(IMessageSender sender) =>
        _sender = sender ?? throw new ArgumentNullException(nameof(sender));

    public void Raise(string message)
    {
        if (string.IsNullOrWhiteSpace(message))
            throw new ArgumentException("Message required.", nameof(message));
        _sender.Send(message);
    }
}
```

`readonly` prevents replacing the reference, not mutating the referenced object. The service does not automatically own the sender's disposal. Constructors should establish invariants without performing slow network I/O; creation failures otherwise become difficult to separate from operational failures.

<a id="property-injection"></a>
### Property Injection

**Simplest Definition:** Property injection supplies a collaborator through a property, usually for an optional capability with a safe default.

**How to Explain in an Interview:** “Property injection can make sense for an optional collaborator, such as a diagnostic callback that defaults to doing nothing. It is weaker than constructor injection for required dependencies because an object may be used before configuration is complete, and callers can replace dependencies midway through its life. I prefer a usable default and reject null assignments. A required property helps at compile time but does not solve runtime ownership or mutation. The trade-off is configuration flexibility against predictable initialization and thread safety.”

**Real-World Analogy or Example:** A desk lamp works without a decorative shade; adding or changing the shade is optional configuration, unlike supplying power.

**Implementation Details:**

```csharp
using System;

public sealed class BatchProcessor
{
    private Action<string> _log = static _ => { };
    public Action<string> Log
    {
        get => _log;
        set => _log = value ?? throw new ArgumentNullException(nameof(value));
    }

    public int Process(int[] values)
    {
        Action<string> log = _log;
        log($"Processing {values.Length} values.");
        return values.Length;
    }
}
```

The no-op default makes the dependency genuinely optional. Capturing the delegate gives this operation one chosen callback, but does not make reconfiguration or the callback thread-safe. A delegate can retain captured objects; clear or bound its lifetime if those objects are large.

<a id="method-injection"></a>
### Method Injection

**Simplest Definition:** Method injection provides a dependency as an argument to the operation that needs it.

**How to Explain in an Interview:** “Method injection fits dependencies that vary by call or are needed for only one operation. An exporter can receive the output writer for a particular export without retaining it as service state. That keeps the service reusable and makes the operation's requirements visible at the call site. I would use constructor injection instead if nearly every method needed the same collaborator. The trade-off is a larger method signature and repeated arguments, balanced against avoiding unnecessary lifetime coupling and mutable configuration.”

**Real-World Analogy or Example:** A courier receives the destination address for each delivery rather than storing one permanent destination in the courier's identity.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;
using System.IO;

public sealed class NameExporter
{
    public void Export(IEnumerable<string> names, TextWriter output)
    {
        ArgumentNullException.ThrowIfNull(names);
        ArgumentNullException.ThrowIfNull(output);
        foreach (string name in names)
            output.WriteLine(name);
    }
}
public static class Example
{
    public static string Render()
    {
        using var output = new StringWriter();
        new NameExporter().Export(new[] { "Ada", "Grace" }, output);
        return output.ToString();
    }
}
```

The caller owns the writer; `Export` must not dispose a borrowed dependency. Enumeration and writing can throw partway through, leaving partial output. This synchronous implementation streams names rather than first allocating a second collection.

<a id="inversion-of-control"></a>
### Inversion of Control (IoC)

**Simplest Definition:** Inversion of control means a framework or surrounding component controls when application code runs or how its collaborators are supplied.

**How to Explain in an Interview:** “Inversion of control reverses the usual arrangement where my code directs every step. In an event loop or template method, the framework owns the lifecycle and calls my extension code at defined points. Dependency injection is another form because object construction is delegated outside the consumer. IoC is therefore broader than a DI container, and it does not by itself guarantee dependency inversion. The benefit is reusable orchestration; the trade-off is less visible control flow and the need to understand callback timing and failure behavior.”

**Real-World Analogy or Example:** In a cooking competition, the organizer controls the schedule and tells each chef when to cook; chefs supply the specialized work.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

public sealed class LinePipeline
{
    public void Run(IEnumerable<string> lines, Action<string> onLine)
    {
        ArgumentNullException.ThrowIfNull(onLine);
        foreach (string line in lines)
            if (!string.IsNullOrWhiteSpace(line))
                onLine(line.Trim());
    }
}
public static class Application
{
    public static void Run() =>
        new LinePipeline().Run(new[] { "  hello ", "", "world" },
            line => Console.WriteLine(line.ToUpperInvariant()));
}
```

The pipeline owns iteration and invokes application behavior. A callback exception stops this run; callbacks are synchronous and may block it. An asynchronous callback requires a task-returning API that awaits it, not an `async void` delegate passed as `Action<string>`.

---

<a id="object-oriented-design"></a>
## 4.4 Object-Oriented Design

**Simplest Definition:** Object-oriented design models collaborating objects with clear responsibilities, valid state, and intentional relationships.

**How to Explain in an Interview:** “I start object-oriented design from use cases and invariants rather than a list of nouns. I ask which object owns a rule, which data it needs, and how other objects can collaborate without bypassing that rule. Composition usually gives flexible behavior, while inheritance is useful when there is a genuine substitutable relationship. DRY, KISS, and YAGNI help keep the model small. The trade-off is balancing a rich, protective model against extra ceremony, especially for simple data transformations that do not need elaborate objects.”

**Real-World Analogy or Example:** A library loan owns its return date and whether it has been returned; callers request a return rather than directly editing arbitrary status fields.

**Implementation Details:**

```csharp
using System;

public sealed class Loan
{
    public DateOnly DueDate { get; }
    public bool Returned { get; private set; }
    public Loan(DateOnly dueDate) => DueDate = dueDate;

    public void Return()
    {
        if (Returned) throw new InvalidOperationException("Already returned.");
        Returned = true;
    }
    public bool IsOverdue(DateOnly today) => !Returned && today > DueDate;
}
```

Encapsulation preserves the return transition; a public setter would bypass it. This is single-process state, not a database concurrency solution. Persisted loans need concurrency control, and deciding whether repeated returns should throw or be idempotent is part of the domain contract.

<a id="dry-principle"></a>
### DRY Principle

**Simplest Definition:** DRY, “Don't Repeat Yourself,” means each piece of knowledge should have one authoritative representation.

**How to Explain in an Interview:** “DRY targets duplicated knowledge, not every pair of similar lines. If two checkout paths independently encode the same tax rule, a policy change can update one and miss the other, so I extract a shared calculation. But two similar formulas owned by different business rules may legitimately diverge later; forcing them together creates coupling. I look for the same reason to change before extracting an abstraction. The trade-off is reducing inconsistent updates without building a configurable utility that hides unrelated responsibilities.”

**Real-World Analogy or Example:** A restaurant keeps one authoritative menu price list instead of independently maintaining prices on every waiter's notepad.

**Implementation Details:**

```csharp
using System;

public static class SalesTax
{
    public static decimal Total(decimal net, decimal rate)
    {
        if (net < 0 || rate < 0)
            throw new ArgumentOutOfRangeException(nameof(net));
        return decimal.Round(net * (1 + rate), 2);
    }
}
public sealed class WebCheckout
{
    public decimal Quote(decimal net) => SalesTax.Total(net, 0.20m);
}
public sealed class CounterCheckout
{
    public decimal Quote(decimal net) => SalesTax.Total(net, 0.20m);
}
```

The rounding algorithm has one source of truth. The repeated rate is deliberately caller policy here; if both channels must always share one jurisdiction rate, configure it once too. Avoid global mutable configuration, which can introduce races and tests that affect each other.

<a id="kiss-principle"></a>
### KISS Principle

**Simplest Definition:** KISS means choosing the simplest clear design that correctly solves the current problem.

**How to Explain in an Interview:** “KISS is about minimizing unnecessary complexity, not writing the fewest characters. For a small, fixed membership discount rule, a clear switch expression is often better than a reflection-based plug-in framework. I still include validation and meaningful names because hidden assumptions are complexity too. If the rule later needs independent deployment or frequent third-party extensions, a strategy boundary may become justified. The trade-off is keeping today's code understandable while recognizing concrete evidence that the simple design has reached its limits.”

**Real-World Analogy or Example:** Use a labeled light switch for one lamp instead of installing a building automation controller to toggle it.

**Implementation Details:**

```csharp
using System;

public enum Membership { Standard, Silver, Gold }
public static class Discounts
{
    public static decimal Apply(decimal price, Membership membership)
    {
        if (price < 0) throw new ArgumentOutOfRangeException(nameof(price));
        decimal rate = membership switch
        {
            Membership.Standard => 0m,
            Membership.Silver => 0.05m,
            Membership.Gold => 0.10m,
            _ => throw new ArgumentOutOfRangeException(nameof(membership))
        };
        return price * (1 - rate);
    }
}
```

The default arm matters because an enum can contain an undefined numeric value. This implementation allocates no strategy objects and makes the fixed policy visible. It is not automatically a failure of OCP; extensibility should match actual variation, not hypothetical growth.

<a id="yagni-principle"></a>
### YAGNI Principle

**Simplest Definition:** YAGNI, “You Aren't Gonna Need It,” means not building capabilities before a real requirement justifies them.

**How to Explain in an Interview:** “YAGNI tells me to implement the requirement we actually have, not a predicted platform around it. If users need to export a list of names, I would start with a small text exporter rather than add plug-in discovery, multiple formats, and a background scheduler. It does not excuse ignoring security, correctness, or known scale constraints. Those are current requirements. The trade-off is that a later feature may require refactoring, but that is often cheaper than maintaining unused abstractions based on incorrect predictions.”

**Real-World Analogy or Example:** Buy a bookshelf for the books you own, leaving room to rearrange it, rather than building an automated warehouse for a possible future collection.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;
using System.IO;

public static class NameExport
{
    public static void Write(IEnumerable<string> names, TextWriter output)
    {
        foreach (string name in names)
        {
            if (name.Contains('\n') || name.Contains('\r'))
                throw new ArgumentException("A name must occupy one line.", nameof(names));
            output.WriteLine(name);
        }
    }
}
```

This solves one explicit format without a speculative exporter hierarchy. Validation protects the current one-record-per-line requirement. Streaming bounds additional memory, but a late invalid name leaves partial output; use staging or a transaction if all-or-nothing output becomes a real requirement.

<a id="composition-vs-inheritance"></a>
### Composition vs Inheritance

**Simplest Definition:** Composition builds behavior by containing collaborators; inheritance specializes a base type under its behavioral contract.

**How to Explain in an Interview:** “I prefer composition when behavior needs to vary independently, because I can combine collaborators without multiplying subclasses. A notification can use any formatter and any sender, rather than requiring a subclass for every combination. Inheritance is still useful for a genuine is-a relationship with stable invariants and substitutable behavior, not merely to reuse a few methods. Composition adds delegation and wiring, while inheritance introduces tighter coupling to base behavior. I choose based on the change axes and whether the subtype truly honors the base contract.”

**Real-World Analogy or Example:** Combining a camera body and interchangeable lenses is composition; declaring a specialized camera model as a kind of camera is inheritance only if it preserves camera expectations.

**Implementation Details:**

```csharp
using System;

public interface IFormatter { string Format(string text); }
public interface ISender { void Send(string text); }
public sealed class UppercaseFormatter : IFormatter
{
    public string Format(string text) => text.ToUpperInvariant();
}
public sealed class ConsoleSender : ISender
{
    public void Send(string text) => Console.WriteLine(text);
}
public sealed class Notification(IFormatter formatter, ISender sender)
{
    public void Send(string text) => sender.Send(formatter.Format(text));
}
public static class Example
{
    public static void Run() =>
        new Notification(new UppercaseFormatter(), new ConsoleSender()).Send("Ready");
}
```

Formatter and sender vary independently without subclasses such as `UppercaseConsoleNotification`. Composition creates extra objects and delegates calls; avoid treating that as free, though maintainability usually matters more here. Dependencies can still hold shared mutable state and need appropriate lifetimes.

| Choice | Relationship | Strength | Main risk |
|---|---|---|---|
| Composition | Has-a / uses-a | Independent combinations | Wiring and forwarding |
| Inheritance | Is-a under a contract | Shared stable behavior | Fragile base-class assumptions |

<a id="uml-class-diagrams"></a>
### UML Class Diagrams

**Simplest Definition:** A UML class diagram shows types, important members, and relationships such as inheritance, realization, association, and composition.

**How to Explain in an Interview:** “I use a class diagram to communicate the structure relevant to a design decision, not to reproduce every getter. A hollow triangle represents inheritance or interface realization, an association represents a reference or collaboration, and a filled diamond expresses strong whole-part ownership. Multiplicity states how many related objects are allowed. I would pair the diagram with a use case because it does not explain call order or all behavioral contracts. The trade-off is clarity versus maintenance: an outdated comprehensive diagram can mislead more than a small focused one.”

**Real-World Analogy or Example:** A building plan shows which rooms belong to an apartment and which doors connect spaces, but not the exact sequence in which residents walk through them.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public interface ITotal { decimal Total { get; } }
public sealed class Order : ITotal
{
    private sealed record Line(decimal Price, int Quantity);
    private readonly List<Line> _lines = new();
    public void Add(decimal price, int quantity)
    {
        if (price < 0 || quantity <= 0)
            throw new ArgumentOutOfRangeException(nameof(quantity));
        _lines.Add(new Line(price, quantity));
    }
    public decimal Total => _lines.Sum(line => line.Price * line.Quantity);
}
```

```mermaid
classDiagram
    class ITotal {
        <<interface>>
        +decimal Total
    }
    class Order {
        -List~Line~ lines
        +Add(decimal price, int quantity) void
        +decimal Total
    }
    class Line {
        -decimal Price
        -int Quantity
    }
    ITotal <|.. Order : realizes
    Order "1" *-- "0..*" Line : owns
```

`Order` creates and hides its line instances, matching the intended composition ownership. UML ownership is a modeling claim: .NET garbage collection follows reachability, not diamonds, and composition does not automatically call `Dispose`. Total calculation is O(n); overflow and currency policies remain domain decisions.
