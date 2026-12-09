Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-app-configuration">7. Azure App Configuration</a>
│   ├── <a href="#key-value-configuration">Key-Value Configuration</a>
│   ├── <a href="#feature-flags">Feature Flags</a>
│   └── <a href="#key-vault-integration">Key Vault Integration</a>
│
</pre>

> **Setup:** Independent modern ASP.NET Core examples use `Microsoft.Azure.AppConfiguration.AspNetCore` and `Azure.Identity`. Feature flags additionally use a compatible `Microsoft.FeatureManagement.AspNetCore` 4.x library. Existing resources, keys, and identities must be configured; examples have not been executed.
>
> `AppConfigEndpoint` is a nonsecret bootstrap setting. The deployed workload uses managed identity with **App Configuration Data Reader** access. Local-only examples can substitute an authorized developer credential.

<a id="azure-app-configuration"></a>
# 7. Azure App Configuration

**Simplest Definition:** App Configuration centrally stores application settings and feature flags that can be shared and managed independently of application code.

**How to Explain in an Interview:** I use App Configuration when multiple app instances need centrally managed settings, labels, or feature flags. The .NET provider loads selected values into the normal configuration system, so the application can continue using familiar configuration and options abstractions. I distinguish startup loading from dynamic refresh: changing a stored value does not automatically update every captured variable. The trade-off is another dependency and a defined staleness window, so I validate required settings, monitor refresh failures, and use Key Vault references rather than treating ordinary configuration as a secret store.

**Real-World Analogy or Example:** A restaurant chain publishes a shared menu policy centrally while each branch keeps a local working copy.

**Implementation Details:** This startup-loading example requires an existing `Study:Message` key. The trimmed prefix makes it available locally as `Message`.

```csharp
using Azure.Identity;

var builder = WebApplication.CreateBuilder(args);
string endpoint = builder.Configuration["AppConfigEndpoint"]
    ?? throw new InvalidOperationException("AppConfigEndpoint is required.");
builder.Configuration.AddAzureAppConfiguration(options => options
    .Connect(new Uri(endpoint), new ManagedIdentityCredential())
    .Select("Study:*")
    .TrimKeyPrefix("Study:"));
string message = builder.Configuration["Message"]
    ?? throw new InvalidOperationException("Study:Message is required.");
var app = builder.Build();
app.MapGet("/message", () => Results.Ok(new { Message = message }));
app.Run();
```

`message` is captured at startup; this example intentionally does not implement live refresh. Configuration-provider order determines precedence when multiple providers contain the same key.

```mermaid
flowchart LR
    Store[App Configuration store] --> Provider[Selected keys and local cache]
    Provider --> Options[Application configuration / options]
    Request[Incoming request] -. may trigger configured refresh .-> Provider
    Store -. Key Vault reference .-> Vault[Key Vault secret]
```

---

<a id="key-value-configuration"></a>
## Key-Value Configuration

**Simplest Definition:** Key-value configuration maps a named setting to a value, optionally distinguished by labels and other metadata.

**How to Explain in an Interview:** I design keys with stable prefixes and use labels deliberately for environment or deployment variants. In .NET, hierarchical keys bind naturally to typed options. For dynamic updates I register refresh triggers, enable the middleware, and read values through an abstraction that observes changes, such as scoped options snapshots. A sentinel can coordinate a multi-key rollout when it is updated last. The trade-off is eventual propagation: refresh checks are interval-limited and request-driven, so the triggering request may still see the previous cached configuration.

**Real-World Analogy or Example:** A shop updates several price-list pages, then changes the edition number so branches know to reload the completed edition.

**Implementation Details:** This independent app needs existing `Study:Display:Message` and `Study:Sentinel` keys. The sentinel is changed after related settings are updated.

```csharp
using Azure.Identity;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);
string endpoint = builder.Configuration["AppConfigEndpoint"]
    ?? throw new InvalidOperationException("AppConfigEndpoint is required.");
builder.Configuration.AddAzureAppConfiguration(options => options
    .Connect(new Uri(endpoint), new ManagedIdentityCredential())
    .Select("Study:*")
    .TrimKeyPrefix("Study:")
    .ConfigureRefresh(refresh => refresh
        .Register("Study:Sentinel", refreshAll: true)
        .SetRefreshInterval(TimeSpan.FromSeconds(30))));
builder.Services.AddAzureAppConfiguration();
builder.Services.AddOptions<DisplaySettings>()
    .Bind(builder.Configuration.GetSection("Display"))
    .Validate(s => !string.IsNullOrWhiteSpace(s.Message),
        "Display:Message is required.")
    .ValidateOnStart();
var app = builder.Build();
app.UseAzureAppConfiguration();
app.MapGet("/message", (IOptionsSnapshot<DisplaySettings> settings) =>
    Results.Ok(new { settings.Value.Message }));
app.Run();

public sealed class DisplaySettings
{
    public string Message { get; set; } = string.Empty;
}
```

The refresh interval is not a guaranteed global propagation deadline. The provider can retain cached values after a refresh failure; monitor its warning logs instead of assuming every change succeeded immediately. `IOptions<T>` alone does not provide dynamic rereading.

---

<a id="feature-flags"></a>
## Feature Flags

**Simplest Definition:** A feature flag controls whether a behavior is enabled without requiring a new application binary.

**How to Explain in an Interview:** Feature flags separate deploying code from exposing it. I use them for staged rollouts, experiments, and operational kill switches, with clear ownership and removal dates. A flag can evaluate targeting or time-based rules, but those rules are not authorization: a user must still have permission to perform the operation. The trade-off is additional runtime states and testing complexity. I define safe disabled behavior, make evaluation consistent where a workflow needs it, and remove obsolete branches so temporary rollout controls do not become permanent accidental architecture.

**Real-World Analogy or Example:** A store installs a new checkout counter but opens it only for selected trial periods before a wider launch.

**Implementation Details:** Create a `BetaCheckout` flag in the store. `UseFeatureFlags` loads feature definitions, while middleware enables request-driven refresh checks.

```csharp
using Azure.Identity;
using Microsoft.FeatureManagement;

var builder = WebApplication.CreateBuilder(args);
string endpoint = builder.Configuration["AppConfigEndpoint"]
    ?? throw new InvalidOperationException("AppConfigEndpoint is required.");
builder.Configuration.AddAzureAppConfiguration(options => options
    .Connect(new Uri(endpoint), new ManagedIdentityCredential())
    .UseFeatureFlags());
builder.Services.AddAzureAppConfiguration();
builder.Services.AddFeatureManagement();
var app = builder.Build();
app.UseAzureAppConfiguration();
app.MapGet("/checkout-mode", async (IVariantFeatureManager features) =>
    Results.Ok(new
    {
        Mode = await features.IsEnabledAsync("BetaCheckout") ? "Beta" : "Stable"
    }));
app.Run();
```

The two modes are intentional supported behaviors, not an exception-hiding fallback. Test enabled, disabled, targeting, and stale-configuration scenarios; do not use a client-visible flag to protect an otherwise unauthorized server endpoint.

---

<a id="key-vault-integration"></a>
## Key Vault Integration

**Simplest Definition:** App Configuration can store references to Key Vault secrets while the application resolves the actual secret values securely.

**How to Explain in an Interview:** I keep ordinary settings and secret references in App Configuration, but keep secret material in Key Vault. The configuration provider recognizes a correctly typed reference and uses the application's credential to retrieve its value. That means the application needs access to both services; App Configuration does not magically grant vault access. The trade-off is coordinated refresh and failure behavior. A secret rotation, a configuration refresh, and an App Service platform Key Vault reference are different mechanisms, so I define which one owns refreshing and verify it explicitly.

**Real-World Analogy or Example:** A shared operations manual records where a protected key is stored, but only an authorized employee can open the key cabinet.

**Implementation Details:** Store `Study:Payments:ApiKey` as a Key Vault reference, not a plain string. This startup example resolves and validates it without exposing its value.

```csharp
using Azure.Identity;

var builder = WebApplication.CreateBuilder(args);
string endpoint = builder.Configuration["AppConfigEndpoint"]
    ?? throw new InvalidOperationException("AppConfigEndpoint is required.");
var credential = new ManagedIdentityCredential();
builder.Configuration.AddAzureAppConfiguration(options => options
    .Connect(new Uri(endpoint), credential)
    .Select("Study:*")
    .TrimKeyPrefix("Study:")
    .ConfigureKeyVault(vault => vault.SetCredential(credential)));
if (string.IsNullOrWhiteSpace(builder.Configuration["Payments:ApiKey"]))
    throw new InvalidOperationException("Payments:ApiKey is required.");
var app = builder.Build();
app.Run();
```

The identity requires an appropriate Key Vault secret-reading role and network access in addition to App Configuration access. The reference content type is `application/vnd.microsoft.appconfig.keyvaultref+json;charset=utf-8`; its value identifies a secret URI. Configure secret-refresh behavior separately when rotation must be observed without restarting.

**References:** [ASP.NET Core integration](https://learn.microsoft.com/azure/azure-app-configuration/quickstart-aspnet-core-app), [dynamic refresh](https://learn.microsoft.com/azure/azure-app-configuration/enable-dynamic-configuration-aspnet-core), [feature management](https://learn.microsoft.com/azure/azure-app-configuration/feature-management-dotnet-reference), [Key Vault references](https://learn.microsoft.com/azure/azure-app-configuration/use-key-vault-references-dotnet-core).
