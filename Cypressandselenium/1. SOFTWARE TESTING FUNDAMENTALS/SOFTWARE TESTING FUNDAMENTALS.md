Notes are prepared by Harshal Dhake

<pre>
<a href="#t1">1. SOFTWARE TESTING FUNDAMENTALS</a>
│   │
│   ├── <a href="#t1-1">1.1 Introduction</a>
│   │   ├── <a href="#t1-1-1">What is Software Testing?</a>
│   │   ├── <a href="#t1-1-2">Why is Testing Important?</a>
│   │   ├── <a href="#t1-1-3">Manual vs Automation Testing</a>
│   │   ├── <a href="#t1-1-4">SDLC</a>
│   │   ├── <a href="#t1-1-5">STLC</a>
│   │   ├── <a href="#t1-1-6">Agile Testing</a>
│   │   └── <a href="#t1-1-7">Testing Life Cycle</a>
│   │
│   ├── <a href="#t1-2">1.2 Types of Testing</a>
│   │   ├── <a href="#t1-2-1">Unit Testing</a>
│   │   ├── <a href="#t1-2-2">Integration Testing</a>
│   │   ├── <a href="#t1-2-3">System Testing</a>
│   │   ├── <a href="#t1-2-4">Functional Testing</a>
│   │   ├── <a href="#t1-2-5">Regression Testing</a>
│   │   ├── <a href="#t1-2-6">Smoke Testing</a>
│   │   ├── <a href="#t1-2-7">Sanity Testing</a>
│   │   ├── <a href="#t1-2-8">End-to-End Testing</a>
│   │   ├── <a href="#t1-2-9">Performance Testing</a>
│   │   └── <a href="#t1-2-10">Security Testing</a>
│   │
│   ├── <a href="#t1-3">1.3 Testing Concepts</a>
│   │   ├── <a href="#t1-3-1">Test Case</a>
│   │   ├── <a href="#t1-3-2">Test Scenario</a>
│   │   ├── <a href="#t1-3-3">Test Suite</a>
│   │   ├── <a href="#t1-3-4">Test Plan</a>
│   │   ├── <a href="#t1-3-5">Test Data</a>
│   │   ├── <a href="#t1-3-6">Bug Life Cycle</a>
│   │   ├── <a href="#t1-3-7">Severity vs Priority</a>
│   │   ├── <a href="#t1-3-8">Assertions</a>
│   │   └── <a href="#t1-3-9">Test Coverage</a>
│   │
│   └── <a href="#t1-4">1.4 Test Design Techniques</a>
│       ├── <a href="#t1-4-1">Equivalence Partitioning</a>
│       ├── <a href="#t1-4-2">Boundary Value Analysis</a>
│       ├── <a href="#t1-4-3">Decision Table Testing</a>
│       ├── <a href="#t1-4-4">State Transition Testing</a>
│       └── <a href="#t1-4-5">Error Guessing</a>
│
</pre>

> **Scope:** Independent teaching examples, not an installed test project. JavaScript unit examples use Node.js's `node:test` and strict assertions with the fixture below. Cypress examples are separate Cypress specs with their normal globals, not code to paste into a Node test. No browser, test, or endpoint was run.
>
> **Synthetic application contract:** An authorized local application at `http://127.0.0.1:3000` exposes `POST /api/delivery-quote` accepting `{totalMinor}` and returning `{feeMinor}`. Its `/cart` page has `data-cy` hooks `basket-total-minor`, `quote-delivery`, and `delivery-fee-minor`. `/api/private/orders` requires authentication. These are declared example contracts, not claims about an existing application.

<a id="t1"></a>
# 1. SOFTWARE TESTING FUNDAMENTALS

**Simplest Definition:** Software testing gathers evidence about whether software meets its requirements and where it may fail.

**How to Explain in an Interview:** I think of testing as risk-focused learning, not just clicking screens or proving there are no bugs. I identify important behavior, choose useful examples and failure cases, execute checks at suitable levels, and compare actual results with a trustworthy expectation. Automation helps repeat stable checks, while people contribute exploration and judgment. The trade-off is limited time versus a vast input space, so I prioritize impact, boundaries, and changed areas and communicate both the evidence and what remains untested.

**Real-World Analogy or Example:** A building inspection checks important safety and use requirements without claiming every possible future event has been simulated.

**Implementation Details:** Shared fixture for independent Node exercises:

```javascript
import assert from "node:assert/strict";
import { test } from "node:test";

function deliveryFee(totalMinor) {
  if (!Number.isSafeInteger(totalMinor) || totalMinor < 0) {
    throw new RangeError("totalMinor must be a nonnegative safe integer");
  }
  return totalMinor >= 5000 ? 0 : 499;
}

function submitOrder(state) {
  if (state !== "draft") throw new Error("Only a draft can be submitted");
  return "submitted";
}

const BASE_URL = "http://127.0.0.1:3000";
```

Minor units assume one fixed teaching currency. Each later unit snippet uses this fixture in its own test file; do not concatenate duplicate test names across exercises.

```mermaid
flowchart LR
    R[Understand requirement and risk] --> D[Design checks]
    D --> E[Execute and collect evidence]
    E --> A[Analyze differences]
    A --> F[Fix, retest, and regress]
    F --> R
```

---

<a id="t1-1"></a>
## 1.1 Introduction

**Simplest Definition:** Testing starts by understanding the intended behavior, its users, and the consequences of failure.

**How to Explain in an Interview:** Before selecting a tool I clarify the requirement and the oracle used to judge a result. I identify high-impact paths, edge cases, and assumptions that deserve discussion. Then I decide which checks belong in code, at service boundaries, or in a real browser. The trade-off is early analysis effort versus expensive misleading automation. A script that repeatedly checks the wrong expectation is reliable automation but poor testing, so test design remains essential even when execution is automated.

**Real-World Analogy or Example:** A thermometer is useful only after deciding what temperature range matters and whether it is calibrated.

**Implementation Details:** A requirement-linked check is stronger than merely verifying the function returns a number.

```javascript
test("delivery becomes free at the documented threshold", () => {
  assert.equal(deliveryFee(5000), 0);
});
```

<a id="t1-1-1"></a>
### What is Software Testing?

**Simplest Definition:** Testing evaluates behavior and artifacts to find problems and inform decisions about quality.

**How to Explain in an Interview:** Testing includes reviewing requirements and designs as well as running software. Dynamic checks compare observable behavior with expectations, while exploratory work can reveal risks nobody encoded beforehand. The trade-off is that passing tests provide evidence for selected cases, not a proof of universal correctness. I describe what was checked, under which environment and data, and what the result means. A failing check also needs investigation because the application, test, environment, or expectation may be wrong.

**Real-World Analogy or Example:** A trial run and a design review reveal different kinds of defects.

**Implementation Details:** Validate the actual rule, including rejection behavior.

```javascript
assert.equal(deliveryFee(4999), 499);
assert.equal(deliveryFee(5000), 0);
assert.throws(() => deliveryFee(-1), RangeError);
```

<a id="t1-1-2"></a>
### Why is Testing Important?

**Simplest Definition:** Testing reduces uncertainty about failures that could harm users, operations, data, or business outcomes.

**How to Explain in an Interview:** I use testing to detect defects earlier, prevent known regressions, and make release decisions with evidence. The value comes from checking important risks, not maximizing script count. Some failures are cheap cosmetic issues; others affect money, access, or data integrity. The trade-off is test cost and maintenance versus the impact and likelihood of missed failures. I prioritize accordingly and keep monitoring and recovery plans because production can still expose conditions that pre-release testing did not cover.

**Real-World Analogy or Example:** A payment terminal is checked more carefully than a decorative banner because failures have different consequences.

**Implementation Details:** A small regression protects a previously missed invalid-input case.

```javascript
test("fractional minor units are rejected rather than charged ambiguously", () => {
  assert.throws(() => deliveryFee(100.5), RangeError);
});
```

<a id="t1-1-3"></a>
### Manual vs Automation Testing

**Simplest Definition:** Manual testing uses human execution and judgment; automation repeats programmed actions and checks.

**How to Explain in an Interview:** I use automation for repeatable, valuable checks with clear expectations and stable setup. Manual exploration is useful for unfamiliar behavior, usability, unexpected interactions, and questions not yet captured as rules. The trade-off is fast repeated execution versus the effort to build and maintain a trustworthy check. They complement each other rather than compete. I do not automate every observation or assume a passing script can judge whether an interface is genuinely understandable or useful.

**Real-World Analogy or Example:** A machine repeatedly measures dimensions while an inspector explores unusual signs of damage.

**Implementation Details:** A charter and an automated assertion cover different evidence.

```json
{
  "manualCharter": "Explore whether delivery charges are understandable on a narrow screen.",
  "automatedCheck": "At totalMinor 5000 the fee is 0.",
  "neitherProves": "All checkout experiences are correct."
}
```

<a id="t1-1-4"></a>
### SDLC

**Simplest Definition:** The software development life cycle covers how software is conceived, designed, built, released, and maintained.

**How to Explain in an Interview:** I place testing throughout the development life cycle rather than only after coding. Requirement examples can expose ambiguity, design reviews can reveal missing boundaries, automated tests guide implementation, and release checks and monitoring provide later evidence. The trade-off is distributing quality work across roles versus treating testing as a final isolated phase. The exact stages depend on the team's process, but feedback should arrive early enough to change a decision before it becomes expensive to reverse.

**Real-World Analogy or Example:** Construction quality begins with plans and materials, not only the final inspection.

**Implementation Details:** A traceable development record:

```json
{
  "requirement": "Free delivery at 5000 minor units",
  "designDecision": "Money uses bounded integer minor units",
  "implementationCheck": "4999 / 5000 / 5001",
  "releaseEvidence": "Service and browser checks plus monitoring"
}
```

<a id="t1-1-5"></a>
### STLC

**Simplest Definition:** The software testing life cycle organizes analysis, planning, design, environment preparation, execution, and closure.

**How to Explain in an Interview:** STLC makes testing work visible: what risks are covered, what data and environments are needed, what runs, and how results are assessed. It is not necessarily a rigid sequence or a separate mini-waterfall inside an agile team. The trade-off is useful coordination versus paperwork that does not improve evidence. I keep plans proportional, revisit them when requirements change, and define exit criteria that describe risk and results rather than simply saying every planned script was executed.

**Real-World Analogy or Example:** An inspection plan includes scope, equipment, execution, findings, and sign-off.

**Implementation Details:**

```json
{
  "analyze": ["threshold", "invalid totals"],
  "prepare": ["synthetic data", "known build"],
  "execute": ["unit", "service", "critical browser path"],
  "exit": ["critical failures resolved", "remaining risk documented"]
}
```

<a id="t1-1-6"></a>
### Agile Testing

**Simplest Definition:** Agile testing gives continuous quality feedback as small changes are developed and reviewed.

**How to Explain in an Interview:** I collaborate on acceptance examples before implementation, automate suitable checks alongside code, and explore the completed behavior within the iteration. Testing is a team responsibility, not a handoff after development finishes. The trade-off is maintaining rapid feedback without allowing speed to erase meaningful risk assessment. I use small changes, focused regression, and clear done criteria and adapt the plan as we learn. Automation supports this loop, but daily execution of stale checks is not automatically agile testing.

**Real-World Analogy or Example:** Taste and adjust a dish during preparation instead of waiting until every plate reaches the customer.

**Implementation Details:** A change-specific acceptance example:

```javascript
test("a threshold change preserves the charged amount below the boundary", () => {
  assert.equal(deliveryFee(4999), 499);
  assert.equal(deliveryFee(5000), 0);
});
```

<a id="t1-1-7"></a>
### Testing Life Cycle

**Simplest Definition:** The testing life cycle is the repeated loop of identifying risk, executing checks, investigating, and improving evidence.

**How to Explain in an Interview:** I use the life cycle as a feedback loop, not a claim that testing ends permanently at release. A failure leads to diagnosis, a fix, targeted retesting, and appropriate regression. A production incident can reveal a missing assumption that changes future requirements and tests. The trade-off is ongoing learning and maintenance versus a static checklist. STLC names common activities; the practical lifecycle connects those activities to changing software, environments, and user risks.

**Real-World Analogy or Example:** A maintenance log feeds future inspection plans rather than being archived and forgotten.

**Implementation Details:**

```text
Observed defect -> minimize reproduction -> fix root cause
-> add focused regression -> verify related behavior
-> monitor release -> update risk model
```

---

<a id="t1-2"></a>
## 1.2 Types of Testing

**Simplest Definition:** Testing types describe different scopes, objectives, or quality characteristics.

**How to Explain in an Interview:** I distinguish test levels such as unit and system from objectives such as regression, security, and performance. A check can belong to several descriptions: an API integration test may also be a regression and a security check. The trade-off is useful vocabulary versus false categories that dictate tools mechanically. I choose the lowest practical level that exposes the risk and add a smaller number of broader checks for wiring, real browser behavior, and complete business outcomes.

**Real-World Analogy or Example:** A car can be inspected by component, as an assembled vehicle, and for safety or speed.

**Implementation Details:** Map one risk to several complementary levels.

```json
{
  "risk": "incorrect delivery charge",
  "unit": "calculation boundaries",
  "integration": "API validation and serialized response",
  "endToEnd": "customer sees the confirmed charge"
}
```

<a id="t1-2-1"></a>
### Unit Testing

**Simplest Definition:** A unit test checks a small piece of behavior with controlled dependencies.

**How to Explain in an Interview:** I use unit tests for business rules, transformations, and state decisions where failures should be fast and easy to localize. The unit is a meaningful behavior boundary, not necessarily every private method. The trade-off is speed and precision versus not proving real service wiring or browser behavior. I avoid mocking every implementation detail and assert observable results. A pure calculation is a good candidate because inputs, outputs, and edge cases can be controlled without a network or database.

**Real-World Analogy or Example:** Test a calculator's delivery rule before connecting it to checkout.

**Implementation Details:**

```javascript
test("orders below the threshold pay the delivery fee", () => {
  assert.equal(deliveryFee(2500), 499);
});
```

<a id="t1-2-2"></a>
### Integration Testing

**Simplest Definition:** Integration testing checks how real components communicate across a chosen boundary.

**How to Explain in an Interview:** I select an integration boundary deliberately, such as an API with its database or a serializer with the real contract. I control the environment and use isolated synthetic data so failures are repeatable. The trade-off is stronger wiring evidence versus slower setup and more possible failure sources than a unit test. Not every dependency must be live, but I state what is real and what is replaced. A mocked HTTP response cannot prove that the real server accepts the request.

**Real-World Analogy or Example:** Check the engine and gearbox working together, not just each part separately.

**Implementation Details:** Requires the declared local test service.

```javascript
test("delivery API returns the calculation through HTTP", async () => {
  const response = await fetch(`${BASE_URL}/api/delivery-quote`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ totalMinor: 5000 })
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { feeMinor: 0 });
});
```

<a id="t1-2-3"></a>
### System Testing

**Simplest Definition:** System testing evaluates the integrated application against system-level requirements.

**How to Explain in an Interview:** I test the assembled system's behavior, configuration, interfaces, and relevant quality characteristics in a representative environment. It is broader than a component integration check but does not necessarily include every external organization or production dependency. The trade-off is realistic evidence versus setup and diagnosis complexity. I define what is in scope and use observable outcomes, because a page loading is weaker evidence than the system completing and persisting the intended business operation.

**Real-World Analogy or Example:** Inspect the complete vehicle's controls and behavior after assembly.

**Implementation Details:** Synthetic system acceptance record:

```json
{
  "system": "checkout application",
  "scenario": "quote delivery and confirm the displayed total",
  "environment": "isolated staging with known services",
  "evidence": ["HTTP result", "visible fee", "no unexpected server error"]
}
```

<a id="t1-2-4"></a>
### Functional Testing

**Simplest Definition:** Functional testing checks what the software is required to do.

**How to Explain in an Interview:** I derive functional checks from business rules and observable contracts. They can run at unit, service, or browser level; functional does not mean only manual UI testing. The trade-off is covering required behavior without repeating every case through the most expensive layer. I test valid, invalid, and boundary inputs and verify meaningful outputs and side effects. I keep performance and usability questions separate while recognizing that a complete feature needs evidence across more than one quality dimension.

**Real-World Analogy or Example:** Verify that a ticket machine sells the selected ticket at the correct price.

**Implementation Details:** Cypress spec for the declared local UI.

```javascript
it("shows free delivery for the threshold basket", () => {
  cy.visit("http://127.0.0.1:3000/cart");
  cy.get('[data-cy="basket-total-minor"]').clear().type("5000");
  cy.get('[data-cy="quote-delivery"]').click();
  cy.get('[data-cy="delivery-fee-minor"]').should("have.text", "0");
});
```

The assertion retries the observation; it does not repeat the click.

<a id="t1-2-5"></a>
### Regression Testing

**Simplest Definition:** Regression testing checks that changes have not broken behavior that previously worked.

**How to Explain in an Interview:** I select regression checks using the changed code, affected contracts, historical defects, and business risk. A focused regression catches a known issue, while a wider suite protects important neighboring behavior. The trade-off is feedback time and maintenance versus release confidence. I do not define regression as rerunning every test indiscriminately, and a test added after a bug should fail for that bug rather than merely restating an implementation detail. Reliable setup matters because noisy checks undermine trust.

**Real-World Analogy or Example:** Repair the brakes, then verify both braking and the nearby systems disturbed by the repair.

**Implementation Details:**

```javascript
test("zero-value baskets do not accidentally receive free delivery", () => {
  assert.equal(deliveryFee(0), 499);
});
```

This assumes the documented teaching rule; a different business policy requires a different expectation.

<a id="t1-2-6"></a>
### Smoke Testing

**Simplest Definition:** Smoke testing is a small, broad set of critical checks that determines whether a build or environment is worth deeper testing.

**How to Explain in an Interview:** I use smoke checks after deployment or environment setup to detect basic blocking failures quickly. They cover representative vital paths, not every edge case. The trade-off is fast feedback versus limited depth, so passing smoke does not authorize a release by itself. I prefer a meaningful service or business operation over checking only process liveness, and I clearly distinguish a broken test environment from an application regression before the team spends time on a full suite.

**Real-World Analogy or Example:** Check that a vehicle starts, steers, and stops before a detailed road inspection.

**Implementation Details:** One bounded critical operation against the declared service:

```javascript
test("smoke: delivery quoting is usable", async () => {
  const response = await fetch(`${BASE_URL}/api/delivery-quote`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ totalMinor: 1000 })
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).feeMinor, 499);
});
```

<a id="t1-2-7"></a>
### Sanity Testing

**Simplest Definition:** Sanity testing is a focused check that a particular change behaves plausibly before broader testing.

**How to Explain in an Interview:** I use sanity checks around the area that changed, such as verifying a repaired threshold and its nearest cases. Teams use the term differently, so I explain the intended scope instead of arguing over labels. The trade-off is rapid local confidence versus missing unrelated regressions. Smoke is commonly broad and shallow, while sanity is commonly narrower around a change. Neither replaces a risk-based regression strategy or proves the whole application is ready.

**Real-World Analogy or Example:** After fixing a switch, check that switch and nearby behavior before inspecting the entire building.

**Implementation Details:**

```javascript
for (const [total, expected] of [[4999, 499], [5000, 0], [5001, 0]]) {
  assert.equal(deliveryFee(total), expected);
}
```

<a id="t1-2-8"></a>
### End-to-End Testing

**Simplest Definition:** End-to-end testing follows a representative user or business flow through the relevant connected layers.

**How to Explain in an Interview:** I reserve end-to-end checks for critical flows where wiring, real browser behavior, and backend effects matter together. I control accounts and data and verify the outcome, not only navigation. The trade-off is broad confidence versus slower execution and more failure sources. A browser test with every network response stubbed is useful, but it does not prove the real full-stack integration. I state which boundaries are genuine and keep most detailed rule combinations at lower levels.

**Real-World Analogy or Example:** Send a real test parcel from booking through delivery instead of testing only the booking screen.

**Implementation Details:** No network stub: the declared UI must call its real test backend.

```javascript
it("quotes delivery through the connected UI and service", () => {
  cy.intercept("POST", "**/api/delivery-quote").as("quote");
  cy.visit("http://127.0.0.1:3000/cart");
  cy.get('[data-cy="basket-total-minor"]').clear().type("2500");
  cy.get('[data-cy="quote-delivery"]').click();
  cy.wait("@quote").its("response.statusCode").should("eq", 200);
  cy.get('[data-cy="delivery-fee-minor"]').should("have.text", "499");
});
```

The intercept observes; it does not supply a fake response.

<a id="t1-2-9"></a>
### Performance Testing

**Simplest Definition:** Performance testing measures responsiveness, throughput, and resource behavior under a defined workload.

**How to Explain in an Interview:** I define the workload, environment, data, concurrency, and measurable objective before running a performance test. I examine latency percentiles, errors, throughput, and saturation rather than one average duration. The trade-off is representative testing cost versus misleading small-sample results. Browser timing can reveal client problems, while a load tool exercises service demand more directly. I use authorized test environments and realistic pacing; generating traffic against an unapproved target is not an acceptable test.

**Real-World Analogy or Example:** A bridge needs a defined load test, not a stopwatch reading from one pedestrian.

**Implementation Details:** Separate k6 script; k6 is not Cypress or Node and is not installed here.

```javascript
import http from "k6/http";
import { check } from "k6";

export const options = {
  vus: 5, duration: "30s",
  thresholds: {
    http_req_duration: ["p(95)<200"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate==1"]
  }
};
export default function () {
  const response = http.post(
    "http://127.0.0.1:3000/api/delivery-quote",
    JSON.stringify({ totalMinor: 5000 }),
    { headers: { "Content-Type": "application/json" } }
  );
  check(response, { "correct fee": r => r.status === 200 && r.json().feeMinor === 0 });
}
```

Thresholds are synthetic goals, not measured results.

<a id="t1-2-10"></a>
### Security Testing

**Simplest Definition:** Security testing checks that controls protect access, data, and intended trust boundaries.

**How to Explain in an Interview:** I begin with authorized defensive checks such as missing authentication, insufficient permission, tenant isolation, and safe handling of secrets. I distinguish authentication from authorization and avoid assuming a hidden button protects the server. The trade-off is meaningful coverage versus the limits of automated checks; a few status assertions do not constitute a complete security assessment. I use synthetic accounts and approved environments, keep tokens out of logs, and investigate unexpected success as carefully as unexpected failure.

**Real-World Analogy or Example:** Check that the archive door rejects an unauthorized badge, not merely that the door is hidden from the lobby.

**Implementation Details:** Cypress request to the declared protected local endpoint:

```javascript
it("rejects an unauthenticated API caller", () => {
  cy.request({
    url: "http://127.0.0.1:3000/api/private/orders",
    failOnStatusCode: false
  }).its("status").should("eq", 401);
});
```

`failOnStatusCode: false` permits asserting the expected failure; it must not remove the assertion.

---

<a id="t1-3"></a>
## 1.3 Testing Concepts

**Simplest Definition:** Testing concepts organize objectives, examples, data, assertions, defects, and evidence.

**How to Explain in an Interview:** I connect the vocabulary to work products: a scenario states a goal, a case defines concrete conditions and expectations, a suite groups checks, and a plan explains scope and risk. Assertions turn execution into a verdict, while defect records communicate unexpected behavior with reproducible evidence. The trade-off is useful structure versus documentation that becomes stale. I keep links to requirements and builds and make results understandable to someone who did not watch the test run.

**Real-World Analogy or Example:** A good inspection record identifies the requirement, instrument, sample, and observed result.

**Implementation Details:**

```json
{
  "requirement": "DELIVERY-1",
  "scenario": "eligible basket receives free delivery",
  "case": "totalMinor=5000 -> feeMinor=0",
  "evidence": "automated assertion tied to a known build"
}
```

<a id="t1-3-1"></a>
### Test Case

**Simplest Definition:** A test case specifies concrete preconditions, input or steps, and expected results.

**How to Explain in an Interview:** I write a case so another person or automation can understand what behavior is being evaluated. It includes a useful oracle and relevant data, not merely a sequence of clicks. The trade-off is reproducibility versus excessive detail that locks the test to incidental UI structure. I keep cases focused and state important side effects and negative expectations. An implementation can change while the business case remains valid, so the case should explain intent rather than reproduce every DOM detail.

**Real-World Analogy or Example:** An inspection instruction names the sample, method, and pass condition.

**Implementation Details:**

```json
{
  "id": "delivery-boundary-5000",
  "precondition": "fixed-currency delivery rule is active",
  "input": { "totalMinor": 5000 },
  "expected": { "feeMinor": 0 },
  "negativeExpectation": "no paid-delivery charge"
}
```

<a id="t1-3-2"></a>
### Test Scenario

**Simplest Definition:** A test scenario describes a behavior or goal that may need several concrete cases.

**How to Explain in an Interview:** I use scenarios to discuss coverage with product and engineering before committing to detailed data. A scenario such as quoting delivery leads to valid, invalid, and boundary cases at suitable levels. The trade-off is accessible business intent versus insufficient precision if the scenario is the only artifact. I refine it into examples with measurable expectations and avoid confusing one happy-path scenario with complete coverage of the feature's rules, permissions, and failure handling.

**Real-World Analogy or Example:** Test emergency evacuation is a scenario; particular routes and blocked-exit conditions are cases.

**Implementation Details:**

```json
{
  "scenario": "customer obtains a delivery quote",
  "cases": ["below threshold", "at threshold", "invalid total", "service failure"]
}
```

<a id="t1-3-3"></a>
### Test Suite

**Simplest Definition:** A test suite groups related checks for execution and reporting.

**How to Explain in an Interview:** I group tests by useful behavior, level, or execution purpose, such as fast delivery rules or a critical browser smoke set. Grouping should help selection and diagnosis without creating hidden order dependencies. The trade-off is convenient orchestration versus overly large suites that give slow or ambiguous feedback. Each test still owns its state and can run independently. A suite name does not make tests parallel-safe or transform a set of unit checks into full-stack integration evidence.

**Real-World Analogy or Example:** A checklist groups inspections, but each instrument still needs a clean setup.

**Implementation Details:** Node's nested tests are awaited explicitly.

```javascript
test("delivery rules", async t => {
  await t.test("paid", () => assert.equal(deliveryFee(1000), 499));
  await t.test("free", () => assert.equal(deliveryFee(5000), 0));
});
```

<a id="t1-3-4"></a>
### Test Plan

**Simplest Definition:** A test plan explains the scope, approach, resources, risks, and completion criteria for testing.

**How to Explain in an Interview:** I keep the plan proportional to the change and use it to coordinate decisions. It names what is in and out of scope, which environments and data are needed, who investigates failures, and what evidence supports release. The trade-off is useful preparation versus maintaining a large document nobody uses. I update the plan when risks or assumptions change and state residual risk explicitly. Completing every scheduled activity is not the same as achieving the required confidence.

**Real-World Analogy or Example:** An inspection plan states what will be checked and what remains outside the inspection.

**Implementation Details:**

```json
{
  "scope": ["delivery rules", "API validation", "critical cart UI"],
  "outOfScope": ["unapproved external payment provider load"],
  "environment": "isolated local/staging",
  "exit": ["critical assertions pass", "known failures triaged", "risk accepted"]
}
```

<a id="t1-3-5"></a>
### Test Data

**Simplest Definition:** Test data supplies the inputs and state required to exercise meaningful behavior.

**How to Explain in an Interview:** I create synthetic data that represents important classes and boundaries and isolate it by test or run. Shared mutable accounts and fixed records often create parallel failures and difficult cleanup. The trade-off is realistic coverage versus privacy, setup time, and maintenance. I avoid production personal data and secrets in fixtures and prefer APIs or controlled builders for setup. Cleanup must be scoped to owned records, and a test should not depend on another test having created its data first.

**Real-World Analogy or Example:** Inspect with labeled sample materials, not borrowed customer belongings.

**Implementation Details:**

```javascript
const totals = [
  { totalMinor: 0, expectedFee: 499 },
  { totalMinor: 4999, expectedFee: 499 },
  { totalMinor: 5000, expectedFee: 0 }
];
for (const row of totals) {
  assert.equal(deliveryFee(row.totalMinor), row.expectedFee);
}
```

<a id="t1-3-6"></a>
### Bug Life Cycle

**Simplest Definition:** A bug life cycle tracks a reported problem through investigation, resolution, verification, and closure or reopening.

**How to Explain in an Interview:** I record expected versus actual behavior, a minimal reproduction, environment/build, and safe evidence. Triage determines validity, impact, priority, and ownership. After a fix I retest the original failure and relevant regressions; if it persists, I reopen with evidence. The trade-off is traceability versus process overhead, so states should support decisions rather than ceremony. Teams use different workflows, and a closed ticket is not proof every related risk has disappeared from the product.

**Real-World Analogy or Example:** A repair order stays traceable from fault report through verified repair.

**Implementation Details:** Example workflow, not a mandated tracker configuration:

```text
New -> Triaged -> Assigned -> Fixed -> Verified -> Closed
                    ^                    |
                    +------ Reopened ----+
```

<a id="t1-3-7"></a>
### Severity vs Priority

**Simplest Definition:** Severity describes impact; priority describes how urgently the team should address the issue.

**How to Explain in an Interview:** I describe severity from the effect on users, data, security, or operations and priority from timing and business context. A serious defect in a rarely enabled path and a prominent release-blocking typo can have different scheduling considerations. The trade-off is consistent impact assessment versus context-specific ordering. I provide evidence and avoid assigning labels merely to force attention. Product, engineering, and operations collaborate on priority, while risk and workarounds should remain visible even if the fix is deferred.

**Real-World Analogy or Example:** A damaged emergency exit and a broken sign have different impacts, but an event schedule can also affect urgency.

**Implementation Details:**

```json
{
  "defect": "delivery charged twice for one checkout",
  "severityReason": "incorrect customer charge",
  "priorityReason": "active release path with no acceptable workaround",
  "evidence": "synthetic reproducible order and expected amount"
}
```

<a id="t1-3-8"></a>
### Assertions

**Simplest Definition:** Assertions compare observed behavior with a defined expectation and fail when it is not met.

**How to Explain in an Interview:** I assert the outcome that matters, such as a persisted order state or exact charge, not only that a button exists. Good assertions expose a clear failure and do not silently accept several incompatible results. The trade-off is specificity versus brittleness: business values deserve precision, while incidental whitespace or generated IDs may not. In retrying browser frameworks I keep assertion callbacks free of actions and side effects. Execution without a meaningful assertion is usually activity, not strong test evidence.

**Real-World Analogy or Example:** A scale reading becomes a verdict only after comparing it with the allowed range.

**Implementation Details:**

```javascript
const quote = { feeMinor: deliveryFee(5000) };
assert.deepEqual(quote, { feeMinor: 0 });
```

Do not replace an exact requirement with a weaker assertion such as merely checking that `feeMinor` exists.

<a id="t1-3-9"></a>
### Test Coverage

**Simplest Definition:** Coverage describes which requirements, risks, code paths, or combinations have been exercised.

**How to Explain in an Interview:** I distinguish code coverage from behavioral coverage. Executing a line does not prove the assertion is correct, and one hundred percent line coverage can still miss a boundary or permission rule. The trade-off is a useful gap signal versus a metric that can be gamed. I map important requirements and risk classes to checks, review changed branches, and inspect failures and mutation or defect history where useful. Coverage supports judgment; it does not replace it.

**Real-World Analogy or Example:** Walking through every room does not prove every lock and alarm works.

**Implementation Details:**

```json
{
  "requirement": "delivery quote",
  "covered": ["valid paid", "valid free", "threshold", "invalid negative"],
  "gapsToReview": ["unsafe integer", "backend failure UI", "unauthorized access"],
  "lineCoverageAloneIsReleaseGate": false
}
```

---

<a id="t1-4"></a>
## 1.4 Test Design Techniques

**Simplest Definition:** Test design techniques choose representative cases systematically instead of relying only on intuition.

**How to Explain in an Interview:** I use equivalence classes for similar inputs, boundaries for transitions, decision tables for interacting rules, and state models for permitted sequences. Experience-based guessing adds cases that formal models may miss. The trade-off is design effort versus more effective coverage with fewer redundant examples. I start from the requirement and keep the expected result independent of the implementation, because copying the code's own conditions into the test can reproduce the same mistake rather than detect it.

**Real-World Analogy or Example:** Sample at meaningful stress points instead of taking hundreds of identical measurements.

**Implementation Details:**

```json
{
  "classes": ["invalid", "paid delivery", "free delivery"],
  "boundaries": [-1, 0, 4999, 5000, 5001],
  "stateRisk": "submitting an already submitted order"
}
```

<a id="t1-4-1"></a>
### Equivalence Partitioning

**Simplest Definition:** Equivalence partitioning groups inputs expected to behave similarly and selects representatives from each group.

**How to Explain in an Interview:** I identify meaningful valid and invalid classes from the specification and choose examples that exercise each class. For delivery, nonnegative totals below the threshold and totals at or above it produce different outcomes, while invalid numeric values require rejection. The trade-off is fewer tests versus the assumption that values inside a class behave similarly. I pair classes with boundary tests and revisit them when implementation risks suggest hidden differences, such as numeric overflow or special parsing behavior.

**Real-World Analogy or Example:** Test representative ticket categories rather than every possible ticket number.

**Implementation Details:**

```javascript
assert.equal(deliveryFee(1200), 499);
assert.equal(deliveryFee(9000), 0);
assert.throws(() => deliveryFee(-10), RangeError);
assert.throws(() => deliveryFee("5000"), RangeError);
```

<a id="t1-4-2"></a>
### Boundary Value Analysis

**Simplest Definition:** Boundary analysis tests values at and immediately around a behavior transition.

**How to Explain in an Interview:** Defects often occur where an inclusive comparison should be exclusive or a limit is off by one. I choose the boundary and adjacent valid values and include invalid-side checks where relevant. The trade-off is targeted effectiveness versus not covering every other input class. For monetary minor units I use integer neighbors; for dates or decimals the meaningful step depends on the domain. I derive expectations from the requirement, not from observing what the current implementation happens to return.

**Real-World Analogy or Example:** Check whether a gate admits exactly the permitted height, just below it, and just above it.

**Implementation Details:**

```javascript
for (const [input, fee] of [[4999, 499], [5000, 0], [5001, 0]]) {
  assert.equal(deliveryFee(input), fee);
}
assert.throws(() => deliveryFee(-1), RangeError);
assert.equal(deliveryFee(0), 499);
```

<a id="t1-4-3"></a>
### Decision Table Testing

**Simplest Definition:** Decision tables map combinations of conditions to required actions or outcomes.

**How to Explain in an Interview:** I use a decision table when several rules interact and informal examples could miss a combination. I distinguish feasible combinations from impossible ones and identify conditions that do not affect a particular outcome. The trade-off is clear systematic coverage versus a table that grows rapidly with independent conditions. I simplify only when the business rules justify it. The table helps product and engineering agree on behavior before automation turns an ambiguous policy into a confidently repeated mistake.

**Real-World Analogy or Example:** A clerk uses a rule chart rather than guessing how eligibility and payment status combine.

**Implementation Details:**

| Valid total? | At least 5000? | Outcome |
|---|---|---|
| No | Not applicable | Reject |
| Yes | No | Fee 499 |
| Yes | Yes | Fee 0 |

```javascript
assert.throws(() => deliveryFee(NaN), RangeError);
assert.equal(deliveryFee(1000), 499);
assert.equal(deliveryFee(5000), 0);
```

<a id="t1-4-4"></a>
### State Transition Testing

**Simplest Definition:** State-transition testing checks which events are allowed or rejected from each relevant state.

**How to Explain in an Interview:** I model states, events, and expected transitions rather than testing isolated screens without history. Both legal and illegal transitions matter, and retries can expose duplicate-action defects. The trade-off is modeling effort versus discovering bugs that input-only cases miss. I choose a useful transition-coverage target and keep tests independent by creating their required starting state. A UI hiding an action is not enough; the owning business service must enforce the same rule.

**Real-World Analogy or Example:** A submitted application cannot be submitted again merely because someone still has the old form open.

**Implementation Details:** Uses the root's intentionally small state rule.

```javascript
assert.equal(submitOrder("draft"), "submitted");
assert.throws(() => submitOrder("submitted"), /Only a draft/);
assert.throws(() => submitOrder("closed"), /Only a draft/);
```

<a id="t1-4-5"></a>
### Error Guessing

**Simplest Definition:** Error guessing uses experience and defect patterns to propose plausible failure cases.

**How to Explain in an Interview:** I add cases suggested by real failures, such as empty values, unsafe numbers, duplicate submission, stale state, interrupted requests, or unexpected ordering. It complements systematic techniques rather than replacing them. The trade-off is fast practical insight versus personal bias and uneven coverage. I document why a case matters, minimize reproductions, and turn confirmed important defects into focused regressions. I do not confuse random unbounded input generation with a planned test strategy or run disruptive experiments against unapproved systems.

**Real-World Analogy or Example:** An experienced inspector checks the joint that has failed on similar machines.

**Implementation Details:**

```javascript
for (const invalid of [undefined, null, "", Infinity, Number.MAX_SAFE_INTEGER + 1]) {
  assert.throws(() => deliveryFee(invalid), RangeError);
}
```

The inputs are synthetic and local; no external service receives them.

**References:** [Node test runner](https://nodejs.org/api/test.html), [Cypress testing guidance](https://docs.cypress.io/app/core-concepts/best-practices), [Selenium testing guidance](https://www.selenium.dev/documentation/test_practices/), [k6 thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [OWASP testing guide](https://owasp.org/www-project-web-security-testing-guide/).
