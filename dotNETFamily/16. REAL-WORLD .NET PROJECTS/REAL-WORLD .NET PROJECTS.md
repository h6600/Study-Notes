Notes are prepared by Harshal Dhake

<pre>
<a href="#projects-root">16. REAL-WORLD .NET PROJECTS</a>
    │
    ├── <a href="#projects-beginner">Beginner</a>
    │   ├── <a href="#projects-calculator">Calculator Console App</a>
    │   ├── <a href="#projects-students">Student Management System</a>
    │   ├── <a href="#projects-employees">Employee Management System</a>
    │   └── <a href="#projects-banking">Banking Application</a>
    │
    ├── <a href="#projects-intermediate">Intermediate</a>
    │   ├── <a href="#projects-crud">ASP.NET Core CRUD API</a>
    │   ├── <a href="#projects-auth">Authentication Web API</a>
    │   ├── <a href="#projects-inventory">Inventory Management System</a>
    │   ├── <a href="#projects-angular">Angular + .NET Application</a>
    │   └── <a href="#projects-ef">SQL Server + EF Core Application</a>
    │
    └── <a href="#projects-advanced">Advanced</a>
        ├── <a href="#projects-ecommerce">E-commerce Application</a>
        ├── <a href="#projects-invoices">Supplier Invoice Management Portal</a>
        ├── <a href="#projects-microservices">Microservices with .NET</a>
        ├── <a href="#projects-servicebus">Azure Service Bus Integration</a>
        ├── <a href="#projects-cosmos">Cosmos DB + ASP.NET Core</a>
        ├── <a href="#projects-docker">Dockerized .NET Application</a>
        └── <a href="#projects-cloudnative">Azure Cloud-Native Application</a>
</pre>

<a id="projects-root"></a>
# 16. REAL-WORLD .NET PROJECTS

**Simplest Definition:** These project studies connect .NET techniques to concrete business workflows, invariants, and operational decisions.

**How to Explain in an Interview:** I present a project through the problem, users, data ownership, and most important failure cases before listing technologies. Then I explain one meaningful design decision, its alternatives, and evidence that the implementation behaves correctly. A small project with strong validation and concurrency reasoning is more credible than a long feature list without depth. I distinguish what was actually built and measured from proposed improvements. For these study sketches, I describe intended behavior and tests rather than claiming production scale, deployed infrastructure, or benchmark results.

**Real-World Analogy or Example:** A portfolio walkthrough follows one invoice from upload through approval and payment, explaining authorization and duplicate handling at each boundary.

**Implementation Details:** Independent educational sketches only, not generated applications. Assume .NET 8/C# 12/ASP.NET Core 8 and EF Core 8 with SQL Server unless noted; this historical baseline needs a supported patched replacement for new production work. Azure resources, Docker engines, and pipelines are not created or run. Named entities/services are local illustrative contracts.

| Level | Main learning goal | Evidence to discuss |
|---|---|---|
| Beginner | Correct state and input handling | Boundary and invariant tests |
| Intermediate | HTTP, identity, persistence | Real-provider and authorization tests |
| Advanced | Distributed failure and operations | Idempotency, recovery, observability |

```csharp
public record UseCaseResult(bool Succeeded, string? ErrorCode);
```

Define domain outcomes explicitly; do not convert every failure into an HTTP 200 response.

<a id="projects-beginner"></a>
## Beginner

**Simplest Definition:** Beginner projects emphasize language fundamentals, input handling, and small, explicit business rules.

**How to Explain in an Interview:** I keep the architecture intentionally small so the important rules remain easy to see. A console or simple in-memory system can still demonstrate good validation, meaningful types, and tests. I separate user interaction from calculations so malformed input does not contaminate domain logic. The trade-off is limited persistence and concurrency support, which I state honestly instead of implying production readiness. Once behavior is correct, I can add file storage or a database without rewriting the central rules around a particular interface.

**Real-World Analogy or Example:** A student-registration console rejects duplicate IDs and invalid scores before any persistence is introduced.

**Implementation Details:** Keep parsing outside the operation.

```csharp
static bool TryQuantity(string? text, out int quantity) =>
    int.TryParse(text, out quantity) && quantity > 0;
```

Do not silently replace invalid input with zero. These studies progress from local correctness to persistence rather than starting with unnecessary frameworks.

<a id="projects-calculator"></a>
### Calculator Console App

**Simplest Definition:** A calculator console app parses user input and performs a small, well-defined set of numeric operations.

**How to Explain in an Interview:** I use this project to demonstrate separation between input parsing and arithmetic rules. The console handles interaction, while a pure operation function can be tested without simulating keyboard input. I choose decimal when the intended examples are ordinary financial-style decimals and explicitly handle division by zero and unsupported operators. The trade-off is a limited expression language: a four-operation calculator is not a full parser. I would add tokenization and precedence deliberately rather than evaluating arbitrary user input as code.

**Real-World Analogy or Example:** A small expense helper divides a restaurant bill and reports invalid amounts instead of crashing on a mistyped entry.

**Implementation Details:** A switch expression keeps the supported operator set explicit.

```csharp
using System.Globalization;
static decimal Evaluate(decimal left, char op, decimal right) => op switch
{
    '+' => checked(left + right),
    '-' => checked(left - right),
    '*' => checked(left * right),
    '/' when right != 0 => left / right,
    '/' => throw new DivideByZeroException("Divisor must not be zero."),
    _ => throw new ArgumentException("Unsupported operator.", nameof(op))
};
bool valid = decimal.TryParse("12.50", NumberStyles.Number,
    CultureInfo.InvariantCulture, out decimal amount);
```

Catch expected input/overflow errors at the UI boundary. Test zero division, negative values, unsupported operations, and culture-sensitive parsing separately.

<a id="projects-students"></a>
### Student Management System

**Simplest Definition:** A student management system maintains student identity, enrollment, and academic information with explicit validation.

**How to Explain in an Interview:** I model students by stable IDs because names are neither unique nor permanent. The first version uses a dictionary for quick lookup and focuses on duplicate registration, score bounds, and clear not-found behavior. I separate student records from enrollment relationships so a later course feature does not become a collection of comma-separated strings. The trade-off is that an in-memory implementation loses state at exit and does not provide multi-user concurrency. I would introduce persistence after the core registration and validation rules are tested.

**Real-World Analogy or Example:** Two students named Alex can register independently, but the same institutional student ID cannot be registered twice.

**Implementation Details:** Immutable record plus a single-owner in-memory registry.

```csharp
public record Student(int Id, string Name, int Score);
public sealed class StudentRegistry
{
    private readonly Dictionary<int, Student> students = [];
    public bool Register(Student student)
    {
        if (student.Id <= 0 || string.IsNullOrWhiteSpace(student.Name)
            || student.Score is < 0 or > 100)
            throw new ArgumentException("Invalid student.");
        return students.TryAdd(student.Id, student);
    }
    public Student? Find(int id) => students.GetValueOrDefault(id);
}
```

This registry assumes one caller at a time; it is not a shared web singleton. Test duplicate IDs without rejecting duplicate names.

<a id="projects-employees"></a>
### Employee Management System

**Simplest Definition:** An employee management system records employment details and controlled HR state changes.

**How to Explain in an Interview:** I focus this project on lifecycle and sensitive-data boundaries rather than only adding CRUD screens. Employees can transfer departments, receive salary changes, and leave the organization, but historical payroll references should remain valid. Soft deactivation can preserve that history at the cost of more careful filtering. I keep salary and personal information out of public directory responses and require authorization for HR operations. The initial local model demonstrates those transitions; a real multi-user version also needs audit records and optimistic concurrency.

**Real-World Analogy or Example:** An employee leaving the company disappears from the active directory without deleting past payroll records.

**Implementation Details:** Explicit transition prevents accidental reactivation through a generic setter.

```csharp
public sealed class EmployeeRecord(int id, string department)
{
    public int Id { get; } = id;
    public string Department { get; private set; } = department;
    public bool Active { get; private set; } = true;
    public void Transfer(string destination)
    {
        if (!Active) throw new InvalidOperationException("Employee is inactive.");
        if (string.IsNullOrWhiteSpace(destination))
            throw new ArgumentException("Department is required.");
        Department = destination.Trim();
    }
    public void Leave() => Active = false;
}
```

Validate constructor inputs too in production. Expose purpose-specific DTOs rather than serializing HR entities with salary and personal fields.

<a id="projects-banking"></a>
### Banking Application

**Simplest Definition:** A banking study models controlled balance changes and transfers while preserving monetary invariants.

**How to Explain in an Interview:** I emphasize that a balance is not just a public decimal property. Deposits and withdrawals need positive amounts, currency rules, and explicit insufficient-funds behavior. Transfers must debit and credit atomically, and concurrent requests must not overspend the same account. A local object can demonstrate invariants, but it does not provide database isolation or an auditable financial ledger. For a realistic design I would use immutable transaction entries, idempotency keys, and reconciliation. The trade-off is additional persistence complexity for much stronger financial correctness.

**Real-World Analogy or Example:** Retrying a timed-out transfer must not debit the sender twice or credit only one side.

**Implementation Details:** Local balance sketch; a real transfer needs one transactional persistence boundary and a unique request ID.

```csharp
public sealed class Wallet
{
    public decimal Balance { get; private set; }
    public void Deposit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        Balance = checked(Balance + amount);
    }
    public bool TryWithdraw(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        if (amount > Balance) return false;
        Balance -= amount;
        return true;
    }
}
```

This object is not thread-safe and does not model currency or ledger accounting. Test failed withdrawal leaves the balance unchanged; do not claim regulatory readiness.

<a id="projects-intermediate"></a>
## Intermediate

**Simplest Definition:** Intermediate projects add HTTP contracts, real persistence, authentication, and multi-user consistency.

**How to Explain in an Interview:** I move from a correct local model to explicit boundaries between clients, application behavior, and storage. Validation now includes transport shape, resource ownership, and concurrent updates, not just parsing numbers. I use integration tests for provider behavior and API tests for status codes and authorization. The trade-off is more configuration and test infrastructure, so I keep business logic independent of HTTP. A successful intermediate project demonstrates one complete workflow, including failure handling, instead of many endpoints that only work on the happy path.

**Real-World Analogy or Example:** Two users edit the same record; the second save receives a conflict rather than silently erasing the first change.

**Implementation Details:** A DTO carries only client-editable fields, not server-owned tenancy or audit values.

```csharp
public record RenameProductRequest(string Name, byte[] RowVersion);
public record ProductView(int Id, string Name, string Version);
```

Validate payload sizes and rowversion encoding. Derive tenant and actor identity from validated authentication context, not this request body.

<a id="projects-crud"></a>
### ASP.NET Core CRUD API

**Simplest Definition:** A CRUD API exposes validated create, read, update, and delete operations over HTTP.

**How to Explain in an Interview:** I design the HTTP contract before mapping endpoints to persistence. A create returns a resource location, a missing resource returns a deliberate not-found response, and validation failures have a consistent error shape. I accept DTOs rather than binding database entities to prevent overposting server-owned fields. Lists need bounded pagination, and updates need a concurrency policy. The trade-off is a little mapping code for a safer public contract. I test authorization and invalid inputs through the real middleware pipeline, not only service methods.

**Real-World Analogy or Example:** A product API accepts a name and price but never accepts an arbitrary tenant ID or database audit timestamp.

**Implementation Details:** EF Core endpoint fragment; assumes bearer auth/middleware, mapped Product, and a policy validating a trusted tenant claim.

```csharp
public record CreateProduct(string Name, decimal Price);
```

```csharp
using System.Security.Claims;
app.MapPost("/products", async (CreateProduct input, AppDbContext db,
    ClaimsPrincipal user, CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Length > 120
        || input.Price < 0)
        return Results.BadRequest(new { error = "invalid_product" });
    if (!Guid.TryParse(user.FindFirst("tenant_id")?.Value, out Guid tenant))
        return Results.Forbid();
    var product = new Product { Name = input.Name.Trim(),
        Price = input.Price, TenantId = tenant };
    db.Products.Add(product);
    await db.SaveChangesAsync(ct);
    return Results.Created($"/products/{product.Id}",
        new { product.Id, product.Name, product.Price });
}).RequireAuthorization("TenantUser");
```

The policy must establish that the signed claim identifies an authorized tenant, not merely a syntactically valid GUID. Add unique constraints and map expected database conflicts without exposing SQL errors.

<a id="projects-auth"></a>
### Authentication Web API

**Simplest Definition:** An authentication-aware API validates caller identity and separately authorizes each protected action.

**How to Explain in an Interview:** I prefer established OpenID Connect or OAuth infrastructure over inventing token issuance and password handling. The API validates token signature, issuer, audience, and lifetime, then checks scopes or roles and resource ownership. Decoding a JWT is not validation, and authentication alone does not prevent cross-tenant access. I return 401 for missing or invalid credentials and 403 for authenticated callers lacking permission. The trade-off is identity-provider configuration and dependency, which is much safer than maintaining a custom security protocol and key lifecycle.

**Real-World Analogy or Example:** A valid employee token can read that employee's profile but cannot approve invoices without the required role and tenant access.

**Implementation Details:** ASP.NET Core 8 with `Microsoft.AspNetCore.Authentication.JwtBearer` 8.x; assume a v2 identity provider configured for this API.

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = "https://login.microsoftonline.com/TENANT_ID/v2.0";
        options.Audience = "api://API_ID";
        options.MapInboundClaims = false;
        options.TokenValidationParameters.RoleClaimType = "roles";
    });
builder.Services.AddAuthorization(options =>
    options.AddPolicy("Approver", policy =>
        policy.RequireAuthenticatedUser().RequireRole("Invoice.Approver")));
// After builder.Build():
// app.UseAuthentication();
// app.UseAuthorization();
// app.MapPost("/invoices/{id:guid}/approve", handler)
//     .RequireAuthorization("Approver");
```

Use the audience actually issued for the API, not a frontend client token. Resource-level tenant checks remain mandatory; never log bearer tokens or disable issuer/signature validation.

<a id="projects-inventory"></a>
### Inventory Management System

**Simplest Definition:** Inventory management tracks available stock and atomic reservations under concurrent demand.

**How to Explain in an Interview:** I treat stock reservation as a concurrency problem, not a read followed by an unconditional decrement. A conditional database update can reserve only when enough stock remains, and affected-row count reports whether it succeeded. Reservations also need expiry, release, and idempotent request identifiers so checkout retries do not consume stock twice. The trade-off is a richer lifecycle than a single quantity field. I test simultaneous reservations against the real database and keep accounting movements for reconciliation instead of relying solely on the current counter.

**Real-World Analogy or Example:** Two shoppers compete for the last item; only one reservation succeeds and the other receives an out-of-stock result.

**Implementation Details:** EF Core 8 parameterizes interpolated SQL values; the transaction must also insert the reservation record with a unique request ID.

```csharp
using Microsoft.EntityFrameworkCore;
if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity));
await using var transaction = await db.Database.BeginTransactionAsync(ct);
int changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
    UPDATE dbo.Stock
    SET Available = Available - {quantity}
    WHERE TenantId = {authorizedTenant} AND ProductId = {productId}
      AND Available >= {quantity}
    """, ct);
if (changed == 1)
{
    db.Reservations.Add(reservation); // Contains stable unique RequestId and expiry.
    await db.SaveChangesAsync(ct);
    await transaction.CommitAsync(ct);
}
```

Dispose rolls back an uncommitted transaction. Duplicate RequestId handling must return the original outcome; do not blindly retry the decrement after a unique-key conflict.

<a id="projects-angular"></a>
### Angular + .NET Application

**Simplest Definition:** An Angular frontend and .NET backend collaborate through typed HTTP contracts and a defined browser authentication model.

**How to Explain in an Interview:** I separate presentation state from server authority. Angular provides forms and navigation, while the API owns validation, authorization, and persistence. I choose either an appropriate OAuth authorization-code-with-PKCE flow or a backend-for-frontend cookie design rather than storing long-lived tokens casually in browser storage. CORS controls browser origin access, not user permissions. The trade-off is coordinating contract evolution and two build ecosystems. I include loading, validation, cancellation, and conflict states in the UI so a failed save is not presented as success.

**Real-World Analogy or Example:** A warehouse screen filters products while cancelling obsolete search requests and displays a conflict if another user changed the selected item.

**Implementation Details:** Angular 17+ `HttpClient`/RxJS sketch assumes providers and login flow configured. Backend CORS is exact-origin, not wildcard.

```typescript
interface ProductView { id: number; name: string; }
const products$ = terms$.pipe(
  debounceTime(250),
  distinctUntilChanged(),
  switchMap(term => http.get<ProductView[]>('/api/products', {
    params: { search: term }
  }))
);
```

```csharp
builder.Services.AddCors(options => options.AddPolicy("ui", policy =>
    policy.WithOrigins("https://ui.example.com")
          .WithMethods("GET", "POST", "PUT", "DELETE")
          .WithHeaders("Content-Type", "Authorization")));
// app.UseCors("ui"); before authorization/endpoints as appropriate.
```

`switchMap` unsubscribes stale HTTP requests; server cancellation remains cooperative. Cookie-based cross-origin designs additionally need carefully scoped credentials, SameSite, and CSRF protection.

<a id="projects-ef"></a>
### SQL Server + EF Core Application

**Simplest Definition:** This project maps application entities to SQL Server using EF Core while preserving database-enforced constraints.

**How to Explain in an Interview:** I use EF Core for mapping, change tracking, and LINQ translation, but I still inspect generated SQL and design indexes from access patterns. Database constraints enforce invariants even when several application instances write concurrently. I use scoped contexts, asynchronous I/O, and read projections where tracking is unnecessary. Rowversion detects lost updates, while migrations evolve schema under a controlled release process. The trade-off is understanding both the ORM and relational behavior; an in-memory provider cannot prove SQL translation, transaction isolation, or concurrency correctness.

**Real-World Analogy or Example:** Two clerks edit a customer record, and the second update receives a concurrency conflict rather than overwriting silently.

**Implementation Details:** EF Core 8 SQL Server mapping; assume Customer has the shown properties.

```csharp
modelBuilder.Entity<Customer>(entity =>
{
    entity.HasKey(x => x.Id);
    entity.Property(x => x.Name).HasMaxLength(120).IsRequired();
    entity.HasIndex(x => new { x.TenantId, x.ExternalCode }).IsUnique();
    entity.Property(x => x.RowVersion).IsRowVersion();
});
// For an update, after authorized loading:
// db.Entry(customer).Property(x => x.RowVersion).OriginalValue = request.RowVersion;
// try { await db.SaveChangesAsync(ct); }
// catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
```

Do not auto-run uncontrolled production migrations from every replica. Validate conflict-retry semantics and avoid leaking records across tenant-filter boundaries.

<a id="projects-advanced"></a>
## Advanced

**Simplest Definition:** Advanced project studies address distributed consistency, recoverability, security boundaries, and operations.

**How to Explain in an Interview:** I explain advanced work by walking through partial failures rather than drawing more services. What happens after a database commit but before publication, after a consumer commits but before acknowledgement, or during a rolling schema change? The answers determine outbox, inbox, idempotency, and reconciliation design. Every additional service increases operational cost, so I justify boundaries through ownership or scaling needs. I also distinguish architectural sketches from tested production guarantees and describe how failure injection and observability would validate the intended recovery behavior.

**Real-World Analogy or Example:** A restarted worker resumes an approval notification without losing it or applying the accounting effect twice.

**Implementation Details:** A durable operation identifier is the foundation of retry-safe writes.

```csharp
public record OperationReceipt(Guid RequestId, string Outcome, DateTimeOffset At);
// Persist receipt and business changes in one local transaction.
// Enforce a unique RequestId within the correct tenant/operation scope.
```

Retries with the same key but a different payload must be rejected; store a normalized payload hash or equivalent request fingerprint.

<a id="projects-ecommerce"></a>
### E-commerce Application

**Simplest Definition:** An e-commerce application coordinates catalog browsing, checkout, payment, stock reservation, and fulfillment.

**How to Explain in an Interview:** I separate browsing consistency from checkout correctness. Cached catalog data is acceptable for discovery, but checkout revalidates price, stock, and currency on the server. I model the order lifecycle and use a stable checkout key so a network retry returns the original outcome. External payments cannot share the database transaction, so I record intent and handle confirmed, declined, and indeterminate outcomes explicitly. The trade-off is asynchronous states and reconciliation rather than pretending checkout is one atomic remote call. Fulfillment begins only after the required business conditions are durable.

**Real-World Analogy or Example:** A payment provider times out after authorization; the order stays pending reconciliation instead of charging the customer again.

**Implementation Details:** Distinct state machine sketch; payment reference is persisted and reused as the provider idempotency key.

```csharp
public enum OrderState { AwaitingPayment, Paid, PaymentDeclined, Cancelled }
public record PaymentConfirmed(Guid OrderId, string ProviderPaymentId);
static OrderState Confirm(OrderState state) => state switch
{
    OrderState.AwaitingPayment => OrderState.Paid,
    OrderState.Paid => state,
    _ => throw new InvalidOperationException("Payment conflicts with order state.")
};
// Transaction: deduplicate provider event -> update order -> append fulfillment outbox.
// Unique keys: (TenantId, CheckoutKey), ProviderPaymentId, ProcessedEventId.
```

Verify webhook signatures and replay policy before processing. Never trust client totals, mark an order paid from a browser redirect, or log card data.

<a id="projects-invoices"></a>
### Supplier Invoice Management Portal

**Simplest Definition:** A supplier invoice portal manages document submission, review, approval, and payment status with auditability.

**How to Explain in an Interview:** I design this around supplier isolation and a controlled approval lifecycle. Uploading a file is not the same as accepting an invoice: the document must pass size, type, and malware checks before reviewers can use it. A supplier-scoped invoice number prevents accidental duplicates, and approval rules can require separation of duties. I keep an immutable audit trail of actor, transition, and time. The trade-off is more workflow states and operational handling, but finance needs explainable decisions and reliable duplicate prevention more than a generic CRUD screen.

**Real-World Analogy or Example:** A supplier uploads an invoice into quarantine, a reviewer checks it, and a different authorized approver approves payment.

**Implementation Details:** Domain sketch focuses on the maker-checker rule; persistence uses rowversion and a uniqueness constraint.

```csharp
public enum InvoiceStage { Quarantined, Submitted, Approved, Rejected }
static InvoiceStage Approve(InvoiceStage stage, Guid submitter, Guid approver)
{
    if (stage != InvoiceStage.Submitted)
        throw new InvalidOperationException("Invoice is not ready.");
    if (submitter == approver)
        throw new InvalidOperationException("Independent approval is required.");
    return InvoiceStage.Approved;
}
// EF mapping:
// entity.HasIndex(x => new { x.TenantId, x.SupplierId, x.NormalizedInvoiceNumber })
//     .IsUnique();
// entity.Property(x => x.RowVersion).IsRowVersion();
```

Store documents outside the database under generated object keys; sanitize filenames, enforce limits, and authorize short-lived download access. Commit transition, audit entry, and notification outbox together.

<a id="projects-microservices"></a>
### Microservices with .NET

**Simplest Definition:** This study separates business capabilities into independently deployable .NET services with owned data and explicit contracts.

**How to Explain in an Interview:** I begin with a small number of bounded capabilities, such as Ordering and Fulfillment, rather than a service for every database table. Each owns its data and exposes either an API or versioned events. I avoid cross-service database joins and long synchronous chains that multiply latency and failure risk. The trade-off is eventual consistency and operational overhead, so I define deadlines, identity, tracing, and contract compatibility early. If independent deployment or scaling is not needed, I would retain the same logical boundaries inside a modular monolith.

**Real-World Analogy or Example:** Fulfillment builds its own shipping view from accepted-order events and never reads Ordering's private tables.

**Implementation Details:** Versioned consumer contract plus a projection update boundary.

```csharp
public record OrderAcceptedV1(
    Guid EventId, Guid OrderId, string PostalCode, int ItemCount);
// Fulfillment handler transaction:
// 1. Insert Inbox(EventId), unique within consumer name.
// 2. Create ShippingRequest(OrderId), unique per order.
// 3. Commit both, then acknowledge the broker message.
// Ordering publishes through its own outbox; no shared DbContext.
```

Avoid publishing full addresses unless needed and protected. Add consumer-driven contract tests, schema compatibility rules, and reconciliation for projection lag or poison events.

<a id="projects-servicebus"></a>
### Azure Service Bus Integration

**Simplest Definition:** This project uses durable broker messages to connect independently timed producers and workers.

**How to Explain in an Interview:** I demonstrate the acknowledgement boundary because that determines the delivery guarantee. The consumer validates the message, commits its business effect and processed-message marker locally, and only then completes the broker message. A crash between commit and completion causes redelivery, which the marker makes harmless. Permanent schema failures go to a deliberate dead-letter path; transient infrastructure failures remain retryable. The trade-off is inbox storage and operational replay procedures. Broker duplicate detection alone does not make an arbitrary downstream side effect exactly once.

**Real-World Analogy or Example:** A shipping worker restarts after creating a shipment but before acknowledgement, then recognizes the redelivered event.

**Implementation Details:** `Azure.Messaging.ServiceBus` 7.x; method-body sketch assumes a long-lived client, queue, and idempotent transactional service.

```csharp
await using var processor = client.CreateProcessor("shipping",
    new Azure.Messaging.ServiceBus.ServiceBusProcessorOptions
    {
        AutoCompleteMessages = false,
        MaxConcurrentCalls = 4,
        MaxAutoLockRenewalDuration = TimeSpan.FromMinutes(5)
    });
processor.ProcessMessageAsync += async args =>
{
    // Must atomically deduplicate MessageId and apply the database effect.
    await shipping.ApplyOnceAsync(args.Message.MessageId,
        args.Message.Body.ToString(), args.CancellationToken);
    await args.CompleteMessageAsync(args.Message, args.CancellationToken);
};
processor.ProcessErrorAsync += args =>
{
    logger.LogError(args.Exception, "Service Bus processing error");
    return Task.CompletedTask;
};
await processor.StartProcessingAsync(ct);
// Host remains alive, then:
// await processor.StopProcessingAsync(shutdownToken);
```

Assume `ApplyOnceAsync` rejects invalid schemas and distinguishes poison messages. Starting returns before processing finishes; host shutdown must stop/drain processing before disposal. No processor is actually started here.

<a id="projects-cosmos"></a>
### Cosmos DB + ASP.NET Core

**Simplest Definition:** This study serves tenant-scoped JSON data through an authorized API using Cosmos DB partition-aware operations.

**How to Explain in an Interview:** I design the API and partition key together so common reads know both ID and partition value. Tenant partitioning helps scoped access, but large or highly active tenants may need a more balanced key design. I reuse a singleton CosmosClient and use ETags for read-modify-write updates so concurrent edits do not silently overwrite each other. Queries need parameterization, continuation tokens, and request-unit monitoring. The trade-off is document-oriented modeling and partition constraints, not just replacing a SQL connection string with another SDK.

**Real-World Analogy or Example:** A tenant updates a support ticket only if its version still matches the version displayed by the browser.

**Implementation Details:** `Microsoft.Azure.Cosmos` v3 and explicit compatible `Newtonsoft.Json` 13.0.3+; assume singleton client, `/tenantId` container, authorized tenant, and default serializer.

```csharp
using Microsoft.Azure.Cosmos;
public record Ticket(string id, string tenantId, string subject);
```

In an authorized update method, after validating `newSubject` and the required `If-Match` header:

```csharp
Container container = client.GetContainer("support", "tickets");
var current = await container.ReadItemAsync<Ticket>(
    id, new PartitionKey(authorizedTenant), cancellationToken: ct);
var updated = current.Resource with { subject = newSubject };
await container.ReplaceItemAsync(updated, id,
    new PartitionKey(authorizedTenant),
    new ItemRequestOptions { IfMatchEtag = suppliedEtag },
    cancellationToken: ct);
```

Return the current ETag on reads; preserve its exact value. Map 404 and 412 deliberately, and never retry 412 blindly with stale client data. Data-plane RBAC and API tenant authorization are separate requirements.

<a id="projects-docker"></a>
### Dockerized .NET Application

**Simplest Definition:** A Dockerized .NET application defines a reproducible container runtime contract for its published output.

**How to Explain in an Interview:** I make this project about operability rather than merely obtaining a successful image build. The container runs as a non-root user, listens on an explicit port, handles termination, and writes durable state outside its disposable filesystem. Readiness and liveness have different purposes, and the image is scanned and promoted immutably. The trade-off is maintaining base-image and native-dependency updates as part of releases. I validate the published Linux artifact and avoid assuming that code tested only on a developer's Windows machine will behave identically.

**Real-World Analogy or Example:** A deployment replaces an API container safely while queued work completes or is returned for another worker.

**Implementation Details:** Runtime-only Dockerfile and matching application shutdown policy are distinct parts of the contract.

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY publish/ .
ENV ASPNETCORE_HTTP_PORTS=8080
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "Orders.Api.dll"]
```

```csharp
builder.Services.Configure<Microsoft.Extensions.Hosting.HostOptions>(options =>
    options.ShutdownTimeout = TimeSpan.FromSeconds(20));
```

Use an approved patched image digest and Linux-compatible publish output. The orchestrator's termination grace period must exceed application drain time; do not bake credentials or uploaded files into the image.

<a id="projects-cloudnative"></a>
### Azure Cloud-Native Application

**Simplest Definition:** A cloud-native application is designed for managed hosting, identity, automation, observability, and recoverable failure.

**How to Explain in an Interview:** I choose a small set of managed services around concrete reliability and ownership requirements. An API can accept requests while workers process durable messages, with managed identity protecting access and external storage preserving state. I define service objectives and failure behavior before autoscaling: scaling an API cannot fix an exhausted database. The trade-off is cloud-service coupling and ongoing operational cost. I document recovery, secret rotation, deployment compatibility, and cost controls, and I treat multi-region design as a business requirement rather than an automatic badge of maturity.

**Real-World Analogy or Example:** An invoice API accepts submissions, stores metadata transactionally, and workers notify suppliers while traces connect the full workflow.

**Implementation Details:** ASP.NET Core health and host wiring sketch assumes separately registered bounded dependency checks.

```csharp
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
builder.Services.AddHealthChecks()
    .AddCheck("process", () =>
        Microsoft.Extensions.Diagnostics.HealthChecks.HealthCheckResult.Healthy(),
        tags: ["live"]);
// Add real database/broker readiness checks with a "ready" tag.
var app = builder.Build();
app.MapHealthChecks("/health/live", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("live")
});
app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});
```

Without registered ready checks the readiness endpoint is vacuously healthy; do not ship it unchanged. Choose App Service, Container Apps, or AKS based on control needs, add telemetry and budget alerts, and test recovery. These notes provision nothing.

Official references: [JWT bearer validation](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/configure-jwt-bearer-authentication?view=aspnetcore-8.0), [EF Core concurrency](https://learn.microsoft.com/en-us/ef/core/saving/concurrency), [Service Bus processing](https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dotnet-get-started-with-queues), [Cosmos point reads](https://learn.microsoft.com/en-us/azure/cosmos-db/how-to-dotnet-read-item).
