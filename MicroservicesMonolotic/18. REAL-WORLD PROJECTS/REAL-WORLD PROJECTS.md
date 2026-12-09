Notes are prepared by Harshal Dhake

<pre>
<a href="#m18">18. REAL-WORLD PROJECTS</a>
    │
    ├── <a href="#m18-1">Beginner</a>
    │   ├── <a href="#m18-1-1">Employee Management Monolith</a>
    │   ├── <a href="#m18-1-2">Student Management Web API</a>
    │   └── <a href="#m18-1-3">Library Management Monolith</a>
    │
    ├── <a href="#m18-2">Intermediate</a>
    │   ├── <a href="#m18-2-1">Modular Monolith E-commerce API</a>
    │   ├── <a href="#m18-2-2">Product and Order Microservices</a>
    │   ├── <a href="#m18-2-3">Authentication Microservice</a>
    │   └── <a href="#m18-2-4">Dockerized .NET Services</a>
    │
    └── <a href="#m18-3">Advanced</a>
        ├── <a href="#m18-3-1">E-commerce Microservices System</a>
        ├── <a href="#m18-3-2">Supplier Invoice Management System</a>
        ├── <a href="#m18-3-3">Event-Driven Order Processing</a>
        ├── <a href="#m18-3-4">Azure Service Bus Integration</a>
        ├── <a href="#m18-3-5">Saga-Based Payment Processing</a>
        ├── <a href="#m18-3-6">AKS Microservices Deployment</a>
        └── <a href="#m18-3-7">Monolith to Microservices Migration</a>
</pre>

> **Scope:** Project study guides with distinct implementation slices and acceptance cases, not completed application scaffolds. No app, database, broker, container, or cluster was created or run. C# uses .NET 10; optional frameworks are identified. SQL assumes the explicitly named synthetic sandbox tables already exist. Use synthetic data only. Production versions require the authentication, persistence, observability, and recovery work described in the related chapters.

<a id="m18"></a>
# 18. REAL-WORLD PROJECTS

**Simplest Definition:** These projects turn architectural concepts into small, testable business systems with explicit failure behavior.

**How to Explain in an Interview:** I present the requirement, boundary choices, key invariant, implementation slice, and evidence. I explain why a monolith or service model fit rather than emphasizing the number of tools. The trade-off is project breadth versus demonstrating complete behavior. I start small and add distribution only when the exercise teaches a real problem. A useful portfolio includes negative tests, duplicate and concurrent requests, and recovery evidence, not just screenshots of successful endpoints or running containers.

**Real-World Analogy or Example:** A working model demonstrates its load and safety behavior, not only its appearance.

**Implementation Details:** A shared acceptance checklist:

```json
{
  "eachProject": ["README contract", "synthetic seed/test data", "focused tests"],
  "verify": ["authorized success", "invalid input", "not found", "concurrency"],
  "distributedProjectsAlsoVerify": ["duplicates", "partial failure", "restart recovery"]
}
```

```mermaid
flowchart LR
    B[Beginner: local correctness] --> M[Intermediate: boundaries and packaging]
    M --> A[Advanced: distributed recovery]
    B --> E[Evidence: tests and measured behavior]
    M --> E
    A --> E
```

---

<a id="m18-1"></a>
## Beginner

**Simplest Definition:** Beginner projects build correct local APIs, persistence, validation, and concurrency before adding remote boundaries.

**How to Explain in an Interview:** I keep one deployment and one suitable database and focus on clear contracts, business rules, authorization, and error mapping. The trade-off is limited architectural breadth versus a complete understandable implementation. I add tests for invalid input and races rather than immediately introducing queues and Kubernetes. The goal is to explain why an operation is correct and what commits atomically. These foundations remain necessary after extraction; distribution does not repair missing local constraints or ownership.

**Real-World Analogy or Example:** Learn to run one reliable service counter before opening branches.

**Implementation Details:**

```text
HTTP request -> access policy -> validated use case
-> local transaction -> explicit response
Tests: success, rejection, absence, stale update, concurrent invariant
```

<a id="m18-1-1"></a>
### Employee Management Monolith

**Simplest Definition:** A single application manages synthetic employee records through controlled create, read, and update operations.

**How to Explain in an Interview:** I use this project to demonstrate DTOs, validation, scoped persistence, and optimistic concurrency in one deployable API. Managers and readers receive different permissions, and responses expose only necessary fields. The trade-off is simple local coordination versus shared deployment, which is appropriate for the exercise. I avoid real personal data and test stale edits and duplicate identifiers. The interesting result is not generic CRUD alone but an explicit contract that prevents callers from changing server-owned identity or unrestricted fields.

**Real-World Analogy or Example:** A controlled staff directory has approved editors and visible revision rules.

**Implementation Details:** Independent domain slice:

```csharp
public sealed class Employee
{
    public Guid Id { get; }
    public string DisplayName { get; private set; }
    public Employee(Guid id, string displayName)
    {
        if (id == Guid.Empty) throw new ArgumentException("ID is required.", nameof(id));
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);
        Id = id;
        DisplayName = displayName.Trim();
    }
    public void Rename(string value)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(value);
        DisplayName = value.Trim();
    }
}
```

**Acceptance:** Blank names are rejected; stale rowversion updates fail explicitly; read-only callers cannot rename; synthetic ID remains unchanged.

<a id="m18-1-2"></a>
### Student Management Web API

**Simplest Definition:** An API manages synthetic student enrollment with validated identifiers, course references, and credit rules.

**How to Explain in an Interview:** I separate registration input from stored entities and enforce enrollment uniqueness and permitted credit limits. The trade-off is a small local API versus the temptation to expose unrestricted entity updates. I use a relational constraint for duplicate enrollment under concurrency and test validation at the HTTP boundary. Read results are paged and authorized. This project demonstrates that annotations alone are not the complete business rule: the endpoint must actually invoke validation and the database must protect race-sensitive invariants.

**Real-World Analogy or Example:** A registration desk checks the form and prevents duplicate course enrollment.

**Implementation Details:** Independent DTO and explicit validation:

```csharp
using System.ComponentModel.DataAnnotations;

public sealed record EnrollmentInput(
    Guid CourseId, [property: Range(1, 30)] int Credits);

public static void ValidateEnrollment(EnrollmentInput input)
{
    Validator.ValidateObject(input, new ValidationContext(input), true);
    if (input.CourseId == Guid.Empty)
        throw new ValidationException("CourseId is required.");
}
```

**Acceptance:** Zero course ID and credits outside 1-30 return validation errors; duplicate student/course pairs cannot both commit; list size is bounded.

<a id="m18-1-3"></a>
### Library Management Monolith

**Simplest Definition:** A library application tracks physical copies, active loans, returns, and lending rules in one deployment.

**How to Explain in an Interview:** I model a book title separately from a physical copy and make Lending the owner of checkout. The critical invariant is one active loan per copy. The trade-off is convenient local transactions versus shared application capacity, which is acceptable here. I test simultaneous checkout requests rather than relying on a prior availability read. Returning a loan and updating its status must preserve the invariant, and repeated return requests need a deliberate idempotent or conflict contract.

**Real-World Analogy or Example:** Two borrowers cannot both receive the same physical copy.

**Implementation Details:** SQL Server filtered uniqueness on a preexisting `Loans` table:

```sql
CREATE UNIQUE INDEX UX_Loans_ActiveCopy
ON dbo.Loans(CopyId)
WHERE ReturnedAt IS NULL;
```

**Acceptance:** Two concurrent checkouts yield one active loan; returning releases the copy; re-return behavior is documented; database errors are not disguised as successful loans.

---

<a id="m18-2"></a>
## Intermediate

**Simplest Definition:** Intermediate projects add enforceable modules, remote contracts, identity integration, and container packaging.

**How to Explain in an Interview:** I keep scope bounded while introducing one new operating boundary at a time. A modular monolith teaches ownership, two services teach remote failure, and containers teach artifact and configuration separation. The trade-off is breadth versus finishing the complete request and recovery paths. I preserve local invariants and test negative access, dependency outages, and contract compatibility. A second process or image is not the achievement by itself; the achievement is an understandable boundary that works under realistic failures.

**Real-World Analogy or Example:** Add a branch or new delivery route only after the original counter works correctly.

**Implementation Details:**

```json
{
  "sequence": ["module boundary", "one remote contract", "identity", "container release"],
  "eachStepRequires": ["tests", "logs", "explicit failures", "repeatable setup"]
}
```

<a id="m18-2-1"></a>
### Modular Monolith E-commerce API

**Simplest Definition:** One e-commerce deployment contains Catalog, Orders, and Billing modules with explicit internal contracts.

**How to Explain in an Interview:** I use this project to prove that modularity does not require network calls. Each module owns its model and tables, and consumers use public contracts. The trade-off is boundary discipline without independent deployment or process isolation. I test forbidden references and cross-module access and keep shared code small. A purchase workflow records reliable external intent where needed instead of assuming an in-memory notification survives a restart. The result is a maintainable baseline from which justified extraction remains possible.

**Real-World Analogy or Example:** Departments share one office but retain defined service windows and records.

**Implementation Details:** Published Catalog contract:

```csharp
public sealed record ProductQuote(string Sku, long UnitPriceMinor, string Currency, long Version);
public interface ICatalogQuotes
{
    Task<ProductQuote?> FindAsync(string sku, CancellationToken ct);
}
```

**Acceptance:** Orders cannot reference Catalog persistence types; price is resolved by trusted code; stale quotes follow a defined policy; no unrestricted cross-module table writes.

<a id="m18-2-2"></a>
### Product and Order Microservices

**Simplest Definition:** Separate product and order hosts collaborate through a versioned API without sharing private data writes.

**How to Explain in an Interview:** I give Catalog authority over product information and Orders authority over order state. Orders can retain a purchase-time snapshot rather than relying on later catalog edits. The trade-off is independent release and capacity versus network failure and stale information. I implement a bounded typed client and meaningful unavailable/not-found behavior. I test Catalog outage and contract evolution and avoid claiming that a successful product read reserves stock or fixes the price forever without a defined business agreement.

**Real-World Analogy or Example:** A retailer records the agreed purchase terms even if the supplier later changes its catalog.

**Implementation Details:** Stored order-line snapshot:

```csharp
public sealed record PurchasedLine(
    string Sku, int Quantity, long UnitPriceMinor,
    string Currency, long CatalogVersion);
```

**Acceptance:** Catalog timeout produces explicit failure or pending behavior; no fake price default; old consumers tolerate approved additive changes; each service can deploy independently.

<a id="m18-2-3"></a>
### Authentication Microservice

**Simplest Definition:** The project integrates a supported identity provider and demonstrates correct token and permission boundaries.

**How to Explain in an Interview:** I do not build a casual custom OAuth server or password-token endpoint. I use a supported identity platform and configure clients, API audiences, scopes or roles, and secure sign-in flows. The trade-off is identity integration and consent configuration versus owning security-sensitive protocol implementation. Each receiving API validates tokens and resource permissions. I test wrong-audience and insufficient-permission cases and keep user credentials and tokens out of logs. A separate authentication wrapper is only useful if it has a clear responsibility.

**Real-World Analogy or Example:** Integrate an accredited badge issuer rather than printing homemade master passes.

**Implementation Details:** Permission contract, paired with the validating host in section 9:

```json
{
  "issuer": "configured trusted tenant",
  "apiAudience": "Orders API registration",
  "delegatedScope": "Orders.Read",
  "applicationRole": "Orders.ServiceReader",
  "customPasswordTokenIssuer": false
}
```

**Acceptance:** Missing/expired/wrong-audience tokens fail; a read token cannot mutate; cross-tenant resource access is denied; no secret is shipped to a browser.

<a id="m18-2-4"></a>
### Dockerized .NET Services

**Simplest Definition:** Package two .NET services as separate images with explicit ports, configuration, and network contracts.

**How to Explain in an Interview:** I build supported runtime images, use non-root users, and promote known content rather than editing running containers. The trade-off is repeatable packaging versus image maintenance and runtime configuration. Compose helps local integration but does not establish production high availability. I verify service-name DNS, actual listeners, startup failures, and dependency access. A container marked running is not proof of readiness, and authoritative state must survive process replacement through an appropriate external store.

**Real-World Analogy or Example:** Two packaged appliances still need correct connections and settings at the destination.

**Implementation Details:** Local-only Compose slice using images built as in section 10:

```yaml
services:
  orders:
    image: orders-api:study
    ports: ["127.0.0.1:8081:8080"]
    environment:
      Catalog__BaseUrl: http://catalog:8080
  catalog:
    image: catalog-api:study
```

**Acceptance:** Orders reaches Catalog by service name, not localhost; missing configuration fails visibly; no secrets are in image layers; container replacement preserves external data.

---

<a id="m18-3"></a>
## Advanced

**Simplest Definition:** Advanced projects demonstrate durable distributed workflows, recovery, platform operation, and controlled migration.

**How to Explain in an Interview:** I choose one important invariant and prove it under retries, concurrent requests, process crashes, and delayed messages. I add only the services and infrastructure required for that exercise. The trade-off is realistic recovery engineering versus a broad but shallow demo. I record transaction and authority boundaries, test restart behavior, and provide safe replay or reconciliation procedures. A cluster screenshot or a happy-path event chain is not sufficient evidence that the distributed system can operate correctly.

**Real-World Analogy or Example:** A transport network is proven by incident recovery as well as normal deliveries.

**Implementation Details:**

```json
{
  "faultCases": ["lost reply", "duplicate delivery", "crash after commit", "late event"],
  "mustProve": ["no duplicate financial effect", "recoverable progress", "explicit unknown state"],
  "evidence": ["automated tests", "trace", "reconciliation report"]
}
```

<a id="m18-3-1"></a>
### E-commerce Microservices System

**Simplest Definition:** A bounded commerce system coordinates Orders, Inventory, Payments, and Shipping through owned data and reliable contracts.

**How to Explain in an Interview:** I keep stock allocation and payment decisions with their owners and persist the order's pending progress. Local transactions and outboxes connect state to publication, while consumers handle repeats. The trade-off is independent capability operation versus eventual consistency and saga recovery. I test reservation rejection, unknown payment outcome, and late responses. I avoid one service per table and do not claim checkout completed merely because commands were queued. The user sees an honest operation status until the workflow reaches a verified terminal state.

**Real-World Analogy or Example:** A coordinator tracks independent departments without pretending they share one undo button.

**Implementation Details:**

```csharp
public enum CheckoutState
{
    AwaitingStock, AwaitingPayment, Confirmed,
    ReleasingStock, Rejected, NeedsReconciliation
}
```

**Acceptance:** Duplicate checkout identity creates one order; no oversell under concurrency; payment uncertainty is reconciled; a restarted coordinator resumes without duplicate charge.

<a id="m18-3-2"></a>
### Supplier Invoice Management System

**Simplest Definition:** An invoice workflow validates synthetic supplier submissions, approvals, and payment handoff with tenant-safe access.

**How to Explain in an Interview:** I separate document ingestion, invoice validation, approval, and payment authority. Supplier invoice identity includes its tenant and supplier so duplicate submissions cannot create duplicate liabilities. The trade-off is clear audit and workflow boundaries versus document storage, status synchronization, and recovery. I use synthetic financial data, protect document access, and enforce approval permissions on the server. An uploaded file is not an approved invoice, and an approved invoice is not proof that payment succeeded.

**Real-World Analogy or Example:** Receiving an invoice, approving it, and paying it are separate recorded decisions.

**Implementation Details:** SQL Server uniqueness for an existing synthetic invoice table:

```sql
CREATE UNIQUE INDEX UX_Invoices_Tenant_Supplier_Number
ON dbo.Invoices(TenantId, SupplierId, NormalizedInvoiceNumber);
```

**Acceptance:** Concurrent duplicate submissions produce one invoice; another tenant cannot read the document; unauthorized approval fails; payment retries reuse one stable operation identity. Define normalization and credit-note rules explicitly.

<a id="m18-3-3"></a>
### Event-Driven Order Processing

**Simplest Definition:** Order processing advances through durable commands and outcome events instead of one long synchronous chain.

**How to Explain in an Interview:** I commit an order and publication intent together, process messages with durable deduplication, and expose pending status. The trade-off is buffering and independent workers versus lag, reordering, and recovery state. I carry event and aggregate identities and reject stale transitions. A broker acknowledgment means transport progress, not the whole order's success. I test the crash window after a database commit but before acknowledgment and verify that replay repairs progress without repeating the business effect.

**Real-World Analogy or Example:** Work tickets move between departments while a durable ledger tracks each case.

**Implementation Details:**

```csharp
public sealed record OrderEvent(
    Guid EventId, Guid OrderId, long AggregateVersion,
    string EventType, DateTimeOffset OccurredAt);
```

**Acceptance:** Restart after commit causes safe reprocessing; version-three delivery cannot overwrite version four; poison input is visible; backlog age and projection lag are monitored.

<a id="m18-3-4"></a>
### Azure Service Bus Integration

**Simplest Definition:** The project demonstrates supported Service Bus send, receive, settlement, retry, and dead-letter behavior.

**How to Explain in an Interview:** I use managed identity and scoped data roles, disable automatic completion when manual settlement is needed, and complete only after durable processing. The trade-off is managed broker reliability versus lock, tier, and backlog operations. I test lock loss and redelivery and distinguish SDK transport retries from business retry policy. Duplicate detection is configured separately and does not replace consumer idempotency. Dead-letter inspection and controlled replay are part of the deliverable rather than an afterthought.

**Real-World Analogy or Example:** A managed dispatch desk leases tickets and retains exceptional deliveries for investigation.

**Implementation Details:** `Azure.Messaging.ServiceBus` processor setup fragment using an existing reused `bus`:

```csharp
var options = new Azure.Messaging.ServiceBus.ServiceBusProcessorOptions
{
    AutoCompleteMessages = false,
    MaxConcurrentCalls = 4,
    MaxAutoLockRenewalDuration = TimeSpan.FromMinutes(2)
};
await using var processor = bus.CreateProcessor("orders", options);
```

Attach real Message and Error handlers and host lifecycle before starting it. **Acceptance:** malformed payload is rejected visibly; transient failure redelivers safely; lock loss cannot double-charge; DLQ replay is audited.

<a id="m18-3-5"></a>
### Saga-Based Payment Processing

**Simplest Definition:** A durable coordinator tracks payment authorization, capture, rejection, and compensation as explicit business states.

**How to Explain in an Interview:** I distinguish declined from unknown outcomes and reuse the provider's idempotency identity when a reply is lost. The trade-off is a recoverable multi-step process versus persisted state, timeout, and reconciliation complexity. A timeout does not justify a new charge or immediate refund of an unverified outcome. Compensation is a separate action that can fail. I test restarts and late messages and ensure state transitions and outgoing intent are committed reliably with the chosen saga framework and persistence.

**Real-World Analogy or Example:** A cashier reconciles a missing receipt before charging again.

**Implementation Details:**

```csharp
public sealed record PaymentWorkflow(
    Guid CorrelationId, Guid OrderId, string State,
    string ProviderOperationKey, string? AuthorizationId, long Version);
```

**Acceptance:** repeated authorize uses one provider key; crash after provider success reaches reconciliation; late success after timeout is handled; repeated compensation cannot issue an extra refund.

<a id="m18-3-6"></a>
### AKS Microservices Deployment

**Simplest Definition:** Deploy approved service artifacts to a planned AKS environment with identities, probes, resource controls, and verified operation.

**How to Explain in an Interview:** I treat cluster creation and application release as separate approved activities. I use known image digests, explicit namespaces and policies, correct readiness, and workload identity. The trade-off is orchestration control versus operating complexity and cost. I test rollout under traffic, node disruption, dependency denial, and recovery. A ready Deployment does not prove business correctness, and a private cluster does not automatically authorize application data access. I provide a rollback and reconciliation plan as part of the release.

**Real-World Analogy or Example:** A managed campus needs inspected equipment, access grants, and emergency procedures.

**Implementation Details:** PodDisruptionBudget for the two-replica `orders` Deployment in section 11:

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: orders
  namespace: study
spec:
  minAvailable: 1
  selector:
    matchLabels: {app: orders}
```

**Acceptance:** supported voluntary disruption preserves the agreed service objective; probes reflect real readiness; image pulls and data identity are separately verified. A PDB does not prevent every involuntary failure or guarantee zero downtime.

<a id="m18-3-7"></a>
### Monolith to Microservices Migration

**Simplest Definition:** Extract one justified capability while preserving behavior, data authority, and recoverability through a controlled transition.

**How to Explain in an Interview:** I baseline the problem, isolate a module, define contracts, and add tests and telemetry before extraction. I choose one authoritative writer in each phase and validate backfill, updates, and deletes. The trade-off is lower replacement risk versus coexistence and synchronization overhead. Read-only shadowing can compare results, but side-effecting commands must not be executed twice casually. Rollback after new writes includes reconciliation, and I retire the old path only after the service's operating owner accepts the evidence.

**Real-World Analogy or Example:** Move one department with counted records and a signed authority handover.

**Implementation Details:** Project acceptance manifest:

```json
{
  "candidate": "catalog capability",
  "beforeCutover": ["characterization tests", "shadow-read comparison", "data validation"],
  "cutover": "one approved write owner and controlled routing",
  "afterCutover": ["monitor", "reconcile", "prove independent release"],
  "rollback": "tested with target-only writes included"
}
```

**Acceptance:** no cross-owner private-table writes remain; result and access tests pass; source/target changes reconcile; rollback is rehearsed; measured benefit exceeds added operating cost.

**References:** [ASP.NET Core APIs](https://learn.microsoft.com/aspnet/core/fundamentals/apis), [EF Core concurrency](https://learn.microsoft.com/ef/core/saving/concurrency), [data sovereignty](https://learn.microsoft.com/dotnet/architecture/microservices/architect-microservice-container-applications/data-sovereignty-per-microservice), [Service Bus settlement](https://learn.microsoft.com/azure/service-bus-messaging/message-transfers-locks-settlement), [saga](https://learn.microsoft.com/azure/architecture/patterns/saga), [AKS baseline](https://learn.microsoft.com/azure/architecture/reference-architectures/containers/aks/baseline-aks).
