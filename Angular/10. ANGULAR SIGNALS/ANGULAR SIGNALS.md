Notes are prepared by Harshal Dhake

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#signals">10. ANGULAR SIGNALS</a>
│   │
│   ├── <a href="#fundamentals">10.1 Signal Fundamentals</a>
│   │   ├── <a href="#what-signals">What are Signals?</a>
│   │   ├── <a href="#signal">signal()</a>
│   │   ├── <a href="#computed">computed()</a>
│   │   ├── <a href="#effect">effect()</a>
│   │   ├── <a href="#set">set()</a>
│   │   └── <a href="#update">update()</a>
│   │
│   ├── <a href="#components">10.2 Signal-Based Components</a>
│   │   ├── <a href="#input">input()</a>
│   │   ├── <a href="#output">output()</a>
│   │   ├── <a href="#model">model()</a>
│   │   ├── <a href="#queries">Signal Queries</a>
│   │   └── <a href="#component-state">Signal-Based State</a>
│   │
│   └── <a href="#advanced">10.3 Advanced Signals</a>
│       ├── <a href="#signals-observables">Signals vs Observables</a>
│       ├── <a href="#to-signal">toSignal()</a>
│       ├── <a href="#to-observable">toObservable()</a>
│       ├── <a href="#linked-signal">linkedSignal()</a>
│       ├── <a href="#resources">Resource APIs</a>
│       ├── <a href="#services">Signal-Based Services</a>
│       └── <a href="#reactive-state">Reactive State Management</a>
│
</pre>

> Independent examples, not one application. Component field snippets belong inside a standalone component; service fields belong inside an injectable service. Imports are shown per snippet. APIs such as `linkedSignal` and resources depend on your installed Angular release; check its API reference rather than assuming availability or stability. Traditional components can use signals without becoming a different component type.

<a id="signals"></a>
# 10. ANGULAR SIGNALS

**Simplest Definition:** Signals are synchronous containers whose reads Angular can track. They connect changing state to derived values and rendering.

**How to Explain in an Interview:** I use signals to make ownership and dependencies of state explicit. A writable signal owns a value, a computed signal derives another value, and Angular tracks template reads to refresh affected views. Effects connect reactive state to imperative systems, rather than copying one signal into another. Signals simplify synchronous UI state, but they do not replace HTTP, event streams, or server validation. I combine them with RxJS when cancellation or time-based behavior matters.

**Real-World Analogy or Example:** A checkout subtotal changes when quantity changes, without manually recalculating it in every click handler.

**Implementation Details:** Independent state graph:

```ts
import { signal, computed } from '@angular/core';
const quantity = signal(2);
const unitPrice = signal(15);
const subtotal = computed(() => quantity() * unitPrice());
quantity.update(n => n + 1);
console.log(subtotal()); // 45
```

```mermaid
flowchart LR
    Quantity[Writable quantity] --> Subtotal[Computed subtotal]
    Price[Writable unit price] --> Subtotal
    Subtotal --> View[Template read]
    Quantity --> Storage[Effect: external synchronization]
```

Avoid in-place mutation of object values: dependency notification normally compares references.

<a id="fundamentals"></a>
## 10.1 Signal Fundamentals

**Simplest Definition:** The fundamentals separate writable source state, derived state, and side effects.

**How to Explain in an Interview:** I start by identifying the smallest values that actually need to change. Those become writable signals. Values that can be calculated from them become computed signals, so I cannot accidentally update a total without updating its inputs. I reserve effects for external work such as telemetry or integrating a chart. This division removes synchronization bugs and makes tests straightforward. The trade-off is learning dependency tracking and avoiding hidden mutations that Angular cannot observe.

**Real-World Analogy or Example:** A temperature converter stores Celsius and derives Fahrenheit instead of storing two independently editable temperatures.

**Implementation Details:** Pure graph; no injection context required:

```ts
import { signal, computed } from '@angular/core';
const celsius = signal(20);
const fahrenheit = computed(() => celsius() * 9 / 5 + 32);
celsius.set(25);
```

Do not use an effect merely to assign `fahrenheit`; a computed expresses that invariant.

<a id="what-signals"></a>
### What are Signals?

**Simplest Definition:** A signal is a getter function wrapping a current value. Reading it in a reactive consumer establishes a dependency.

**How to Explain in an Interview:** A signal answers “what is the value now?” rather than representing every event over time. Calling its getter returns the value synchronously. When a tracked consumer reads it, Angular records that relationship and invalidates the consumer after a relevant change. Dependencies can change with conditional reads, so unused branches stop contributing dependencies. This is useful for focused UI updates, but I still need immutable updates for nested data and streams for event history.

**Real-World Analogy or Example:** A dashboard reads the current inventory number; an audit log needs the separate stream of inventory events.

**Implementation Details:**

```ts
import { signal, computed } from '@angular/core';
const showTax = signal(false);
const tax = signal(12);
const displayedTax = computed(() => showTax() ? tax() : 0);
```

While `showTax()` is false, this computation does not read or depend on `tax`.

<a id="signal"></a>
### signal()

**Simplest Definition:** `signal(initialValue)` creates writable synchronous state with an initial value.

**How to Explain in an Interview:** I use signal when a component or service genuinely owns a changing value. Its initial value defines what consumers see before any interaction or response arrives. I choose explicit types for nullable or empty initial states, and expose a read-only view when other code should not write directly. Signals are not automatically deeply immutable: an object inside one remains an ordinary object. The design benefit comes from controlled writes and tracked reads, not from magical mutation detection.

**Real-World Analogy or Example:** A search panel owns its current query, while child components receive only the value they need.

**Implementation Details:**

```ts
import { signal } from '@angular/core';
type User = { id: string; name: string };
const selectedUser = signal<User | null>(null);
const publicSelection = selectedUser.asReadonly();
selectedUser.set({ id: 'u1', name: 'Mina' });
```

Read-only prevents calling `set`, not mutating nested objects; prefer readonly models where practical.

<a id="computed"></a>
### computed()

**Simplest Definition:** `computed()` creates a lazy, memoized read-only value derived from signal reads.

**How to Explain in an Interview:** Computed is my default for derived state such as filtered products or form summaries. Angular evaluates it when needed, caches its result, and invalidates that cache when tracked inputs change. I keep the computation pure so repeated evaluation cannot trigger requests or alter other state. This avoids duplicated state and the ordering problems of effects that copy values. Expensive calculations still cost time when invalidated, so memoization is not a substitute for profiling or better algorithms.

**Real-World Analogy or Example:** A cart badge derives its total item count from cart lines.

**Implementation Details:**

```ts
import { signal, computed } from '@angular/core';
const lines = signal<ReadonlyArray<{ quantity: number }>>([]);
const itemCount = computed(() =>
  lines().reduce((sum, line) => sum + line.quantity, 0)
);
```

Do not fetch inside a computed or mutate `lines()` in place.

<a id="effect"></a>
### effect()

**Simplest Definition:** An effect runs side-effecting code in response to tracked signal changes.

**How to Explain in an Interview:** I use effects at the boundary between Angular state and imperative APIs, for example updating a chart or starting a cancellable timer. They track synchronous signal reads, run at least once, and rerun when dependencies change. I normally create them in a component or service injection context, where destruction handles their lifetime. I register cleanup for work started by each run. I avoid relying on precise scheduling or using effects to maintain state that a computed could derive.

**Real-World Analogy or Example:** Changing a preview message restarts a delayed announcement; obsolete announcements must be cancelled.

**Implementation Details:** Component fields:

```ts
import { signal, effect } from '@angular/core';
readonly message = signal('');
private readonly announce = effect(onCleanup => {
  const text = this.message();
  const timer = setTimeout(() => console.log(text), 300);
  onCleanup(() => clearTimeout(timer));
});
```

Reads after `await` are not tracked as part of the original synchronous execution.

<a id="set"></a>
### set()

**Simplest Definition:** `set()` replaces a writable signal's value with a new value.

**How to Explain in an Interview:** I call set when I already know the next value independently of the current one, such as selecting a tab or clearing a search box. Replacing an object with a new reference makes the transition observable to consumers. Mutating the old object and setting that same reference can suppress notification under the default equality check. Set is intentionally simple; validation and domain rules still belong in the method that owns the write, not in every caller.

**Real-World Analogy or Example:** Selecting the billing tab replaces the current tab rather than incrementing anything.

**Implementation Details:**

```ts
import { signal } from '@angular/core';
const tab = signal<'profile' | 'billing'>('profile');
tab.set('billing');
const filters = signal({ query: '', activeOnly: false });
filters.set({ query: 'keyboard', activeOnly: true });
```

Default equality uses `Object.is`; setting an equal primitive does not notify consumers.

<a id="update"></a>
### update()

**Simplest Definition:** `update()` calculates a new signal value from its current value.

**How to Explain in an Interview:** I use update when the next state depends on the previous state, such as increasing quantity or adding a selected identifier. The callback makes the transition easy to read and test. For objects and arrays I return a new reference instead of modifying the existing value. The callback should be synchronous and focused on producing state, not making requests. Update does not make distributed operations atomic; inventory reservations still require concurrency controls on the backend.

**Real-World Analogy or Example:** Clicking “add one” increments a cart line locally; the server later validates stock.

**Implementation Details:**

```ts
import { signal } from '@angular/core';
const quantity = signal(1);
quantity.update(n => n + 1);
const ids = signal<readonly string[]>([]);
ids.update(current => current.includes('p1') ? current : [...current, 'p1']);
```

Do not return `array.push(...)`: it returns a number and mutates the array.

<a id="components"></a>
## 10.2 Signal-Based Components

**Simplest Definition:** Signal-oriented component APIs express inputs, outputs, queries, and local state declaratively.

**How to Explain in an Interview:** In a standalone component I treat inputs as parent-owned data, outputs as notifications, and local signals as component-owned state. Computed values connect those sources to the template without manual lifecycle synchronization. Signal queries provide reactive access to children when they exist. This approach makes contracts explicit, but it does not mean every API is a signal: output returns an output emitter. I choose two-way models only when shared editing is actually the intended public contract.

**Real-World Analogy or Example:** A quantity control receives a minimum, tracks its draft, and emits confirmation to its parent.

**Implementation Details:** Independent standalone component:

```ts
import { Component, input, output, signal } from '@angular/core';
@Component({
  selector: 'app-quantity', standalone: true,
  template: `<button (click)="confirmed.emit(draft())">Confirm</button>`
})
export class QuantityComponent {
  readonly minimum = input(1);
  readonly draft = signal(1);
  readonly confirmed = output<number>();
}
```

Validate `draft >= minimum` before committing a real order.

<a id="input"></a>
### input()

**Simplest Definition:** `input()` declares a read-only signal whose value Angular supplies from the parent.

**How to Explain in an Interview:** I use signal inputs for component configuration and data owned by a parent. The child reads the input like a signal and can derive other values with computed. Required inputs express a binding requirement to the template type checker, while optional inputs need a sensible default or undefined handling. I do not write into an input or assume it is available during construction. For editable drafts I create deliberate local state and define what should happen when the parent changes.

**Real-World Analogy or Example:** A price card receives a required price and derives its formatted display.

**Implementation Details:** Component fields:

```ts
import { input, computed } from '@angular/core';
readonly price = input.required<number>();
readonly currency = input('USD');
readonly formatted = computed(() =>
  new Intl.NumberFormat('en', {
    style: 'currency', currency: this.currency()
  }).format(this.price())
);
```

Do not read a required input in a constructor before Angular binds it.

<a id="output"></a>
### output()

**Simplest Definition:** `output()` declares a typed event that a component emits to its consumer.

**How to Explain in an Interview:** Outputs report that something happened, rather than exposing writable child state. A child can emit an identifier and let the parent decide whether to save, navigate, or reject the operation. Despite living beside signal inputs, output is not itself a signal and does not hold a current value. Angular template bindings handle the normal subscription lifecycle. I keep event names intent-focused and avoid assuming custom output events bubble through arbitrary ancestor components like native DOM events.

**Real-World Analogy or Example:** A product card emits an add-to-cart request; the cart service owns the resulting state change.

**Implementation Details:** Child field and template usage:

```ts
import { output } from '@angular/core';
readonly addRequested = output<string>();
requestAdd(id: string) { this.addRequested.emit(id); }
```

```html
<app-product-card (addRequested)="cart.add($event)" />
```

`cart` is a parent member. Traditional `@Output() EventEmitter` remains common in older code.

<a id="model"></a>
### model()

**Simplest Definition:** `model()` declares writable component state with a corresponding change output for two-way binding.

**How to Explain in an Interview:** I choose model for controls whose public contract is editing a value, such as a slider or rating. It combines an input with an automatically named change output, so the parent can use two-way binding. This is more convenient than wiring a matching input and output manually, but it also creates tighter synchronization between parent and child. For workflows such as approving a purchase, an explicit output is usually clearer because the parent must decide whether to accept the change.

**Real-World Analogy or Example:** A star-rating control edits a rating directly, whereas “submit review” is a separate action.

**Implementation Details:** Child field; parent has `rating = signal(3)`:

```ts
import { model } from '@angular/core';
readonly value = model(0);
increase() { this.value.update(v => Math.min(v + 1, 5)); }
```

```html
<app-rating [(value)]="rating" />
```

`model` generates `valueChange`; bind the writable signal itself, not `rating()`.

<a id="queries"></a>
### Signal Queries

**Simplest Definition:** Signal queries expose matching child elements or components as reactive values.

**How to Explain in an Interview:** I use viewChild or viewChildren when a component must interact with something in its own rendered view, such as focusing an input. Their signal values follow structural changes, so a conditionally absent element can be undefined. Required queries are suitable only when absence is genuinely invalid. Content queries inspect projected content instead. I prefer bindings over imperative DOM manipulation, and I limit native element access to browser-appropriate behavior because server rendering does not provide a normal browser DOM.

**Real-World Analogy or Example:** A search panel focuses its search box when the user presses a keyboard shortcut.

**Implementation Details:** Component field and method:

```ts
import { ElementRef, viewChild } from '@angular/core';
readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
focusSearch() { this.search()?.nativeElement.focus(); }
```

```html
<input #search aria-label="Search products">
<button (click)="focusSearch()">Focus search</button>
```

Do not assume the query has a value before the view is created.

<a id="component-state"></a>
### Signal-Based State

**Simplest Definition:** Component signal state holds local values and derives the view from them.

**How to Explain in an Interview:** I keep state local when only one component subtree needs it, for example whether a details panel is open. A signal holds the source value and computed values describe the visual consequences. This reduces unnecessary global state and makes destruction naturally discard temporary UI state. I avoid duplicating parent inputs or server records unless I need an explicit editing draft. When several unrelated views need the same state, I move ownership to a scoped service rather than introducing ad hoc copies.

**Real-World Analogy or Example:** Opening one FAQ answer should not require an application-wide store.

**Implementation Details:** Component fields:

```ts
import { signal, computed } from '@angular/core';
readonly expandedId = signal<string | null>(null);
readonly hasExpandedItem = computed(() => this.expandedId() !== null);
toggle(id: string) {
  this.expandedId.update(current => current === id ? null : id);
}
```

Scope state to the smallest owner that can satisfy its consumers.

<a id="advanced"></a>
## 10.3 Advanced Signals

**Simplest Definition:** Advanced signal design connects synchronous state to streams, asynchronous loading, and shared ownership.

**How to Explain in an Interview:** The important advanced question is which abstraction owns which responsibility. Signals work well for current values and derivation; observables work well for event composition and cancellation. Interop utilities bridge them, but each bridge introduces lifecycle and initial-value decisions. Resources can model loading state when the installed Angular release supports the chosen API. I keep one source of truth and avoid round-tripping state through effects and streams, because feedback loops and duplicate subscriptions can become harder to debug than ordinary imperative code.

**Real-World Analogy or Example:** A search query is current state; debounce and cancellation belong to the request pipeline.

**Implementation Details:** Component fields, constructed in an injection context:

```ts
import { signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
readonly query = signal('');
readonly settledQuery = toSignal(
  toObservable(this.query).pipe(debounceTime(250), distinctUntilChanged()),
  { initialValue: '' }
);
```

Create bridges once, not inside a getter or template call.

<a id="signals-observables"></a>
### Signals vs Observables

**Simplest Definition:** Signals expose current synchronous values; observables represent notifications over time.

**How to Explain in an Interview:** I do not frame this as one replacing the other. A signal is convenient when a template needs a current value and dependent calculations. An observable can emit zero or many values, fail, complete, and compose concurrency policies such as switchMap. Converting a stream into a signal is useful at a rendering boundary, but it does not preserve every intermediate event as history. I choose according to semantics and ownership, and avoid unnecessary conversions that obscure cancellation and error handling.

**Real-World Analogy or Example:** A thermometer display is a current value; the recorded sequence of sensor readings is a stream.

**Implementation Details:**

| Requirement | Signal | Observable |
|---|---|---|
| Read current value | Call getter | Subscribe; no universal current value |
| Derive synchronous values | `computed` | `map` |
| Cancel stale HTTP requests | Combine with RxJS | `switchMap` |
| Lifetime | Owner/context dependent | Subscription teardown |

```ts
import { Subject, switchMap } from 'rxjs';
// api.search returns an Observable; consumer owns subscription cleanup.
const searches = new Subject<string>();
const results$ = searches.pipe(switchMap(q => api.search(q)));
```

This pipeline fragment assumes an injected `api`; errors need a deliberate UI policy.

<a id="to-signal"></a>
### toSignal()

**Simplest Definition:** `toSignal()` subscribes to an observable and exposes its latest value as a signal.

**How to Explain in an Interview:** I use toSignal once at the boundary where a stream should become readable state. It subscribes immediately, so invoking it repeatedly can repeat side effects or requests. I supply an initial value unless the source is guaranteed to emit synchronously, in which case requireSync can express that contract. It normally needs an injection context and cleans up with that context. I handle observable errors upstream because an unhandled stream error becomes an error when the signal is read.

**Real-World Analogy or Example:** A websocket connection status stream becomes a badge value in a component.

**Implementation Details:** Component fields:

```ts
import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { catchError, of } from 'rxjs';
private readonly http = inject(HttpClient);
readonly names = toSignal(
  this.http.get<string[]>('/api/names').pipe(catchError(() => of([]))),
  { initialValue: [] as string[] }
);
```

Provide `HttpClient` during bootstrap; production UIs should distinguish empty results from errors.

<a id="to-observable"></a>
### toObservable()

**Simplest Definition:** `toObservable()` exposes signal changes through an RxJS observable.

**How to Explain in an Interview:** I use toObservable when current state needs stream operators such as debounceTime or switchMap. The adapter tracks the signal through an effect, so it needs an injection context unless I pass an injector. I do not assume one emission per individual synchronous write: stabilized state may collapse several writes. That makes it unsuitable for recording every click or audit event. For discrete events I start with an event stream, while signals remain the representation of current UI state.

**Real-World Analogy or Example:** Search text is debounced before it starts a cancellable API request.

**Implementation Details:** Component fields; injected `api.search` returns an observable:

```ts
import { signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { debounceTime, switchMap, catchError, of } from 'rxjs';
readonly query = signal('');
readonly results$ = toObservable(this.query).pipe(
  debounceTime(250),
  switchMap(q => this.api.search(q).pipe(catchError(() => of([]))))
);
```

Use `AsyncPipe` or lifecycle-bound subscriptions; catch per-request errors inside `switchMap` to keep later searches alive.

<a id="linked-signal"></a>
### linkedSignal()

**Simplest Definition:** `linkedSignal()` creates writable state whose default value is recomputed from reactive dependencies.

**How to Explain in an Interview:** Linked signal fits a selection that users can override but that must reset when its source changes. Unlike computed, it is writable; unlike an unrelated signal, it declares how upstream state resets it. For example, changing a product can choose the first available size while still allowing manual selection afterward. I make reset behavior explicit because surprising resets can erase user work. If the state is purely derived and never manually edited, computed remains the simpler and safer choice.

**Real-World Analogy or Example:** Switching a shipping country resets the selected shipping method to that country's default.

**Implementation Details:** Requires Angular with `linkedSignal`:

```ts
import { signal, linkedSignal } from '@angular/core';
const methods = signal<readonly string[]>(['standard', 'express']);
const selected = linkedSignal(() => methods()[0] ?? null);
selected.set('express');
methods.set(['pickup']); // selection now defaults to pickup
```

A computation using the previous value can preserve a still-valid selection; define that policy intentionally.

<a id="resources"></a>
### Resource APIs

**Simplest Definition:** Resource APIs connect reactive parameters to asynchronous loading and expose loading, error, and value state.

**How to Explain in an Interview:** A resource is useful when a changing identifier determines which data the UI needs. Instead of manually coordinating several flags, it models the asynchronous read lifecycle. I still decide how errors, retries, and cancellation affect the user experience. Resource API shape and stability vary across Angular releases, so I check the installed version. I use resources for reads rather than mutations whose cancellation could lose writes, and pass their abort signal to cancellable work.

**Real-World Analogy or Example:** Changing the selected customer loads that customer's profile and abandons an obsolete read.

**Implementation Details:** Component fields; `params`-style API as documented in the linked guide:

```ts
import { signal, resource } from '@angular/core';
readonly id = signal('42');
readonly profile = resource({
  params: () => ({ id: this.id() }),
  loader: async ({ params, abortSignal }) => {
    const response = await fetch(`/api/users/${encodeURIComponent(params.id)}`,
      { signal: abortSignal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json() as { name: string };
  }
});
```

Render `isLoading()` and `error()`; check `hasValue()` before `value()`. Type assertions do not validate JSON.

<a id="services"></a>
### Signal-Based Services

**Simplest Definition:** A signal-based service owns shared reactive state and exposes controlled operations.

**How to Explain in an Interview:** I put state in a service when several components share it but a full action-based store would add little value. Private writable signals protect the write path, public read-only signals support templates, and methods enforce invariants. Provider scope is part of the design: root scope shares state application-wide, while a component provider creates an isolated instance. Read-only exposure is shallow, so I also use immutable data models. As workflows grow, I can add loading and error state without changing consumer ownership.

**Real-World Analogy or Example:** A feature-scoped basket service keeps a checkout wizard consistent across its child steps.

**Implementation Details:**

```ts
import { Injectable, computed, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class Basket {
  private readonly quantities = signal<readonly number[]>([]);
  readonly items = this.quantities.asReadonly();
  readonly count = computed(() => this.quantities().reduce((a, b) => a + b, 0));
  add(quantity: number) {
    if (!Number.isInteger(quantity) || quantity <= 0) return;
    this.quantities.update(items => [...items, quantity]);
  }
}
```

Client validation improves UX; the server must independently validate orders.

<a id="reactive-state"></a>
### Reactive State Management

**Simplest Definition:** Reactive state management organizes sources, transitions, derivations, and side effects into a predictable flow.

**How to Explain in an Interview:** I begin with ownership and invariants, not with a library. Each fact should have one authoritative source, transitions should happen through named operations, and derived values should be computed rather than synchronized manually. Signals make that graph compact, but asynchronous races still require explicit cancellation or request identifiers. I keep loading and error states meaningful instead of hiding them in empty arrays. I introduce a larger store when multiple teams, complex workflows, or debugging requirements justify its conventions.

**Real-World Analogy or Example:** A product search retains the current query, visible results, and request status without letting an old response overwrite a new search.

**Implementation Details:** A discriminated state makes invalid combinations harder to represent:

```ts
import { signal, computed } from '@angular/core';
type SearchState =
  | { kind: 'idle' | 'loading' }
  | { kind: 'loaded'; items: readonly string[] }
  | { kind: 'error'; message: string };
const state = signal<SearchState>({ kind: 'idle' });
const resultCount = computed(() => {
  const current = state();
  return current.kind === 'loaded' ? current.items.length : 0;
});
```

Pair this model with a cancellation-aware request pipeline; the type alone does not solve races.

Official references: [Signals](https://angular.dev/guide/signals), [RxJS interop](https://angular.dev/ecosystem/rxjs-interop), [Resources](https://angular.dev/guide/signals/resource), [Component inputs](https://angular.dev/guide/components/inputs).
