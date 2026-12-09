Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-app-service">2. Azure App Service ⭐</a>
│   ├── <a href="#app-service-plan">App Service Plan</a>
│   ├── <a href="#web-app-deployment">Web App Deployment</a>
│   ├── <a href="#deployment-slots">Deployment Slots</a>
│   ├── <a href="#scaling">Scaling</a>
│   └── <a href="#configuration">Configuration</a>
│
</pre>

> **Examples:** Independent modern ASP.NET Core/.NET snippets and PowerShell commands for study, not executed deployment instructions. Names are synthetic. Select a supported runtime and plan for the target region; plan features and limits vary.

<a id="azure-app-service"></a>
# 2. Azure App Service ⭐

**Simplest Definition:** App Service hosts web applications and APIs while Azure manages the underlying hosting platform.

**How to Explain in an Interview:** I use App Service when I want to deploy a web application without operating the host operating system. It provides integration points for TLS, deployment, identity, diagnostics, and supported scaling features. I still manage my application dependencies, configuration, authorization, and data. Its compute comes from an App Service plan, so applications sharing that plan can compete for capacity. The practical trade-off is reduced infrastructure work versus platform constraints: background processing, networking, runtime support, and release isolation must fit the chosen hosting model.

**Real-World Analogy or Example:** A restaurant rents a maintained commercial kitchen but still writes the menu and controls who enters its stockroom.

**Implementation Details:** A minimal ASP.NET Core API remains ordinary application code. This complete teaching `Program.cs` exposes only a basic liveness endpoint.

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHealthChecks();
var app = builder.Build();
app.MapHealthChecks("/health/live");
app.Run();
```

Configure App Service Health Check to use an appropriate endpoint. Process liveness alone does not establish that the database or business workflow is ready.

```mermaid
flowchart LR
    U[HTTPS client] --> F[App Service routing]
    F --> W1[App worker instance]
    F --> W2[App worker instance]
    W1 --> D[External durable data]
    W2 --> D
    P[App Service plan] -. supplies capacity .-> W1
    P -. supplies capacity .-> W2
```

---

<a id="app-service-plan"></a>
## App Service Plan

**Simplest Definition:** An App Service plan defines the compute capacity and hosting features available to its applications.

**How to Explain in an Interview:** The web app is the logical application, while the plan determines its hosting capacity, operating system, region, and pricing tier. In dedicated tiers, multiple apps and slots in one plan share its worker resources. I separate workloads into different plans when they need independent capacity or stronger performance isolation. The trade-off is cost versus contention: sharing can be economical, but scaling or overloading one app can affect its neighbors. Feature availability, including slots and networking options, depends on the selected tier.

**Real-World Analogy or Example:** The plan is an apartment building's available utilities; each web app is a tenant drawing from the building's capacity.

**Implementation Details:** Inspect both the app-to-plan association and the plan's configured capacity.

```powershell
az webapp show --resource-group rg-study --name study-orders-api --query "{name:name,plan:serverFarmId}"
az appservice plan show --resource-group rg-study --name plan-study --query "{sku:sku.name,instances:sku.capacity,location:location}"
```

Dedicated-plan compute charges are primarily based on plan capacity, not only the number of HTTP requests. Stopping an app does not necessarily stop plan charges.

---

<a id="web-app-deployment"></a>
## Web App Deployment

**Simplest Definition:** Deployment publishes a tested application artifact into an App Service application or deployment slot.

**How to Explain in an Interview:** I build and test once, publish an immutable artifact, and promote that artifact through controlled environments. Runtime compatibility, app settings, identity, and network access must be prepared separately from the code package. For production I prefer a staged rollout with health checks and a rollback plan rather than copying files directly into the live app. The trade-off is release-process complexity, but it improves repeatability. Database migrations deserve their own compatibility strategy because rolling back application files does not undo a schema or data change.

**Real-World Analogy or Example:** A publisher prints one approved edition and ships that same edition to each store instead of editing pages at the checkout counter.

**Implementation Details:** Illustrative PowerShell for an existing ASP.NET Core project and staging slot. The publish directory's contents, not its parent directory, must be at the ZIP root.

```powershell
dotnet publish --configuration Release --output .\publish
if ($LASTEXITCODE -ne 0) { throw 'Publish failed.' }
Compress-Archive -Path .\publish\* -DestinationPath .\app.zip
az webapp deploy --resource-group rg-study --name study-orders-api --slot staging --src-path .\app.zip --type zip
if ($LASTEXITCODE -ne 0) { throw 'Deployment failed.' }
```

Use fresh artifact paths in a pipeline. The target needs a compatible runtime; credentials should come from a scoped federated pipeline identity rather than a checked-in publish profile.

---

<a id="deployment-slots"></a>
## Deployment Slots

**Simplest Definition:** A deployment slot is a separately addressable app environment that can exchange application content and eligible settings with another slot.

**How to Explain in an Interview:** I deploy a release to a staging slot, validate it, warm it up, and then swap it into production. This reduces release disruption and makes application rollback easier because the previous version can remain in the other slot. Slots share plan capacity and are real running applications, not free isolated servers. Environment-specific settings should be marked as slot settings. A swap also does not roll back a shared database, queue side effect, or external dependency, so backward-compatible changes still matter.

**Real-World Analogy or Example:** Prepare a second stage while the current performance continues, then redirect the audience only after sound and lighting checks.

**Implementation Details:** This is the documented swap operation for already provisioned apps and slots; it is not executed here.

```powershell
az webapp deployment slot swap --resource-group rg-study --name study-orders-api --slot staging --target-slot production
if ($LASTEXITCODE -ne 0) { throw 'Slot swap failed.' }
```

| Usually evaluated for swapping | Must be reviewed separately |
|---|---|
| Application content and swappable settings | Slot-sticky settings |
| Source-slot warm-up and readiness | Identity and networking configuration |
| Previous application version | Database changes and external side effects |

Use a supported plan tier, restrict staging access, and prevent test slots from unintentionally consuming production messages or sending real emails.

---

<a id="scaling"></a>
## Scaling

**Simplest Definition:** Scaling up changes worker size; scaling out changes the number of application instances.

**How to Explain in an Interview:** I distinguish needing a larger machine from needing more machines. Scale-up can help a resource-heavy process, while scale-out spreads requests across instances when the application is safe to distribute. Autoscaling should use workload signals, sensible limits, and cooldowns, not just a hope that CPU will tell the whole story. The trade-off is increased cost and distributed-state complexity. Database capacity, connection limits, locks, and downstream throttling can become bottlenecks even after the web tier gains instances.

**Real-World Analogy or Example:** A café can buy a faster coffee machine or open more serving counters, but neither helps if the water supply is exhausted.

**Implementation Details:** This C# teaching endpoint exposes which worker handled a request without assuming process memory is shared.

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/diagnostics/instance", () => new
{
    Instance = Environment.GetEnvironmentVariable("WEBSITE_INSTANCE_ID")
        ?? Environment.MachineName
});
app.Run();
```

Restrict diagnostics in real applications. Keep authoritative sessions and state in an appropriate shared store; autoscaling does not synchronize in-memory dictionaries or background jobs across instances.

---

<a id="configuration"></a>
## Configuration

**Simplest Definition:** App Service configuration supplies environment-specific runtime settings without embedding them in the application artifact.

**How to Explain in an Interview:** I separate deployable code from environment configuration so the same build can run in staging and production. ASP.NET Core reads configuration through providers, and App Service settings are exposed as environment variables. Secrets should come from an appropriate secret store or be avoided through managed identity. Some setting changes restart the app, and slot-specific values need explicit handling. The trade-off is operational flexibility versus configuration drift, so I validate required settings on startup and manage them through reviewed automation.

**Real-World Analogy or Example:** The same card terminal software receives a different store identifier and tax policy at each location.

**Implementation Details:** In an ASP.NET Core application, environment variable `Orders__MaxPageSize` maps to `Orders:MaxPageSize`.

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOptions<OrderSettings>()
    .Bind(builder.Configuration.GetSection("Orders"))
    .Validate(s => s.MaxPageSize is > 0 and <= 200,
        "Orders:MaxPageSize must be between 1 and 200.")
    .ValidateOnStart();
var app = builder.Build();
app.Run();

public sealed class OrderSettings
{
    public int MaxPageSize { get; set; }
}
```

Do not log entire configuration objects or secret values. App Service Key Vault references and application-side Key Vault SDK access have different refresh and identity configuration paths.

**References:** [App Service overview](https://learn.microsoft.com/azure/app-service/overview), [App Service plans](https://learn.microsoft.com/azure/app-service/overview-hosting-plans), [deployment slots](https://learn.microsoft.com/azure/app-service/deploy-staging-slots), [app settings](https://learn.microsoft.com/azure/app-service/configure-common).
