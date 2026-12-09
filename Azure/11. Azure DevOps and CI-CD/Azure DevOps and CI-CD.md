Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-devops-ci-cd">11. Azure DevOps and CI/CD ⭐</a>
│   ├── <a href="#azure-repos">Azure Repos</a>
│   ├── <a href="#build-pipelines">Build Pipelines</a>
│   ├── <a href="#release-pipelines">Release Pipelines</a>
│   ├── <a href="#yaml-pipelines">YAML Pipelines</a>
│   ├── <a href="#service-connections">Service Connections</a>
│   └── <a href="#deployment-strategies">Deployment Strategies</a>
│
</pre>

> **Scope:** Pipeline examples are study configurations, not executed workflows. They assume an Azure Repos Git repository with one root solution, tests, and an ASP.NET Core project at `src\Orders.Api\Orders.Api.csproj`, targeting a supported SDK selected in the pipeline. Paths in commands use PowerShell on Windows agents. Azure DevOps task identifiers and repository-relative task patterns retain their required syntax.
>
> App names, environments, and service connections are synthetic. Create and authorize them separately. Use workload identity federation and least-privilege permissions; do not put publish profiles, access tokens, or service-principal secrets in YAML.

<a id="azure-devops-ci-cd"></a>
# 11. Azure DevOps and CI/CD ⭐

**Simplest Definition:** Azure DevOps provides source control and automation that can build, test, and release application changes repeatably.

**How to Explain in an Interview:** Continuous integration checks changes as they are merged, while continuous delivery prepares validated releases and continuous deployment automatically promotes eligible ones. I build one immutable artifact, attach traceable provenance, and promote that artifact through controlled environments. A pipeline is not secure merely because it is automated: repository permissions, branch policies, agent trust, deployment identities, and approvals matter. The trade-off is maintaining automation and release controls, but that is preferable to undocumented manual releases whose contents and failure behavior cannot be reproduced.

**Real-World Analogy or Example:** A factory inspects a sealed product batch once, labels it, and moves that same batch through distribution checkpoints.

**Implementation Details:** A minimal CI pipeline validates the assumed solution. An organization can enforce Azure Repos pull-request validation through branch build policies; a YAML `pr` trigger is not the Azure Repos Git mechanism for that protection.

```yaml
trigger:
  branches:
    include:
    - main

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

Pin a tested SDK and task/toolchain policy for real reproducible builds; `10.x` selects a compatible installed patch, not an immutable toolchain.

```mermaid
flowchart LR
    PR[Reviewed change] --> CI[Restore / build / test]
    CI --> A[Versioned artifact]
    A --> S[Staging deployment and checks]
    S --> G[Production approval]
    G --> P[Production and monitoring]
    P -. regression .-> R[Rollback or controlled roll-forward]
```

---

<a id="azure-repos"></a>
## Azure Repos

**Simplest Definition:** Azure Repos hosts version-controlled source code, including Git repositories with pull requests and branch policies.

**How to Explain in an Interview:** I use Git history to track code and configuration, and pull requests to review changes before they enter protected branches. Azure Repos policies can require reviewers, successful validation, and other merge conditions. Permissions and policy-bypass rights deserve the same attention as the pipeline because a privileged repository change can alter what production runs. The trade-off is a little more coordination around changes, but a small reviewed change is easier to understand, test, and recover than direct untracked edits to a live environment.

**Real-World Analogy or Example:** A controlled engineering drawing records revisions and approvals instead of letting anyone replace the blueprint without a trace.

**Implementation Details:** These inspection commands help identify exactly which source revision a local or build checkout represents.

```powershell
git --no-pager status --short
if ($LASTEXITCODE -ne 0) { throw 'Git status failed.' }
git --no-pager log -1 --format="%H %s"
if ($LASTEXITCODE -ne 0) { throw 'Git revision inspection failed.' }
```

Build agents may use a detached checkout; that is normal. Do not equate the branch name with immutable provenance. Enable secret detection and protect pipeline templates; removing a leaked secret from the latest commit does not revoke it or remove it from history.

---

<a id="build-pipelines"></a>
## Build Pipelines

**Simplest Definition:** A build pipeline turns a known source revision into validated, versioned output.

**How to Explain in an Interview:** My build restores dependencies, compiles, runs appropriate checks, and packages deployable output only if those steps succeed. I retain the artifact and its source revision so releases do not rebuild slightly different binaries for each environment. Caches improve speed but are not the release artifact or a trust boundary. The trade-off is build time versus feedback quality, so I keep quick checks early and add meaningful integration checks where required. A green compilation alone does not establish correct behavior or deployment readiness.

**Real-World Analogy or Example:** Quality control tests a manufactured batch and seals it before shipment; the shipping department should not manufacture a replacement batch.

**Implementation Details:** Append these steps to the validated CI example. They publish one ZIP whose contents, not a parent directory, form the application root.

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

The preceding solution build must include this project and compatible publish settings. Keep secrets out of the publish directory and retain enough artifacts for rollback. Publish test results separately when the pipeline needs searchable reports.

---

<a id="release-pipelines"></a>
## Release Pipelines

**Simplest Definition:** A release pipeline deploys an approved artifact to an environment and verifies the result.

**How to Explain in an Interview:** Azure DevOps supports classic releases and YAML deployment stages. The key idea is controlled artifact promotion, not the editor used to configure it. I separate environment configuration, secret access, approvals, and rollback from building the code. A release must check application health and monitor business-impact signals after deployment. The trade-off is more explicit orchestration, but a task reporting successful file transfer does not prove a healthy service. Database changes and external side effects also need a compatibility plan beyond simply redeploying an older ZIP.

**Real-World Analogy or Example:** A logistics team delivers a sealed batch to a store, checks that it can be sold, and keeps a recall procedure.

**Implementation Details:** This is a deployment job fragment for a later stage in the same multi-stage pipeline that published `drop`. It assumes an existing Linux App Service and a staging slot on a supported plan.

```yaml
jobs:
- deployment: DeployStaging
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

A separate pipeline must select and download the intended pipeline-resource artifact rather than `current`. Configure approvals/checks on protected environments and validate runtime compatibility, settings, and identity before promotion.

---

<a id="yaml-pipelines"></a>
## YAML Pipelines

**Simplest Definition:** YAML pipelines describe automation stages, jobs, and steps as version-controlled text.

**How to Explain in an Interview:** Stages represent major boundaries, jobs run on agents or deployment targets, and steps perform individual actions. I use explicit dependencies and conditions so a deployment cannot run after failed validation. Templates can standardize controls, while parameters and runtime variables have different evaluation timing. The trade-off is readable automation versus complexity from excessive indirection. I keep security approvals in protected resources as well as code, because someone able to edit YAML must not automatically be able to remove every production safeguard.

**Real-World Analogy or Example:** A recipe separates preparation, cooking, and inspection, with explicit prerequisites instead of assuming the order alone prevents a skipped step.

**Implementation Details:** This complete skeleton demonstrates stage dependencies and failure propagation, not a real deployment.

```yaml
trigger: none
pool:
  vmImage: windows-latest
stages:
- stage: Validate
  jobs:
  - job: Check
    steps:
    - pwsh: Write-Host "Run real build and test steps here."
- stage: Package
  dependsOn: Validate
  condition: succeeded()
  jobs:
  - job: Archive
    steps:
    - pwsh: Write-Host "Package only after successful validation."
```

The messages are deliberate placeholders for orchestration study, not success substitutes in a real delivery pipeline. Use the actual build/package steps above before deploying. Avoid `always()` or `continueOnError` on release gates unless failure-tolerant behavior is explicitly required.

---

<a id="service-connections"></a>
## Service Connections

**Simplest Definition:** A service connection gives a pipeline a controlled way to authenticate to an external system such as Azure.

**How to Explain in an Interview:** I prefer an Azure Resource Manager service connection backed by workload identity federation rather than a stored long-lived client secret. The connection maps pipeline execution to an Entra principal, whose Azure permissions still need to be scoped correctly. Pipeline authorization to use the connection is another separate control. The trade-off is initial identity and federation setup, but this reduces credential rotation burden. I avoid granting every pipeline access and remember that a service connection name is not itself proof of least privilege.

**Real-World Analogy or Example:** A delivery company issues a short-lived access badge to one approved route rather than storing a permanent master key in every truck.

**Implementation Details:** This task uses an already configured and specifically authorized connection to inspect its subscription context without deploying anything.

```yaml
steps:
- task: AzureCLI@2
  inputs:
    azureSubscription: sc-orders-staging-wif
    scriptType: pscore
    scriptLocation: inlineScript
    inlineScript: |
      az account show --query "{subscription:id,tenant:tenantId}" --output table
      if ($LASTEXITCODE -ne 0) { throw 'Service connection check failed.' }
```

Inspect the connection's principal, federation trust, authorized pipelines, and resource scopes. Management-plane Contributor does not automatically grant Key Vault secret access, database permissions, or permission to create role assignments. Use separate production and nonproduction identities when their trust boundaries differ.

---

<a id="deployment-strategies"></a>
## Deployment Strategies

**Simplest Definition:** A deployment strategy controls how a new version reaches users and how the team detects and recovers from regressions.

**How to Explain in an Interview:** I choose between rolling, blue-green, and canary releases based on the platform and the application's state model. Blue-green keeps an alternate version ready, while canary exposes a limited share of traffic and expands only after evidence looks healthy. Rolling updates replace instances gradually. The trade-off is spare capacity, routing complexity, and mixed-version compatibility. None of these strategies automatically reverses database migrations or messages already published, so I design backward-compatible changes, clear rollback thresholds, and sufficient observation time.

**Real-World Analogy or Example:** A restaurant trials a new menu at a few tables, or prepares a second dining room before switching all guests.

**Implementation Details:** After an approved deployment, this PowerShell probe fails explicitly on an unreachable or unhealthy staging endpoint.

```powershell
$response = Invoke-WebRequest -Uri 'https://study-orders-api-staging.azurewebsites.net/health/ready' -UseBasicParsing -TimeoutSec 30
if ($response.StatusCode -ne 200) {
    throw "Readiness check failed: HTTP $($response.StatusCode)."
}
```

| Strategy | Main benefit | Key limitation |
|---|---|---|
| Rolling | Incremental instance replacement | Old and new versions coexist |
| Blue-green / slots | Fast traffic switch and app rollback | Extra capacity and shared-data compatibility |
| Canary | Observe impact on a limited audience | Meaningful metrics and routing needed |

A readiness probe is one gate, not a complete release verdict. Include authenticated smoke tests, error rate, latency, and critical business workflows before widening exposure.

**References:** [Pipeline concepts](https://learn.microsoft.com/azure/devops/pipelines/get-started/key-pipelines-concepts), [Azure Repos branch policies](https://learn.microsoft.com/azure/devops/repos/git/branch-policies), [pipeline artifacts](https://learn.microsoft.com/azure/devops/pipelines/artifacts/pipeline-artifacts), [service connections and federation](https://learn.microsoft.com/azure/devops/pipelines/library/connect-to-azure), [approvals and checks](https://learn.microsoft.com/azure/devops/pipelines/process/approvals).
