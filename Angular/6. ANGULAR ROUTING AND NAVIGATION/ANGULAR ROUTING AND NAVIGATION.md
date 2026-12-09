Notes are prepared by Harshal Dhake

<a id="s6-root"></a>
# 6. ANGULAR ROUTING AND NAVIGATION

**Topic tree navigation:** Click any node.

<pre>
<a href="#s6-root">6. ANGULAR ROUTING AND NAVIGATION</a>
│   │
│   ├── <a href="#s6-1">6.1 Routing Basics</a>
│   │   ├── <a href="#s6-router">Angular Router</a>
│   │   ├── <a href="#s6-config">Route Configuration</a>
│   │   ├── <a href="#s6-outlet">RouterOutlet</a>
│   │   ├── <a href="#s6-link">RouterLink</a>
│   │   ├── <a href="#s6-active">RouterLinkActive</a>
│   │   └── <a href="#s6-programmatic">Programmatic Navigation</a>
│   │
│   ├── <a href="#s6-2">6.2 Route Parameters</a>
│   │   ├── <a href="#s6-path-params">Route Parameters</a>
│   │   ├── <a href="#s6-query">Query Parameters</a>
│   │   ├── <a href="#s6-activated">ActivatedRoute</a>
│   │   ├── <a href="#s6-data">Route Data</a>
│   │   └── <a href="#s6-nested">Nested Routes</a>
│   │
│   ├── <a href="#s6-3">6.3 Route Guards</a>
│   │   ├── <a href="#s6-can-activate">CanActivate</a>
│   │   ├── <a href="#s6-can-child">CanActivateChild</a>
│   │   ├── <a href="#s6-can-deactivate">CanDeactivate</a>
│   │   ├── <a href="#s6-can-match">CanMatch</a>
│   │   └── <a href="#s6-functional">Functional Route Guards</a>
│   │
│   └── <a href="#s6-4">6.4 Advanced Routing</a>
│       ├── <a href="#s6-lazy">Lazy Loading</a>
│       ├── <a href="#s6-load-component">loadComponent</a>
│       ├── <a href="#s6-load-children">loadChildren</a>
│       ├── <a href="#s6-resolvers">Route Resolvers</a>
│       ├── <a href="#s6-wildcard">Wildcard Routes</a>
│       ├── <a href="#s6-redirect">Redirect Routes</a>
│       └── <a href="#s6-preload">Route Preloading</a>
│
</pre>

> Independent examples for standalone Angular. Relative imports denote example files to create,
> not files supplied by this notes repository. Route arrays belong in an app or feature routes file.
> Component-member fragments require the stated component context. Never place secrets in URLs.
> Guards control client navigation, **not server authorization**; APIs must enforce permissions.

**Simplest Definition:** Angular Router maps URLs to component views and coordinates navigation, data, and access-related user experience.

**How to Explain in an Interview:**
> I treat a URL as a shareable description of the current application location. Router configuration selects components, nested outlets compose layouts, and parameters identify resources or view options. Guards and resolvers coordinate navigation before activation, while lazy loading controls when feature code is downloaded. I keep backend authorization separate because users control their browser. The main trade-off is deciding what must block navigation and what can load inside a page with visible loading and error states.

**Real-World Analogy or Example:** `/orders/42?tab=history` opens order 42 directly on its history view.

**Implementation Details:** Independent application wiring:

```typescript
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet, provideRouter, Routes } from '@angular/router';
const routes: Routes = [{
  path: 'orders/:id',
  loadComponent: () => import('./order-page').then(m => m.OrderPage)
}];
@Component({ standalone: true, selector: 'app-root',
  imports: [RouterOutlet], template: '<router-outlet />' })
class App {}
bootstrapApplication(App, { providers: [provideRouter(routes)] })
  .catch(error => console.error('Application startup failed', error));
```

Configure hosting fallback to the app entry point for client routes without rewriting API or asset failures.

```mermaid
flowchart LR
    URL["URL navigation"] --> Match["Match routes / CanMatch"]
    Match --> Guards["Activation / deactivation guards"]
    Guards --> Resolve["Resolve required data"]
    Resolve --> Outlet["Activate component in outlet"]
    Guards --> Cancel["Cancel or redirect"]
    Resolve --> Failure["Visible navigation error handling"]
```

<a id="s6-1"></a>
## 6.1 Routing Basics

**Simplest Definition:** Routing basics connect route definitions, outlets, and navigation links into a navigable application.

**How to Explain in an Interview:**
> The minimum routing setup has route definitions, a router provider, and an outlet where matched views render. Links should use router directives for internal navigation so Angular updates the view and history without a full reload. I order specific routes before broad matches, add a deliberate default, and handle unknown URLs. This is straightforward for a few pages, but route organization and lazy boundaries become important as features and teams grow.

**Real-World Analogy or Example:** A dashboard shell keeps its header while switching between reports and settings.

**Implementation Details:** Independent shell assuming `provideRouter(routes)` is configured:

```typescript
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
@Component({ standalone: true, selector: 'app-shell',
  imports: [RouterLink, RouterOutlet],
  template: `
    <nav><a routerLink="/reports">Reports</a></nav>
    <main><router-outlet /></main>
  ` })
export class Shell {}
```

Use ordinary links for external destinations; router directives are not a replacement for all browser navigation.

<a id="s6-router"></a>
### Angular Router

**Simplest Definition:** The Router is Angular's service for URL recognition, navigation, and routed component activation.

**How to Explain in an Interview:**
> The Router does more than switch components. It parses URLs, updates browser history, recognizes route trees, executes navigation hooks, and activates outlets. I register it once at application startup and consume it where navigation is part of an interaction. Its events are useful for tracing or navigation feedback, but a global subscription must be cleaned up. I avoid scattering route strings everywhere when shared route-building helpers would make refactoring safer.

**Real-World Analogy or Example:** A shell announces completed page changes for analytics or accessibility.

**Implementation Details:** Independent service, injected by an app shell to activate it:

```typescript
import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
@Injectable({ providedIn: 'root' })
export class NavigationLog {
  constructor() {
    inject(Router).events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed()
    ).subscribe(event => console.info('Visited', event.urlAfterRedirects));
  }
}
```

Redact sensitive path/query data before production telemetry.

<a id="s6-config"></a>
### Route Configuration

**Simplest Definition:** A route configuration is an ordered tree describing how URL segments map to views and navigation behavior.

**How to Explain in an Interview:**
> I define routes as typed Routes arrays and remember that matching uses configuration order. Literal paths such as new should come before parameter paths such as an ID, otherwise new may be interpreted as an ID. Child arrays express nested URL and layout structure, while lazy imports express download boundaries. I keep route data and guards near their feature definition. Overly clever matchers are harder to debug than ordinary paths and explicit ordering.

**Real-World Analogy or Example:** `/products/new` opens creation rather than looking up a product whose ID is “new.”

**Implementation Details:** Independent routes with assumed standalone page exports:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: 'products/new',
    loadComponent: () => import('./new-product').then(m => m.NewProduct) },
  { path: 'products/:id',
    loadComponent: () => import('./product-page').then(m => m.ProductPage) }
];
```

Route paths omit the leading slash. Validate IDs rather than assuming every matched string is a valid resource key.

<a id="s6-outlet"></a>
### RouterOutlet

**Simplest Definition:** `RouterOutlet` marks the place where Angular inserts the active routed component.

**How to Explain in an Interview:**
> An outlet is a placeholder for a routed view, not a component selector for one particular page. The application shell usually has a primary outlet, and a parent route component can have another for its children. The parent stays mounted while compatible child routes change. Named outlets exist for auxiliary views, but I use them only when their URL complexity is justified. Forgetting the parent's outlet is a common reason child routes match without appearing.

**Real-World Analogy or Example:** An account settings layout keeps its sidebar while the profile or security panel changes.

**Implementation Details:** Independent layout:

```typescript
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
@Component({ standalone: true, selector: 'app-account-layout',
  imports: [RouterOutlet],
  template: '<aside>Account settings</aside><router-outlet />' })
export class AccountLayout {}
```

Use this component as a route with `children`; nested route components render in this outlet rather than the shell's outlet.

<a id="s6-link"></a>
### RouterLink

**Simplest Definition:** `RouterLink` builds an internal navigation URL and activates Angular navigation from an element.

**How to Explain in an Interview:**
> I use RouterLink on anchors so internal navigation retains link semantics such as opening a new tab and copying the destination. An array of commands separates path segments from dynamic values and avoids fragile string concatenation. Absolute links start at the application root; relative links depend on the activated route context. I keep navigation in links and use buttons for actions. Query parameters belong in queryParams rather than being manually appended to a URL string.

**Real-World Analogy or Example:** Each row in an order table links to a bookmarkable order detail page.

**Implementation Details:** Independent standalone component:

```typescript
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({ standalone: true, selector: 'app-order-link',
  imports: [RouterLink],
  template: `
    <a [routerLink]="['/orders', orderId]"
       [queryParams]="{ tab: 'items' }">Order items</a>
  ` })
export class OrderLink { readonly orderId = '42'; }
```

Do not use a clickable `div` when a real anchor communicates navigation accessibly.

<a id="s6-active"></a>
### RouterLinkActive

**Simplest Definition:** `RouterLinkActive` applies classes and optional current-page semantics when associated links match the active URL.

**How to Explain in an Interview:**
> RouterLinkActive lets navigation styling follow router state rather than a separate selected-tab variable. By default, matching can include descendant locations, which is useful for feature navigation but can make a home link look active on every page. I choose exact matching for a true home destination and add ariaCurrentWhenActive for accessibility. Active styling is a presentation aid, not a permission check, and query parameter matching may need explicit options for filter-heavy navigation.

**Real-World Analogy or Example:** “Orders” stays highlighted on order detail pages while “Home” highlights only at `/`.

**Implementation Details:** Standalone component template; import `RouterLink` and `RouterLinkActive` from `@angular/router` in its `imports`:

```html
<a routerLink="/" routerLinkActive="active"
   [routerLinkActiveOptions]="{ exact: true }"
   ariaCurrentWhenActive="page">Home</a>
<a routerLink="/orders" routerLinkActive="active"
   ariaCurrentWhenActive="page">Orders</a>
```

Supply an `.active` CSS rule and a visible focus style; do not rely on color alone.

<a id="s6-programmatic"></a>
### Programmatic Navigation

**Simplest Definition:** Programmatic navigation uses the Router service when a workflow, rather than a direct link click, determines the destination.

**How to Explain in an Interview:**
> I navigate programmatically after actions such as successful creation, where the destination depends on a returned ID. Router.navigate accepts commands and navigation options; navigateByUrl accepts a URL or UrlTree. Both return a promise, so I handle cancellation and rejection rather than assuming a screen changed. I prefer declarative links for ordinary navigation because they preserve browser semantics. A failed save must leave the user on the form with an error, not navigate as if it succeeded.

**Real-World Analogy or Example:** After creating a ticket, open the detail URL returned by the API.

**Implementation Details:** Independent component showing navigation failure:

```typescript
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
@Component({ standalone: true, selector: 'app-created',
  template: '<p role="alert">{{ error() }}</p>' })
export class Created {
  private readonly router = inject(Router);
  readonly error = signal('');
  async openCreated(id: string) {
    this.error.set('');
    try {
      if (!await this.router.navigate(['/tickets', id])) {
        this.error.set('Navigation was cancelled. Your ticket is saved.');
      }
    } catch {
      this.error.set('Could not open the saved ticket. Please try again.');
    }
  }
}
```

Call only after a confirmed successful creation.

<a id="s6-2"></a>
## 6.2 Route Parameters

**Simplest Definition:** Route parameters carry resource identity, query options, and metadata into routed views.

**How to Explain in an Interview:**
> I use path parameters for identity and query parameters for optional view state such as search, sorting, or pagination. ActivatedRoute exposes them as snapshots and streams, while route data carries configuration or resolved values. I validate all URL-derived input because the user can edit it. A snapshot is fine for a one-time read, but parameter streams are safer when Angular reuses the same component as the URL changes without destroying it.

**Real-World Analogy or Example:** The path selects a customer; query parameters choose which customer orders are shown.

**Implementation Details:** Independent pure parser usable with `queryParamMap`:

```typescript
export function parsePage(raw: string | null): number {
  const value = Number(raw ?? '1');
  return Number.isSafeInteger(value) && value >= 1 ? value : 1;
}
// Component usage: parsePage(inject(ActivatedRoute).snapshot.queryParamMap.get('page'))
// Import ActivatedRoute from @angular/router and inject from @angular/core.
```

Clamping a display option is reasonable; invalid resource identities usually need an explicit not-found or invalid-request view.

<a id="s6-path-params"></a>
### Route Parameters

**Simplest Definition:** Path parameters capture named URL segments, such as `:id` in `orders/:id`.

**How to Explain in an Interview:**
> A route parameter identifies part of the resource hierarchy and arrives as a string. I read it from paramMap and validate its format before sending it to an API. When navigating from one ID to another, Angular may reuse the detail component, so I subscribe reactively rather than caching the initial snapshot. If parameter changes trigger HTTP, switchMap prevents an older response from overwriting the newest view, though backend authorization remains essential.

**Real-World Analogy or Example:** Next-order navigation changes `/orders/41` to `/orders/42` in the same detail view.

**Implementation Details:** Component member fragment; import `inject` from `@angular/core`, `ActivatedRoute` from `@angular/router`, and `map`, `distinctUntilChanged` from `rxjs`:

```typescript
private readonly route = inject(ActivatedRoute);
readonly id$ = this.route.paramMap.pipe(
  map(params => params.get('id')),
  distinctUntilChanged()
);
```

Consume with `AsyncPipe` (import it from `@angular/common` into the component). Render a visible invalid-ID state for `null` or malformed values.

<a id="s6-query"></a>
### Query Parameters

**Simplest Definition:** Query parameters represent optional URL state after `?`, such as filters, sort order, or page number.

**How to Explain in an Interview:**
> Query parameters make a list view bookmarkable without pretending each filter combination is a different resource path. I read them through queryParamMap, parse strings explicitly, and choose defaults for missing or invalid values. When updating one filter, merge preserves unrelated options, but it can also retain stale state, so I deliberately reset pagination. I avoid putting sensitive data in queries because URLs appear in history, logs, copied links, and sometimes referrers.

**Real-World Analogy or Example:** Changing a product category preserves sorting but returns the results to page one.

**Implementation Details:** Standalone component template; import `RouterLink` from `@angular/router` into its `imports`:

```html
<a [routerLink]="[]"
   [queryParams]="{ category: 'books', page: 1 }"
   queryParamsHandling="merge">Books</a>
<a [routerLink]="[]"
   [queryParams]="{ category: null, page: 1 }"
   queryParamsHandling="merge">All categories</a>
```

Using `null` removes a merged query parameter. Backend queries must still validate allowed filter values.

<a id="s6-activated"></a>
### ActivatedRoute

**Simplest Definition:** `ActivatedRoute` exposes the state of the particular route associated with an injected component.

**How to Explain in an Interview:**
> I distinguish ActivatedRoute from Router: Router manages navigation globally, while ActivatedRoute describes my current position in the activated route tree. It exposes parameter maps, query parameters, data, and parent-child relationships. I read the relevant route level instead of assuming every parameter belongs to the current node. Snapshots are immediate values, not live subscriptions. For reused views I combine streams, using AsyncPipe or destruction-aware teardown to avoid maintaining obsolete subscriptions.

**Real-World Analogy or Example:** A nested customer-orders page reads customer identity from its parent route.

**Implementation Details:** Component member fragment with imports:

```typescript
// Inside a routed component:
// import { inject } from '@angular/core';
// import { ActivatedRoute } from '@angular/router';
// import { map, of } from 'rxjs';
private readonly route = inject(ActivatedRoute);
readonly customerId$ = this.route.parent
  ? this.route.parent.paramMap.pipe(map(params => params.get('customerId')))
  : of(null);
```

Render a missing-context message for `null`. Parent access depends on your actual route configuration and componentless route structure.

<a id="s6-data"></a>
### Route Data

**Simplest Definition:** Route data attaches non-URL metadata or resolved values to a route.

**How to Explain in an Interview:**
> I use static route data for presentation metadata such as a section label and resolved data for values obtained during navigation. ActivatedRoute.data exposes both to the component. This keeps small route-specific configuration near the route definition, but it should not become an untyped global configuration store. Data placed here is visible to the client and is not authorization. For document titles, I prefer the dedicated title property and Angular's title handling rather than duplicating that behavior manually.

**Real-World Analogy or Example:** A reporting route provides a breadcrumb label and browser tab title.

**Implementation Details:** Independent route:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'reports',
  title: 'Reports',
  data: { breadcrumb: 'Reports overview' },
  loadComponent: () => import('./reports-page').then(m => m.ReportsPage)
}];
```

A component can read `route.data` reactively. Validate or narrow custom data fields before treating them as strongly typed domain objects.

<a id="s6-nested"></a>
### Nested Routes

**Simplest Definition:** Nested routes express child URL segments and render child views within a parent route's outlet.

**How to Explain in an Interview:**
> I use child routes when a group of pages shares a layout or resource context. The parent supplies persistent UI and an outlet, while children replace the content inside it. Child paths are relative to the parent, and child components can inspect parent parameters. Nesting everything deeply just to mirror folders makes navigation and parameter lookup harder. I nest when the URL hierarchy or view composition benefits, not simply because source files happen to be nested.

**Real-World Analogy or Example:** Customer details keep a summary panel visible while switching between invoices and contacts.

**Implementation Details:** Independent routes; `CustomerLayout` must import and render `RouterOutlet`:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'customers/:customerId',
  loadComponent: () => import('./customer-layout').then(m => m.CustomerLayout),
  children: [
    { path: '', redirectTo: 'invoices', pathMatch: 'full' },
    { path: 'invoices',
      loadComponent: () => import('./invoices').then(m => m.Invoices) },
    { path: 'contacts',
      loadComponent: () => import('./contacts').then(m => m.Contacts) }
  ]
}];
```

Use relative links inside the layout to keep feature navigation independent of its mount path.

<a id="s6-3"></a>
## 6.3 Route Guards

**Simplest Definition:** Guards decide whether navigation may match, enter, enter children, or leave a client route.

**How to Explain in an Interview:**
> Guards are navigation policies that improve user experience, such as redirecting an unauthenticated user or warning about unsaved edits. They may return a boolean, a redirect tree, or asynchronous results. I return a UrlTree for redirects instead of starting a second navigation as a side effect. I keep decisions finite and handle session-check failures visibly. Since browser code can be changed or bypassed, every protected API must independently enforce authentication and authorization.

**Real-World Analogy or Example:** A guard sends a logged-out user to sign-in while the API still rejects unauthorized order requests.

**Implementation Details:** Guard selection:

| Hook | Decision | Important distinction |
|---|---|---|
| `CanActivateFn` | Enter a route | Not a server permission boundary |
| `CanActivateChildFn` | Enter descendants | Applies across child navigation |
| `CanDeactivateFn<T>` | Leave an active component | Supports dirty-form checks |
| `CanMatchFn` | Consider a route match | `false` tries other matching routes |

```typescript
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
export const maintenanceGuard: CanActivateFn = () =>
  inject(Router).createUrlTree(['/maintenance']);
```

The maintenance page must be reachable without this guard to avoid a redirect loop.

<a id="s6-can-activate"></a>
### CanActivate

**Simplest Definition:** `CanActivate` decides whether a matched route may activate.

**How to Explain in an Interview:**
> I use an activation guard for entry policies such as requiring an authenticated session before showing account pages. It should return an explicit decision rather than mutate navigation imperatively. If session information loads asynchronously, I wait for a meaningful result instead of treating an initial unknown state as logged out. The guard protects the navigation experience only; an attacker can still call the API directly, so the server validates every request and resource permission.

**Real-World Analogy or Example:** Opening account settings redirects a signed-out visitor to a sign-in screen.

**Implementation Details:** Independent functional guard; assumed `Session` exposes a synchronous `signedIn()` boolean after initialization:

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from './session';
export const signedInGuard: CanActivateFn = (_route, state) => {
  const session = inject(Session);
  const router = inject(Router);
  return session.signedIn() || router.createUrlTree(['/sign-in'], {
    queryParams: { returnUrl: state.url }
  });
};
```

Validate `returnUrl` as an allowed local destination before using it after login.

<a id="s6-can-child"></a>
### CanActivateChild

**Simplest Definition:** `CanActivateChild` checks access when activating descendants of a configured parent route.

**How to Explain in an Interview:**
> A child activation guard is useful when several nested pages share an entry policy. I attach it to the parent so sibling child navigation is checked without copying the same guard onto every child. It is not identical to checking the parent once, and rerun behavior still depends on routing configuration and parameter changes. I keep resource-specific checks close to the route that has the necessary parameters, and the backend remains the final authority.

**Real-World Analogy or Example:** Every administration tab requires a current staff session.

**Implementation Details:** Independent guard; assumed session contract:

```typescript
import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { Session } from './session';
export const staffChildren: CanActivateChildFn = () => {
  const session = inject(Session);
  return session.isStaff()
    || inject(Router).createUrlTree(['/forbidden']);
};
// Parent route: { path: 'admin', canActivateChild: [staffChildren], children: [...] }
```

Do not apply the same guard to the forbidden destination. Client-side staff flags do not authorize server operations.

<a id="s6-can-deactivate"></a>
### CanDeactivate

**Simplest Definition:** `CanDeactivate` asks whether an active routed component may be left.

**How to Explain in an Interview:**
> I use deactivation guards to prevent accidental loss of unsaved work. The component exposes a small contract such as hasUnsavedChanges, while the guard delegates confirmation to a dialog service. Returning an Observable or promise supports an accessible asynchronous modal without blocking the browser. The guard does not cover every tab-close or browser-crash scenario, so important drafts may also need autosave. A dirty flag should reset only after a confirmed save, not when a request starts.

**Real-World Analogy or Example:** Leaving an edited invoice asks whether to discard the unsaved draft.

**Implementation Details:** Independent functional guard; assumed dialog service returns `Observable<boolean>` and completes after one choice:

```typescript
import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ConfirmDialog } from './confirm-dialog';
export interface DraftPage { hasUnsavedChanges(): boolean; }
export const pendingChanges: CanDeactivateFn<DraftPage> = component => {
  const dialog = inject(ConfirmDialog);
  return !component.hasUnsavedChanges()
    || dialog.confirm('Discard unsaved changes?');
};
```

The dialog must resolve cancellation as `false`; do not leave navigation waiting on a never-ending stream.

<a id="s6-can-match"></a>
### CanMatch

**Simplest Definition:** `CanMatch` decides whether a route participates in matching for a navigation.

**How to Explain in an Interview:**
> CanMatch is useful for feature variants or restricting entry into a lazy feature. Its distinctive behavior is that false does not necessarily cancel navigation; Angular can continue trying other route configurations. I can deliberately define two routes with the same path for different experiences. It is not a guarantee that code is never downloaded, especially with preloading, and it is not authorization. I ensure the fallback route is intentional so denied users do not land somewhere surprising.

**Real-World Analogy or Example:** Pilot users see a new reports feature while others receive the established version at the same URL.

**Implementation Details:** Independent feature variant routes; `Flags.newReports()` is a synchronous client flag:

```typescript
import { inject } from '@angular/core';
import { CanMatchFn, Routes } from '@angular/router';
import { Flags } from './flags';
const pilot: CanMatchFn = () => inject(Flags).newReports();
export const routes: Routes = [
  { path: 'reports', canMatch: [pilot],
    loadComponent: () => import('./new-reports').then(m => m.NewReports) },
  { path: 'reports',
    loadComponent: () => import('./old-reports').then(m => m.OldReports) }
];
```

Both server APIs must apply identical authorization requirements.

<a id="s6-functional"></a>
### Functional Route Guards

**Simplest Definition:** Functional guards are typed functions using Angular's router guard signatures and optional injected dependencies.

**How to Explain in an Interview:**
> Functional guards keep small navigation policies close to route configuration and use inject for their collaborators. I capture those collaborators synchronously, then compose any asynchronous checks using RxJS or promises. Calling inject inside a later callback is unsafe because the injection context does not automatically survive asynchronous boundaries. I return one meaningful result and provide an explicit error destination when policy verification fails. Functions reduce boilerplate, but extracting testable policy services still helps with complex rules.

**Real-World Analogy or Example:** A guard verifies a subscription before entering a paid workspace and shows a verification error if the check fails.

**Implementation Details:** Independent asynchronous guard; `Entitlements.allowed()` returns `Observable<boolean>`:

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, take, timeout } from 'rxjs';
import { Entitlements } from './entitlements';
export const entitled: CanActivateFn = () => {
  const api = inject(Entitlements);
  const router = inject(Router);
  return api.allowed().pipe(
    timeout(5000), take(1),
    map(ok => ok || router.createUrlTree(['/upgrade'])),
    catchError(() => of(router.createUrlTree(['/access-check-failed'])))
  );
};
```

Provide a visible error page and retry action at `/access-check-failed`; this is not silent denial or authorization.

<a id="s6-4"></a>
## 6.4 Advanced Routing

**Simplest Definition:** Advanced routing coordinates code loading, required data, redirects, fallbacks, and performance policies.

**How to Explain in an Interview:**
> I separate three concerns: when code downloads, when data loads, and whether navigation may complete. Lazy routes reduce initial JavaScript, resolvers obtain truly required data before rendering, and preloading can improve later navigation. Each has a trade-off: too many tiny chunks increase requests, too much resolving delays feedback, and aggressive preloading spends bandwidth on unused screens. I measure realistic navigation paths and give failures visible recovery rather than optimizing only the initial bundle size.

**Real-World Analogy or Example:** An infrequently used audit feature loads lazily while a common workspace feature preloads after startup.

**Implementation Details:** Independent lazy route group:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'audit',
  loadChildren: () => import('./audit.routes').then(m => m.AUDIT_ROUTES)
}];
```

Keep required feature code behind the dynamic import; a separate eager import of it can undermine the intended bundle boundary.

<a id="s6-lazy"></a>
### Lazy Loading

**Simplest Definition:** Lazy loading defers fetching a feature's code until routing needs it or a preloader requests it.

**How to Explain in an Interview:**
> I lazy-load features that are not essential to the first screen so users avoid downloading the entire application up front. Dynamic imports create potential build chunks, with loadComponent for a page and loadChildren for a route group. The first visit may be slower because code still has to download, so common journeys may benefit from preloading. Lazy loading improves delivery, not secrecy; downloaded client code and protected API access must be treated separately.

**Real-World Analogy or Example:** A customer portal does not download the rarely used statement-export interface on its sign-in screen.

**Implementation Details:** Independent lazy feature entry:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'statements',
  loadChildren: () => import('./statements/routes').then(m => m.routes)
}];
```

Use network and bundle inspection in a real app to verify the boundary. Handle chunk-load/navigation failures with visible refresh or retry guidance.

<a id="s6-load-component"></a>
### loadComponent

**Simplest Definition:** `loadComponent` lazily supplies a component for an individual route.

**How to Explain in an Interview:**
> I use loadComponent for a standalone page when I do not need a separate child route file. The loader returns a dynamic import resolving to the component class, and that component declares its own template dependencies. This keeps route files light and page dependencies localized. A component being standalone does not automatically make it lazy; using an eager component reference still includes it eagerly. I avoid excessive page fragmentation when shared chunks would serve the user journey better.

**Real-World Analogy or Example:** Download the password-reset screen only when a reset link is opened.

**Implementation Details:** Independent route:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'reset-password',
  loadComponent: () => import('./reset-password-page')
    .then(module => module.ResetPasswordPage)
}];
```

`ResetPasswordPage` must be a standalone component with its own imports. Do not separately import it eagerly into this route file.

<a id="s6-load-children"></a>
### loadChildren

**Simplest Definition:** `loadChildren` defers loading a child route configuration or a module-based feature.

**How to Explain in an Interview:**
> In a standalone application I use loadChildren to return a Routes array from a feature file. That creates a clear boundary for a collection of related pages without requiring an NgModule. Child paths are relative to the parent, so the feature's landing page commonly has an empty path. I can combine lazy route configuration with lazy components, but I avoid adding indirection without a useful ownership or bundle boundary. The feature still needs matching outlets where appropriate.

**Real-World Analogy or Example:** Billing owns its overview and invoice-detail routes as one feature.

**Implementation Details:** Independent two-file example:

```typescript
// app.routes.ts
import { Routes } from '@angular/router';
export const routes: Routes = [{
  path: 'billing',
  loadChildren: () => import('./billing.routes').then(m => m.BILLING_ROUTES)
}];
```

```typescript
// billing.routes.ts
import { Routes } from '@angular/router';
export const BILLING_ROUTES: Routes = [{
  path: '',
  loadComponent: () => import('./billing-page').then(m => m.BillingPage)
}];
```

Do not repeat `billing` in the child path unless `/billing/billing` is intended.

<a id="s6-resolvers"></a>
### Route Resolvers

**Simplest Definition:** A resolver loads data required by a route before its component activates.

**How to Explain in an Interview:**
> I resolve data when rendering the destination without it would not make sense, such as the entity an edit screen must modify. Angular waits for the resolver, so this avoids a partially initialized page but increases navigation latency. Optional widgets should usually load inside the page instead. I bound network waits and preserve real failures for a visible navigation error handler. Returning an empty object or empty stream on failure can hide the problem or cancel navigation unexpectedly.

**Real-World Analogy or Example:** Load the requested invoice before opening its edit form.

**Implementation Details:** Independent resolver; `InvoiceApi.get(id)` returns `Observable<Invoice>`:

```typescript
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { timeout } from 'rxjs';
import { InvoiceApi, Invoice } from './invoice-api';
export const invoiceResolver: ResolveFn<Invoice> = route => {
  const id = route.paramMap.get('id');
  if (!id) throw new Error('Invoice ID is required');
  return inject(InvoiceApi).get(id).pipe(timeout(8000));
};
// Route: resolve: { invoice: invoiceResolver }
```

At bootstrap, `provideRouter(routes, withNavigationErrorHandler(...))` can redirect failures to a visible error page; import `withNavigationErrorHandler` and `RedirectCommand` from `@angular/router`:

```typescript
// Provider fragment, with inject/Router imported and routes defined:
withNavigationErrorHandler(() =>
  new RedirectCommand(inject(Router).parseUrl('/navigation-error')))
```

Show recovery instructions on that unguarded page; log sanitized diagnostics separately.

<a id="s6-wildcard"></a>
### Wildcard Routes

**Simplest Definition:** A `**` route catches URL paths not matched by earlier routes.

**How to Explain in an Interview:**
> I put a wildcard at the end of the relevant route array because route matching is ordered. It gives users a deliberate not-found experience instead of a blank screen or an unexplained router error. Redirecting every unknown URL to home is simpler but hides broken bookmarks and mistyped links. In server-rendered applications I also consider the HTTP status code, because showing a not-found component on the client does not automatically mean the server returned a 404.

**Real-World Analogy or Example:** An old product bookmark opens a not-found page with search and home links.

**Implementation Details:** Independent route tail:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: '',
    loadComponent: () => import('./home-page').then(m => m.HomePage) },
  { path: '**', title: 'Page not found',
    loadComponent: () => import('./not-found-page').then(m => m.NotFoundPage) }
];
```

A resource API returning 404 inside a valid `/products/:id` route needs its own resource-not-found handling.

<a id="s6-redirect"></a>
### Redirect Routes

**Simplest Definition:** Redirect routes translate a matched URL into another destination.

**How to Explain in an Interview:**
> I use redirects for default destinations and legacy URL aliases. An empty-path redirect usually needs pathMatch full; otherwise the empty prefix matches almost everything and can interfere with other routes. Relative redirects are resolved within the route structure, while absolute redirects begin at the root. I check query preservation and nested behavior rather than assuming a redirect acts like a string replacement. A client redirect is also different from an HTTP redirect used for external search and caching semantics.

**Real-World Analogy or Example:** The old `/preferences` bookmark now opens `/settings`.

**Implementation Details:** Independent redirect entries:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'preferences', redirectTo: '/settings', pathMatch: 'full' },
  { path: 'dashboard',
    loadComponent: () => import('./dashboard').then(m => m.Dashboard) },
  { path: 'settings',
    loadComponent: () => import('./settings').then(m => m.Settings) }
];
```

Ensure targets exist and do not redirect back to the source.

<a id="s6-preload"></a>
### Route Preloading

**Simplest Definition:** Preloading downloads eligible lazy route code in the background before the user navigates to it.

**How to Explain in an Interview:**
> Preloading trades bandwidth and background work for faster later navigation. No preloading minimizes speculative downloads; PreloadAllModules requests eligible lazy routes after startup, including supported standalone lazy component routes. For a large application I may use a selective strategy based on route data and realistic usage rather than preloading everything. I measure on constrained devices and networks. A guard such as CanMatch should not be treated as a security boundary or a universal guarantee against preloading code.

**Real-World Analogy or Example:** Preload the commonly visited orders feature while keeping a huge rarely used admin feature on demand.

**Implementation Details:** Independent application provider fragment:

```typescript
import {
  PreloadAllModules, provideRouter, withPreloading
} from '@angular/router';
import { routes } from './app.routes';
export const routerProvider =
  provideRouter(routes, withPreloading(PreloadAllModules));
```

Add `routerProvider` to bootstrap providers. Code preloading does not prefetch every feature's API data or bypass server access controls.
