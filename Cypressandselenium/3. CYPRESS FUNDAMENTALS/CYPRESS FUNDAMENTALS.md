Notes are prepared by Harshal Dhake

<pre>
<a href="#t3">3. CYPRESS FUNDAMENTALS</a>
│   │
│   ├── <a href="#t3-1">3.1 Introduction to Cypress</a>
│   │   ├── <a href="#t3-1-1">What is Cypress?</a>
│   │   ├── <a href="#t3-1-2">Cypress Architecture</a>
│   │   ├── <a href="#t3-1-3">Cypress vs Selenium</a>
│   │   ├── <a href="#t3-1-4">Advantages</a>
│   │   ├── <a href="#t3-1-5">Limitations</a>
│   │   └── <a href="#t3-1-6">Cypress Testing Types</a>
│   │
│   ├── <a href="#t3-2">3.2 Cypress Setup</a>
│   │   ├── <a href="#t3-2-1">Node.js</a>
│   │   ├── <a href="#t3-2-2">npm</a>
│   │   ├── <a href="#t3-2-3">Install Cypress</a>
│   │   ├── <a href="#t3-2-4">Cypress Configuration</a>
│   │   ├── <a href="#t3-2-5">cypress.config.ts</a>
│   │   ├── <a href="#t3-2-6">Test Folder Structure</a>
│   │   └── <a href="#t3-2-7">Cypress Test Runner</a>
│   │
│   ├── <a href="#t3-3">3.3 Cypress Test Basics</a>
│   │   ├── <a href="#t3-3-1">describe()</a>
│   │   ├── <a href="#t3-3-2">it()</a>
│   │   ├── <a href="#t3-3-3">before()</a>
│   │   ├── <a href="#t3-3-4">beforeEach()</a>
│   │   ├── <a href="#t3-3-5">after()</a>
│   │   ├── <a href="#t3-3-6">afterEach()</a>
│   │   ├── <a href="#t3-3-7">cy.visit()</a>
│   │   └── <a href="#t3-3-8">cy.get()</a>
│   │
│   └── <a href="#t3-4">3.4 Cypress Assertions</a>
│       ├── <a href="#t3-4-1">should()</a>
│       ├── <a href="#t3-4-2">expect()</a>
│       ├── <a href="#t3-4-3">assert()</a>
│       ├── <a href="#t3-4-4">Chai Assertions</a>
│       ├── <a href="#t3-4-5">Equality Assertions</a>
│       ├── <a href="#t3-4-6">Visibility Assertions</a>
│       └── <a href="#t3-4-7">URL Assertions</a>
│
</pre>

<a id="t3"></a>
# 3. CYPRESS FUNDAMENTALS

**Simplest Definition:** Cypress is a JavaScript and TypeScript testing tool for checking web applications in a real browser.

**How to Explain in an Interview:** I use Cypress to express browser behavior as small, independently repeatable tests. Its command queue coordinates navigation, queries, actions, and assertions with the application's asynchronous updates. Queries can retry, while actions execute once after actionability checks, so I wait for observable results rather than adding sleeps. The browser runner and network controls make failures inspectable. The trade-off is that Cypress has a specific browser execution model, not unrestricted control of operating systems, native mobile applications, or multiple independent browser windows.

**Real-World Analogy or Example:** A task-board smoke test opens a seeded list and verifies that the two expected tasks actually appear.

**Implementation Details:** Documentation only: nothing here was installed, launched, or executed. Assume a supported Cypress release with `defineConfig`, TypeScript support, and native `cy.intercept()`, plus a compatible Node.js version, npm, TypeScript, and `@types/node` as development tooling. Check the installed release's requirements rather than assuming a particular newest version. Cypress supplies `cy`, `Cypress`, Mocha's `describe`/`it`/hooks, and Chai's `expect`/`assert`; do not import a competing test runner.

Each spec fragment below is an **independent alternative**, not one concatenated spec. Unless a complete suite or configuration is shown, put it inside `it('descriptive outcome', () => { ... })` in a fresh `.cy.ts` file and copy the shared fixture below above that test. Hooks and suites belong at suite scope. No custom commands or optional plugins are required.

The synthetic teaching application is **assumed**, not supplied or started: `http://localhost:3000`, with `/tasks` issuing one uncached browser `GET /api/tasks`. It renders:

- `[data-cy="tasks-heading"]` with exact text `Tasks`.
- A `[data-cy="task-list"]` containing two `li[data-cy="task-row"]` in response order; rows have `data-id`, and a descendant `[data-cy="task-title"]`.
- `[data-cy="task-count"]` with text `2`, and a `[data-cy="loading"]` indicator removed after rendering.
- A visible navigation anchor `[data-cy="tasks-link"]` whose `href` is `/tasks`.
- Query strings such as `?status=open` are preserved without changing the two-row teaching response. There is no polling, service worker, or IndexedDB use in this fixture.

```ts
// cypress.config.ts — separate configuration module
import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: { baseUrl: 'http://localhost:3000', testIsolation: true },
})
```

```ts
/// <reference types="cypress" />
// Shared, spec-local fixture; copy into each independent example spec.
type DemoTask = { id: string; title: string; done: boolean }
const demoTasks: DemoTask[] = [
  { id: 't-1', title: 'Review selectors', done: false },
  { id: 't-2', title: 'Check assertions', done: true },
]

function openTasks() {
  cy.intercept('GET', '/api/tasks', {
    statusCode: 200,
    body: Cypress._.cloneDeep(demoTasks),
    headers: { 'cache-control': 'no-store' },
  }).as('tasks')
  cy.visit('/tasks')
  return cy.wait('@tasks')
}

it('renders the seeded task board', () => {
  openTasks()
  cy.get('[data-cy="task-row"]').should('have.length', 2)
})
```

Where `cy.fixture('tasks')` is used, the assumed `cypress\fixtures\tasks.json` contains exactly:

```json
[
  { "id": "t-1", "title": "Review selectors", "done": false },
  { "id": "t-2", "title": "Check assertions", "done": true }
]
```

No sample includes credentials. Real secrets belong in an approved secret store and must not enter source, fixtures, logs, screenshots, or recordings.

```mermaid
flowchart LR
  S[Spec callback queues commands] --> Q[Cypress command queue]
  Q --> B[Browser queries and actions]
  B --> U[Application updates]
  U --> A[Retryable assertions]
  A --> R[Pass or bounded timeout with evidence]
  N[Node process: config and tasks] <--> Q
```

---

<a id="t3-1"></a>
## 3.1 Introduction to Cypress

**Simplest Definition:** Cypress combines browser automation, assertions, network observation, and debugging in a test-oriented workflow.

**How to Explain in an Interview:** I introduce Cypress by separating what the user does from what the test must observe. A test establishes known data, performs a meaningful interaction, and asserts a visible outcome. Cypress coordinates those steps through queued commands instead of ordinary synchronous JavaScript returns. Its automatic waiting is valuable, but it does not invent correct selectors, isolate backend data, or validate business requirements for me. I still choose the appropriate test layer and keep a smaller set of end-to-end journeys alongside faster focused checks.

**Real-World Analogy or Example:** Checking a restaurant order involves arranging the menu, placing the order, and verifying the delivered meal, not merely clicking a button.

**Implementation Details:** Uses the root fixture. A successful response alone is insufficient; verify the rendered result too.

```ts
openTasks().its('response.statusCode').should('eq', 200)
cy.get('[data-cy="tasks-heading"]').should('have.text', 'Tasks')
cy.get('[data-cy="task-row"]').should('have.length', 2)
```

<a id="t3-1-1"></a>
### What is Cypress?

**Simplest Definition:** Cypress is a browser-based test framework with its own command queue and built-in assertions.

**How to Explain in an Interview:** Cypress lets me test a web interface using JavaScript or TypeScript while inspecting the actual DOM and network activity. It bundles a runner, assertions, and useful debugging tools, so basic tests need less integration work. Commands such as get and visit yield their results through chains rather than returning them synchronously. I use it for behavior visible to a user, but I avoid turning every unit-level rule into a browser test because that increases runtime and maintenance cost without necessarily improving confidence.

**Real-World Analogy or Example:** A quality inspector follows a repeatable checklist inside the browser and records which observable step failed.

**Implementation Details:** The query yields a jQuery collection, not an immediately available DOM variable.

```ts
openTasks()
cy.get('[data-cy="task-title"]').first().should('have.text', 'Review selectors')
```

<a id="t3-1-2"></a>
### Cypress Architecture

**Simplest Definition:** Cypress coordinates browser-side test execution with a Node.js process and network automation infrastructure.

**How to Explain in an Interview:** The spec queues Cypress commands, and Cypress executes them in order while coordinating with the browser and its supporting Node process. Browser-side access enables DOM inspection, actionability checks, and detailed snapshots; Node handles configuration and explicitly registered tasks outside the browser sandbox. Cypress commands are not normal promises, so I neither await them nor race them with Promise.all. I move yielded values through then callbacks and keep retryable should callbacks free of actions. This model improves synchronization but requires understanding execution boundaries.

**Real-World Analogy or Example:** A stage manager queues cues in order while a backstage crew handles equipment the actors cannot access.

**Implementation Details:** JavaScript outside queued callbacks executes while the queue is being built. Consume a result inside `.then()`; its callback is not retried.

```ts
openTasks()
cy.get('[data-cy="task-row"]').then(($rows) => {
  const ids = [...$rows].map((row) => row.getAttribute('data-id'))
  expect(ids).to.deep.equal(['t-1', 't-2'])
})
```

<a id="t3-1-3"></a>
### Cypress vs Selenium

**Simplest Definition:** Cypress is an integrated JavaScript-oriented web-testing tool; Selenium provides browser automation through the WebDriver ecosystem.

**How to Explain in an Interview:** I choose between Cypress and Selenium based on constraints rather than claiming one is universally better. Cypress provides an integrated runner, retryable queries, and network stubbing with close browser visibility. Selenium supports several programming languages and standardized remote browser automation, which can suit existing grid infrastructure and window-oriented workflows. Both require reliable synchronization and test data. Cypress's browser model imposes different origin and window constraints, while Selenium usually needs more framework assembly. Neither tool alone makes tests maintainable or provides native mobile application coverage.

**Real-World Analogy or Example:** A TypeScript product team may prefer an integrated workbench; a multilingual organization may prefer a standardized remote-control interface.

**Implementation Details:** This is the Cypress implementation of a behavior contract, not a purported Selenium-equivalent API.

```ts
openTasks()
cy.get('[data-cy="tasks-link"]').should('have.attr', 'href', '/tasks')
```

| Concern | Cypress | Selenium |
|---|---|---|
| Test languages | JavaScript / TypeScript | Multiple language bindings |
| Synchronization | Retryable queries and actionability built in | Explicit waits and framework conventions |
| Network control | Built-in `cy.intercept()` for browser HTTP traffic | Depends on browser tooling and framework integration |
| Windows and origins | Single main workflow; explicit `cy.origin()` boundaries | WebDriver window/frame switching |
| Native mobile apps | Not supported | Typically separate Appium tooling, not Selenium alone |

<a id="t3-1-4"></a>
### Advantages

**Simplest Definition:** Cypress reduces synchronization and debugging effort through retryable queries, actionability checks, and rich execution evidence.

**How to Explain in an Interview:** The main advantage I emphasize is fast, useful feedback rather than a blanket promise of zero flakiness. Cypress retries linked queries and assertions, waits for elements to become actionable, and exposes command history with DOM snapshots. Network stubs can reproduce slow responses or failures deterministically. These features reduce boilerplate and shorten investigation time. However, stubbing everything can hide integration defects, and automatic waiting cannot repair incorrect assumptions. I balance deterministic UI tests with a smaller number of real backend integration journeys.

**Real-World Analogy or Example:** A loading indicator disappears when rendering finishes, so the test observes that condition instead of guessing a delay.

**Implementation Details:** The `openTasks()` alias wait observes the response; DOM assertions separately observe rendering.

```ts
openTasks()
cy.get('[data-cy="loading"]').should('not.exist')
cy.get('[data-cy="task-list"]').should('be.visible')
```

<a id="t3-1-5"></a>
### Limitations

**Simplest Definition:** Cypress has browser, origin, window, and platform constraints that affect which workflows it can faithfully automate.

**How to Explain in an Interview:** I evaluate limitations before committing a suite to Cypress. It targets web applications, not native mobile interfaces or arbitrary desktop dialogs. Standard workflows do not provide unrestricted multiwindow control, and cross-origin pages require explicit handling rather than pretending all pages share a DOM. Cross-origin iframes remain a separate restriction. Browser support and experimental capabilities must be checked against the selected release. I test external-provider integration boundaries deliberately instead of disabling security, forcing clicks everywhere, or describing viewport resizing as real-device testing.

**Real-World Analogy or Example:** A payment provider's embedded cross-origin card form is an integration boundary, not a normal descendant of the merchant page.

**Implementation Details:** Assert a link's destination without claiming a second window was automated. Root fixture link is same-origin; production targets need an explicit allowlist.

```ts
openTasks()
cy.get('[data-cy="tasks-link"]').then(($link) => {
  const target = new URL($link.attr('href')!, 'http://localhost:3000')
  expect(target.origin).to.equal('http://localhost:3000')
  expect(target.pathname).to.equal('/tasks')
})
```

<a id="t3-1-6"></a>
### Cypress Testing Types

**Simplest Definition:** End-to-end tests exercise a running application; component tests mount a focused UI component in a browser.

**How to Explain in an Interview:** End-to-end testing covers routing, application composition, and selected backend interactions through a deployed or locally running application. Component testing mounts a smaller unit with explicit props and providers, giving faster, more targeted feedback on UI states. Both run in a real browser, but they answer different questions. A component test does not prove deployment wiring, and an end-to-end test is usually excessive for every prop combination. I select a supported framework adapter and configure its development server rather than assuming mount exists automatically.

**Real-World Analogy or Example:** Test a task badge's completed appearance in isolation, then verify the full task board in an end-to-end journey.

**Implementation Details:** Root examples are E2E. This **separate optional React component example** assumes `react`, its types, a compatible Cypress React adapter and configured React component dev server. It is not part of the E2E fixture.

```tsx
import React from 'react'
import { mount } from 'cypress/react'

const TaskBadge = ({ done }: { done: boolean }) => (
  <span data-cy="task-badge">{done ? 'Complete' : 'Open'}</span>
)

it('renders completed status', () => {
  mount(<TaskBadge done={true} />)
  cy.get('[data-cy="task-badge"]').should('have.text', 'Complete')
})
```

---

<a id="t3-2"></a>
## 3.2 Cypress Setup

**Simplest Definition:** Setup establishes compatible tooling, reproducible dependencies, configuration, and test discovery.

**How to Explain in an Interview:** I start with the repository's supported Node and Cypress versions, install from a committed lockfile, and keep Cypress as a project development dependency. Then I configure the application base URL, E2E spec discovery, support code, and isolation policy. The application must be started separately and become healthy before tests run. Local interactive mode helps author tests, while run mode suits automation. Reproducibility also depends on browser versions and CI resources, so installing the npm package alone is not the whole setup.

**Real-World Analogy or Example:** A repeatable laboratory needs calibrated equipment, labeled samples, and a known procedure before measurements are meaningful.

**Implementation Details:** Illustrative npm scripts only; no command is executed here. The app is assumed already available under the root contract.

```json
{
  "scripts": {
    "cy:open": "cypress open --e2e",
    "cy:run": "cypress run --e2e --browser chrome"
  }
}
```

<a id="t3-2-1"></a>
### Node.js

**Simplest Definition:** Node.js runs Cypress's project tooling, configuration, and server-side task handlers.

**How to Explain in an Interview:** Node is the JavaScript runtime used to install and launch Cypress and execute its configuration and task-side logic. It is distinct from the browser runtime where application interactions occur. I use a Node version supported by the chosen Cypress package and pin that version consistently for developers and CI. Browser globals such as document are unavailable in Node configuration, while filesystem APIs should not be imported into browser specs. Compatibility problems are best solved at this boundary, not by changing unrelated test timeouts.

**Real-World Analogy or Example:** Node is the backstage workshop; the browser is the stage where the application performs.

**Implementation Details:** A standalone Node tooling check, not a Cypress spec. Node built-ins need no third-party package; `@types/node` supplies TypeScript declarations when needed.

```js
// Tooling example evaluated by Node, never by cy.window().
const [major] = process.versions.node.split('.').map(Number)
if (!Number.isInteger(major)) throw new Error('Unrecognized Node runtime')
console.info({ nodeVersion: process.versions.node, platform: process.platform })
```

Compare this version with the selected release's installation requirements; the snippet deliberately invents no minimum.

<a id="t3-2-2"></a>
### npm

**Simplest Definition:** npm manages project dependencies, lockfiles, and scripts used to invoke Cypress consistently.

**How to Explain in an Interview:** I use npm to keep Cypress and related tooling versioned with the project instead of relying on an unknown global installation. The package manifest describes dependencies and scripts, while the lockfile records their resolved dependency graph. For an existing locked project, npm ci gives a clean, reproducible installation and fails on manifest disagreement. npm install is appropriate when intentionally changing dependencies. Scripts make local and CI entry points consistent, but they still depend on a compatible Node runtime and an available test browser.

**Real-World Analogy or Example:** The manifest is a shopping list; the lockfile records the exact ingredients used for a repeatable recipe.

**Implementation Details:** Documentation-only PowerShell commands for an already provisioned teaching project; these were not run.

```powershell
npm ci
if ($LASTEXITCODE -eq 0) { npm run cy:run }
```

Commit `package-lock.json`; do not put registry tokens in manifests or command history.

<a id="t3-2-3"></a>
### Install Cypress

**Simplest Definition:** Install Cypress as a project development dependency and make its matching test binary available.

**How to Explain in an Interview:** The npm package provides Cypress's project integration, but a working installation also needs the corresponding Cypress binary and operating-system prerequisites. I choose a tested version compatible with the project's Node and TypeScript setup, commit the lockfile, and use that same toolchain in CI. Corporate proxies or restricted downloads may require approved cache and certificate configuration. I do not bypass certificate validation or install an arbitrary newest release during every build. Installation verification is separate from proving that an application's tests pass.

**Real-World Analogy or Example:** Installing a printer driver does not prove that the correct printer is connected and ready.

**Implementation Details:** Example `package.json` fragment below shows the dependency role, not a recommended floating version. Replace the placeholder with an approved exact version before using it.

```json
{
  "devDependencies": {
    "cypress": "<approved-exact-version>",
    "typescript": "<compatible-exact-version>",
    "@types/node": "<compatible-exact-version>"
  }
}
```

Documentation-only commands after selecting real versions:

```powershell
npx --no-install cypress verify
if ($LASTEXITCODE -eq 0) { npx --no-install cypress open --e2e }
```

Verification checks Cypress's binary, not application correctness. No dependencies were installed for these notes.

<a id="t3-2-4"></a>
### Cypress Configuration

**Simplest Definition:** Cypress configuration controls test discovery, application URLs, timeouts, retries, and execution behavior.

**How to Explain in an Interview:** I treat configuration as an explicit execution contract, not a collection of switches that make red tests green. A base URL avoids repeated hosts, spec patterns define what runs, and isolation keeps tests independent. Command timeouts, request timeouts, and whole-test retries solve different problems. I adjust a targeted timeout only for a known bounded operation and investigate flaky behavior before adding retries. Environment-specific endpoints can be injected by CI, but secrets must remain outside source and ordinary test output.

**Real-World Analogy or Example:** A laboratory protocol sets measurement limits; extending every limit does not fix a broken instrument.

**Implementation Details:** Alternative configuration module; do not combine duplicate default exports. Test retries rerun a failed test, not just its failing assertion.

```ts
import { defineConfig } from 'cypress'

export default defineConfig({
  retries: { runMode: 1, openMode: 0 },
  defaultCommandTimeout: 4000,
  e2e: {
    baseUrl: 'http://localhost:3000',
    testIsolation: true,
    specPattern: 'cypress/e2e/**/*.cy.ts',
  },
})
```

<a id="t3-2-5"></a>
### cypress.config.ts

**Simplest Definition:** `cypress.config.ts` is a TypeScript module exporting the project's Cypress configuration.

**How to Explain in an Interview:** I use defineConfig to make configuration discoverable and type-checked by the editor. Browser test settings belong under the appropriate testing type, while Node event registration belongs in setupNodeEvents. That callback receives resolved configuration and can return deliberate changes; it is not a place to issue cy commands. TypeScript transpilation when Cypress loads configuration does not replace a separate type-checking step. I also align the project's module format and installed tooling so the same configuration loads consistently on developer machines and CI.

**Real-World Analogy or Example:** The file is the runner's wiring diagram, including the boundary between browser tests and Node handlers.

**Implementation Details:** Standalone replacement config. This task returns only a non-sensitive runtime fact; no browser commands are legal inside the Node callback.

```ts
import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    testIsolation: true,
    setupNodeEvents(on, config) {
      on('task', { nodeMajor: () => Number(process.versions.node.split('.')[0]) })
      return config
    },
  },
})
```

<a id="t3-2-6"></a>
### Test Folder Structure

**Simplest Definition:** A test folder structure separates executable specs, shared support code, fixtures, and generated artifacts.

**How to Explain in an Interview:** I organize specs around product behavior and keep reusable support code separate from test cases. Fixtures contain synthetic, stable input, while downloads, screenshots, and videos are generated artifacts with different retention needs. The configured spec pattern should discover only intended tests, not helpers. A support file can register shared commands, but hidden global hooks can make setup difficult to understand. I prefer a small structure with clear ownership over elaborate folder layers that add indirection without reducing duplication or clarifying responsibility.

**Real-World Analogy or Example:** A workshop separates instructions, reusable tools, raw materials, and finished inspection records.

**Implementation Details:** Illustrative paths only; no files are created by these notes.

```text
cypress.config.ts
cypress\
  e2e\
    tasks.cy.ts
  fixtures\
    tasks.json
  support\
    e2e.ts
    commands.ts
  downloads\
  screenshots\
  videos\
```

```ts
// cypress/support/e2e.ts — only if commands.ts actually exists.
import './commands'
```

Keep generated evidence out of fixture folders; apply an artifact retention policy rather than committing sensitive recordings.

<a id="t3-2-7"></a>
### Cypress Test Runner

**Simplest Definition:** The runner executes selected specs interactively or in automation and displays commands, assertions, and failures.

**How to Explain in an Interview:** I use open mode while developing tests because I can inspect the application, command log, snapshots, and browser console together. Run mode executes specs for automation and communicates success through process exit status and reports. The same test should work in both modes; a debugger pause or manual browser state must not be required. Differences often expose timing assumptions, browser-version drift, or incomplete setup. Artifacts help diagnosis, but a screenshot is evidence of one moment, not proof of the whole user journey.

**Real-World Analogy or Example:** Open mode is an interactive rehearsal; run mode is the repeatable inspection performed by CI.

**Implementation Details:** Documentation-only commands for a provisioned application and installed compatible Chrome. No recording to external services is enabled.

```powershell
npx --no-install cypress open --e2e
# Alternative, not an additional setup step:
npx --no-install cypress run --e2e --browser chrome --spec "cypress\e2e\tasks.cy.ts"
```

---

<a id="t3-3"></a>
## 3.3 Cypress Test Basics

**Simplest Definition:** Tests combine Mocha suites and hooks with Cypress commands to arrange state, perform behavior, and assert outcomes.

**How to Explain in an Interview:** I write a test as an independent behavior example with visible setup, one meaningful purpose, and assertions that prove the result. Mocha defines suite and test lifecycle, while Cypress manages the queued browser operations inside callbacks. I put repeatable state preparation in beforeEach rather than relying on a previous test. Commands yield values through chains, so ordinary synchronous assignments cannot capture their results. Concise tests are useful, but hiding essential setup behind excessive abstraction makes failures harder to understand and maintain.

**Real-World Analogy or Example:** Every driving test starts with its own prepared vehicle; it does not assume the previous candidate parked correctly.

**Implementation Details:** Complete suite using the root helper. Intercepts are reset between tests, so `openTasks()` registers them afresh.

```ts
describe('Task board', () => {
  beforeEach(() => { openTasks() })

  it('shows its heading', () => {
    cy.get('[data-cy="tasks-heading"]').should('have.text', 'Tasks')
  })

  it('shows both seeded tasks', () => {
    cy.get('[data-cy="task-row"]').should('have.length', 2)
  })
})
```

<a id="t3-3-1"></a>
### describe()

**Simplest Definition:** `describe()` groups related tests and scopes their lifecycle hooks.

**How to Explain in an Interview:** A describe block expresses a behavior area and gives its tests a useful context in reports. Nested suites inherit outer hooks, which helps share genuinely common preparation but can also create invisible setup if nesting becomes excessive. The suite callback runs when tests are registered, not as a browser test, so I do not issue cy commands directly in its body. I keep grouping shallow and use names that explain a product capability rather than grouping solely by implementation details or test file mechanics.

**Real-World Analogy or Example:** A chapter titled “Task board” contains independent examples for its heading and list behavior.

**Implementation Details:** Commands belong inside hooks or tests, not directly in `describe`'s registration callback.

```ts
describe('Task board navigation', () => {
  beforeEach(() => { openTasks() })
  it('exposes the task route', () => {
    cy.get('[data-cy="tasks-link"]').should('have.attr', 'href', '/tasks')
  })
})
```

<a id="t3-3-2"></a>
### it()

**Simplest Definition:** `it()` declares one executable test with a descriptive title and callback.

**How to Explain in an Interview:** I name an it block after an observable outcome, so a failed report explains what behavior broke. One test can have several related assertions if they prove the same scenario, but unrelated journeys deserve separate tests. The callback queues Cypress commands and should not be marked async merely to await those commands. Each test arranges its own prerequisites and should pass when selected alone. Smaller tests improve diagnosis, while overly tiny tests that repeat expensive setup without clarifying behavior can waste execution time.

**Real-World Analogy or Example:** “Shows two seeded tasks” is an actionable inspection result; “test number three” is not.

**Implementation Details:** Complete independent test; no dependency on another test's navigation or browser state.

```ts
it('shows two seeded tasks in response order', () => {
  openTasks()
  cy.get('[data-cy="task-title"]').should(($titles) => {
    expect([...$titles].map((el) => el.textContent)).to.deep.equal([
      'Review selectors', 'Check assertions',
    ])
  })
})
```

<a id="t3-3-3"></a>
### before()

**Simplest Definition:** `before()` runs once before the tests in its suite.

**How to Explain in an Interview:** I reserve before for preparation that genuinely belongs to the suite, such as loading immutable reference data. It is not a reliable place to establish browser state that later tests assume survives, because test isolation clears the page, cookies, and supported web storage between tests. Aliases and intercepts also reset per test. Shared backend data can introduce ordering and parallelism problems even when setup runs only once. If a failed setup must be repeated for each attempt, beforeEach is usually the better lifecycle boundary.

**Real-World Analogy or Example:** Print the reference checklist once, but prepare a clean examination desk for every candidate.

**Implementation Details:** Root fixture JSON is assumed. The plain reference data is suite-local; each test still gets fresh browser setup. Never mutate the shared array.

```ts
describe('Task reference data', () => {
  let reference: DemoTask[]
  before(() => {
    cy.fixture<DemoTask[]>('tasks').then((rows) => { reference = rows })
  })
  beforeEach(() => { openTasks() })
  it('renders the reference count', () => {
    cy.get('[data-cy="task-row"]').should('have.length', reference.length)
  })
})
```

<a id="t3-3-4"></a>
### beforeEach()

**Simplest Definition:** `beforeEach()` runs before every test in its scope and is suitable for repeatable test preparation.

**How to Explain in an Interview:** I use beforeEach to establish the state every test needs, including test data, intercepts, authentication when relevant, and navigation. This makes tests independent of execution order and supports running one test during debugging. With test retries, beforeEach is rerun for the test attempt, so setup should be idempotent and safe to repeat. The cost is repeated work, which I manage through focused fixtures and validated session caching rather than by disabling isolation. Hidden global setup should remain small and unsurprising.

**Real-World Analogy or Example:** Reset a chessboard before each game instead of continuing from whichever position the last player left.

**Implementation Details:** `openTasks()` registers the intercept before `cy.visit()` triggers the request.

```ts
describe('Independent task views', () => {
  beforeEach(() => { openTasks() })
  it('has a visible list', () => {
    cy.get('[data-cy="task-list"]').should('be.visible')
  })
  it('has the expected total', () => {
    cy.get('[data-cy="task-count"]').should('have.text', '2')
  })
})
```

<a id="t3-3-5"></a>
### after()

**Simplest Definition:** `after()` runs once after a suite's tests and can perform nonessential suite-level finalization.

**How to Explain in an Interview:** I use after sparingly for optional suite-level reporting or cleanup that is safe if skipped. It cannot be the only mechanism that guarantees a clean next run, because a crash, interruption, or early failure may prevent cleanup from happening. Browser isolation also does not roll back server-side changes. For real resources I prefer uniquely owned test data and idempotent preparation before tests, with bounded cleanup as a secondary safeguard. I avoid placing important assertions exclusively in teardown, where failures obscure the actual scenario.

**Real-World Analogy or Example:** Recycling the workshop's paper at closing is useful, but tomorrow's safety checks cannot depend on it.

**Implementation Details:** Optional, synthetic suite summary. This write is illustrative only and is not required for later tests to pass.

```ts
describe('Task smoke summary', () => {
  it('renders the board', () => {
    openTasks()
    cy.get('[data-cy="task-list"]').should('be.visible')
  })
  after(() => {
    cy.writeFile('cypress\\results\\task-smoke.json', { suiteCompleted: true })
  })
})
```

The marker means the hook ran, not that every test passed; use the runner's results for verdicts.

<a id="t3-3-6"></a>
### afterEach()

**Simplest Definition:** `afterEach()` runs after each test and can collect per-test evidence or supplementary cleanup.

**How to Explain in an Interview:** I use afterEach for small diagnostic actions that should follow each completed attempt, such as capturing extra evidence for a failure. It is not a substitute for arranging clean state before a test, and it may not run after process termination. Mocha's dynamic test context requires a function callback when accessing this.currentTest, so an arrow function is inappropriate there. Diagnostic failures can mask the original problem, and screenshots may expose sensitive information, so I keep collection deliberate, synthetic, and subject to retention rules.

**Real-World Analogy or Example:** A mechanic photographs a failed inspection before moving on, but still prepares the next vehicle independently.

**Implementation Details:** Suite-scope hook; the teaching board contains no sensitive information. Automatic failure screenshots already exist in run mode, so this is optional extra evidence.

```ts
afterEach(function () {
  if (this.currentTest?.state === 'failed') {
    cy.screenshot('task-board-extra-context', { capture: 'viewport' })
  }
})
```

<a id="t3-3-7"></a>
### cy.visit()

**Simplest Definition:** `cy.visit()` navigates the application browser to a URL and waits for the page load lifecycle.

**How to Explain in an Interview:** I use visit to enter the application at a deliberate route, usually relative to the configured base URL. A completed page load does not imply that asynchronous data fetching or client rendering is finished, so I register intercepts first and assert application readiness afterward. Visit is a navigation action, not a retryable DOM query. Cross-origin navigation has separate rules, and HTTP failures normally fail the command. I do not disable those failures globally just to reach an error page without understanding the intended behavior.

**Real-World Analogy or Example:** Opening a shop's door does not mean the staff has finished preparing your order.

**Implementation Details:** Independent version of root setup, with no preceding `openTasks()` call.

```ts
cy.intercept('GET', '/api/tasks', {
  statusCode: 200, body: demoTasks,
}).as('loadTasks')
cy.visit('/tasks', { qs: { status: 'open' } })
cy.wait('@loadTasks')
cy.get('[data-cy="task-row"]').should('have.length', 2)
```

<a id="t3-3-8"></a>
### cy.get()

**Simplest Definition:** `cy.get()` queries elements using a selector, or retrieves a previously defined alias.

**How to Explain in an Interview:** I use get with stable selectors that describe testing intent, such as data attributes, rather than generated styling classes or brittle DOM positions. A DOM query retries with its linked assertions until the condition passes or times out. It yields a jQuery collection through the command chain, not a synchronous element. Actions can cause rerenders, so I query again before checking a changed state rather than keeping stale elements. Alias retrieval is useful too, but aliases are scoped to a test and are reset afterward.

**Real-World Analogy or Example:** A labeled shelf is easier to find reliably than “the third shelf from whichever door you entered.”

**Implementation Details:** Scope by stable row identity before traversing descendants.

```ts
openTasks()
cy.get('[data-cy="task-row"][data-id="t-1"]')
  .find('[data-cy="task-title"]')
  .should('have.text', 'Review selectors')
```

---

<a id="t3-4"></a>
## 3.4 Cypress Assertions

**Simplest Definition:** Assertions state expected conditions about the DOM, values, network responses, or navigation.

**How to Explain in an Interview:** Assertions are the evidence that a test verified behavior rather than merely performed steps. I distinguish retryable assertions attached to Cypress queries from immediate Chai assertions on values already available in a callback. For changing DOM state I prefer should, with pure callbacks when several conditions must hold together. For a fixed response object I use expect or assert inside then. Overly broad negative checks can pass before loading begins, so I first establish a positive readiness condition and then verify the intended final state.

**Real-World Analogy or Example:** A delivery test checks the recipient and contents, not merely that the courier started driving.

**Implementation Details:** The callback only reads the yielded collection and asserts; it schedules no commands and performs no mutations.

```ts
openTasks()
cy.get('[data-cy="task-row"]').should(($rows) => {
  expect($rows).to.have.length(2)
  expect($rows.eq(0)).to.have.attr('data-id', 't-1')
})
```

<a id="t3-4-1"></a>
### should()

**Simplest Definition:** `.should()` attaches a retryable assertion to the current Cypress subject.

**How to Explain in an Interview:** Should is my default for conditions that may become true as the application updates. Cypress can rerun the linked queries and assertion callback, so the callback must only inspect values and make assertions. I never click, issue requests, change state, or enqueue cy commands inside it. A callback's return value is ignored for subject transformation; then is the appropriate tool for one-time work. Some string chainers change the yielded subject, so I avoid assuming that every assertion preserves an element for later actions.

**Real-World Analogy or Example:** Check the departure board repeatedly until both the gate and status are correct, without rebooking the flight on every check.

**Implementation Details:** Multiple related conditions retry together against fresh query results.

```ts
openTasks()
cy.get('[data-cy="task-list"]').should(($list) => {
  expect($list).to.be.visible
  expect($list.find('[data-cy="task-row"]')).to.have.length(2)
})
```

<a id="t3-4-2"></a>
### expect()

**Simplest Definition:** `expect()` is Chai's expression-style assertion API for values available at the time it executes.

**How to Explain in an Interview:** Expect gives readable assertions about plain values, objects, and jQuery collections. It executes immediately when JavaScript reaches it; it does not independently poll the application. Inside then it runs once, which suits a completed response or a calculation. Inside a pure should callback the surrounding Cypress mechanism may rerun it. I choose deep equality for object content and normal equality for primitives or identity. Good assertion messages explain the business expectation, rather than simply repeating a long technical expression from the implementation.

**Real-World Analogy or Example:** Once a receipt arrives, compare its fixed total with the expected amount.

**Implementation Details:** `openTasks()` yields an interception; `.then()` observes that completed exchange once.

```ts
openTasks().then(({ response }) => {
  expect(response, 'task response').to.exist
  expect(response!.statusCode, 'successful task fetch').to.equal(200)
  expect(response!.body, 'seeded task payload').to.deep.equal(demoTasks)
})
```

<a id="t3-4-3"></a>
### assert()

**Simplest Definition:** `assert()` exposes Chai's function-style assertions such as `strictEqual` and `deepEqual`.

**How to Explain in an Interview:** Assert and expect are alternative assertion styles backed by Chai, not different synchronization engines. I use assert when a function-oriented style matches the team's conventions or makes a particular check clearer. These assertions run immediately, so checking evolving UI state inside then can still be premature. A should callback supplies retry behavior when needed, provided it stays pure. Consistency matters more than mixing styles for novelty, and explicit messages should identify the expected business condition when values alone would be ambiguous.

**Real-World Analogy or Example:** Two inspectors can use a checklist or a sentence-style report while checking the same parcel.

**Implementation Details:** Immediate assertions are appropriate for the fixed seeded response.

```ts
openTasks().then(({ response }) => {
  assert.isDefined(response, 'a response was received')
  assert.strictEqual(response!.statusCode, 200, 'task fetch succeeded')
  assert.deepEqual(response!.body, demoTasks, 'task content matches the seed')
})
```

<a id="t3-4-4"></a>
### Chai Assertions

**Simplest Definition:** Chai provides the assertion vocabulary; Cypress includes DOM and spy-oriented assertion integrations as well.

**How to Explain in an Interview:** Chai supplies checks for equality, types, inclusion, lengths, and object structure. Cypress also includes integrations such as Chai-jQuery for DOM properties and Sinon-Chai for spies. I match the assertion to the subject rather than using a string comparison for everything. Chai itself does not wait for application state; Cypress queries and should provide that coordination. I avoid importing another Chai version unnecessarily because incompatible global types and assertion plugins can create confusing differences between editor behavior and actual execution.

**Real-World Analogy or Example:** Use a ruler for length and a scale for weight; both are measurements, but the instrument must fit the subject.

**Implementation Details:** DOM assertion and JavaScript-array assertion deliberately use different subjects.

```ts
openTasks()
cy.get('[data-cy="task-list"]').should('be.visible')
cy.get('[data-cy="task-title"]').should(($titles) => {
  const names = [...$titles].map((el) => el.textContent)
  expect(names).to.include('Review selectors')
  expect(names).to.have.length(2)
})
```

<a id="t3-4-5"></a>
### Equality Assertions

**Simplest Definition:** Equality assertions distinguish primitive or reference equality from structural equality of arrays and objects.

**How to Explain in an Interview:** I use equal or eq for primitive values and object identity, and deep.equal when object or array content is the contract. Two separately created objects with identical fields are not reference-equal. For DOM elements I assert text, value, or attributes rather than comparing the element object with a string. Exact text checks detect unwanted extra content, while inclusion checks intentionally allow it. I choose that strictness based on product behavior so tests catch real regressions without coupling to irrelevant presentation details.

**Real-World Analogy or Example:** Two printed tickets can have identical details without being the same physical ticket.

**Implementation Details:** The pure callback extracts stable row IDs and compares array content in order.

```ts
openTasks()
cy.get('[data-cy="task-count"]').should('have.text', '2')
cy.get('[data-cy="task-row"]').should(($rows) => {
  const ids = [...$rows].map((el) => el.getAttribute('data-id'))
  expect(ids).to.deep.equal(['t-1', 't-2'])
})
```

<a id="t3-4-6"></a>
### Visibility Assertions

**Simplest Definition:** Visibility assertions check whether a matched element is displayed, which differs from existence or interactability.

**How to Explain in an Interview:** I separate existence, visibility, and actionability. An element can exist in the DOM while hidden, and a visible element can still be covered or disabled. Be.visible is not a complete guarantee that a user can click successfully; action commands perform further checks. Not.exist means no matching DOM element remains, whereas not.be.visible expects a hidden element. Negative checks can pass too early, so I establish a loaded state first. For collections, I avoid assuming one visibility assertion proves every member is visible.

**Real-World Analogy or Example:** A product may be in the stockroom, visible behind glass, or actually available to pick up; those are different conditions.

**Implementation Details:** Root contract removes the loader. `.each()` schedules a separate assertion for every current row.

```ts
openTasks()
cy.get('[data-cy="task-row"]').should('have.length', 2)
cy.get('[data-cy="loading"]').should('not.exist')
cy.get('[data-cy="task-row"]').each(($row) => {
  cy.wrap($row).should('be.visible')
})
```

<a id="t3-4-7"></a>
### URL Assertions

**Simplest Definition:** URL assertions verify navigation by checking the whole URL or its individual location components.

**How to Explain in an Interview:** I assert navigation using the part of the URL that expresses the requirement. Pathname checks avoid coupling a test to an environment hostname, while origin checks are important when a security boundary matters. Query parameters should be parsed rather than checked with ambiguous substrings or assumptions about ordering. A URL change alone does not prove that the destination rendered correctly, so I also assert a page-specific element. Cypress location queries retry as navigation settles, unlike reading window.location synchronously before queued commands finish.

**Real-World Analogy or Example:** Verify both the street address and the shop sign rather than assuming that arriving on the right street is sufficient.

**Implementation Details:** Standalone navigation setup using root data; parse the query in a pure callback.

```ts
cy.intercept('GET', '/api/tasks', { body: demoTasks }).as('tasks')
cy.visit('/tasks?status=open')
cy.wait('@tasks')
cy.location('pathname').should('eq', '/tasks')
cy.location('search').should((search) => {
  expect(new URLSearchParams(search).get('status')).to.equal('open')
})
cy.get('[data-cy="tasks-heading"]').should('have.text', 'Tasks')
```

**Official references:** [How Cypress works](https://docs.cypress.io/app/core-concepts/introduction-to-cypress), [retry-ability](https://docs.cypress.io/app/core-concepts/retry-ability), [installation requirements](https://docs.cypress.io/app/get-started/install-cypress), [configuration](https://docs.cypress.io/app/references/configuration), [assertions](https://docs.cypress.io/app/references/assertions), [TypeScript support](https://docs.cypress.io/app/tooling/typescript-support), and [test isolation](https://docs.cypress.io/app/core-concepts/test-isolation). Consult the documentation corresponding to your installed release.
