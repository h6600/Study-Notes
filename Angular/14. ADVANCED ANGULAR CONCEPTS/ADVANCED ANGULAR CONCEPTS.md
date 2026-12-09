Notes are prepared by Harshal Dhake

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#advanced-angular">14. ADVANCED ANGULAR CONCEPTS</a>
│   │
│   ├── <a href="#change-detection">14.1 Change Detection</a>
│   │   ├── <a href="#how-detection-works">How Change Detection Works</a>
│   │   ├── <a href="#default-detection">Default Change Detection</a>
│   │   ├── <a href="#onpush">OnPush Strategy</a>
│   │   ├── <a href="#signals-detection">Signals and Change Detection</a>
│   │   └── <a href="#zoneless">Zoneless Angular</a>
│   │
│   ├── <a href="#rendering">14.2 Rendering</a>
│   │   ├── <a href="#csr">Client-Side Rendering (CSR)</a>
│   │   ├── <a href="#ssr">Server-Side Rendering (SSR)</a>
│   │   ├── <a href="#ssg">Static Site Generation (SSG)</a>
│   │   ├── <a href="#hydration">Hydration</a>
│   │   ├── <a href="#incremental-hydration">Incremental Hydration</a>
│   │   └── <a href="#seo">SEO Optimization</a>
│   │
│   ├── <a href="#dynamic">14.3 Dynamic Components</a>
│   │   ├── <a href="#view-container">ViewContainerRef</a>
│   │   ├── <a href="#create-component">createComponent()</a>
│   │   ├── <a href="#component-outlet">ngComponentOutlet</a>
│   │   ├── <a href="#projection">Content Projection</a>
│   │   ├── <a href="#ng-content">ng-content</a>
│   │   └── <a href="#ng-template">ng-template</a>
│   │
│   └── <a href="#architecture">14.4 Advanced Architecture</a>
│       ├── <a href="#feature-architecture">Feature-Based Architecture</a>
│       ├── <a href="#smart-presentational">Smart vs Presentational Components</a>
│       ├── <a href="#facade">Facade Pattern</a>
│       ├── <a href="#micro-frontends">Micro Frontends</a>
│       ├── <a href="#monorepo">Monorepo Architecture</a>
│       ├── <a href="#nx">Nx Workspace</a>
│       └── <a href="#libraries">Reusable Angular Libraries</a>
│
</pre>

> Independent examples, not one runnable application. Assume standalone Angular with a compatible release exposing the illustrated APIs. Zoneless, hybrid rendering, and incremental hydration configuration/defaults differ by Angular major; explicitly check your installed release. Server rendering requires the matching optional `@angular/ssr` integration. Nx and micro-frontend loaders are optional tools, not Angular core. Component member fragments belong inside the stated class; omitted domain services are named assumptions.

<a id="advanced-angular"></a>
# 14. ADVANCED ANGULAR CONCEPTS

**Simplest Definition:** Advanced Angular design coordinates rendering, reactive updates, dynamic views, and maintainable application boundaries.

**How to Explain in an Interview:** I connect advanced features to measurable requirements rather than using them as a checklist. Change-detection choices affect how state reaches the DOM; rendering modes affect startup and deployment; dynamic components support configurable interfaces; architecture controls team and dependency boundaries. These concerns interact, especially with SSR and asynchronous work. I begin with a simple standalone feature and signals, then introduce techniques when profiling or product needs justify them. Complexity is worthwhile only when its operational and maintenance costs are understood.

**Real-World Analogy or Example:** A storefront prerenders public product pages but keeps account settings client-rendered and loads a complex product configurator only when needed.

**Implementation Details:** A deliberately explicit component strategy:

```ts
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
@Component({
  selector: 'app-stock', standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>{{ label() }}</p><button (click)="reserve()">Reserve one</button>`
})
export class StockComponent {
  readonly remaining = signal(3);
  readonly label = computed(() => `${this.remaining()} available`);
  reserve() { this.remaining.update(n => Math.max(0, n - 1)); }
}
```

This is a local UI demonstration, not an actual inventory reservation protocol.

| Concern | Main decision | Common mistake |
|---|---|---|
| Change detection | What notifies Angular? | Mutating untracked state |
| Rendering | Where and when HTML is produced | Leaking request-specific state |
| Dynamic views | Who creates and destroys views? | Forgetting cleanup |
| Architecture | Who owns which dependency? | Shared code without boundaries |

<a id="change-detection"></a>
## 14.1 Change Detection

**Simplest Definition:** Change detection evaluates view bindings and applies necessary DOM updates after Angular is notified of possible state changes.

**How to Explain in an Interview:** I separate notification, view eligibility, binding evaluation, and DOM writes. A notification schedules synchronization; the change-detection strategy and dirty state influence which views are checked; changed binding values produce updates. Signals help Angular know which consuming views are affected, while template events and framework APIs also notify it. A check does not mean every DOM node is replaced. I optimize by measuring actual work and keeping templates cheap, rather than adding manual detectChanges calls whenever a screen looks stale.

**Real-World Analogy or Example:** A dashboard can check whether a balance label changed without rebuilding the entire dashboard DOM.

**Implementation Details:** Prefer a bound signal over an untracked mutable field:

```ts
import { Component, signal } from '@angular/core';
@Component({
  standalone: true, selector: 'app-status',
  template: `<p>{{ status() }}</p>`
})
export class StatusComponent {
  readonly status = signal('idle');
  complete() { this.status.set('complete'); }
}
```

If work originates outside Angular notification paths, update a consumed signal or deliberately call `markForCheck`.

<a id="how-detection-works"></a>
### How Change Detection Works

**Simplest Definition:** Angular traverses eligible views, evaluates their bindings, and updates DOM properties whose bound values changed.

**How to Explain in an Interview:** I think of change detection as synchronization between application state and views, not a deep comparison of every object. Angular evaluates template expressions and compares binding values. Eligibility and scheduling depend on strategy and notification sources, so a hidden mutation may not refresh the expected view. Signal reads register consumers, and framework events can mark views for checking. Development checks may expose unstable values changed during traversal. I avoid expensive template functions and state changes during rendering because they make evaluation unpredictable.

**Real-World Analogy or Example:** A score label updates after a scoring event, while unchanged player names do not need new DOM text.

**Implementation Details:** A computed replaces repeated filtering in the template:

```ts
import { signal, computed } from '@angular/core';
readonly scores = signal<readonly number[]>([10, 4, 8]);
readonly qualifying = computed(() => this.scores().filter(score => score >= 8));
```

```html
@for (score of qualifying(); track $index) { <span>{{ score }}</span> }
```

Index tracking is acceptable for this non-identity-bearing numeric display; use record IDs for editable or reordered entities.

<a id="default-detection"></a>
### Default Change Detection

**Simplest Definition:** The traditional `ChangeDetectionStrategy.Default` strategy checks a view whenever it is reached during a scheduled traversal, rather than skipping it as a clean OnPush view.

**How to Explain in an Interview:** Default change detection is the traditional broad checking strategy, but the name should not be confused with a promise about every Angular release's configured defaults. In a ZoneJS application, patched asynchronous activity commonly triggers a traversal. In zoneless operation, notification is still required; an arbitrary field mutation is not automatically visible. The strategy is forgiving for simple mutable code but may perform unnecessary checks in large trees. I would profile first and move toward explicit reactive state and suitable component boundaries rather than changing strategies blindly.

**Real-World Analogy or Example:** A traditional dashboard revisits reachable widgets after an asynchronous event even when many widget values stayed the same.

**Implementation Details:** Explicit legacy-style strategy choice in a modern standalone component:

```ts
import { Component, ChangeDetectionStrategy } from '@angular/core';
@Component({
  standalone: true, selector: 'app-legacy-counter',
  changeDetection: ChangeDetectionStrategy.Default,
  template: `<button (click)="count = count + 1">{{ count }}</button>`
})
export class LegacyCounterComponent { count = 0; }
```

The template listener supplies notification; do not infer that every external callback will do so.

<a id="onpush"></a>
### OnPush Strategy

**Simplest Definition:** OnPush lets Angular skip clean component subtrees until an appropriate notification makes them eligible for checking.

**How to Explain in an Interview:** OnPush is not “check only when an input changes.” New bound input values, handled events, consumed signal changes, AsyncPipe notifications, and explicit marking can all cause relevant checks. I use immutable input updates so reference changes accurately represent new data. Mutating a nested property on the same input object may leave a child stale until some unrelated trigger runs. OnPush reduces avoidable work, but it does not make expensive template computation cheap or replace a clear notification model.

**Real-World Analogy or Example:** Updating one customer card should not require checking every unchanged sibling card.

**Implementation Details:** Child component; parent replaces its customer object when editing:

```ts
import { Component, ChangeDetectionStrategy, input } from '@angular/core';
@Component({
  standalone: true, selector: 'app-customer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>{{ customer().name }}</p>`
})
export class CustomerComponent {
  readonly customer = input.required<Readonly<{ id: string; name: string }>>();
}
```

Parent transition: `customer.update(old => ({ ...old, name: 'Updated' }))`, not `customer().name = ...`.

<a id="signals-detection"></a>
### Signals and Change Detection

**Simplest Definition:** Signals read in a template register reactive dependencies so changes can notify the consuming view.

**How to Explain in an Interview:** Signals make the connection between state and rendering explicit. When a template reads a signal, Angular records the consumer and can mark the relevant view when the value changes. Computed signals organize derived values without requiring an effect to call a change detector. This works naturally with OnPush, but a signal wrapping an object does not detect arbitrary nested mutation. I also avoid saying signals eliminate view traversal entirely; they improve notification and dependency knowledge within Angular's rendering model.

**Real-World Analogy or Example:** A notification badge refreshes when its shared unread signal changes, even if the badge component has no new input object.

**Implementation Details:**

```ts
import { signal, computed } from '@angular/core';
readonly messages = signal<ReadonlyArray<{ id: string; read: boolean }>>([]);
readonly unread = computed(() => this.messages().filter(m => !m.read).length);
markAllRead() {
  this.messages.update(items => items.map(item => ({ ...item, read: true })));
}
```

```html
<span aria-label="Unread messages">{{ unread() }}</span>
```

Use an effect only for external synchronization, not to invoke `detectChanges` after every signal write.

<a id="zoneless"></a>
### Zoneless Angular

**Simplest Definition:** Zoneless Angular schedules view synchronization through Angular notifications rather than relying on ZoneJS patching asynchronous browser APIs.

**How to Explain in an Interview:** Zoneless operation removes the assumption that every patched asynchronous task should trigger checking. I use notification-aware paths such as template listeners, consumed signal updates, AsyncPipe, or markForCheck. That can reduce overhead and make dependencies clearer, but third-party integrations that only mutate plain fields need attention. I verify support and bootstrap configuration against the installed Angular major because defaults and provider names evolved. Removing ZoneJS alone is not a migration plan; I also test timers, forms, external widgets, and server-rendering stability.

**Real-World Analogy or Example:** A third-party upload widget reports progress through a callback that writes to a bound signal.

**Implementation Details:** Explicit opt-in for releases exposing this provider and requiring opt-in:

```ts
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app.component';
bootstrapApplication(AppComponent, {
  providers: [provideZonelessChangeDetection()]
});
```

Do not also configure `provideZoneChangeDetection`. Older examples use `provideExperimentalZonelessChangeDetection`; that is a legacy, release-specific API, not an interchangeable spelling.

<a id="rendering"></a>
## 14.2 Rendering

**Simplest Definition:** Rendering determines when and where application HTML is produced and how it becomes interactive.

**How to Explain in an Interview:** I choose rendering per route when the framework and deployment support it. CSR builds the view in the browser, SSR produces HTML per request, and prerendering generates HTML ahead of time. Hydration then reuses server-produced DOM instead of rebuilding it blindly. Public discoverable content and private interactive dashboards often have different requirements. Server rendering adds infrastructure, caching, and browser-API constraints, while static generation adds build and freshness considerations. I evaluate actual user performance and deployment complexity rather than assuming SSR always wins.

**Real-World Analogy or Example:** A documentation site prerenders pages, while its authenticated playground initializes in the browser.

**Implementation Details:** Hybrid server-route configuration for a compatible `@angular/ssr` version:

```ts
import { RenderMode, ServerRoute } from '@angular/ssr';
export const serverRoutes: ServerRoute[] = [
  { path: 'docs', renderMode: RenderMode.Prerender },
  { path: 'account', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server }
];
```

Wire these routes through the matching SSR providers/server entry. Rendering modes do not replace Angular Router route definitions.

<a id="csr"></a>
### Client-Side Rendering (CSR)

**Simplest Definition:** CSR creates the application's primary view in the user's browser after JavaScript loads.

**How to Explain in an Interview:** CSR is straightforward to host as static assets and fits highly interactive applications where initial HTML discoverability is less important. The browser downloads code, bootstraps Angular, and fetches data to render the view. Startup depends on bundle size, network, and device performance, so I use route-level lazy loading and sensible loading states. Search engines may execute JavaScript, but that is not equivalent to reliably delivering meaningful initial HTML to every crawler or link preview service. CSR still needs secure APIs and correct cache behavior.

**Real-World Analogy or Example:** An authenticated internal planning board loads its workspace after sign-in and then supports extensive in-browser interaction.

**Implementation Details:** Lazy route fragment:

```ts
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'board',
  loadComponent: () => import('./board/board.component')
    .then(module => module.BoardComponent)
}];
```

Configure the static host to serve the application entry for valid client routes while returning appropriate behavior for assets and truly missing resources.

<a id="ssr"></a>
### Server-Side Rendering (SSR)

**Simplest Definition:** SSR generates application HTML on a server for an incoming request.

**How to Explain in an Interview:** SSR can deliver meaningful initial HTML and metadata before the browser finishes bootstrapping. It is useful for public pages, but it adds server execution cost, request isolation, caching decisions, and operational complexity. Code must not assume browser globals exist. I avoid sharing user-specific mutable state across requests and prevent public caches from serving personalized HTML to another user. SSR does not by itself make a page interactive; client code and hydration still matter, and slow server data access can worsen response time.

**Real-World Analogy or Example:** A public product page arrives with its title and description already rendered, while account-specific details remain privately fetched.

**Implementation Details:** Server application-config fragment:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes, RenderMode } from '@angular/ssr';
export const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes([
    { path: '**', renderMode: RenderMode.Server }
  ]))]
};
```

Merge with the application's shared configuration in the generated server entry. Avoid module-level mutable request caches containing identity or private data.

<a id="ssg"></a>
### Static Site Generation (SSG)

**Simplest Definition:** SSG, called prerendering in Angular tooling, generates route HTML at build time.

**How to Explain in an Interview:** I use prerendering for public content that changes slowly enough to rebuild or invalidate deliberately. It delivers HTML from static hosting without executing an application server for every request. Parameterized routes need a known set of parameter values or a configured fallback policy. The trade-off is build time and freshness: thousands of pages can make builds expensive, and private per-user data must not be baked into public artifacts. Browser interactivity may still hydrate or bootstrap after the generated page loads.

**Real-World Analogy or Example:** Product help pages are generated during release and served from a CDN.

**Implementation Details:** Server route fragment for compatible hybrid rendering:

```ts
import { RenderMode, ServerRoute } from '@angular/ssr';
export const serverRoutes: ServerRoute[] = [{
  path: 'help/:slug',
  renderMode: RenderMode.Prerender,
  async getPrerenderParams() {
    return [{ slug: 'shipping' }, { slug: 'returns' }];
  }
}];
```

If calling `inject()` inside prerender parameter resolution, do so synchronously before an `await`, as required by the injection context.

<a id="hydration"></a>
### Hydration

**Simplest Definition:** Hydration connects Angular behavior to server-rendered DOM so the client can reuse it.

**How to Explain in an Interview:** Without hydration, client startup may discard and recreate server-rendered content, causing extra work and visual disruption. Hydration reuses compatible DOM and connects the client view model and listeners. Server and client output must agree structurally, so invalid HTML, random values, browser-only branches, and direct DOM rewriting can cause mismatches. I use supported transfer caching carefully and avoid serializing private data into public HTML. Hydration improves continuity but does not remove JavaScript download cost or make every server-rendered region interactive immediately.

**Real-World Analogy or Example:** A product page keeps its already visible content while Angular activates quantity controls and navigation.

**Implementation Details:** Shared client application providers for an SSR application:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
export const appConfig: ApplicationConfig = {
  providers: [provideClientHydration()]
};
```

Use `afterNextRender` for suitable browser-only setup rather than rendering a different initial DOM tree with `isPlatformBrowser` conditionals.

<a id="incremental-hydration"></a>
### Incremental Hydration

**Simplest Definition:** Incremental hydration delays activating selected server-rendered regions until defined triggers require them.

**How to Explain in an Interview:** Incremental hydration lets a page show server-rendered content while deferring some client activation and code loading. Angular associates hydration triggers with deferrable views, such as interaction or viewport visibility. This can improve startup for complex pages, but it requires SSR and compatible hydration support. I distinguish it from ordinary lazy rendering: the region can already be visible as server HTML before it becomes interactive. Configuration defaults evolved across releases, so I check the installed version and test event replay and nested boundaries rather than assuming identical behavior.

**Real-World Analogy or Example:** A long article displays its server-rendered review widget but activates the widget only when it enters the viewport.

**Implementation Details:** On releases supporting explicit incremental-hydration configuration:

```ts
import { provideClientHydration, withIncrementalHydration } from '@angular/platform-browser';
const hydrationProviders = [provideClientHydration(withIncrementalHydration())];
```

```html
@defer (hydrate on viewport) {
  <app-reviews />
} @placeholder {
  <p>Reviews</p>
}
```

Import the standalone review component in the host. Do not promise that this trigger changes all server-loading behavior or makes unsupported component dependencies defer-loadable.

<a id="seo"></a>
### SEO Optimization

**Simplest Definition:** SEO optimization makes public content discoverable, understandable, and correctly represented to search engines and link consumers.

**How to Explain in an Interview:** I begin with meaningful public HTML, semantic headings, descriptive links, unique titles, and accurate metadata. SSR or prerendering can improve delivery, but they do not automatically fix duplicate URLs, missing pages, canonical links, or poor content. I ensure real missing pages return suitable HTTP status codes rather than a successful empty shell. Metadata should be available in the initial response when needed by link previews. I also consider performance, structured data validity, and robots rules, while never relying on robots directives to protect private information.

**Real-World Analogy or Example:** A product detail URL has its own title, description, canonical URL, and meaningful unavailable-product behavior.

**Implementation Details:** Component fields/method invoked when trusted route data resolves:

```ts
import { inject } from '@angular/core';
import { Title, Meta } from '@angular/platform-browser';
private readonly title = inject(Title);
private readonly meta = inject(Meta);
updateMetadata(productName: string) {
  this.title.setTitle(`${productName} | Example Store`);
  this.meta.updateTag({
    name: 'description', content: `Specifications and availability for ${productName}.`
  });
}
```

Set canonical links through a dedicated document/head service and ensure server rendering executes the metadata path.

<a id="dynamic"></a>
## 14.3 Dynamic Components

**Simplest Definition:** Dynamic view techniques choose or create components and templates at runtime instead of fixing every view statically in markup.

**How to Explain in an Interview:** I choose the highest-level mechanism that fits the requirement. Content projection handles caller-supplied content, template outlets handle deferred template fragments, and NgComponentOutlet handles declarative runtime component selection. ViewContainerRef or standalone createComponent gives more control over instance creation and placement. That control comes with responsibility for inputs, dependency injection, change detection, and cleanup. I never compile arbitrary untrusted strings as templates; a dynamic interface should select trusted component types through a deliberate registry.

**Real-World Analogy or Example:** A dashboard chooses a trusted chart or summary widget based on saved configuration.

**Implementation Details:** Trusted registry, assuming two standalone components:

```ts
import { Type } from '@angular/core';
import { SummaryWidget } from './summary-widget';
import { ChartWidget } from './chart-widget';
const widgets: Record<string, Type<unknown>> = {
  summary: SummaryWidget, chart: ChartWidget
};
function resolveWidget(kind: string) { return widgets[kind] ?? SummaryWidget; }
```

Do not turn arbitrary server-supplied import paths or executable strings into application code.

<a id="view-container"></a>
### ViewContainerRef

**Simplest Definition:** ViewContainerRef manages a container of Angular views at a particular location.

**How to Explain in an Interview:** I use ViewContainerRef when a component must imperatively insert, replace, or remove views at a known host location. Its createComponent method inserts the created view into the container, which integrates it with Angular's view tree. I set inputs through ComponentRef APIs rather than assigning fields that may bypass input handling. Clearing the container destroys its views. I avoid creating components repeatedly without removing earlier ones, and I choose the right injector so feature-scoped dependencies resolve as intended.

**Real-World Analogy or Example:** A step editor replaces the current configuration panel with the panel for the newly selected step type.

**Implementation Details:** Host component members; template contains `<ng-container #slot />`:

```ts
import { viewChild, ViewContainerRef } from '@angular/core';
import { DetailsPanel } from './details-panel';
readonly slot = viewChild('slot', { read: ViewContainerRef });
showDetails(id: string) {
  const container = this.slot();
  if (!container) return;
  container.clear();
  const ref = container.createComponent(DetailsPanel);
  ref.setInput('recordId', id);
}
```

`DetailsPanel` declares `recordId` as an input; call after the host view exists.

<a id="create-component"></a>
### createComponent()

**Simplest Definition:** Standalone `createComponent()` creates a component instance using an explicit environment injector and optional host element.

**How to Explain in an Interview:** I distinguish the standalone createComponent function from ViewContainerRef.createComponent. The standalone function gives low-level control and does not automatically insert the view into an existing container or attach it to application change detection. I supply an environment injector and trusted browser host, attach the view when appropriate, and set inputs through the component reference. I also define who detaches and destroys it. This is useful for integration infrastructure, but a template outlet or container is usually simpler for ordinary application composition.

**Real-World Analogy or Example:** An application integration mounts a trusted Angular status widget into a host element supplied by a non-Angular shell.

**Implementation Details:** Browser-only service method fragment; `host` is caller-owned:

```ts
import { inject, ApplicationRef, EnvironmentInjector, createComponent } from '@angular/core';
import { StatusWidget } from './status-widget';
private readonly app = inject(ApplicationRef);
private readonly environment = inject(EnvironmentInjector);
mount(host: HTMLElement) {
  const ref = createComponent(StatusWidget, {
    hostElement: host, environmentInjector: this.environment
  });
  this.app.attachView(ref.hostView);
  ref.setInput('message', 'Ready');
  ref.changeDetectorRef.detectChanges();
  return () => {
    this.app.detachView(ref.hostView);
    ref.destroy();
  };
}
```

The caller must invoke the returned disposer, for example through its `DestroyRef`. It owns any removal of the host element.

<a id="component-outlet"></a>
### ngComponentOutlet

**Simplest Definition:** `NgComponentOutlet` declaratively renders a chosen component type in a template.

**How to Explain in an Interview:** I prefer NgComponentOutlet when the main requirement is selecting a trusted component dynamically without manual view management. The directive handles instance replacement and destruction as its binding changes. Inputs can be supplied through the supported input map, while injector options control dependency scope. I still need a clear contract across selectable components and a safe registry of allowed types. It is not a general-purpose plugin security boundary, and arbitrary remote component code executes with the application's privileges.

**Real-World Analogy or Example:** A reporting screen swaps between a chart and a tabular visualization with the same report identifier.

**Implementation Details:** Host imports `NgComponentOutlet`; both component types declare `reportId`:

```ts
import { NgComponentOutlet } from '@angular/common';
import { signal, Type } from '@angular/core';
import { ChartPanel } from './chart-panel';
readonly panel = signal<Type<unknown>>(ChartPanel);
readonly reportId = signal('r1');
```

```html
<ng-container *ngComponentOutlet="panel(); inputs: { reportId: reportId() }" />
```

These are component-member/import fragments. Use `ViewContainerRef` if precise instance-level orchestration is actually required.

<a id="projection"></a>
### Content Projection

**Simplest Definition:** Content projection lets a parent provide content that a child places into predefined slots.

**How to Explain in an Interview:** Projection separates a reusable container's structure from the caller's content. A card can own spacing and visual framing while callers supply headings and actions. Projected bindings remain associated with the caller's context, which differs from creating a new template with a supplied context. I keep slot contracts small and document selectors. Projection is not lazy template instantiation: hiding an ng-content location does not make expensive projected content conditionally created. For genuine deferred content, I accept a template fragment and render it intentionally.

**Real-World Analogy or Example:** A confirmation frame supplies consistent layout while each workflow provides its own action buttons.

**Implementation Details:** Child template and caller fragment:

```html
<!-- Child app-frame template -->
<section class="frame">
  <header><ng-content select="[heading]" /></header>
  <div><ng-content /></div>
</section>
```

```html
<app-frame>
  <h2 heading>Shipping address</h2>
  <p>{{ customerAddress() }}</p>
</app-frame>
```

The child does not gain access to the caller's `customerAddress` member.

<a id="ng-content"></a>
### ng-content

**Simplest Definition:** `<ng-content>` is Angular's compile-time placeholder for projected content.

**How to Explain in an Interview:** Ng-content defines where matching caller content appears; it is not a normal DOM element that I can style or manipulate directly. Select attributes divide content into slots using supported selectors, and an unqualified slot receives unmatched content. Slot selection is established by Angular's projection model rather than arbitrary runtime selector changes. I avoid conditionally wrapping ng-content to claim lazy creation, because projected content may still be instantiated. If a slot is optional, I define a clear fallback or component API appropriate to the supported Angular release.

**Real-World Analogy or Example:** A dialog frame accepts a title slot, a body slot, and an action slot.

**Implementation Details:** Multi-slot child template:

```html
<section>
  <header><ng-content select="[dialog-title]" /></header>
  <div class="body"><ng-content /></div>
  <footer><ng-content select="[dialog-actions]" /></footer>
</section>
```

Style the surrounding header/body/footer, not `ng-content` itself. For accessible dialog semantics, separately connect a unique visible title ID and provide actual modal behavior.

<a id="ng-template"></a>
### ng-template

**Simplest Definition:** `<ng-template>` defines a template fragment that is not rendered until Angular instantiates it.

**How to Explain in an Interview:** I use ng-template for reusable or deferred view fragments whose context is supplied when rendered. Unlike projected nodes, a TemplateRef can be instantiated later through NgTemplateOutlet or ViewContainerRef.createEmbeddedView. The fragment still captures its declaration context and can receive additional context variables. I make those contracts explicit so consumers know what let bindings mean. If I imperatively create embedded views, I also own their insertion and cleanup; declarative outlets usually make ordinary conditional rendering easier to maintain.

**Real-World Analogy or Example:** A reusable list accepts a row template and renders it with each current item.

**Implementation Details:** Import `NgTemplateOutlet` from `@angular/common`:

```html
<ng-template #row let-item let-index="index">
  <p>{{ index + 1 }}. {{ item.name }}</p>
</ng-template>
<ng-container [ngTemplateOutlet]="row"
  [ngTemplateOutletContext]="{ $implicit: selected(), index: 0 }" />
```

`selected()` returns an object with `name`. `$implicit` supplies the variable without an explicit context-property assignment.

<a id="architecture"></a>
## 14.4 Advanced Architecture

**Simplest Definition:** Architecture defines feature ownership, dependency direction, and collaboration boundaries that let an application evolve safely.

**How to Explain in an Interview:** I optimize architecture for change. Features should own cohesive routes and domain behavior, shared code should have stable contracts, and dependencies should point in a direction the team can explain and enforce. Facades can isolate state implementation, while libraries and monorepo tooling can support shared ownership. Micro frontends solve organizational deployment problems but add runtime complexity. I do not equate more layers with better design; each boundary should reduce a concrete coupling or coordination problem and remain testable.

**Real-World Analogy or Example:** The billing team can change invoice workflows without editing unrelated catalog internals.

**Implementation Details:** Route-level feature boundary:

```ts
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'billing',
  loadChildren: () => import('./billing/billing.routes')
    .then(module => module.BILLING_ROUTES)
}];
```

Keep cross-feature communication through public contracts rather than importing another feature's private component or reducer files.

<a id="feature-architecture"></a>
### Feature-Based Architecture

**Simplest Definition:** Feature-based architecture groups related screens, data access, and domain behavior by business capability.

**How to Explain in an Interview:** I organize by capabilities such as orders or billing rather than putting every component in one giant components folder. That makes related changes easier to discover and lets a feature define its own route and provider scope. Within a large feature I can separate UI, domain rules, and data access when it helps. The trade-off is avoiding duplicated infrastructure without turning shared into an uncontrolled dependency hub. I promote code to shared only when its responsibility and consumers are genuinely cross-feature.

**Real-World Analogy or Example:** An order cancellation change stays mostly inside the orders feature instead of touching several unrelated top-level technical folders.

**Implementation Details:** Feature route with scoped state:

```ts
import { Routes } from '@angular/router';
import { OrderDraft } from './data/order-draft';
export const ORDER_ROUTES: Routes = [{
  path: '',
  providers: [OrderDraft],
  loadComponent: () => import('./pages/order-page')
    .then(module => module.OrderPage)
}];
```

Use a non-root-provided `OrderDraft` when route ownership is intended. Route-injector lifetime and router reuse must be considered before assuming state resets on every navigation.

<a id="smart-presentational"></a>
### Smart vs Presentational Components

**Simplest Definition:** Smart components coordinate data and workflows; presentational components render data and emit user intent.

**How to Explain in an Interview:** I use this distinction to keep domain orchestration from leaking into every reusable control. A container obtains state and handles save requests, while a presentational component receives a focused model and emits events. This simplifies tests and reuse, but it is a heuristic rather than a rule that every component must be perfectly pure. A tiny component can reasonably inject a formatting or accessibility service. I avoid passing huge application models just to preserve a label; clear, cohesive responsibilities matter more than strict naming.

**Real-World Analogy or Example:** An order page loads an order, while an order summary displays it and emits a cancellation request.

**Implementation Details:** Presentational component contract:

```ts
import { Component, input, output } from '@angular/core';
@Component({
  standalone: true, selector: 'app-order-summary',
  template: `<h2>{{ order().number }}</h2>
    <button (click)="cancelRequested.emit(order().id)">Cancel order</button>`
})
export class OrderSummary {
  readonly order = input.required<Readonly<{ id: string; number: string }>>();
  readonly cancelRequested = output<string>();
}
```

The container decides whether cancellation is allowed and handles server rejection; the button itself enforces no security policy.

<a id="facade"></a>
### Facade Pattern

**Simplest Definition:** A facade exposes a focused feature API while hiding details of state and data orchestration.

**How to Explain in an Interview:** I use a facade when components should speak in domain operations rather than knowing Store action names, HTTP endpoints, and coordination rules. A facade can expose read-only view state and methods such as selectCustomer or submitOrder. It improves substitution and testability when the underlying implementation is likely to evolve. The trade-off is another abstraction, so I avoid a facade that merely renames every library method without simplifying anything. I also keep one real state owner instead of caching a second copy inside the facade.

**Real-World Analogy or Example:** A checkout page calls placeOrder without coordinating inventory, payment status, and action dispatches itself.

**Implementation Details:** Signal-store-style service facade:

```ts
import { Injectable, computed, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class CartFacade {
  private readonly quantities = signal<readonly number[]>([]);
  readonly count = computed(() => this.quantities().reduce((a, b) => a + b, 0));
  add(quantity: number) {
    if (!Number.isInteger(quantity) || quantity <= 0) return;
    this.quantities.update(values => [...values, quantity]);
  }
}
```

For a Store-backed facade, expose selectors and dispatch actions instead of creating parallel writable state.

<a id="micro-frontends"></a>
### Micro Frontends

**Simplest Definition:** Micro frontends split a frontend into independently owned and potentially independently deployed applications composed into one experience.

**How to Explain in an Interview:** I consider micro frontends when team autonomy and release independence are worth the runtime and integration costs. The shell and remotes need contracts for navigation, authentication context, design tokens, error handling, and shared dependencies. Module federation and other composition tools are optional implementation choices, not Angular features by themselves. I avoid assuming remotes are sandboxed: loaded code normally executes with the host's privileges. For a small team, a modular monolith often provides most boundary benefits with far less deployment and compatibility complexity.

**Real-World Analogy or Example:** Separate product teams independently release billing and analytics while a shared shell manages navigation.

**Implementation Details:** Angular lazy-route boundary; loader is intentionally adapter-defined:

```ts
import { Routes } from '@angular/router';
import { loadTrustedBillingRoutes } from './remote-loader-adapter';
export const routes: Routes = [{
  path: 'billing',
  loadChildren: () => loadTrustedBillingRoutes()
}];
```

The adapter must return `Promise<Routes>`, use a trusted allowlisted remote, and handle loading failures. Do not paste a federation-plugin-specific `loadRemoteModule` signature without naming its package/version. Never let a query parameter choose arbitrary executable remote URLs.

<a id="monorepo"></a>
### Monorepo Architecture

**Simplest Definition:** A monorepo stores multiple related applications and libraries in one repository with coordinated tooling.

**How to Explain in an Interview:** I use a monorepo when related projects benefit from shared libraries, atomic refactoring, and consistent build/test policy. It is a repository organization choice, not a requirement to deploy everything together. Dependency boundaries and public APIs remain essential; otherwise convenience imports can create a tightly coupled system. Larger workspaces need affected-project testing, caching, ownership, and clear release strategies to keep feedback fast. The trade-off is centralized tooling complexity in exchange for easier cross-project coordination and visibility.

**Real-World Analogy or Example:** A customer portal and admin console share validated design-system components while keeping their domain features separate.

**Implementation Details:** Angular workspace configuration fragment:

```json
{
  "projects": {
    "customer-portal": {
      "projectType": "application",
      "root": "projects/customer-portal",
      "sourceRoot": "projects/customer-portal/src"
    },
    "ui": {
      "projectType": "library",
      "root": "projects/ui",
      "sourceRoot": "projects/ui/src"
    }
  }
}
```

Build/test targets are deliberately omitted; use the workspace's actual builder versions and enforce import boundaries separately.

<a id="nx"></a>
### Nx Workspace

**Simplest Definition:** Nx is optional workspace tooling for project graphs, task execution, caching, generation, and dependency-boundary enforcement.

**How to Explain in an Interview:** Nx can help a growing Angular workspace run only relevant tasks and reuse results when declared inputs have not changed. Its project graph also supports architectural constraints, such as preventing UI libraries from importing feature internals. I treat caching as a correctness feature to configure carefully: environment variables, generated files, and tool versions must be represented in task inputs. Nx is not Angular itself, and a monorepo does not require it. I adopt it when workspace scale and team coordination justify another toolchain layer.

**Real-World Analogy or Example:** A change to a shared date utility reruns affected applications' tests without rebuilding an unrelated marketing tool.

**Implementation Details:** Flat ESLint configuration fragment, assuming compatible `@nx/eslint-plugin` and project tags:

```ts
import nx from '@nx/eslint-plugin';
export default [{
  files: ['**/*.ts'],
  plugins: { '@nx': nx },
  rules: {
    '@nx/enforce-module-boundaries': ['error', {
      depConstraints: [{
        sourceTag: 'type:ui',
        onlyDependOnLibsWithTags: ['type:ui', 'type:util']
      }]
    }]
  }
}];
```

Merge into the existing generated config, not a replacement for all lint settings. Tag projects consistently or constraints may not express the intended architecture.

<a id="libraries"></a>
### Reusable Angular Libraries

**Simplest Definition:** An Angular library packages reusable Angular code behind a stable public API for other projects to consume.

**How to Explain in an Interview:** I build a library when multiple consumers need a coherent capability with a clear compatibility contract. I export only supported components and services, declare peer dependencies appropriately, and avoid imports of consumer-specific environment files or application services. A design-system library needs accessibility and theming contracts as much as TypeScript signatures. I test the built package through a real consumer because source-path imports can hide packaging mistakes. Publishing adds versioning and migration responsibilities, so an internal feature folder is often preferable until actual reuse exists.

**Real-World Analogy or Example:** Several Angular products consume a versioned address-input library without depending on each other's application internals.

**Implementation Details:** `public-api.ts` and illustrative package metadata:

```ts
export { AddressInputComponent } from './lib/address-input.component';
export type { AddressValue } from './lib/address-value';
```

```json
{
  "name": "@example/address-input",
  "version": "1.0.0",
  "peerDependencies": {
    "@angular/core": "^20.0.0",
    "@angular/common": "^20.0.0"
  }
}
```

The range is an explicit example support contract, not a recommendation of a current Angular release. Build with the matching library tooling and expand supported ranges only after compatibility tests.

Official references: [Skipping subtrees](https://angular.dev/best-practices/skipping-subtrees), [Zoneless](https://angular.dev/guide/zoneless), [SSR](https://angular.dev/guide/ssr), [Hydration](https://angular.dev/guide/hydration), [Incremental hydration](https://angular.dev/guide/incremental-hydration), [Programmatic rendering](https://angular.dev/guide/components/programmatic-rendering), [Libraries](https://angular.dev/tools/libraries/creating-libraries), [Nx boundaries](https://nx.dev/features/enforce-module-boundaries).
