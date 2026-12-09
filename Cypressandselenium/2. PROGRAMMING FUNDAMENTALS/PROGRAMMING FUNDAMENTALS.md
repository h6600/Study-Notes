Notes are prepared by Harshal Dhake

<pre>
<a href="#t2">2. PROGRAMMING FUNDAMENTALS</a>
│   │
│   ├── <a href="#t2-1">2.1 JavaScript / TypeScript (Cypress)</a>
│   │   ├── <a href="#t2-1-1">Variables</a>
│   │   ├── <a href="#t2-1-2">Data Types</a>
│   │   ├── <a href="#t2-1-3">Functions</a>
│   │   ├── <a href="#t2-1-4">Arrow Functions</a>
│   │   ├── <a href="#t2-1-5">Arrays and Objects</a>
│   │   ├── <a href="#t2-1-6">Loops</a>
│   │   ├── <a href="#t2-1-7">Conditions</a>
│   │   ├── <a href="#t2-1-8">Promises</a>
│   │   ├── <a href="#t2-1-9">Async Programming</a>
│   │   ├── <a href="#t2-1-10">Modules</a>
│   │   └── <a href="#t2-1-11">TypeScript Types</a>
│   │
│   ├── <a href="#t2-2">2.2 C# (Selenium)</a>
│   │   ├── <a href="#t2-2-1">C# Fundamentals</a>
│   │   ├── <a href="#t2-2-2">OOPs</a>
│   │   ├── <a href="#t2-2-3">Classes and Objects</a>
│   │   ├── <a href="#t2-2-4">Interfaces</a>
│   │   ├── <a href="#t2-2-5">Collections</a>
│   │   ├── <a href="#t2-2-6">LINQ</a>
│   │   ├── <a href="#t2-2-7">Exception Handling</a>
│   │   ├── <a href="#t2-2-8">Generics</a>
│   │   └── <a href="#t2-2-9">Async / Await</a>
│   │
│   └── <a href="#t2-3">2.3 Web Fundamentals</a>
│       ├── <a href="#t2-3-1">HTML</a>
│       ├── <a href="#t2-3-2">CSS</a>
│       ├── <a href="#t2-3-3">DOM</a>
│       ├── <a href="#t2-3-4">HTTP / HTTPS</a>
│       ├── <a href="#t2-3-5">Browser Developer Tools</a>
│       ├── <a href="#t2-3-6">CSS Selectors</a>
│       └── <a href="#t2-3-7">XPath</a>
│
</pre>

> **Scope:** Independent language exercises, not a created application. JavaScript uses modern ECMAScript; TypeScript examples require a compatible compiler and Cypress types where `cy` appears. C# examples use modern .NET with implicit BCL usings. They are separate snippets, not one concatenated source file.
>
> Browser-console examples run only on a synthetic authorized page. HTTP examples use a hypothetical local service at `http://127.0.0.1:3000`; `POST /api/delivery-quote` accepts `{totalMinor}` and returns `{feeMinor}`. Nothing was executed, installed, or sent.

<a id="t2"></a>
# 2. PROGRAMMING FUNDAMENTALS

**Simplest Definition:** Programming fundamentals let a test express inputs, actions, expectations, and failures clearly.

**How to Explain in an Interview:** Automation depends on ordinary programming skills as much as on browser commands. I need types, control flow, functions, collections, errors, and asynchronous reasoning to make tests readable and reliable. I also need web fundamentals to understand what a locator finds and what a request actually does. The trade-off is investing in reusable skills rather than memorizing tool syntax. A short script can still be wrong if it confuses a queued command with a completed result or catches failures without reporting them.

**Real-World Analogy or Example:** A mechanic needs measurement and electrical basics, not only familiarity with one brand of diagnostic device.

**Implementation Details:** A shared pure JavaScript rule used by several exercises:

```javascript
function lineTotalMinor(quantity, unitPriceMinor) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0 ||
      !Number.isSafeInteger(unitPriceMinor) || unitPriceMinor < 0) {
    throw new RangeError("Invalid quantity or price");
  }
  const total = quantity * unitPriceMinor;
  if (!Number.isSafeInteger(total)) throw new RangeError("Total is too large");
  return total;
}
```

```mermaid
flowchart LR
    I[Typed inputs] --> F[Functions and conditions]
    F --> A[Observable actions and async results]
    A --> E[Assertions or explicit failures]
    W[HTML, DOM, HTTP] --> A
```

---

<a id="t2-1"></a>
## 2.1 JavaScript / TypeScript (Cypress)

**Simplest Definition:** JavaScript runs test logic, while TypeScript adds compile-time descriptions and checks for supported types.

**How to Explain in an Interview:** I use JavaScript semantics to reason about values, closures, modules, and promises, and TypeScript to catch mismatched contracts earlier. Cypress adds its own queued command model, which is not the same as a normal promise-returning API. The trade-off is productive typed test code versus understanding which checks happen at compile time and which require runtime validation. TypeScript cannot prove an HTTP response or DOM element has the expected shape merely because I wrote an interface for it.

**Real-World Analogy or Example:** A labeled form helps prevent mistakes, but the submitted contents still need checking.

**Implementation Details:** TypeScript describes a deliberate test-data contract.

```typescript
type BasketCase = Readonly<{
  totalMinor: number;
  expectedFeeMinor: number;
}>;
const boundary: BasketCase = { totalMinor: 5000, expectedFeeMinor: 0 };
```

<a id="t2-1-1"></a>
### Variables

**Simplest Definition:** Variables name values; `const` prevents reassignment and `let` permits it within block scope.

**How to Explain in an Interview:** I prefer const for bindings that should not be reassigned and use let when changing the binding is intentional. Const does not make an object deeply immutable. Scope matters in hooks, loops, and callbacks because shared mutable values can leak between tests. The trade-off is convenient state versus order dependence and parallel failures. In Cypress I do not assign a chainable to a variable and expect it to already contain the eventual DOM or network value.

**Real-World Analogy or Example:** A fixed label on a box does not prevent someone changing the box's contents.

**Implementation Details:**

```javascript
const basket = { quantity: 2, priceMinor: 1000 };
const expected = lineTotalMinor(basket.quantity, basket.priceMinor);
let observedAttempts = 0;
observedAttempts += 1;
```

Keep mutable counters local to an exercise rather than as cross-test state.

<a id="t2-1-2"></a>
### Data Types

**Simplest Definition:** Data types distinguish values such as strings, numbers, booleans, objects, null, and undefined.

**How to Explain in an Interview:** Browser inputs often produce strings even when a business rule needs an integer. I parse and validate deliberately instead of relying on coercion. Null and undefined have different meanings, and JavaScript numbers have precision limits. The trade-off is flexible values versus subtle bugs in comparisons and calculations. I use strict equality and safe-integer checks where appropriate and remember that a TypeScript number annotation does not validate JSON received from a server at runtime.

**Real-World Analogy or Example:** A printed number is not automatically a valid monetary amount in the correct units.

**Implementation Details:**

```javascript
const quantity = Number("2");
if (!Number.isSafeInteger(quantity) || quantity <= 0) {
  throw new RangeError("Quantity must be a positive safe integer");
}
const totalMinor = lineTotalMinor(quantity, 1000);
```

Validate empty-string semantics before parsing real form input.

<a id="t2-1-3"></a>
### Functions

**Simplest Definition:** A function names reusable behavior with inputs, outputs, and possible errors.

**How to Explain in an Interview:** I extract functions when they express a meaningful rule or repeated intent, not just to hide a line of code. Pure functions make expected behavior easier to test because they do not depend on global state or timing. The trade-off is reuse versus indirection. A test helper should keep failures understandable and not secretly swallow assertions, change unrelated state, or perform hidden cleanup. I separate a business calculation from browser actions so each can be checked at the right level.

**Real-World Analogy or Example:** A named procedure should tell the next worker what it accomplishes and what it needs.

**Implementation Details:** Uses the root's validated function.

```javascript
const total = lineTotalMinor(2, 1000);
if (total !== 2000) throw new Error(`Unexpected total: ${total}`);
```

The explicit failure is not replaced with a default success value.

<a id="t2-1-4"></a>
### Arrow Functions

**Simplest Definition:** Arrow functions provide concise function expressions with lexical `this`.

**How to Explain in an Interview:** I use arrows for simple callbacks and transformations where lexical this is appropriate. They do not create their own this binding, which matters when a runner expects a traditional function's test context. The trade-off is concise syntax versus accidentally losing a required dynamic context. In Cypress, aliases accessed through this require the documented Mocha context pattern; using cy.get on an alias often makes the dependency clearer. Arrow syntax also does not change whether a callback is retried or asynchronous.

**Real-World Analogy or Example:** A short instruction still follows the surrounding worker's context rather than inventing a new role.

**Implementation Details:**

```javascript
const quantities = [1, 2, 3];
const totals = quantities.map(quantity => lineTotalMinor(quantity, 1000));
```

Use a regular `function () {}` where an API explicitly supplies a meaningful `this`.

<a id="t2-1-5"></a>
### Arrays and Objects

**Simplest Definition:** Objects group named values; arrays keep ordered collections of values.

**How to Explain in an Interview:** I use objects for named test cases and arrays for a controlled set of examples. I avoid parallel arrays whose positions must stay synchronized. The trade-off is convenient structured data versus accidental shared mutation and shallow-copy assumptions. Spreading an object copies only the outer level, so nested fixtures can still be shared. I create fresh mutable state per test and distinguish a data object from the asynchronous result that will eventually populate it.

**Real-World Analogy or Example:** Each sample card has named fields, and a tray holds a sequence of cards.

**Implementation Details:**

```javascript
const cases = [
  { quantity: 1, unitPriceMinor: 1000, expected: 1000 },
  { quantity: 2, unitPriceMinor: 1000, expected: 2000 }
];
const isolated = cases.map(row => ({ ...row }));
```

These rows contain only primitives; deeper structures need deliberate copying or builders.

<a id="t2-1-6"></a>
### Loops

**Simplest Definition:** Loops repeat work over a defined range or collection.

**How to Explain in an Interview:** I use loops to generate clear data-driven checks and give each example a useful name. I distinguish generating tests synchronously from executing asynchronous actions later. The trade-off is reduced repetition versus unreadable large loops and poor failure isolation. Native async work can use for-await patterns or bounded concurrency, while Cypress commands must follow its queue semantics. I do not use async forEach and assume the outer test waits for every callback's promise.

**Real-World Analogy or Example:** A checklist should record which sample failed, not merely report that the batch had a problem.

**Implementation Details:** Ordinary synchronous business checks:

```javascript
for (const quantity of [1, 2, 3]) {
  const actual = lineTotalMinor(quantity, 1000);
  if (actual !== quantity * 1000) {
    throw new Error(`Quantity ${quantity} produced ${actual}`);
  }
}
```

Do not call this independent generated oracle a substitute for boundary requirements.

<a id="t2-1-7"></a>
### Conditions

**Simplest Definition:** Conditions choose behavior based on explicit predicates.

**How to Explain in an Interview:** I use conditions for legitimate input handling and known configuration differences, not to let a test pass whichever UI happens to appear. A deterministic test should establish its starting state and assert the required branch. The trade-off is flexible logic versus success-shaped fallbacks that hide regressions. I use strict comparisons and explicit failure for unsupported values and keep asynchronous observations inside the correct callback or awaited operation rather than branching on an unresolved result.

**Real-World Analogy or Example:** A rule chart decides from known facts, not from whatever outcome is easiest to accept.

**Implementation Details:**

```javascript
function expectedAccess(role) {
  if (role === "writer") return 200;
  if (role === "reader") return 403;
  throw new Error(`Unsupported synthetic role: ${role}`);
}
```

The role is controlled test input, not a trusted authorization decision in production.

<a id="t2-1-8"></a>
### Promises

**Simplest Definition:** A promise represents the eventual completion or failure of native asynchronous work.

**How to Explain in an Interview:** I return or await promises so the runner observes both completion and rejection. Promise chains pass results through then and propagate failures unless deliberately handled. The trade-off is nonblocking work versus lifecycle mistakes such as starting work without returning it. Cypress chainables are not interchangeable with normal promises, so I do not await cy.get or mix command queueing carelessly inside promise executors. I also avoid converting an error into a resolved empty value merely to keep the test green.

**Real-World Analogy or Example:** A claim ticket represents a future delivery, not the parcel already in your hand.

**Implementation Details:** Native fetch, not a Cypress command:

```javascript
function readQuote() {
  return fetch("http://127.0.0.1:3000/api/delivery-quote", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ totalMinor: 5000 })
  }).then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  });
}
```

<a id="t2-1-9"></a>
### Async Programming

**Simplest Definition:** Async programming coordinates work that completes later without pretending it is already finished.

**How to Explain in an Interview:** I identify the async model of the API before choosing syntax. Native promise APIs work with async and await, while Cypress uses queued commands and retryable observations. The trade-off is readable sequential-looking code versus misunderstanding when work actually executes. I return the operation to the runner, bound external waits, and preserve failures. Async alone does not provide parallelism, make a browser command retry, or ensure a background task finishes before the test ends.

**Real-World Analogy or Example:** Scheduling a delivery differs from waiting for its confirmed arrival.

**Implementation Details:** Native JavaScript function with an explicit request deadline:

```javascript
async function quoteWithDeadline() {
  const response = await fetch("http://127.0.0.1:3000/api/delivery-quote", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ totalMinor: 5000 }),
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
```

<a id="t2-1-10"></a>
### Modules

**Simplest Definition:** Modules expose selected functions or values for reuse while keeping other implementation details local.

**How to Explain in an Interview:** I use modules to organize helpers, contracts, and fixtures by responsibility. Imports make dependencies visible and reduce accidental global coupling. The trade-off is structure versus excessive indirection and configuration differences between CommonJS, ESM, browser bundlers, and the runner. I keep environment-specific Node code out of browser-executed test modules and avoid modules that perform hidden data mutations merely because they were imported. A reusable helper should be safe to load and clear about when it performs work.

**Real-World Analogy or Example:** A toolbox exposes labeled tools without automatically starting every machine when opened.

**Implementation Details:** Two teaching files, not existing workspace files:

```javascript
// money.mjs
export function formatMinor(minor) {
  if (!Number.isSafeInteger(minor)) throw new RangeError("Invalid amount");
  return (minor / 100).toFixed(2);
}
```

```javascript
// money.test.mjs
import { formatMinor } from "./money.mjs";
import assert from "node:assert/strict";
assert.equal(formatMinor(499), "4.99");
```

<a id="t2-1-11"></a>
### TypeScript Types

**Simplest Definition:** TypeScript types describe allowed values and relationships for compile-time checking.

**How to Explain in an Interview:** I use interfaces, unions, generics, and narrowing to catch mismatched test-data and helper contracts early. Types disappear at runtime, so incoming JSON and DOM values still need guards or schema validation. The trade-off is better editor feedback and refactoring versus maintaining accurate declarations. I avoid any and unchecked casts that make an invalid response look valid. For Cypress custom commands I extend the documented namespace rather than suppressing type errors, and I keep browser and Node configuration types appropriately separated.

**Real-World Analogy or Example:** A form template prevents some mistakes but cannot verify that a delivered parcel contains what its label claims.

**Implementation Details:** A runtime guard supports actual narrowing.

```typescript
type Quote = { feeMinor: number };
function isQuote(value: unknown): value is Quote {
  return typeof value === "object" && value !== null &&
    "feeMinor" in value && typeof value.feeMinor === "number" &&
    Number.isSafeInteger(value.feeMinor) && value.feeMinor >= 0;
}
```

---

<a id="t2-2"></a>
## 2.2 C# (Selenium)

**Simplest Definition:** C# provides the types, control flow, object model, and async features used by a Selenium .NET test framework.

**How to Explain in an Interview:** I use C# to express clear test models, scoped fixtures, reusable components, and explicit failures. Selenium's standard WebDriver commands are synchronous, even when other setup work uses Task-based APIs. The trade-off is strong language support versus framework code that can become overengineered. I keep browser ownership and mutable state scoped to a test and choose abstractions that express intent rather than hiding every click behind inheritance or forcing fake async wrappers around synchronous calls.

**Real-World Analogy or Example:** A strong workshop system helps organize tools, but should not obscure who owns and cleans them.

**Implementation Details:** An immutable synthetic input model:

```csharp
public sealed record BasketCase(long TotalMinor, long ExpectedFeeMinor);
```

C# examples assume ordinary System/collections/LINQ/threading usings supplied by a modern .NET project.

<a id="t2-2-1"></a>
### C# Fundamentals

**Simplest Definition:** C# fundamentals include types, variables, conditions, methods, and explicit error behavior.

**How to Explain in an Interview:** I choose types that represent the domain and validate inputs at clear boundaries. Integer minor units can make fixed-currency test amounts precise, while checked arithmetic catches overflow instead of silently wrapping. The trade-off is explicit contracts versus extra validation code. I keep test logic readable and avoid null-forgiving operators or defaults that conceal a missing setup value. The same discipline applies before Selenium starts: a wrong expected amount or invalid environment can make a correct browser interaction produce misleading evidence.

**Real-World Analogy or Example:** Accurate measurements matter before using any advanced instrument.

**Implementation Details:**

```csharp
static long LineTotal(long quantity, long unitPriceMinor)
{
    ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
    ArgumentOutOfRangeException.ThrowIfNegative(unitPriceMinor);
    return checked(quantity * unitPriceMinor);
}
```

<a id="t2-2-2"></a>
### OOPs

**Simplest Definition:** Object-oriented programming groups related state and behavior behind explicit responsibilities.

**How to Explain in an Interview:** In test automation I use encapsulation for components such as a login form or a driver fixture. Interfaces can isolate useful dependencies, and composition often keeps behavior clearer than deep inheritance. The trade-off is reusable structure versus a framework that hides control flow and failures. I do not put every assertion inside a base page or keep a global browser shared by all tests. Objects should clarify ownership and intent, while the test remains an understandable description of behavior.

**Real-World Analogy or Example:** A tool case groups related tools without becoming one giant machine that controls every task.

**Implementation Details:** A domain object protects a local invariant.

```csharp
public sealed class Basket
{
    public long TotalMinor { get; private set; }
    public void Add(long amountMinor)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(amountMinor);
        TotalMinor = checked(TotalMinor + amountMinor);
    }
}
```

<a id="t2-2-3"></a>
### Classes and Objects

**Simplest Definition:** A class defines behavior and structure; an object is one instance with its own state.

**How to Explain in an Interview:** I distinguish a reusable class definition from the lifetime of each instance. Two page objects may refer to the same browser, while two independent tests should normally own separate browser sessions and data. The trade-off is sharing useful behavior versus sharing mutable state accidentally. Constructors should establish valid dependencies without performing surprising navigation or assertions. I keep resource ownership explicit so creating a helper does not silently create another browser or disposing one component destroy a driver owned by someone else.

**Real-World Analogy or Example:** A blueprint can produce several independent tools; sharing the blueprint is different from sharing the tool in use.

**Implementation Details:**

```csharp
var first = new Basket();
var second = new Basket();
first.Add(1000);
Console.WriteLine($"First={first.TotalMinor}; Second={second.TotalMinor}");
```

Uses the `Basket` type above; the instances do not share totals.

<a id="t2-2-4"></a>
### Interfaces

**Simplest Definition:** An interface describes operations a component promises without choosing their implementation.

**How to Explain in an Interview:** I introduce an interface where it separates a meaningful dependency, such as test-data creation or order lookup. It can support fast tests and replaceable infrastructure without forcing every class to have a duplicate interface. The trade-off is a useful seam versus needless abstraction. A mocked interface proves how the caller uses its contract, not that the real database or HTTP implementation works. I keep cancellation and explicit failure semantics in the contract so the abstraction does not erase operational needs.

**Real-World Analogy or Example:** A dispatch contract states the service required, not the brand of van used.

**Implementation Details:**

```csharp
public interface ITestOrderSetup
{
    Task<string> CreateDraftAsync(
        string runId, CancellationToken cancellationToken);
}
```

A real implementation must create isolated data and surface errors rather than return a fake ID.

<a id="t2-2-5"></a>
### Collections

**Simplest Definition:** Collections store groups of values using structures such as lists, dictionaries, and sets.

**How to Explain in an Interview:** I choose a list for ordered examples, a dictionary for named lookup, and a set for uniqueness. I avoid sharing mutable collections across parallel tests and do not assume an IReadOnlyList makes its elements immutable. The trade-off is convenient data organization versus aliasing and concurrency risks. In Selenium, a collection of element references can become stale as the page changes, so ordinary collection knowledge must be combined with re-querying and observable browser-state waits.

**Real-World Analogy or Example:** A tray, index card catalog, and unique visitor register organize information differently.

**Implementation Details:**

```csharp
IReadOnlyList<BasketCase> cases =
[
    new(4999, 499),
    new(5000, 0)
];
var named = cases.ToDictionary(c => c.TotalMinor);
```

Uses the immutable record declared under 2.2.

<a id="t2-2-6"></a>
### LINQ

**Simplest Definition:** LINQ expresses transformations and queries over collections or supported query providers.

**How to Explain in an Interview:** I use LINQ to filter and project test data or result summaries clearly. Deferred execution means a query may run later when enumerated, so mutable sources and repeated enumeration matter. The trade-off is concise transformations versus hidden repeated work or provider-specific translation. Browser element properties can involve remote commands, so a compact LINQ expression over elements is not necessarily cheap or atomic. I materialize only when useful and keep data processing separate from retryable browser synchronization.

**Real-World Analogy or Example:** A saved instruction for selecting folders differs from a copied stack of the selected folders.

**Implementation Details:**

```csharp
var results = new[]
{
    (Name: "threshold", Passed: true),
    (Name: "negative input", Passed: false)
};
string[] failed = results.Where(r => !r.Passed)
    .Select(r => r.Name).ToArray();
```

<a id="t2-2-7"></a>
### Exception Handling

**Simplest Definition:** Exception handling responds to failures while preserving useful context and correct control flow.

**How to Explain in an Interview:** I catch only failures for which I have a deliberate action, such as attaching safe diagnostics and rethrowing or checking an expected rejection. Broad catches that return success hide defects and make tests untrustworthy. The trade-off is better diagnostics versus swallowing the original failure or replacing it with a cleanup exception. I preserve stack traces with throw, keep cleanup in reliable fixture/finally paths, and avoid using exceptions as a normal substitute for observable wait conditions.

**Real-World Analogy or Example:** Record why a delivery failed instead of stamping it delivered to keep the report green.

**Implementation Details:** Independent native HTTP exercise:

```csharp
try
{
    using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };
    using var response = await http.GetAsync(
        "http://127.0.0.1:3000/health/live");
    response.EnsureSuccessStatusCode();
}
catch (HttpRequestException error)
{
    Console.Error.WriteLine($"Health request failed: {error.StatusCode}");
    throw;
}
```

A real long-lived application should manage HTTP client reuse appropriately.

<a id="t2-2-8"></a>
### Generics

**Simplest Definition:** Generics define reusable code while preserving the types of its inputs and outputs.

**How to Explain in an Interview:** I use generic collections and helpers when the same behavior genuinely applies to different types. They remove unsafe casts and let the compiler enforce relationships. The trade-off is reuse versus abstractions whose type parameters obscure intent. A generic browser framework that accepts every possible page type can be harder to maintain than a few clear components. I keep constraints and failure behavior explicit and do not use object or dynamic merely to bypass a contract the compiler could check.

**Real-World Analogy or Example:** A labeled adjustable holder can fit several tool types without losing the label on each tool.

**Implementation Details:**

```csharp
static T RequireSingle<T>(IReadOnlyList<T> values)
{
    if (values.Count != 1)
        throw new InvalidOperationException($"Expected one value, got {values.Count}.");
    return values[0];
}
```

<a id="t2-2-9"></a>
### Async / Await

**Simplest Definition:** Async/await coordinates Task-based asynchronous work without blocking for the entire I/O wait.

**How to Explain in an Interview:** I await real asynchronous setup or API calls and let the runner observe the returned Task. Standard Selenium .NET commands remain synchronous, so wrapping every click in Task.Run does not create useful async WebDriver behavior. The trade-off is efficient I/O handling versus lifecycle and cancellation mistakes. I avoid async void tests, Result, and unobserved background tasks. I also remember that a canceled write may have committed, so test-data setup needs stable identities and a cleanup/reconciliation policy.

**Real-World Analogy or Example:** Waiting for a courier receipt is different from moving the same blocking counter into another room.

**Implementation Details:**

```csharp
using var http = new HttpClient();
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
using var response = await http.GetAsync(
    "http://127.0.0.1:3000/health/live", deadline.Token);
response.EnsureSuccessStatusCode();
```

This demonstrates HTTP async behavior, not an imaginary `ClickAsync` WebDriver API.

---

<a id="t2-3"></a>
## 2.3 Web Fundamentals

**Simplest Definition:** Web fundamentals explain document structure, styling, browser state, network requests, and element selection.

**How to Explain in an Interview:** I need to understand the page and network before choosing a locator or wait. HTML supplies structure and semantics, CSS affects presentation, the DOM is the live object model, and HTTP carries client/server exchanges. The trade-off is spending time on underlying concepts versus fragile trial-and-error automation. I inspect the actual rendered state and request contract and distinguish browser behavior from application behavior. A visible text label, an accessible name, a CSS class, and a test hook are not automatically interchangeable.

**Real-World Analogy or Example:** Understand a building's layout, signs, wiring, and doors before automating an inspection route.

**Implementation Details:** Standalone synthetic markup used by the selector exercises:

```html
<form data-cy="order-form">
  <label for="quantity">Quantity</label>
  <input id="quantity" name="quantity" type="number" min="1" max="10">
  <button type="submit" data-cy="save-order">Save order</button>
  <output data-cy="order-status" aria-live="polite"></output>
</form>
```

This markup alone does not implement a backend or a successful save.

<a id="t2-3-1"></a>
### HTML

**Simplest Definition:** HTML describes the semantic structure of a web document.

**How to Explain in an Interview:** I use native elements and associated labels to understand roles, form behavior, keyboard interaction, and testability. A button is not equivalent to a clickable div, and an input's value differs from its text content. The trade-off is relying on meaningful stable semantics versus incidental layout. Test hooks can support automation without replacing accessibility. I also distinguish attributes in the original markup from properties or elements that JavaScript changes after rendering, because automation usually observes the live page.

**Real-World Analogy or Example:** A labeled door communicates purpose more reliably than a painted rectangle that happens to open.

**Implementation Details:** Accessible association from the declared form:

```html
<label for="quantity">Quantity</label>
<input id="quantity" name="quantity" type="number" min="1" max="10">
```

Client-side min/max validation must not replace server-side input validation.

<a id="t2-3-2"></a>
### CSS

**Simplest Definition:** CSS controls presentation and layout through rules that match elements.

**How to Explain in an Interview:** CSS affects visibility, layout, responsive behavior, and whether an interaction is realistically possible. I avoid treating a styling class as a stable test contract when a purpose-built hook or meaningful semantic locator is available. The trade-off is convenient existing selectors versus coupling tests to visual refactors. I also remember that hidden, off-screen, disabled, and covered are different states. A forced click can bypass a useful actionability signal and should not be the default response to a failing interaction.

**Real-World Analogy or Example:** Paint and furniture placement change how a room is used without changing its official address.

**Implementation Details:**

```css
[data-cy="order-form"] {
  display: grid;
  gap: 0.75rem;
  max-width: 24rem;
}
[data-cy="save-order"]:disabled { opacity: 0.5; }
```

Opacity alone does not disable a control; the actual disabled state must be set.

<a id="t2-3-3"></a>
### DOM

**Simplest Definition:** The DOM is the browser's live object representation of the document.

**How to Explain in an Interview:** I inspect the DOM that exists after rendering, not only the server's original HTML. Framework updates may replace nodes, which can stale cached references. Properties, attributes, and text can differ, and dispatching an event programmatically is not identical to a user's full interaction sequence. The trade-off is powerful direct access versus bypassing behavior the test should exercise. I use direct DOM APIs to understand mechanics, while browser automation normally uses supported typing, clicking, and observable waits.

**Real-World Analogy or Example:** The current room layout can differ from the original blueprint.

**Implementation Details:** Browser-console learning example for the declared form:

```javascript
const input = document.querySelector("#quantity");
if (!(input instanceof HTMLInputElement)) throw new Error("Quantity input missing");
input.value = "2";
input.dispatchEvent(new Event("input", { bubbles: true }));
```

Do not use this as a silent replacement for a failing real-user typing test.

<a id="t2-3-4"></a>
### HTTP / HTTPS

**Simplest Definition:** HTTP defines request/response semantics; HTTPS protects the connection with TLS.

**How to Explain in an Interview:** I understand methods, status codes, headers, bodies, cookies, and origins because browser tests often fail at a service boundary. A completed network call is not necessarily a successful business action, and a 200 response can still contain invalid data. The trade-off is using convenient clients versus preserving the real contract. HTTPS protects transport but does not authorize users or validate application input. I also distinguish browser CORS behavior from direct API-client behavior; they do not test the same security boundary.

**Real-World Analogy or Example:** A secure envelope protects delivery, not the correctness or permission of its contents.

**Implementation Details:** Native request with explicit method, content type, and expected outcome:

```javascript
const response = await fetch("http://127.0.0.1:3000/api/delivery-quote", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ totalMinor: 5000 })
});
if (response.status !== 200) throw new Error(`Unexpected HTTP ${response.status}`);
```

Local HTTP is for this controlled exercise; deployed sensitive traffic requires suitable HTTPS.

<a id="t2-3-5"></a>
### Browser Developer Tools

**Simplest Definition:** Developer tools inspect the live DOM, JavaScript execution, network exchanges, storage, and performance.

**How to Explain in an Interview:** I use developer tools to form a hypothesis before changing automation. I inspect the actual selector match, request timing, console errors, cookies, and rendering state around a failure. The trade-off is rich local diagnosis versus assuming one interactive session reproduces CI. I preserve safe evidence and compare browser, viewport, build, and data. Tokens, request payloads, and screenshots may be sensitive, so exporting everything to a ticket or external tool is not an acceptable default.

**Real-World Analogy or Example:** Use diagnostic instruments to identify the failing circuit instead of randomly replacing switches.

**Implementation Details:** Browser-console summary without printing full resource URLs:

```javascript
performance.getEntriesByType("resource").map(entry => ({
  initiator: entry.initiatorType,
  durationMilliseconds: entry.duration
}));
```

Timing entries are observations, not a complete load or accessibility audit.

<a id="t2-3-6"></a>
### CSS Selectors

**Simplest Definition:** CSS selectors identify elements by relationships, names, attributes, and other supported conditions.

**How to Explain in an Interview:** I choose a selector that expresses a stable unique intent. Purpose-built data attributes are often preferable to generated classes or long nth-child chains. The trade-off is maintaining a small test contract versus coupling to layout or text that changes for unrelated reasons. I verify match count and state rather than taking the first ambiguous element. CSS selectors cannot simply cross iframe documents or closed shadow roots; those boundaries require the browser framework's supported context handling.

**Real-World Analogy or Example:** Use a stable room number instead of third door after the movable cabinet.

**Implementation Details:** Cypress example against the declared markup:

```javascript
cy.get('[data-cy="order-form"] [data-cy="save-order"]')
  .should("have.length", 1)
  .and("be.enabled");
```

The assertion callback does not mutate the page.

<a id="t2-3-7"></a>
### XPath

**Simplest Definition:** XPath navigates document nodes using path expressions and predicates.

**How to Explain in an Interview:** XPath can express relationships and text-based predicates that are awkward in some CSS approaches. I use a short stable expression rather than an absolute path tied to every wrapper element. The trade-off is expressive navigation versus readability and fragility if text or structure changes. Selenium supports XPath directly; Cypress does not provide a built-in cy.xpath command. I declare any optional plugin instead of assuming it exists and prefer native supported selectors when they express the intent clearly.

**Real-World Analogy or Example:** Describe the labeled door inside a specific department, not every corridor turn from the entrance.

**Implementation Details:** Browser-native XPath inspection of the synthetic form:

```javascript
const result = document.evaluate(
  "//form[@data-cy='order-form']//button[@data-cy='save-order']",
  document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null
);
if (result.singleNodeValue === null) throw new Error("Save button missing");
```

**References:** [JavaScript guide](https://developer.mozilla.org/docs/Web/JavaScript/Guide), [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [C# guide](https://learn.microsoft.com/dotnet/csharp/), [Cypress command queue](https://docs.cypress.io/app/core-concepts/introduction-to-cypress), [Selenium locators](https://www.selenium.dev/documentation/webdriver/elements/locators/).
