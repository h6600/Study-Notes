Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-development">11. AZURE DEVELOPMENT</a>
│   ├── <a href="#azure-portal">Azure Portal</a>
│   ├── <a href="#azure-cli">Azure CLI</a>
│   ├── <a href="#azure-powershell">Azure PowerShell</a>
│   ├── <a href="#azure-cloud-shell">Azure Cloud Shell</a>
│   ├── <a href="#azure-storage-explorer">Azure Storage Explorer</a>
│   ├── <a href="#azure-functions-core-tools">Azure Functions Core Tools</a>
│   ├── <a href="#azurite">Azurite</a>
│   ├── <a href="#azure-key-vault">Azure Key Vault</a>
│   └── <a href="#application-insights">Application Insights</a>
│
</pre>

<a id="azure-development"></a>
# 11. AZURE DEVELOPMENT

**Simplest Definition:** Azure development tools help inspect resources, automate administration, run supported local workloads, and diagnose deployed applications.

**How to Explain in an Interview:** I distinguish the management interface from the service being managed. Portal offers a visual workflow, CLI and PowerShell support automation, and Cloud Shell hosts a command environment inside Azure. Local tools such as Functions Core Tools and Azurite support development without reproducing all cloud behavior. Identity, authorization, network access, and telemetry need explicit design regardless of interface. I prefer least-privilege identity-based access and keep secrets outside source code. Local success is valuable feedback, but it does not validate production permissions, scaling, availability, or service limits.

**Real-World Analogy or Example:** A developer runs a function and storage emulator locally, then separately validates the already-approved cloud application's identity and configuration in a controlled deployment workflow.

**Implementation Details:** This entire section is educational and offline. No sign-in, external request, installation, deployment, or resource creation is performed. Commands below describe future authorized use or local-only inspection; assume mentioned tools/packages are already available.

Example `.gitignore` entries for a Functions workspace:

```gitignore
local.settings.json
.env
.azurite/
captures/
```

Artifact: a configuration boundary keeping local secrets, emulator data, and diagnostic captures out of source control. Ignoring a file does not remove previously committed secrets; rotate exposed credentials through the approved incident process.

| Interface/tool | Executes where? | Key distinction |
|---|---|---|
| Portal | Browser with cloud access | Visual management |
| Azure CLI | Local terminal or Cloud Shell | `az` commands, structured output |
| Azure PowerShell | Local PowerShell or Cloud Shell | Az cmdlets and objects |
| Cloud Shell | Azure-hosted shell | Not an offline/local emulator |
| Core Tools / Azurite | Local machine | Partial development emulation |

```mermaid
flowchart LR
    Code[Local function code] --> Host[Functions Core Tools]
    Host --> Emulator[Azurite development storage]
    Code -. Separate authorized validation .-> Cloud[Existing Azure environment]
    Cloud --> Identity[Identity and permissions]
    Cloud --> Telemetry[Redacted sampled telemetry]
```

<a id="azure-portal"></a>
## Azure Portal

**Simplest Definition:** Azure Portal is a browser-based interface for viewing and managing Azure resources. It is not a local development runtime.

**How to Explain in an Interview:** I use Portal for visual discovery, inspecting an existing resource's configuration, and correlating status with metrics or activity history. Before acting, I check the tenant, subscription, resource group, and effective permissions because similar resource names can exist in different environments. Portal is convenient for investigation, but repetitive manual changes are harder to reproduce and review than scripted or declarative changes. Seeing a resource does not imply access to its application data. I document intended changes and keep production modifications within the team's approved process.

**Real-World Analogy or Example:** An operator checks an existing application's health charts and recent configuration activity before deciding whether a reported outage is application-related.

**Implementation Details:** Reference GUI procedure only; do not open Portal or perform cloud actions for these notes. Prerequisites for actual use: authorized account, approved existing resources, and appropriate read permissions.

1. Verify directory and subscription before selecting the existing resource.
2. Read **Overview** and confirm resource type, group, region, and identifier.
3. Inspect **Activity log** for management-plane changes in the incident interval.
4. Inspect **Metrics** with an explicit time range and aggregation; distinguish zero values from missing data.
5. Record a sanitized observation without revealing access keys, settings containing secrets, or customer data.

Artifact: an incident worksheet containing resource identity, interval, observed metric, and relevant activity. No resources are created or changed by this procedure as documented here.

Example offline worksheet template, not an Azure API response. Replace placeholders only during a separate authorized investigation; `null` means not yet observed.

```json
{
  "resourceId": "EXISTING_RESOURCE_ID",
  "subscriptionConfirmed": false,
  "timeRangeUtc": { "start": null, "end": null },
  "metric": { "name": null, "aggregation": null, "observation": null },
  "relevantActivity": [],
  "containsSecretsOrCustomerData": false
}
```

<a id="azure-cli"></a>
## Azure CLI

**Simplest Definition:** Azure CLI is the cross-platform `az` command-line tool for Azure operations. It can run from PowerShell without becoming Azure PowerShell.

**How to Explain in an Interview:** I use Azure CLI when scripts benefit from command-oriented syntax and predictable JSON output. Queries can select relevant fields, while explicit subscription and resource arguments reduce accidental operations in the wrong environment. Running az inside PowerShell still invokes Azure CLI; Az PowerShell cmdlets are a different interface. CLI automation is reproducible, but quoting rules vary by host shell and output must be handled carefully. Authentication and permissions remain necessary for service operations, and being logged in is not authorization to change every resource in a subscription.

**Real-World Analogy or Example:** A support script produces a compact resource summary instead of asking an operator to copy values from several Portal screens.

**Implementation Details:** Prerequisite: Azure CLI already installed. These reference commands inspect local help only; they neither sign in nor query a subscription.

```powershell
az --version
az group show --help
az storage blob list --help
```

Example read-only command shape for later authorized use, shown as a comment so it is not executed:

```powershell
# az group show --name EXISTING_GROUP --subscription SUBSCRIPTION_ID --query "{name:name,location:location}" --output json
```

Artifact: a reviewed command specification selecting only name and location. For storage data operations, prefer supported Entra-based `--auth-mode login` with appropriate data roles; never paste account keys into scripts or command history.

<a id="azure-powershell"></a>
## Azure PowerShell

**Simplest Definition:** Azure PowerShell provides Az modules whose cmdlets manage Azure and return PowerShell objects.

**How to Explain in an Interview:** I use Azure PowerShell when automation already relies on PowerShell's object pipeline, structured error handling, and script modules. Instead of parsing table text, I select properties from returned objects and use the explicit Azure context appropriate to the task. It differs from Azure CLI even when both run in the same terminal. The object model is convenient for Windows-oriented operations, but module availability and version compatibility need management. Authentication state must be checked deliberately, and pipeline convenience must not turn a broad query into an unintended bulk modification.

**Real-World Analogy or Example:** An administrator's approved report selects resource-group properties as objects and exports a structured inventory rather than scraping console columns.

**Implementation Details:** Prerequisites: PowerShell and the relevant Az modules already installed. Local-only inspection:

```powershell
Get-Module -ListAvailable -Name Az.Accounts, Az.Resources |
    Select-Object Name, Version
Get-Command Get-AzResourceGroup -Syntax
Get-Help Get-AzResourceGroup -Examples
```

Reference report shape for a separate, authorized connected session:

```powershell
# Get-AzResourceGroup |
#     Select-Object ResourceGroupName, Location |
#     Export-Csv .\approved-inventory.csv -NoTypeInformation
```

Artifact: an inventory script specification and, only when separately authorized and run, `approved-inventory.csv`. No `Connect-AzAccount`, installation, or resource call occurs in this offline study workflow.

<a id="azure-cloud-shell"></a>
## Azure Cloud Shell

**Simplest Definition:** Azure Cloud Shell is an Azure-hosted interactive shell offering command-line tools through a browser or supported integration.

**How to Explain in an Interview:** I describe Cloud Shell as a place to run tools, not as a separate replacement for CLI or PowerShell. It provides hosted Bash or PowerShell workflows with Azure authentication context, which is convenient when a local workstation is not configured. It is still a cloud session, so it requires connectivity and organizational authorization. Persistence and storage depend on the selected session configuration; I do not assume files survive automatically. I verify context, protect command history, and avoid using an interactive administrative session as an unreviewed deployment pipeline.

**Real-World Analogy or Example:** An authorized operator uses a managed terminal from a browser to inspect an existing environment without installing local command-line tools.

**Implementation Details:** Reference-only workflow; do not launch a session here. Prerequisites for actual use: approved access and an understood storage/persistence configuration.

1. Choose the supported Bash or PowerShell environment in an authorized Cloud Shell session.
2. Review any storage/persistence setup before accepting changes; this offline example creates nothing.
3. Identify which tool the command uses: `az` is CLI, while `Get-AzContext` is an Az PowerShell cmdlet.
4. Verify active tenant/subscription before a read-only resource query.
5. Keep secrets out of shell history, save only approved artifacts, and end the session.

Artifact: a runbook stating shell type, tool, required context, and intended read-only query. Cloud Shell is not a way to perform Azure work offline or bypass access policies.

Local-only shell-identification example for that runbook, also usable in an already-authorized PowerShell Cloud Shell session. It inspects the shell and command availability without signing in or querying Azure:

```powershell
$PSVersionTable | Select-Object PSVersion, PSEdition
Get-Command az -ErrorAction SilentlyContinue |
    Select-Object Name, CommandType
Get-Module -ListAvailable -Name Az.Accounts |
    Select-Object Name, Version
```

<a id="azure-storage-explorer"></a>
## Azure Storage Explorer

**Simplest Definition:** Azure Storage Explorer is a desktop application for browsing supported Azure Storage data and local emulator endpoints.

**How to Explain in an Interview:** I use Storage Explorer when I need a visual view of blobs, queues, or tables rather than a custom script. For cloud data, I prefer Microsoft Entra sign-in with the necessary data-plane roles instead of distributing storage account keys. Management access to an account does not automatically grant access to blob contents, and network restrictions can still block a properly authorized identity. It can also attach to local emulator endpoints. The convenience of browsing data makes least privilege, careful environment selection, and avoiding sensitive exports especially important.

**Real-World Analogy or Example:** A developer inspects a synthetic blob in local Azurite; an operator separately uses an approved identity to inspect an existing cloud container.

**Implementation Details:** Prerequisites: Storage Explorer already installed and, for the offline variant, Azurite already running locally.

1. Use the connection workflow for a local storage emulator and verify the configured local service ports.
2. Create or inspect a local-only `study-notes` blob container containing synthetic data.
3. Upload a harmless `sample.txt` containing `offline example` and verify its name, size, and content.
4. For a separate authorized cloud workflow, choose Entra sign-in and the intended tenant/account, with a role such as Storage Blob Data Reader for read-only blob access.
5. Do not copy shared keys, create broad SAS tokens, or export real customer data for this exercise.

Artifact: a synthetic emulator blob or sanitized inspection record. Emulator connectivity does not verify Azure RBAC, firewalls, private endpoints, or production performance.

Example user-authored inspection record for the local workflow, not a connection configuration. It deliberately contains no account key, SAS token, or cloud resource address.

```json
{
  "target": "local Azurite emulator",
  "container": "study-notes",
  "blob": "sample.txt",
  "expectedText": "offline example",
  "inspection": ["Confirm local endpoint", "Open blob", "Compare text"],
  "cloudAuthorizationValidated": false
}
```

<a id="azure-functions-core-tools"></a>
## Azure Functions Core Tools

**Simplest Definition:** Azure Functions Core Tools provides the local Functions host and commands for developing Functions projects.

**How to Explain in an Interview:** I use Core Tools to run and debug function triggers locally with the project's supported runtime and worker configuration. In .NET isolated applications, the function worker is a separate process with its own dependencies. Local settings provide development configuration and can point storage bindings at Azurite where supported. This shortens feedback without deploying on every edit, but the local host does not reproduce cloud scaling, identity, network rules, or all trigger-service behavior. Local HTTP authentication behavior also differs, so successful local requests do not validate production authorization.

**Real-World Analogy or Example:** A developer verifies a health function on localhost before a separate approved deployment workflow tests the actual hosted application.

**Implementation Details:** Prerequisites: Core Tools, a compatible .NET SDK, and an existing .NET isolated Functions project. Required project packages include compatible `Microsoft.Azure.Functions.Worker`, `Microsoft.Azure.Functions.Worker.Sdk` build tooling, and `Microsoft.Azure.Functions.Worker.Extensions.Http`; retain the project's worker startup.

Save `Health.cs` in that project:

```csharp
using System.Net;
using System.Threading.Tasks;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;

public sealed class Health
{
    [Function("Health")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Function, "get")] HttpRequestData request)
    {
        HttpResponseData response = request.CreateResponse(HttpStatusCode.OK);
        await response.WriteStringAsync("healthy");
        return response;
    }
}
```

Reference `local.settings.json` for an Azurite-backed local host:

```json
{
  "IsEncrypted": false,
  "Values": {
    "AzureWebJobsStorage": "UseDevelopmentStorage=true",
    "FUNCTIONS_WORKER_RUNTIME": "dotnet-isolated"
  }
}
```

```powershell
# From the existing project directory, after prerequisites are ready:
func start
```

Artifact: a local `GET /api/Health` endpoint and host logs. Do not commit `local.settings.json`; function-key enforcement is not exercised by default local hosting.

<a id="azurite"></a>
## Azurite

**Simplest Definition:** Azurite locally emulates supported Azure Blob, Queue, and Table Storage behaviors for development and tests.

**How to Explain in an Interview:** I use Azurite to make local storage-dependent work repeatable without connecting every test to Azure. Applications can use the development-storage connection setting, and synthetic test data stays on the developer machine. It is an emulator, not an exact reproduction of Azure Storage: API coverage and service behavior can differ, and cloud identity, networking, durability, and scaling need separate validation. I isolate test data and clean it up deliberately. Avoiding cloud dependencies improves feedback speed, but emulator success alone does not establish that production permissions or operational assumptions are correct.

**Real-World Analogy or Example:** A local function queues a synthetic invoice message and reads a test blob while the workstation is disconnected from Azure.

**Implementation Details:** Prerequisites: Azurite already installed and its default local ports available. Reference local command; no service is started by these notes:

```powershell
azurite --location .\.azurite --debug .\.azurite\debug.log
```

For an existing local .NET console project with package `Azure.Storage.Blobs`, this independent example uses only the emulator:

```csharp
using Azure.Storage.Blobs;

var service = new BlobServiceClient("UseDevelopmentStorage=true");
BlobContainerClient container = service.GetBlobContainerClient("study-notes");
await container.CreateIfNotExistsAsync();
bool exists = (await container.ExistsAsync()).Value;
System.Console.WriteLine($"Local container exists: {exists}");
```

Artifact: emulator data under `.azurite` and a synthetic local container. The well-known development-storage setting is not a production credential; do not repurpose it or introduce cloud account keys. Keep debug logs private because request metadata can be sensitive.

<a id="azure-key-vault"></a>
## Azure Key Vault

**Simplest Definition:** Azure Key Vault stores and controls access to secrets, keys, and certificates. Applications should retrieve authorized secrets without embedding their values in source code.

**How to Explain in an Interview:** I use Key Vault to separate sensitive configuration from application source and ordinary deployment files. The application authenticates through an approved identity, preferably managed identity when hosted, and receives only the permissions it needs. Vault network rules and authorization both matter; knowing a secret name or vault URI is not enough. I plan rotation, caching, and failure handling so a transient vault outage does not trigger uncontrolled retries on every request. Central storage reduces secret sprawl but cannot prevent an authorized application from leaking a retrieved value through logs.

**Real-World Analogy or Example:** An invoice service retrieves its partner-system credential by name, while developers can review the code without seeing that credential.

**Implementation Details:** Educational code only; executing this would contact an existing vault and is outside this offline exercise. Prerequisites for later use: packages `Azure.Identity` and `Azure.Security.KeyVault.Secrets`, an existing authorized identity/vault, and an approved credential strategy. `DefaultAzureCredential` may use development credentials locally; constrain its configuration according to deployment policy.

```csharp
using System;
using Azure.Identity;
using Azure.Security.KeyVault.Secrets;

string vaultUri = Environment.GetEnvironmentVariable("KEY_VAULT_URI")
    ?? throw new InvalidOperationException("KEY_VAULT_URI is required.");
var client = new SecretClient(new Uri(vaultUri), new DefaultAzureCredential());
KeyVaultSecret secret = await client.GetSecretAsync("PartnerApiCredential");
string credentialForPartnerClient = secret.Value;
// Pass directly to the intended client; never print or log this value.
```

Artifact: `SecretClient` integration containing only the vault URI setting and secret name, not a literal secret. Do not create a vault, assign roles, or fetch a secret while studying these notes.

<a id="application-insights"></a>
## Application Insights

**Simplest Definition:** Application Insights collects application telemetry such as requests, dependencies, exceptions, and custom events to support diagnosis and performance investigation.

**How to Explain in an Interview:** I use Application Insights to correlate a request with its downstream calls, failures, and timings rather than investigating isolated log lines. Instrumentation must fit the application framework, and telemetry needs a privacy policy before it leaves the process. I avoid collecting secrets and personal payloads, apply supported redaction controls, and choose sampling deliberately to balance detail and volume. Sampling changes which events are retained, so raw event counts need interpretation. The connection string identifies telemetry routing; it is not an access token granting permission to read the resource's collected data.

**Real-World Analogy or Example:** A sanitized order-request trace shows a slow dependency call without recording the customer's payment details or authorization header.

**Implementation Details:** Reference ASP.NET Core integration using package `Microsoft.ApplicationInsights.AspNetCore`; do not run it or transmit telemetry here. For an existing minimal-host web project, SDK registration can read `APPLICATIONINSIGHTS_CONNECTION_STRING` from external configuration:

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddApplicationInsightsTelemetry();
var app = builder.Build();
app.MapGet("/health", () => new { status = "healthy" });
app.Run();
```

Offline design checklist:

1. Keep the connection string in approved environment/deployment configuration, not sample source. It is routing configuration, not a substitute for authorization.
2. Do not attach request bodies, passwords, bearer tokens, or customer identifiers to custom telemetry.
3. Review automatic collection too, including URLs, query strings, dependency details, and exception messages; configure appropriate sanitization before export.
4. Configure the chosen SDK's supported sampling policy and document its effect on counts, correlation, and rare-failure investigation.
5. Inspect a synthetic capture in an approved test environment before enabling real telemetry; apply retention and access controls.

Artifact: an instrumentation registration plus a redaction/sampling review checklist. Package registration alone neither guarantees privacy nor establishes that telemetry reaches an Azure resource.
