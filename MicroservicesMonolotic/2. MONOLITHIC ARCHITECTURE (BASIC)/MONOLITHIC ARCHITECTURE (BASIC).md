Notes are prepared by Harshal Dhake

<pre>
<a href="#m2">2. MONOLITHIC ARCHITECTURE (BASIC)</a>
│   │
│   ├── <a href="#m2-1">2.1 Monolithic Fundamentals</a>
│   │   ├── <a href="#m2-1-1">What is Monolithic Architecture?</a>
│   │   ├── <a href="#m2-1-2">How Monolithic Applications Work</a>
│   │   ├── <a href="#m2-1-3">Monolithic Application Structure</a>
│   │   ├── <a href="#m2-1-4">Single Deployment Unit</a>
│   │   ├── <a href="#m2-1-5">Shared Database</a>
│   │   ├── <a href="#m2-1-6">Advantages</a>
│   │   ├── <a href="#m2-1-7">Disadvantages</a>
│   │   └── <a href="#m2-1-8">When to Use Monolithic Architecture</a>
│   │
│   ├── <a href="#m2-2">2.2 Monolithic Architecture Types</a>
│   │   ├── <a href="#m2-2-1">Traditional Monolith</a>
│   │   ├── <a href="#m2-2-2">Layered Monolith</a>
│   │   ├── <a href="#m2-2-3">Modular Monolith</a>
│   │   └── <a href="#m2-2-4">Clean Architecture Monolith</a>
│   │
│   ├── <a href="#m2-3">2.3 Layered Architecture</a>
│   │   ├── <a href="#m2-3-1">Presentation Layer</a>
│   │   ├── <a href="#m2-3-2">Business Logic Layer</a>
│   │   ├── <a href="#m2-3-3">Data Access Layer</a>
│   │   ├── <a href="#m2-3-4">Database Layer</a>
│   │   ├── <a href="#m2-3-5">DTOs</a>
│   │   ├── <a href="#m2-3-6">Models and Entities</a>
│   │   └── <a href="#m2-3-7">Dependency Flow</a>
│   │
│   └── <a href="#m2-4">2.4 Monolithic Application in .NET</a>
│       ├── <a href="#m2-4-1">ASP.NET Core Web API</a>
│       ├── <a href="#m2-4-2">Controllers</a>
│       ├── <a href="#m2-4-3">Services</a>
│       ├── <a href="#m2-4-4">Repositories</a>
│       ├── <a href="#m2-4-5">Entity Framework Core</a>
│       ├── <a href="#m2-4-6">SQL Server</a>
│       ├── <a href="#m2-4-7">Dependency Injection</a>
│       └── <a href="#m2-4-8">CRUD Operations</a>
│
</pre>

> **Scope:** Independent .NET 10/ASP.NET Core examples. EF examples require matching `Microsoft.EntityFrameworkCore.SqlServer` packages and an existing authorized SQL Server sandbox. No commands, migrations, or snippets were executed. Host fragments share `builder`/`app`; data snippets run in a request with an injected scoped `ShopDb db` and `CancellationToken ct`. Production endpoints also require authentication, authorization, tenant scope where applicable, and standard exception handling.

<a id="m2"></a>
# 2. MONOLITHIC ARCHITECTURE (BASIC)

**Simplest Definition:** A monolith packages the application's capabilities into one coordinated deployment.

**How to Explain in an Interview:** I use a monolith when local calls and one release boundary make the application simpler to build and operate. It can contain several projects, modules, and background components and can run multiple replicas. The trade-off is that releases, resource contention, and some failures share a boundary. Good modularity and database design still matter. A single deployment is not inherently unmaintainable, just as many deployed services are not inherently independent.

**Real-World Analogy or Example:** A single office contains several departments under one operating schedule.

**Implementation Details:** Shared EF model; put these types in separate source files.

```csharp
using Microsoft.EntityFrameworkCore;

public sealed class Order
{
    public Guid Id { get; set; }
    public string ProductCode { get; set; } = "";
    public int Quantity { get; set; }
    public string Status { get; set; } = "open";
    public byte[] Version { get; set; } = [];
}

public sealed class ShopDb(DbContextOptions<ShopDb> options) : DbContext(options)
{
    public DbSet<Order> Orders => Set<Order>();
    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Order>().HasKey(o => o.Id);
        model.Entity<Order>().Property(o => o.ProductCode).HasMaxLength(64);
        model.Entity<Order>().Property(o => o.Version).IsRowVersion();
    }
}
```

```mermaid
flowchart LR
    U[Client] --> H[One application deployment]
    subgraph H[Application]
        P[HTTP presentation] --> B[Business operations]
        B --> D[Persistence adapter]
    end
    D --> S[(SQL database)]
```

---

<a id="m2-1"></a>
## 2.1 Monolithic Fundamentals

**Simplest Definition:** Monolithic fundamentals explain the behavior and consequences of one application deployment boundary.

**How to Explain in an Interview:** I distinguish deployment topology from internal quality. One host can contain clear modules or tightly tangled code; both are monoliths operationally. Local calls and database transactions can simplify workflows, while shared releases and compute can create contention. The trade-off depends on the team and workload. I evaluate change lead time, release risk, transaction needs, and actual bottlenecks before assuming a different topology is necessary, and I keep operational testing part of the design.

**Real-World Analogy or Example:** One building can have either organized departments or a chaotic open storeroom.

**Implementation Details:** Deployment inventory records a real unit rather than counting source projects.

```json
{
  "artifact": "Shop.Api",
  "contains": ["Orders", "Catalog", "Billing"],
  "deploymentUnits": 1,
  "replicasMayExceedOne": true
}
```

<a id="m2-1-1"></a>
### What is Monolithic Architecture?

**Simplest Definition:** It is an architecture where the application's main functionality is released together.

**How to Explain in an Interview:** A monolithic application has a single coordinated deployment unit, not necessarily a single process forever or one source-code project. Its features normally communicate locally and share a release lifecycle. The trade-off is straightforward development and debugging versus less independent deployment and scaling. I can improve it through modules, tests, and clear ownership without immediately introducing a network. Whether it fits depends on business boundaries and operating needs, not whether the application has reached an arbitrary line count.

**Real-World Analogy or Example:** Several departments relocate together when the office changes buildings.

**Implementation Details:** One publish output can include multiple referenced assemblies.

```powershell
dotnet publish .\Shop.Api\Shop.Api.csproj --configuration Release --output .\publish
if ($LASTEXITCODE -ne 0) { throw 'Application publish failed.' }
```

This illustrative command is not run and assumes the named project exists.

<a id="m2-1-2"></a>
### How Monolithic Applications Work

**Simplest Definition:** Requests enter one application and invoke its internal capabilities through local code paths.

**How to Explain in an Interview:** A request typically passes through middleware, an endpoint, business logic, and persistence before returning a response. These calls may share one request scope and database transaction, but local execution does not automatically make every action atomic. External payments or emails remain remote effects. The trade-off is fewer network boundaries inside the application versus shared runtime resources. I trace the actual operation and transaction boundary rather than assuming that everything inside one repository or controller commits together.

**Real-World Analogy or Example:** Reception passes a form to colleagues in the same office, with external suppliers still contacted separately.

**Implementation Details:** Bounded read within an injected request scope:

```csharp
var rows = await db.Orders.AsNoTracking()
    .OrderBy(o => o.Id).Take(20)
    .Select(o => new { o.Id, o.Status }).ToListAsync(ct);
```

Use explicit tenant filtering in a multitenant application.

<a id="m2-1-3"></a>
### Monolithic Application Structure

**Simplest Definition:** Structure groups source code by responsibility or business feature inside the shared deployment.

**How to Explain in an Interview:** I prefer a structure that makes related changes easy to locate and dependencies easy to enforce. Feature-based modules and internal layers can coexist. Folder names do not enforce architectural rules by themselves, so I use visibility, project references, and tests where appropriate. The trade-off is discoverability versus unnecessary project fragmentation. I avoid both one giant controller and a separate assembly for every trivial class, and I keep the intended public module surface deliberately small.

**Real-World Analogy or Example:** Clear filing sections help staff without requiring a separate building for each document type.

**Implementation Details:** A source layout, not a deployment script:

```text
Shop.Api
  Orders: endpoints, use cases, persistence
  Catalog: endpoints, queries, persistence
  Billing: contracts, use cases, persistence
  Hosting: composition and cross-cutting middleware
```

Define allowed references alongside the layout.

<a id="m2-1-4"></a>
### Single Deployment Unit

**Simplest Definition:** One deployment unit means the application's included capabilities are packaged and promoted together.

**How to Explain in an Interview:** A single artifact simplifies provenance, rollback of code, and compatibility within a release. It can still be deployed to many instances for availability or capacity. The trade-off is that an isolated feature change may require testing and deploying the whole unit. Database changes deserve separate compatibility planning because redeploying an older artifact does not undo data mutations. I build once and promote the same version rather than rebuilding slightly different binaries for each environment.

**Real-World Analogy or Example:** One sealed product batch moves through staging and production checkpoints.

**Implementation Details:** A release manifest identifies content independently of replica count.

```json
{
  "application": "Shop.Api",
  "artifactVersion": "2026.12.08.1",
  "sourceRevision": "<reviewed-commit-id>",
  "databaseCompatibility": "expand-before-contract"
}
```

<a id="m2-1-5"></a>
### Shared Database

**Simplest Definition:** Multiple application capabilities use one database, potentially sharing tables or transaction infrastructure.

**How to Explain in an Interview:** A shared database can simplify local joins, constraints, and transactions in a monolith. It does not require every module to write every table. The trade-off is convenient coordination versus schema coupling and a shared operational dependency. I define table ownership and review cross-module access, especially if future extraction is plausible. Sharing a server is also different from sharing unrestricted data access; logical schemas and credentials can improve discipline even before a separate database is justified.

**Real-World Analogy or Example:** Departments share an archive building but own different filing cabinets.

**Implementation Details:** SQL Server schema ownership can be expressed explicitly.

```sql
CREATE SCHEMA Orders;
CREATE SCHEMA Billing;
```

These are illustrative schema changes, not executed. Schemas organize access; permissions and module contracts must enforce the intended boundary.

<a id="m2-1-6"></a>
### Advantages

**Simplest Definition:** Monoliths often reduce deployment, communication, and transaction-coordination overhead.

**How to Explain in an Interview:** For one team and a coherent product, a monolith can provide fast local development, simple tracing, and fewer network failure modes. A supported relational transaction can protect changes within its database boundary. The trade-off is that these benefits diminish if modules become tangled or releases become too risky. I describe advantages in context rather than claiming a monolith is always cheaper or faster. Good tests, observability, and deployment automation are still needed as the system grows.

**Real-World Analogy or Example:** Colleagues in one office can coordinate a form more easily than independent remote organizations.

**Implementation Details:** EF normally makes one relational SaveChanges call transactional.

```csharp
db.Orders.Add(new Order
{
    Id = Guid.NewGuid(), ProductCode = "pen", Quantity = 2
});
await db.SaveChangesAsync(ct);
```

The SQL transaction does not include unrelated HTTP calls or emails.

<a id="m2-1-7"></a>
### Disadvantages

**Simplest Definition:** Shared release, runtime, and data boundaries can make unrelated capabilities affect each other.

**How to Explain in an Interview:** One expensive job can consume resources needed by user requests, and one release may include changes from several teams. Tight schema and code coupling can increase regression risk. The trade-off is that distributing the application also introduces costs, so I measure the real problem before extracting services. I first consider query optimization, bounded background work, module boundaries, and better release practices. A large codebase is a warning to investigate, not proof that microservices are the correct fix.

**Real-World Analogy or Example:** A noisy department can disrupt neighbors, but moving everyone to separate offices adds travel and administration.

**Implementation Details:** A risk record connects the symptom to evidence.

```json
{
  "symptom": "nightly export raises request p95",
  "measure": ["CPU", "database waits", "thread pool", "connection pool"],
  "candidateFix": "bound export work before considering service extraction"
}
```

<a id="m2-1-8"></a>
### When to Use Monolithic Architecture

**Simplest Definition:** Use a monolith when one deployment and local coordination fit the workload and team.

**How to Explain in an Interview:** I favor a modular monolith for a small team, evolving domain, and workflows benefiting from local transactions. It reduces operational overhead while boundaries become clearer. The trade-off is shared releases and capacity, which may eventually justify selective extraction. I define triggers such as independently growing teams or measured scaling bottlenecks instead of planning a rewrite from day one. The architecture should solve current requirements and preserve affordable options, not anticipate every hypothetical future organization.

**Real-World Analogy or Example:** Begin in one well-organized office until independent locations provide a measurable benefit.

**Implementation Details:**

```json
{
  "choose": "modular monolith",
  "fits": ["one team", "uncertain domain boundaries", "local transaction needs"],
  "revisit": ["independent releases blocked", "isolated workload scales differently"]
}
```

---

<a id="m2-2"></a>
## 2.2 Monolithic Architecture Types

**Simplest Definition:** Monolith variants differ in internal organization while retaining a shared deployment boundary.

**How to Explain in an Interview:** Traditional, layered, modular, and clean-architecture monoliths are overlapping descriptions rather than mutually exclusive products. A modular application can use layers inside each module and inward-pointing dependencies. The trade-off is how much structure is useful for the domain and team. I assess enforceable dependencies and change impact rather than judging by folder labels. None of these variants automatically provides process isolation, independent scaling, or a separate release pipeline for every capability.

**Real-World Analogy or Example:** One building can be organized by floors, departments, or both.

**Implementation Details:** State separate dimensions instead of forcing one label.

```json
{
  "deployment": "monolith",
  "grouping": "business modules",
  "withinModule": "HTTP / application / persistence",
  "dependencyRule": "business policy does not import provider SDKs"
}
```

<a id="m2-2-1"></a>
### Traditional Monolith

**Simplest Definition:** A traditional monolith commonly groups a complete application in one codebase and deployment, with varying internal discipline.

**How to Explain in an Interview:** The word traditional does not prove that the system is bad. It may have stable workflows, useful tests, and a manageable deployment process. Problems arise when responsibilities and data access become implicit and changes spread unpredictably. The trade-off is simple integration versus the risk of accumulated coupling. I map actual dependencies and business flows before modernization and prefer incremental cleanup over replacing a working system solely because its architecture label sounds old.

**Real-World Analogy or Example:** An older office may function well even if its layout needs clearer signs.

**Implementation Details:** Identify one mixed responsibility as a concrete refactoring seam.

```text
Before: OrdersController validates + calculates + issues SQL + sends email
After:  endpoint -> PlaceOrder use case -> owned persistence / durable notification
```

Do not introduce a broker unless the notification reliability requirement needs one.

<a id="m2-2-2"></a>
### Layered Monolith

**Simplest Definition:** A layered monolith groups code by responsibilities such as presentation, business logic, and persistence.

**How to Explain in an Interview:** Layers provide a familiar way to separate HTTP handling from business decisions and database details. They still deploy together, and calls between them are normally local. The trade-off is clarity versus change scattering if every feature requires edits across many generic folders. I enforce intended dependency direction and avoid bypassing business rules through direct controller database updates. Feature modules can contain their own layers when that makes related behavior easier to maintain.

**Real-World Analogy or Example:** Reception, processing, and archives have distinct roles within one office.

**Implementation Details:**

```csharp
public interface IPlaceOrder
{
    Task<Guid> ExecuteAsync(string productCode, int quantity, CancellationToken ct);
}
```

The endpoint depends on this use case; its implementation coordinates validation and persistence.

<a id="m2-2-3"></a>
### Modular Monolith

**Simplest Definition:** A modular monolith groups cohesive business capabilities behind explicit internal contracts.

**How to Explain in an Interview:** I define modules around business language and ownership, such as Catalog and Orders, and make their internal types inaccessible where practical. The trade-off is discipline and contract maintenance without the network cost of services. One deployment still means shared runtime failures and release coordination. I avoid pretending that separate projects guarantee data isolation; table ownership and dependency tests must match. This style can support later extraction, but it does not require a promise that every module eventually becomes a service.

**Real-World Analogy or Example:** Departments use agreed handoffs while sharing one reception and building.

**Implementation Details:**

```csharp
namespace Catalog.Contracts;
public sealed record ProductPrice(string Code, long AmountMinor, string Currency);
```

Orders consumes this contract, not Catalog's EF entity or DbContext.

<a id="m2-2-4"></a>
### Clean Architecture Monolith

**Simplest Definition:** This monolith keeps business dependencies inward while composing infrastructure at the host boundary.

**How to Explain in an Interview:** Domain rules and use cases do not depend directly on web frameworks or database providers. Outer adapters implement the ports they need, and the executable host wires everything together. The trade-off is testable policy and controlled dependencies versus extra indirection if applied to trivial CRUD without purpose. It remains a monolith because deployment is still coordinated. I focus on protecting important decisions and invariants, not satisfying a prescribed count of projects or duplicating every object across layers.

**Real-World Analogy or Example:** The procedure remains independent of the filing cabinet and front-desk software.

**Implementation Details:** A use-case-owned persistence port:

```csharp
public interface IOrderStore
{
    Task AddAsync(Guid id, string productCode, int quantity, CancellationToken ct);
}
```

The infrastructure implementation can use EF Core without leaking it into the contract.

---

<a id="m2-3"></a>
## 2.3 Layered Architecture

**Simplest Definition:** Layers separate types of responsibility and define allowed code dependencies.

**How to Explain in an Interview:** I assign HTTP translation, use-case coordination, domain rules, and persistence to clear locations. Layers are logical and need not be separate deployments. The trade-off is understandable flow versus ceremony and unnecessary mappings. I prevent lower-level concerns from dictating business contracts and avoid a service layer that merely forwards every call without adding a meaningful boundary. Tests should verify real decisions and data behavior, not just that one pass-through method calls another.

**Real-World Analogy or Example:** A form moves through clear roles without requiring a courier between desks.

**Implementation Details:**

```text
HTTP DTO -> validated use case -> domain transition -> persistence adapter
HTTP result <- outcome mapping <- committed result
```

An exception boundary reports unexpected failures consistently.

<a id="m2-3-1"></a>
### Presentation Layer

**Simplest Definition:** The presentation layer translates external requests into application operations and results back into transport responses.

**How to Explain in an Interview:** Controllers or minimal endpoints parse inputs, enforce endpoint access policies, invoke use cases, and map outcomes to HTTP. They should not become the only home for business rules because other callers may invoke the same operation. The trade-off is a thin reusable boundary versus overabstracting simple transport handling. I return explicit validation and not-found responses and keep database entities or raw exceptions out of the public contract unless that exposure is an intentional stable design.

**Real-World Analogy or Example:** Reception translates a customer's form into a staff request.

**Implementation Details:** A request shape is separate from the entity.

```csharp
public sealed record PlaceOrderRequest(string ProductCode, int Quantity);
public sealed record PlaceOrderResponse(Guid Id, string Status);
```

Input validation does not replace authorization or price/stock validation.

<a id="m2-3-2"></a>
### Business Logic Layer

**Simplest Definition:** Business logic implements the rules and workflows that determine valid application behavior.

**How to Explain in an Interview:** I put decisions such as quantity bounds, permitted status transitions, and discount eligibility near the model or use case that owns them. These rules should be testable without an HTTP server. The trade-off is reuse and consistency versus creating a giant generic service containing unrelated workflows. I separate pure decisions from I/O where useful and preserve database constraints for race-sensitive invariants. A client-side validation check alone cannot protect a business rule under concurrent or malicious requests.

**Real-World Analogy or Example:** The stock department decides what can be sold, regardless of which desk accepted the request.

**Implementation Details:**

```csharp
public static void ValidateQuantity(int quantity)
{
    if (quantity is <= 0 or > 100)
        throw new ArgumentOutOfRangeException(nameof(quantity));
}
```

The HTTP boundary maps this known validation outcome explicitly rather than exposing a stack trace.

<a id="m2-3-3"></a>
### Data Access Layer

**Simplest Definition:** Data access translates application persistence needs into database operations.

**How to Explain in an Interview:** I keep query shape, mappings, and database-specific concurrency in a persistence adapter or focused query service. It must preserve cancellation, tenant scope, and expected result semantics. The trade-off is a useful boundary versus a generic repository that hides important database behavior. I inspect generated SQL and avoid loading all records before filtering. The layer should not silently convert connection failures into empty lists, because callers need to distinguish unavailable data from an actual empty result.

**Real-World Analogy or Example:** An archivist knows the catalog and retrieval process without deciding the customer's business eligibility.

**Implementation Details:**

```csharp
var order = await db.Orders.AsNoTracking()
    .Where(o => o.Id == orderId)
    .Select(o => new { o.Id, o.Status }).SingleOrDefaultAsync(ct);
```

`orderId` is a validated Guid supplied by the use case.

<a id="m2-3-4"></a>
### Database Layer

**Simplest Definition:** The database stores state and enforces supported constraints and transaction semantics.

**How to Explain in an Interview:** I use keys, uniqueness, checks, and transactions to protect important invariants under concurrency. Application validation improves feedback but cannot replace every database constraint because requests can race or arrive from another writer. The trade-off is strong data guarantees versus schema and migration responsibilities. I also design indexes, recovery, and access permissions. A database is not merely a passive container behind an ORM; its actual semantics determine whether the application's persistence promises are true.

**Real-World Analogy or Example:** The archive's registration rules reject duplicate ledger numbers even if a clerk makes a mistake.

**Implementation Details:** SQL Server constraint for a preexisting table:

```sql
ALTER TABLE dbo.Orders
ADD CONSTRAINT CK_Orders_Quantity CHECK (Quantity BETWEEN 1 AND 100);
```

Review existing invalid rows before applying a migration; no schema change is executed here.

<a id="m2-3-5"></a>
### DTOs

**Simplest Definition:** DTOs define data crossing a boundary without exposing every internal field.

**How to Explain in an Interview:** I use separate input and output contracts so callers cannot set server-owned IDs, tenant values, or persistence versions accidentally. DTOs can evolve differently from stored entities and support clear validation. The trade-off is mapping code versus tighter API control and compatibility. I avoid creating several identical DTO layers without a real boundary, but I also avoid accepting an ORM entity directly from an untrusted request and attaching it for unrestricted updates.

**Real-World Analogy or Example:** A customer form contains only boxes the customer is allowed to fill.

**Implementation Details:**

```csharp
public sealed record ChangeQuantityInput(int Quantity);
public sealed record OrderListItem(Guid Id, string ProductCode, string Status);
```

Map only permitted fields; never trust a request to choose its own ownership scope.

<a id="m2-3-6"></a>
### Models and Entities

**Simplest Definition:** An entity has identity over time; a model is a broader representation used for a particular purpose.

**How to Explain in an Interview:** An Order entity represents one continuing order even as status changes. A request model or list model represents a boundary's needs and may not have entity behavior. Persistence and domain models can coincide in simple cases, but they are not automatically identical. The trade-off is simplicity versus keeping business invariants independent of storage concerns. I use stable identity, valid state transitions, and explicit mappings where necessary rather than assuming every class with properties is a domain entity.

**Real-World Analogy or Example:** A person's identity persists while different forms show different subsets of their information.

**Implementation Details:** A small domain object protects a transition.

```csharp
public sealed class OrderState
{
    public bool IsClosed { get; private set; }
    public void Close() => IsClosed = true;
}
```

This idempotent transition is a teaching fragment; payment and authorization rules belong in the real workflow.

<a id="m2-3-7"></a>
### Dependency Flow

**Simplest Definition:** Dependency flow specifies which components may refer to which other components at compile time.

**How to Explain in an Interview:** Runtime calls and source dependencies are related but not identical. A use case can call a persistence port while the infrastructure assembly depends inward to implement that port. The trade-off is controlled change and testability versus abstractions that need maintenance. I enforce meaningful rules with project references and tests rather than relying only on diagrams. Circular references and direct access to another module's internal database types are signals that the intended boundaries are not actually holding.

**Real-World Analogy or Example:** A business specifies a service contract; an equipment supplier implements it without owning the business procedure.

**Implementation Details:**

```json
{
  "ApplicationReferences": ["Domain"],
  "InfrastructureReferences": ["Application", "Domain"],
  "HostReferences": ["Application", "Infrastructure"],
  "DomainReferencesInfrastructure": false
}
```

This is an allowed-reference record, not a project file.

---

<a id="m2-4"></a>
## 2.4 Monolithic Application in .NET

**Simplest Definition:** ASP.NET Core can host a complete layered or modular application with shared DI and persistence infrastructure.

**How to Explain in an Interview:** I compose the application at startup, register a scoped DbContext and business services, configure authentication and error handling, and expose contracts through controllers or minimal APIs. The trade-off is convenient shared infrastructure versus lifecycle and coupling mistakes. I keep migrations controlled and use asynchronous bounded queries. A tutorial host is not production-ready merely because it returns JSON; authorization, concurrency, diagnostics, and recovery need to match the real application's requirements.

**Real-World Analogy or Example:** One office system coordinates reception, caseworkers, and the archive with explicit roles.

**Implementation Details:** Startup fragment using the root types:

```csharp
string sql = builder.Configuration.GetConnectionString("Shop")
    ?? throw new InvalidOperationException("ConnectionStrings:Shop is required.");
builder.Services.AddDbContext<ShopDb>(options => options.UseSqlServer(sql));
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
```

Supply a protected connection setting; do not commit database passwords.

<a id="m2-4-1"></a>
### ASP.NET Core Web API

**Simplest Definition:** ASP.NET Core Web API hosts HTTP endpoints, middleware, DI, and response formatting.

**How to Explain in an Interview:** I use ASP.NET Core as the delivery host rather than the definition of the domain. Middleware handles concerns such as exception reporting and authentication, while endpoints invoke application behavior. The trade-off is a rich framework versus configuration and ordering responsibility. I choose a supported runtime and dependency versions, enable meaningful logs, and test the actual request path. Exposing an endpoint does not automatically configure authorization, validate every business invariant, or make its database available.

**Real-World Analogy or Example:** A reception system routes requests but does not decide every departmental rule.

**Implementation Details:** Host fragment after the registrations above:

```csharp
var app = builder.Build();
app.UseExceptionHandler();
app.MapControllers();
app.Run();
```

Configure authentication and authorization before mapping protected business operations in a real host.

<a id="m2-4-2"></a>
### Controllers

**Simplest Definition:** Controllers group HTTP actions and translate application outcomes into responses.

**How to Explain in an Interview:** I keep actions focused on transport and delegate business workflows when those need a separate boundary. ApiController helps with binding and validation behavior, but it does not infer domain authorization. The trade-off is familiar conventions and grouping versus controllers that grow into untestable business-and-database bundles. I use explicit routes, cancellation, and result types and avoid returning tracked entities with internal fields. Minimal APIs are an alternative delivery style, not a different overall architecture.

**Real-World Analogy or Example:** A service counter translates a request and presents the result in the agreed format.

**Implementation Details:** Independent bounded read controller using root types:

```csharp
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("orders")]
public sealed class OrdersController(ShopDb db) : ControllerBase
{
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken ct)
    {
        var row = await db.Orders.AsNoTracking()
            .Where(o => o.Id == id)
            .Select(o => new { o.Id, o.Status }).SingleOrDefaultAsync(ct);
        return row is null ? NotFound() : Ok(row);
    }
}
```

Add the application's access policy; this example demonstrates transport and query shape only.

<a id="m2-4-3"></a>
### Services

**Simplest Definition:** Application services coordinate a use case and its required collaborators.

**How to Explain in an Interview:** I use a service to express a workflow such as placing an order, not as a container for every unrelated method. It validates application rules, invokes domain behavior, and coordinates persistence or external work. The trade-off is reuse and testability versus a pass-through layer that adds no meaningful boundary. I make side effects and transaction ownership clear and propagate cancellation. A service method containing several database saves and an email call is not automatically one atomic operation.

**Real-World Analogy or Example:** A caseworker coordinates the steps of one business request.

**Implementation Details:** Focused service contract:

```csharp
public interface IPlaceOrderService
{
    Task<Guid> PlaceAsync(string productCode, int quantity, CancellationToken ct);
}
```

Define duplicate-request and transaction behavior before implementing external side effects.

<a id="m2-4-4"></a>
### Repositories

**Simplest Definition:** Repositories expose application-specific persistence operations through a focused contract.

**How to Explain in an Interview:** I introduce a repository when it clarifies aggregate access or provides a useful testing boundary. EF Core already offers unit-of-work and collection-like behavior, so I avoid wrapping every method mechanically. The trade-off is decoupling versus hiding important query, transaction, or concurrency semantics. I keep cancellation and expected not-found behavior explicit and do not expose an unrestricted IQueryable across every layer. Errors must not become empty success responses simply because a repository wants a convenient return type.

**Real-World Analogy or Example:** A specialist archivist offers meaningful case lookups rather than handing everyone the archive keys.

**Implementation Details:**

```csharp
public interface IOrderLookup
{
    Task<OrderListItem?> FindAsync(Guid id, CancellationToken ct);
}
```

Only a genuine absent row should produce null.

<a id="m2-4-5"></a>
### Entity Framework Core

**Simplest Definition:** EF Core maps .NET models to database operations through a scoped context.

**How to Explain in an Interview:** I use DbContext for a bounded unit of work, asynchronous LINQ for translated queries, and migrations for reviewed schema evolution. It is not thread-safe and should not be shared across parallel requests. The trade-off is productive mapping and change tracking versus needing to inspect SQL and database behavior. I project list results, avoid unnecessary tracking, and recognize concurrency exceptions. An in-memory test provider does not prove SQL Server constraints, query plans, or transaction semantics.

**Real-World Analogy or Example:** A translator helps staff use the archive, but the archive's rules still apply.

**Implementation Details:**

```csharp
var query = db.Orders.AsNoTracking().Where(o => o.Status == "open");
Console.WriteLine(query.ToQueryString());
```

Generated SQL can contain sensitive values; review logging before enabling it in production.

<a id="m2-4-6"></a>
### SQL Server

**Simplest Definition:** SQL Server is a relational engine providing schemas, indexes, constraints, and transactions.

**How to Explain in an Interview:** I use SQL Server when relational integrity and the workload's queries fit its model. I still design keys and indexes, parameterize inputs, and monitor waits and execution plans. The trade-off is strong relational capabilities versus schema and operational responsibilities. ORM usage does not remove locking or query-cost concerns. I use appropriate encrypted connectivity and least-privilege application access, and I rehearse backups and restore because replication or a healthy server today does not protect against every logical data mistake.

**Real-World Analogy or Example:** A regulated ledger supports structured relationships but still needs indexing and recovery procedures.

**Implementation Details:** A status-and-ID index is a candidate for the chapter's bounded list query.

```sql
CREATE INDEX IX_Orders_Status_Id
ON dbo.Orders(Status, Id)
INCLUDE (ProductCode, Quantity);
```

Measure the actual plan and write cost before adding an index to production.

<a id="m2-4-7"></a>
### Dependency Injection

**Simplest Definition:** DI composes the monolith's components and manages their configured lifetimes.

**How to Explain in an Interview:** I register DbContext as scoped and avoid capturing it in a singleton or processing concurrent operations on one context. Long-lived infrastructure such as HttpClient handlers has different reuse rules. The trade-off is explicit lifecycle configuration versus hidden construction and disposal bugs. I inject required dependencies through constructors and let the host dispose services it owns. A hosted background worker creates its own scope for each bounded job rather than borrowing a context from a finished HTTP request.

**Real-World Analogy or Example:** Shared office equipment and a caseworker's current folder have different lifetimes.

**Implementation Details:** A background worker can obtain a fresh scoped unit of work.

```csharp
using var scope = scopeFactory.CreateScope();
var scopedDb = scope.ServiceProvider.GetRequiredService<ShopDb>();
int count = await scopedDb.Orders.CountAsync(ct);
```

`scopeFactory` is an injected `IServiceScopeFactory`; do not share `scopedDb` after disposal.

<a id="m2-4-8"></a>
### CRUD Operations

**Simplest Definition:** CRUD creates, reads, changes, and deletes records with explicit validation and concurrency behavior.

**How to Explain in an Interview:** I choose request DTOs, verify access, and apply only permitted changes to a tracked entity. Reads can project without tracking, while updates need an expected version if stale edits must be rejected. The trade-off is a clear client contract versus extra conflict handling. I inspect affected outcomes and map missing rows or DbUpdateConcurrencyException deliberately. CRUD is not the whole domain: cancellation, payment, and stock reservation may need business-specific commands rather than unrestricted setters on every property.

**Real-World Analogy or Example:** Editing a case file requires both permission and the revision the user actually reviewed.

**Implementation Details:** Conditional update inside an application operation:

```csharp
var order = await db.Orders.SingleOrDefaultAsync(o => o.Id == orderId, ct)
    ?? throw new KeyNotFoundException("Order not found.");
if (quantity is <= 0 or > 100)
    throw new ArgumentOutOfRangeException(nameof(quantity));
db.Entry(order).Property(o => o.Version).OriginalValue = expectedVersion;
order.Quantity = quantity;
await db.SaveChangesAsync(ct);
```

`expectedVersion` is the client's validated nonempty rowversion bytes. Map a concurrency exception to an explicit conflict/precondition result, not a successful update.
