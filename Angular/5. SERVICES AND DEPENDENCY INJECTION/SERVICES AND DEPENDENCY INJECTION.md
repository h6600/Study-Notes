Notes are prepared by Harshal Dhake

<a id="s5-root"></a>
# 5. SERVICES AND DEPENDENCY INJECTION

**Topic tree navigation:** Every title links to its notes.

<pre>
<a href="#s5-root">5. SERVICES AND DEPENDENCY INJECTION</a>
│   │
│   ├── <a href="#s5-1">5.1 Angular Services</a>
│   │   ├── <a href="#s5-service">What is a Service?</a>
│   │   ├── <a href="#s5-injectable">@Injectable Decorator</a>
│   │   ├── <a href="#s5-creating">Creating Services</a>
│   │   ├── <a href="#s5-sharing">Sharing Data Between Components</a>
│   │   └── <a href="#s5-architecture">Service-Based Architecture</a>
│   │
│   ├── <a href="#s5-2">5.2 Dependency Injection</a>
│   │   ├── <a href="#s5-di">What is DI?</a>
│   │   ├── <a href="#s5-inject">inject() Function</a>
│   │   ├── <a href="#s5-constructor">Constructor Injection</a>
│   │   ├── <a href="#s5-providers">Providers</a>
│   │   ├── <a href="#s5-tokens">Injection Tokens</a>
│   │   ├── <a href="#s5-hierarchy">Hierarchical Injectors</a>
│   │   ├── <a href="#s5-root-provider">providedIn: 'root'</a>
│   │   └── <a href="#s5-singleton">Singleton Services</a>
│   │
│   └── <a href="#s5-3">5.3 Advanced Services</a>
│       ├── <a href="#s5-communication">Service Communication</a>
│       ├── <a href="#s5-state">State Sharing</a>
│       ├── <a href="#s5-scope">Service Scope</a>
│       ├── <a href="#s5-factory">Factory Providers</a>
│       └── <a href="#s5-testing">Service Testing</a>
│
</pre>

> Independent TypeScript examples, not one application. Component examples are standalone.
> Imports are local to each snippet; relative imports identify example files you would create.
> Member fragments explicitly name their enclosing context. DI calls must run in an injection context.

**Simplest Definition:** Services hold reusable application behavior; dependency injection supplies the collaborators that use or implement that behavior.

**How to Explain in an Interview:**
> I separate presentation from reusable operations, then let Angular supply the services a component needs. The important design decision is not merely creating a service; it is choosing who owns its lifetime and state. A root service suits application-wide configuration, while a component provider can isolate an editor session. DI makes replacements and tests straightforward, but unnecessary service layers or global mutable state can make a small feature harder to understand.

**Real-World Analogy or Example:** A checkout page delegates pricing to a pricing service instead of implementing discounts inside its template.

**Implementation Details:** Independent service and consuming component:

```typescript
import { Component, Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Pricing {
  total(prices: readonly number[]): number {
    return prices.reduce((sum, price) => sum + price, 0);
  }
}

@Component({ standalone: true, selector: 'app-total',
  template: '{{ total }}' })
export class Total {
  readonly total = inject(Pricing).total([10, 20]);
}
```

Use money-in-minor-units or a deliberate decimal strategy in real financial calculations.

```mermaid
flowchart TD
    Environment["Application environment injector"] --> Feature["Route environment injector"]
    Feature --> Element["Component element injector"]
    Consumer["Component asks for token"] --> Element
    Element -->|"not found: search ancestors"| Environment
```

<a id="s5-1"></a>
## 5.1 Angular Services

**Simplest Definition:** An Angular service is usually an injectable class dedicated to behavior or state outside a view.

**How to Explain in an Interview:**
> I use services for cohesive responsibilities such as loading products, managing a basket, or applying pricing rules. Components coordinate user interaction while services expose focused operations. This separation lets multiple screens share behavior and makes business rules testable without rendering a template. I avoid one enormous utility service and also avoid turning every pure function into a service. DI is most useful when a dependency has collaborators, configuration, or a meaningful lifetime.

**Real-World Analogy or Example:** Both a product page and a mini-cart consult the same basket service.

**Implementation Details:** Pure behavior can remain a function; inject only where useful.

```typescript
import { Injectable } from '@angular/core';
export function subtotal(quantity: number, unitPrice: number) {
  return quantity * unitPrice;
}
@Injectable({ providedIn: 'root' })
export class Shipping {
  quote(subtotal: number) { return subtotal >= 50 ? 0 : 5; }
}
```

Keep network contracts, state transitions, and view formatting distinct when they change for different reasons.

<a id="s5-service"></a>
### What is a Service?

**Simplest Definition:** A service is an object that provides a focused capability to other objects.

**How to Explain in an Interview:**
> A service is not a special visual building block; it has no template. It normally encapsulates a reusable capability such as storage access or order calculations. Angular can construct and share it through DI, so consumers depend on its public API rather than managing its construction. I choose a service when substitution or shared lifetime matters. A simple stateless transformation can stay a function, which avoids adding an unnecessary dependency.

**Real-World Analogy or Example:** A tax calculator is used by checkout, invoices, and refund previews.

**Implementation Details:** Independent stateless service:

```typescript
import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class TaxCalculator {
  calculate(net: number, rate: number): number {
    if (net < 0 || rate < 0) throw new RangeError('Negative tax input');
    return net * rate;
  }
}
```

Validation failures are explicit; callers decide how to display them. Define rounding and jurisdiction rules separately.

<a id="s5-injectable"></a>
### @Injectable Decorator

**Simplest Definition:** `@Injectable` supplies Angular compilation metadata for constructing a class and can declare its provider scope.

**How to Explain in an Interview:**
> I decorate DI-managed services with Injectable so Angular can generate the factory that resolves their dependencies. Providing the class is a separate concern: providedIn root registers it with the application's root environment injector, while Injectable without providedIn requires a provider elsewhere. The decorator does not force a universal singleton. Scope and provider overrides still determine which instance a consumer receives, so I check registration as well as the class declaration.

**Real-World Analogy or Example:** A report service declares how its HTTP dependency is obtained, but a feature decides where the service lives.

**Implementation Details:** Independent scoped service:

```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
@Injectable()
export class ReportApi {
  private readonly http = inject(HttpClient);
  load() { return this.http.get<unknown>('/api/report'); }
}
// Register ReportApi in route/component providers; register provideHttpClient()
// in application providers. A consumer must handle request errors.
```

The generic type is not runtime response validation.

<a id="s5-creating"></a>
### Creating Services

**Simplest Definition:** Create a service class with a small API and register it in the appropriate injector.

**How to Explain in an Interview:**
> I normally generate a service with the CLI, then replace the starter with a focused interface and explicit dependencies. I choose a scope based on ownership rather than accepting global state automatically. A generated service is only a starting point: I still define error behavior, input validation, and tests for the actual rules. CLI naming conventions can differ by workspace configuration, so I inspect the generated filenames instead of relying on a particular suffix.

**Real-World Analogy or Example:** Generate a feature-specific exchange-rate service rather than putting currency logic into a header component.

**Implementation Details:** Independent CLI command:

```bash
ng generate service billing/exchange-rate
```

Independent class body to place in the generated file:

```typescript
import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class ExchangeRate {
  convert(amount: number, rate: number) {
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new RangeError('Rate must be positive and finite');
    }
    return amount * rate;
  }
}
```

<a id="s5-sharing"></a>
### Sharing Data Between Components

**Simplest Definition:** Components can observe one service instance to share state without passing data through every ancestor.

**How to Explain in an Interview:**
> For nearby parent-child communication I first consider inputs and outputs. A shared service helps when unrelated components need the same state, such as a cart badge and checkout page. I expose read-only state and named update methods so consumers cannot bypass invariants. All consumers must resolve the same provider instance; adding the service to each component's providers would isolate them. The trade-off is hidden coupling unless ownership and update flows stay explicit.

**Real-World Analogy or Example:** Adding an item on a detail screen updates the navigation cart count.

**Implementation Details:** Independent signal-based shared state:

```typescript
import { Injectable, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class CartCount {
  private readonly countState = signal(0);
  readonly count = this.countState.asReadonly();
  add() { this.countState.update(count => count + 1); }
}
// In either component: readonly cart = inject(CartCount);
// Template: {{ cart.count() }}; button action: cart.add()
```

Read-only signals do not deep-freeze objects stored inside them.

<a id="s5-architecture"></a>
### Service-Based Architecture

**Simplest Definition:** Service-based architecture assigns data access, domain rules, and orchestration to cohesive collaborators.

**How to Explain in an Interview:**
> I organize services around reasons to change. An API client understands HTTP contracts, domain functions understand business rules, and a feature facade may coordinate those operations for a screen. That keeps templates from depending on transport details and allows tests to replace external boundaries. I do not insist on three layers for every CRUD page, because pass-through abstractions add navigation and maintenance costs. I introduce a boundary when it hides real complexity or enables substitution.

**Real-World Analogy or Example:** Order submission coordinates cart validation and an order API without making the checkout component know endpoint details.

**Implementation Details:** Independent boundary using an abstract runtime token:

```typescript
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
export abstract class OrderPort {
  abstract submit(ids: readonly string[]): Observable<{ id: string }>;
}
@Injectable()
export class Checkout {
  private readonly orders = inject(OrderPort);
  submit(ids: readonly string[]) {
    if (!ids.length) throw new Error('Cart is empty');
    return this.orders.submit(ids);
  }
}
// Register OrderPort with a concrete useClass provider and Checkout itself.
```

Return failures to the caller; do not convert an unsuccessful order into a fake success.

<a id="s5-2"></a>
## 5.2 Dependency Injection

**Simplest Definition:** Dependency injection resolves a token to a configured value or object rather than constructing dependencies inside consumers.

**How to Explain in an Interview:**
> DI separates using a dependency from deciding how it is created. A provider maps a runtime token to an implementation, factory, or value, and an injector resolves that mapping within a hierarchy. This is useful for environment configuration and tests as well as services. The cost is indirection: to understand an instance, I need to know the active injector and any overrides. I prefer explicit tokens and narrow dependencies over service-locator-style access everywhere.

**Real-World Analogy or Example:** A production notifier sends emails while a test notifier records messages.

**Implementation Details:** Independent value token:

```typescript
import { InjectionToken } from '@angular/core';
export const API_URL = new InjectionToken<string>('API_URL');
export const apiProvider = { provide: API_URL, useValue: '/api' };
// Add apiProvider to application providers; consumers call inject(API_URL).
```

TypeScript interfaces disappear at runtime and cannot themselves serve as DI tokens.

<a id="s5-di"></a>
### What is DI?

**Simplest Definition:** DI supplies an object's collaborators from outside that object.

**How to Explain in an Interview:**
> Without DI, a component might construct its own API client, tying the component to that client's configuration and dependencies. With DI, it declares what it needs and Angular supplies a configured instance. I can replace that dependency in a test without changing production code. DI does not automatically make a design loosely coupled, though: a component depending on a large, unstable service API is still tightly coupled to that contract.

**Real-World Analogy or Example:** A mechanic receives the appropriate tool rather than manufacturing a new tool for every job.

**Implementation Details:** Independent class and configurable provider:

```typescript
import { Injectable, InjectionToken, inject } from '@angular/core';
export const NOW = new InjectionToken<() => number>('NOW');
@Injectable()
export class Timestamp {
  private readonly now = inject(NOW);
  create() { return this.now(); }
}
export const clockProvider = { provide: NOW, useValue: () => Date.now() };
// Register Timestamp and clockProvider. Tests can supply () => 123 instead.
```

Inject time, randomness, or browser boundaries when deterministic tests justify the extra seam.

<a id="s5-inject"></a>
### inject() Function

**Simplest Definition:** `inject()` obtains a dependency from the currently active Angular injection context.

**How to Explain in an Interview:**
> I use inject in field initializers, provider factories, and functional router or HTTP APIs. It gives inferred token types and works naturally with standalone Angular. Its main constraint is context: an ordinary event handler or a callback running later is not automatically an injection context. I capture dependencies during construction and use those references later. Constructor injection remains valid, so I choose one style consistently rather than treating inject as a universal replacement.

**Real-World Analogy or Example:** A component captures a logger when constructed and uses it when the user clicks Save.

**Implementation Details:** Independent component:

```typescript
import { Component, Injectable, inject } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class Audit { record(message: string) { console.info(message); } }
@Component({ standalone: true, selector: 'app-save',
  template: '<button (click)="save()">Save</button>' })
export class Save {
  private readonly audit = inject(Audit);
  save() { this.audit.record('Save requested'); }
}
```

Do not call `inject(Audit)` inside `save()`.

<a id="s5-constructor"></a>
### Constructor Injection

**Simplest Definition:** Constructor injection declares required collaborators as constructor parameters for Angular to resolve.

**How to Explain in an Interview:**
> Constructor injection makes an object's requirements visible in its signature. It is well established in Angular and convenient for plain unit tests that directly construct a class with fakes. Runtime tokens are still needed for interfaces or primitive configuration, using Inject when necessary. Large constructors can reveal too many responsibilities rather than a limitation of DI. Compared with inject-based fields, the trade-off is more explicit construction versus convenient type inference and functional API support.

**Real-World Analogy or Example:** A receipt formatter cannot be constructed without knowing its locale.

**Implementation Details:** Independent service:

```typescript
import { Inject, Injectable, InjectionToken } from '@angular/core';
export const LOCALE = new InjectionToken<string>('Receipt locale');
@Injectable()
export class ReceiptFormatter {
  constructor(@Inject(LOCALE) private readonly locale: string) {}
  format(amount: number) {
    return new Intl.NumberFormat(this.locale).format(amount);
  }
}
// Providers: [ReceiptFormatter, { provide: LOCALE, useValue: 'en-IN' }]
```

This formats numbers, not currency, unless a currency code and style are specified.

<a id="s5-providers"></a>
### Providers

**Simplest Definition:** Providers are recipes mapping DI tokens to classes, aliases, values, or factories.

**How to Explain in an Interview:**
> A provider tells an injector how to satisfy a token. I use useClass for an implementation, useValue for immutable configuration, useFactory for computed construction, and useExisting when two tokens should refer to the same instance. That last distinction matters: useClass can create another instance rather than aliasing an existing one. I register providers at the narrowest appropriate boundary and avoid repeating stateful services in child scopes unless isolation is intentional.

**Real-World Analogy or Example:** An audit interface and a concrete audit service should reference the same event buffer.

**Implementation Details:** Independent alias example:

```typescript
import { Injectable, InjectionToken } from '@angular/core';
export interface Logger { log(message: string): void; }
export const LOGGER = new InjectionToken<Logger>('LOGGER');
@Injectable()
export class ConsoleLogger implements Logger {
  log(message: string) { console.info(message); }
}
export const loggingProviders = [
  ConsoleLogger,
  { provide: LOGGER, useExisting: ConsoleLogger }
];
```

Spread `loggingProviders` into the intended providers array; alias and concrete token then resolve identically.

<a id="s5-tokens"></a>
### Injection Tokens

**Simplest Definition:** An `InjectionToken<T>` is a runtime identity for a dependency that may not have a class token.

**How to Explain in an Interview:**
> I use an InjectionToken for configuration, interfaces, and function dependencies because TypeScript types do not exist at runtime. The generic parameter helps consumers get the expected type, while the token object itself supplies identity. Two tokens with the same description are still different tokens. I export and reuse one token definition, keep its contract narrow, and validate external configuration separately because a TypeScript annotation cannot verify environment data at runtime.

**Real-World Analogy or Example:** Two labels both reading “API URL” do not make two different keys open the same lock.

**Implementation Details:** Independent token with default factory:

```typescript
import { InjectionToken } from '@angular/core';
export interface ApiConfig { readonly baseUrl: string; }
export const API_CONFIG = new InjectionToken<ApiConfig>('API_CONFIG', {
  providedIn: 'root',
  factory: () => ({ baseUrl: '/api' })
});
```

Override with `{ provide: API_CONFIG, useValue: { baseUrl: '/gateway' } }`. Avoid secrets in browser-delivered configuration.

<a id="s5-hierarchy"></a>
### Hierarchical Injectors

**Simplest Definition:** Angular resolves dependencies through nested injector scopes, allowing local providers to override ancestors.

**How to Explain in an Interview:**
> Angular has environment injectors for application and route boundaries and element injectors associated with component elements. Resolution starts from the requesting context and searches eligible ancestors, so a nearby provider can shadow a root one. I use this to isolate editor state or provide feature-specific behavior. It also explains surprising duplicate instances. The hierarchy is not just the filesystem or route URL: provider placement and visibility options determine the actual resolution path.

**Real-World Analogy or Example:** Each open document editor has its own draft service, while all editors share the same authentication service.

**Implementation Details:** Independent local scope:

```typescript
import { Component, Injectable, inject, signal } from '@angular/core';
@Injectable()
export class Draft { readonly text = signal(''); }
@Component({ standalone: true, selector: 'app-editor',
  providers: [Draft], template: '{{ draft.text() }}' })
export class Editor { readonly draft = inject(Draft); }
```

Each `Editor` instance creates its own `Draft`; descendants can resolve it unless a nearer provider overrides it.

<a id="s5-root-provider"></a>
### providedIn: 'root'

**Simplest Definition:** `providedIn: 'root'` registers an injectable with the application's root environment injector.

**How to Explain in an Interview:**
> ProvidedIn root is my usual choice for stateless APIs and genuinely application-wide state. Angular can remove unused injectable code during optimization when nothing retains it, and consumers typically share one root instance. It does not mean one instance across every application, browser tab, or server request. A child provider can shadow it. For user-specific server-rendered state, I also check request isolation rather than assuming root means a safe process-wide cache.

**Real-World Analogy or Example:** The active theme is shared across the shell and settings page within one application.

**Implementation Details:** Independent root service:

```typescript
import { Injectable, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class Theme {
  readonly mode = signal<'light' | 'dark'>('light');
  toggle() {
    this.mode.update(value => value === 'light' ? 'dark' : 'light');
  }
}
```

Persisting preferences requires a separate storage policy; avoid directly accessing browser globals during SSR construction.

<a id="s5-singleton"></a>
### Singleton Services

**Simplest Definition:** A singleton service is one shared instance within a particular injector's ownership scope.

**How to Explain in an Interview:**
> When someone says Angular services are singletons, I qualify that statement with their provider scope. A root-provided service is shared by consumers that resolve that root provider, but local providers create separate instances. That is useful for isolated features and dangerous when accidental, such as a cart badge showing a different cart from checkout. I avoid manual static singleton patterns because they bypass injector lifetimes, complicate tests, and can leak state between server requests.

**Real-World Analogy or Example:** One shopping basket per app session is appropriate; one static basket for every server user is not.

**Implementation Details:** Independent illustration:

```typescript
import { Injectable, inject } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class SessionState {}
@Injectable({ providedIn: 'root' })
export class IdentityCheck {
  readonly sameInstance = inject(SessionState) === inject(SessionState);
}
```

The comparison is true in this context. Adding `SessionState` to a child component's providers changes what that subtree receives.

<a id="s5-3"></a>
## 5.3 Advanced Services

**Simplest Definition:** Advanced service design manages communication, shared state, lifetime, custom construction, and test boundaries deliberately.

**How to Explain in an Interview:**
> Once services hold state or coordinate asynchronous work, I make their contracts more explicit. I distinguish current state from transient events, define who may update it, and choose a scope matching the feature lifetime. Factories help with configurable implementations, while tests replace boundaries rather than internal details. The trade-off is balancing a convenient facade against an oversized global coordinator. I introduce only the machinery needed to make ownership, failure, and cleanup predictable.

**Real-World Analogy or Example:** A multi-step booking flow owns a temporary draft while using a shared API client.

**Implementation Details:** Independent route-scoped state, with a hypothetical feature component:

```typescript
import { Injectable, signal } from '@angular/core';
import { Routes } from '@angular/router';
@Injectable()
export class BookingDraft { readonly passenger = signal(''); }
export const routes: Routes = [{
  path: 'booking',
  providers: [BookingDraft],
  loadComponent: () => import('./booking-page').then(m => m.BookingPage)
}];
```

Route reuse can preserve scopes longer than expected; explicitly reset sensitive drafts when the workflow ends.

<a id="s5-communication"></a>
### Service Communication

**Simplest Definition:** Services communicate through injected APIs and, where appropriate, observable event streams.

**How to Explain in an Interview:**
> I prefer a direct method call when one service needs a result from another. An event stream is useful for decoupled notifications such as an order being submitted, but it should not disguise a required request-response dependency. I keep writable Subjects private and expose Observables. Consumers must manage their subscriptions, and events can be missed if nobody is listening. For current values that late subscribers need, a state signal or BehaviorSubject is a better contract.

**Real-World Analogy or Example:** A toast component reacts to notifications without owning the notification producer.

**Implementation Details:** Independent event service:

```typescript
import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
@Injectable({ providedIn: 'root' })
export class Notifications {
  private readonly messages = new Subject<string>();
  readonly messages$ = this.messages.asObservable();
  announce(message: string) { this.messages.next(message); }
}
```

Use `AsyncPipe` or `takeUntilDestroyed` in consuming components. A transient event channel is not a durable audit log.

<a id="s5-state"></a>
### State Sharing

**Simplest Definition:** Shared state gives multiple consumers one authoritative value and controlled ways to update it.

**How to Explain in an Interview:**
> I model shared state as data plus intentional transitions, not as a bag of public mutable fields. Signals work well for synchronous Angular state, while Observables suit asynchronous streams and operator composition. Derived values should be computed rather than independently updated, otherwise they drift. A small service is enough for many features; a larger state library can help when effects, entity coordination, history, or team conventions justify its additional concepts and boilerplate.

**Real-World Analogy or Example:** A selection count is derived from selected IDs so it cannot disagree with them.

**Implementation Details:** Independent immutable update:

```typescript
import { Injectable, computed, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class Selection {
  private readonly idsState = signal<readonly string[]>([]);
  readonly ids = this.idsState.asReadonly();
  readonly count = computed(() => this.ids().length);
  select(id: string) {
    this.idsState.update(ids => ids.includes(id) ? ids : [...ids, id]);
  }
}
```

Do not mutate the existing array in place; update through the service API.

<a id="s5-scope"></a>
### Service Scope

**Simplest Definition:** Service scope determines which consumers share an instance and which injector owns its lifetime.

**How to Explain in an Interview:**
> I choose scope from the state owner. Application-wide authentication belongs near the root, a routed workflow can have a route provider, and each editor instance can own a component provider. Narrow scopes prevent unrelated screens from sharing drafts accidentally. Broad scopes avoid unnecessary duplication for shared resources. Route caching or reuse can extend lifetimes, so I never assume leaving a URL always destroys a service. External subscriptions still require teardown when their owner is destroyed.

**Real-World Analogy or Example:** Two comparison panels each maintain independent filters.

**Implementation Details:** Independent component-owned polling service:

```typescript
import { Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
@Injectable()
export class PanelTimer {
  private readonly ticks = interval(1000).pipe(takeUntilDestroyed());
  constructor() {
    this.ticks.subscribe(value => console.info('Panel tick', value));
  }
}
// Component metadata: providers: [PanelTimer]
// Component field: private readonly timer = inject(PanelTimer);
```

The service must actually be injected to instantiate it; its destruction ends the interval subscription.

<a id="s5-factory"></a>
### Factory Providers

**Simplest Definition:** A factory provider creates a dependency using a function that can consume other injected dependencies.

**How to Explain in an Interview:**
> I use a factory when a dependency needs runtime configuration or a third-party object cannot be constructed directly by Angular. The factory runs when its provider is resolved and its result is reused within that provider's scope. It should not be treated as a reactive computation that reruns whenever a setting changes. I keep factories synchronous for normal DI, and model asynchronous initialization separately. Explicit tokens also make the construction easy to replace in tests.

**Real-World Analogy or Example:** Construct an internationalized number formatter once using the configured locale.

**Implementation Details:** Independent factory provider:

```typescript
import { InjectionToken, LOCALE_ID, inject } from '@angular/core';
export const NUMBER_FORMAT = new InjectionToken<Intl.NumberFormat>('NUMBER_FORMAT');
export const numberFormatProvider = {
  provide: NUMBER_FORMAT,
  useFactory: () => new Intl.NumberFormat(inject(LOCALE_ID))
};
```

Register in application providers. Changing a locale signal later does not reconstruct this formatter automatically.

<a id="s5-testing"></a>
### Service Testing

**Simplest Definition:** Service tests verify public behavior with controlled dependencies rather than real external systems.

**How to Explain in an Interview:**
> I test pure rules directly and use TestBed when I need Angular DI behavior. External boundaries such as time or HTTP are replaced with deterministic fakes. I assert observable behavior, including failure paths, rather than private implementation details. Provider overrides must happen before resolving the subject. DI-based tests are slightly heavier than direct construction but validate token wiring; both styles are valuable depending on whether the service's behavior actually depends on Angular.

**Real-World Analogy or Example:** Verify that an expiring session becomes invalid at a fixed clock time without waiting in real time.

**Implementation Details:** Independent Jasmine-style spec; assumes an existing Angular test runner:

```typescript
import { Injectable, InjectionToken, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
const NOW = new InjectionToken<() => number>('NOW');
@Injectable()
class Expiry {
  private readonly now = inject(NOW);
  valid(until: number) { return this.now() < until; }
}
describe('Expiry', () => {
  it('rejects the exact expiry boundary', () => {
    TestBed.configureTestingModule({
      providers: [Expiry, { provide: NOW, useValue: () => 100 }]
    });
    const expiry = TestBed.inject(Expiry);
    expect(expiry.valid(101)).toBeTrue();
    expect(expiry.valid(100)).toBeFalse();
  });
});
```

No dependencies or application are needed to read these notes; run the spec only in a configured Angular workspace.
