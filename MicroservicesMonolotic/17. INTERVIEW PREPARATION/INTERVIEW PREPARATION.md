Notes are prepared by Harshal Dhake

<pre>
<a href="#m17">17. INTERVIEW PREPARATION</a>
│   │
│   ├── <a href="#m17-1">17.1 Basic Questions</a>
│   │   ├── <a href="#m17-1-1">What is Monolithic Architecture?</a>
│   │   ├── <a href="#m17-1-2">What are Microservices?</a>
│   │   ├── <a href="#m17-1-3">Monolith vs Microservices</a>
│   │   ├── <a href="#m17-1-4">Advantages and Disadvantages</a>
│   │   └── <a href="#m17-1-5">When to Use Each Architecture</a>
│   │
│   ├── <a href="#m17-2">17.2 Intermediate Questions</a>
│   │   ├── <a href="#m17-2-1">API Gateway</a>
│   │   ├── <a href="#m17-2-2">Service Discovery</a>
│   │   ├── <a href="#m17-2-3">Synchronous vs Asynchronous</a>
│   │   ├── <a href="#m17-2-4">Database per Service</a>
│   │   ├── <a href="#m17-2-5">RabbitMQ vs Azure Service Bus</a>
│   │   └── <a href="#m17-2-6">Docker vs Kubernetes</a>
│   │
│   └── <a href="#m17-3">17.3 Advanced Questions</a>
│       ├── <a href="#m17-3-1">Saga vs Distributed Transaction</a>
│       ├── <a href="#m17-3-2">CQRS vs Event Sourcing</a>
│       ├── <a href="#m17-3-3">Circuit Breaker vs Retry</a>
│       ├── <a href="#m17-3-4">Distributed Data Consistency</a>
│       ├── <a href="#m17-3-5">Idempotency</a>
│       ├── <a href="#m17-3-6">Microservices Security</a>
│       ├── <a href="#m17-3-7">Production Troubleshooting</a>
│       └── <a href="#m17-3-8">Monolith Migration Strategy</a>
│
</pre>

> **Scope:** Natural spoken-answer examples, not scripts to memorize. C#/.NET 10, SQL, JSON, YAML, and diagnostic snippets are independent illustrations. None were executed. Configuration-shaped JSON usually records a design decision rather than a deployable vendor schema. Use the detailed chapters for complete setup assumptions and framework-specific integration.

<a id="m17"></a>
# 17. INTERVIEW PREPARATION

**Simplest Definition:** Interview preparation connects architectural vocabulary to concrete decisions, implementation, and failure behavior.

**How to Explain in an Interview:** I clarify the scenario, state the core idea, give a relevant example, and explain one important trade-off or failure case. I avoid claiming that a pattern or product solves every problem automatically. The trade-off is being concise without becoming misleading. A strong answer names ownership, transaction scope, operating constraints, and how success would be verified. I distinguish what I know from assumptions and use measurements or tests to resolve uncertainty rather than inventing performance guarantees.

**Real-World Analogy or Example:** A good engineer explains both why a bridge fits and which loads it was designed to carry.

**Implementation Details:** A repeatable answer structure:

```text
Clarify requirement -> core behavior -> concrete example
-> trade-off or failure window -> implementation boundary -> verification
```

```mermaid
flowchart LR
    Q[Question] --> R[Relevant requirement]
    R --> D[Decision and example]
    D --> F[Failure and trade-off]
    F --> V[Evidence or test]
```

---

<a id="m17-1"></a>
## 17.1 Basic Questions

**Simplest Definition:** Basic questions test whether architectural terms describe real deployment and ownership behavior.

**How to Explain in an Interview:** I distinguish code organization from deployment topology and business boundaries from technical layers. A monolith can be modular and scalable, while microservices can be tightly coupled. The trade-off is explaining clearly without oversimplifying into a maturity ranking. I use a small order-processing example and connect the definition to releases, data, and failure handling. I also avoid arbitrary rules such as one table per service or a maximum number of code lines.

**Real-World Analogy or Example:** One organized office and many separate offices can each work well under different requirements.

**Implementation Details:**

```json
{
  "codeOrganization": "modules and dependency rules",
  "deploymentTopology": "one artifact or independently released services",
  "quality": "verified behavior, maintainability, and operations"
}
```

<a id="m17-1-1"></a>
### What is Monolithic Architecture?

**Simplest Definition:** A monolith packages the main application capabilities into one coordinated deployment unit.

**How to Explain in an Interview:** It can have multiple projects, modules, and replicas, so monolithic does not mean one file or one machine. Local calls and transactions simplify many workflows. The trade-off is shared release and runtime boundaries, which can create contention or coordination as the system grows. I use a modular structure and measure actual pain before extracting anything. A well-operated monolith is often the right choice for one team or an evolving domain, not a temporary failure awaiting microservices.

**Real-World Analogy or Example:** Departments share one office and coordinated operating schedule.

**Implementation Details:**

```json
{
  "artifact": "Shop.Api",
  "modules": ["Catalog", "Orders", "Billing"],
  "deploymentUnits": 1,
  "canRunMultipleReplicas": true
}
```

<a id="m17-1-2"></a>
### What are Microservices?

**Simplest Definition:** Microservices are independently deployable capability owners communicating through explicit contracts.

**How to Explain in an Interview:** I define them through independent change and ownership, not container count or programming-language variety. Each owns authoritative data and business decisions and must handle remote failure. The trade-off is autonomy versus distributed consistency, telemetry, security, and operational work. If services share unrestricted tables and require synchronized releases, they form a distributed monolith instead. I keep boundaries cohesive and choose extraction only when its release, scale, or isolation value exceeds the additional complexity.

**Real-World Analogy or Example:** Independent businesses exchange approved orders rather than sharing private ledgers.

**Implementation Details:**

```csharp
public sealed record ReserveStock(Guid OperationId, Guid OrderId, int Quantity);
public sealed record StockReserved(Guid EventId, Guid OrderId, long Version);
```

The inventory owner validates stock atomically; the event records a completed fact, not an optimistic guess.

<a id="m17-1-3"></a>
### Monolith vs Microservices

**Simplest Definition:** The main difference is coordinated deployment versus intended independent capability deployment and operation.

**How to Explain in an Interview:** I compare the team's release needs, transaction boundaries, workload profiles, and operating skills. A monolith reduces internal network and coordination overhead; services can isolate releases and resources but add partial failures and eventual consistency. The trade-off is contextual, not a universal ranking. Both need modular design and tests. I prefer the simplest system meeting requirements and make selective extraction reversible where possible rather than turning every module into a service without evidence.

**Real-World Analogy or Example:** One well-run office and separate branches have different coordination and administration costs.

**Implementation Details:**

```json
{
  "monolithFits": ["one team", "local workflows", "evolving boundaries"],
  "servicesFit": ["clear owners", "independent releases", "measured scale differences"],
  "alwaysNeeded": ["contracts", "tests", "monitoring", "recovery"]
}
```

| Aspect | Monolith | Microservices |
|---|---|---|
| Calls | Usually local | Remote boundaries |
| Releases | Coordinated | Compatible independent releases |
| Data | Local coordination easier | Explicit ownership and workflows |
| Operations | Fewer components | More independently operated components |

<a id="m17-1-4"></a>
### Advantages and Disadvantages

**Simplest Definition:** Every architecture exchanges simplicity, autonomy, cost, and coordination in different ways.

**How to Explain in an Interview:** I pair each claimed benefit with its conditions. Microservices can isolate releases if contracts and data are independent; they can also amplify failures through synchronous chains. Monoliths simplify deployment but can suffer shared resource contention. The trade-off is whether the architecture addresses the measured problem. I avoid claiming automatic speed, availability, or lower cost and include staffing, telemetry, and recovery. The best comparison uses a concrete workload and team rather than generic pros-and-cons slogans.

**Real-World Analogy or Example:** Separate workshops provide autonomy but need transport and their own maintenance.

**Implementation Details:**

```json
{
  "benefit": "independent reporting scale",
  "condition": "bounded source access and separate resources",
  "cost": "worker, queue, telemetry, recovery",
  "verify": "interactive latency and operating cost"
}
```

<a id="m17-1-5"></a>
### When to Use Each Architecture

**Simplest Definition:** Choose the smallest deployment model that satisfies business and operating requirements.

**How to Explain in an Interview:** I start with a modular monolith when the domain and team benefit from local simplicity. I choose services for clear ownership and measurable independent release, scale, or isolation needs. The trade-off is shared deployment versus distributed operations. I also check whether critical invariants can stay local and whether the team can support failures. The decision is revisited with evidence; growth alone does not force a rewrite, and microservices do not remove the need for disciplined modularity.

**Real-World Analogy or Example:** Open a branch when its purpose and management are clear, not merely when the office becomes busy.

**Implementation Details:**

```json
{
  "decisionInputs": ["team", "invariants", "release cadence", "scale", "operations"],
  "revisitTrigger": "measured constraint not solved economically in current design"
}
```

---

<a id="m17-2"></a>
## 17.2 Intermediate Questions

**Simplest Definition:** Intermediate questions connect components and tools to their actual responsibilities.

**How to Explain in an Interview:** I separate gateway policy from backend authorization, discovery from health, and containers from orchestration. I compare messaging technologies through delivery and recovery semantics rather than only throughput. The trade-off is a concise explanation versus hiding important configuration and version differences. I state the chosen product and workload and identify what it does not guarantee. Concrete route, message, or deployment examples make the answer useful, while explicit failure behavior shows understanding beyond vocabulary.

**Real-World Analogy or Example:** Know which tool builds, which transports, and which coordinates the work.

**Implementation Details:**

```json
{
  "gateway": "policy and routing",
  "discovery": "locate destinations",
  "broker": "supported message delivery",
  "container": "packaged process",
  "orchestrator": "reconcile workload state"
}
```

<a id="m17-2-1"></a>
### API Gateway

**Simplest Definition:** An API gateway routes client traffic and applies selected shared API controls.

**How to Explain in an Interview:** I use it for stable entry points, routing, throttling, token checks, and telemetry where appropriate. The trade-off is simpler clients and centralized policy versus an extra hop and shared dependency. Backends still enforce resource ownership and business invariants. I avoid turning policy scripts into a central business workflow engine and protect direct backend access when necessary. A subscription key or private route is not a user identity, and CORS is not authorization.

**Real-World Analogy or Example:** Reception checks and directs visitors while departments approve their own cases.

**Implementation Details:** APIM routing-only policy:

```xml
<policies>
  <inbound><base /><set-backend-service backend-id="orders-backend" /></inbound>
  <backend><base /></backend>
  <outbound><base /></outbound>
  <on-error><base /></on-error>
</policies>
```

The named backend and inherited policies must exist; this does not add authentication itself.

<a id="m17-2-2"></a>
### Service Discovery

**Simplest Definition:** Discovery maps a logical service name to supported current destinations.

**How to Explain in an Interview:** I use platform DNS, a server-side endpoint, or a supported registry/client stack according to hosting needs. The trade-off is location transparency versus stale caches and health/configuration dependencies. A resolved address does not prove readiness or authorization, and connection pooling can delay observation of destination changes. I test replacement and scale events with the actual client. Adding a custom registry is unnecessary if the platform already supplies the required discovery behavior.

**Real-World Analogy or Example:** A branch directory locates desks without guaranteeing each clerk is ready or authorized.

**Implementation Details:**

```powershell
Resolve-DnsName -Name 'orders.example.test' -ErrorAction Stop
```

Use the workload's resolver/network for diagnosis rather than relying only on a developer laptop.

<a id="m17-2-3"></a>
### Synchronous vs Asynchronous

**Simplest Definition:** Synchronous collaboration waits for an immediate result; asynchronous collaboration separates acceptance from completion.

**How to Explain in an Interview:** I choose HTTP or gRPC when the current decision needs an answer and messaging when buffering, fan-out, or independent completion fits. The trade-off is direct semantics versus temporal coupling, or decoupling versus eventual status and recovery. Both need identity, deadlines or expiry, idempotency, and observability. Async/await does not itself make an architecture message-driven. A 202 response should follow durable acceptance and provide status, not merely start a task that disappears when the process restarts.

**Real-World Analogy or Example:** A phone call differs from a tracked work ticket.

**Implementation Details:**

```csharp
public sealed record AcceptedOperation(Guid Id, Uri StatusUrl);
public sealed record OperationView(Guid Id, string State, string? FailureCode);
```

Accepted, completed, rejected, and unknown are distinct states.

<a id="m17-2-4"></a>
### Database per Service

**Simplest Definition:** Each service controls its authoritative schema and writes through its own contracts.

**How to Explain in an Interview:** I enforce ownership with permissions and boundaries rather than insisting on one physical server per service. The trade-off is independent schema evolution versus distributed reads and transactions. Other services can keep approved read projections with explicit freshness and reconciliation. Shared-table writes and common administrator credentials undermine the pattern. I also consider shared infrastructure failure and capacity coupling, because logical separation does not provide every isolation property needed by a high-risk workload.

**Real-World Analogy or Example:** Departments own their ledgers even if a managed archive hosts them.

**Implementation Details:**

```json
{
  "OrdersWrites": ["OrdersDb"],
  "PaymentsWrites": ["PaymentsDb"],
  "integration": "versioned API/events",
  "crossServicePrivateTableWrites": false
}
```

<a id="m17-2-5"></a>
### RabbitMQ vs Azure Service Bus

**Simplest Definition:** Both can support work messaging, but their topology, features, operations, and cloud integration differ.

**How to Explain in an Interview:** I compare routing, acknowledgment, ordering, failure handling, capacity, and operating model for the workload. RabbitMQ offers exchange/queue flexibility and can be self-managed or hosted; Service Bus is an Azure-managed broker with queues, topics, locks, and supported sessions. The trade-off is control and ecosystem versus managed integration and tier constraints. Neither gives exactly-once arbitrary business effects automatically. I test the selected client and product version and include identity, network, cost, and team expertise.

**Real-World Analogy or Example:** Compare a configurable dispatch office with a managed dispatch service using the actual delivery rules.

**Implementation Details:**

```json
{
  "compare": ["routing", "redelivery", "ordering scope", "DLQ", "throughput"],
  "operations": ["hosting", "upgrades", "identity", "monitoring", "recovery"],
  "bothNeed": ["idempotent effects", "bounded retries", "explicit publication boundary"]
}
```

<a id="m17-2-6"></a>
### Docker vs Kubernetes

**Simplest Definition:** Docker tooling builds and runs container artifacts; Kubernetes orchestrates workloads across supported nodes and runtimes.

**How to Explain in an Interview:** I distinguish packaging from orchestration. An OCI-compatible image can run through different runtimes, and Kubernetes does not require the Docker Engine to be the node runtime. The trade-off is convenient local container tooling versus cluster scheduling, rollout, and operating complexity. Kubernetes is not necessary for every containerized API, and it does not build the business application or guarantee data reliability. I choose a simpler managed host when its abstractions already meet the requirement.

**Real-World Analogy or Example:** Standardized packages and the fleet dispatch system are different parts of delivery.

**Implementation Details:**

```text
Source -> image build -> registry -> compatible container runtime
Kubernetes -> schedules Pods and reconciles declared workload state
Database correctness and application contracts remain application responsibilities
```

---

<a id="m17-3"></a>
## 17.3 Advanced Questions

**Simplest Definition:** Advanced questions examine correctness and recovery under concurrency, partial failure, and change.

**How to Explain in an Interview:** I analyze the crash windows and authority boundaries before proposing a pattern. I distinguish local atomicity, distributed visibility, durable acceptance, and external side effects. The trade-off is that stronger coordination or more infrastructure can solve one risk while adding another. I explain how I would test duplicate delivery, uncertain outcomes, stale versions, and failover. A confident list of libraries is weaker than a precise account of what can fail and how the system detects and recovers from it.

**Real-World Analogy or Example:** An experienced engineer explains the emergency procedure as clearly as normal operation.

**Implementation Details:**

```text
Receive -> local commit -> response/ack lost -> repeat
Question: which durable identity and atomic boundary prevent a second effect?
Verification: concurrent duplicate and crash-after-commit tests
```

<a id="m17-3-1"></a>
### Saga vs Distributed Transaction

**Simplest Definition:** A saga coordinates local commits and compensation; distributed atomic commit has a different all-or-nothing coordination model.

**How to Explain in an Interview:** I choose from the invariant and supported environment. A saga accepts intermediate states and persists progress, retries, and compensation obligations. It is not global ACID rollback, and compensation can fail or be imperfect. The trade-off is availability and ownership autonomy versus workflow complexity. Distributed transactions can fit some systems but have coordination and support constraints. I do not claim microservices forbid them universally, and I keep external provider semantics explicit rather than assuming every action can join one transaction.

**Real-World Analogy or Example:** Separate booking cancellations differ from one cashier's uncommitted ledger rollback.

**Implementation Details:**

```csharp
public sealed record SagaState(
    Guid CorrelationId, string Step, Guid PaymentOperationId, long Version);
```

Persist outgoing intent and state safely; timeout means an outcome may be unknown, not necessarily rejected.

<a id="m17-3-2"></a>
### CQRS vs Event Sourcing

**Simplest Definition:** CQRS separates read and write models; event sourcing makes accepted events the authoritative state history.

**How to Explain in an Interview:** They can be used together or independently. CQRS may use ordinary relational tables and separate handlers, while event sourcing rebuilds state from an ordered event stream. The trade-off for CQRS is extra models and possible lag; event sourcing adds event evolution, replay, and privacy/recovery complexity. Publishing integration events after table updates is not event sourcing. I choose each for a real need and ensure replay does not repeat external side effects.

**Real-World Analogy or Example:** A dashboard versus an approval ledger is one distinction; storing every ledger event as truth is another.

**Implementation Details:**

```json
{
  "CQRS": "separate command and query responsibilities",
  "eventSourcing": "event stream is authoritative",
  "neitherImplies": ["microservices", "separate physical database", "exactly-once effects"]
}
```

<a id="m17-3-3"></a>
### Circuit Breaker vs Retry

**Simplest Definition:** Retry repeats one eligible operation; a circuit breaker uses shared failure observations to stop calls temporarily.

**How to Explain in an Interview:** Retry helps some transient failures within a budget, while a breaker limits repeated pressure on an unhealthy dependency. The trade-off is recovery opportunities versus added load or temporary rejection. They can be combined with correct ordering and deadlines, but neither makes unsafe writes idempotent. A breaker needs meaningful shared lifetime; creating it per request loses its history. I test half-open recovery and avoid counting every business rejection as a dependency outage.

**Real-World Analogy or Example:** Redial after a busy signal versus stop calling a broken switchboard for a while.

**Implementation Details:** Configuration decision, not a complete Polly pipeline:

```json
{
  "retry": "eligible safe operation, bounded attempts and jitter",
  "breaker": "shared dependency health state and recovery probes",
  "totalBudget": "fits caller deadline",
  "unsafeMutation": "requires explicit idempotency"
}
```

<a id="m17-3-4"></a>
### Distributed Data Consistency

**Simplest Definition:** Distributed consistency defines what different readers and owners can observe during concurrent and delayed updates.

**How to Explain in an Interview:** I begin with the user contract and invariant. A status projection can lag, while stock allocation must be protected by its authoritative owner. The trade-off is coordination versus latency and availability. I use source versions, idempotency, and reconciliation for derived views and keep caches within the permitted freshness policy. Strong database reads do not atomically include a remote payment, and eventual consistency is not permission to lose changes silently. I test cross-instance reads and failure recovery.

**Real-World Analogy or Example:** A branch noticeboard can lag, but the owner still controls the actual reservation.

**Implementation Details:**

```csharp
public sealed record ProjectedOrder(
    Guid Id, string State, long SourceVersion, DateTimeOffset ProjectedAt);
```

Apply newer source versions atomically and define delete and replay behavior.

<a id="m17-3-5"></a>
### Idempotency

**Simplest Definition:** Repeated execution of one identified operation should preserve its intended single-operation business effect.

**How to Explain in an Interview:** I define the key scope, payload fingerprint, durable result, and retention. The local effect and dedup record must commit atomically, and concurrent duplicates must not both proceed. The trade-off is bookkeeping versus safe retry after lost replies. A key reused with different input is rejected. External effects need provider support or reconciliation, and an in-memory set or broker duplicate window does not protect every replay horizon or process failure.

**Real-World Analogy or Example:** One transfer reference creates one transfer even if the request is repeated.

**Implementation Details:** Existing SQL Server operation table:

```sql
CREATE UNIQUE INDEX UX_Operations_Tenant_Key
ON dbo.Operations(TenantId, OperationId);
```

The constraint complements a transaction containing fingerprint, result, and effect; it is not the complete implementation.

<a id="m17-3-6"></a>
### Microservices Security

**Simplest Definition:** Secure services validate identity and enforce permissions and resource scope at every intended boundary.

**How to Explain in an Interview:** I validate tokens for the receiving API, then check scopes or app roles and resource ownership. Workload identity reduces secrets, while least privilege and private connectivity limit exposure. The trade-off is explicit configuration versus dangerous implicit trust. An internal IP, decoded JWT, or gateway route is not authorization. I test missing and wrong-audience tokens, insufficient permissions, and cross-tenant access and avoid logging credentials. User identity and the service's database credential are separate concerns.

**Real-World Analogy or Example:** Campus entry does not grant permission to every records room.

**Implementation Details:** Exact delegated-scope parsing after real authentication:

```csharp
bool allowed = user.Identity?.IsAuthenticated == true
    && user.FindAll("scp").Any(c => c.Value
        .Split(' ', StringSplitOptions.RemoveEmptyEntries)
        .Contains("Orders.Read", StringComparer.Ordinal));
```

The endpoint still checks resource ownership; application-only tokens need a deliberate app-role policy.

<a id="m17-3-7"></a>
### Production Troubleshooting

**Simplest Definition:** Troubleshooting narrows impact and cause using safe evidence before changing the system.

**How to Explain in an Interview:** I establish a timeline, affected operations, and recent changes, then correlate traces, logs, metrics, and dependency outcomes. The trade-off is fast mitigation versus preserving evidence and avoiding speculative damage. I distinguish auth, routing, saturation, concurrency, and business failures. Restarting may mitigate but is not a root-cause explanation. I use reversible actions and verify the original user objective, and I never disable token validation, expose secrets, or endlessly retry as a substitute for understanding the failure.

**Real-World Analogy or Example:** Find the blocked road and affected deliveries before rerouting the entire city.

**Implementation Details:** Workspace-scoped KQL with configured Application Insights telemetry:

```kusto
AppRequests
| where TimeGenerated > ago(30m)
| where ResultCode in ("500", "503", "429")
| summarize ObservedFailures = count() by AppRoleName, Name, ResultCode
| top 20 by ObservedFailures desc
```

Missing data can mean missing collection; correlate selected traces and platform logs too.

<a id="m17-3-8"></a>
### Monolith Migration Strategy

**Simplest Definition:** Extract a justified capability incrementally with explicit contract, data, operating, and recovery plans.

**How to Explain in an Interview:** I baseline the actual problem and first consider modularization or local optimization. For a justified extraction I choose clear ownership, add a seam and tests, copy and reconcile data, then transfer authority and traffic under observation. The trade-off is lower replacement risk versus coexistence complexity. I keep one writer per fact and do not mirror side-effecting commands casually. Rollback after new writes needs reconciliation, and source retirement happens only after verified behavior and operational sign-off.

**Real-World Analogy or Example:** Move one department with its records and an approved handover, not the entire company overnight.

**Implementation Details:**

```text
Baseline -> isolate module -> define contract -> prepare new owner
-> backfill/catch up -> validate -> transfer write authority -> route traffic
-> observe and reconcile -> retire old path after approval
```

**References:** [Microservice architecture](https://learn.microsoft.com/azure/architecture/guide/architecture-styles/microservices), [saga](https://learn.microsoft.com/azure/architecture/patterns/saga), [CQRS](https://learn.microsoft.com/azure/architecture/patterns/cqrs), [event sourcing](https://learn.microsoft.com/azure/architecture/patterns/event-sourcing), [circuit breaker](https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker), [Strangler Fig](https://learn.microsoft.com/azure/architecture/patterns/strangler-fig).
