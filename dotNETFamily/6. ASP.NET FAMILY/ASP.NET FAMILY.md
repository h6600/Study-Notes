Notes are prepared by Harshal Dhake

<pre>
<a href="#aspnet">6. ASP.NET FAMILY</a>
│   │
│   ├── <a href="#classic">6.1 Classic ASP.NET (.NET Framework)</a>
│   │   ├── <a href="#webforms">ASP.NET Web Forms</a>
│   │   ├── <a href="#mvc5">ASP.NET MVC 5</a>
│   │   ├── <a href="#webapi2">ASP.NET Web API 2</a>
│   │   ├── <a href="#webpages">ASP.NET Web Pages</a>
│   │   └── <a href="#classic-signalr">SignalR (Classic)</a>
│   │
│   ├── <a href="#core">6.2 ASP.NET Core</a>
│   │   ├── <a href="#fundamentals">ASP.NET Core Fundamentals</a>
│   │   ├── <a href="#middleware">Middleware</a>
│   │   ├── <a href="#routing">Routing</a>
│   │   ├── <a href="#controllers">Controllers</a>
│   │   ├── <a href="#binding">Model Binding</a>
│   │   ├── <a href="#validation">Model Validation</a>
│   │   ├── <a href="#di">Dependency Injection</a>
│   │   ├── <a href="#configuration">Configuration</a>
│   │   ├── <a href="#logging">Logging</a>
│   │   └── <a href="#authentication">Authentication</a>
│   │
│   ├── <a href="#mvc">6.3 ASP.NET Core MVC</a>
│   │   ├── <a href="#model">Model</a>
│   │   ├── <a href="#view">View</a>
│   │   ├── <a href="#controller">Controller</a>
│   │   ├── <a href="#razor">Razor View Engine</a>
│   │   ├── <a href="#viewmodel">ViewModel</a>
│   │   ├── <a href="#taghelpers">Tag Helpers</a>
│   │   └── <a href="#layouts">Layouts</a>
│   │
│   ├── <a href="#api">6.4 ASP.NET Core Web API</a>
│   │   ├── <a href="#rest">REST API</a>
│   │   ├── <a href="#methods">HTTP Methods</a>
│   │   ├── <a href="#api-controllers">Controllers</a>
│   │   ├── <a href="#minimal">Minimal APIs</a>
│   │   ├── <a href="#api-routing">Routing</a>
│   │   ├── <a href="#dtos">DTOs</a>
│   │   ├── <a href="#api-validation">Model Validation</a>
│   │   ├── <a href="#versioning">API Versioning</a>
│   │   ├── <a href="#openapi">OpenAPI</a>
│   │   ├── <a href="#exceptions">Exception Handling</a>
│   │   └── <a href="#api-security">API Security</a>
│   │
│   ├── <a href="#blazor">6.5 Blazor</a>
│   │   ├── <a href="#razor-components">Razor Components</a>
│   │   ├── <a href="#server-interactivity">Blazor Server Interactivity</a>
│   │   ├── <a href="#wasm">Blazor WebAssembly</a>
│   │   ├── <a href="#webapp">Blazor Web App</a>
│   │   ├── <a href="#components">Components</a>
│   │   ├── <a href="#data-binding">Data Binding</a>
│   │   └── <a href="#lifecycle">Component Lifecycle</a>
│   │
│   └── <a href="#realtime">6.6 Real-Time Applications</a>
│       ├── <a href="#signalr">ASP.NET Core SignalR</a>
│       ├── <a href="#hubs">Hubs</a>
│       ├── <a href="#websockets">WebSockets</a>
│       ├── <a href="#sse">Server-Sent Events</a>
│       └── <a href="#notifications">Real-Time Notifications</a>
│
</pre>

<a id="aspnet"></a>
# 6. ASP.NET FAMILY

**Simplest Definition:** ASP.NET is a family of frameworks for building HTTP applications and connected user interfaces.

**How to Explain in an Interview:** I first separate classic ASP.NET on .NET Framework from ASP.NET Core on modern .NET. Both can serve web applications, but their hosting, configuration, dependency injection, and libraries differ substantially. Within Core, MVC, APIs, Razor components, and SignalR solve different interaction problems. I select a model from client needs and operational constraints rather than assuming the newest UI model replaces every older application. Migrating between families usually requires code and architectural changes, not just changing a target framework.

**Real-World Analogy or Example:** A company maintains an IIS Web Forms intranet while building a cross-platform order API in ASP.NET Core.

**Implementation Details:** Independent teaching fragments target .NET 8+/C# 12 and `Microsoft.NET.Sdk.Web` unless explicitly marked legacy. Registration fragments belong before `builder.Build()`; endpoint/middleware fragments afterward. Omitted domain types, services, variables, and files are stated locally. These are not one concatenated application; no snippets were executed.

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>
</Project>
```

| Family/model | Typical result | Boundary |
|---|---|---|
| Classic ASP.NET | Web Forms, MVC 5, Web API 2 | Windows/.NET Framework/System.Web |
| Core MVC | Server-rendered HTML | Views are not components |
| Core API | JSON over HTTP | Authentication does not imply authorization |
| Blazor | Component UI | Render mode determines execution location |
| Core SignalR | Server push | Not durable message storage |

<a id="classic"></a>
## 6.1 Classic ASP.NET (.NET Framework)

**Simplest Definition:** Classic ASP.NET is the older web stack built around .NET Framework and System.Web.

**How to Explain in an Interview:** I treat classic ASP.NET as a separate platform with its own request pipeline, configuration files, and deployment assumptions. Existing applications may be stable and valuable, so a migration needs a business reason and regression coverage. MVC 5 and Web API 2 can coexist, but their controller base classes differ. ASP.NET Core removes System.Web and changes hosting and dependency management. I normally migrate bounded features incrementally rather than assuming every classic extension or authentication module has a direct replacement.

**Real-World Analogy or Example:** An insurance portal moves public APIs first while its internal Web Forms workflow stays on supported Windows infrastructure.

**Implementation Details:** Legacy .NET Framework 4.8 `Web.config` fragment; not valid ASP.NET Core configuration.

```xml
<configuration>
  <system.web>
    <compilation targetFramework="4.8" />
    <httpRuntime targetFramework="4.8" />
  </system.web>
</configuration>
```

Framework support also depends on the hosting Windows version.

<a id="webforms"></a>
### ASP.NET Web Forms

**Simplest Definition:** Web Forms builds server-rendered pages using controls, events, and a page lifecycle.

**How to Explain in an Interview:** I explain Web Forms as an event-oriented abstraction over stateless HTTP. A page reconstructs controls on requests, restores state, and runs lifecycle events before rendering HTML. ViewState can preserve control data, but it increases payload size and is not a suitable secret store. The model accelerates traditional business forms while making lifecycle timing, testing, and client-side behavior more complex. I distinguish initial requests from postbacks and keep business logic outside code-behind whenever practical.

**Real-World Analogy or Example:** A legacy employee form populates a department dropdown only on its initial request.

**Implementation Details:** .NET Framework 4.8, System.Web, code-behind fragment inside a `Page` subclass.

```csharp
protected void Page_Load(object sender, EventArgs e)
{
    if (!IsPostBack)
        Page.Title = "Employee registration";
}
```

Rebinding controls on every postback can overwrite user selections. Keep ViewState MAC enabled and perform server-side authorization.

<a id="mvc5"></a>
### ASP.NET MVC 5

**Simplest Definition:** MVC 5 separates classic ASP.NET applications into models, Razor views, and controllers.

**How to Explain in an Interview:** MVC 5 gives more explicit control over HTTP and HTML than Web Forms and avoids its control lifecycle and ViewState model. A controller chooses a response, a model supplies application data, and a view renders markup. That separation supports testing, but it does not automatically produce a clean domain model or safe input handling. I identify the System.Web.Mvc namespace because Core MVC looks similar while using different packages, startup configuration, filters, and dependency injection.

**Real-World Analogy or Example:** An existing customer portal uses a controller action to render its account overview.

**Implementation Details:** Legacy .NET Framework, NuGet `Microsoft.AspNet.Mvc` 5.x.

```csharp
using System.Web.Mvc;

public class HomeController : Controller
{
    [Authorize]
    public ActionResult Index() => View();
}
```

The corresponding `Views/Home/Index.cshtml` must exist; use antiforgery validation for cookie-authenticated state-changing forms.

<a id="webapi2"></a>
### ASP.NET Web API 2

**Simplest Definition:** Web API 2 is the classic ASP.NET framework for HTTP services and content negotiation.

**How to Explain in an Interview:** Web API 2 centers on HTTP requests and serialized representations rather than rendering Razor views. Its ApiController and IHttpActionResult belong to System.Web.Http, not MVC 5 or ASP.NET Core. Attribute routing and message handlers make APIs explicit, but authentication and dependency resolution follow the legacy host configuration. I would maintain proper status codes and DTO boundaries even in older applications. Moving to Core requires replacing hosting and pipeline integration, not merely renaming ApiController.

**Real-World Analogy or Example:** A warehouse scanner calls an old inventory endpoint that returns JSON.

**Implementation Details:** Legacy NuGet `Microsoft.AspNet.WebApi.WebHost` 5.x; enable attribute routes in WebApiConfig.

```csharp
using System.Web.Http;

public class HealthController : ApiController
{
    [HttpGet, Route("api/health")]
    public IHttpActionResult Get() => Ok(new { status = "ready" });
}
// In registration: config.MapHttpAttributeRoutes();
```

Do not use Core's `MapControllers()` in this stack.

<a id="webpages"></a>
### ASP.NET Web Pages

**Simplest Definition:** ASP.NET Web Pages is a legacy page-centric framework that combines Razor markup and server code.

**How to Explain in an Interview:** Web Pages was designed for relatively simple server-rendered sites where a page can contain both presentation and request logic. Razor is the syntax, while Web Pages is the surrounding framework; they are not synonyms. Its low ceremony can help small legacy sites, but growing applications become harder to test when data access and business decisions live in markup. Modern Razor Pages uses a different framework and PageModel structure, so I would not describe it as a drop-in version upgrade.

**Real-World Analogy or Example:** A small existing intranet renders a read-only office directory from a `.cshtml` page.

**Implementation Details:** Legacy System.Web Web Pages 3.x Razor page.

```cshtml
@{
    Layout = null;
    var title = "Office directory";
}
<!doctype html>
<html><body><h1>@title</h1></body></html>
```

Razor encodes values; avoid `Html.Raw` for untrusted content. This is not a Blazor `.razor` component.

<a id="classic-signalr"></a>
### SignalR (Classic)

**Simplest Definition:** Classic SignalR adds persistent client/server messaging to legacy ASP.NET applications.

**How to Explain in an Interview:** Classic SignalR abstracts connection management and transport selection so servers can push updates without repeated application polling. It commonly uses OWIN startup and the Microsoft.AspNet.SignalR package family. ASP.NET Core SignalR is a separate implementation with different hosting APIs, clients, and protocols. They are not wire-compatible. I also distinguish a connection from a durable subscription: messages sent while a client is disconnected generally need application-level replay if the business requires guaranteed delivery.

**Real-World Analogy or Example:** A legacy support dashboard receives ticket-assignment updates through a classic SignalR hub.

**Implementation Details:** .NET Framework, `Microsoft.AspNet.SignalR` 2.x and OWIN hosting.

```csharp
using Microsoft.AspNet.SignalR;

[Authorize]
public class SupportHub : Hub
{
    public string Ping() => "pong";
}
// OWIN Startup.Configuration(IAppBuilder app): app.MapSignalR();
```

Do not pair classic JavaScript clients with Core hubs.

<a id="core"></a>
## 6.2 ASP.NET Core

**Simplest Definition:** ASP.NET Core is the modern, cross-platform .NET framework for web applications and services.

**How to Explain in an Interview:** ASP.NET Core combines a configurable request pipeline with built-in dependency injection, configuration, logging, and endpoint routing. The host manages server startup and shutdown, while middleware handles cross-cutting request concerns. MVC and minimal endpoints sit on those foundations rather than representing separate servers. This makes composition flexible, but middleware ordering and service lifetimes become explicit responsibilities. I choose a supported runtime and deployment model, then keep transport concerns separate from business rules to simplify testing.

**Real-World Analogy or Example:** The same small status service can run behind IIS on Windows or a reverse proxy on Linux.

**Implementation Details:** Complete minimal .NET 8 web `Program.cs`.

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/health", () => Results.Ok(new { status = "ready" }));
app.Run();
```

Public health responses should not expose credentials or detailed infrastructure state.

<a id="fundamentals"></a>
### ASP.NET Core Fundamentals

**Simplest Definition:** Fundamentals are the hosting, services, requests, and endpoints shared by ASP.NET Core application models.

**How to Explain in an Interview:** I describe startup in two phases: register application capabilities, then compose the request pipeline and map endpoints. The host supplies configuration, logging, dependency injection, and shutdown coordination. Each request carries an HttpContext and a cancellation signal, which should flow into downstream work. This foundation supports many programming styles without changing HTTP semantics. The main trade-off is flexibility versus convention: explicit composition is powerful, but missing registrations or incorrect ordering may only become visible when a request executes.

**Real-World Analogy or Example:** A client disconnects during a report request, so its cancellable database query can stop early.

**Implementation Details:** Independent endpoint; `app` is a built WebApplication.

```csharp
app.MapGet("/delay", async (CancellationToken cancellationToken) =>
{
    await Task.Delay(TimeSpan.FromMilliseconds(20), cancellationToken);
    return Results.Ok("ready");
});
```

Avoid `.Result` and fire-and-forget request work.

<a id="middleware"></a>
### Middleware

**Simplest Definition:** Middleware wraps the next request delegate to inspect, alter, or terminate HTTP processing.

**How to Explain in an Interview:** I picture middleware as nested calls rather than independent event handlers. Request logic runs in registration order, and response logic unwinds in reverse. A component can short-circuit, so later middleware may never execute. This is useful for exception handling, authentication, and static content, but ordering changes behavior and security. I avoid modifying headers after the response starts and avoid capturing scoped dependencies in conventional middleware constructors because those instances normally live for the application lifetime.

**Real-World Analogy or Example:** A response-header component must register its header before an endpoint writes the response body.

**Implementation Details:** Independent pipeline fragment.

```csharp
app.Use(async (context, next) =>
{
    context.Response.OnStarting(() =>
    {
        context.Response.Headers["X-Content-Type-Options"] = "nosniff";
        return Task.CompletedTask;
    });
    await next(context);
});
```

An exception handler belongs outside components whose exceptions it should handle.

<a id="routing"></a>
### Routing

**Simplest Definition:** Routing matches an HTTP request to an endpoint using paths, methods, and metadata.

**How to Explain in an Interview:** Endpoint routing separates selecting an endpoint from executing it, allowing middleware to inspect its metadata. Route templates capture values and constraints help disambiguate matches. A constraint is not business validation: an integer constraint rejects noninteger paths but does not establish that an order exists or belongs to the caller. I use stable names for link generation and keep routes predictable. Overlapping templates and catch-all patterns deserve tests because ambiguity can surface only for particular requests.

**Real-World Analogy or Example:** `/orders/42` matches an integer order endpoint while `/orders/recent` matches a literal route.

**Implementation Details:** Independent .NET 8 endpoint fragment.

```csharp
app.MapGet("/orders/{id:int}", (int id) =>
    id > 0 ? Results.Ok(new { id }) : Results.BadRequest())
   .WithName("OrderById");
```

An ID in a URL never substitutes for resource authorization.

<a id="controllers"></a>
### Controllers

**Simplest Definition:** Controllers group related HTTP actions and participate in MVC filters, binding, and result execution.

**How to Explain in an Interview:** A controller should translate HTTP input into an application operation and translate its outcome into a response. Core uses ControllerBase for APIs and Controller when view support is needed. Attributes express routing, response behavior, and authorization without making the controller responsible for every business rule. The structure helps larger APIs stay consistent, although very small endpoints may need less ceremony. I prefer injected services and explicit action results over static dependencies and returning persistence entities directly.

**Real-World Analogy or Example:** A status controller groups operational endpoints without needing any Razor views.

**Implementation Details:** Standalone controller file; startup requires `AddControllers()` and `MapControllers()`.

```csharp
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("status")]
public sealed class StatusController : ControllerBase
{
    [HttpGet]
    public ActionResult<string> Get() => Ok("ready");
}
```

Avoid embedding database transactions across unrelated actions.

<a id="binding"></a>
### Model Binding

**Simplest Definition:** Model binding converts request values into action parameters or input objects.

**How to Explain in an Interview:** Binding answers where input comes from and how text or JSON becomes typed data. Route values, query strings, form fields, headers, and request bodies have different binding rules. I make the source explicit when ambiguity would confuse clients. Binding failures differ from validly typed but unacceptable business values. Binding an entity directly can also permit overposting, so dedicated input types are safer. A bound customer identifier remains untrusted until the server checks the caller's access.

**Real-World Analogy or Example:** A search action reads a page number from the query string rather than accidentally expecting JSON.

**Implementation Details:** Action fragment inside a ControllerBase class.

```csharp
[HttpGet("search")]
public IActionResult Search([FromQuery] int page = 1)
{
    if (page < 1) return BadRequest("page must be positive");
    return Ok(new { page });
}
```

Use one body-bound input object; the request body is not an unlimited rereadable parameter source.

<a id="validation"></a>
### Model Validation

**Simplest Definition:** Model validation checks whether bound input satisfies declared and application-specific rules.

**How to Explain in an Interview:** I separate type conversion, structural validation, and business validation. Data annotations can check required values and ranges, while rules involving database state belong in application services. ApiController can automatically return validation errors for invalid models; ordinary MVC forms usually inspect ModelState explicitly. Browser validation improves feedback but is bypassable and is never authorization. Validation also does not replace database constraints because concurrent requests may both pass a precheck before attempting conflicting writes.

**Real-World Analogy or Example:** A quantity must be positive, but available stock still needs an authoritative server-side check.

**Implementation Details:** Independent DTO definition; `System.ComponentModel.DataAnnotations`.

```csharp
using System.ComponentModel.DataAnnotations;

public sealed record AddItem(
    [property: Range(1, 100)] int Quantity,
    [property: Required, StringLength(40)] string ProductCode);
```

Return stable field errors rather than internal exception details.

<a id="di"></a>
### Dependency Injection

**Simplest Definition:** Dependency injection supplies a component's collaborators from a configured service container.

**How to Explain in an Interview:** DI makes dependencies explicit and lets infrastructure choices be configured at the application boundary. I normally use constructor injection and select lifetimes according to ownership: singleton per application, scoped per request scope, transient per resolution. The container does not make an object thread-safe. A singleton holding a scoped DbContext is a lifetime bug, while resolving services everywhere hides dependencies. Interfaces help when they represent meaningful boundaries; they are not required merely to register a concrete service.

**Real-World Analogy or Example:** A pricing action receives a replaceable calculator instead of constructing infrastructure itself.

**Implementation Details:** Registration fragment plus separate stateless type.

```csharp
builder.Services.AddSingleton<TaxCalculator>();
// Separate type file:
public sealed class TaxCalculator
{
    public decimal Calculate(decimal subtotal) => subtotal * 0.05m;
}
```

Use scoped EF Core contexts and never run parallel operations on one context.

<a id="configuration"></a>
### Configuration

**Simplest Definition:** Configuration combines external key/value settings from ordered providers.

**How to Explain in an Interview:** I use configuration for environment-dependent choices rather than hardcoding them into business logic. Default application configuration combines JSON files, development secrets, environment variables, and command-line arguments, with later providers overriding earlier values. Typed options can validate related settings together. Configuration is not automatically confidential, and reloading does not update every already-created object. I keep secrets out of committed JSON, avoid dumping the configuration tree, and validate essential settings before serving traffic.

**Real-World Analogy or Example:** A production environment overrides a development page-size limit without changing the compiled application.

**Implementation Details:** Independent startup read.

```csharp
int pageSize = builder.Configuration.GetValue<int?>("Search:PageSize") ?? 25;
if (pageSize is < 1 or > 100)
    throw new InvalidOperationException("Invalid Search:PageSize");
```

Environment variable `Search__PageSize` maps to the same hierarchical key.

<a id="logging"></a>
### Logging

**Simplest Definition:** Logging records application events with severity, category, and structured properties.

**How to Explain in an Interview:** I log events that explain what the service attempted and what outcome occurred. Structured templates preserve values as searchable fields, while categories and levels control volume. A useful request log includes correlation identifiers and duration without exposing tokens or personal payloads. Logging everything at Information adds cost and can hide failures. I also distinguish logs from traces and metrics: they complement one another, and a single healthy log line does not establish that an entire distributed operation succeeded.

**Real-World Analogy or Example:** Support searches every failed shipment submission by shipment ID and trace ID.

**Implementation Details:** Independent endpoint fragment; ILoggerFactory is provided by the host.

```csharp
app.MapGet("/ping", (ILoggerFactory factory) =>
{
    var log = factory.CreateLogger("Health");
    log.LogDebug("Health probe completed with {Status}", "ready");
    return Results.Ok();
});
```

Prefer stable templates over interpolated strings.

<a id="authentication"></a>
### Authentication

**Simplest Definition:** Authentication establishes a caller's identity through a configured handler.

**How to Explain in an Interview:** Authentication determines who the caller is, while authorization decides what that identity may do. Core handlers can read cookies or bearer tokens and produce a ClaimsPrincipal. Choosing a default scheme and the correct challenge behavior matters: browsers may redirect, while APIs should generally return appropriate HTTP failures. I place authentication before authorization and validate tokens through supported libraries. Merely decoding a JWT or accepting a client-supplied user ID does not authenticate anyone.

**Real-World Analogy or Example:** An employee browser uses a session cookie while a mobile client sends an API access token.

**Implementation Details:** Cookie registration fragment; add matching `UseAuthentication()` before `UseAuthorization()` after building.

```csharp
using Microsoft.AspNetCore.Authentication.Cookies;

builder.Services.AddAuthentication(
    CookieAuthenticationDefaults.AuthenticationScheme).AddCookie();
builder.Services.AddAuthorization();
```

Cookie-authenticated mutations also need CSRF protection; HTTPS is required in production.

<a id="mvc"></a>
## 6.3 ASP.NET Core MVC

**Simplest Definition:** MVC organizes server-rendered web applications around models, views, and controllers.

**How to Explain in an Interview:** In MVC, routing selects an action, the controller coordinates application work, and a Razor view renders a model into HTML. This suits content-heavy sites and conventional form workflows where server rendering is sufficient. The separation supports testing and reuse, but only if business decisions stay out of views and oversized controllers. I use dedicated view models and post-redirect-get for successful form submissions. MVC can coexist with APIs and components; it is not restricted to an all-or-nothing UI architecture.

**Real-World Analogy or Example:** An order administration site renders searchable lists and edit forms without a large client-side application.

**Implementation Details:** Independent startup composition.

```csharp
// Before Build:
builder.Services.AddControllersWithViews();
// After Build:
app.MapControllerRoute("default",
    "{controller=Home}/{action=Index}/{id?}");
```

The route alone does not provide authorization or create the required controllers/views.

<a id="model"></a>
### Model

**Simplest Definition:** A model represents application data and behavior, separate from HTTP rendering.

**How to Explain in an Interview:** I use the word model carefully because domain models, persistence models, and input models serve different purposes. A domain model protects business invariants, while a view model supplies a screen's shape. Sharing one class everywhere may feel efficient initially but couples database changes to forms and public contracts. I keep important rules enforceable on the server and avoid assuming data annotations describe the entire domain. MVC does not require the model to be an Entity Framework entity.

**Real-World Analogy or Example:** An account balance cannot become negative even if a request bypasses its browser form.

**Implementation Details:** Independent domain type.

```csharp
public sealed class Basket
{
    public int Quantity { get; private set; }
    public void Add(int amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        Quantity = checked(Quantity + amount);
    }
}
```

Concurrent inventory consistency still needs database-level coordination.

<a id="view"></a>
### View

**Simplest Definition:** A view turns presentation data into an HTML response.

**How to Explain in an Interview:** A view should focus on presentation decisions such as formatting and conditional display, not fetching data or enforcing access rules. Strongly typed Razor views make the expected data shape explicit. Razor encodes normal expressions, which helps prevent accidental script injection, but rendering raw HTML bypasses that protection. Hiding an edit link is only a usability choice; the edit endpoint must still authorize requests. I also keep localization and accessibility visible when discussing view quality.

**Real-World Analogy or Example:** A product page formats a decimal price while the server independently protects its purchase endpoint.

**Implementation Details:** Independent `.cshtml` view using a built-in model type.

```cshtml
@model decimal
<h1>Price</h1>
<p>@Model.ToString("C")</p>
```

Culture affects formatting; do not parse formatted display strings back into domain values.

<a id="controller"></a>
### Controller

**Simplest Definition:** An MVC controller coordinates an incoming request and selects a view or other response.

**How to Explain in an Interview:** I keep controllers thin by translating request concerns into calls on application services. They handle things such as model-state failures, redirects, status codes, and choosing a view model. They should not become repositories or contain long transaction scripts. Returning a view after a failed POST preserves errors, while redirecting after success reduces accidental resubmission. Thin does not mean logic-free: transport decisions belong there, but reusable business policies should remain testable without an HttpContext.

**Real-World Analogy or Example:** A catalog controller selects the product-price view without embedding pricing calculations.

**Implementation Details:** Independent controller file; assumes MVC registration and matching view.

```csharp
using Microsoft.AspNetCore.Mvc;

public sealed class CatalogController : Controller
{
    public IActionResult Price() => View(19.95m);
}
```

The default view location is `Views/Catalog/Price.cshtml`.

<a id="razor"></a>
### Razor View Engine

**Simplest Definition:** Razor is the templating syntax that combines HTML with encoded C# expressions.

**How to Explain in an Interview:** Razor compiles templates into code that writes a response, so normal expressions are not arbitrary client-side C#. It supports directives, loops, partials, and layouts while preserving a readable HTML structure. MVC Razor views use `.cshtml`; Blazor components use `.razor` and a different component model. I rely on automatic encoding for plain text and avoid using raw output as a shortcut for rich content. Untrusted HTML needs an explicit sanitization policy before rendering.

**Real-World Analogy or Example:** A search page prints a user's query as text rather than executing markup entered in the search box.

**Implementation Details:** Independent MVC `.cshtml` fragment.

```cshtml
@model string
@{
    var heading = "Search results";
}
<h1>@heading</h1>
<p>You searched for: @Model</p>
```

Razor encoding is context-sensitive assistance, not permission to insert untrusted strings into executable JavaScript.

<a id="viewmodel"></a>
### ViewModel

**Simplest Definition:** A ViewModel is a data shape designed for a particular view or form.

**How to Explain in an Interview:** I use view models to present exactly what a screen needs without exposing persistence details. An edit form usually allows fewer fields than its database entity, so separate input and display models reduce overposting and accidental coupling. Mapping costs some code, but it makes the contract and validation clearer. A view model may combine several sources or include formatted choices; it should not hold an open database connection. Authorization still applies to every field the server permits changing.

**Real-World Analogy or Example:** A profile form edits a display name but never accepts an administrator flag.

**Implementation Details:** Independent input type.

```csharp
using System.ComponentModel.DataAnnotations;

public sealed record EditProfileViewModel(
    [property: Required, StringLength(80)] string DisplayName);
```

Load the existing user from the authenticated identity before applying permitted changes.

<a id="taghelpers"></a>
### Tag Helpers

**Simplest Definition:** Tag Helpers add server-side behavior to HTML-like Razor elements and attributes.

**How to Explain in an Interview:** Tag Helpers keep views close to ordinary HTML while generating framework-aware links, inputs, validation messages, and forms. They can derive field names and metadata from a model and keep generated URLs aligned with routing. That reduces repetitive markup, but generated HTML is still what the browser receives. I inspect that output when debugging. Form Tag Helpers can generate antiforgery tokens, yet the server must validate them; client validation attributes alone do not enforce security or business rules.

**Real-World Analogy or Example:** An edit form stays aligned with its model's field names after a property rename.

**Implementation Details:** Independent `Edit.cshtml`; assumes the preceding ViewModel type and a matching POST action.

```cshtml
@addTagHelper *, Microsoft.AspNetCore.Mvc.TagHelpers
@model EditProfileViewModel
<form asp-action="Edit" method="post">
    <label asp-for="DisplayName"></label>
    <input asp-for="DisplayName" />
    <span asp-validation-for="DisplayName"></span>
    <button type="submit">Save</button>
</form>
```

Use `[ValidateAntiForgeryToken]` or an appropriate global filter on the POST.

<a id="layouts"></a>
### Layouts

**Simplest Definition:** Layouts provide shared page structure around individual Razor view content.

**How to Explain in an Interview:** A layout centralizes navigation, shared styles, and common page structure so individual views focus on their content. RenderBody places the current view, while optional sections allow page-specific additions without copying the entire shell. This improves consistency but can become tangled if layouts contain business queries or assume every page supplies the same section. I use partials or view components for reusable pieces with separate responsibilities and keep authorization enforcement outside navigation visibility.

**Real-World Analogy or Example:** All employee pages share one accessible navigation bar while only the chart page adds chart scripts.

**Implementation Details:** Independent `Views/Shared/_Layout.cshtml`.

```cshtml
<!doctype html>
<html lang="en">
<head><title>@ViewData["Title"]</title></head>
<body>
    <main>@RenderBody()</main>
    @await RenderSectionAsync("Scripts", required: false)
</body>
</html>
```

Set `Layout = "_Layout";` in `_ViewStart.cshtml`; avoid duplicate script loading.

<a id="api"></a>
## 6.4 ASP.NET Core Web API

**Simplest Definition:** ASP.NET Core Web API serves HTTP contracts to browsers, mobile applications, and other services.

**How to Explain in an Interview:** I think of an API as a stable contract rather than a collection of database methods exposed over HTTP. It needs resource-oriented routes, clear input and output types, status codes, validation, authorization, and documented error behavior. Controllers and minimal APIs share Core infrastructure, so the choice is mostly organization and conventions. A successful response is not enough: I also design cancellation, idempotency, pagination, and compatibility because clients and networks fail independently of the server.

**Real-World Analogy or Example:** A mobile client retries an order request after losing connectivity, requiring duplicate handling.

**Implementation Details:** Independent endpoint fragment.

```csharp
app.MapGet("/api/version", () =>
    Results.Ok(new { contract = "v1" }));
```

Do not mistake an API contract version for the deployed application build number.

<a id="rest"></a>
### REST API

**Simplest Definition:** REST models interactions around resources and a uniform HTTP interface.

**How to Explain in an Interview:** REST emphasizes stateless requests, resource representations, and standard HTTP semantics. I design URLs around resources and use methods and status codes to describe operations. Stateless does not mean the database has no state; it means a request contains what the server needs instead of depending on hidden conversational state. Real APIs vary in strictness, so I avoid calling any JSON endpoint fully RESTful. Caching, conditional requests, and discoverable relationships can matter more than cosmetic route naming.

**Real-World Analogy or Example:** An order representation links to the order's items instead of exposing a database stored-procedure name.

**Implementation Details:** Independent illustrative representation.

```csharp
app.MapGet("/api/orders/{id:int}", (int id) =>
    Results.Ok(new { id, items = $"/api/orders/{id}/items" }));
```

A real implementation must load the resource, return 404 when absent, and authorize access.

<a id="methods"></a>
### HTTP Methods

**Simplest Definition:** HTTP methods express the intended semantics of a request.

**How to Explain in an Interview:** GET retrieves a representation and must not perform requested business mutations. POST commonly creates resources or starts operations, PUT replaces a resource, PATCH applies partial changes, and DELETE removes a resource association. Idempotency means repeating a request has the same intended effect, not necessarily an identical response. That distinction matters for retries. POST may need an idempotency key, while even idempotent methods can trigger logs. I never use GET for payment or logout-style state changes simply because links are convenient.

**Real-World Analogy or Example:** Retrying a PUT that sets a delivery address should not create a second order.

**Implementation Details:** HTTP contract examples, not executable commands.

```http
GET /orders/42 HTTP/1.1
Host: api.example.test

PUT /orders/42/address HTTP/1.1
Host: api.example.test
Content-Type: application/json

{"city":"Pune"}
```

PUT replacement semantics and PATCH document formats must be documented explicitly.

<a id="api-controllers"></a>
### Controllers

**Simplest Definition:** API controllers group HTTP actions with consistent routing and validation conventions.

**How to Explain in an Interview:** ApiController opts into API-oriented conventions such as inferred binding sources and automatic responses for invalid model state. ControllerBase avoids unnecessary view support. I still return explicit outcomes for missing resources and business conflicts rather than treating every failure as an exception. Controllers offer a familiar place for filters and shared conventions, but a large controller is not an application architecture. I split by coherent resources and keep application services independent of controller base classes.

**Real-World Analogy or Example:** An inventory controller returns 404 for an unknown stock item instead of returning a successful null body.

**Implementation Details:** Standalone type; assumes controller startup registration.

```csharp
using Microsoft.AspNetCore.Mvc;

[ApiController, Route("api/examples")]
public sealed class ExamplesController : ControllerBase
{
    [HttpGet("{id:int}")]
    public ActionResult<object> Get(int id) =>
        id == 1 ? Ok(new { id }) : NotFound();
}
```

The in-memory condition is illustrative, not a persistence pattern.

<a id="minimal"></a>
### Minimal APIs

**Simplest Definition:** Minimal APIs map route handlers directly without requiring controller classes.

**How to Explain in an Interview:** Minimal APIs remove ceremony while retaining routing, dependency injection, authorization metadata, and typed HTTP results. They work well for focused services and can scale through route groups and separate handler methods. The risk is putting every route and business rule into Program.cs. I organize endpoints by feature and keep contracts explicit. On .NET 8, minimal endpoints do not automatically apply MVC's DataAnnotations validation behavior, so validation must be deliberately implemented rather than assumed.

**Real-World Analogy or Example:** A small document-processing service groups its operational endpoints under one route prefix.

**Implementation Details:** Independent .NET 8 route group.

```csharp
var operations = app.MapGroup("/operations");
operations.MapGet("/ready", () => TypedResults.Ok(new { ready = true }));
```

Add authorization to sensitive groups, and explicitly validate complex input with application logic or an endpoint filter.

<a id="api-routing"></a>
### Routing

**Simplest Definition:** API routing combines paths and HTTP verbs to select a handler.

**How to Explain in an Interview:** I use predictable route templates and explicit method constraints so clients can reason about resources. Route groups can share prefixes and metadata, while route names support link generation without hardcoding every URL. A route constraint only helps matching; it is not a substitute for input validation or authorization. I avoid making database implementation details part of public URLs. When routes evolve, I consider old clients and generated links rather than silently changing the meaning of an existing endpoint.

**Real-World Analogy or Example:** Listing an order's items has a stable nested resource route even after database tables change.

**Implementation Details:** Independent route fragment.

```csharp
app.MapGet("/api/orders/{orderId:int}/items",
    (int orderId) => Results.Ok(new { orderId, count = 0 }))
   .WithName("OrderItems");
```

Check parent existence and caller access before returning real child data.

<a id="dtos"></a>
### DTOs

**Simplest Definition:** Data transfer objects define data crossing an application boundary.

**How to Explain in an Interview:** DTOs decouple the API contract from persistence and domain implementation. A create request should contain only fields the caller may set, while a response can include server-generated identifiers and safe computed values. This avoids overposting, navigation cycles, and accidental exposure of internal columns. Mapping adds work but makes compatibility decisions deliberate. I also distinguish absent fields from explicit nulls in update contracts because a single record with nullable properties may not capture partial-update semantics correctly.

**Real-World Analogy or Example:** A create-order request cannot choose its own approval status or database identity.

**Implementation Details:** Independent request/response definitions.

```csharp
public sealed record CreateOrderRequest(string ProductCode, int Quantity);
public sealed record OrderResponse(int Id, string Status);
```

Validate strings and quantities, and derive the owner from the authenticated identity rather than a caller-controlled owner field.

<a id="api-validation"></a>
### Model Validation

**Simplest Definition:** API validation rejects malformed or unacceptable request data before applying an operation.

**How to Explain in an Interview:** I validate input in layers. Binding catches malformed values, structural rules catch missing or out-of-range data, and domain logic checks business constraints. ApiController supplies automatic model-state responses, but minimal APIs on .NET 8 need explicit validation. Consistent problem responses help clients show useful errors. Validation is not authorization, and a client passing validation does not prove a referenced entity belongs to it. Database constraints remain essential for rules that concurrent requests can race.

**Real-World Analogy or Example:** A search page size is bounded to prevent an accidental request for millions of rows.

**Implementation Details:** Independent minimal endpoint.

```csharp
app.MapGet("/api/search", (int pageSize = 25) =>
{
    if (pageSize is < 1 or > 100)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["pageSize"] = ["Use a value from 1 to 100."]
        });
    return Results.Ok(new { pageSize });
});
```

Do not expose internal validation exception stack traces.

<a id="versioning"></a>
### API Versioning

**Simplest Definition:** API versioning lets incompatible contracts coexist during client migration.

**How to Explain in an Interview:** I version when a contract change breaks existing expectations, not for every deployment. Paths, headers, and media types offer different discoverability and caching trade-offs. I choose one strategy and document retirement timelines, supported versions, and compatibility rules. Additive changes can still surprise strict clients, so compatibility requires testing. Versioning also has an operational cost: several contracts may need maintenance simultaneously. The framework does not decide the business policy for deprecating an endpoint.

**Real-World Analogy or Example:** Version two introduces a structured address while older mobile clients still send a single address string.

**Implementation Details:** Independent path-versioned endpoints; no versioning package required.

```csharp
app.MapGet("/api/v1/address-format", () => new { format = "text" });
app.MapGet("/api/v2/address-format", () => new { format = "structured" });
```

For richer policies, `Asp.Versioning.Http` is optional; do not confuse it with built-in route matching.

<a id="openapi"></a>
### OpenAPI

**Simplest Definition:** OpenAPI describes HTTP operations, schemas, parameters, responses, and security requirements in a machine-readable document.

**How to Explain in an Interview:** OpenAPI helps clients discover an API and supports generated clients, interactive exploration, and contract testing. It describes what should happen; it does not enforce authentication or prove the implementation follows the description. I document error responses and security schemes, not only successful payloads. Generated schemas also need review for nullable fields and version compatibility. On .NET 8, common tooling uses external packages, while later .NET releases have different first-party document-generation options.

**Real-World Analogy or Example:** A mobile team generates typed request models from the order API's published contract.

**Implementation Details:** .NET 8; optional `Swashbuckle.AspNetCore` package.

```csharp
// Before Build:
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
// After Build:
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
```

Documentation UI access is a separate exposure decision, not an authorization policy for the API.

<a id="exceptions"></a>
### Exception Handling

**Simplest Definition:** Exception handling converts unexpected failures into controlled responses and diagnostic records.

**How to Explain in an Interview:** I distinguish expected outcomes, such as a missing order, from unexpected faults, such as a failed dependency. Expected outcomes get deliberate status codes, while centralized exception handling records faults and returns a safe problem response. Production clients should not receive connection strings, SQL text, or stack traces. The handler needs to wrap later middleware, and it cannot reliably replace a response that has already started. Cancellation caused by a disconnected client also should not be treated like an ordinary server defect.

**Real-World Analogy or Example:** A failed downstream call returns a generic problem with a trace identifier for support.

**Implementation Details:** Independent .NET 8 startup fragments.

```csharp
// Before Build:
builder.Services.AddProblemDetails();
// Early after Build:
app.UseExceptionHandler();
```

Use environment-specific developer diagnostics only locally and map known domain failures explicitly.

<a id="api-security"></a>
### API Security

**Simplest Definition:** API security combines identity validation, access decisions, safe input handling, and transport protection.

**How to Explain in an Interview:** I defend an API in layers rather than equating a bearer token with complete protection. The handler validates issuer, audience, signature, and lifetime, then authorization checks scopes, roles, and the particular resource. HTTPS protects transit; parameterized queries protect SQL value boundaries; bounded inputs and rate limits protect capacity. CORS only controls browser cross-origin access and does not authorize callers. I also avoid accepting ID tokens as API access tokens because their intended audience and purpose differ.

**Real-World Analogy or Example:** A signed-in customer still cannot retrieve another customer's invoice by changing its identifier.

**Implementation Details:** Independent endpoint fragment; assumes correctly configured bearer authentication and authorization.

```csharp
app.MapGet("/api/private-status", () => Results.Ok("available"))
   .RequireAuthorization();
```

Resource ownership and scope requirements need additional policies or application checks; authentication alone is insufficient.

<a id="blazor"></a>
## 6.5 Blazor

**Simplest Definition:** Blazor builds web user interfaces from Razor components using .NET.

**How to Explain in an Interview:** Blazor shares a component model across several rendering and hosting arrangements. Components can render statically on the server, become interactive through a server circuit, or execute in the browser through WebAssembly. The render mode affects startup, latency, connectivity, hosting cost, and access to server resources. I make that choice explicitly rather than describing Blazor as always client-side or always server-side. Regardless of mode, browser-visible UI decisions cannot replace authorization at the server boundary.

**Real-World Analogy or Example:** A public catalog renders static HTML while its account area enables server interactivity.

**Implementation Details:** Independent `.razor` component, static-compatible.

```razor
@page "/welcome"
<h1>Welcome</h1>
<p>Rendered at @DateTimeOffset.UtcNow.ToString("u")</p>
```

An event handler needs an interactive render mode; static SSR alone does not wire browser clicks to C#.

<a id="razor-components"></a>
### Razor Components

**Simplest Definition:** Razor components combine UI markup, parameters, and optional behavior in `.razor` files.

**How to Explain in an Interview:** A Razor component is a reusable unit in a render tree rather than an MVC view that simply writes one response. Parameters flow from parents, callbacks communicate events upward, and rendering updates the visible UI when state changes in an interactive context. That model encourages composition, but components can become tightly coupled if they share mutable state without clear ownership. I keep parameter contracts small and treat rendering as presentation, not a place to run side-effecting business operations.

**Real-World Analogy or Example:** Several screens reuse one status badge while supplying different status values.

**Implementation Details:** Independent `StatusBadge.razor`; ComponentBase/Parameter namespaces supplied by a normal Blazor template.

```razor
<span class="status">@Text</span>
@code {
    [Parameter]
    public string Text { get; set; } = "Unknown";
}
```

Avoid mutating parameters to communicate changes back to the parent.

<a id="server-interactivity"></a>
### Blazor Server Interactivity

**Simplest Definition:** Server interactivity executes component behavior on the server and sends UI updates over a circuit.

**How to Explain in an Interview:** The browser forwards UI events to a server-side component instance and receives rendering updates over a persistent connection. This provides a small initial client payload and direct access to server services, but interaction latency depends on the network and each connected circuit consumes server resources. Disconnects require a deliberate user experience. A scoped service can live for the circuit rather than one HTTP request, so I avoid treating a long-lived scoped DbContext as a safe unit of work.

**Real-World Analogy or Example:** An internal dashboard uses low-latency corporate connectivity but shows reconnect status during network interruptions.

**Implementation Details:** .NET 8 Blazor Web App fragment; assumes an `App` root component.

```csharp
// Before Build:
builder.Services.AddRazorComponents().AddInteractiveServerComponents();
// After Build:
app.UseAntiforgery();
app.MapRazorComponents<App>().AddInteractiveServerRenderMode();
```

Use an EF Core context factory for short operations; never share a context across overlapping events.

<a id="wasm"></a>
### Blazor WebAssembly

**Simplest Definition:** Blazor WebAssembly runs .NET component code inside the browser's WebAssembly environment.

**How to Explain in an Interview:** WebAssembly moves UI execution to the client, reducing the need for a server circuit and allowing some local interaction after startup. The trade-offs include download size, startup work, browser constraints, and the need to call APIs for protected data. Downloaded assemblies and configuration are public to the user, so they cannot contain secrets. A hidden component or client-side role check is not security. The API must validate access tokens and authorize every sensitive operation independently.

**Real-World Analogy or Example:** A browser-based planner edits a local draft but saves it through an authenticated server API.

**Implementation Details:** Standalone WebAssembly client Program.cs fragment; package `Microsoft.AspNetCore.Components.WebAssembly`.

```csharp
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.Services.AddScoped(_ => new HttpClient
{
    BaseAddress = new Uri(builder.HostEnvironment.BaseAddress)
});
```

Root component registration and `RunAsync()` belong to the client template; this fragment only configures HTTP.

<a id="webapp"></a>
### Blazor Web App

**Simplest Definition:** The .NET 8 Blazor Web App model combines server rendering with optional component interactivity.

**How to Explain in an Interview:** A Blazor Web App can start with static server-rendered pages and opt components into interactive server, WebAssembly, or automatic modes when configured. This avoids forcing the entire site into one execution model. However, render-mode boundaries affect serialization, dependency availability, and state. Prerendering can execute initialization before the interactive instance starts, so careless data loading may run twice. I choose modes around user experience and deployment constraints and test both the initial render and subsequent interactive navigation.

**Real-World Analogy or Example:** A product page arrives as HTML while a server-interactive quantity widget handles later input.

**Implementation Details:** Independent `.razor` page; assumes server interactivity registration from its topic.

```razor
@page "/counter"
@rendermode InteractiveServer
@using static Microsoft.AspNetCore.Components.Web.RenderMode
<button @onclick="() => count++">Count: @count</button>
@code { private int count; }
```

Interactive WebAssembly additionally requires a client project and matching registrations.

<a id="components"></a>
### Components

**Simplest Definition:** Components encapsulate reusable UI state and interactions behind explicit inputs and callbacks.

**How to Explain in an Interview:** I design a component like a small API: inputs describe what it displays, and callbacks describe what the parent may react to. Local state belongs inside only when its lifecycle matches the component. Shared application state needs clear ownership so several components do not silently overwrite it. Composition keeps screens manageable, but excessive tiny components can obscure the flow. I also use stable keys for identity-sensitive lists and release subscriptions or timers when components are disposed.

**Real-World Analogy or Example:** A reusable save button notifies its parent instead of directly knowing the parent's database service.

**Implementation Details:** Independent `SaveButton.razor`, requires an interactive parent/mode.

```razor
<button @onclick="Save">Save</button>
@code {
    [Parameter] public EventCallback OnSave { get; set; }
    private Task Save() => OnSave.InvokeAsync();
}
```

Await callbacks to preserve error propagation; avoid `async void` handlers.

<a id="data-binding"></a>
### Data Binding

**Simplest Definition:** Data binding connects displayed input values to component state.

**How to Explain in an Interview:** One-way binding renders state, while two-way binding also updates state from user input events. Blazor's bind syntax expands into a value plus a corresponding change handler, so the chosen event affects responsiveness and parsing. Immediate input updates can be useful but may trigger excessive work if each keystroke calls a service. I separate editing state from saved data and validate on the server. Binding a field successfully does not establish that its value is valid or authorized.

**Real-World Analogy or Example:** A name preview updates while typing, but saving the profile still performs server validation.

**Implementation Details:** Independent interactive `.razor` fragment.

```razor
<label>Name <input @bind="name" @bind:event="oninput" /></label>
<p>Hello, @name</p>
@code { private string name = ""; }
```

For forms, use EditForm/Input components and appropriate validation; binding alone supplies none.

<a id="lifecycle"></a>
### Component Lifecycle

**Simplest Definition:** Component lifecycle methods coordinate initialization, parameter changes, rendering, and cleanup.

**How to Explain in an Interview:** I put parameter-dependent loading in OnParametersSetAsync and reserve OnAfterRenderAsync for work that requires rendered elements, such as JavaScript interop. Initialization is not guaranteed to run just once across prerendering and interactive startup. Long-running work also needs cancellation and cleanup when navigation removes the component. Render methods should not trigger uncontrolled state changes that cause loops. I distinguish component lifetime from request lifetime because interactive server components may persist long after the original HTTP response ends.

**Real-World Analogy or Example:** Navigating away from a slow report cancels its pending load rather than updating an abandoned component.

**Implementation Details:** Independent component; uses cancellable delay as a stand-in for an async service.

```razor
@implements IDisposable
<p>@status</p>
@code {
    private readonly CancellationTokenSource stop = new();
    private string status = "Loading";
    protected override async Task OnInitializedAsync()
    {
        try {
            await Task.Delay(100, stop.Token);
            status = "Ready";
        } catch (OperationCanceledException) when (stop.IsCancellationRequested) { }
    }
    public void Dispose() { stop.Cancel(); stop.Dispose(); }
}
```

Do not access browser DOM APIs during static prerendering.

<a id="realtime"></a>
## 6.6 Real-Time Applications

**Simplest Definition:** Real-time web applications deliver updates promptly without requiring manual page refreshes.

**How to Explain in an Interview:** I start with the direction and reliability requirements. Server-sent events fit one-way streams, WebSockets support bidirectional messages, and SignalR adds higher-level connection and transport handling. Low latency does not guarantee delivery, ordering across reconnects, or durable storage. Important events need identifiers, persistence, and a way to catch up after disconnection. I also budget for connection count and slow consumers because persistent connections have different resource and scaling characteristics from short HTTP requests.

**Real-World Analogy or Example:** A dispatch board receives immediate shipment updates and reloads authoritative state after reconnecting.

**Implementation Details:** Protocol choice table; independent SignalR registration fragment.

```csharp
builder.Services.AddSignalR();
```

| Need | Candidate | Application responsibility |
|---|---|---|
| One-way browser updates | SSE | Replay IDs and reconnect policy |
| Full-duplex custom protocol | WebSockets | Framing, validation, backpressure |
| Hub methods and groups | SignalR | Authorization and durable recovery |

<a id="signalr"></a>
### ASP.NET Core SignalR

**Simplest Definition:** ASP.NET Core SignalR provides server/client messaging over managed persistent connections.

**How to Explain in an Interview:** Core SignalR offers hubs, client invocation, groups, and transport negotiation so I do not have to build every connection detail. It generally prefers WebSockets when available and can use other supported transports. It remains an application messaging layer, not a durable broker. Reconnect behavior, missed events, and multi-server fan-out need deliberate design. It also differs from classic SignalR in packages and protocol, so upgrading an old hub requires compatible clients and revised startup code.

**Real-World Analogy or Example:** An operations screen subscribes to shipment changes but reloads the shipment list after reconnecting.

**Implementation Details:** Independent server registration/mapping; separate empty hub type.

```csharp
builder.Services.AddSignalR();
// After Build:
app.MapHub<UpdatesHub>("/updates");
// Separate type:
public sealed class UpdatesHub : Microsoft.AspNetCore.SignalR.Hub { }
```

Protect sensitive hubs and validate origin/token handling; never log bearer tokens in query strings.

<a id="hubs"></a>
### Hubs

**Simplest Definition:** A hub exposes server methods and provides access to connected SignalR clients.

**How to Explain in an Interview:** Hub methods form a remote-call contract, so I validate inputs and authorize operations as carefully as HTTP endpoints. Hub instances are short-lived and should not store durable state or per-user application data. Connection IDs can change, and group membership is a routing convenience rather than an authorization boundary. For server-initiated notifications outside a hub invocation, I inject IHubContext instead of constructing a hub. I also await sends so failures and connection lifecycle behavior remain observable.

**Real-World Analogy or Example:** An authenticated dashboard can ping a hub, while joining a customer's update group requires a server-side access check.

**Implementation Details:** Standalone Core SignalR hub; assumes authentication services and middleware.

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

[Authorize]
public sealed class DashboardHub : Hub
{
    public Task Ping() =>
        Clients.Caller.SendAsync("Pong", cancellationToken: Context.ConnectionAborted);
}
```

Do not trust client-selected group names without resource authorization.

<a id="websockets"></a>
### WebSockets

**Simplest Definition:** WebSockets establish a long-lived, bidirectional message channel over an upgraded HTTP connection.

**How to Explain in an Interview:** WebSockets remove repeated request overhead for ongoing two-way communication, but raw sockets leave substantial work to the application. Receives can contain fragments rather than complete messages, so I enforce message-size limits and assemble frames deliberately. I also handle cancellation, close handshakes, slow consumers, and reconnects. Browser origin checks and authentication need attention because CORS middleware is not a general WebSocket security gate. I use SignalR unless a custom protocol or interoperability requirement justifies owning those details.

**Real-World Analogy or Example:** A collaborative editor exchanges small operations continuously rather than repeatedly opening polling requests.

**Implementation Details:** Independent handshake-only endpoint, not a production messaging loop.

```csharp
using System.Net.WebSockets;

app.UseWebSockets();
app.Map("/socket", async context =>
{
    if (!context.WebSockets.IsWebSocketRequest)
    {
        context.Response.StatusCode = 400;
        return;
    }
    using var socket = await context.WebSockets.AcceptWebSocketAsync();
    await socket.CloseAsync(WebSocketCloseStatus.NormalClosure,
        "Demo complete", context.RequestAborted);
});
```

Add trusted-origin checks, authentication, bounded receive loops, and timeouts for real use.

<a id="sse"></a>
### Server-Sent Events

**Simplest Definition:** SSE streams UTF-8 server events over an ordinary long-lived HTTP response.

**How to Explain in an Interview:** SSE fits notifications or progress feeds where data mainly flows from the server to the browser. The browser's EventSource can reconnect, and event identifiers support application-defined replay. SSE is simpler than a bidirectional socket, but it still consumes server resources and can be buffered by proxies. I flush complete events, stop work on disconnection, and avoid treating reconnection as guaranteed replay. Native EventSource also has authentication constraints, so I choose cookie or token arrangements deliberately.

**Real-World Analogy or Example:** A report page receives progress events while submitting control actions through normal HTTP requests.

**Implementation Details:** Independent .NET 8 finite SSE endpoint.

```csharp
app.MapGet("/events", async (HttpContext context) =>
{
    context.Response.ContentType = "text/event-stream";
    for (int i = 1; i <= 3; i++)
    {
        await context.Response.WriteAsync(
            $"id: {i}\ndata: progress-{i}\n\n", context.RequestAborted);
        await context.Response.Body.FlushAsync(context.RequestAborted);
        await Task.Delay(100, context.RequestAborted);
    }
});
```

Configure proxy buffering appropriately; sanitize multiline user content before framing events.

<a id="notifications"></a>
### Real-Time Notifications

**Simplest Definition:** Real-time notifications tell connected users that application state has changed.

**How to Explain in an Interview:** I treat notifications as hints about authoritative state unless the system explicitly implements durable delivery. A database commit and a network send are not atomic, so sending directly after a transaction can lose an update if the process crashes. Important workflows can use an outbox and idempotent consumers, while clients fetch current state after reconnecting. I target authenticated users or authorized groups and avoid sending sensitive details unnecessarily. Delivery receipts and read receipts also represent different business states.

**Real-World Analogy or Example:** An invoice notification contains an invoice ID; the client retrieves its details through an authorized API.

**Implementation Details:** Independent service method; assumes an authenticated Core SignalR hub named `UpdatesHub` and a server-verified user ID.

```csharp
using Microsoft.AspNetCore.SignalR;

static Task NotifyAsync(IHubContext<UpdatesHub> hub, string userId,
    int invoiceId, CancellationToken cancellationToken) =>
    hub.Clients.User(userId).SendAsync("InvoiceChanged",
        new { invoiceId }, cancellationToken);
```

The user identifier must match configured SignalR identity mapping, not a connection ID.

Official references: [ASP.NET Core fundamentals](https://learn.microsoft.com/aspnet/core/fundamentals/?view=aspnetcore-8.0), [Blazor render modes](https://learn.microsoft.com/aspnet/core/blazor/components/render-modes?view=aspnetcore-8.0), [Core SignalR](https://learn.microsoft.com/aspnet/core/signalr/introduction?view=aspnetcore-8.0).
