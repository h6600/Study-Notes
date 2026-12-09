Notes are prepared by Harshal Dhake

<pre>
<a href="#logging-monitoring">14. LOGGING AND MONITORING</a>
│   ├── <a href="#serilog">Serilog</a>
│   ├── <a href="#nlog">NLog</a>
│   ├── <a href="#azure-monitor">Azure Monitor</a>
│   ├── <a href="#application-insights">Application Insights</a>
│   ├── <a href="#log-analytics">Log Analytics</a>
│   ├── <a href="#kql">KQL</a>
│   ├── <a href="#opentelemetry">OpenTelemetry</a>
│   ├── <a href="#grafana">Grafana</a>
│   ├── <a href="#prometheus">Prometheus</a>
│   └── <a href="#seq">Seq</a>
│
</pre>

<a id="logging-monitoring"></a>
# 14. LOGGING AND MONITORING

**Simplest Definition:** Logging records individual events; monitoring tracks system health and signals problems. Metrics summarize measurements, while traces connect operations across a request's path.

**How to Explain in an Interview:** I choose telemetry based on the question rather than sending everything to one log stream. Logs explain particular events, metrics show rates and trends, and traces reveal how time and failures move across service boundaries. Correlation identifiers connect these signals without placing sensitive payloads in them. Monitoring turns selected signals into dashboards and actionable alerts. More telemetry is not always better: collection overhead, retention, access, and high cardinality can become problems, so I define useful questions and redaction rules before adding instrumentation.

**Real-World Analogy or Example:** A flight log records incidents, cockpit gauges summarize current measurements, and a journey map connects each leg of the trip.

**Implementation Details:** Snippets and queries are examples only; nothing was executed or sent to a service. In a .NET 8 console project referencing `Microsoft.Extensions.Logging.Console`, this scoped log records a safe outcome rather than an order payload:

```csharp
using Microsoft.Extensions.Logging;

using var factory = LoggerFactory.Create(builder =>
    builder.AddSimpleConsole(options => options.IncludeScopes = true));
var logger = factory.CreateLogger("Orders");
using var scope = logger.BeginScope(
    new Dictionary<string, object> { ["Operation"] = "validate-order" });

var itemCount = 0;
logger.LogWarning("Order rejected: {Reason}; item count {ItemCount}",
    "empty-items", itemCount);
```

Default console-project implicit usings supply collections. Do not log tokens, passwords, customer identifiers, or request bodies; filtering a dashboard afterward does not remove sensitive data already collected.

<a id="serilog"></a>
## Serilog

**Simplest Definition:** Serilog is a .NET logging library that captures structured event properties and sends events to configured sinks.

**How to Explain in an Interview:** I use Serilog when I want log events to retain named properties rather than become unsearchable strings. A message template describes the event, properties hold values, enrichers add context, and sinks deliver events to destinations. That makes it easier to group failures by operation or reason. The tradeoff is controlling volume, property shape, and sink reliability. I avoid interpolated strings and indiscriminate object serialization, because they can destroy structure or leak data, and I ensure buffered sinks flush during application shutdown.

**Real-World Analogy or Example:** A structured event is a library catalog card with searchable fields, rather than a handwritten paragraph that must be read in full.

**Implementation Details:** Independent .NET 8 console example with `Serilog` and `Serilog.Sinks.Console`. Message-template values are synthetic and non-sensitive.

```csharp
using Serilog;

using var log = new LoggerConfiguration()
    .MinimumLevel.Information()
    .Enrich.WithProperty("Service", "orders")
    .WriteTo.Console()
    .CreateLogger();

var elapsedMs = 42;
log.Information(
    "Completed {Operation} with {Outcome} in {ElapsedMs} ms",
    "validate-order", "rejected", elapsedMs);
```

Disposal flushes this logger; do not assume disposing an unrelated logger flushes a global one. Use stable templates, bounded properties, and explicit allowlists before destructuring objects with `{@Value}`. A sink outage must not silently become an unbounded memory queue.

<a id="nlog"></a>
## NLog

**Simplest Definition:** NLog routes .NET log events through configurable rules to targets such as console output or files.

**How to Explain in an Interview:** I use NLog when a team needs flexible logging configuration, named loggers, routing rules, and multiple targets. Rules decide which events go where, while layouts determine the rendered output and properties preserve useful context. Configuration can separate application intent from operational output choices. The tradeoff is that overlapping rules and noisy defaults can duplicate events or increase storage unexpectedly. I validate the effective configuration, use structured properties for analysis, and include shutdown handling so buffered targets have a chance to finish writing.

**Real-World Analogy or Example:** NLog resembles a mailroom that routes letters by category to different destinations and applies a standard address label.

**Implementation Details:** Independent .NET 8 console example referencing the `NLog` package. Programmatic configuration keeps the target and rule explicit:

```csharp
using NLog;
using NLog.Config;
using NLog.Targets;

var config = new LoggingConfiguration();
var console = new ConsoleTarget("console")
{
    Layout = "${level}|${message}|${event-properties:item=Operation}"
};
config.AddRule(LogLevel.Info, LogLevel.Fatal, console);
LogManager.Configuration = config;
try
{
    var entry = new LogEventInfo(LogLevel.Info, "Orders", "Validation finished");
    entry.Properties["Operation"] = "validate-order";
    LogManager.GetLogger("Orders").Log(entry);
}
finally
{
    LogManager.Shutdown();
}
```

Avoid overlapping rules unless duplicate routing is intentional. File targets additionally need rotation, retention, and safe permissions; console output still requires downstream collection and redaction policies.

<a id="azure-monitor"></a>
## Azure Monitor

**Simplest Definition:** Azure Monitor is an observability service family for collecting, analyzing, and alerting on operational telemetry.

**How to Explain in an Interview:** I describe Azure Monitor as the broader monitoring system rather than a single log table. Metrics support time series analysis, logs support detailed queries, and alert rules evaluate chosen signals with defined scopes and thresholds. Application Insights supplies application focused experiences within that ecosystem. I start with a symptom and service objective, then choose the signal and action owner. The tradeoffs include ingestion volume, retention, alert noise, and collection configuration; a resource existing in Azure does not mean every useful diagnostic signal is already collected.

**Real-World Analogy or Example:** It is a building's monitoring center, combining gauges, incident records, and alarms rather than one particular thermometer.

**Implementation Details:** Textual workflow only: for an authorized test resource, verify its scope, inspect Metrics, confirm diagnostic settings, and define an alert with an owner and response procedure. If platform metrics are exported to a workspace supporting `AzureMetrics`, this example KQL summarizes CPU:

```kusto
AzureMetrics
| where TimeGenerated > ago(1h)
| where MetricName == "Percentage CPU"
| summarize AvgCpu = avg(Average), PeakCpu = max(Maximum)
    by _ResourceId, bin(TimeGenerated, 5m)
| order by TimeGenerated asc
```

Not executed. Schema and metric availability depend on resource type and export configuration. Missing rows do not imply healthy CPU; verify collection and dimensions. Never create an alert without a notification owner and a tested response path.

<a id="application-insights"></a>
## Application Insights

**Simplest Definition:** Application Insights collects application telemetry such as requests, dependencies, exceptions, and correlated operations.

**How to Explain in an Interview:** I use Application Insights to understand how an application behaves from an incoming request through its dependencies. Request duration and failure trends identify symptoms, while correlated dependency spans help locate where time or errors originate. Automatic instrumentation is useful, but custom business context should remain minimal and safe. The tradeoffs include sampling, telemetry volume, and gaps in supported instrumentation. I check the actual collected fields and correlation before trusting a dashboard, and I never assume a successful HTTP response proves the business operation succeeded.

**Real-World Analogy or Example:** It is a service desk timeline showing a request and its calls to other departments, not merely a counter of how many visitors arrived.

**Implementation Details:** Independent ASP.NET Core .NET 8 `Program.cs` with `Microsoft.ApplicationInsights.AspNetCore`. Requires an approved existing resource and its connection string supplied externally through `APPLICATIONINSIGHTS_CONNECTION_STRING`; no connection was made here.

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddApplicationInsightsTelemetry();
var app = builder.Build();

app.MapGet("/health", (ILogger<Program> logger) =>
{
    logger.LogWarning("Synthetic health check reached {Component}", "orders");
    return new { status = "ok" };
});

app.Run();
```

The warning level is chosen to demonstrate collection with common default logging filters, not to recommend warning on every health request. Review automatic URL/header collection and telemetry processors for redaction. Avoid duplicate instrumentation from multiple SDK/exporter paths.

<a id="log-analytics"></a>
## Log Analytics

**Simplest Definition:** Log Analytics is the Azure Monitor experience for querying workspace log data, commonly using KQL.

**How to Explain in an Interview:** I use Log Analytics when I need to correlate detailed records across time, resources, or application components. A workspace contains tables populated by configured collectors, and the query editor helps inspect schema and evaluate KQL. It is not the same as the KQL language or a guarantee that every resource sends data there. The tradeoffs are data access scope, ingestion delay, retention, and query volume. I narrow time and columns early, check table provenance, and distinguish missing collection from the absence of real failures.

**Real-World Analogy or Example:** The workspace is a records archive and Log Analytics is its research desk; KQL is the language used to ask the archivist questions.

**Implementation Details:** In an existing authorized workspace, select Logs, confirm scope and time range, and inspect `AppRequests` schema before using this workspace-based Application Insights query:

```kusto
AppRequests
| where TimeGenerated > ago(30m)
| where Success == false
| project TimeGenerated, AppRoleName, Name, ResultCode, OperationId
| order by TimeGenerated desc
| take 50
```

Example only, not executed. Application-scoped experiences may use different table and column names. Do not project full URLs, custom payloads, or identity fields into shared tickets; even operational identifiers require appropriate handling. Sampling can make returned row counts differ from actual traffic.

<a id="kql"></a>
## KQL

**Simplest Definition:** Kusto Query Language is a tabular query language that transforms data through a pipeline of operators.

**How to Explain in an Interview:** I use KQL to filter, shape, aggregate, and correlate telemetry without changing the source records through the query itself. Each pipeline operator takes a table and produces another table, so I filter the time range and relevant rows before expensive summaries or joins. Summarize groups data, project selects columns, and bin creates time windows. It is not SQL with different punctuation, and schema depends on the data source. The tradeoff is powerful analysis that still requires care with nulls, units, sampling, and query scope.

**Real-World Analogy or Example:** A KQL pipeline is a series of sorting trays: first choose recent records, then failed ones, then count them by category.

**Implementation Details:** Self-contained KQL example using synthetic in-memory data. It requires a KQL query environment but no particular workspace table; it was not run.

```kusto
datatable(OffsetMinutes:int, Operation:string, Success:bool, DurationMs:real)
[
    -3, "validate-order", true, 12.0,
    -2, "validate-order", false, 35.0,
    -1, "read-catalog", true, 8.0
]
| extend TimeGenerated = now() + OffsetMinutes * 1m
| where TimeGenerated > ago(5m)
| summarize Requests = count(),
            Failures = countif(Success == false),
            P95Ms = percentile(DurationMs, 95)
    by Operation
| extend FailurePercent = 100.0 * Failures / Requests
```

The decimal multiplier avoids integer percentage truncation. Tiny samples do not produce meaningful service-level percentiles; do not average precomputed percentiles or ignore sampling weights in real telemetry.

<a id="opentelemetry"></a>
## OpenTelemetry

**Simplest Definition:** OpenTelemetry defines APIs, SDKs, and conventions for producing and exporting logs, metrics, and traces.

**How to Explain in an Interview:** I use OpenTelemetry to instrument applications without tying every measurement directly to one analysis vendor. Instrumentation creates signals, SDK providers process them, and exporters send them to a backend or collector. Trace context connects spans across service calls, while metrics summarize measurements with bounded dimensions. OpenTelemetry is not itself a dashboard or long term storage system. The tradeoffs are configuration complexity, exporter reliability, sampling, and instrumentation overhead, so I verify one complete signal path before adding more libraries or collecting detailed payloads.

**Real-World Analogy or Example:** It provides standardized sensors and connectors; a separate monitoring station stores and displays what the sensors report.

**Implementation Details:** Independent .NET 8 console example with `OpenTelemetry` and `OpenTelemetry.Exporter.Console`. Uses only synthetic local values; no backend configuration is required.

```csharp
using System.Diagnostics;
using System.Diagnostics.Metrics;
using OpenTelemetry;
using OpenTelemetry.Metrics;
using OpenTelemetry.Trace;

using var tracer = Sdk.CreateTracerProviderBuilder()
    .AddSource("Study.Orders").AddConsoleExporter().Build();
using var metrics = Sdk.CreateMeterProviderBuilder()
    .AddMeter("Study.Orders").AddConsoleExporter().Build();
using var source = new ActivitySource("Study.Orders");
using var meter = new Meter("Study.Orders");
var counter = meter.CreateCounter<long>("study.orders.validated");

using (var activity = source.StartActivity("validate-order"))
{
    activity?.SetTag("order.validation.outcome", "rejected");
    counter.Add(1, new KeyValuePair<string, object?>("outcome", "rejected"));
}
metrics.ForceFlush();
```

Keep providers alive until work completes and dispose them at shutdown. Never use user IDs, URLs with query strings, or unbounded order IDs as metric labels. Exporter presence alone does not instrument incoming HTTP traffic.

<a id="grafana"></a>
## Grafana

**Simplest Definition:** Grafana queries connected data sources to build dashboards and, when configured, evaluate alerts.

**How to Explain in an Interview:** I use Grafana to present operational questions as dashboards across compatible data sources. A panel sends a query to a source such as Prometheus, then visualizes the result with units, legends, and thresholds. Grafana is not automatically the collector or authoritative storage for that data. Its flexibility is useful, but misleading units, missing series, and poorly chosen aggregations can hide problems. I make source, time range, and variable scope explicit and pair important alerts with ownership and a practical response procedure.

**Real-World Analogy or Example:** Grafana is an instrument panel assembled from different sensors; a blank gauge can mean the sensor is disconnected, not that the machine is idle.

**Implementation Details:** In a sandbox dashboard with an existing Prometheus data source, add a time-series panel, select that source, and enter this PromQL expression for a known classic histogram named `study_http_request_duration_seconds`:

```promql
histogram_quantile(
  0.95,
  sum by (le, route) (
    rate(study_http_request_duration_seconds_bucket{job="orders"}[5m])
  )
)
```

Set the panel unit to seconds, legend to `{{route}}`, and title to “Request duration p95 — 5 minute rate.” Not executed. Keep the `le` bucket boundary when aggregating classic histograms; ensure compatible bucket schemas. Use route templates rather than raw paths, and distinguish no-data behavior from a healthy zero.

<a id="prometheus"></a>
## Prometheus

**Simplest Definition:** Prometheus scrapes numeric time series from metrics endpoints and queries them with PromQL.

**How to Explain in an Interview:** I use Prometheus for aggregate operational measurements such as request rates, error ratios, and latency distributions. It regularly scrapes targets and stores samples labeled by dimensions. Counters accumulate events, gauges represent current values, and histograms record observations in buckets. PromQL turns those samples into useful rates and comparisons. It is not a replacement for detailed logs or distributed traces. The tradeoff is managing cardinality, scrape reachability, retention, and alert quality; adding a unique identifier label per request quickly makes a simple metric operationally expensive.

**Real-World Analogy or Example:** A technician reads meters every few seconds and writes a time series; the readings summarize activity rather than record each customer's conversation.

**Implementation Details:** Example `prometheus.yml` content only, not created or run. Assumes Prometheus runs on the same host as an existing test application exposing `/metrics` on port 9464, and that endpoint emits `study_requests_total`.

```yaml
global:
  scrape_interval: 15s
scrape_configs:
  - job_name: orders
    metrics_path: /metrics
    static_configs:
      - targets: ["127.0.0.1:9464"]
```

To inspect throughput in that assumed environment, the appropriate query language is PromQL:

```promql
sum by (outcome) (rate(study_requests_total{job="orders"}[5m]))
```

Neither snippet was executed. In a container, loopback means that container, so target addressing must change. Apply `rate` before aggregation to handle counter resets correctly. Protect metrics endpoints and never expose secrets through labels.

<a id="seq"></a>
## Seq

**Simplest Definition:** Seq stores and searches structured log events through a server and browser interface.

**How to Explain in an Interview:** I use Seq when structured application events need an interactive place for filtering, investigation, and correlation. A logger such as Serilog creates events, a sink transports them, and Seq indexes their properties for analysis. I can narrow a failure by service, outcome, and time without parsing formatted sentences. Seq is not the application's logging API and does not automatically produce metrics or complete distributed traces. The tradeoffs include ingestion reliability, retention, access controls, and query discipline, especially when event properties might contain sensitive values.

**Real-World Analogy or Example:** Serilog writes searchable incident cards, the sink delivers them, and Seq is the organized archive and search desk.

**Implementation Details:** Independent .NET 8 console example with `Serilog` and `Serilog.Sinks.Seq`; assumes an already-running isolated local Seq instance at loopback port 5341. No server was started and no events were sent here.

```csharp
using Serilog;

using var log = new LoggerConfiguration()
    .Enrich.WithProperty("Service", "orders")
    .WriteTo.Seq("http://localhost:5341")
    .CreateLogger();

log.Warning("Validation rejected with {Reason}", "empty-items");
```

In the Seq Events search box, use Seq's filter syntax, not KQL or PromQL:

```sql
Service = 'orders' and Reason = 'empty-items'
```

The fence highlights a SQL-like expression; this is a Seq event filter, not a SQL statement. Production endpoints need approved TLS/authentication configuration. Monitor sink failures, flush on shutdown, and redact before ingestion rather than only hiding fields in the UI.
