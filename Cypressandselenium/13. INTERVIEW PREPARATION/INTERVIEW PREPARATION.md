Notes are prepared by Harshal Dhake

<pre>
<a href="#t13">13. INTERVIEW PREPARATION</a>
│   │
│   ├── <a href="#t13-1">13.1 Basic Questions</a>
│   │   ├── <a href="#t13-1-1">Manual vs Automation</a>
│   │   ├── <a href="#t13-1-2">Cypress vs Selenium</a>
│   │   ├── <a href="#t13-1-3">What is WebDriver?</a>
│   │   ├── <a href="#t13-1-4">What are Locators?</a>
│   │   └── <a href="#t13-1-5">What are Assertions?</a>
│   │
│   ├── <a href="#t13-2">13.2 Intermediate Questions</a>
│   │   ├── <a href="#t13-2-1">Implicit vs Explicit Wait</a>
│   │   ├── <a href="#t13-2-2">CSS vs XPath</a>
│   │   ├── <a href="#t13-2-3">Page Object Model</a>
│   │   ├── <a href="#t13-2-4">Fixtures</a>
│   │   ├── <a href="#t13-2-5">Custom Commands</a>
│   │   └── <a href="#t13-2-6">API Mocking</a>
│   │
│   └── <a href="#t13-3">13.3 Advanced Questions</a>
│       ├── <a href="#t13-3-1">Cypress Architecture</a>
│       ├── <a href="#t13-3-2">Selenium Grid</a>
│       ├── <a href="#t13-3-3">Parallel Execution</a>
│       ├── <a href="#t13-3-4">Framework Design</a>
│       ├── <a href="#t13-3-5">CI/CD Integration</a>
│       ├── <a href="#t13-3-6">Flaky Test Debugging</a>
│       └── <a href="#t13-3-7">Test Automation Strategy</a>
│
</pre>

> **Scope:** Natural spoken-answer examples, not claims about work performed. Code snippets are independent. Cypress uses the synthetic local delivery app and `data-cy` hooks from [section 1](../1.%20SOFTWARE%20TESTING%20FUNDAMENTALS/SOFTWARE%20TESTING%20FUNDAMENTALS.md); the error hook is `quote-error`. No browser, test, grid, or pipeline was started.
>
> Selenium fragments use Selenium 4, Selenium.Support, NUnit 4, and modern .NET. A fresh driver is owned by each test. Optional plugins/custom commands are explicitly declared rather than assumed built-ins. Configure any credentials through approved secret storage, never fixtures or source.

<a id="t13"></a>
# 13. INTERVIEW PREPARATION

**Simplest Definition:** Interview preparation connects a clear concept, a practical implementation, and an honest trade-off.

**How to Explain in an Interview:** I start with what the feature does, explain when I would use it, and give an example that demonstrates its real semantics. Then I mention a limitation or failure case and how I would verify the outcome. The trade-off is being concise without becoming misleading. I distinguish Cypress command retryability from test reruns, WebDriver from a test runner, and mocked UI evidence from real integration. I describe only experience and results I can actually support.

**Real-World Analogy or Example:** A good mechanic explains the fault, the instrument, and the limits of the diagnosis.

**Implementation Details:** A shared Selenium exercise shell; insert one relevant fragment inside the try block.

```csharp
using NUnit.Framework;
using OpenQA.Selenium;
using OpenQA.Selenium.Chrome;
using OpenQA.Selenium.Support.UI;

IWebDriver driver = new ChromeDriver();
try
{
    driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
    driver.Navigate().GoToUrl("http://127.0.0.1:3000/cart");
    var wait = new WebDriverWait(driver, TimeSpan.FromSeconds(10));
    // Insert one Selenium exercise here.
}
finally
{
    driver.Quit();
}
```

Chrome and compatible driver resolution must be available. The shell alone is not a passing test.

```mermaid
flowchart LR
    Q[Question] --> C[Core concept]
    C --> U[Use case]
    U --> E[Concrete example]
    E --> T[Trade-off]
    T --> V[Verification]
```

---

<a id="t13-1"></a>
## 13.1 Basic Questions

**Simplest Definition:** Basic questions check whether core terms lead to the right implementation decisions.

**How to Explain in an Interview:** I explain the distinction that matters in practice rather than reciting a slogan. A locator finds an element, an assertion evaluates behavior, a driver controls a browser, and a runner manages test execution and results. The trade-off is simplifying language without merging responsibilities that fail differently. I use a small example and say what it does not prove, because an element being present is weaker evidence than a completed authorized business action.

**Real-World Analogy or Example:** Knowing the difference between an address, an instrument, and a verdict prevents misleading inspections.

**Implementation Details:**

```javascript
cy.visit("http://127.0.0.1:3000/cart");
cy.get('[data-cy="basket-total-minor"]').clear().type("5000");
cy.get('[data-cy="quote-delivery"]').click();
cy.get('[data-cy="delivery-fee-minor"]').should("have.text", "0");
```

The final assertion, not the clicks alone, evaluates the stated behavior.

<a id="t13-1-1"></a>
### Manual vs Automation

**Simplest Definition:** Manual work applies human exploration and judgment; automation repeats programmed actions and checks.

**How to Explain in an Interview:** I automate valuable repeatable checks with clear expectations and use manual exploration for uncertainty, usability, and unanticipated behavior. The trade-off is execution speed versus setup and maintenance cost. Automation does not replace thinking, and manual testing is not limited to repeatedly following a script. I choose from risk and frequency and keep learning from failures. A useful strategy combines both and avoids spending weeks automating a low-value observation that rarely changes or needs subjective judgment.

**Real-World Analogy or Example:** A machine repeatedly measures dimensions while an expert explores unusual damage.

**Implementation Details:**

```json
{
  "automate": "free-delivery boundary and invalid-input regression",
  "exploreManually": "whether charge explanations are understandable",
  "combine": "automated accessibility rules plus human keyboard review"
}
```

<a id="t13-1-2"></a>
### Cypress vs Selenium

**Simplest Definition:** Cypress is a JS/TS testing platform with a queued browser-testing model; Selenium provides browser automation through WebDriver and related tooling.

**How to Explain in an Interview:** I choose based on language, browser requirements, application boundaries, team skills, and the evidence needed. Cypress integrates runner behavior, retryable queries, network control, and development feedback. Selenium supports multiple languages and remote browser infrastructure but needs a runner, assertions, waits, and reporting assembled deliberately. The trade-off is integrated conventions versus flexibility and operational setup. Neither is universally better, and neither replaces lower-level tests. I verify current browser and feature support rather than repeating outdated blanket limitations.

**Real-World Analogy or Example:** Choose an integrated inspection station or a configurable instrument system according to the job.

**Implementation Details:**

```json
{
  "chooseFrom": ["language", "browser matrix", "integration needs", "team ownership"],
  "avoid": "selecting only from tool popularity"
}
```

| Area | Cypress | Selenium |
|---|---|---|
| Test language | JavaScript/TypeScript | Multiple bindings including C# |
| Execution | Queued commands and retryable observations | Browser automation commands plus chosen runner |
| Remote scale | Supported Cypress/CI distribution model | Grid or approved remote browser service |
| Browser scope | Verify selected release/platform | Verify browser/driver/platform combination |

<a id="t13-1-3"></a>
### What is WebDriver?

**Simplest Definition:** WebDriver is a browser-automation interface and standard used to control supported browsers.

**How to Explain in an Interview:** Selenium language bindings issue commands to a browser driver or remote endpoint using the supported protocol. WebDriver finds elements, navigates, and performs interactions, but it is not itself NUnit or an assertion library. The trade-off is browser-level flexibility versus explicitly managing synchronization, sessions, and environment compatibility. Standard .NET WebDriver commands are synchronous, and a completed click does not prove the application's later async work finished. I wait for the relevant result and always close owned sessions.

**Real-World Analogy or Example:** A remote control operates the instrument; it does not decide the inspection verdict.

**Implementation Details:** Inside the root shell:

```csharp
IWebElement button = wait.Until(d =>
{
    var matches = d.FindElements(By.CssSelector("[data-cy='quote-delivery']"));
    return matches.Count == 1 && matches[0].Displayed && matches[0].Enabled
        ? matches[0] : null;
});
```

This waits for a control; it does not yet submit or verify a quote.

<a id="t13-1-4"></a>
### What are Locators?

**Simplest Definition:** Locators describe how automation identifies intended elements in a document context.

**How to Explain in an Interview:** I use stable unique semantics or test hooks and check the actual match and context. Long absolute paths, generated classes, and arbitrary first matches create fragile or misleading tests. The trade-off is maintaining a small explicit test contract versus coupling to layout or incidental text. Frames and shadow roots require supported context handling; a selector alone does not cross every boundary. I also distinguish finding an element from proving it is visible, enabled, and ready for the intended action.

**Real-World Analogy or Example:** An address identifies the room, but does not prove the door is open.

**Implementation Details:**

```csharp
By quote = By.CssSelector("[data-cy='quote-delivery']");
Assert.That(driver.FindElements(quote), Has.Count.EqualTo(1));
```

Use the common shell and explicit waits when the element is rendered asynchronously.

<a id="t13-1-5"></a>
### What are Assertions?

**Simplest Definition:** Assertions turn an observation into a pass/fail decision against a required expectation.

**How to Explain in an Interview:** I assert the business outcome precisely enough to catch the intended defect. A visible button or a successful HTTP status can be useful but may be insufficient if the requirement concerns an amount or persisted state. The trade-off is precision versus brittle checks of incidental presentation. I do not write assertions that accept several conflicting outcomes or catch their failures and continue. In retrying frameworks I keep assertion callbacks pure and let the framework manage observation retries.

**Real-World Analogy or Example:** A measurement becomes an inspection verdict only after comparison with the requirement.

**Implementation Details:**

```javascript
cy.request("POST", "http://127.0.0.1:3000/api/delivery-quote", {
  totalMinor: 5000
}).then(response => {
  expect(response.status).to.eq(200);
  expect(response.body).to.deep.eq({ feeMinor: 0 });
});
```

---

<a id="t13-2"></a>
## 13.2 Intermediate Questions

**Simplest Definition:** Intermediate questions examine synchronization, reuse, state, and controlled dependencies.

**How to Explain in an Interview:** I explain not only the API syntax but also ownership and timing. A page object should query current elements, a fixture should establish independent state, and a wait should observe a relevant condition. The trade-off is convenience versus hidden coupling. Custom commands and mocks need explicit contracts and setup rather than magical assumptions. I give an example that respects the framework's execution model and state clearly which real integration is not covered when I replace a dependency.

**Real-World Analogy or Example:** Reusable inspection equipment helps only when calibration and sample ownership remain clear.

**Implementation Details:**

```json
{
  "wait": "relevant condition with deadline",
  "reuse": "small intent component",
  "state": "fresh owned fixture",
  "mock": "declared replacement with contract checks"
}
```

<a id="t13-2-1"></a>
### Implicit vs Explicit Wait

**Simplest Definition:** An implicit wait affects element-search polling; an explicit wait polls a specific condition.

**How to Explain in an Interview:** I prefer explicit waits for the state needed by the next action or assertion and leave implicit wait at zero when using them. Mixing the two can make timeouts unpredictable because each condition evaluation may itself block. The trade-off is writing useful conditions versus relying on a global search delay that does not cover every state. I keep conditions side-effect free, query fresh nodes, and ignore only expected transient exceptions. I never use an unbounded loop or sleep as the default synchronization strategy.

**Real-World Analogy or Example:** Wait for the correct ready signal rather than making every question wait an arbitrary interval.

**Implementation Details:**

```csharp
driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
wait.IgnoreExceptionTypes(typeof(StaleElementReferenceException));
bool quoted = wait.Until(d =>
    d.FindElements(By.CssSelector("[data-cy='delivery-fee-minor']"))
        .Any(element => element.Displayed && element.Text == "0"));
Assert.That(quoted, Is.True);
```

The test must first request the qualifying quote.

<a id="t13-2-2"></a>
### CSS vs XPath

**Simplest Definition:** CSS and XPath are different selector languages for locating elements and relationships.

**How to Explain in an Interview:** I use the simplest stable expression that represents intent. CSS is concise for attributes and descendant relationships; XPath can express useful text and structural relationships. The trade-off is readability and stability rather than a universal speed claim. Both can be fragile when tied to incidental wrappers or positions. Selenium supports both directly, while Cypress has native CSS-style querying and needs an explicitly configured optional approach for XPath commands. I do not assume cy.xpath is a built-in API.

**Real-World Analogy or Example:** Two address-description systems can identify the same door with different strengths.

**Implementation Details:**

```csharp
By css = By.CssSelector("[data-cy='quote-delivery']");
By xpath = By.XPath("//button[@data-cy='quote-delivery']");
Assert.That(driver.FindElements(css), Has.Count.EqualTo(1));
Assert.That(driver.FindElements(xpath), Has.Count.EqualTo(1));
```

The exact element context and readiness still matter.

<a id="t13-2-3"></a>
### Page Object Model

**Simplest Definition:** A page object exposes meaningful page interactions while keeping locator mechanics in one place.

**How to Explain in an Interview:** I use page or component objects to reduce repeated UI mechanics and keep tests focused on behavior. I store locators and query fresh elements rather than caching nodes that can go stale. The trade-off is reuse versus indirection and overly large page classes. The object should not secretly create a new browser, navigate unexpectedly, or swallow failures. Business assertions generally remain visible in the test, while the component can provide useful readiness and result-observation methods.

**Real-World Analogy or Example:** A control panel labels useful operations without hiding who owns the machine.

**Implementation Details:** Separate Selenium class using the root imports:

```csharp
public sealed class DeliveryPage(IWebDriver driver)
{
    public void Quote(int totalMinor)
    {
        var input = driver.FindElement(By.CssSelector("[data-cy='basket-total-minor']"));
        input.Clear();
        input.SendKeys(totalMinor.ToString(
            System.Globalization.CultureInfo.InvariantCulture));
        driver.FindElement(By.CssSelector("[data-cy='quote-delivery']")).Click();
    }

    public string WaitForFee(string expected)
    {
        var wait = new WebDriverWait(driver, TimeSpan.FromSeconds(10));
        wait.IgnoreExceptionTypes(typeof(StaleElementReferenceException));
        return wait.Until(d =>
        {
            var matches = d.FindElements(
                By.CssSelector("[data-cy='delivery-fee-minor']"));
            return matches.Count == 1 && matches[0].Text == expected
                ? matches[0].Text : null;
        });
    }
}
```

Ensure the form is ready before `Quote`; the class uses an injected owned driver and does not dispose it.

<a id="t13-2-4"></a>
### Fixtures

**Simplest Definition:** Fixtures provide controlled data or lifecycle setup, depending on the framework's terminology.

**How to Explain in an Interview:** In Cypress a fixture commonly means a loaded data file; in NUnit a fixture can mean a test class and its setup lifecycle. Neither automatically resets every backend dependency. The trade-off is reusable setup versus hidden shared state. I keep immutable templates separate from mutable test instances and generate owned IDs. I also validate that fixture data still matches the provider contract and avoid storing secrets or real personal data in files committed with the tests.

**Real-World Analogy or Example:** A sample template differs from the procedure that prepares and cleans each actual sample.

**Implementation Details:** Teaching JSON fixture content:

```json
[
  { "totalMinor": 4999, "expectedFeeMinor": 499 },
  { "totalMinor": 5000, "expectedFeeMinor": 0 }
]
```

```javascript
cy.fixture("delivery-cases.json").then(rows => {
  expect(rows).to.have.length(2);
  expect(rows[1]).to.deep.eq({ totalMinor: 5000, expectedFeeMinor: 0 });
});
```

This illustrates loading a declared file, not validating the application's rule; apply the rows to real behavior in the actual tests.

<a id="t13-2-5"></a>
### Custom Commands

**Simplest Definition:** Cypress custom commands add shared domain or querying behavior to the command chain.

**How to Explain in an Interview:** I add a command when chainable reuse improves a meaningful repeated action or query. Plain functions may be simpler for ordinary data transformations. The trade-off is convenience versus global API surface and hidden behavior. I preserve Cypress chaining and return the relevant chainable rather than a future value. TypeScript declarations must match implementation. I also avoid generic commands that accept arbitrary scripts, credentials, or selectors without clear intent and do not treat custom commands as automatically retryable business actions.

**Real-World Analogy or Example:** Add a labeled button for a useful repeated operation, not a mystery switch that can do anything.

**Implementation Details:** TypeScript support module, imported by the configured support file:

```typescript
declare global {
  namespace Cypress {
    interface Chainable {
      byCy(value: string): Chainable<JQuery<HTMLElement>>;
    }
  }
}
Cypress.Commands.add("byCy", (value: string) => {
  if (!/^[a-z0-9-]+$/.test(value)) throw new Error("Invalid test-hook name");
  return cy.get(`[data-cy="${value}"]`);
});
export {};
```

Usage: `cy.byCy("quote-delivery")`; this is explicitly defined here, not a built-in command.

<a id="t13-2-6"></a>
### API Mocking

**Simplest Definition:** API mocking supplies controlled responses so a consumer's behavior can be tested deterministically.

**How to Explain in an Interview:** I use browser network stubs for frontend success, error, and delay states and register them before the request can occur. The trade-off is control and speed versus not proving the real backend or contract. I assert both the intended request and the visible response handling and keep some real integration checks. Cypress intercept applies to browser traffic, not cy.request or arbitrary server-side HttpClient calls. A stubbed browser test should be labeled as such rather than presented as full-stack evidence.

**Real-World Analogy or Example:** A simulator creates a service outage condition without proving the real service's failure behavior.

**Implementation Details:**

```javascript
cy.intercept("POST", "**/api/delivery-quote", {
  statusCode: 503,
  body: { code: "quote_unavailable" }
}).as("quote");
cy.visit("http://127.0.0.1:3000/cart");
cy.get('[data-cy="basket-total-minor"]').clear().type("5000");
cy.get('[data-cy="quote-delivery"]').click();
cy.wait("@quote").its("response.statusCode").should("eq", 503);
cy.get('[data-cy="quote-error"]').should("be.visible");
```

---

<a id="t13-3"></a>
## 13.3 Advanced Questions

**Simplest Definition:** Advanced questions connect tool architecture with scale, reliability, delivery, and business risk.

**How to Explain in an Interview:** I explain what can fail and how the design makes that failure visible. I discuss session and data ownership, bounded concurrency, trusted CI execution, observable waits, and useful diagnostics. The trade-off is broader coverage and speed versus operational cost and complexity. I do not propose more workers or retries before identifying bottlenecks and interference. A strong answer includes a measurable objective and a verification plan, not just a list of libraries or an elaborate folder structure.

**Real-World Analogy or Example:** An experienced inspection lead plans capacity, calibration, evidence, and incident handling together.

**Implementation Details:**

```json
{
  "objective": "trustworthy critical-flow feedback",
  "measure": ["first-attempt reliability", "duration", "coverage", "diagnosis time"],
  "verify": ["isolated data", "bounded workers", "correct failure propagation"]
}
```

<a id="t13-3-1"></a>
### Cypress Architecture

**Simplest Definition:** Cypress coordinates browser-side test execution with supporting Node-side capabilities and a managed command queue.

**How to Explain in an Interview:** I distinguish synchronous test-code evaluation from queued Cypress commands and from Node tasks. Queries and assertions retry according to Cypress rules, while then callbacks and arbitrary side effects have different semantics. The trade-off is integrated observability and control versus boundaries around origins, browser contexts, and Node-only operations. I do not await cy commands as normal promises or put side-effecting commands in a retried should callback. Privileged Node tasks should expose narrow approved operations, not arbitrary shell execution.

**Real-World Analogy or Example:** A dispatcher queues browser work and delegates specific back-office tasks through a controlled interface.

**Implementation Details:** Node event-registration fragment for a harmless owned-ID task:

```javascript
const { randomUUID } = require("node:crypto");
function setupNodeEvents(on, config) {
  on("task", {
    newRunId() { return randomUUID(); }
  });
  return config;
}
```

Configure this function in `e2e.setupNodeEvents`. `cy.task("newRunId")` yields through the queue; it does not synchronously return a string to surrounding code.

<a id="t13-3-2"></a>
### Selenium Grid

**Simplest Definition:** Selenium Grid routes remote WebDriver sessions to suitable available browser nodes.

**How to Explain in an Interview:** I use Grid when remote browser capacity and environment selection justify managing that infrastructure. It provides session routing and slots, not the test runner's assertion or data-isolation policy. The trade-off is centralized browser coverage versus readiness, networking, versioning, and quota management. I keep a session per test, close it reliably, and cap CI concurrency to available slots and application capacity. A ready Grid is only infrastructure evidence; the actual test must still navigate and verify behavior.

**Real-World Analogy or Example:** A reservation desk assigns inspectors to available instruments.

**Implementation Details:** Alternative driver ownership shell, not a second driver inside the root shell:

```csharp
using OpenQA.Selenium.Remote;

var options = new ChromeOptions();
IWebDriver remote = new RemoteWebDriver(
    new Uri("http://127.0.0.1:4444"), options.ToCapabilities(),
    TimeSpan.FromSeconds(30));
try
{
    remote.Navigate().GoToUrl("http://host.docker.internal:3000/cart");
    Assert.That(remote.FindElements(
        By.CssSelector("[data-cy='basket-total-minor']")), Has.Count.EqualTo(1));
}
finally
{
    remote.Quit();
}
```

Assumes an already ready local Grid whose browser runs in Docker Desktop on Windows and can resolve `host.docker.internal`. Other topologies need their own reachable target and explicit readiness wait.

<a id="t13-3-3"></a>
### Parallel Execution

**Simplest Definition:** Parallel execution reduces elapsed time by running independent checks concurrently.

**How to Explain in an Interview:** I isolate browser sessions, accounts, run data, downloads, and reports before adding workers. I distinguish CI sharding, runner parallelism, and remote browser slots because their settings can multiply unexpectedly. The trade-off is speed versus contention and cost. I test realistic capacity and preserve unique result identities. A fixed shared account or one global driver can make a suite pass serially and fail in parallel, and more workers can overload the application rather than improve feedback.

**Real-World Analogy or Example:** Parallel inspectors need independent samples and enough instruments.

**Implementation Details:**

```json
{
  "runnerWorkers": 2,
  "remoteSlots": 2,
  "sessionsPerTest": 1,
  "ownership": ["test data", "browser", "downloads", "report filename"],
  "scaleOnlyAfter": "representative reliability and capacity measurements"
}
```

<a id="t13-3-4"></a>
### Framework Design

**Simplest Definition:** Framework design provides small shared conventions and components that make tests clearer and safer.

**How to Explain in an Interview:** I start from a working vertical slice and extract repeated intent into components, fixtures, and validated configuration. The trade-off is reuse versus indirection and maintenance. I avoid global state, deep base-class hierarchies, and wrappers that swallow failures or hide every browser command. Tests should still read like the behavior being checked. I evaluate the design through onboarding, diagnosis time, change impact, and parallel reliability rather than the number of patterns or directories it contains.

**Real-World Analogy or Example:** A useful workshop standardizes tools without forcing every job through one complicated machine.

**Implementation Details:**

```text
Behavior spec -> small page/component -> supported driver/commands
             -> owned setup API/data builder
             -> explicit result and safe diagnostics
```

Secrets and CI deployment policy do not belong inside page objects.

<a id="t13-3-5"></a>
### CI/CD Integration

**Simplest Definition:** CI integration runs the intended checks against a known build and preserves their real outcomes and evidence.

**How to Explain in an Interview:** I restore locked dependencies, validate target configuration, wait for the actual environment, execute selected tests, and publish matching results without hiding exit codes. The trade-off is faster delivery feedback versus environment and credential management. I protect secret-bearing jobs from untrusted changes and keep reports unique across workers. A successful artifact upload is not a passed suite, and zero discovered tests must not satisfy a required gate. Deployment and test execution are related but separate responsibilities.

**Real-World Analogy or Example:** Each production batch receives a traceable inspection, not just a successfully uploaded photograph.

**Implementation Details:** Windows CI execution fragment:

```powershell
if (-not $env:CYPRESS_BASE_URL) { throw 'CYPRESS_BASE_URL is required.' }
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency restore failed.' }
npm run test:e2e
if ($LASTEXITCODE -ne 0) { throw 'Browser tests failed.' }
```

Use the complete pipeline/reporting prerequisites in [section 11](../11.%20CI%20-%20CD%20AND%20CLOUD%20TESTING/CI%20-%20CD%20AND%20CLOUD%20TESTING.md).

<a id="t13-3-6"></a>
### Flaky Test Debugging

**Simplest Definition:** Flaky-test debugging identifies why an unstable verdict occurs instead of merely rerunning until it passes.

**How to Explain in an Interview:** I preserve first-attempt evidence and compare build, data, order, timing, browser, and environment. I minimize the reproduction and test hypotheses about shared state, synchronization, selectors, infrastructure, and genuine product races. The trade-off is investigation time versus continuing noise and missed defects. I keep quarantine temporary and owned and do not remove assertions to make a run green. A retry can aid diagnosis or absorb a known transient condition, but it does not explain or fix the mechanism.

**Real-World Analogy or Example:** An intermittent warning needs a wiring diagnosis, not a bigger reset button.

**Implementation Details:**

```json
{
  "failure": "old quote briefly observed",
  "evidence": ["triggered request", "response timing", "rendered text", "owned input"],
  "hypotheses": ["read too early", "application race", "shared state"],
  "verification": "repeat original conditions after the targeted fix"
}
```

<a id="t13-3-7"></a>
### Test Automation Strategy

**Simplest Definition:** A strategy chooses what to automate, at which level, and how to keep its evidence useful over time.

**How to Explain in an Interview:** I prioritize business impact, change frequency, failure history, and the cost of checking and maintaining behavior. I place detailed rules at fast levels and reserve broader browser tests for critical connected flows. The trade-off is confidence versus execution and ownership cost. I include data, environments, accessibility, security, performance, CI trust, and diagnostics rather than treating strategy as a tool choice. I define success through meaningful coverage and reliable feedback, not a target number of automated scripts.

**Real-World Analogy or Example:** An inspection program chooses valuable checks and maintains their instruments and people.

**Implementation Details:**

```json
{
  "criticalRisks": ["wrong charge", "unauthorized access", "lost order"],
  "fastChecks": ["rules", "validation", "component/API contracts"],
  "connectedChecks": ["approved critical browser journeys"],
  "operatingModel": ["owners", "isolated data", "safe evidence", "repair budget"]
}
```

**References:** [Cypress command model](https://docs.cypress.io/app/core-concepts/introduction-to-cypress), [retryability](https://docs.cypress.io/app/core-concepts/retry-ability), [Cypress custom commands](https://docs.cypress.io/api/cypress-api/custom-commands), [Cypress intercept](https://docs.cypress.io/api/commands/intercept), [Selenium WebDriver](https://www.selenium.dev/documentation/webdriver/), [Selenium Grid](https://www.selenium.dev/documentation/grid/), [NUnit](https://docs.nunit.org/).
