Notes are prepared by Harshal Dhake

<pre>
<a href="#m14">14. CI/CD AND DEPLOYMENT</a>
│   │
│   ├── <a href="#m14-1">14.1 DevOps Fundamentals</a>
│   │   ├── <a href="#m14-1-1">Git</a>
│   │   ├── <a href="#m14-1-2">Branching Strategies</a>
│   │   ├── <a href="#m14-1-3">Pull Requests</a>
│   │   ├── <a href="#m14-1-4">Continuous Integration</a>
│   │   └── <a href="#m14-1-5">Continuous Deployment</a>
│   │
│   ├── <a href="#m14-2">14.2 Azure DevOps Pipelines</a>
│   │   ├── <a href="#m14-2-1">YAML Pipelines</a>
│   │   ├── <a href="#m14-2-2">Build Pipelines</a>
│   │   ├── <a href="#m14-2-3">Release Pipelines</a>
│   │   ├── <a href="#m14-2-4">Service Connections</a>
│   │   ├── <a href="#m14-2-5">Variable Groups</a>
│   │   ├── <a href="#m14-2-6">Environment Approvals</a>
│   │   └── <a href="#m14-2-7">Automated Testing</a>
│   │
│   ├── <a href="#m14-3">14.3 Deployment Strategies</a>
│   │   ├── <a href="#m14-3-1">Rolling Deployment</a>
│   │   ├── <a href="#m14-3-2">Blue-Green Deployment</a>
│   │   ├── <a href="#m14-3-3">Canary Deployment</a>
│   │   ├── <a href="#m14-3-4">Feature Flags</a>
│   │   ├── <a href="#m14-3-5">Rollback</a>
│   │   └── <a href="#m14-3-6">Zero-Downtime Deployment</a>
│   │
│   └── <a href="#m14-4">14.4 Infrastructure as Code</a>
│       ├── <a href="#m14-4-1">ARM Templates</a>
│       ├── <a href="#m14-4-2">Bicep</a>
│       ├── <a href="#m14-4-3">Terraform</a>
│       └── <a href="#m14-4-4">Infrastructure Automation</a>
│
</pre>

> **Scope:** Study-only commands and alternative pipeline/IaC examples. Nothing was built, installed, committed, provisioned, or deployed. CI assumes an existing Azure Repos Git repository with one root solution, tests, and `src\Orders.Api\Orders.Api.csproj`. Windows agents run PowerShell. Deployment examples assume precreated resources and an explicitly authorized workload-identity-federated service connection.
>
> Full-pipeline examples and stage/job fragments are labeled; do not concatenate them at arbitrary YAML levels. Use supported pinned toolchains and task versions in a real project. No secret, publish profile, Terraform state, or actual credential belongs in these examples.

<a id="m14"></a>
# 14. CI/CD AND DEPLOYMENT

**Simplest Definition:** CI/CD validates changes and moves known artifacts into environments through controlled, observable automation.

**How to Explain in an Interview:** I build once, test the artifact, and promote the same content through environments with appropriate checks. Source review, pipeline trust, deployment identity, and protected environments are part of the design. The trade-off is automation and governance work versus repeatable safer releases. A successful upload is not a healthy application, and reverting code does not undo database changes or external effects. I define post-release verification and recovery before deployment rather than improvising them during an incident.

**Real-World Analogy or Example:** A factory tests and seals one batch, then ships it through approved checkpoints.

**Implementation Details:** A release evidence contract:

```json
{
  "artifact": "immutable version or image digest",
  "provenance": "reviewed source revision",
  "gates": ["tests", "staging verification", "protected production approval"],
  "recovery": "compatible previous artifact and data plan"
}
```

```mermaid
flowchart LR
    P[Reviewed change] --> C[CI build and tests]
    C --> A[Versioned artifact]
    A --> S[Staging and verification]
    S --> G[Protected release gate]
    G --> R[Progressive production rollout]
    R --> M[Observe and recover if required]
```

---

<a id="m14-1"></a>
## 14.1 DevOps Fundamentals

**Simplest Definition:** DevOps combines shared delivery and operating responsibility with feedback and automation.

**How to Explain in an Interview:** I connect development changes to production outcomes through source control, tests, repeatable releases, telemetry, and recovery. The trade-off is investing in process and tooling versus reducing manual drift and long feedback loops. DevOps is not simply a pipeline product or a separate team that owns every incident. Service owners need to understand their releases and operating signals. I measure lead time, failure rate, and recovery rather than judging maturity by the number of automation tools installed.

**Real-World Analogy or Example:** Designers and operators share responsibility for how the factory actually performs.

**Implementation Details:**

```json
{
  "feedback": ["review", "tests", "production telemetry", "incident learning"],
  "ownership": "service team owns delivery and operation",
  "measure": ["change lead time", "change failure", "recovery time"]
}
```

<a id="m14-1-1"></a>
### Git

**Simplest Definition:** Git records versioned source history and supports controlled collaboration.

**How to Explain in an Interview:** I use small focused changes, reviews, and traceable revisions to connect an artifact to its source. A branch name is movable, while a commit identifies a particular history state. The trade-off is disciplined collaboration versus merge and history-management work. I protect secrets and generated credentials from commits and remember that deleting a leaked value from the latest file does not revoke it or remove older copies. Pipelines and deployment configuration deserve review just like application code.

**Real-World Analogy or Example:** An engineering revision ledger records what changed and which edition was approved.

**Implementation Details:** Read-only commands for a real Git checkout:

```powershell
git --no-pager status --short
if ($LASTEXITCODE -ne 0) { throw 'Git status failed.' }
git --no-pager log -1 --format="%H %s"
if ($LASTEXITCODE -ne 0) { throw 'Revision inspection failed.' }
```

This study workspace is not assumed to be a Git repository.

<a id="m14-1-2"></a>
### Branching Strategies

**Simplest Definition:** A branching strategy defines how changes integrate, stabilize, and release.

**How to Explain in an Interview:** I choose short-lived feature branches or trunk-oriented practices based on release and support needs. Long-lived release branches can support maintenance but increase merge and compatibility work. The trade-off is isolation versus delayed integration. Feature flags can separate deployment from exposure, but they add states to test and retire. I protect important branches with review and validation and avoid assuming one branching diagram is universally correct for every team or service.

**Real-World Analogy or Example:** Work in small reviewed editions instead of letting separate drafts diverge indefinitely.

**Implementation Details:**

```json
{
  "default": "short-lived branches",
  "mergeGate": ["review", "successful validation"],
  "releaseIdentity": "artifact version and commit",
  "maintenanceBranches": "only where support policy requires"
}
```

<a id="m14-1-3"></a>
### Pull Requests

**Simplest Definition:** A pull request proposes a source change for review and automated validation.

**How to Explain in an Interview:** I keep the change understandable, explain behavior and risk, and include relevant tests and deployment implications. The trade-off is review effort versus catching design and operational issues before release. Approval alone is not proof of correctness, and privileged bypass permissions can weaken branch policy. I review pipeline and infrastructure changes carefully because they can alter production trust. For Azure Repos Git, PR build validation is configured through branch policies rather than relying on a YAML pr trigger.

**Real-World Analogy or Example:** A second engineer checks the revised blueprint and its inspection evidence.

**Implementation Details:** A review contract:

```json
{
  "review": ["behavior", "data compatibility", "permissions", "failure handling"],
  "validation": "required branch build policy",
  "bypass": "restricted and audited"
}
```

<a id="m14-1-4"></a>
### Continuous Integration

**Simplest Definition:** CI frequently integrates changes and automatically validates the resulting source state.

**How to Explain in an Interview:** I restore dependencies, build, and run meaningful checks on every intended integration. Fast feedback keeps incompatible changes small and discoverable. The trade-off is execution cost and maintenance versus reduced merge and regression risk. A green build is not sufficient if tests omit the changed behavior or ignore failures. I make failure propagation explicit and retain test evidence. Integration tests need realistic dependencies, while mocks alone cannot prove broker, database, or identity behavior.

**Real-World Analogy or Example:** Inspect each small batch instead of discovering incompatibilities at the end of the month.

**Implementation Details:** PowerShell validation for the stated solution:

```powershell
dotnet build --configuration Release
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
dotnet test --configuration Release --no-build
if ($LASTEXITCODE -ne 0) { throw 'Tests failed.' }
```

Use the repository's existing test runner and selectors in a real project.

<a id="m14-1-5"></a>
### Continuous Deployment

**Simplest Definition:** Continuous deployment automatically releases eligible validated changes according to the agreed production policy.

**How to Explain in an Interview:** I distinguish continuous delivery, which keeps changes releasable, from automatically promoting every eligible change. The trade-off is fast feedback and smaller releases versus needing strong automated checks, safe rollout, and recovery. Some environments intentionally retain human approval. I deploy known artifacts and monitor actual behavior, not just task completion. Database and contract compatibility remain necessary, and automated promotion must not bypass protected resource permissions merely because application YAML can be edited.

**Real-World Analogy or Example:** Approved batches move automatically only when all required quality gates pass.

**Implementation Details:**

```json
{
  "automaticPromotionRequires": ["validated artifact", "policy checks", "healthy rollout"],
  "humanApproval": "environment-specific",
  "onRegression": "halt expansion and execute approved recovery"
}
```

---

<a id="m14-2"></a>
## 14.2 Azure DevOps Pipelines

**Simplest Definition:** Azure Pipelines runs configured stages, jobs, and tasks for validation and delivery.

**How to Explain in an Interview:** I define explicit dependencies and use protected environments and scoped service connections for deployment. Pipelines execute on agents whose trust and tools matter. The trade-off is repeatable orchestration versus securing configuration, credentials, artifacts, and execution. YAML is versioned, but important approval controls also live outside editable application code. I distinguish build outputs from caches and promote a selected artifact rather than rebuilding a new binary for every environment.

**Real-World Analogy or Example:** An automated production line still needs controlled operators, tools, and loading docks.

**Implementation Details:** Agent selection fragment:

```yaml
pool:
  vmImage: windows-latest
```

Hosted image contents can change; pin the required SDK and dependencies explicitly.

<a id="m14-2-1"></a>
### YAML Pipelines

**Simplest Definition:** YAML pipelines describe delivery steps and their relationships as reviewed text.

**How to Explain in an Interview:** Stages represent major boundaries, jobs run on agents or deployment targets, and steps perform work. The trade-off is transparent reusable automation versus complexity from excessive templates and variable timing. I make conditions and dependencies explicit and avoid always or continueOnError on required validation. Azure Repos branch policies handle PR validation. A syntactically valid YAML document can still describe an unsafe or meaningless pipeline, so I test failure propagation and resource authorization as well as successful execution.

**Real-World Analogy or Example:** A recipe specifies prerequisites as well as the order of instructions.

**Implementation Details:** Complete CI example for the stated repository:

```yaml
trigger:
  branches:
    include: [main]
pool:
  vmImage: windows-latest
steps:
  - task: UseDotNet@2
    inputs:
      packageType: sdk
      version: 10.x
  - pwsh: |
      dotnet restore
      if ($LASTEXITCODE -ne 0) { throw 'Restore failed.' }
      dotnet build --configuration Release --no-restore
      if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
      dotnet test --configuration Release --no-build
      if ($LASTEXITCODE -ne 0) { throw 'Tests failed.' }
    displayName: Validate solution
```

`10.x` chooses a compatible patch, not an immutable toolchain; use the project's supported pinning policy.

<a id="m14-2-2"></a>
### Build Pipelines

**Simplest Definition:** A build pipeline turns known source into tested, versioned artifacts.

**How to Explain in an Interview:** I build and test once, then package the exact output that will be promoted. The trade-off is reproducibility and provenance versus artifact retention and supply-chain work. Caches speed operations but are not the release artifact or a trust boundary. I exclude secrets and retain source revision and test results. A deployable ZIP needs the application's files at its root, and a container release needs the approved digest, not a moving tag that may later refer to different contents.

**Real-World Analogy or Example:** Seal the inspected batch rather than remanufacturing it at each destination.

**Implementation Details:** Steps appended after successful validation above:

```yaml
- pwsh: |
    $publish = "$(Build.ArtifactStagingDirectory)\publish"
    dotnet publish .\src\Orders.Api\Orders.Api.csproj --configuration Release --no-build --output $publish
    if ($LASTEXITCODE -ne 0) { throw 'Publish failed.' }
    Compress-Archive -Path "$publish\*" -DestinationPath "$(Build.ArtifactStagingDirectory)\orders.zip"
  displayName: Package tested API
- publish: '$(Build.ArtifactStagingDirectory)\orders.zip'
  artifact: drop
```

The earlier solution build must include this project with compatible publish settings.

<a id="m14-2-3"></a>
### Release Pipelines

**Simplest Definition:** Release automation promotes a selected artifact and verifies the intended environment.

**How to Explain in an Interview:** I separate artifact selection from deployment identity, environment configuration, approval, and verification. Classic releases and YAML stages can both implement this process. The trade-off is controlled promotion versus maintaining checks and recovery paths. An upload success is not a healthy service, and a code rollback is not a data rollback. I verify representative authorized workflows and monitor after release, and I ensure a separate pipeline downloads the intended build artifact rather than an unrelated current run.

**Real-World Analogy or Example:** Delivery includes acceptance inspection at the destination, not just loading the truck.

**Implementation Details:** Deployment-job fragment in a later stage of the same artifact-producing run:

```yaml
jobs:
  - deployment: Staging
    environment: orders-staging
    pool:
      vmImage: windows-latest
    strategy:
      runOnce:
        deploy:
          steps:
            - download: current
              artifact: drop
            - task: AzureWebApp@1
              inputs:
                azureSubscription: sc-orders-staging-wif
                appType: webAppLinux
                appName: study-orders-api
                deployToSlotOrASE: true
                resourceGroupName: rg-study
                slotName: staging
                package: '$(Pipeline.Workspace)\drop\orders.zip'
```

The app and supported slot must exist with a compatible runtime and settings.

<a id="m14-2-4"></a>
### Service Connections

**Simplest Definition:** A service connection gives an authorized pipeline a configured identity path to another system.

**How to Explain in an Interview:** For Azure I prefer workload identity federation over long-lived service-principal secrets. The connection's principal still needs the minimum resource permissions, and pipelines need explicit authorization to use it. The trade-off is initial trust configuration versus reduced credential rotation and exposure. I separate production and test identities and avoid granting all pipelines access. A connection name does not prove its scope, and management-plane permissions do not automatically grant database or Key Vault data access.

**Real-World Analogy or Example:** An approved delivery route gets a scoped temporary pass, not a permanent master key.

**Implementation Details:** Read-only authenticated task:

```yaml
steps:
  - task: AzureCLI@2
    inputs:
      azureSubscription: sc-orders-staging-wif
      scriptType: pscore
      scriptLocation: inlineScript
      inlineScript: |
        az account show --query "{subscription:id,tenant:tenantId}" --output table
        if ($LASTEXITCODE -ne 0) { throw 'Connection inspection failed.' }
```

Do not print access tokens or environment-wide secret variables.

<a id="m14-2-5"></a>
### Variable Groups

**Simplest Definition:** Variable groups centrally organize pipeline settings with controlled access and optional secret integration.

**How to Explain in an Interview:** I use groups for environment settings and supported secret references, with authorization limited to intended pipelines. The trade-off is reuse versus broad blast radius if many pipelines share mutable values. Secret masking is not a guarantee against every leak, especially when values are transformed or embedded in artifacts. I avoid echoing credentials and separate configuration from deployment provenance. Changing a variable group can change runtime behavior without a source commit, so governance and audit matter.

**Real-World Analogy or Example:** A controlled settings binder serves several workstations but must not be editable by everyone.

**Implementation Details:** Pipeline fragment referencing a preauthorized nonsecret group:

```yaml
variables:
  - group: orders-staging-settings
steps:
  - pwsh: |
      if ([string]::IsNullOrWhiteSpace($env:TARGET_APP)) {
          throw 'TargetApp is required.'
      }
    env:
      TARGET_APP: $(TargetApp)
```

Use supported secret mechanisms for credentials and never print the whole environment.

<a id="m14-2-6"></a>
### Environment Approvals

**Simplest Definition:** Environment approvals and checks gate access to protected deployment resources.

**How to Explain in an Interview:** I configure production checks on protected environments or resources so editing application YAML cannot simply remove every safeguard. The trade-off is controlled risk versus release latency and administrative work. Approval needs useful evidence: artifact identity, test results, compatibility, and recovery plan. It is not a substitute for automated checks or least-privilege credentials. I restrict who can change the checks and test unauthorized pipeline behavior, because a visible manual step is ineffective if it is easily bypassed.

**Real-World Analogy or Example:** A protected loading dock checks the actual shipment and authorized approver.

**Implementation Details:** A deployment job references the protected resource:

```yaml
jobs:
  - deployment: Production
    environment: orders-production
    strategy:
      runOnce:
        deploy:
          steps:
            - checkout: none
```

This illustrates environment binding only; add real artifact download/deployment/verification. Configure approvals outside this YAML.

<a id="m14-2-7"></a>
### Automated Testing

**Simplest Definition:** Automated tests validate required behavior and important integration contracts repeatedly.

**How to Explain in an Interview:** I choose a focused mix of unit, integration, contract, and smoke tests around real risks. The trade-off is confidence versus execution time and maintenance. Mocks cannot prove SQL constraints, broker redelivery, or real token validation, so those need suitable integration environments. I make tests deterministic and isolate data and credentials. A pipeline should fail when required tests fail, and a health probe alone is not enough to prove a release can complete an authorized business operation.

**Real-World Analogy or Example:** Inspect both individual parts and their real assembled connections.

**Implementation Details:** Example test selection for an existing test project:

```powershell
dotnet test .\tests\Orders.Tests\Orders.Tests.csproj --configuration Release
if ($LASTEXITCODE -ne 0) { throw 'Orders tests failed.' }
```

Use existing runner conventions and meaningful cases; no test project is created by these notes.

---

<a id="m14-3"></a>
## 14.3 Deployment Strategies

**Simplest Definition:** A deployment strategy controls exposure, coexistence, observation, and recovery of a new version.

**How to Explain in an Interview:** I choose rolling, blue-green, or canary behavior from platform support, capacity, and compatibility. Feature flags separate exposure from deployment but add states to test. The trade-off is reduced change risk versus routing, spare capacity, and operating complexity. I define success and rollback thresholds before the release and ensure mixed versions can work with the data. A strategy name does not guarantee zero downtime or reverse side effects already observed by other services.

**Real-World Analogy or Example:** Replace counters gradually, switch prepared rooms, or trial a small audience.

**Implementation Details:**

```json
{
  "gates": ["readiness", "authorized smoke test", "error rate", "tail latency"],
  "stopExpansionOn": "agreed regression threshold",
  "dataPolicy": "backward-compatible during overlap"
}
```

<a id="m14-3-1"></a>
### Rolling Deployment

**Simplest Definition:** Rolling deployment replaces instances in controlled batches.

**How to Explain in an Interview:** I keep enough old instances serving while new ones become ready and drain old work safely. The trade-off is lower spare-capacity needs than some blue-green setups versus mixed-version compatibility and slower rollback. Health checks, connection draining, and real capacity determine whether users see disruption. I do not assume maxUnavailable zero guarantees continuous service if the new version is falsely ready or the database migration breaks old code. Observation continues after the orchestrator reports rollout completion.

**Real-World Analogy or Example:** Renovate one service counter at a time while the others remain open.

**Implementation Details:** Kubernetes Deployment spec fragment:

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxUnavailable: 0
    maxSurge: 1
```

Ensure spare schedulable capacity and valid readiness probes.

<a id="m14-3-2"></a>
### Blue-Green Deployment

**Simplest Definition:** Blue-green keeps an alternate version ready and switches traffic between environments.

**How to Explain in an Interview:** I deploy to the inactive environment, warm it, verify configuration and workflows, then switch routing. The trade-off is a fast application traffic switch and code rollback versus extra capacity and shared-data compatibility. Both environments may still share a database or message source, so staging must not accidentally execute production side effects. I verify which settings and identities remain environment-specific. Switching traffic back does not undo migrations, payments, or messages already committed by the new version.

**Real-World Analogy or Example:** Prepare a second dining room before redirecting guests.

**Implementation Details:** App Service example for existing supported slots; not executed:

```powershell
az webapp deployment slot swap --resource-group rg-study --name study-orders-api --slot staging --target-slot production
if ($LASTEXITCODE -ne 0) { throw 'Slot swap failed.' }
```

Review slot-sticky settings, identity, network configuration, warm-up, and data compatibility first.

<a id="m14-3-3"></a>
### Canary Deployment

**Simplest Definition:** Canary rollout exposes a limited audience to a new version and expands only after evidence supports it.

**How to Explain in an Interview:** I select a representative cohort and compare user-impact metrics and business outcomes with the baseline. The trade-off is reduced exposure versus routing and statistical interpretation complexity. A tiny low-traffic sample may miss a serious issue, and replica count is not necessarily traffic percentage. I define observation duration, thresholds, and stop conditions before rollout. Stateful workflows and user consistency may need session-aware routing, and old and new schemas must remain compatible during the experiment.

**Real-World Analogy or Example:** Trial a new checkout process with a limited group before opening every lane.

**Implementation Details:**

```json
{
  "cohort": "reviewed representative subset",
  "expandAfter": ["sufficient samples", "no error regression", "latency objective met"],
  "stopOn": ["payment mismatch", "authorization regression"],
  "replicaCountIsTrafficWeight": false
}
```

<a id="m14-3-4"></a>
### Feature Flags

**Simplest Definition:** Feature flags control behavior exposure separately from deploying code.

**How to Explain in an Interview:** I use flags for staged rollout or a defined kill switch and give each an owner and retirement date. The trade-off is safer exposure versus more combinations, stale configuration, and permanent dead branches. A flag is not an authorization boundary and should not be the only thing protecting a privileged endpoint. I test enabled, disabled, targeting, and refresh-failure behavior and define what disabled means. Sensitive business workflows must not switch halfway through without an explicit consistency policy.

**Real-World Analogy or Example:** Install a counter now and decide when it opens to customers.

**Implementation Details:** A feature-evaluation contract:

```csharp
public interface ICheckoutFeatures
{
    Task<bool> IsNewFlowEnabledAsync(string authorizedCohort, CancellationToken ct);
}
```

Use a supported feature-management library and trusted targeting context; a flag decision is not a permission grant.

<a id="m14-3-5"></a>
### Rollback

**Simplest Definition:** Rollback restores a previously accepted application state where compatibility and side effects permit it.

**How to Explain in an Interview:** I retain the exact previous artifact and define routing, configuration, and verification steps. The trade-off is fast mitigation versus the fact that data and external actions may not be reversible. Database expand-and-contract and compatible messages make code rollback safer. I decide whether roll-forward is preferable and reconcile post-release writes where necessary. A pipeline rollback button is not a complete recovery plan, and a rollback is successful only when user-facing behavior and data invariants are verified.

**Real-World Analogy or Example:** Restore the old procedure while accounting for transactions completed under the new one.

**Implementation Details:**

```json
{
  "retain": ["previous digest", "configuration version", "compatibility evidence"],
  "beforeRollback": ["contain bad writes", "evaluate data changes"],
  "afterRollback": ["smoke tests", "metrics", "reconciliation"]
}
```

<a id="m14-3-6"></a>
### Zero-Downtime Deployment

**Simplest Definition:** Zero-downtime is an outcome objective requiring coordinated application, routing, capacity, and data compatibility.

**How to Explain in an Interview:** I avoid promising it from one deployment setting. I need overlapping healthy capacity, correct readiness, graceful shutdown, compatible contracts and schemas, and enough downstream headroom. The trade-off is reliability engineering and spare resources versus interruption risk. I test long requests, connection reuse, worker shutdown, and database migration overlap. The actual service objective must define what counts as downtime or failure; a routing switch that succeeds in the control plane can still disrupt real users.

**Real-World Analogy or Example:** Keep service operating while replacing equipment and preserving every active customer's case.

**Implementation Details:** A concrete acceptance condition:

```json
{
  "exercise": "deploy under representative load",
  "assert": ["no lost committed operation", "agreed error budget preserved",
             "in-flight requests drain", "old/new schema compatibility"],
  "promiseBeforeTesting": false
}
```

---

<a id="m14-4"></a>
## 14.4 Infrastructure as Code

**Simplest Definition:** IaC describes infrastructure in versioned files with controlled reconciliation and deployment.

**How to Explain in an Interview:** I review intended resource changes like application changes and separate reusable structure from environment values. ARM/Bicep target Azure Resource Manager, while Terraform uses providers and state. The trade-off is repeatability versus lifecycle, permissions, and state governance. Syntax validation is not proof of quota, policy, capacity, or safe replacement. I review previews and protect secret-bearing plans and outputs, and I avoid having two tools independently manage the same resource without a deliberate ownership transition.

**Real-World Analogy or Example:** Versioned building plans make reconstruction possible but do not make every renovation harmless.

**Implementation Details:** Illustrative Azure preview; contacts Azure if manually run:

```powershell
az deployment group what-if --resource-group rg-study --template-file .\main.bicep
if ($LASTEXITCODE -ne 0) { throw 'Infrastructure preview failed.' }
```

Actual deployment requires a separately approved target and plan.

<a id="m14-4-1"></a>
### ARM Templates

**Simplest Definition:** ARM templates are JSON declarations evaluated by Azure Resource Manager.

**How to Explain in an Interview:** I declare supported resources, parameters, and dependencies and choose appropriate API versions. ARM can create or update infrastructure, but provider behavior and deployment mode govern lifecycle effects. The trade-off is direct Azure coverage versus verbose JSON and service-specific details. I do not assume removing a resource from an incremental template deletes it. Sensitive values should not be exposed in outputs or history, and a successful template parse does not establish access, regional capacity, or runtime application health.

**Real-World Analogy or Example:** A detailed construction specification describes intended equipment and connections.

**Implementation Details:** A valid resource-group template reading a preexisting App Service plan, with no resources created:

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "planName": { "type": "string" }
  },
  "resources": [],
  "outputs": {
    "planId": {
      "type": "string",
      "value": "[resourceId('Microsoft.Web/serverfarms', parameters('planName'))]"
    }
  }
}
```

Producing an ID does not verify the plan exists.

<a id="m14-4-2"></a>
### Bicep

**Simplest Definition:** Bicep is an Azure-focused declarative language that compiles into ARM templates.

**How to Explain in an Interview:** I use symbolic references, types, and modules to make Azure resource declarations easier to maintain. The deployment engine remains Resource Manager, so the same resource lifecycle and permission considerations apply. The trade-off is readable Azure integration versus less cross-cloud portability. Bicep does not need a separate Terraform-style state file, but resources still have real state and ownership. Compilation checks the declaration, while what-if and controlled deployment review actual intended changes and policy constraints.

**Real-World Analogy or Example:** A clearer drafting language produces the construction authority's formal specification.

**Implementation Details:** Reference an existing plan without creating it:

```bicep
param planName string

resource plan 'Microsoft.Web/serverfarms@2023-12-01' existing = {
  name: planName
}

output planId string = plan.id
```

Use supported API versions and scope the deployment correctly.

<a id="m14-4-3"></a>
### Terraform

**Simplest Definition:** Terraform reconciles provider-backed resource declarations using configuration and state.

**How to Explain in an Interview:** I preview a plan, review replacements, and protect the state that maps declarations to actual resources. The trade-off is multi-provider capability versus provider lifecycle and state management. Remote state needs scoped access, locking, backup, and recovery. Sensitive attributes can still exist in state even when display output is redacted. I pin compatible providers and retain the dependency lock file, and I do not commit state or saved secret-bearing plans into the application repository.

**Real-World Analogy or Example:** A contractor uses both the blueprint and an inventory ledger of installed equipment.

**Implementation Details:** AzureRM 4.x configuration reading an existing group:

```hcl
terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}
provider "azurerm" {
  features {}
}
data "azurerm_resource_group" "study" {
  name = "rg-study"
}
```

Configure supported authentication and a protected backend separately; this example is not applied.

<a id="m14-4-4"></a>
### Infrastructure Automation

**Simplest Definition:** Infrastructure automation validates, previews, authorizes, and applies infrastructure changes through repeatable controls.

**How to Explain in an Interview:** I separate local syntax checks from cloud-aware policy and change previews and from the actual apply permission. The trade-off is safer reproducibility versus pipeline and identity governance. I use federated scoped identities, protected approvals, and explicit outputs and avoid granting application runtime accounts permission to change infrastructure. Drift detection and recovery matter after creation. Automation should fail visibly on errors, and a green infrastructure deployment is not proof the application can authenticate, connect, or satisfy business requirements.

**Real-World Analogy or Example:** Construction automation still needs inspections and controlled authorization before work begins.

**Implementation Details:** Local Bicep compilation only:

```powershell
az bicep build --file .\main.bicep
if ($LASTEXITCODE -ne 0) { throw 'Bicep compilation failed.' }
```

No command is executed here; cloud validation, cost, quota, and deployment approval remain separate gates.

**References:** [Pipeline concepts](https://learn.microsoft.com/azure/devops/pipelines/get-started/key-pipelines-concepts), [branch policies](https://learn.microsoft.com/azure/devops/repos/git/branch-policies), [service connections](https://learn.microsoft.com/azure/devops/pipelines/library/connect-to-azure), [approvals](https://learn.microsoft.com/azure/devops/pipelines/process/approvals), [safe deployment](https://learn.microsoft.com/azure/well-architected/operational-excellence/safe-deployments), [Bicep](https://learn.microsoft.com/azure/azure-resource-manager/bicep/overview), [Terraform on Azure](https://learn.microsoft.com/azure/developer/terraform/overview).
