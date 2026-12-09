Notes are prepared by Harshal Dhake

<pre>
<a href="#m16">16. ADVANCED SYSTEM DESIGN</a>
│   │
│   ├── <a href="#m16-1">16.1 Scalability</a>
│   │   ├── <a href="#m16-1-1">Horizontal Scaling</a>
│   │   ├── <a href="#m16-1-2">Vertical Scaling</a>
│   │   ├── <a href="#m16-1-3">Load Balancing</a>
│   │   ├── <a href="#m16-1-4">Caching</a>
│   │   ├── <a href="#m16-1-5">Redis</a>
│   │   └── <a href="#m16-1-6">Database Scaling</a>
│   │
│   ├── <a href="#m16-2">16.2 Reliability</a>
│   │   ├── <a href="#m16-2-1">Fault Tolerance</a>
│   │   ├── <a href="#m16-2-2">High Availability</a>
│   │   ├── <a href="#m16-2-3">Disaster Recovery</a>
│   │   ├── <a href="#m16-2-4">Graceful Degradation</a>
│   │   └── <a href="#m16-2-5">Backpressure</a>
│   │
│   ├── <a href="#m16-3">16.3 Distributed Systems</a>
│   │   ├── <a href="#m16-3-1">CAP Theorem</a>
│   │   ├── <a href="#m16-3-2">Consistency Models</a>
│   │   ├── <a href="#m16-3-3">Network Partitions</a>
│   │   ├── <a href="#m16-3-4">Distributed Locks</a>
│   │   ├── <a href="#m16-3-5">Idempotency</a>
│   │   └── <a href="#m16-3-6">Distributed Transactions</a>
│   │
│   └── <a href="#m16-4">16.4 Architecture Decisions</a>
│       ├── <a href="#m16-4-1">Architecture Decision Records</a>
│       ├── <a href="#m16-4-2">Trade-Off Analysis</a>
│       ├── <a href="#m16-4-3">Cost vs Complexity</a>
│       ├── <a href="#m16-4-4">Performance vs Consistency</a>
│       ├── <a href="#m16-4-5">Build vs Buy</a>
│       └── <a href="#m16-4-6">Monolith vs Microservices Selection</a>
│
</pre>

> **Scope:** Independent system-design records and .NET 10 fragments, not a deployed system. Numbers are synthetic planning or acceptance inputs. Redis examples need compatible `Microsoft.Extensions.Caching.StackExchangeRedis`, injected `IDistributedCache cache`, and secure connection configuration. SQL examples describe preexisting tables and parameters. No load tests, data writes, or cloud actions were executed.

<a id="m16"></a>
# 16. ADVANCED SYSTEM DESIGN

**Simplest Definition:** Advanced design balances scale, correctness, failure recovery, and operating cost under explicit requirements.

**How to Explain in an Interview:** I clarify the workload, invariants, latency and availability objectives, recovery needs, and team constraints. I then estimate capacity and choose the simplest topology that can be validated against them. The trade-off is that more redundancy, caching, or distribution can improve one dimension while increasing another risk. I test peak load and failure together and document assumptions. A design is not complete because it names fashionable products; it needs evidence and an operating plan.

**Real-World Analogy or Example:** A city plan must handle normal traffic, growth, accidents, and maintenance budgets.

**Implementation Details:** A shared design brief:

```json
{
  "peakReadRps": 1000,
  "peakWriteRps": 100,
  "readP95TargetMs": 200,
  "criticalInvariant": "one accepted payment effect per operation",
  "recovery": "RPO/RTO agreed before implementation"
}
```

```mermaid
flowchart TD
    R[Requirements and invariants] --> C[Capacity estimates]
    R --> F[Failure and recovery model]
    C --> O[Candidate architecture]
    F --> O
    O --> T[Representative tests]
    T --> D[Recorded trade-offs and operating plan]
```

---

<a id="m16-1"></a>
## 16.1 Scalability

**Simplest Definition:** Scalability is the ability to handle growing work while preserving required service behavior.

**How to Explain in an Interview:** I measure workload shape, concurrency, data growth, and bottlenecks before choosing scale-up or scale-out. The trade-off is capacity and cost versus coordination and downstream pressure. A system that handles more requests by returning errors or stale unauthorized data has not met the objective. I test realistic traffic skew and tail latency and include connection pools, queues, and storage. Scaling the easiest tier is not useful if another dependency remains the limiting resource.

**Real-World Analogy or Example:** More cashiers help only if payment and inventory can serve them.

**Implementation Details:** Estimate average concurrency under steady-state assumptions.

```csharp
double arrivalRatePerSecond = 1000;
double meanResponseSeconds = 0.1;
Console.WriteLine(arrivalRatePerSecond * meanResponseSeconds); // 100 average in flight.
```

This is not a p95 capacity proof or a substitute for load testing.

<a id="m16-1-1"></a>
### Horizontal Scaling

**Simplest Definition:** Horizontal scaling adds instances that share the workload.

**How to Explain in an Interview:** I externalize authoritative state and make work repeat-safe so another instance can handle the next request or delivery. The trade-off is capacity and fault-domain options versus synchronization, connection growth, and routing complexity. I ensure replicas are actually distributed and have sufficient downstream capacity. Sticky sessions can improve some experiences but are not a complete durability strategy. I also test scale-in and graceful shutdown because adding instances is easier than safely removing them while work is in flight.

**Real-World Analogy or Example:** Open more counters with access to the same authoritative ledger.

**Implementation Details:**

```json
{
  "instances": 4,
  "sharedAuthority": "durable database",
  "workDistribution": "load balancer or competing consumers",
  "scaleIn": "drain or safely release in-flight work"
}
```

<a id="m16-1-2"></a>
### Vertical Scaling

**Simplest Definition:** Vertical scaling increases the resources available to one instance.

**How to Explain in an Interview:** I consider more CPU, memory, or I/O when one process can use those resources effectively and the platform supports the change. The trade-off is simpler topology versus hardware limits, possible restart, and a larger single failure unit. A bigger instance will not necessarily fix lock contention, a serialized algorithm, or an inefficient query. I measure the bottleneck and compare price/performance and recovery behavior rather than assuming a larger SKU gives a proportional improvement.

**Real-World Analogy or Example:** A larger machine helps only if the workflow can use its extra power.

**Implementation Details:**

```json
{
  "hypothesis": "working set exceeds memory and causes repeated I/O",
  "change": "larger memory tier",
  "verify": ["cache misses", "I/O", "p95", "cost"],
  "notAssumed": "linear speedup"
}
```

<a id="m16-1-3"></a>
### Load Balancing

**Simplest Definition:** Load balancing distributes connections or requests among eligible destinations.

**How to Explain in an Interview:** I choose layer-four or layer-seven behavior according to protocol, TLS, routing, and health needs. The trade-off is spreading demand versus state, connection persistence, and draining concerns. Round-robin does not guarantee equal work because requests differ in duration and cost. I test long-lived connections and backend failure and ensure health checks reflect routing eligibility. A load balancer cannot make a shared unavailable database redundant or guarantee fairness across a hot tenant's requests by itself.

**Real-World Analogy or Example:** A dispatcher assigns customers to clerks whose cases take different amounts of time.

**Implementation Details:**

```json
{
  "algorithm": "choose for workload",
  "mustTest": ["long-lived connections", "slow backend", "draining", "health removal"],
  "authoritativeState": "not tied to one instance"
}
```

<a id="m16-1-4"></a>
### Caching

**Simplest Definition:** Caching reuses data when the application accepts its freshness and scope guarantees.

**How to Explain in an Interview:** I define the key, tenant and permission scope, expiry, invalidation, and source-failure behavior before caching. The trade-off is reduced latency and source load versus stale data, memory, and stampedes. I use bounded keys and consider single-flight or other supported stampede controls. A cache miss is not a business absence, and an unavailable source must not silently become an empty successful result. Strict reservations and authorization decisions often need an authoritative check despite a useful cached display.

**Real-World Analogy or Example:** A catalog copy speeds browsing but cannot guarantee the last item is still available.

**Implementation Details:** Distributed cache write for a safe display value:

```csharp
using Microsoft.Extensions.Caching.Distributed;

await cache.SetStringAsync("catalog:demo:sku-7:label", "Blue pen",
    new DistributedCacheEntryOptions
    {
        AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(1)
    }, ct);
```

Use the authorized tenant in the real key; this does not implement invalidation or business authority.

<a id="m16-1-5"></a>
### Redis

**Simplest Definition:** Redis provides in-memory data structures with deployment-specific persistence and replication options.

**How to Explain in an Interview:** I use Redis for suitable caches or coordination only after understanding the selected service's durability and failover semantics. The trade-off is low-latency shared state versus memory, eviction, and operational constraints. A cache deployment is not automatically a durable ledger or a safe distributed lock service. I reuse supported clients, secure connectivity, bound key growth, and monitor latency and eviction. Product-specific managed Redis offerings can differ, so I verify features and support rather than assuming every Redis-compatible endpoint behaves identically.

**Real-World Analogy or Example:** A fast shared workbench is useful but should not be mistaken for a permanent archive.

**Implementation Details:** Host registration with compatible caching package:

```csharp
string redis = builder.Configuration.GetConnectionString("Redis")
    ?? throw new InvalidOperationException("ConnectionStrings:Redis is required.");
builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = redis;
    options.InstanceName = "study-orders:";
});
```

Use supported TLS and authentication and never print the credential-bearing connection string.

<a id="m16-1-6"></a>
### Database Scaling

**Simplest Definition:** Database scaling changes query work, capacity, replication, or partitioning to meet demand.

**How to Explain in an Interview:** I first inspect expensive queries, indexes, lock waits, data growth, and connection pressure. Then I consider more resources, read replicas, partitioning, or a read projection according to actual semantics. The trade-off is capacity versus consistency, migration, and operating cost. Read replicas do not increase every write path's capacity, and sharding can make joins and transactions harder. I validate skew and worst-case keys and avoid adding application replicas that merely overload the same database faster.

**Real-World Analogy or Example:** Improve the archive catalog before building more rooms or copying records to branches.

**Implementation Details:**

```json
{
  "firstMeasure": ["query work", "waits", "connections", "key skew"],
  "candidateChanges": ["index/query fix", "capacity", "read projection", "partitioning"],
  "mustPreserve": ["invariants", "recovery", "required read freshness"]
}
```

---

<a id="m16-2"></a>
## 16.2 Reliability

**Simplest Definition:** Reliability is the ability to provide the required behavior over time, including under faults.

**How to Explain in an Interview:** I define user-facing objectives and the failure modes the system must tolerate. Redundancy, bounded retries, isolation, recovery, and observability all contribute. The trade-off is investment and complexity versus interruption and data risk. I avoid claiming reliability from replica count alone and test dependency and regional failures. Correctness matters too: consistently returning the wrong balance is not reliable service. I distinguish live availability from disaster recovery and backups from replicas.

**Real-World Analogy or Example:** A transport network must deliver safely and recover, not only keep vehicles moving.

**Implementation Details:**

```json
{
  "serviceObjective": "agreed successful operations within latency budget",
  "faults": ["instance loss", "dependency timeout", "region outage"],
  "evidence": ["load tests", "fault drills", "restore drill"]
}
```

<a id="m16-2-1"></a>
### Fault Tolerance

**Simplest Definition:** Fault tolerance preserves defined behavior when selected components fail.

**How to Explain in an Interview:** I identify which faults are tolerated and how the system detects and contains them. A retry can handle a brief failure, while redundancy and isolation address different cases. The trade-off is extra resources and coordination versus continuity. I test correlated failures and recovery paths, not only killing one idle process. Some actions must fail closed instead of degrading, especially authorization or uncertain payments. Tolerance has a scope and budget; it is not immunity to every possible failure.

**Real-World Analogy or Example:** A spare vehicle helps with one breakdown, not a closed road used by every vehicle.

**Implementation Details:**

```json
{
  "fault": "one worker crashes after local commit",
  "toleranceMechanism": "redelivery plus durable idempotency",
  "assertion": "one business effect despite repeated handling"
}
```

<a id="m16-2-2"></a>
### High Availability

**Simplest Definition:** High availability minimizes service interruption through appropriate redundancy and recovery.

**How to Explain in an Interview:** I map shared dependencies and failure domains and ensure spare capacity can serve the surviving workload. The trade-off is cost and coordination versus continuity. Two replicas on one failing node or behind one broken credential can fail together. I configure health, routing, draining, and supported zone distribution and test real user operations. A platform control-plane SLA does not automatically become the application's SLA, and data correctness remains necessary during failover and recovery.

**Real-World Analogy or Example:** A second counter needs independent enough power, staff, and access to keep serving.

**Implementation Details:**

```json
{
  "redundancy": ["multiple instances", "appropriate failure domains"],
  "sharedRiskReview": ["database", "identity", "routing", "configuration"],
  "capacityAfterFailure": "measured, not assumed"
}
```

<a id="m16-2-3"></a>
### Disaster Recovery

**Simplest Definition:** Disaster recovery restores service and data after failures beyond normal high-availability handling.

**How to Explain in an Interview:** I agree RPO and RTO, choose backup and regional strategies, and rehearse a restore and application reconnection. RPO bounds acceptable data loss; RTO targets recovery time. The trade-off is recovery capability versus storage, infrastructure, and operating cost. Replication does not protect against every logical deletion or corruption. I include identities, secrets, DNS, message state, and external dependencies in the runbook because restoring a database alone may not restore a usable business service.

**Real-World Analogy or Example:** Reopening after a flood requires records, equipment, access, and staff procedures.

**Implementation Details:**

```json
{
  "RPO": "business-approved data-loss window",
  "RTO": "business-approved recovery target",
  "drill": ["restore", "reconfigure access", "reconcile", "authorized smoke tests"],
  "backupExistsIsEnough": false
}
```

<a id="m16-2-4"></a>
### Graceful Degradation

**Simplest Definition:** Degradation keeps explicitly permitted partial functionality available while required guarantees remain honest.

**How to Explain in an Interview:** I classify optional and mandatory dependencies. Recommendations can disappear with a clear unavailable state, while payment authorization cannot be replaced with a successful default. The trade-off is usefulness during incidents versus reduced features and freshness. I expose degraded status, monitor its duration, and define recovery. I avoid broad catches returning empty lists because callers cannot distinguish no data from a dependency outage. The business, not a generic resilience library, decides what alternative behavior is acceptable.

**Real-World Analogy or Example:** A shop can stop showing advertisements while still refusing sales it cannot validate.

**Implementation Details:**

```csharp
public sealed record OptionalPanel<T>(
    T? Data, bool Unavailable, DateTimeOffset? ObservedAt);
```

Return real retained data only within an approved age policy; do not invent a successful required result.

<a id="m16-2-5"></a>
### Backpressure

**Simplest Definition:** Backpressure slows or rejects producers when consumers or dependencies cannot safely accept more work.

**How to Explain in an Interview:** I bound queues and concurrency and communicate overload explicitly instead of allowing memory and latency to grow without limit. The trade-off is controlled rejection or waiting versus collapse under unbounded demand. Durable acceptance must be distinguished from an in-memory queue write. I monitor queue age and downstream saturation and choose whether callers retry later. Increasing a queue size can hide a capacity mismatch temporarily while making recovery slower and user-visible completion less predictable.

**Real-World Analogy or Example:** Stop admitting customers when the waiting room is full.

**Implementation Details:** In-process channel, not a durable job queue:

```csharp
using System.Threading.Channels;

var queue = Channel.CreateBounded<Guid>(new BoundedChannelOptions(100)
{
    FullMode = BoundedChannelFullMode.Wait
});
await queue.Writer.WriteAsync(operationId, ct);
```

Reuse the channel and run consumers; do not report restart-safe acceptance unless work is durably persisted elsewhere.

---

<a id="m16-3"></a>
## 16.3 Distributed Systems

**Simplest Definition:** Distributed systems coordinate state and work across independently failing communication boundaries.

**How to Explain in an Interview:** I assume partial failure, uncertain outcomes, duplicate delivery, stale reads, and imperfect clocks. I define ownership and invariants before choosing protocols or locks. The trade-off is scale and geographic reach versus coordination and recovery. Stronger read consistency, distributed locks, and global transactions each address different concerns and have limits. I test pauses and network partitions as well as crashes, because a slow old participant can still act after a replacement has started.

**Real-World Analogy or Example:** Disconnected offices need explicit authority and reconciliation rules.

**Implementation Details:**

```text
Request sent -> remote commit -> response lost
Observed result: timeout
Business result: unknown, not necessarily failed
Recovery: same operation identity and authoritative outcome lookup
```

<a id="m16-3-1"></a>
### CAP Theorem

**Simplest Definition:** During a network partition, a distributed system cannot guarantee both linearizable consistency and CAP availability for affected operations.

**How to Explain in an Interview:** CAP is about a communication partition, not a slogan to choose any two letters permanently. Consistency means a linearizable view, while availability has a formal response requirement for nonfailed nodes. The trade-off appears when disconnected participants cannot coordinate one latest order of updates. Outside partitions, latency and consistency choices still matter. I avoid labeling all NoSQL databases AP or confusing CAP consistency with ACID's invariant consistency, and I discuss the specific operation and product configuration.

**Real-World Analogy or Example:** Two disconnected offices cannot always answer immediately and also promise one latest shared ledger.

**Implementation Details:**

```text
A and B hold x=1; link fails; A accepts x=2.
B read:
  return x=1 -> not the latest linearizable value
  wait/reject -> reduce availability for that operation
```

<a id="m16-3-2"></a>
### Consistency Models

**Simplest Definition:** Consistency models specify which visibility and ordering guarantees readers and writers receive.

**How to Explain in an Interview:** I turn the requirement into behavior: latest committed value, read-your-writes, monotonic reads, or a permitted lag. The trade-off is coordination, latency, and availability. I include application caches and projections because a strong database does not make a stale cache current. Consistency is distinct from transaction scope and business invariants. A session guarantee may require context propagation across application instances, so I test the real workflow rather than assuming a client option covers every caller.

**Real-World Analogy or Example:** A current master ledger and a recent branch copy support different decisions.

**Implementation Details:**

```json
{
  "checkoutConfirmation": "caller must observe its accepted order",
  "recommendations": "bounded stale data may be acceptable",
  "stockReservation": "atomic owner-side invariant, not a cached read"
}
```

<a id="m16-3-3"></a>
### Network Partitions

**Simplest Definition:** A network partition prevents some distributed participants from communicating even if they remain running.

**How to Explain in an Interview:** I distinguish network partitions from database data partitions. During a communication failure, peers may disagree about health or leadership and requests may arrive late. The trade-off is continuing work versus coordinating correctness. I define which actions stop, which may proceed locally, and how recovery reconciles state. I test delayed and one-way communication failures, not only a clean shutdown. Timeouts are observations, not proof another participant is dead or that its work never committed.

**Real-World Analogy or Example:** Both offices have power while the road and phone line between them are broken.

**Implementation Details:**

```json
{
  "test": "approved nonproduction communication partition",
  "observe": ["accepted writes", "stale reads", "leadership", "recovery"],
  "assert": ["no duplicate business effect", "explicit unavailable operations"]
}
```

<a id="m16-3-4"></a>
### Distributed Locks

**Simplest Definition:** Distributed locks coordinate exclusive access under a particular storage and failure model.

**How to Explain in an Interview:** I prefer local database constraints or atomic operations when they directly protect the invariant. A distributed lease may expire while an old holder is paused and later resumes, so fencing or conditional writes can be necessary. The trade-off is coordination versus latency, availability, and correctness complexity. I do not treat a local mutex or cache flag as a distributed guarantee. The protected resource must enforce the token or condition; a lock name alone does not stop stale work.

**Real-World Analogy or Example:** An expired supervisor badge must stop authorizing changes after a newer supervisor takes over.

**Implementation Details:** SQL Server fencing fragment for an existing protected row:

```sql
UPDATE dbo.ProtectedState
SET Value = @value, LastFencingToken = @token
WHERE ResourceId = @resourceId
  AND LastFencingToken <= @token;
```

Tokens must come from a trusted monotonic issuer and affected-row failure must be handled. This only rejects older holders after a newer token is recorded; it is not a complete lease implementation or authorization system.

<a id="m16-3-5"></a>
### Idempotency

**Simplest Definition:** Idempotency preserves the intended single-operation effect when the same logical request is repeated.

**How to Explain in an Interview:** I define a stable key, scope, request fingerprint, result, and retention. The local effect and dedup record need one atomic boundary, and concurrent duplicates must not both execute. The trade-off is durable bookkeeping versus safe retry and recovery. The same key with a different payload is rejected, not silently mapped to an old result. External providers need their own idempotency or reconciliation contract, and an in-memory dictionary cannot cover restarts, replicas, or indefinite replay.

**Real-World Analogy or Example:** One transfer reference produces one transfer despite repeated receipt requests.

**Implementation Details:** A durable operation model:

```csharp
public sealed record OperationReceipt(
    string TenantId, Guid OperationId, string RequestHash,
    string State, string? ResultReference);
```

Enforce uniqueness and transactionality in storage; computing a hash alone prevents nothing.

<a id="m16-3-6"></a>
### Distributed Transactions

**Simplest Definition:** Distributed transactions coordinate changes spanning more than one local transaction boundary.

**How to Explain in an Interview:** I first reduce the invariant to one owner where practical. Supported atomic commit protocols can fit some environments, while service workflows often use local transactions, outbox, and sagas. The trade-off is stronger coordination and possible blocking versus eventual consistency and compensation. A saga does not provide global ACID rollback, and stronger read consistency does not include an external payment in a database transaction. I define uncertain outcomes, retries, and reconciliation explicitly rather than hiding partial progress.

**Real-World Analogy or Example:** Separate providers can require new cancellation actions rather than one shared undo button.

**Implementation Details:**

```json
{
  "localAtomic": ["order update", "outbox insert"],
  "remoteStep": "payment owner transaction",
  "workflow": ["persist progress", "handle outcome", "compensate or reconcile"],
  "globalRollbackAssumed": false
}
```

---

<a id="m16-4"></a>
## 16.4 Architecture Decisions

**Simplest Definition:** Architecture decisions record a significant choice, its context, alternatives, consequences, and validation.

**How to Explain in an Interview:** I make assumptions and trade-offs visible so future teams understand why the design fit at the time. The trade-off is documentation effort versus repeated debates and unexplained constraints. I keep records concise and revisit them when evidence changes. Decisions should connect to measurable outcomes and operating capability rather than product preference. I also distinguish reversible implementation choices from expensive data, protocol, and organizational commitments that deserve more analysis.

**Real-World Analogy or Example:** A construction record explains why a wall is load-bearing before someone tries to remove it.

**Implementation Details:**

```json
{
  "decision": "use managed queue for fulfillment",
  "context": "bursty asynchronous work",
  "alternatives": ["synchronous call", "database job table"],
  "consequences": ["eventual status", "idempotent worker", "backlog operations"]
}
```

<a id="m16-4-1"></a>
### Architecture Decision Records

**Simplest Definition:** ADRs preserve the rationale and consequences of significant design choices.

**How to Explain in an Interview:** I record the problem, assumptions, options, chosen approach, and how it will be validated. An ADR is not a long design manual or a guarantee the decision never changes. The trade-off is lightweight traceability versus document maintenance. I mark superseded decisions instead of silently rewriting history and link them to implementation and evidence. A useful record explains rejected alternatives and revisit conditions so future changes are based on context rather than guessing what the original team intended.

**Real-World Analogy or Example:** Meeting notes explain why a route was chosen and when it should be reconsidered.

**Implementation Details:**

```json
{
  "id": "ADR-007",
  "status": "accepted",
  "choice": "modular monolith",
  "revisitWhen": "independent release bottleneck is measured",
  "evidence": "current team and transaction requirements"
}
```

<a id="m16-4-2"></a>
### Trade-Off Analysis

**Simplest Definition:** Trade-off analysis compares options against weighted requirements and explicit risks.

**How to Explain in an Interview:** I compare latency, correctness, resilience, delivery speed, cost, and operating skills rather than searching for a universally best architecture. The trade-off is that improving one dimension may worsen another, and uncertain assumptions need experiments. I state which constraints are nonnegotiable and which are preferences. A scoring table helps discussion but does not turn guesses into facts. I validate decisive assumptions with prototypes or measurements and record why the chosen compromise is acceptable.

**Real-World Analogy or Example:** Choose transport by arrival deadline, cargo safety, cost, and route risk.

**Implementation Details:**

```json
{
  "hardConstraints": ["no duplicate charge", "data residency"],
  "compare": ["p95", "recovery", "team effort", "monthly cost"],
  "unknowns": ["peak data skew"],
  "experiment": "representative load test before commitment"
}
```

<a id="m16-4-3"></a>
### Cost vs Complexity

**Simplest Definition:** Total cost includes infrastructure, delivery, support, recovery, and the cognitive load of operating the design.

**How to Explain in an Interview:** I avoid comparing only a cloud SKU price. Additional databases, brokers, pipelines, identities, and on-call procedures have engineering and incident costs. The trade-off is specialized efficiency versus a larger platform to maintain. A simpler managed service can cost more per unit while reducing total ownership cost, and self-hosting can fit when expertise and scale justify it. I use measured demand and staffing assumptions and do not claim savings without stating the basis and risks.

**Real-World Analogy or Example:** A cheaper vehicle can cost more after maintenance, staffing, and downtime.

**Implementation Details:**

```json
{
  "totalCostInputs": ["compute", "storage", "network", "telemetry",
                      "engineering", "on-call", "recovery"],
  "comparisonPeriod": "representative operating year"
}
```

<a id="m16-4-4"></a>
### Performance vs Consistency

**Simplest Definition:** Stronger coordination can cost latency or availability, while weaker visibility guarantees may not satisfy every operation.

**How to Explain in an Interview:** I define the required observable behavior before weakening consistency for speed. A dashboard may tolerate lag, while a reservation must protect stock at the owner. The trade-off is coordination cost versus semantics, not an abstract choice between correctness and performance. Caches and projections also affect freshness. I benchmark the same workload and topology and verify behavior under failure. A faster response that accepts an invalid financial operation is not a successful optimization.

**Real-World Analogy or Example:** A local catalog is fine for browsing; an authoritative ledger is needed for committing a sale.

**Implementation Details:**

```json
{
  "browse": "bounded stale catalog acceptable",
  "reserve": "atomic current owner decision",
  "verify": ["latency", "accepted invariants", "read-after-write contract"]
}
```

<a id="m16-4-5"></a>
### Build vs Buy

**Simplest Definition:** Build-versus-buy compares owning an implementation with adopting a managed or packaged capability.

**How to Explain in an Interview:** I evaluate whether the capability differentiates the business and whether existing products meet security, reliability, integration, and cost needs. The trade-off is control and customization versus development, maintenance, licensing, and vendor dependence. Buying does not remove configuration or incident responsibility, and building a broker or identity provider casually is rarely justified. I test critical requirements and exit paths and include support, data portability, and upgrade compatibility rather than deciding only from the first demo or subscription price.

**Real-World Analogy or Example:** A restaurant usually buys a payment terminal rather than inventing the banking network.

**Implementation Details:**

```json
{
  "capability": "identity provider",
  "evaluate": ["standards", "security", "support", "integration", "exit strategy"],
  "customBuildRequires": "documented unmet requirement and operating expertise"
}
```

<a id="m16-4-6"></a>
### Monolith vs Microservices Selection

**Simplest Definition:** Select deployment boundaries from business cohesion, ownership, change needs, scale, and operating capability.

**How to Explain in an Interview:** I start with a modular monolith when one team and evolving boundaries benefit from local simplicity. I extract capabilities when independent releases, resource profiles, or isolation have measurable value. The trade-off is shared deployment versus distributed coordination and operations. Neither choice guarantees good code or reliability. I document triggers for revisiting the decision and make extraction incremental. The objective is a system the team can change and run safely, not achieving the highest possible service count.

**Real-World Analogy or Example:** Use one organized office until separate branches provide enough benefit to justify their administration.

**Implementation Details:**

```json
{
  "defaultCandidate": "modular monolith",
  "extractFor": ["clear owner", "stable boundary", "measured autonomy benefit"],
  "readiness": ["contracts", "data plan", "observability", "recovery", "team capacity"]
}
```

**References:** [Architecture styles](https://learn.microsoft.com/azure/architecture/guide/architecture-styles/), [reliability](https://learn.microsoft.com/azure/well-architected/reliability/), [cache-aside](https://learn.microsoft.com/azure/architecture/patterns/cache-aside), [competing consumers](https://learn.microsoft.com/azure/architecture/patterns/competing-consumers), [compensating transactions](https://learn.microsoft.com/azure/architecture/patterns/compensating-transaction), [distributed caching](https://learn.microsoft.com/aspnet/core/performance/caching/distributed).
