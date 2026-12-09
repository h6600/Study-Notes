Notes are prepared by Harshal Dhake

<pre>
<a href="#m4">4. MICROSERVICES FUNDAMENTALS</a>
│   │
│   ├── <a href="#m4-1">4.1 Introduction</a>
│   │   ├── <a href="#m4-1-1">What are Microservices?</a>
│   │   ├── <a href="#m4-1-2">Why Microservices?</a>
│   │   ├── <a href="#m4-1-3">Monolith vs Microservices</a>
│   │   ├── <a href="#m4-1-4">Microservices Characteristics</a>
│   │   ├── <a href="#m4-1-5">Independent Deployment</a>
│   │   ├── <a href="#m4-1-6">Independent Scaling</a>
│   │   ├── <a href="#m4-1-7">Service Ownership</a>
│   │   ├── <a href="#m4-1-8">Advantages</a>
│   │   ├── <a href="#m4-1-9">Disadvantages</a>
│   │   └── <a href="#m4-1-10">When to Use Microservices</a>
│   │
│   ├── <a href="#m4-2">4.2 Service Design</a>
│   │   ├── <a href="#m4-2-1">Service Boundaries</a>
│   │   ├── <a href="#m4-2-2">Single Responsibility</a>
│   │   ├── <a href="#m4-2-3">Bounded Context</a>
│   │   ├── <a href="#m4-2-4">Business Capabilities</a>
│   │   ├── <a href="#m4-2-5">Loose Coupling</a>
│   │   ├── <a href="#m4-2-6">High Cohesion</a>
│   │   ├── <a href="#m4-2-7">Stateless Services</a>
│   │   └── <a href="#m4-2-8">Service Contracts</a>
│   │
│   ├── <a href="#m4-3">4.3 Microservices Components</a>
│   │   ├── <a href="#m4-3-1">API Gateway</a>
│   │   ├── <a href="#m4-3-2">Individual Services</a>
│   │   ├── <a href="#m4-3-3">Service Discovery</a>
│   │   ├── <a href="#m4-3-4">Configuration Management</a>
│   │   ├── <a href="#m4-3-5">Message Broker</a>
│   │   ├── <a href="#m4-3-6">Database per Service</a>
│   │   ├── <a href="#m4-3-7">Distributed Logging</a>
│   │   └── <a href="#m4-3-8">Monitoring</a>
│   │
│   └── <a href="#m4-4">4.4 Microservices with ASP.NET Core</a>
│       ├── <a href="#m4-4-1">Create Independent Web APIs</a>
│       ├── <a href="#m4-4-2">Controllers / Minimal APIs</a>
│       ├── <a href="#m4-4-3">Dependency Injection</a>
│       ├── <a href="#m4-4-4">Service Layer</a>
│       ├── <a href="#m4-4-5">Repository Layer</a>
│       ├── <a href="#m4-4-6">Configuration</a>
│       ├── <a href="#m4-4-7">Health Checks</a>
│       └── <a href="#m4-4-8">API Versioning</a>
│
</pre>

> **Scope:** Independent .NET 10/ASP.NET Core contracts and host fragments; JSON examples are design records unless labeled configuration. No services were created, run, or deployed. Business endpoints need the authentication and authorization described in section 9. External addresses use synthetic `example.test` domains. A record/interface is a contract, not an implemented durable workflow.

<a id="m4"></a>
# 4. MICROSERVICES FUNDAMENTALS

**Simplest Definition:** Microservices organize independently deployable business capabilities behind explicit communication and data boundaries.

**How to Explain in an Interview:** I begin with ownership and the value of independent change, not service count. A service should have a coherent capability, a stable contract, and control of its authoritative data. It must handle remote failure and be observable and operable independently. The trade-off is autonomy versus distributed-system complexity and ongoing platform work. If every change requires coordinated releases and shared-table edits, separate processes have not delivered the intended independence.

**Real-World Analogy or Example:** Independent departments exchange approved work rather than editing one another's ledgers.

**Implementation Details:** A shared example contract distinguishes a request from an observed result.

```csharp
public sealed record ReserveStock(Guid OperationId, string Sku, int Quantity);
public sealed record ReservationResult(Guid ReservationId, bool Accepted);
public sealed record OrderView(Guid Id, string Status);
public interface IOrderQueries
{
    Task<OrderView?> FindAsync(Guid id, CancellationToken ct);
}
```

```mermaid
flowchart LR
    U[Client] --> G[Gateway]
    G --> O[Orders]
    G --> C[Catalog]
    O --> OD[(Orders-owned data)]
    C --> CD[(Catalog-owned data)]
    O --> B[Broker]
    B --> I[Inventory]
    I --> ID[(Inventory-owned data)]
```

---

<a id="m4-1"></a>
## 4.1 Introduction

**Simplest Definition:** Microservice fundamentals explain why and when a remote deployment boundary is useful.

**How to Explain in an Interview:** I ask which capability needs separate releases, ownership, or resource allocation and whether the team can operate it. Distribution adds contracts, network failure, data synchronization, and security work. The trade-off is worthwhile only when independence provides measurable value. I can keep other capabilities together rather than extracting the entire product. I also distinguish business boundaries from technical layers: splitting controllers, logic, and persistence into remote services usually creates chatty coupling rather than coherent capabilities.

**Real-World Analogy or Example:** Open a separate branch because it serves a distinct need, not because the office has many desks.

**Implementation Details:**

```json
{
  "candidate": "image processing",
  "independenceBenefit": "different resource profile and release cadence",
  "costs": ["queue", "worker operations", "status tracking", "retries"]
}
```

<a id="m4-1-1"></a>
### What are Microservices?

**Simplest Definition:** They are services intended to be deployed and evolved independently around business capabilities.

**How to Explain in an Interview:** Each service exposes a contract and owns its business decisions and data writes. It can contain many classes and endpoints; smallness is about a manageable responsibility, not an arbitrary line limit. The trade-off is release and runtime autonomy versus communication and consistency complexity. I verify independence through actual change and deployment behavior. Shared mutable tables, common release trains, and long synchronous chains can make nominal microservices behave like one fragile distributed application.

**Real-World Analogy or Example:** A shipping business owns dispatch even when it collaborates with a retailer.

**Implementation Details:**

```json
{
  "service": "Shipping",
  "owns": ["shipments", "dispatch rules"],
  "exports": ["ScheduleShipment", "ShipmentDispatched"],
  "doesNotOwn": ["customer credit policy"]
}
```

<a id="m4-1-2"></a>
### Why Microservices?

**Simplest Definition:** Microservices can reduce coordination when different capabilities genuinely need independent ownership, deployment, or scale.

**How to Explain in an Interview:** I use them to solve demonstrated constraints, such as a team blocked by unrelated releases or a compute-heavy capability with a different scaling profile. The trade-off is that deployment independence must pay for extra infrastructure, contracts, observability, and on-call responsibility. They do not automatically improve development speed or availability. I compare extraction with improving module boundaries, pipelines, or queries first and state the outcome we expect to measure after the change.

**Real-World Analogy or Example:** A specialized workshop helps when its equipment and schedule differ from the main office.

**Implementation Details:**

```json
{
  "problem": "reporting jobs delay interactive releases",
  "goal": "reporting deploys without restarting checkout",
  "verify": ["release lead time", "failure isolation", "operating cost"]
}
```

<a id="m4-1-3"></a>
### Monolith vs Microservices

**Simplest Definition:** A monolith coordinates one deployment; microservices aim for several independently managed capability deployments.

**How to Explain in an Interview:** I compare local simplicity with operational autonomy. Monoliths offer direct calls and easier local transactions; services can isolate releases and resources but need remote contracts and distributed recovery. The trade-off depends on the team, domain, and workload rather than a universal maturity path. Both can be modular or badly coupled. I prefer a well-structured monolith over distribution without a clear benefit, and I extract only where independent change and ownership are achievable in practice.

**Real-World Analogy or Example:** One coordinated office and several independent branches have different management costs.

**Implementation Details:**

```json
{
  "monolithTransaction": "one supported local database boundary",
  "crossServiceWorkflow": "explicit states, messages, retries, compensation",
  "selectionBasis": "requirements and operating capability"
}
```

| Concern | Monolith | Microservices |
|---|---|---|
| Deployment | Coordinated | Intended independent |
| Internal communication | Local | Remote contracts |
| Scaling | Whole app or separated workers | Per service |
| Operations | Fewer components | More independently operated components |

<a id="m4-1-4"></a>
### Microservices Characteristics

**Simplest Definition:** Common characteristics include cohesive capability boundaries, explicit contracts, owned data, and independent operation.

**How to Explain in an Interview:** I look for observable properties, not just containers or different ports. A service should be deployable without unrelated consumers changing simultaneously and should expose health, metrics, and a recovery path. The trade-off is autonomy versus maintaining compatibility and operating discipline. Language diversity is optional, not a requirement, and a message broker is not mandatory for every interaction. I assess whether boundaries reduce coordination or merely move it from method calls into network calls.

**Real-World Analogy or Example:** Independence includes staff, records, procedures, and accountability, not only a separate entrance.

**Implementation Details:**

```json
{
  "serviceChecklist": [
    "owned data writes",
    "compatible contracts",
    "independent release",
    "health and telemetry",
    "operational owner"
  ]
}
```

<a id="m4-1-5"></a>
### Independent Deployment

**Simplest Definition:** A service can release a compatible change without forcing unrelated services to release simultaneously.

**How to Explain in an Interview:** I preserve old consumers during rollout with additive contracts, compatible schemas, and a defined deprecation process. Independent pipelines alone do not create independence if one service's release breaks another. The trade-off is compatibility work versus faster autonomous delivery. Database expand-and-contract and consumer contract tests support mixed-version operation. Rollback must also consider messages already published and data already changed, because putting an older binary back does not rewind the distributed business workflow.

**Real-World Analogy or Example:** A supplier updates its machinery while continuing to honor the existing order form.

**Implementation Details:**

```json
{
  "eventSchema": 2,
  "change": "add optional deliveryWindow",
  "oldConsumers": "continue to process existing required fields",
  "removal": "separate announced compatibility change"
}
```

<a id="m4-1-6"></a>
### Independent Scaling

**Simplest Definition:** Independent scaling changes one service's capacity without proportionally scaling every capability.

**How to Explain in an Interview:** I use separate scaling when workload profiles differ, such as image processing versus order reads. The trade-off is better resource targeting versus additional deployment and dependency management. Adding replicas still requires external authoritative state, safe job claims, and sufficient downstream capacity. I measure queue age, latency, throughput, and saturation and set sensible maximums. Independent scaling is not unlimited scaling, and it can worsen database pressure if every new instance opens more connections or retries the same overloaded dependency.

**Real-World Analogy or Example:** Add packing staff without duplicating the finance department.

**Implementation Details:**

```json
{
  "imageWorker": { "scaleSignal": "oldest queued job age", "maximumReplicas": 8 },
  "ordersApi": { "scaleSignal": "latency and concurrency", "minimumReplicas": 2 }
}
```

These are illustrative decisions, not a deployment platform's resource schema.

<a id="m4-1-7"></a>
### Service Ownership

**Simplest Definition:** Service ownership assigns responsibility for behavior, data, releases, and production operation.

**How to Explain in an Interview:** A team owning a service should understand its contracts, data, deployment, alerts, and recovery procedures. Ownership is not merely who last edited the repository. The trade-off is autonomy and accountability versus the staffing and knowledge required to operate more components. I define support contacts and dependency expectations and avoid a shared infrastructure team becoming the only group able to deploy or diagnose every service. Clear ownership also governs who may approve schema and contract changes.

**Real-World Analogy or Example:** A branch manager owns both normal service and incident response.

**Implementation Details:**

```json
{
  "service": "Inventory",
  "owner": "inventory-team",
  "owns": ["reservation invariant", "stock schema", "deployments", "alerts"],
  "runbook": "tested reservation recovery procedure"
}
```

<a id="m4-1-8"></a>
### Advantages

**Simplest Definition:** Microservices can provide targeted releases, scaling, and clearer capability ownership.

**How to Explain in an Interview:** Independent teams can evolve contracts and resource profiles at different speeds when boundaries are well chosen. A failure can be contained better if callers have deadlines and the system avoids shared bottlenecks. The trade-off is that these benefits are designed, not automatic consequences of process separation. I measure release coordination, recovery, and cost after extraction. Shared databases and synchronous chains can erase the benefits, so I explain the conditions under which the claimed advantage actually holds.

**Real-World Analogy or Example:** A specialized repair shop can expand independently if it does not depend on one shared broken machine.

**Implementation Details:**

```json
{
  "benefit": "search reindexing does not restart checkout",
  "requiredIsolation": ["separate worker capacity", "bounded source reads", "compatible events"]
}
```

<a id="m4-1-9"></a>
### Disadvantages

**Simplest Definition:** Microservices add communication, consistency, security, deployment, and operational complexity.

**How to Explain in an Interview:** I account for network timeouts, duplicate messages, partial failures, schema evolution, and the need to trace a request across components. Teams also maintain more pipelines, identities, dashboards, and recovery procedures. The trade-off is whether independence produces enough value to justify that burden. A distributed monolith can have both tight coupling and network cost. I keep service count modest, avoid chatty boundaries, and do not use microservices as a substitute for fixing poor code organization.

**Real-World Analogy or Example:** Separate offices need transport, communication, and incident coordination.

**Implementation Details:** A failure budget makes added remote calls visible.

```json
{
  "checkoutDependencies": ["Inventory", "Payments"],
  "eachNeeds": ["deadline", "authorization", "failure contract", "telemetry"],
  "avoid": "unbounded synchronous chain through every service"
}
```

<a id="m4-1-10"></a>
### When to Use Microservices

**Simplest Definition:** Use microservices when a clear autonomy need outweighs the cost of distribution.

**How to Explain in an Interview:** I look for stable capability boundaries, teams able to operate services, and concrete benefits from separate release or capacity lifecycles. I also check whether critical invariants can remain local or have an acceptable distributed workflow. The trade-off is flexibility versus ongoing complexity. If the domain is uncertain and one team changes everything together, a modular monolith is often a better fit. I make extraction incremental and define measurable success rather than committing to a blanket rewrite.

**Real-World Analogy or Example:** Create a separate branch when its customers, schedule, and ownership justify independence.

**Implementation Details:**

```json
{
  "go": ["clear owner", "stable contract", "independent operating value"],
  "notYet": ["unclear boundaries", "no on-call capability", "shared-write dependency"],
  "firstStep": "one reversible extraction"
}
```

---

<a id="m4-2"></a>
## 4.2 Service Design

**Simplest Definition:** Service design chooses capability boundaries, contracts, and state ownership that can work independently.

**How to Explain in an Interview:** I group behavior that enforces the same invariants and changes for the same business reasons. I define what the service owns, what it publishes, and how other services request decisions. The trade-off is boundary size: too broad reduces autonomy, while too narrow creates chatty coordination. I use domain language and real change patterns and test failure behavior. A service boundary should be understandable to its owner, not simply mirror every database table or CRUD entity.

**Real-World Analogy or Example:** A department owns a complete function rather than one step of every unrelated process.

**Implementation Details:**

```json
{
  "Inventory": {
    "invariant": "confirmed reservations do not exceed stock",
    "commands": ["ReserveStock", "ReleaseReservation"],
    "events": ["StockReserved", "ReservationRejected"]
  }
}
```

<a id="m4-2-1"></a>
### Service Boundaries

**Simplest Definition:** A service boundary defines the decisions, data, and contracts owned by one deployable capability.

**How to Explain in an Interview:** I start with invariants and business workflows rather than drawing a service around each table. Frequent synchronous back-and-forth and coordinated schema edits suggest a boundary may be misplaced. The trade-off is local consistency versus independent change. I can keep closely coupled behavior together and separate a distinct supporting capability. Boundaries evolve with understanding, so I preserve translation points and avoid leaking internal entities that make later adjustment expensive for every consumer.

**Real-World Analogy or Example:** Keep ticket allocation with seat inventory rather than splitting them across competing authorities.

**Implementation Details:**

```csharp
public sealed record ReserveSeat(Guid OperationId, string EventId, string SeatId);
public sealed record SeatReserved(Guid ReservationId, string EventId, string SeatId);
```

The seat owner atomically enforces uniqueness before emitting a confirmed event.

<a id="m4-2-2"></a>
### Single Responsibility

**Simplest Definition:** A service should have one coherent business responsibility and reason for major change.

**How to Explain in an Interview:** Single responsibility does not mean one endpoint, class, or database table per service. Inventory may need several commands and queries to protect the same stock-reservation capability. The trade-off is cohesion versus excessive fragmentation. I ask which policies and stakeholders cause changes together and keep those decisions under one owner. If a service mixes pricing, payroll, and authentication merely because they share a framework, its technical similarity is not a coherent business responsibility.

**Real-World Analogy or Example:** A lending department can issue, renew, and return loans without becoming three departments.

**Implementation Details:**

```json
{
  "service": "Lending",
  "operations": ["Checkout", "Renew", "Return"],
  "sharedInvariant": "one active loan per copy",
  "notIncluded": ["employee payroll"]
}
```

<a id="m4-2-3"></a>
### Bounded Context

**Simplest Definition:** A bounded context defines where one domain model and its terms have consistent meaning.

**How to Explain in an Interview:** A customer or product can mean different things to Sales and Shipping. I keep each model coherent and translate through contracts. The trade-off is independent models versus mapping and integration work. A bounded context is a useful candidate for a service boundary, not a law that forces immediate deployment separation. Team ownership, data invariants, communication patterns, and operational constraints also matter, and several modules may initially share one deployable application.

**Real-World Analogy or Example:** The same parcel is a sale to one team and a delivery to another.

**Implementation Details:**

```csharp
public sealed record SalesProduct(string Sku, long PriceMinor);
public sealed record ShippingItem(string Sku, decimal WeightKg);
```

Do not force both to depend on one shared mutable Product entity.

<a id="m4-2-4"></a>
### Business Capabilities

**Simplest Definition:** A business capability describes something the organization can do, independent of a technical implementation.

**How to Explain in an Interview:** I identify capabilities such as pricing, order acceptance, fulfillment, and invoicing before choosing services. Capabilities help align ownership and language, but their granularity still needs validation. The trade-off is stable business-oriented boundaries versus an organization chart that changes or a decomposition that becomes too coarse. I examine workflows and invariants, not just department names. A technical layer such as database access is usually not a complete customer-facing or business-owned capability by itself.

**Real-World Analogy or Example:** Fulfill an order is a capability; run a SQL query is a technical action.

**Implementation Details:**

```json
{
  "capability": "Fulfillment",
  "inputs": ["approved order"],
  "outcomes": ["shipment scheduled", "fulfillment rejected"],
  "owner": "fulfillment team"
}
```

<a id="m4-2-5"></a>
### Loose Coupling

**Simplest Definition:** Loose coupling limits how much one component must know about another's implementation and timing.

**How to Explain in an Interview:** I use stable contracts, owned data, compatible evolution, and bounded failure behavior. Asynchronous messaging can reduce temporal coupling but still couples consumers to event meaning and schema. The trade-off is independence versus explicit integration and eventual consistency. I do not equate an interface or queue with automatic decoupling. If one change requires all consumers to release together or a service reads another's private tables, the practical coupling is still high even when the code is in separate repositories.

**Real-World Analogy or Example:** A supplier honors an order contract without exposing its internal production schedule.

**Implementation Details:**

```csharp
public sealed record ShipmentRequested(Guid EventId, Guid OrderId, string Destination);
```

Publish only needed stable data, not a serialized ORM graph or provider-specific database row.

<a id="m4-2-6"></a>
### High Cohesion

**Simplest Definition:** High cohesion keeps closely related rules and operations within the same ownership boundary.

**How to Explain in an Interview:** I group behavior that shares invariants and changes together, such as reserving and releasing stock. This reduces remote coordination for one business decision. The trade-off is avoiding both a giant catch-all service and many tiny services that constantly call one another. I inspect change history and workflow boundaries rather than using class count as a measure. A cohesive service can have several endpoints and internal layers while still owning one understandable capability.

**Real-World Analogy or Example:** Keep reservation approval and release with the team that controls the stock ledger.

**Implementation Details:**

```csharp
public interface IReservations
{
    Task<ReservationResult> ReserveAsync(ReserveStock request, CancellationToken ct);
    Task ReleaseAsync(Guid reservationId, CancellationToken ct);
}
```

Define repeat and missing-reservation behavior in both operations.

<a id="m4-2-7"></a>
### Stateless Services

**Simplest Definition:** Stateless request handling does not depend on one specific process retaining authoritative session or business state.

**How to Explain in an Interview:** A stateless service still has state somewhere, usually in durable storage, caches, or a broker. The key is that another instance can handle the next request without losing required context. The trade-off is easier replication and replacement versus external-store latency and coordination. Local caches are optional optimizations, not the sole authority. I also keep background work safe across replicas and do not assume sticky sessions or a static dictionary provides durable, cross-instance correctness.

**Real-World Analogy or Example:** Any authorized clerk can continue a case using the shared ledger.

**Implementation Details:** Request identity travels explicitly.

```csharp
public sealed record GetOrder(string AuthorizedTenant, Guid OrderId);
```

Derive `AuthorizedTenant` on the server; a caller-controlled string is not authorization.

<a id="m4-2-8"></a>
### Service Contracts

**Simplest Definition:** Service contracts specify operations, data shapes, permissions, and observable success and failure semantics.

**How to Explain in an Interview:** I document required fields, status codes, versioning, idempotency, and timeout expectations. A contract includes meaning, not only a JSON schema or interface. The trade-off is predictable integration versus compatibility obligations. I use additive evolution and consumer tests and avoid exposing internal persistence entities. For asynchronous commands, accepted means queued or durably recorded according to the stated contract, not necessarily completed, so callers need a status or outcome mechanism.

**Real-World Analogy or Example:** A delivery agreement states acceptance, tracking, exceptions, and completion, not just an address form.

**Implementation Details:**

```csharp
public sealed record AcceptedOperation(Guid OperationId, Uri StatusUrl);
public sealed record OperationStatus(Guid OperationId, string State, string? ErrorCode);
```

Return sanitized stable error codes, not raw database exception messages.

---

<a id="m4-3"></a>
## 4.3 Microservices Components

**Simplest Definition:** Components such as gateways, discovery, brokers, storage, and telemetry support service collaboration and operation.

**How to Explain in an Interview:** I introduce each supporting component for a real requirement. A gateway handles client-facing policy, discovery locates services, brokers buffer supported messages, and telemetry explains behavior. The trade-off is reusable platform capability versus more dependencies and failure modes. Not every system needs every component, and one tool rarely solves all concerns. I identify the data and control paths and assign ownership so an infrastructure outage does not become an unexplained cascade across unrelated capabilities.

**Real-World Analogy or Example:** Roads, dispatch, archives, and control rooms serve different functions.

**Implementation Details:**

```json
{
  "requestPath": ["client", "gateway", "orders", "orders database"],
  "asyncPath": ["orders outbox", "broker", "shipping"],
  "controlPath": ["configuration", "identity", "telemetry"]
}
```

<a id="m4-3-1"></a>
### API Gateway

**Simplest Definition:** A gateway exposes a controlled client entry point and routes requests to backend services.

**How to Explain in an Interview:** I use a gateway for routing and selected shared policies such as token validation, throttling, and telemetry. Backends still enforce business authorization and invariants. The trade-off is simpler clients and centralized policy versus an extra hop and shared dependency. I avoid placing complex domain workflows in gateway rules or assuming the backend cannot be reached directly. Gateway-to-service identity and network restrictions must match the intended enforcement model.

**Real-World Analogy or Example:** Reception checks and routes visitors without doing each department's business work.

**Implementation Details:**

```json
{
  "publicRoute": "/orders/*",
  "backendCapability": "Orders",
  "gatewayOwns": ["routing", "traffic policy"],
  "backendOwns": ["order authorization", "state transitions"]
}
```

Section 6 contains concrete proxy configurations.

<a id="m4-3-2"></a>
### Individual Services

**Simplest Definition:** Each service is a deployable capability with its own contract and operational lifecycle.

**How to Explain in an Interview:** I expect a service to have a clear owner, build artifact, configuration, identity, data access, telemetry, and recovery procedure. It need not use a different programming language or a dedicated physical database server. The trade-off is targeted autonomy versus duplicated operating work. I keep the public surface small and ensure the service can start and fail meaningfully when dependencies are absent rather than claiming health solely because its process is alive.

**Real-World Analogy or Example:** A branch needs more than an address; it needs staff, records, and operating procedures.

**Implementation Details:** Independent process liveness endpoint:

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/health/live", () => Results.Ok(new { Service = "Orders" }));
app.Run();
```

This says nothing about database readiness or business correctness.

<a id="m4-3-3"></a>
### Service Discovery

**Simplest Definition:** Discovery resolves a logical service name to reachable instances or a stable routing endpoint.

**How to Explain in an Interview:** Instances move and scale, so callers should not hard-code individual pod or VM addresses. Discovery can be client-side, server-side, or DNS-based depending on the platform. The trade-off is flexible placement versus caching, stale membership, and failure handling. A DNS result does not guarantee readiness or authorization, and long-lived connections may keep using old destinations. I align connection lifetimes, health checks, and discovery behavior with the platform instead of treating name resolution as complete resilience.

**Real-World Analogy or Example:** A company directory locates a department while the phone system handles which desk answers.

**Implementation Details:** Nonsecret ASP.NET Core configuration:

```json
{
  "Inventory": { "BaseUrl": "https://inventory.example.test/" }
}
```

Use the platform's supported internal service naming and certificate strategy.

<a id="m4-3-4"></a>
### Configuration Management

**Simplest Definition:** Configuration management supplies and governs environment-specific behavior outside the application artifact.

**How to Explain in an Interview:** I separate nonsecret endpoints and limits from credentials and validate required settings at startup. Dynamic refresh needs its own staleness and failure contract; editing a setting does not necessarily update every captured value immediately. The trade-off is operational flexibility versus drift and accidental behavior changes. I version important configuration, scope access, and avoid logging entire settings objects. A central configuration store is another dependency, so startup and refresh failures need deliberate observability.

**Real-World Analogy or Example:** Branches receive approved operating settings without rebuilding the office equipment.

**Implementation Details:**

```csharp
string endpoint = builder.Configuration["Inventory:BaseUrl"]
    ?? throw new InvalidOperationException("Inventory:BaseUrl is required.");
var uri = new Uri(endpoint, UriKind.Absolute);
if (uri.Scheme != Uri.UriSchemeHttps)
    throw new InvalidOperationException("Inventory requires HTTPS.");
```

<a id="m4-3-5"></a>
### Message Broker

**Simplest Definition:** A broker accepts and distributes supported messages between producers and consumers.

**How to Explain in an Interview:** I use brokers for buffering, competing consumers, or fan-out when asynchronous completion fits the workflow. Queue brokers and retained event logs have different semantics. The trade-off is decoupling and burst absorption versus eventual consistency, duplicates, ordering, and operational backlog. I define durable acceptance and acknowledgment behavior and monitor queue age, not just message count. A broker does not automatically make a database write and publish atomic or guarantee exactly-once business effects across external systems.

**Real-World Analogy or Example:** A dispatch office records jobs until workers can process them.

**Implementation Details:**

```csharp
public sealed record ShipmentRequested(
    Guid MessageId, Guid OrderId, string Destination, int SchemaVersion);
```

Schema version and message ID must survive retries and replay according to the contract.

<a id="m4-3-6"></a>
### Database per Service

**Simplest Definition:** Each service owns its authoritative data and exposes access through contracts rather than shared unrestricted tables.

**How to Explain in an Interview:** Ownership can use separate databases or appropriately isolated schemas and credentials; it does not always require a separate physical server. The trade-off is independent schema evolution and stronger boundaries versus distributed queries and transactions. Other services can maintain purpose-built read projections, but they should not write the owner's private tables. I enforce access and define synchronization and deletion behavior. Shared infrastructure still creates operational coupling, so the chosen level of isolation should match the risk and workload.

**Real-World Analogy or Example:** Departments own their ledgers even if a managed archive hosts them.

**Implementation Details:**

```json
{
  "OrdersIdentity": { "write": ["OrdersDb"], "writeBillingDb": false },
  "BillingIdentity": { "write": ["BillingDb"], "writeOrdersDb": false }
}
```

Implement these intentions with real grants, not only a naming convention.

<a id="m4-3-7"></a>
### Distributed Logging

**Simplest Definition:** Distributed logging collects searchable events from multiple components with useful context.

**How to Explain in an Interview:** I use structured properties and trace correlation so an incident can be followed across services. Logs need timestamps, service identity, severity, and safe operation context, not raw tokens or full payloads. The trade-off is investigation depth versus cost, privacy, and noise. A shared text file is not a robust distributed log system, and correlation IDs alone do not create complete tracing. I define retention and access and verify that failures in telemetry export do not silently erase critical operational evidence.

**Real-World Analogy or Example:** Branch records need consistent labels so one incident can be reconstructed.

**Implementation Details:** With an injected `ILogger`:

```csharp
logger.LogInformation("Order {OrderId} entered {State}", orderId, "AwaitingStock");
```

Use approved identifiers and message templates; avoid embedding secrets or concatenating arbitrary payload text.

<a id="m4-3-8"></a>
### Monitoring

**Simplest Definition:** Monitoring measures service behavior and raises actionable signals when objectives or capacity are at risk.

**How to Explain in an Interview:** I combine user-facing success and latency with resource saturation, dependency errors, queue age, and projection lag. A process being alive is not equivalent to useful service availability. The trade-off is visibility versus alert fatigue and ingestion cost. I define owners and runbooks, test alert delivery, and account for missing telemetry. Averages can hide one failing operation or tenant, so I examine relevant dimensions without creating unbounded high-cardinality metrics.

**Real-World Analogy or Example:** A control room tracks successful journeys and bottlenecks, not merely whether engines are running.

**Implementation Details:**

```json
{
  "ordersApi": ["request success ratio", "p95 latency", "dependency failures"],
  "shippingWorker": ["oldest message age", "failure rate", "dead-letter growth"]
}
```

---

<a id="m4-4"></a>
## 4.4 Microservices with ASP.NET Core

**Simplest Definition:** ASP.NET Core hosts each service's endpoints, composition, middleware, and operational surface.

**How to Explain in an Interview:** I create separate deployable hosts only where boundaries are justified and give each its own configuration and identity. The framework supplies routing, DI, and middleware, but service autonomy comes from contracts, data ownership, and operations. The trade-off is a productive standard stack versus maintaining multiple applications. I keep runtime versions supported and test authorization, dependency failures, and graceful shutdown. Copying one controller into another project is not a complete service extraction.

**Real-World Analogy or Example:** Each branch uses a standard office system but still needs its own responsibilities and permissions.

**Implementation Details:** One independent host:

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHealthChecks();
var app = builder.Build();
app.MapHealthChecks("/health/live", new() { Predicate = _ => false });
app.Run();
```

Register real readiness checks separately.

<a id="m4-4-1"></a>
### Create Independent Web APIs

**Simplest Definition:** Create separate application hosts and artifacts for independently operated capabilities.

**How to Explain in an Interview:** I isolate source responsibilities, startup configuration, dependencies, and deployment artifacts while keeping contract reuse deliberate. Each API can be tested and released without rebuilding unrelated hosts when its change is compatible. The trade-off is release autonomy versus pipeline and operational overhead. I avoid copying shared secrets or domain entities between projects. Local development can orchestrate several hosts, but production must still define routing, identity, storage, and failure handling for each boundary.

**Real-World Analogy or Example:** Separate offices use distinct keys and procedures rather than merely different room labels.

**Implementation Details:** Illustrative scaffold commands only:

```powershell
dotnet new webapi --name Orders.Api --use-controllers
if ($LASTEXITCODE -ne 0) { throw 'Orders scaffold failed.' }
dotnet new webapi --name Inventory.Api --use-controllers
if ($LASTEXITCODE -ne 0) { throw 'Inventory scaffold failed.' }
```

No project was scaffolded by writing these notes.

<a id="m4-4-2"></a>
### Controllers / Minimal APIs

**Simplest Definition:** Controllers and minimal APIs are two ASP.NET Core styles for mapping HTTP behavior.

**How to Explain in an Interview:** I choose based on team conventions, grouping, filters, and the endpoint surface rather than assuming one style creates a different architecture. Both can invoke the same use cases and enforce authorization. The trade-off is explicit lightweight mapping versus controller conventions and organization. I keep business decisions out of transport-only code and return meaningful outcomes. A minimal endpoint can be well-structured, and a controller can be thin; neither style automatically validates all domain rules.

**Real-World Analogy or Example:** A service counter can use different desk layouts while following the same procedure.

**Implementation Details:** Endpoint fragment with the root query contract:

```csharp
app.MapGet("/orders/{id:guid}", async (
    Guid id, IOrderQueries queries, CancellationToken ct) =>
{
    var order = await queries.FindAsync(id, ct);
    return order is null ? Results.NotFound() : Results.Ok(order);
}).RequireAuthorization("Orders.Read");
```

Register the query implementation and a real `Orders.Read` policy before use.

<a id="m4-4-3"></a>
### Dependency Injection

**Simplest Definition:** DI composes each service's dependencies with deliberate lifetimes.

**How to Explain in an Interview:** I register request-scoped state, singleton-safe infrastructure, and typed HTTP clients at startup. I do not capture a scoped DbContext in a singleton or share mutable request options across concurrent operations. The trade-off is clear composition and testability versus lifecycle configuration errors. Services still need their own identities and endpoint settings; registration alone does not provide authorization or discovery. I use constructor injection and keep service-location calls out of ordinary business logic.

**Real-World Analogy or Example:** Shared equipment and a clerk's current case folder have different lifetimes.

**Implementation Details:** A named HTTP client registration:

```csharp
builder.Services.AddHttpClient("inventory", client =>
{
    client.BaseAddress = new Uri("https://inventory.example.test/");
    client.Timeout = TimeSpan.FromSeconds(3);
});
```

Configure outbound authentication separately; do not hard-code bearer tokens.

<a id="m4-4-4"></a>
### Service Layer

**Simplest Definition:** The service layer coordinates business use cases within one service boundary.

**How to Explain in an Interview:** I make application operations explicit and delegate invariant enforcement to the appropriate model or owner. The layer coordinates persistence and external calls without pretending they share one transaction. The trade-off is reuse and clarity versus unnecessary pass-through classes. I define idempotency and partial-failure outcomes so repeated or interrupted requests remain understandable. Business actions such as reserve, approve, and cancel are often clearer than a generic Update method exposing every field.

**Real-World Analogy or Example:** A caseworker owns a workflow, not every technical detail of the archive.

**Implementation Details:**

```csharp
public interface IPlaceOrder
{
    Task<Guid> ExecuteAsync(Guid operationId, string sku, int quantity, CancellationToken ct);
}
```

Persist operation identity with the effect if duplicate submission must be deduplicated.

<a id="m4-4-5"></a>
### Repository Layer

**Simplest Definition:** A repository exposes focused data operations that preserve the service's ownership and persistence semantics.

**How to Explain in an Interview:** I keep tenant scope, cancellation, expected versions, and meaningful not-found outcomes in the contract. The trade-off is a useful test boundary versus hiding query or transaction behavior behind an overgeneric interface. I do not let the repository silently turn database outages into null or promise atomic updates across services. Some query paths can use the SDK directly through a clear adapter when another abstraction adds no value. Data access remains owned by the service, not shared through a universal repository package.

**Real-World Analogy or Example:** A records clerk handles approved operations on one archive.

**Implementation Details:**

```csharp
public interface IOrderStatusStore
{
    Task UpdateAsync(Guid id, string expectedVersion, string newStatus, CancellationToken ct);
}
```

The implementation must actually enforce the version rather than ignore it.

<a id="m4-4-6"></a>
### Configuration

**Simplest Definition:** Configuration selects environment-specific endpoints, limits, and identity settings outside the binary.

**How to Explain in an Interview:** I validate critical settings at startup and keep secrets in supported secret mechanisms or eliminate them through workload identity. Different service environments need deliberate values, not silent defaults pointing at production. The trade-off is reusable artifacts versus configuration drift and refresh complexity. I manage important settings through reviewed deployment processes and avoid logging complete configuration. A dynamic value captured once at startup does not automatically change when the central store is edited.

**Real-World Analogy or Example:** Each branch receives the correct address book and operating limits.

**Implementation Details:**

```csharp
builder.Services.AddOptions<InventoryOptions>()
    .Bind(builder.Configuration.GetSection("Inventory"))
    .Validate(o => Uri.TryCreate(o.BaseUrl, UriKind.Absolute, out var u)
        && u.Scheme == "https", "Inventory:BaseUrl must be HTTPS.")
    .ValidateOnStart();

public sealed class InventoryOptions { public string BaseUrl { get; set; } = ""; }
```

Place the type in its own file in a top-level host project.

<a id="m4-4-7"></a>
### Health Checks

**Simplest Definition:** Health checks report selected process or dependency conditions for operators and orchestration.

**How to Explain in an Interview:** I separate liveness, readiness, and startup behavior. Liveness should not restart a healthy process merely because a remote database is briefly unavailable; readiness decides whether an instance should receive work. The trade-off is useful automatic recovery versus restart storms or false health. I bound dependency checks and avoid exposing sensitive diagnostics publicly. A health endpoint is only one release gate and cannot prove that authorization, data correctness, or an entire business workflow works.

**Real-World Analogy or Example:** A clerk being present differs from having the records system ready to serve customers.

**Implementation Details:** Host fragments after AddHealthChecks:

```csharp
app.MapHealthChecks("/health/live", new() { Predicate = _ => false });
app.MapHealthChecks("/health/ready");
```

Without registered dependency checks, readiness also only establishes basic host response.

<a id="m4-4-8"></a>
### API Versioning

**Simplest Definition:** API versioning manages deliberate contract changes while consumers transition safely.

**How to Explain in an Interview:** I evolve contracts additively when possible and introduce a versioned surface for genuinely breaking changes. Versioning includes field meaning, errors, authorization, and event schemas, not only a route prefix. The trade-off is compatibility versus maintaining multiple contracts and deprecation work. I measure consumer usage, announce retirement, and test old and new behavior during rollout. Two endpoints called v1 and v2 do not guarantee compatibility if they both unexpectedly change the same shared DTO.

**Real-World Analogy or Example:** Old and new order forms coexist until customers have migrated.

**Implementation Details:** Explicit route groups require no third-party versioning package for this simple illustration.

```csharp
var v1 = app.MapGroup("/v1/orders");
var v2 = app.MapGroup("/v2/orders");
```

Map and test each group's actual contract and policies; route groups alone implement no business behavior.
