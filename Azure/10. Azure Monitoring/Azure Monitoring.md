Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-monitoring">10. Azure Monitoring ⭐</a>
│   ├── <a href="#application-insights">Application Insights</a>
│   ├── <a href="#azure-monitor">Azure Monitor</a>
│   ├── <a href="#log-analytics">Log Analytics</a>
│   └── <a href="#kql-queries">KQL Queries</a>
│
</pre>

> **Setup:** These are independent study examples, not changes to a running application. .NET samples target ASP.NET Core with the `Microsoft.OpenTelemetry` package and its documented Azure Monitor exporter configuration. Set `APPLICATIONINSIGHTS_CONNECTION_STRING` outside source control. Do not initialize multiple telemetry distros or combine overlapping automatic and manual instrumentation unintentionally.
>
> KQL below uses workspace tables such as `AppRequests`, not the differently named application-scoped `requests` schema. Query an existing workspace containing application telemetry. No telemetry was sent and no cloud commands were executed.

<a id="azure-monitoring"></a>
# 10. Azure Monitoring ⭐

**Simplest Definition:** Azure monitoring collects and analyzes signals that show whether applications and infrastructure are healthy and behaving as expected.

**How to Explain in an Interview:** I combine metrics for trends and alerts, logs for detailed investigation, and traces for following work across services. Azure Monitor is the broader platform, Application Insights focuses on application observability, and Log Analytics queries workspace logs. I begin with user-facing reliability objectives rather than collecting everything indiscriminately. The trade-off is visibility versus cost, noise, and privacy. Sampling, retention, access controls, and actionable alert ownership are part of the design, and missing telemetry does not automatically mean an application was healthy.

**Real-World Analogy or Example:** A hospital combines vital-sign monitors, patient charts, and a timeline of treatments instead of deciding health from one number.

**Implementation Details:** Start with a bounded query that measures request count, failures, and tail latency over the same filtered input.

```kusto
AppRequests
| where TimeGenerated > ago(1h)
| summarize Requests = count(),
            Failures = countif(Success == false),
            P95Milliseconds = percentile(DurationMs, 95)
          by bin(TimeGenerated, 5m)
| order by TimeGenerated asc
```

These are observed row counts, not sampling-adjusted request totals. Empty intervals may require explicit filling for a chart.

```mermaid
flowchart LR
    A[App and infrastructure] --> M[Metrics]
    A --> L[Logs]
    A --> T[Traces]
    M --> O[Azure Monitor]
    L --> O
    T --> O
    O --> I[Investigation and dashboards]
    O --> R[Actionable alerts and response]
```

---

<a id="application-insights"></a>
## Application Insights

**Simplest Definition:** Application Insights provides application-performance monitoring, including request timing, dependency calls, failures, and distributed traces.

**How to Explain in an Interview:** I use Application Insights to understand what a request did, which dependency slowed it down, and where errors occurred. OpenTelemetry-based instrumentation can collect standard signals while preserving trace context across supported HTTP and messaging boundaries. I enrich telemetry with useful service names and business-safe dimensions, not tokens or personal payloads. The trade-off is instrumentation overhead and ingestion cost. Sampling and exporter delays also affect what I see, so I verify end-to-end ingestion and correlation rather than assuming package installation means observability works.

**Real-World Analogy or Example:** A tracking number connects a parcel's checkpoints, showing whether the delay happened at collection, sorting, or delivery.

**Implementation Details:** This independent ASP.NET Core startup follows the documented Microsoft OpenTelemetry distro API. Use a package version compatible with the target framework.

```csharp
using Microsoft.OpenTelemetry;

var builder = WebApplication.CreateBuilder(args);
if (string.IsNullOrWhiteSpace(
    builder.Configuration["APPLICATIONINSIGHTS_CONNECTION_STRING"]))
    throw new InvalidOperationException(
        "APPLICATIONINSIGHTS_CONNECTION_STRING is required.");
builder.UseMicrosoftOpenTelemetry(options =>
{
    options.Exporters = ExportTarget.AzureMonitor;
});
var app = builder.Build();
app.MapGet("/health/live", () => Results.Ok(new { Status = "Alive" }));
app.Run();
```

The connection string routes ingestion; it is not permission to query telemetry. Restrict it operationally and configure authenticated ingestion when required. For existing `Azure.Monitor.OpenTelemetry.AspNetCore` applications, follow that distro's configuration instead of pasting in a second initializer.

---

<a id="azure-monitor"></a>
## Azure Monitor

**Simplest Definition:** Azure Monitor is Azure's platform for collecting, analyzing, and acting on monitoring data across resources and applications.

**How to Explain in an Interview:** Azure Monitor includes capabilities for metrics, logs, alerts, dashboards, and application observability. I distinguish platform metrics from resource logs and application telemetry because each needs its own collection path and retention choices. Diagnostic settings route supported resource logs and metrics, but do not instrument arbitrary application business code. The trade-off is breadth versus configuration complexity. I define who responds, what failure condition matters, and how to reduce alert noise so monitoring produces useful operational decisions rather than an unread inbox.

**Real-World Analogy or Example:** A control room receives power meters, security events, and machine alarms, but each sensor must be connected and each alarm assigned to an operator.

**Implementation Details:** Discover metric names for an existing resource instead of assuming every service exposes the same CPU or request metric.

```powershell
if (-not $env:AZURE_RESOURCE_ID) {
    throw 'AZURE_RESOURCE_ID must identify the resource to inspect.'
}
az monitor metrics list-definitions --resource $env:AZURE_RESOURCE_ID --query "[].{name:name.value,unit:unit}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Metric discovery failed.' }
az monitor diagnostic-settings list --resource $env:AZURE_RESOURCE_ID
if ($LASTEXITCODE -ne 0) { throw 'Diagnostic settings inspection failed.' }
```

| Signal | Useful for | Important caution |
|---|---|---|
| Metrics | Trends, saturation, alert thresholds | Aggregation can hide brief spikes |
| Resource logs | Service-specific events and diagnostics | Often require diagnostic settings |
| Activity Log | Subscription management-plane operations | Not all application/data operations |
| Application telemetry | Requests, dependencies, traces | Requires instrumentation and export |

Design alerts around sustained user impact, error rate, or saturation and test action-group delivery.

---

<a id="log-analytics"></a>
## Log Analytics

**Simplest Definition:** Log Analytics is the query and investigation experience for log data stored in Azure Monitor Logs workspaces.

**How to Explain in an Interview:** A workspace organizes log tables, access, retention, and billing, while Log Analytics lets me query that data using KQL. I choose workspace boundaries around operational access, residency, and governance, not simply one workspace for every resource. Ingestion takes time, and workspace availability does not prove a resource is sending the expected logs. The trade-off is centralized investigation versus cost and access complexity. Table plans, query permissions, retention, and sensitive fields all influence how useful and safe the resulting observability system is.

**Real-World Analogy or Example:** A searchable incident archive is useful only if teams file records consistently and readers have appropriate access.

**Implementation Details:** Inspect the age of the latest request telemetry before interpreting a quiet dashboard as healthy.

```kusto
AppRequests
| where TimeGenerated > ago(24h)
| summarize ObservedRows = count(),
            LatestEvent = max(TimeGenerated),
            LatestIngest = max(ingestion_time())
          by AppRoleName
| order by LatestEvent desc
```

`ingestion_time()` can be null where its underlying policy is unavailable. Event time and ingestion time describe different things; clock skew and delayed buffering can affect interpretation. Zero rows may mean no traffic, wrong scope, disabled collection, or an ingestion failure.

---

<a id="kql-queries"></a>
## KQL Queries

**Simplest Definition:** Kusto Query Language filters and combines tabular telemetry to answer operational questions.

**How to Explain in an Interview:** I start KQL investigations with a narrow time range, the relevant service, and a question such as which operation has the highest failure rate. The pipeline applies operators like where, summarize, project, and join; it is not T-SQL with slightly different spelling. I aggregate related measures together and project only useful fields. The trade-off is that a syntactically valid query can still be expensive or misleading, especially with broad joins, sampling, mixed scopes, or averages that hide high tail latency.

**Real-World Analogy or Example:** An investigator first narrows security footage by time and doorway before comparing events, rather than replaying every camera all month.

**Implementation Details:** Compare recent failed operations, then use a trace identifier from a selected request to inspect its dependencies.

```kusto
AppRequests
| where TimeGenerated > ago(1h)
| summarize ObservedRequests = count(),
            Failures = countif(Success == false),
            P95Milliseconds = percentile(DurationMs, 95)
          by Name
| where ObservedRequests >= 10
| extend FailurePercent = 100.0 * Failures / ObservedRequests
| top 10 by FailurePercent desc
```

```kusto
let traceId = "<operation-id-from-selected-request>";
AppDependencies
| where TimeGenerated > ago(1h)
| where OperationId == traceId
| project TimeGenerated, Target, Name, DurationMs, Success, ResultCode
| order by TimeGenerated asc
```

Replace the placeholder with an actual selected operation ID. `ItemCount` can support sampling-adjusted counts, but weighting counts does not automatically make every percentile representative. Avoid exporting secrets or complete request bodies during investigation.

**References:** [OpenTelemetry enablement](https://learn.microsoft.com/azure/azure-monitor/app/opentelemetry-enable?tabs=aspnetcore), [Azure Monitor overview](https://learn.microsoft.com/azure/azure-monitor/fundamentals/overview), [Log Analytics](https://learn.microsoft.com/azure/azure-monitor/logs/log-analytics-overview), [KQL tutorial](https://learn.microsoft.com/kusto/query/tutorials/learn-common-operators), [AppRequests schema](https://learn.microsoft.com/azure/azure-monitor/reference/tables/apprequests).
