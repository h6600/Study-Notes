Notes are prepared by Harshal Dhake

<pre>
<a href="#async-programming">8. ASYNCHRONOUS PROGRAMMING</a>
│   │
│   ├── <a href="#async-basics">8.1 Async Basics</a>
│   │   ├── <a href="#sync-vs-async">Synchronous vs Asynchronous</a>
│   │   ├── <a href="#async-keyword">async Keyword</a>
│   │   ├── <a href="#await-keyword">await Keyword</a>
│   │   ├── <a href="#task">Task</a>
│   │   ├── <a href="#task-of-t">Task&lt;T&gt;</a>
│   │   └── <a href="#valuetask-of-t">ValueTask&lt;T&gt;</a>
│   │
│   ├── <a href="#task-programming">8.2 Task Programming</a>
│   │   ├── <a href="#task-run">Task.Run</a>
│   │   ├── <a href="#task-whenall">Task.WhenAll</a>
│   │   ├── <a href="#task-whenany">Task.WhenAny</a>
│   │   ├── <a href="#cancellationtoken">CancellationToken</a>
│   │   ├── <a href="#async-exceptions">Exception Handling in Async</a>
│   │   └── <a href="#configureawait">ConfigureAwait</a>
│   │
│   ├── <a href="#multithreading">8.3 Multithreading</a>
│   │   ├── <a href="#thread">Thread</a>
│   │   ├── <a href="#threadpool">ThreadPool</a>
│   │   ├── <a href="#parallel-for">Parallel.For</a>
│   │   ├── <a href="#parallel-foreach">Parallel.ForEach</a>
│   │   ├── <a href="#lock">lock</a>
│   │   ├── <a href="#monitor">Monitor</a>
│   │   ├── <a href="#semaphoreslim">SemaphoreSlim</a>
│   │   └── <a href="#concurrent-collections">Concurrent Collections</a>
│   │
│   └── <a href="#advanced-concurrency">8.4 Advanced Concurrency</a>
│       ├── <a href="#race-conditions">Race Conditions</a>
│       ├── <a href="#deadlocks">Deadlocks</a>
│       ├── <a href="#thread-safety">Thread Safety</a>
│       ├── <a href="#synchronization">Synchronization</a>
│       ├── <a href="#iasyncenumerable-of-t">IAsyncEnumerable&lt;T&gt;</a>
│       └── <a href="#async-streams">Async Streams</a>
│
</pre>

Setup: each C# block is an independent C# 12 / .NET 8 console program with top-level statements.
Prepend these imports to **each** C# snippet (including when implicit usings are disabled):
`using System; using System.Collections.Generic; using System.Collections.Concurrent; using System.IO; using System.Linq; using System.Runtime.CompilerServices; using System.Text; using System.Threading; using System.Threading.Tasks;`.
Examples use only the BCL, finite inputs, and short bounded waits. Delays simulate waiting, not CPU work or production I/O.

<a id="async-programming"></a>
# 8. ASYNCHRONOUS PROGRAMMING

**Simplest Definition:** Asynchronous programming lets a method wait for an operation without blocking its caller's thread during an incomplete await.

**How to Explain in an Interview:** Asynchrony separates starting an operation from consuming its eventual result. In C#, tasks represent completion and await composes that completion without blocking a thread while an operation is pending. I use it for responsive applications and scalable I/O-heavy services. It does not inherently create threads or make CPU work parallel, and an already completed await may continue synchronously. The trade-off is more explicit lifetime, cancellation, and exception handling, so I keep tasks owned and awaited instead of launching untracked work.

**Real-World Analogy or Example:** A cook sets a timer and prepares another dish instead of staring at the oven.

**Implementation Details:**
```csharp
Task<string> operation = PrepareAsync();
Console.WriteLine("Caller can do other work.");
Console.WriteLine(await operation);
static async Task<string> PrepareAsync()
{
    await Task.Delay(20);
    return "Ready";
}
```
The method starts synchronously and returns at an incomplete await. No dedicated thread is created to sit through the timer.

```mermaid
sequenceDiagram
    participant C as Caller
    participant M as Async method
    participant O as Pending operation
    C->>M: Invoke
    M->>O: Start operation
    M-->>C: Return incomplete Task
    Note over C: May do other work or await
    O-->>M: Completion schedules continuation
    M-->>C: Task completes with result or failure
```

<a id="async-basics"></a>
## 8.1 Async Basics

**Simplest Definition:** Async basics cover task-returning methods, awaitable results, and nonblocking composition.

**How to Explain in an Interview:** I describe an async method as a state machine that runs synchronously until an await needs to suspend it. Its returned Task or Task of T represents eventual completion, while await resumes the method when the awaited operation finishes. I use this model to avoid blocking and to propagate results and failures naturally. The trade-off is that execution can cross scheduling boundaries, so shared mutable state and context affinity still matter. The async keyword alone neither schedules CPU work nor guarantees suspension.

**Real-World Analogy or Example:** Request a calculation and retain its completion receipt while doing unrelated bookkeeping.

**Implementation Details:**
```csharp
Task<int> pending = GetCountAsync();
int baseline = 10;
int total = baseline + await pending;
Console.WriteLine(total); // 13
static async Task<int> GetCountAsync()
{
    await Task.Delay(10);
    return 3;
}
```
Use the `Async` suffix for task-returning methods. Avoid `async void` except event handlers, because callers cannot await completion or reliably catch its failures.

<a id="sync-vs-async"></a>
### Synchronous vs Asynchronous

**Simplest Definition:** Synchronous code waits inline; asynchronous code can suspend waiting while its thread is available for other work.

**How to Explain in an Interview:** A synchronous wait blocks the executing thread until the operation completes. An asynchronous wait represents completion and suspends the method without requiring that thread to remain blocked. I use async for operations with natural asynchronous APIs, especially I/O, and keep straightforward synchronous code when no waiting or responsiveness problem exists. The trade-off is composition complexity rather than guaranteed speed: async often improves scalability or responsiveness, not the latency of one operation. CPU work still needs CPU time and may require deliberate parallel execution.

**Real-World Analogy or Example:** A blocking alarm keeps someone watching a clock; a timer callback lets that person leave until notified.

**Implementation Details:**
```csharp
var clock = System.Diagnostics.Stopwatch.StartNew();
Thread.Sleep(10); // Blocks this thread.
Console.WriteLine($"Blocking phase: {clock.ElapsedMilliseconds} ms");
clock.Restart();
await Task.Delay(10); // Suspends only if still incomplete.
Console.WriteLine($"Awaited phase: {clock.ElapsedMilliseconds} ms");
```
Durations are approximate and scheduler-dependent, not a benchmark. Wrapping a blocking wait in `Task.Run` consumes a pool thread instead of creating true nonblocking I/O.

<a id="async-keyword"></a>
### async Keyword

**Simplest Definition:** `async` allows await expressions and enables compiler-generated asynchronous method machinery.

**How to Explain in an Interview:** The async modifier tells the compiler to transform a method so it can suspend and resume around awaits. For normal Task-returning async methods, results and failures are represented by the returned task. I use async when I need to await, handle an asynchronous failure, or keep resource lifetimes across asynchronous work. The trade-off is state-machine overhead and more lifetime considerations. A method can return another Task directly without async when no surrounding asynchronous cleanup or exception-handling semantics are required.

**Real-World Analogy or Example:** A workflow records its current step so it can resume after a timer completes.

**Implementation Details:**
```csharp
Console.WriteLine(await FormatAsync(7));
static async Task<string> FormatAsync(int value)
{
    if (value < 0)
        throw new ArgumentOutOfRangeException(nameof(value));
    await Task.Delay(10);
    return $"Item-{value:D3}";
}
```
The argument failure inside this async method faults its returned task, even before the first suspension. A non-async wrapper can validate synchronously before returning a task if that API behavior is required.

<a id="await-keyword"></a>
### await Keyword

**Simplest Definition:** `await` obtains an awaitable's result, suspending the current async method only when completion is pending.

**How to Explain in an Interview:** Await first checks whether the awaitable has completed. If it has, execution can continue inline; otherwise the compiler stores state, arranges a continuation, and returns control to the caller. When resumed, await retrieves the result or throws the operation's failure. I use it to compose asynchronous operations without blocking. The trade-off is that continuation scheduling depends on context and awaiter behavior, so I never use await as proof that code switched threads or that another operation had time to run.

**Real-World Analogy or Example:** Collect an already printed receipt immediately, or leave a callback instruction when printing is still pending.

**Implementation Details:**
```csharp
Task<int> completed = Task.FromResult(42);
Console.WriteLine($"Completed before await: {completed.IsCompleted}");
int answer = await completed; // No suspension is required.
await Task.Delay(10);         // May suspend if incomplete.
Console.WriteLine(answer);
```
`await` is not a mutual-exclusion boundary. Shared state can change while a method is suspended; also never place an await inside a `lock` statement.

<a id="task"></a>
### Task

**Simplest Definition:** A `Task` represents completion, cancellation, or failure of an operation without a result value.

**How to Explain in an Interview:** A Task is a completion handle, not a thread. It may represent I/O, a timer, CPU work scheduled elsewhere, or an already completed operation. I use Task-returning APIs when callers need to await success, propagate cancellation, and observe exceptions without a data result. Most async APIs start work when called; constructing a cold Task is a different pattern and is rarely needed. The trade-off is ownership: ignoring the task loses reliable completion and failure handling, especially during application shutdown.

**Real-World Analogy or Example:** A delivery tracking number tells you whether a delivery finished, even when it carries no response payload.

**Implementation Details:**
```csharp
int notifications = 0;
Task notification = NotifyAsync();
await notification;
Console.WriteLine(notifications); // 1
async Task NotifyAsync()
{
    await Task.Delay(10);
    notifications++;
}
```
A completed `Task` can be awaited multiple times. Starting unobserved background tasks is not a reliable durability mechanism; process exit can abandon their work.

<a id="task-of-t"></a>
### Task&lt;T&gt;

**Simplest Definition:** `Task<T>` represents eventual completion with a result of type `T`.

**How to Explain in an Interview:** Task of T adds a typed result to a completion handle. Awaiting it returns T, or throws if the operation failed or was canceled. I use it for asynchronous lookups and computations so callers can compose work without blocking on Result. The same task can be awaited multiple times and retains its completion result, but starting the method twice creates two operations. The trade-off is keeping result and resource lifetimes clear, especially when T contains mutable objects or disposable resources.

**Real-World Analogy or Example:** A numbered claim ticket eventually supplies one computed quote, not a fresh quote for every inspection.

**Implementation Details:**
```csharp
Task<decimal> quoteTask = GetQuoteAsync(3, 4m);
decimal first = await quoteTask;
decimal sameResult = await quoteTask;
Console.WriteLine($"{first}, {sameResult}"); // 12, 12
static async Task<decimal> GetQuoteAsync(int units, decimal price)
{
    await Task.Delay(10);
    return units * price;
}
```
Avoid `.Result` and `.Wait()` in async call paths. A returned reference is not automatically immutable or safe for concurrent modification.

<a id="valuetask-of-t"></a>
### ValueTask&lt;T&gt;

**Simplest Definition:** `ValueTask<T>` is a value-type awaitable that can carry a synchronous result or represent asynchronous completion.

**How to Explain in an Interview:** ValueTask of T can reduce allocations in measured hot paths where results frequently complete synchronously. It may wrap a result, a Task, or a reusable source with stricter consumption rules. I normally expose Task of T unless profiling justifies the added complexity. The trade-off is a larger value and an await-once contract: consumers should not await it repeatedly, consume it concurrently, or assume Result is safe before completion. If task-style sharing or combinators are needed, I convert once with AsTask.

**Real-World Analogy or Example:** A cache either hands back the answer immediately or gives a single-use claim ticket.

**Implementation Details:**
```csharp
int cached = await ReadAsync(true);
Task<int> shared = ReadAsync(false).AsTask(); // Convert this ValueTask once.
Console.WriteLine($"{cached}, {await shared}, {await shared}");
static ValueTask<int> ReadAsync(bool cacheHit) =>
    cacheHit ? ValueTask.FromResult(7) : new ValueTask<int>(LoadAsync());
static async Task<int> LoadAsync()
{
    await Task.Delay(10);
    return 8;
}
```
Do not call `AsTask` repeatedly on the same arbitrary `ValueTask`. A task-backed example may tolerate repeated consumption, but that is not a safe general API assumption.

| Return type | Typical use | Repeated awaits | Important cost or risk |
|---|---|---|---|
| Task | Completion only | Supported | Own and observe completion |
| Task&lt;T&gt; | Completion plus result | Supported | Result may be mutable |
| ValueTask&lt;T&gt; | Measured synchronous fast path | Do not assume supported | Consume once or convert once |
| async void | Event handlers only | Not awaitable | Failures escape normal task observation |

<a id="task-programming"></a>
## 8.2 Task Programming

**Simplest Definition:** Task programming composes operations through completion handles, scheduling, cancellation, and exception propagation.

**How to Explain in an Interview:** I use tasks to express dependencies and ownership rather than manually controlling threads. Independent operations can start before I await their combined completion; dependent operations await their inputs first. I choose explicit cancellation and failure policies and avoid launching more work than the system can sustain. The trade-off is that combinators coordinate existing operations rather than providing automatic throttling, cancellation, or cleanup. A correct workflow owns every started task and waits for it to settle even when another task fails first.

**Real-World Analogy or Example:** Start two independent preparation steps and assemble the result only when both are ready.

**Implementation Details:**
```csharp
Task<int> stock = ReadNumberAsync(5);
Task<int> reserved = ReadNumberAsync(2);
int[] values = await Task.WhenAll(stock, reserved);
Console.WriteLine(values[0] - values[1]); // 3
static async Task<int> ReadNumberAsync(int value)
{
    await Task.Delay(10);
    return value;
}
```
Both calls are started before either is awaited. Concurrency here overlaps waiting; it does not demonstrate CPU parallelism.

<a id="task-run"></a>
### Task.Run

**Simplest Definition:** `Task.Run` queues work to the ThreadPool and returns a task representing its completion.

**How to Explain in an Interview:** Task.Run is useful for offloading bounded CPU-heavy work from a responsiveness-sensitive caller, such as a UI thread. It is not required for naturally asynchronous I/O, which should be awaited directly. On a server, wrapping CPU work does not create more CPU capacity and can add scheduling overhead or contribute to pool pressure. Its cancellation token can prevent queued work from starting, but running delegates must cooperate. The trade-off is scheduler overhead, thread-pool usage, and the need to bound parallel CPU workloads.

**Real-World Analogy or Example:** Ask a worker to compute a checksum while the caller remains free to handle input.

**Implementation Details:**
```csharp
using var cts = new CancellationTokenSource();
CancellationToken token = cts.Token;
long sum = await Task.Run(() =>
{
    long result = 0;
    for (int i = 1; i <= 100_000; i++)
    {
        if (i % 1024 == 0) token.ThrowIfCancellationRequested();
        result += (long)i * i;
    }
    return result;
}, token);
Console.WriteLine(sum);
```
Cancellation does not forcibly interrupt the loop. Await true I/O APIs directly rather than adding a `Task.Run` wrapper around them.

<a id="task-whenall"></a>
### Task.WhenAll

**Simplest Definition:** `Task.WhenAll` creates a task that completes after all supplied tasks have completed.

**How to Explain in an Interview:** WhenAll joins existing tasks without blocking the caller's thread. For generic tasks it returns results in input order, not completion order, and it waits for all inputs even if one faults. I use it for independent operations that must all settle. The trade-off is that it neither throttles nor cancels siblings. Await normally propagates one failure, while the combined task's Exception stores aggregated faults, so I retain that task when I need to inspect every error and still observe the whole group.

**Real-World Analogy or Example:** Collect every inspection report, including both failed inspections, before closing the inspection batch.

**Implementation Details:**
```csharp
Task<int>[] tasks = [WorkAsync(1), WorkAsync(2), WorkAsync(0)];
Task<int[]> all = Task.WhenAll(tasks);
try
{
    int[] results = await all;
    Console.WriteLine(string.Join(", ", results));
}
catch (Exception)
{
    if (all.Exception is { } aggregate)
        foreach (Exception error in aggregate.Flatten().InnerExceptions)
            Console.WriteLine(error.Message);
    else
        Console.WriteLine("The group was canceled.");
}
static async Task<int> WorkAsync(int id)
{
    await Task.Delay(10);
    if (id > 0) throw new InvalidOperationException($"Failure {id}");
    return id;
}
```
Faults take precedence over cancellation in the combined status; otherwise any cancellation makes the group canceled. An empty input completes successfully with an empty result array.

<a id="task-whenany"></a>
### Task.WhenAny

**Simplest Definition:** `Task.WhenAny` completes with the first supplied task to finish, regardless of that task's outcome.

**How to Explain in an Interview:** WhenAny tells me which task completed first, but I must await that returned task to retrieve its result or observe its failure. It does not choose the first successful result and does not cancel or observe remaining tasks automatically. I use it for races, timeouts, and completion-order processing with an explicit loser policy. The trade-off is lifetime complexity: if I cancel losers, they still need to cooperate and be observed. A robust race drains all started work before disposing shared resources.

**Real-World Analogy or Example:** Take the first of two estimates, withdraw the other request, and wait for its cancellation acknowledgment.

**Implementation Details:**
```csharp
using var cts = new CancellationTokenSource();
Task<string>[] tasks = [OfferAsync("A", 10, cts.Token), OfferAsync("B", 40, cts.Token)];
Task<string> winner = await Task.WhenAny(tasks);
try
{
    Console.WriteLine(await winner);
}
finally
{
    cts.Cancel();
    foreach (Task<string> task in tasks)
    {
        try { await task; }
        catch (OperationCanceledException) when (cts.IsCancellationRequested) { }
        catch (Exception error) { Console.WriteLine($"Observed: {error.Message}"); }
    }
}
static async Task<string> OfferAsync(string name, int delay, CancellationToken token)
{
    await Task.Delay(delay, token);
    return name;
}
```
The winning task could already be faulted or canceled. Canceling a token cannot stop a loser that ignores it; this example's operations honor cancellation.

<a id="cancellationtoken"></a>
### CancellationToken

**Simplest Definition:** A `CancellationToken` communicates a cooperative request to stop an operation.

**How to Explain in an Interview:** Cancellation is a protocol, not thread termination. The owner requests cancellation through a CancellationTokenSource, and operations observe its token through cancellable APIs or explicit checks. I pass tokens down the call chain and treat expected OperationCanceledException separately from failures. I use cancellation for deadlines, user requests, and shutdown. The trade-off is that every layer must cooperate and still release resources correctly. Disposing the token source does not request cancellation, and cancellation alone does not mean the work has already stopped.

**Real-World Analogy or Example:** A stop-work notice asks a worker to reach a safe stopping point and tidy up.

**Implementation Details:**
```csharp
using var cts = new CancellationTokenSource();
cts.Cancel(); // Deterministic canceled path.
try { await ProcessAsync(cts.Token); }
catch (OperationCanceledException) when (cts.IsCancellationRequested)
{
    Console.WriteLine("Canceled and cleaned up.");
}
static async Task ProcessAsync(CancellationToken token)
{
    using var buffer = new MemoryStream();
    try
    {
        token.ThrowIfCancellationRequested();
        await Task.Delay(20, token);
        buffer.WriteByte(1);
    }
    finally { Console.WriteLine("Cleanup runs even on cancellation."); }
}
```
`CancelAfter` provides a cooperative deadline, not forced termination. Await work before disposing resources it may still be using; cleanup may need its own non-canceled policy.

<a id="async-exceptions"></a>
### Exception Handling in Async

**Simplest Definition:** Failures from task-returning async methods are observed by awaiting their returned tasks.

**How to Explain in an Interview:** In a normal async Task method, unhandled exceptions fault the returned task. I place try and catch around the await, not just around starting the operation, and use finally or using for cleanup across suspension. I distinguish expected cancellation from actual failures and preserve stack traces with a bare throw when rethrowing. The trade-off is that detached tasks can hide errors and async void follows different exception delivery rules. For groups, I also inspect combined task faults when every failure matters.

**Real-World Analogy or Example:** A delayed processing error appears when you collect the result, so the collection step needs the safety net.

**Implementation Details:**
```csharp
try { await ParseAsync("not-a-number"); }
catch (FormatException error) { Console.WriteLine(error.Message); }
finally { Console.WriteLine("Caller cleanup"); }
static async Task<int> ParseAsync(string text)
{
    await Task.Delay(10);
    return int.Parse(text);
}
```
A non-async method that returns a task can still throw synchronously before returning it. Put both invocation and await inside the intended exception-handling scope.

<a id="configureawait"></a>
### ConfigureAwait

**Simplest Definition:** `ConfigureAwait(false)` avoids requesting the captured synchronization context or nondefault task scheduler for an await continuation.

**How to Explain in an Interview:** By default, Task await tries to resume through an applicable captured context or scheduler. ConfigureAwait false tells that await not to require it, which is useful in context-independent library code. It does not force a new thread, guarantee a ThreadPool continuation, or suppress ExecutionContext such as AsyncLocal values. I preserve context when I must touch UI state. The trade-off is losing affinity, and using it in one method is not a reliable global fix for callers that block on asynchronous code.

**Real-World Analogy or Example:** A library says the next step can happen at any available desk, not necessarily the original desk.

**Implementation Details:**
```csharp
Console.WriteLine(await ReadLibraryValueAsync());
static async Task<int> ReadLibraryValueAsync()
{
    await Task.Delay(10).ConfigureAwait(false);
    return 42;
}
```
Console apps and ASP.NET Core normally have no custom `SynchronizationContext`; there may be no affinity to avoid. An already completed await can continue inline even with `false`.

<a id="multithreading"></a>
## 8.3 Multithreading

**Simplest Definition:** Multithreading uses multiple threads of execution within one process.

**How to Explain in an Interview:** Threads enable overlapping execution and potentially parallel CPU execution on multiple cores, while async primarily describes nonblocking composition. I normally use tasks and parallel APIs rather than managing raw threads, choosing dedicated threads only for specific lifetime or affinity needs. Shared mutable state requires synchronization regardless of the API that starts work. The trade-off is memory, scheduling overhead, contention, and nondeterminism, so adding threads does not guarantee faster code and can make a small workload slower or less reliable.

**Real-World Analogy or Example:** Two workers calculate independent subtotals and combine them after both finish.

**Implementation Details:**
```csharp
Task<int> left = Task.Run(() => Enumerable.Range(1, 1000).Sum());
Task<int> right = Task.Run(() => Enumerable.Range(1001, 1000).Sum());
int[] parts = await Task.WhenAll(left, right);
Console.WriteLine(parts.Sum()); // 2001000
```
These small jobs illustrate independence, not a recommended optimization. Parallel execution depends on scheduler decisions and available processors.

<a id="thread"></a>
### Thread

**Simplest Definition:** `Thread` represents a managed thread with its own execution stack and scheduling identity.

**How to Explain in an Interview:** A raw Thread gives explicit control over a dedicated execution path, including starting and joining it and choosing background behavior. I reserve it for specialized blocking loops, affinity, or dedicated-thread requirements rather than ordinary asynchronous I/O. Unlike tasks, raw threads do not naturally package results and exceptions for awaiting. The trade-off is higher management cost and stack resources. Foreground threads keep a process alive; background threads do not, so critical cleanup cannot depend on a background thread surviving process shutdown.

**Real-World Analogy or Example:** Hire a dedicated worker and wait for that worker to finish before closing the office.

**Implementation Details:**
```csharp
int result = 0;
Exception? failure = null;
var worker = new Thread(() =>
{
    try { result = Enumerable.Range(1, 100).Sum(); }
    catch (Exception error) { failure = error; }
});
worker.Start();
worker.Join();
if (failure is not null) throw new InvalidOperationException("Worker failed.", failure);
Console.WriteLine(result); // 5050
```
`Join` blocks and provides completion synchronization. Do not rely on unhandled thread exceptions being captured in a task; use cooperative cancellation rather than aborting threads.

<a id="threadpool"></a>
### ThreadPool

**Simplest Definition:** The ThreadPool manages reusable background threads for short pieces of scheduled work.

**How to Explain in an Interview:** The ThreadPool amortizes thread creation and adjusts workers to service queued work, including many task continuations. I usually access it through Task.Run or higher-level APIs rather than queueing callbacks directly. Pool threads are background threads, so queued work does not keep a process alive. The trade-off is shared capacity: blocking many workers can cause starvation and delayed continuations. I avoid long blocking waits and use naturally asynchronous APIs where available, while explicitly owning completion for work whose result or failure matters.

**Real-World Analogy or Example:** A shared team takes short jobs from a queue instead of hiring a new worker for every request.

**Implementation Details:**
```csharp
var completion = new TaskCompletionSource<int>(
    TaskCreationOptions.RunContinuationsAsynchronously);
bool queued = ThreadPool.QueueUserWorkItem(_ =>
{
    try { completion.SetResult(6 * 7); }
    catch (Exception error) { completion.TrySetException(error); }
});
if (!queued) throw new InvalidOperationException("Could not queue work.");
Console.WriteLine(await completion.Task); // 42
```
Awaiting completion keeps this console workflow alive. `RunContinuationsAsynchronously` prevents consumer continuations from running inline inside the completion call.

<a id="parallel-for"></a>
### Parallel.For

**Simplest Definition:** `Parallel.For` runs iterations of an indexed loop with possible parallel CPU execution.

**How to Explain in an Interview:** Parallel.For partitions indexed work and synchronously waits for participating iterations to finish. I use it for independent CPU-bound transformations with enough work per item to justify scheduling overhead. I bound degree of parallelism where appropriate and avoid unsynchronized shared accumulation. It is not an asynchronous loop and does not guarantee iteration order or one thread per iteration. The trade-off is coordination overhead and contention, so I benchmark against a normal for loop and do not pass an async lambda to this API.

**Real-World Analogy or Example:** Workers independently calculate squares for different numbered rows of a worksheet.

**Implementation Details:**
```csharp
int[] squares = new int[1000];
var options = new ParallelOptions { MaxDegreeOfParallelism = 2 };
Parallel.For(0, squares.Length, options, i =>
{
    squares[i] = i * i;
});
Console.WriteLine(squares[999]); // 998001
```
Each iteration owns a distinct array slot. Exceptions can be aggregated; cancellation uses `ParallelOptions.CancellationToken`. An async lambda would become async void and escape normal loop completion tracking.

<a id="parallel-foreach"></a>
### Parallel.ForEach

**Simplest Definition:** `Parallel.ForEach` processes source elements with possible parallel execution and waits synchronously for completion.

**How to Explain in an Interview:** Parallel.ForEach applies CPU work to independent elements without requiring an indexed range. I use it when the workload is substantial and order is unimportant, and collect results in thread-safe storage or per-partition accumulators. It is distinct from Parallel.ForEachAsync, which accepts asynchronous bodies and supports bounded asynchronous concurrency. The trade-off is scheduling and synchronization overhead, plus nondeterministic completion order. I never assume a normal List is safe for concurrent Add calls or use async void lambdas with the synchronous overload.

**Real-World Analogy or Example:** Multiple inspectors independently score packages, recording each score under its package number.

**Implementation Details:**
```csharp
string[] items = ["alpha", "beta", "gamma"];
var lengths = new ConcurrentDictionary<string, int>(StringComparer.Ordinal);
Parallel.ForEach(items, new ParallelOptions { MaxDegreeOfParallelism = 2 },
    item => lengths[item] = item.Length);
foreach (string item in items)
    Console.WriteLine($"{item}: {lengths[item]}");
```
Output is read in source order only after all processing completes. For real async I/O use `Parallel.ForEachAsync` with cancellation and an explicit concurrency limit, not this synchronous API.

<a id="lock"></a>
### lock

**Simplest Definition:** `lock` grants one thread at a time access to a critical section guarded by the same object.

**How to Explain in an Interview:** A lock protects a shared invariant, not just an individual variable. In the C# 12 object-lock model it uses Monitor entry and exit, with compiler-generated exception-safe release. I use a private stable gate and keep critical sections short, including related reads and writes under the same gate. The trade-off is blocking and contention, plus possible deadlocks with inconsistent lock ordering. I never await inside lock, lock on publicly accessible objects, or assume locking one writer makes unlocked readers safe.

**Real-World Analogy or Example:** Only one cashier can update a shared cash drawer balance at a time.

**Implementation Details:**
```csharp
object gate = new();
int balance = 0;
Task[] workers = Enumerable.Range(0, 4).Select(_ => Task.Run(() =>
{
    for (int i = 0; i < 1000; i++)
        lock (gate) { balance++; }
})).ToArray();
await Task.WhenAll(workers);
lock (gate) { Console.WriteLine(balance); } // 4000
```
Exceptions release the lock, but do not roll back partially changed state. Validate before mutating, or restore invariants explicitly before leaving a failed operation.

<a id="monitor"></a>
### Monitor

**Simplest Definition:** `Monitor` supplies object-based mutual exclusion plus condition waiting and signaling.

**How to Explain in an Interview:** Monitor is the lower-level mechanism behind object locking and adds timed acquisition, Wait, and Pulse. Wait releases the monitor while waiting and reacquires it before returning; Pulse only signals a waiter and does not transfer ownership immediately. I use it when synchronous condition coordination genuinely needs these features. The trade-off is manual protocol complexity: I recheck conditions in a loop and always release only successfully acquired locks in finally. For asynchronous coordination, I choose an awaitable primitive rather than blocking a thread.

**Real-World Analogy or Example:** A worker waits for a bin to become ready, then rechecks it after being called back.

**Implementation Details:**
```csharp
object gate = new();
bool ready = false;
Task producer = Task.Run(() =>
{
    lock (gate)
    {
        ready = true;
        Monitor.PulseAll(gate);
    }
});
bool taken = false;
try
{
    Monitor.Enter(gate, ref taken);
    while (!ready)
        if (!Monitor.Wait(gate, TimeSpan.FromSeconds(2)))
            throw new TimeoutException("Producer did not signal in time.");
    Console.WriteLine("Ready");
}
finally
{
    if (taken) Monitor.Exit(gate);
}
await producer;
```
Monitor ownership is thread-affine; do not await between `Enter` and `Exit`. Signals are not stored for future waiters, so the protected condition—not the pulse—is the source of truth.

<a id="semaphoreslim"></a>
### SemaphoreSlim

**Simplest Definition:** `SemaphoreSlim` limits simultaneous access through a count of available permits and supports asynchronous waiting.

**How to Explain in an Interview:** SemaphoreSlim is useful for throttling concurrency or protecting an async critical section with a single permit. WaitAsync can suspend without blocking a thread, and Release returns a permit after protected work finishes. I place try and finally only after successful acquisition so cancellation while waiting cannot cause an extra release. The trade-off is that it does not enforce thread ownership or reentrancy, and permits can leak if cleanup is wrong. I dispose it only after every user has completed.

**Real-World Analogy or Example:** Two available service desks allow at most two customers to be served simultaneously.

**Implementation Details:**
```csharp
using var slots = new SemaphoreSlim(2, 2);
using var cts = new CancellationTokenSource();
Task[] jobs = Enumerable.Range(1, 5).Select(ProcessAsync).ToArray();
await Task.WhenAll(jobs);
async Task ProcessAsync(int id)
{
    await slots.WaitAsync(cts.Token);
    try
    {
        await Task.Delay(10, cts.Token);
        Console.WriteLine($"Finished {id}");
    }
    finally { slots.Release(); }
}
```
For a timeout overload returning `bool`, enter the release-owning region only when the result is true. The semaphore bounds active bodies, not the number of tasks created from an enormous source.

<a id="concurrent-collections"></a>
### Concurrent Collections

**Simplest Definition:** Concurrent collections provide thread-safe operations for common shared data structures.

**How to Explain in an Interview:** ConcurrentDictionary, ConcurrentQueue, and related types protect their own operations, reducing the need for external locking around individual updates. I use them for shared lookup state and producer-consumer handoff. Their thread safety does not make a sequence of operations atomic or make stored mutable objects safe. A critical detail is that ConcurrentDictionary factories can execute more than once because user delegates run outside internal locks. The trade-off is synchronization overhead and weaker whole-workflow guarantees, so factories should be pure or explicitly coordinated.

**Real-World Analogy or Example:** Several workers safely record counts in the same directory without corrupting its structure.

**Implementation Details:**
```csharp
var counts = new ConcurrentDictionary<string, int>(StringComparer.Ordinal);
Parallel.For(0, 1000, _ =>
    counts.AddOrUpdate("processed", 1, (_, old) => old + 1));
Console.WriteLine(counts["processed"]); // 1000
var cache = new ConcurrentDictionary<string, Lazy<int>>(StringComparer.Ordinal);
int value = cache.GetOrAdd("answer", _ => new Lazy<int>(
    () => 42, LazyThreadSafetyMode.ExecutionAndPublication)).Value;
Console.WriteLine(value);
```
Update delegates may retry, so do not send messages or charge money inside them. Multiple `Lazy` wrappers may be created; the retained wrapper coordinates its own initialization, assuming no concurrent removal/replacement policy.

<a id="advanced-concurrency"></a>
## 8.4 Advanced Concurrency

**Simplest Definition:** Advanced concurrency coordinates interleaved operations while preserving invariants, progress, and resource lifetimes.

**How to Explain in an Interview:** I reason about concurrency through ownership, shared state, and dependencies rather than assuming a particular thread schedule. Correct code must preserve invariants under interleaving, avoid cycles in resource acquisition, and observe completion and failure of every owned operation. I use immutability, atomic operations, or narrowly scoped synchronization to simplify the design. The trade-off is throughput versus coordination cost and complexity. Async streams add another lifetime boundary because producers run during enumeration and must support cancellation and disposal when consumers stop early.

**Real-World Analogy or Example:** Several checkout stations share stock, but each sale must reserve stock consistently and release its reservation on failure.

**Implementation Details:**
```csharp
using var gate = new SemaphoreSlim(1, 1);
int stock = 2;
Task<bool>[] attempts = Enumerable.Range(0, 3).Select(_ => ReserveAsync()).ToArray();
bool[] results = await Task.WhenAll(attempts);
Console.WriteLine(results.Count(success => success)); // 2
async Task<bool> ReserveAsync()
{
    await gate.WaitAsync();
    try
    {
        if (stock == 0) return false;
        stock--;
        return true;
    }
    finally { gate.Release(); }
}
```
The check and decrement form one critical section. A local semaphore cannot coordinate stock across multiple processes; distributed consistency needs a suitable shared transactional mechanism.

<a id="race-conditions"></a>
### Race Conditions

**Simplest Definition:** A race condition occurs when correctness depends on the timing of interleaved operations.

**How to Explain in an Interview:** A race is broader than two simultaneous writes: any check-then-act sequence can become invalid if another operation changes state between its steps. Even increment is a read-modify-write operation rather than an automatically atomic update. I use Interlocked for simple atomic transitions and locks for invariants spanning multiple fields. The trade-off is choosing the smallest synchronization that still protects the complete rule. Timing-based tests may miss races, so I reason about allowed interleavings rather than treating a passing stress test as proof.

**Real-World Analogy or Example:** Two ticket agents both see one seat available unless checking and reserving are coordinated.

**Implementation Details:**
```csharp
int processed = 0;
Task[] workers = Enumerable.Range(0, 4).Select(_ => Task.Run(() =>
{
    for (int i = 0; i < 1000; i++)
        Interlocked.Increment(ref processed);
})).ToArray();
await Task.WhenAll(workers);
Console.WriteLine(processed); // 4000
```
`Interlocked.Increment` fixes this single-counter update. It does not make an associated collection update or a multi-field balance transfer part of the same atomic operation.

<a id="deadlocks"></a>
### Deadlocks

**Simplest Definition:** A deadlock is a dependency cycle in which operations cannot progress because each waits for something held or required by another.

**How to Explain in an Interview:** Deadlocks can involve locks, semaphores, or synchronization contexts. A classic async example is a UI or older ASP.NET request thread blocking on Result while the awaited continuation needs that context. ASP.NET Core normally lacks that context, so the identical context cycle is not typical there, although blocking can still cause starvation and other deadlocks remain possible. I use async all the way and consistent resource ordering. The trade-off is architectural discipline; ConfigureAwait false in one location cannot guarantee that blocking callers are safe.

**Real-World Analogy or Example:** Two transfers must acquire account gates in the same order, rather than each holding one and waiting for the other.

**Implementation Details:**
```csharp
object firstGate = new(), secondGate = new();
int left = 100, right = 100;
Task[] transfers = Enumerable.Range(0, 10).Select(_ => Task.Run(() =>
{
    lock (firstGate)
    lock (secondGate)
    {
        left--;
        right++;
    }
})).ToArray();
await Task.WhenAll(transfers);
Console.WriteLine($"{left}, {right}"); // 90, 110
```
Every path needing both gates must follow the same order, including reverse transfers. Avoid calling unknown user code while holding locks; it may acquire another resource or reenter unexpectedly.

<a id="thread-safety"></a>
### Thread Safety

**Simplest Definition:** Thread safety means an API preserves its documented behavior when used concurrently as allowed by its contract.

**How to Explain in an Interview:** I evaluate thread safety at the level of the complete operation and its invariants, not by whether individual fields are easy to read. Immutable data, confinement, and consistent locking are common strategies. I use a thread-safe collection for its own operations but still protect compound workflows and mutable values separately. The trade-off is synchronization and allocation cost versus a simpler correctness argument. Safe publication and visibility also matter, so I avoid unsynchronized reads of state that other threads update under a lock.

**Real-World Analogy or Example:** A bank exposes an atomic transfer rather than asking callers to adjust two balances independently.

**Implementation Details:**
```csharp
var ledger = new Ledger();
await Task.WhenAll(Enumerable.Range(0, 20).Select(_ => Task.Run(() => ledger.Transfer(1))));
Console.WriteLine(ledger.Snapshot()); // (80, 120)
sealed class Ledger
{
    private readonly object gate = new();
    private int debit = 100, credit = 100;
    public void Transfer(int amount)
    {
        lock (gate)
        {
            if (amount <= 0 || debit < amount)
                throw new ArgumentOutOfRangeException(nameof(amount));
            int nextCredit = checked(credit + amount);
            debit -= amount;
            credit = nextCredit;
        }
    }
    public (int Debit, int Credit) Snapshot()
    {
        lock (gate) { return (debit, credit); }
    }
}
```
The snapshot uses the same gate as mutation. Computing the checked credit before changing either field prevents overflow from leaving a half-applied transfer.

<a id="synchronization"></a>
### Synchronization

**Simplest Definition:** Synchronization coordinates access, ordering, and visibility between concurrent operations.

**How to Explain in an Interview:** Synchronization covers more than mutual exclusion: it can express completion, signal readiness, limit concurrency, and publish results safely. I choose a primitive based on the actual requirement, such as lock for a short synchronous invariant, SemaphoreSlim for async throttling, or TaskCompletionSource for an awaitable signal. The trade-off is contention, blocking, or protocol complexity. A signal is not automatically a queue, and volatile alone cannot make compound updates atomic. Clear ownership and completion rules are usually more valuable than adding primitives reactively.

**Real-World Analogy or Example:** A worker waits for a one-time opening signal before processing a finite batch.

**Implementation Details:**
```csharp
var ready = new TaskCompletionSource<bool>(
    TaskCreationOptions.RunContinuationsAsynchronously);
Task<int> consumer = ConsumeAsync();
ready.SetResult(true);
Console.WriteLine(await consumer); // 3
async Task<int> ConsumeAsync()
{
    await ready.Task;
    return new[] { 10, 20, 30 }.Length;
}
```
This is a one-shot signal; it cannot be reset. Use `TrySetResult` when multiple producers may signal, and `SetException` or `SetCanceled` to propagate the corresponding completion state.

| Requirement | Typical primitive | Main caution |
|---|---|---|
| One atomic counter update | Interlocked | Not a multi-field transaction |
| Synchronous critical section | lock / Monitor | Blocks; never await while held |
| Async critical section or throttle | SemaphoreSlim | Release only acquired permits |
| One-shot awaitable signal | TaskCompletionSource | Complete once; own all failure paths |
| Concurrent key operations | ConcurrentDictionary | Factories may run repeatedly |

<a id="iasyncenumerable-of-t"></a>
### IAsyncEnumerable&lt;T&gt;

**Simplest Definition:** `IAsyncEnumerable<T>` represents a sequence whose next element can be obtained asynchronously.

**How to Explain in an Interview:** IAsyncEnumerable of T is the pull-based contract behind await foreach. Its enumerator exposes MoveNextAsync, allowing the producer to wait between elements without blocking the consumer's thread. I use it for incremental data delivery when returning one fully materialized list would increase latency or memory. The trade-off is that work and failures occur during enumeration, and resources stay alive until enumeration ends or disposal occurs. Cancellation must flow to the enumerator and producer; it is not automatically enforced on operations that ignore the token.

**Real-World Analogy or Example:** Receive readings one at a time from a finite simulated sensor rather than waiting for the entire batch.

**Implementation Details:**
```csharp
using var cts = new CancellationTokenSource();
await foreach (int reading in ReadingsAsync().WithCancellation(cts.Token))
    Console.WriteLine(reading);
static async IAsyncEnumerable<int> ReadingsAsync(
    [EnumeratorCancellation] CancellationToken token = default)
{
    for (int i = 1; i <= 3; i++)
    {
        await Task.Delay(10, token);
        yield return i;
    }
}
```
`EnumeratorCancellation` lets the token supplied through enumeration reach this async iterator parameter. Await foreach disposes the enumerator, including on `break`; do not call concurrent `MoveNextAsync` operations on the same enumerator.

<a id="async-streams"></a>
### Async Streams

**Simplest Definition:** Async streams use asynchronous iteration to produce and consume values incrementally over time.

**How to Explain in an Interview:** Async streams combine async iterators, yield return, and await foreach into a convenient incremental pipeline. I use them for reading records or producing paged results without accumulating the whole dataset. Pull-based consumption naturally limits requests for the next item, but it does not guarantee that the producer or provider avoids internal prefetching or buffering. The trade-off is a longer-lived producer and resource scope. I propagate cancellation, preserve disposal on early exit, and avoid assuming the BCL includes every synchronous LINQ operator for async sequences.

**Real-World Analogy or Example:** Read a report line by line and close it as soon as the requested preview is complete.

**Implementation Details:**
```csharp
using var cts = new CancellationTokenSource();
int seen = 0;
await foreach (string line in LinesAsync(cts.Token))
{
    Console.WriteLine(line);
    if (++seen == 2) break;
}
static async IAsyncEnumerable<string> LinesAsync(
    [EnumeratorCancellation] CancellationToken token = default)
{
    using var bytes = new MemoryStream(Encoding.UTF8.GetBytes("one\ntwo\nthree\n"));
    using var reader = new StreamReader(bytes);
    try
    {
        while (await reader.ReadLineAsync(token) is { } line)
        {
            token.ThrowIfCancellationRequested();
            yield return line;
        }
    }
    finally { Console.WriteLine("Iterator cleanup"); }
}
```
The memory stream keeps the example self-contained; reads may complete synchronously. Breaking the loop triggers iterator disposal and cleanup. Streaming a real file still requires holding the file open for the duration of enumeration.
