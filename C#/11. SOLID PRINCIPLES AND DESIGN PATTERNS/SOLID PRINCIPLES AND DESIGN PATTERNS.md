Notes are prepared by Harshal Dhake

<pre>
<a href="#solid-and-patterns">11. SOLID PRINCIPLES AND DESIGN PATTERNS</a>
│   │
│   ├── <a href="#solid-principles">11.1 SOLID Principles</a>
│   │   ├── <a href="#single-responsibility">Single Responsibility</a>
│   │   ├── <a href="#open-closed">Open/Closed</a>
│   │   ├── <a href="#liskov-substitution">Liskov Substitution</a>
│   │   ├── <a href="#interface-segregation">Interface Segregation</a>
│   │   └── <a href="#dependency-inversion">Dependency Inversion</a>
│   │
│   ├── <a href="#dependency-injection">11.2 Dependency Injection</a>
│   │   ├── <a href="#constructor-injection">Constructor Injection</a>
│   │   ├── <a href="#property-injection">Property Injection</a>
│   │   ├── <a href="#method-injection">Method Injection</a>
│   │   ├── <a href="#ioc-container">IoC Container</a>
│   │   └── <a href="#service-lifetimes">Service Lifetimes</a>
│   │       ├── <a href="#lifetime-singleton">Singleton</a>
│   │       ├── <a href="#lifetime-scoped">Scoped</a>
│   │       └── <a href="#lifetime-transient">Transient</a>
│   │
│   ├── <a href="#creational-patterns">11.3 Creational Patterns</a>
│   │   ├── <a href="#pattern-singleton">Singleton</a>
│   │   ├── <a href="#factory-method">Factory Method</a>
│   │   ├── <a href="#abstract-factory">Abstract Factory</a>
│   │   ├── <a href="#builder">Builder</a>
│   │   └── <a href="#prototype">Prototype</a>
│   │
│   ├── <a href="#structural-patterns">11.4 Structural Patterns</a>
│   │   ├── <a href="#adapter">Adapter</a>
│   │   ├── <a href="#decorator">Decorator</a>
│   │   ├── <a href="#facade">Facade</a>
│   │   ├── <a href="#proxy">Proxy</a>
│   │   └── <a href="#composite">Composite</a>
│   │
│   └── <a href="#behavioral-patterns">11.5 Behavioral Patterns</a>
│       ├── <a href="#strategy">Strategy</a>
│       ├── <a href="#observer">Observer</a>
│       ├── <a href="#command">Command</a>
│       ├── <a href="#mediator">Mediator</a>
│       ├── <a href="#state">State</a>
│       └── <a href="#chain-of-responsibility">Chain of Responsibility</a>
│
</pre>

<a id="solid-and-patterns"></a>
# 11. SOLID PRINCIPLES AND DESIGN PATTERNS

**Simplest Definition:** SOLID guides responsibility and dependency design; patterns name reusable arrangements of collaborating objects.

**How to Explain in an Interview:** I treat SOLID and patterns as tools for managing change, not a checklist that every class must satisfy through more interfaces. First I identify what changes independently, which contracts clients rely on, and where object construction belongs. Then I choose a small design that keeps those changes local. Patterns provide useful vocabulary, but their value comes from actual behavior rather than class names. The trade-off is indirection and more moving parts, so I justify each abstraction with a concrete extension, testing, or ownership need.

**Real-World Analogy or Example:** A well-organized restaurant separates ordering, cooking, and payment, then chooses workflows that let those roles cooperate.

**Implementation Details:** Each C# fence is an **independent console `Program.cs`**, targeting **C# 12 / .NET 8**, nullable enabled, with all imports and supporting types shown. Most use only the BCL. Fences marked **DI setup** require `Microsoft.Extensions.DependencyInjection` APIs: use an existing compatible **8.x package reference** or `<FrameworkReference Include="Microsoft.AspNetCore.App" />`; no package installation is performed here. Do not combine independent snippets into one compilation.

```csharp
using System;

var checkout = new Checkout(new FixedDiscount());
Console.WriteLine(checkout.Total(100m));

public interface IDiscount { decimal Apply(decimal amount); }
public sealed class FixedDiscount : IDiscount
{
    public decimal Apply(decimal amount) => amount * 0.9m;
}
public sealed class Checkout(IDiscount discount)
{
    public decimal Total(decimal amount) => discount.Apply(amount);
}
```

The policy is supplied from outside and can be replaced without editing checkout. An interface is useful here because discount behavior varies; it is not mandatory for every class.

<a id="solid-principles"></a>
## 11.1 SOLID Principles

**Simplest Definition:** SOLID is a set of five principles for keeping object-oriented responsibilities and contracts adaptable.

**How to Explain in an Interview:** SOLID helps me ask design questions: does a class mix unrelated reasons to change, can behavior vary without destabilizing clients, and do substitutes preserve the promises callers depend on? I also check whether interfaces force unnecessary dependencies and whether business policy depends on implementation details. These principles are useful during refactoring and extension planning. The trade-off is that applying them mechanically can create excessive abstractions. I use realistic change scenarios and contract tests to decide where separation pays off instead of maximizing the number of types.

**Real-World Analogy or Example:** Modular electrical equipment uses focused components and stable connectors, but does not need a connector around every wire.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new ReceiptPrinter().Print(new Receipt(2, 15m)));

public sealed record Receipt(int Quantity, decimal UnitPrice)
{
    public decimal Total => Quantity * UnitPrice;
}
public sealed class ReceiptPrinter
{
    public string Print(Receipt receipt) => $"Total: {receipt.Total:F2}";
}
```

Calculation and presentation have different change pressures. This small example does not need a container or interface merely to demonstrate separation.

| Principle | Interview checkpoint |
|---|---|
| SRP | Which stakeholder or policy causes this module to change? |
| OCP | Can the identified variation be added behind a stable boundary? |
| LSP | Does every substitute preserve observable promises? |
| ISP | Does each client depend only on capabilities it uses? |
| DIP | Do policy and details depend on policy-oriented abstractions? |

<a id="single-responsibility"></a>
### Single Responsibility

**Simplest Definition:** A module should have one coherent reason to change, tied to a responsibility or stakeholder.

**How to Explain in an Interview:** Single responsibility is not a rule that a class can have only one method. It means its behavior should belong to one coherent concern, so unrelated changes do not repeatedly collide in the same place. For example, tax calculation and receipt delivery usually change for different reasons. Separating them makes testing and ownership clearer. The trade-off is coordination across more types, so I avoid splitting code into tiny fragments without a meaningful boundary. I look at actual change history and business responsibilities rather than counting lines.

**Real-World Analogy or Example:** An accountant calculates the invoice while a courier delivers it; delivery rules should not change accounting logic.

**Implementation Details:**

```csharp
using System;
using System.IO;

var invoice = new InvoiceCalculator().Calculate(100m, 0.18m);
new InvoiceWriter().Write(invoice, Console.Out);

public sealed class InvoiceCalculator
{
    public decimal Calculate(decimal net, decimal rate) => net * (1m + rate);
}
public sealed class InvoiceWriter
{
    public void Write(decimal total, TextWriter output) =>
        output.WriteLine($"Invoice total: {total:F2}");
}
```

The writer borrows the `TextWriter` and does not dispose it. Production currency, rounding, and tax rules belong in the calculation policy, not the output adapter.

<a id="open-closed"></a>
### Open/Closed

**Simplest Definition:** A stable module should support an intended kind of extension without repeatedly modifying its core logic.

**How to Explain in an Interview:** Open closed means I identify a likely axis of variation and expose an extension boundary for it. If shipping policies change often, checkout can depend on a shipping contract rather than a growing switch over concrete carriers. New policies can then be added without editing the established workflow. It does not mean existing code is never changed, especially when requirements or the abstraction itself are wrong. The trade-off is extra indirection, so I prefer an explicit boundary for demonstrated variation over speculative frameworks for every possible future.

**Real-World Analogy or Example:** A power socket accepts new compatible appliances without requiring the building's wiring to change.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new ShippingQuote(new ExpressRate()).Calculate(3m));

public interface IShippingRate { decimal For(decimal kilograms); }
public sealed class ExpressRate : IShippingRate
{
    public decimal For(decimal kilograms) => 5m + kilograms * 2m;
}
public sealed class ShippingQuote(IShippingRate rate)
{
    public decimal Calculate(decimal kilograms)
    {
        if (kilograms <= 0m) throw new ArgumentOutOfRangeException(nameof(kilograms));
        return rate.For(kilograms);
    }
}
```

Another rate implements the interface without changing `ShippingQuote`. Selecting and wiring that implementation can still change in the composition root.

<a id="liskov-substitution"></a>
### Liskov Substitution

**Simplest Definition:** Any implementation of a contract must remain usable wherever that contract is expected without breaking its behavioral promises.

**How to Explain in an Interview:** Liskov substitution is about behavior, not merely matching method signatures or compiling an inheritance hierarchy. A substitute must not demand stronger preconditions, weaken promised results, or violate invariants and expected state transitions. I make the contract explicit, then run the same contract tests against implementations. It is useful when introducing alternative storage or service implementations. The trade-off is that an honest abstraction may need to be narrower than the first implementation. If one implementation cannot honor a capability, I separate that capability instead of throwing unexpected unsupported exceptions.

**Real-World Analogy or Example:** A replacement battery must fit and deliver the promised voltage, not merely share the same connector shape.

**Implementation Details:**

```csharp
using System;

foreach (ITextStore store in new ITextStore[] { new FieldStore(), new ArrayStore() })
{
    store.Save("hello");
    if (store.Load() != "hello") throw new InvalidOperationException("Contract broken.");
}
Console.WriteLine("Both stores preserve read-after-write.");

public interface ITextStore
{
    void Save(string value);
    string Load();
}
public sealed class FieldStore : ITextStore
{
    private string _value = "";
    public void Save(string value) => _value = value;
    public string Load() => _value;
}
public sealed class ArrayStore : ITextStore
{
    private readonly string[] _value = { "" };
    public void Save(string value) => _value[0] = value;
    public string Load() => _value[0];
}
```

Contract: initially empty, every non-null saved string is returned unchanged until the next save, single-threaded use. A substitute that silently truncates strings violates this contract even though its signatures match.

<a id="interface-segregation"></a>
### Interface Segregation

**Simplest Definition:** Clients should depend on focused interfaces containing only the capabilities they actually need.

**How to Explain in an Interview:** Interface segregation keeps a client from being coupled to unrelated operations. A report viewer may need reading but should not require administrative delete or write methods just because the storage implementation supports them. Smaller role-oriented interfaces also make substitutes and tests easier to build honestly. The trade-off is more interfaces and possible fragmentation, so I group operations by cohesive client needs rather than creating one interface per method automatically. A concrete class can implement several roles while each consumer sees only the contract relevant to its job.

**Real-World Analogy or Example:** A hotel guest receives a room key, not the building manager's complete control panel.

**Implementation Details:**

```csharp
using System;

IReportReader reader = new Reports();
Console.WriteLine(new ReportPage(reader).Render());

public interface IReportReader { string Read(); }
public interface IReportWriter { void Write(string text); }
public sealed class Reports : IReportReader, IReportWriter
{
    private string _text = "Quarterly report";
    public string Read() => _text;
    public void Write(string text) => _text = text;
}
public sealed class ReportPage(IReportReader reader)
{
    public string Render() => reader.Read();
}
```

The page's compile-time dependency excludes writing. This is design decoupling, not a security boundary: authorization must still be enforced at the appropriate runtime boundary.

<a id="dependency-inversion"></a>
### Dependency Inversion

**Simplest Definition:** High-level policy and low-level details should depend on abstractions, with details conforming to policy needs.

**How to Explain in an Interview:** Dependency inversion protects business policy from infrastructure choices. I define a contract in terms of what the policy needs, then implement that contract in an adapter for email, storage, or another detail. Dependency injection is one way to provide the adapter, while inversion of control is the broader idea of delegating control to another component or framework. They are related but not identical concepts. The trade-off is an abstraction and mapping layer, which pays off when the boundary genuinely changes or needs independent testing.

**Real-World Analogy or Example:** A business specifies that customers must receive notifications; the delivery vendor adapts to that requirement rather than defining business policy.

**Implementation Details:**

```csharp
using System;

new OrderService(new ConsoleNotifier()).Complete(42);

public interface IOrderNotifier { void Completed(int orderId); }
public sealed class OrderService(IOrderNotifier notifier)
{
    public void Complete(int orderId)
    {
        if (orderId <= 0) throw new ArgumentOutOfRangeException(nameof(orderId));
        notifier.Completed(orderId);
    }
}
public sealed class ConsoleNotifier : IOrderNotifier
{
    public void Completed(int orderId) => Console.WriteLine($"Order {orderId} complete");
}
```

`IOrderNotifier` is a policy-owned port; `ConsoleNotifier` is a detail. Manual construction supplies the dependency without any IoC container.

```mermaid
flowchart LR
    Policy["OrderService: business policy"] --> Port["IOrderNotifier: policy contract"]
    Adapter["Console / email adapter"] --> Port
    Composition["Composition root"] --> Policy
    Composition --> Adapter
```

<a id="dependency-injection"></a>
## 11.2 Dependency Injection

**Simplest Definition:** Dependency injection supplies an object's collaborators from outside instead of having it construct them internally.

**How to Explain in an Interview:** Dependency injection separates using a dependency from choosing and constructing it. Constructor injection makes required collaborators visible, method injection supplies operation-specific services, and optional property injection can support a deliberate default. It helps testing and configuration without requiring a container. A container automates composition but does not fix a bad dependency graph. The trade-off is that object wiring moves elsewhere, so I keep a clear composition root, avoid service location inside business code, and make ownership, disposal, and lifetime compatibility part of the design.

**Real-World Analogy or Example:** A mechanic receives the correct tool from a workshop rather than building a tool inside every repair job.

**Implementation Details:**

```csharp
using System;

var service = new GreetingService(new FixedNameSource("Ada"));
Console.WriteLine(service.Greet());

public interface INameSource { string GetName(); }
public sealed class FixedNameSource(string name) : INameSource
{
    public string GetName() => name;
}
public sealed class GreetingService(INameSource names)
{
    public string Greet() => $"Hello, {names.GetName()}";
}
```

This is DI with manual composition. No framework reference is needed. The composition root can choose another source without altering the greeting behavior.

<a id="constructor-injection"></a>
### Constructor Injection

**Simplest Definition:** Constructor injection requires dependencies as constructor arguments so an object starts with its required collaborators.

**How to Explain in an Interview:** Constructor injection is my default for dependencies required throughout an object's lifetime. It makes the contract visible and lets me keep fields readonly, avoiding partially initialized objects. Tests can pass controlled substitutes without changing production logic. If the constructor grows many unrelated dependencies, I investigate whether the class has too many responsibilities instead of hiding them in a service provider. The trade-off is explicit wiring and possible construction cycles. I validate required inputs and keep constructors focused on establishing state rather than performing network calls or other expensive work.

**Real-World Analogy or Example:** A delivery vehicle must receive an engine before it can be considered ready for use.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new DeadlineService(TimeProvider.System).InOneHour());

public sealed class DeadlineService
{
    private readonly TimeProvider _clock;
    public DeadlineService(TimeProvider clock)
    {
        _clock = clock ?? throw new ArgumentNullException(nameof(clock));
    }
    public DateTimeOffset InOneHour() => _clock.GetUtcNow().AddHours(1);
}
```

`TimeProvider` is available in .NET 8's BCL. Tests can supply a controlled subclass. Receiving a shared service does not automatically transfer its disposal ownership to the consumer.

<a id="property-injection"></a>
### Property Injection

**Simplest Definition:** Property injection supplies a collaborator through a settable property, usually when the collaborator is genuinely optional.

**How to Explain in an Interview:** I reserve property injection for optional behavior with a safe default, such as a diagnostic callback. A required dependency should normally be in the constructor because otherwise the object can be used before it is correctly initialized. Property injection also permits mutation after construction, which complicates concurrency and invariants. The built-in Microsoft dependency injection container does not automatically populate arbitrary properties, so any assignment must be explicit or handled by another documented mechanism. The trade-off is configuration flexibility at the cost of a weaker initialization contract.

**Real-World Analogy or Example:** A car can operate without an optional dash camera, but not without its required engine.

**Implementation Details:**

```csharp
using System;

var importer = new Importer
{
    Diagnostic = message => Console.WriteLine($"Diagnostic: {message}")
};
importer.Import("orders.csv");
new Importer().Import("quiet.csv");

public sealed class Importer
{
    public Action<string>? Diagnostic { get; set; }
    public void Import(string path)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(path);
        Diagnostic?.Invoke($"Importing {path}");
    }
}
```

The diagnostic is optional and a missing value is a deliberate no-op. No container fills it automatically. Configure before sharing; callbacks may throw, so production diagnostic policy should specify failure isolation.

<a id="method-injection"></a>
### Method Injection

**Simplest Definition:** Method injection passes a dependency as an argument to the operation that needs it.

**How to Explain in an Interview:** Method injection works well when a collaborator is needed for one operation or varies between calls. It keeps short-lived dependencies out of long-lived object fields and makes the operation's requirements explicit. For example, an export method can receive its destination writer rather than storing a writer for the object's lifetime. The trade-off is additional parameters and possible repetition if every method uses the same service. In that case constructor injection is usually clearer. I also specify whether the method borrows the dependency or becomes responsible for disposing it.

**Real-World Analogy or Example:** A presenter receives a microphone for one speech rather than owning that microphone permanently.

**Implementation Details:**

```csharp
using System;
using System.IO;

using var buffer = new StringWriter();
new ReportExporter().Export("Sales: 100", buffer);
Console.WriteLine(buffer.ToString());

public sealed class ReportExporter
{
    public void Export(string report, TextWriter destination)
    {
        ArgumentNullException.ThrowIfNull(destination);
        destination.WriteLine(report);
    }
}
```

`Export` borrows the writer and leaves it open. The caller owns disposal. Passing a service parameter does not imply the standard DI container automatically supplies arguments to arbitrary method calls.

<a id="ioc-container"></a>
### IoC Container

**Simplest Definition:** An IoC container registers service mappings and builds object graphs while managing configured lifetimes.

**How to Explain in an Interview:** An IoC container automates the composition work I could perform manually. I register contracts and implementations at startup, then let the application entry point resolve the root service and its constructor dependencies. Inversion of control is broader than containers, and using a container does not automatically achieve dependency inversion. The trade-off is hidden construction paths and runtime configuration errors. I validate registrations, keep business code free of service-provider lookups, and ensure the provider or scope disposes resources it creates at the correct boundary.

**Real-World Analogy or Example:** A workshop coordinator assembles a complete tool kit based on a registered list instead of every worker gathering tools individually.

**Implementation Details:** **DI setup** from the root applies.

```csharp
using System;
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddTransient<IMessage, Message>();
services.AddTransient<Runner>();
using var provider = services.BuildServiceProvider(new ServiceProviderOptions
{
    ValidateOnBuild = true,
    ValidateScopes = true
});
provider.GetRequiredService<Runner>().Run();

public interface IMessage { string Text { get; } }
public sealed class Message : IMessage { public string Text => "Ready"; }
public sealed class Runner(IMessage message)
{
    public void Run() => Console.WriteLine(message.Text);
}
```

Build one root provider, not a provider per registration or request. Validation catches many graph errors, not every factory's internal behavior or every open-generic scenario.

<a id="service-lifetimes"></a>
### Service Lifetimes

**Simplest Definition:** A lifetime determines when a container creates and reuses a service instance and when it releases owned resources.

**How to Explain in an Interview:** I choose lifetimes from state ownership and concurrency requirements. Transient means a new instance for each resolution, scoped means one within a scope, and singleton means one per registration per root provider. An HTTP request commonly supplies a scope, but a scope is not inherently a thread or request. The key trade-off is sharing versus isolation. A singleton must not capture a scoped dependency, and a captured transient effectively lives as long as its consumer. I use scope validation and explicit disposal boundaries, especially in background work.

**Real-World Analogy or Example:** A hotel has a shared reception desk, a room key per stay, and a fresh receipt for each purchase.

**Implementation Details:** **DI setup** from the root applies.

```csharp
using System;
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddScoped<Session>();
using var provider = services.BuildServiceProvider(
    new ServiceProviderOptions { ValidateScopes = true });
using (var first = provider.CreateScope())
{
    var a = first.ServiceProvider.GetRequiredService<Session>();
    var b = first.ServiceProvider.GetRequiredService<Session>();
    Console.WriteLine(ReferenceEquals(a, b)); // True
}
using var second = provider.CreateScope();
Console.WriteLine(second.ServiceProvider.GetRequiredService<Session>().Id);

public sealed class Session { public Guid Id { get; } = Guid.NewGuid(); }
```

Scoped services resolved from the root can be retained until application shutdown when validation is off. Scopes are not hierarchical caches; separate scopes get separate scoped instances.

| Lifetime | Reuse boundary | Disposal for container-created instances | Main risk |
|---|---|---|---|
| Singleton | Root provider, per registration | Provider shutdown | Shared mutable state; captive dependencies |
| Scoped | One explicit scope | Scope end | Escaping request/scope |
| Transient | Each resolution | Owning scope/provider if disposable | Retention and disposal accumulation |

```mermaid
flowchart TD
    Root["Root provider: singleton ownership"] --> A["Scope A"]
    Root --> B["Scope B"]
    A --> SA["Scoped A instance"]
    B --> SB["Scoped B instance"]
    A --> TA["Transient resolution 1"]
    A --> TB["Transient resolution 2"]
```

<a id="lifetime-singleton"></a>
#### Singleton

**Simplest Definition:** A DI singleton is reused for subsequent resolutions of that registration within the same root provider.

**How to Explain in an Interview:** A singleton lifetime fits stateless shared services or intentionally shared state that is thread-safe. It is a container ownership rule, not the Singleton design pattern, so the class does not need a private constructor or static instance. Separate providers and separate registrations can still create separate objects. The trade-off is long retention and concurrent access. I avoid storing request data, do not capture scoped services, and remember that a thread-safe container does not make the resolved object's methods thread-safe. Container-created disposable singletons are released when the provider shuts down.

**Real-World Analogy or Example:** All customers in one branch share its ticket counter, but another branch has a different counter.

**Implementation Details:** **DI setup** from the root applies.

```csharp
using System;
using System.Threading;
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddSingleton<TicketSequence>();
using var provider = services.BuildServiceProvider();
var first = provider.GetRequiredService<TicketSequence>();
var second = provider.GetRequiredService<TicketSequence>();
Console.WriteLine(first.Next()); // 1
Console.WriteLine(second.Next()); // 2

public sealed class TicketSequence
{
    private long _value;
    public long Next() => Interlocked.Increment(ref _value);
}
```

`Interlocked` protects the shared counter; this is not a distributed identifier service. An externally supplied `AddSingleton(instance)` remains the caller's disposal responsibility in the built-in container.

<a id="lifetime-scoped"></a>
#### Scoped

**Simplest Definition:** A scoped service is created once per registration within each container scope.

**How to Explain in an Interview:** Scoped lifetime is useful for a unit of work whose state should be shared inside one operation and isolated from other operations. Web frameworks commonly create a scope per request, but background workers must create and dispose their own scopes. A scoped service is not automatically thread-safe, and one scope can be used by multiple tasks. The trade-off is convenience of shared operation state versus strict boundary management. I never store the scoped object in a singleton and ensure all asynchronous work finishes before the scope is disposed.

**Real-World Analogy or Example:** Everyone handling one restaurant table shares that table's order sheet, not another table's sheet.

**Implementation Details:** **DI setup** from the root applies.

```csharp
using System;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddScoped<WorkSession>();
await using var provider = services.BuildServiceProvider(
    new ServiceProviderOptions { ValidateScopes = true });
await using (var scope = provider.CreateAsyncScope())
{
    var session = scope.ServiceProvider.GetRequiredService<WorkSession>();
    Console.WriteLine(session.Id);
    await Task.Delay(1);
}

public sealed class WorkSession : IAsyncDisposable
{
    public Guid Id { get; } = Guid.NewGuid();
    public ValueTask DisposeAsync()
    {
        Console.WriteLine("Session released");
        return ValueTask.CompletedTask;
    }
}
```

Async disposal accommodates async-only disposable services. Do not return this session from the scope or start unawaited work using it.

<a id="lifetime-transient"></a>
#### Transient

**Simplest Definition:** A transient service is newly created each time that registration is resolved.

**How to Explain in an Interview:** Transient is appropriate for lightweight services that should not share mutable instance state between resolutions. It does not mean a new instance appears on every method call; if a singleton receives one transient in its constructor, that particular instance remains captured by the singleton. The trade-off is repeated construction and potentially retained disposables. The built-in container tracks disposable transients for disposal at their owning scope or provider boundary. I avoid resolving many disposable transients from the root and use an explicit factory when individual early disposal is required.

**Real-World Analogy or Example:** Each visit to the ticket machine creates a new ticket, but keeping that ticket in a drawer does not make it disappear.

**Implementation Details:** **DI setup** from the root applies.

```csharp
using System;
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddTransient<ScratchJob>();
using var provider = services.BuildServiceProvider();
using (var scope = provider.CreateScope())
{
    var a = scope.ServiceProvider.GetRequiredService<ScratchJob>();
    var b = scope.ServiceProvider.GetRequiredService<ScratchJob>();
    Console.WriteLine(ReferenceEquals(a, b)); // False
}

public sealed class ScratchJob : IDisposable
{
    public void Dispose() => Console.WriteLine("Job released");
}
```

Both jobs are disposed at scope exit. Consumers should not independently dispose injected services owned by the container; ownership must be explicit.

<a id="creational-patterns"></a>
## 11.3 Creational Patterns

**Simplest Definition:** Creational patterns organize how objects are selected, assembled, copied, or shared.

**How to Explain in an Interview:** I use a creational pattern when object construction itself has meaningful variation or constraints. A factory can hide implementation selection, a builder can coordinate staged construction, and a prototype can copy an existing configuration. The important distinction is what problem each solves, not whether a method happens to be named Create. A simple factory is not automatically the inheritance-based Factory Method pattern. The trade-off is additional indirection, so I use direct construction when it is already clear and introduce a creation abstraction only around genuine complexity.

**Real-World Analogy or Example:** Ordering a standard meal, configuring a custom meal, and duplicating yesterday's order are different creation workflows.

**Implementation Details:** This is a **simple factory**, deliberately contrasted with the Factory Method node below.

```csharp
using System;

INotice notice = NoticeFactory.Create("email");
Console.WriteLine(notice.Format("Ready"));

public interface INotice { string Format(string text); }
public sealed class EmailNotice : INotice
{
    public string Format(string text) => $"Email: {text}";
}
public static class NoticeFactory
{
    public static INotice Create(string channel) => channel switch
    {
        "email" => new EmailNotice(),
        _ => throw new ArgumentException("Unsupported channel.", nameof(channel))
    };
}
```

Selection is centralized, but adding a channel edits the factory. It is not Factory Method because no creator subclass overrides an object-creation hook.

<a id="pattern-singleton"></a>
### Singleton

**Simplest Definition:** The Singleton pattern controls construction and exposes one shared instance through the type itself.

**How to Explain in an Interview:** The Singleton pattern combines restricted construction with a globally accessible instance. It differs from DI singleton lifetime, which controls reuse externally and does not require the class to enforce uniqueness. Lazy initialization can make creation thread-safe, but it does not protect later mutable operations. The trade-off is hidden global coupling, difficult test isolation, and unclear disposal ownership. I usually prefer a container-managed singleton for application services. Even a pattern singleton is not a cluster-wide guarantee, and separate processes or assembly loading contexts can have distinct instances.

**Real-World Analogy or Example:** A building's official notice board has one designated access point, but other buildings still have their own boards.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(AppIdentity.Instance.StartedAt);
Console.WriteLine(ReferenceEquals(AppIdentity.Instance, AppIdentity.Instance));

public sealed class AppIdentity
{
    private static readonly Lazy<AppIdentity> Shared =
        new(() => new AppIdentity());
    private AppIdentity() => StartedAt = DateTimeOffset.UtcNow;
    public static AppIdentity Instance => Shared.Value;
    public DateTimeOffset StartedAt { get; }
}
```

Default `Lazy<T>` initialization is thread-safe. Immutable published state avoids later synchronization here. The static instance survives for its loading context's lifetime and is intentionally not disposable.

<a id="factory-method"></a>
### Factory Method

**Simplest Definition:** Factory Method lets subclasses override an object-creation step used by a base-class workflow.

**How to Explain in an Interview:** In Factory Method, the creator defines a workflow and calls an overridable creation method for a product. A subclass chooses the concrete product while reusing the workflow. That is different from a static helper with a switch, which is a simple factory. I use it when an existing inheritance-based workflow needs a controlled construction extension point. The trade-off is coupling to inheritance and potentially many creator subclasses. When I only need interchangeable behavior without a base workflow, composition through an injected factory or strategy can be simpler.

**Real-World Analogy or Example:** A delivery company standardizes dispatch steps, while each branch chooses the vehicle by overriding the vehicle-creation step.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(new HtmlReportJob().Run("Quarterly totals"));

public interface IDocument { string Render(string content); }
public sealed class HtmlDocument : IDocument
{
    public string Render(string content) =>
        $"<p>{System.Net.WebUtility.HtmlEncode(content)}</p>";
}
public abstract class ReportJob
{
    protected abstract IDocument CreateDocument();
    public string Run(string content)
    {
        IDocument document = CreateDocument();
        return document.Render(content);
    }
}
public sealed class HtmlReportJob : ReportJob
{
    protected override IDocument CreateDocument() => new HtmlDocument();
}
```

The base workflow actually calls the overridden creation hook. HTML output encodes input. Product ownership would need explicit handling if a document held disposable resources.

<a id="abstract-factory"></a>
### Abstract Factory

**Simplest Definition:** Abstract Factory creates families of related products without exposing their concrete classes to clients.

**How to Explain in an Interview:** I use Abstract Factory when several products must vary together as a consistent family. A themed interface may need matching buttons and checkboxes, or an infrastructure provider may supply related connection and command adapters. The client depends on the family-producing interface and the individual product contracts. Unlike Factory Method, the emphasis is related products rather than one overridable creation step. The trade-off is that adding another family is straightforward, but adding a new product kind requires updating every factory. Compatibility still needs meaningful contracts and tests.

**Real-World Analogy or Example:** A furniture collection supplies a matching chair and table instead of selecting each from unrelated styles.

**Implementation Details:**

```csharp
using System;

foreach (IUiFactory factory in new IUiFactory[] { new LightUi(), new DarkUi() })
    Console.WriteLine($"{factory.Button().Draw()} + {factory.Checkbox().Draw()}");

public interface IButton { string Draw(); }
public interface ICheckbox { string Draw(); }
public interface IUiFactory
{
    IButton Button();
    ICheckbox Checkbox();
}
public sealed record Button(string Theme) : IButton
{
    public string Draw() => $"{Theme} button";
}
public sealed record Checkbox(string Theme) : ICheckbox
{
    public string Draw() => $"{Theme} checkbox";
}
public sealed class LightUi : IUiFactory
{
    public IButton Button() => new Button("Light");
    public ICheckbox Checkbox() => new Checkbox("Light");
}
public sealed class DarkUi : IUiFactory
{
    public IButton Button() => new Button("Dark");
    public ICheckbox Checkbox() => new Checkbox("Dark");
}
```

Each factory produces both matching products. A factory groups compatibility decisions; the language does not automatically prevent a caller from mixing products from different factories.

<a id="builder"></a>
### Builder

**Simplest Definition:** Builder assembles a complex object through explicit steps before producing a completed result.

**How to Explain in an Interview:** A builder is useful when construction has several optional choices or needs validation across steps. It keeps a constructor from becoming a long list of ambiguous arguments and can separate mutable setup from an immutable result. Fluent method chaining is a convenient style, but chaining alone does not establish a meaningful builder. The trade-off is another mutable object and decisions about reuse, defaults, and validation timing. I make Build enforce final invariants, avoid sharing builders between threads, and ensure later builder changes cannot unexpectedly mutate previously built results.

**Real-World Analogy or Example:** A meal order is assembled with choices and checked for completeness before the kitchen receives the final ticket.

**Implementation Details:**

```csharp
using System;

var request = new RequestBuilder()
    .To(new Uri("https://example.com/orders"))
    .WithTimeout(TimeSpan.FromSeconds(5))
    .Build();
Console.WriteLine(request);

public sealed record RequestSpec(Uri Address, TimeSpan Timeout);
public sealed class RequestBuilder
{
    private Uri? _address;
    private TimeSpan _timeout = TimeSpan.FromSeconds(30);
    public RequestBuilder To(Uri address) { _address = address; return this; }
    public RequestBuilder WithTimeout(TimeSpan timeout)
    {
        _timeout = timeout;
        return this;
    }
    public RequestSpec Build()
    {
        if (_address is null || !_address.IsAbsoluteUri)
            throw new InvalidOperationException("An absolute address is required.");
        if (_timeout <= TimeSpan.Zero) throw new InvalidOperationException("Invalid timeout.");
        return new RequestSpec(_address, _timeout);
    }
}
```

No HTTP call occurs. The built record receives immutable values rather than the builder's mutable collections. A real request builder should constrain schemes and other domain rules.

<a id="prototype"></a>
### Prototype

**Simplest Definition:** Prototype creates a new object by copying an existing object that serves as a template.

**How to Explain in an Interview:** I use Prototype when an existing configured object is the natural starting point for another instance. The key design question is what copying means: immutable values can be shared, while mutable nested objects may need independent copies. A record with expression and MemberwiseClone both copy references shallowly unless I add deeper copying logic. The trade-off is convenient duplication versus hidden aliasing and expensive object-graph copying. I prefer an explicit typed copy method over an ambiguous cloning contract and document which members are shared or duplicated.

**Real-World Analogy or Example:** Duplicating a project template should create a separate task list, not link both projects to the same editable checklist.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var template = new Campaign("Welcome", new[] { "new-user" });
Campaign copy = template.Copy();
copy.Tags.Add("vip");
Console.WriteLine($"{template.Tags.Count}, {copy.Tags.Count}"); // 1, 2

public sealed class Campaign(string title, IEnumerable<string> tags)
{
    public string Title { get; } = title;
    public List<string> Tags { get; } = new(tags);
    public Campaign Copy() => new(Title, Tags);
}
```

The list container is copied; string elements are safely shared because strings are immutable. If elements were mutable objects, their intended copy depth would need explicit handling.

<a id="structural-patterns"></a>
## 11.4 Structural Patterns

**Simplest Definition:** Structural patterns arrange objects and interfaces so existing capabilities can be adapted, combined, or accessed through useful boundaries.

**How to Explain in an Interview:** Structural patterns focus on how objects fit together rather than how they are created. An adapter translates a contract, a decorator adds behavior behind the same contract, and a facade exposes a simpler entry point to several operations. A proxy controls access, while a composite treats leaves and groups uniformly. They are useful when composition avoids invasive changes to existing implementations. The trade-off is extra layers and potentially hidden costs, so I name the intent clearly and trace ownership, errors, and execution through each wrapper.

**Real-World Analogy or Example:** Connectors, protective covers, and control panels organize existing equipment in different ways without rebuilding the equipment.

**Implementation Details:** A wrapper that preserves the service contract and adds formatting demonstrates composition, not inheritance.

```csharp
using System;

IText text = new BracketedText(new PlainText("Ready"));
Console.WriteLine(text.Read());

public interface IText { string Read(); }
public sealed class PlainText(string value) : IText
{
    public string Read() => value;
}
public sealed class BracketedText(IText inner) : IText
{
    public string Read() => $"[{inner.Read()}]";
}
```

The outer object forwards to the inner one and changes the result. Wrapper chains add call depth; avoid layers that have no identifiable responsibility.

| Pattern | Primary intent | Client-facing contract |
|---|---|---|
| Adapter | Translate incompatible APIs | Target contract |
| Decorator | Add responsibilities | Same abstraction |
| Facade | Simplify subsystem usage | Convenient higher-level API |
| Proxy | Control access or defer work | Same abstraction |
| Composite | Treat groups like leaves | Shared component abstraction |

<a id="adapter"></a>
### Adapter

**Simplest Definition:** Adapter translates an existing object's API into the contract a client expects.

**How to Explain in an Interview:** An adapter lets a client use an incompatible dependency without spreading translation logic throughout the application. I commonly use it at third-party API and legacy boundaries, where names, units, data shapes, or error semantics differ. The client sees its own stable contract while the adapter maps calls and results. The trade-off is ongoing translation responsibility, especially when the external API evolves. I test unit conversions and failure mapping explicitly, because matching method signatures is not enough if the two systems mean different things by the same value.

**Real-World Analogy or Example:** A travel plug adapter connects different socket shapes without pretending that voltage conversion happens automatically.

**Implementation Details:**

```csharp
using System;

ITemperature temperature = new FahrenheitAdapter(new LegacySensor());
Console.WriteLine($"{temperature.Celsius():F1} C"); // 20.0 C

public interface ITemperature { double Celsius(); }
public sealed class LegacySensor
{
    public double ReadFahrenheit() => 68;
}
public sealed class FahrenheitAdapter(LegacySensor sensor) : ITemperature
{
    public double Celsius() => (sensor.ReadFahrenheit() - 32) * 5.0 / 9.0;
}
```

The adapter changes both API shape and units. Real sensors need a contract for unavailable, out-of-range, or stale readings; silently turning failures into zero would mislead clients.

<a id="decorator"></a>
### Decorator

**Simplest Definition:** Decorator wraps an object behind the same abstraction and adds behavior before or after delegation.

**How to Explain in an Interview:** A decorator adds a responsibility without modifying the wrapped implementation or forcing subclasses for every feature combination. Logging, validation, compression, and metrics are common examples. The decorator implements the same contract, delegates the core operation, and contributes its own behavior. The trade-off is that ordering matters and errors or resource ownership can become harder to follow through a chain. I choose explicit composition order, preserve the original behavioral contract, and ensure that decorators do not accidentally execute an operation twice or dispose dependencies they merely borrow.

**Real-World Analogy or Example:** Gift wrapping adds presentation around an existing package while leaving the underlying delivery item intact.

**Implementation Details:**

```csharp
using System;

IMessageSender sender = new LoggingSender(new ConsoleSender());
sender.Send("Order accepted");

public interface IMessageSender { void Send(string message); }
public sealed class ConsoleSender : IMessageSender
{
    public void Send(string message) => Console.WriteLine($"Deliver: {message}");
}
public sealed class LoggingSender(IMessageSender inner) : IMessageSender
{
    public void Send(string message)
    {
        Console.WriteLine("Send starting");
        inner.Send(message);
        Console.WriteLine("Send succeeded");
    }
}
```

Success is logged only after successful delegation. A production logger should avoid sensitive payloads and define logging-failure behavior. Retrying decorators require idempotency analysis.

<a id="facade"></a>
### Facade

**Simplest Definition:** Facade provides a simpler, task-oriented interface over several subsystem operations.

**How to Explain in an Interview:** I introduce a facade when callers repeatedly coordinate the same subsystem steps and should not depend on every low-level API. A checkout facade might reserve stock and initiate payment through one meaningful operation. It simplifies common use without necessarily hiding every advanced subsystem capability. The trade-off is that a facade can grow into an oversized service or suggest guarantees it does not actually provide. I keep its use case focused and make failure, transaction, and compensation behavior explicit rather than implying several remote calls become atomic just because one method wraps them.

**Real-World Analogy or Example:** A hotel concierge coordinates room and taxi arrangements through one request, but cannot make independent vendors share one transaction.

**Implementation Details:**

```csharp
using System;

var booking = new BookingFacade(new RoomInventory(), new ConfirmationWriter());
Console.WriteLine(booking.Book());

public sealed class RoomInventory
{
    private int _available = 1;
    public bool TryReserve()
    {
        if (_available == 0) return false;
        _available--;
        return true;
    }
}
public sealed class ConfirmationWriter
{
    public string Create() => $"Booking {Guid.NewGuid():N}";
}
public sealed class BookingFacade(RoomInventory rooms, ConfirmationWriter confirmations)
{
    public string Book() => rooms.TryReserve()
        ? confirmations.Create()
        : "No rooms available";
}
```

This toy subsystem is single-threaded. A real booking flow needs concurrency control and compensation if confirmation fails after reservation; the facade alone provides neither.

<a id="proxy"></a>
### Proxy

**Simplest Definition:** Proxy stands in for another object and controls when or whether the underlying operation is reached.

**How to Explain in an Interview:** A proxy preserves the service interface while controlling access, lazy creation, remote communication, or another boundary around the real service. Its intent differs from a decorator: the main goal is access mediation rather than adding an independent responsibility, although implementations can look similar. I use a lazy proxy when construction is expensive and may never be needed. The trade-off is hidden latency and failure at first use. I document those effects and do not assume that thread-safe initialization makes the real service's later operations thread-safe.

**Real-World Analogy or Example:** A receptionist represents a specialist and decides when a request actually reaches that specialist.

**Implementation Details:**

```csharp
using System;

IReport report = new LazyReportProxy();
Console.WriteLine("Proxy created");
Console.WriteLine(report.Read());
Console.WriteLine(report.Read());

public interface IReport { string Read(); }
public sealed class ExpensiveReport : IReport
{
    public ExpensiveReport() => Console.WriteLine("Loading report once");
    public string Read() => "Annual report";
}
public sealed class LazyReportProxy : IReport
{
    private readonly Lazy<IReport> _inner = new(() => new ExpensiveReport());
    public string Read() => _inner.Value.Read();
}
```

Initialization is deferred until the first `Read`. Default `Lazy<T>` caches initialization exceptions; this proxy is not a retry policy. A disposable underlying service would require explicit ownership forwarding.

<a id="composite"></a>
### Composite

**Simplest Definition:** Composite represents leaves and groups through the same abstraction so clients can process a tree uniformly.

**How to Explain in an Interview:** Composite is useful for naturally recursive structures such as menus, document sections, or organization trees. A leaf performs an operation directly, while a composite delegates the same operation to its children and combines their results. The client does not need a separate traversal branch for every group type. The trade-off is enforcing tree invariants and deciding which operations genuinely apply to both leaves and groups. I avoid forcing meaningless child-management methods onto leaves, prevent cycles where necessary, and consider recursion depth for untrusted or very large structures.

**Real-World Analogy or Example:** A shopping basket contains individual products and gift bundles, and both contribute to the total through the same price contract.

**Implementation Details:**

```csharp
using System;

ICost basket = new Bundle(
    new Item(10m),
    new Bundle(new Item(5m), new Item(3m)));
Console.WriteLine(basket.Total()); // 18

public interface ICost { decimal Total(); }
public sealed record Item(decimal Price) : ICost
{
    public decimal Total() => Price;
}
public sealed class Bundle(params ICost[] children) : ICost
{
    private readonly ICost[] _children = (ICost[])children.Clone();
    public decimal Total()
    {
        decimal total = 0m;
        foreach (ICost child in _children) total += child.Total();
        return total;
    }
}
```

The constructor copies the array to prevent caller replacement of children. Nested child objects are still shared. Arbitrary external implementations can introduce cycles or invalid prices, so production trees need validation and depth limits.

<a id="behavioral-patterns"></a>
## 11.5 Behavioral Patterns

**Simplest Definition:** Behavioral patterns organize how objects choose algorithms, communicate, sequence work, and react to changing state.

**How to Explain in an Interview:** Behavioral patterns make collaboration rules explicit. Strategy chooses an algorithm, Observer announces changes, Command represents an action, and Mediator coordinates participants. State changes behavior with lifecycle state, while Chain of Responsibility routes a request through handlers. I choose among them by asking who owns the decision and how control moves between participants. The trade-off is indirection and sometimes hidden ordering or error behavior. I draw a short interaction flow and test observable outcomes so the design remains understandable instead of becoming a collection of impressive pattern names.

**Real-World Analogy or Example:** A service desk needs different rules for choosing a specialist, notifying subscribers, and escalating an unresolved request.

**Implementation Details:** A small operation queue demonstrates explicit action objects, a collaboration style expanded in Command below.

```csharp
using System;
using System.Collections.Generic;

var queue = new Queue<IOperation>();
queue.Enqueue(new PrintOperation("Validate"));
queue.Enqueue(new PrintOperation("Complete"));
while (queue.TryDequeue(out IOperation? operation))
    operation.Execute();

public interface IOperation { void Execute(); }
public sealed class PrintOperation(string message) : IOperation
{
    public void Execute() => Console.WriteLine(message);
}
```

The queue determines order, while each object owns its action. This in-memory queue is not durable and provides no retry or exactly-once guarantee.

<a id="strategy"></a>
### Strategy

**Simplest Definition:** Strategy encapsulates interchangeable algorithms behind a shared contract.

**How to Explain in an Interview:** Strategy is useful when an operation varies independently from the object that uses it. I can supply a pricing or routing algorithm through a common interface, avoiding conditionals spread through the workflow. The caller or composition root chooses the strategy, while the context simply delegates. The trade-off is more small types or delegates and a requirement that every strategy honor the same semantic contract. I distinguish it from State: strategies are usually chosen as alternatives by a client, while state transitions are driven by an object's lifecycle.

**Real-World Analogy or Example:** A navigation app keeps the same destination workflow while choosing walking or driving route calculations.

**Implementation Details:**

```csharp
using System;

var regular = new PriceCalculator(new FullPrice());
var sale = new PriceCalculator(new SalePrice());
Console.WriteLine($"{regular.Total(100m)}, {sale.Total(100m)}");

public interface IPricing { decimal Apply(decimal subtotal); }
public sealed class FullPrice : IPricing
{
    public decimal Apply(decimal subtotal) => subtotal;
}
public sealed class SalePrice : IPricing
{
    public decimal Apply(decimal subtotal) => subtotal * 0.8m;
}
public sealed class PriceCalculator(IPricing pricing)
{
    public decimal Total(decimal subtotal)
    {
        if (subtotal < 0m) throw new ArgumentOutOfRangeException(nameof(subtotal));
        return pricing.Apply(subtotal);
    }
}
```

Both strategies receive a nonnegative amount and return the final amount. Define rounding and currency contracts before exchanging real pricing implementations.

<a id="observer"></a>
### Observer

**Simplest Definition:** Observer lets a publisher notify subscribed listeners when something changes.

**How to Explain in an Interview:** Observer decouples the object announcing an event from the objects interested in reacting to it. In C#, events are a familiar implementation, useful for UI notifications and in-process domain reactions. The publisher does not need concrete knowledge of each subscriber. The trade-off is less visible control flow, subscriber lifetime management, and unclear error handling unless explicitly designed. Ordinary event handlers run synchronously, and a throwing handler can interrupt later handlers. I unsubscribe long-lived publishers from short-lived subscribers and avoid confusing local events with durable distributed messaging.

**Real-World Analogy or Example:** A station announces a platform change to everyone who has chosen to listen, without calling each passenger by name.

**Implementation Details:**

```csharp
using System;

var inventory = new Inventory();
EventHandler<StockChanged> listener =
    (_, change) => Console.WriteLine($"Stock: {change.Quantity}");
inventory.Changed += listener;
try { inventory.SetQuantity(5); }
finally { inventory.Changed -= listener; }

public sealed class StockChanged(int quantity) : EventArgs
{
    public int Quantity { get; } = quantity;
}
public sealed class Inventory
{
    public int Quantity { get; private set; }
    public event EventHandler<StockChanged>? Changed;
    public void SetQuantity(int quantity)
    {
        if (quantity < 0) throw new ArgumentOutOfRangeException(nameof(quantity));
        if (quantity == Quantity) return;
        Quantity = quantity;
        Changed?.Invoke(this, new StockChanged(quantity));
    }
}
```

State changes before notification, and repeated identical values do not raise events. Handlers execute on the calling thread; a throwing handler does not roll back the quantity. Avoid `async void` handlers when completion and failures must be coordinated.

<a id="command"></a>
### Command

**Simplest Definition:** Command packages a request and its required data into an object that can be invoked later.

**How to Explain in an Interview:** Command separates the decision to request an action from the code that performs it. This is useful for queues, menu actions, auditing, and undo workflows. The command carries parameters and calls a receiver when executed. The trade-off is additional objects and careful semantics around repeated execution and failures. Undo is not automatic: I must explicitly record enough state or define a compensating action. For durable or remote commands, I also design serialization, authorization, idempotency, and retry behavior rather than assuming an in-memory object provides delivery guarantees.

**Real-World Analogy or Example:** A restaurant order ticket records what to cook and can be queued before the chef acts on it.

**Implementation Details:**

```csharp
using System;
using System.Text;

var text = new StringBuilder("Hello");
var command = new AppendCommand(text, " world");
command.Execute();
Console.WriteLine(text);
command.Undo();
Console.WriteLine(text);

public sealed class AppendCommand(StringBuilder target, string suffix)
{
    private int? _previousLength;
    public void Execute()
    {
        if (_previousLength is not null) throw new InvalidOperationException("Already executed.");
        _previousLength = target.Length;
        target.Append(suffix);
    }
    public void Undo()
    {
        if (_previousLength is not int length) throw new InvalidOperationException("Not executed.");
        target.Length = length;
        _previousLength = null;
    }
}
```

Undo assumes exclusive access and reverse execution order with no intervening edits. This is a bounded local demonstration, not a safe collaborative-editor history or distributed compensation mechanism.

<a id="mediator"></a>
### Mediator

**Simplest Definition:** Mediator centralizes collaboration rules so participants communicate through a coordinator instead of directly depending on one another.

**How to Explain in an Interview:** I use a mediator when many participants would otherwise know too much about each other's interactions. A dialog coordinator can react to a button and update a label without making those controls depend on one another. The mediator owns the collaboration rule, while participants expose small actions or notifications. The trade-off is that the mediator itself can become an oversized hub, so I keep it focused on one workflow. A request-dispatch library may implement mediation, but installing a library is not what makes the pattern present.

**Real-World Analogy or Example:** Air traffic control coordinates aircraft movements instead of every pilot negotiating every route directly with every other pilot.

**Implementation Details:**

```csharp
using System;

var button = new Button();
var label = new StatusLabel();
using var dialog = new DialogMediator(button, label);
button.Click();
Console.WriteLine(label.Text);

public sealed class Button
{
    public event Action? Clicked;
    public void Click() => Clicked?.Invoke();
}
public sealed class StatusLabel { public string Text { get; set; } = "Idle"; }
public sealed class DialogMediator : IDisposable
{
    private readonly Button _button;
    private readonly Action _onClicked;
    public DialogMediator(Button button, StatusLabel label)
    {
        _button = button;
        _onClicked = () => label.Text = "Submitted";
        _button.Clicked += _onClicked;
    }
    public void Dispose() => _button.Clicked -= _onClicked;
}
```

The button never references the label; the mediator defines their collaboration and unsubscribes when disposed. The caller owns the controls; disposing this mediator does not dispose them. Dispatch here is synchronous and single-threaded.

<a id="state"></a>
### State

**Simplest Definition:** State delegates behavior to an object representing the current lifecycle state and allows explicit transitions.

**How to Explain in an Interview:** State is useful when an object's permitted behavior changes as it moves through a lifecycle. Instead of repeating a large status switch in every method, I put state-specific behavior behind a contract and let transitions replace the current state. The trade-off is more types and the need to keep transition rules visible. I use it when behavior really differs by state, not just to wrap an enum. Unlike Strategy, state selection usually follows internal lifecycle events rather than an external choice of interchangeable algorithms.

**Real-World Analogy or Example:** A turnstile reacts differently to a push when locked and unlocked, and each action can change its state.

**Implementation Details:**

```csharp
using System;

var turnstile = new Turnstile();
turnstile.Push(); // Blocked
turnstile.Coin();
turnstile.Push(); // Pass; locks again
turnstile.Push(); // Blocked

public interface IGateState
{
    void Coin(Turnstile gate);
    void Push(Turnstile gate);
}
public sealed class Turnstile
{
    private IGateState _state = new Locked();
    internal void Transition(IGateState state) => _state = state;
    public void Coin() => _state.Coin(this);
    public void Push() => _state.Push(this);
}
public sealed class Locked : IGateState
{
    public void Coin(Turnstile gate) => gate.Transition(new Unlocked());
    public void Push(Turnstile gate) => Console.WriteLine("Blocked");
}
public sealed class Unlocked : IGateState
{
    public void Coin(Turnstile gate) => Console.WriteLine("Coin returned");
    public void Push(Turnstile gate)
    {
        Console.WriteLine("Pass");
        gate.Transition(new Locked());
    }
}
```

Transitions actually change future behavior. This model is single-threaded; hardware integration or concurrent requests need atomic state-transition handling and explicit failure rules.

```mermaid
stateDiagram-v2
    [*] --> Locked
    Locked --> Unlocked: Coin
    Locked --> Locked: Push blocked
    Unlocked --> Locked: Push passes
    Unlocked --> Unlocked: Coin returned
```

<a id="chain-of-responsibility"></a>
### Chain of Responsibility

**Simplest Definition:** Chain of Responsibility passes a request along ordered handlers until one handles it or the chain ends.

**How to Explain in an Interview:** I use a chain when several handlers might handle a request and the sender should not choose a concrete receiver. Each handler decides whether to handle the request or forward it. Support escalation is a natural example, and middleware uses a related continuation style that may run several stages. The trade-off is that ordering determines behavior and an unhandled request can disappear unless the end condition is explicit. I define short-circuit rules, build an acyclic chain, and test which handler acts as well as which handlers must not run.

**Real-World Analogy or Example:** A small expense is approved by a team lead, while a larger one is escalated to a manager.

**Implementation Details:**

```csharp
using System;

var chain = new ApprovalHandler(100m,
    new ApprovalHandler(1_000m, null));
Console.WriteLine(chain.Approve(500m)); // Approved up to 1000
Console.WriteLine(chain.Approve(2_000m)); // Unhandled

public sealed class ApprovalHandler(decimal limit, ApprovalHandler? next)
{
    public string Approve(decimal amount)
    {
        if (amount < 0m) throw new ArgumentOutOfRangeException(nameof(amount));
        if (amount <= limit) return $"Approved up to {limit}";
        return next?.Approve(amount) ?? "Unhandled";
    }
}
```

The first capable handler short-circuits the chain. The fallback is explicit; a real approval system must return a structured decision and enforce authorization, not use a string as proof of approval.
