Notes are prepared by Harshal Dhake

<pre>
<a href="#m12">12. MICROSERVICES ON AZURE</a>
│   │
│   ├── <a href="#m12-1">12.1 Azure Hosting</a>
│   │   ├── <a href="#m12-1-1">Azure App Service</a>
│   │   ├── <a href="#m12-1-2">Azure Container Apps</a>
│   │   ├── <a href="#m12-1-3">Azure Kubernetes Service</a>
│   │   └── <a href="#m12-1-4">Azure Functions</a>
│   │
│   ├── <a href="#m12-2">12.2 Azure Integration</a>
│   │   ├── <a href="#m12-2-1">Azure API Management</a>
│   │   ├── <a href="#m12-2-2">Azure Service Bus</a>
│   │   ├── <a href="#m12-2-3">Azure Event Grid</a>
│   │   ├── <a href="#m12-2-4">Azure SQL Database</a>
│   │   ├── <a href="#m12-2-5">Azure Cosmos DB</a>
│   │   ├── <a href="#m12-2-6">Azure Key Vault</a>
│   │   └── <a href="#m12-2-7">Microsoft Entra ID</a>
│   │
│   └── <a href="#m12-3">12.3 Azure-Native Architecture</a>
│       ├── <a href="#m12-3-1">Managed Identity</a>
│       ├── <a href="#m12-3-2">Private Endpoints</a>
│       ├── <a href="#m12-3-3">Auto Scaling</a>
│       ├── <a href="#m12-3-4">High Availability</a>
│       ├── <a href="#m12-3-5">Multi-Region Deployment</a>
│       └── <a href="#m12-3-6">Cost Optimization</a>
│
</pre>

> **Scope:** Azure study examples only. No account was queried, no resources were provisioned, and no deployment was performed. CLI names are synthetic existing resources. .NET snippets are independent and require the stated compatible packages, authorized data roles, and network access. Host fragments assume an existing ASP.NET Core `builder`.
>
> SDK examples using `ManagedIdentityCredential` target a supported Azure host with a system-assigned identity. For AKS pods, configure supported **workload identity federation** and its credential path instead. Local development uses a deliberately authorized developer credential, not a copied production secret.

<a id="m12"></a>
# 12. MICROSERVICES ON AZURE

**Simplest Definition:** Azure supplies managed hosting, identity, data, integration, and operations building blocks for service architectures.

**How to Explain in an Interview:** I choose Azure services from requirements rather than deploying every available product. Hosting should match protocols, scaling, runtime control, and team skills. Integration services must fit delivery and consistency needs, while identities and networking connect the whole path. The trade-off is less infrastructure work versus platform constraints and managed-service cost. I design and verify the end-to-end application, because a collection of healthy resources does not prove authorized workflows, recovery, or acceptable latency.

**Real-World Analogy or Example:** A managed industrial park supplies utilities, but each business still owns its operating process.

**Implementation Details:** A candidate architecture record, not a deployment template:

```json
{
  "httpApi": "App Service or Container Apps when suitable",
  "asyncWork": "Service Bus plus independently scaled worker",
  "data": "owned SQL or Cosmos store selected by workload",
  "identity": "Entra and explicit workload permissions"
}
```

```mermaid
flowchart LR
    U[Client] --> G[APIM when justified]
    G --> A[API host]
    A --> D[(Owned managed database)]
    A --> B[Service Bus]
    B --> W[Worker host]
    I[Entra and workload identity] -. authorize .-> A
    I -. authorize .-> W
    A --> O[Telemetry]
    W --> O
```

---

<a id="m12-1"></a>
## 12.1 Azure Hosting

**Simplest Definition:** Azure hosting choices provide different levels of runtime control and operational responsibility.

**How to Explain in an Interview:** I compare App Service, Container Apps, Functions, and AKS against the application's protocols, execution duration, scaling, networking, and orchestration needs. The trade-off is convenience versus control and operating burden. Containers alone do not justify Kubernetes, and a small function is not automatically cheaper for sustained work. I verify supported runtimes, plan features, quotas, and regional availability. I also consider diagnostics, deployment isolation, and graceful shutdown rather than selecting a host solely from a demo's setup speed.

**Real-World Analogy or Example:** Rent a managed office, workshop, or entire campus according to actual operating needs.

**Implementation Details:**

```json
{
  "ordinaryWebApi": "evaluate App Service",
  "managedContainersAndJobs": "evaluate Container Apps",
  "eventTriggeredCode": "evaluate Functions",
  "requiredKubernetesControl": "evaluate AKS"
}
```

<a id="m12-1-1"></a>
### Azure App Service

**Simplest Definition:** App Service hosts web applications and APIs on a managed application platform.

**How to Explain in an Interview:** I use App Service for suitable HTTP workloads when I do not need to operate the host OS or Kubernetes. Plans determine capacity and supported features; apps sharing a dedicated plan share its resources. The trade-off is managed convenience versus plan and runtime constraints. I configure identity, health checks, diagnostics, and controlled releases, often using supported deployment slots. Scaling the web tier does not increase database capacity or make in-memory state shared across instances.

**Real-World Analogy or Example:** A managed office provides facilities while tenants own their business operations.

**Implementation Details:**

```powershell
az webapp show --resource-group rg-study --name study-orders-api --query "{state:state,plan:serverFarmId,host:defaultHostName}" --output json
if ($LASTEXITCODE -ne 0) { throw 'App Service inspection failed.' }
```

See the separate [App Service notes](../../Azure/2.%20Azure%20App%20Service/Azure%20App%20Service.md) for slots and packaging.

<a id="m12-1-2"></a>
### Azure Container Apps

**Simplest Definition:** Container Apps runs supported containerized applications and jobs without exposing full cluster administration.

**How to Explain in an Interview:** I choose it for managed ingress, revisions, and supported event-driven scaling when the workload fits its abstractions. The trade-off is reduced orchestration work versus less low-level Kubernetes control. I still configure ports, probes, resource sizes, identity, secret handling, and state. Scale-to-zero can affect startup latency and is not appropriate for every workload. Revision activation does not prove business readiness, so release verification includes dependency access and actual authorized operations.

**Real-World Analogy or Example:** A managed workshop provides shared infrastructure while each team supplies its packaged operation.

**Implementation Details:**

```powershell
az containerapp show --resource-group rg-study --name orders-api --query "{revision:properties.latestRevisionName,ingress:properties.configuration.ingress,scale:properties.template.scale}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Container Apps inspection failed.' }
```

Match ingress targetPort to the actual container listener, such as 8080.

<a id="m12-1-3"></a>
### Azure Kubernetes Service

**Simplest Definition:** AKS provides managed Kubernetes for workloads requiring its orchestration API and ecosystem.

**How to Explain in an Interview:** I use AKS when the required control or platform integration justifies Kubernetes operations. Automatic offers a curated model, while Standard supports more specific customization. The trade-off is flexibility versus networking, identity, workload security, capacity, upgrades, and observability responsibility. Azure managing the control plane does not manage every application failure. I plan disruption safeguards and workload identity and compare simpler hosting before choosing AKS just because several services happen to use containers.

**Real-World Analogy or Example:** A managed campus gives more control and more responsibilities than a single serviced office.

**Implementation Details:**

```powershell
az aks show --resource-group rg-study --name aks-study --query "{version:kubernetesVersion,sku:sku,network:networkProfile.networkPlugin}" --output json
if ($LASTEXITCODE -ne 0) { throw 'AKS inspection failed.' }
```

Section 11 covers cluster planning and workload safeguards.

<a id="m12-1-4"></a>
### Azure Functions

**Simplest Definition:** Functions executes code through supported HTTP, schedule, message, and other triggers.

**How to Explain in an Interview:** I choose a Functions plan from startup, duration, scaling, network, and cost requirements. Triggered code still needs idempotency, cancellation, permissions, and monitoring. The trade-off is managed event execution versus plan and trigger-extension constraints. Different triggers have different retry and poison-handling behavior, so I do not assume queue semantics apply to every binding. Long workflows may need durable orchestration instead of keeping one invocation alive and hoping the worker never restarts.

**Real-World Analogy or Example:** A task desk assigns workers when a supported event arrives.

**Implementation Details:** Isolated-worker observer requiring compatible Worker, Timer extension, and logging packages:

```csharp
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

public sealed class ScheduledCheck(ILogger<ScheduledCheck> logger)
{
    [Function("ScheduledCheck")]
    public void Run([TimerTrigger("0 */5 * * * *")] TimerInfo timer) =>
        logger.LogInformation("Check invoked. PastDue={PastDue}", timer.IsPastDue);
}
```

The schedule includes seconds and normally uses UTC. This observer performs no durable business task.

---

<a id="m12-2"></a>
## 12.2 Azure Integration

**Simplest Definition:** Azure integration combines identity, APIs, messages, and data services through explicit contracts.

**How to Explain in an Interview:** I trace the complete path from a client token to the API's workload identity and each dependency's data permission. I then choose messaging and storage from the actual workflow and failure requirements. The trade-off is managed capabilities versus multiple permission, networking, and operating models. Contributor on an Azure resource does not necessarily grant data access, and a private endpoint does not supply authorization. I test each boundary without exposing credentials and preserve meaningful errors for diagnosis.

**Real-World Analogy or Example:** Several managed facilities still need compatible routes, passes, and handover procedures.

**Implementation Details:**

```json
{
  "clientToApi": "access token for API audience",
  "apiToData": "workload identity and data role",
  "network": "approved reachable endpoint with valid DNS/TLS",
  "crossServiceEffect": "explicit reliability and recovery contract"
}
```

<a id="m12-2-1"></a>
### Azure API Management

**Simplest Definition:** APIM publishes APIs through gateway policy and supported API-management features.

**How to Explain in an Interview:** I use APIM for centralized routing, traffic controls, identity checks, and consumer administration where needed. The trade-off is useful managed policy versus tier-specific cost, networking, and capacity. Policies inherit across scopes, and their order affects behavior. The backend still enforces domain permissions and should not be bypassable if the architecture relies on edge controls. I test effective policy and failure responses rather than assuming importing OpenAPI deploys or validates the actual backend implementation.

**Real-World Analogy or Example:** A managed reception service controls entry while departments retain business authority.

**Implementation Details:** Existing named value assumed:

```xml
<policies>
  <inbound>
    <base />
    <set-backend-service base-url="{{orders-backend-url}}" />
  </inbound>
  <backend><base /></backend>
  <outbound><base /></outbound>
  <on-error><base /></on-error>
</policies>
```

See [APIM notes](../../Azure/9.%20Azure%20API%20Management/Azure%20API%20Management.md) for actual token and rate-limit examples.

<a id="m12-2-2"></a>
### Azure Service Bus

**Simplest Definition:** Service Bus provides managed queues and topics for supported reliable asynchronous messaging.

**How to Explain in an Interview:** I choose queues for competing workers and subscriptions for independent consumers. PeekLock requires settlement after durable processing and can redeliver after lock loss. The trade-off is buffering and decoupling versus backlog, duplicate effects, and recovery. I use sessions only for a defined per-session ordering need and configure data roles separately. Stable message IDs can support configured duplicate detection but do not replace consumer idempotency or make a database update and send one atomic transaction.

**Real-World Analogy or Example:** A dispatch office records work and leases tickets to workers.

**Implementation Details:** `Azure.Messaging.ServiceBus` and `Azure.Identity`, existing queue and Data Sender permission:

```csharp
using Azure.Identity;
using Azure.Messaging.ServiceBus;

await using var bus = new ServiceBusClient(
    "study-namespace.servicebus.windows.net", new ManagedIdentityCredential());
await using var sender = bus.CreateSender("orders");
await sender.SendMessageAsync(
    new ServiceBusMessage("Synthetic work") { MessageId = "work-42" }, ct);
```

Reuse SDK objects in a real host; this independent exercise owns and disposes them.

<a id="m12-2-3"></a>
### Azure Event Grid

**Simplest Definition:** Event Grid routes supported event notifications between publishers and destinations.

**How to Explain in an Interview:** I use Event Grid for event distribution when its resource and delivery mode match the integration. The trade-off is managed routing versus destination validation, retries, expiry, duplication, and monitoring. It is not interchangeable with every work queue or retained analytics log. I verify schema and authentication and keep handlers quick or durably hand off work. A handler's successful HTTP response should mean the agreed acceptance boundary, not that it started an unreliable fire-and-forget task.

**Real-World Analogy or Example:** A notification switchboard informs subscribers that something happened.

**Implementation Details:** Synthetic CloudEvents-shaped event:

```json
{
  "specversion": "1.0",
  "id": "evt-document-42",
  "source": "/study/documents",
  "type": "study.document.received.v1",
  "data": { "documentId": "document-42" }
}
```

Check the selected Event Grid resource's supported schema and delivery behavior.

<a id="m12-2-4"></a>
### Azure SQL Database

**Simplest Definition:** Azure SQL Database provides a managed relational database based on the SQL Server engine.

**How to Explain in an Interview:** I use it for workloads benefiting from relational constraints, joins, and local transactions. Azure manages much platform operation, while I own query efficiency, access, capacity, and recovery settings. The trade-off is managed convenience versus tier and feature constraints compared with a full self-managed SQL Server. I prefer supported Entra-based application access, use typed parameters, and dispose connections promptly. A management-plane role does not automatically create the database user or grant table permissions.

**Real-World Analogy or Example:** A managed archive maintains facilities while the business defines ledger rules and readers.

**Implementation Details:** `Microsoft.Data.SqlClient`; the protected setting uses intended identity authentication and TLS.

```csharp
using Microsoft.Data.SqlClient;
using System.Data;

string sql = Environment.GetEnvironmentVariable("SQL_CONNECTION_STRING")
    ?? throw new InvalidOperationException("SQL_CONNECTION_STRING is required.");
await using var connection = new SqlConnection(sql);
await connection.OpenAsync(ct);
await using var command = connection.CreateCommand();
command.CommandText = "SELECT Status FROM dbo.Orders WHERE Id = @id";
command.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = orderId;
object? status = await command.ExecuteScalarAsync(ct);
```

`orderId` is a validated Guid; define missing/null outcomes and multitenant scope explicitly.

<a id="m12-2-5"></a>
### Azure Cosmos DB

**Simplest Definition:** Cosmos DB for NoSQL stores JSON items and routes operations through configured partition keys.

**How to Explain in an Interview:** I model around important reads, writes, transaction scope, and key distribution. A known ID and full partition key support a point read, while broad queries can fan out. The trade-off is managed distribution and document access versus request cost and modeling constraints. I reuse one CosmosClient and use data-plane RBAC, not a broad account key where avoidable. The NoSQL API is distinct from MongoDB-compatible offerings, so their drivers and query semantics must not be mixed.

**Real-World Analogy or Example:** A depot code and parcel ID locate an item directly.

**Implementation Details:** `Microsoft.Azure.Cosmos` v3, `Azure.Identity`, and explicit compatible `Newtonsoft.Json` 13.0.4+:

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;

using var client = new CosmosClient(
    cosmosEndpoint, new ManagedIdentityCredential());
var container = client.GetContainer("study", "orders");
var result = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
Console.WriteLine(result.RequestCharge);
```

`cosmosEndpoint` is validated configuration, `/tenantId` is the assumed key, and the item exists. In a host, register the client once rather than per request.

<a id="m12-2-6"></a>
### Azure Key Vault

**Simplest Definition:** Key Vault protects supported secrets, keys, and certificates through scoped access and auditing.

**How to Explain in an Interview:** I use managed identity to avoid a vault password and eliminate database secrets where possible. Unavoidable credentials need a refresh, rotation, and failure policy. The trade-off is centralized governance versus another network dependency and access configuration. I distinguish application secret retrieval from service customer-managed encryption keys. A vault role and private endpoint must both permit the intended path, and no retrieved secret should appear in logs, exception payloads, source files, or browser code.

**Real-World Analogy or Example:** A key cabinet needs authorized access and a tested replacement procedure.

**Implementation Details:** `Azure.Security.KeyVault.Secrets` and `Azure.Identity`:

```csharp
using Azure.Identity;
using Azure.Security.KeyVault.Secrets;

var vault = new SecretClient(new Uri(vaultUri), new ManagedIdentityCredential());
var response = await vault.GetSecretAsync("ExternalApiKey", cancellationToken: ct);
Console.WriteLine($"Secret version loaded: {response.Value.Properties.Version}");
```

`vaultUri` is required validated configuration. Do not log the value; cache only under an explicit rotation contract.

<a id="m12-2-7"></a>
### Microsoft Entra ID

**Simplest Definition:** Entra ID supplies identities and tokens for users and supported workloads.

**How to Explain in an Interview:** I register the API, expose scopes or app roles, and configure clients to request the correct audience through an appropriate flow. The API validates the token and enforces operation and resource permissions. The trade-off is centralized identity governance versus tenant, consent, and registration work. ID tokens and API access tokens are not interchangeable. I distinguish Azure resource RBAC, API app roles, and database data permissions because a grant in one system does not automatically authorize all the others.

**Real-World Analogy or Example:** A corporate badge issuer does not define every department's resource permissions.

**Implementation Details:** Nonsecret Microsoft.Identity.Web configuration:

```json
{
  "AzureAd": {
    "Instance": "https://login.microsoftonline.com/",
    "TenantId": "<intended-tenant-id>",
    "ClientId": "<receiving-api-client-id>"
  }
}
```

Section 9 contains a host that actually validates tokens and checks a delegated scope.

---

<a id="m12-3"></a>
## 12.3 Azure-Native Architecture

**Simplest Definition:** Azure-native architecture deliberately combines managed capabilities while preserving application ownership and portability of meaning.

**How to Explain in an Interview:** I use managed identity, supported network isolation, scaling, and observability to reduce infrastructure work, but I keep contracts and failure behavior explicit. The trade-off is platform integration versus service-specific constraints and cost. I select resources from requirements and test the complete path, including recovery and permission failures. Cloud-native does not mean every service must be serverless or Kubernetes-hosted, and adding more managed services does not automatically improve reliability if they create unnecessary synchronous dependencies.

**Real-World Analogy or Example:** A managed campus helps only when its utilities and departments form a workable operating system.

**Implementation Details:**

```json
{
  "principles": ["explicit identity", "owned data", "bounded work", "observed recovery"],
  "prefer": "smallest managed service set meeting requirements",
  "verify": ["latency", "failure handling", "permissions", "cost"]
}
```

<a id="m12-3-1"></a>
### Managed Identity

**Simplest Definition:** Managed identity provides an Azure workload identity without an application-managed long-lived password.

**How to Explain in an Interview:** I attach the intended identity and assign minimum target-specific permissions. The credential lifecycle is managed, but data roles and networking are still my responsibility. The trade-off is reduced secret handling versus identity lifecycle and deployment configuration. I distinguish system-assigned, user-assigned, and AKS federated workload identity paths. I also separate a registry image-pull principal from the application's data principal and verify which identity is actually used rather than granting broad permissions until a request happens to succeed.

**Real-World Analogy or Example:** A company-issued badge still needs the correct room grants.

**Implementation Details:**

```csharp
using Azure.Identity;
var credential = new ManagedIdentityCredential();
```

For AKS, configure OIDC federation and the supported workload credential path; do not assume node identity is the intended pod identity.

<a id="m12-3-2"></a>
### Private Endpoints

**Simplest Definition:** A private endpoint provides private-IP connectivity to a supported service resource.

**How to Explain in an Interview:** I configure approval, DNS, client routes, and public-access policy together. The trade-off is reduced public exposure versus operational complexity, especially across networks and regions. Clients retain the service hostname for TLS and supported endpoint discovery. A private endpoint does not grant data permission or necessarily disable the service's public endpoint. I test from the workload's actual network and distinguish inbound private access from a hosting service's outbound VNet integration.

**Real-World Analogy or Example:** A private entrance needs the correct road and badge, and the public entrance may still exist.

**Implementation Details:**

```powershell
Resolve-DnsName -Name 'studycosmos.documents.azure.com' -ErrorAction Stop
```

Verify the expected private resolution and service-specific subresources; do not hard-code the observed IP into SDK endpoints.

<a id="m12-3-3"></a>
### Auto Scaling

**Simplest Definition:** Autoscaling adjusts supported capacity according to configured signals and limits.

**How to Explain in an Interview:** I choose signals that reflect the workload, such as request concurrency, CPU, or oldest queued work. The trade-off is adaptive capacity versus startup delay, oscillation, cost, and downstream pressure. I set minimums, maximums, and stabilization and test peak demand and scale-in behavior. Autoscaling one tier does not synchronize in-memory state or expand every database and quota. It also cannot fix a leak or unbounded query, so I investigate sustained saturation before simply raising the maximum.

**Real-World Analogy or Example:** Open more counters only while staff, archive, and payment capacity can support them.

**Implementation Details:**

```json
{
  "signal": "oldest queued job age",
  "minimumInstances": 1,
  "maximumInstances": 8,
  "scaleInRequirement": "finish or safely release in-flight work"
}
```

This is a scaling policy record, not a provider template.

<a id="m12-3-4"></a>
### High Availability

**Simplest Definition:** High availability reduces interruption through supported redundancy and recovery mechanisms.

**How to Explain in an Interview:** I identify failure domains and ensure every critical dependency has an appropriate availability design. Multiple app replicas on one host or behind one unavailable database do not provide full redundancy. The trade-off is cost and coordination versus continuity. Zones, probes, draining, capacity headroom, and data replication need to align. I test failure and user-facing success rather than claiming zero downtime from a product setting, and I keep backups for logical mistakes separate from live replicas.

**Real-World Analogy or Example:** A spare counter helps only if power and payment systems are not one shared point of failure.

**Implementation Details:**

```json
{
  "failureDomains": ["process", "node", "zone", "region"],
  "criticalDependencies": ["identity path", "database", "broker", "routing"],
  "evidence": "approved failure drill against user-facing objective"
}
```

<a id="m12-3-5"></a>
### Multi-Region Deployment

**Simplest Definition:** Multi-region deployment places application and supporting capabilities in more than one geographic region.

**How to Explain in an Interview:** I choose active-passive or active-active behavior from latency, residency, RTO, and RPO needs. I align routing, data write topology, identities, configuration, and dependencies. The trade-off is regional resilience and proximity versus replication cost, consistency, and conflict complexity. A database with read replicas does not automatically make the application multi-region. I rehearse failover and failback and account for in-flight messages and writes rather than treating a DNS switch as complete recovery.

**Real-World Analogy or Example:** A second branch must have staff, systems, and reconciled records, not just a sign.

**Implementation Details:**

```json
{
  "mode": "active-passive candidate",
  "mustDecide": ["write authority", "traffic cutover", "RPO", "RTO", "failback"],
  "test": ["authorized write", "dependency access", "message recovery"]
}
```

<a id="m12-3-6"></a>
### Cost Optimization

**Simplest Definition:** Cost optimization removes unnecessary allocation and work without violating the application's required guarantees.

**How to Explain in an Interview:** I establish a billed baseline and connect it to capacity, utilization, storage, regions, retention, and data movement. The trade-off is cost versus latency, reliability, and operating effort. I right-size and remove proven waste before considering commitments or architecture changes. Budgets alert but do not automatically stop every charge. I also include telemetry and platform staffing costs and verify optimizations under representative load rather than declaring success from a lower instance count that misses the service objective.

**Real-World Analogy or Example:** Reduce unused space and unnecessary trips without removing required safety equipment.

**Implementation Details:** A resource inventory is an input, not a cost estimate.

```powershell
az resource list --resource-group rg-study --query "[].{name:name,type:type,location:location}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Resource inventory failed.' }
```

Use actual Cost Management data and current pricing for quantified savings; no cloud billing data is accessed here.

**References:** [Azure architecture center](https://learn.microsoft.com/azure/architecture/), [Container Apps](https://learn.microsoft.com/azure/container-apps/overview), [Functions hosting](https://learn.microsoft.com/azure/azure-functions/functions-scale), [Service Bus](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-messaging-overview), [Private Link](https://learn.microsoft.com/azure/private-link/private-link-overview), [reliability](https://learn.microsoft.com/azure/well-architected/reliability/), [cost optimization](https://learn.microsoft.com/azure/well-architected/cost-optimization/).
