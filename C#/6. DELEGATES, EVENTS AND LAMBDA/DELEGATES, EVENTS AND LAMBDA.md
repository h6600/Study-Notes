Notes are prepared by Harshal Dhake

<pre>
<a href="#n6">6. DELEGATES, EVENTS AND LAMBDA</a>
│   │
│   ├── <a href="#n6-1">6.1 Delegates</a>
│   │   ├── <a href="#what-is-a-delegate">What is a Delegate?</a>
│   │   ├── <a href="#single-cast">Single-Cast Delegate</a>
│   │   ├── <a href="#multicast">Multicast Delegate</a>
│   │   ├── <a href="#func">Func Delegate</a>
│   │   ├── <a href="#action">Action Delegate</a>
│   │   └── <a href="#predicate">Predicate Delegate</a>
│   │
│   ├── <a href="#n6-2">6.2 Events</a>
│   │   ├── <a href="#event-declaration">Event Declaration</a>
│   │   ├── <a href="#event-handling">Event Handling</a>
│   │   ├── <a href="#publisher-subscriber">Publisher-Subscriber Pattern</a>
│   │   └── <a href="#eventhandler">EventHandler</a>
│   │
│   └── <a href="#n6-3">6.3 Lambda Expressions</a>
│       ├── <a href="#lambda-syntax">Lambda Syntax</a>
│       ├── <a href="#anonymous-methods">Anonymous Methods</a>
│       ├── <a href="#expression-trees">Expression Trees</a>
│       └── <a href="#closures">Closures</a>
│
</pre>

Snippets are independent C# 12/.NET 8 console examples with standard SDK implicit usings (`System`, `System.Collections.Generic`, `System.Threading.Tasks`, etc.). Additional namespaces are shown. Run one snippet at a time, keeping type declarations after top-level statements. All examples use the BCL; async work returns `Task` rather than `async void` (the latter is reserved for required event-handler signatures).

<a id="n6"></a>
# 6. DELEGATES, EVENTS AND LAMBDA

**Simplest Definition:** Delegates represent callable behavior, events restrict how notifications are exposed, and lambdas provide concise function syntax. Together they support callbacks and loosely coupled behavior.

**How to Explain in an Interview:** I separate these ideas instead of treating them as interchangeable syntax. A delegate is a typed callable value with invocation semantics. An event uses a delegate type but restricts external code to registration and unregistration. A lambda is a way to supply behavior and may become either executable delegate code or an expression tree. This enables flexible strategies and notifications, but introduces lifetime, exception, and asynchronous coordination concerns. I explicitly discuss who invokes behavior, who retains captured objects, and how failures should propagate.

**Real-World Analogy or Example:** A restaurant accepts a cooking instruction, announces when food is ready, and lets customers register notification callbacks.

**Implementation Details:**
```csharp
var alarm = new TemperatureAlarm();
EventHandler<int> handler = (_, value) => Console.WriteLine($"Hot: {value}");
alarm.High += handler;
try { alarm.Observe(35, value => value >= 30); }
finally { alarm.High -= handler; }

sealed class TemperatureAlarm
{
    public event EventHandler<int>? High;
    public void Observe(int value, Predicate<int> isHigh)
    {
        ArgumentNullException.ThrowIfNull(isHigh);
        if (isHigh(value))
            High?.Invoke(this, value);
    }
}
```
The publisher invokes synchronously. A throwing subscriber interrupts normal delivery; the event keyword does not introduce queuing, isolation, or background execution.

```mermaid
flowchart LR
    L[Lambda or named method] --> D[Typed delegate]
    D --> S[Subscriber registers with +=]
    S --> E[Publisher event invocation list]
    P[Publisher detects change] --> E
    E --> H1[Handler 1]
    H1 -->|If no exception| H2[Handler 2]
    S --> U[Unsubscribe with same handler]
```

| Concept | Main role | Important boundary |
|---|---|---|
| Delegate | Pass and invoke behavior | Holder can invoke it |
| Event | Controlled notification registration | External callers cannot raise or replace it |
| Lambda | Anonymous function syntax | Target determines delegate versus expression tree |
| Expression tree | Inspectable function representation | Provider supports only a subset of operations |

<a id="n6-1"></a>
## 6.1 Delegates

**Simplest Definition:** A delegate is a type-safe reference to compatible callable methods. A delegate instance has an invocation list containing one or more entries.

**How to Explain in an Interview:** Delegates let an algorithm accept behavior without depending on a particular implementation class. The delegate signature describes input and output types, and an instance can reference static methods, instance methods, or anonymous functions. Combining delegates creates a new invocation list rather than mutating an existing instance. I use delegates for compact strategies and callbacks, while an interface may be clearer for a larger stateful protocol. I also state whether a callback is synchronous, may throw, and can be retained beyond the call.

**Real-World Analogy or Example:** A delivery service accepts a routing instruction without needing to know which navigation company supplied it.

**Implementation Details:**
```csharp
static decimal Apply(decimal price, Func<decimal, decimal> policy)
{
    ArgumentNullException.ThrowIfNull(policy);
    return policy(price);
}
Func<decimal, decimal> discount = price => price * 0.9m;
Console.WriteLine(Apply(100m, discount));
Console.WriteLine(Apply(100m, decimal.Ceiling));
```
Delegates are reference types and can be null. A delegate may retain its target instance or a closure, extending the lifetime of those objects.

<a id="what-is-a-delegate"></a>
### What is a Delegate?

**Simplest Definition:** A delegate defines a callable signature and stores compatible method targets. Calling it executes the stored behavior.

**How to Explain in an Interview:** I describe a delegate as a type-safe callable object rather than merely a raw function pointer. It can include a target instance, supports an invocation list, and participates in normal garbage collection. Compatibility is checked against its signature, including applicable variance rules for reference types. Delegates decouple the caller from the chosen operation, which is useful for sorting, validation, and callbacks. The trade-off is indirect behavior: ownership, allocation, captured state, and error propagation become part of the API contract rather than obvious local control flow.

**Real-World Analogy or Example:** A programmable calculator key remembers which operation to execute when pressed.

**Implementation Details:**
```csharp
PriceRule rule = AddTax;
Console.WriteLine(rule(50m));
Console.WriteLine(rule.Method.Name);

static decimal AddTax(decimal price) => price * 1.2m;
delegate decimal PriceRule(decimal price);
```
The custom delegate type is nominal: another delegate with the same signature is not automatically interchangeable as a delegate type. An ordinary call propagates target exceptions directly.

<a id="single-cast"></a>
### Single-Cast Delegate

**Simplest Definition:** A single-cast delegate instance has exactly one invocation-list entry. It invokes one method target.

**How to Explain in an Interview:** Single-cast describes an instance's invocation list, not a separate C# keyword or a special delegate type. A method group conversion commonly creates such an instance, and invoking it returns that target's result or propagates its exception. It is a useful fit for selecting one strategy, such as a shipping calculation. I avoid suggesting that a Func is inherently single-cast, because it can be combined too. When exactly one strategy is required, the API should communicate that intent rather than assume a delegate type enforces it.

**Real-World Analogy or Example:** One shortcut button calls one selected customer-support number.

**Implementation Details:**
```csharp
Func<decimal, decimal> shipping = StandardShipping;
if (shipping.GetInvocationList().Length != 1)
    throw new ArgumentException("Exactly one strategy is required.");
Console.WriteLine(shipping(80m));

static decimal StandardShipping(decimal subtotal) => subtotal >= 100m ? 0m : 5m;
```
Replacing `shipping` selects a different strategy; `+=` would combine behaviors instead. `GetInvocationList` allocates an array, so avoid repeatedly checking it in a hot path.

<a id="multicast"></a>
### Multicast Delegate

**Simplest Definition:** A multicast delegate invokes multiple entries in order. Ordinary invocation returns only the final entry's return value.

**How to Explain in an Interview:** Combining delegates produces an ordered invocation list, and duplicate registrations are allowed. Ordinary invocation calls entries synchronously in order and stops when one throws, so later targets do not run. For non-void signatures, only the last result is returned; earlier results are discarded. That makes multicast delegates a poor implicit aggregation mechanism. If I need all results or isolated failures, I enumerate the invocation list explicitly and define a policy. Task-returning multicast delegates also need explicit coordination because ordinary invocation does not await every returned task.

**Real-World Analogy or Example:** A phone notification chain calls contacts in order, but a failed call can interrupt the default chain.

**Implementation Details:**
```csharp
Func<int> checks = () => 10;
checks += () => throw new InvalidOperationException("Unavailable");
checks += () => 30;
var results = new List<int>();
foreach (Func<int> check in checks.GetInvocationList())
{
    try { results.Add(check()); }
    catch (InvalidOperationException error) { Console.WriteLine(error.Message); }
}
Console.WriteLine(string.Join(", ", results)); // 10, 30
```
This deliberately isolates one known failure type; it is not ordinary multicast behavior. `-=` removes the last matching occurrence of an entry or matching invocation-list subsequence.

<a id="func"></a>
### Func Delegate

**Simplest Definition:** `Func` represents a callable that returns a value. Its final generic type argument is the result type.

**How to Explain in an Interview:** Func avoids declaring a custom delegate for common value-returning signatures. For example, Func of string and int consumes a string and returns an integer, while Func of Task represents an asynchronous operation that callers can await. I use it for selectors and strategies, but prefer a named delegate or interface when domain meaning would otherwise be obscure. Func can still be multicast, so it does not guarantee one target or aggregate multiple results. Covariant results and contravariant inputs apply only where eligible reference conversions exist.

**Real-World Analogy or Example:** A vending machine takes a selection and returns a product.

**Implementation Details:**
```csharp
Func<string, int> measure = static text => text.Length;
Console.WriteLine(measure("ready"));
Func<CancellationToken, Task<int>> load = async cancellationToken =>
{
    await Task.Delay(10, cancellationToken);
    return 42;
};
using var cancellation = new CancellationTokenSource();
try { Console.WriteLine(await load(cancellation.Token)); }
catch (OperationCanceledException) { Console.WriteLine("Cancelled"); }
```
`Func<Task<int>>` returns a task, not the completed result. Await it to observe completion and exceptions; do not pass an async lambda to a void-returning callback accidentally.

<a id="action"></a>
### Action Delegate

**Simplest Definition:** `Action` represents callable behavior with no return value. Generic parameters describe its input arguments.

**How to Explain in an Interview:** Action is appropriate for synchronous notifications or operations whose result is expressed through side effects. I use it for logging and visitors when a custom delegate would add little meaning. A void return does not imply the operation cannot throw, block, or retain state. The most important asynchronous pitfall is assigning an async lambda to Action, which creates async void and prevents normal awaiting and task-based exception observation. For asynchronous extension points I expose Func returning Task instead, reserving async void for required event handlers.

**Real-World Analogy or Example:** A doorbell triggers an action without handing a result back to the person pressing it.

**Implementation Details:**
```csharp
static void Visit(IEnumerable<string> names, Action<string> visitor)
{
    ArgumentNullException.ThrowIfNull(names);
    ArgumentNullException.ThrowIfNull(visitor);
    foreach (string name in names)
        visitor(name);
}
Action<string> print = static name => Console.WriteLine($"Hello, {name}");
Visit(new[] { "Ada", "Grace" }, print);
```
An exception stops this traversal unless explicitly handled. This API is intentionally synchronous; use a different task-returning contract when callers need asynchronous visitors.

<a id="predicate"></a>
### Predicate Delegate

**Simplest Definition:** `Predicate<T>` consumes a value and returns `bool`. It names a condition used to test that value.

**How to Explain in an Interview:** Predicate communicates a yes-or-no test, commonly in List methods such as FindAll and RemoveAll. Func of T and bool has a similar signature but is a different delegate type, so existing delegate variables are not freely interchangeable. I keep predicates predictable and preferably free of side effects, especially when library code controls how often they execute. Predicate composition can express business rules clearly, but null handling and short-circuit behavior should be explicit. Capturing changing external state can make the same input produce different answers later.

**Real-World Analogy or Example:** A security checkpoint answers whether a particular ticket satisfies the entry rules.

**Implementation Details:**
```csharp
Predicate<int> eligible = static age => age >= 18;
var ages = new List<int> { 15, 18, 30 };
List<int> adults = ages.FindAll(eligible);
Func<int, bool> forLinq = value => eligible(value);
Console.WriteLine(string.Join(", ", adults));
Console.WriteLine(ages.Count(forLinq));
```
The adapter bridges delegate types explicitly. A predicate throwing midway through a mutating operation can leave effects already applied; do not assume library operations are transactional.

<a id="n6-2"></a>
## 6.2 Events

**Simplest Definition:** An event exposes controlled subscription to notifications. Its declaring type controls raising the event, while external consumers normally only add or remove handlers.

**How to Explain in an Interview:** Events separate the authority to announce something from the ability to listen for it. With an ordinary public delegate field, outside code could replace the callback list or invoke it; an event blocks those operations for consumers. Events do not inherently create threads, asynchronous delivery, weak references, or failure isolation. I explain the subscription lifetime because a long-lived publisher can keep subscribers alive through their handlers. I also document whether state changes happen before notification and what happens if a handler throws.

**Real-World Analogy or Example:** A newspaper lets readers subscribe, but readers cannot publish an edition on the newspaper's behalf.

**Implementation Details:**
```csharp
var counter = new Counter();
EventHandler handler = (_, _) => Console.WriteLine($"Count: {counter.Value}");
counter.Changed += handler;
try { counter.Increment(); }
finally { counter.Changed -= handler; }

sealed class Counter
{
    public int Value { get; private set; }
    public event EventHandler? Changed;
    public void Increment()
    {
        Value++;
        Changed?.Invoke(this, EventArgs.Empty);
    }
}
```
External code cannot call `counter.Changed(...)` or assign it. The state is already incremented if a subscriber throws; notification failure does not roll back the mutation.

<a id="event-declaration"></a>
### Event Declaration

**Simplest Definition:** An event declaration specifies a delegate type and subscription access. Field-like events let the compiler generate storage and add/remove accessors.

**How to Explain in an Interview:** I normally declare an event with EventHandler or EventHandler of a meaningful payload type. A nullable declaration acknowledges that there may be no subscribers. A field-like event lets the declaring type invoke it, while external consumers use add and remove only. Custom accessors can forward subscriptions or manage special storage, but must implement their own policy carefully. Even a derived class cannot directly raise a base class's field-like event, so extensible publishers typically expose a protected virtual OnSomething method for controlled notification.

**Real-World Analogy or Example:** A building provides a sign-up panel for alarms while keeping the alarm switch in the control room.

**Implementation Details:**
```csharp
var order = new Order();
order.Submitted += (_, _) => Console.WriteLine("Submitted");
order.Submit();

class Order
{
    public event EventHandler? Submitted;
    public void Submit() => OnSubmitted(EventArgs.Empty);
    protected virtual void OnSubmitted(EventArgs args) =>
        Submitted?.Invoke(this, args);
}
```
The protected method is the inheritance extension point. The null-conditional invocation evaluates the delegate once, but does not make subscriber execution or associated publisher state thread-safe.

<a id="event-handling"></a>
### Event Handling

**Simplest Definition:** Event handling means registering a compatible callback and responding when the publisher raises a notification. Removing the same callback ends that registration.

**How to Explain in an Interview:** I attach handlers with plus-equals and detach them with minus-equals using the same delegate identity. Named methods are straightforward, while lambdas should usually be stored if later removal is required. Writing a second similar lambda does not reliably remove the first subscription. A handler executes on the raising thread unless something explicitly dispatches it elsewhere. For required async void event handlers, I catch expected exceptions inside the handler because the publisher cannot await them; task-returning callback contracts are better when coordinated completion matters.

**Real-World Analogy or Example:** Registering a phone number receives alerts until that exact registration is cancelled.

**Implementation Details:**
```csharp
var button = new Button();
EventHandler handler = (_, _) => Console.WriteLine("Clicked");
button.Clicked += handler;
try { button.Click(); }
finally { button.Clicked -= handler; }
button.Click(); // No output after removal.

sealed class Button
{
    public event EventHandler? Clicked;
    public void Click() => Clicked?.Invoke(this, EventArgs.Empty);
}
```
Repeated `+=` calls create repeated registrations. Removing once removes one matching occurrence, and unsubscription cannot cancel a callback already obtained in an invocation snapshot.

<a id="publisher-subscriber"></a>
### Publisher-Subscriber Pattern

**Simplest Definition:** Publishers announce changes without naming every consumer. Subscribers register their interest and react independently.

**How to Explain in an Interview:** Publisher-subscriber reduces direct coupling by making notifications the shared contract. In-process C# events are one implementation, but they are not equivalent to a distributed broker: default delivery is synchronous and has no persistence or retries. I specify ordering, error propagation, and subscription lifetime before choosing infrastructure. A publisher holds strong references to ordinary delegate targets, so a long-lived publisher may accidentally retain short-lived subscribers. Disposal-based unsubscription makes ownership clear, while more elaborate weak-event or message-bus mechanisms require additional complexity and careful semantics.

**Real-World Analogy or Example:** Several dashboards subscribe to stock updates without the price feed knowing each dashboard's internals.

**Implementation Details:**
```csharp
var feed = new PriceFeed();
using (var display = new PriceDisplay(feed))
    feed.Publish(12.50m);
feed.Publish(13m);

sealed class PriceFeed
{
    public event EventHandler<decimal>? Changed;
    public void Publish(decimal price) => Changed?.Invoke(this, price);
}
sealed class PriceDisplay : IDisposable
{
    private readonly PriceFeed feed;
    public PriceDisplay(PriceFeed feed)
    {
        this.feed = feed;
        feed.Changed += OnChanged;
    }
    private void OnChanged(object? sender, decimal price) =>
        Console.WriteLine(price);
    public void Dispose() => feed.Changed -= OnChanged;
}
```
Disposal breaks this subscription's retention link. It does not dispose the shared publisher, and it does not wait for an already executing handler.

<a id="eventhandler"></a>
### EventHandler

**Simplest Definition:** `EventHandler` is the standard sender-and-event-data delegate. `EventHandler<TEventArgs>` carries a typed payload.

**How to Explain in an Interview:** EventHandler standardizes notification signatures so consumers recognize the sender and event-data pattern. The non-generic form uses EventArgs, while the generic form carries richer information; in modern .NET its type argument is not constrained to inherit EventArgs. I still often use an immutable EventArgs-derived class for conventional public APIs. Sender identifies the publisher but may be null by contract. Sharing mutable payloads between subscribers creates ordering-dependent behavior, so notification data should generally describe a completed fact rather than become a hidden negotiation protocol.

**Real-World Analogy or Example:** A delivery notice includes both the sender's identity and an immutable parcel-status message.

**Implementation Details:**
```csharp
var tracker = new ShipmentTracker();
tracker.Delivered += (sender, args) =>
    Console.WriteLine($"{sender?.GetType().Name}: {args.TrackingId}");
tracker.MarkDelivered("PK-7");

sealed class DeliveredEventArgs(string trackingId) : EventArgs
{
    public string TrackingId { get; } = trackingId;
}
sealed class ShipmentTracker
{
    public event EventHandler<DeliveredEventArgs>? Delivered;
    public void MarkDelivered(string id) =>
        Delivered?.Invoke(this, new DeliveredEventArgs(id));
}
```
This payload exposes only read access. Actual delivery-state persistence, duplicate detection, validation, and retry semantics belong in the publisher's domain logic, not the delegate signature.

<a id="n6-3"></a>
## 6.3 Lambda Expressions

**Simplest Definition:** A lambda is an anonymous function written with `=>`. Its context determines whether it becomes executable delegate behavior or an expression-tree representation.

**How to Explain in an Interview:** Lambdas keep short behavior near its use, which helps selectors, predicates, and simple strategies remain readable. They can use expression bodies or statement bodies, capture surrounding variables, and return tasks for asynchronous operations. Capturing introduces state and lifetime effects, so a lambda is not automatically a pure function. Static lambdas prevent captures and can clarify intent. I switch to a named method when behavior grows complicated, needs independent documentation, or benefits from explicit reuse and test boundaries rather than increasingly dense inline syntax.

**Real-World Analogy or Example:** A short handwritten instruction is attached directly to the work item instead of placed in a separate manual.

**Implementation Details:**
```csharp
var orders = new[] { (Id: 1, Total: 50m), (Id: 2, Total: 120m) };
decimal threshold = 100m;
var selected = orders
    .Where(order => order.Total >= threshold)
    .Select(static order => order.Id)
    .ToArray();
Console.WriteLine(string.Join(", ", selected));
```
`Where` captures `threshold`; `Select` cannot capture because it is static. Materialization occurs at `ToArray`, so changes before that point can affect a deferred query's results.

<a id="lambda-syntax"></a>
### Lambda Syntax

**Simplest Definition:** Lambda syntax places parameters before `=>` and a body after it. Expression bodies return an expression; block bodies can contain statements.

**How to Explain in an Interview:** A lambda's parameter and return types are usually inferred from its target delegate or expression type. Parentheses are optional for a single implicitly typed parameter, but required for zero or multiple parameters. Block bodies use explicit return statements when returning a value. C# also supports static lambdas to reject captured state and async lambdas whose target should normally return Task. I favor clear intent over clever inference, especially with overloads, and keep validation or multi-step domain workflows out of overly compressed expression bodies.

**Real-World Analogy or Example:** A miniature recipe lists its ingredients on the left and its preparation instruction on the right.

**Implementation Details:**
```csharp
Func<int, int> square = static value => checked(value * value);
Func<int, int, int> divide = static (left, right) =>
{
    if (right == 0)
        throw new DivideByZeroException("Divisor must be nonzero.");
    return left / right;
};
Action announce = () => Console.WriteLine("Ready");
announce();
Console.WriteLine($"{square(9)}, {divide(12, 3)}");
```
Arithmetic semantics remain ordinary C#: integer division truncates, and checked multiplication can throw. The arrow does not introduce lazy evaluation by itself; the resulting callable must be invoked.

<a id="anonymous-methods"></a>
### Anonymous Methods

**Simplest Definition:** An anonymous method uses the `delegate` keyword to define unnamed callable code. It predates lambda expressions and can also capture local variables.

**How to Explain in an Interview:** Anonymous methods and lambdas both let me supply inline delegate behavior, but anonymous methods use delegate syntax and cannot be converted into expression trees. They remain useful to recognize in older C# code. Their closure and lifetime semantics are similar to capturing lambdas, so replacing syntax alone does not remove allocations or state retention. I normally choose lambdas for concise modern code and named methods for larger routines. I also preserve target signatures during refactoring to avoid accidentally changing synchronous behavior into async void.

**Real-World Analogy or Example:** An older-style handwritten procedure serves the same callback role as a modern shorthand instruction.

**Implementation Details:**
```csharp
int minimumLength = 4;
Predicate<string> acceptable = delegate(string text)
{
    return text.Length >= minimumLength;
};
var names = new List<string> { "Ada", "Grace" };
Console.WriteLine(string.Join(", ", names.FindAll(acceptable)));
minimumLength = 6;
Console.WriteLine(names.FindAll(acceptable).Count);
```
The method captures the variable, not a frozen copy of its value. This callback assumes non-null strings; nullable input contracts require an explicit null policy.

<a id="expression-trees"></a>
### Expression Trees

**Simplest Definition:** An expression tree represents code as inspectable nodes. It can be analyzed, transformed, translated, or compiled into a delegate.

**How to Explain in an Interview:** Expression trees are useful when a consumer needs to understand a function rather than immediately execute it. Query providers can inspect comparisons and member access to generate another language, such as SQL, while Compile produces local executable behavior. Not every C# construct is representable, and a provider may support only part of what the expression API can describe. I distinguish IEnumerable execution from IQueryable translation and avoid assuming arbitrary methods can run remotely. Building or compiling trees repeatedly also has allocation and execution overhead.

**Real-World Analogy or Example:** A recipe card describes steps that a chef can inspect or translate, unlike an already running kitchen machine.

**Implementation Details:**
```csharp
using System.Linq.Expressions;
Expression<Func<int, bool>> positive = value => value > 0;
var comparison = (BinaryExpression)positive.Body;
Console.WriteLine(comparison.NodeType);
Func<int, bool> executable = positive.Compile();
Console.WriteLine(executable(3));
IQueryable<int> query = new[] { -1, 0, 3 }.AsQueryable();
Console.WriteLine(query.Where(positive).Count());
```
This query is backed by in-memory data, not a database. Captured values and method calls need provider-specific review; never execute arbitrary untrusted expression descriptions as code.

<a id="closures"></a>
### Closures

**Simplest Definition:** A closure lets a function retain access to variables from its enclosing scope. It retains variables, not automatically independent value snapshots.

**How to Explain in an Interview:** Closures are convenient for callbacks that need contextual state, but their behavior depends on variable lifetime and mutation. A captured variable can outlive its original method because the delegate retains the generated environment. Capturing a for-loop variable can make every callback observe its final value unless I introduce a per-iteration copy. Long-lived events can retain a closure and everything reachable from it. I use static lambdas when capture is unnecessary and explicit state or carefully scoped subscriptions when ownership and thread safety matter.

**Real-World Analogy or Example:** Several assistants consult the same editable whiteboard rather than each receiving an immutable photograph.

**Implementation Details:**
```csharp
var actions = new List<Action>();
for (int index = 0; index < 3; index++)
{
    int snapshot = index;
    actions.Add(() => Console.WriteLine(snapshot));
}
foreach (Action action in actions)
    action();

int counter = 0;
Action increment = () => counter++;
increment();
Console.WriteLine(counter);
```
The copied local fixes the `for` capture trap. Modern `foreach` iteration variables are separate per iteration. Captured increments are still not atomic; closures supply no synchronization.

| Choice | Captures surrounding locals? | Typical concern |
|---|---|---|
| Static lambda | No | Pass required state explicitly |
| Capturing lambda / anonymous method | Yes | Retention and shared mutation |
| Named instance method | Retains target instance | Publisher can extend target lifetime |
| Expression lambda to expression tree | May represent captured access | Translation support and changed captured values |
