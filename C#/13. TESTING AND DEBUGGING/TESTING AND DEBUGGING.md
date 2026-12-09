Notes are prepared by Harshal Dhake

<pre>
<a href="#t-root">13. TESTING AND DEBUGGING</a>
│   │
│   ├── <a href="#t-debugging">13.1 Debugging</a>
│   │   ├── <a href="#t-breakpoints">Breakpoints</a>
│   │   ├── <a href="#t-stepping">Step Into / Step Over</a>
│   │   ├── <a href="#t-watch">Watch Window</a>
│   │   ├── <a href="#t-exceptions">Exception Debugging</a>
│   │   └── <a href="#t-logging">Logging</a>
│   │
│   ├── <a href="#t-unit">13.2 Unit Testing</a>
│   │   ├── <a href="#t-xunit">xUnit</a>
│   │   ├── <a href="#t-nunit">NUnit</a>
│   │   ├── <a href="#t-mstest">MSTest</a>
│   │   ├── <a href="#t-moq">Moq</a>
│   │   ├── <a href="#t-mocking">Mocking Dependencies</a>
│   │   └── <a href="#t-coverage">Test Coverage</a>
│   │
│   └── <a href="#t-advanced">13.3 Advanced Testing</a>
│       ├── <a href="#t-integration">Integration Testing</a>
│       ├── <a href="#t-api">API Testing</a>
│       ├── <a href="#t-tdd">Test-Driven Development</a>
│       └── <a href="#t-performance">Performance Testing</a>
│
</pre>

<a id="t-root"></a>
# 13. TESTING AND DEBUGGING

**Simplest Definition:** Testing checks observable behavior against expectations; debugging investigates why observed behavior differs from those expectations.

**How to Explain in an Interview:** I treat testing and debugging as complementary feedback loops. Tests make expectations repeatable, while debugging helps me investigate a specific mismatch using evidence rather than guesses. I start with a small reproducible case, inspect the relevant state, fix the cause, and add a regression test at the appropriate boundary. Unit tests provide quick feedback, integration tests check real wiring, and performance tests investigate cost. The trade-off is confidence versus maintenance and execution time, so each test should protect a meaningful behavior.

**Real-World Analogy or Example:** A checkout rounding defect is reproduced in a small calculator before its fix is protected by a regression test.

**Implementation Details:** Baseline: C# 12/.NET 8. Every C# block stands alone; do not concatenate fixtures with duplicate names. Debugging and stopwatch blocks are console `Program.cs` examples; test blocks are complete subject-plus-fixture source files in a `net8.0` test project. Imports are explicit. No packages are installed by these notes.

For all xUnit examples, use **xUnit 2** packages `xunit`, `xunit.runner.visualstudio`, and `Microsoft.NET.Test.Sdk`. NUnit/MSTest/Moq and API-specific requirements are stated locally. Keep runners/adapters compatible with the selected framework major version.

```csharp
using System;
using Xunit;

public sealed class PriceCalculator
{
    public decimal AddTax(decimal net)
    {
        if (net < 0) throw new ArgumentOutOfRangeException(nameof(net));
        return decimal.Round(net * 1.20m, 2, MidpointRounding.AwayFromZero);
    }
}

public sealed class PriceCalculatorTests
{
    [Fact]
    public void AddTax_RoundsHalfCentAwayFromZero()
        => Assert.Equal(0.05m, new PriceCalculator().AddTax(0.0375m));
}
```

The tax-inclusive amount is `0.045m`, a true midpoint that rounds to `0.05m` with the selected policy. Always verify the arithmetic behind test names and expectations.

```mermaid
flowchart LR
    A[Observed failure] --> B[Minimal reproduction]
    B --> C[Inspect evidence]
    C --> D[Fix cause]
    D --> E[Regression test]
    E --> F[Run relevant checks]
```

<a id="t-debugging"></a>
## 13.1 Debugging

**Simplest Definition:** Debugging is the systematic process of locating and explaining a defect from reproducible observations.

**How to Explain in an Interview:** I begin debugging by stating what I expected, what happened, and the smallest input that reproduces the difference. Then I form a hypothesis and inspect a narrow execution path with breakpoints, logs, or exception settings. I change one thing at a time and verify the result with a test rather than assuming the disappearance of a symptom proves a fix. The trade-off is interactive visibility versus perturbing timing and state, especially for concurrent or optimized code.

**Real-World Analogy or Example:** An average calculation returns `1` for the inputs `1` and `2`; inspecting operand types reveals integer division.

**Implementation Details:** Console example; BCL only. Compare `broken` and `correct` in a debugger.

```csharp
using System;

int sum = 3;
int count = 2;
double broken = sum / count;
double correct = (double)sum / count;
Console.WriteLine($"Observed: {broken}; expected: {correct}");
```

Assigning an integer result to `double` does not recover the lost fractional part. Use Debug builds for convenient stepping; reproduce timing or optimization problems in the relevant Release configuration too. Inspect symbols, source version, inputs, and environment before blaming the runtime.

<a id="t-breakpoints"></a>
### Breakpoints

**Simplest Definition:** A breakpoint asks the debugger to pause execution at a location or when a configured condition occurs.

**How to Explain in an Interview:** I set breakpoints where an invariant first becomes questionable, not simply where the final failure appears. Conditional breakpoints help isolate a particular record, and hit counts help investigate repeated execution. Tracepoints can record state without stopping every time, although they still affect performance. I verify that symbols match the running binary if a breakpoint does not bind. The trade-off is precise visibility versus changed timing, so I avoid drawing concurrency conclusions from an execution that pauses threads differently.

**Real-World Analogy or Example:** Pause only on the first negative quantity in a batch rather than stepping through every valid entry.

**Implementation Details:** Console example; place a conditional breakpoint on `total += quantity` with condition `quantity < 0`.

```csharp
using System;

int[] quantities = { 2, 4, -1, 3 };
int total = 0;
foreach (int quantity in quantities)
{
    total += quantity;
}
Console.WriteLine(total);
```

The sample deliberately contains bad input to investigate; it does not claim to validate quantities. Conditions should be cheap and side-effect free. Optimized code can move or eliminate sequence points. IDE-specific shortcuts vary; breakpoint concepts are independent of shortcut bindings.

<a id="t-stepping"></a>
### Step Into / Step Over

**Simplest Definition:** Step Into follows a call into its implementation; Step Over executes that call while remaining in the current source context.

**How to Explain in an Interview:** I step over code whose contract I already trust and step into the method where I need to examine how a result is produced. Step Out helps return to the caller after I have enough evidence. This keeps investigation focused instead of walking through framework internals unnecessarily. Async continuations and optimized code can make source-level stepping less linear than the source suggests. The trade-off is detail versus speed, and stepping does not replace understanding the call stack and current thread.

**Real-World Analogy or Example:** Step over a console write but step into the discount function to inspect its threshold decision.

**Implementation Details:** Console example; break on `decimal total = ...`, then compare stepping into and over `ApplyDiscount`.

```csharp
using System;

decimal total = ApplyDiscount(100m, 10);
Console.WriteLine(total);

static decimal ApplyDiscount(decimal price, int percent)
{
    decimal fraction = percent / 100m;
    return price * (1m - fraction);
}
```

The decimal literal avoids integer division. Just My Code, source availability, and symbol loading affect whether Step Into opens a method. In async code inspect awaited tasks and logical call stacks; the continuation may run on another thread.

<a id="t-watch"></a>
### Watch Window

**Simplest Definition:** A watch window evaluates selected variables or expressions while the debugger is paused.

**How to Explain in an Interview:** I use watches to compare a small set of values against a hypothesis as execution progresses. They are particularly useful for checking loop invariants and spotting the first state transition that becomes wrong. I prefer fields and simple expressions because evaluating a property or method can execute code and change program state. A displayed value is only a snapshot, not a synchronization guarantee. The trade-off is convenient inspection versus observer effects and potentially misleading views of optimized or concurrently changing state.

**Real-World Analogy or Example:** Watching a queue's count is safe, but evaluating a dequeue method consumes the very data being investigated.

**Implementation Details:** Console example; watch `queue.Count`, not `queue.Dequeue()`.

```csharp
using System;
using System.Collections.Generic;

var queue = new Queue<int>(new[] { 10, 20 });
while (queue.Count > 0)
{
    int current = queue.Dequeue();
    Console.WriteLine(current);
}
```

Method/property evaluation may be disabled or time out in some debugger contexts. Avoid watch expressions that perform IO, acquire locks, enumerate lazy sequences, or mutate collections. Locals being unavailable in optimized code does not necessarily mean their values never existed.

<a id="t-exceptions"></a>
### Exception Debugging

**Simplest Definition:** Exception debugging uses throw-site breaks, exception details, and call stacks to locate the origin and propagation of a failure.

**How to Explain in an Interview:** I distinguish breaking when an exception is thrown from breaking only when it is unhandled. A throw-site break can reveal the original bad state even if some upper layer catches the exception later. I inspect the type, inner exception, and stack before editing code. When rethrowing I preserve the original stack with bare throw. The trade-off is earlier evidence versus noise from expected exceptions, so I narrow debugger exception settings to the relevant type whenever possible.

**Real-World Analogy or Example:** A format failure is caught at a console boundary, but a first-chance break reveals the exact parser call that rejected the input.

**Implementation Details:** Console example; configure break-on-thrown for `FormatException`. The input intentionally exercises a handled failure.

```csharp
using System;
using System.Globalization;

try { Console.WriteLine(ParseQuantity("two")); }
catch (FormatException ex)
{
    Console.Error.WriteLine($"Rejected quantity: {ex.Message}");
}

static int ParseQuantity(string text)
{
    try { return int.Parse(text, CultureInfo.InvariantCulture); }
    catch (FormatException)
    {
        throw; // Do not use "throw ex;".
    }
}
```

The inner catch is only a stack-preservation demonstration; production code should omit a catch that adds no value. Use `TryParse` for routine invalid user input. Do not disable all exception breaks to hide one noisy type.

<a id="t-logging"></a>
### Logging

**Simplest Definition:** Logging records diagnostic events and context so behavior can be investigated without pausing a running program.

**How to Explain in an Interview:** I log events that help reconstruct a request or state transition, including correlation identifiers and useful failure context. I choose levels intentionally, avoid secrets and personal data, and prefer structured properties over strings that must later be parsed. Logging should support an operational question, not simply record every line of code. The trade-off is visibility versus cost, noise, and data exposure. I also avoid logging the same exception at every layer and make sure logging failures cannot silently redefine business success.

**Real-World Analogy or Example:** A batch log records the batch identifier and rejected item count, not the contents of customer records.

**Implementation Details:** BCL-only console demonstration using `Trace`; no logging package is required. `TRACE` keeps conditional calls active.

```csharp
#define TRACE
using System;
using System.Diagnostics;

using var listener = new ConsoleTraceListener();
Trace.Listeners.Add(listener);
try
{
    Guid batchId = Guid.NewGuid();
    Trace.TraceInformation("Batch {0}: started", batchId);
    Trace.TraceWarning("Batch {0}: rejectedCount={1}", batchId, 2);
    Trace.Flush();
}
finally
{
    Trace.Listeners.Remove(listener);
}
```

This formatted Trace text is not structured property storage. In an application using `Microsoft.Extensions.Logging`, use message templates such as `"Batch {BatchId} started"` with argument values and configure providers, retention, filtering, and redaction.

<a id="t-unit"></a>
## 13.2 Unit Testing

**Simplest Definition:** A unit test checks a small behavior in isolation from slow, nondeterministic, or externally owned dependencies.

**How to Explain in an Interview:** I write unit tests around observable contracts using arrange, act, and assert. A useful test has a focused reason to fail and stays independent of network services, shared databases, and wall-clock timing. I cover representative success, boundary, and failure cases rather than duplicating implementation details. Isolation does not mean mocking every object; pure collaborators can be real. The trade-off is fast localized feedback versus limited confidence in actual wiring, which integration tests must address separately.

**Real-World Analogy or Example:** A shipping rule is checked exactly at the free-shipping threshold without calling a courier service.

**Implementation Details:** Packages: `xunit` (2.x), `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; import `Xunit`. Complete independent fixture:

```csharp
using System;
using Xunit;

public sealed class ShippingRule
{
    public decimal Fee(decimal total)
    {
        if (total < 0) throw new ArgumentOutOfRangeException(nameof(total));
        return total >= 50m ? 0m : 5m;
    }
}

public sealed class ShippingRuleTests
{
    [Theory]
    [InlineData(49, 5)]
    [InlineData(50, 0)]
    public void Fee_ChangesAtThreshold(int total, int expected)
    {
        var rule = new ShippingRule();
        decimal actual = rule.Fee(total);
        Assert.Equal((decimal)expected, actual);
    }

    [Fact]
    public void Fee_RejectsNegativeTotal()
        => Assert.Throws<ArgumentOutOfRangeException>(
            () => new ShippingRule().Fee(-1m));
}
```

Use `dotnet test` in a prepared test project. Test order must not affect outcomes; avoid shared mutable static fixtures.

<a id="t-xunit"></a>
### xUnit

**Simplest Definition:** xUnit is a .NET testing framework using facts for individual cases and theories for parameterized cases.

**How to Explain in an Interview:** I use a fact for one specific behavior and a theory when several inputs should satisfy the same rule. In xUnit version two, each test case normally gets a new test-class instance, so constructor setup is per case rather than a shared global fixture. I use collection or class fixtures only when resource sharing is deliberate and safe. Async tests return Task and await the subject. The trade-off is concise tests and isolation versus fixture-lifetime complexity when expensive resources must be shared.

**Real-World Analogy or Example:** Several rounding inputs exercise the same price formatter without repeating the full test body.

**Implementation Details:** Packages: `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; import `Xunit`.

```csharp
using System;
using Xunit;

public sealed class WholePrice
{
    public int Round(decimal amount)
        => checked((int)decimal.Round(amount, 0, MidpointRounding.AwayFromZero));
}

public sealed class WholePriceTests
{
    private readonly WholePrice _subject = new();

    [Theory]
    [InlineData(14, 1)]
    [InlineData(15, 2)]
    [InlineData(-15, -2)]
    public void Round_UsesAwayFromZeroMidpoints(int tenths, int expected)
        => Assert.Equal(expected, _subject.Round(tenths / 10m));
}
```

Integer attribute inputs avoid decimal-attribute limitations. Tests in different collections may run concurrently; constructor isolation does not protect shared files or statics. xUnit 3 has different packages and some lifecycle APIs; do not mix versions blindly.

<a id="t-nunit"></a>
### NUnit

**Simplest Definition:** NUnit is an attribute-driven .NET testing framework with parameterized cases and a constraint-based assertion model.

**How to Explain in an Interview:** I use NUnit's test attributes to describe examples and its constraint assertions to express expected outcomes clearly. Setup and teardown hooks help manage resources, but fixture lifetime matters because tests can share an instance unless configured otherwise. I keep state per test or explicitly choose an instance-per-case lifecycle. Parallel execution requires additional care for external resources. The trade-off is a rich fixture model versus more lifecycle choices, so I prefer simple independent tests before introducing shared setup.

**Real-World Analogy or Example:** A capacity rule accepts the last available seat but rejects one seat beyond capacity.

**Implementation Details:** Packages: `NUnit` **4.x**, `NUnit3TestAdapter`, `Microsoft.NET.Test.Sdk`; import `NUnit.Framework`. Despite its name, a compatible NUnit3TestAdapter supports NUnit 4.

```csharp
using NUnit.Framework;

public sealed class CapacityRule
{
    public bool CanBook(int requested, int available)
        => requested > 0 && requested <= available;
}

[TestFixture]
[FixtureLifeCycle(LifeCycle.InstancePerTestCase)]
public sealed class CapacityRuleTests
{
    private readonly CapacityRule _subject = new();

    [TestCase(3, 3, true)]
    [TestCase(4, 3, false)]
    [TestCase(0, 3, false)]
    public void CanBook_RespectsCapacity(int requested, int available, bool expected)
        => Assert.That(_subject.CanBook(requested, available), Is.EqualTo(expected));
}
```

Use constraint assertions for NUnit 4 compatibility. With instance-per-case fixtures, one-time setup/teardown must be static. Do not enable parallelism over shared mutable resources without isolation.

<a id="t-mstest"></a>
### MSTest

**Simplest Definition:** MSTest is Microsoft's .NET test framework using test classes, test methods, data rows, and lifecycle attributes.

**How to Explain in an Interview:** I use MSTest when it fits the team's tooling and conventions, but I apply the same behavioral testing principles as with other frameworks. Data rows keep equivalent examples together, and test initialization provides per-test setup when needed. I avoid relying on execution order and keep cleanup reliable even after assertions fail. Async tests return Task instead of async void. The trade-off is framework-specific lifecycle and adapter knowledge versus consistent integration with existing test infrastructure and reporting.

**Real-World Analogy or Example:** A username normalization rule trims outer whitespace while preserving the name's internal characters.

**Implementation Details:** Packages: `MSTest.TestFramework` **3.x**, `MSTest.TestAdapter`, `Microsoft.NET.Test.Sdk`; import `Microsoft.VisualStudio.TestTools.UnitTesting`. Keep framework and adapter versions compatible.

```csharp
using System;
using Microsoft.VisualStudio.TestTools.UnitTesting;

public sealed class NameNormalizer
{
    public string Normalize(string input)
    {
        ArgumentNullException.ThrowIfNull(input);
        return input.Trim();
    }
}

[TestClass]
public sealed class NameNormalizerTests
{
    [DataTestMethod]
    [DataRow(" Asha ", "Asha")]
    [DataRow("Asha Rao", "Asha Rao")]
    public void Normalize_TrimsOnlyEdges(string input, string expected)
        => Assert.AreEqual(expected, new NameNormalizer().Normalize(input));

    [TestMethod]
    public void Normalize_RejectsNull()
        => Assert.ThrowsException<ArgumentNullException>(
            () => new NameNormalizer().Normalize(null!));
}
```

`null!` deliberately tests a violated contract; it suppresses a compiler warning and does not change runtime input. Choose package versions that provide the shown v3 assertion APIs.

<a id="t-moq"></a>
### Moq

**Simplest Definition:** Moq is a library for creating configurable test doubles and verifying interactions through interfaces or overridable members.

**How to Explain in an Interview:** I use Moq when a collaborator's result or interaction needs to be controlled without contacting a real system. I set up only behavior relevant to the test and verify calls only when the interaction itself is part of the contract. Strict mocks can reveal unexpected calls, but overusing them couples tests to implementation details. Ordinary nonvirtual members and static methods are not substitutable through Moq's standard proxy model. The trade-off is convenient isolation versus brittle tests and reduced confidence in real integration.

**Real-World Analogy or Example:** An alert service must send exactly one message to its notifier, but the test must not send an actual email.

**Implementation Details:** Packages: `Moq` **4.x**, `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; imports `Moq`, `Xunit`.

```csharp
using Moq;
using Xunit;

public interface INotifier
{
    void Send(string recipient, string message);
}

public sealed class AlertService
{
    private readonly INotifier _notifier;
    public AlertService(INotifier notifier) => _notifier = notifier;
    public void Alert(string recipient) => _notifier.Send(recipient, "Ready");
}

public sealed class AlertServiceTests
{
    [Fact]
    public void Alert_SendsOneReadyMessage()
    {
        var notifier = new Mock<INotifier>(MockBehavior.Strict);
        notifier.Setup(n => n.Send("person@example.test", "Ready"));
        new AlertService(notifier.Object).Alert("person@example.test");
        notifier.Verify(n => n.Send("person@example.test", "Ready"), Times.Once);
        notifier.VerifyNoOtherCalls();
    }
}
```

No email client is constructed. Avoid `It.IsAny` when the specific argument is the behavior being tested. Do not mock a concrete class whose constructor performs external work.

<a id="t-mocking"></a>
### Mocking Dependencies

**Simplest Definition:** Dependency substitution replaces an external collaborator with a controlled test double so the subject's behavior can be exercised deterministically.

**How to Explain in an Interview:** I introduce a dependency boundary where the application depends on time, randomness, storage, or communication. A stub returns chosen data, a fake offers a small working implementation, and a mock additionally verifies interactions. I use the simplest double that exposes the relevant behavior and keep real pure collaborators when possible. A passing isolated test does not prove that the real adapter works. The trade-off is reproducibility and speed versus the risk that a double models the external system incorrectly.

**Real-World Analogy or Example:** A fixed clock tests whether a ticket expires exactly at its deadline without waiting or sleeping.

**Implementation Details:** Packages: `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; import `Xunit`. This handwritten stub requires no mocking library.

```csharp
using System;
using Xunit;

public interface IClock { DateTimeOffset UtcNow { get; } }
public sealed class FixedClock : IClock
{
    public DateTimeOffset UtcNow { get; }
    public FixedClock(DateTimeOffset now) => UtcNow = now;
}
public sealed class TicketPolicy
{
    private readonly IClock _clock;
    public TicketPolicy(IClock clock) => _clock = clock;
    public bool IsExpired(DateTimeOffset deadline) => _clock.UtcNow >= deadline;
}
public sealed class TicketPolicyTests
{
    [Fact]
    public void IsExpired_IncludesExactDeadline()
    {
        var deadline = new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero);
        var policy = new TicketPolicy(new FixedClock(deadline));
        Assert.True(policy.IsExpired(deadline));
        Assert.False(policy.IsExpired(deadline.AddTicks(1)));
    }
}
```

.NET 8 also provides `TimeProvider` for injectable time. Do not use `Thread.Sleep` to test deadline logic; scheduling delays make it slow and flaky.

<a id="t-coverage"></a>
### Test Coverage

**Simplest Definition:** Coverage measures which code was exercised by tests, not whether that code or its expectations are correct.

**How to Explain in an Interview:** I use coverage to find untested paths and guide questions, not as a proof of correctness. A test can execute every line while asserting the wrong result or missing a boundary entirely. Branch coverage is often more informative than line coverage, but neither proves every input combination or requirement. I review assertions and domain cases alongside the percentage. The trade-off is useful visibility versus metric gaming; mutation testing can add evidence by checking whether small behavioral changes are actually detected.

**Real-World Analogy or Example:** A rounding method can have full line coverage from a single whole-number input while its midpoint policy remains untested.

**Implementation Details:** Packages: `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; optional coverage collection additionally needs `coverlet.collector`. Import `Xunit`.

```csharp
using System;
using Xunit;

public sealed class CurrencyRounding
{
    public decimal Round(decimal amount)
        => decimal.Round(amount, 2, MidpointRounding.AwayFromZero);
}
public sealed class CurrencyRoundingTests
{
    [Theory]
    [InlineData(1004, 100)]
    [InlineData(1005, 101)]
    [InlineData(-1005, -101)]
    public void Round_HandlesCentMidpoints(int thousandths, int expectedCents)
        => Assert.Equal(expectedCents / 100m,
            new CurrencyRounding().Round(thousandths / 1000m));
}
```

After adding the collector in a real test project, `dotnet test --collect:"XPlat Code Coverage"` produces a report attachment. No collection is performed here. The `1.005m` case distinguishes away-from-zero from banker's rounding.

| Metric | What it reveals | What it cannot prove |
|---|---|---|
| Line coverage | Executed source lines | Correct assertions |
| Branch coverage | Taken decision outcomes | All boundary inputs |
| Mutation score | Detected injected changes | Complete requirements |

<a id="t-advanced"></a>
## 13.3 Advanced Testing

**Simplest Definition:** Advanced testing checks collaboration, external contracts, development feedback loops, and nonfunctional behavior beyond isolated units.

**How to Explain in an Interview:** I choose a test level based on the risk I need to reduce. Unit tests check focused rules, integration tests check real collaborators, API tests check protocol contracts, and performance tests investigate cost under stated conditions. TDD is a development workflow rather than a separate deployment boundary. I keep expensive tests targeted and isolate their resources so parallel execution is safe. The trade-off is realism versus speed and diagnosis, so a balanced suite uses several levels instead of replacing all tests with end-to-end checks.

**Real-World Analogy or Example:** An export feature has a unit test for formatting and a small integration test for writing and reading its output.

**Implementation Details:** Packages: `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; import `Xunit`. This focused collaboration test uses an in-memory BCL writer, not a production destination.

```csharp
using System.IO;
using Xunit;

public sealed class Exporter
{
    public void WriteCount(TextWriter destination, int count)
        => destination.WriteLine($"count={count}");
}
public sealed class ExporterTests
{
    [Fact]
    public void WriteCount_WritesExpectedLine()
    {
        using var destination = new StringWriter();
        new Exporter().WriteCount(destination, 3);
        Assert.Equal("count=3" + destination.NewLine, destination.ToString());
    }
}
```

This is not evidence that an actual file, encoding, or database integration works. Define the boundary honestly; a test's label cannot increase the realism of its collaborators.

<a id="t-integration"></a>
### Integration Testing

**Simplest Definition:** An integration test checks that real components work together across a concrete boundary such as a file system or database.

**How to Explain in an Interview:** I use integration tests for assumptions that mocks cannot verify, such as serialization, SQL behavior, file encoding, and dependency configuration. I isolate each run with its own resources and clean them up even when the assertion fails. For databases, an in-memory substitute may differ from the production engine, so provider-specific behavior needs the actual engine in a disposable test environment. The trade-off is more realistic evidence versus slower execution and more infrastructure, which is why I keep scenarios focused.

**Real-World Analogy or Example:** A note store round-trips Unicode text through a real, newly created toy file.

**Implementation Details:** Packages: `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; import `Xunit`. Requires write permission in the test working directory; touches no existing source file.

```csharp
using System;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using Xunit;

public sealed class NoteStore
{
    public Task SaveAsync(string path, string value)
        => File.WriteAllTextAsync(path, value, new UTF8Encoding(false));
    public Task<string> LoadAsync(string path)
        => File.ReadAllTextAsync(path, Encoding.UTF8);
}
public sealed class NoteStoreTests
{
    [Fact]
    public async Task Store_RoundTripsUnicodeThroughRealFile()
    {
        string directory = Path.Combine(Environment.CurrentDirectory,
            "integration-toy-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        try
        {
            string path = Path.Combine(directory, "note.txt");
            var store = new NoteStore();
            await store.SaveAsync(path, "café");
            Assert.Equal("café", await store.LoadAsync(path));
        }
        finally
        {
            Directory.Delete(directory, recursive: true);
        }
    }
}
```

The unique test-owned directory supports parallel isolation. For remote integrations, use explicit disposable test resources and credentials scoped to tests; never silently default to production endpoints. Cleanup failures should be surfaced, not swallowed.

<a id="t-api"></a>
### API Testing

**Simplest Definition:** API testing verifies the observable protocol contract, including routes, status codes, headers, payloads, and failure responses.

**How to Explain in an Interview:** I test APIs through their public request and response boundary rather than calling endpoint helpers alone. That catches routing, serialization, validation, and middleware mistakes that unit tests can miss. I cover both successful and rejected requests and use an isolated test host or explicitly test-only environment. In-memory hosting does not prove real network, proxy, TLS, or deployment behavior. The trade-off is broad contract confidence versus more setup, so I separate host-level checks from a small number of environment-specific smoke tests.

**Real-World Analogy or Example:** An echo endpoint returns JSON for nonblank text and a bad-request status for an empty value, entirely in memory.

**Implementation Details:** Packages: `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`, `Microsoft.AspNetCore.TestHost` **8.x**. The `net8.0` test project also needs a `FrameworkReference` to `Microsoft.AspNetCore.App`. All imports and the whole minimal application are included; no production URL or listening port is used.

```csharp
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Xunit;

public sealed record EchoRequest(string Text);
public sealed record EchoResponse(string Text);

public sealed class EchoApiTests
{
    [Fact]
    public async Task Echo_ValidatesAndSerializesThroughPipeline()
    {
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        await using var app = builder.Build();
        app.MapPost("/echo", (EchoRequest request) =>
        {
            if (string.IsNullOrWhiteSpace(request.Text))
                return (IResult)Results.BadRequest();
            return Results.Ok(new EchoResponse(request.Text));
        });
        await app.StartAsync();
        using HttpClient client = app.GetTestClient();
        using var ok = await client.PostAsJsonAsync("/echo", new EchoRequest("toy"));
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal("application/json", ok.Content.Headers.ContentType?.MediaType);
        Assert.Equal(new EchoResponse("toy"),
            await ok.Content.ReadFromJsonAsync<EchoResponse>());
        using var bad = await client.PostAsJsonAsync("/echo", new EchoRequest(""));
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
    }
}
```

Each test creates and disposes its own host. Additional real-app tests should cover authorization, malformed JSON, and error mapping; a single success response is not a complete API contract.

<a id="t-tdd"></a>
### Test-Driven Development

**Simplest Definition:** TDD is a workflow of writing a failing behavioral test, making it pass with a small implementation, then refactoring while keeping tests green.

**How to Explain in an Interview:** I use TDD to clarify the next observable behavior before committing to an implementation. I first run the new test and confirm it fails for the expected reason, then add just enough production code to pass. Once green, I refactor and rerun the relevant suite. A failing setup or missing dependency is not the useful red signal I wanted. The trade-off is short feedback and design pressure versus the discipline and experience needed to avoid overfitting implementation to a few examples.

**Real-World Analogy or Example:** A maximum-length rule first specifies that exactly five characters are allowed before its comparison is implemented.

**Implementation Details:** Packages: `xunit` **2.x**, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk`; import `Xunit`. The block is the **green implementation and complete fixture**, not an intentionally failing test.

```csharp
using System;
using Xunit;

public sealed class NameRule
{
    public bool IsAllowed(string name)
    {
        ArgumentNullException.ThrowIfNull(name);
        return name.Length <= 5;
    }
}
public sealed class NameRuleTests
{
    [Theory]
    [InlineData("12345", true)]
    [InlineData("123456", false)]
    public void IsAllowed_IncludesMaximumLength(string name, bool expected)
        => Assert.Equal(expected, new NameRule().IsAllowed(name));

    [Fact]
    public void IsAllowed_RejectsNull()
        => Assert.Throws<ArgumentNullException>(
            () => new NameRule().IsAllowed(null!));
}
```

**Red step (intentionally failing, not passing):** before implementing the comparison, a temporary `return false;` makes the five-character case fail. Confirm that specific failure, then replace it with the shown implementation. Refactor only from a green state. Here length means UTF-16 code units, not user-perceived grapheme count; requirements must choose the right measure.

```mermaid
flowchart LR
    R[Red: expected behavioral failure] --> G[Green: smallest valid change]
    G --> F[Refactor without behavior change]
    F --> R
```

<a id="t-performance"></a>
### Performance Testing

**Simplest Definition:** Performance testing measures execution cost, resource usage, or throughput under specified workloads and environments.

**How to Explain in an Interview:** I begin with a concrete question and a representative workload, then measure in a controlled environment with correct results verified. I distinguish microbenchmarks from load tests because a fast method does not prove good end-to-end latency under contention. Warmup, JIT compilation, allocations, garbage collection, and hardware all affect results. I compare distributions and baselines instead of trusting one timing. The trade-off is measurement realism versus repeatability, and hard timing assertions in ordinary unit tests often create noise rather than useful regression evidence.

**Real-World Analogy or Example:** Compare a loop and a closed-form sum only after checking they calculate the same value.

**Implementation Details:** BCL-only console smoke measurement; no benchmark package required. Run Release without a debugger. This is not a statistically rigorous benchmark or a passing performance test.

```csharp
using System;
using System.Diagnostics;

const int count = 100_000;
long expected = (long)count * (count + 1) / 2;
_ = Sum(count); // Warmup does not remove every runtime effect.
var watch = Stopwatch.StartNew();
long actual = Sum(count);
watch.Stop();
if (actual != expected)
    throw new InvalidOperationException("Incorrect result invalidates measurement.");
Console.WriteLine($"sum={actual}; elapsed={watch.Elapsed.TotalMilliseconds:F3} ms");

static long Sum(int count)
{
    long total = 0;
    for (int i = 1; i <= count; i++) total += i;
    return total;
}
```

For rigorous microbenchmarks, a separate benchmark project can use `BenchmarkDotNet` with `BenchmarkDotNet.Attributes` and `BenchmarkDotNet.Running`; none is installed here. Track allocation as well as time. For load tests, state concurrency, request mix, duration, error rate, and latency percentiles; target only an explicitly isolated test deployment, never production by default.
