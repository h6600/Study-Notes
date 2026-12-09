Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-scenarios">16. Azure Scenario-Based Questions ⭐</a>
    ├── <a href="#deploy-dotnet-api">Deploy .NET API to Azure</a>
    ├── <a href="#secure-api-entra">Secure API using Entra ID</a>
    ├── <a href="#store-secrets">Store Secrets in Key Vault</a>
    ├── <a href="#connect-cosmos">Connect API with Cosmos DB</a>
    ├── <a href="#service-bus-failures">Handle Service Bus Failures</a>
    ├── <a href="#troubleshoot-http">Troubleshoot HTTP 500/401/403</a>
    ├── <a href="#implement-ci-cd">Implement CI/CD Pipeline</a>
    └── <a href="#scale-production">Scale Application in Production</a>
</pre>

> **Scope:** Interview walkthroughs and independent implementation sketches, not executed deployments. C# targets supported ASP.NET Core/.NET with implicit usings. Extra packages and required existing resources are identified per scenario. Endpoints, names, IDs, and message bodies are synthetic.
>
> Azure-hosted SDK examples use system-assigned managed identity. Explicitly configure an authorized developer credential for local practice instead; never solve a local credential failure by committing a production secret.

<a id="azure-scenarios"></a>
# 16. Azure Scenario-Based Questions ⭐

**Simplest Definition:** Scenario questions test whether you can combine Azure services into a working, secure, observable solution and explain its trade-offs.

**How to Explain in an Interview:** I begin with requirements: traffic, data sensitivity, availability, recovery objectives, budget, and the team's operating skills. Then I outline the request and data paths, choose services, and explain authentication, deployment, monitoring, and failure recovery. I call out assumptions and how I would verify them rather than naming products without a plan. The trade-off is that more services can improve particular capabilities while increasing cost and operational complexity. A strong answer includes the simplest viable design and the evidence that would justify scaling it up.

**Real-World Analogy or Example:** An architect asks how a building will be used before choosing materials, then includes inspections and emergency exits in the design.

**Implementation Details:** Establish deployment context before diagnosing any synthetic scenario. These commands inspect configuration only.

```powershell
az account show --query "{subscription:id,tenant:tenantId}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Azure context inspection failed.' }
az resource list --resource-group rg-study --query "[].{name:name,type:type,location:location}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Resource inventory failed.' }
```

```mermaid
flowchart LR
    R[Clarify requirements] --> D[Choose simplest design]
    D --> S[Identity and data boundaries]
    S --> P[Repeatable deployment]
    P --> V[Health and business verification]
    V --> O[Monitor, recover, and improve]
```

For every answer, explain what success looks like and what happens when one dependency fails.

---

<a id="deploy-dotnet-api"></a>
## Deploy .NET API to Azure

**Simplest Definition:** Publish a tested .NET API artifact to a compatible Azure host with its required runtime configuration and dependencies.

**How to Explain in an Interview:** For a conventional HTTP API I would first consider App Service unless container or orchestration requirements suggest another host. I build and test in CI, deploy the same artifact to staging, configure managed identity and settings, and verify readiness and authenticated business endpoints before promotion. I also check networking, TLS, observability, and database compatibility. The trade-off is platform convenience versus plan and runtime constraints. A successful deployment command is only one checkpoint; I still need a rollback path and evidence that actual requests work.

**Real-World Analogy or Example:** Installing a new payment terminal includes connecting the bank account, testing a transaction, and planning recovery, not just copying software onto the device.

**Implementation Details:** A complete teaching ASP.NET Core startup with liveness and readiness endpoints:

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHealthChecks();
var app = builder.Build();
app.MapHealthChecks("/health/live", new()
{
    Predicate = _ => false
});
app.MapHealthChecks("/health/ready");
app.Run();
```

With no dependency checks registered, both endpoints only establish that the process can respond. Register suitable readiness checks for dependencies before using readiness as a deployment gate; avoid making liveness restart the app just because an external database is briefly unavailable.

Follow [App Service deployment](../2.%20Azure%20App%20Service/Azure%20App%20Service.md) for packaging and slot examples. Verify status codes, a real authorized API call, logs, latency, and rollback compatibility.

---

<a id="secure-api-entra"></a>
## Secure API using Entra ID

**Simplest Definition:** Validate Entra-issued API access tokens and enforce permissions on the API's operations.

**How to Explain in an Interview:** I register the API, expose the required delegated scopes or application roles, and configure the calling client with the correct flow and consent. The API validates issuer, signature, audience, and lifetime through supported middleware, then checks permissions and resource ownership. I do not accept an ID token as an API access token or treat successful authentication as authorization. The trade-off is explicit identity configuration, but it avoids shared API passwords and makes caller permissions auditable. I test missing, expired, wrong-audience, and insufficient-permission tokens.

**Real-World Analogy or Example:** A trusted badge establishes identity, while a separate permission list determines whether that person can access a particular account.

**Implementation Details:** This independent minimal API uses `Microsoft.Identity.Web`. Supply the `AzureAd` configuration described in [Identity and Security](../6.%20Azure%20Identity%20and%20Security/Azure%20Identity%20and%20Security.md). This policy deliberately accepts delegated `Orders.Read`, not application-only roles.

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Identity.Web;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(builder.Configuration.GetSection("AzureAd"));
builder.Services.AddAuthorization(options =>
    options.AddPolicy("OrdersRead", policy => policy
        .RequireAuthenticatedUser()
        .RequireAssertion(context => context.User.FindAll("scp").Any(claim =>
            claim.Value.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Contains("Orders.Read", StringComparer.Ordinal)))));
var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/orders", () => Results.Ok(Array.Empty<string>()))
    .RequireAuthorization("OrdersRead");
app.Run();
```

The empty array is sample response data, not a swallowed dependency failure. A real endpoint filters by authorized tenant/user ownership. Keep production validation strict and use HTTPS; never troubleshoot by disabling audience or signature checks.

---

<a id="store-secrets"></a>
## Store Secrets in Key Vault

**Simplest Definition:** Keep unavoidable application secrets in Key Vault and retrieve them with an authorized workload identity.

**How to Explain in an Interview:** I first ask whether managed identity can eliminate the secret entirely. If a third-party credential is still required, I store it in Key Vault, grant the application a narrow secret-reading role, and configure network access. I decide how the app caches and refreshes the secret and how rotation is tested. The trade-off is a dependency and refresh lifecycle, but secrets no longer belong in application files. A versionless URI helps select the current version on a new read; it does not automatically refresh a value already cached in memory.

**Real-World Analogy or Example:** A team stores a supplier's physical access key in an audited cabinet and defines who replaces it and how staff obtain the replacement.

**Implementation Details:** This startup-style example requires `Azure.Identity` and `Azure.Security.KeyVault.Secrets`, an existing secret, and an authorized Azure host identity.

```csharp
using Azure.Identity;
using Azure.Security.KeyVault.Secrets;

string vaultUri = Environment.GetEnvironmentVariable("KEY_VAULT_URI")
    ?? throw new InvalidOperationException("KEY_VAULT_URI is required.");
var client = new SecretClient(new Uri(vaultUri),
    new ManagedIdentityCredential());
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
var response = await client.GetSecretAsync(
    "PaymentsApiKey", cancellationToken: deadline.Token);
string apiKey = response.Value.Value;
if (string.IsNullOrWhiteSpace(apiKey))
    throw new InvalidOperationException("PaymentsApiKey is empty.");
Console.WriteLine("Payment credential loaded; value not logged.");
```

Reuse the client in a hosted application and use the credential only for the intended dependency. This example does not implement rotation polling or retries outside the SDK. Monitor failures, expiration, and recovery controls instead of catching errors and substituting an empty secret.

---

<a id="connect-cosmos"></a>
## Connect API with Cosmos DB

**Simplest Definition:** Configure a reused Cosmos client, authorize the workload, and access documents using the intended identifier and partition key.

**How to Explain in an Interview:** I verify the account's NoSQL API, database/container names, partition-key path, identity permissions, and network path before writing queries. In ASP.NET Core I reuse a singleton CosmosClient and use point reads when both the document ID and partition key are known. I enforce tenant ownership before choosing that key. The trade-off is efficient partitioned access versus modeling constraints. A generic cloud management role does not automatically grant document access, and increasing throughput does not repair an incorrect key, serializer, or inefficient cross-partition access pattern.

**Real-World Analogy or Example:** Looking up a parcel needs both the depot identifier and the parcel number, plus permission to access that customer's parcels.

**Implementation Details:** This independent console-sized point read uses `Microsoft.Azure.Cosmos` v3, `Azure.Identity`, and compatible `Newtonsoft.Json`. The existing container's key path is `/tenantId`.

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json;

string endpoint = Environment.GetEnvironmentVariable("COSMOS_ENDPOINT")
    ?? throw new InvalidOperationException("COSMOS_ENDPOINT is required.");
using var client = new CosmosClient(endpoint, new ManagedIdentityCredential());
var container = client.GetContainer("study", "orders");
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
var response = await container.ReadItemAsync<OrderDocument>(
    "order-42", new PartitionKey("tenant-a"),
    cancellationToken: deadline.Token);
Console.WriteLine($"Read completed; RU charge: {response.RequestCharge}.");

public sealed record OrderDocument(
    [property: JsonProperty("id")] string Id,
    [property: JsonProperty("tenantId")] string TenantId);
```

The tenant value is synthetic here; derive it from authorized context in the real API. Register one long-lived client in the host instead of constructing one per request. Map expected not-found results explicitly, retain meaningful diagnostics, and do not turn every `CosmosException` into a 404.

---

<a id="service-bus-failures"></a>
## Handle Service Bus Failures

**Simplest Definition:** Classify message failures, retry temporary problems safely, and investigate messages that cannot complete normal processing.

**How to Explain in an Interview:** I separate transport errors, transient business dependencies, invalid messages, and lock-loss conditions. Transient errors need bounded retries; permanent malformed input should not repeatedly consume capacity. I complete a message only after its durable business effect succeeds and make that effect idempotent because completion can fail afterward. I monitor delivery counts, dead-letter reasons, and processing latency. The trade-off is recovery state and operational ownership. A dead-letter queue preserves failed work for investigation; it is not automatic recovery, and a deployment should not blindly replay every old failure.

**Real-World Analogy or Example:** A parcel with a temporarily blocked road is retried, while one with an invalid address goes to an exception desk with a reason.

**Implementation Details:** This handler sketch requires `Azure.Messaging.ServiceBus` and a processor with `AutoCompleteMessages = false`. It deliberately validates only; a real handler commits its durable idempotent operation before completion.

```csharp
using System.Text.Json;
using Azure.Messaging.ServiceBus;

public static class ValidationHandler
{
    public static async Task HandleAsync(ProcessMessageEventArgs args)
    {
        try
        {
            using var document =
                JsonDocument.Parse(args.Message.Body.ToString());
            if (document.RootElement.ValueKind != JsonValueKind.Object
                || !document.RootElement.TryGetProperty("orderId", out var id)
                || id.ValueKind != JsonValueKind.String
                || string.IsNullOrWhiteSpace(id.GetString()))
                throw new JsonException("A string orderId is required.");
        }
        catch (JsonException)
        {
            await args.DeadLetterMessageAsync(args.Message,
                "InvalidPayload", "Expected an object with a string orderId.",
                args.CancellationToken);
            return;
        }

        await args.CompleteMessageAsync(
            args.Message, args.CancellationToken);
    }
}
```

The object-kind guard ensures arrays and primitive roots are rejected without an unrelated property-access exception. The processor's `ProcessErrorAsync` must also log/report failures; do not attach an empty handler. Use lock renewal and an overall processing budget, and never complete in a `finally` block. See [Service Bus](../8.%20Azure%20Service%20Bus/Azure%20Service%20Bus.md) for transport retry and DLQ inspection.

---

<a id="troubleshoot-http"></a>
## Troubleshoot HTTP 500/401/403

**Simplest Definition:** Diagnose server failures, authentication failures, and authorization failures separately using evidence from the component that returned the status.

**How to Explain in an Interview:** I first identify whether the response came from the gateway, hosting platform, application, or downstream service, then correlate its timestamp and trace ID. A 500 points to a server-side failure, a 401 commonly means absent or invalid authentication, and a 403 commonly means an authenticated caller lacks permission or a platform access rule denied the request. The trade-off is disciplined investigation versus guessing. I inspect sanitized logs, configuration changes, token metadata, and permissions without exposing credentials or disabling validation to make the error disappear.

**Real-World Analogy or Example:** A closed service counter, an invalid badge, and a valid badge for the wrong room require different fixes even if the visitor experiences all three as rejection.

**Implementation Details:** Run this workspace-scoped KQL against collected Application Insights requests, then inspect a selected operation's related telemetry.

```kusto
AppRequests
| where TimeGenerated > ago(1h)
| where ResultCode in ("500", "401", "403")
| project TimeGenerated, AppRoleName, Name, ResultCode, OperationId
| order by TimeGenerated desc
| take 50
```

| Status | Start with | Do not assume |
|---|---|---|
| 500 | Exception, deployment change, dependency result | More instances fix invalid configuration |
| 401 | Token issuer, audience, expiry, auth header | Decoding a token validates it |
| 403 | Scopes/roles, ownership, platform/network rules | Every 403 is an Azure RBAC failure |

Request rejection before the app can leave no app request record. Check gateway/platform diagnostics too, and never paste access tokens or secret-bearing configuration into tickets.

---

<a id="implement-ci-cd"></a>
## Implement CI/CD Pipeline

**Simplest Definition:** Automate validation, packaging, controlled deployment, and post-deployment checks for every approved change.

**How to Explain in an Interview:** I protect the source branch, validate pull requests, build and test once, and publish an immutable artifact with its source revision. Deployment uses a scoped federated identity and protected environments with the required approvals. I promote the same artifact, verify health and representative authorized workflows, and monitor after release. The trade-off is pipeline maintenance and governance, but it reduces manual drift. I also keep database migrations compatible with rollback and make sure production approval cannot be removed merely by editing application YAML.

**Real-World Analogy or Example:** An assembly line tests, seals, and labels a batch, then releases it through controlled loading docks rather than rebuilding the product at each destination.

**Implementation Details:** This Azure Pipelines stage fragment runs after a successful `DeployStaging` stage in the same pipeline.

```yaml
- stage: VerifyStaging
  dependsOn: DeployStaging
  condition: succeeded()
  jobs:
  - job: Probe
    pool:
      vmImage: windows-latest
    steps:
    - pwsh: |
        $uri = 'https://study-orders-api-staging.azurewebsites.net/health/ready'
        $response = Invoke-WebRequest -Uri $uri -UseBasicParsing -TimeoutSec 30
        if ($response.StatusCode -ne 200) {
            throw "Readiness check failed: HTTP $($response.StatusCode)."
        }
      displayName: Verify staging readiness
```

This is not a complete pipeline or sufficient business verification alone. Add authenticated smoke tests using an appropriate test identity, and keep production promotion dependent on verification. Full build/package/deployment examples are in [CI/CD notes](../11.%20Azure%20DevOps%20and%20CI-CD/Azure%20DevOps%20and%20CI-CD.md).

---

<a id="scale-production"></a>
## Scale Application in Production

**Simplest Definition:** Increase or adapt capacity based on measured bottlenecks while preserving application correctness and availability.

**How to Explain in an Interview:** I measure request rate, tail latency, errors, resource saturation, and dependency limits before changing capacity. Then I decide whether to optimize the bottleneck, scale up, scale out, or buffer work. I externalize authoritative state and ensure background work is safe across multiple instances. The trade-off is cost and distributed coordination. I set minimums, maximums, cooldowns, and recovery thresholds, then load-test representative traffic; adding web instances can worsen database connection pressure or downstream throttling instead of improving the user experience.

**Real-World Analogy or Example:** Opening more checkout lanes helps only if stock, payment processing, and staffing can keep up with the extra demand.

**Implementation Details:** Inspect current App Service plan capacity and recent application latency before considering an approved scale change.

```powershell
az appservice plan show --resource-group rg-study --name plan-study --query "{tier:sku.name,instances:sku.capacity}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Capacity inspection failed.' }
```

```kusto
AppRequests
| where TimeGenerated > ago(2h)
| summarize ObservedRequests = count(),
            Failures = countif(Success == false),
            P95Milliseconds = percentile(DurationMs, 95)
          by bin(TimeGenerated, 5m), AppRoleName
| order by TimeGenerated asc
```

These are observed telemetry rows; account for sampling before calculating traffic volume. Test the actual objective, such as a specified p95 at a representative concurrency, and measure database saturation, throttling, and queue age. Scaling is a controlled production change, not a substitute for fixing an unbounded query or leaking connections.

**References:** [App Service](https://learn.microsoft.com/azure/app-service/overview), [protected web APIs](https://learn.microsoft.com/entra/identity-platform/scenario-protected-web-api-overview), [Key Vault authentication](https://learn.microsoft.com/azure/key-vault/general/authentication), [Cosmos .NET practices](https://learn.microsoft.com/azure/cosmos-db/nosql/best-practice-dotnet), [Service Bus locks and settlement](https://learn.microsoft.com/azure/service-bus-messaging/message-transfers-locks-settlement), [autoscale practices](https://learn.microsoft.com/azure/azure-monitor/autoscale/autoscale-best-practices).
