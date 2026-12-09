Notes are prepared by Harshal Dhake

<pre>
<a href="#t4">4. CYPRESS INTERMEDIATE</a>
│   │
│   ├── <a href="#t4-1">4.1 Element Interaction</a>
│   │   ├── <a href="#t4-1-1">click()</a>
│   │   ├── <a href="#t4-1-2">type()</a>
│   │   ├── <a href="#t4-1-3">clear()</a>
│   │   ├── <a href="#t4-1-4">check()</a>
│   │   ├── <a href="#t4-1-5">uncheck()</a>
│   │   ├── <a href="#t4-1-6">select()</a>
│   │   ├── <a href="#t4-1-7">trigger()</a>
│   │   └── <a href="#t4-1-8">scrollIntoView()</a>
│   │
│   ├── <a href="#t4-2">4.2 Element Selection</a>
│   │   ├── <a href="#t4-2-1">cy.get()</a>
│   │   ├── <a href="#t4-2-2">cy.contains()</a>
│   │   ├── <a href="#t4-2-3">find()</a>
│   │   ├── <a href="#t4-2-4">parent()</a>
│   │   ├── <a href="#t4-2-5">children()</a>
│   │   ├── <a href="#t4-2-6">first()</a>
│   │   ├── <a href="#t4-2-7">last()</a>
│   │   ├── <a href="#t4-2-8">eq()</a>
│   │
│   ├── <a href="#t4-3">4.3 Cypress Commands</a>
│   │   ├── <a href="#t4-3-1">cy.wrap()</a>
│   │   ├── <a href="#t4-3-2">cy.then()</a>
│   │   ├── <a href="#t4-3-3">cy.each()</a>
│   │   ├── <a href="#t4-3-4">cy.wait()</a>
│   │   ├── <a href="#t4-3-5">cy.reload()</a>
│   │   ├── <a href="#t4-3-6">cy.url()</a>
│   │   ├── <a href="#t4-3-7">cy.location()</a>
│   │   └── <a href="#t4-3-8">cy.task()</a>
│   │
│   ├── <a href="#t4-4">4.4 Fixtures and Test Data</a>
│   │   ├── <a href="#t4-4-1">Fixtures</a>
│   │   ├── <a href="#t4-4-2">JSON Test Data</a>
│   │   ├── <a href="#t4-4-3">cy.fixture()</a>
│   │   ├── <a href="#t4-4-4">cy.readFile()</a>
│   │   ├── <a href="#t4-4-5">cy.writeFile()</a>
│   │   └── <a href="#t4-4-6">Data-Driven Testing</a>
│   │
│   └── <a href="#t4-5">4.5 Custom Commands</a>
│       ├── <a href="#t4-5-1">Cypress.Commands.add()</a>
│       ├── <a href="#t4-5-2">Reusable Commands</a>
│       ├── <a href="#t4-5-3">Login Commands</a>
│       ├── <a href="#t4-5-4">TypeScript Declarations</a>
│       └── <a href="#t4-5-5">Command Best Practices</a>
│
</pre>

> **Scope:** Independent Cypress TypeScript study examples, not an installed test project. No application, browser, file, task, or command was executed. Use a supported Cypress release and compatible Node.js/TypeScript tooling. Unless a complete suite, support module, or configuration is shown, put each spec fragment inside its own `it()` callback. Do not concatenate the alternatives.
>
> **Synthetic application contract:** `baseUrl` is `http://localhost:3000` with `testIsolation: true`. `/tasks` makes one uncached browser `GET /api/tasks`, then renders `ul[data-cy="task-list"]` with two direct `li[data-cy="task-row"]` children in response order. Each row has `data-id` and a `[data-cy="task-title"]` descendant.
>
> `/lab` contains `form[data-cy="profile-form"]`, `[data-cy="display-name"]` initially `Demo`, an unchecked checkbox `[data-cy="newsletter"]`, a checked checkbox `[data-cy="terms"]`, and a native select `[data-cy="country"]` with empty, `IN`, and `GB` values. Its `Save` button has `[data-cy="save-profile"]` and sets `[data-cy="save-status"]` to `Saved` after the fake save. A range input `[data-cy="volume"]` updates `[data-cy="volume-output"]` on `input`. The Save button is below the initial viewport, and `[data-cy="lab-heading"]` reads `Profile lab`.
>
> The local test-only API `POST /__test/login` accepts `{role: "reader" | "editor"}`, sets a host-only HttpOnly session cookie, and returns 204. `GET /api/me` returns `{role}` with 200 or 401 when unauthenticated. This credential-free setup endpoint is an isolated fake-app capability, **never a production authentication bypass**.

<a id="t4"></a>
# 4. CYPRESS INTERMEDIATE

**Simplest Definition:** Intermediate Cypress testing combines reliable browser interactions, precise queries, controlled data, and small reusable commands.

**How to Explain in an Interview:** I build tests around observable behavior, not a sequence of clicks that happens to complete. Cypress queues commands, linked queries can retry, and actions execute once after actionability checks. I re-query after actions that may rerender the page. The trade-off is useful automatic synchronization versus needing to understand subjects and retry boundaries. I keep fixtures and backend state independent between tests and use helpers only when they make the scenario clearer without hiding assertions or failures.

**Real-World Analogy or Example:** A checklist verifies the saved profile, not merely that the inspector touched the Save button.

**Implementation Details:** Shared spec-local fixture for examples that call `openTasks()`:

```ts
/// <reference types="cypress" />
type DemoTask = { id: string; title: string; done: boolean }
const demoTasks: DemoTask[] = [
  { id: 't-1', title: 'Review selectors', done: false },
  { id: 't-2', title: 'Check assertions', done: true },
]

function openTasks() {
  cy.intercept(
    { method: 'GET', pathname: '/api/tasks' },
    {
      statusCode: 200,
      body: Cypress._.cloneDeep(demoTasks),
      headers: { 'cache-control': 'no-store' },
    },
  ).as('tasks')
  cy.visit('/tasks')
  return cy.wait('@tasks')
}

it('renders both known tasks', () => {
  openTasks()
  cy.get('[data-cy="task-row"]').should('have.length', 2)
})
```

```mermaid
flowchart LR
    A[Arrange independent data] --> Q[Query current DOM]
    Q --> I[Action after actionability checks]
    I --> R[Re-query observable result]
    R --> V[Retryable assertion within a bound]
```

---

<a id="t4-1"></a>
## 4.1 Element Interaction

**Simplest Definition:** Interaction commands change the browser state in ways appropriate to the target control.

**How to Explain in an Interview:** I choose click, type, check, or select based on the actual HTML element and intended user behavior. Cypress waits for actionability, but a completed action is not proof of a successful workflow. The trade-off is convenient synchronization versus misuse of force or synthetic events to bypass a real defect. I re-query after state-changing actions and assert the resulting value or visible outcome. I keep actions out of retryable should callbacks so they are not repeated unintentionally.

**Real-World Analogy or Example:** Operate the correct switch, then verify the machine's result.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="display-name"]').clear()
cy.get('[data-cy="display-name"]').type('Demo Learner')
cy.get('[data-cy="save-profile"]').click()
cy.get('[data-cy="save-status"]').should('have.text', 'Saved')
```

<a id="t4-1-1"></a>
### click()

**Simplest Definition:** `click()` performs a browser click on an actionable element.

**How to Explain in an Interview:** I click a stable, specific target and then verify the effect rather than asserting only that the command finished. Cypress checks conditions such as visibility and coverage before the action. The trade-off is realistic interaction versus occasionally needing to understand animation or rerender timing. I avoid force as a default because it can conceal an overlay or disabled workflow. A click executes once; I use a fresh query for the result instead of relying on an element reference that the application may replace.

**Real-World Analogy or Example:** Press Save and wait for confirmation instead of assuming the press stored the form.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="save-profile"]').should('be.enabled').click()
cy.get('[data-cy="save-status"]').should('have.text', 'Saved')
```

Do not add another click inside `.should()` to make a slow save appear reliable.

<a id="t4-1-2"></a>
### type()

**Simplest Definition:** `type()` enters text and supported key sequences into an appropriate editable element.

**How to Explain in an Interview:** I use type when keyboard input itself matters and assert the resulting value. Special sequences such as enter are interpreted by default, so literal braces require an explicit choice. The trade-off is user-like event behavior versus input timing and control restrictions. I use keyboard-specific commands supported by the installed release when navigation keys require them, and I do not set a DOM value directly while claiming to have tested typing. Sensitive values need careful log and artifact handling.

**Real-World Analogy or Example:** Filling a form through the keyboard differs from editing its internal data object.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="display-name"]').clear()
cy.get('[data-cy="display-name"]').type('Demo {team}', {
  parseSpecialCharSequences: false,
})
cy.get('[data-cy="display-name"]').should('have.value', 'Demo {team}')
```

The value is synthetic, not a credential.

<a id="t4-1-3"></a>
### clear()

**Simplest Definition:** `clear()` removes text from a supported input or textarea.

**How to Explain in an Interview:** I clear a field when the scenario requires replacing an existing value rather than appending to it. The command performs interaction and may trigger validation or rerendering, so I query again before the next action. The trade-off is explicit user intent versus assuming every control is a normal text box. Custom editors may need their own supported interaction. I assert emptiness or the final replacement and do not confuse clearing a field with successfully saving the cleared value.

**Real-World Analogy or Example:** Erase the previous answer before writing the new one.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="display-name"]').should('have.value', 'Demo').clear()
cy.get('[data-cy="display-name"]').should('have.value', '')
```

Required-field validation and persistence are separate behaviors to test.

<a id="t4-1-4"></a>
### check()

**Simplest Definition:** `check()` selects a native checkbox or radio control.

**How to Explain in an Interview:** I prefer check to a blind click when the desired outcome is selected state. It expresses intent and avoids accidentally toggling an already selected checkbox off. The trade-off is clear semantics versus only supporting the appropriate native controls. A custom visual toggle may use different accessible behavior. I verify checked state and any consequential UI or request when relevant. Programmatically selecting a hidden control with force should not be used to conceal that the visible control is unusable.

**Real-World Analogy or Example:** Mark the requested option, regardless of its prior state.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="newsletter"]').check()
cy.get('[data-cy="newsletter"]').should('be.checked')
```

This verifies the control state, not backend subscription persistence.

<a id="t4-1-5"></a>
### uncheck()

**Simplest Definition:** `uncheck()` clears the selected state of a native checkbox.

**How to Explain in an Interview:** I use uncheck when the required outcome is not selected, rather than relying on a toggle click. Radios do not support ordinary uncheck semantics because choosing another radio changes the group. The trade-off is an explicit state action versus assuming a custom widget behaves like a native checkbox. I query again to verify the result and test any required validation separately. A checked-state assertion alone does not establish that the user's preference was saved or respected after reload.

**Real-World Analogy or Example:** Remove the mark from an optional box without accidentally selecting it.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="terms"]').should('be.checked').uncheck()
cy.get('[data-cy="terms"]').should('not.be.checked')
```

The fixture starts this checkbox checked so the scenario has a meaningful transition.

<a id="t4-1-6"></a>
### select()

**Simplest Definition:** `select()` chooses options in a native HTML select element.

**How to Explain in an Interview:** I select a stable option value when possible and verify the resulting value. Labels may be localized, while indexes can change when options are reordered. The trade-off is concise native-control handling versus not covering custom dropdowns rendered as buttons and lists. Those need their actual user interaction. I also verify that options are available and permitted rather than bypassing disabled behavior. Selecting a country is only one part of a workflow; dependent validation and persistence need their own assertions.

**Real-World Analogy or Example:** Choose an approved item from the actual form's menu.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="country"]').select('IN')
cy.get('[data-cy="country"]').should('have.value', 'IN')
```

Use the fake app's declared native select, not an unrelated JavaScript dropdown.

<a id="t4-1-7"></a>
### trigger()

**Simplest Definition:** `trigger()` dispatches a named event on an element.

**How to Explain in an Interview:** I use trigger for a focused event-handling test when a higher-level interaction does not fit. It does not automatically reproduce the browser's complete native behavior or the full pointer sequence of drag and drop. The trade-off is controlled event stimulation versus realism. I set any required state deliberately and verify the observed application result, labeling the test accurately. I do not use synthetic events to claim that native file dialogs or real pointer interactions were exercised.

**Real-World Analogy or Example:** Sending a sensor signal tests its handler, not the physical mechanism that normally creates it.

**Implementation Details:** The fake range control reads its value on `input`.

```ts
cy.visit('/lab')
cy.get('[data-cy="volume"]').invoke('val', '70').trigger('input')
cy.get('[data-cy="volume-output"]').should('have.text', '70')
```

This is a handler-level test, not a real mouse drag across a slider.

<a id="t4-1-8"></a>
### scrollIntoView()

**Simplest Definition:** `scrollIntoView()` brings an element into the relevant scrollable viewport.

**How to Explain in an Interview:** Cypress actions already perform useful scrolling, but I use an explicit scroll when reaching a section is part of the scenario. The trade-off is readability versus unnecessary positioning steps and stale subjects after layout changes. I re-query the target after scrolling and verify the intended result, not a screenshot's apparent position. Being in view does not guarantee that an overlay is absent or that a user can act on the element, so ordinary actionability remains important.

**Real-World Analogy or Example:** Move to the right part of a long form before using its controls.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="save-profile"]').scrollIntoView()
cy.get('[data-cy="save-profile"]').should('be.visible').click()
cy.get('[data-cy="save-status"]').should('have.text', 'Saved')
```

---

<a id="t4-2"></a>
## 4.2 Element Selection

**Simplest Definition:** Element selection identifies the current DOM nodes that represent the intended user target.

**How to Explain in an Interview:** I prefer stable test attributes or meaningful accessible text over incidental layout and generated classes. I scope queries to a known component and assert expected cardinality before using positional selection. The trade-off is robust intent versus coupling tests to an explicit selector contract that must be maintained. Queries should retry current state rather than capture an element long before an action. A selector returning something is not enough; it must return the correct and uniquely intended target.

**Real-World Analogy or Example:** Find the correct labeled drawer, not whichever drawer happens to be first today.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-list"]')
  .find('[data-id="t-1"] [data-cy="task-title"]')
  .should('have.text', 'Review selectors')
```

<a id="t4-2-1"></a>
### cy.get()

**Simplest Definition:** `cy.get()` queries elements by selector or retrieves an alias according to Cypress's subject rules.

**How to Explain in an Interview:** I use get to establish a fresh query against the current document or the active within scope. It yields a jQuery collection through the chain, not a synchronous element return. The trade-off is retryable selection versus needing precise selectors and context. I assert count where uniqueness matters and avoid storing DOM references across rerenders. Stable data attributes make tests resilient to styling changes, but their meaning still needs agreement with the application.

**Real-World Analogy or Example:** Ask for the current drawer labeled task-list instead of holding yesterday's drawer reference.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-list"]').should('have.length', 1)
cy.get('[data-cy="task-row"]').should('have.length', 2)
```

<a id="t4-2-2"></a>
### cy.contains()

**Simplest Definition:** `cy.contains()` finds an element containing specified text, optionally constrained by a selector or scope.

**How to Explain in an Interview:** I use visible text when it expresses the requirement, such as a Save button's label. I constrain the element type or component to avoid matching unrelated ancestors or duplicate labels. The trade-off is user-oriented selection versus localization and copy changes. Contains is not always an exact-text match, so an anchored regular expression can express exactness. I still distinguish finding text from proving an enabled actionable target and verify the result after the action.

**Real-World Analogy or Example:** Ask for the Save button in the profile form, not any page text mentioning saving.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.get('[data-cy="profile-form"]').contains('button', /^Save$/).click()
cy.get('[data-cy="save-status"]').should('have.text', 'Saved')
```

<a id="t4-2-3"></a>
### find()

**Simplest Definition:** `find()` queries descendants of the current element subject.

**How to Explain in an Interview:** I use find when a component boundary makes the target unambiguous. It searches descendants, not the subject itself, and linked queries can retry with the assertion. The trade-off is useful scoping versus coupling to unnecessary DOM nesting. I prefer a meaningful container and target contract rather than long chains through anonymous divs. If an action replaces the container, I establish a fresh query before continuing instead of assuming the old subject remains connected.

**Real-World Analogy or Example:** Search inside the chosen folder rather than across the entire archive.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-list"]')
  .find('[data-cy="task-title"]')
  .should('have.length', 2)
```

<a id="t4-2-4"></a>
### parent()

**Simplest Definition:** `parent()` selects the immediate parent of the current subject, optionally filtered by selector.

**How to Explain in an Interview:** I use parent only when the immediate relationship is part of the component contract. It differs from closest, which walks upward to a matching ancestor, and from parents, which can return several ancestors. The trade-off is concise traversal versus brittle assumptions about wrapper elements. I avoid stacking parent calls just to reach a distant section. A stable container selector often expresses the intent better and survives harmless markup changes.

**Real-World Analogy or Example:** Move from one file to its containing folder, not an unspecified cabinet several levels up.

**Implementation Details:** The declared task rows are direct children of the list.

```ts
openTasks()
cy.get('[data-cy="task-row"][data-id="t-1"]')
  .parent('[data-cy="task-list"]')
  .should('have.length', 1)
```

If that relationship is not a requirement, query the list directly.

<a id="t4-2-5"></a>
### children()

**Simplest Definition:** `children()` selects immediate child elements rather than all descendants.

**How to Explain in an Interview:** I use children for an intentional direct-child contract, such as list rows inside one list. It avoids accidentally counting nested list items but depends on the specified structure. The trade-off is precise cardinality versus fragility if harmless wrappers are introduced. I distinguish it from find and choose based on meaning rather than whichever makes a test pass. I also check that loaded data is complete before drawing conclusions from the first observed set of children.

**Real-World Analogy or Example:** Count the folders directly in one drawer, not every paper inside them.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-list"]')
  .children('li[data-cy="task-row"]')
  .should('have.length', 2)
```

<a id="t4-2-6"></a>
### first()

**Simplest Definition:** `first()` narrows a collection to its first element.

**How to Explain in an Interview:** I use first only when ordering is part of the requirement or fixture contract. Otherwise it can hide an ambiguous selector by choosing an arbitrary match. The trade-off is concise positional checks versus coupling to order that may change. I first establish the expected collection or loading state and then verify the relevant content. For a known item identity I prefer a stable key selector, especially when sorting, filtering, or virtualization can reorder or recycle rows.

**Real-World Analogy or Example:** The first numbered ticket matters only when the queue's order is defined.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-row"]').should('have.length', 2)
  .first().find('[data-cy="task-title"]')
  .should('have.text', 'Review selectors')
```

The fixture explicitly fixes response and rendering order.

<a id="t4-2-7"></a>
### last()

**Simplest Definition:** `last()` narrows a collection to its final element.

**How to Explain in an Interview:** I use last for a defined ordering requirement, not as a substitute for an item's identity. A page may render an initial subset and append more rows, so observing a last element too early can mislead. The trade-off is readable ordering assertions versus dependence on complete loading and stable sort semantics. I assert the expected size or a meaningful completion signal first. For append workflows I also verify the new item's identity and content rather than assuming anything last must be new.

**Real-World Analogy or Example:** The final page is known only after the complete packet has arrived.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-row"]').should('have.length', 2)
  .last().should('have.attr', 'data-id', 't-2')
```

<a id="t4-2-8"></a>
### eq()

**Simplest Definition:** `eq()` selects a zero-based position from a yielded collection.

**How to Explain in an Interview:** I use eq when the position itself is the behavior being tested, such as the second row in an explicitly sorted fixture. It is not a safe default for generated or unstable lists. The trade-off is precise positional intent versus brittle coupling to order and rendering completeness. I check cardinality first and prefer stable IDs for ordinary item interactions. I also distinguish jQuery collection indexing from a CSS selector's own indexing rules, which can use different conventions.

**Real-World Analogy or Example:** Index one means the second ticket, but only in a defined queue.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-row"]').should('have.length', 2)
  .eq(1).find('[data-cy="task-title"]')
  .should('have.text', 'Check assertions')
```

---

<a id="t4-3"></a>
## 4.3 Cypress Commands

**Simplest Definition:** Cypress commands move values and browser operations through the framework's managed queue.

**How to Explain in an Interview:** I distinguish retryable queries from one-time callbacks and actions. Values are consumed through yielded subjects rather than synchronous variables, and Cypress chains are not ordinary promises. The trade-off is coordinated browser behavior versus learning queue and subject semantics. I keep retryable callbacks free of effects, use network aliases for meaningful synchronization, and move Node-only work through registered tasks. I do not mix await or Promise.all with queued Cypress commands to make them run in parallel.

**Real-World Analogy or Example:** A stage manager executes queued cues in order while passing results to the next cue.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-row"]').its('length').then((count) => {
  expect(count).to.equal(2)
})
```

For dynamic state, prefer a linked retryable should assertion rather than a one-time then check.

<a id="t4-3-1"></a>
### cy.wrap()

**Simplest Definition:** `cy.wrap()` yields a supplied value through a Cypress chain.

**How to Explain in an Interview:** I use wrap to bridge a plain value, a jQuery element, or a supported promise into the command flow. It does not turn a captured stale DOM node into a fresh query. The trade-off is convenient composition versus misunderstanding retry behavior. When waiting for a promise, I create it at the intended queue point if timing matters, because JavaScript promises can start eagerly. I prefer a new selector query when the application may rerender the element.

**Real-World Analogy or Example:** Put a known item onto the conveyor, without claiming it was re-fetched from storage.

**Implementation Details:**

```ts
cy.wrap({ expectedCount: 2 }).its('expectedCount').should('eq', 2)
openTasks()
cy.get('[data-cy="task-row"]').should('have.length', 2)
```

The constant assertion illustrates wrapping; the DOM assertion verifies application behavior.

<a id="t4-3-2"></a>
### cy.then()

**Simplest Definition:** `then()` runs a callback once when the preceding commands resolve.

**How to Explain in an Interview:** I use then to transform or consume a resolved value and enqueue subsequent work. Its callback is not retried like should, so it is the wrong place to wait for a changing DOM assertion. The trade-off is ordinary JavaScript flexibility versus losing automatic re-query behavior. I return a Cypress chain or promise consistently when the next subject depends on it and avoid mixing a synchronous return with queued commands. A value assigned inside then is not available earlier in the spec callback.

**Real-World Analogy or Example:** Open a delivered envelope once, then decide the next step from its contents.

**Implementation Details:**

```ts
openTasks()
cy.get('[data-cy="task-row"][data-id="t-1"]')
  .invoke('attr', 'data-id')
  .then((id) => {
    expect(id).to.equal('t-1')
    return cy.get(`[data-cy="task-row"][data-id="${id}"]`)
  })
  .should('be.visible')
```

The ID comes from the controlled fixture; do not interpolate untrusted selector syntax.

<a id="t4-3-3"></a>
### cy.each()

**Simplest Definition:** `.each()` iterates an array-like yielded subject; it is chained, not invoked as a root `cy.each()`.

**How to Explain in an Interview:** I assert the expected collection size before iteration and then perform focused checks on its known elements. Each is not a retryable query and yields the original collection rather than mapping a new one. The trade-off is convenient iteration versus captured elements becoming stale during mutations. I avoid depending on the old collection after actions that rerender it and re-query by stable keys instead. Returning a supported promise is different from assuming all queued Cypress operations run concurrently.

**Real-World Analogy or Example:** Inspect each item in one delivered tray, but do not assume the tray stays unchanged during a rebuild.

**Implementation Details:** The fake rows remain stable during these read-only checks.

```ts
openTasks()
cy.get('[data-cy="task-row"]').should('have.length', 2).each(($row) => {
  cy.wrap($row).find('[data-cy="task-title"]')
    .should('be.visible').and('not.be.empty')
})
```

<a id="t4-3-4"></a>
### cy.wait()

**Simplest Definition:** `cy.wait()` can wait for an aliased network event rather than an arbitrary elapsed delay.

**How to Explain in an Interview:** I register the intercept before the action that triggers the request and wait for its alias to inspect the matching exchange. The trade-off is meaningful synchronization versus accidentally matching the wrong method, URL, or occurrence. A network response does not prove the UI has rendered, so I follow with a DOM assertion. Fixed sleeps waste time and still race slow environments. I also distinguish browser requests seen by intercept from cy.request calls, which do not pass through that browser interception layer.

**Real-World Analogy or Example:** Wait for the delivery receipt, then check that the parcel was placed on the shelf.

**Implementation Details:** `openTasks()` registers and waits for `@tasks`.

```ts
openTasks().its('response.statusCode').should('eq', 200)
cy.get('[data-cy="task-title"]').first()
  .should('have.text', 'Review selectors')
```

<a id="t4-3-5"></a>
### cy.reload()

**Simplest Definition:** `cy.reload()` reloads the current page and yields its window.

**How to Explain in an Interview:** I reload when the requirement concerns persisted state or page initialization, not to randomly repair a failing test. The trade-off is useful lifecycle coverage versus extra runtime and another loading cycle. Intercepts remain for the current test, but network caching and service workers can affect whether a request occurs. I wait for the fixture's declared reload request and re-query the DOM. A mocked response after reload proves rendering of that response, not real server persistence.

**Real-World Analogy or Example:** Reopen a folder to test retrieval, while knowing whether the clerk fetched real or prepared data.

**Implementation Details:** The fixture has no cache or service worker and requests tasks on every page load.

```ts
openTasks()
cy.reload()
cy.wait('@tasks').its('response.statusCode').should('eq', 200)
cy.get('[data-cy="task-row"]').should('have.length', 2)
```

<a id="t4-3-6"></a>
### cy.url()

**Simplest Definition:** `cy.url()` yields the current page's complete URL.

**How to Explain in an Interview:** I use URL assertions when navigation is part of the user-visible contract. Full-string comparisons can be brittle across environments, so I compare the required path or query through location when appropriate. The trade-off is navigation evidence versus assuming a correct address proves the page loaded or the user is authorized. I assert a meaningful page marker as well. A client-side route redirect is not a substitute for checking the protected backend denies unauthorized data access.

**Real-World Analogy or Example:** Reaching the correct building address does not prove the requested office is open.

**Implementation Details:**

```ts
cy.visit('/lab')
cy.url().should('eq', `${Cypress.config('baseUrl')}/lab`)
cy.get('[data-cy="lab-heading"]').should('have.text', 'Profile lab')
```

The declared baseUrl has no trailing slash; location is often clearer for environment-independent paths.

<a id="t4-3-7"></a>
### cy.location()

**Simplest Definition:** `cy.location()` yields the browser location object or one selected property.

**How to Explain in an Interview:** I use location to assert pathname, search, or origin independently instead of parsing arbitrary URL text. The trade-off is focused navigation checks versus forgetting that a matching route can still render an error. Query parameter order is not always meaningful, so I parse it when several parameters exist. I keep origin transitions within Cypress's supported cross-origin model and do not assume that reading a URL allows ordinary commands on a different origin without cy.origin.

**Real-World Analogy or Example:** Inspect the street, building, and room fields separately from the whole address.

**Implementation Details:**

```ts
cy.intercept('GET', '/api/tasks*', { body: demoTasks }).as('tasks')
cy.visit('/tasks?status=open')
cy.wait('@tasks')
cy.location('pathname').should('eq', '/tasks')
cy.location('search').should((search) => {
  expect(new URLSearchParams(search).get('status')).to.equal('open')
})
```

<a id="t4-3-8"></a>
### cy.task()

**Simplest Definition:** `cy.task()` calls an explicitly registered Node-side function from the browser test.

**How to Explain in an Interview:** I use tasks for bounded work unavailable in the browser, such as controlled file inspection or sandbox data setup. Arguments and results cross a serialization boundary, and handlers must return a value or resolved promise; null represents intentional no-result completion, not undefined. The trade-off is useful privileged access versus security and isolation responsibilities. I register narrow operations rather than arbitrary shell or SQL execution and do not start a never-ending web server inside a task.

**Real-World Analogy or Example:** The inspector asks an authorized backstage worker for one specific bounded operation.

**Implementation Details:** Alternative configuration module:

```ts
import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    testIsolation: true,
    setupNodeEvents(on, config) {
      on('task', {
        normalizeTitle(value: unknown) {
          if (typeof value !== 'string') throw new TypeError('Expected a title')
          return value.trim()
        },
      })
      return config
    },
  },
})
```

```ts
cy.task<string>('normalizeTitle', '  Review selectors  ')
  .should('eq', 'Review selectors')
```

This pure task demonstrates the boundary without touching a database or filesystem.

---

<a id="t4-4"></a>
## 4.4 Fixtures and Test Data

**Simplest Definition:** Fixtures and data setup establish controlled inputs so a test has a repeatable, meaningful expected result.

**How to Explain in an Interview:** I distinguish static fixture files, intercepted responses, and actual backend setup. They prove different layers: a UI fed a stub does not validate server persistence. The trade-off is deterministic focused checks versus integration fidelity. I keep synthetic data separate from credentials and use isolated namespaces for mutable records. Browser test isolation does not reset a database. I also avoid mutating cached fixture objects between tests and prefer a fresh clone when a scenario changes its data.

**Real-World Analogy or Example:** A laboratory sample is useful only when its preparation and expected properties are known.

**Implementation Details:** Assumed `cypress\fixtures\tasks.json`:

```json
[
  { "id": "t-1", "title": "Review selectors", "done": false },
  { "id": "t-2", "title": "Check assertions", "done": true }
]
```

No fixture file is created by these notes.

<a id="t4-4-1"></a>
### Fixtures

**Simplest Definition:** A fixture is controlled example data loaded for a specific test purpose.

**How to Explain in an Interview:** I use small fixtures whose fields matter to the assertions and document their schema. They can support deterministic rendering and error-state tests without relying on live business data. The trade-off is repeatability versus the risk of drifting from the real API. I add contract or integration tests for that boundary and do not store passwords or production exports in fixtures. Mutable data is cloned or rebuilt per test so one scenario cannot contaminate the next.

**Real-World Analogy or Example:** A prepared sample helps inspect one behavior without depending on random deliveries.

**Implementation Details:**

```ts
cy.intercept('GET', '/api/tasks', { fixture: 'tasks.json' }).as('tasks')
cy.visit('/tasks')
cy.wait('@tasks')
cy.get('[data-cy="task-row"]').should('have.length', 2)
```

This is a stubbed rendering test, not evidence that the actual task API works.

<a id="t4-4-2"></a>
### JSON Test Data

**Simplest Definition:** JSON test data describes serializable inputs and expected values without executable code.

**How to Explain in an Interview:** I use JSON when a stable data shape makes a scenario easier to review. It does not support comments, functions, or native Date objects, and a TypeScript annotation does not validate a loaded file at runtime. The trade-off is simple interchange versus schema and type discipline. I validate important boundaries and keep fixtures concise. I avoid giant copied responses whose irrelevant fields hide what the test actually needs, and I preserve meaningful distinctions between missing, null, and an empty value.

**Real-World Analogy or Example:** A standardized sample card lists facts without embedding a procedure.

**Implementation Details:** A runtime guard can validate the fields the example relies on.

```ts
cy.fixture('tasks.json').should((value: unknown) => {
  expect(value).to.be.an('array')
  if (!Array.isArray(value)) throw new TypeError('Expected a task array')
  for (const task of value) {
    expect(task).to.include.all.keys('id', 'title', 'done')
    expect(task.id).to.be.a('string')
    expect(task.title).to.be.a('string')
    expect(task.done).to.be.a('boolean')
  }
})
```

This guard checks test inputs, not the production service's complete schema.

<a id="t4-4-3"></a>
### cy.fixture()

**Simplest Definition:** `cy.fixture()` loads supported fixture data and caches it for reuse.

**How to Explain in an Interview:** I use fixture for stable source data, then consume its yielded value inside the command chain. Caching means rewriting the file is not a reliable way to make a later fixture call observe changed contents. The trade-off is convenient reuse versus accidental shared mutation and stale expectations. I clone data before scenario-specific changes and use readFile for a file expected to change during a test. I do not treat fixture loading as seeding the backend unless a separate setup operation actually performs that work.

**Real-World Analogy or Example:** Reuse a prepared template, but make a separate working copy before editing it.

**Implementation Details:**

```ts
cy.fixture<DemoTask[]>('tasks.json').then((fixture) => {
  const tasks = Cypress._.cloneDeep(fixture)
  tasks[0].title = 'Scenario-specific task'
  cy.intercept('GET', '/api/tasks', { body: tasks }).as('tasks')
})
cy.visit('/tasks')
cy.wait('@tasks')
cy.get('[data-id="t-1"] [data-cy="task-title"]')
  .should('have.text', 'Scenario-specific task')
```

The generic is a compile-time contract for the controlled file, not runtime schema validation.

<a id="t4-4-4"></a>
### cy.readFile()

**Simplest Definition:** `cy.readFile()` reads a file and can re-read it while linked assertions wait for the expected contents.

**How to Explain in an Interview:** I use readFile for changing outputs such as downloads and generated reports. Unlike fixture caching, current supported releases treat it as a query that can read again as assertions retry. The trade-off is useful filesystem synchronization versus file naming, stale output, and worker isolation. I assert content, not only existence, and use unique output paths or known cleanup so yesterday's download cannot satisfy today's test. I also keep sensitive data out of artifacts and failure messages.

**Real-World Analogy or Example:** Check the newly delivered report rather than reopening a cached template.

**Implementation Details:** Reading the controlled source file for illustration:

```ts
cy.readFile<DemoTask[]>('cypress\\fixtures\\tasks.json')
  .should('have.length', 2)
  .its('0.title').should('eq', 'Review selectors')
```

The path is relative to the project root. For downloads, also establish that the expected file belongs to this run.

<a id="t4-4-5"></a>
### cy.writeFile()

**Simplest Definition:** `cy.writeFile()` writes controlled content to a specified project-relative or absolute path.

**How to Explain in an Interview:** I use writeFile for synthetic test outputs when a file is the intended observable artifact. It is not a database commit or proof that the application created the file. The trade-off is convenient test-side output versus collisions, stale artifacts, and sensitive-data exposure. I keep paths controlled and unique per worker or scenario and avoid rewriting shared fixtures during a run. A test that writes and reads its own data demonstrates filesystem plumbing, not the application's export behavior.

**Real-World Analogy or Example:** The inspector's notes are different from the report the application was supposed to generate.

**Implementation Details:** Independent filesystem demonstration using a synthetic unique output:

```ts
const suffix = `${Date.now()}-${Cypress._.random(0, 1_000_000_000)}`
const output = `cypress\\downloads\\study-summary-${suffix}.json`
cy.writeFile(output, { taskCount: 2, source: 'test-example' })
cy.readFile(output).should('deep.equal', {
  taskCount: 2,
  source: 'test-example',
})
```

Real runs should apply a scoped artifact-retention/cleanup policy; these notes write nothing.

<a id="t4-4-6"></a>
### Data-Driven Testing

**Simplest Definition:** Data-driven tests run the same behavior contract against several deliberately selected inputs.

**How to Explain in an Interview:** I choose meaningful partitions and boundaries rather than generating many redundant cases. Separate test names make failures attributable, and each case establishes its own state. The trade-off is concise coverage versus opaque loops and shared mutable data. Test registration happens synchronously, so I do not try to create it blocks inside an asynchronous cy.fixture callback. I keep data small and deterministic and use a fixture or static module whose values are available when the suite is defined.

**Real-World Analogy or Example:** Test a form with representative valid choices instead of repeating one choice many times.

**Implementation Details:** Complete independent suite:

```ts
describe('country selection', () => {
  for (const country of ['IN', 'GB']) {
    it(`selects ${country}`, () => {
      cy.visit('/lab')
      cy.get('[data-cy="country"]').select(country)
      cy.get('[data-cy="country"]').should('have.value', country)
    })
  }
})
```

---

<a id="t4-5"></a>
## 4.5 Custom Commands

**Simplest Definition:** Custom commands package focused Cypress workflows while preserving their observable behavior and types.

**How to Explain in an Interview:** I add a command when several tests share a meaningful interaction or setup, not merely to hide every selector. The trade-off is reuse versus indirection and unexpected retry semantics. A normal custom command is not automatically a custom retryable query. I return its Cypress chain, document its state assumptions, and keep important scenario assertions visible. Type declarations support consumers, but they must match a real runtime registration loaded by the support entry point.

**Real-World Analogy or Example:** A named checklist step helps only when its action and prerequisites remain clear.

**Implementation Details:** A typed support-module command, shown in full under the next topic:

```text
cypress\support\commands.ts: implementation plus declaration
cypress\support\e2e.ts: import './commands'
spec: perform named action, then assert business outcome
```

<a id="t4-5-1"></a>
### Cypress.Commands.add()

**Simplest Definition:** `Cypress.Commands.add()` registers a named command implementation for the Cypress command chain.

**How to Explain in an Interview:** I register commands in support code that actually loads before the specs. The implementation returns a chain when callers need to continue from its result. The trade-off is a familiar reusable API versus hidden behavior and possible type/runtime mismatch. I keep registration separate from executing a test and avoid giving a normal command the claimed guarantees of a custom query. When the requirement is a composable retryable query, I evaluate addQuery and its synchronous query-function rules instead.

**Real-World Analogy or Example:** Add one clearly defined tool to the inspector's toolkit.

**Implementation Details:** Independent `cypress\support\commands.ts` module:

```ts
export {}

declare global {
  namespace Cypress {
    interface Chainable {
      getByCy(name: string): Chainable<JQuery<HTMLElement>>
    }
  }
}

Cypress.Commands.add('getByCy', (name: string) => {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) {
    throw new TypeError('Expected a simple data-cy key')
  }
  return cy.get(`[data-cy="${name}"]`)
})
```

Import `./commands` in `cypress\support\e2e.ts`. The returned built-in query does the DOM lookup; this wrapper is not a new custom query definition.

<a id="t4-5-2"></a>
### Reusable Commands

**Simplest Definition:** Reusable commands encapsulate a stable interaction without owning unrelated test state.

**How to Explain in an Interview:** I reuse commands for cross-cutting browser work and ordinary functions for simple transformations or page-specific helpers. The trade-off is consistent actions versus a large opaque command vocabulary. A helper should not silently reset the database or disable assertions to recover from failure. I make inputs and yielded output explicit and avoid storing mutable DOM subjects globally. If one test's success depends on a previous command invocation in another test, the abstraction has hidden an isolation problem rather than solved it.

**Real-World Analogy or Example:** A reusable procedure should not secretly rearrange the entire laboratory.

**Implementation Details:** An ordinary helper can be clearer than another global command:

```ts
function setDisplayName(value: string) {
  cy.get('[data-cy="display-name"]').clear()
  return cy.get('[data-cy="display-name"]').type(value)
}

cy.visit('/lab')
setDisplayName('Demo Learner')
cy.get('[data-cy="display-name"]').should('have.value', 'Demo Learner')
```

<a id="t4-5-3"></a>
### Login Commands

**Simplest Definition:** A login command establishes a known authorized browser session without repeating unrelated setup in every test.

**How to Explain in an Interview:** I test the real login UI separately and use an approved sandbox setup path for scenarios focused on other behavior. I wait for successful authentication before caching a session and validate it when restored. The trade-off is speed versus relying on correct session identity and backend state. Session caching restores cookies and supported browser storage, not a database or current page. I never introduce a production bypass or log credentials and do not treat a hidden route as the only authorization control.

**Real-World Analogy or Example:** An approved test badge saves setup while a separate check verifies badge issuance itself.

**Implementation Details:** Support-module implementation; the declaration follows in the next topic. The fake login endpoint and identities are defined at the chapter root.

```ts
Cypress.Commands.add('loginAs', (role: 'reader' | 'editor') => {
  return cy.session(['local-demo', role], () => {
    cy.request({
      method: 'POST',
      url: '/__test/login',
      body: { role },
      log: false,
    }).its('status').should('eq', 204)
    cy.request('/api/me').its('body.role').should('eq', role)
  }, {
    validate() {
      cy.request({ url: '/api/me', failOnStatusCode: false, log: false })
        .then((response) => {
          expect(response.status).to.equal(200)
          expect(response.body.role).to.equal(role)
        })
    },
  })
})
```

After `cy.loginAs('editor')`, explicitly visit the page to test.

<a id="t4-5-4"></a>
### TypeScript Declarations

**Simplest Definition:** Declarations describe custom command names, arguments, and yielded types to TypeScript.

**How to Explain in an Interview:** I augment Cypress's Chainable interface in an included module and keep it consistent with the actual command registration. The trade-off is safer authoring and refactoring versus maintaining both the runtime and type contracts. A declaration does not load or implement a command, and an interface saying a value is safe does not validate runtime input. I avoid broad any types or duplicate conflicting declarations and ensure the support file is included in the test TypeScript configuration.

**Real-World Analogy or Example:** A tool catalog describes a tool, but the tool must still be installed.

**Implementation Details:** Place in the same loaded support module as the login implementation, or an included declaration module:

```ts
export {}

declare global {
  namespace Cypress {
    interface Chainable {
      loginAs(role: 'reader' | 'editor'): Chainable<null>
    }
  }
}
```

`cy.session()` yields null. Do not promise that this command yields a page element.

<a id="t4-5-5"></a>
### Command Best Practices

**Simplest Definition:** Good commands have a narrow purpose, explicit prerequisites, correct chain behavior, and visible failures.

**How to Explain in an Interview:** I keep commands small, return the relevant chain, and let Cypress report failed assertions rather than catching them into a success. The trade-off is helpful reuse versus a framework that hides the actual scenario. I do not use forced actions, sleeps, or global exception suppression as defaults. I re-query after mutations and keep retryable callbacks effect-free. I also separate setup shortcuts from tests that claim to cover real authentication, persistence, or end-to-end integration.

**Real-World Analogy or Example:** A concise checklist still shows what was inspected and what result was required.

**Implementation Details:** Using the command and fake session contract above:

```ts
cy.loginAs('editor')
cy.visit('/lab')
cy.get('[data-cy="display-name"]').clear()
cy.get('[data-cy="display-name"]').type('Demo Editor')
cy.get('[data-cy="save-profile"]').click()
cy.get('[data-cy="save-status"]').should('have.text', 'Saved')
```

This verifies the fake profile flow; backend permission and persistence tests remain separate requirements.

**References:** [Retry-ability](https://docs.cypress.io/app/core-concepts/retry-ability), [actions](https://docs.cypress.io/app/core-concepts/interacting-with-elements), [then](https://docs.cypress.io/api/commands/then), [each](https://docs.cypress.io/api/commands/each), [tasks](https://docs.cypress.io/api/commands/task), [readFile](https://docs.cypress.io/api/commands/readfile), [custom commands](https://docs.cypress.io/api/cypress-api/custom-commands), [session](https://docs.cypress.io/api/commands/session).
