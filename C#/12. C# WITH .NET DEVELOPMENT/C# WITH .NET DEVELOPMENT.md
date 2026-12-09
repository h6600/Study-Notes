Notes are prepared by Harshal Dhake

<pre>
<a href="#csharp-with-dotnet-development">12. C# WITH .NET DEVELOPMENT</a>
│   │
│   ├── <a href="#dotnet-fundamentals">12.1 .NET Fundamentals</a>
│   │   ├── <a href="#dotnet-sdk-and-runtime">.NET SDK and Runtime</a>
│   │   ├── <a href="#project-structure">Project Structure</a>
│   │   ├── <a href="#nuget-packages">NuGet Packages</a>
│   │   ├── <a href="#dependency-injection">Dependency Injection</a>
│   │   ├── <a href="#configuration">Configuration</a>
│   │   └── <a href="#logging">Logging</a>
│   │
│   ├── <a href="#aspnet-core">12.2 ASP.NET Core</a>
│   │   ├── <a href="#web-api">Web API</a>
│   │   ├── <a href="#controllers">Controllers</a>
│   │   ├── <a href="#routing">Routing</a>
│   │   ├── <a href="#middleware">Middleware</a>
│   │   ├── <a href="#model-binding">Model Binding</a>
│   │   ├── <a href="#model-validation">Model Validation</a>
│   │   ├── <a href="#filters">Filters</a>
│   │   └── <a href="#minimal-apis">Minimal APIs</a>
│   │
│   ├── <a href="#database-integration">12.3 Database Integration</a>
│   │   ├── <a href="#ado-net">ADO.NET</a>
│   │   ├── <a href="#entity-framework-core">Entity Framework Core</a>
│   │   ├── <a href="#dbcontext">DbContext</a>
│   │   ├── <a href="#dbset">DbSet</a>
│   │   ├── <a href="#migrations">Migrations</a>
│   │   ├── <a href="#linq-to-entities">LINQ to Entities</a>
│   │   ├── <a href="#dapper">Dapper</a>
│   │   └── <a href="#transactions">Transactions</a>
│   │
│   ├── <a href="#security">12.4 Security</a>
│   │   ├── <a href="#authentication">Authentication</a>
│   │   ├── <a href="#authorization">Authorization</a>
│   │   ├── <a href="#jwt-tokens">JWT Tokens</a>
│   │   ├── <a href="#oauth-2">OAuth 2.0</a>
│   │   ├── <a href="#openid-connect">OpenID Connect</a>
│   │   ├── <a href="#role-based-authorization">Role-Based Authorization</a>
│   │   └── <a href="#secure-api-development">Secure API Development</a>
│   │
│   └── <a href="#architecture">12.5 Architecture</a>
│       ├── <a href="#layered-architecture">Layered Architecture</a>
│       ├── <a href="#clean-architecture">Clean Architecture</a>
│       ├── <a href="#repository-pattern">Repository Pattern</a>
│       ├── <a href="#unit-of-work">Unit of Work</a>
│       ├── <a href="#cqrs">CQRS</a>
│       ├── <a href="#mediator-pattern">Mediator Pattern</a>
│       └── <a href="#microservices-basics">Microservices Basics</a>
│
</pre>

<a id="csharp-with-dotnet-development"></a>
# 12. C# WITH .NET DEVELOPMENT

Baseline: **independent C# 12 / .NET 8 snippets**, not one combined application. BCL examples need the .NET 8 SDK only. Every external example names its SDK/framework, NuGet dependencies, and imports; version families are teaching baselines, not a recommendation to deploy an unpatched runtime. Web programs use `Microsoft.NET.Sdk.Web` and ASP.NET Core 8; types shown after top-level statements belong to that same independent example. No packages are installed or projects created by these notes.

Database examples assume an existing, reviewed local schema. Connection strings are supplied by configuration or method arguments, never embedded secrets. Library methods propagate cancellation; callers own injected contexts, while examples creating connections dispose them. Security examples are educational and require a real trusted identity provider where specified; placeholders intentionally do not authenticate.

**Simplest Definition:** C# supplies the language, while .NET supplies the runtime, libraries, hosting, and application frameworks.

**How to Explain in an Interview:** I think of C# as the language I write and .NET as the platform that runs the resulting application. The compiler produces intermediate language, and the runtime provides execution, garbage collection, and type safety. Libraries and frameworks add capabilities such as HTTP hosting and database access. I choose those components according to the application's needs rather than assuming every service needs every framework. The trade-off is that productivity improves with conventions, but I still need to understand resource lifetimes, deployment requirements, and failure behavior.

**Real-World Analogy or Example:** A stock-checking service uses C# for rules and .NET for execution, cancellation, and hosting.

**Implementation Details:** BCL-only service core with an explicit cancellation boundary and validated input.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

public static class StockRule
{
    public static ValueTask<bool> CanReserveAsync(
        int available, int requested, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (available < 0 || requested <= 0)
            throw new ArgumentOutOfRangeException(nameof(requested));
        return ValueTask.FromResult(requested <= available);
    }
}
```

`async` does not make CPU work parallel or make a check-and-update atomic. This rule does not reserve anything; persistence must combine the check and mutation safely.

```mermaid
flowchart LR
    Source[C# source] --> Compiler[SDK compiler]
    Compiler --> IL[Assembly and metadata]
    IL --> Runtime[.NET runtime]
    Runtime --> App[Application behavior]
    Framework[ASP.NET Core and data providers] --> App
```

<a id="dotnet-fundamentals"></a>
## 12.1 .NET Fundamentals

**Simplest Definition:** .NET fundamentals describe how applications are built, configured, composed, and operated.

**How to Explain in an Interview:** I begin with the distinction between building an application and running it. The SDK handles compilation and tooling, while the runtime executes compatible output. Within the application, dependency injection composes services, configuration supplies environment-specific values, and logging records useful operational events. These concerns work together, but they should not replace explicit domain rules. I use the host when I need lifecycle management rather than manually constructing everything. The trade-off is some framework convention, balanced against more consistent startup, shutdown, and resource disposal.

**Real-World Analogy or Example:** A nightly worker receives its batch size from configuration and stops promptly when the host requests shutdown.

**Implementation Details:** BCL-only lifecycle core; a host or caller supplies the cancellation token.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

public static class Poller
{
    public static async Task RunAsync(
        Func<CancellationToken, Task> poll, CancellationToken stoppingToken)
    {
        ArgumentNullException.ThrowIfNull(poll);
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(10));
        while (await timer.WaitForNextTickAsync(stoppingToken))
            await poll(stoppingToken);
    }
}
```

This serializes polls and disposes the timer. Cancellation normally ends with `OperationCanceledException`; the hosting boundary decides whether that is expected shutdown. A failing poll is not silently retried forever.

<a id="dotnet-sdk-and-runtime"></a>
### .NET SDK and Runtime

**Simplest Definition:** The SDK builds and publishes applications; the runtime executes them.

**How to Explain in an Interview:** I need an SDK on a development or build machine because it contains the compiler and command-line tooling. A framework-dependent deployment usually needs a compatible runtime on the target machine, while a self-contained deployment includes its runtime. Self-contained output is larger and makes runtime servicing part of the application's release process. The target framework controls the API surface available during compilation. I also distinguish the base .NET runtime from the ASP.NET Core shared framework, because a web application needs the appropriate hosting components.

**Real-World Analogy or Example:** CI builds a `net8.0` worker; its server runs the published output without needing the full compiler toolchain.

**Implementation Details:** .NET 8 SDK/BCL only; runtime information is diagnostic, not a substitute for deployment configuration.

```csharp
using System;
using System.Runtime.InteropServices;

Console.WriteLine(RuntimeInformation.FrameworkDescription);
Console.WriteLine(RuntimeInformation.ProcessArchitecture);
if (!Environment.Is64BitProcess)
    Console.WriteLine("Check native dependencies and memory limits for x86.");
```

Native dependencies must match the runtime identifier and architecture. SDK selection and target framework are different decisions; self-contained applications still need supported OS/native prerequisites.

<a id="project-structure"></a>
### Project Structure

**Simplest Definition:** Project structure defines compilation boundaries, references, entry points, and the organization of responsibilities.

**How to Explain in an Interview:** I organize code so that business rules can be tested without starting the web host or connecting to a database. A project is a compilation boundary, while folders and namespaces are organizational tools rather than automatic architectural enforcement. The project file selects the SDK, target framework, and dependencies. I start with a small number of cohesive projects and split further when dependencies justify it. The trade-off is that extra projects can enforce direction, but unnecessary fragmentation makes navigation and builds harder without improving the design.

**Real-World Analogy or Example:** A shipping rule belongs in a domain component, not inside a controller's request-parsing code.

**Implementation Details:** BCL-only domain type that can live in a class library targeting `net8.0`.

```csharp
using System;

namespace Shipping.Domain
{
    public sealed record Parcel
    {
        public decimal WeightKg { get; }
        public Parcel(decimal weightKg)
        {
            if (weightKg <= 0m || weightKg > 30m)
                throw new ArgumentOutOfRangeException(nameof(weightKg));
            WeightKg = weightKg;
        }
        public decimal BaseCharge => WeightKg <= 1m ? 5m : 10m;
    }
}
```

A namespace does not restrict references. Enforce architecture through project references and tests when needed; avoid a domain project that secretly depends on web or persistence packages.

<a id="nuget-packages"></a>
### NuGet Packages

**Simplest Definition:** NuGet packages distribute reusable .NET libraries and their dependency metadata.

**How to Explain in an Interview:** I use a package when it provides a well-supported capability that would be expensive or risky to implement myself. I check target-framework compatibility, transitive dependencies, maintenance, licensing, and security updates rather than selecting only by download count. Package restore resolves dependencies, but it does not prove that the APIs behave correctly for my use case. I keep direct dependencies intentional and use consistent version management. The trade-off is faster delivery in exchange for an external maintenance and compatibility surface that the team must own.

**Real-World Analogy or Example:** A text-search package saves writing an inverted index, but its version and persistence format become application dependencies.

**Implementation Details:** .NET 8 SDK, NuGet `Humanizer.Core` **2.14.1**, import `Humanizer`; this pure formatting example has no external service.

```csharp
using System;
using System.Globalization;
using Humanizer;

public static class BatchLabel
{
    public static string Describe(int fileCount)
    {
        if (fileCount < 0)
            throw new ArgumentOutOfRangeException(nameof(fileCount));
        string count = fileCount.ToWords(CultureInfo.GetCultureInfo("en-US"));
        return $"{count} {(fileCount == 1 ? "file" : "files")} queued";
    }
}
```

This is a declared dependency example, not an instruction to install it. Keep machine-readable data numeric; localized display strings are not stable identifiers or serialization contracts.

<a id="dependency-injection"></a>
### Dependency Injection

**Simplest Definition:** Dependency injection supplies a component's collaborators from outside instead of constructing them internally.

**How to Explain in an Interview:** I use constructor injection to make dependencies visible and allow implementations to be substituted at a composition root. The important part is lifetime compatibility: a singleton cannot safely capture a scoped service such as a request DbContext. Scoped services usually live for one web request, while transient services are created when resolved. The container also disposes instances it owns. The trade-off is indirection and configuration, so I avoid creating interfaces solely to satisfy the container when a concrete dependency is already clear and stable.

**Real-World Analogy or Example:** A report service receives a clock, allowing a test to control today's date.

**Implementation Details:** .NET 8 Web SDK/ASP.NET Core 8 shared framework; DI APIs are provided by that framework. No separate package.

```csharp
using System;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

var builder = WebApplication.CreateBuilder(args);
builder.Host.UseDefaultServiceProvider(options =>
{
    options.ValidateScopes = true;
    options.ValidateOnBuild = true;
});
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<ReportService>();
var app = builder.Build();
app.MapGet("/report-date", (ReportService service) => service.Today());
app.Run();

public sealed class ReportService(TimeProvider clock)
{
    public DateOnly Today() => DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
}
```

A singleton clock is safe to consume from a scoped service. The reverse dependency direction is unsafe; background singleton workers should create an explicit scope per unit of work rather than retain scoped services.

<a id="configuration"></a>
### Configuration

**Simplest Definition:** Configuration supplies values that vary between environments without changing application code.

**How to Explain in an Interview:** I separate configuration from code and bind related settings to typed options. I validate required values at startup so a bad deployment fails clearly instead of failing halfway through a request. In the default web host, environment-specific configuration and environment variables can override earlier sources. I keep secrets out of source control and avoid dumping configuration into logs. The trade-off is that runtime configuration adds another deployment input, so it needs validation, ownership, and a clear policy for whether values can reload safely.

**Real-World Analogy or Example:** A batch size of zero should stop startup rather than cause a worker to make no progress.

**Implementation Details:** Web SDK/ASP.NET Core 8 shared framework, no extra packages. Required setting: environment variable `Batch__Size`, for example `100`; no settings file is created.

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOptions<BatchOptions>()
    .Bind(builder.Configuration.GetSection("Batch"))
    .Validate(o => o.Size is >= 1 and <= 1000, "Batch size must be 1..1000.")
    .ValidateOnStart();
var app = builder.Build();
app.MapGet("/batch-capacity", (IOptions<BatchOptions> options) =>
    new { options.Value.Size });
app.Run();

public sealed class BatchOptions
{
    public int Size { get; set; }
}
```

The zero default deliberately fails validation if configuration is absent. `IOptions<T>` is not live reload; use snapshot/monitor only when their lifetime and change semantics suit the consumer.

<a id="logging"></a>
### Logging

**Simplest Definition:** Logging records structured events that help explain application behavior and failures.

**How to Explain in an Interview:** I use structured message templates so identifiers and measurements remain searchable fields rather than being buried in formatted text. I choose levels according to operational significance and include enough context to connect an event to a request or job. I avoid secrets, tokens, and unnecessary personal data. Logging is not a substitute for metrics, traces, or returning a correct error response. The trade-off is visibility versus cost and privacy, so I keep high-volume paths concise and define retention and access policies for collected logs.

**Real-World Analogy or Example:** An import warning records a batch identifier and rejected count without logging customers' source rows.

**Implementation Details:** Web SDK/ASP.NET Core 8 shared framework, no extra package; host DI supplies `ILogger<T>`.

```csharp
using System;
using Microsoft.Extensions.Logging;

public sealed class ImportReporter(ILogger<ImportReporter> logger)
{
    public void Complete(Guid batchId, int accepted, int rejected)
    {
        if (batchId == Guid.Empty || accepted < 0 || rejected < 0)
            throw new ArgumentException("Invalid import summary.");
        using var scope = logger.BeginScope("Batch {BatchId}", batchId);
        if (rejected > 0)
            logger.LogWarning("Import completed: {Accepted} accepted, {Rejected} rejected",
                accepted, rejected);
        else
            logger.LogInformation("Import completed: {Accepted} accepted", accepted);
    }
}
```

Provider configuration determines whether scopes are exported. Logging an exception internally does not justify returning its message or stack trace to an HTTP caller.

<a id="aspnet-core"></a>
## 12.2 ASP.NET Core

**Simplest Definition:** ASP.NET Core is .NET's framework for hosting HTTP applications and composing request-processing pipelines.

**How to Explain in an Interview:** I describe ASP.NET Core as a host plus an ordered pipeline of middleware and endpoints. The host manages configuration, dependency injection, logging, and application lifetime. Middleware handles cross-cutting request concerns, while endpoints implement specific HTTP contracts. Controllers and Minimal APIs are alternative endpoint styles rather than different servers. I choose based on team conventions and application complexity. The trade-off is that framework defaults simplify common work, but ordering, request scopes, cancellation, validation, and error mapping still need deliberate design to produce a reliable API.

**Real-World Analogy or Example:** A readiness endpoint returns a clear status while exception middleware protects unrelated endpoints from leaking stack traces.

**Implementation Details:** All examples in this category independently require Web SDK/ASP.NET Core 8; no additional packages unless stated.

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.MapGet("/health/live", () => Results.Ok(new { Status = "alive" }));
app.Run();
```

This is liveness, not proof that a database or downstream service is ready. Configure trusted TLS termination/HTTPS for deployment; do not expose internal health dependency details publicly.

```mermaid
flowchart LR
    Request --> Errors[Exception handling]
    Errors --> Routing[Routing]
    Routing --> Authentication
    Authentication --> Authorization
    Authorization --> Endpoint[Endpoint and request scope]
    Endpoint --> Response
```

<a id="web-api"></a>
### Web API

**Simplest Definition:** A Web API exposes application capabilities through HTTP resources, methods, and representations.

**How to Explain in an Interview:** I design an API around a stable contract rather than exposing database tables directly. HTTP methods communicate intent, status codes distinguish outcomes, and request models limit what clients can supply. I propagate request cancellation into asynchronous dependencies and use consistent Problem Details for expected errors. I would also discuss pagination, idempotency, and versioning where they matter. The trade-off is that a clean public contract requires mapping code, but it protects clients from internal schema changes and prevents accidental exposure of fields they should never control.

**Real-World Analogy or Example:** A quote endpoint validates quantity and returns a calculated quote, not the entire pricing table.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program; pure calculation needs no database or cancellation token.

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.MapGet("/quotes/{quantity:int}", (int quantity) =>
    quantity is < 1 or > 100
        ? Results.Problem(statusCode: 400, title: "Quantity must be 1..100.")
        : Results.Ok(new { Quantity = quantity, Total = quantity * 12.50m }));
app.Run();
```

The route constraint rejects non-integers as unmatched routes, normally 404; range validation returns 400. Public quoting is intentional; order placement would need separate authorization, persistence, and concurrency controls.

<a id="controllers"></a>
### Controllers

**Simplest Definition:** Controllers group HTTP actions and apply MVC conventions, binding, validation, and filters.

**How to Explain in an Interview:** I use controllers when a team benefits from grouped actions, conventions, and the MVC filter pipeline. The controller should translate between HTTP and application operations rather than contain transaction logic or complex business rules. ApiController enables helpful API conventions, including automatic validation responses for invalid models. Dependency injection supplies collaborators through constructors. Compared with Minimal APIs, controllers add ceremony but can make large convention-driven APIs easier to organize. Neither style removes the need to define authorization, cancellation, safe response models, or meaningful status codes.

**Real-World Analogy or Example:** A shipping controller translates a parcel request into a quote without owning warehouse persistence.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program with a controller in the same example.

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

[ApiController]
[Route("shipping")]
public sealed class ShippingController : ControllerBase
{
    [HttpGet("quote")]
    public ActionResult<Quote> Get([FromQuery] decimal weightKg)
    {
        if (weightKg <= 0m || weightKg > 30m)
            return BadRequest(new ProblemDetails
                { Title = "Weight must be greater than 0 and at most 30 kg.", Status = 400 });
        return Ok(new Quote(weightKg <= 1m ? 5m : 10m));
    }
}
public sealed record Quote(decimal Amount);
```

No controller instance should be retained beyond its request. Binding errors may return automatic 400 responses before the action executes; keep application validation independent of those conveniences.

<a id="routing"></a>
### Routing

**Simplest Definition:** Routing selects an endpoint by matching the request path, HTTP method, and route constraints.

**How to Explain in an Interview:** I use routes to express resource identity and HTTP methods to express operations on that resource. Constraints help disambiguate endpoint selection, but they are not a complete input-validation mechanism. A value that fails a constraint usually produces no matching route rather than a detailed validation error. I avoid ambiguous templates and use named routes when generating links. The trade-off is that expressive routes improve discoverability, but overly clever templates create brittle contracts and can make versioning or consistent error behavior unnecessarily difficult.

**Real-World Analogy or Example:** `/orders/123` identifies an order; a route constraint should not be mistaken for permission to view it.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program; empty GUID is a domain-invalid identifier despite matching `guid`.

```csharp
using System;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/orders/{id:guid}", (Guid id) =>
    id == Guid.Empty
        ? Results.BadRequest(new { Error = "A nonempty order ID is required." })
        : Results.NotFound()).WithName("GetOrder");
app.Run();
```

No data store is fabricated: valid IDs return 404 in this routing-only sample. A real lookup must apply ownership/tenant filtering, not merely trust possession of the identifier.

<a id="middleware"></a>
### Middleware

**Simplest Definition:** Middleware wraps or short-circuits HTTP processing in an ordered request pipeline.

**How to Explain in an Interview:** I use middleware for concerns that apply across endpoints, such as exception handling, request timing, and security headers. Each component can do work before and after the next component, or stop processing entirely. Ordering matters because earlier middleware wraps later middleware and may need routing or authentication results to exist first. I avoid placing business-specific rules in a global pipeline component. The trade-off is broad reuse, but a badly placed or stateful middleware component can affect every request and introduce subtle lifetime or concurrency bugs.

**Real-World Analogy or Example:** A building's security desk applies to every visitor, while a specific department decides its own business rules.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program; logs timing even if later middleware fails.

```csharp
using System.Diagnostics;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.Use(async (context, next) =>
{
    long started = Stopwatch.GetTimestamp();
    try { await next(context); }
    finally
    {
        app.Logger.LogInformation("Request {TraceId} took {ElapsedMs} ms",
            context.TraceIdentifier, Stopwatch.GetElapsedTime(started).TotalMilliseconds);
    }
});
app.MapGet("/ping", () => "pong");
app.Run();
```

Do not capture request-scoped services in long-lived middleware constructors; resolve per request through `InvokeAsync` parameters or request services. Never buffer arbitrary bodies or log credentials to measure requests.

<a id="model-binding"></a>
### Model Binding

**Simplest Definition:** Model binding converts route, query, header, form, or body values into endpoint parameters and request models.

**How to Explain in an Interview:** I treat binding as parsing, not as proof that a request is valid or authorized. I prefer explicit sources when a contract might be ambiguous and use dedicated request types to avoid over-posting persistence entities. Conversion failures and missing required values should have predictable client errors. After binding, I still enforce ranges and cross-field business rules. The trade-off is convenience versus hidden conventions, so I document where each value comes from and avoid request models whose shape lets clients control server-owned fields.

**Real-World Analogy or Example:** Parsing `pageSize=50` into an integer does not mean a client should be allowed to request a million rows.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program; explicitly binds a query value and returns normalized metadata.

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/search", ([FromQuery(Name = "q")] string? query,
    [FromQuery] int? pageSize) =>
{
    int take = pageSize ?? 20;
    if (string.IsNullOrWhiteSpace(query) || query.Trim().Length > 80 ||
        take is < 1 or > 100)
        return Results.BadRequest(new { Error = "Provide q and pageSize 1..100." });
    return Results.Ok(new { Query = query.Trim(), PageSize = take });
});
app.Run();
```

Malformed numeric query values fail binding before the delegate. Metadata output is not a database search; a real search needs stable pagination and parameterized provider queries.

<a id="model-validation"></a>
### Model Validation

**Simplest Definition:** Model validation checks whether parsed input satisfies the application's declared rules.

**How to Explain in an Interview:** I distinguish syntactic validation at the HTTP boundary from domain invariants that must hold regardless of the caller. Attributes are useful for required fields and ranges, while cross-field rules may need custom validation or domain methods. ApiController automatically returns validation errors for invalid models, but Minimal APIs in this baseline require explicit validation. I avoid relying on a UI check because clients can bypass it. The trade-off is some repeated defensive checking, balanced against keeping both the public contract and internal model safe.

**Real-World Analogy or Example:** A reservation must have a positive guest count even when created by a background job rather than a browser.

**Implementation Details:** Web SDK/ASP.NET Core 8; DataAnnotations and MVC are in the shared framework.

```csharp
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

public sealed class ReservationRequest
{
    [Required, StringLength(80, MinimumLength = 1)]
    public string Name { get; init; } = "";
    [Range(1, 12)]
    public int Guests { get; init; }
}

[ApiController]
[Route("reservation-quotes")]
public sealed class ReservationController : ControllerBase
{
    [HttpPost]
    public IActionResult Quote([FromBody] ReservationRequest request) =>
        Ok(new { EstimatedAmount = request.Guests * 25m });
}
```

This calculates a quote and does not reserve capacity. Attributes do not enforce database uniqueness or protect internal callers; required strings and business normalization still deserve explicit domain rules.

<a id="filters"></a>
### Filters

**Simplest Definition:** MVC filters run at defined stages around controller actions and results.

**How to Explain in an Interview:** I use filters for cross-cutting behavior tied specifically to MVC actions, such as recording action outcomes or applying a consistent action-level convention. Middleware operates around the broader HTTP pipeline, while filters have controller and action context. Filter order and short-circuiting affect which later stages execute. I would not use an action filter as a substitute for established authentication and authorization handlers. The trade-off is precise MVC integration, but filters can hide behavior if they are overused or if the same rule is duplicated across layers.

**Real-World Analogy or Example:** A controller timing filter is like a stopwatch around one department's work, not the entire building's visitor journey.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program with a stateless, DI-created action filter.

```csharp
using System.Diagnostics;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<ActionTiming>();
builder.Services.AddControllers(options => options.Filters.AddService<ActionTiming>());
var app = builder.Build();
app.MapControllers();
app.Run();

public sealed class ActionTiming(ILogger<ActionTiming> logger) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(
        ActionExecutingContext context, ActionExecutionDelegate next)
    {
        long start = Stopwatch.GetTimestamp();
        try { await next(); }
        finally { logger.LogInformation("Action took {Ms} ms",
            Stopwatch.GetElapsedTime(start).TotalMilliseconds); }
    }
}
[ApiController, Route("filter-demo")]
public sealed class DemoController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new { Status = "ready" });
}
```

This measures action execution, not response serialization or network transfer. Avoid mutable per-request instance fields on reusable filters, and do not swallow exceptions as successful responses.

<a id="minimal-apis"></a>
### Minimal APIs

**Simplest Definition:** Minimal APIs map HTTP routes directly to handlers with lightweight binding and dependency injection.

**How to Explain in an Interview:** I use Minimal APIs when a small, explicit endpoint is easier to understand than a controller convention. They still use the same ASP.NET Core hosting, routing, authentication, and dependency injection infrastructure. As the application grows, I group endpoints and move business rules into services rather than letting Program become the entire application. In .NET 8 I handle request validation explicitly instead of assuming controller validation behavior. The trade-off is reduced ceremony, but consistency around errors, authorization, documentation, and validation becomes a team responsibility.

**Real-World Analogy or Example:** A small unit-conversion service needs clear input and output contracts, not an elaborate controller hierarchy.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program; bounded arithmetic and explicit validation.

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var conversions = app.MapGroup("/conversions");
conversions.MapPost("/celsius", (Temperature request) =>
{
    if (request.Celsius is < -273.15m or > 1000000m)
        return Results.ValidationProblem(new System.Collections.Generic.Dictionary<
            string, string[]> { ["celsius"] = ["Temperature outside supported range."] });
    return Results.Ok(new { Fahrenheit = request.Celsius * 9m / 5m + 32m });
});
app.Run();

public sealed record Temperature(decimal Celsius);
```

Missing JSON numeric properties can receive defaults; use nullable required fields or explicit presence validation when zero is not an acceptable default. This public conversion endpoint stores no protected data.

<a id="database-integration"></a>
## 12.3 Database Integration

**Simplest Definition:** Database integration translates application operations into durable reads and writes with explicit consistency rules.

**How to Explain in an Interview:** I choose a data-access approach according to the query complexity, change-tracking needs, and control the application requires. ADO.NET exposes low-level commands, Dapper maps SQL results, and EF Core adds a model and unit-of-work behavior. None removes the need to parameterize values, dispose resources, propagate cancellation, and design indexes. I define the transaction boundary around a business operation rather than around arbitrary repository calls. The trade-off is convenience versus control, and I verify behavior against the actual provider instead of assuming every database behaves identically.

**Real-World Analogy or Example:** A stock decrement must succeed only when the requested quantity is still available at update time.

**Implementation Details:** .NET 8 SDK, NuGet `Microsoft.Data.Sqlite` **8.0.x**, provider SQLite. Existing schema: `Stock(Sku TEXT PRIMARY KEY, Quantity INTEGER NOT NULL CHECK(Quantity >= 0))`. The caller supplies a trusted local connection string such as the non-secret placeholder `Data Source=<approved-local-database-path>`.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Data.Sqlite;

public static class StockStore
{
    public static async Task<bool> ReserveAsync(string connectionString,
        string sku, int quantity, CancellationToken cancellationToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(sku);
        if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity));
        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = connection.CreateCommand();
        command.CommandText = """
            UPDATE Stock SET Quantity = Quantity - @quantity
            WHERE Sku = @sku AND Quantity >= @quantity;
            """;
        command.Parameters.AddWithValue("@sku", sku);
        command.Parameters.AddWithValue("@quantity", quantity);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }
}
```

Zero affected rows means missing SKU or insufficient stock; distinguish only if the contract needs it. SQLite's async ADO.NET methods largely execute synchronously because SQLite lacks async I/O; cancellation is not a hard execution deadline.

| Approach | Strength | Responsibility retained by caller |
|---|---|---|
| ADO.NET | Full command and reader control | Mapping, SQL, disposal |
| Dapper | Explicit SQL with lightweight mapping | SQL, schema compatibility, transactions |
| EF Core | Change tracking and LINQ translation | Query shape, context lifetime, concurrency |

<a id="ado-net"></a>
### ADO.NET

**Simplest Definition:** ADO.NET provides provider-specific connections, commands, parameters, transactions, and readers for database access.

**How to Explain in an Interview:** I use ADO.NET when I need direct control over SQL execution and result reading without an object mapper. I open the connection late, parameterize every input value, and dispose the reader, command, and connection deterministically. I check for missing rows and database nulls explicitly because the reader does not invent domain semantics. Cancellation is passed to the provider, although actual responsiveness depends on that provider. The trade-off is predictable low-level control at the cost of more mapping code and greater responsibility for schema compatibility.

**Real-World Analogy or Example:** Reading one product's name should return absence distinctly from an empty name or a database error.

**Implementation Details:** .NET 8 SDK, NuGet `Microsoft.Data.Sqlite` 8.0.x, SQLite provider. Existing schema: `Products(Id INTEGER PRIMARY KEY, Name TEXT NOT NULL)`. Connection string is a trusted caller argument.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Data.Sqlite;

public static class ProductReader
{
    public static async Task<string?> FindNameAsync(string connectionString,
        long id, CancellationToken cancellationToken)
    {
        if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = connection.CreateCommand();
        command.CommandText = "SELECT Name FROM Products WHERE Id = @id;";
        command.Parameters.Add("@id", SqliteType.Integer).Value = id;
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) return null;
        return reader.GetString(0);
    }
}
```

`GetString` would fail on SQL NULL, so `NOT NULL` is part of the stated contract. Do not concatenate identifiers or values from user input; dynamic identifiers need a strict allowlist. Provider errors belong in internal logs, not raw HTTP responses.

<a id="entity-framework-core"></a>
### Entity Framework Core

**Simplest Definition:** EF Core maps .NET models to relational data and coordinates querying and tracked changes.

**How to Explain in an Interview:** I use EF Core when its model, LINQ translation, and change tracking simplify a business application's persistence. I still inspect generated SQL and query counts because an object-oriented expression can produce an expensive database query. Tracking is useful for updates, while read-only queries often benefit from projection and no tracking. A context represents a short unit of work, not a global cache. The trade-off is higher productivity with provider-aware abstraction, but I remain responsible for indexes, schema changes, transaction boundaries, and optimistic concurrency.

**Real-World Analogy or Example:** Rename a catalog item by loading the tracked row, changing its name, and saving once.

**Implementation Details:** .NET 8 SDK, NuGet `Microsoft.EntityFrameworkCore.Sqlite` **8.0.x** (includes EF Core dependencies), SQLite provider. Caller supplies options configured with `UseSqlite(trustedConnectionString)` and an existing `Products` schema matching this model.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

public sealed class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
}
public sealed class CatalogDb(DbContextOptions<CatalogDb> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
}
public static class CatalogWriter
{
    public static async Task<bool> RenameAsync(CatalogDb db, int id,
        string name, CancellationToken cancellationToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        if (id <= 0 || name.Trim().Length > 100)
            throw new ArgumentException("Invalid product input.");
        var product = await db.Products.SingleOrDefaultAsync(
            p => p.Id == id, cancellationToken);
        if (product is null) return false;
        product.Name = name.Trim();
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
```

The caller/container owns disposal of the injected context. This has last-writer-wins behavior; add a configured concurrency token and handle `DbUpdateConcurrencyException` for competing edits. `HasMaxLength` alone would not enforce SQLite string lengths.

<a id="dbcontext"></a>
### DbContext

**Simplest Definition:** A DbContext is EF Core's short-lived session for model access, tracking, and saving a unit of work.

**How to Explain in an Interview:** I treat DbContext as a scoped unit of work with identity tracking, not as a thread-safe shared database connection. In ASP.NET Core, AddDbContext registers it as scoped by default, which usually aligns with one request. I await each operation before starting another operation on the same instance. Background workers create their own scope or use a context factory. The trade-off is convenient coordinated changes within a scope, but long-lived contexts accumulate tracked state and can return stale entities or cause concurrency and memory problems.

**Real-World Analogy or Example:** A request creates one context to coordinate its work; two parallel jobs need two contexts.

**Implementation Details:** Web SDK/ASP.NET Core 8; NuGet `Microsoft.EntityFrameworkCore.Sqlite` 8.0.x. Required connection string: configuration `ConnectionStrings:Catalog` or environment variable `ConnectionStrings__Catalog`; use an approved SQLite file. Existing schema: `Products(Id, Name)`.

```csharp
using System;
using System.Threading;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
string connectionString = builder.Configuration.GetConnectionString("Catalog")
    ?? throw new InvalidOperationException("Catalog connection string required.");
builder.Services.AddDbContext<CatalogDb>(options => options.UseSqlite(connectionString));
var app = builder.Build();
app.MapGet("/catalog-count", async (CatalogDb db, CancellationToken ct) =>
    new { Count = await db.Products.CountAsync(ct) });
app.Run();

public sealed class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
}
public sealed class CatalogDb(DbContextOptions<CatalogDb> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
}
```

DI disposes the scoped context; do not dispose it manually in the handler or capture it in a singleton. The public count is a demonstration, not an authorized catalog administration API. Do not automatically migrate production databases during startup.

<a id="dbset"></a>
### DbSet

**Simplest Definition:** A DbSet is an EF Core entry point for querying and tracking entities of a model type.

**How to Explain in an Interview:** I think of DbSet as a query and tracking surface rather than an in-memory list or an immediate database command. Adding an entity usually marks it as Added; SaveChanges performs the insert later. Query execution is often deferred until an operation such as ToListAsync or SingleAsync materializes results. I keep those boundaries visible so I can reason about round trips and failures. The trade-off is a convenient collection-like API, but confusing tracked state with persisted state can lead to incorrect assumptions about durability.

**Real-World Analogy or Example:** Adding an item to an outgoing mail tray is not the same as the postal service accepting it.

**Implementation Details:** .NET 8 SDK, NuGet `Microsoft.EntityFrameworkCore.Sqlite` 8.0.x; caller-owned SQLite context configured through options. Existing `Tags(Id INTEGER PRIMARY KEY, Name TEXT NOT NULL)` table with generated IDs.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

public sealed class Tag
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
}
public sealed class TagDb(DbContextOptions<TagDb> options) : DbContext(options)
{
    public DbSet<Tag> Tags => Set<Tag>();
}
public static class TagWriter
{
    public static async Task<int> CreateAsync(
        TagDb db, string name, CancellationToken cancellationToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        if (name.Trim().Length > 50)
            throw new ArgumentOutOfRangeException(nameof(name));
        var tag = new Tag { Name = name.Trim() };
        db.Tags.Add(tag);
        await db.SaveChangesAsync(cancellationToken);
        return tag.Id;
    }
}
```

`Add` needs no async call here; most value generation is local until saving. If names must be unique, enforce that with a database unique index and map conflicts safely instead of relying on a check-then-insert race.

<a id="migrations"></a>
### Migrations

**Simplest Definition:** Migrations version database schema changes so they can be reviewed and deployed deliberately.

**How to Explain in an Interview:** I use migrations to describe how the database schema moves between model versions, but I review the generated operations rather than treating them as automatically safe. Renaming a column is different from dropping and recreating it, and large tables can make apparently small changes expensive. I prefer reviewed deployment scripts and controlled rollout with backups and compatibility planning. Down migrations are not guaranteed to recover lost data. The trade-off is repeatable schema evolution, but production safety still requires operational review, testing, and a deployment strategy.

**Real-World Analogy or Example:** Adding a required column may need a backfill and staged deployment so older application instances keep working.

**Implementation Details:** .NET 8 SDK; NuGet `Microsoft.EntityFrameworkCore.Sqlite` 8.0.x. Tool-generated migration workflows additionally require `Microsoft.EntityFrameworkCore.Design` 8.0.x and the matching `dotnet-ef` tool; neither is installed here. This complete illustrative migration targets SQLite and defines its own new table.

```csharp
using Microsoft.EntityFrameworkCore.Migrations;

public sealed class AddCustomerCodes : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "CustomerCodes",
            columns: table => new
            {
                Id = table.Column<int>(type: "INTEGER", nullable: false)
                    .Annotation("Sqlite:Autoincrement", true),
                Code = table.Column<string>(type: "TEXT", nullable: false)
            },
            constraints: table => table.PrimaryKey("PK_CustomerCodes", x => x.Id));
        migrationBuilder.CreateIndex(
            name: "IX_CustomerCodes_Code",
            table: "CustomerCodes",
            column: "Code",
            unique: true);
    }
    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropTable(name: "CustomerCodes");
}
```

Normal tooling also generates migration identifiers, context metadata, and a model snapshot; this operation class alone is not a discoverable migration history. No schema operation runs here. Review provider-specific SQL; SQLite does not support EF's usual idempotent migration scripts. Never run migrations automatically against production on web startup. `Down` drops data, not merely code.

<a id="linq-to-entities"></a>
### LINQ to Entities

**Simplest Definition:** LINQ to Entities builds expressions that EF Core translates into database queries.

**How to Explain in an Interview:** I distinguish an IQueryable expression from an already materialized in-memory sequence. Before materialization, supported operations are translated by the database provider, so filtering, ordering, and projection can happen on the server. I project only the columns needed and use a stable order for pagination. Unsupported expressions may fail translation rather than run efficiently in memory. The trade-off is type-safe query composition, but I still inspect generated SQL, provider limitations, and indexes, especially when joins, navigation properties, or large result sets are involved.

**Real-World Analogy or Example:** Ask the warehouse for the next twenty labeled boxes instead of shipping its entire inventory to your desk.

**Implementation Details:** .NET 8 SDK, NuGet `Microsoft.EntityFrameworkCore.Sqlite` 8.0.x. SQLite context supplied with `UseSqlite` options; existing `Products(Id, Name)` table.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

public sealed class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
}
public sealed record ProductSummary(int Id, string Name);
public sealed class SearchDb(DbContextOptions<SearchDb> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
}
public static class ProductSearch
{
    public static Task<List<ProductSummary>> NextAsync(SearchDb db,
        int afterId, int take, CancellationToken cancellationToken)
    {
        if (afterId < 0 || take is < 1 or > 100)
            throw new ArgumentOutOfRangeException(nameof(take));
        return db.Products.AsNoTracking().Where(p => p.Id > afterId)
            .OrderBy(p => p.Id).Take(take)
            .Select(p => new ProductSummary(p.Id, p.Name))
            .ToListAsync(cancellationToken);
    }
}
```

This keyset pagination assumes positive monotonically ordered IDs, not a consistent snapshot across pages. Avoid calling `AsEnumerable` before filtering large data sets; that moves subsequent work into the application process.

<a id="dapper"></a>
### Dapper

**Simplest Definition:** Dapper maps parameterized SQL results to .NET objects without providing EF-style change tracking.

**How to Explain in an Interview:** I choose Dapper when explicit SQL is valuable and I want lightweight mapping rather than manually reading every column. It does not manage migrations, track entity changes, or define transaction boundaries for me. I still own connection lifetime, cancellation, SQL correctness, and parameterization. I use CommandDefinition when I need a cancellation token and keep result shapes aligned with selected columns. The trade-off is direct query control and less abstraction, but more handwritten SQL and provider-specific behavior for the team to maintain and test.

**Real-World Analogy or Example:** A reporting query selects a deliberately shaped row without loading an entire tracked domain graph.

**Implementation Details:** .NET 8 SDK; NuGet `Dapper` **2.1.x** and `Microsoft.Data.Sqlite` **8.0.x**; actual provider is SQLite. Existing `Products(Id INTEGER PRIMARY KEY, Name TEXT NOT NULL)`.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Dapper;
using Microsoft.Data.Sqlite;

public sealed class ProductRow
{
    public long Id { get; set; }
    public string Name { get; set; } = "";
}
public static class ProductQuery
{
    public static async Task<ProductRow?> FindAsync(string connectionString,
        long id, CancellationToken cancellationToken)
    {
        if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var command = new CommandDefinition(
            "SELECT Id, Name FROM Products WHERE Id = @Id;",
            new { Id = id }, cancellationToken: cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<ProductRow>(command);
    }
}
```

Dapper parameterizes values, not table names or SQL fragments. SQLite async/cancellation limitations still apply. An update made through Dapper does not synchronize objects already tracked in an EF context.

<a id="transactions"></a>
### Transactions

**Simplest Definition:** A transaction commits related database changes together or rolls them back together.

**How to Explain in an Interview:** I put a transaction around the smallest business operation that must be atomic, such as transferring a quantity between two stock bins. EF Core already wraps a supported SaveChanges operation in a transaction, so I add an explicit transaction only when several operations must share a boundary. Isolation and concurrency still matter because atomicity alone does not prevent every race. The trade-off is stronger consistency at the cost of locks, contention, and retry complexity. External HTTP calls are not automatically included in a database transaction.

**Real-World Analogy or Example:** Moving stock must not subtract from one bin while failing to add to the other.

**Implementation Details:** .NET 8 SDK, NuGet `Microsoft.Data.Sqlite` 8.0.x; SQLite schema `Bins(Id INTEGER PRIMARY KEY, Quantity INTEGER NOT NULL CHECK(Quantity BETWEEN 0 AND 1000000))`. The transaction uses two bounded, conditional updates and rolls back on early return/disposal.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Data.Sqlite;

public static class BinTransfer
{
    public static async Task<bool> MoveAsync(string connectionString,
        int from, int to, int quantity, CancellationToken cancellationToken)
    {
        if (from <= 0 || to <= 0 || from == to || quantity is < 1 or > 1000000)
            throw new ArgumentException("Invalid transfer.");
        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        using var transaction = connection.BeginTransaction();
        await using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.Parameters.AddWithValue("@q", quantity);
        var id = command.Parameters.Add("@id", SqliteType.Integer);
        command.CommandText =
            "UPDATE Bins SET Quantity = Quantity - @q WHERE Id = @id AND Quantity >= @q;";
        id.Value = from;
        if (await command.ExecuteNonQueryAsync(cancellationToken) != 1) return false;
        command.CommandText = """
            UPDATE Bins SET Quantity = Quantity + @q
            WHERE Id = @id AND Quantity <= 1000000 - @q;
            """;
        id.Value = to;
        if (await command.ExecuteNonQueryAsync(cancellationToken) != 1) return false;
        await transaction.CommitAsync(cancellationToken);
        return true;
    }
}
```

SQLite serializes writers and may report busy/locked errors. Retry the entire transaction only under a bounded policy; uncertain commit outcomes need a persisted operation ID before retrying. Do not keep a transaction open while calling payment or other network services.

<a id="security"></a>
## 12.4 Security

**Simplest Definition:** Application security protects identities, permissions, data, and operations across trust boundaries.

**How to Explain in an Interview:** I separate proving who the caller is from deciding what that caller may do. Authentication establishes a trusted principal, and authorization evaluates policies against that principal and the requested resource. I also validate input, minimize exposed data, use parameterized database access, and return safe errors. Tokens and HTTPS do not replace ownership checks or secure configuration. The trade-off is that each control adds configuration and operational responsibility, but relying on a single mechanism leaves gaps between transport security, identity, permissions, and business rules.

**Real-World Analogy or Example:** A signed badge may identify a contractor, but it does not grant access to every customer's invoice.

**Implementation Details:** Web SDK/ASP.NET Core 8, no extra packages. This independent resource-authorization handler consumes a principal already validated by framework authentication; it does not parse or trust client-supplied identity headers.

```csharp
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;

public sealed record Invoice(string TenantId, string OwnerSubject);
public sealed class ReadInvoice : IAuthorizationRequirement { }

public sealed class InvoiceAuthorization : AuthorizationHandler<ReadInvoice, Invoice>
{
    protected override Task HandleRequirementAsync(AuthorizationHandlerContext context,
        ReadInvoice requirement, Invoice resource)
    {
        ClaimsIdentity? identity = context.User.Identity as ClaimsIdentity;
        if (identity?.IsAuthenticated == true &&
            !string.IsNullOrWhiteSpace(resource.TenantId) &&
            !string.IsNullOrWhiteSpace(resource.OwnerSubject) &&
            context.User.FindFirst("tenant_id")?.Value == resource.TenantId &&
            context.User.FindFirst("sub")?.Value == resource.OwnerSubject)
            context.Succeed(requirement);
        return Task.CompletedTask;
    }
}
```

Register this stateless handler with `IAuthorizationHandler`, authenticate first, load the invoice using a tenant-safe query, then call `IAuthorizationService.AuthorizeAsync(user, invoice, new ReadInvoice())`. Missing/mismatched claims deny access; claim names and issuers must match the trusted provider's contract.

| Mechanism | Answers | Does not establish by itself |
|---|---|---|
| Authentication | Who is this caller? | Resource permission |
| Authorization | May this caller do this? | Token authenticity |
| OAuth 2.0 | What delegated access is granted? | A standard login identity |
| OpenID Connect | Who signed in to this client? | API permission for every resource |
| JWT | How are claims represented and signed? | Confidentiality or automatic trust |

<a id="authentication"></a>
### Authentication

**Simplest Definition:** Authentication verifies credentials or a token and creates a trusted caller identity.

**How to Explain in an Interview:** I normally delegate credential handling to a trusted identity provider and configure the API to validate access tokens. A token must pass signature, issuer, audience, and lifetime checks before claims are usable. The authentication middleware creates the principal; authorization then decides access separately. An absent or invalid bearer token should result in a challenge, not an anonymous success path. The trade-off is dependence on correct provider metadata and key rotation, but this is safer and easier to operate than implementing a custom password or token protocol.

**Real-World Analogy or Example:** An API accepts a badge only when the trusted issuer signed it for this API and it has not expired.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program; NuGet `Microsoft.AspNetCore.Authentication.JwtBearer` **8.0.x**. Required configuration: `Identity:Authority` (placeholder `https://identity.example.invalid/tenant`) and `Identity:Audience` (placeholder `catalog-api`), replaced with trusted provider metadata authority/exact issuer and registered API audience. No secrets or tokens are embedded.

```csharp
using System;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
string authority = builder.Configuration["Identity:Authority"]
    ?? throw new InvalidOperationException("Identity authority required.");
string audience = builder.Configuration["Identity:Audience"]
    ?? throw new InvalidOperationException("Identity audience required.");
if (!Uri.TryCreate(authority, UriKind.Absolute, out var uri) ||
    uri.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(audience))
    throw new InvalidOperationException("Trusted HTTPS authority and audience required.");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = authority;
        options.Audience = audience;
        options.RequireHttpsMetadata = true;
        options.IncludeErrorDetails = false;
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true, ValidIssuer = authority,
            ValidateAudience = true, ValidAudience = audience,
            ValidateIssuerSigningKey = true, RequireSignedTokens = true,
            ValidateLifetime = true, RequireExpirationTime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/identity", (ClaimsPrincipal caller) =>
    string.IsNullOrWhiteSpace(caller.FindFirst("sub")?.Value)
        ? Results.Forbid()
        : Results.Ok(new { Subject = caller.FindFirst("sub")!.Value }))
    .RequireAuthorization();
app.Run();
```

The real provider must publish reachable HTTPS discovery/JWKS metadata; issuer text must match exactly. Invalid/missing configuration never grants access. Configure hosting HTTPS certificates, do not log bearer tokens, and keep production on patched dependencies. Authentication alone does not grant access to another person's records.

<a id="authorization"></a>
### Authorization

**Simplest Definition:** Authorization checks whether an authenticated caller may perform a particular operation on a resource.

**How to Explain in an Interview:** I use authorization policies for permissions and resource handlers for decisions involving ownership or tenant membership. A route identifier is not proof of permission, even if it is difficult to guess. I evaluate the authenticated principal against server-loaded resource data rather than accepting owner fields from the request. A valid identity without permission receives a forbidden result, while missing authentication receives a challenge. The trade-off is more explicit policy code, but it prevents broad role checks from accidentally allowing access to every record in a multi-tenant system.

**Real-World Analogy or Example:** A support agent can read only tickets in the tenant assigned to their trusted identity.

**Implementation Details:** Web SDK/ASP.NET Core 8, no extra packages. Defined types form an independent resource handler; configured authentication must validate the principal before invoking it.

```csharp
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;

public sealed record Ticket(string TenantId);
public sealed class ReadTicket : IAuthorizationRequirement { }

public sealed class TicketHandler : AuthorizationHandler<ReadTicket, Ticket>
{
    protected override Task HandleRequirementAsync(AuthorizationHandlerContext context,
        ReadTicket requirement, Ticket resource)
    {
        if (context.User.Identity?.IsAuthenticated == true &&
            context.User.HasClaim("permission", "tickets.read") &&
            !string.IsNullOrWhiteSpace(resource.TenantId) &&
            context.User.FindFirst("tenant_id")?.Value == resource.TenantId)
            context.Succeed(requirement);
        return Task.CompletedTask;
    }
}
```

Register `TicketHandler` as an `IAuthorizationHandler`, load a server-owned `Ticket`, and pass both it and `ReadTicket` to `IAuthorizationService`. A stateless handler may be singleton; a handler consuming a scoped DbContext must not be singleton. Consider returning 404 instead of 403 when resource existence itself is sensitive.

<a id="jwt-tokens"></a>
### JWT Tokens

**Simplest Definition:** A JWT is a compact claims format whose signature can establish integrity when validated against trusted keys and rules.

**How to Explain in an Interview:** I do not equate decoding a JWT with validating it. The API must verify the signature against a trusted issuer's key, validate issuer and audience, and enforce expiration and other lifetime rules. I also restrict acceptable algorithms according to the provider contract. A signed JWT is generally readable, so I avoid putting secrets in its payload. The trade-off is efficient local verification, but revocation is not immediate by default and key rotation, clock skew, token scope, and short lifetimes still require careful design.

**Real-World Analogy or Example:** Reading a printed certificate is easy; proving its signature and intended recipient is the security-critical step.

**Implementation Details:** .NET 8 SDK; NuGet `System.IdentityModel.Tokens.Jwt` **8.x** (includes IdentityModel token types). Independent offline RS256 validation helper. Caller must supply the exact configured HTTPS issuer, API audience, and an `RsaSecurityKey` created from a trusted issuer public key obtained out-of-band—not a key named by an untrusted token.

```csharp
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;

public static class AccessTokenValidator
{
    public static ClaimsPrincipal Validate(string encodedToken,
        string trustedIssuer, string expectedAudience, RsaSecurityKey trustedPublicKey)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(encodedToken);
        ArgumentException.ThrowIfNullOrWhiteSpace(expectedAudience);
        ArgumentNullException.ThrowIfNull(trustedPublicKey);
        if (!Uri.TryCreate(trustedIssuer, UriKind.Absolute, out var issuer) ||
            issuer.Scheme != Uri.UriSchemeHttps)
            throw new ArgumentException("Configured HTTPS issuer required.");
        var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
        return handler.ValidateToken(encodedToken, new TokenValidationParameters
        {
            ValidateIssuer = true, ValidIssuer = trustedIssuer,
            ValidateAudience = true, ValidAudience = expectedAudience,
            ValidateIssuerSigningKey = true, IssuerSigningKey = trustedPublicKey,
            RequireSignedTokens = true, ValidAlgorithms = [SecurityAlgorithms.RsaSha256],
            ValidateLifetime = true, RequireExpirationTime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        }, out _);
    }
}
```

Validation throws on invalid tokens; the HTTP authentication boundary maps failures to a generic 401, never to a fabricated principal. This single-key teaching helper does not implement rotation, discovery, or revocation; prefer maintained bearer middleware for hosted APIs. Do not send an ID token as an API access token.

<a id="oauth-2"></a>
### OAuth 2.0

**Simplest Definition:** OAuth 2.0 is a framework for granting limited access to resources without sharing the resource owner's password with a client.

**How to Explain in an Interview:** I describe OAuth as delegated access, not as a standard identity protocol. A client requests a scope, an authorization server issues an access token, and the resource server validates the token and enforces the granted permission. For interactive clients I prefer authorization code with PKCE through a maintained library, not implicit flow or a homegrown redirect handler. Access tokens can be opaque or JWTs. The trade-off is flexible delegation, but redirect security, consent, client type, token storage, and permission enforcement must all be configured correctly.

**Real-World Analogy or Example:** A calendar app receives permission to read appointments without learning the user's account password.

**Implementation Details:** Web SDK/ASP.NET Core 8, no extra packages for this scope requirement. It checks a space-delimited OAuth `scope` claim **after** real bearer authentication; use it with a fully configured validation scheme such as the Authentication example.

```csharp
using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;

public sealed class ScopeRequirement(string scope) : IAuthorizationRequirement
{
    public string Scope { get; } = !string.IsNullOrWhiteSpace(scope) && !scope.Contains(' ')
        ? scope : throw new ArgumentException("One scope is required.", nameof(scope));
}
public sealed class ScopeHandler : AuthorizationHandler<ScopeRequirement>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context, ScopeRequirement requirement)
    {
        bool granted = context.User.Identity?.IsAuthenticated == true &&
            context.User.FindAll("scope").Any(claim =>
                claim.Value.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                    .Contains(requirement.Scope, StringComparer.Ordinal));
        if (granted) context.Succeed(requirement);
        return Task.CompletedTask;
    }
}
```

Register the stateless handler and add `new ScopeRequirement("calendar.read")` to a policy requiring authenticated users. Some issuers use `scp` instead; configure the exact trusted claim contract. Substring matching would wrongly accept `calendar.read.all`. This handler performs no login or token acquisition.

<a id="openid-connect"></a>
### OpenID Connect

**Simplest Definition:** OpenID Connect adds standardized user identity and sign-in on top of OAuth 2.0.

**How to Explain in an Interview:** I use OpenID Connect when a web client needs to sign a user in and learn a verified identity. The ID token is intended for that client, while an access token is intended for an API. I rely on middleware to handle state, nonce, correlation, signature validation, and the authorization-code exchange. PKCE protects the code exchange but does not replace HTTPS or client authentication when required. The trade-off is an external identity dependency, balanced against avoiding custom password handling and benefiting from standardized sign-in security.

**Real-World Analogy or Example:** A business portal signs users in through an identity provider, then creates its own protected session cookie.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program; NuGet `Microsoft.AspNetCore.Authentication.OpenIdConnect` **8.0.x**. Cookies are in the shared framework. Required configuration: `Oidc:Authority` = real trusted HTTPS issuer (placeholder `https://identity.example.invalid`), `Oidc:ClientId` = registered web-client ID, `Oidc:ClientSecret` from a secret provider/environment (`Oidc__ClientSecret`), never source control. Register exact HTTPS redirect URI `https://<your-host>/signin-oidc` with the provider.

```csharp
using System;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.OpenIdConnect;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
string Required(string key)
{
    string? value = builder.Configuration[key];
    return !string.IsNullOrWhiteSpace(value)
        ? value : throw new InvalidOperationException($"Missing {key}.");
}
string authority = Required("Oidc:Authority");
if (!Uri.TryCreate(authority, UriKind.Absolute, out var uri) ||
    uri.Scheme != Uri.UriSchemeHttps)
    throw new InvalidOperationException("HTTPS authority required.");
string clientId = Required("Oidc:ClientId");
string clientSecret = Required("Oidc:ClientSecret");
builder.Services.AddAuthentication(options =>
{
    options.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = OpenIdConnectDefaults.AuthenticationScheme;
})
.AddCookie(options =>
{
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
})
.AddOpenIdConnect(options =>
{
    options.Authority = authority;
    options.ClientId = clientId;
    options.ClientSecret = clientSecret;
    options.RequireHttpsMetadata = true;
    options.ResponseType = "code";
    options.UsePkce = true;
    options.SaveTokens = false;
    options.MapInboundClaims = false;
    options.Scope.Clear();
    options.Scope.Add("openid");
    options.Scope.Add("profile");
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = authority,
        ValidateAudience = true, ValidAudience = clientId,
        ValidateIssuerSigningKey = true, RequireSignedTokens = true,
        ValidateLifetime = true, RequireExpirationTime = true,
        ClockSkew = TimeSpan.FromSeconds(30), NameClaimType = "name"
    };
});
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/profile", () => Results.Ok(new { SignedIn = true }))
    .RequireAuthorization();
app.Run();
```

The protected endpoint succeeds only after a real validated sign-in; there is no fallback identity. Configure TLS and persist/protect Data Protection keys for multi-instance cookies. Cookie-authenticated writes need antiforgery protection. Provider issuer text, redirect URIs, trusted proxy settings, logout/session expiry, and remote-failure handling require deployment-specific configuration.

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Web client
    participant I as Identity provider
    B->>W: Request protected page
    W-->>B: Redirect with state, nonce, PKCE challenge
    B->>I: Authenticate and consent
    I-->>B: Authorization code
    B->>W: Callback code and state
    W->>I: Code exchange with PKCE verifier
    I-->>W: ID token and access token
    W->>W: Validate protocol and identity
    W-->>B: Protected session cookie
```

<a id="role-based-authorization"></a>
### Role-Based Authorization

**Simplest Definition:** Role-based authorization grants operations according to trusted role membership.

**How to Explain in an Interview:** I use roles for broad organizational capabilities such as payroll administrator, but I avoid treating a role as permission to access every resource in every tenant. The authentication handler must map the provider's role claim correctly before role checks are meaningful. I combine roles with authentication and resource-specific rules where necessary. Role membership can become stale in long-lived tokens, so revocation requirements influence token lifetime and session design. The trade-off is simple administration, but too many fine-grained roles can become difficult to maintain consistently.

**Real-World Analogy or Example:** A payroll role enables salary administration, while tenant and employee ownership rules constrain which records are visible.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 authorization component; no extra packages. A real bearer/OIDC scheme must first validate identity and set `TokenValidationParameters.RoleClaimType = "roles"` if that is the issuer's actual claim name.

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;

public static class PayrollPolicies
{
    public static IServiceCollection AddPayrollPolicies(this IServiceCollection services)
    {
        services.AddAuthorization(options =>
        {
            options.AddPolicy("PayrollWrite", policy =>
                policy.RequireAuthenticatedUser()
                    .RequireRole("PayrollAdmin")
                    .RequireClaim("permission", "payroll.write"));
        });
        return services;
    }
}
```

Call this from the composition root and apply `RequireAuthorization("PayrollWrite")` or the matching `[Authorize(Policy = ...)]`. This defines a real AND policy, not an authentication scheme or login endpoint. Missing roles/permissions deny access. Multiple roles in one `RequireRole("A", "B")` mean OR, not AND.

<a id="secure-api-development"></a>
### Secure API Development

**Simplest Definition:** Secure API development applies layered controls to input, identity, resource access, error handling, and operational limits.

**How to Explain in an Interview:** I secure an API by defining trust boundaries and applying controls at each one. I authenticate callers, authorize the requested resource, validate input, parameterize database values, and avoid returning internal exception details. I also bound resource consumption and consider abuse cases such as oversized requests and repeated expensive calls. HTTPS protects transport, while CORS is a browser policy rather than an authorization mechanism. The trade-off is additional testing and configuration, but relying only on a token or a hidden endpoint leaves significant business and operational risks.

**Real-World Analogy or Example:** A public checksum endpoint should reject oversized input instead of allocating unlimited memory or exposing exception traces.

**Implementation Details:** Independent Web SDK/ASP.NET Core 8 program, no extra packages. This intentionally public, stateless endpoint demonstrates bounded input and safe failures, not identity or protected data access.

```csharp
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(options =>
    options.Limits.MaxRequestBodySize = 4096);
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.MapPost("/checksum", (ChecksumRequest request) =>
{
    if (string.IsNullOrWhiteSpace(request.Text) || request.Text.Length > 500)
        return Results.Problem(statusCode: 400, title: "Text must contain 1..500 characters.");
    byte[] digest = SHA256.HashData(Encoding.UTF8.GetBytes(request.Text));
    return Results.Ok(new { Sha256 = System.Convert.ToHexString(digest) });
});
app.Run();

public sealed record ChecksumRequest(string? Text);
```

Hashes here are checksums, **not password hashes**. Reverse proxies may have separate body limits; add rate limits for abuse control. Use framework password hashing/identity systems for passwords. For cookie-authenticated state changes add antiforgery; for protected data add a real validated authentication scheme and resource policy.

<a id="architecture"></a>
## 12.5 Architecture

**Simplest Definition:** Architecture organizes responsibilities and dependencies so a system's important guarantees remain understandable as it changes.

**How to Explain in an Interview:** I start architectural discussions with business constraints, expected change, and failure modes rather than choosing a pattern by popularity. I separate domain rules from delivery and persistence concerns, then make the dependency direction explicit. A useful boundary makes a rule easier to test or a component easier to replace without spreading changes everywhere. Every abstraction has a cost, so I prefer the smallest structure that protects real decisions. The trade-off is balancing present simplicity with the ability to evolve without turning every feature into a cross-system rewrite.

**Real-World Analogy or Example:** A valid money amount should remain valid whether it comes from HTTP, a queue, or a batch import.

**Implementation Details:** BCL-only value object defining a genuine domain boundary; this example explicitly supports USD only.

```csharp
using System;

public sealed record UsdAmount
{
    public decimal Value { get; }
    public UsdAmount(decimal value)
    {
        if (value < 0m || decimal.Round(value, 2) != value)
            throw new ArgumentOutOfRangeException(nameof(value));
        Value = value;
    }
    public UsdAmount Add(UsdAmount other)
    {
        ArgumentNullException.ThrowIfNull(other);
        return new UsdAmount(checked(Value + other.Value));
    }
}
```

Do not silently expand this to mixed currencies or arbitrary rounding. Value objects protect local invariants, not authorization, persistence, or concurrent account balances.

```mermaid
flowchart LR
    Web[HTTP adapter] --> UseCases[Application use cases]
    UseCases --> Domain[Domain rules]
    UseCases --> Port[Persistence port]
    Sql[Database adapter] -. implements .-> Port
    Sql --> Database[(Database)]
```

| Pattern | Useful pressure | Warning |
|---|---|---|
| Layers/Clean Architecture | Stable rules, replaceable adapters | Avoid ceremonial projects |
| Repository/UoW | Aggregate boundary, coordinated persistence | EF already provides similar capabilities |
| CQRS | Different read/write needs | Separate databases are optional |
| Mediator | Local dispatch/pipeline consistency | Indirection is not loose coupling by itself |
| Microservices | Independent ownership/deployment | Network and operational costs are real |

<a id="layered-architecture"></a>
### Layered Architecture

**Simplest Definition:** Layered architecture groups presentation, application logic, and data access into distinct responsibilities.

**How to Explain in an Interview:** I use layers to prevent HTTP concerns, business decisions, and database mechanics from becoming one inseparable method. The presentation layer translates requests, the application layer coordinates a use case, and the persistence layer handles storage. I keep rules near the model so background jobs do not bypass them accidentally. Layers can be implemented within one deployable application and do not imply microservices. The trade-off is mapping and navigation overhead, so I avoid pass-through layers that only rename methods without protecting a meaningful responsibility.

**Real-World Analogy or Example:** A registration service normalizes a username, while a store owns the atomic uniqueness operation.

**Implementation Details:** Independent BCL example with real in-memory storage and cancellation; no external package.

```csharp
using System;
using System.Collections.Concurrent;
using System.Threading;
using System.Threading.Tasks;

public sealed class MemberStore
{
    private readonly ConcurrentDictionary<string, byte> names =
        new(StringComparer.OrdinalIgnoreCase);
    public bool TryAdd(string normalizedName) => names.TryAdd(normalizedName, 0);
}
public sealed class RegistrationService(MemberStore store)
{
    public Task<bool> RegisterAsync(string name, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        string normalized = name.Trim();
        if (normalized.Length is < 3 or > 40)
            throw new ArgumentOutOfRangeException(nameof(name));
        return Task.FromResult(store.TryAdd(normalized));
    }
}
```

The store is thread-safe only within one process and loses state at restart. A real store needs a unique database constraint; a prior existence query cannot enforce uniqueness under concurrency.

<a id="clean-architecture"></a>
### Clean Architecture

**Simplest Definition:** Clean Architecture keeps core policy independent of infrastructure by directing dependencies toward the core.

**How to Explain in an Interview:** I interpret Clean Architecture as a dependency rule rather than a required number of projects. The application defines the capabilities it needs through ports, while infrastructure implements those ports. Domain rules do not reference controllers, EF entities, or transport clients. This makes core behavior easier to test and keeps framework changes near adapters. The trade-off is additional interfaces and mapping, so I introduce a port when it protects a meaningful boundary rather than creating an abstraction for every class in the codebase.

**Real-World Analogy or Example:** A welcome-message use case asks for message delivery without knowing whether the adapter uses email, a queue, or a console demonstration.

**Implementation Details:** BCL-only use case and concrete console adapter; the notification is deliberately non-sensitive.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

public interface IWelcomePort
{
    Task SendAsync(string displayName, CancellationToken cancellationToken);
}
public sealed class WelcomeMember(IWelcomePort messages)
{
    public Task ExecuteAsync(string displayName, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);
        string name = displayName.Trim();
        if (name.Length > 80 || name.Contains('\n') || name.Contains('\r'))
            throw new ArgumentException("Invalid display name.", nameof(displayName));
        return messages.SendAsync(name, cancellationToken);
    }
}
public sealed class ConsoleWelcome : IWelcomePort
{
    public Task SendAsync(string displayName, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        Console.WriteLine($"Welcome, {displayName}!");
        return Task.CompletedTask;
    }
}
```

The console adapter is real local behavior, not a claim that email was delivered. Production delivery needs retry/idempotency and privacy rules; cancellation after an external side effect does not guarantee that the effect was undone.

<a id="repository-pattern"></a>
### Repository Pattern

**Simplest Definition:** A repository exposes persistence operations in terms meaningful to an application or aggregate.

**How to Explain in an Interview:** I use a repository when it gives the application a focused persistence contract, such as loading an aggregate with exactly the data needed for an operation. I do not automatically wrap every EF method in a generic CRUD repository, because DbSet already resembles a repository and DbContext already coordinates a unit of work. Returning unrestricted IQueryable can also leak provider concerns through the abstraction. The trade-off is a clearer application boundary versus extra indirection, so I require the repository to add actual semantics or isolation value.

**Real-World Analogy or Example:** A catalog exposes a bounded search returning summaries rather than handing callers a mutable database session.

**Implementation Details:** .NET 8 SDK; NuGet `Microsoft.EntityFrameworkCore.Sqlite` 8.0.x, SQLite. Caller-owned scoped context uses `UseSqlite` options and an existing `Products(Id, Name)` table.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

public sealed class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
}
public sealed record ProductView(int Id, string Name);
public sealed class CatalogDb(DbContextOptions<CatalogDb> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
}
public interface ICatalogReader
{
    Task<List<ProductView>> FirstAsync(int take, CancellationToken cancellationToken);
}
public sealed class EfCatalogReader(CatalogDb db) : ICatalogReader
{
    public Task<List<ProductView>> FirstAsync(int take, CancellationToken cancellationToken)
    {
        if (take is < 1 or > 100)
            throw new ArgumentOutOfRangeException(nameof(take));
        return db.Products.AsNoTracking().OrderBy(p => p.Id).Take(take)
            .Select(p => new ProductView(p.Id, p.Name))
            .ToListAsync(cancellationToken);
    }
}
```

Register the repository as scoped with its context; never capture it in a singleton. This read-only port deliberately does not pretend to own commits, authorization, schema migration, or a durable result cache.

<a id="unit-of-work"></a>
### Unit of Work

**Simplest Definition:** A unit of work tracks related changes and commits them as one coordinated persistence operation.

**How to Explain in an Interview:** I define the unit of work around a business use case rather than around each individual entity update. In EF Core, DbContext already tracks changes and SaveChanges normally commits them transactionally when the provider supports transactions. I avoid adding a wrapper that only renames SaveChanges unless the application needs a genuine boundary. Optimistic concurrency is separate and must be configured explicitly. The trade-off is coordinated consistency within one database, but the same boundary cannot automatically include remote services, email delivery, or another independently owned database.

**Real-World Analogy or Example:** Debiting one account and crediting another should either both persist or neither persist.

**Implementation Details:** .NET 8 SDK; NuGet `Microsoft.EntityFrameworkCore.Sqlite` 8.0.x, SQLite. Existing `Accounts(Id, Cents, Version)` schema matches the model; all writers must advance the application-managed concurrency token. Caller owns scoped options-configured context.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

public sealed class Account
{
    public int Id { get; set; }
    public long Cents { get; set; }
    public long Version { get; set; }
}
public sealed class LedgerDb(DbContextOptions<LedgerDb> options) : DbContext(options)
{
    public DbSet<Account> Accounts => Set<Account>();
    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.Entity<Account>().Property(a => a.Version).IsConcurrencyToken();
}
public static class Transfer
{
    public static async Task<bool> ExecuteAsync(LedgerDb db, int fromId,
        int toId, long cents, CancellationToken cancellationToken)
    {
        if (fromId <= 0 || toId <= 0 || fromId == toId || cents <= 0)
            throw new ArgumentException("Invalid transfer.");
        var from = await db.Accounts.SingleOrDefaultAsync(
            a => a.Id == fromId, cancellationToken);
        var to = await db.Accounts.SingleOrDefaultAsync(
            a => a.Id == toId, cancellationToken);
        if (from is null || to is null || from.Cents < cents) return false;
        long credit = checked(to.Cents + cents);
        long fromVersion = checked(from.Version + 1);
        long toVersion = checked(to.Version + 1);
        from.Cents -= cents;
        to.Cents = credit;
        from.Version = fromVersion;
        to.Version = toVersion;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
```

One `SaveChangesAsync` provides the database transaction; concurrency conflicts throw `DbUpdateConcurrencyException` and roll back. Dispose the failed scope and map conflicts safely, not by returning raw provider details. Add database nonnegative constraints, a ledger, authorization, and persisted idempotency before treating this as real finance.

<a id="cqrs"></a>
### CQRS

**Simplest Definition:** CQRS separates commands that change state from queries that return information.

**How to Explain in an Interview:** I use CQRS to let write operations enforce business rules while read operations return shapes optimized for the caller. The separation can exist within one process and one database; it does not require event sourcing, a broker, or separate storage. For simple CRUD, dedicated command and query classes may add more ceremony than value. When read and write models diverge significantly, the separation becomes useful. The trade-off grows if separate stores are introduced, because then I must explain projection lag, consistency, and failure recovery.

**Real-World Analogy or Example:** Updating stock is a command with invariants; showing available stock is a query with no mutation.

**Implementation Details:** Independent BCL-only in-process core with separate request types and snapshot results.

```csharp
using System;

public sealed record SetStock(int Quantity);
public sealed record ReadStock;
public sealed record StockView(int Quantity);

public sealed class StockApplication
{
    private readonly object gate = new();
    private int quantity;
    public void Execute(SetStock command)
    {
        if (command.Quantity is < 0 or > 1000000)
            throw new ArgumentOutOfRangeException(nameof(command));
        lock (gate) quantity = command.Quantity;
    }
    public StockView Query(ReadStock query)
    {
        ArgumentNullException.ThrowIfNull(query);
        lock (gate) return new StockView(quantity);
    }
}
```

This has no eventual consistency because both paths read one protected state. It is not durable, authorized, or multi-process safe. Query methods should not unexpectedly save entities or trigger side effects.

<a id="mediator-pattern"></a>
### Mediator Pattern

**Simplest Definition:** A mediator routes an application request to a handler so callers do not directly coordinate all collaborators.

**How to Explain in an Interview:** I use a mediator when consistent local dispatch and optional behaviors such as validation or timing make application flows clearer. The request names an intent, and a handler owns the corresponding use case. It does not remove coupling automatically, and it is not the same thing as a network message broker. For a small service, direct constructor-injected calls are often easier to follow. The trade-off is centralized dispatch conventions versus extra navigation and indirection, so I adopt it only when those conventions provide measurable value.

**Real-World Analogy or Example:** A front desk routes a room-price request to the pricing specialist rather than having the caller know every internal collaborator.

**Implementation Details:** BCL only; typed mediator and handler are fully defined, with no external mediator package or service locator.

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

public sealed record RoomQuote(int Nights);
public sealed class RoomQuoteHandler
{
    public ValueTask<decimal> HandleAsync(
        RoomQuote request, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (request.Nights is < 1 or > 30)
            throw new ArgumentOutOfRangeException(nameof(request));
        return ValueTask.FromResult(request.Nights * 120m);
    }
}
public interface IQuoteMediator
{
    ValueTask<decimal> SendAsync(RoomQuote request, CancellationToken cancellationToken);
}
public sealed class QuoteMediator(RoomQuoteHandler handler) : IQuoteMediator
{
    public ValueTask<decimal> SendAsync(
        RoomQuote request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        return handler.HandleAsync(request, cancellationToken);
    }
}
```

This deliberately simple dispatcher supports one request type; a library may generalize registration and pipeline behaviors. It does not add durability, cross-process delivery, transaction boundaries, or automatic authorization.

<a id="microservices-basics"></a>
### Microservices Basics

**Simplest Definition:** Microservices divide independently deployable business capabilities behind network contracts and separate ownership boundaries.

**How to Explain in an Interview:** I consider microservices when teams need independent ownership, deployment, or scaling of well-defined capabilities. Splitting a monolith does not automatically improve reliability because local calls become network calls with latency, timeouts, and partial failure. Each service should own its data and expose a contract rather than share tables casually. I plan for observability, idempotency, and eventual consistency. The trade-off is organizational autonomy against much higher operational complexity, so a modular monolith is usually a sensible default until concrete constraints justify distribution.

**Real-World Analogy or Example:** An order service must handle inventory being temporarily unavailable without inventing a successful reservation.

**Implementation Details:** .NET 8 SDK/BCL only; `HttpClient` is constructor-injected, reused, and owned by the caller or an ASP.NET Core `IHttpClientFactory` registration. Configure `BaseAddress` to a trusted HTTPS inventory service placeholder `https://inventory.example.invalid/` and `Timeout` to a bounded value such as two seconds. No network request is performed by reading this code.

```csharp
using System;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading;
using System.Threading.Tasks;

public sealed record Availability(int Quantity);

public sealed class InventoryClient(HttpClient client)
{
    public async Task<Availability?> ReadAsync(
        Guid productId, CancellationToken cancellationToken)
    {
        if (productId == Guid.Empty)
            throw new ArgumentException("Product ID required.", nameof(productId));
        if (client.BaseAddress is not { Scheme: "https" })
            throw new InvalidOperationException("Trusted HTTPS base address required.");
        using var request = new HttpRequestMessage(
            HttpMethod.Get, $"availability/{productId:D}");
        using var response = await client.SendAsync(
            request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        if (response.StatusCode == HttpStatusCode.NotFound) return null;
        response.EnsureSuccessStatusCode();
        var stock = await response.Content.ReadFromJsonAsync<Availability>(
            cancellationToken: cancellationToken)
            ?? throw new InvalidOperationException("Missing inventory response.");
        if (stock.Quantity < 0)
            throw new InvalidOperationException("Invalid inventory response.");
        return stock;
    }
}
```

Propagate caller cancellation; map dependency failures to generic 502/503/504 responses at the boundary, never expose response bodies or raw exceptions. With `ResponseHeadersRead`, `HttpClient.Timeout` does not bound the full body read: supply a linked deadline token and a response-size limit for untrusted/large bodies. Add real service identity before protected calls. Retry safe reads selectively; writes need persisted idempotency and often outbox/inbox coordination, not blind retries.
