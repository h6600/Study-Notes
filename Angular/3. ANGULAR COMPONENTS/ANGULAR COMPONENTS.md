Notes are prepared by Harshal Dhake

<a id="angular-components"></a>
# 3. ANGULAR COMPONENTS

**Topic tree navigation:** Click any title to jump to its notes.

<pre>
<a href="#angular-components">3. ANGULAR COMPONENTS</a>
│   │
│   ├── <a href="#component-basics">3.1 Component Basics</a>
│   │   ├── <a href="#what-is-a-component">What is a Component?</a>
│   │   ├── <a href="#component-decorator">@Component Decorator</a>
│   │   ├── <a href="#standalone-components">Standalone Components</a>
│   │   ├── <a href="#component-selector">Component Selector</a>
│   │   ├── <a href="#template">Template</a>
│   │   ├── <a href="#styles">Styles</a>
│   │   ├── <a href="#component-class">Component Class</a>
│   │   └── <a href="#component-communication-basics">Component Communication</a>
│   │
│   ├── <a href="#data-binding">3.2 Data Binding</a>
│   │   ├── <a href="#interpolation">Interpolation {{ }}</a>
│   │   ├── <a href="#property-binding">Property Binding [property]</a>
│   │   ├── <a href="#event-binding">Event Binding (event)</a>
│   │   ├── <a href="#two-way-binding">Two-Way Binding [(ngModel)]</a>
│   │   └── <a href="#class-and-style-binding">Class and Style Binding</a>
│   │
│   ├── <a href="#component-communication">3.3 Component Communication</a>
│   │   ├── <a href="#parent-to-child">Parent to Child</a>
│   │   ├── <a href="#child-to-parent">Child to Parent</a>
│   │   ├── <a href="#input-and-output">input() and output()</a>
│   │   ├── <a href="#input-and-output-decorators">@Input and @Output</a>
│   │   ├── <a href="#eventemitter">EventEmitter</a>
│   │   ├── <a href="#viewchild">ViewChild</a>
│   │   ├── <a href="#contentchild">ContentChild</a>
│   │   └── <a href="#shared-services">Shared Services</a>
│   │
│   └── <a href="#component-lifecycle">3.4 Component Lifecycle</a>
│       ├── <a href="#constructor">constructor</a>
│       ├── <a href="#ngoninit">ngOnInit</a>
│       ├── <a href="#ngonchanges">ngOnChanges</a>
│       ├── <a href="#ngdocheck">ngDoCheck</a>
│       ├── <a href="#ngaftercontentinit">ngAfterContentInit</a>
│       ├── <a href="#ngafterviewinit">ngAfterViewInit</a>
│       ├── <a href="#ngondestroy">ngOnDestroy</a>
│       └── <a href="#destroyref">DestroyRef</a>
│
</pre>

> Examples are independent snippets, not one application. Complete component examples
> include imports and metadata; fragments explicitly identify their placement and
> assumed dependencies. New examples prefer standalone components, signal inputs,
> outputs, and signal queries. Decorator APIs are shown for existing-code literacy,
> without assuming they are unavailable in your Angular release.

**Simplest Definition:** A component owns a portion of the interface through a class, template, styles, and an explicit public contract.

**How to Explain in an Interview:**
> I treat a component as a view boundary with a clear responsibility. It receives data, renders state, and reports user intent without requiring callers to know its internal DOM. Signals are useful for local reactive state and computed values, while services handle shared behavior. I keep ownership explicit so parent and child do not both mutate the same data. The main trade-off is granularity: components should be reusable and understandable without splitting every small piece of markup into unnecessary layers.

**Real-World Analogy or Example:** A cart line displays product details and emits a removal request; the cart owner decides how to update the order.

**Implementation Details:** Independent child component:

```typescript
import { Component, input, output } from '@angular/core';
@Component({
  selector: 'app-cart-line', standalone: true,
  template: '<span>{{ name() }}</span><button (click)="remove.emit(id())">Remove</button>'
})
export class CartLine {
  readonly id = input.required<string>();
  readonly name = input.required<string>();
  readonly remove = output<string>();
}
```

An importing parent supplies both required inputs and handles `(remove)`. Outputs do not automatically change the parent's data.

```mermaid
flowchart LR
    Parent["Parent owns cart"] -->|"input: item data"| Child["Cart-line component"]
    Child -->|"output: remove intent"| Parent
    Parent -->|"update"| State["Cart state"]
    State -->|"new input values"| Child
    Service["Injected API service"] <-->|"load/save"| Parent
```

<a id="component-basics"></a>
## 3.1 Component Basics

**Simplest Definition:** Component basics cover the metadata, view, state, and dependency boundaries needed to build a reusable UI unit.

**How to Explain in an Interview:**
> I start by defining what the component owns and what its caller must provide. Metadata describes how Angular recognizes and renders it, the template displays state, and the class contains interaction logic. A standalone component lists its template dependencies locally. I prefer derived state over duplicate mutable fields, and avoid mixing network access directly into reusable presentation components. Clear boundaries make the component easier to test, but I do not add abstractions until there is a real responsibility to separate.

**Real-World Analogy or Example:** A quantity control owns its temporary count but delegates checkout and persistence to a larger workflow.

**Implementation Details:** Independent component:

```typescript
import { Component, computed, signal } from '@angular/core';
@Component({
  selector: 'app-quantity', standalone: true,
  template: '<button [disabled]="atLimit()" (click)="add()">Count: {{ count() }}</button>'
})
export class Quantity {
  readonly count = signal(0);
  readonly atLimit = computed(() => this.count() >= 5);
  add(): void { this.count.update(value => Math.min(value + 1, 5)); }
}
```

The method enforces the limit too; a disabled button is not a business-rule boundary.

<a id="what-is-a-component"></a>
### What is a Component?

**Simplest Definition:** A component is an Angular directive with its own view.

**How to Explain in an Interview:**
> A component combines the logic and rendering for a specific piece of the application. Angular creates an instance when that component appears in a view or route, connects its bindings, and manages its lifecycle. The component is not just a TypeScript class because metadata and the compiled template are part of its behavior. I design its inputs and outputs like a small API. That improves reuse, while keeping domain orchestration outside very generic visual components.

**Real-World Analogy or Example:** A reusable alert component displays a supplied message in several unrelated features.

**Implementation Details:** Independent component:

```typescript
import { Component, input } from '@angular/core';
@Component({
  selector: 'app-alert', standalone: true,
  template: '<p role="alert">{{ message() }}</p>'
})
export class Alert {
  readonly message = input.required<string>();
}
```

Use `role="alert"` for important dynamic messages, not every ordinary piece of text.

<a id="component-decorator"></a>
### @Component Decorator

**Simplest Definition:** `@Component` supplies the metadata Angular uses to compile and instantiate a component.

**How to Explain in an Interview:**
> The Component decorator connects a class to its selector, template, styles, and dependencies. In standalone code, imports lists the components, directives, and pipes available to the template, while providers affects dependency injection scope. Those are different responsibilities. Metadata is analyzed by Angular's compiler, so I keep it statically understandable. I also choose change detection deliberately and use explicit reactive updates rather than assuming a decorator option can repair unclear state ownership.

**Real-World Analogy or Example:** A price label imports CurrencyPipe because only that template dependency is needed.

**Implementation Details:** Independent component:

```typescript
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
@Component({
  selector: 'app-price', standalone: true, imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '{{ amount() | currency:"USD" }}'
})
export class Price {
  readonly amount = input.required<number>();
}
```

OnPush is not “render once”; signal updates, input updates, and relevant events can trigger checks.

<a id="standalone-components"></a>
### Standalone Components

**Simplest Definition:** A standalone component declares its own template dependencies without needing an NgModule declaration.

**How to Explain in an Interview:**
> Standalone components make the dependency boundary visible where the component is defined. I import a child component, directive, or pipe directly instead of declaring the component in an NgModule. They can participate in lazy routes and interoperate with module-based libraries. This simplifies composition, but it does not eliminate dependency injection scopes or all architectural decisions. I keep template imports narrow and remember that built-in control-flow blocks do not require CommonModule imports.

**Real-World Analogy or Example:** A confirmation screen imports only a reusable action button and displays it conditionally.

**Implementation Details:** Independent pair of components:

```typescript
import { Component, input } from '@angular/core';
@Component({ selector: 'app-action', standalone: true, template: '<button>Confirm</button>' })
export class Action {}
@Component({
  selector: 'app-confirm', standalone: true, imports: [Action],
  template: '@if (ready()) { <app-action /> }'
})
export class Confirm {
  readonly ready = input(false);
}
```

Standalone template imports do not automatically create application-wide service instances.

<a id="component-selector"></a>
### Component Selector

**Simplest Definition:** A selector tells Angular which template elements should instantiate a component.

**How to Explain in an Interview:**
> I normally use a distinctive element selector with the project's prefix so custom components are easy to recognize and avoid collisions. Angular matches selectors during template compilation rather than repeatedly querying the DOM for new matches. The parent still has to import the standalone component or a module exporting it. Selector choice is part of the public API, so changing it can break many templates. It is not a route path and does not define a browser custom element automatically.

**Real-World Analogy or Example:** A design-system avatar is consistently used as `app-avatar` throughout the portal.

**Implementation Details:** Independent component and consumer-template fragment:

```typescript
import { Component } from '@angular/core';
@Component({
  selector: 'app-avatar', standalone: true,
  template: '<span aria-hidden="true">👤</span>'
})
export class Avatar {}
```

```html
<!-- Parent imports Avatar. -->
<app-avatar />
```

Supply an accessible name nearby when the avatar conveys identity rather than decoration.

<a id="template"></a>
### Template

**Simplest Definition:** A template is Angular-enhanced HTML that describes how component state becomes a view.

**How to Explain in an Interview:**
> Templates express binding, control flow, and component composition declaratively. I keep them focused on presentation and move complex domain calculations into tested functions or computed state. Angular expressions resemble JavaScript but are not an unrestricted JavaScript execution environment. I also avoid expensive or side-effecting calls during rendering because expressions can be evaluated repeatedly. Templates benefit from strict checking, but I still review semantic HTML, keyboard behavior, and meaningful loading and empty states.

**Real-World Analogy or Example:** An order panel shows either an order number or a prompt to choose an order.

**Implementation Details:** Component-template fragment assuming `selectedOrder` is a signal of an order or null:

```html
@if (selectedOrder(); as order) {
  <h2>Order {{ order.id }}</h2>
  <p>{{ order.customerName }}</p>
} @else {
  <p>Select an order to view details.</p>
}
```

External templates use `templateUrl`; inline templates use `template`. Both have the same binding rules.

<a id="styles"></a>
### Styles

**Simplest Definition:** Component styles define presentation associated with a component's view.

**How to Explain in an Interview:**
> Angular's default emulated encapsulation scopes component style selectors so ordinary rules do not accidentally style another component's internal view. It is not a security boundary or the same as native Shadow DOM. Global styles and inherited properties can still affect a component. I use host styling and CSS custom properties for deliberate customization rather than reaching into child internals. That keeps implementation details replaceable and avoids fragile selectors tied to a library's generated markup.

**Real-World Analogy or Example:** A reusable badge controls its border and spacing while the parent supplies a theme color through a custom property.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
@Component({
  selector: 'app-badge', standalone: true, template: '<ng-content />',
  styles: [`
    :host { display: inline-block; padding: .25rem .5rem;
            border: 1px solid var(--badge-color, #345); border-radius: .4rem; }
  `]
})
export class Badge {}
```

Projected content is owned by the declaring view; do not assume component-scoped selectors style all projected internals.

<a id="component-class"></a>
### Component Class

**Simplest Definition:** The component class holds view state, injected dependencies, and handlers used by its template.

**How to Explain in an Interview:**
> I treat the class as the view's state and interaction layer, not a dumping ground for every business rule. Signals hold local reactive values, computed derives values without duplicate state, and methods represent intentional actions. Services supply reusable capabilities. I keep template-visible members accessible to template checking and internal details private. A clean class makes state transitions easy to follow, while avoiding getters or methods that secretly perform expensive work whenever the template reads them.

**Real-World Analogy or Example:** A product list derives its visible count from the selected filter instead of manually keeping a second counter synchronized.

**Implementation Details:** Independent component:

```typescript
import { Component, computed, signal } from '@angular/core';
@Component({
  selector: 'app-filter', standalone: true,
  template: '<button (click)="toggle()">Only available: {{ onlyAvailable() }}</button><p>{{ visibleCount() }}</p>'
})
export class Filter {
  readonly onlyAvailable = signal(false);
  readonly visibleCount = computed(() => this.onlyAvailable() ? 3 : 8);
  toggle(): void { this.onlyAvailable.update(value => !value); }
}
```

The fixed counts illustrate state derivation; a real list derives them from actual product data.

<a id="component-communication-basics"></a>
### Component Communication

**Simplest Definition:** Component communication moves data and user intent across view boundaries through explicit APIs.

**How to Explain in an Interview:**
> For a direct relationship I pass values down through inputs and send intent up through outputs. The parent remains the owner of the source state. For distant components I may use a shared service, but I avoid turning every interaction into a global event. Queries are useful when I need an actual child capability, such as focusing an input, rather than ordinary data transfer. The choice should preserve ownership and keep the component understandable without knowing the whole application.

**Real-World Analogy or Example:** A favorite button receives whether an item is selected and reports a toggle request rather than mutating the parent item directly.

**Implementation Details:** Independent child component:

```typescript
import { Component, input, output } from '@angular/core';
@Component({
  selector: 'app-favorite', standalone: true,
  template: '<button [attr.aria-pressed]="selected()" (click)="toggle.emit()">Favorite</button>'
})
export class Favorite {
  readonly selected = input(false);
  readonly toggle = output<void>();
}
```

The parent handles `(toggle)` and updates the input value.

<a id="data-binding"></a>
## 3.2 Data Binding

**Simplest Definition:** Binding connects component values and actions to template text, properties, and events.

**How to Explain in an Interview:**
> I choose binding syntax based on direction and purpose. Interpolation displays text, property binding updates a DOM or component property, and event binding calls a handler when something happens. Two-way syntax combines an input with a corresponding change event. These mechanisms do not mean every value should be mutable in both directions. I prefer clear one-way ownership, using two-way binding for focused editable controls where the convenience does not hide an important state transition.

**Real-World Analogy or Example:** A Save button shows the current label, becomes disabled during a request, and invokes a save handler on click.

**Implementation Details:** Independent component:

```typescript
import { Component, signal } from '@angular/core';
@Component({
  selector: 'app-save', standalone: true,
  template: '<button [disabled]="saved()" (click)="save()">{{ saved() ? "Saved" : "Save" }}</button>'
})
export class Save {
  readonly saved = signal(false);
  save(): void { this.saved.set(true); }
}
```

This demonstrates binding only; actual asynchronous saves require failure and retry handling.

<a id="interpolation"></a>
### Interpolation {{ }}

**Simplest Definition:** Interpolation inserts an expression's string representation into template text or an interpolated attribute value.

**How to Explain in an Interview:**
> I use interpolation for readable text derived from component state, such as a greeting or count. Signal values are read by calling the signal. Angular treats interpolated text as text rather than executing it as HTML, which is an important safety default. I use property binding for non-string values such as disabled. Expressions should be cheap and free of side effects, and complex formatting usually belongs in a computed value or pipe rather than a long template expression.

**Real-World Analogy or Example:** A dashboard greeting updates when the current user's display name changes.

**Implementation Details:** Independent component:

```typescript
import { Component, signal } from '@angular/core';
@Component({
  selector: 'app-greeting', standalone: true,
  template: '<h1>Hello, {{ name() }}</h1><p>{{ count() }} open tickets</p>'
})
export class Greeting {
  readonly name = signal('Ada');
  readonly count = signal(4);
}
```

Interpolating user-supplied markup does not render it as HTML; avoid bypassing sanitization to change that casually.

<a id="property-binding"></a>
### Property Binding [property]

**Simplest Definition:** Property binding assigns an expression value to a DOM property or component/directive input.

**How to Explain in an Interview:**
> Property binding preserves the expression's value type, so a boolean expression can actually control disabled rather than producing a misleading string attribute. A binding can target a DOM property or an input exposed by another component. I distinguish it from attribute binding, where attr is needed for values such as ARIA attributes. Binding does not clone objects, so passing a mutable object still shares its reference. Clear update ownership remains necessary even with strongly typed inputs.

**Real-World Analogy or Example:** A checkout button is disabled until the user accepts the terms.

**Implementation Details:** Independent component:

```typescript
import { Component, signal } from '@angular/core';
@Component({
  selector: 'app-checkout', standalone: true,
  template: `
    <button [disabled]="!accepted()" [attr.aria-busy]="saving()">Checkout</button>
  `
})
export class Checkout {
  readonly accepted = signal(false);
  readonly saving = signal(false);
}
```

An ARIA state communicates semantics but does not implement disabled behavior or validation.

<a id="event-binding"></a>
### Event Binding (event)

**Simplest Definition:** Event binding runs a template statement when a DOM event or component output occurs.

**How to Explain in an Interview:**
> Event binding represents the view sending an interaction into the component. For DOM events, dollar-event carries a browser event; for component outputs, it carries the payload chosen by that component. I keep substantial behavior in a named handler and use template references when they simplify access to an input value. Preventing a browser default is different from stopping propagation. I also preserve native semantics so keyboard users can trigger the same action without custom key handling.

**Real-World Analogy or Example:** A search field sends its current text to a handler every time the user edits it.

**Implementation Details:** Independent component:

```typescript
import { Component, signal } from '@angular/core';
@Component({
  selector: 'app-search', standalone: true,
  template: '<input #search aria-label="Search" (input)="setQuery(search.value)"><p>{{ query() }}</p>'
})
export class Search {
  readonly query = signal('');
  setQuery(value: string): void { this.query.set(value.trimStart()); }
}
```

For server-side search, debounce requests and handle stale responses rather than issuing uncontrolled requests for every keystroke.

<a id="two-way-binding"></a>
### Two-Way Binding [(ngModel)]

**Simplest Definition:** `[(ngModel)]` combines model-to-control binding with control-to-model change notification.

**How to Explain in an Interview:**
> NgModel is part of template-driven forms and connects a form control to component state. The banana-in-a-box syntax is shorthand for an input binding and its change event. In standalone components I import FormsModule, and controls inside a form normally need a name. I use it for straightforward forms, while choosing reactive forms for more explicit validation and dynamic workflows. Two-way convenience should not obscure which component owns a value or where validation and persistence happen.

**Real-World Analogy or Example:** A small preferences form lets the user edit a display name and immediately previews it.

**Implementation Details:** Independent component with the expanded, signal-friendly equivalent:

```typescript
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-preferences', standalone: true, imports: [FormsModule],
  template: `
    <form>
      <label>Name <input name="name" [ngModel]="name()" (ngModelChange)="name.set($event)"></label>
      <p>Preview: {{ name() }}</p>
    </form>
  `
})
export class Preferences { readonly name = signal('Ada'); }
```

For an ordinary writable class property `name = 'Ada'`, the shorthand is `[(ngModel)]="name"`. Do not bind a two-way target to the call expression `name()`.

<a id="class-and-style-binding"></a>
### Class and Style Binding

**Simplest Definition:** Class and style bindings update CSS classes or inline styles from component state.

**How to Explain in an Interview:**
> I use class bindings for semantic visual states such as selected or invalid, keeping the actual presentation in CSS. Style bindings are useful for genuinely dynamic values such as a progress width, including explicit units when needed. I avoid building large inline-style objects when a class would be clearer and easier to theme. When binding class or style objects I replace references rather than mutating them in place, and I never rely on color alone to communicate meaning.

**Real-World Analogy or Example:** A progress display changes its width and marks the task complete with both text and a class.

**Implementation Details:** Template and class-member fragments:

```html
<div role="progressbar" aria-label="Upload" aria-valuemin="0" aria-valuemax="100"
     [attr.aria-valuenow]="progress()">
  <div class="bar" [class.complete]="progress() === 100"
       [style.width.%]="progress()"></div>
</div>
<p>{{ progress() }}% uploaded</p>
```

```typescript
// Inside the component; import signal from @angular/core.
readonly progress = signal(40);
```

Clamp actual progress values to 0–100; CSS for `.bar` belongs in the component stylesheet.

<a id="component-communication"></a>
## 3.3 Component Communication

**Simplest Definition:** Communication APIs connect related components while keeping data ownership and dependency scope explicit.

**How to Explain in an Interview:**
> I choose the least coupled mechanism that fits the relationship. Inputs and outputs are ideal for parent-child contracts. A query is appropriate for a child capability, such as focus, and content queries address projected content rather than the component's own view. A shared service works for coordinated state across distant views, provided its lifetime is correct. I avoid using queries to reach into another component's private state because that makes internal refactoring unexpectedly break its callers.

**Real-World Analogy or Example:** A wizard owns the current step, child forms emit completion intent, and a scoped service stores the draft across sibling steps.

**Implementation Details:** Parent-template and state fragments assuming an imported `Step` component:

```html
<app-step [step]="currentStep()" (completed)="advance()" />
```

```typescript
// Inside the parent component; import signal.
readonly currentStep = signal(1);
advance(): void { this.currentStep.update(step => Math.min(step + 1, 3)); }
```

The child contract is `step = input.required<number>()` and `completed = output<void>()`; imports and metadata are omitted from this fragment.

<a id="parent-to-child"></a>
### Parent to Child

**Simplest Definition:** A parent passes values into a child's declared inputs.

**How to Explain in an Interview:**
> Inputs make a child's data requirements visible and testable. I use required inputs when rendering without the value would be invalid, and defaults for genuinely optional behavior. Signal inputs are read-only from the child's perspective, so an edit should emit intent rather than overwrite the parent's state. Passing an object still shares a reference, which is why immutable updates matter. I keep business ownership in the parent and make presentational children react to supplied values.

**Real-World Analogy or Example:** A product page supplies its current price to a reusable price label.

**Implementation Details:** Independent child plus parent-template fragment:

```typescript
import { Component, input } from '@angular/core';
@Component({ selector: 'app-price-label', standalone: true, template: '{{ amount() }}' })
export class PriceLabel {
  readonly amount = input.required<number>();
}
```

```html
<!-- Import PriceLabel in the parent; productPrice is a number signal. -->
<app-price-label [amount]="productPrice()" />
```

Do not read a required input in a constructor before Angular has supplied it.

<a id="child-to-parent"></a>
### Child to Parent

**Simplest Definition:** A child emits an output event that the parent handles.

**How to Explain in an Interview:**
> I use outputs to report what happened or what the user requested without prescribing the parent's implementation. A delete button can emit a record ID while its parent decides whether to confirm, call an API, or update local state. Output names and payload types form a public contract, so I keep them specific and avoid colliding with native DOM events. Angular outputs do not bubble through the DOM, so intermediate components must deliberately forward events when necessary.

**Real-World Analogy or Example:** A ticket row requests closure, but the list owner manages the server request and rollback on failure.

**Implementation Details:** Independent child and consumer fragment:

```typescript
import { Component, input, output } from '@angular/core';
@Component({
  selector: 'app-close-ticket', standalone: true,
  template: '<button (click)="closeRequested.emit(id())">Close ticket</button>'
})
export class CloseTicket {
  readonly id = input.required<string>();
  readonly closeRequested = output<string>();
}
```

```html
<!-- Parent imports CloseTicket and defines closeTicket(id: string). -->
<app-close-ticket [id]="ticket.id" (closeRequested)="closeTicket($event)" />
```

An emitted request is not evidence that the operation succeeded.

<a id="input-and-output"></a>
### input() and output()

**Simplest Definition:** `input()` declares signal-based inputs, while `output()` declares typed component events.

**How to Explain in an Interview:**
> I use input for values owned by a caller and output for events the component publishes. An input is a signal, so I call it to read the current value and can derive computed state from it. An output is not a signal and does not represent stored state; I call emit to notify subscribers. These initializer APIs are recognized by Angular's compiler and belong in supported class field declarations. For intentional two-way component state, model is a separate API.

**Real-World Analogy or Example:** A quantity editor displays a supplied quantity and requests an increased value without directly changing the input.

**Implementation Details:** Independent component:

```typescript
import { Component, computed, input, output } from '@angular/core';
@Component({
  selector: 'app-quantity-editor', standalone: true,
  template: '<button (click)="quantityRequested.emit(next())">Set {{ next() }}</button>'
})
export class QuantityEditor {
  readonly quantity = input.required<number>();
  readonly next = computed(() => this.quantity() + 1);
  readonly quantityRequested = output<number>();
}
```

`readonly` protects the field binding; the input signal itself is not a writable signal.

<a id="input-and-output-decorators"></a>
### @Input and @Output

**Simplest Definition:** `@Input` and `@Output` are decorator-based APIs for declaring a component's incoming values and outgoing events.

**How to Explain in an Interview:**
> I recognize these APIs because many Angular applications and libraries use them. An Input decorator exposes a property to parent binding, while Output commonly exposes an EventEmitter. Signal inputs and the output initializer are my preference for new examples, but the decorator APIs should not be called unavailable just because newer alternatives exist. When migrating, I review setters, aliases, required values, and lifecycle behavior rather than performing a purely mechanical replacement that might alter the component's contract.

**Real-World Analogy or Example:** An older reusable save button continues to accept a disabled value and publish a save request.

**Implementation Details:** Independent decorator-based component:

```typescript
import { Component, EventEmitter, Input, Output } from '@angular/core';
@Component({
  selector: 'app-save-button', standalone: true,
  template: '<button [disabled]="disabled" (click)="saveRequested.emit()">Save</button>'
})
export class SaveButton {
  @Input() disabled = false;
  @Output() readonly saveRequested = new EventEmitter<void>();
}
```

Decorator inputs are ordinary properties, so read `disabled`, not `disabled()`.

<a id="eventemitter"></a>
### EventEmitter

**Simplest Definition:** EventEmitter is Angular's event-producing utility commonly used with decorator-based outputs.

**How to Explain in an Interview:**
> In existing code I expect EventEmitter on a component or directive output, where emit communicates a typed event to the parent. I do not use it as a general application event bus merely because its API resembles an RxJS Subject. For services I prefer signals for state or explicit observable contracts for event streams. Output initializers are a simpler choice for new component APIs. I also avoid depending on unusual emission timing to compensate for an incorrect ownership or lifecycle design.

**Real-World Analogy or Example:** A file picker emits the selected file, leaving upload policy to the hosting screen.

**Implementation Details:** Component-class fragment and matching template; import `EventEmitter` and `Output`:

```typescript
@Output() readonly fileSelected = new EventEmitter<File>();
select(input: HTMLInputElement): void {
  const file = input.files?.item(0);
  if (file) this.fileSelected.emit(file);
}
```

```html
<input #picker type="file" aria-label="Choose attachment" (change)="select(picker)">
```

Client file type or size checks improve UX; the server must independently validate uploads.

<a id="viewchild"></a>
### ViewChild

**Simplest Definition:** A view query finds a child or reference declared in the component's own template.

**How to Explain in an Interview:**
> I use a view query when I need a child capability or a DOM reference, such as moving focus after an explicit user action. The modern viewChild function exposes a reactive query result, while decorator-based ViewChild is common in existing code. A conditional child may not exist, so optional queries need guards. Queries do not justify reaching into private state. I also distinguish query availability from safe DOM timing and avoid browser-only work during server rendering.

**Real-World Analogy or Example:** A search toolbar has a button that returns keyboard focus to its search field.

**Implementation Details:** Independent component:

```typescript
import { Component, ElementRef, viewChild } from '@angular/core';
@Component({
  selector: 'app-search-focus', standalone: true,
  template: '<input #search aria-label="Search"><button (click)="focusSearch()">Focus search</button>'
})
export class SearchFocus {
  readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  focusSearch(): void { this.search()?.nativeElement.focus(); }
}
```

With `@ViewChild`, dynamic results are available by `ngAfterViewInit`; `static: true` has different timing and does not track later structural changes.

<a id="contentchild"></a>
### ContentChild

**Simplest Definition:** A content query finds a child projected into a component by its consumer.

**How to Explain in an Interview:**
> I use content queries for composition APIs where the consumer supplies content, such as a panel heading or an optional action directive. That differs from view queries, which inspect the component's own template. The signal contentChild API updates as matching content changes; decorator ContentChild is common in older code. Queries do not pierce arbitrary component boundaries. I prefer a typed directive token when designing a reusable library contract, rather than relying on fragile DOM selectors and undocumented markup.

**Real-World Analogy or Example:** A panel detects whether its caller supplied a heading and renders a fallback when none exists.

**Implementation Details:** Independent directive and receiving component:

```typescript
import { Component, Directive, contentChild } from '@angular/core';
@Directive({ selector: '[panelTitle]', standalone: true })
export class PanelTitle {}
@Component({
  selector: 'app-panel', standalone: true,
  template: '@if (!title()) { <h2>Details</h2> } <ng-content />'
})
export class Panel {
  readonly title = contentChild(PanelTitle);
}
```

Consumer imports both: `<app-panel><h2 panelTitle>Order</h2></app-panel>`. Merely projecting an `h2` without the directive will not satisfy this query.

<a id="shared-services"></a>
### Shared Services

**Simplest Definition:** An injected shared service coordinates reusable behavior or state across components in its provider scope.

**How to Explain in an Interview:**
> A service is useful when sibling or distant components need coordinated state without passing every value through intermediate templates. I expose read-only state and named operations so callers cannot bypass update rules. Provider scope defines sharing: a root provider is application-wide, while a component provider is isolated to that subtree. I avoid global services for temporary form state unless that lifetime is intentional. Shared state simplifies coordination, but hidden mutable dependencies can make testing and navigation behavior harder to reason about.

**Real-World Analogy or Example:** A cart icon and checkout summary observe one cart count and update through the same operation.

**Implementation Details:** Independent service:

```typescript
import { Injectable, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly countState = signal(0);
  readonly count = this.countState.asReadonly();
  addOne(): void { this.countState.update(count => count + 1); }
}
```

Consumers use `inject(CartStore)`. Read-only signal access does not deeply freeze object values stored in a signal.

<a id="component-lifecycle"></a>
## 3.4 Component Lifecycle

**Simplest Definition:** Lifecycle hooks describe key moments in component creation, input updates, view checking, and destruction.

**How to Explain in an Interview:**
> I choose lifecycle hooks based on what information is available at that moment. Construction is for dependency setup, initialization hooks can use bound inputs, and view hooks can access initialized children. Changes and checks can repeat, while init hooks run once per instance. Cleanup releases external resources when the instance is destroyed. I avoid mutating bound state during Angular's checking traversal. For DOM measurement after rendering, a render callback is often more appropriate than forcing work into a view-init hook.

**Real-World Analogy or Example:** A ticket editor starts a timer for its lifetime and reliably stops it when navigation removes the editor.

**Implementation Details:** Independent component with explicit teardown:

```typescript
import { Component, DestroyRef, inject, signal } from '@angular/core';
@Component({ selector: 'app-elapsed', standalone: true, template: '{{ seconds() }} seconds' })
export class Elapsed {
  readonly seconds = signal(0);
  constructor() {
    const timer = setInterval(() => this.seconds.update(value => value + 1), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
```

For SSR, avoid starting unnecessary server-side timers; place browser-only work behind an appropriate platform/render boundary.

```mermaid
flowchart TD
    Construct["constructor"] --> Changes["initial ngOnChanges if inputs change"]
    Changes --> Init["ngOnInit"]
    Init --> Check["ngDoCheck"]
    Check --> Content["ngAfterContentInit once"]
    Content --> View["ngAfterViewInit once"]
    View --> Updates["Later checks: ngOnChanges when needed, ngDoCheck"]
    Updates --> Updates
    Updates --> Destroy["ngOnDestroy / DestroyRef cleanup"]
```

This is a focused sketch; content/view checked hooks and render callbacks also exist.

<a id="constructor"></a>
### constructor

**Simplest Definition:** The constructor runs when Angular creates the class instance, before bound inputs are initialized.

**How to Explain in an Interview:**
> A constructor is a JavaScript class feature, not an Angular lifecycle interface. I use it or field initializers for dependency injection and cheap setup that does not require inputs or child views. Injection-context APIs can be called there. Reading a required input too early can fail because Angular has not supplied it yet. I avoid starting major business workflows in construction; that makes instantiation easier to test and keeps input-dependent initialization in the appropriate lifecycle or reactive mechanism.

**Real-World Analogy or Example:** An editor acquires its logging dependency immediately, but waits until initialization to use its ticket ID input.

**Implementation Details:** Independent component:

```typescript
import { Component, DestroyRef, inject } from '@angular/core';
@Component({ selector: 'app-session', standalone: true, template: 'Session' })
export class Session {
  private readonly destroyRef = inject(DestroyRef);
  constructor() {
    this.destroyRef.onDestroy(() => console.debug('Session view destroyed'));
  }
}
```

Do not call `inject()` in arbitrary later methods unless an injection context is explicitly provided.

<a id="ngoninit"></a>
### ngOnInit

**Simplest Definition:** `ngOnInit` runs once after Angular initializes the component's initial inputs.

**How to Explain in an Interview:**
> I use ngOnInit for one-time setup that depends on the initial input values. It runs after the first ngOnChanges when that hook applies, but before the component's own view is fully initialized. It does not rerun when an input changes, so I avoid using it as a substitute for reactive derivation. A copied input value can become stale. For values that should follow inputs, computed state is often clearer than maintaining a second mutable field through lifecycle hooks.

**Real-World Analogy or Example:** An editor captures the initial server value as a draft, intentionally allowing later local edits.

**Implementation Details:** Independent component:

```typescript
import { Component, OnInit, input, signal } from '@angular/core';
@Component({ selector: 'app-draft', standalone: true, template: '{{ draft() }}' })
export class Draft implements OnInit {
  readonly initialText = input.required<string>();
  readonly draft = signal('');
  ngOnInit(): void { this.draft.set(this.initialText()); }
}
```

This intentionally snapshots once; decide explicitly what should happen when `initialText` later changes.

<a id="ngonchanges"></a>
### ngOnChanges

**Simplest Definition:** `ngOnChanges` receives records of Angular input value changes before the component's template is checked.

**How to Explain in an Interview:**
> I use ngOnChanges when I need to compare previous and current input values or coordinate imperative work from input changes. The first call can occur before ngOnInit, and SimpleChange indicates whether it is the first change. It is not a deep object mutation observer, so mutating a nested field on an unchanged reference may not trigger the behavior a developer expects. For straightforward derived UI state, signal inputs and computed values often remove the need for the hook entirely.

**Real-World Analogy or Example:** An editor resets its selection when a genuinely different ticket is supplied.

**Implementation Details:** Independent hook example using a decorator input for familiar change-record access:

```typescript
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
@Component({ selector: 'app-ticket-state', standalone: true, template: '{{ selectedTab }}' })
export class TicketState implements OnChanges {
  @Input() ticketId = '';
  selectedTab = 'details';
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['ticketId']) this.selectedTab = 'details';
  }
}
```

If an input has an alias, change records use the TypeScript property name, not the template alias.

<a id="ngdocheck"></a>
### ngDoCheck

**Simplest Definition:** `ngDoCheck` runs during checks of a component and allows custom change-detection work.

**How to Explain in an Interview:**
> NgDoCheck is an escape hatch for detecting changes that normal input identity checks do not capture. It can run frequently, so I keep any work tiny and avoid network calls, expensive collection scans, or unconditional state writes. Most new code should use immutable updates and reactive state instead. If a legacy integration mutates an object in place, a narrowly scoped custom check may be justified, but I document that cost and plan to improve the boundary rather than normalizing hidden mutation.

**Real-World Analogy or Example:** A wrapper temporarily monitors a mutable legacy object's revision number.

**Implementation Details:** Independent legacy-boundary example:

```typescript
import { Component, DoCheck, Input } from '@angular/core';
@Component({ selector: 'app-legacy-status', standalone: true, template: 'Legacy wrapper' })
export class LegacyStatus implements DoCheck {
  @Input() record = { revision: 0 };
  private seen = 0;
  ngDoCheck(): void {
    if (this.record.revision !== this.seen) {
      this.seen = this.record.revision;
      console.debug('Legacy revision', this.seen);
    }
  }
}
```

This does not make an otherwise skipped subtree run; arrange proper notifications at the integration boundary.

<a id="ngaftercontentinit"></a>
### ngAfterContentInit

**Simplest Definition:** `ngAfterContentInit` runs once after Angular initializes the component's projected content.

**How to Explain in an Interview:**
> This hook concerns content supplied by the consumer through projection, not elements declared inside the component's own template. I can inspect initialized content queries there when using decorator-based queries. It runs once, so it is not enough to track projected children that later appear or disappear; signal queries or query change handling fit those cases. I avoid changing already-checked bindings in the hook, since doing so can create expression-changed errors and usually indicates the initialization belongs elsewhere.

**Real-World Analogy or Example:** A panel reports whether the caller supplied a title directive during its initial composition.

**Implementation Details:** Independent decorator-query example:

```typescript
import { AfterContentInit, Component, ContentChild, Directive } from '@angular/core';
@Directive({ selector: '[panelHeading]', standalone: true })
export class PanelHeading {}
@Component({ selector: 'app-content-panel', standalone: true, template: '<ng-content />' })
export class ContentPanel implements AfterContentInit {
  @ContentChild(PanelHeading) heading?: PanelHeading;
  ngAfterContentInit(): void { console.debug('Has title:', !!this.heading); }
}
```

The consumer imports `PanelHeading` and applies it to projected content. Use a reactive content query for ongoing UI derivation.

<a id="ngafterviewinit"></a>
### ngAfterViewInit

**Simplest Definition:** `ngAfterViewInit` runs once after the component's own view and view children are initialized.

**How to Explain in an Interview:**
> I use ngAfterViewInit to know that decorator-based dynamic view queries have their initial results. That is different from saying the browser has finished every layout or that it is safe to mutate any binding. For DOM measurement and browser-only integration, afterNextRender is often the clearer timing primitive and does not run during server rendering. I avoid making initialization depend on arbitrary timeouts. Conditional children may change later, so a one-time view hook is not a complete observation strategy.

**Real-World Analogy or Example:** A wrapper confirms that its initial input exists, while deferring layout measurement to a render callback.

**Implementation Details:** Independent view-query example:

```typescript
import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
@Component({
  selector: 'app-view-check', standalone: true,
  template: '<input #field aria-label="Reference">'
})
export class ViewCheck implements AfterViewInit {
  @ViewChild('field') field?: ElementRef<HTMLInputElement>;
  ngAfterViewInit(): void { console.debug('Input available:', !!this.field); }
}
```

For browser measurement, register `afterNextRender(() => { /* measure DOM */ })` in an injection context; do not treat view-init as browser-only.

<a id="ngondestroy"></a>
### ngOnDestroy

**Simplest Definition:** `ngOnDestroy` runs immediately before Angular destroys a component instance.

**How to Explain in an Interview:**
> I use destruction cleanup for resources whose lifetime should match the component: timers, external listeners, observers, and manual subscriptions. Not every observable needs a manual unsubscribe, but long-lived subscriptions are a common leak. AsyncPipe and takeUntilDestroyed can handle routine cases more locally. I also guard against late asynchronous results updating an obsolete view. Destruction is not a reliable browser-close persistence mechanism, so important data should be saved through deliberate application actions rather than waiting for this hook.

**Real-World Analogy or Example:** Leaving a live ticket screen stops its polling timer instead of continuing requests in the background.

**Implementation Details:** Independent component:

```typescript
import { Component, OnDestroy, OnInit } from '@angular/core';
@Component({ selector: 'app-poller', standalone: true, template: 'Polling demonstration' })
export class Poller implements OnInit, OnDestroy {
  private timer?: ReturnType<typeof setInterval>;
  ngOnInit(): void {
    this.timer = setInterval(() => console.debug('Refresh requested'), 30000);
  }
  ngOnDestroy(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
  }
}
```

A production poller should also handle errors, overlapping requests, visibility, and browser-only execution.

<a id="destroyref"></a>
### DestroyRef

**Simplest Definition:** DestroyRef registers cleanup callbacks against the lifetime of the context in which it is injected.

**How to Explain in an Interview:**
> DestroyRef lets me keep setup and cleanup next to each other instead of collecting unrelated teardown in one lifecycle method. In a component it follows that component's destruction, while a root service's context can live much longer. I can pass a DestroyRef explicitly to takeUntilDestroyed when subscribing outside an injection context. I choose the correct lifetime rather than assuming cleanup always means route departure. It is especially useful in reusable helpers that need cleanup without implementing an Angular lifecycle interface.

**Real-World Analogy or Example:** A component's periodic status stream automatically unsubscribes when that component is removed.

**Implementation Details:** Independent component:

```typescript
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
@Component({ selector: 'app-ticks', standalone: true, template: '{{ ticks() }}' })
export class Ticks {
  readonly ticks = signal(0);
  private readonly destroyRef = inject(DestroyRef);
  constructor() {
    interval(1000).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => this.ticks.set(value + 1));
  }
}
```

This demonstration starts in construction; a real SSR-enabled screen should avoid unnecessary server-side intervals.
