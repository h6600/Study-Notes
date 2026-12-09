Notes are prepared by Harshal Dhake

<a id="16-testing-and-debugging"></a>
# 16. TESTING AND DEBUGGING

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#16-testing-and-debugging">16. TESTING AND DEBUGGING</a>
│   │
│   ├── <a href="#161-unit-testing">16.1 Unit Testing</a>
│   │   ├── <a href="#16-testbed">TestBed</a>
│   │   ├── <a href="#16-components">Component Testing</a>
│   │   ├── <a href="#16-services">Service Testing</a>
│   │   ├── <a href="#16-pipes">Pipe Testing</a>
│   │   ├── <a href="#16-directives">Directive Testing</a>
│   │   ├── <a href="#16-mocking">Mocking Dependencies</a>
│   │   └── <a href="#16-runner">Test Runner Configuration</a>
│   │
│   ├── <a href="#162-http-routing">16.2 HTTP and Routing Tests</a>
│   │   ├── <a href="#16-http-controller">HttpTestingController</a>
│   │   ├── <a href="#16-http-provider">provideHttpClientTesting()</a>
│   │   ├── <a href="#16-router-harness">RouterTestingHarness</a>
│   │   └── <a href="#16-guards">Route Guard Testing</a>
│   │
│   ├── <a href="#163-e2e">16.3 End-to-End Testing</a>
│   │   ├── <a href="#16-playwright">Playwright</a>
│   │   ├── <a href="#16-cypress">Cypress</a>
│   │   ├── <a href="#16-interactions">User Interaction Testing</a>
│   │   └── <a href="#16-auth">Authentication Flow Testing</a>
│   │
│   └── <a href="#164-debugging">16.4 Debugging</a>
│       ├── <a href="#16-browser-tools">Browser Developer Tools</a>
│       ├── <a href="#16-angular-tools">Angular DevTools</a>
│       ├── <a href="#16-breakpoints">Breakpoints</a>
│       ├── <a href="#16-network">Network Tab</a>
│       ├── <a href="#16-console">Console Errors</a>
│       └── <a href="#16-source-maps">Source Maps</a>
│
</pre>

> **Runner and snippet contract:** Unit examples use **Jasmine syntax with Karma in a browser**, an explicitly chosen existing setup, not a claim about the default runner of any Angular version. Standalone Angular components belong in TestBed `imports`, not `declarations`. The existing test target must initialize Angular's testing environment; Zone-based examples require `zone.js` and `zone.js/testing`. Playwright and Cypress examples are separate E2E suites with their own already-installed tools and a running test application. Examples are independent unless a dependency is named. No app, dependency installation, or browser session is created here.

**Simplest Definition:** Testing checks expected behavior automatically; debugging explains why actual behavior differs from expectations.

**How to Explain in an Interview:**
> I choose a test boundary based on the risk rather than trying to prove everything through the browser. Pure functions and services get fast focused tests, components get interaction and rendering checks, and a smaller E2E suite covers critical user journeys. When something fails, I reproduce it and inspect the first meaningful error, request, or state transition. Tests document the expected contract, while debugging identifies the cause. I avoid tests tightly coupled to private fields because they make harmless refactoring unnecessarily expensive.

**Real-World Analogy or Example:** A checkout suite tests tax calculation separately, verifies the pay button's state in a component, and completes one sandbox purchase end to end.

**Implementation Details:** Independent Jasmine pure-function example. It tests a rounding boundary rather than a private implementation detail.

```typescript
function taxCents(subtotalCents: number, rate: number): number {
  return Math.round(subtotalCents * rate);
}
describe('taxCents', () => {
  it('rounds fractional cents once', () => {
    expect(taxCents(101, 0.075)).toBe(8);
  });
});
```

| Tool | Responsibility | Important distinction |
|---|---|---|
| Jasmine | Specs, assertions, spies | Not the browser launcher |
| Karma | Runs configured unit specs in browsers | Not the assertion library |
| Vitest | Alternative test runner, assertions and mocking | Uses `vi`, not Jasmine spy APIs; Angular integration is version/config dependent |
| Playwright Test | Browser automation plus runner | Separate from Angular TestBed |
| Cypress | Browser E2E and separately configured component testing | Command queue differs from Playwright's async API |
| Selenium WebDriver | Browser automation protocol/client ecosystem | Usually paired with a separate runner and assertion library |

<a id="161-unit-testing"></a>
## 16.1 Unit Testing

**Simplest Definition:** A unit test checks a small behavior in isolation from slow or uncontrolled external systems.

**How to Explain in an Interview:**
> I keep unit tests narrow enough that a failure points to a useful cause. A calculation can be tested without Angular at all, while a component that relies on dependency injection benefits from TestBed. I control nondeterministic dependencies such as clocks and HTTP rather than calling real services. The important assertion is an observable contract, like a validation message or returned amount, not the exact sequence of internal helper calls. Focused edge cases usually provide more confidence than large numbers of trivial construction tests.

**Real-World Analogy or Example:** Verify that an empty normalized name is rejected without opening a browser or sending a registration request.

**Implementation Details:** Independent Jasmine spec; functions could be imported from the real domain module.

```typescript
function validName(value: string): boolean {
  return value.trim().length >= 2;
}
describe('name validation', () => {
  it('rejects whitespace and accepts a meaningful name', () => {
    expect(validName('   ')).toBeFalse();
    expect(validName(' Ada ')).toBeTrue();
  });
});
```

<a id="16-testbed"></a>
### TestBed

**Simplest Definition:** TestBed creates an Angular testing environment with configurable components, providers, and dependency injection.

**How to Explain in an Interview:**
> I use TestBed when the behavior depends on Angular's injector, template compilation, or lifecycle. I configure only the imports and providers needed for that test, then create the component or inject the service under test. For a standalone component, I add the component to imports instead of declarations. Provider overrides must happen before the relevant instance is created. I avoid importing the entire production application because that makes isolated tests slower and can introduce real services or unrelated initialization.

**Real-World Analogy or Example:** Supply a deterministic API base URL to a service without bootstrapping routing, authentication, and the whole application shell.

**Implementation Details:** Independent Jasmine spec using an injection token.

```typescript
import { InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';

const API_URL = new InjectionToken<string>('API_URL');
describe('test injector', () => {
  it('provides an isolated configuration', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: API_URL, useValue: '/test-api' }]
    });
    expect(TestBed.inject(API_URL)).toBe('/test-api');
  });
});
```

<a id="16-components"></a>
### Component Testing

**Simplest Definition:** Component tests verify a component's rendered output and reactions to inputs and user events.

**How to Explain in an Interview:**
> I test a component through its public interface: set inputs, trigger DOM events, and inspect what the user sees or what the component emits. TestBed gives me a fixture, but I still need to account for change detection and asynchronous work. Using setInput is preferable to bypassing Angular's input handling, particularly with signal inputs and OnPush components. I avoid testing only the class when the risk is in template bindings, disabled controls, accessibility labels, or event wiring.

**Real-World Analogy or Example:** A counter should visibly change after a click, not merely update a field that the template accidentally never reads.

**Implementation Details:** Independent standalone component and Jasmine spec. Explicit `detectChanges` keeps this example deterministic without relying on runner-specific auto-detection.

```typescript
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

@Component({
  standalone: true,
  template: `<button (click)="count.update(increment)">Count {{ count() }}</button>`
})
class Counter {
  readonly count = signal(0);
  readonly increment = (value: number) => value + 1;
}
it('renders a click result', () => {
  TestBed.configureTestingModule({ imports: [Counter] });
  const fixture = TestBed.createComponent(Counter);
  fixture.detectChanges();
  const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  button.click();
  fixture.detectChanges();
  expect(button.textContent).toContain('Count 1');
});
```

<a id="16-services"></a>
### Service Testing

**Simplest Definition:** Service tests check reusable business or coordination logic without requiring a rendered component.

**How to Explain in an Interview:**
> I distinguish a pure service from one that depends on Angular injection. A class with ordinary constructor arguments can often be instantiated directly with small test doubles; a service using inject should be created through TestBed or another valid injection context. I assert its public results and externally meaningful effects, including failures. I do not make real HTTP calls in a unit test, and I avoid mocking every internal helper because that proves the mocks agree rather than proving the business rule works.

**Real-World Analogy or Example:** A discount rule should apply only after the qualifying subtotal, regardless of which screen calls it.

**Implementation Details:** Independent service and Jasmine spec; no TestBed is needed because this service has no injected dependencies.

```typescript
export class DiscountService {
  discountedCents(subtotal: number): number {
    if (!Number.isInteger(subtotal) || subtotal < 0) {
      throw new Error('Expected nonnegative integer cents');
    }
    return subtotal >= 10000 ? Math.round(subtotal * 0.9) : subtotal;
  }
}
it('applies the threshold inclusively', () => {
  const service = new DiscountService();
  expect(service.discountedCents(9999)).toBe(9999);
  expect(service.discountedCents(10000)).toBe(9000);
  expect(() => service.discountedCents(-1)).toThrow();
});
```

<a id="16-pipes"></a>
### Pipe Testing

**Simplest Definition:** Pipe tests verify that a transformation produces the right display value for its supported inputs.

**How to Explain in an Interview:**
> For a pure formatting pipe, I normally instantiate the pipe directly and test transform with representative and boundary inputs. This is faster and clearer than creating a host component just to call a function. If the risk involves template integration, locale providers, or dependency injection, I add a focused host or TestBed test. I define behavior for null or empty values deliberately, rather than allowing an accidental exception or a misleading label to become part of the user interface.

**Real-World Analogy or Example:** A missing customer name should display “Unknown,” while extra spaces around a valid name should not appear in the UI.

**Implementation Details:** Independent pipe and Jasmine spec. The pure transformation has no injection dependencies.

```typescript
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'displayName', standalone: true })
class DisplayNamePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value?.trim() || 'Unknown';
  }
}
it('normalizes missing and padded names', () => {
  const pipe = new DisplayNamePipe();
  expect(pipe.transform(null)).toBe('Unknown');
  expect(pipe.transform('  Ada  ')).toBe('Ada');
});
```

<a id="16-directives"></a>
### Directive Testing

**Simplest Definition:** Directive tests verify how a directive changes its host element's behavior, attributes, or presentation.

**How to Explain in an Interview:**
> A directive's contract often exists on its host element, so I test it through a tiny standalone host component. I bind an input, run change detection, and inspect the affected attribute or behavior rather than only reading the directive instance. If it registers listeners, I test the relevant event and cleanup behavior too. This catches mistakes in selectors, host bindings, and input updates that a direct class test might miss, while keeping unrelated application components out of the fixture.

**Real-World Analogy or Example:** A reusable busy directive must announce loading through `aria-busy`, including when the state changes back to idle.

**Implementation Details:** Independent directive, host, and Jasmine spec; inspect an attribute, not a browser-dependent computed style.

```typescript
import { Component, Directive, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';

@Directive({
  selector: '[appBusy]', standalone: true,
  host: { '[attr.aria-busy]': 'appBusy()' }
})
class BusyDirective { readonly appBusy = input(false); }

@Component({
  standalone: true, imports: [BusyDirective],
  template: `<section [appBusy]="busy">Results</section>`
})
class Host { busy = true; }

it('updates its host attribute', () => {
  TestBed.configureTestingModule({ imports: [Host] });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const element: HTMLElement = fixture.nativeElement.querySelector('section');
  expect(element.getAttribute('aria-busy')).toBe('true');
  fixture.componentInstance.busy = false;
  fixture.detectChanges();
  expect(element.getAttribute('aria-busy')).toBe('false');
});
```

<a id="16-mocking"></a>
### Mocking Dependencies

**Simplest Definition:** Mocking replaces an external collaborator with a controlled test double so the behavior under test is deterministic.

**How to Explain in an Interview:**
> I mock at boundaries such as HTTP, storage, clocks, or a complex collaborator, not every function the code calls. A stub supplies predetermined data, while a spy can also record interactions; the distinction helps me decide what to assert. My fake should preserve the real API's shape, especially whether it returns an observable or promise. I include failure behavior when it matters and avoid making assertions about private sequencing unless that sequence is actually part of the public contract.

**Real-World Analogy or Example:** A product screen can render an empty state without waiting for a real inventory server to become empty.

**Implementation Details:** Independent Jasmine/TestBed provider example. In a component test, inject this token into the actual consumer before asserting rendered behavior.

```typescript
import { InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

interface ProductsApi { list(): Observable<{ id: number }[]>; }
const PRODUCTS_API = new InjectionToken<ProductsApi>('PRODUCTS_API');
it('uses a deterministic collaborator', () => {
  const fake = jasmine.createSpyObj<ProductsApi>('ProductsApi', ['list']);
  fake.list.and.returnValue(of([]));
  TestBed.configureTestingModule({
    providers: [{ provide: PRODUCTS_API, useValue: fake }]
  });
  TestBed.inject(PRODUCTS_API).list().subscribe(rows => expect(rows).toEqual([]));
});
```

<a id="16-runner"></a>
### Test Runner Configuration

**Simplest Definition:** Runner configuration defines how tests are discovered, compiled, executed, and reported locally and in CI.

**How to Explain in an Interview:**
> I check the project's test builder and dependencies before choosing commands or spy APIs. Jasmine provides assertions and spies in a Karma setup, while Karma launches browsers. Vitest is a different runner with different mocking APIs and Angular integration that must match the installed toolchain. Cypress and Playwright E2E suites are not interchangeable with either unit configuration, and Selenium needs a test framework around its browser driver. I pin a compatible toolchain and use nonwatching, deterministic CI execution with an explicit browser or environment.

**Real-World Analogy or Example:** A passing browser-based unit suite may fail in a DOM emulator if it depends on layout APIs the emulator does not implement.

**Implementation Details:** Independent `angular.json` test-target fragment for an **existing compatible Karma toolchain**, not a migration instruction. Existing spec TypeScript configuration must include Jasmine types and specs; the CLI builder supplies test-environment setup.

```json
{
  "test": {
    "builder": "@angular-devkit/build-angular:karma",
    "options": {
      "tsConfig": "tsconfig.spec.json",
      "polyfills": ["zone.js", "zone.js/testing"]
    }
  }
}
```

```shell
ng test --watch=false --browsers=ChromeHeadless
```

Chrome and the configured Karma launcher must already be available. Do not copy these flags into a Vitest target or replace `jasmine.createSpyObj` with `vi.fn` without adapting the suite.

<a id="162-http-routing"></a>
## 16.2 HTTP and Routing Tests

**Simplest Definition:** HTTP and routing tests check how Angular communicates with APIs and transitions between application URLs.

**How to Explain in an Interview:**
> I test these integration points without depending on a live server or a manually opened browser. The HTTP testing backend lets me assert the outgoing method, URL, and body and then supply a controlled response. The router harness exercises real route matching and activation inside TestBed. Together they catch configuration errors that pure class tests miss. They still do not prove the deployed server accepts the API contract or serves deep links correctly, so I reserve a few deployed-environment checks for those risks.

**Real-World Analogy or Example:** An order detail test can verify both navigation to `/orders/7` and the resulting GET without contacting production.

**Implementation Details:** Independent provider setup fragment; imports come from `@angular/router`, `@angular/common/http`, and `@angular/common/http/testing`. Supply real test routes in place of `[]` for navigation tests.

```typescript
TestBed.configureTestingModule({
  providers: [
    provideRouter([]),
    provideHttpClient(),
    provideHttpClientTesting()
  ]
});
```

The testing provider follows the regular HTTP provider because it replaces the backend.

<a id="16-http-controller"></a>
### HttpTestingController

**Simplest Definition:** HttpTestingController captures requests sent through Angular's test backend and lets tests inspect and complete them.

**How to Explain in an Interview:**
> I subscribe to the operation first because HttpClient observables are normally cold, then use expectOne to match the request and verify its contract. I flush success data or a controlled HTTP error and assert the resulting service behavior. I call verify after each test so unexpected requests do not silently pass. The controller simulates the transport boundary; it does not validate the real backend's implementation, and overbroad URL matching can hide mistakes in query parameters or request bodies.

**Real-World Analogy or Example:** Confirm that saving an order sends POST with the intended payload and handles a server validation rejection.

**Implementation Details:** Independent Jasmine spec; imports shown. Error assertion is intentionally subscribed before the flush.

```typescript
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController, provideHttpClientTesting
} from '@angular/common/http/testing';

describe('order request', () => {
  beforeEach(() => TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()]
  }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('exposes an HTTP validation failure', () => {
    TestBed.inject(HttpClient).post('/api/orders', { quantity: 0 }).subscribe({
      next: () => fail('Expected rejection'),
      error: error => expect(error.status).toBe(422)
    });
    const request = TestBed.inject(HttpTestingController).expectOne('/api/orders');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ quantity: 0 });
    request.flush({ message: 'Invalid quantity' }, {
      status: 422, statusText: 'Unprocessable Entity'
    });
  });
});
```

<a id="16-http-provider"></a>
### provideHttpClientTesting()

**Simplest Definition:** `provideHttpClientTesting()` installs Angular's controllable test HTTP backend in place of the real transport.

**How to Explain in an Interview:**
> In a provider-based standalone test, I provide HttpClient and then the testing backend. Ordering matters because the testing provider replaces backend configuration established by the normal HTTP provider. This lets the real application service and interceptors run while requests are held for the test to inspect. It is not a mock of the whole service, and it should never be part of production bootstrap providers. I also verify pending requests so an unsubscribed or unexpected request cannot be mistaken for successful coverage.

**Real-World Analogy or Example:** Test that an authentication interceptor adds its header while preventing the request from leaving the test process.

**Implementation Details:** Independent setup fragment; `authInterceptor` is the application's existing functional interceptor. Imports are from the same HTTP packages as the previous example; `withInterceptors` comes from `@angular/common/http`.

```typescript
TestBed.configureTestingModule({
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    provideHttpClientTesting()
  ]
});
// Subscribe through the real service, then:
// const req = TestBed.inject(HttpTestingController).expectOne('/api/profile');
// expect(req.request.headers.has('Authorization')).toBeTrue();
// req.flush({ id: 1 });
```

Provide any token/session dependency used by the interceptor with a safe fake. Do not assert or log a real access token.

<a id="16-router-harness"></a>
### RouterTestingHarness

**Simplest Definition:** RouterTestingHarness provides a test host and navigation helpers for exercising Angular routes and routed components.

**How to Explain in an Interview:**
> I use the router harness when the behavior depends on URL matching, route parameters, guards, or rendered routed content. I configure a small real route list and await navigation rather than mocking every Router method. That catches mistakes in route setup while keeping the test independent of a full application shell. It is more meaningful than asserting only that navigate was called, but it does not test browser history integration, reverse-proxy fallbacks, or server rendering in a deployed environment.

**Real-World Analogy or Example:** Navigating to a detail URL should display the requested record identifier, not the identifier left over from another route.

**Implementation Details:** Independent standalone routed component and Jasmine async spec.

```typescript
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

@Component({ standalone: true, template: `<h1>Order {{ id }}</h1>` })
class OrderPage {
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
}
it('renders the route parameter on initial activation', async () => {
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: 'orders/:id', component: OrderPage }])]
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/orders/7', OrderPage);
  expect(harness.routeNativeElement?.textContent).toContain('Order 7');
});
```

The snapshot is sufficient for this initial-activation example; subscribe or derive from route observables when reusing the component across changing parameters.

<a id="16-guards"></a>
### Route Guard Testing

**Simplest Definition:** Guard tests verify whether navigation is allowed, blocked, or redirected under specific session and permission conditions.

**How to Explain in an Interview:**
> I test both the allowed path and the denied or redirected path, ideally through real navigation when route integration matters. For a functional guard that uses inject, a direct call needs an injection context. I prefer returning a UrlTree for a redirect instead of returning false and imperatively starting another navigation. Guards improve the client experience but are not authorization controls for the API, so server permissions require independent tests. Asynchronous guard return values also need to be awaited or subscribed correctly.

**Real-World Analogy or Example:** An anonymous user opening a billing route should go to sign-in, while an authenticated user proceeds.

**Implementation Details:** Independent synchronous functional guard and Jasmine test.

```typescript
import { inject, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot, CanActivateFn, provideRouter, Router, RouterStateSnapshot
} from '@angular/router';

const SIGNED_IN = new InjectionToken<boolean>('SIGNED_IN');
const authGuard: CanActivateFn = () =>
  inject(SIGNED_IN) || inject(Router).createUrlTree(['/login']);

it('returns a redirect for an anonymous session', () => {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: SIGNED_IN, useValue: false }]
  });
  const result = TestBed.runInInjectionContext(() =>
    authGuard({} as ActivatedRouteSnapshot, { url: '/billing' } as RouterStateSnapshot));
  expect(TestBed.inject(Router).serializeUrl(result as import('@angular/router').UrlTree))
    .toBe('/login');
});
```

Add a matching signed-in case in the consuming suite. This guard intentionally does not read the minimal snapshot stubs.

<a id="163-e2e"></a>
## 16.3 End-to-End Testing

**Simplest Definition:** E2E tests drive the running application through a browser to verify user journeys across system boundaries.

**How to Explain in an Interview:**
> I keep E2E coverage focused on high-value flows such as sign-in, checkout, and permission-sensitive navigation. These tests are slower and have more failure sources than unit tests, so I use stable selectors, isolated test data, and condition-based waiting. A mocked API browser test proves frontend behavior but not the complete backend integration; I label that boundary honestly. I collect traces or screenshots on failure and avoid retries becoming a way to ignore nondeterminism, shared data collisions, or genuine defects.

**Real-World Analogy or Example:** Create a sandbox order, navigate directly to its confirmation URL, and verify the reference survives a browser refresh.

**Implementation Details:** Independent Playwright configuration fragment for an existing suite and a separately started test server. This suite never targets production.

```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  }
});
```

Prefer per-test data with cleanup. Browser artifacts can contain personal data or credentials; restrict retention and access.

<a id="16-playwright"></a>
### Playwright

**Simplest Definition:** Playwright automates real browser interactions; Playwright Test adds fixtures, assertions, isolation, and reporting.

**How to Explain in an Interview:**
> I use Playwright's locators and web-first assertions to express what the user can do and see. Actions wait for relevant element conditions, and assertions retry until their expectation is met, so arbitrary sleeps are usually unnecessary. Each test should get independent browser state and predictable backend data. Network interception is useful for targeted frontend cases, but I keep at least some real integration journeys. I use traces to distinguish an inaccessible control, a failed request, and a timing issue instead of just increasing every timeout.

**Real-World Analogy or Example:** Search for a seeded product and verify the matching result link is available to keyboard and screen-reader users.

**Implementation Details:** Independent Playwright test using the preceding base URL. Assumes an existing search textbox named “Search products,” a “Search” button, and a seeded product.

```typescript
import { test, expect } from '@playwright/test';

test('finds a seeded product', async ({ page }) => {
  await page.goto('/products');
  await page.getByRole('textbox', { name: 'Search products' }).fill('Backpack');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Blue Backpack', exact: true }))
    .toBeVisible();
});
```

Do not mix Cypress command chains or Jasmine spies into this runner.

<a id="16-cypress"></a>
### Cypress

**Simplest Definition:** Cypress runs browser-oriented tests using a queued command API and retryable queries and assertions.

**How to Explain in an Interview:**
> I use Cypress for interactive browser tests with clear command logs and network control. Its commands are scheduled in a queue rather than being ordinary promises, so I do not assign their results to synchronous variables or casually mix them with async and await. I wait on an aliased request or a retryable assertion rather than a fixed delay. Cypress also supports component testing with separate configuration, which is not the same boundary as a running-app E2E test or a Karma unit test.

**Real-World Analogy or Example:** Submit a product filter, wait for that exact search request, and inspect the updated results panel.

**Implementation Details:** Independent Cypress E2E spec; existing config has `e2e.baseUrl: 'http://localhost:4200'`. The test application uses these named test IDs and a real seeded API.

```typescript
describe('catalog filter', () => {
  it('loads the requested search results', () => {
    cy.intercept('GET', '**/api/products?*').as('products');
    cy.visit('/products');
    cy.get('[data-testid="search"]').type('Backpack');
    cy.get('[data-testid="search-submit"]').click();
    cy.wait('@products').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="results"]').should('contain.text', 'Backpack');
  });
});
```

If initial navigation also sends a matching request, alias by the search query or wait for the initial request separately to avoid asserting against the wrong call.

<a id="16-interactions"></a>
### User Interaction Testing

**Simplest Definition:** Interaction tests verify the visible outcome of user actions such as typing, clicking, submitting, and keyboard navigation.

**How to Explain in an Interview:**
> I test user intent rather than fragile DOM structure. A meaningful test fills a named field, submits a form, and checks the success or validation state, instead of selecting the third nested div. I include keyboard behavior and disabled states where they matter, and I check that repeated clicks do not create duplicate submissions. Accessible names make good selectors and can reveal usability problems, although passing these tests alone is not a complete accessibility audit. Async results should be awaited through observable UI conditions.

**Real-World Analogy or Example:** A user pressing Enter in a quantity field should receive a clear validation message for zero, not silently submit an invalid order.

**Implementation Details:** Independent Playwright test; existing form exposes an accessible “Quantity” field and uses a role `alert` for validation. The validation contract is application-specific.

```typescript
import { test, expect } from '@playwright/test';

test('rejects an invalid quantity through the keyboard', async ({ page }) => {
  await page.goto('/orders/new');
  const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
  await quantity.fill('0');
  await quantity.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('Quantity must be at least 1');
  await expect(page).toHaveURL(/\/orders\/new$/);
});
```

Use an application with matching form behavior; native browser constraint validation may prevent a submit event and produce browser-owned UI instead.

<a id="16-auth"></a>
### Authentication Flow Testing

**Simplest Definition:** Authentication tests verify sign-in, session persistence, expiration, logout, and protected navigation.

**How to Explain in an Interview:**
> I separate identity-provider behavior from application session behavior. Most tests can start with an isolated authenticated session created through a supported test helper, while a smaller sandbox test covers the actual login redirect and callback. I verify denied navigation, expired sessions, and logout as well as success. Credentials come from the test environment, never source control, and saved storage state is sensitive. A client-side guard passing is not enough; the API must reject unauthorized requests independently of the visible screen.

**Real-World Analogy or Example:** After signing out, refreshing a bookmarked billing URL must not redisplay cached private account information.

**Implementation Details:** Independent unauthenticated Playwright test with no secrets. Assumes the application redirects to a local `/login` route; federated identity flows need provider-specific sandbox expectations.

```typescript
import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });
test('requires a session for billing', async ({ page }) => {
  await page.goto('/billing');
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});
```

Use distinct test accounts for parallel mutation tests. Do not bypass MFA or automate a real user's production credentials.

<a id="164-debugging"></a>
## 16.4 Debugging

**Simplest Definition:** Debugging is the systematic process of reproducing a defect, finding its cause, and verifying a correction.

**How to Explain in an Interview:**
> I reduce the problem to a repeatable scenario, record expected versus actual behavior, and start with the earliest meaningful evidence. That might be a failed request, a console exception, or a state value changing incorrectly. I form one hypothesis at a time and use breakpoints or focused instrumentation to test it. Random edits and permanent debug logs make the situation harder to understand. Once I find the cause, I add a regression test at the narrowest useful boundary and repeat the original user workflow.

**Real-World Analogy or Example:** A blank order page may be caused by an unexpected API shape, not by the template line where the error finally appears.

**Implementation Details:** Independent diagnostic helper for a non-sensitive identifier. Catch and report at a responsible boundary; do not silently turn every failure into an empty success state.

```typescript
async function loadWithContext<T>(id: number, load: (id: number) => Promise<T>) {
  try {
    return await load(id);
  } catch (error) {
    console.error('Order load failed', { orderId: id });
    throw error;
  }
}
```

In production use an approved telemetry service with redaction, not full tokens, HTTP bodies, or customer objects.

<a id="16-browser-tools"></a>
### Browser Developer Tools

**Simplest Definition:** Browser developer tools inspect the DOM, styles, JavaScript execution, requests, storage, performance, and memory.

**How to Explain in an Interview:**
> I choose the panel that matches the symptom. Elements helps with layout and accessibility attributes, Network shows transport behavior, Sources supports breakpoints, and Performance or Memory addresses resource problems. I reproduce under realistic throttling and device dimensions when necessary. I also remember that editing the DOM or a style in DevTools is temporary; the actual fix belongs in source control. Browser tooling complements Angular DevTools because not every slow paint, cookie issue, or CSS problem originates in Angular's component model.

**Real-World Analogy or Example:** An invisible button may exist and receive Angular updates but be covered by an overlay with a higher stacking context.

**Implementation Details:** Independent browser-console diagnostic for a known, non-sensitive control. The DOM must contain the test ID; do not paste untrusted console scripts.

```javascript
const button = document.querySelector('[data-testid="save"]');
if (button instanceof HTMLElement) {
  console.table({
    display: getComputedStyle(button).display,
    visibility: getComputedStyle(button).visibility,
    width: button.getBoundingClientRect().width
  });
}
```

Inspect the element at the button's center for overlays; a positive width alone does not establish clickability.

<a id="16-angular-tools"></a>
### Angular DevTools

**Simplest Definition:** Angular DevTools exposes Angular-specific component inspection and change-detection profiling inside supported browsers.

**How to Explain in an Interview:**
> I use Angular DevTools when I need to connect a DOM region to its component or understand where change-detection time is spent. Inspecting inputs and state can reveal an unexpected parent update or a stale binding. The profiler helps locate candidates, but a costly component still needs source-level investigation, and browser layout costs need browser profiling. Availability depends on a compatible Angular application and inspectable build, so I do not treat extension failure as evidence that the application itself is broken.

**Real-World Analogy or Example:** A child table displays an old filter because its parent passes an unchanged mutable object rather than publishing a new state value.

**Implementation Details:** Independent component-body state correction; import `signal` from `@angular/core`. Compare the bound state in DevTools before and after the interaction.

```typescript
readonly filter = signal({ status: 'open', page: 1 });
showClosed() {
  this.filter.update(value => ({ ...value, status: 'closed', page: 1 }));
}
```

Inspect in a local development build. Do not disable production mode on a public application solely to expose internal debugging state.

<a id="16-breakpoints"></a>
### Breakpoints

**Simplest Definition:** Breakpoints pause execution at selected locations or conditions so you can inspect state and the call stack.

**How to Explain in an Interview:**
> I place a breakpoint near the first incorrect state transition rather than only at the eventual exception. Conditional breakpoints are useful when a handler runs hundreds of times but only one record fails. I inspect local variables, callers, and asynchronous stacks, and enable pause-on-exceptions when an error is swallowed. Pausing changes timing, so race conditions may need traces or logpoints as well. A breakpoint helps establish causality; it should not become a permanent debugger statement in production code.

**Real-World Analogy or Example:** Pause only when a discount exceeds the subtotal to find which caller passed an invalid amount.

**Implementation Details:** Independent function; set a Sources-panel conditional breakpoint on the `throw` line with condition `discountCents > subtotalCents`.

```typescript
function payable(subtotalCents: number, discountCents: number): number {
  if (discountCents < 0 || discountCents > subtotalCents) {
    throw new RangeError('Discount is outside the payable range');
  }
  return subtotalCents - discountCents;
}
```

Use source maps for TypeScript locations. Do not leave `debugger;` in a committed release artifact.

<a id="16-network"></a>
### Network Tab

**Simplest Definition:** The Network tab records requests, responses, headers, timing, and browser transport behavior.

**How to Explain in an Interview:**
> I inspect the actual method, URL, query parameters, status, response content type, and timing before blaming Angular's data binding. A successful status can still contain the wrong payload, such as index.html returned by an overly broad SPA fallback. I distinguish server errors from CORS enforcement, canceled requests, stale caches, and authentication redirects. Preserving the log helps with navigation flows. Exported HAR files can contain credentials and personal information, so I sanitize them and never share raw captures casually.

**Real-World Analogy or Example:** A GET to `/api/orders` returns HTML because the web server incorrectly routes API traffic to the SPA entry point.

**Implementation Details:** Independent diagnostic guard for a controlled fetch example; Angular applications typically use HttpClient for application requests.

```typescript
async function inspectOrdersResponse() {
  const response = await fetch('/api/orders');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('Expected JSON; inspect server routing and SPA fallback');
  }
  return response.json();
}
```

An HTML response is a server routing issue, not something to “fix” by weakening JSON parsing.

<a id="16-console"></a>
### Console Errors

**Simplest Definition:** Console errors provide runtime exceptions and diagnostics that help locate failures in application or framework behavior.

**How to Explain in an Interview:**
> I start with the first relevant error and its stack because later messages are often consequences of an earlier failure. I distinguish application exceptions from extension noise, network failures, and development diagnostics. I inspect the actual failing value rather than suppressing the message with optional chaining everywhere. Error handling should give the user a meaningful recovery path and report enough redacted context for diagnosis. Logging an error does not mean the operation recovered, and swallowing it can make tests and monitoring falsely report success.

**Real-World Analogy or Example:** A template reading `customer.name` fails because a backend contract changed; hiding the exception does not restore the missing customer data.

**Implementation Details:** Independent RxJS pipeline fragment; `api.load()` returns an observable and `errorMessage` is a writable signal. Imports: `catchError` and `EMPTY` from `rxjs`.

```typescript
this.api.load().pipe(
  catchError(() => {
    this.errorMessage.set('Orders could not be loaded. Please retry.');
    return EMPTY;
  })
).subscribe(rows => this.orders.set(rows));
```

This intentionally completes the failed stream; a retry button must start a new load. Report redacted diagnostic context at the application's logging boundary.

<a id="16-source-maps"></a>
### Source Maps

**Simplest Definition:** Source maps connect generated JavaScript and CSS locations back to the original source files.

**How to Explain in an Interview:**
> I use source maps so a minified stack trace or breakpoint can be related to the TypeScript I actually maintain. They must match the exact deployed artifact; a map from another build can produce misleading locations. Development maps improve local debugging, while production maps need an explicit exposure policy because they may reveal source content and structure. Hidden maps omit the normal reference comment but are not private if publicly uploaded. I prefer private upload to an approved error service and release-correlated access controls.

**Real-World Analogy or Example:** A production exception at a compressed bundle offset can be resolved to the original invoice calculation line for the same release.

**Implementation Details:** Independent production build configuration fragment for builders supporting these source-map options. Validate against the installed builder schema.

```json
{
  "sourceMap": {
    "scripts": true,
    "styles": false,
    "vendor": false,
    "hidden": true
  }
}
```

Keep generated `.map` files out of the public deployment unless publication is intended. `hidden: true` alone does not prevent direct downloads, and frontend secrets remain exposed regardless of map settings.
