Notes are prepared by Harshal Dhake

<pre>
<a href="#m8">8. MICROSERVICES DESIGN PATTERNS</a>
│   │
│   ├── <a href="#m8-1">8.1 Resilience Patterns</a>
│   │   ├── <a href="#m8-1-1">Retry</a>
│   │   ├── <a href="#m8-1-2">Circuit Breaker</a>
│   │   ├── <a href="#m8-1-3">Timeout</a>
│   │   ├── <a href="#m8-1-4">Bulkhead</a>
│   │   ├── <a href="#m8-1-5">Fallback</a>
│   │   └── <a href="#m8-1-6">Rate Limiting</a>
│   │
│   ├── <a href="#m8-2">8.2 Data Patterns</a>
│   │   ├── <a href="#m8-2-1">Database per Service</a>
│   │   ├── <a href="#m8-2-2">Saga</a>
│   │   ├── <a href="#m8-2-3">CQRS</a>
│   │   ├── <a href="#m8-2-4">Event Sourcing</a>
│   │   ├── <a href="#m8-2-5">Transactional Outbox</a>
│   │   └── <a href="#m8-2-6">Materialized View</a>
│   │
│   ├── <a href="#m8-3">8.3 Integration Patterns</a>
│   │   ├── <a href="#m8-3-1">API Gateway</a>
│   │   ├── <a href="#m8-3-2">Backend for Frontend (BFF)</a>
│   │   ├── <a href="#m8-3-3">Aggregator</a>
│   │   ├── <a href="#m8-3-4">Anti-Corruption Layer</a>
│   │   ├── <a href="#m8-3-5">Strangler Fig</a>
│   │   └── <a href="#m8-3-6">Sidecar</a>
│   │
│   └── <a href="#m8-4">8.4 Distributed System Patterns</a>
│       ├── <a href="#m8-4-1">Service Discovery</a>
│       ├── <a href="#m8-4-2">Distributed Tracing</a>
│       ├── <a href="#m8-4-3">Idempotent Consumer</a>
│       ├── <a href="#m8-4-4">Leader Election</a>
│       ├── <a href="#m8-4-5">Health Check</a>
│       └── <a href="#m8-4-6">Graceful Degradation</a>
│
</pre>

> **Scope:** Independent .NET 10 pattern sketches, not a complete resilient application. Polly fragments use compatible **Polly 8.x** APIs (`Polly`, `.Retry`, `.CircuitBreaker`, `.Timeout` namespaces as applicable), not legacy Policy syntax. Host fragments use `builder`/`app`. HTTP examples receive a reused configured `httpClient` and caller `ct`. No network requests or deployments were executed.

<a id="m8"></a>
# 8. MICROSERVICES DESIGN PATTERNS

**Simplest Definition:** Patterns are reusable approaches to specific coordination, data, and failure problems, each with a cost.

**How to Explain in an Interview:** I name the problem before selecting a pattern. Retry handles some temporary failures, outbox links local commit to publication intent, and a saga coordinates locally committed steps. They are complementary, not interchangeable. The trade-off is resilience and clarity versus additional state, latency, and operating work. I choose only patterns justified by the requirement and test their failure windows. A diagram or library registration is not proof that duplicate effects, lost intent, or overload have been solved.

**Real-World Analogy or Example:** A toolbox helps only when the chosen tool matches the fault.

**Implementation Details:** A pattern decision record:

```json
{
  "problem": "database update succeeds but event publication can fail",
  "pattern": "transactional outbox",
  "remainingObligations": ["publisher recovery", "consumer idempotency", "backlog monitoring"]
}
```

```mermaid
flowchart TD
    P[Observed problem] --> S[Select smallest applicable pattern]
    S --> C[Define contract and costs]
    C --> F[Test crash, retry, and overload behavior]
    F --> O[Operate and reconcile]
```

---

<a id="m8-1"></a>
## 8.1 Resilience Patterns

**Simplest Definition:** Resilience patterns bound failure impact and support useful recovery without concealing incorrect results.

**How to Explain in an Interview:** I combine deadlines, bounded concurrency, selective retries, and circuit breaking around actual failure modes. Their order and shared state matter. The trade-off is improved transient behavior versus extra latency and complexity. I define one overall budget and avoid retry multiplication across layers. Resilience is not returning success when required data is unavailable. Fallbacks and degradation must be explicit business contracts, and sustained overload needs capacity or workload correction rather than increasingly aggressive retries.

**Real-World Analogy or Example:** Traffic controls prevent a blocked road from paralyzing the whole city.

**Implementation Details:** A timeout-only Polly pipeline:

```csharp
using Polly;
using Polly.Timeout;

var pipeline = new ResiliencePipelineBuilder()
    .AddTimeout(TimeSpan.FromSeconds(2)).Build();
```

The callback must observe the token supplied by ExecuteAsync for cooperative cancellation.

<a id="m8-1-1"></a>
### Retry

**Simplest Definition:** Retry repeats an eligible failed operation within bounded attempts and timing.

**How to Explain in an Interview:** I retry only failures likely to be temporary and only when repeating the operation is safe. Backoff and jitter reduce synchronized pressure, while the total deadline caps user-visible delay. The trade-off is recovery versus extra load and duplicate risk. Invalid input, authorization failures, and stale versions need different handling. I avoid applying the same policy to every mutation and ensure an uncertain payment outcome reuses its original operation identity rather than creating another charge.

**Real-World Analogy or Example:** Call again after a busy signal, not after a confirmed transfer with a lost receipt.

**Implementation Details:** Configuration for an idempotent read that throws a documented temporary timeout:

```csharp
using Polly;
using Polly.Retry;
using Polly.Timeout;

var options = new RetryStrategyOptions
{
    MaxRetryAttempts = 2,
    Delay = TimeSpan.FromMilliseconds(200),
    BackoffType = DelayBackoffType.Exponential,
    UseJitter = true,
    ShouldHandle = new PredicateBuilder().Handle<TimeoutRejectedException>()
};
```

Combine with a correctly ordered per-attempt timeout and a total budget; this options object alone executes nothing.

<a id="m8-1-2"></a>
### Circuit Breaker

**Simplest Definition:** A circuit breaker temporarily rejects calls when observed failures indicate a dependency is unhealthy.

**How to Explain in an Interview:** Closed allows calls, open fails fast, and half-open probes recovery under the library's rules. The breaker does not retry the original operation or repair the dependency. The trade-off is limiting repeated pressure versus possibly rejecting calls during recovery. I configure meaningful thresholds and maintain breaker state at the appropriate shared lifetime rather than creating one per request. I observe transitions and use separate circuits for dependencies that should not influence each other's health.

**Real-World Analogy or Example:** A tripped electrical breaker prevents repeated overload while the fault is investigated.

**Implementation Details:** Polly 8 configuration:

```csharp
using Polly.CircuitBreaker;

var options = new CircuitBreakerStrategyOptions
{
    FailureRatio = 0.5,
    MinimumThroughput = 10,
    SamplingDuration = TimeSpan.FromSeconds(30),
    BreakDuration = TimeSpan.FromSeconds(10)
};
```

Define ShouldHandle for the dependency's actual transient outcomes before use; defaults are not a business failure taxonomy.

<a id="m8-1-3"></a>
### Timeout

**Simplest Definition:** A timeout limits how long the caller will wait for useful completion.

**How to Explain in an Interview:** I distinguish per-attempt, total operation, and caller deadlines. The innermost useful budget must fit the outer request, and cancellation must propagate. The trade-off is capacity protection versus a remote operation potentially continuing after the caller stops waiting. A timeout is not a rollback guarantee or proof that a write failed. I record which boundary expired and use stable operation identity and reconciliation for uncertain mutations rather than blindly submitting a new one.

**Real-World Analogy or Example:** Leaving the queue does not prove the clerk did not already process the form.

**Implementation Details:**

```csharp
using var budget = CancellationTokenSource.CreateLinkedTokenSource(ct);
budget.CancelAfter(TimeSpan.FromSeconds(2));
using var response = await httpClient.GetAsync("health/ready", budget.Token);
response.EnsureSuccessStatusCode();
```

Configure BaseAddress and authentication separately; do not suppress cancellation into a successful default result.

<a id="m8-1-4"></a>
### Bulkhead

**Simplest Definition:** A bulkhead limits resource consumption in one workload so failures do not exhaust everything else.

**How to Explain in an Interview:** I separate concurrency budgets for expensive dependencies or tenants and bound any waiting queue. The trade-off is isolation versus rejecting or delaying some work even when another budget has spare capacity. A semaphore or limiter is usually local to one process, not a distributed quota. I release permits reliably and avoid holding scarce resources while waiting unnecessarily. Increasing a bulkhead limit without measuring downstream capacity can remove the protection and recreate cascading failure.

**Real-World Analogy or Example:** Watertight ship compartments prevent one leak from flooding every section.

**Implementation Details:** Create one reused limiter per intended boundary, not per request.

```csharp
using System.Threading.RateLimiting;

using var limiter = new ConcurrencyLimiter(new ConcurrencyLimiterOptions
{
    PermitLimit = 8, QueueLimit = 0,
    QueueProcessingOrder = QueueProcessingOrder.OldestFirst
});
using var lease = await limiter.AcquireAsync(1, ct);
if (!lease.IsAcquired) throw new InvalidOperationException("Dependency concurrency limit reached.");
```

Perform the bounded call while the lease is held; map rejection explicitly and dispose the limiter only at host shutdown.

<a id="m8-1-5"></a>
### Fallback

**Simplest Definition:** A fallback is an explicitly permitted alternative result or operation when the primary path is unavailable.

**How to Explain in an Interview:** I allow fallback only when the business accepts the alternative and callers can understand its limitations. A cached catalog label may be shown with a stale marker, but a failed balance query must not become zero and a failed reservation must not become accepted. The trade-off is partial usefulness versus stale or reduced functionality. I record the failure and freshness metadata and define expiry. A broad catch returning an empty successful object is error concealment, not resilience.

**Real-World Analogy or Example:** Display yesterday's timetable with a warning, not a fabricated live departure.

**Implementation Details:** A result contract makes the alternative visible.

```csharp
public sealed record CatalogLabel(
    string Text, DateTimeOffset ObservedAt, bool IsStale);
```

Only return an actual retained value under an approved age policy; surface unavailability when no valid alternative exists.

<a id="m8-1-6"></a>
### Rate Limiting

**Simplest Definition:** Rate limiting constrains accepted demand within an explicit identity and capacity scope.

**How to Explain in an Interview:** I distinguish a rate over time from simultaneous concurrency and a long-term billing quota. I choose a validated tenant or route budget and return explicit backpressure when it is exceeded. The trade-off is protection and fairness versus legitimate bursts. Distributed counters can be approximate, and per-process limits multiply across replicas. I also secure the limiter key source, because trusting an arbitrary header lets callers evade limits or create unbounded cardinality and memory pressure.

**Real-World Analogy or Example:** Admission tickets limit arrivals while room occupancy limits simultaneous visitors.

**Implementation Details:**

```json
{
  "scope": "validated tenant and operation",
  "rate": "100 accepted reads per second",
  "concurrency": 20,
  "rejection": "explicit 429 with supported retry guidance"
}
```

Implement with the selected platform; the record is not a globally enforcing limiter.

---

<a id="m8-2"></a>
## 8.2 Data Patterns

**Simplest Definition:** Data patterns address ownership, consistency, history, publication, and read efficiency.

**How to Explain in an Interview:** I select each pattern for a specific boundary. Database ownership supports autonomy, sagas coordinate local commits, CQRS separates reads and writes, and event sourcing changes the source of truth to events. The trade-off is useful capabilities versus extra state and operational work. They can be combined but are not synonymous. I document transaction scope, authority, replay, and deletion behavior and test recovery rather than assuming a pattern name proves correctness.

**Real-World Analogy or Example:** A ledger, history archive, dispatch log, and dashboard have different jobs.

**Implementation Details:**

```json
{
  "authority": "Orders database",
  "publication": "durable outbox",
  "readOptimization": "versioned order summary",
  "workflow": "persisted saga"
}
```

<a id="m8-2-1"></a>
### Database per Service

**Simplest Definition:** One service controls its authoritative data and access rules.

**How to Explain in an Interview:** I enforce ownership with contracts and credentials rather than only naming databases. Separate schemas may be enough initially, while stronger physical isolation can address different capacity or recovery requirements. The trade-off is independent evolution versus cross-service query and transaction work. I avoid letting consumers depend on private columns through a shared repository package. Read projections can support legitimate reporting, but they need a source, freshness contract, and reconciliation path rather than becoming uncontrolled second authorities.

**Real-World Analogy or Example:** Departments own their ledgers even when a shared facility hosts them.

**Implementation Details:**

```json
{
  "owner": "Payments",
  "authoritativeFacts": ["authorization", "capture", "refund"],
  "consumers": "API or versioned outcome events"
}
```

<a id="m8-2-2"></a>
### Saga

**Simplest Definition:** A saga persists progress through locally committed business steps and compensates where required.

**How to Explain in an Interview:** I define success, failure, timeout, and unknown outcomes for each step. Participants retain authority over their own transactions, and the workflow coordinates through commands and events. The trade-off is avoiding a global commit versus intermediate states and compensation complexity. I persist correlation, outgoing intent, and concurrency information and make repeated messages safe. A timeout does not mean the remote action failed, so reconciliation may be needed before compensation or another attempt.

**Real-World Analogy or Example:** A travel coordinator tracks separate bookings and any refund obligations.

**Implementation Details:**

```csharp
public sealed record SagaProgress(
    Guid CorrelationId, string State, Guid PaymentOperationId, long Version);
```

Use durable persistence and atomic transition/publication behavior; see section 7 for a concrete state-machine sketch.

<a id="m8-2-3"></a>
### CQRS

**Simplest Definition:** CQRS separates change-oriented commands from query-oriented read models.

**How to Explain in an Interview:** I use different models when write invariants and read presentation justify it. Separation can exist in one process and database without event sourcing. The trade-off is focused models and read optimization versus mappings and possible projection lag. I define what a successful command guarantees and what the next read may observe. A mediator library can organize handlers but does not implement durability, authorization, or transaction boundaries. I avoid creating duplicate databases merely to satisfy the acronym.

**Real-World Analogy or Example:** The approval ledger and public status board serve different purposes.

**Implementation Details:**

```csharp
public sealed record ApproveOrder(Guid Id, string ExpectedVersion);
public sealed record OrderSummary(Guid Id, string State, DateTimeOffset AsOf);
```

The summary's age should match the user's permitted freshness contract.

<a id="m8-2-4"></a>
### Event Sourcing

**Simplest Definition:** Event sourcing stores the sequence of accepted domain events as the authoritative history.

**How to Explain in an Interview:** Current state is derived by replaying the aggregate's event stream, optionally accelerated by snapshots. This differs from merely publishing events after updating ordinary tables. The trade-off is auditability and temporal reconstruction versus event evolution, replay safety, storage, and privacy complexity. I use expected stream versions to prevent conflicting appends and keep external effects out of replay. A snapshot is an optimization, not the source of truth, and correcting history usually means appending a meaningful new event.

**Real-World Analogy or Example:** A bank ledger reconstructs a balance from accepted transactions rather than overwriting the total alone.

**Implementation Details:**

```csharp
public sealed record StoredEvent(
    Guid AggregateId, long Sequence, Guid EventId, string Type, string Payload);
```

Enforce unique aggregate/sequence and append atomically with the expected version; this type is not an event store.

<a id="m8-2-5"></a>
### Transactional Outbox

**Simplest Definition:** Outbox persists a business mutation and its publication obligation in one local transaction.

**How to Explain in an Interview:** I commit state and outbox together, then publish asynchronously with stable message identity. The trade-off is avoiding lost dual writes versus another worker, backlog, and duplicate sends. A crash after publication but before marking completion causes safe resend only if consumers are idempotent. I coordinate concurrent publishers and retain enough information for reconciliation. The outbox does not make the destination's external side effects part of the source transaction, and in-memory buffering is not durable recovery.

**Real-World Analogy or Example:** The order and its dispatch instruction enter one durable ledger.

**Implementation Details:** Conceptual supported local transaction:

```sql
BEGIN TRANSACTION;
-- Update the owned aggregate with its expected version.
-- Insert a stable-ID outbox row in the same database transaction.
-- Verify expected affected rows before committing.
COMMIT TRANSACTION;
```

Comments specify omitted application-specific statements; this is a transaction-boundary sketch, not a complete implementation.

<a id="m8-2-6"></a>
### Materialized View

**Simplest Definition:** A materialized view stores a precomputed representation for efficient reads.

**How to Explain in an Interview:** I build a view when repeated read work justifies duplication. The owner remains authoritative, while a projection updates the view with explicit version and deletion handling. The trade-off is faster queries versus staleness, write amplification, and rebuild procedures. I monitor lag and prevent old events from overwriting newer values. A view can be maintained by a database or application pipeline, and it should not silently become the authority for operations whose correctness requires a current owner-side decision.

**Real-World Analogy or Example:** A departures board summarizes operations without controlling train movement.

**Implementation Details:**

```json
{
  "orderId": "order-42",
  "state": "AwaitingShipment",
  "sourceVersion": 8,
  "projectedAt": "2026-12-08T16:00:02Z"
}
```

---

<a id="m8-3"></a>
## 8.3 Integration Patterns

**Simplest Definition:** Integration patterns shape how consumers and independently modeled systems collaborate.

**How to Explain in an Interview:** I choose between routing, client-specific composition, translation, staged replacement, and process-local helpers based on the actual integration problem. The trade-off is simpler consumers or isolated legacy models versus extra components and contracts. A pattern should have one clear responsibility rather than becoming a catch-all integration service. I define identity propagation, timeouts, ownership, and error behavior at each boundary and test partial failure, because integration code can otherwise become the system's most tightly coupled layer.

**Real-World Analogy or Example:** A receptionist, translator, and relocation coordinator are distinct roles.

**Implementation Details:**

```json
{
  "routing": "gateway",
  "mobileComposition": "BFF",
  "legacyTranslation": "anti-corruption layer",
  "incrementalReplacement": "strangler route"
}
```

<a id="m8-3-1"></a>
### API Gateway

**Simplest Definition:** A gateway offers one controlled API entry point over backend services.

**How to Explain in an Interview:** I put routing and selected shared policies at the gateway while preserving business authorization in the owning service. The trade-off is consistent consumer access versus an extra hop and shared failure boundary. I protect backend access and validate the final path, token audience, and forwarding behavior. I avoid embedding complex order workflows into policy code. Centralizing a check does not eliminate the need to test every route or prevent a broad catch-all from exposing an unintended backend operation.

**Real-World Analogy or Example:** A front desk routes requests without owning every department's decision.

**Implementation Details:** Route ownership record:

```json
{
  "/orders/*": "Orders service",
  "/catalog/*": "Catalog service",
  "domainAuthorization": "retained in each backend"
}
```

Use concrete gateway configurations from section 6.

<a id="m8-3-2"></a>
### Backend for Frontend (BFF)

**Simplest Definition:** A BFF provides a backend contract tailored to one client experience.

**How to Explain in an Interview:** I use a BFF when mobile and web clients need meaningfully different composition or security handling. It can reduce chatty client calls and keep server-side tokens out of a browser in an appropriate session design. The trade-off is client-focused simplicity versus another owned service and duplicated composition. I avoid moving core pricing or authorization rules into separate BFF implementations. Cookie-based sessions need CSRF protection, secure cookie settings, and explicit authentication lifecycle management.

**Real-World Analogy or Example:** Different reception desks serve different visitor needs while departments retain shared rules.

**Implementation Details:** Client-oriented read contract:

```csharp
public sealed record MobileOrderCard(
    Guid Id, string Status, string DisplayTotal, string? TrackingLabel);
```

This shape is presentation-specific; it is not the authoritative order entity.

<a id="m8-3-3"></a>
### Aggregator

**Simplest Definition:** An aggregator combines bounded results from several services into one response.

**How to Explain in an Interview:** I aggregate only the data the client needs and parallelize independent calls within a shared budget. The trade-off is fewer round trips versus fan-out load and dependence on slow services. I define which fields are optional and represent unavailable optional information explicitly. Required data failures remain failures. I also avoid unbounded per-row remote lookups, because one list request can otherwise become hundreds of dependency calls and overwhelm both the aggregator and its backends.

**Real-World Analogy or Example:** A coordinator assembles a report and labels missing optional sections honestly.

**Implementation Details:**

```csharp
public sealed record OrderPage(
    string OrderState, string? DeliveryEstimate, bool DeliveryEstimateUnavailable);
```

Return null only under a documented optional-data contract, not as a catch-all success fallback.

<a id="m8-3-4"></a>
### Anti-Corruption Layer

**Simplest Definition:** An anti-corruption layer translates an external or legacy model into the application's own terms.

**How to Explain in an Interview:** I isolate mismatched field meanings, status codes, units, and protocols so the core model does not inherit every legacy assumption. The trade-off is a translation component versus pervasive coupling. I validate unknown codes and preserve errors rather than guessing a successful default. This is semantic protection, not merely renaming JSON properties. During migration it provides a stable seam and can make differences explicit until the legacy system is retired.

**Real-World Analogy or Example:** A specialist translator explains legal meaning, not just word spelling.

**Implementation Details:**

```csharp
public static string MapLegacyState(string value) => value switch
{
    "A" => "Active",
    "C" => "Closed",
    _ => throw new InvalidDataException($"Unsupported legacy state: {value}")
};
```

Use approved nonsensitive codes in errors; do not silently map unknown states to Active.

<a id="m8-3-5"></a>
### Strangler Fig

**Simplest Definition:** Strangler migration gradually routes selected capabilities to replacements while the legacy system continues operating.

**How to Explain in an Interview:** I introduce a routing seam, extract one capability, validate behavior, and shift ownership incrementally. The trade-off is lower replacement risk versus a period of coexistence and data synchronization. I define exactly one writer for each authoritative fact during each phase and plan rollback after new writes. A proxy route switch alone is not a complete migration; contracts, identities, projections, and reconciliation must also be ready. I retire the old path only after evidence and sign-off.

**Real-World Analogy or Example:** Replace sections of a working shop without closing the entire business at once.

**Implementation Details:**

```json
{
  "/catalog/*": "new catalog service",
  "/orders/*": "legacy application",
  "catalogWriteOwner": "new service after approved cutover"
}
```

<a id="m8-3-6"></a>
### Sidecar

**Simplest Definition:** A sidecar is a companion process deployed alongside an application to provide a supporting capability.

**How to Explain in an Interview:** I use sidecars for a justified capability such as a proxy or telemetry collector when the platform supports the lifecycle and cost. The trade-off is reusable separation from application code versus extra CPU, memory, networking, and failure dependencies. Sharing a Pod or host does not make the sidecar infallible or automatically secure. I configure startup, shutdown, resource limits, and health deliberately and avoid assuming that adding a sidecar alone establishes end-to-end authorization or tracing.

**Real-World Analogy or Example:** A branch has a dedicated support station beside its staff.

**Implementation Details:** A deployment inventory, not a Kubernetes manifest:

```json
{
  "applicationProcess": "Orders",
  "companionProcess": "telemetry collector",
  "mustPlan": ["resource budget", "export failure", "shutdown flush", "identity"]
}
```

---

<a id="m8-4"></a>
## 8.4 Distributed System Patterns

**Simplest Definition:** These patterns handle location, visibility, repeated work, coordination, and reduced service under failure.

**How to Explain in an Interview:** I use discovery to locate peers, tracing to understand requests, idempotency to tolerate repeats, and carefully scoped coordination when exclusivity is required. Health and degradation control how the system reacts to dependency problems. The trade-off is resilience versus additional state and operational behavior. I test partitions, pauses, restarts, and late responses because normal-path tests do not expose the hardest bugs. Pattern guarantees must be stated within their real storage and failure boundaries.

**Real-World Analogy or Example:** A branch network needs directories, tracking, receipts, and incident procedures.

**Implementation Details:**

```json
{
  "testFailures": ["worker crash", "lost reply", "stale discovery", "lease expiry"],
  "assert": ["no duplicate charge", "explicit unavailable state", "recoverable progress"]
}
```

<a id="m8-4-1"></a>
### Service Discovery

**Simplest Definition:** Discovery resolves logical service identity to current supported destinations.

**How to Explain in an Interview:** I prefer platform-provided names or registries when they meet the requirement and understand their cache and health behavior. The trade-off is flexible instance placement versus stale membership and another possible dependency. Long-lived connections can outlive a DNS update, and resolving a name does not authorize the peer. I test scaling and replacement with the real client stack and keep TLS identity consistent rather than hard-coding the latest IP observed during troubleshooting.

**Real-World Analogy or Example:** A directory points callers to a department while the phone system handles changing desks.

**Implementation Details:**

```powershell
Resolve-DnsName -Name 'orders.example.test' -ErrorAction Stop
```

Inspect from the failing workload's network; a laptop may use different private DNS.

<a id="m8-4-2"></a>
### Distributed Tracing

**Simplest Definition:** Tracing connects timed operations across service boundaries through trace context and spans.

**How to Explain in an Interview:** I propagate supported W3C context through HTTP and messaging and give each service a stable identity. Spans explain where time and failures occur, while correlated logs add details. The trade-off is observability versus sampling, overhead, and privacy. A custom correlation header alone is not a complete trace. I verify actual instrumentation coverage and keep secrets and high-cardinality personal data out of tags, and I do not interpret a missing sampled span as proof that no call happened.

**Real-World Analogy or Example:** One shipment identity links checkpoints across carriers.

**Implementation Details:** Keep the source long-lived and register its name with the tracing provider.

```csharp
using System.Diagnostics;

public static class OrderTelemetry
{
    public static readonly ActivitySource Source = new("Study.Orders");
}
```

Create/dispose activities per operation; do not create a new provider per request.

<a id="m8-4-3"></a>
### Idempotent Consumer

**Simplest Definition:** An idempotent consumer safely handles repeated delivery of the same logical message.

**How to Explain in an Interview:** I persist a stable consumer/message identity and the local business effect in one transaction where supported. A unique constraint handles concurrent duplicates; replay retention determines how long dedup state must remain. The trade-off is storage and lifecycle work versus safe at-least-once delivery. A memory set, check-then-write race, or processed flag committed before an external effect is not sufficient. For remote effects I use provider idempotency or reconciliation and make failures visible.

**Real-World Analogy or Example:** A repeated ticket number does not create a second refund.

**Implementation Details:** SQL Server uniqueness for an existing inbox:

```sql
CREATE UNIQUE INDEX UX_Inbox_Consumer_Message
ON dbo.Inbox(ConsumerName, TenantId, MessageId);
```

The index is one mechanism; the effect and receipt must commit together and duplicate payload mismatches need explicit handling.

<a id="m8-4-4"></a>
### Leader Election

**Simplest Definition:** Leader election selects one participant to coordinate a scoped task under defined failure assumptions.

**How to Explain in an Interview:** I use a supported consensus or lease mechanism when exclusive coordination is genuinely needed. Lease expiry and network pauses can let an old leader continue briefly, so fencing or conditional writes may be necessary at the protected resource. The trade-off is coordination versus complexity and reduced availability. I do not treat a local mutex or cache flag as a distributed guarantee. The design must tolerate leader restart and duplicate attempts without corrupting business state.

**Real-World Analogy or Example:** A temporary supervisor badge needs a revision number so an expired supervisor cannot keep issuing accepted orders.

**Implementation Details:**

```csharp
public sealed record LeadershipLease(
    string Resource, string Holder, long FencingToken, DateTimeOffset ExpiresAt);
```

The resource must actually reject stale tokens; carrying a token without enforcement provides no fencing.

<a id="m8-4-5"></a>
### Health Check

**Simplest Definition:** A health check reports a defined process or dependency condition for routing and operations.

**How to Explain in an Interview:** I separate liveness from readiness and startup. Liveness detects a process that should restart; readiness controls new traffic when the instance cannot serve its contract. The trade-off is automatic recovery versus false positives and restart storms. I do not make a short database outage fail every liveness probe. I bound dependency checks and protect detailed diagnostics. A green endpoint is one signal, not proof of correct authorization, data integrity, or a successful end-to-end business transaction.

**Real-World Analogy or Example:** Staff being present differs from having the archive ready to serve.

**Implementation Details:** ASP.NET Core mapping after AddHealthChecks:

```csharp
app.MapHealthChecks("/health/live", new() { Predicate = _ => false });
app.MapHealthChecks("/health/ready");
```

Register tagged dependency checks as required; otherwise both are basic process-response checks.

<a id="m8-4-6"></a>
### Graceful Degradation

**Simplest Definition:** Graceful degradation preserves explicitly permitted useful behavior while honestly reducing unavailable capabilities.

**How to Explain in an Interview:** I identify optional features that can be disabled or served from a bounded stale copy, while required business actions fail clearly. The trade-off is continuity versus reduced functionality and freshness. I mark degraded responses or UI states and monitor their duration. I do not invent successful reservations, zero balances, or empty order lists when the authority is unavailable. Recovery should restore normal behavior safely, and callers must know which guarantees were temporarily reduced.

**Real-World Analogy or Example:** A shop can stop showing recommendations while still refusing sales it cannot validate.

**Implementation Details:**

```csharp
public sealed record RecommendationsView(
    IReadOnlyList<string> Items, bool Unavailable, DateTimeOffset? AsOf);
```

An empty list with `Unavailable = false` means no recommendations; an outage must not be silently presented as that different result.

**References:** [Cloud design patterns](https://learn.microsoft.com/azure/architecture/patterns/), [HTTP resilience](https://learn.microsoft.com/dotnet/core/resilience/http-resilience), [event sourcing](https://learn.microsoft.com/azure/architecture/patterns/event-sourcing), [saga](https://learn.microsoft.com/azure/architecture/patterns/saga), [health checks](https://learn.microsoft.com/aspnet/core/host-and-deploy/health-checks).
