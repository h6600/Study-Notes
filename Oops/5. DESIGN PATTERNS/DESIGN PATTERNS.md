Notes are prepared by Harshal Dhake

<pre>
<a href="#design-patterns">5. DESIGN PATTERNS</a>
│   │
│   ├── <a href="#creational-patterns">5.1 Creational Patterns</a>
│   │   ├── <a href="#singleton">Singleton</a>
│   │   ├── <a href="#factory-method">Factory Method</a>
│   │   ├── <a href="#abstract-factory">Abstract Factory</a>
│   │   ├── <a href="#builder">Builder</a>
│   │   └── <a href="#prototype">Prototype</a>
│   │
│   ├── <a href="#structural-patterns">5.2 Structural Patterns</a>
│   │   ├── <a href="#adapter">Adapter</a>
│   │   ├── <a href="#decorator">Decorator</a>
│   │   ├── <a href="#facade">Facade</a>
│   │   ├── <a href="#proxy">Proxy</a>
│   │   ├── <a href="#composite">Composite</a>
│   │   ├── <a href="#bridge">Bridge</a>
│   │   └── <a href="#flyweight">Flyweight</a>
│   │
│   └── <a href="#behavioral-patterns">5.3 Behavioral Patterns</a>
│       ├── <a href="#strategy">Strategy</a>
│       ├── <a href="#observer">Observer</a>
│       ├── <a href="#command">Command</a>
│       ├── <a href="#state">State</a>
│       ├── <a href="#template-method">Template Method</a>
│       ├── <a href="#iterator">Iterator</a>
│       ├── <a href="#mediator">Mediator</a>
│       └── <a href="#chain-of-responsibility">Chain of Responsibility</a>
│
</pre>

Snippet setup: Independent, teaching-sized examples use C# 12 or later, .NET 8 or later, and nullable reference types. Compile each `csharp` block separately as a library, or add a console entry point calling its public API. Blocks reuse names and must not be pasted together. Each block includes its nonimplicit imports and all supporting types; only the BCL is used. Validation, observability, concurrency, and persistence are intentionally limited as noted. Patterns are vocabulary for trade-offs, not a checklist to implement.

<a id="design-patterns"></a>
# 5. DESIGN PATTERNS

**Simplest Definition:** Design patterns are named, reusable ways to organize objects around recurring design problems.

**How to Explain in an Interview:** “A design pattern describes a collaboration and its trade-offs rather than a library or a piece of code to copy. I first explain the problem, such as changing an algorithm without rewriting its caller, and then choose a pattern like Strategy if it fits. Creational patterns manage construction, structural patterns organize object relationships, and behavioral patterns coordinate actions. Patterns can make change easier, but unnecessary layers make simple code harder to follow. I would justify a pattern with a concrete requirement and an alternative.”

**Real-World Analogy or Example:** A restaurant can change its delivery pricing rule without redesigning order taking; naming the collaboration helps the team discuss that change.

**Implementation Details:**

```csharp
using System;

public interface IDeliveryCost { decimal For(decimal distance); }
public sealed class LocalCost : IDeliveryCost
{
    public decimal For(decimal distance) => 2m + distance;
}
public sealed class DeliveryQuote(IDeliveryCost cost)
{
    public decimal Quote(decimal distance)
    {
        if (distance < 0) throw new ArgumentOutOfRangeException(nameof(distance));
        return cost.For(distance);
    }
}
public static class Example
{
    public static decimal Run() => new DeliveryQuote(new LocalCost()).Quote(5);
}
```

This is a small Strategy collaboration: the context delegates one varying algorithm. The interface does not define units or ensure thread safety; those belong in its contract. A fixed, tiny rule could be simpler as a method without a pattern.

| Family | What varies? | Typical question |
|---|---|---|
| Creational | Construction and object choice | Who creates the object? |
| Structural | Wrapping, connections, and sharing | How are objects assembled? |
| Behavioral | Algorithms, messages, and transitions | Who performs or coordinates work? |

---

<a id="creational-patterns"></a>
## 5.1 Creational Patterns

**Simplest Definition:** Creational patterns separate using objects from decisions about constructing, configuring, or copying them.

**How to Explain in an Interview:** “Creational patterns help when object creation has meaningful variation or invariants. Factory Method lets subclasses choose a product, Abstract Factory creates compatible product families, Builder assembles a complex result, Prototype copies configured objects, and Singleton restricts instance creation. I would not use them merely to hide every constructor. A constructor is usually best for a simple valid object. The trade-off is additional types and lifecycle decisions, so I select the pattern based on what specifically changes in construction.”

**Real-World Analogy or Example:** A print shop turns a configured job into an immutable print order; the customer uses the finished order without knowing its assembly steps.

**Implementation Details:**

```csharp
using System;

public sealed class PrintJob
{
    public string Document { get; }
    public int Copies { get; }
    private PrintJob(string document, int copies) =>
        (Document, Copies) = (document, copies);

    public static PrintJob Create(string document, int copies)
    {
        if (string.IsNullOrWhiteSpace(document) || copies <= 0)
            throw new ArgumentException("Document and positive copies required.");
        return new PrintJob(document, copies);
    }
}
```

This named creation function centralizes an invariant; it is **not** the GoF Factory Method pattern because there is no creator hierarchy or overridden creation operation. Naming this distinction avoids conflating any method returning an object with a specific pattern. A new job allocates one object and retains the document string.

| Need | Prefer |
|---|---|
| Subclass chooses one product used by a workflow | Factory Method |
| Compatible group of different products | Abstract Factory |
| Many controlled assembly steps | Builder |
| Copy existing configured state | Prototype |
| One shared instance per type-loading context | Singleton, only with justified global lifetime |

<a id="singleton"></a>
### Singleton

**Simplest Definition:** Singleton restricts creation to one shared instance within a defined scope and provides access to it.

**How to Explain in an Interview:** “A Singleton combines controlled creation with shared access. In C#, a static field or Lazy of T can safely initialize one instance, but safe initialization does not make its mutable state thread-safe. I would distinguish this from a container singleton, which is one instance per container and may be exposed only through injection. Global access can hide dependencies and make tests interfere, so I prefer explicit injection where possible. If a singleton is justified, I define its synchronization, resource ownership, and exact lifetime scope.”

**Real-World Analogy or Example:** One building has one shared ticket dispenser, but simultaneous users still require a safe mechanism for assigning different ticket numbers.

**Implementation Details:**

```csharp
using System;
using System.Threading;

public sealed class TicketSequence
{
    private static readonly Lazy<TicketSequence> Shared =
        new(() => new TicketSequence(), LazyThreadSafetyMode.ExecutionAndPublication);
    private long _last;
    private TicketSequence() { }
    public static TicketSequence Instance => Shared.Value;
    public long Next() => Interlocked.Increment(ref _last);
}
```

`Lazy<T>` protects initialization; `Interlocked` independently protects counter mutation. This is not a durable or distributed sequence, may wrap after `long.MaxValue`, and resets on process restart. Separate loaded copies of the type can each have an instance. Factory exceptions are cached by this lazy mode, and long-lived singletons retain referenced objects.

<a id="factory-method"></a>
### Factory Method

**Simplest Definition:** Factory Method lets a creator's subclasses decide which concrete product a shared workflow creates and uses.

**How to Explain in an Interview:** “In Factory Method, the base creator owns a workflow but delegates a product-creation step to an overridable method. A concrete creator returns the appropriate implementation, so the workflow does not name that product. For example, a report publisher can ask subclasses for a formatter and then run the same publication algorithm. A static switch that returns products is a simple factory, not this pattern. The benefit is extensible creation within a workflow; the trade-off is an inheritance hierarchy that may be heavier than injecting a factory delegate.”

**Real-World Analogy or Example:** A bakery's standard daily routine requests dough from a specialized preparation step; each bakery subclass chooses its own dough while reusing the baking workflow.

**Implementation Details:**

```csharp
using System;

public interface IFormatter { string Format(string title); }
public sealed class PlainFormatter : IFormatter
{
    public string Format(string title) => $"Report: {title}";
}
public abstract class ReportPublisher
{
    protected abstract IFormatter CreateFormatter();
    public void Publish(string title)
    {
        IFormatter formatter = CreateFormatter();
        Console.WriteLine(formatter.Format(title));
    }
}
public sealed class PlainPublisher : ReportPublisher
{
    protected override IFormatter CreateFormatter() => new PlainFormatter();
}
```

`CreateFormatter` is the Factory Method, and `Publish` is the workflow that uses it. Each call creates a formatter here; the contract should say whether products are fresh, shared, or disposable. Do not call overridable creation methods from base constructors, where subclass state may not yet be initialized.

```mermaid
classDiagram
    class ReportPublisher {
        <<abstract>>
        +Publish(string title) void
        #CreateFormatter() IFormatter
    }
    class PlainPublisher
    class IFormatter {
        <<interface>>
        +Format(string title) string
    }
    class PlainFormatter
    ReportPublisher <|-- PlainPublisher
    IFormatter <|.. PlainFormatter
    ReportPublisher --> IFormatter : uses product
    PlainPublisher ..> PlainFormatter : creates
```

<a id="abstract-factory"></a>
### Abstract Factory

**Simplest Definition:** Abstract Factory creates families of related products without making clients depend on their concrete classes.

**How to Explain in an Interview:** “Abstract Factory is useful when products must vary together as a compatible family. A themed interface needs a button and a checkbox from the same theme, not just an arbitrary object selected independently. The client receives one factory and asks it for both product abstractions. Switching the factory changes the family without rewriting the client. The trade-off is that adding a new family is straightforward, but adding a new product kind requires changing the factory interface and every family implementation.”

**Real-World Analogy or Example:** Ordering a matching furniture collection gives you a chair and table designed to work together, rather than separately choosing pieces from incompatible ranges.

**Implementation Details:**

```csharp
public interface IButton { string Render(); }
public interface ICheckbox { string Render(); }
public interface IThemeFactory
{
    IButton CreateButton();
    ICheckbox CreateCheckbox();
}
public sealed class DarkButton : IButton { public string Render() => "[dark OK]"; }
public sealed class DarkCheckbox : ICheckbox { public string Render() => "[dark X]"; }
public sealed class LightButton : IButton { public string Render() => "[light OK]"; }
public sealed class LightCheckbox : ICheckbox { public string Render() => "[light X]"; }
public sealed class DarkFactory : IThemeFactory
{
    public IButton CreateButton() => new DarkButton();
    public ICheckbox CreateCheckbox() => new DarkCheckbox();
}
public sealed class LightFactory : IThemeFactory
{
    public IButton CreateButton() => new LightButton();
    public ICheckbox CreateCheckbox() => new LightCheckbox();
}
public sealed class SettingsPanel(IThemeFactory factory)
{
    public string Render() => factory.CreateButton().Render() + factory.CreateCheckbox().Render();
}
```

The two product types and two coordinated families are the defining feature. The interface alone cannot prevent callers from mixing separately obtained products; construction discipline or stronger types must enforce that if necessary. Rendering currently creates fresh products each time, so real UI lifecycle and disposal need explicit handling.

<a id="builder"></a>
### Builder

**Simplest Definition:** Builder constructs a result through controlled steps, separating assembly from the finished object's representation.

**How to Explain in an Interview:** “Builder helps when an object has several optional settings or assembly steps and should only be published after validation. The caller expresses intent through named operations, and Build produces a valid finished result. A director can reuse a sequence of steps, but is optional; a fluent API alone is not enough if it merely mutates an already exposed object. The trade-off is a second type and decisions about reuse. For a small object with two required values, a constructor or record is usually clearer.”

**Real-World Analogy or Example:** A sandwich order accumulates bread and fillings, then the kitchen produces a finished sandwich that does not change when the order pad is reused.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

public sealed class Sandwich
{
    public string Bread { get; }
    public IReadOnlyList<string> Fillings { get; }
    public Sandwich(string bread, IEnumerable<string> fillings)
    {
        if (string.IsNullOrWhiteSpace(bread))
            throw new ArgumentException("Bread required.", nameof(bread));
        Bread = bread;
        Fillings = new List<string>(fillings).AsReadOnly();
    }
}
public sealed class SandwichBuilder
{
    private string? _bread;
    private readonly List<string> _fillings = new();
    public SandwichBuilder On(string bread) { _bread = bread; return this; }
    public SandwichBuilder Add(string filling) { _fillings.Add(filling); return this; }
    public Sandwich Build() => new(
        _bread ?? throw new InvalidOperationException("Choose bread first."), _fillings);
}
```

The result copies fillings and exposes a read-only wrapper, so later builder mutations cannot change past results. Copying costs O(n) per build. The builder is mutable, reusable with accumulated settings, and not thread-safe; define reset behavior explicitly if a different reuse policy is needed.

<a id="prototype"></a>
### Prototype

**Simplest Definition:** Prototype creates new objects by copying an existing configured object instead of reconstructing it from scratch.

**How to Explain in an Interview:** “Prototype is useful when a configured object is a convenient template, such as a document style with many settings. The important interview question is what copying means: a shallow copy shares referenced objects, while a deep copy duplicates the mutable state that must be independent. I prefer an explicit typed copy method over an ambiguous cloning interface. The trade-off is maintaining copy semantics as fields are added, especially for cycles, identities, and external resources that cannot sensibly be duplicated.”

**Real-World Analogy or Example:** Duplicating a slide template should let you edit the new slide's bullet list without editing the original slide.

**Implementation Details:**

```csharp
using System.Collections.Generic;

public sealed class Slide
{
    public string Title { get; set; }
    public List<string> Bullets { get; }
    public Slide(string title, IEnumerable<string> bullets)
    {
        Title = title;
        Bullets = new List<string>(bullets);
    }
    public Slide Copy() => new(Title, Bullets);
}
public static class Example
{
    public static Slide CreateVariant()
    {
        var template = new Slide("Agenda", new[] { "Introduction" });
        Slide variant = template.Copy();
        variant.Bullets.Add("Demonstration");
        return variant;
    }
}
```

The list is copied, but immutable strings are safely shared. If bullets later become mutable objects, copying the list alone is shallow with respect to those objects. Copying is O(n) in bullets; unmanaged handles, database identities, and cyclic graphs require explicit policy rather than blind recursive cloning.

---

<a id="structural-patterns"></a>
## 5.2 Structural Patterns

**Simplest Definition:** Structural patterns organize objects into wrappers, hierarchies, and shared structures without unnecessarily changing their internals.

**How to Explain in an Interview:** “Structural patterns help when the problem is how objects fit together rather than which algorithm runs. Adapter translates an incompatible interface, Decorator adds behavior through the same interface, and Facade gives a simpler entry point to a subsystem. Proxy controls access, Composite treats groups like individual elements, Bridge separates independent dimensions, and Flyweight shares reusable state. Similar-looking wrappers can have different intent. The trade-off is extra indirection, so I explain what relationship each wrapper improves and whether that benefit justifies the layer.”

**Real-World Analogy or Example:** A plain text component can be wrapped with quotation formatting without changing the original component.

**Implementation Details:**

```csharp
public interface IText { string Read(); }
public sealed class Literal(string value) : IText
{
    public string Read() => value;
}
public sealed class Quoted(IText inner) : IText
{
    public string Read() => "\"" + inner.Read() + "\"";
}
public static class Example
{
    public static string Render() => new Quoted(new Literal("hello")).Read();
}
```

This structural example composes through a shared interface; it is a Decorator, not an Adapter, because no incompatible contract is translated. Every wrapper adds an object and call layer; deeply nested structures can complicate debugging and ownership.

| Pattern | Primary intent | Key distinction |
|---|---|---|
| Adapter | Translate a contract | Existing incompatibility |
| Decorator | Add responsibilities | Same contract, stackable behavior |
| Facade | Simplify a subsystem | New, coarser entry point |
| Proxy | Control access | Stand-in for the real subject |
| Composite | Part-whole tree | Leaf and group share operations |
| Bridge | Vary two dimensions | Separation designed up front |
| Flyweight | Share repeated state | Immutable intrinsic state |

<a id="adapter"></a>
### Adapter

**Simplest Definition:** Adapter translates an existing object's interface into the interface a client expects.

**How to Explain in an Interview:** “Adapter is useful when I need to reuse a component whose interface does not match my application. If a legacy thermometer returns Fahrenheit but my policy expects Celsius, the adapter translates both the method shape and the units. The client only sees the target contract. This differs from Bridge, which deliberately separates independent design dimensions, and from Decorator, which usually preserves an interface while adding behavior. The trade-off is maintaining translation logic, especially around precision, errors, and semantics rather than just renaming methods.”

**Real-World Analogy or Example:** A travel plug adapter connects different socket shapes, but a voltage converter is additionally needed if the electrical meaning differs; software adapters must consider both shape and semantics.

**Implementation Details:**

```csharp
public sealed class LegacyThermometer
{
    public double ReadFahrenheit() => 77.0;
}
public interface ITemperature
{
    double Celsius();
}
public sealed class CelsiusAdapter(LegacyThermometer legacy) : ITemperature
{
    public double Celsius() => (legacy.ReadFahrenheit() - 32.0) * 5.0 / 9.0;
}
public static class Greenhouse
{
    public static bool NeedsCooling(ITemperature temperature) =>
        temperature.Celsius() > 30;
}
```

Floating-point division must be used; `5 / 9` with integers would yield zero. Real sensors need policies for missing, stale, NaN, or infinite readings. An adapter cannot magically supply guarantees the wrapped component lacks, such as atomic reads or cancellation.

<a id="decorator"></a>
### Decorator

**Simplest Definition:** Decorator wraps an object behind the same contract to add behavior without changing that object's class.

**How to Explain in an Interview:** “Decorator lets me add responsibilities by composing wrappers around a core object. A text source can be trimmed and then uppercased, and callers still use the same text-source contract. This avoids a subclass for every feature combination. Order matters because decorating before or after another operation can change the result. The trade-off is more objects and potentially hidden behavior, so I keep wrapper responsibilities small and define exception and resource ownership rules, especially when decorating streams or network clients.”

**Real-World Analogy or Example:** Gift wrapping adds presentation around an existing box, and an outer protective sleeve adds another independent layer without rebuilding the box.

**Implementation Details:**

```csharp
public interface ITextSource { string Get(); }
public sealed class ConstantText(string text) : ITextSource
{
    public string Get() => text;
}
public sealed class Trimmed(ITextSource inner) : ITextSource
{
    public string Get() => inner.Get().Trim();
}
public sealed class Uppercase(ITextSource inner) : ITextSource
{
    public string Get() => inner.Get().ToUpperInvariant();
}
public static class Example
{
    public static string Read() =>
        new Uppercase(new Trimmed(new ConstantText("  ready  "))).Get();
}
```

All components expose `Get`, so decorators can stack transparently. String transformations can allocate new strings. For resource decorators, decide whether disposing a wrapper also disposes the inner object; for retries or caching, preserve the original operation's side-effect and failure semantics.

<a id="facade"></a>
### Facade

**Simplest Definition:** Facade offers a simpler, task-oriented interface over a more complicated subsystem.

**How to Explain in an Interview:** “Facade gives callers an entry point aligned with what they want to accomplish rather than exposing every subsystem step. A video player facade can coordinate a decoder and a display through a single Play operation. The underlying components can still be used separately; a facade does not necessarily hide them or enforce access control. The benefit is less client coupling and repeated orchestration. The trade-off is that a facade can grow into a god object if it absorbs business rules and every unrelated subsystem operation.”

**Real-World Analogy or Example:** A hotel reception desk coordinates room allocation and key creation, so guests do not visit each internal department.

**Implementation Details:**

```csharp
using System;
using System.Text;

public sealed class Decoder
{
    public string Decode(byte[] frame) => Encoding.UTF8.GetString(frame);
}
public sealed class Display
{
    public void Show(string frame) => Console.WriteLine(frame);
}
public sealed class PlayerFacade(Decoder decoder, Display display)
{
    public void Play(byte[] encodedFrame)
    {
        string frame = decoder.Decode(encodedFrame);
        display.Show(frame);
    }
}
```

UTF-8 text stands in for a frame so the example remains BCL-only; it is not a real video codec. The facade coordinates two concrete subsystems and does not promise atomicity. Real pipelines need cancellation, cleanup after partial failure, and bounds on decoded-memory growth.

<a id="proxy"></a>
### Proxy

**Simplest Definition:** Proxy stands in for another object and controls access to it, for example through lazy creation, authorization, remote calls, or caching.

**How to Explain in an Interview:** “A proxy implements the subject's contract while deciding how or when the real subject is reached. A virtual proxy might delay loading a large document until content is requested, while a protection proxy checks authorization first. A decorator also wraps an object, but its primary purpose is adding responsibilities rather than controlling access. The trade-off is that proxies can hide latency, caching, or failures behind ordinary method calls, so the contract must remain honest about side effects, freshness, and resource lifetime.”

**Real-World Analogy or Example:** A library catalogue entry represents a book before staff fetch the physical copy from storage.

**Implementation Details:**

```csharp
using System;
using System.IO;

public interface IDocument { string Read(); }
public sealed class FileDocument(string path) : IDocument
{
    private readonly string _text = File.ReadAllText(path);
    public string Read() => _text;
}
public sealed class LazyDocument : IDocument
{
    private readonly Lazy<IDocument> _subject;
    public LazyDocument(string path) =>
        _subject = new Lazy<IDocument>(() => new FileDocument(path));
    public string Read() => _subject.Value.Read();
}
```

The proxy delays both construction and I/O until first access. Default `Lazy<T>` safely publishes the subject and caches factory exceptions; it does not retry failed loads automatically. The loaded string stays retained with the proxy, and subsequent file changes are not reflected. This is a virtual proxy, not a security boundary.

<a id="composite"></a>
### Composite

**Simplest Definition:** Composite represents a part-whole tree so leaves and groups can be used through the same operation.

**How to Explain in an Interview:** “Composite is useful when clients should treat an individual item and a group uniformly. A file has a size, and a folder calculates size by asking all its children, which can themselves be folders. The client only needs the common node contract. I usually keep child-management methods on the composite rather than force leaves to reject them. The trade-off is that uniformity can hide expensive recursive work, and mutable structures need clear ownership, cycle prevention, and rules about whether sharing a node is allowed.”

**Real-World Analogy or Example:** A delivery box can contain products or smaller boxes; total weight is computed by asking each contained component for its weight.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public interface INode { long Bytes { get; } }
public sealed class FileNode(long bytes) : INode
{
    public long Bytes { get; } = bytes >= 0
        ? bytes : throw new ArgumentOutOfRangeException(nameof(bytes));
}
public sealed class Folder : INode
{
    private readonly IReadOnlyList<INode> _children;
    public Folder(params INode[] children)
    {
        if (children.Any(child => child is null))
            throw new ArgumentException("Null child.", nameof(children));
        _children = Array.AsReadOnly((INode[])children.Clone());
    }
    public long Bytes => _children.Sum(child => child.Bytes);
}
public static class Example
{
    public static long Total() => new Folder(new FileNode(10),
        new Folder(new FileNode(20))).Bytes;
}
```

Bottom-up construction of these sealed immutable nodes avoids later cycle insertion; the constructor copies the child array. Shared nodes count once per occurrence, not once per identity. Traversal is O(n) in visited occurrences and O(depth) stack; extreme nesting risks stack overflow, and totals can overflow `long`.

<a id="bridge"></a>
### Bridge

**Simplest Definition:** Bridge separates an abstraction from its implementation dimension so both can vary independently through composition.

**How to Explain in an Interview:** “Bridge addresses two independent axes of variation before they produce a subclass explosion. For example, simple and urgent messages can each be delivered through email or console transports. The message abstraction holds a transport implementor, so adding a new transport does not require subclasses for every message kind. Adapter instead reconciles an existing incompatible interface. The trade-off is two coordinated hierarchies and some delegation, so Bridge is worthwhile when both dimensions genuinely vary rather than when a single interface would be enough.”

**Real-World Analogy or Example:** Different remote-control models operate different television brands through a shared device-control contract, rather than requiring a unique remote subclass for every pairing.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

public interface ITransport { void Deliver(string text); }
public sealed class ConsoleTransport : ITransport
{
    public void Deliver(string text) => Console.WriteLine(text);
}
public sealed class BufferTransport : ITransport
{
    public List<string> Sent { get; } = new();
    public void Deliver(string text) => Sent.Add(text);
}
public abstract class Message(ITransport transport)
{
    protected void Deliver(string text) => transport.Deliver(text);
    public abstract void Send(string text);
}
public sealed class PlainMessage(ITransport transport) : Message(transport)
{
    public override void Send(string text) => Deliver(text);
}
public sealed class UrgentMessage(ITransport transport) : Message(transport)
{
    public override void Send(string text) => Deliver("URGENT: " + text);
}
```

Two message variants combine with two transports without four pair-specific subclasses. Unlike Adapter, the transport contract is a planned implementation seam, not a retrofit translation. A buffered transport retains all messages, exposes mutable state here, and is not thread-safe; a production recorder should constrain both memory and access.

```mermaid
classDiagram
    class Message {
        <<abstract>>
        +Send(string text) void
    }
    class PlainMessage
    class UrgentMessage
    class ITransport {
        <<interface>>
        +Deliver(string text) void
    }
    class ConsoleTransport
    class BufferTransport
    Message <|-- PlainMessage
    Message <|-- UrgentMessage
    Message --> ITransport : bridge
    ITransport <|.. ConsoleTransport
    ITransport <|.. BufferTransport
```

<a id="flyweight"></a>
### Flyweight

**Simplest Definition:** Flyweight saves memory by sharing immutable intrinsic state while callers supply per-use extrinsic state.

**How to Explain in an Interview:** “Flyweight helps when many logical objects repeat expensive identical data. In a map, thousands of trees can share an immutable style containing species and color while each placement stores its own coordinates. A factory reuses styles by a complete identity key. Shared state must not contain mutable per-tree fields, or changing one tree changes others unexpectedly. The trade-off is lookup overhead, more indirect access, and cache retention, so I would measure repeated-state memory before introducing a pool.”

**Real-World Analogy or Example:** A printer shares one font glyph shape for every occurrence of a letter while each occurrence supplies its own page position.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

public sealed record TreeStyle(string Species, string Color)
{
    public string Draw(int x, int y) => $"{Species}/{Color} at ({x},{y})";
}
public readonly record struct Tree(TreeStyle Style, int X, int Y)
{
    public string Draw() => Style.Draw(X, Y);
}
public sealed class StylePool
{
    private readonly Dictionary<(string Species, string Color), TreeStyle> _styles = new();
    public TreeStyle Get(string species, string color)
    {
        var key = (species, color);
        if (!_styles.TryGetValue(key, out TreeStyle? style))
            _styles[key] = style = new TreeStyle(species, color);
        return style;
    }
}
```

`TreeStyle` contains only immutable strings; coordinates remain extrinsic in each `Tree`. Distinct keys grow the pool without bound, so define eviction or a bounded vocabulary. This dictionary is not thread-safe. Concurrent pools must synchronize lookup/insertion; cache keys must include every intrinsic property affecting rendering.

---

<a id="behavioral-patterns"></a>
## 5.3 Behavioral Patterns

**Simplest Definition:** Behavioral patterns organize how objects choose algorithms, communicate, sequence work, and react to changing state.

**How to Explain in an Interview:** “Behavioral patterns make responsibilities in an interaction explicit. Strategy selects an algorithm, Observer announces changes, Command represents an action, and State changes behavior with lifecycle state. Other patterns organize skeleton workflows, traversal, centralized coordination, or handler chains. I choose based on who should decide what happens next and which behavior must vary independently. The trade-off is that control flow can become distributed across several objects, so I keep failure semantics, ordering, and ownership visible and explain the interaction with a concrete execution path.”

**Real-World Analogy or Example:** An order desk can represent requested work as actions and execute them in sequence instead of hard-coding every operation into the desk.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

public interface IWork { void Execute(); }
public sealed class PrintWork(string text) : IWork
{
    public void Execute() => Console.WriteLine(text);
}
public sealed class WorkQueue
{
    private readonly Queue<IWork> _pending = new();
    public void Enqueue(IWork work) => _pending.Enqueue(work);
    public void Drain()
    {
        while (_pending.TryDequeue(out IWork? work))
            work.Execute();
    }
}
```

This Command-based queue separates requesting work from executing it. It is synchronous and not safe for concurrent producers. A thrown exception stops draining after the failing item has been removed; retries, durability, and exactly-once effects are not implied by representing work as objects.

| Pattern pair | Distinguishing intent |
|---|---|
| Strategy vs State | Caller chooses algorithm vs context evolves lifecycle behavior |
| Strategy vs Template Method | Composition of an algorithm vs inherited skeleton with hooks |
| Observer vs Mediator | Publish changes to subscribers vs coordinate peer interactions centrally |
| Command vs direct call | Store/schedule an action vs immediately invoke a method |
| Chain vs pipeline | Handlers may stop/delegate; a pipeline usually applies every stage |

<a id="strategy"></a>
### Strategy

**Simplest Definition:** Strategy encapsulates interchangeable algorithms behind one contract so a context can delegate its work.

**How to Explain in an Interview:** “Strategy is useful when the same task has multiple valid algorithms, such as calculating a shipping price by speed or carrier. The context delegates through a contract, and the caller or configuration selects the strategy. This removes algorithm selection from the core workflow and makes each algorithm independently testable. Unlike State, strategies normally do not represent lifecycle transitions or change one another. The trade-off is extra types and selection logic, so a small fixed rule may be better expressed as a switch or delegate.”

**Real-World Analogy or Example:** A navigation app chooses walking or driving route calculations while the screen continues to request a route in the same way.

**Implementation Details:**

```csharp
using System;

public interface IFare { decimal Calculate(int kilometers); }
public sealed class StandardFare : IFare
{
    public decimal Calculate(int kilometers) => 3m + kilometers * 1.5m;
}
public sealed class NightFare : IFare
{
    public decimal Calculate(int kilometers) => 5m + kilometers * 2m;
}
public sealed class TaxiMeter(IFare fare)
{
    public decimal Quote(int kilometers)
    {
        if (kilometers < 0) throw new ArgumentOutOfRangeException(nameof(kilometers));
        return fare.Calculate(kilometers);
    }
}
```

The meter validates distance once and delegates pricing. All strategies must agree on units, rounding, and valid outputs. Stateful strategies require care when shared across requests; the immutable implementations shown can be reused safely after construction.

<a id="observer"></a>
### Observer

**Simplest Definition:** Observer lets a publisher notify subscribed observers when an event occurs, without knowing their concrete types.

**How to Explain in an Interview:** “Observer creates a one-to-many notification relationship. In C#, events are a natural example: a stock publisher raises a price change and subscribers react independently. This reduces direct publisher knowledge of consumers, but does not eliminate coupling to event meaning or timing. I always discuss unsubscribing because a long-lived publisher can keep subscribers alive through delegates. Event handlers normally run synchronously, and an exception can interrupt later handlers. The trade-off is flexible notification versus harder-to-trace control flow, ordering, and lifetime management.”

**Real-World Analogy or Example:** Subscribers to a shop's restock alert receive updates without the shop embedding each subscriber's response into its inventory logic.

**Implementation Details:**

```csharp
using System;

public sealed class PriceChangedEventArgs(decimal price) : EventArgs
{
    public decimal Price { get; } = price;
}
public sealed class Stock
{
    public event EventHandler<PriceChangedEventArgs>? PriceChanged;
    public void Update(decimal price)
    {
        if (price < 0) throw new ArgumentOutOfRangeException(nameof(price));
        PriceChanged?.Invoke(this, new PriceChangedEventArgs(price));
    }
}
public sealed class PriceDisplay : IDisposable
{
    private readonly Stock _stock;
    public PriceDisplay(Stock stock)
    {
        _stock = stock;
        _stock.PriceChanged += OnPriceChanged;
    }
    private void OnPriceChanged(object? sender, PriceChangedEventArgs e) =>
        Console.WriteLine(e.Price);
    public void Dispose() => _stock.PriceChanged -= OnPriceChanged;
}
public static class Example
{
    public static void Run()
    {
        var stock = new Stock();
        using var display = new PriceDisplay(stock);
        stock.Update(12.50m);
    }
}
```

Named handlers make unsubscription reliable; a newly written identical-looking lambda is not the original subscription. Disposal removes future registrations but cannot cancel a handler already captured by an in-flight invocation. UI handlers may require marshaling to the UI thread, and `async void` handlers need deliberate exception handling.

<a id="command"></a>
### Command

**Simplest Definition:** Command packages a request and its parameters as an object that can be invoked, queued, logged, or sometimes undone.

**How to Explain in an Interview:** “Command separates the object requesting an action from the object performing it. A toolbar or queue can hold commands without knowing editing details, and an undoable command can retain enough prior state to reverse a successful action. Undo is not automatic: external effects such as sending email may require compensation rather than reversal. The trade-off is more objects and stored history, so I use commands when scheduling, auditing, or undo adds value rather than wrapping every ordinary method call.”

**Real-World Analogy or Example:** A restaurant order ticket records what was requested so a waiter can submit it now and the kitchen can execute it later.

**Implementation Details:**

```csharp
using System;
using System.Text;

public interface ICommand
{
    void Execute();
    void Undo();
}
public sealed class AppendCommand(StringBuilder document, string text) : ICommand
{
    private int? _previousLength;
    public void Execute()
    {
        if (_previousLength is not null)
            throw new InvalidOperationException("Already executed.");
        int before = document.Length;
        document.Append(text);
        _previousLength = before;
    }
    public void Undo()
    {
        if (_previousLength is not int before)
            throw new InvalidOperationException("Not executed.");
        if (document.Length != before + text.Length)
            throw new InvalidOperationException("Document changed; undo in reverse order.");
        document.Length = before;
        _previousLength = null;
    }
}
```

Undo assumes exclusive editing or strict LIFO history; equal length does not prove the content was not replaced. A versioned document would enforce stronger history checks. Commands retain their receiver and parameters, so unbounded undo stacks retain memory. `StringBuilder` and this command are not thread-safe.

<a id="state"></a>
### State

**Simplest Definition:** State delegates behavior to an object representing the context's current lifecycle state, with transitions changing future behavior.

**How to Explain in an Interview:** “State is useful when an object's valid operations depend on its lifecycle and conditionals are spreading across methods. A document can behave differently while drafted, published, or archived, and each state handles its own responses and transitions. Unlike Strategy, state selection usually evolves from the context's rules rather than an arbitrary caller preference. The trade-off is several small classes and less centralized transition visibility, so I keep transitions controlled and test valid paths, forbidden operations, and repeat calls.”

**Real-World Analogy or Example:** A vending machine reacts differently to a selection before and after payment; inserting money changes its state and therefore its next response.

**Implementation Details:**

```csharp
using System;

public sealed class Door
{
    private interface IState
    {
        void Open(Door door);
        void Close(Door door);
    }
    private sealed class ClosedState : IState
    {
        public void Open(Door door)
        {
            door._state = new OpenState();
            Console.WriteLine("Opened");
        }
        public void Close(Door door) => Console.WriteLine("Already closed");
    }
    private sealed class OpenState : IState
    {
        public void Open(Door door) => Console.WriteLine("Already open");
        public void Close(Door door)
        {
            door._state = new ClosedState();
            Console.WriteLine("Closed");
        }
    }
    private IState _state = new ClosedState();
    public void Open() => _state.Open(this);
    public void Close() => _state.Close(this);
}
```

State types are private, so callers cannot install invalid states. Each transition allocates a small state object; immutable stateless states could be shared. Transitions are not atomic with external actions, and concurrent calls need synchronization around the entire operation, not merely a volatile state reference.

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open : Open()
    Open --> Closed : Close()
    Closed --> Closed : Close() / already closed
    Open --> Open : Open() / already open
```

<a id="template-method"></a>
### Template Method

**Simplest Definition:** Template Method defines a fixed algorithm skeleton in a base class while subclasses supply selected steps.

**How to Explain in an Interview:** “Template Method keeps a workflow's ordering stable while allowing subclasses to customize certain steps. A data importer might always read, parse, and save, but different subclasses implement parsing. The public orchestration method should not be overridable if preserving the sequence is important. Strategy offers a composition-based alternative when steps need independent runtime combinations. The trade-off is tighter inheritance coupling and the risk that protected hooks expose too many assumptions, so I keep extension points narrow and avoid calling them from constructors.”

**Real-World Analogy or Example:** A recipe fixes the sequence of preparation, cooking, and serving while allowing a specialized recipe to choose the filling.

**Implementation Details:**

```csharp
using System;
using System.Globalization;

public abstract class NumberImporter
{
    public int Import(string text)
    {
        int value = Parse(text);
        if (value < 0) throw new FormatException("Nonnegative value required.");
        Save(value);
        return value;
    }
    protected abstract int Parse(string text);
    protected abstract void Save(int value);
}
public sealed class ConsoleNumberImporter : NumberImporter
{
    protected override int Parse(string text) =>
        int.Parse(text, CultureInfo.InvariantCulture);
    protected override void Save(int value) => Console.WriteLine($"Saved {value}");
}
```

`Import` fixes parse-validation-save order and is nonvirtual. Parsing can throw for invalid or out-of-range input; no save occurs then. A failure during saving may leave external partial effects. Subclass overrides must preserve the base workflow's assumptions, illustrating the importance of LSP alongside this pattern.

<a id="iterator"></a>
### Iterator

**Simplest Definition:** Iterator exposes sequential traversal without requiring callers to know how a collection stores or generates its elements.

**How to Explain in an Interview:** “Iterator separates traversal from representation. In C#, IEnumerable of T and yield return let callers use foreach whether values come from an array, a tree, or a generated sequence. The key detail is deferred execution: much of the iterator body runs during enumeration, and re-enumerating can repeat computation or side effects. Iterators can avoid materializing large collections, but they do not guarantee low total work. I would discuss disposal, invalidation on mutation, and whether a consumer needs a stable snapshot instead.”

**Real-World Analogy or Example:** A museum audio guide tells you the next exhibit without handing you the storage layout of the museum's entire catalogue.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

public sealed class Countdown
{
    public IEnumerable<int> From(int start)
    {
        if (start < 0) throw new ArgumentOutOfRangeException(nameof(start));
        return Enumerate(start);
    }
    private static IEnumerable<int> Enumerate(int start)
    {
        for (int current = start; ; current--)
        {
            yield return current;
            if (current == 0) yield break;
        }
    }
}
```

The noniterator public method validates immediately; the private iterator generates values lazily. Breaking at zero avoids integer underflow. Extra memory is O(1) per enumerator, while consuming all elements is O(start). `foreach` disposes enumerators; manually driven enumerators should also be disposed, especially when they own I/O.

<a id="mediator"></a>
### Mediator

**Simplest Definition:** Mediator centralizes interaction rules so peer objects communicate through a coordinator instead of directly depending on one another.

**How to Explain in an Interview:** “Mediator is useful when many components are tangled through mutual knowledge. In a dialog, a name field and a submit button should not each contain rules about all the other widgets. A mediator can observe field changes and decide whether submission is enabled. This differs from Observer's notification focus: the mediator owns coordination policy and may use events to receive signals. The trade-off is moving complexity into a central object, so I keep mediators scoped to a workflow rather than creating one application-wide god object.”

**Real-World Analogy or Example:** Air traffic control coordinates aircraft movements so each pilot does not negotiate directly with every other aircraft.

**Implementation Details:**

```csharp
using System;

public sealed class NameField
{
    public string Text { get; private set; } = "";
    public event Action? Changed;
    public void Set(string text) { Text = text; Changed?.Invoke(); }
}
public sealed class SubmitButton
{
    public bool Enabled { get; internal set; }
}
public sealed class FormMediator : IDisposable
{
    private readonly NameField _name;
    private readonly SubmitButton _submit;
    public FormMediator(NameField name, SubmitButton submit)
    {
        (_name, _submit) = (name, submit);
        _name.Changed += Synchronize;
        Synchronize();
    }
    private void Synchronize() =>
        _submit.Enabled = !string.IsNullOrWhiteSpace(_name.Text);
    public void Dispose() => _name.Changed -= Synchronize;
}
```

The widgets do not reference one another; the mediator alone encodes their coordination rule. Dispose it to remove the event reference from the field. This synchronous example assumes one UI thread; updating a real control from background callbacks requires thread marshaling and protection against recursive change events.

<a id="chain-of-responsibility"></a>
### Chain of Responsibility

**Simplest Definition:** Chain of Responsibility passes a request through ordered handlers, each deciding whether to handle, reject, or delegate it.

**How to Explain in an Interview:** “Chain of Responsibility decouples a request sender from the handler that ultimately deals with it. For example, support requests can move from a FAQ handler to a specialist only if the earlier handler cannot answer. Each handler knows the next link rather than every possible receiver. Some chains stop on the first successful handler; validation chains stop on failure, so termination rules must be explicit. The trade-off is order-sensitive behavior and potentially unhandled requests, plus care to avoid cycles and unclear exception propagation.”

**Real-World Analogy or Example:** A customer question moves from reception to a specialist, stopping as soon as someone can resolve it.

**Implementation Details:**

```csharp
using System;

public abstract class SupportHandler(SupportHandler? next)
{
    public string Handle(string issue) =>
        TryAnswer(issue) ?? next?.Handle(issue) ?? "Escalate to human support.";
    protected abstract string? TryAnswer(string issue);
}
public sealed class PasswordHelp(SupportHandler? next) : SupportHandler(next)
{
    protected override string? TryAnswer(string issue) =>
        issue.Equals("password", StringComparison.OrdinalIgnoreCase)
            ? "Use the password reset page." : null;
}
public sealed class BillingHelp(SupportHandler? next) : SupportHandler(next)
{
    protected override string? TryAnswer(string issue) =>
        issue.Equals("invoice", StringComparison.OrdinalIgnoreCase)
            ? "Open billing history." : null;
}
public static class Support
{
    public static string Ask(string issue)
    {
        ArgumentNullException.ThrowIfNull(issue);
        SupportHandler chain = new PasswordHelp(new BillingHelp(null));
        return chain.Handle(issue);
    }
}
```

This chain stops at the first non-null answer and has an explicit unhandled fallback. Immutable next references assembled bottom-up avoid accidental link rewiring in this example. Worst-case work and recursive stack depth are O(number of handlers); long chains should use iterative dispatch. Exceptions propagate rather than being interpreted as “not handled.”
