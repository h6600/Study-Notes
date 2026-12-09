Notes are prepared by Harshal Dhake

<pre>
<a href="#t11">11. CI/CD AND CLOUD TESTING</a>
│   │
│   ├── <a href="#t11-1">11.1 Version Control</a>
│   │   ├── <a href="#t11-1-1">Git</a>
│   │   ├── <a href="#t11-1-2">GitHub</a>
│   │   ├── <a href="#t11-1-3">Azure Repos</a>
│   │   └── <a href="#t11-1-4">Pull Requests</a>
│   │
│   ├── <a href="#t11-2">11.2 CI/CD</a>
│   │   ├── <a href="#t11-2-1">Azure DevOps Pipelines</a>
│   │   ├── <a href="#t11-2-2">GitHub Actions</a>
│   │   ├── <a href="#t11-2-3">Jenkins</a>
│   │   ├── <a href="#t11-2-4">YAML Pipelines</a>
│   │   ├── <a href="#t11-2-5">Automated Test Execution</a>
│   │   ├── <a href="#t11-2-6">Test Artifacts</a>
│   │   └── <a href="#t11-2-7">Test Reports</a>
│   │
│   ├── <a href="#t11-3">11.3 Cloud Testing</a>
│   │   ├── <a href="#t11-3-1">BrowserStack</a>
│   │   ├── <a href="#t11-3-2">Sauce Labs</a>
│   │   ├── <a href="#t11-3-3">Cross-Browser Testing</a>
│   │   ├── <a href="#t11-3-4">Parallel Testing</a>
│   │   └── <a href="#t11-3-5">Cloud Test Environments</a>
│   │
│   └── <a href="#t11-4">11.4 Docker Integration</a>
│       ├── <a href="#t11-4-1">Docker Fundamentals</a>
│       ├── <a href="#t11-4-2">Cypress Docker Images</a>
│       ├── <a href="#t11-4-3">Selenium Docker Images</a>
│       ├── <a href="#t11-4-4">Docker Compose</a>
│       └── <a href="#t11-4-5">Containerized Test Execution</a>
│
</pre>

> **Scope:** Study configurations, not created or executed workflows. CI examples assume an existing test repository with committed `package.json`/lockfile, compatible Cypress dependencies, a `test:e2e` script running `cypress run`, and a predeployed isolated synthetic application. They do not start an application server or provision Azure resources.
>
> Windows agents use PowerShell and Node 22-compatible project dependencies. `CYPRESS_BASE_URL` points to the approved test app. Configure real secrets through the CI secret store and never expose them to untrusted pull-request code. Use reviewed immutable action/image identities in production, not unreviewed mutable tags.
>
> **Privacy:** Do not send proprietary code, private application data, credentials, screenshots, or network traces to unapproved third-party services. Vendor examples are disabled unless an explicitly approved synthetic-only run is selected. No cloud session, image pull, pipeline, or network call was performed.

<a id="t11"></a>
# 11. CI/CD AND CLOUD TESTING

**Simplest Definition:** CI and cloud testing run repeatable checks in controlled environments and preserve trustworthy results.

**How to Explain in an Interview:** I connect source revision, dependency versions, environment, test data, execution, and reports into one traceable run. Tests must fail the job when required behavior fails, while diagnostic publication should still preserve useful evidence. The trade-off is automation and scale versus identity, environment, cost, and supply-chain responsibility. I separate trusted secret-bearing runs from untrusted changes and distinguish successful test execution from successful deployment. A green report upload or a responding browser service is not proof the business flow passed.

**Real-World Analogy or Example:** A factory inspection line records exactly which batch, tools, conditions, and verdict belong together.

**Implementation Details:** Teaching Cypress configuration uses platform-native result paths:

```javascript
const { defineConfig } = require("cypress");
const path = require("node:path");
const baseUrl = process.env.CYPRESS_BASE_URL;
if (!baseUrl) throw new Error("CYPRESS_BASE_URL is required");

module.exports = defineConfig({
  reporter: "junit",
  reporterOptions: { mochaFile: path.join("results", "junit-[hash].xml") },
  e2e: { baseUrl }
});
```

Use the compatible JUnit reporter supported by the selected Cypress project. Multiple specs need distinct files; a single fixed filename can overwrite earlier results.

```mermaid
flowchart LR
    S[Reviewed source revision] --> D[Locked dependencies]
    D --> E[Ready isolated environment]
    E --> T[Tests and exit status]
    T --> R[Results and safe artifacts]
    R --> G[Release decision]
```

---

<a id="t11-1"></a>
## 11.1 Version Control

**Simplest Definition:** Version control records source and configuration changes with identifiable history.

**How to Explain in an Interview:** I version tests, fixtures without secrets, pipeline definitions, and relevant configuration alongside the application or its explicit compatibility boundary. This makes changes reviewable and ties results to a known revision. The trade-off is coordination and review effort versus untraceable scripts on one machine. Generated artifacts and credentials do not belong in source merely because a test used them. I also distinguish a branch name from an immutable commit and protect changes to pipeline code that can access deployment or test credentials.

**Real-World Analogy or Example:** Controlled blueprints record which edition was used for each inspection.

**Implementation Details:**

```powershell
git --no-pager status --short
if ($LASTEXITCODE -ne 0) { throw 'Git status failed.' }
git --no-pager log -1 --format="%H %s"
if ($LASTEXITCODE -ne 0) { throw 'Revision lookup failed.' }
```

<a id="t11-1-1"></a>
### Git

**Simplest Definition:** Git tracks repository revisions and supports branches, commits, and merges.

**How to Explain in an Interview:** I make focused commits so test intent and the behavior change are easy to review. Branches support isolated work, while commit IDs identify exact content. The trade-off is flexible collaboration versus conflicts and history that becomes hard to understand when unrelated work is mixed. I review changes before staging and never commit secrets, generated browser profiles, or sensitive screenshots. Removing a secret from the latest file does not revoke it or remove it from history.

**Real-World Analogy or Example:** A repair log should say exactly what changed, not combine every unrelated maintenance job.

**Implementation Details:** Read-only review of a named teaching test file:

```powershell
git --no-pager diff -- .\cypress\e2e\delivery.cy.js
if ($LASTEXITCODE -ne 0) { throw 'Diff inspection failed.' }
```

The path is an example in a separate test project, not an existing file in this notes workspace.

<a id="t11-1-2"></a>
### GitHub

**Simplest Definition:** GitHub hosts repositories and collaboration features such as pull requests, checks, and Actions.

**How to Explain in an Interview:** I use repository protections and required checks to make reviewed changes and test evidence part of the merge process. Repository permissions, workflow files, and action dependencies all affect trust. The trade-off is convenient integrated automation versus supply-chain and secret exposure risk. I keep workflow tokens least privileged, do not run untrusted code with elevated credentials, and distinguish storing source from actually configuring effective branch rules. A repository existing on GitHub does not automatically make its delivery process safe.

**Real-World Analogy or Example:** A shared engineering archive still needs permissions and approval rules.

**Implementation Details:** Workflow permission fragment:

```yaml
permissions:
  contents: read
```

Add write permissions only for a specific justified task, not as the default for test jobs.

<a id="t11-1-3"></a>
### Azure Repos

**Simplest Definition:** Azure Repos provides hosted Git repositories with pull requests, permissions, and branch policies.

**How to Explain in an Interview:** I configure policies for reviewers and build validation on the protected branch and ensure bypass permissions are limited. For Azure Repos Git, pull-request validation is commonly configured through branch build policies rather than assuming a YAML pr trigger provides that protection. The trade-off is explicit governance setup versus enforceable feedback before merging. I also protect pipeline templates and identities because a source change can alter what privileged jobs execute. The repository and Azure resource permissions are separate concerns.

**Real-World Analogy or Example:** An approval desk needs an enforced rule, not just a note asking people to seek review.

**Implementation Details:** Policy checklist, not a deployed policy definition:

```json
{
  "branch": "main",
  "require": ["review", "build validation", "resolved discussions"],
  "limit": ["policy bypass", "pipeline-edit rights", "secret access"],
  "azureReposPrValidation": "configure branch build policy"
}
```

<a id="t11-1-4"></a>
### Pull Requests

**Simplest Definition:** A pull request proposes a change with review discussion and validation evidence before integration.

**How to Explain in an Interview:** I explain the behavior change, affected risks, new or updated tests, and any missing evidence. Reviewers should understand why the assertions matter and whether the setup is isolated. The trade-off is review latency versus catching design and reliability defects before they spread. I keep changes focused and avoid presenting a skipped suite as a pass. Untrusted PRs must not automatically receive production or cloud-vendor credentials, even when running their tests would be convenient.

**Real-World Analogy or Example:** A change request carries its rationale and inspection evidence to the approval meeting.

**Implementation Details:**

```text
Behavior changed:
Risk covered:
Focused checks:
Environment and data:
Known limitations:
Secret-bearing jobs intentionally not run on untrusted changes:
```

---

<a id="t11-2"></a>
## 11.2 CI/CD

**Simplest Definition:** CI validates changes repeatedly; delivery/deployment stages promote eligible artifacts through controlled environments.

**How to Explain in an Interview:** I keep dependency restoration, environment readiness, test execution, result publication, and release promotion distinct. I run fast checks early and representative browser tests against a known application build. The trade-off is feedback speed versus realistic coverage and infrastructure cost. Failure status must propagate, zero tests must not be silently accepted, and publishing reports should not hide a failed run. I also distinguish testing a deployed staging app from building or deploying that app; this chapter's jobs assume the target already exists.

**Real-World Analogy or Example:** Manufacturing, inspection, shipping, and approval are linked stages with separate responsibilities.

**Implementation Details:** One command's exit status remains authoritative.

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency restore failed.' }
npm run test:e2e
if ($LASTEXITCODE -ne 0) { throw 'Browser tests failed.' }
```

Use the root's required environment setting and lockfile.

<a id="t11-2-1"></a>
### Azure DevOps Pipelines

**Simplest Definition:** Azure Pipelines runs versioned jobs and tasks on selected build agents.

**How to Explain in an Interview:** I choose an agent image and compatible runtime, restore locked dependencies, run tests, and publish the correct result format even when tests fail. The trade-off is repeatable execution versus agent, identity, and environment configuration. I scope secrets to trusted jobs and use protected environments or service connections where deployments require them. I verify missing reports and failed test counts explicitly rather than assuming an artifact upload made the validation complete.

**Real-World Analogy or Example:** A scheduled inspection station needs the right tools, sample, and failure-reporting rules.

**Implementation Details:** Existing protected test target; configure `TestBaseUrl` as a nonsecret pipeline variable.

```yaml
trigger:
  branches:
    include:
    - main
pool:
  vmImage: windows-latest
steps:
- task: NodeTool@0
  inputs:
    versionSpec: 22.x
- pwsh: |
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'Dependency restore failed.' }
    npm run test:e2e
    if ($LASTEXITCODE -ne 0) { throw 'Browser tests failed.' }
  env:
    CYPRESS_BASE_URL: $(TestBaseUrl)
- task: PublishTestResults@2
  condition: succeededOrFailed()
  inputs:
    testResultsFormat: JUnit
    testResultsFiles: 'results\*.xml'
    failTaskOnFailedTests: true
    failTaskOnMissingResultsFile: true
```

The application must already be deployed and ready. Authenticated tests additionally need approved secret-variable mapping; do not grant it to untrusted PRs.

<a id="t11-2-2"></a>
### GitHub Actions

**Simplest Definition:** GitHub Actions runs repository workflows in response to configured events.

**How to Explain in an Interview:** I define events, permissions, runner, dependency setup, tests, and evidence retention explicitly. The trade-off is convenient repository integration versus trusting action code and workflow changes. I avoid dangerous privileged pull-request patterns and pin reviewed action identities in production. Test exit status remains the gate; artifact upload is supporting evidence. Caches speed restoration but are not the application artifact or a security boundary, and I do not put credentials or browser profiles into shared caches.

**Real-World Analogy or Example:** A revision event schedules an inspection with a defined toolkit and limited authority.

**Implementation Details:** Trusted main-branch run using a configured repository/environment variable:

```yaml
name: browser-tests
on:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  cypress:
    runs-on: windows-latest
    env:
      CYPRESS_BASE_URL: ${{ vars.TEST_BASE_URL }}
    steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-node@v4
      with:
        node-version: 22
        cache: npm
    - name: Run tests
      shell: pwsh
      run: |
        npm ci
        if ($LASTEXITCODE -ne 0) { throw 'Dependency restore failed.' }
        npm run test:e2e
        if ($LASTEXITCODE -ne 0) { throw 'Browser tests failed.' }
    - uses: actions/upload-artifact@v4
      if: always()
      with:
        name: junit-results
        path: results
        if-no-files-found: error
        retention-days: 7
```

Upload-artifact retains files; it does not itself render a JUnit test dashboard. Choose a trusted viewer if needed.

<a id="t11-2-3"></a>
### Jenkins

**Simplest Definition:** Jenkins orchestrates jobs and pipelines on configured agents with plugins and credentials.

**How to Explain in an Interview:** I make agent prerequisites, credentials, workspace isolation, and publisher plugins explicit. A Jenkinsfile can version the workflow, but controller and plugin configuration remain operational dependencies. The trade-off is flexibility versus maintenance and security responsibility. I preserve failing command status and publish reports in a post section. I also avoid concurrent jobs sharing browser sessions or result filenames and ensure that an agent label really provides the required Node, browser, and operating-system capabilities.

**Real-World Analogy or Example:** A configurable workshop can perform many inspections, but someone must maintain its tools and access policy.

**Implementation Details:** Declarative pipeline with a prepared Windows/Node agent and JUnit plugin:

```groovy
pipeline {
  agent { label 'windows-node22' }
  parameters {
    string(name: 'TEST_BASE_URL', description: 'Approved isolated test target')
  }
  environment {
    CYPRESS_BASE_URL = "${params.TEST_BASE_URL}"
  }
  stages {
    stage('Test') {
      steps {
        powershell '''
          npm ci
          if ($LASTEXITCODE -ne 0) { throw 'Dependency restore failed.' }
          npm run test:e2e
          if ($LASTEXITCODE -ne 0) { throw 'Browser tests failed.' }
        '''
      }
    }
  }
  post {
    always {
      junit testResults: 'results\\*.xml', allowEmptyResults: false
    }
  }
}
```

Select an approved target; do not allow untrusted users to direct secret-bearing tests to arbitrary endpoints.

<a id="t11-2-4"></a>
### YAML Pipelines

**Simplest Definition:** YAML pipelines express automation structure as reviewed text.

**How to Explain in an Interview:** I distinguish stages, jobs, steps, dependencies, and conditions and keep the schema specific to the CI product. GitHub Actions YAML and Azure Pipelines YAML are not interchangeable just because both use indentation. The trade-off is versioned reviewability versus subtle configuration errors and excessive templating. I validate through the platform's tooling and protect external resources and approvals separately. A syntactically valid YAML document can still describe the wrong event, omit tests, or run a deployment after failure.

**Real-World Analogy or Example:** Two construction forms can both be printed on paper while requiring different fields and approval rules.

**Implementation Details:** Azure Pipelines stage relationship:

```yaml
stages:
- stage: Validate
  jobs:
  - job: Tests
    steps:
    - pwsh: |
        npm run test:e2e
        if ($LASTEXITCODE -ne 0) { throw 'Tests failed.' }
- stage: Promote
  dependsOn: Validate
  condition: succeeded()
  jobs:
  - job: ApprovalBoundary
    steps:
    - pwsh: Write-Host "Invoke only an approved real promotion process here."
```

The promotion message is an explicit orchestration placeholder, not a deployed release or success fallback.

<a id="t11-2-5"></a>
### Automated Test Execution

**Simplest Definition:** Automated execution runs the intended test selection reproducibly and exposes its actual verdict.

**How to Explain in an Interview:** I specify runner versions, selected tests, environment, data, deadlines, and expected discovery. The trade-off is speed and repeatability versus hidden assumptions from a developer machine. I ensure CI fails on test failure or missing required results and avoid piping away exit codes. A run that discovers zero cases is not evidence the feature passed. I also distinguish retries from first-attempt success and cap concurrency to the browser and backend capacity rather than using every available thread blindly.

**Real-World Analogy or Example:** An inspection schedule is meaningful only if the intended samples were actually inspected.

**Implementation Details:** NUnit/VSTest example for an existing test project:

```powershell
dotnet test .\tests\Ui.Tests\Ui.Tests.csproj --configuration Release --logger "trx;LogFileName=ui.trx"
if ($LASTEXITCODE -ne 0) { throw 'UI test execution failed.' }
```

TRX is deliberately TRX, not JUnit XML; configure the matching publisher and minimum discovery checks.

<a id="t11-2-6"></a>
### Test Artifacts

**Simplest Definition:** Artifacts retain selected outputs such as result files, screenshots, and diagnostics from a run.

**How to Explain in an Interview:** I retain enough safe evidence to reproduce and diagnose failures and apply access and retention limits. Artifacts are not dependency caches, source control, or proof of a passing run. The trade-off is diagnosis value versus storage and privacy risk. Screenshots, traces, and logs can contain tokens, private URLs, or user information, so I use synthetic data and redaction. I also make filenames unique across specs and workers and keep evidence tied to the exact build and test identity.

**Real-World Analogy or Example:** Keep labeled inspection samples and photographs in an access-controlled archive.

**Implementation Details:** Artifact policy example:

```json
{
  "retain": ["JUnit/TRX", "synthetic failure screenshot", "safe correlation metadata"],
  "exclude": ["tokens", "cookies", "browser profiles", "real customer payloads"],
  "retentionDays": 7,
  "identity": ["build", "test", "browser", "worker"]
}
```

<a id="t11-2-7"></a>
### Test Reports

**Simplest Definition:** Reports aggregate actual outcomes so humans and release gates can interpret them.

**How to Explain in an Interview:** I publish the runner's exact format and verify counts, failures, skipped cases, and retries. The trade-off is convenient dashboards versus false confidence if files are missing, overwritten, or parsed with the wrong schema. I keep execution failure and report publication separate and do not let an empty report pass a required suite. A report should expose flaky retries and known gaps and connect failures to safe evidence, not replace the original verdict with an attractive green summary.

**Real-World Analogy or Example:** A summary must include failed and uninspected samples, not only the successful ones.

**Implementation Details:** Azure publisher for the TRX example above:

```yaml
- task: PublishTestResults@2
  condition: succeededOrFailed()
  inputs:
    testResultsFormat: VSTest
    testResultsFiles: '**\ui.trx'
    failTaskOnFailedTests: true
    failTaskOnMissingResultsFile: true
```

Use a unique file per assembly/worker when more than one result stream is produced.

---

<a id="t11-3"></a>
## 11.3 Cloud Testing

**Simplest Definition:** Cloud testing uses approved remote infrastructure or hosted environments to execute defined tests.

**How to Explain in an Interview:** I separate a remote browser provider from the application environment it accesses. I choose supported browser/OS combinations, credentials, concurrency limits, network reachability, and artifact policies. The trade-off is broader coverage without local device maintenance versus cost, external trust, latency, and data exposure. Only approved synthetic targets and data belong in these examples. A remote browser cannot reach my laptop's localhost without an explicitly configured path, and I do not establish tunnels or send private data merely for convenience.

**Real-World Analogy or Example:** Rent an inspection laboratory, but control which samples and records leave the organization.

**Implementation Details:** Shared C# helper for independent optional vendor configuration:

```csharp
static string RequiredEnv(string name) =>
    Environment.GetEnvironmentVariable(name)
    ?? throw new InvalidOperationException($"{name} is required.");
```

Vendor blocks only build capabilities; creating a session and navigating is a separate approved action.

<a id="t11-3-1"></a>
### BrowserStack

**Simplest Definition:** BrowserStack offers remote browser/device testing through supported products and integrations.

**How to Explain in an Interview:** For Selenium I use the provider's current W3C capability format and approved account credentials. I choose a supported environment and identify the synthetic run without embedding secrets in source or URLs. The trade-off is access to managed browsers versus service cost, concurrency quotas, and external evidence storage. I verify the exact product integration rather than assuming Selenium and Cypress use identical setup. Private applications and data require separate organizational authorization; this example does not create a tunnel or upload anything.

**Real-World Analogy or Example:** Reserve a specific instrument in a rented laboratory under an approved test plan.

**Implementation Details:** Selenium 4 C# capability construction only:

```csharp
using OpenQA.Selenium.Chrome;

if (RequiredEnv("APPROVED_SYNTHETIC_CLOUD_RUN") != "true")
    throw new InvalidOperationException("Cloud run is not approved.");
var options = new ChromeOptions();
options.BrowserVersion = RequiredEnv("CLOUD_BROWSER_VERSION");
options.AddAdditionalOption("bstack:options", new Dictionary<string, object>
{
    ["os"] = "Windows",
    ["osVersion"] = "11",
    ["userName"] = RequiredEnv("BROWSERSTACK_USERNAME"),
    ["accessKey"] = RequiredEnv("BROWSERSTACK_ACCESS_KEY"),
    ["sessionName"] = "synthetic-delivery-check"
});
```

Do not serialize these capabilities to logs; they contain credentials.

<a id="t11-3-2"></a>
### Sauce Labs

**Simplest Definition:** Sauce Labs supplies hosted testing infrastructure through product-specific runners and remote-browser integrations.

**How to Explain in an Interview:** I select the appropriate Sauce product, data-center endpoint, supported browser options, and approved credentials. Selenium uses vendor-prefixed W3C capabilities, while other runners can require different tooling. The trade-off is managed coverage versus external trust, latency, account limits, and retained evidence. I keep secrets out of source and reports and use only an approved synthetic target. A capability object is configuration, not proof that a session launched or that the application was reachable.

**Real-World Analogy or Example:** A remote inspection booking needs the right lab, equipment, and permission to send samples.

**Implementation Details:** Independent Selenium capability fragment:

```csharp
using OpenQA.Selenium.Chrome;

if (RequiredEnv("APPROVED_SYNTHETIC_CLOUD_RUN") != "true")
    throw new InvalidOperationException("Cloud run is not approved.");
var options = new ChromeOptions();
options.BrowserVersion = RequiredEnv("CLOUD_BROWSER_VERSION");
options.AddAdditionalOption("sauce:options", new Dictionary<string, object>
{
    ["username"] = RequiredEnv("SAUCE_USERNAME"),
    ["accessKey"] = RequiredEnv("SAUCE_ACCESS_KEY"),
    ["name"] = "synthetic-delivery-check"
});
```

Consult the current provider capability schema and privacy policy before an actual run.

<a id="t11-3-3"></a>
### Cross-Browser Testing

**Simplest Definition:** Cross-browser testing evaluates required behavior on a selected matrix of browser engines and supported environments.

**How to Explain in an Interview:** I choose the matrix from actual users, application risks, and framework support rather than every possible combination. Different rendering engines, input behavior, and platform constraints can expose defects. The trade-off is broader confidence versus execution and maintenance cost. I keep test intent and data consistent while allowing explicit supported configuration differences. Emulating a viewport is not the same as testing a real device, and a framework supporting one browser family does not imply every version or mobile platform is covered.

**Real-World Analogy or Example:** Inspect the product with the tools and conditions customers actually use.

**Implementation Details:** Matrix declaration, not a claim that the browsers were run:

```json
{
  "criticalFlows": ["login", "delivery quote", "order submission"],
  "desktopMatrix": ["approved Chrome", "approved Firefox", "approved Edge"],
  "additionalCoverage": "Safari/real devices through a specifically supported tool",
  "record": ["actual version", "OS", "viewport", "result"]
}
```

<a id="t11-3-4"></a>
### Parallel Testing

**Simplest Definition:** Parallel testing runs independent tests concurrently within controlled capacity.

**How to Explain in an Interview:** I parallelize after isolating browser sessions, accounts, data, files, and environment state. NUnit parallel attributes, Selenium Grid capacity, and Cypress spec distribution are different mechanisms. The trade-off is shorter elapsed time versus resource contention and harder diagnosis. More workers can overload the application or account quota and create false failures. I give each worker unique result paths and ownership IDs and measure throughput instead of assuming doubling concurrency halves the suite duration.

**Real-World Analogy or Example:** Several inspectors work faster only if they do not share one sample and one instrument.

**Implementation Details:** NUnit fixture metadata with per-test-case instances:

```csharp
using NUnit.Framework;

[FixtureLifeCycle(LifeCycle.InstancePerTestCase)]
[Parallelizable(ParallelScope.All)]
public sealed class IndependentBrowserTests
{
    [Test]
    public void Own_run_identity_is_unique_for_this_case()
    {
        string runId = Guid.NewGuid().ToString("N");
        TestContext.Progress.WriteLine($"Synthetic run: {runId}");
        Assert.That(runId, Has.Length.EqualTo(32));
    }
}
```

This illustrates lifecycle configuration only, not a browser or uniqueness-algorithm test suite. Real cases must own their own driver/data and assert business behavior.

<a id="t11-3-5"></a>
### Cloud Test Environments

**Simplest Definition:** A cloud test environment is a deployed, controlled application and dependency configuration used for testing.

**How to Explain in an Interview:** I version the application build and configuration, restrict access, use synthetic data, and define readiness and cleanup. A shared staging environment can still suffer from interfering deployments and concurrent test runs. The trade-off is realistic infrastructure versus cost, isolation, and lifecycle work. I distinguish environment provisioning from browser-provider access and ensure credentials and network routes are deliberate. An environment reporting healthy is only a prerequisite; the tests must still verify the actual business flow and its persisted outcome.

**Real-World Analogy or Example:** A test track needs a known vehicle, track state, safety rules, and booking ownership.

**Implementation Details:**

```json
{
  "applicationBuild": "immutable synthetic build identifier",
  "data": "owned per-run namespace",
  "readiness": "dependency-aware approved endpoint",
  "access": "least privilege and approved network",
  "lifecycle": "expiry, cost owner, cleanup and evidence retention"
}
```

---

<a id="t11-4"></a>
## 11.4 Docker Integration

**Simplest Definition:** Docker packages test tools and dependencies into images that run on compatible container hosts.

**How to Explain in an Interview:** I use containers to control tool versions and reduce machine drift, not to assume every host difference disappears. Browser dependencies, CPU architecture, display/headless support, networking, and resource limits still matter. The trade-off is reproducibility versus image maintenance and startup cost. I keep credentials out of images, pin reviewed versions, and distinguish Windows host paths from Linux container paths. A running container is not necessarily ready, and its localhost is not the host application's localhost.

**Real-World Analogy or Example:** A standardized equipment crate still needs the correct power supply and access to the test site.

**Implementation Details:** Host-side inspection only:

```powershell
docker version
if ($LASTEXITCODE -ne 0) { throw 'Docker engine is unavailable.' }
```

Linux paths inside Dockerfiles and Compose below are container paths, not Windows host filesystem paths.

<a id="t11-4-1"></a>
### Docker Fundamentals

**Simplest Definition:** An image is a packaged template; a container is an executing instance with runtime configuration.

**How to Explain in an Interview:** I distinguish building an image from running it and keep test code, dependencies, and results under explicit ownership. Multi-stage builds or reviewed base images can reduce unnecessary contents, but secrets copied into a layer remain a risk. The trade-off is repeatability versus image supply-chain maintenance. I avoid privileged containers and unnecessary host mounts and plan how results leave the container. Containerization does not make an unsafe test safe or prove the target application and database use the expected versions.

**Real-World Analogy or Example:** A sealed toolkit is reusable, while each inspection still has its own setup and cleanup.

**Implementation Details:** Example ignore rules for a teaching test-image build:

```dockerignore
node_modules
results
.git
.env
*.token
```

Excluding a file from context is preventive; deleting a copied secret in a later image layer is not adequate removal.

<a id="t11-4-2"></a>
### Cypress Docker Images

**Simplest Definition:** Cypress images provide selected operating-system dependencies, runtimes, browsers, and sometimes Cypress itself.

**How to Explain in an Interview:** I choose the official image family and exact reviewed version that matches the project's Node, browser, and Cypress requirements. A browsers image and an included image are not interchangeable assumptions. The trade-off is prebuilt convenience versus image size, architecture support, and patching. I install Linux dependencies inside the image rather than mounting Windows node_modules and expect the application endpoint to be reachable from the container. I record actual browser versions instead of treating a moving tag as a reproducible environment.

**Real-World Analogy or Example:** Choose a toolkit crate with the required instruments, not merely one labeled testing.

**Implementation Details:** Teaching Dockerfile; supply an approved compatible `cypress/browsers` base reference through `CYPRESS_IMAGE`.

```dockerfile
ARG CYPRESS_IMAGE
FROM ${CYPRESS_IMAGE}
WORKDIR /e2e
COPY package.json package-lock.json ./
RUN npm ci
COPY cypress.config.js ./
COPY cypress ./cypress
ENTRYPOINT ["npx", "cypress", "run"]
```

The project lockfile selects Cypress; no image was built or dependency installed here.

<a id="t11-4-3"></a>
### Selenium Docker Images

**Simplest Definition:** Selenium images provide supported Grid or standalone browser-node services.

**How to Explain in an Interview:** I select a reviewed standalone or Grid topology with a browser version compatible with the intended tests. The .NET runner usually connects remotely rather than assuming the browser runs inside its own process. The trade-off is controlled browser infrastructure versus startup, networking, session slots, and shared-memory needs. I wait for Grid readiness and close every session. Exposing a WebDriver endpoint publicly is dangerous, so I bind local examples narrowly and keep production remote services behind approved access controls.

**Real-World Analogy or Example:** A remote instrument server must be ready, reserved, and inaccessible to unauthorized operators.

**Implementation Details:** Requires an explicitly selected official compatible image:

```powershell
if (-not $env:SELENIUM_IMAGE) { throw 'Set an approved SELENIUM_IMAGE reference.' }
docker run --rm --publish 127.0.0.1:4444:4444 --shm-size 2g $env:SELENIUM_IMAGE
if ($LASTEXITCODE -ne 0) { throw 'Selenium container exited unsuccessfully.' }
```

This documented command stays attached to the service; it was not run. A separate runner must verify `/status` readiness before session creation.

<a id="t11-4-4"></a>
### Docker Compose

**Simplest Definition:** Compose describes a set of related containers, networks, and runtime settings.

**How to Explain in an Interview:** I use Compose to declare a reproducible local test topology with explicit image references and environment configuration. Service names provide container-network addressing; host localhost and container localhost are different. The trade-off is convenient orchestration versus resource and readiness management. Basic dependency ordering does not prove a service is ready, so the runner needs a bounded readiness condition. I isolate project names and data and avoid broad volume cleanup that could remove another developer's state.

**Real-World Analogy or Example:** A setup plan names each station and its connections, but staff still verify the equipment is ready.

**Implementation Details:** Minimal topology; the approved runner image contains the test project and readiness logic.

```yaml
services:
  selenium:
    image: ${SELENIUM_IMAGE:?Set an approved Selenium image}
    shm_size: 2gb
  tests:
    image: ${TEST_RUNNER_IMAGE:?Set an approved test-runner image}
    environment:
      SELENIUM_REMOTE_URL: http://selenium:4444
      TEST_BASE_URL: ${TEST_BASE_URL:?Set an approved reachable test target}
    depends_on:
    - selenium
```

`depends_on` here controls start order only. The runner must wait for Grid's actual ready state and the application's readiness.

<a id="t11-4-5"></a>
### Containerized Test Execution

**Simplest Definition:** Containerized execution runs the intended suite in a defined image while preserving exit status and results.

**How to Explain in an Interview:** I treat the container as the runner environment, not the verdict. The suite's exit code must reach CI, result files must survive through a controlled path, and cleanup must be scoped to the run. The trade-off is reproducibility versus managing network reachability, image compatibility, and artifact access. I do not use a container that starts successfully as evidence the tests executed. I also avoid reusing one fixed Compose project across concurrent jobs because it can mix sessions and cleanup ownership.

**Real-World Analogy or Example:** A mobile inspection lab still must inspect the sample and return its actual report.

**Implementation Details:** Run the declared Compose topology under a unique project name. The runner must export reports through its configured CI artifact path.

```powershell
$project = "testing-" + [Guid]::NewGuid().ToString("N")
try {
    docker compose --project-name $project --file .\compose.yaml up --abort-on-container-exit --exit-code-from tests
    if ($LASTEXITCODE -ne 0) { throw 'Containerized tests failed.' }
}
finally {
    docker compose --project-name $project --file .\compose.yaml down
    if ($LASTEXITCODE -ne 0) { Write-Error 'Owned Compose cleanup failed.' }
}
```

Do not add indiscriminate host-wide prune commands. Preserve and report the original test failure even when cleanup also needs attention.

**References:** [Azure Pipelines](https://learn.microsoft.com/azure/devops/pipelines/), [Azure Repos policies](https://learn.microsoft.com/azure/devops/repos/git/branch-policies), [GitHub Actions](https://docs.github.com/actions), [Jenkins Pipeline](https://www.jenkins.io/doc/book/pipeline/), [Cypress CI](https://docs.cypress.io/app/continuous-integration/overview), [Cypress Docker images](https://github.com/cypress-io/cypress-docker-images), [Selenium Docker](https://github.com/SeleniumHQ/docker-selenium), [Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/), [BrowserStack capabilities](https://www.browserstack.com/docs/automate/capabilities), [Sauce Selenium](https://docs.saucelabs.com/web-apps/automated-testing/selenium/).
