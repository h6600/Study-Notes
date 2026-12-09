Notes are prepared by Harshal Dhake

<a id="angular-templates-and-directives"></a>
# 4. ANGULAR TEMPLATES AND DIRECTIVES

**Topic tree navigation:** Click any title to jump to its notes.

<pre>
<a href="#angular-templates-and-directives">4. ANGULAR TEMPLATES AND DIRECTIVES</a>
│   │
│   ├── <a href="#template-syntax">4.1 Template Syntax</a>
│   │   ├── <a href="#template-expressions">Template Expressions</a>
│   │   ├── <a href="#template-reference-variables">Template Reference Variables</a>
│   │   ├── <a href="#event-handling">Event Handling</a>
│   │   ├── <a href="#conditional-rendering">Conditional Rendering</a>
│   │   └── <a href="#list-rendering">List Rendering</a>
│   │
│   ├── <a href="#modern-control-flow">4.2 Modern Control Flow</a>
│   │   ├── <a href="#if">@if</a>
│   │   ├── <a href="#else">@else</a>
│   │   ├── <a href="#else-if">@else if</a>
│   │   ├── <a href="#for">@for</a>
│   │   ├── <a href="#empty">@empty</a>
│   │   ├── <a href="#switch">@switch</a>
│   │   ├── <a href="#case">@case</a>
│   │   └── <a href="#defer">@defer</a>
│   │
│   ├── <a href="#directives">4.3 Directives</a>
│   │   ├── <a href="#component-directives">Component Directives</a>
│   │   ├── <a href="#attribute-directives">Attribute Directives</a>
│   │   ├── <a href="#structural-directives">Structural Directives</a>
│   │   ├── <a href="#ngclass">ngClass</a>
│   │   ├── <a href="#ngstyle">ngStyle</a>
│   │   ├── <a href="#ngif-legacy">ngIf (Legacy)</a>
│   │   ├── <a href="#ngfor-legacy">ngFor (Legacy)</a>
│   │   └── <a href="#custom-directives">Custom Directives</a>
│   │
│   └── <a href="#pipes">4.4 Pipes</a>
│       ├── <a href="#what-is-a-pipe">What is a Pipe?</a>
│       ├── <a href="#datepipe">DatePipe</a>
│       ├── <a href="#currencypipe">CurrencyPipe</a>
│       ├── <a href="#decimalpipe">DecimalPipe</a>
│       ├── <a href="#uppercasepipe">UpperCasePipe</a>
│       ├── <a href="#lowercasepipe">LowerCasePipe</a>
│       ├── <a href="#asyncpipe">AsyncPipe</a>
│       ├── <a href="#custom-pipes">Custom Pipes</a>
│       └── <a href="#pure-vs-impure-pipes">Pure vs Impure Pipes</a>
│
</pre>

> All snippets are independent. Template fragments assume the named class fields
> exist and explicitly mention needed standalone imports. Built-in control-flow
> blocks need no CommonModule. Legacy structural-directive examples are for reading
> and migrating existing code: check the API and migration guidance for your
> installed release; these notes do not claim a particular removal/support status.

**Simplest Definition:** Templates describe UI structure, directives add behavior, and pipes format displayed values.

**How to Explain in an Interview:**
> I keep templates declarative: state determines which views exist, bindings connect values and actions, and small directives or pipes supply focused reusable behavior. Modern built-in control flow handles ordinary conditions and loops without structural-directive imports. Signals provide reactive state that templates can read directly. I avoid placing business workflows or expensive computation in rendering expressions. The trade-off is deciding when reuse deserves a directive or pipe and when ordinary HTML, a binding, or a component is already clearer.

**Real-World Analogy or Example:** A catalog shows a loading message, repeats product cards with stable IDs, formats prices, and applies an unavailable style.

**Implementation Details:** Independent component:

```typescript
import { Component, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
@Component({
  selector: 'app-catalog', standalone: true, imports: [CurrencyPipe],
  template: `
    @for (product of products(); track product.id) {
      <p [class.unavailable]="product.stock === 0">
        {{ product.name }}: {{ product.price | currency:'USD' }}
      </p>
    } @empty { <p>No products available.</p> }
  `
})
export class Catalog {
  readonly products = signal([{ id: 1, name: 'Mug', price: 12, stock: 3 }]);
}
```

Formatting a price is not currency conversion. Stable IDs should be unique within the rendered collection.

```mermaid
flowchart LR
    State["Signals / inputs"] --> Expressions["Template expressions"]
    Expressions --> Flow["Control flow: create views"]
    Expressions --> Bindings["Bindings: properties and classes"]
    Expressions --> Pipes["Pipes: format values"]
    Flow --> DOM["Rendered UI"]
    Bindings --> DOM
    Pipes --> DOM
    DOM --> Events["Events: user intent"]
    Events --> State
```

<a id="template-syntax"></a>
## 4.1 Template Syntax

**Simplest Definition:** Template syntax extends HTML with bindings, local references, control flow, and pipe expressions.

**How to Explain in an Interview:**
> I read a template as a description of a view rather than a sequence of instructions. Interpolation displays text, square brackets provide values, parentheses handle events, and blocks choose which views exist. Local references expose nearby controls without a document query. Angular checks the template against the component's types, but valid syntax is not the same as good design. I keep expressions cheap and accessible markup intact, moving complicated state decisions into computed values or clearly named operations.

**Real-World Analogy or Example:** A search field updates a signal, and the template displays a helpful prompt until a query exists.

**Implementation Details:** Independent component:

```typescript
import { Component, signal } from '@angular/core';
@Component({
  selector: 'app-query', standalone: true,
  template: `
    <input #query aria-label="Search" (input)="text.set(query.value)">
    @if (text()) { <p>Searching for {{ text() }}</p> }
    @else { <p>Enter a search term.</p> }
  `
})
export class Query { readonly text = signal(''); }
```

This only reflects the query; actual remote searching needs request coordination and error states.

<a id="template-expressions"></a>
### Template Expressions

**Simplest Definition:** Template expressions read component and local values to produce binding results.

**How to Explain in an Interview:**
> Angular expressions look familiar to JavaScript developers, but their scope and supported syntax are deliberately constrained. They can read component members, template locals, and supported operators rather than arbitrary global variables. I call signals to read them and prefer computed values for nontrivial derivation. Expressions may be evaluated repeatedly, so I avoid side effects, new requests, or large transformations during rendering. I also distinguish binding expressions from event statements, which are the place for user-triggered actions.

**Real-World Analogy or Example:** A checkout displays a derived subtotal without recomputing a complex price breakdown inside every interpolation.

**Implementation Details:** Related class-member and template fragments:

```typescript
// Inside a component; import computed and signal.
readonly quantity = signal(2);
readonly unitPrice = signal(12);
readonly subtotal = computed(() => this.quantity() * this.unitPrice());
```

```html
<p>Subtotal: {{ subtotal() }}</p>
<p>{{ customer()?.name ?? 'Guest' }}</p>
```

The second binding assumes `customer` is a nullable customer signal. Avoid asserting away nullability when a real loading state exists.

<a id="template-reference-variables"></a>
### Template Reference Variables

**Simplest Definition:** A template reference variable names a local element, component, directive export, or template.

**How to Explain in an Interview:**
> I use a hash reference when an event needs a nearby control or another template construct needs a reusable template. On a native input the reference points to that element; on a component it normally points to its instance. Directives can expose a named export for a reference to select. Scope follows the template view, so a reference declared inside an if or loop is not a general component property. This avoids unnecessary DOM queries while keeping access local and typed.

**Real-World Analogy or Example:** A search button reads the input next to it without manually querying the document by ID.

**Implementation Details:** Template fragment; the component defines `search(value: string)`:

```html
<label for="query">Search tickets</label>
<input id="query" #query type="search">
<button type="button" (click)="search(query.value)">Search</button>
```

`#query` is not an HTML ID and does not by itself create a class field. Use a view query when the class needs ongoing access.

<a id="event-handling"></a>
### Event Handling

**Simplest Definition:** Event handlers turn user or component events into intentional state changes.

**How to Explain in an Interview:**
> I keep event bindings small and delegate meaningful behavior to named methods. Native event payloads are browser objects, while component outputs can emit domain-specific values. I use native buttons and forms so keyboard behavior is preserved automatically. For a JavaScript-handled submit, I prevent the browser's default navigation deliberately rather than confusing it with propagation. High-frequency events also deserve performance attention: throttling, debouncing, or moving heavy work may be necessary depending on the interaction.

**Real-World Analogy or Example:** A search form submits from either the button or Enter key through one handler.

**Implementation Details:** Related template and class-method fragments:

```html
<form (submit)="submit($event, query.value)">
  <input #query aria-label="Search tickets" type="search">
  <button type="submit">Search</button>
</form>
```

```typescript
// Inside the component:
submit(event: Event, value: string): void {
  event.preventDefault();
  console.log('Search requested:', value.trim());
}
```

If using Angular forms, prefer their `ngSubmit` integration; do not log sensitive user input in production.

<a id="conditional-rendering"></a>
### Conditional Rendering

**Simplest Definition:** Conditional rendering creates only the view branch that matches current state.

**How to Explain in an Interview:**
> I distinguish not rendering content from merely hiding it with CSS. A false if condition removes the branch's component instances and their state, and recreates them when the condition becomes true again. Hiding can preserve state but may keep subscriptions and expensive views alive. I choose deliberately, especially for forms and tabs. A conditional UI is also not authorization: hiding an admin button does not prevent an unauthorized API call, so the server must enforce access.

**Real-World Analogy or Example:** Closing a temporary editor destroys its draft component unless the parent stores the draft elsewhere.

**Implementation Details:** Template fragment assuming `editing` is a writable boolean signal and `Editor` is imported:

```html
<button type="button" (click)="editing.update(toggle)">Toggle editor</button>
@if (editing()) {
  <app-editor />
} @else {
  <p>No editor open.</p>
}
```

The class defines `readonly toggle = (value: boolean) => !value;`. Angular templates do not support declaring an inline arrow callback for `update`.

<a id="list-rendering"></a>
### List Rendering

**Simplest Definition:** List rendering creates a repeated view for each item in a collection.

**How to Explain in an Interview:**
> I use a loop with a stable tracking key so Angular can associate an existing DOM view with the same logical item after changes. That helps preserve focus and avoids unnecessary recreation when records are refreshed. IDs should be unique and stable; indexes only fit collections whose positions and membership do not change in meaningful ways. Rendering every record can still be expensive, so very large lists may need pagination or virtualization rather than relying on tracking alone.

**Real-World Analogy or Example:** Reordering a task list should keep each task's edit field attached to that task, not its old array position.

**Implementation Details:** Template fragment; `tasks` is a signal of `{ id: string; title: string }[]`:

```html
<ol>
  @for (task of tasks(); track task.id; let row = $index) {
    <li>{{ row + 1 }}. {{ task.title }}</li>
  } @empty {
    <li>No tasks assigned.</li>
  }
</ol>
```

Do not generate random keys during rendering or track mutable titles.

<a id="modern-control-flow"></a>
## 4.2 Modern Control Flow

**Simplest Definition:** Built-in control-flow blocks express branches, repeated views, and deferred rendering directly in Angular templates.

**How to Explain in an Interview:**
> I prefer built-in blocks for ordinary view control because they express intent directly and do not require importing structural directives. If and switch handle state alternatives, for handles collections with tracking, and defer controls when eligible code is loaded and rendered. These features solve different problems; defer is not simply another if statement. I still model loading, error, and empty states explicitly. Clear state modeling matters more than compressing every rendering choice into a single expression.

**Real-World Analogy or Example:** A search page uses a switch for request state, a for loop for results, and defer for an optional chart.

**Implementation Details:** Template fragment assuming `loading` and `results` signals:

```html
@if (loading()) {
  <p role="status">Loading results…</p>
} @else {
  @for (result of results(); track result.id) {
    <p>{{ result.title }}</p>
  } @empty { <p>No matching results.</p> }
}
```

| Block | Responsibility | Important distinction |
|---|---|---|
| `@if` | Choose branch | Creates/destroys views |
| `@for` | Repeat views | Requires tracking expression |
| `@switch` | Match alternatives | Strict matching, no fallthrough |
| `@defer` | Defer eligible code/view | Not general data-fetch orchestration |

<a id="if"></a>
### @if

**Simplest Definition:** `@if` renders a block when its condition is truthy.

**How to Explain in an Interview:**
> I use if for conditional existence rather than CSS visibility. Angular creates the matching embedded view and destroys it when the condition stops matching. An alias can keep a complex expression readable and make a narrowed value available inside the branch. Truthiness is important: zero, empty strings, and nullish values do not behave like a successful nonempty object. I model the intended condition explicitly when a valid zero or empty result should still be displayed.

**Real-World Analogy or Example:** A profile header renders only after a nullable user signal contains an actual user.

**Implementation Details:** Template fragment; `user` is a signal of `{ name: string } | null`:

```html
@if (user(); as currentUser) {
  <h2>Welcome, {{ currentUser.name }}</h2>
}
@if (itemCount() === 0) {
  <p>Your cart is empty.</p>
}
```

The second binding assumes a numeric `itemCount` signal; use an explicit comparison rather than treating zero as missing data.

<a id="else"></a>
### @else

**Simplest Definition:** `@else` supplies the fallback branch for a preceding `@if`.

**How to Explain in an Interview:**
> Else makes two mutually exclusive views explicit in one place. I use it when the fallback has useful content, such as a guest prompt or a missing selection message, rather than leaving a blank screen. The branch is tied to its preceding if and is not an independently triggered block. Switching branches destroys the previous view, so local component state does not persist automatically. If that state matters, I store it in an owner with a longer lifetime.

**Real-World Analogy or Example:** An account panel shows a sign-in prompt instead of account actions when the user is not authenticated.

**Implementation Details:** Template fragment assuming `signedIn` is a boolean signal:

```html
@if (signedIn()) {
  <a href="/account">Manage account</a>
} @else {
  <a href="/sign-in">Sign in to continue</a>
}
```

These are ordinary document links; in a routed Angular application use imported `RouterLink` where client navigation is intended.

<a id="else-if"></a>
### @else if

**Simplest Definition:** `@else if` tests another condition only after preceding branches did not match.

**How to Explain in an Interview:**
> I use else-if for ordered conditions where precedence matters, such as loading before error before results. Only the first matching branch renders. I make the state model explicit so impossible combinations do not create accidental priorities, and often use a discriminated state or switch when the alternatives are named states rather than unrelated predicates. Long chains are a signal to simplify the view model, not just move the same confusing conditions into another file.

**Real-World Analogy or Example:** A search screen must not display a no-results message while its request is still in progress.

**Implementation Details:** Template fragment assuming `loading`, `error`, and `count` signals:

```html
@if (loading()) {
  <p role="status">Searching…</p>
} @else if (error()) {
  <p role="alert">{{ error() }}</p>
} @else if (count() === 0) {
  <p>No results.</p>
} @else {
  <p>{{ count() }} results found.</p>
}
```

Define whether stale results remain visible during refresh; this branch order intentionally hides them.

<a id="for"></a>
### @for

**Simplest Definition:** `@for` repeats a view for each item in an iterable using an explicit tracking expression.

**How to Explain in an Interview:**
> For connects collection data to repeated views and uses track to preserve the association between an item and its DOM. I prefer a stable domain ID rather than object identity when API refreshes create new objects. Context variables provide index, first, last, even, odd, and count information. The loop is a rendering construct, not a place for imperative break or continue. I filter the collection in computed state when only some records should render and avoid mutating source arrays invisibly.

**Real-World Analogy or Example:** A roster refreshed from the server keeps each employee row associated with the employee ID.

**Implementation Details:** Template fragment; `employees` is an array signal:

```html
<ul>
  @for (employee of employees(); track employee.id; let first = $first, odd = $odd) {
    <li [class.first]="first" [class.striped]="odd">{{ employee.name }}</li>
  }
</ul>
```

`track $index` is suitable for truly static collections, not a default for editable or reordered data.

<a id="empty"></a>
### @empty

**Simplest Definition:** `@empty` provides a fallback view when the associated `@for` collection has no items.

**How to Explain in an Interview:**
> I pair empty with a list so its no-items state stays next to the rendering logic it belongs to. Empty means the iterable has no entries; it does not mean a network request is still loading or has failed. I separate those states explicitly to avoid briefly telling users that no data exists before the response arrives. Good empty states explain the situation and, when useful, offer a next action such as changing filters or creating the first record.

**Real-World Analogy or Example:** A filtered ticket list suggests clearing filters when no ticket matches.

**Implementation Details:** Template fragment assuming `tickets` is a resolved list signal and `clearFilters()` exists:

```html
<ul>
  @for (ticket of tickets(); track ticket.id) {
    <li>{{ ticket.subject }}</li>
  } @empty {
    <li>No matching tickets. <button (click)="clearFilters()">Clear filters</button></li>
  }
</ul>
```

Place the whole loop behind an explicit loading/error branch when its data is asynchronous.

<a id="switch"></a>
### @switch

**Simplest Definition:** `@switch` selects a view by comparing a value with case expressions.

**How to Explain in an Interview:**
> Switch works well when a view corresponds to one of several named states. Angular uses strict matching, and cases do not fall through like JavaScript statements can. I include a default when unexpected values need a useful fallback. A discriminated view model can make the choices clearer than several unrelated booleans. I still validate external data because a TypeScript union alone cannot prevent an API from returning a new or malformed status at runtime.

**Real-World Analogy or Example:** An upload widget has idle, uploading, completed, and unexpected-status views.

**Implementation Details:** Template fragment assuming a `status` signal:

```html
@switch (status()) {
  @case ('idle') { <p>Choose a file.</p> }
  @case ('uploading') { <p role="status">Uploading…</p> }
  @case ('complete') { <p>Upload complete.</p> }
  @default { <p>Upload status unavailable.</p> }
}
```

This does not perform uploading; it only renders a status already managed by the component.

<a id="case"></a>
### @case

**Simplest Definition:** `@case` defines a matching branch inside a `@switch` block.

**How to Explain in an Interview:**
> A case should represent a meaningful value in the switch's domain, such as a permission level or workflow status. Matching is strict, so a numeric one is not the same as the string one. There is no need for break because Angular does not use statement fallthrough. I keep case content small and extract a component when one branch becomes a substantial feature. For broad ranges or ordered predicates, an if chain is usually more appropriate than forcing them into cases.

**Real-World Analogy or Example:** A delivery badge chooses a label based on an explicitly named shipment status.

**Implementation Details:** Template fragment assuming `shipmentStatus` is a string signal:

```html
@switch (shipmentStatus()) {
  @case ('packed') { <span>Packed, awaiting carrier</span> }
  @case ('shipped') { <span>On the way</span> }
  @case ('delivered') { <span>Delivered</span> }
  @default { <span>Check tracking for details</span> }
}
```

Do not use UI case selection to authorize access to shipment details; enforce permissions on the server.

<a id="defer"></a>
### @defer

**Simplest Definition:** `@defer` delays loading and rendering eligible template dependencies until a trigger occurs.

**How to Explain in an Interview:**
> I use defer for expensive, nonessential UI such as a chart below the fold. Eligible standalone dependencies can be split out of the initial load when they are not also referenced outside the defer block in the same file. Placeholder, loading, and error blocks control the experience around code loading. This is different from hiding already-loaded content with if, and it does not automatically defer unrelated API calls. I measure the loading benefit and consider accessibility, layout shift, and server-rendering behavior.

**Real-World Analogy or Example:** An analytics chart loads only when the user explicitly asks to see it, leaving the initial summary lightweight.

**Implementation Details:** Template fragment; import a standalone `SalesChart` in the owning component:

```html
@defer (on interaction) {
  <app-sales-chart />
} @placeholder {
  <button type="button">Load sales chart</button>
} @loading (after 100ms; minimum 300ms) {
  <p role="status">Loading chart code…</p>
} @error {
  <p>Unable to load chart. Please reload and try again.</p>
}
```

The placeholder's single button is the interaction target. Placeholder/loading dependencies load eagerly; component data errors need their own handling.

<a id="directives"></a>
## 4.3 Directives

**Simplest Definition:** Directives attach Angular behavior to elements; components are directives with a template.

**How to Explain in an Interview:**
> I separate three ideas: a component owns a view, an attribute directive enhances an existing element, and a structural directive creates or removes embedded views. Modern blocks cover common control flow, but custom directives remain useful for focused reusable behavior. I choose a directive when the host element should retain its native identity and semantics. A large feature with its own markup usually deserves a component instead, because hiding too much behavior on an attribute makes templates harder to understand.

**Real-World Analogy or Example:** A reusable hint directive adds tooltip text to many native controls without wrapping each control in another component.

**Implementation Details:** Independent attribute directive:

```typescript
import { Directive, input } from '@angular/core';
@Directive({
  selector: '[appHint]', standalone: true,
  host: { '[attr.title]': 'appHint()' }
})
export class Hint {
  readonly appHint = input.required<string>();
}
```

Consumer imports `Hint`: `<button appHint="Save this draft">Save</button>`. Native title text is supplemental, not a substitute for an accessible label or reliable help UI.

<a id="component-directives"></a>
### Component Directives

**Simplest Definition:** A component directive adds its own template to the directive model.

**How to Explain in an Interview:**
> A component is the right abstraction when reusable behavior also owns a piece of view structure. It can expose inputs and outputs, receive projected content, and encapsulate styles. An attribute directive instead enhances an existing host without supplying its own view. I do not make a component just to set one class on a button, but I do use one for a composed card or control. The boundary should make the DOM and interaction responsibilities clearer.

**Real-World Analogy or Example:** A notice panel provides a consistent heading and content region across several screens.

**Implementation Details:** Independent component:

```typescript
import { Component, input } from '@angular/core';
@Component({
  selector: 'app-notice', standalone: true,
  template: '<section><h2>{{ heading() }}</h2><ng-content /></section>'
})
export class Notice {
  readonly heading = input.required<string>();
}
```

Consumer example: `<app-notice heading="Maintenance"><p>Service resumes at noon.</p></app-notice>`. Choose heading levels appropriate to the surrounding document.

<a id="attribute-directives"></a>
### Attribute Directives

**Simplest Definition:** An attribute directive changes behavior or presentation on an existing host element.

**How to Explain in an Interview:**
> I use an attribute directive for focused behavior that should apply to different existing elements. Host bindings and listeners keep the relationship declarative and let Angular manage event listener cleanup. I avoid direct DOM manipulation when bindings can express the change, particularly for rendering portability. A directive should not silently change a control's semantics or compete with the host for ownership of the same style. Inputs should make customization explicit rather than relying on undocumented surrounding markup.

**Real-World Analogy or Example:** A compact-density directive applies the same padding rule to a family of native buttons.

**Implementation Details:** Independent directive:

```typescript
import { Directive, input } from '@angular/core';
@Directive({
  selector: 'button[appCompact]', standalone: true,
  host: { '[style.padding]': 'appCompact() ? "0.25rem 0.5rem" : null' }
})
export class Compact {
  readonly appCompact = input(true);
}
```

Import `Compact`, then use `<button [appCompact]="true">Save</button>`. Keep touch targets sufficiently large even when visual padding is reduced.

<a id="structural-directives"></a>
### Structural Directives

**Simplest Definition:** Structural directives manage embedded views using a template and a view container.

**How to Explain in an Interview:**
> A structural directive receives a TemplateRef and decides when to instantiate that template in a ViewContainerRef. The star syntax is shorthand for an ng-template wrapper, which is why only one star directive can occupy a single element. I use built-in blocks for ordinary conditions and loops, and reserve custom structural directives for genuinely reusable rendering semantics. Context typing and repeated updates need careful design; a small directive should not quietly recreate views on every check or leak them.

**Real-World Analogy or Example:** A deliberately simple render-once wrapper demonstrates how a template becomes an embedded view.

**Implementation Details:** Independent educational directive:

```typescript
import { Directive, OnInit, TemplateRef, ViewContainerRef, inject } from '@angular/core';
@Directive({ selector: '[appRenderOnce]', standalone: true })
export class RenderOnce implements OnInit {
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);
  ngOnInit(): void { this.container.createEmbeddedView(this.template); }
}
```

Import it and use `<p *appRenderOnce>Created once per directive instance.</p>`. This does not cache across destruction and is not a replacement for `@if`.

<a id="ngclass"></a>
### ngClass

**Simplest Definition:** NgClass conditionally adds or removes CSS classes from an element using structured values.

**How to Explain in an Interview:**
> NgClass is useful when several related classes are described together as an object, array, string, or supported collection. I import it explicitly in a standalone component. For one boolean class I prefer the simpler class-dot binding, which avoids an unnecessary directive dependency. Either way, class names describe visual state while CSS owns the styling. I keep expressions readable and use explicit state updates, rather than expecting a complicated inline object to repair unclear state ownership.

**Real-World Analogy or Example:** A ticket card can be both selected and overdue, with each state styled independently.

**Implementation Details:** Independent component:

```typescript
import { Component, input } from '@angular/core';
import { NgClass } from '@angular/common';
@Component({
  selector: 'app-ticket-card', standalone: true, imports: [NgClass],
  template: '<article [ngClass]="{ selected: selected(), overdue: overdue() }">Ticket</article>'
})
export class TicketCard {
  readonly selected = input(false);
  readonly overdue = input(false);
}
```

For a single state use `[class.selected]="selected()"`; avoid contradictory bindings that compete for the same class.

<a id="ngstyle"></a>
### ngStyle

**Simplest Definition:** NgStyle applies a set of inline style declarations from an object.

**How to Explain in an Interview:**
> I use NgStyle when several dynamic style values naturally belong together. It accepts property names with optional unit suffixes, and null values can remove styles. For one changing width or color, a direct style binding is usually clearer. I prefer classes for predefined themes and states because inline styles have stronger precedence and are harder to override. Dynamic style values should also be constrained by the component's domain rather than copied blindly from external configuration.

**Real-World Analogy or Example:** A resizable preview panel receives a bounded width while its normal spacing and typography remain in CSS.

**Implementation Details:** Independent component:

```typescript
import { Component, computed, input } from '@angular/core';
import { NgStyle } from '@angular/common';
@Component({
  selector: 'app-preview', standalone: true, imports: [NgStyle],
  template: '<div [ngStyle]="styles()">Preview</div>'
})
export class Preview {
  readonly width = input(320);
  readonly styles = computed(() => ({ 'width.px': Math.max(160, Math.min(800, this.width())) }));
}
```

A direct `[style.width.px]` binding is an equally valid simpler choice for this single property.

<a id="ngif-legacy"></a>
### ngIf (Legacy)

**Simplest Definition:** NgIf is the legacy structural-directive syntax for conditionally creating embedded views.

**How to Explain in an Interview:**
> I recognize star-ngIf in existing applications and understand that it creates or destroys a view, rather than merely hiding an element. It requires the directive through an import or module, unlike the modern if block. When migrating I preserve the condition, local aliases, and else-template behavior rather than only changing punctuation. I prefer built-in if for new code. Legacy here identifies the older approach; the exact deprecation or availability status must be checked against the installed Angular release.

**Real-World Analogy or Example:** An older account panel uses an else template for its signed-out message.

**Implementation Details:** Existing-template example; its standalone owner imports `NgIf` from `@angular/common` where provided by the target release:

```html
<p *ngIf="signedIn(); else guest">Welcome back.</p>
<ng-template #guest><p>Please sign in.</p></ng-template>
```

Modern equivalent, independent alternative:

```html
@if (signedIn()) { <p>Welcome back.</p> }
@else { <p>Please sign in.</p> }
```

Both alternatives destroy inactive branch views. Do not retain both in the same rendered UI.

<a id="ngfor-legacy"></a>
### ngFor (Legacy)

**Simplest Definition:** NgFor is the legacy structural-directive syntax for rendering an iterable with optional tracking.

**How to Explain in an Interview:**
> I understand star-ngFor because many existing templates use its microsyntax for iteration and local variables. A trackBy callback returns stable identity so refreshed data can reuse the correct views. Modern for expresses the tracking key directly and provides an empty block, which is my preference for new templates. Migration must preserve identity and context aliases, not just the visible text. I check the target Angular release for legacy API availability rather than treating the word legacy as a version-specific support claim.

**Real-World Analogy or Example:** An older task table preserves row identity through a task-ID trackBy function.

**Implementation Details:** Existing-template and class-method fragments; owner imports `NgFor` from `@angular/common` where available:

```html
<p *ngFor="let task of tasks(); index as i; trackBy: trackTask">
  {{ i + 1 }}. {{ task.title }}
</p>
```

```typescript
// Inside the component:
trackTask(_index: number, task: { id: string }): string { return task.id; }
```

Modern alternative:

```html
@for (task of tasks(); track task.id; let i = $index) {
  <p>{{ i + 1 }}. {{ task.title }}</p>
}
```

Do not track by a field that changes when the user edits the row.

<a id="custom-directives"></a>
### Custom Directives

**Simplest Definition:** A custom directive packages application-specific behavior for reuse on matching elements.

**How to Explain in an Interview:**
> I build a custom directive when several templates need the same small host behavior and a component wrapper would be unnecessary. I define a narrow selector, clear inputs, and explicit outputs when the behavior produces domain-relevant events. Host metadata is a declarative way to attach listeners and bindings. I keep cleanup near any external resource setup and test the behavior on a real host element. I avoid broad directives that silently intercept unrelated interactions or hide essential business rules from the template.

**Real-World Analogy or Example:** Several editable fields let Escape return focus to a known toolbar control.

**Implementation Details:** Independent directive:

```typescript
import { Directive, input } from '@angular/core';
@Directive({
  selector: '[appEscapeFocus]', standalone: true,
  host: { '(keydown.escape)': 'returnFocus()' }
})
export class EscapeFocus {
  readonly appEscapeFocus = input.required<HTMLElement>();
  returnFocus(): void { this.appEscapeFocus().focus(); }
}
```

Consumer imports it: `<button #toolbar>Toolbar</button><input [appEscapeFocus]="toolbar" aria-label="Edit">`. The target must be focusable; do not override established dialog behavior accidentally.

<a id="pipes"></a>
## 4.4 Pipes

**Simplest Definition:** Pipes transform values for display without changing their source.

**How to Explain in an Interview:**
> I use pipes for presentation transformations such as dates, currency, and readable labels. They make formatting intent visible in the template and keep domain calculations elsewhere. Standalone components import the pipes they use. Most pipes are pure, so Angular reruns them when a primitive argument or object reference changes rather than inspecting every nested mutation. Locale-sensitive formatting also needs the right locale data. I avoid using pipes for side effects, data persistence, or transformations that should alter the underlying model.

**Real-World Analogy or Example:** An invoice stores numeric totals and timestamps but displays them using the customer's locale conventions.

**Implementation Details:** Template fragment; import `DatePipe` and `CurrencyPipe` in the standalone owner:

```html
<p>Issued: {{ issuedAt() | date:'mediumDate':'UTC' }}</p>
<p>Total: {{ total() | currency:'USD':'symbol':'1.2-2' }}</p>
```

`issuedAt` and `total` are signals. Locale formatting is not timezone selection, currency conversion, or financial rounding policy.

<a id="what-is-a-pipe"></a>
### What is a Pipe?

**Simplest Definition:** A pipe is a named template transformation implemented through a transform method.

**How to Explain in an Interview:**
> A pipe takes a value, optional arguments, and returns a display result. The vertical bar syntax keeps that intent readable in a template, and pipes can be chained. I use a custom pipe when the same formatting rule appears in several views, not just to move arbitrary business code out of sight. By default a pipe is pure, so it should depend only on its explicit arguments. That makes its behavior predictable and avoids repeated expensive work during checks.

**Real-World Analogy or Example:** A shared pipe formats a duration in seconds into a compact minute label on multiple media cards.

**Implementation Details:** Independent pure pipe:

```typescript
import { Pipe, PipeTransform } from '@angular/core';
@Pipe({ name: 'minutes', standalone: true })
export class MinutesPipe implements PipeTransform {
  transform(seconds: number): string {
    return `${Math.floor(seconds / 60)} min`;
  }
}
```

Import `MinutesPipe`, then use `{{ 125 | minutes }}`. Define handling for negative or nonfinite values if they can enter the domain.

<a id="datepipe"></a>
### DatePipe

**Simplest Definition:** DatePipe formats a supported date value using a format, timezone, and locale.

**How to Explain in an Interview:**
> I use DatePipe to present a timestamp rather than manually assembling date strings. I choose the timezone explicitly when the product requires consistent display, because otherwise local environments can show different dates near midnight. Locale controls formatting conventions, not the underlying instant. I avoid ambiguous input strings and use a timestamp or ISO value with an offset for instants. DatePipe is pure, so I replace a mutated Date object when I need a new result rather than changing it in place.

**Real-World Analogy or Example:** An audit log displays every event in UTC so support staff in different regions see the same timeline.

**Implementation Details:** Template fragment; owner imports `DatePipe`:

```html
<time [attr.datetime]="createdAt()">
  {{ createdAt() | date:"yyyy-MM-dd HH:mm":"UTC" }} UTC
</time>
```

Assume `createdAt = signal('2026-12-08T10:00:00Z')`. Register additional locale data before using locales not already included; keep date-only business values distinct from instants.

<a id="currencypipe"></a>
### CurrencyPipe

**Simplest Definition:** CurrencyPipe formats a number with currency-specific symbols and locale conventions.

**How to Explain in an Interview:**
> CurrencyPipe handles presentation details such as symbols, grouping, and decimal digits. I pass the currency code explicitly when several currencies are possible instead of assuming the symbol uniquely identifies the currency. It does not convert exchange rates, enforce accounting rules, or eliminate binary floating-point issues. I keep stored amounts and financial rounding policy in the domain layer, often using integer minor units or a deliberate decimal strategy, and format only at the view boundary.

**Real-World Analogy or Example:** An international invoice displays USD and CAD clearly instead of showing an ambiguous dollar sign alone.

**Implementation Details:** Template fragment; owner imports `CurrencyPipe`:

```html
<p>{{ 1234.5 | currency:'USD':'code':'1.2-2':'en-US' }}</p>
<p>{{ 1234.5 | currency:'CAD':'code':'1.2-2':'en-US' }}</p>
```

When storing integer minor units, convert according to that currency's exponent; not every currency has two decimal minor-unit digits.

<a id="decimalpipe"></a>
### DecimalPipe

**Simplest Definition:** DecimalPipe, used as `number` in templates, formats numeric values with grouping and digit rules.

**How to Explain in an Interview:**
> I use DecimalPipe when a plain numeric value needs readable grouping and controlled decimal precision. Its digitsInfo format specifies minimum integer digits, minimum fractional digits, and maximum fractional digits. The result is a display string, not a safe value to send back into arithmetic, especially because decimal and grouping separators vary by locale. Formatting may round the visible result without changing the model. I keep business precision decisions separate and make units explicit alongside the number.

**Real-World Analogy or Example:** A delivery dashboard shows package weight to two decimal places while retaining the original measurement.

**Implementation Details:** Template fragment; owner imports `DecimalPipe`:

```html
<p>{{ 1234.567 | number:'1.2-2':'en-US' }} kg</p>
```

The displayed value is `1,234.57 kg`. Do not parse a localized formatted string as if it were a locale-independent API number.

<a id="uppercasepipe"></a>
### UpperCasePipe

**Simplest Definition:** UpperCasePipe converts a text value to uppercase for display.

**How to Explain in an Interview:**
> I use UpperCasePipe for a display transformation when uppercase is part of the view requirement, while preserving the original data. If capitalization is purely visual, CSS text-transform may be a better fit because it avoids changing the displayed text value in the template logic. I do not use uppercase conversion as a universal normalization or identity rule; language-sensitive casing and backend comparison rules can differ. The choice should reflect whether I need a transformed string or just a visual style.

**Real-World Analogy or Example:** A shipping label displays a short status prominently without replacing the stored status text.

**Implementation Details:** Template fragment; owner imports `UpperCasePipe`:

```html
<span>{{ 'ready for dispatch' | uppercase }}</span>
```

Presentation-only alternative:

```css
.shipping-status { text-transform: uppercase; }
```

Avoid long all-caps paragraphs; uppercase styling can reduce readability.

<a id="lowercasepipe"></a>
### LowerCasePipe

**Simplest Definition:** LowerCasePipe converts a text value to lowercase for display.

**How to Explain in an Interview:**
> LowerCasePipe is a small presentation tool, not a general data-cleaning pipeline. I use it when the view intentionally displays lowercase text and keep canonical values unchanged. It does not trim whitespace, validate an identifier, remove accents, or implement a locale-aware search strategy. For email addresses, usernames, and other identifiers, normalization rules belong in the domain and backend contract. I also consider CSS text-transform when the requirement is only visual rather than a transformed text result.

**Real-World Analogy or Example:** A tag browser presents imported display labels consistently while preserving the source label for editing.

**Implementation Details:** Template fragment; owner imports `LowerCasePipe`:

```html
<span>{{ 'REFERENCE NOTES' | lowercase }}</span>
```

Domain normalization is a separate operation with explicit rules; do not derive authorization identifiers from a presentation pipe.

<a id="asyncpipe"></a>
### AsyncPipe

**Simplest Definition:** AsyncPipe subscribes to an observable or promise and exposes its latest value to the template.

**How to Explain in an Interview:**
> I use AsyncPipe when a view directly consumes an asynchronous stream. It marks the view for checking when values arrive, switches subscriptions when the source reference changes, and cleans up observable subscriptions when the view is destroyed. I keep the observable reference stable rather than creating a fresh cold stream in a template call. Each use can create a subscription, so I alias once when several bindings need the same result. Error and loading states still need explicit modeling.

**Real-World Analogy or Example:** A live dashboard displays a ticking elapsed counter only while its view exists.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { interval, map, startWith } from 'rxjs';
@Component({
  selector: 'app-clock', standalone: true, imports: [AsyncPipe],
  template: '@if ({ value: seconds$ | async }; as clock) { <p>{{ clock.value ?? 0 }} seconds</p> }'
})
export class Clock {
  readonly seconds$ = interval(1000).pipe(map(value => value + 1), startWith(0));
}
```

The object alias preserves valid zero values. Promises cannot generally be canceled just by abandoning their view.

<a id="custom-pipes"></a>
### Custom Pipes

**Simplest Definition:** A custom pipe packages an application-specific display transformation under a template name.

**How to Explain in an Interview:**
> I create a custom pipe when a presentation rule is repeated and deserves a clear, tested contract. I define the accepted input, arguments, null behavior, and return type, and keep it pure unless there is a measured reason not to. I pass changing context as arguments instead of reading hidden mutable state because pure pipe caching depends on explicit input changes. A pipe should not issue a request on every transform call or mutate the value it receives.

**Real-World Analogy or Example:** Several document lists abbreviate long reference codes while preserving a consistent fallback for missing values.

**Implementation Details:** Independent pipe:

```typescript
import { Pipe, PipeTransform } from '@angular/core';
@Pipe({ name: 'shortCode', standalone: true })
export class ShortCodePipe implements PipeTransform {
  transform(value: string | null | undefined, limit = 12): string {
    if (value == null) return '—';
    const size = Math.max(1, Math.floor(limit));
    return value.length > size ? `${value.slice(0, size)}…` : value;
  }
}
```

Import it and use `{{ document.code | shortCode:8 }}`. This truncates UTF-16 code units; use grapheme-aware handling for arbitrary user-facing Unicode text.

<a id="pure-vs-impure-pipes"></a>
### Pure vs Impure Pipes

**Simplest Definition:** Pure pipes run when explicit argument values or references change; impure pipes run whenever their view is checked.

**How to Explain in an Interview:**
> I default to pure pipes because they are predictable and avoid repeating transformations on unchanged arguments. If an array is mutated in place, a pure pipe may keep its previous result because the reference did not change. An immutable update is usually a better solution than making the pipe impure. Impure pipes can support unusual mutable integrations, but their work repeats during view checks and can become expensive. They are not a mechanism for forcing a skipped view to be checked.

**Real-World Analogy or Example:** A filtered product list updates reliably when the store replaces its array instead of pushing invisibly into the existing value.

**Implementation Details:** Independent pure pipe plus signal-update fragment:

```typescript
import { Pipe, PipeTransform } from '@angular/core';
@Pipe({ name: 'available', standalone: true })
export class AvailablePipe implements PipeTransform {
  transform(items: readonly { id: number; inStock: boolean }[]) {
    return items.filter(item => item.inStock);
  }
}
```

```typescript
// Inside a component with an items signal; this replaces the reference:
add(): void {
  this.items.update(items => [...items, { id: 2, inStock: true }]);
}
```

| Concern | Pure (default) | Impure (`pure: false`) |
|---|---|---|
| Trigger | Changed explicit argument value/reference | Each check of its view |
| Nested mutation | Not detected by itself | Can inspect it when checked |
| Best fit | Deterministic display transforms | Narrow, measured mutable integrations |
| Cost risk | Expensive work on argument changes | Repeated work during frequent checks |

AsyncPipe is impure for its asynchronous integration, but it does not resubscribe to an unchanged observable on every check.
