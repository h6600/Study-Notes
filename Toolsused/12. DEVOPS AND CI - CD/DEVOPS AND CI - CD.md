Notes are prepared by Harshal Dhake

<pre>
<a href="#devops-ci-cd">12. DEVOPS AND CI/CD</a>
│   ├── <a href="#azure-devops">Azure DevOps</a>
│   │   ├── <a href="#azure-boards">Azure Boards</a>
│   │   ├── <a href="#azure-repos">Azure Repos</a>
│   │   ├── <a href="#azure-pipelines">Azure Pipelines</a>
│   │   ├── <a href="#azure-artifacts">Azure Artifacts</a>
│   │   └── <a href="#azure-test-plans">Azure Test Plans</a>
│   │
│   ├── <a href="#github-actions">GitHub Actions</a>
│   ├── <a href="#jenkins">Jenkins</a>
│   ├── <a href="#yaml">YAML</a>
│   ├── <a href="#terraform">Terraform</a>
│   └── <a href="#bicep">Bicep</a>
│
</pre>

<a id="devops-ci-cd"></a>
# 12. DEVOPS AND CI/CD

**Simplest Definition:** DevOps is shared ownership of building and operating software. Continuous integration checks changes frequently; continuous delivery keeps validated changes ready for release, while continuous deployment releases them automatically.

**How to Explain in an Interview:** I describe DevOps as a feedback loop between developers and operations rather than a particular pipeline product. CI builds each change and runs automated checks so integration problems appear early. Continuous delivery adds repeatable packaging and release readiness, but production can still require approval. Continuous deployment removes that manual release decision when safeguards are sufficient. I would start with reliable builds and fast tests because an elaborate pipeline with flaky checks creates delay instead of confidence.

**Real-World Analogy or Example:** A factory inspects each component before assembly; a passing inspection makes a shipment eligible, but does not necessarily dispatch it.

**Implementation Details:** Instructional examples throughout this file only; no commands or infrastructure snippets were executed and no workflow files were created. For an existing `Study.sln` with SDK-style projects and tests, run these PowerShell commands locally or in a build job. Install the matching SDK beforehand; do not assume restore includes the required SDK.

```powershell
$ErrorActionPreference = 'Stop'
dotnet restore .\Study.sln
if ($LASTEXITCODE -ne 0) { throw 'Restore failed' }
dotnet build .\Study.sln -c Release --no-restore
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
dotnet test .\Study.sln -c Release --no-build --logger trx
if ($LASTEXITCODE -ne 0) { throw 'Tests failed' }
```

Preserve test reports for diagnosis. A green build does not prove security, performance, or production readiness; do not silently ignore native-command exit codes.

<a id="azure-devops"></a>
## Azure DevOps

**Simplest Definition:** Azure DevOps is a suite connecting work tracking, Git repositories, build automation, package feeds, and test management.

**How to Explain in an Interview:** I use Azure DevOps to connect why a change was requested with the code, checks, and test evidence that implement it. Boards tracks work, Repos stores source, Pipelines executes automation, Artifacts distributes packages, and Test Plans organizes manual testing. A team can adopt these services independently rather than moving everything at once. The benefit is traceability across handoffs; the tradeoff is that permissions, conventions, and links need active maintenance or the apparent end to end story becomes incomplete.

**Real-World Analogy or Example:** It is a workshop with a job board, drawing cabinet, assembly line, parts store, and inspection desk, each with a distinct job.

**Implementation Details:** In an existing project, create a Board work item, create a linked branch from its Development panel, submit a pull request, and attach build and manual-test evidence. This review artifact records the relationships without inventing API calls:

```markdown
Change evidence
- Work item: #142 — Reject an empty order
- Branch: feature/142-order-validation
- Pull request: link copied from the repository
- Build evidence: link to the completed build/test run
- Manual evidence: test case and run links copied from Test Plans
- Reviewer decision: pending
```

Use actual copied links, not guessed URLs. Limit build-service permissions; a link between records is not proof that acceptance criteria were met.

<a id="azure-boards"></a>
### Azure Boards

**Simplest Definition:** Azure Boards tracks work items, their relationships, and their progress through a team's workflow.

**How to Explain in an Interview:** I use Boards to turn a broad request into prioritized, testable work. A backlog item captures the outcome, tasks describe implementation steps, and bugs record observed failures with reproduction details. Boards and queries make ownership and blocked work visible. I define acceptance criteria before implementation and link the item to its pull request and tests. The tradeoff is process overhead: tracking every tiny action adds noise, so I keep items meaningful and treat board status as a communication tool rather than automatic proof of completion.

**Real-World Analogy or Example:** A kitchen ticket identifies the meal, responsible cook, and completion conditions; moving the ticket is not the same as checking the food.

**Implementation Details:** In Boards → Backlogs, add a product backlog item or user story according to the project's process. Set an owner, add criteria, and link a child task. Paste this into the description:

```markdown
Outcome: Prevent orders without line items.
Acceptance criteria:
- Given an empty item list, submitting returns a validation error.
- No order is persisted after that rejection.
- A nonempty valid order retains its existing behavior.
Task: Add validator and focused unit tests.
Evidence required: Pull request and passing test run.
```

State names differ by process. Avoid ambiguous criteria such as “works correctly”; link related bugs instead of duplicating contradictory requirements.

<a id="azure-repos"></a>
### Azure Repos

**Simplest Definition:** Azure Repos hosts source repositories and supports collaborative review through pull requests and branch policies.

**How to Explain in an Interview:** I use Azure Repos as the shared history of source changes, with short lived branches and pull requests keeping reviews small. Branch policies can require reviewers, successful builds, and resolved discussions before merging. Linking a work item provides business context, while Git history explains the actual code change. Policies protect the collaboration process, but they do not replace thoughtful review or good tests. I prefer a predictable merge strategy and narrow repository permissions so the history remains understandable and accidental bypasses are uncommon.

**Real-World Analogy or Example:** Contributors mark edits on separate copies of a blueprint; reviewers approve a combined revision before it becomes the reference copy.

**Implementation Details:** Prerequisite: an already-cloned authorized repository, Git, and an existing `main` branch. These are illustrative local commands only:

```powershell
git status --short
git switch main
git switch -c feature/142-order-validation
# After editing and testing the intended file:
git add -- .\src\Orders\OrderValidator.cs
git diff --cached --check
git diff --cached
```

In Repos → Branches → Branch policies, configure a build-validation policy and required review for the target branch. Inspect existing working changes before switching; do not stage secrets or use broad staging blindly. No push or commit is performed here.

<a id="azure-pipelines"></a>
### Azure Pipelines

**Simplest Definition:** Azure Pipelines runs automated jobs such as restoring, building, and testing a repository.

**How to Explain in an Interview:** I use Azure Pipelines to make the same checks repeatable outside a developer's machine. A pipeline selects an agent, prepares the toolchain, restores dependencies, builds, and records test results. Jobs isolate execution and conditions control what runs after failures. For CI, I prioritize quick feedback and useful diagnostics over adding many stages. The main tradeoffs are agent maintenance, queue time, and protecting credentials, especially when untrusted pull request code can execute. A passing pipeline is evidence for review, not permission to deploy automatically.

**Real-World Analogy or Example:** A laboratory follows a written test procedure on every sample, preserving results even when a test fails.

**Implementation Details:** Example YAML only, not saved as a pipeline. Assumes an existing `Study.sln`, tests, and an approved self-hosted Windows pool with the matching .NET SDK and dependencies available.

```yaml
trigger:
  - main
pool:
  name: ApprovedWindowsAgents
steps:
  - checkout: self
  - script: dotnet restore Study.sln
    displayName: Restore
  - script: dotnet build Study.sln -c Release --no-restore
    displayName: Build
  - script: dotnet test Study.sln -c Release --no-build --logger trx
    displayName: Test
  - task: PublishTestResults@2
    condition: succeededOrFailed()
    inputs:
      testResultsFormat: VSTest
      testResultsFiles: '**/*.trx'
```

Validate pool names and SDK selection in the actual project. Do not expose privileged agents or service connections to untrusted code.

<a id="azure-artifacts"></a>
### Azure Artifacts

**Simplest Definition:** Azure Artifacts hosts package feeds so teams can share versioned dependencies such as NuGet packages.

**How to Explain in an Interview:** I use Artifacts when several applications need a shared library with a controlled release history. A feed distributes immutable package versions, while permissions determine who can read or publish them. Consumers should depend on explicit versions and know which source supplies each package. This is different from a pipeline artifact, which is an output attached to a run. Shared packages improve reuse, but they introduce compatibility and supply chain responsibilities, so I avoid publishing every internal helper as a separate library.

**Real-World Analogy or Example:** A parts catalog supplies a named, versioned component; it is not the temporary basket of parts left beside yesterday's assembly run.

**Implementation Details:** Prerequisites: an existing feed, permission to read it, and an approved credential provider already configured. In Artifacts → Connect to feed, copy the real NuGet source URL into a private session variable. Example PowerShell:

```powershell
if ([string]::IsNullOrWhiteSpace($env:TEAM_NUGET_FEED)) {
    throw 'Set TEAM_NUGET_FEED from Connect to feed'
}
dotnet nuget add source $env:TEAM_NUGET_FEED --name TeamFeed
if ($LASTEXITCODE -ne 0) { throw 'Source configuration failed' }
dotnet restore .\Study.sln --interactive
if ($LASTEXITCODE -ne 0) { throw 'Restore failed' }
```

This illustrative source command modifies user NuGet configuration if run. Never embed tokens in source control; use package-source mapping to reduce ambiguous source resolution and use noninteractive approved credentials in CI.

<a id="azure-test-plans"></a>
### Azure Test Plans

**Simplest Definition:** Azure Test Plans organizes manual and exploratory testing with cases, suites, runs, and recorded outcomes.

**How to Explain in an Interview:** I use Test Plans for scenarios where human judgment, browser interaction, or business acceptance needs explicit evidence. A test case defines repeatable steps and expected results, suites group related cases, and a run captures outcomes against a particular build. Failed steps can link to bugs with reproduction details. This complements automated tests rather than replacing them. The tradeoff is upkeep: stale manual cases become expensive checklists, so I keep them focused on meaningful risks and move deterministic repetitive checks into automation when practical.

**Real-World Analogy or Example:** A vehicle inspection sheet records which car was inspected, the conditions, and each observed result rather than simply saying “tested.”

**Implementation Details:** In Test Plans, select a plan and suite, add a case, then execute it against a known build in an authorized test environment. Use a sanitized case artifact:

```markdown
Case: Empty order is rejected
Precondition: Test account; empty cart; build recorded in run.
Step 1: Open checkout.
Expected: Cart contains no items.
Step 2: Attempt to submit the order.
Expected: Validation message; no order confirmation.
Step 3: Check the test order history.
Expected: No new order.
Evidence: Sanitized screenshot and actual outcome for each step.
```

Record browser/configuration and build identity. Never attach credentials or customer data; a manual pass does not replace an assertion about database persistence where that matters.

<a id="github-actions"></a>
## GitHub Actions

**Simplest Definition:** GitHub Actions runs event-driven automation defined as workflows, with jobs executed by runners.

**How to Explain in an Interview:** I use GitHub Actions to keep build and test feedback close to a pull request. Events start workflows, jobs choose runners, and steps execute commands or reusable actions. I keep permissions minimal and distinguish trusted branch builds from untrusted contributions before exposing any secrets. The benefit is easy repository integration and reusable checks; the tradeoffs are runner availability, dependency trust, and workflow complexity. For a basic .NET CI job, restoring, building, and testing clearly is more valuable than adding deployment permissions the job does not need.

**Real-World Analogy or Example:** A pull request rings a bell that starts a test station; the station gets only the keys needed to inspect the change.

**Implementation Details:** Build/test-only YAML example; not created as a workflow. Assumes a trusted self-hosted Windows runner with label `dotnet-ci`, Git, and the project's SDK already provisioned.

```yaml
name: Build and test
on:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  verify:
    runs-on: [self-hosted, windows, dotnet-ci]
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - run: dotnet restore Study.sln
      - run: dotnet build Study.sln -c Release --no-restore
      - run: dotnet test Study.sln -c Release --no-build
```

The action tag is illustrative, not a current-version recommendation; use an organization-reviewed full commit SHA in a real workflow. Do not use privileged self-hosted runners for untrusted fork code.

<a id="jenkins"></a>
## Jenkins

**Simplest Definition:** Jenkins is an automation server that schedules jobs on agents, commonly for build and test pipelines.

**How to Explain in an Interview:** I use Jenkins when a team needs flexible automation across existing agents and tools. A pipeline in source control describes stages, while agents provide the actual execution environment. Jenkins can integrate with many systems, but that flexibility means the team owns controller updates, plugin compatibility, credentials, and agent isolation. I keep pipelines understandable and prefer disposable or clean workspaces so results do not depend on yesterday's files. For CI, stage failures should stop later checks and test reports should remain available for diagnosis.

**Real-World Analogy or Example:** A dispatcher assigns written jobs to equipped workbenches; the dispatcher is not itself the machine compiling the application.

**Implementation Details:** Illustrative declarative pipeline only. Requires Jenkins Pipeline support, a configured SCM job, and a Windows agent labeled `windows-dotnet` with the matching SDK. The JUnit step requires compatible TRX conversion first, so this example simply archives raw TRX evidence.

```groovy
pipeline {
  agent { label 'windows-dotnet' }
  stages {
    stage('Checkout') { steps { checkout scm } }
    stage('Restore') { steps { bat 'dotnet restore Study.sln' } }
    stage('Build') {
      steps { bat 'dotnet build Study.sln -c Release --no-restore' }
    }
    stage('Test') {
      steps {
        bat 'dotnet test Study.sln -c Release --no-build --logger trx'
      }
    }
  }
  post {
    always { archiveArtifacts artifacts: '**/*.trx', allowEmptyArchive: true }
  }
}
```

Do not treat archived files as parsed test results. Avoid running builds on the controller and never print credential values in logs.

<a id="yaml"></a>
## YAML

**Simplest Definition:** YAML is a text format for expressing mappings, lists, and values, often used for configuration.

**How to Explain in an Interview:** I explain YAML as a data format, not a pipeline engine or programming language by itself. Indentation defines structure, mappings name values, and sequences represent ordered items. A tool such as Azure Pipelines or GitHub Actions assigns meaning to those values and may add its own expressions. The readability is useful for review, but whitespace mistakes and implicit scalar types can be surprising. I validate against the consuming tool's schema and quote ambiguous values instead of assuming syntactically valid YAML is operationally correct.

**Real-World Analogy or Example:** YAML is the layout of a form; the receiving department decides what its fields mean and which are required.

**Implementation Details:** This standalone data example requires a YAML parser to consume it; it is not a pipeline schema. The literal block preserves the multiline explanation.

```yaml
service:
  name: orders
  environment: "test"
  enabled: true
  checks:
    - name: build
      command: "dotnet build Study.sln -c Release"
    - name: tests
      command: "dotnet test Study.sln -c Release"
  notes: |
    Build and test only.
    No deployment action is configured.
```

Use spaces, not indentation tabs. Avoid duplicate keys, quote strings such as `"on"` when scalar interpretation matters, and remember that shell quoting and YAML quoting are separate parsing layers.

<a id="terraform"></a>
## Terraform

**Simplest Definition:** Terraform describes desired infrastructure and calculates changes using providers and recorded state.

**How to Explain in an Interview:** I use Terraform when infrastructure should be reviewed and reproduced as configuration across supported providers. Configuration describes resources, providers translate operations, and state associates configuration with existing objects. A plan lets reviewers inspect proposed changes before an apply, but it is not a promise that nothing will change outside Terraform. The tradeoffs are state protection, provider lifecycle management, and coordination between operators. I treat plans as sensitive artifacts, use locking where supported, and avoid concurrent changes or assuming configuration automatically detects every kind of drift.

**Real-World Analogy or Example:** Configuration is a floor plan, state is the inventory linking labels to actual rooms, and the proposed change list is the contractor's estimate.

**Implementation Details:** Example HCL only: not written to an infrastructure file, initialized, planned, or applied. A real project would require Terraform, reviewed provider constraints, Azure authentication, and a protected backend with appropriate locking.

```hcl
terraform {
  required_providers {
    azurerm = {
      source = "hashicorp/azurerm"
    }
  }
}
provider "azurerm" {
  features {}
}
variable "location" {
  type = string
}
resource "azurerm_resource_group" "study" {
  name     = "rg-study-example"
  location = var.location
}
```

Provider versions are intentionally unspecified here, not recommended for a runnable project. State and plan files may contain secrets even when outputs are marked sensitive. Review deletion/replacement effects and never mistake `plan` for deployment approval.

<a id="bicep"></a>
## Bicep

**Simplest Definition:** Bicep is a declarative language for describing Azure resources through Azure Resource Manager.

**How to Explain in an Interview:** I use Bicep for Azure focused infrastructure because its resource syntax, modules, and typed parameters make templates easier to maintain than large handwritten JSON files. It compiles into an ARM template and relies on Azure's resource management system rather than maintaining a separate Terraform style state file. That does not make changes risk free: permissions, existing resource properties, deployment scope, and replacement behavior still matter. The tradeoff is strong Azure integration instead of a common provider abstraction across unrelated cloud platforms.

**Real-World Analogy or Example:** Bicep is a concise building specification translated into the detailed form the Azure planning office understands.

**Implementation Details:** Illustrative subscription-scope Bicep only; not saved, compiled, validated against Azure, or deployed. A real deployment would require a Bicep-capable toolchain, an approved subscription scope, location input, and authorization.

```bicep
targetScope = 'subscription'

@description('Approved region supplied by the operator.')
param location string

@description('Name must follow the organization naming policy.')
param resourceGroupName string = 'rg-study-example'

resource studyGroup 'Microsoft.Resources/resourceGroups@2022-09-01' = {
  name: resourceGroupName
  location: location
  tags: {
    purpose: 'study-example'
  }
}
output groupId string = studyGroup.id
```

The API version is an explicit example, not a newest-version claim. Do not hardcode secrets as parameters or outputs; review scope and proposed changes separately before any authorized deployment.
