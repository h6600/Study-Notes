Notes are prepared by Harshal Dhake

<pre>
<a href="#m7">7. DATABASE DESIGN IN MICROSERVICES</a>
│   │
│   ├── <a href="#m7-1">7.1 Database per Service</a>
│   │   ├── <a href="#m7-1-1">Data Ownership</a>
│   │   ├── <a href="#m7-1-2">Database Isolation</a>
│   │   ├── <a href="#m7-1-3">Independent Schemas</a>
│   │   ├── <a href="#m7-1-4">SQL vs NoSQL</a>
│   │   ├── <a href="#m7-1-5">Polyglot Persistence</a>
│   │   └── <a href="#m7-1-6">Avoid Shared Database Coupling</a>
│   │
│   ├── <a href="#m7-2">7.2 Distributed Data Management</a>
│   │   ├── <a href="#m7-2-1">Distributed Transactions</a>
│   │   ├── <a href="#m7-2-2">Eventual Consistency</a>
│   │   ├── <a href="#m7-2-3">Data Replication</a>
│   │   ├── <a href="#m7-2-4">Data Synchronization</a>
│   │   ├── <a href="#m7-2-5">Change Data Capture</a>
│   │   └── <a href="#m7-2-6">Data Consistency Challenges</a>
│   │
│   ├── <a href="#m7-3">7.3 CQRS Pattern</a>
│   │   ├── <a href="#m7-3-1">Commands</a>
│   │   ├── <a href="#m7-3-2">Queries</a>
│   │   ├── <a href="#m7-3-3">Read Models</a>
│   │   ├── <a href="#m7-3-4">Write Models</a>
│   │   ├── <a href="#m7-3-5">MediatR</a>
│   │   └── <a href="#m7-3-6">CQRS with ASP.NET Core</a>
│   │
│   └── <a href="#m7-4">7.4 Saga Pattern</a>
│       ├── <a href="#m7-4-1">What is Saga?</a>
│       ├── <a href="#m7-4-2">Choreography-Based Saga</a>
│       ├── <a href="#m7-4-3">Orchestration-Based Saga</a>
│       ├── <a href="#m7-4-4">Compensating Transactions</a>
│       ├── <a href="#m7-4-5">Saga State Management</a>
│       └── <a href="#m7-4-6">Saga with MassTransit</a>
│
</pre>

> **Scope:** Independent .NET 10, SQL Server, and event-model examples. EF fragments use the scoped `ShopDb db` and `Order` model from [section 2](../2.%20MONOLITHIC%20ARCHITECTURE%20%28BASIC%29/MONOLITHIC%20ARCHITECTURE%20%28BASIC%29.md), `Microsoft.EntityFrameworkCore`, and caller token `ct`. They demonstrate a single data tenant; real multitenant code must derive and enforce its authorized tenant scope. No database or broker operations were executed. MediatR and MassTransit examples require compatible packages and separately configured persistence/transport.

<a id="m7"></a>
# 7. DATABASE DESIGN IN MICROSERVICES

**Simplest Definition:** Each service owns its authoritative data and exposes decisions or projections through explicit contracts.

**How to Explain in an Interview:** I start with invariants and data ownership, then choose storage and communication. A local transaction protects one supported boundary; a multi-service workflow needs explicit states, reliable messages, and recovery. Queries can use projections instead of joining another service's private tables. The trade-off is independent schema evolution versus distributed consistency and synchronization work. I do not choose a different database engine for every service merely to demonstrate diversity, and I test concurrency and failure cases alongside normal reads.

**Real-World Analogy or Example:** Separate departments own ledgers and exchange recorded outcomes rather than sharing unrestricted editing rights.

**Implementation Details:** A shared event contract for the saga examples:

```csharp
public sealed record OrderAccepted(
    Guid CorrelationId, Guid OrderId, long TotalMinor);
public sealed record AuthorizePayment(
    Guid CorrelationId, Guid OrderId, long TotalMinor);
public sealed record PaymentAuthorized(
    Guid CorrelationId, Guid OrderId, string AuthorizationId);
```

```mermaid
flowchart LR
    O[Orders transaction] --> OD[(Orders data and outbox)]
    OD --> B[Broker]
    B --> P[Payments transaction]
    P --> PD[(Payments data and outbox)]
    PD --> B
    B --> R[Order-status projection]
```

---

<a id="m7-1"></a>
## 7.1 Database per Service

**Simplest Definition:** The pattern gives one service authority over its data model and writes.

**How to Explain in an Interview:** The boundary is ownership, not necessarily a separate physical server. Separate databases, schemas, and credentials offer different isolation levels. The trade-off is independent evolution and reduced write coupling versus distributed reporting and transactions. I prevent other services from editing private tables and provide stable query or event contracts. Shared infrastructure can still create capacity and recovery coupling, so the chosen physical isolation should match the application's risk, budget, and operational objectives.

**Real-World Analogy or Example:** Several archives can share a building while keeping separate keys and procedures.

**Implementation Details:**

```json
{
  "Orders": { "writes": ["OrdersDb"], "exports": ["OrderAccepted"] },
  "Payments": { "writes": ["PaymentsDb"], "exports": ["PaymentAuthorized"] },
  "crossServiceTableWrites": false
}
```

<a id="m7-1-1"></a>
### Data Ownership

**Simplest Definition:** A data owner defines valid changes and is the authoritative source for a fact.

**How to Explain in an Interview:** I assign authority for stock to Inventory and payment outcomes to Payments. Other services may keep read copies but cannot independently redefine those facts. The trade-off is clear invariants versus communication and projection lag. I distinguish snapshots from current projections and document who corrects errors. Ownership must be reflected in credentials, APIs, migrations, and incident responsibility; naming a table after a service does not prevent another application from bypassing its rules through direct SQL.

**Real-World Analogy or Example:** Only the bank's payment ledger can establish that a transfer was accepted.

**Implementation Details:**

```csharp
public sealed record PaymentStatus(Guid PaymentId, string State, long SourceVersion);
```

A consumer stores the source version and cannot treat its stale copy as the payment authority.

<a id="m7-1-2"></a>
### Database Isolation

**Simplest Definition:** Isolation controls which services can access data and how much they share capacity or failure domains.

**How to Explain in an Interview:** I distinguish logical permissions from physical isolation. Separate schemas can restrict access but still share database resources, backups, and outage risk. Separate servers may provide stronger operational isolation at higher cost. The trade-off is blast radius versus management and expense. I choose deliberately and grant each runtime identity only required actions. A database named Orders is not isolated if every service uses the same administrator credential, and private networking does not repair that permission design.

**Real-World Analogy or Example:** Separate cabinets and separate buildings protect against different classes of incident.

**Implementation Details:** SQL Server grant to an already created service user:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON SCHEMA::Orders TO orders_runtime;
```

Review inherited roles and ownership chains; the runtime should not also be `db_owner`.

<a id="m7-1-3"></a>
### Independent Schemas

**Simplest Definition:** A service controls its storage schema without forcing consumers to depend on its internal tables.

**How to Explain in an Interview:** I evolve private tables through the owning service's migration process and preserve external contracts separately. Consumers query APIs or their own projections, not undocumented columns. The trade-off is independent evolution versus compatibility and synchronization work. Expand-and-contract is useful when old and new application versions coexist. I do not assume a schema rename is harmless if a reporting job or another service still reads it directly; those hidden dependencies must be identified and removed or formalized.

**Real-World Analogy or Example:** A department can reorganize its filing cabinet while keeping the public form stable.

**Implementation Details:**

```json
{
  "privateColumnChange": "split FullName into components",
  "publicContract": "continue supplying DisplayName",
  "rollout": ["add columns", "backfill", "switch readers", "remove old column later"]
}
```

<a id="m7-1-4"></a>
### SQL vs NoSQL

**Simplest Definition:** Choose a database model from relationships, invariants, queries, distribution, and operations.

**How to Explain in an Interview:** Relational storage fits many constraint-heavy and join-oriented workloads, while document or key-value models can fit bounded aggregates and known access paths. Neither category implies unlimited scale, no schema, or no transactions. The trade-off belongs to the actual product and configuration. I evaluate transaction scope, query cost, indexing, recovery, and team expertise. A service can use relational storage perfectly well, and a document model still needs validation and a plan for unbounded relationships.

**Real-World Analogy or Example:** A ledger and a document packet solve different organizational needs.

**Implementation Details:**

```json
{
  "Payments": "evaluate relational constraints and transactions",
  "ProductCatalog": "evaluate bounded documents and search patterns",
  "decisionRequires": ["workload test", "recovery test", "operating cost"]
}
```

<a id="m7-1-5"></a>
### Polyglot Persistence

**Simplest Definition:** Polyglot persistence uses different storage technologies where different workloads justify them.

**How to Explain in an Interview:** I choose an additional engine only when its benefit outweighs new backup, security, monitoring, and operating responsibilities. A relational database, cache, and search index can each serve a distinct purpose. The trade-off is workload fit versus platform complexity and synchronization. I identify the source of truth and avoid turning every store into an independent writer for the same fact. Team competence and recovery procedures matter as much as a benchmark showing one specialized query is fast.

**Real-World Analogy or Example:** A workshop uses specialized tools but must maintain and understand each one.

**Implementation Details:**

```json
{
  "authoritativeOrders": "SQL",
  "optionalReadCache": "Redis",
  "searchProjection": "search engine",
  "rebuildable": ["cache", "search projection"]
}
```

<a id="m7-1-6"></a>
### Avoid Shared Database Coupling

**Simplest Definition:** Avoid requiring services to know or mutate one another's private persistence structures.

**How to Explain in an Interview:** Direct table access makes a private migration an integration change and can bypass domain rules. I replace it with an owned API, event contract, or purpose-built projection. The trade-off is fewer hidden dependencies versus additional communication and possible lag. I do not simply move shared tables into a common repository package, because that preserves coordinated changes under another name. Reporting needs are legitimate but should have an explicit supported data contract and access policy.

**Real-World Analogy or Example:** Request an invoice correction from Billing instead of editing its ledger secretly.

**Implementation Details:**

```csharp
public sealed record InvoiceIssued(
    Guid EventId, Guid OrderId, Guid InvoiceId, long TotalMinor);
```

Orders can retain the invoice ID without depending on Billing's internal table layout.

---

<a id="m7-2"></a>
## 7.2 Distributed Data Management

**Simplest Definition:** Distributed data management coordinates authoritative facts and derived views across independent boundaries.

**How to Explain in an Interview:** I identify each owner and define which local changes are atomic and which cross-boundary changes are eventual. Reliable publication, deduplication, versions, and reconciliation make those boundaries manageable. The trade-off is autonomy versus intermediate states and recovery work. I avoid naive dual writes and specify how deletes and late events propagate. A system is not consistent merely because every component eventually receives a message; the messages must preserve domain meaning and be applied correctly under retries and reordering.

**Real-World Analogy or Example:** Branch ledgers need numbered corrections and reconciliation, not just frequent email.

**Implementation Details:**

```json
{
  "state": "AwaitingPayment",
  "orderId": "order-42",
  "lastAppliedPaymentVersion": 3,
  "reconciliation": "compare unresolved operations with payment owner"
}
```

<a id="m7-2-1"></a>
### Distributed Transactions

**Simplest Definition:** Distributed transactions coordinate changes beyond one local database transaction boundary.

**How to Explain in an Interview:** I first ask whether the invariant can remain local. Some systems support distributed atomic commit under specific constraints, but many service designs instead use sagas, outbox, and idempotent handlers. The trade-off is atomic coordination and blocking risk versus eventual consistency and compensation. I do not claim that microservices universally forbid transactions or that a saga is ACID across services. External payments and messages need their actual provider semantics, not an assumption that one application method can roll everything back.

**Real-World Analogy or Example:** Booking a flight and hotel may require separate confirmations and cancellations.

**Implementation Details:**

```text
Local transaction A: order + outbox
Local transaction B: payment authorization + outcome outbox
Workflow state: records progress, timeout, and compensation
No automatic global rollback between A and B
```

<a id="m7-2-2"></a>
### Eventual Consistency

**Simplest Definition:** Derived state catches up through reliable processing rather than one immediate global commit.

**How to Explain in an Interview:** I expose pending and failed states honestly and define acceptable lag for each view. A payment outcome may arrive after an order request returns accepted. The trade-off is less synchronous coordination versus user experience, retries, and reconciliation. I use source versions and stable event identities to avoid stale overwrites. Eventual does not mean optional correctness: a permanently failed projection must be detected and repaired, and strict invariants still belong to an authoritative local decision.

**Real-World Analogy or Example:** A tracking screen updates after the depot records the event.

**Implementation Details:**

```csharp
public sealed record OrderProgress(
    Guid OrderId, string State, long PaymentVersion, DateTimeOffset UpdatedAt);
```

Use the source's sequence semantics; do not compare unrelated services' versions as one global order.

<a id="m7-2-3"></a>
### Data Replication

**Simplest Definition:** Replication copies data for locality, resilience, or a supported read purpose.

**How to Explain in an Interview:** I distinguish database-managed replicas from application-maintained projections. Each has different lag, failover, and ownership rules. The trade-off is additional read access and resilience versus cost and synchronization complexity. Replication also propagates logical mistakes, so it is not a replacement for backup. I verify which copy is authoritative and whether readers can tolerate lag. Copying an entire private database into every service can recreate schema coupling and expose more data than each consumer needs.

**Real-World Analogy or Example:** Branch copies help work continue but need a separate historical archive.

**Implementation Details:**

```json
{
  "projection": "shipping order address",
  "source": "Orders",
  "fields": ["orderId", "approved destination"],
  "notReplicated": ["payment credentials", "unrelated customer data"]
}
```

<a id="m7-2-4"></a>
### Data Synchronization

**Simplest Definition:** Synchronization applies changes to a copy while preserving identity, ordering, and deletion rules.

**How to Explain in an Interview:** I define the source of truth, checkpoint, event identity, and version comparison before implementing synchronization. Delayed or repeated changes must not overwrite newer state. The trade-off is read independence versus lag and repair effort. I include delete/tombstone behavior and periodic reconciliation rather than assuming a continuously running consumer has never missed work. Blind bidirectional updates are especially risky without loop prevention and explicit conflict policy because two mutable copies can repeatedly overwrite one another.

**Real-World Analogy or Example:** Numbered ledger corrections prevent an old letter from undoing a newer change.

**Implementation Details:**

```csharp
public sealed record ProjectionUpdate(
    Guid EventId, Guid EntityId, long SourceVersion, bool Deleted);
```

Compare and apply the source version atomically with the target mutation.

<a id="m7-2-5"></a>
### Change Data Capture

**Simplest Definition:** CDC exposes data changes so consumers can process them incrementally.

**How to Explain in an Interview:** CDC can help migrate data or maintain projections, but storage changes are not automatically meaningful business events. Capture fidelity, ordering, deletes, retention, and resume behavior depend on the technology and mode. The trade-off is avoiding full scans versus operating checkpoints and recovery. I test consumer downtime beyond normal intervals and verify what happens when retained history expires. I also avoid exposing every internal column as a permanent event contract that blocks future schema changes.

**Real-World Analogy or Example:** A change log reports edits, while a business notification explains why an action happened.

**Implementation Details:**

```json
{
  "sourcePosition": "<opaque-capture-position>",
  "entityId": "order-42",
  "operation": "delete",
  "schemaVersion": 1
}
```

Choose a capture mode that actually includes deletes; Cosmos latest-version feed does not.

<a id="m7-2-6"></a>
### Data Consistency Challenges

**Simplest Definition:** Challenges arise when concurrent, delayed, repeated, or partially completed changes cross ownership boundaries.

**How to Explain in an Interview:** I examine concrete failure windows: a database commit before a lost publish, a duplicate payment command, or an older event arriving after a newer one. The trade-off is accepting distributed intermediate states versus paying for stronger coordination. I use local constraints, durable operation identities, outbox/inbox, and reconciliation where appropriate. No single pattern solves all cases, and a stronger database read consistency level does not make an external HTTP side effect part of the same transaction.

**Real-World Analogy or Example:** A lost receipt, delayed correction, and duplicated form require different safeguards.

**Implementation Details:**

```text
Failure: payment succeeds, order update times out
Unsafe: charge again because order still says pending
Safer: query/retry the same payment operation identity, then reconcile order state
```

---

<a id="m7-3"></a>
## 7.3 CQRS Pattern

**Simplest Definition:** CQRS separates the model that changes state from the model that answers reads.

**How to Explain in an Interview:** I use CQRS when write invariants and read presentation differ enough to justify separation. It can start with distinct handlers in one application and one database; it does not require event sourcing or microservices. The trade-off is focused models and optimized reads versus more code and, with separate projections, eventual consistency. I keep transaction ownership on the command side and define read freshness explicitly. A mediator library can organize dispatch but does not supply these architectural guarantees.

**Real-World Analogy or Example:** Approving a purchase and displaying its dashboard summary are different jobs.

**Implementation Details:**

```csharp
public sealed record ChangeOrderQuantity(Guid Id, byte[] ExpectedVersion, int Quantity);
public sealed record OrderListRow(Guid Id, string Status);
```

The command carries intent and a concurrency token; the read row is presentation-oriented.

<a id="m7-3-1"></a>
### Commands

**Simplest Definition:** Commands express an authorized intention to change state.

**How to Explain in an Interview:** I name commands around business actions and validate their invariants and preconditions. A command can fail or be rejected, unlike an event stating an already completed fact. The trade-off is an explicit behavioral contract versus unrestricted CRUD convenience. I include operation identity where retries need deduplication and expected versions where stale writes must be detected. Command handling commits its local effect and reliable follow-up intent together when needed, rather than returning success before durable acceptance.

**Real-World Analogy or Example:** Cancel this booking is a request that may be invalid after departure.

**Implementation Details:**

```csharp
public sealed record CancelOrder(
    Guid OperationId, Guid OrderId, string ExpectedVersion, string Reason);
```

The owner validates permission, state, and replay identity before accepting cancellation.

<a id="m7-3-2"></a>
### Queries

**Simplest Definition:** Queries retrieve information without intentionally changing authoritative business state.

**How to Explain in an Interview:** I make queries bounded, authorized, and shaped for the consumer. They can read a projection with a stated freshness contract or authoritative data when required. The trade-off is efficient specialized results versus maintaining read models and indexes. A query should not silently charge a card or advance a workflow merely because it was retried or cached. I also avoid returning unrestricted queryable objects that let callers bypass tenant or pagination constraints.

**Real-World Analogy or Example:** Ask for a case status without changing the case.

**Implementation Details:** EF projection using the shared fixture:

```csharp
var rows = await db.Orders.AsNoTracking().OrderBy(o => o.Id)
    .Take(20).Select(o => new OrderListRow(o.Id, o.Status)).ToListAsync(ct);
```

Add tenant filtering where the application has multiple data tenants.

<a id="m7-3-3"></a>
### Read Models

**Simplest Definition:** A read model is a representation designed for specific queries or screens.

**How to Explain in an Interview:** I project only what the consumer needs and can precompute expensive combinations when the freshness requirement allows it. The trade-off is fast simple reads versus duplication, update lag, and rebuild procedures. A separate read database is optional. I include source version or projection timing where useful and ensure sensitive fields are not copied unnecessarily. A projection must not become an independent authority for operations whose correctness requires the owning service's current decision.

**Real-World Analogy or Example:** A departure board summarizes the operational system without controlling the train.

**Implementation Details:**

```csharp
public sealed record OrderDashboardRow(
    Guid Id, string State, string PaymentState, DateTimeOffset ProjectedAt);
```

Document permitted lag and how the projection is rebuilt and reconciled.

<a id="m7-3-4"></a>
### Write Models

**Simplest Definition:** A write model protects the business invariants governing state changes.

**How to Explain in an Interview:** I design the write side around aggregate boundaries, conditional updates, and valid transitions rather than the layout of a dashboard. The trade-off is stronger focused behavior versus mapping into different read shapes. I use database constraints or concurrency tokens for race-sensitive rules because object validation alone cannot prevent concurrent writers. A rich domain model is useful for complex behavior, while simple cases may need only a clear command handler and constraints. CQRS does not require artificial complexity.

**Real-World Analogy or Example:** The reservation ledger enforces allocation even if the public display is simplified.

**Implementation Details:** The command's expected rowversion must reach persistence.

```csharp
db.Entry(order).Property(o => o.Version).OriginalValue = expectedVersion;
order.Quantity = newQuantity;
await db.SaveChangesAsync(ct);
```

`order` is a loaded authorized entity; validate quantity first and surface concurrency failure explicitly.

<a id="m7-3-5"></a>
### MediatR

**Simplest Definition:** MediatR dispatches in-process requests to handlers and supports configured processing behaviors.

**How to Explain in an Interview:** I use it when the application benefits from consistent handler dispatch or pipeline concerns. It is not a message broker, durable queue, or automatic transaction coordinator. The trade-off is organizing use cases versus another dependency and indirection. I review the selected version's compatibility and licensing and keep handlers cohesive. Sending a request through a mediator does not authorize it, make publication reliable, or convert an in-memory notification into a durable integration event.

**Real-World Analogy or Example:** An office dispatcher routes forms to staff but is not the external postal service.

**Implementation Details:** Compatible MediatR package and shared EF fixture:

```csharp
using MediatR;

public sealed record GetOrder(Guid Id) : IRequest<OrderListRow?>;
public sealed class GetOrderHandler(ShopDb db)
    : IRequestHandler<GetOrder, OrderListRow?>
{
    public Task<OrderListRow?> Handle(GetOrder request, CancellationToken ct) =>
        db.Orders.AsNoTracking().Where(o => o.Id == request.Id)
            .Select(o => new OrderListRow(o.Id, o.Status)).SingleOrDefaultAsync(ct);
}
```

Register handlers from the intended assembly and apply authorization at the appropriate boundary.

<a id="m7-3-6"></a>
### CQRS with ASP.NET Core

**Simplest Definition:** ASP.NET Core endpoints can dispatch commands and queries while preserving separate contracts and outcomes.

**How to Explain in an Interview:** I keep transport parsing and HTTP mapping at the edge and put use-case behavior in focused handlers. Query endpoints return bounded read contracts; command endpoints validate input and report accepted or committed results accurately. The trade-off is clarity and testability versus extra indirection if the application is trivial. I configure authentication, authorization, error handling, and cancellation deliberately. Neither minimal APIs nor MediatR automatically supply tenant isolation, idempotency, or transaction semantics.

**Real-World Analogy or Example:** Reception routes a status inquiry differently from a change request.

**Implementation Details:** Host fragment using the handler above:

```csharp
builder.Services.AddMediatR(config =>
    config.RegisterServicesFromAssemblyContaining<GetOrder>());
// After building app and configuring real authentication/policies:
app.MapGet("/orders/{id:guid}", async (
    Guid id, ISender sender, CancellationToken ct) =>
{
    var row = await sender.Send(new GetOrder(id), ct);
    return row is null ? Results.NotFound() : Results.Ok(row);
}).RequireAuthorization("Orders.Read");
```

Registration belongs before Build; mapping belongs afterward.

---

<a id="m7-4"></a>
## 7.4 Saga Pattern

**Simplest Definition:** A saga coordinates a long-running business workflow through local transactions and explicit outcomes.

**How to Explain in an Interview:** I persist progress and correlate messages so the workflow can resume after restarts and tolerate duplicates. Each step commits locally; later failure may trigger a compensating business action. The trade-off is avoiding one global transaction versus intermediate states, timeouts, and recovery complexity. Compensation is not time travel and can fail too. I define late-message handling and manual reconciliation before deployment rather than assuming the happy sequence of event arrows is a complete implementation.

**Real-World Analogy or Example:** A travel booking coordinates separate providers and may need cancellations when a later step fails.

**Implementation Details:**

```text
Order accepted -> reserve stock -> authorize payment -> confirm
Payment rejected -> release reservation -> mark rejected
Unknown payment outcome -> query same operation -> reconcile, never blindly recharge
```

<a id="m7-4-1"></a>
### What is Saga?

**Simplest Definition:** A saga is a recoverable sequence of locally committed steps with defined continuation and compensation.

**How to Explain in an Interview:** I use it when a business workflow spans owners that cannot share one local transaction. The workflow records enough state to decide what to do next after crashes or delayed replies. The trade-off is eventual consistency and explicit recovery instead of global ACID rollback. I define success, rejection, timeout, and unknown outcomes separately. A list of HTTP calls with catch-and-undo logic is not a durable saga unless progress, deduplication, and compensation obligations survive process failure.

**Real-World Analogy or Example:** A coordinator tracks every booking and refund obligation in a durable itinerary.

**Implementation Details:**

```csharp
public sealed record SagaSnapshot(
    Guid CorrelationId, Guid OrderId, string State, long Version);
```

Store transitions with concurrency protection; a record in memory is not durable state.

<a id="m7-4-2"></a>
### Choreography-Based Saga

**Simplest Definition:** Choreography lets participants react to events without one explicit central workflow coordinator.

**How to Explain in an Interview:** Inventory can react to OrderAccepted and Payments can react to StockReserved, with outcomes driving later steps. The trade-off is local autonomy versus a workflow that becomes difficult to discover and change as participants grow. I document the event graph, correlation, timeouts, and compensation ownership. Choreography does not remove coordination; it distributes it. Cycles, duplicate effects, and late events still need explicit handling and end-to-end observability.

**Real-World Analogy or Example:** Departments follow agreed handoff rules without one dispatcher managing every step.

**Implementation Details:**

```json
{
  "OrderAccepted": "Inventory attempts reservation",
  "StockReserved": "Payments attempts authorization",
  "PaymentRejected": "Inventory releases reservation",
  "ownersMustDefine": ["timeouts", "duplicates", "late outcomes"]
}
```

<a id="m7-4-3"></a>
### Orchestration-Based Saga

**Simplest Definition:** Orchestration uses an explicit coordinator to persist workflow state and request each next action.

**How to Explain in an Interview:** A coordinator sends commands, consumes outcomes, and records transitions. Participants still own their local business rules and databases. The trade-off is visible workflow control versus coupling the coordinator to the process and operating another stateful component. I make its publication reliable with an outbox and persist state with concurrency protection. Restarting it should resume work, not start the process over, and a timeout is not proof that the remote action failed.

**Real-World Analogy or Example:** A travel agent maintains the itinerary while airlines and hotels own their bookings.

**Implementation Details:**

```csharp
public sealed record SagaAction(
    Guid CorrelationId, string CommandType, Guid OperationId, DateTimeOffset DueAt);
```

Persist outgoing intent atomically with the corresponding state transition where supported.

<a id="m7-4-4"></a>
### Compensating Transactions

**Simplest Definition:** Compensation performs a new business action to counter an earlier committed action.

**How to Explain in an Interview:** Releasing a reservation or issuing a refund is not the same as rolling back an uncommitted database transaction. Other participants may already have observed the original action, and a refund can have fees or fail. The trade-off is recoverable business progress versus additional states and reconciliation. I make compensation idempotent, retain its identity, and define retry and manual-resolution paths. Some actions, such as a dispatched physical parcel, cannot be perfectly undone.

**Real-World Analogy or Example:** Returning a purchased item is a new transaction, not erasing the original receipt.

**Implementation Details:**

```csharp
public sealed record RefundAuthorization(
    Guid OperationId, Guid CorrelationId, string AuthorizationId, long AmountMinor);
```

Use the payment provider's supported idempotency and reconciliation behavior; do not assume repeated refunds are harmless.

<a id="m7-4-5"></a>
### Saga State Management

**Simplest Definition:** State management persists correlation, progress, version, and outstanding obligations for recovery.

**How to Explain in an Interview:** I store the state needed to distinguish a duplicate from a new outcome and to resume after a crash. Concurrent messages need optimistic concurrency or another supported serialization mechanism. The trade-off is durable recovery versus storage, cleanup, and schema evolution. I also persist deadlines and outgoing intent and define behavior for messages arriving after completion. An in-memory state machine is useful for tests but cannot provide durable production saga recovery on its own.

**Real-World Analogy or Example:** A coordinator's ledger records completed steps and remaining obligations.

**Implementation Details:**

```json
{
  "correlationId": "workflow-42",
  "orderId": "order-42",
  "state": "AwaitingPayment",
  "paymentOperationId": "order42-authorize",
  "version": 4,
  "deadline": "2026-12-08T16:05:00Z"
}
```

Persist state and durable publication intent together; timestamp alone is not a concurrency token.

<a id="m7-4-6"></a>
### Saga with MassTransit

**Simplest Definition:** MassTransit provides state-machine and persistence integration for message-correlated sagas.

**How to Explain in an Interview:** I configure correlation, states, events, durable persistence, concurrency, and outbox behavior explicitly. The framework reduces plumbing but does not choose business compensation or recovery policy for me. The trade-off is mature integration versus framework configuration and version dependence. I test duplicate, out-of-order, timeout, and restart cases with the real persistence and transport where necessary. An in-memory repository is not a production durability substitute, and a state transition followed by an unprotected publish can still lose an obligation.

**Real-World Analogy or Example:** Workflow software helps the coordinator but still needs a durable ledger and correct procedures.

**Implementation Details:** MassTransit 8.x-style state-machine fragment using root contracts:

```csharp
using MassTransit;

public sealed class OrderSaga : SagaStateMachineInstance
{
    public Guid CorrelationId { get; set; }
    public string CurrentState { get; set; } = "";
    public Guid OrderId { get; set; }
}

public sealed class OrderMachine : MassTransitStateMachine<OrderSaga>
{
    public State AwaitingPayment { get; private set; } = null!;
    public Event<OrderAccepted> Accepted { get; private set; } = null!;
    public Event<PaymentAuthorized> Authorized { get; private set; } = null!;

    public OrderMachine()
    {
        InstanceState(s => s.CurrentState);
        Event(() => Accepted, e => e.CorrelateById(c => c.Message.CorrelationId));
        Event(() => Authorized, e => e.CorrelateById(c => c.Message.CorrelationId));
        Initially(When(Accepted)
            .Then(c => c.Saga.OrderId = c.Message.OrderId)
            .Publish(c => new AuthorizePayment(
                c.Saga.CorrelationId, c.Message.OrderId, c.Message.TotalMinor))
            .TransitionTo(AwaitingPayment));
        During(AwaitingPayment, When(Authorized).Finalize());
        SetCompletedWhenFinalized();
    }
}
```

This is only the happy-path machine: configure a durable saga repository, concurrency, transactional outbox, endpoint transport, timeout/decline/compensation, and duplicate/late-event behavior before production. Null-forgiving initializers are required framework-populated state/event properties, not unvalidated business input.

**References:** [Data sovereignty per service](https://learn.microsoft.com/dotnet/architecture/microservices/architect-microservice-container-applications/data-sovereignty-per-microservice), [CQRS](https://learn.microsoft.com/azure/architecture/patterns/cqrs), [saga pattern](https://learn.microsoft.com/azure/architecture/patterns/saga), [transactional outbox](https://learn.microsoft.com/azure/architecture/databases/guide/transactional-out-box-cosmos).
