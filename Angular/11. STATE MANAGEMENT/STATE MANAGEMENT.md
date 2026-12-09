Notes are prepared by Harshal Dhake

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#state-management">11. STATE MANAGEMENT</a>
│   │
│   ├── <a href="#basics">11.1 State Management Basics</a>
│   │   ├── <a href="#what-state">What is State?</a>
│   │   ├── <a href="#local">Local Component State</a>
│   │   ├── <a href="#shared">Shared Application State</a>
│   │   ├── <a href="#service-state">Service-Based State</a>
│   │   └── <a href="#signal-state">Signal-Based State</a>
│   │
│   ├── <a href="#ngrx">11.2 NgRx</a>
│   │   ├── <a href="#store">Store</a>
│   │   ├── <a href="#actions">Actions</a>
│   │   ├── <a href="#reducers">Reducers</a>
│   │   ├── <a href="#selectors">Selectors</a>
│   │   ├── <a href="#effects">Effects</a>
│   │   ├── <a href="#entity">Entity</a>
│   │   ├── <a href="#ngrx-signals">NgRx Signals</a>
│   │   └── <a href="#devtools">NgRx DevTools</a>
│   │
│   └── <a href="#advanced">11.3 Advanced State Management</a>
│       ├── <a href="#global-local">Global vs Local State</a>
│       ├── <a href="#normalization">State Normalization</a>
│       ├── <a href="#immutable">Immutable State</a>
│       ├── <a href="#persistence">State Persistence</a>
│       ├── <a href="#server-ui">Server State vs UI State</a>
│       └── <a href="#practices">State Management Best Practices</a>
│
</pre>

> Independent snippets, not a complete application. Angular examples use standalone providers and signals. NgRx is optional, not part of Angular core. Examples assume mutually compatible Angular, RxJS, and modern NgRx packages exposing `createFeature`, functional effects, `selectSignal`, and SignalStore; consult the installed major's docs. Only the Store examples intentionally share a small `counter` feature contract. File names on imports indicate example companion files.

<a id="state-management"></a>
# 11. STATE MANAGEMENT

**Simplest Definition:** State management defines where changing application data lives and how it changes.

**How to Explain in an Interview:** My goal is predictable behavior, not putting everything into a global store. I identify the source of truth, who can write it, and which views derive information from it. Local signals work well for temporary UI choices; shared services coordinate features; NgRx adds action-based transitions and tooling for complex workflows. Server data also needs freshness and failure policies. I choose the smallest approach that makes ownership clear, because unnecessary global state increases coupling and makes cleanup harder.

**Real-World Analogy or Example:** A checkout has local expanded panels, shared cart contents, and server-owned prices and stock.

**Implementation Details:** A useful separation:

```ts
import { signal, computed } from '@angular/core';
const cart = signal<ReadonlyArray<{ id: string; quantity: number }>>([]);
const expandedPanel = signal<string | null>(null);
const itemCount = computed(() => cart().reduce((n, x) => n + x.quantity, 0));
```

```mermaid
flowchart LR
    UI[User intent] --> Transition[Method or action]
    Transition --> State[Owned state]
    State --> Derived[Computed or selector]
    Derived --> UI
    Transition --> API[Effect / server request]
    API --> Transition
```

The backend remains authoritative for order acceptance.

<a id="basics"></a>
## 11.1 State Management Basics

**Simplest Definition:** The basics are ownership, lifetime, update rules, and derivation.

**How to Explain in an Interview:** Before selecting a state library, I ask whether a value is a source fact, a derived value, or a cache of server data. Then I scope it to the smallest owner that can serve all consumers. I define transitions through methods or actions and avoid storing redundant calculations. This makes bugs easier to reproduce because there are fewer competing sources of truth. The main trade-off is between simple local implementation and explicit shared coordination as the feature grows.

**Real-World Analogy or Example:** A table owns its expanded row, while its query parameters may belong in the URL so a refresh restores the view.

**Implementation Details:**

```ts
import { signal, computed } from '@angular/core';
const page = signal(0);
const pageSize = signal(20);
const offset = computed(() => page() * pageSize());
function resize(size: number) {
  pageSize.set(size);
  page.set(0);
}
```

Validate page sizes; do not separately store an offset that can drift.

<a id="what-state"></a>
### What is State?

**Simplest Definition:** State is information that affects what an application does or displays at a particular moment.

**How to Explain in an Interview:** State includes more than business records. The selected tab, a loading status, the current user, and cached search results are all state with different owners and lifetimes. I distinguish source state from derived state so I do not store values that can be calculated reliably. I also distinguish client copies from server authority. This matters because a browser can display an optimistic balance, but only the backend can confirm whether a financial transaction actually succeeded.

**Real-World Analogy or Example:** A music player has a current track, playback status, and a derived “pause button visible” value.

**Implementation Details:**

```ts
import { signal, computed } from '@angular/core';
const playback = signal<'stopped' | 'playing' | 'paused'>('stopped');
const showPause = computed(() => playback() === 'playing');
```

A union prevents contradictory booleans such as `isStopped` and `isPlaying` both being true.

<a id="local"></a>
### Local Component State

**Simplest Definition:** Local state belongs to one component instance and usually disappears when that instance is destroyed.

**How to Explain in an Interview:** I keep state local when it represents a temporary interaction that no unrelated feature needs. Examples include an open menu, a draft field, or an active accordion item. Signals give that state a direct connection to the template without introducing application-wide coordination. The trade-off is that local state does not automatically survive navigation or share across sibling components. If either becomes a requirement, I deliberately lift ownership to a parent, URL, or scoped service instead of copying values between components.

**Real-World Analogy or Example:** Each product card independently shows or hides its own description.

**Implementation Details:** Component fields and template:

```ts
import { signal } from '@angular/core';
readonly expanded = signal(false);
toggle() { this.expanded.update(value => !value); }
```

```html
<button (click)="toggle()" [attr.aria-expanded]="expanded()">Details</button>
@if (expanded()) { <p>Product dimensions and care instructions.</p> }
```

Use unique control/panel IDs when adding `aria-controls` to repeated cards.

<a id="shared"></a>
### Shared Application State

**Simplest Definition:** Shared state is data multiple independently rendered consumers need to observe consistently.

**How to Explain in an Interview:** Shared application state is appropriate for things such as the active workspace or a shopping cart, not every input keystroke. I assign one owner and expose a clear public read model and write operations. The lifetime of the provider determines how long that shared instance survives. Sharing reduces inconsistent copies, but broad global access can create hidden dependencies. I also clear user-specific state on logout or account changes so one session cannot accidentally display another user's cached data.

**Real-World Analogy or Example:** The cart page and header badge must show the same quantity.

**Implementation Details:**

```ts
import { Injectable, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class WorkspaceState {
  private readonly current = signal<string | null>(null);
  readonly activeId = this.current.asReadonly();
  select(id: string) { this.current.set(id); }
  clear() { this.current.set(null); }
}
```

Selecting a workspace in the client does not grant access to it on the server.

<a id="service-state"></a>
### Service-Based State

**Simplest Definition:** A state service encapsulates reactive values and the methods allowed to change them.

**How to Explain in an Interview:** A service-based store is often enough for a medium-sized feature. Components inject a shared service, read its signals or observables, and invoke named commands. This keeps domain transitions out of templates and avoids distributing mutation logic across consumers. Provider scope can isolate multiple feature instances. The trade-off is that conventions, logging, and asynchronous orchestration are my responsibility; if those grow complex, an established store library may provide more value than expanding a custom framework.

**Real-World Analogy or Example:** A report builder service manages selected columns across several configuration panels.

**Implementation Details:**

```ts
import { Injectable, signal } from '@angular/core';
@Injectable()
export class ReportDraft {
  private readonly selected = signal<readonly string[]>([]);
  readonly columns = this.selected.asReadonly();
  toggle(id: string) {
    this.selected.update(ids => ids.includes(id)
      ? ids.filter(x => x !== id) : [...ids, id]);
  }
}
```

Provide `ReportDraft` on the report shell component for one instance per report editor.

<a id="signal-state"></a>
### Signal-Based State

**Simplest Definition:** Signal-based state uses writable signals for source values and computed signals for derived values.

**How to Explain in an Interview:** I model state with signals when consumers need synchronous current values and automatic derivation. Read-only exposure keeps write operations centralized, and computed signals eliminate manual synchronization of totals and flags. Signals do not solve network races, persistence, or authorization by themselves. I use RxJS or an explicit asynchronous strategy for those concerns. I also avoid mutating objects inside a signal, because consumers typically depend on a changed reference to receive notification of a state transition.

**Real-World Analogy or Example:** An unread count derives from notifications rather than being incremented in several unrelated event handlers.

**Implementation Details:**

```ts
import { signal, computed } from '@angular/core';
const notifications = signal<ReadonlyArray<{ id: string; read: boolean }>>([]);
const unread = computed(() => notifications().filter(n => !n.read).length);
function markRead(id: string) {
  notifications.update(items => items.map(n =>
    n.id === id ? { ...n, read: true } : n));
}
```

Avoid an effect that writes `unread`; this value is purely derived.

<a id="ngrx"></a>
## 11.2 NgRx

**Simplest Definition:** NgRx is an optional family of Angular state libraries, including Global Store and SignalStore.

**How to Explain in an Interview:** I reach for NgRx Global Store when a feature benefits from explicit events, pure transitions, shared selectors, and traceable asynchronous workflows. Actions describe what happened, reducers compute state, and effects perform external work and report results through actions. SignalStore offers a different, signal-oriented approach and does not require adopting the entire Global Store architecture. The trade-off is additional conventions and dependencies. I would not introduce every NgRx package for a small component whose state a few signals can express clearly.

**Real-World Analogy or Example:** A large order-management application needs to trace submission, stock validation, payment failure, and retry events.

**Implementation Details:** Standalone provider fragment for the companion `counter.reducer.ts` below:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideStore, provideState } from '@ngrx/store';
import { counterFeature } from './counter.reducer';
export const appConfig: ApplicationConfig = {
  providers: [provideStore(), provideState(counterFeature)]
};
```

Add effects and DevTools only if those optional packages are used.

<a id="store"></a>
### Store

**Simplest Definition:** The Store is an observable state container updated by dispatched actions and read through selectors.

**How to Explain in an Interview:** A component should not reach into Store state and mutate it. It dispatches an action describing an event, then observes the state projection it needs. This produces a predictable one-way flow and decouples rendering from reducer implementation. In modern compatible NgRx versions, selectSignal can expose a selector as a signal, while select returns an observable. Store is useful for shared coordination, but it does not automatically provide persistence, server caching, or a correct domain model.

**Real-World Analogy or Example:** Several inventory screens read a consistent selected warehouse after a selection action.

**Implementation Details:** Component fields using the companion counter feature:

```ts
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { counterFeature } from './counter.reducer';
import { CounterActions } from './counter.actions';
private readonly store = inject(Store);
readonly count = this.store.selectSignal(counterFeature.selectCount);
increment() { this.store.dispatch(CounterActions.increment()); }
```

Register the feature before relying on its state; do not instantiate `Store` manually.

<a id="actions"></a>
### Actions

**Simplest Definition:** Actions are typed event descriptions that initiate or report state transitions.

**How to Explain in an Interview:** I name actions after meaningful events and include only the data required to understand them. Separating a user request from success and failure events makes asynchronous flows visible in debugging tools. Actions should be serializable rather than carrying callbacks, subscriptions, or services. This supports replay and keeps reducers independent of external resources. Too many low-level setter actions can hide intent, so I prefer domain events such as “checkout submitted” over arbitrary property assignments.

**Real-World Analogy or Example:** An order workflow records submission requested, submission succeeded, or submission failed.

**Implementation Details:** `counter.actions.ts`, used by the companion reducer:

```ts
import { createActionGroup, emptyProps, props } from '@ngrx/store';
export const CounterActions = createActionGroup({
  source: 'Counter',
  events: {
    Increment: emptyProps(),
    'Value Restored': props<{ count: number }>()
  }
});
```

Validate external persisted data before dispatching `valueRestored`; typing is not runtime validation.

<a id="reducers"></a>
### Reducers

**Simplest Definition:** Reducers are pure functions that calculate the next state from the previous state and an action.

**How to Explain in an Interview:** I keep reducers deterministic and free of side effects. Given the same state and action, they should return the same result without calling HTTP, reading a clock, or mutating input objects. Immutable updates allow selectors and change detection to recognize which references changed. Reducers make transitions straightforward to unit test, but large nested state can create verbose updates. I solve that by improving the state shape or using entity helpers, not by hiding network work inside the reducer.

**Real-World Analogy or Example:** A ledger calculation applies an event to a snapshot; it does not contact the payment provider itself.

**Implementation Details:** `counter.reducer.ts`:

```ts
import { createFeature, createReducer, on } from '@ngrx/store';
import { CounterActions } from './counter.actions';
export const counterFeature = createFeature({
  name: 'counter',
  reducer: createReducer(
    { count: 0 },
    on(CounterActions.increment, state => ({ ...state, count: state.count + 1 })),
    on(CounterActions.valueRestored, (state, { count }) => ({ ...state, count }))
  )
});
```

Generate IDs or timestamps before reduction and include them in the action payload.

<a id="selectors"></a>
### Selectors

**Simplest Definition:** Selectors are reusable functions that project state into the values consumers need.

**How to Explain in an Interview:** I use selectors as the read API of a Store feature. They hide state structure from components and compose small projections into meaningful view models. Memoized selectors can reuse results when their inputs are unchanged, which works best with immutable state updates. I avoid storing a derived value solely to make reading it convenient. Memoization is not unlimited caching and does not make an expensive projection free when its inputs change, so I still profile large collections and avoid unstable input references.

**Real-World Analogy or Example:** A checkout selector calculates whether the order is ready from several independent state slices.

**Implementation Details:** Companion selector:

```ts
import { createSelector } from '@ngrx/store';
import { counterFeature } from './counter.reducer';
export const selectCounterLabel = createSelector(
  counterFeature.selectCount,
  count => count === 1 ? '1 item' : `${count} items`
);
```

Keep selector projectors pure; never dispatch actions or start requests from them.

<a id="effects"></a>
### Effects

**Simplest Definition:** NgRx effects handle external work triggered by actions and usually emit result actions.

**How to Explain in an Interview:** Effects isolate requests and other side effects from reducers. I choose the flattening operator based on workflow semantics: switchMap replaces stale reads, exhaustMap ignores duplicate submissions while one runs, concatMap queues ordered work, and mergeMap allows concurrency. I catch errors inside the inner observable so a failed request does not terminate the outer action listener. Effects make asynchronous behavior traceable, but choosing the wrong concurrency policy can silently cancel writes or cause duplicate operations.

**Real-World Analogy or Example:** A catalog refresh should replace stale reads, while charging a card should not be casually cancelled and retried.

**Implementation Details:** Independent functional effect; assumes `CatalogApi.load()` returns `Observable<string[]>` and three typed actions in `catalog.actions.ts`:

```ts
import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { switchMap, map, catchError, of } from 'rxjs';
import { CatalogApi } from './catalog.api';
import { load, loaded, loadFailed } from './catalog.actions';
export const loadCatalog = createEffect(
  (actions$ = inject(Actions), api = inject(CatalogApi)) =>
    actions$.pipe(
      ofType(load),
      switchMap(() => api.load().pipe(
        map(items => loaded({ items })),
        catchError(() => of(loadFailed({ message: 'Catalog unavailable' })))
      ))
    ),
  { functional: true }
);
```

Register with `provideEffects({ loadCatalog })` from `@ngrx/effects`. Never place credentials or raw sensitive errors in actions.

<a id="entity"></a>
### Entity

**Simplest Definition:** The optional `@ngrx/entity` package provides normalized collection state and immutable CRUD helpers.

**How to Explain in an Interview:** Entity state stores identifiers separately from a dictionary of records. This makes targeted updates easier and avoids duplicating the same record across many arrays. The adapter supplies operations such as addOne and updateOne plus selectors for convenient reads. I still design relationships, loading status, and server reconciliation myself; Entity is not a database or HTTP cache. It adds value for substantial identifiable collections, but a small fixed list may be simpler as an ordinary array.

**Real-World Analogy or Example:** An issue tracker updates a task by ID while several filtered views read the same normalized task.

**Implementation Details:**

```ts
import { createEntityAdapter, EntityState } from '@ngrx/entity';
interface Task { id: string; title: string; done: boolean }
const adapter = createEntityAdapter<Task>();
const initial: EntityState<Task> = adapter.getInitialState();
const inserted = adapter.addOne({ id: 't1', title: 'Review', done: false }, initial);
const completed = adapter.updateOne({
  id: 't1', changes: { done: true }
}, inserted);
```

Adapter methods return new state; assigning their result is essential.

<a id="ngrx-signals"></a>
### NgRx Signals

**Simplest Definition:** The optional `@ngrx/signals` package supplies SignalStore and helpers for structured signal-based state.

**How to Explain in an Interview:** SignalStore organizes state, derived values, and methods into composable features. It can provide local or shared stores without requiring Global Store actions and reducers. I choose it when signal-style consumption fits the feature but I want stronger structure than an informal service. It is not the same package as Angular signals or NgRx Global Store, and entity and RxJS integration features have their own APIs. I verify package-version compatibility rather than mixing examples from different NgRx majors.

**Real-World Analogy or Example:** A local cart editor needs reusable state methods and computed totals but no application-wide event log.

**Implementation Details:** SignalStore example for compatible modern NgRx:

```ts
import { computed } from '@angular/core';
import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
export const CounterStore = signalStore(
  withState({ count: 0 }),
  withComputed(store => ({ doubled: computed(() => store.count() * 2) })),
  withMethods(store => ({
    increment() { patchState(store, state => ({ count: state.count + 1 })); }
  }))
);
```

Provide `CounterStore` on a component, then `inject(CounterStore)` there. No root provider is implied by this definition.

<a id="devtools"></a>
### NgRx DevTools

**Simplest Definition:** Store DevTools exposes action and state history for inspecting NgRx Global Store behavior.

**How to Explain in an Interview:** I use DevTools to trace which event produced a state transition and whether the reducer output matches expectations. It is especially useful for timing-related workflows that are difficult to follow through component logs. Replay works best with serializable actions and deterministic reducers, but replaying state does not undo external requests or payments. DevTools can expose sensitive payloads, so I limit recorded data and decide explicitly whether tooling should be enabled outside development. SignalStore does not automatically become Global Store history.

**Real-World Analogy or Example:** An unexpected empty cart can be traced to a logout action rather than blamed on rendering.

**Implementation Details:** Development-only provider fragment:

```ts
import { isDevMode } from '@angular/core';
import { provideStoreDevtools } from '@ngrx/store-devtools';
const devToolsProviders = isDevMode()
  ? [provideStoreDevtools({ maxAge: 25, logOnly: false })]
  : [];
```

Spread into application providers after `provideStore()`. `logOnly` is not a data-redaction security boundary.

<a id="advanced"></a>
## 11.3 Advanced State Management

**Simplest Definition:** Advanced state design handles scope, identity, persistence, freshness, and concurrent transitions.

**How to Explain in an Interview:** Complexity usually comes from competing owners or asynchronous timing, not from how many fields a state object contains. I separate server authority from client presentation, normalize shared entities, and make mutation outcomes explicit. I treat persistence as loading untrusted, versioned data rather than restoring an infallible snapshot. Concurrency policies and account boundaries must be deliberate. The trade-off is some additional modeling work, but it prevents stale responses, cross-user cache leaks, and impossible combinations of loading and error flags.

**Real-World Analogy or Example:** An offline draft survives refresh but must be reconciled against a newer server document before saving.

**Implementation Details:**

```ts
type SaveState =
  | { kind: 'editing'; revision: number }
  | { kind: 'saving'; revision: number; requestId: string }
  | { kind: 'conflict'; serverRevision: number };
const editing: SaveState = { kind: 'editing', revision: 7 };
```

Send a revision or `If-Match` header for optimistic concurrency; local immutable state alone cannot prevent lost server updates.

<a id="global-local"></a>
### Global vs Local State

**Simplest Definition:** Local state serves a small owner; global state spans unrelated application areas.

**How to Explain in an Interview:** I decide scope from consumers and lifetime rather than assuming global state is more professional. A modal's open flag usually belongs locally, while an active organization may affect the whole application. Feature-scoped services offer a useful middle ground. Global access simplifies sharing but increases coupling, cleanup requirements, and the risk that stale data survives navigation. URL state is another option when users should bookmark or share it. I move state outward only when a concrete requirement demands it.

**Real-World Analogy or Example:** A tab's expanded card is local; the organization's currency setting is shared.

**Implementation Details:** Provider placement changes lifetime:

```ts
import { Component, Injectable, signal } from '@angular/core';
@Injectable()
export class EditorState { readonly draft = signal(''); }
@Component({
  selector: 'app-editor', standalone: true,
  providers: [EditorState], template: `Editor shell`
})
export class EditorComponent {}
```

Each editor gets its own state; root-providing the same service would share it.

<a id="normalization"></a>
### State Normalization

**Simplest Definition:** Normalization stores each entity once and represents relationships using identifiers.

**How to Explain in an Interview:** I normalize when the same records appear in multiple views or have relationships that change independently. Instead of embedding a full customer in every order, orders hold customer IDs and selectors join them for display. A customer update then changes one authoritative record. The trade-off is that reads need composition and missing relationships must be handled. I do not normalize every tiny static list; the goal is reducing inconsistent duplication, not reproducing a relational database inside every component.

**Real-World Analogy or Example:** Updating a customer's name updates all order rows because they reference the same customer ID.

**Implementation Details:**

```ts
type Customer = { id: string; name: string };
type Order = { id: string; customerId: string };
const customers: Record<string, Customer> = { c1: { id: 'c1', name: 'Sam' } };
const orders: Order[] = [{ id: 'o1', customerId: 'c1' }];
const rows = orders.map(order => ({
  ...order, customerName: customers[order.customerId]?.name ?? 'Unknown'
}));
```

Do not persist the joined display model as another independent entity source.

<a id="immutable"></a>
### Immutable State

**Simplest Definition:** Immutable updates create new references for changed state rather than mutating existing snapshots.

**How to Explain in an Interview:** Immutability helps reactive consumers and memoized selectors determine what changed using reference comparisons. It also makes earlier state snapshots reliable for debugging and tests. I copy only the changed path and preserve references to unchanged records, rather than deep-cloning everything. TypeScript readonly types help catch accidental writes but do not freeze runtime objects. The trade-off is some update verbosity, especially with deeply nested structures; normalization and smaller state slices usually address that better than abandoning predictable updates.

**Real-World Analogy or Example:** Editing one task creates a new task record and collection, leaving unrelated task references intact.

**Implementation Details:**

```ts
type Task = Readonly<{ id: string; done: boolean }>;
function complete(tasks: readonly Task[], id: string): readonly Task[] {
  return tasks.map(task => task.id === id ? { ...task, done: true } : task);
}
```

`[...tasks]` alone does not clone nested records; mutating an item after that still changes the original item.

<a id="persistence"></a>
### State Persistence

**Simplest Definition:** Persistence saves selected state outside memory so it can be restored later.

**How to Explain in an Interview:** I persist only data whose restoration is useful and safe, such as a theme preference or a non-sensitive draft. Stored data may be stale, malformed, tampered with, unavailable, or left over from another account. I validate a versioned schema and define migration, expiry, and logout cleanup. Browser storage is not inherently secure and should not be treated as a vault for credentials. Persistence also needs a browser boundary in server-rendered applications because storage APIs do not exist on the server.

**Real-World Analogy or Example:** Restore a preferred page size after refresh, but never trust a persisted discount amount as authoritative.

**Implementation Details:** Browser-only helper, invoked after the caller establishes browser availability:

```ts
function readPageSize(storage: Storage): number {
  try {
    const data: unknown = JSON.parse(storage.getItem('table-v1') ?? 'null');
    if (typeof data === 'object' && data !== null &&
        'version' in data && data.version === 1 &&
        'size' in data && typeof data.size === 'number' &&
        [10, 20, 50].includes(data.size)) return data.size;
  } catch { /* Storage or JSON may be unavailable. */ }
  return 20;
}
```

Writes can also throw; catch quota and permission failures.

<a id="server-ui"></a>
### Server State vs UI State

**Simplest Definition:** Server state is a client copy of remotely owned data; UI state controls local presentation and interaction.

**How to Explain in an Interview:** A selected tab can be immediately authoritative in the browser, but a displayed inventory count is only a potentially stale copy of backend data. Server state requires loading, errors, invalidation, deduplication, and possibly optimistic rollback. UI state needs appropriate scope and navigation behavior instead. I keep those concerns distinguishable even if one store contains both. This prevents a local optimistic update from being mistaken for a confirmed server change and clarifies when a refetch is necessary.

**Real-World Analogy or Example:** Expanding a stock row is local; reserving the stock requires a server response.

**Implementation Details:**

```ts
import { signal } from '@angular/core';
const expandedId = signal<string | null>(null); // UI ownership
const inventory = signal<{
  items: readonly string[];
  fetchedAt: number | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
}>({ items: [], fetchedAt: null, status: 'idle' });
```

Define invalidation after writes; a timestamp alone is not a cache policy.

<a id="practices"></a>
### State Management Best Practices

**Simplest Definition:** Good state management keeps ownership, transitions, derivation, and side effects explicit and testable.

**How to Explain in an Interview:** I look for one source of truth per fact, small public read models, and named transitions that enforce invariants. I avoid storing derived values, mutating shared records, or subscribing without a lifetime strategy. I test reducers and computed domain rules directly, then test asynchronous race and failure behavior separately. I also reset user-scoped caches at account boundaries and keep secrets out of logs. A library helps enforce conventions, but simplicity and clear domain ownership matter more than the library choice.

**Real-World Analogy or Example:** A cart test verifies that removing the last line returns an empty cart and a derived zero count.

**Implementation Details:** Pure transition and focused test, using an existing Jasmine-compatible runner:

```ts
type Line = Readonly<{ id: string; quantity: number }>;
const removeLine = (lines: readonly Line[], id: string) =>
  lines.filter(line => line.id !== id);
it('removes a line without changing the prior snapshot', () => {
  const before = [{ id: 'p1', quantity: 2 }];
  expect(removeLine(before, 'p1')).toEqual([]);
  expect(before).toEqual([{ id: 'p1', quantity: 2 }]);
});
```

Do not add a new test framework just for this illustration.

Official references: [NgRx Store](https://ngrx.io/guide/store), [Effects](https://ngrx.io/guide/effects), [Entity](https://ngrx.io/guide/entity), [SignalStore](https://ngrx.io/guide/signals/signal-store), [Angular signals](https://angular.dev/guide/signals).
