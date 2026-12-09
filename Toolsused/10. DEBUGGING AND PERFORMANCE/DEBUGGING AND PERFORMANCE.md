Notes are prepared by Harshal Dhake

<pre>
<a href="#debugging-and-performance">10. DEBUGGING AND PERFORMANCE</a>
│   ├── <a href="#visual-studio-debugger">Visual Studio Debugger</a>
│   ├── <a href="#dotnet-counters">dotnet-counters</a>
│   ├── <a href="#dotnet-trace">dotnet-trace</a>
│   ├── <a href="#dotnet-dump">dotnet-dump</a>
│   ├── <a href="#perfview">PerfView</a>
│   ├── <a href="#benchmarkdotnet">BenchmarkDotNet</a>
│   ├── <a href="#jetbrains-dottrace">JetBrains dotTrace</a>
│   └── <a href="#jetbrains-dotmemory">JetBrains dotMemory</a>
│
</pre>

<a id="debugging-and-performance"></a>
# 10. DEBUGGING AND PERFORMANCE

**Simplest Definition:** Debugging explains incorrect behavior; performance investigation explains resource use and delays. Both require reproducible evidence before a targeted change.

**How to Explain in an Interview:** I begin with an observable symptom, a repeatable workload, and a baseline rather than immediately optimizing code. Counters reveal broad trends, traces explain activity over time, dumps preserve a process snapshot, and debuggers inspect live execution. Once I identify a likely cause, I make one change and repeat the same measurement. Each technique has overhead and access requirements, so I choose the least intrusive tool that can answer the question. A faster microbenchmark does not establish that the full application or user journey is faster.

**Real-World Analogy or Example:** A slow invoice endpoint first shows allocation pressure in counters; a short trace then identifies the allocation-heavy request path.

**Implementation Details:** Prerequisites: an existing local .NET workload and already-installed compatible tools. All commands are reference examples, not executed here. Use synthetic data, obtain process-owner permission, and store captures outside committed source.

```powershell
dotnet --info
dotnet-counters ps
# Inspect supported options before choosing a collection command:
dotnet-trace collect --help
dotnet-dump collect --help
```

Artifact: a diagnosis record containing workload, runtime, tool configuration, baseline, and repeat measurement. Dumps and traces can contain sensitive data; restrict access and delete according to retention policy.

| Question | Starting tool | Main caveat |
|---|---|---|
| Which code path is wrong? | Debugger | Breakpoints alter timing |
| Is pressure increasing? | Counters | Trends do not identify all causes |
| Where is execution time spent? | Trace/profiler | Sampling and instrumentation have bias |
| What retains these objects? | Dump/memory profiler | Captures may pause and expose data |
| Is this isolated alternative faster? | BenchmarkDotNet | Not end-to-end proof |

```mermaid
flowchart LR
    Symptom[Reproduce symptom] --> Baseline[Record baseline]
    Baseline --> Capture[Choose bounded diagnostic capture]
    Capture --> Cause[Test a causal hypothesis]
    Cause --> Change[Make focused change]
    Change --> Repeat[Repeat identical workload]
```

<a id="visual-studio-debugger"></a>
## Visual Studio Debugger

**Simplest Definition:** The Visual Studio Debugger pauses and inspects a running program using breakpoints, call stacks, variables, and exception settings.

**How to Explain in an Interview:** I use the debugger when I need to understand the exact state and execution path behind a failure. Conditional breakpoints narrow the investigation to a problematic request, and exception settings can stop where an exception is thrown rather than much later where it is logged. I inspect the call stack and relevant values before changing code. Pausing affects timing and can hide concurrency bugs or trigger timeouts, so I use traces for timing-sensitive scenarios. Evaluating properties or expressions can also execute code and change program state.

**Real-World Analogy or Example:** An order total is wrong only when quantity is zero; a conditional breakpoint stops on that input without interrupting every order.

**Implementation Details:** Prerequisites: Visual Studio with .NET debugging support and a local project with matching source and symbols. Use this method in a console application:

```csharp
using System;

Console.WriteLine(CalculateTotal(12m, 0));

static decimal CalculateTotal(decimal unitPrice, int quantity)
{
    if (quantity <= 0)
        throw new ArgumentOutOfRangeException(nameof(quantity));
    return unitPrice * quantity;
}
```

Set a breakpoint inside the method with condition `quantity <= 0`. Run under the debugger, inspect **Locals** and **Call Stack**, then enable breaking on thrown `ArgumentOutOfRangeException` in **Exception Settings**.

Artifact: a reproduction and the throw-site call stack. Do not copy real customer values from debugger windows into public issue reports.

<a id="dotnet-counters"></a>
## dotnet-counters

**Simplest Definition:** `dotnet-counters` monitors and records supported .NET runtime and application metrics from a process.

**How to Explain in an Interview:** I use counters as a relatively lightweight first look at a running .NET service. CPU, allocation, garbage collection, and thread-pool trends help me decide what to investigate next. A rising memory graph alone does not establish a leak, because the runtime can retain committed memory or wait before collecting. Counter availability, labels, and units depend on runtime and tool support, so I read the displayed metadata. Collection still has overhead and requires diagnostic access; I keep intervals and duration appropriate to the workload.

**Real-World Analogy or Example:** During a local load reproduction, growing thread-pool pressure suggests investigating blocking work rather than immediately adding more memory.

**Implementation Details:** Prerequisites: compatible tool already installed, diagnostics enabled, and permission to inspect the local target. Replace `1234` with the actual process ID from `ps`; never assume a recycled PID is still the intended application.

```powershell
dotnet-counters ps
dotnet-counters monitor --process-id 1234 --counters System.Runtime
# Separate bounded capture; stop interactive monitoring first:
dotnet-counters collect --process-id 1234 --counters System.Runtime --duration 00:00:15 --format json --output .\runtime-counters.json
```

Artifact: `runtime-counters.json` captured over the known workload interval. Verify supported options with the installed tool's help; correlate timestamps with request behavior instead of inferring cause from one sample.

<a id="dotnet-trace"></a>
## dotnet-trace

**Simplest Definition:** `dotnet-trace` collects EventPipe diagnostic events from a compatible .NET process into a trace file.

**How to Explain in an Interview:** I use dotnet-trace after identifying a narrow time window that needs explanation, such as a CPU spike during report generation. A sampling profile helps locate hot managed call stacks, while other providers can expose runtime events such as garbage collection. I select providers and duration deliberately because collecting everything increases overhead and file size. CPU samples do not directly explain every wait or prove wall-clock causality. I inspect the trace with a suitable viewer and compare against the same workload before deciding which code to change.

**Real-World Analogy or Example:** A fifteen-second trace during invoice export shows repeated parsing in a hot call path that ordinary request logs do not reveal.

**Implementation Details:** Prerequisites: installed compatible `dotnet-trace`, diagnostics access, a known local PID, and sufficient protected disk space.

```powershell
dotnet-trace ps
dotnet-trace collect --process-id 1234 --profile cpu-sampling --duration 00:00:15 --output .\invoice.nettrace
dotnet-trace convert .\invoice.nettrace --format Speedscope
```

Artifact: `invoice.nettrace` and the converted Speedscope JSON output. Use an approved local viewer; do not upload diagnostic files to external viewers. Runtime compatibility, symbols, and selected providers affect available detail; longer or richer captures are not automatically better.

<a id="dotnet-dump"></a>
## dotnet-dump

**Simplest Definition:** `dotnet-dump` captures process dumps and offers managed diagnostic analysis commands for supported .NET processes.

**How to Explain in an Interview:** I use a dump when I need a preserved snapshot of managed threads, stacks, and heap state after a hang or suspected retention problem. Heap statistics point to large object populations, and root analysis helps explain why a particular object remains reachable. A dump is not a timeline, so it cannot establish allocation history or every prior event. Collection may pause the process and produce a large file. Dumps can contain passwords, tokens, request bodies, and personal data, so collection, storage, and sharing require explicit care.

**Real-World Analogy or Example:** A background worker retains thousands of completed jobs; heap statistics identify the type, and roots reveal a static collection holding them.

**Implementation Details:** Prerequisites: compatible installed tool, target access, disk space, and an authorized local process containing synthetic data.

```powershell
dotnet-dump collect --process-id 1234 --output .\worker.dmp
dotnet-dump analyze .\worker.dmp
```

Inside the analysis prompt:

```text
clrthreads
clrstack
dumpheap -stat
help gcroot
exit
```

For retention analysis, select an actual object address from a focused heap listing and use `gcroot` with that address according to help; do not paste a made-up address.

Artifact: protected `worker.dmp` and a sanitized summary of the relevant root chain. Exclude dumps from version control and follow retention/deletion policy.

<a id="perfview"></a>
## PerfView

**Simplest Definition:** PerfView is a Windows-oriented performance-analysis tool for examining traces, call stacks, garbage collection, and related runtime activity.

**How to Explain in an Interview:** I use PerfView when I need to drill into stack-based evidence behind CPU consumption, allocation, or garbage-collection behavior. It can collect Windows tracing data and analyze supported trace files, but the available events depend on the capture configuration and runtime. I narrow the time range to the reproduction and distinguish inclusive cost from the work a method performs itself. Symbol resolution matters when attributing samples. Collection settings and privileges affect overhead, so I prefer a short targeted session over an unrestricted trace of a busy shared machine.

**Real-World Analogy or Example:** A report-generation trace is grouped by call stack to distinguish serialization cost from the caller that merely invokes serialization.

**Implementation Details:** Prerequisites: PerfView already available on Windows, local symbols where possible, and permission for the chosen capture. Some ETW collection scenarios require elevation; do not elevate without approval.

1. Open a supported existing trace, or choose **Collect** and select only the data needed for a short local reproduction.
2. Stop collection immediately after reproducing the report operation.
3. Open **CPU Stacks**, choose the target process, and restrict the time interval.
4. Inspect inclusive and exclusive samples; load approved local symbols to improve attribution.
5. If investigating GC, inspect the GC statistics instead of treating CPU samples as allocation measurements.

Artifact: a bounded trace, saved stack view, and sanitized hotspot summary. Trace contents may include process names, paths, and application events.

Synthetic stack-reading exercise, not actual PerfView output: the child samples contribute to the parent's inclusive total, so do not sum inclusive values across these rows.

```text
Frame                         Inclusive samples   Exclusive samples
ExportInvoices                100                 10
  SerializeInvoices            70                 70
  WriteInvoiceFile             20                 20
```

Here, inspect serialization first when investigating sampled CPU work; the example does not measure elapsed I/O wait or establish a real application hotspot.

<a id="benchmarkdotnet"></a>
## BenchmarkDotNet

**Simplest Definition:** BenchmarkDotNet runs controlled .NET microbenchmarks with warmup, repeated measurements, and statistical reports.

**How to Explain in an Interview:** I use BenchmarkDotNet to compare isolated implementations after establishing that the operation matters in the application. It handles warmup and repeated measurements more carefully than a quick stopwatch loop, and diagnostics can report allocations. I run Release builds without an attached debugger and keep hardware, runtime, input size, and background activity documented. The framework reduces measurement mistakes but cannot fix an unrealistic benchmark. I inspect variability and generated reports rather than declaring a winner from one run, then validate any improvement in the real application workload.

**Real-World Analogy or Example:** Before changing an invoice aggregation loop, I compare two equivalent implementations using representative collection sizes.

**Implementation Details:** Prerequisites: a separate existing console benchmark project with compatible `BenchmarkDotNet`, restored dependencies, and a suitable SDK. Save as `Program.cs`:

```csharp
using System.Linq;
using BenchmarkDotNet.Attributes;
using BenchmarkDotNet.Running;

BenchmarkRunner.Run<SumBenchmarks>();

[MemoryDiagnoser]
public class SumBenchmarks
{
    private readonly int[] values = Enumerable.Range(1, 1000).ToArray();

    [Benchmark(Baseline = true)]
    public int LinqSum() => values.Sum();

    [Benchmark]
    public int LoopSum()
    {
        int sum = 0;
        foreach (int value in values)
            sum += value;
        return sum;
    }
}
```

```powershell
dotnet run --project .\Benchmarks\Benchmarks.csproj -c Release --no-restore
```

Artifact: reports in `BenchmarkDotNet.Artifacts`, including environment and distribution information. Returned results prevent trivial unused-result elimination; do not assume the loop wins on every runtime or input.

<a id="jetbrains-dottrace"></a>
## JetBrains dotTrace

**Simplest Definition:** dotTrace profiles .NET execution to help investigate time spent in methods, threads, and supported timeline events.

**How to Explain in an Interview:** I use dotTrace to move from a slow operation to evidence about where execution time is being consumed. Sampling is a useful starting point for hotspots, while more detailed profiling modes can provide richer call or timeline information at higher cost. I distinguish elapsed time, CPU work, and waiting before blaming the largest method in a report. Attaching a profiler changes the workload, and supported modes depend on the target environment. I capture a short reproduction, inspect the relevant threads, and verify any improvement without profiler distortion.

**Real-World Analogy or Example:** An export feels CPU-bound, but a timeline shows that its worker spends most of the delay waiting for a shared lock.

**Implementation Details:** Prerequisites: dotTrace already installed and licensed as applicable, a supported local .NET target, and permission to profile it.

1. Select the local executable or supported running process.
2. Start with **Sampling** for hotspot investigation; choose timeline-oriented profiling when supported and needed for waits.
3. Warm up the application, capture only one export, and stop collection.
4. Filter to the target interval and thread; inspect call trees and distinguish own time from accumulated child time.
5. Save the snapshot and repeat the same workload after a single change.

Artifact: before/after dotTrace snapshots with the selected profiling mode and input size recorded. Avoid comparing different modes as if their instrumentation costs were identical.

Example user-authored capture plan to accompany the snapshots; it is not a dotTrace configuration file:

```json
{
  "operation": "Export 500 synthetic invoices",
  "profilingMode": "Sampling",
  "warmup": "Complete one export before capture",
  "captureWindow": "One subsequent export",
  "baselineSnapshot": "invoice-export-before",
  "comparisonSnapshot": "invoice-export-after",
  "comparisonControls": ["same runtime", "same input", "same profiling mode"],
  "separateValidation": "Repeat elapsed-time measurement without the profiler"
}
```

<a id="jetbrains-dotmemory"></a>
## JetBrains dotMemory

**Simplest Definition:** dotMemory profiles .NET managed memory, allocations, and object-retention relationships.

**How to Explain in an Interview:** I use dotMemory when a repeatable operation appears to retain objects or allocate excessively. I take comparable snapshots around the operation, examine surviving objects, and follow retention paths to their roots. Allocation volume and retained size answer different questions: short-lived allocations can create GC pressure without a leak, while a small rooted collection can retain a large graph. Profiling and snapshots add overhead and may trigger collection, so I interpret the capture conditions carefully. I validate cleanup with repeated cycles rather than expecting immediate operating-system memory reduction.

**Real-World Analogy or Example:** Closing a screen does not free its view model because a long-lived event publisher still holds its event handler.

**Implementation Details:** Prerequisites: dotMemory already installed and licensed as applicable, supported local .NET app, and synthetic test data.

1. Start or attach to the app through the supported profiling workflow.
2. Warm up, close unused screens, and take a baseline snapshot under a documented GC condition.
3. Open and close the suspect screen repeatedly, then take a comparable second snapshot.
4. Compare surviving instances of the view-model type and inspect retention paths, including event subscriptions and static collections.
5. Fix ownership or unsubscribe/dispose at the correct lifecycle point; repeat the identical cycle count.

Artifact: paired snapshots and a sanitized retention-path explanation. Snapshots can contain object values and secrets; protect them like dumps and do not upload them to unapproved services.

Example user-authored investigation record, not dotMemory's snapshot schema. The root path is a hypothesis to confirm in the profiler, not a measured result.

```json
{
  "suspectType": "OrderScreenViewModel",
  "reproduction": "Open and close the screen 10 times",
  "baselineSnapshot": "before-screen-cycles",
  "comparisonSnapshot": "after-screen-cycles",
  "suspectedRetentionPath": [
    "Long-lived event publisher",
    "Changed event delegate",
    "OrderScreenViewModel"
  ],
  "fixToEvaluate": "Unsubscribe when the screen owner is disposed",
  "verification": "Repeat 10 cycles under identical snapshot conditions"
}
```
