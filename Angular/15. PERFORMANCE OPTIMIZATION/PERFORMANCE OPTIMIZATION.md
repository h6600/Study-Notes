Notes are prepared by Harshal Dhake

<a id="15-performance-optimization"></a>
# 15. PERFORMANCE OPTIMIZATION

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#15-performance-optimization">15. PERFORMANCE OPTIMIZATION</a>
│   │
│   ├── <a href="#151-rendering-performance">15.1 Rendering Performance</a>
│   │   ├── <a href="#15-onpush">OnPush Change Detection</a>
│   │   ├── <a href="#15-signals">Signals</a>
│   │   ├── <a href="#15-for-track">@for Track Expressions</a>
│   │   ├── <a href="#15-pure-pipes">Pure Pipes</a>
│   │   ├── <a href="#15-memoization">Memoization</a>
│   │   └── <a href="#15-expensive-templates">Avoiding Expensive Templates</a>
│   │
│   ├── <a href="#152-loading-performance">15.2 Loading Performance</a>
│   │   ├── <a href="#15-lazy-loading">Lazy Loading</a>
│   │   ├── <a href="#15-defer">@defer</a>
│   │   ├── <a href="#15-code-splitting">Code Splitting</a>
│   │   ├── <a href="#15-images">Image Optimization</a>
│   │   ├── <a href="#15-bundles">Bundle Size Optimization</a>
│   │   └── <a href="#15-preloading">Preloading Strategies</a>
│   │
│   └── <a href="#153-runtime-optimization">15.3 Runtime Optimization</a>
│       ├── <a href="#15-subscriptions">RxJS Subscription Management</a>
│       ├── <a href="#15-memory">Memory Leak Detection</a>
│       ├── <a href="#15-virtual-scroll">Virtual Scrolling</a>
│       ├── <a href="#15-api-cache">API Response Caching</a>
│       ├── <a href="#15-devtools">Angular DevTools</a>
│       └── <a href="#15-profiling">Performance Profiling</a>
│
</pre>

> **Snippet assumptions:** Independent examples for an existing standalone Angular application with modern control flow and signals. TypeScript component-body fragments are explicitly marked; they are not one combined application. Angular CDK examples require an already-compatible `@angular/cdk` dependency. CLI commands are study examples, not commands executed here. Measure release builds on representative devices; development timings include extra checks.

**Simplest Definition:** Performance optimization reduces the time, bandwidth, CPU, and memory needed to deliver a useful Angular experience.

**How to Explain in an Interview:**
> I start with a user-visible symptom, such as a slow first screen or a delayed search interaction, rather than applying every optimization I know. I measure the network, main thread, and Angular change detection separately, then change the largest contributor. Lazy loading helps download cost, OnPush helps unnecessary checking, and virtualization helps excessive DOM. Each adds complexity or changes behavior, so I compare before-and-after traces and keep correctness, accessibility, and realistic device conditions in the acceptance criteria.

**Real-World Analogy or Example:** A catalog may load quickly but freeze while rendering 20,000 rows; a smaller JavaScript bundle alone cannot fix that freeze.

**Implementation Details:** Independent browser measurement sketch; `loadCatalog` is the application's existing asynchronous operation. User Timing measures elapsed time, not necessarily when pixels finish painting.

```typescript
async function measureCatalog(loadCatalog: () => Promise<void>) {
  performance.mark('catalog-start');
  await loadCatalog();
  performance.mark('catalog-end');
  performance.measure('catalog-load', 'catalog-start', 'catalog-end');
}
```

| Symptom | Evidence to collect | Likely intervention |
|---|---|---|
| Slow initial navigation | Network waterfall, transferred JS | Route splitting, image sizing |
| Typing becomes sluggish | Main-thread trace, component checks | Debounce, computed state, OnPush |
| Long list freezes | DOM node count, layout time | Virtual scrolling |
| Memory rises after navigation | Comparable heap snapshots | Release subscriptions and listeners |

<a id="151-rendering-performance"></a>
## 15.1 Rendering Performance

**Simplest Definition:** Rendering performance is how efficiently Angular updates the view and the browser lays out and paints those updates.

**How to Explain in an Interview:**
> I separate Angular checking from browser rendering because they are related but different costs. A component can be cheap to check yet produce a huge DOM that is expensive to lay out. I keep template expressions inexpensive, preserve item identity, and avoid recomputing derived state unnecessarily. Then I profile the actual interaction to decide whether to optimize component boundaries, data transformations, or DOM size. OnPush is useful, but it does not make an expensive calculation or layout disappear.

**Real-World Analogy or Example:** Updating one order status should not recreate every order row and discard the user's focused input.

**Implementation Details:** Independent component-body fragment; import `signal` and `computed` from `@angular/core`. Replace the array and only the changed object so unchanged child inputs retain identity.

```typescript
readonly orders = signal([{ id: 1, total: 40, paid: false }]);
readonly unpaid = computed(() => this.orders().filter(order => !order.paid));
markPaid(id: number) {
  this.orders.update(rows =>
    rows.map(row => row.id === id ? { ...row, paid: true } : row));
}
```

<a id="15-onpush"></a>
### OnPush Change Detection

**Simplest Definition:** OnPush lets Angular skip eligible component subtrees when their inputs and relevant update notifications have not changed.

**How to Explain in an Interview:**
> I use OnPush to make update boundaries more predictable, especially for reusable display components. Angular still checks the component when an input changes, an event occurs in its subtree, or a mechanism such as a template-read signal or AsyncPipe marks it for an update. It is not simply “check once,” and it does not prohibit local state. The common bug is mutating an input object in place and expecting its reference to change, so I favor immutable updates and explicit state notifications.

**Real-World Analogy or Example:** A price card only needs updating when its price input or local interaction changes, not for every unrelated dashboard event.

**Implementation Details:** Independent complete standalone component. Parent updates should create a new `product` object; an unrelated trigger can otherwise mask mutation bugs.

```typescript
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-price',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<strong>{{ product().price }}</strong>`
})
export class PriceComponent {
  readonly product = input.required<{ id: number; price: number }>();
}
```

<a id="15-signals"></a>
### Signals

**Simplest Definition:** Signals hold reactive values; computed signals derive cached values from the signals they actually read.

**How to Explain in an Interview:**
> I use signals for synchronous state that drives the template, such as filters, selection, and derived totals. A computed signal is lazy and memoized until one of its tracked dependencies changes, so I can express a derivation without repeating it on every template check. Signals are not automatically a replacement for RxJS: asynchronous streams still benefit from cancellation and composition operators. I avoid effects for copying one state value into another when a computed value expresses the relationship directly.

**Real-World Analogy or Example:** A cart badge recalculates quantity only when the cart changes, not when a separate help panel opens.

**Implementation Details:** Independent component-body fragment; import `signal` and `computed` from `@angular/core`. Do not mutate `lines()` with `push`, which bypasses a signal write.

```typescript
readonly lines = signal<{ sku: string; quantity: number }[]>([]);
readonly quantity = computed(() =>
  this.lines().reduce((sum, line) => sum + line.quantity, 0));
add(sku: string) {
  this.lines.update(lines => [...lines, { sku, quantity: 1 }]);
}
```

<a id="15-for-track"></a>
### @for Track Expressions

**Simplest Definition:** A track expression gives Angular a stable identity for each item so it can reuse the correct view as a list changes.

**How to Explain in an Interview:**
> I track dynamic records by a unique, stable domain identifier rather than their position. That allows Angular to associate an existing DOM view with the same record after sorting, insertion, or a fresh API response. It reduces unnecessary creation and helps preserve focus and local component state. Tracking by index can be reasonable for genuinely static lists, but it is risky for editable or reordered rows. Duplicate keys are a correctness problem, not merely a missed optimization.

**Real-World Analogy or Example:** After sorting employees by name, the focused salary input should remain attached to its employee, not its old row number.

**Implementation Details:** Independent template fragment; the host supplies `employees` with unique numeric `id` values.

```html
@for (employee of employees; track employee.id) {
  <label>
    {{ employee.name }}
    <input [value]="employee.salary" aria-label="Salary">
  </label>
} @empty {
  <p>No employees found.</p>
}
```

<a id="15-pure-pipes"></a>
### Pure Pipes

**Simplest Definition:** A pure pipe transforms values and reruns when its primitive arguments or object references change, rather than on every check.

**How to Explain in an Interview:**
> I use a pure pipe for a reusable, deterministic template transformation, such as formatting a display label. Angular can reuse its previous result when the pipe inputs have not changed, which is more predictable than calling a costly method repeatedly in a template. It is not a general-purpose cache for every historical input, and mutating an array without replacing it will not trigger the transformation. I keep side effects and HTTP requests out of pipes because their evaluation should not control application behavior.

**Real-World Analogy or Example:** A document-size label does not need recalculating when only the selected document changes elsewhere.

**Implementation Details:** Independent standalone pipe; import it into the consuming component's `imports`. Choose the intended decimal or binary unit convention explicitly.

```typescript
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'kib', standalone: true, pure: true })
export class KibPipe implements PipeTransform {
  transform(bytes: number, digits = 1): string {
    return `${(bytes / 1024).toFixed(digits)} KiB`;
  }
}
// Template: {{ attachment.bytes | kib:1 }}
```

<a id="15-memoization"></a>
### Memoization

**Simplest Definition:** Memoization reuses a function result for an equivalent input instead of performing the same calculation again.

**How to Explain in an Interview:**
> I memoize expensive pure calculations only when repeated inputs are common enough to justify caching. The key must include everything that affects the result, and I need an eviction or invalidation policy so the cache does not grow forever or serve stale data. For signal-derived state, computed often provides the appropriate dependency-aware cache already. For ordinary functions I may use a bounded cache or a single-entry cache. Memoization trades memory and bookkeeping for CPU time; it does not speed up every unique calculation.

**Real-World Analogy or Example:** An expensive chart layout can reuse its last result while the same immutable dataset remains selected.

**Implementation Details:** Independent single-entry identity cache; immutable inputs are required. Mutating the same object makes this return stale results.

```typescript
function memoLast<T, R>(calculate: (input: T) => R): (input: T) => R {
  let cached: { input: T; result: R } | undefined;
  return input => {
    if (cached && Object.is(cached.input, input)) return cached.result;
    const result = calculate(input);
    cached = { input, result };
    return result;
  };
}
```

<a id="15-expensive-templates"></a>
### Avoiding Expensive Templates

**Simplest Definition:** Keep template expressions cheap by preparing costly calculations in derived state instead of repeating them during view checking.

**How to Explain in an Interview:**
> Templates are declarations of what to show, but their expressions may run many times as Angular checks the view. I avoid sorting large arrays, constructing new objects for child inputs, or invoking heavy getters directly in bindings. Instead, I derive a stable view model when its source changes, often with computed or an observable pipeline. I also inspect repeated nested loops because even a cheap expression becomes expensive across thousands of cells. I measure before rewriting simple expressions that are already inexpensive.

**Real-World Analogy or Example:** Sort 5,000 transactions when the sort choice changes, not whenever the user moves focus between unrelated fields.

**Implementation Details:** Independent component-body fragment; imports are `signal` and `computed` from `@angular/core`. Copy before sorting to avoid mutating source state.

```typescript
readonly rows = signal<{ id: number; amount: number }[]>([]);
readonly descending = signal(true);
readonly sorted = computed(() => {
  const direction = this.descending() ? -1 : 1;
  return [...this.rows()].sort((a, b) => direction * (a.amount - b.amount));
});
// Template: @for (row of sorted(); track row.id) { {{ row.amount }} }
```

<a id="152-loading-performance"></a>
## 15.2 Loading Performance

**Simplest Definition:** Loading performance concerns how quickly a user receives the resources needed to see and use a page.

**How to Explain in an Interview:**
> I focus on the critical path to usable content: HTML, essential styles, important images, and the JavaScript needed for the current route. I move optional features out of the initial bundle, but I avoid splitting so aggressively that navigation becomes a chain of tiny downloads. I inspect real transfer sizes and request order, not only the build summary. Preloading can improve later navigation but competes with initial resources, so I apply it selectively and test with slower networks and cold caches.

**Real-World Analogy or Example:** An accounts user should not download the full report designer before seeing the account list.

**Implementation Details:** Independent routes fragment; `ReportsPage` is an existing standalone component in the shown relative module.

```typescript
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'reports',
    loadComponent: () => import('./reports.page').then(m => m.ReportsPage)
  }
];
```

<a id="15-lazy-loading"></a>
### Lazy Loading

**Simplest Definition:** Lazy loading fetches feature code when its route or another trigger needs it instead of including it in the initial load.

**How to Explain in an Interview:**
> I usually put route boundaries around substantial features, such as administration or reporting, and load their standalone components or route configurations dynamically. This reduces initial JavaScript but shifts some cost to the first visit to that feature. A loading indicator or selective preload may improve that transition. Lazy loading is a delivery strategy, not an authorization boundary: someone can download the chunk directly, and the server must enforce permissions regardless of client guards or whether the UI exposes a link.

**Real-World Analogy or Example:** A rarely used audit screen is downloaded only when a permitted user opens it.

**Implementation Details:** Independent route entry plus its target module; component classes named below must already exist and be standalone.

```typescript
// app.routes.ts entry
{ path: 'admin', loadChildren: () =>
    import('./admin.routes').then(m => m.ADMIN_ROUTES) }

// admin.routes.ts (separate file)
import { Routes } from '@angular/router';
import { AdminHomeComponent } from './admin-home.component';
export const ADMIN_ROUTES: Routes = [
  { path: '', component: AdminHomeComponent }
];
```

<a id="15-defer"></a>
### @defer

**Simplest Definition:** `@defer` delays loading eligible template dependencies and rendering a block until its configured trigger fires.

**How to Explain in an Interview:**
> I use defer for nonessential content within a route, such as a chart below the fold. The placeholder communicates that content will arrive, while loading and error blocks cover slow or failed downloads. Eligible deferred dependencies must be standalone and not referenced elsewhere in that file in ways that make them eager. It is not the same as hiding content with a condition, because defer can move code out of the initial bundle. I reserve stable placeholder space to avoid layout shifts.

**Real-World Analogy or Example:** Load a heavy sales chart when its panel approaches visibility, rather than delaying the whole sales summary.

**Implementation Details:** Independent template; the host imports the existing standalone `SalesChartComponent` and uses it only inside the deferred block. The viewport placeholder has a single root.

```html
@defer (on viewport) {
  <app-sales-chart />
} @placeholder {
  <div style="min-height: 320px">Sales chart preview</div>
} @loading (after 100ms; minimum 300ms) {
  <p role="status">Loading chart…</p>
} @error {
  <p>Chart could not load. Refresh to try again.</p>
}
```

<a id="15-code-splitting"></a>
### Code Splitting

**Simplest Definition:** Code splitting creates separately downloadable JavaScript chunks rather than shipping all application code as one initial payload.

**How to Explain in an Interview:**
> I think of code splitting as a build outcome produced by boundaries such as dynamic imports and lazy routes. It works best when those boundaries follow meaningful user tasks, because the browser only fetches code needed for the current task. I inspect shared dependencies too: an eagerly imported library can erase the intended savings. Splitting introduces extra requests and chunk-version concerns during deployment, so I compare actual network waterfalls and keep old hashed assets available for users with already-open sessions.

**Real-World Analogy or Example:** The PDF export library should arrive when export is requested, not whenever a user opens a lightweight order page.

**Implementation Details:** Independent dynamic import of an application-owned module. `report-exporter.ts` exports `createCsv`; its dependencies remain behind this boundary unless also imported eagerly.

```typescript
async function exportRows(rows: ReadonlyArray<{ id: number }>) {
  const { createCsv } = await import('./report-exporter');
  return createCsv(rows);
}
// report-exporter.ts, separate file
export function createCsv(rows: ReadonlyArray<{ id: number }>): string {
  return ['id', ...rows.map(row => String(row.id))].join('\n');
}
```

<a id="15-images"></a>
### Image Optimization

**Simplest Definition:** Image optimization delivers appropriately sized images with loading and layout information that avoids unnecessary bytes and visual movement.

**How to Explain in an Interview:**
> Images often dominate transfer size even after JavaScript is optimized. I provide dimensions or an appropriate fill layout to reserve space, choose suitable formats and responsive sizes, and avoid lazy-loading the likely largest-contentful image. Angular's image directive helps establish good defaults and diagnostics, but it cannot invent correctly resized source files without a suitable image service or assets. I mark only truly critical images as priority and test the rendered sizes on mobile rather than assuming a desktop source is acceptable everywhere.

**Real-World Analogy or Example:** A 120-pixel product thumbnail should not transfer the original 5-megabyte camera image.

**Implementation Details:** Independent template; import `NgOptimizedImage` from `@angular/common` into the host component. These are existing local assets; `priority` is for the above-the-fold hero, not every thumbnail.

```html
<img ngSrc="/images/store-hero.webp"
     width="1200" height="600" priority
     sizes="100vw" alt="Summer collection">
<img ngSrc="/images/product-thumb.webp"
     width="160" height="160" alt="Blue backpack">
```

<a id="15-bundles"></a>
### Bundle Size Optimization

**Simplest Definition:** Bundle optimization reduces the JavaScript and other assets users must download, parse, and execute.

**How to Explain in an Interview:**
> I inspect a production build to see which dependencies contribute to the initial payload and whether they are actually used on the first screen. I remove redundant packages, prefer tree-shakeable imports, and lazy-load heavy features where that matches usage. Compression reduces transfer bytes but not the amount of JavaScript the browser eventually parses. I add budgets so regressions are visible in CI, while recognizing that a passing size budget is not proof of good runtime performance or a fast largest-contentful paint.

**Real-World Analogy or Example:** Replacing a full date utility package used for one formatter can remove more weight than micro-optimizing application functions.

**Implementation Details:** Independent `angular.json` fragment under the application's production build configuration. Thresholds are illustrative; establish them from the application's baseline.

```json
{
  "budgets": [
    { "type": "initial", "maximumWarning": "500kB", "maximumError": "700kB" },
    { "type": "anyComponentStyle", "maximumWarning": "6kB", "maximumError": "10kB" }
  ]
}
```

<a id="15-preloading"></a>
### Preloading Strategies

**Simplest Definition:** Preloading fetches eligible lazy route code before navigation so a later visit can start faster.

**How to Explain in an Interview:**
> Lazy loading optimizes the first visit, while preloading spends bandwidth earlier to reduce future waiting. I can preload all eligible routes for a small application, but for a large portal I prefer a custom policy based on likely navigation and connection conditions. Preloading does not activate the route or fetch all its business data automatically. It also must not be treated as permission enforcement. I verify actual requests because preloading every feature can compete with important images and eliminate the intended bandwidth benefit.

**Real-World Analogy or Example:** After opening an order, quietly fetch the commonly used invoice screen but not the rarely used analytics designer.

**Implementation Details:** Independent standalone bootstrap providers fragment; `routes` is the existing application route list. `PreloadAllModules` is the strategy's API name, including in standalone applications.

```typescript
import { PreloadAllModules, provideRouter, withPreloading } from '@angular/router';
import { routes } from './app.routes';

export const routingProviders = [
  provideRouter(routes, withPreloading(PreloadAllModules))
];
```

<a id="153-runtime-optimization"></a>
## 15.3 Runtime Optimization

**Simplest Definition:** Runtime optimization limits ongoing work and retained resources while users interact with an already-loaded application.

**How to Explain in an Interview:**
> Once the application is loaded, I look for repeated work, long main-thread tasks, unnecessary requests, and resources that survive after their owner is destroyed. I use observable cancellation and lifecycle cleanup, keep large lists bounded in the DOM, and cache only data with a clear freshness policy. These decisions interact: caching may save network time but retain memory, while virtualization requires careful focus handling. I validate a repeated real workflow, not just a single fast click on an idle developer machine.

**Real-World Analogy or Example:** A support operator opens hundreds of tickets daily; stale subscriptions must not accumulate with each closed ticket.

**Implementation Details:** Independent component-body fragment. Imports: `FormControl` from `@angular/forms`, `debounceTime`, `distinctUntilChanged`, and `switchMap` from `rxjs`, `takeUntilDestroyed` from `@angular/core/rxjs-interop`. The injected `api.search` returns an observable and `results` is an existing writable results signal; the pipeline is created in an injection context.

```typescript
readonly query = new FormControl('', { nonNullable: true });
constructor() {
  this.query.valueChanges.pipe(
    debounceTime(250),
    distinctUntilChanged(),
    switchMap(text => this.api.search(text)),
    takeUntilDestroyed()
  ).subscribe(rows => this.results.set(rows));
}
```

<a id="15-subscriptions"></a>
### RxJS Subscription Management

**Simplest Definition:** Subscription management gives every ongoing observable subscription an owner and an appropriate teardown or completion path.

**How to Explain in an Interview:**
> I prefer AsyncPipe for observable values used only in templates because it subscribes, updates the view, and unsubscribes with the view lifecycle. For imperative side effects I use takeUntilDestroyed or explicit ownership when the operation has a different lifetime. Not all subscriptions leak: a normal HTTP request usually completes, while intervals and event streams can continue indefinitely. I also consider cancellation semantics; switchMap cancels an obsolete inner subscription, but cancelling a client request does not guarantee a server-side write was rolled back.

**Real-World Analogy or Example:** A live clock on a destroyed component should stop emitting rather than continue keeping its component reachable.

**Implementation Details:** Independent component-body fragment, created in an Angular injection context. Import `interval` from `rxjs` and `takeUntilDestroyed` from `@angular/core/rxjs-interop`.

```typescript
constructor() {
  interval(1000).pipe(takeUntilDestroyed()).subscribe(() => {
    this.refreshVisibleStatus();
  });
}
```

For code outside an injection context, capture `DestroyRef` with `inject(DestroyRef)` in a field initializer and pass it explicitly to `takeUntilDestroyed(this.destroyRef)`. Root-service destruction is not component destruction.

<a id="15-memory"></a>
### Memory Leak Detection

**Simplest Definition:** A memory leak is unwanted retained memory that remains reachable after the application no longer needs it.

**How to Explain in an Interview:**
> I reproduce the same navigation or interaction several times, return to a comparable state, and compare heap snapshots after garbage collection when the tooling allows it. A rising heap by itself is not proof of a leak because caches and garbage collection affect the graph. I inspect retaining paths to detached DOM nodes, old component instances, listeners, and unbounded maps. The fix is to remove the unwanted owner or reference, then repeat the exact workflow to confirm that retained instances stabilize.

**Real-World Analogy or Example:** A window resize listener closes over each destroyed chart, keeping every chart's dataset alive.

**Implementation Details:** Independent component-body fragment; import `DestroyRef` and `inject` from `@angular/core`. Register browser-only listeners after confirming browser execution if the component also runs under SSR.

```typescript
private readonly destroyRef = inject(DestroyRef);
private readonly onResize = () => this.resizeChart();

attachBrowserListener() {
  window.addEventListener('resize', this.onResize);
  this.destroyRef.onDestroy(() =>
    window.removeEventListener('resize', this.onResize));
}
```

Call the attachment once; repeated calls can create duplicate registrations or cleanup bookkeeping.

<a id="15-virtual-scroll"></a>
### Virtual Scrolling

**Simplest Definition:** Virtual scrolling renders a window of a large list instead of creating DOM nodes for every record at once.

**How to Explain in an Interview:**
> I use virtual scrolling when DOM size and layout dominate a large list's cost. The viewport renders visible items plus a buffer and reuses views as the user scrolls. A fixed-size strategy is straightforward only when actual row heights match the configured item size. Virtualization does not automatically paginate the API or reduce the size of the in-memory dataset. I also test keyboard focus, assistive technology behavior, and operations like find-in-page or printing because offscreen items may not exist in the DOM.

**Real-World Analogy or Example:** An inventory list with 50,000 records may need only a few dozen visible row views.

**Implementation Details:** Independent template and style; import `ScrollingModule` from an already-installed compatible `@angular/cdk/scrolling`. Host fields: `rows` and `byId = (_: number, row: {id: number}) => row.id`.

```html
<cdk-virtual-scroll-viewport itemSize="48" style="height: 480px">
  <div *cdkVirtualFor="let row of rows; trackBy: byId"
       style="height: 48px; box-sizing: border-box">
    {{ row.id }}
  </div>
</cdk-virtual-scroll-viewport>
```

The CDK structural directive is intentional; `@for` alone does not virtualize a list.

<a id="15-api-cache"></a>
### API Response Caching

**Simplest Definition:** Response caching reuses previously fetched data under an explicit key, lifetime, and invalidation policy.

**How to Explain in an Interview:**
> I first identify whether data can be shared across users, how stale it may become, and what writes invalidate it. A shared observable can avoid duplicate requests from concurrent subscribers, but shareReplay alone is not a complete cache policy. I separate keys by relevant parameters and identity, invalidate after mutations and logout, and avoid blindly caching errors or sensitive responses. For many applications HTTP validators and server cache headers complement a small client cache better than an ever-growing map of every request.

**Real-World Analogy or Example:** Reuse a country list during a form session, but refresh account balances and invalidate them after a transfer.

**Implementation Details:** Independent service-member fragment. Dependencies: injected `HttpClient` as `http`, `Observable` and `shareReplay` from `rxjs`; `Country` is the application's DTO.

```typescript
private countries$?: Observable<Country[]>;
getCountries(): Observable<Country[]> {
  return this.countries$ ??= this.http.get<Country[]>('/api/countries').pipe(
    shareReplay({ bufferSize: 1, refCount: true })
  );
}
invalidateCountries(): void {
  this.countries$ = undefined;
}
```

This is an explicit-invalidation cache, not a TTL cache. Resetting the field affects future callers, not subscribers holding the old observable; completed replayed HTTP data otherwise remains cached.

<a id="15-devtools"></a>
### Angular DevTools

**Simplest Definition:** Angular DevTools is a browser extension for inspecting Angular components and investigating change-detection activity.

**How to Explain in an Interview:**
> I use Angular DevTools to connect a slow interaction to the component tree and identify components that are checked frequently or take significant time. That gives an Angular-specific hypothesis, such as a costly template or a broad update boundary. I then use the browser performance tools to see scripting, layout, and painting costs beyond Angular. The profiler is evidence, not an automatic diagnosis, and support depends on the application's build and Angular version. I confirm improvements with representative production measurements rather than development-only timings.

**Real-World Analogy or Example:** A filter toggle checks an unexpected group of dashboard widgets; DevTools helps find the responsible component boundary.

**Implementation Details:** Independent CLI study command for an existing project. Use a development build locally for inspection; do not expose diagnostic builds as production.

```shell
ng serve --configuration development
```

Record one filter interaction in Angular DevTools' profiler, inspect costly components, change one cause, and repeat. If inspection is unavailable, verify extension compatibility and build mode rather than disabling production optimizations in the deployed site.

<a id="15-profiling"></a>
### Performance Profiling

**Simplest Definition:** Profiling records where time and resources are spent so optimization decisions are based on evidence.

**How to Explain in an Interview:**
> I define a repeatable scenario, collect a baseline, and inspect the slowest part of the user journey. The network panel explains transfer and waiting, the performance timeline reveals long tasks and layout, and Angular profiling explains component checking. I use CPU and network throttling to approximate user constraints and compare multiple runs because single measurements are noisy. I also distinguish lab results from real-user metrics. A useful optimization improves a meaningful outcome without moving the cost into another interaction or breaking behavior.

**Real-World Analogy or Example:** A dashboard feels slow because chart initialization blocks the main thread, even though its API responds in 80 milliseconds.

**Implementation Details:** Independent synchronous computation measurement; `aggregate` is an existing pure function. Do not log customer data, and clear repeated marks in long sessions.

```typescript
function profileAggregation<T>(aggregate: () => T): T {
  performance.mark('aggregate:start');
  try {
    return aggregate();
  } finally {
    performance.mark('aggregate:end');
    performance.measure('aggregate', 'aggregate:start', 'aggregate:end');
    performance.clearMarks('aggregate:start');
    performance.clearMarks('aggregate:end');
  }
}
```

Inspect the measure beside a browser performance recording; it excludes later asynchronous work and subsequent painting.
