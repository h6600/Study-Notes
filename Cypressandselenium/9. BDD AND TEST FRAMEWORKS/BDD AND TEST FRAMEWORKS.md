Notes are prepared by Harshal Dhake

<pre>
<a href="#t9">9. BDD AND TEST FRAMEWORKS</a>
│   │
│   ├── <a href="#t9-1">9.1 Behavior-Driven Development</a>
│   │   ├── <a href="#t9-1-1">What is BDD?</a>
│   │   ├── <a href="#t9-1-2">Gherkin Syntax</a>
│   │   ├── <a href="#t9-1-3">Feature Files</a>
│   │   ├── <a href="#t9-1-4">Given / When / Then</a>
│   │   ├── <a href="#t9-1-5">Scenario Outline</a>
│   │   └── <a href="#t9-1-6">Examples Table</a>
│   │
│   ├── <a href="#t9-2">9.2 BDD Tools</a>
│   │   ├── <a href="#t9-2-1">Reqnroll (.NET)</a>
│   │   ├── <a href="#t9-2-2">Cucumber</a>
│   │   └── <a href="#t9-2-3">Cypress Cucumber Preprocessor</a>
│   │
│   └── <a href="#t9-3">9.3 Reporting</a>
│       ├── <a href="#t9-3-1">Allure Reports</a>
│       ├── <a href="#t9-3-2">NUnit Test Reports</a>
│       ├── <a href="#t9-3-3">JUnit XML Reports</a>
│       ├── <a href="#t9-3-4">Screenshots</a>
│       └── <a href="#t9-3-5">Test Execution Reports</a>
│
</pre>

> **Scope:** Independent BDD/reporting examples, not an installed framework. The teaching rule charges 499 minor units below a basket total of 5000 and zero at/above it; negative totals are invalid. Reqnroll and Cucumber examples test this pure rule. The optional Cypress integration instead calls a declared authorized local API with that contract.
>
> No packages, runner commands, or network calls were executed. Reqnroll examples use compatible Reqnroll.NUnit, generation tooling, NUnit 4, NUnit3TestAdapter, and Microsoft.NET.Test.Sdk. .NET logger commands assume **VSTest**, not a different Microsoft.Testing.Platform CLI. Optional reporter/preprocessor packages must be installed and version-compatible in a real project.

<a id="t9"></a>
# 9. BDD AND TEST FRAMEWORKS

**Simplest Definition:** BDD connects shared business examples to executable checks, while frameworks supply the runner, bindings, fixtures, and reports.

**How to Explain in an Interview:** I use BDD to clarify behavior collaboratively before implementation, not merely to translate every click into Given/When/Then. Business examples become useful living documentation when their language is understandable and their bindings remain maintainable. The trade-off is shared clarity versus another layer of code and tooling. I choose a runner and reporting format deliberately and keep setup, assertions, and failures visible. A polished report does not make weak scenarios or swallowed failures trustworthy.

**Real-World Analogy or Example:** A shared contract describes outcomes, while the inspection equipment records whether those outcomes were achieved.

**Implementation Details:** A behavior-focused feature:

```gherkin
Feature: Delivery pricing
  Scenario: A qualifying basket receives free delivery
    Given a basket total of 5000 minor units
    When delivery is quoted
    Then the delivery fee is 0 minor units
```

```mermaid
flowchart LR
    C[Conversation and examples] --> F[Feature specification]
    F --> B[Bindings]
    B --> A[Application or rule]
    A --> V[Observable assertions]
    V --> R[Runner result and safe evidence]
```

---

<a id="t9-1"></a>
## 9.1 Behavior-Driven Development

**Simplest Definition:** BDD uses concrete examples to build shared understanding of required behavior.

**How to Explain in an Interview:** I discuss examples with product, development, and testing to resolve ambiguity before coding. Automation can preserve the agreed examples, but collaboration is the central practice. The trade-off is useful conversations and readable specifications versus excessive ceremony or low-level scripts disguised as business language. I describe intent and observable outcomes and avoid encoding every CSS selector in the feature. Detailed mechanics belong in bindings or lower-level tests, where they can change without rewriting the business agreement.

**Real-World Analogy or Example:** Agree on what a delivery promise means before writing the warehouse's internal checklist.

**Implementation Details:** A small example map:

```json
{
  "rule": "free delivery from 5000 minor units",
  "examples": ["4999 -> 499 fee", "5000 -> 0 fee"],
  "question": "How are invalid totals rejected?",
  "notBusinessLanguage": "click the third blue button"
}
```

<a id="t9-1-1"></a>
### What is BDD?

**Simplest Definition:** BDD is a collaborative development approach centered on examples of valuable behavior.

**How to Explain in an Interview:** I explain BDD as discovery, formulation, and automation rather than a particular library. We discover rules and questions, formulate clear examples, and automate the ones that provide repeatable value. The trade-off is investment in shared language versus duplicated or overly technical scenarios. A project can use BDD without a browser, and using Gherkin alone does not prove the team is practicing it. I judge success by fewer misunderstandings and useful executable evidence, not the number of feature files.

**Real-World Analogy or Example:** A customer and builder agree on observable acceptance examples before construction.

**Implementation Details:**

```text
Rule: qualifying baskets receive free delivery
Example: 5000 minor units -> fee 0
Counterexample: 4999 minor units -> fee 499
Open question: invalid numeric input -> explicit rejection
```

<a id="t9-1-2"></a>
### Gherkin Syntax

**Simplest Definition:** Gherkin is structured text for expressing features and example scenarios.

**How to Explain in an Interview:** I use Feature, Scenario, Given, When, Then, and optional tables or outlines to express behavior clearly. Keywords organize meaning, but matching step text still needs bindings. The trade-off is readable shared examples versus verbose repetition if every interaction becomes a step. I keep one coherent behavior per scenario and avoid hidden dependencies on prior scenarios. Gherkin is not a general programming language, so complex branching and loops belong elsewhere rather than inside a pseudo-code feature.

**Real-World Analogy or Example:** A standard form gives a conversation structure without replacing the underlying work.

**Implementation Details:**

```gherkin
Feature: Delivery pricing
  Scenario: A smaller basket pays delivery
    Given a basket total of 4999 minor units
    When delivery is quoted
    Then the delivery fee is 499 minor units
```

<a id="t9-1-3"></a>
### Feature Files

**Simplest Definition:** A feature file stores related behavior examples, usually with a `.feature` extension.

**How to Explain in an Interview:** I organize features around a capability or business rule rather than around page classes. The file should help a reader understand intent and expectations without knowing the DOM or implementation. The trade-off is useful living documentation versus files that become stale or duplicate lower-level detail. I keep tags and backgrounds purposeful, avoid global mutable assumptions, and make each scenario independently executable. Tool configuration determines discovery and binding lookup; simply adding the file does not create an automated test.

**Real-World Analogy or Example:** A labeled acceptance chapter groups related promises, not every internal assembly instruction.

**Implementation Details:** Teaching layout:

```text
features\
  delivery-pricing.feature
steps\
  delivery.steps.js
```

This is an illustrative project layout, not new workspace folders.

<a id="t9-1-4"></a>
### Given / When / Then

**Simplest Definition:** Given establishes context, When performs the behavior, and Then checks its observable outcome.

**How to Explain in an Interview:** I keep setup, action, and verification distinct so a scenario explains causality. Given should establish the required state directly, When expresses one meaningful event, and Then asserts the business result. The trade-off is clear intent versus scenarios that become long procedural scripts. I avoid assertions hidden only in setup and do not let one scenario create state for another. Bindings may use APIs or pure objects for setup rather than reproducing every preparatory user click.

**Real-World Analogy or Example:** Start with a known parcel, request a quote, then verify the quoted price.

**Implementation Details:**

```json
{
  "Given": { "totalMinor": 5000 },
  "When": "quote delivery",
  "Then": { "feeMinor": 0 },
  "assertionLocation": "Then binding or explicit domain assertion"
}
```

<a id="t9-1-5"></a>
### Scenario Outline

**Simplest Definition:** A scenario outline runs the same behavior example with several declared rows of data.

**How to Explain in an Interview:** I use outlines when the behavior is genuinely the same and only meaningful inputs and expectations vary. Each row becomes an independently reported scenario instance. The trade-off is less duplication versus large tables that obscure the important rule or produce slow repeated UI work. I choose representative classes and boundaries and move exhaustive combinations to a cheaper level. Placeholders are substituted from Examples; an outline without examples does not provide the intended concrete test cases.

**Real-World Analogy or Example:** One inspection procedure runs against several labeled samples.

**Implementation Details:**

```gherkin
Feature: Delivery pricing
  Scenario Outline: Quote by basket total
    Given a basket total of <total> minor units
    When delivery is quoted
    Then the delivery fee is <fee> minor units
    Examples:
      | total | fee |
      | 4999  | 499 |
      | 5000  | 0   |
      | 5001  | 0   |
```

<a id="t9-1-6"></a>
### Examples Table

**Simplest Definition:** An Examples table supplies concrete values for a scenario outline's placeholders.

**How to Explain in an Interview:** I give columns meaningful names and ensure each row has a clear expected result. The table should communicate a rule, not hide an uncontrolled data generator or a spreadsheet full of unexplained values. The trade-off is compact coverage versus weak diagnostics and redundant execution. I avoid secrets and personal data and keep row identities useful in reports. A data table passed to one step is different from Examples, which creates multiple outline instances.

**Real-World Analogy or Example:** A sample sheet lists the input and pass condition for each repeat of an inspection.

**Implementation Details:** This is the table portion of the outline above, not a standalone feature:

```gherkin
Examples:
  | total | fee |
  | 0     | 499 |
  | 4999  | 499 |
  | 5000  | 0   |
```

Invalid-input behavior deserves its own explicit scenario rather than pretending every row returns a fee.

---

<a id="t9-2"></a>
## 9.2 BDD Tools

**Simplest Definition:** BDD tools parse scenarios, connect steps to code, run examples, and expose results.

**How to Explain in an Interview:** I select tooling around the team's language, runner, execution environment, and reporting needs. Reqnroll integrates with .NET test frameworks, Cucumber has language-specific implementations, and Cypress needs an optional preprocessor to run feature files. The trade-off is shared scenario syntax versus adapter configuration and additional maintenance. I pin compatible versions and understand hooks, parallel state, and undefined-step behavior. A missing binding must be a visible failure or explicit incomplete result, not a quietly passing scenario.

**Real-World Analogy or Example:** Different workshops can use the same inspection form but need compatible instruments.

**Implementation Details:**

```json
{
  "dotnet": "Reqnroll plus selected runner",
  "node": "@cucumber/cucumber",
  "cypress": "@badeball/cypress-cucumber-preprocessor plus bundler",
  "commonRequirement": "bindings and assertions must actually execute"
}
```

<a id="t9-2-1"></a>
### Reqnroll (.NET)

**Simplest Definition:** Reqnroll binds Gherkin scenarios to .NET code and a selected test runner.

**How to Explain in an Interview:** I use binding classes for scenario actions and assertions and rely on scenario-scoped context rather than static mutable state. Reqnroll supports different runners, so setup and reporting must match the chosen one. The trade-off is readable acceptance examples versus maintaining both feature text and bindings. I keep browser ownership in an explicit fixture or injected driver component and use real async signatures when required. Reqnroll is an actively maintained option; I do not assume old SpecFlow package names or unsupported plugins can simply be copied unchanged.

**Real-World Analogy or Example:** A .NET clerk translates agreed acceptance statements into concrete actions and checks.

**Implementation Details:** Independent pure-rule binding class with NUnit constraint assertions:

```csharp
using NUnit.Framework;
using Reqnroll;

[Binding]
public sealed class DeliverySteps
{
    private int totalMinor;
    private int feeMinor;

    [Given("a basket total of {int} minor units")]
    public void GivenTotal(int total)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(total);
        totalMinor = total;
    }

    [When("delivery is quoted")]
    public void Quote() => feeMinor = totalMinor >= 5000 ? 0 : 499;

    [Then("the delivery fee is {int} minor units")]
    public void CheckFee(int expected) =>
        Assert.That(feeMinor, Is.EqualTo(expected));
}
```

The calculation is the teaching SUT, not a replacement for calling a real application's rule in a real acceptance test.

<a id="t9-2-2"></a>
### Cucumber

**Simplest Definition:** Cucumber executes Gherkin examples through language-specific step definitions.

**How to Explain in an Interview:** For Cucumber.js I connect expressions to JavaScript functions and store scenario state in a World instance. Traditional functions receive that scenario context, while arrow functions do not supply their own dynamic this. The trade-off is shared readable behavior versus careful state and async handling. I return promises from asynchronous steps and avoid mixing callback and promise styles. I also distinguish the standalone Node runner from Cypress's command queue; the same Given keyword does not make their execution models identical.

**Real-World Analogy or Example:** Each inspection receives its own clipboard rather than sharing one mutable sheet across workers.

**Implementation Details:** Standalone Cucumber.js module:

```javascript
import { Given, When, Then, World, setWorldConstructor } from "@cucumber/cucumber";
import assert from "node:assert/strict";

class BasketWorld extends World {
  totalMinor = 0;
  feeMinor = 0;
}
setWorldConstructor(BasketWorld);
Given("a basket total of {int} minor units", function (total) {
  if (total < 0) throw new RangeError("Invalid total");
  this.totalMinor = total;
});
When("delivery is quoted", function () {
  this.feeMinor = this.totalMinor >= 5000 ? 0 : 499;
});
Then("the delivery fee is {int} minor units", function (expected) {
  assert.equal(this.feeMinor, expected);
});
```

Run only in a configured Cucumber project; this is not a Cypress spec.

<a id="t9-2-3"></a>
### Cypress Cucumber Preprocessor

**Simplest Definition:** An optional preprocessor lets Cypress discover feature files and bind their steps to Cypress test code.

**How to Explain in an Interview:** I configure the preprocessor and its compatible bundler in setupNodeEvents, return the possibly updated configuration, and choose a feature spec pattern. Step code still follows Cypress's queued execution and retry rules, not standalone Cucumber's native promise model. The trade-off is business-readable features versus extra tooling and another mapping layer. I explicitly register bindings and reset scenario state and do not claim that installing the package alone makes every feature executable or that normal Cypress accepts Gherkin without it.

**Real-World Analogy or Example:** An adapter lets an existing inspection machine read a different form format.

**Implementation Details:** Compatible packages: Cypress, `@badeball/cypress-cucumber-preprocessor`, and `@bahmutov/cypress-esbuild-preprocessor` with its required esbuild dependency. CommonJS configuration:

```javascript
const { defineConfig } = require("cypress");
const createBundler = require("@bahmutov/cypress-esbuild-preprocessor");
const { addCucumberPreprocessorPlugin } =
  require("@badeball/cypress-cucumber-preprocessor");
const { createEsbuildPlugin } =
  require("@badeball/cypress-cucumber-preprocessor/esbuild");

module.exports = defineConfig({
  e2e: {
    baseUrl: "http://127.0.0.1:3000",
    specPattern: "**/*.feature",
    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);
      on("file:preprocessor", createBundler({
        plugins: [createEsbuildPlugin(config)]
      }));
      return config;
    }
  }
});
```

Independent step module; configure its discovery using the preprocessor's documented file layout/settings:

```javascript
import { Before, Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";

let totalMinor = 0;
let feeMinor;
Before(() => { totalMinor = 0; feeMinor = undefined; });
Given("a basket total of {int} minor units", total => { totalMinor = total; });
When("delivery is quoted", () =>
  cy.request("POST", "/api/delivery-quote", { totalMinor }).then(response => {
    expect(response.status).to.eq(200);
    feeMinor = response.body.feeMinor;
  }));
Then("the delivery fee is {int} minor units", expected => {
  expect(feeMinor).to.eq(expected);
});
```

This calls the declared local test API. It does not intercept `cy.request` with a browser network stub.

---

<a id="t9-3"></a>
## 9.3 Reporting

**Simplest Definition:** Reporting records what ran, what passed or failed, and the evidence needed to investigate.

**How to Explain in an Interview:** I keep the runner's failure status authoritative and publish machine-readable results with safe supporting evidence. Reports need test identity, build/environment, duration, and clear skipped or retried outcomes. The trade-off is diagnosis value versus artifact volume, retention cost, and privacy. A report-generation failure should not erase a test failure, and a successful upload must not make a failed suite look green. I also distinguish result formats from the CI viewer that displays them.

**Real-World Analogy or Example:** An inspection report preserves the verdict and sample identity, not only attractive photographs.

**Implementation Details:** Example report contract, not fabricated evidence from an executed run:

```json
{
  "build": "synthetic-build-42",
  "environment": "isolated-staging",
  "passed": 9,
  "failed": 1,
  "skipped": 0,
  "outcome": "failed"
}
```

<a id="t9-3-1"></a>
### Allure Reports

**Simplest Definition:** Allure renders results and attachments produced by compatible test adapters into a navigable report.

**How to Explain in an Interview:** I configure an adapter for the actual runner and retain the generated result files before rendering the report. Allure is not the test runner itself and cannot infer missing assertions. The trade-off is richer steps, history, and attachments versus extra integration and artifact maintenance. I use version-compatible adapters, unique result paths, and safe redacted evidence. I also preserve the original runner exit status because rendering a report successfully does not mean the underlying tests passed.

**Real-World Analogy or Example:** A publishing tool formats inspection records; it does not perform the inspection.

**Implementation Details:** Requires a configured adapter and Allure CLI; use a fresh output directory.

```powershell
allure generate .\allure-results --output .\allure-report
if ($LASTEXITCODE -ne 0) { throw 'Allure report generation failed.' }
```

Do not upload secret-bearing screenshots, tokens, or proprietary artifacts to an external reporting service without authorization.

<a id="t9-3-2"></a>
### NUnit Test Reports

**Simplest Definition:** NUnit results describe executed .NET test cases and their outcomes in a format understood by compatible tooling.

**How to Explain in an Interview:** I distinguish NUnit assertions and execution from the logger that emits a particular result file. Dotnet test's TRX logger produces TRX, not NUnit XML. If CI needs NUnit XML I add a compatible logger or use an appropriate runner and publish the exact format. The trade-off is interoperability versus adapter and version configuration. I keep failure and skipped details and verify that the CI task parses actual test cases rather than merely uploading an XML file as an opaque artifact.

**Real-World Analogy or Example:** A form's language must match the archive system reading it.

**Implementation Details:** VSTest example requiring the optional `NUnitXml.TestLogger` package:

```powershell
dotnet test --logger "nunit;LogFilePath=TestResults\nunit.xml"
if ($LASTEXITCODE -ne 0) { throw 'NUnit test execution failed.' }
```

Use unique result names for multiple assemblies/workers so they do not overwrite each other.

<a id="t9-3-3"></a>
### JUnit XML Reports

**Simplest Definition:** JUnit XML is a widely consumed machine-readable test-result interchange format.

**How to Explain in an Interview:** I choose JUnit XML when the CI viewer supports it, regardless of whether the tests themselves use Java. Many runners emit it through a reporter or logger. The trade-off is broad compatibility versus format variations and incomplete metadata if the reporter is misconfigured. I verify test counts, failures, skipped cases, and unique filenames and retain the runner's original status. A file named junit.xml is not proof that its contents follow the expected format or include every worker's results.

**Real-World Analogy or Example:** Different inspection teams can submit a common standardized summary form.

**Implementation Details:** VSTest command requiring compatible `JunitXml.TestLogger`, not a built-in claim:

```powershell
dotnet test --logger "junit;LogFilePath=TestResults\junit.xml"
if ($LASTEXITCODE -ne 0) { throw 'Test execution failed.' }
```

Cypress uses its own compatible reporter configuration; do not copy .NET logger arguments into a Cypress command.

<a id="t9-3-4"></a>
### Screenshots

**Simplest Definition:** Screenshots capture a visual state that can support diagnosis or visual comparison.

**How to Explain in an Interview:** I attach screenshots at meaningful points or failures and identify the browser, viewport, build, and test. They are evidence, not an assertion that the behavior is correct. The trade-off is fast visual diagnosis versus storage, sensitive content, and potentially misleading timing. I avoid capturing real user data and do not let a screenshot failure replace the original test exception. Visual regression additionally needs a controlled baseline and comparison policy, which ordinary screenshot capture alone does not provide.

**Real-World Analogy or Example:** A photograph documents the inspected scene but does not measure whether the mechanism works.

**Implementation Details:** Independent Cypress example against the synthetic cart:

```javascript
it("captures the known cart state for diagnosis", () => {
  cy.visit("http://127.0.0.1:3000/cart");
  cy.get('[data-cy="basket-total-minor"]').should("be.visible");
  cy.screenshot("synthetic-cart-initial");
});
```

Configure failure screenshots separately and review what the page contains before publishing artifacts.

<a id="t9-3-5"></a>
### Test Execution Reports

**Simplest Definition:** An execution report connects test outcomes to the build, environment, data, and relevant evidence.

**How to Explain in an Interview:** I report pass, fail, skip, retry, and incomplete outcomes separately and link important failures to actionable evidence. I include enough context to reproduce without leaking credentials or personal data. The trade-off is concise release information versus detail needed for diagnosis. I do not count a retried flaky test as simply healthy or treat zero discovered tests as success. The report supports a release decision alongside risk and coverage, not as a substitute for those judgments.

**Real-World Analogy or Example:** An inspection certificate states what was inspected, under which conditions, and which defects remain.

**Implementation Details:**

```json
{
  "expectedMinimumTests": 3,
  "discoveredTests": 3,
  "failedTests": ["delivery boundary"],
  "retriedTests": [],
  "decision": "do not promote until failure is understood",
  "evidencePolicy": "synthetic, access-controlled, retention-limited"
}
```

**References:** [Reqnroll](https://docs.reqnroll.net/latest/), [Gherkin reference](https://cucumber.io/docs/gherkin/reference/), [Cucumber.js](https://github.com/cucumber/cucumber-js), [Cypress Cucumber preprocessor](https://github.com/badeball/cypress-cucumber-preprocessor), [Cypress reporters](https://docs.cypress.io/app/tooling/reporters), [Allure](https://allurereport.org/docs/), [dotnet test](https://learn.microsoft.com/dotnet/core/tools/dotnet-test).
