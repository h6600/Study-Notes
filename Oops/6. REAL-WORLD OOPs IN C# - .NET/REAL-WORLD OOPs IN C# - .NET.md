Notes are prepared by Harshal Dhake

<pre>
<a href="#real-world-oop">6. REAL-WORLD OOPs IN C# / .NET</a>
│   │
│   ├── <a href="#interfaces">6.1 Interfaces in ASP.NET Core</a>
│   ├── <a href="#dependency-injection">6.2 Dependency Injection in .NET</a>
│   ├── <a href="#service-repository-layers">6.3 Service and Repository Layers</a>
│   ├── <a href="#repository-pattern">6.4 Repository Pattern</a>
│   ├── <a href="#unit-of-work">6.5 Unit of Work Pattern</a>
│   ├── <a href="#dto-entity-model">6.6 DTO vs Entity vs Model</a>
│   ├── <a href="#clean-architecture">6.7 Clean Architecture</a>
│   ├── <a href="#exception-handling">6.8 Exception Handling</a>
│   └── <a href="#unit-testing">6.9 Unit Testing and Mocking</a>
│
</pre>

Snippet setup: target **.NET 10 SDK / C# 14**, with nullable reference types enabled. Each C# fence is independent; do not concatenate snippets. BCL examples can live in a console project's source file; type-only examples are called by a host or test. ASP.NET Core examples specify **Microsoft.NET.Sdk.Web**, targeting `net10.0`; its shared framework supplies routing, DI, logging, and problem details. EF examples additionally require **Microsoft.EntityFrameworkCore.Sqlite 10.x** and explicit schema creation/migrations before database use. The test example specifies its test packages separately. Required namespaces and supporting types are included; no dependency installation or project creation is performed here.

<a id="real-world-oop"></a>
# 6. REAL-WORLD OOPs IN C# / .NET

**Simplest Definition:** Real-world OOP puts business rules inside cooperating objects and uses contracts to keep infrastructure replaceable.

**How to Explain in an Interview:** “I start with a business operation, such as confirming an order, and identify which object owns its rules. An order should prevent an invalid confirmation rather than relying on every controller to remember the checks. Application services coordinate storage and external calls through interfaces. ASP.NET Core supplies the host and dependency injection, but those tools do not replace domain design. I introduce boundaries where change or testing needs justify them; wrapping every class in an interface adds navigation cost without necessarily improving the system.”

**Real-World Analogy or Example:** A restaurant order owns which items were ordered and whether it is confirmed. The waiter coordinates the kitchen and payment terminal but does not redefine order rules.

**Implementation Details:** BCL-only domain object; callers receive a snapshot rather than the mutable internal collection.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed class Order
{
    private readonly List<decimal> prices = new();
    public bool IsConfirmed { get; private set; }
    public decimal Total => prices.Sum();
    public decimal[] Prices => prices.ToArray();

    public void Add(decimal price)
    {
        if (IsConfirmed) throw new InvalidOperationException("Order is closed.");
        if (price <= 0) throw new ArgumentOutOfRangeException(nameof(price));
        prices.Add(price);
    }

    public void Confirm()
    {
        if (IsConfirmed || prices.Count == 0)
            throw new InvalidOperationException("Order cannot be confirmed.");
        IsConfirmed = true;
    }
}
```

`decimal` avoids binary floating-point representation errors for prices, but currency and rounding policy still matter. `Prices` allocates an O(n) snapshot; `Total` is O(n). This object is not thread-safe. Durable order processing also needs persistence, concurrency checks, and idempotent external effects.

```mermaid
flowchart LR
    HTTP[HTTP request] --> Endpoint
    Endpoint --> Service[Application service]
    Service --> Domain[Domain objects and rules]
    Service --> Port[Repository or gateway contract]
    Adapter[EF Core or external adapter] -. implements .-> Port
    Adapter --> Database
```

---

<a id="interfaces"></a>
## 6.1 Interfaces in ASP.NET Core

**Simplest Definition:** An interface describes operations a dependency promises to provide, without selecting its implementation.

**How to Explain in an Interview:** “In ASP.NET Core, an endpoint can depend on a small application contract instead of constructing a database client itself. The composition root chooses the implementation, so I can substitute an in-memory implementation in a test or a database-backed one in production. I design contracts around caller needs and preserve semantics such as cancellation and not-found results. Interfaces do not automatically make code loosely coupled: a contract exposing EF tracking types still leaks storage concerns. For stable local helpers, a concrete class can be simpler.”

**Real-World Analogy or Example:** A parcel tracking screen needs “find shipment,” not the courier's database connection details. A missing tracking number is a normal lookup outcome.

**Implementation Details:** Independent ASP.NET Core `Program.cs`; no additional packages.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<IShipmentLookup, DemoShipmentLookup>();
var app = builder.Build();
app.MapGet("/shipments/{id:guid}", async (
    Guid id, IShipmentLookup lookup, CancellationToken ct) =>
{
    Shipment? shipment = await lookup.FindAsync(id, ct);
    return shipment is null ? Results.NotFound() : Results.Ok(shipment);
});
app.Run();

public sealed record Shipment(Guid Id, string Status);
public interface IShipmentLookup
{
    Task<Shipment?> FindAsync(Guid id, CancellationToken ct);
}
public sealed class DemoShipmentLookup : IShipmentLookup
{
    public Task<Shipment?> FindAsync(Guid id, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        return Task.FromResult<Shipment?>(id == Guid.Empty
            ? null : new Shipment(id, "In transit"));
    }
}
```

The demo deliberately synthesizes shipments; it is not persistent storage. Request cancellation flows to the dependency. An actual storage outage must propagate as an error, not be converted into `null` and disguised as 404. Interface dispatch is rarely the bottleneck compared with network I/O; avoid speculative micro-optimization.

---

<a id="dependency-injection"></a>
## 6.2 Dependency Injection in .NET

**Simplest Definition:** Dependency injection supplies an object's collaborators from outside. The container also manages how long registered objects live.

**How to Explain in an Interview:** “I use constructor injection to make required dependencies visible and register implementations at startup. Transient services are created per resolution, scoped services are reused within a scope, and singletons live for the container's lifetime. In a web app, a scope normally corresponds to a request. A singleton must not capture a scoped DbContext: the context would outlive its request and may be used concurrently even though it is not thread-safe. Background services instead create a scope per operation and await all work before disposing it.”

**Real-World Analogy or Example:** A background invoice worker opens a fresh work tray for each batch. It does not retain yesterday's request tray as shared office equipment.

**Implementation Details:** Type-only ASP.NET Core shared-framework example; the hosted worker creates and asynchronously disposes a scope on every tick.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

public interface IBatch
{
    Task RunAsync(CancellationToken ct);
}
public sealed class InvoiceBatch : IBatch
{
    public Task RunAsync(CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        return Task.CompletedTask; // Replace with awaited batch I/O.
    }
}
public sealed class InvoiceWorker(IServiceScopeFactory scopes)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await using var scope = scopes.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<IBatch>()
                .RunAsync(stoppingToken);
        }
    }
}
public static class Registration
{
    public static void AddInvoices(IServiceCollection services)
    {
        services.AddScoped<IBatch, InvoiceBatch>();
        services.AddHostedService<InvoiceWorker>();
    }
}
```

Call `Registration.AddInvoices(builder.Services)` in a host's composition root. Hosted services are singleton registrations; this worker captures only the scope factory. A real `InvoiceBatch` may receive a scoped DbContext through its constructor. Do not retain scoped objects or start unawaited tasks after scope disposal. With EF Core, `AddDbContext<T>` defaults to scoped; enable scope validation during development.

| Lifetime | Reuse | Main caution |
|---|---|---|
| Transient | Each resolution | Disposable instances resolved from the root may remain until shutdown |
| Scoped | Within one scope | Not automatically safe for concurrent tasks |
| Singleton | Entire container | Must be thread-safe; cannot capture scoped dependencies |

---

<a id="service-repository-layers"></a>
## 6.3 Service and Repository Layers

**Simplest Definition:** A service coordinates a business use case. A repository provides access to stored domain data.

**How to Explain in an Interview:** “I keep transport concerns in endpoints, use-case coordination in services, and persistence details in repositories when that boundary is useful. For a transfer, the service loads accounts and the account objects enforce valid debits and credits. The repository should not decide business policy, and the controller should not duplicate it. A service that merely forwards every repository method may be unnecessary. Layering improves testability and separates reasons to change, but a database transaction is still required when several writes must succeed together.”

**Real-World Analogy or Example:** A transfer clerk coordinates two account ledgers; each ledger rejects impossible balances, while the bank's storage mechanism records both changes atomically.

**Implementation Details:** BCL-only transfer core, independent of HTTP. The repository contract explicitly requires atomic persistence of both account changes.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

public sealed class Account(Guid id, decimal balance)
{
    public Guid Id { get; } = id;
    public decimal Balance { get; private set; } = balance >= 0
        ? balance : throw new ArgumentOutOfRangeException(nameof(balance));
    public void Debit(decimal amount)
    {
        if (amount <= 0 || amount > Balance)
            throw new InvalidOperationException("Invalid debit.");
        Balance -= amount;
    }
    public void Credit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        Balance = checked(Balance + amount);
    }
}
public interface IAccounts
{
    Task<Account?> FindAsync(Guid id, CancellationToken ct);
    Task SavePairAsync(Account from, Account to, CancellationToken ct);
}
public sealed class TransferService(IAccounts accounts)
{
    public async Task<bool> TransferAsync(
        Guid fromId, Guid toId, decimal amount, CancellationToken ct)
    {
        if (fromId == toId) throw new ArgumentException("Distinct accounts required.");
        var from = await accounts.FindAsync(fromId, ct);
        var to = await accounts.FindAsync(toId, ct);
        if (from is null || to is null) return false;
        if (amount <= 0 || amount > from.Balance)
            throw new InvalidOperationException("Invalid transfer.");
        _ = checked(to.Balance + amount); // Validate before mutating either.
        from.Debit(amount);
        to.Credit(amount);
        await accounts.SavePairAsync(from, to, ct);
        return true;
    }
}
```

`false` means missing account, not database failure. The implementation must provide a transaction and concurrency protection; a contract alone supplies neither. After a failed save, discard the operation's context/objects instead of assuming their in-memory changes rolled back. Do not run simultaneous queries on one EF DbContext. Authorization, currency compatibility, and transfer idempotency belong in a real banking use case.

---

<a id="repository-pattern"></a>
## 6.4 Repository Pattern

**Simplest Definition:** A repository offers a domain-oriented way to retrieve and persist aggregates while hiding storage mechanics.

**How to Explain in an Interview:** “I use a repository when it expresses meaningful queries or isolates a persistence boundary, not simply because every application needs another generic CRUD wrapper. EF Core's DbSet already offers repository-like operations, and DbContext tracks changes and coordinates saving. A thin generic wrapper can hide useful EF features while adding little value. A focused order repository might expose an overdue-order query and return a bounded projection. I avoid exposing IQueryable across boundaries unless callers intentionally own query composition and understand execution and lifetime constraints.”

**Real-World Analogy or Example:** A librarian answers “which books are overdue?” without asking the reader to understand shelf indexes or the library's database schema.

**Implementation Details:** EF Core SQLite 10.x; type-only example with a read-only, bounded projection. Configure `OrdersDb` with `UseSqlite(...)` in the host and create its schema before querying.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

public sealed class SalesOrder
{
    public int Id { get; set; }
    public DateTime DueUtc { get; set; }
    public bool Paid { get; set; }
}
public sealed class OrdersDb(DbContextOptions<OrdersDb> options)
    : DbContext(options)
{
    public DbSet<SalesOrder> Orders => Set<SalesOrder>();
}
public sealed record OverdueOrder(int Id, DateTime DueUtc);
public interface IOverdueOrders
{
    Task<IReadOnlyList<OverdueOrder>> ReadAsync(
        DateTime nowUtc, int limit, CancellationToken ct);
}
public sealed class EfOverdueOrders(OrdersDb db) : IOverdueOrders
{
    public async Task<IReadOnlyList<OverdueOrder>> ReadAsync(
        DateTime nowUtc, int limit, CancellationToken ct)
    {
        if (nowUtc.Kind != DateTimeKind.Utc)
            throw new ArgumentException("UTC required.", nameof(nowUtc));
        if (limit is < 1 or > 100)
            throw new ArgumentOutOfRangeException(nameof(limit));
        return await db.Orders.AsNoTracking()
            .Where(x => !x.Paid && x.DueUtc < nowUtc)
            .OrderBy(x => x.DueUtc).ThenBy(x => x.Id)
            .Take(limit)
            .Select(x => new OverdueOrder(x.Id, x.DueUtc))
            .ToListAsync(ct);
    }
}
```

Projection reduces transferred columns and materialization; no entity tracking is needed. The query executes at `ToListAsync`, not at `Where`. Index design and query plans matter more than the wrapper. Pagination needs a stable ordering; for large datasets prefer a keyset cursor over deep offsets. Never enumerate a deferred database query after its context is disposed. Test translation against the actual relational provider, not only a fake list.

---

<a id="unit-of-work"></a>
## 6.5 Unit of Work Pattern

**Simplest Definition:** A unit of work groups changes into one logical commit. EF Core's DbContext already tracks pending changes and implements this role.

**How to Explain in an Interview:** “I treat one business operation as a unit of work, normally using one scoped DbContext and one SaveChanges call. With a relational provider, that save is ordinarily transactional, so either all its database changes succeed or none do. This is different from concurrency control: two requests can both read the same old value unless I use a concurrency token or suitable isolation. An explicit transaction is useful for multiple saves or additional database commands, but it does not make an external payment API part of the database transaction.”

**Real-World Analogy or Example:** A warehouse relocation records a debit and credit in one ledger commit. A version stamp detects whether someone else changed the stock while the clerk was working.

**Implementation Details:** EF Core SQLite 10.x; an application-managed GUID concurrency token works without SQL Server-specific `rowversion`.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

public sealed class Stock
{
    public int Id { get; set; }
    public int Quantity { get; set; }
    public Guid Version { get; set; } = Guid.NewGuid();
}
public sealed class StockDb(DbContextOptions<StockDb> options)
    : DbContext(options)
{
    public DbSet<Stock> Stocks => Set<Stock>();
    protected override void OnModelCreating(ModelBuilder model)
        => model.Entity<Stock>().Property(x => x.Version).IsConcurrencyToken();
}
public enum MoveResult { Moved, NotFound, InsufficientStock, Conflict }
public sealed class StockMover(StockDb db)
{
    public async Task<MoveResult> MoveAsync(
        int sourceId, int targetId, int count, CancellationToken ct)
    {
        if (sourceId == targetId || count <= 0)
            throw new ArgumentException("Distinct locations and positive count required.");
        var source = await db.Stocks.FindAsync(new object[] { sourceId }, ct);
        var target = await db.Stocks.FindAsync(new object[] { targetId }, ct);
        if (source is null || target is null) return MoveResult.NotFound;
        if (source.Quantity < count) return MoveResult.InsufficientStock;
        int newTargetQuantity = checked(target.Quantity + count);
        source.Quantity -= count;
        target.Quantity = newTargetQuantity;
        source.Version = target.Version = Guid.NewGuid();
        try
        {
            await db.SaveChangesAsync(ct);
            return MoveResult.Moved;
        }
        catch (DbUpdateConcurrencyException)
        {
            return MoveResult.Conflict;
        }
    }
}
```

Create schema/migrations and register `StockDb` as scoped. All writers must update `Version`; direct SQL that bypasses it defeats this strategy. Concurrent changes to either row cause the relational save transaction to roll back both updates. After conflict, dispose this operation's context; tracked state is not automatically reverted. A retry must reload and revalidate the business operation in a fresh context. Let connectivity errors and cancellation propagate. Durable cross-service effects usually need an outbox and idempotent consumers.

| Concern | Mechanism | Does not guarantee |
|---|---|---|
| Pending object changes | DbContext tracking | Database durability before saving |
| Atomic database write | Transaction | Protection from every stale read |
| Conflicting edits | Concurrency token | Automatic conflict resolution |
| Database plus message | Transactional outbox | Exactly-once delivery without deduplication |

---

<a id="dto-entity-model"></a>
## 6.6 DTO vs Entity vs Model

**Simplest Definition:** An entity has identity and business/persistence state. A DTO carries selected data across a boundary; “model” is a broad term whose meaning depends on context.

**How to Explain in an Interview:** “I do not bind public write requests directly to database entities. A client updating a display name must not also be able to set administrative flags or internal prices. I use an input DTO that contains only permitted fields, explicitly map it to an entity after authorization, and return a response DTO with safe fields. A domain model describes business behavior, while a view model is shaped for presentation. Separate types add mapping code, but they prevent accidental API coupling and overposting as the database evolves.”

**Real-World Analogy or Example:** A change-of-address form contains address fields, not every field in a customer's internal banking record.

**Implementation Details:** Independent ASP.NET Core `Program.cs`; uses a thread-safe in-memory store only to demonstrate explicit mapping.

```csharp
using System;
using System.Collections.Concurrent;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<CustomerStore>();
var app = builder.Build();
app.MapPut("/customers/{id:guid}/name",
    (Guid id, RenameCustomer input, CustomerStore store) =>
{
    if (string.IsNullOrWhiteSpace(input.DisplayName)
        || input.DisplayName.Trim().Length > 80)
        return Results.BadRequest(new { error = "Name must contain 1–80 characters." });
    if (!store.Items.TryGetValue(id, out var current))
        return Results.NotFound();
    var changed = current with { DisplayName = input.DisplayName.Trim() };
    if (!store.Items.TryUpdate(id, changed, current))
        return Results.Conflict();
    return Results.Ok(new CustomerResponse(changed.Id, changed.DisplayName));
});
app.Run();

public sealed record RenameCustomer(string? DisplayName);
public sealed record CustomerResponse(Guid Id, string DisplayName);
public sealed record CustomerEntity(Guid Id, string DisplayName, bool IsAdmin);
public sealed class CustomerStore
{
    public ConcurrentDictionary<Guid, CustomerEntity> Items { get; } = new();
}
```

The store starts empty; an internal workflow must create customers. `IsAdmin` is absent from both public DTOs. Immutable records plus `TryUpdate` avoid overwriting an intervening in-process change. This is not durable concurrency control. **Do not expose this teaching endpoint publicly without authentication and resource-level authorization**; DTOs do not enforce ownership. Use concurrency tokens/ETags for persistent updates and do not serialize navigation graphs or secrets accidentally.

| Type | Primary concern | Typical contents |
|---|---|---|
| Entity | Identity and state | ID, domain state, concurrency token |
| Request DTO | Allowed client input | Editable fields only |
| Response DTO | Public output contract | Safe, projected fields |
| View model | Screen needs | Formatting, selection lists |
| Domain model | Business meaning | Entities, value objects, rules |

---

<a id="clean-architecture"></a>
## 6.7 Clean Architecture

**Simplest Definition:** Clean Architecture keeps business policy independent of delivery frameworks and persistence details. Outer adapters depend on inner contracts, not the reverse.

**How to Explain in an Interview:** “I put domain rules at the center, application use cases around them, and web or database adapters outside. The application defines the ports it needs, and infrastructure implements those ports. Runtime calls can go outward to a database even though source-code dependencies point inward through an interface. That makes business tests possible without starting ASP.NET or a real database. I would not impose many projects on a tiny CRUD tool: the value is dependency direction and clear boundaries, not a particular folder diagram.”

**Real-World Analogy or Example:** A company's expense approval policy is independent of whether employees submit paper forms, a web form, or a mobile request.

**Implementation Details:** Independent BCL example; namespaces illustrate boundaries that could become separate assemblies.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

namespace Domain
{
    public sealed record Expense
    {
        public decimal Amount { get; }
        public Expense(decimal amount)
        {
            if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
            Amount = amount;
        }
        public bool NeedsManager => Amount > 500m;
    }
}
namespace Application
{
    public interface IExpenseWriter
    {
        Task<Guid> SaveAsync(Domain.Expense expense, CancellationToken ct);
    }
    public sealed record Submitted(Guid Id, bool NeedsManager);
    public sealed class SubmitExpense(IExpenseWriter writer)
    {
        public async Task<Submitted> ExecuteAsync(decimal amount, CancellationToken ct)
        {
            var expense = new Domain.Expense(amount);
            var id = await writer.SaveAsync(expense, ct);
            return new Submitted(id, expense.NeedsManager);
        }
    }
}
namespace Infrastructure
{
    public sealed class DemonstrationWriter : Application.IExpenseWriter
    {
        public Task<Guid> SaveAsync(Domain.Expense expense, CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();
            // Deliberately nonpersistent adapter for demonstrations.
            return Task.FromResult(Guid.NewGuid());
        }
    }
}
```

The domain does not reference EF or HTTP. The demonstration writer does not actually persist; replace it with a durable adapter before claiming expenses are saved. Real submission also needs employee identity, authorization, duplicate handling, and a currency policy. Avoid passing `HttpContext`, `DbContext`, or provider-specific exceptions through inner contracts. Every added interface/assembly has maintenance cost; use boundaries where independent change matters.

```mermaid
flowchart BT
    Infrastructure --> Application
    Web --> Application
    Application --> Domain
    Infrastructure --> Domain
    Composition[Composition root] --> Infrastructure
    Composition --> Web
```

Arrows show **source dependencies**, not the chronological flow of a request.

---

<a id="exception-handling"></a>
## 6.8 Exception Handling

**Simplest Definition:** Exception handling translates failures at an appropriate boundary while preserving useful diagnostics and protecting clients from internal details.

**How to Explain in an Interview:** “I return ordinary outcomes for expected cases such as a missing record, and use exceptions for failures that cannot be handled locally. A central ASP.NET Core exception handler logs unexpected errors and returns problem details without stack traces, SQL, or secrets. I distinguish request cancellation from server failure and propagate cancellation tokens into I/O. I do not catch everything and return an empty success response. Catching is useful when I can recover, add context, or translate at a boundary; otherwise I let the original failure propagate.”

**Real-World Analogy or Example:** A hotel can say “reservation not found” normally. A broken reservation server is a different incident, recorded internally without showing guests database credentials.

**Implementation Details:** Independent ASP.NET Core `Program.cs`, shared framework only; `IExceptionHandler` and problem details are built in.

```csharp
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddExceptionHandler<SafeExceptionHandler>();
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.MapGet("/records/{id:int}", (int id) =>
    id == 1 ? Results.Ok(new { id }) : Results.NotFound());
app.Run();

public sealed class SafeExceptionHandler(
    ILogger<SafeExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception error, CancellationToken ct)
    {
        if (context.RequestAborted.IsCancellationRequested)
            return false; // Do not write to an abandoned response.
        if (context.Response.HasStarted) return false;

        logger.LogError(error, "Request failed; trace {TraceId}",
            context.TraceIdentifier);
        await Results.Problem(
            statusCode: StatusCodes.Status500InternalServerError,
            title: "An unexpected error occurred.",
            extensions: new Dictionary<string, object?>
            {
                ["traceId"] = context.TraceIdentifier
            }).ExecuteAsync(context);
        return true;
    }
}
```

The middleware cannot rewrite a response after headers have started. An aborted request is left to the host/middleware's cancellation handling; do not invent a successful response or treat client disconnects as application errors. An `OperationCanceledException` without an aborted request may instead indicate a server-side timeout or bug and needs an explicit policy. Map known domain validation/conflict outcomes deliberately, not every `ArgumentException` to 400: programming errors can use the same exception type. Restrict log access and redact sensitive fields; safe responses do not make unrestricted logs safe.

---

<a id="unit-testing"></a>
## 6.9 Unit Testing and Mocking

**Simplest Definition:** A unit test checks a small behavior in isolation. Test doubles replace collaborators so the test can control their responses and inspect important effects.

**How to Explain in an Interview:** “I test observable business behavior, including the boundary cases that would be expensive in production. For a checkout service, I can replace the payment gateway with a handwritten fake, then verify invalid amounts never charge and valid requests preserve the idempotency key. I do not mock every internal method because that couples tests to implementation details. Unit tests are fast but cannot prove SQL translation, transaction behavior, authentication, or routing. I add integration tests against the real framework and database provider for those boundaries.”

**Real-World Analogy or Example:** A driving simulator lets a learner practice a brake failure safely, but it does not certify that a real car's brakes are installed correctly.

**Implementation Details:** Independent xUnit test source targeting `net10.0`. Use **xunit 2.9.x**, **xunit.runner.visualstudio 3.x**, and **Microsoft.NET.Test.Sdk 17.14+** compatible with the installed SDK. No mocking library is needed.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Xunit;

public interface IPaymentGateway
{
    Task<string> ChargeAsync(decimal amount, string key, CancellationToken ct);
}
public sealed class Checkout(IPaymentGateway gateway)
{
    public Task<string> PayAsync(decimal amount, string key, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        if (string.IsNullOrWhiteSpace(key))
            throw new ArgumentException("Key required.", nameof(key));
        return gateway.ChargeAsync(amount, key, ct);
    }
}
public sealed class FakeGateway : IPaymentGateway
{
    public int Calls { get; private set; }
    public string? LastKey { get; private set; }
    public Task<string> ChargeAsync(decimal amount, string key, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        Calls++;
        LastKey = key;
        return Task.FromResult("receipt-1");
    }
}
public sealed class CheckoutTests
{
    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public async Task Invalid_amount_does_not_charge(int amount)
    {
        var fake = new FakeGateway();
        var sut = new Checkout(fake);
        await Assert.ThrowsAsync<ArgumentOutOfRangeException>(
            async () => { await sut.PayAsync(amount, "order-7", default); });
        Assert.Equal(0, fake.Calls);
    }

    [Fact]
    public async Task Successful_payment_forwards_key_and_receipt()
    {
        var fake = new FakeGateway();
        var receipt = await new Checkout(fake).PayAsync(25m, "order-7", default);
        Assert.Equal("receipt-1", receipt);
        Assert.Equal("order-7", fake.LastKey);
        Assert.Equal(1, fake.Calls);
    }

    [Fact]
    public async Task Cancelled_checkout_does_not_charge()
    {
        var fake = new FakeGateway();
        using var cancellation = new CancellationTokenSource();
        cancellation.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            async () => { await new Checkout(fake)
                .PayAsync(25m, "order-7", cancellation.Token); });
        Assert.Equal(0, fake.Calls);
    }
}
```

The fake records interactions but does not implement payment deduplication; the gateway contract and integration tests must establish that property. Keep fake state per test to avoid parallel-test contamination. Await asynchronous assertions so failures reach the runner. SQLite in-memory tests are relational but still differ from SQL Server/PostgreSQL; EF's nonrelational InMemory provider cannot validate relational transactions or query translation.
