Notes are prepared by Harshal Dhake

<pre>
<a href="#m1">1. SOFTWARE ARCHITECTURE FUNDAMENTALS</a>
│   │
│   ├── <a href="#m1-1">1.1 Introduction</a>
│   │   ├── <a href="#m1-1-1">What is Software Architecture?</a>
│   │   ├── <a href="#m1-1-2">What is System Design?</a>
│   │   ├── <a href="#m1-1-3">Software Architecture vs Design</a>
│   │   ├── <a href="#m1-1-4">Frontend vs Backend</a>
│   │   ├── <a href="#m1-1-5">Client-Server Architecture</a>
│   │   ├── <a href="#m1-1-6">Three-Tier Architecture</a>
│   │   ├── <a href="#m1-1-7">Distributed Systems</a>
│   │   └── <a href="#m1-1-8">Scalability vs Availability</a>
│   │
│   ├── <a href="#m1-2">1.2 Architecture Types</a>
│   │   ├── <a href="#m1-2-1">Monolithic Architecture</a>
│   │   ├── <a href="#m1-2-2">Modular Monolith</a>
│   │   ├── <a href="#m1-2-3">Microservices Architecture</a>
│   │   ├── <a href="#m1-2-4">Service-Oriented Architecture (SOA)</a>
│   │   ├── <a href="#m1-2-5">Event-Driven Architecture</a>
│   │   ├── <a href="#m1-2-6">Serverless Architecture</a>
│   │   └── <a href="#m1-2-7">Clean Architecture</a>
│   │
│   └── <a href="#m1-3">1.3 Core Concepts</a>
│       ├── <a href="#m1-3-1">Coupling and Cohesion</a>
│       ├── <a href="#m1-3-2">Separation of Concerns</a>
│       ├── <a href="#m1-3-3">SOLID Principles</a>
│       ├── <a href="#m1-3-4">Dependency Injection</a>
│       ├── <a href="#m1-3-5">Design Patterns</a>
│       ├── <a href="#m1-3-6">API Design</a>
│       └── <a href="#m1-3-7">Database Design</a>
│
</pre>

> **Examples:** Independent C#/.NET 10 contracts, ASP.NET Core fragments, and explicitly labeled architecture records. Snippets are not one combined application. Standard implicit usings are assumed; host fragments use an existing `builder` or `app`. No application, infrastructure, or database was created or executed. JSON decision records describe designs, not deployable resource schemas.

<a id="m1"></a>
# 1. SOFTWARE ARCHITECTURE FUNDAMENTALS

**Simplest Definition:** Architecture organizes a system's responsibilities, dependencies, and operating boundaries to meet its important requirements.

**How to Explain in an Interview:** I start with business capabilities and quality requirements such as latency, recoverability, security, and change frequency. Then I decide where responsibilities and data belong and how components interact. Architecture is not just selecting products or drawing boxes. The trade-off is that improving one quality can increase cost or reduce another, so decisions need assumptions and evidence. I favor the simplest structure that meets today's requirements while leaving useful, affordable options for change.

**Real-World Analogy or Example:** A building plan accounts for movement, safety, and maintenance, not only room names.

**Implementation Details:** A concrete decision record ties structure to a measurable requirement.

```json
{
  "decision": "start with a modular monolith",
  "reason": "one team and frequent cross-module changes",
  "objective": "p95 order read below 200 ms under agreed load",
  "revisitWhen": "independent release or scaling need is measured"
}
```

```mermaid
flowchart LR
    R[Requirements and constraints] --> B[Boundaries and ownership]
    B --> C[Contracts and data model]
    C --> V[Tests, load measurements, recovery drills]
    V --> R
```

---

<a id="m1-1"></a>
## 1.1 Introduction

**Simplest Definition:** Architecture fundamentals connect business needs to a system's structure and behavior.

**How to Explain in an Interview:** I clarify what the system must do and the conditions under which it must keep working. Functional requirements describe operations; quality requirements describe constraints such as response time and recovery. I identify the biggest risks before committing to a topology. The trade-off is enough upfront design to avoid expensive mistakes without pretending every future requirement is known. A useful design includes how it will be tested and operated, not merely how requests succeed normally.

**Real-World Analogy or Example:** Ask how many people use a bridge and what loads it carries before choosing materials.

**Implementation Details:** Make assumptions explicit rather than hiding them in a diagram.

```json
{
  "operation": "place order",
  "peakRequestsPerSecond": 100,
  "mustPrevent": "duplicate charge",
  "recoveryObjective": "agreed before production"
}
```

<a id="m1-1-1"></a>
### What is Software Architecture?

**Simplest Definition:** Software architecture is the set of significant structural decisions and their rationale.

**How to Explain in an Interview:** I describe architecture through boundaries, dependency direction, data ownership, and communication choices. These decisions matter because they shape how safely a team can change, deploy, and operate the system. Not every class diagram is an architectural decision; significance depends on the system's risks. The trade-off is preserving useful constraints without freezing implementation unnecessarily. I record why a choice fits and what evidence would cause us to revisit it rather than treating the original design as permanent truth.

**Real-World Analogy or Example:** Load-bearing walls constrain renovation more than the color of a door.

**Implementation Details:** An application contract can protect an important boundary.

```csharp
public interface IOrderStatusReader
{
    Task<string?> GetAsync(Guid orderId, CancellationToken cancellationToken);
}
```

Null means an expected missing order; dependency failures must remain explicit.

<a id="m1-1-2"></a>
### What is System Design?

**Simplest Definition:** System design works out how components, data, and infrastructure cooperate to satisfy requirements.

**How to Explain in an Interview:** I turn requirements into request flows, storage choices, interfaces, capacity estimates, and failure handling. I estimate rather than guess, then validate the risky assumptions with measurements or prototypes. System design includes operations and security, not just endpoint implementation. The trade-off is detail versus uncertainty: I make important decisions explicit while postponing reversible ones. I also distinguish an illustrative capacity calculation from proof that the complete system can meet a production service objective under realistic load.

**Real-World Analogy or Example:** Plan roads, utilities, and emergency access as well as individual buildings.

**Implementation Details:** A rough concurrency estimate applies Little's Law under suitable steady-state assumptions.

```csharp
double requestsPerSecond = 100;
double averageSecondsInSystem = 0.2;
double averageInFlight = requestsPerSecond * averageSecondsInSystem; // 20.
```

Use averages here; a p95 substituted into this equation is not a measured average.

<a id="m1-1-3"></a>
### Software Architecture vs Design

**Simplest Definition:** Architecture emphasizes significant boundaries and constraints; detailed design implements behavior within them.

**How to Explain in an Interview:** I see architecture and detailed design as a continuum rather than competing activities. Choosing that billing owns invoices is architectural; choosing a dictionary for a temporary lookup is usually local design. A local decision can become architectural when scale or compatibility makes it costly to change. The trade-off is governing important dependencies without requiring central approval for every method. I evaluate significance by risk and change impact rather than by whether a diagram uses large or small boxes.

**Real-World Analogy or Example:** Choosing a separate kitchen is different from arranging utensils inside it.

**Implementation Details:** An architecture rule and local implementation choice can coexist.

```json
{
  "architectureRule": "Orders calls Billing only through its public contract",
  "localDesign": "Billing uses a dictionary for one request's lookup",
  "enforcement": "dependency tests plus code review"
}
```

<a id="m1-1-4"></a>
### Frontend vs Backend

**Simplest Definition:** The frontend presents interactions; the backend enforces trusted business operations and data access.

**How to Explain in an Interview:** The frontend guides users and can validate inputs for immediate feedback, but the backend must repeat security and business validation because clients are untrusted. I design explicit request and response contracts instead of exposing database entities directly. The trade-off is some duplicated validation versus a responsive experience and a secure authority boundary. A browser cannot keep a client secret, and hiding a button does not authorize or deny the corresponding API operation.

**Real-World Analogy or Example:** A shop display helps customers choose; staff still verify payment and stock.

**Implementation Details:** A request DTO deliberately excludes trusted server-owned fields.

```csharp
public sealed record CreateOrderInput(string ProductCode, int Quantity);
public sealed record OrderView(Guid Id, string Status);
```

Derive tenant identity and prices on the server, not from editable browser fields.

<a id="m1-1-5"></a>
### Client-Server Architecture

**Simplest Definition:** A client requests a capability from a server that owns the corresponding operation.

**How to Explain in an Interview:** A client and server communicate through a contract, often over a network. The server validates identity, inputs, and permissions before returning a result. Network calls can time out or lose a response even after work commits, so I distinguish a missing response from a failed operation. The trade-off is centralized shared capabilities versus network dependency and concurrency. I design timeouts, versioning, and retry semantics instead of treating a remote request like a reliable in-process function call.

**Real-World Analogy or Example:** A customer submits an application to an office and receives a tracked response.

**Implementation Details:** Independent bounded read through an existing shared `HttpClient`.

```csharp
using var response = await httpClient.GetAsync(
    "https://orders.example.test/orders/42", cancellationToken);
response.EnsureSuccessStatusCode();
```

`httpClient` and `cancellationToken` are supplied by the caller; the hostname is synthetic.

<a id="m1-1-6"></a>
### Three-Tier Architecture

**Simplest Definition:** Three-tier architecture separates presentation, application processing, and data storage into logical or physical tiers.

**How to Explain in an Interview:** I distinguish layers, which organize code, from tiers, which describe deployment boundaries. A web frontend, API, and database can form three tiers, while an API may contain several internal layers. The trade-off is separation and independent controls versus extra network hops and deployment complexity when tiers are physical. A layered monolith can run its presentation and business code in one process. I avoid assuming that three folders automatically create three independently scalable runtime systems.

**Real-World Analogy or Example:** Reception, processing staff, and the archive can share a building or occupy separate sites.

**Implementation Details:** A topology record states the physical boundaries.

```json
{
  "presentationTier": "browser",
  "applicationTier": "ASP.NET Core host",
  "dataTier": "SQL database",
  "applicationCodeLayers": ["HTTP", "use cases", "persistence adapter"]
}
```

<a id="m1-1-7"></a>
### Distributed Systems

**Simplest Definition:** Distributed systems coordinate components that communicate across independently failing boundaries.

**How to Explain in an Interview:** I assume partial failure: one service may be healthy while another is slow or unreachable. Calls can time out after committing, messages can repeat, and clocks are not a perfect global ordering mechanism. The trade-off is geographic reach and independent capacity versus coordination and recovery complexity. I define ownership, deadlines, idempotency, and consistency explicitly. Adding more services does not remove coupling unless contracts and operating behavior also allow components to change and fail independently.

**Real-World Analogy or Example:** Branch offices keep working despite delayed communications, with rules for reconciling records.

**Implementation Details:** An envelope carries stable operation identity for recovery.

```csharp
public sealed record SubmitOrder(
    Guid OperationId, Guid CustomerId, string ProductCode, int Quantity);
```

An ID alone does not deduplicate anything; its result must be stored atomically with the business effect.

<a id="m1-1-8"></a>
### Scalability vs Availability

**Simplest Definition:** Scalability handles growing load; availability keeps the required service usable when needed.

**How to Explain in an Interview:** A system can scale to high throughput yet fail completely when its one database stops. It can also be highly available at a load too small for the business. I define capacity targets separately from user-facing success and recovery objectives. The trade-off is that redundancy, spare capacity, and failover add cost and coordination. I test peak load and failure scenarios independently, then together, rather than assuming that adding instances automatically proves either property.

**Real-World Analogy or Example:** More checkout counters increase capacity; backup payment connectivity improves service continuity.

**Implementation Details:** Separate acceptance criteria prevent proxy validation.

```json
{
  "capacity": "200 requests/second with p95 below 200 ms",
  "availability": "agreed successful-request SLO",
  "recovery": "one app instance failure causes no lost committed orders"
}
```

The numbers are exercise targets, not claims about a particular hosting service.

---

<a id="m1-2"></a>
## 1.2 Architecture Types

**Simplest Definition:** Architecture styles describe recurring ways to arrange deployment, dependencies, and communication.

**How to Explain in an Interview:** Styles solve different problems and can be combined. A modular monolith can use clean architecture and events; a microservice can be layered and serverless-hosted. I choose a style from team capabilities, boundaries, release needs, and operational constraints. The trade-off is benefits in one area versus added costs elsewhere. I avoid treating a style as a maturity ranking, because a well-structured single deployment can be more reliable and maintainable than an unnecessarily distributed system.

**Real-World Analogy or Example:** A building's layout, construction method, and operating model are related but different choices.

**Implementation Details:** Record independent design dimensions.

```json
{
  "deployment": "single application",
  "modularity": "business-feature modules",
  "dependencyStyle": "inward-facing contracts",
  "integration": "in-process calls plus durable external events"
}
```

<a id="m1-2-1"></a>
### Monolithic Architecture

**Simplest Definition:** A monolith deploys the application's main capabilities together as one unit.

**How to Explain in an Interview:** A monolith simplifies local calls, transaction coordination, deployment, and debugging for many workloads. It does not have to be one file, one class, or one running instance. I can structure it into modules and scale replicas of the whole application. The trade-off is shared release and capacity boundaries: one part's change or load can affect the complete unit. I start here when the team and domain benefit more from simplicity than independent service deployment.

**Real-World Analogy or Example:** Several departments share one managed office and release schedule.

**Implementation Details:** One ASP.NET Core host can expose several capabilities.

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/health/live", () => Results.Ok(new { Application = "Shop" }));
app.Run();
```

Business endpoints still need validation, authorization, and persistence.

<a id="m1-2-2"></a>
### Modular Monolith

**Simplest Definition:** A modular monolith keeps one deployment while enforcing internal business-module boundaries.

**How to Explain in an Interview:** I group related behavior and data ownership into modules such as Orders and Billing. Modules communicate through explicit contracts rather than reaching into each other's tables or internal classes. The trade-off is boundary discipline without network overhead, while releases and failure containment still share one host. It is often a useful starting point when domain boundaries are evolving. Separate folders alone are not sufficient; dependency tests, internal visibility, and database access rules need to support the intended separation.

**Real-World Analogy or Example:** Departments share a building but use defined service counters rather than editing each other's records.

**Implementation Details:** Public contract with a hidden implementation:

```csharp
public interface IBillingQueries
{
    Task<bool> IsInvoicePaidAsync(Guid invoiceId, CancellationToken ct);
}
internal sealed record BillingRow(Guid InvoiceId, bool Paid);
```

Use separate assemblies when `internal` should enforce a real compile-time boundary.

<a id="m1-2-3"></a>
### Microservices Architecture

**Simplest Definition:** Microservices split business capabilities into independently deployable services with explicit contracts and ownership.

**How to Explain in an Interview:** I use microservices when independent teams, releases, or scaling justify distribution. Each service owns its behavior and data boundary and communicates through supported contracts. The trade-off is autonomy versus network failures, eventual consistency, observability, and operating overhead. Splitting controllers into separate processes while retaining shared tables and synchronized releases creates a distributed monolith instead. I evaluate whether a modular monolith can meet the requirement before introducing remote boundaries that the team must support around the clock.

**Real-World Analogy or Example:** Independent businesses exchange orders rather than sharing one internal ledger.

**Implementation Details:** A contract does not expose a persistence entity.

```csharp
public sealed record InventoryAvailability(string Sku, int Available);
public sealed record ReserveInventory(Guid OperationId, string Sku, int Quantity);
```

Observed availability is not a reservation; the owner enforces the stock invariant atomically.

<a id="m1-2-4"></a>
### Service-Oriented Architecture (SOA)

**Simplest Definition:** SOA organizes reusable business capabilities as services with explicit interfaces.

**How to Explain in an Interview:** SOA emphasizes interoperable business services, often across a large enterprise. Some implementations use enterprise integration infrastructure, but an ESB or SOAP is not the definition of SOA itself. Microservices share service-orientation ideas while usually emphasizing narrower ownership and independent deployment. The trade-off is reusable enterprise integration versus governance and coupling if every change depends on one central system. I compare actual boundaries, contracts, and release behavior rather than claiming the two labels have a universal size cutoff.

**Real-World Analogy or Example:** Several departments share an address-validation capability through a published interface.

**Implementation Details:**

```csharp
public interface IAddressValidator
{
    Task<bool> IsDeliverableAsync(string postalCode, CancellationToken ct);
}
```

Transport, authentication, and error semantics must be defined if this contract crosses a process boundary.

<a id="m1-2-5"></a>
### Event-Driven Architecture

**Simplest Definition:** Components publish facts and react to them asynchronously through explicit event contracts.

**How to Explain in an Interview:** I use events to decouple producers from downstream work and allow independent consumers. An event records something that happened; a command requests an action from an owner. The trade-off is buffering and autonomy versus duplicates, ordering, lag, and recovery. I use durable publication mechanisms such as an outbox where required and idempotent consumers. A successful broker send does not mean all subscribers completed their business operations, so workflows need status and observability.

**Real-World Analogy or Example:** A recorded sale notifies shipping and billing without waiting for both departments to finish.

**Implementation Details:**

```csharp
public sealed record OrderPlaced(
    Guid EventId, Guid OrderId, long Version, DateTimeOffset OccurredAt);
```

Event identity, aggregate version, and timestamp solve different problems; do not use wall-clock time as the only deduplication key.

<a id="m1-2-6"></a>
### Serverless Architecture

**Simplest Definition:** Serverless delegates much server provisioning and capacity management to a managed execution platform.

**How to Explain in an Interview:** I use serverless hosting for suitable HTTP, event, or scheduled workloads when its limits and economics fit. Servers still exist, and the application still owns state, permissions, timeouts, idempotency, and monitoring. The trade-off is less infrastructure work versus platform constraints and startup behavior. Hosting plans differ, so I check execution, concurrency, networking, and billing rather than assuming every function scales to zero or has identical limits. Long workflows may need durable coordination instead of one long invocation.

**Real-World Analogy or Example:** Hire a delivery service on demand rather than operating every vehicle.

**Implementation Details:** A function-oriented workflow contract keeps durable operation identity.

```json
{
  "trigger": "new order message",
  "operationKey": "orderId plus event version",
  "state": "external durable store",
  "failurePolicy": "bounded retries and explicit recovery"
}
```

This is a design record, not a Functions deployment definition.

<a id="m1-2-7"></a>
### Clean Architecture

**Simplest Definition:** Clean architecture keeps business policy independent of delivery frameworks and infrastructure details.

**How to Explain in an Interview:** Dependencies point toward the business rules and use cases. Infrastructure implements ports declared by the inner application, while the host composes the implementations. It can be used inside either a monolith or a service. The trade-off is replaceable, testable boundaries versus extra abstractions if applied mechanically. I do not interpret it as a fixed folder count or a rule that every trivial operation needs several interfaces; I protect dependencies that matter to the domain and testing.

**Real-World Analogy or Example:** A business procedure describes what must happen without prescribing a particular filing cabinet brand.

**Implementation Details:** An application-owned persistence port:

```csharp
public interface IOrderWriter
{
    Task SaveAsync(Guid id, string status, CancellationToken ct);
}
```

The interface does not import EF Core or HTTP types; an outer adapter supplies persistence.

---

<a id="m1-3"></a>
## 1.3 Core Concepts

**Simplest Definition:** Core concepts help assign responsibilities and control the impact of change.

**How to Explain in an Interview:** I use cohesion, coupling, dependency direction, contracts, and data ownership to judge a design. The goal is not maximizing abstractions but making important changes local and behavior understandable. Patterns and principles provide vocabulary, not automatic solutions. The trade-off is flexibility versus indirection, so I introduce a boundary when it has a concrete responsibility or risk to protect. I verify the result through focused tests, dependency checks, and operational evidence rather than counting classes or interfaces.

**Real-World Analogy or Example:** Clear job roles reduce handoffs without requiring a separate department for every task.

**Implementation Details:** A small use-case contract states intent rather than database mechanics.

```csharp
public interface ICancelOrder
{
    Task ExecuteAsync(Guid orderId, CancellationToken ct);
}
```

An implementation must define authorization, valid transitions, and persistence behavior.

<a id="m1-3-1"></a>
### Coupling and Cohesion

**Simplest Definition:** Coupling measures dependency between parts; cohesion measures how strongly responsibilities within one part belong together.

**How to Explain in an Interview:** I want related behavior together and unrelated changes separated. Loose coupling is not the absence of dependencies; it means dependencies expose stable, meaningful contracts rather than internal details. High cohesion keeps a module focused on a business capability. The trade-off is that excessive splitting can increase coordination and reduce clarity. I examine which files and services change together and how many teams must coordinate a release, not merely whether interfaces or network calls exist.

**Real-World Analogy or Example:** A cohesive shipping team handles packing and dispatch without controlling the payroll database.

**Implementation Details:**

```csharp
public sealed record ShippingRequest(Guid OrderId, string Destination);
public interface IShipping
{
    Task ScheduleAsync(ShippingRequest request, CancellationToken ct);
}
```

Expose needed behavior, not an unrestricted connection to Shipping's tables.

<a id="m1-3-2"></a>
### Separation of Concerns

**Simplest Definition:** Separation of concerns keeps distinct responsibilities from becoming tangled in one implementation.

**How to Explain in an Interview:** I separate transport parsing, business decisions, and persistence so changes in one concern do not unnecessarily rewrite the others. They may still run in one process and use direct calls. The trade-off is clearer testing and maintenance versus pointless layers when responsibilities are already simple. I keep cross-cutting behavior such as error handling consistent, but do not move domain rules into middleware merely because it runs for every request. Boundaries should follow reasons to change, not arbitrary line counts.

**Real-World Analogy or Example:** The cashier records the request while the stock owner decides whether it can be fulfilled.

**Implementation Details:** A DTO and a business rule are separate artifacts.

```csharp
public sealed record OrderInput(int Quantity);
public static bool IsValidQuantity(int quantity) => quantity is > 0 and <= 100;
```

Return an explicit validation error at the HTTP boundary when the rule fails.

<a id="m1-3-3"></a>
### SOLID Principles

**Simplest Definition:** SOLID provides guidance for focused responsibilities and substitutable, appropriately sized abstractions.

**How to Explain in an Interview:** I use single responsibility, open-closed design, substitution, interface segregation, and dependency inversion to reduce harmful change coupling. They do not require one interface per class or inheritance for every variation. The trade-off is extensibility versus unnecessary indirection. For example, a small payment port can let a use case depend on a contract rather than a provider SDK, but every implementation must preserve the contract's success, cancellation, and failure semantics rather than merely share method names.

**Real-World Analogy or Example:** Interchangeable equipment must satisfy the same operating contract, not just fit the socket.

**Implementation Details:**

```csharp
public interface IPaymentAuthorizer
{
    Task<string> AuthorizeAsync(Guid operationId, long amountMinor, CancellationToken ct);
}
```

Document currency, idempotency, and decline behavior so implementations are genuinely substitutable.

<a id="m1-3-4"></a>
### Dependency Injection

**Simplest Definition:** DI supplies an object's collaborators instead of letting it construct them internally.

**How to Explain in an Interview:** I compose dependencies at startup so business code declares what it needs and tests can supply controlled collaborators. Lifetimes matter: a singleton cannot safely capture a request-scoped DbContext, and an injected dependency is not automatically thread-safe. The trade-off is explicit configuration versus hard-coded construction and hidden global state. I prefer constructor injection and avoid service-location calls throughout business logic, because those conceal required dependencies and move missing-registration failures deeper into execution.

**Real-World Analogy or Example:** A chef receives approved equipment rather than building a stove for each meal.

**Implementation Details:** Registration fragment in an ASP.NET Core host:

```csharp
builder.Services.AddSingleton(TimeProvider.System);
```

Inject `TimeProvider` into time-sensitive business services so tests can control the clock without sleeping.

<a id="m1-3-5"></a>
### Design Patterns

**Simplest Definition:** Design patterns name recurring solutions and their consequences, not mandatory code templates.

**How to Explain in an Interview:** I choose a pattern when it solves a specific problem and state what it costs. An adapter isolates an external contract, a strategy supports a real algorithm variation, and an outbox solves a publication boundary with its own operating work. The trade-off is shared vocabulary and proven structure versus overengineering. I explain the original problem first and prefer a simple direct implementation when no variation or boundary justifies additional classes, queues, or databases.

**Real-World Analogy or Example:** A standard bridge joint is useful for a known movement problem, not every connection.

**Implementation Details:** A strategy contract for a genuine pricing variation:

```csharp
public interface IShippingPrice
{
    decimal Calculate(decimal weightKg);
}
```

Validate units and ranges; an interface alone does not establish a correct pricing policy.

<a id="m1-3-6"></a>
### API Design

**Simplest Definition:** API design defines the operations, data shapes, permissions, and failure behavior consumers can rely on.

**How to Explain in an Interview:** I model resources or capabilities clearly, validate inputs, use meaningful status codes, and bound list operations. Compatibility includes errors and semantics, not just field names. The trade-off is a stable consumer contract versus freedom to change implementation. I keep storage details private, require authorization on each operation, and document idempotency for retries. A version prefix alone does not prevent breaking clients, so contract tests and additive evolution matter alongside OpenAPI documentation.

**Real-World Analogy or Example:** A public service form must explain required information, outcomes, and rejection reasons.

**Implementation Details:** A bounded pagination contract keeps continuation state explicit.

```csharp
public sealed record Page<T>(IReadOnlyList<T> Items, string? NextToken);
public sealed record OrderSummary(Guid Id, string Status);
```

Treat tokens as opaque data and recheck authorization on every page request.

<a id="m1-3-7"></a>
### Database Design

**Simplest Definition:** Database design chooses storage structure and constraints that support correct, efficient application operations.

**How to Explain in an Interview:** I begin with invariants, query patterns, transaction scope, growth, and ownership. Then I choose keys, relationships or document boundaries, indexes, and retention. The trade-off is read efficiency, write cost, and flexibility. I do not choose SQL or NoSQL from fashion or assume one eliminates schema work. I validate concurrent writes and representative query plans, and I design backup and migration behavior because data usually outlives the application version that first created it.

**Real-World Analogy or Example:** A filing system must support both fast retrieval and reliable correction of records.

**Implementation Details:** SQL Server uniqueness can enforce an idempotency key at the database boundary.

```sql
CREATE UNIQUE INDEX UX_OrderOperations_Tenant_Operation
ON dbo.OrderOperations(TenantId, OperationId);
```

The table must already exist. Persist the operation record and business effect in one supported transaction; the index alone is not the complete workflow.
