Notes are prepared by Harshal Dhake

<a id="18-real-world-angular-projects"></a>
# 18. REAL-WORLD ANGULAR PROJECTS

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#18-real-world-angular-projects">18. REAL-WORLD ANGULAR PROJECTS</a>
    │
    ├── <a href="#18-beginner">Beginner</a>
    │   ├── <a href="#18-calculator">Calculator Application</a>
    │   ├── <a href="#18-todo">Todo List Application</a>
    │   ├── <a href="#18-students">Student Management System</a>
    │   └── <a href="#18-weather">Weather Dashboard</a>
    │
    ├── <a href="#18-intermediate">Intermediate</a>
    │   ├── <a href="#18-employees">Employee Management System</a>
    │   ├── <a href="#18-products">Product CRUD Application</a>
    │   ├── <a href="#18-cart">Shopping Cart Application</a>
    │   ├── <a href="#18-auth-dashboard">Authentication Dashboard</a>
    │   └── <a href="#18-inventory">Inventory Management System</a>
    │
    └── <a href="#18-advanced">Advanced</a>
        ├── <a href="#18-ecommerce">E-commerce Application</a>
        ├── <a href="#18-ngrx">Admin Dashboard with NgRx</a>
        ├── <a href="#18-invoices">Invoice Management Portal</a>
        ├── <a href="#18-suppliers">Supplier Management Portal</a>
        ├── <a href="#18-dotnet">Angular + ASP.NET Core Web API</a>
        └── <a href="#18-enterprise">Enterprise Application with Azure</a>
</pre>

> **Scope and dependencies:** These are independent implementation sketches for existing standalone Angular applications, not generated projects or one combined program. Modern signals, standalone routing, typed reactive forms, and built-in control flow are assumed. Component-body and service-body fragments explicitly state their dependencies. Browser persistence is only for non-sensitive demo data. HTTP examples require `provideHttpClient()` in application providers and real backend validation/authorization. Tests suggested below use **Jasmine/Karma** for units and **Playwright Test** for E2E; NgRx requires already-compatible NgRx packages. No dependencies are installed and no application, cloud resource, or deployment is created.

**Simplest Definition:** Real projects combine Angular features around a user workflow, a data model, and explicit correctness and operational requirements.

**How to Explain in an Interview:**
> I present a project as a problem I solved, not a list of libraries I imported. I describe the main user journey, how state moves between the page and the API, and which rules must remain authoritative on the server. Then I explain a concrete trade-off, such as local signals versus shared NgRx state, and a failure case I tested. A credible project includes loading, empty, validation, and error states, plus accessibility and deployment considerations appropriate to its size.

**Real-World Analogy or Example:** A shopping cart is not complete because an Add button works; totals, quantities, stale prices, failed checkout, and duplicate submissions also matter.

**Implementation Details:** Independent domain-state model for a page. A discriminated union prevents accidental combinations such as “loading with a successful result.”

```typescript
export type LoadState<T> =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; value: T }
  | { kind: 'error'; message: string };
```

| Level | Main design challenge | Useful evidence in an interview |
|---|---|---|
| Beginner | Correct local state and accessible forms | Edge-case units, keyboard demo, empty states |
| Intermediate | API ownership and concurrent updates | Request contracts, cancellation, conflict handling |
| Advanced | Cross-feature workflows and consistency | State transitions, server authorization, recovery tests |

<a id="18-beginner"></a>
## Beginner

**Simplest Definition:** Beginner projects build confidence in components, bindings, forms, and small, explicit state transitions.

**How to Explain in an Interview:**
> I keep a beginner project small enough to finish properly. I start with one clear workflow and a typed model, use signals for local state, and extract pure functions for calculations or validation. I include empty and invalid-input states instead of adding many unfinished screens. A backend is optional when the learning goal is local behavior, but I label browser-only persistence honestly. I can explain every dependency and demonstrate a focused test that catches a real edge case rather than only showing a working screenshot.

**Real-World Analogy or Example:** A usable, keyboard-friendly todo list with reliable persistence teaches more than five copied dashboards with no real interactions.

**Implementation Details:** Independent local filtering component-body fragment. Imports: `signal` and `computed` from `@angular/core`. No global store is necessary for this local workflow.

```typescript
readonly query = signal('');
readonly items = signal<{ id: number; label: string }[]>([]);
readonly visible = computed(() => {
  const query = this.query().trim().toLowerCase();
  return this.items().filter(item => item.label.toLowerCase().includes(query));
});
// Template: @for (item of visible(); track item.id) { {{ item.label }} }
```

Keep the original list separate from its filtered projection so clearing the filter restores all entries.

<a id="18-calculator"></a>
### Calculator Application

**Simplest Definition:** A calculator accepts numeric input and operations, then displays a predictable result or a meaningful error.

**How to Explain in an Interview:**
> I separate calculator state from arithmetic so I can test the rules without a DOM. I define whether the application supports simple two-operand calculations or expression precedence, because those are different projects. I avoid eval and represent operations as a small typed set. I handle division by zero, incomplete input, repeated equals, and keyboard entry explicitly. JavaScript numbers have floating-point limitations, so I explain that this is a general calculator rather than a financial ledger and define how results are formatted.

**Real-World Analogy or Example:** Typing `12 ÷ 0` should show an understandable error and allow clearing it, rather than leaving `Infinity` on screen.

**Implementation Details:** Independent domain function and result type. A standalone calculator component can hold text-entry and selected-operation signals and call this function only after valid parsing.

```typescript
type Operation = 'add' | 'subtract' | 'multiply' | 'divide';
type Result = { ok: true; value: number } | { ok: false; message: string };

export function calculate(a: number, b: number, op: Operation): Result {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { ok: false, message: 'Enter two finite numbers' };
  }
  if (op === 'divide' && b === 0) {
    return { ok: false, message: 'Cannot divide by zero' };
  }
  const value = op === 'add' ? a + b : op === 'subtract' ? a - b :
    op === 'multiply' ? a * b : a / b;
  return Number.isFinite(value)
    ? { ok: true, value }
    : { ok: false, message: 'Result is outside the supported range' };
}
```

Use real buttons with accessible labels and an `aria-live="polite"` result region. Unit-test zero division and overflow; test keyboard clearing through the component. Do not convert an empty string with `Number('')` and silently treat it as entered zero.

<a id="18-todo"></a>
### Todo List Application

**Simplest Definition:** A todo application creates, completes, filters, and removes tasks while keeping each task's identity stable.

**How to Explain in an Interview:**
> I use a typed task model and immutable updates so completion and filtering remain predictable. Each task has a stable ID rather than using its array index, which matters when items are deleted or reordered. For a browser-only demo I persist non-sensitive tasks locally and handle invalid stored data and storage failures. That is not multi-device synchronization or secure storage. I test blank input, completion under an active filter, and restoring a valid list after reload before adding optional features like drag-and-drop.

**Real-World Analogy or Example:** Completing the first visible “active” task should update that task, not a different item at the same index in the full list.

**Implementation Details:** Independent component-body fragment. Import `signal` from `@angular/core`; call persistence only in browser execution. `crypto.randomUUID` requires a supported secure browser context.

```typescript
readonly tasks = signal<{ id: string; text: string; done: boolean }[]>([]);
add(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return;
  this.tasks.update(tasks => [
    ...tasks, { id: crypto.randomUUID(), text: trimmed, done: false }
  ]);
}
toggle(id: string) {
  this.tasks.update(tasks => tasks.map(task =>
    task.id === id ? { ...task, done: !task.done } : task));
}
save(): boolean {
  try {
    localStorage.setItem('todo:v1', JSON.stringify(this.tasks()));
    return true;
  } catch {
    return false;
  }
}
```

Display a save warning if `save()` fails. On restore, parse in `try/catch` and validate that each entry has unique string `id`, string `text`, and boolean `done`; a TypeScript assertion does not validate JSON.

<a id="18-students"></a>
### Student Management System

**Simplest Definition:** A student management app maintains student records with forms, validation, and searchable lists.

**How to Explain in an Interview:**
> I model a student independently of the form and use typed reactive controls for editing. Required fields, email format, and allowed grade ranges give immediate feedback, while the backend still enforces uniqueness and authorization in a real system. I distinguish creating a record from editing one so resetting a form does not accidentally overwrite an existing student. Student data can be personal information, so a demo uses synthetic records. I test invalid submissions, duplicate roll numbers, and preserving user input when saving fails.

**Real-World Analogy or Example:** A teacher edits a student's grade but should not lose the typed value if the server rejects an outdated record.

**Implementation Details:** Independent component-body and template fragments. Import `NonNullableFormBuilder`, `ReactiveFormsModule`, and `Validators` from `@angular/forms`, plus `inject` from `@angular/core`; add `ReactiveFormsModule` to the standalone component imports.

```typescript
private readonly fb = inject(NonNullableFormBuilder);
readonly form = this.fb.group({
  rollNumber: ['', [Validators.required, Validators.pattern(/^[A-Z0-9-]+$/)]],
  name: ['', [Validators.required, Validators.maxLength(80)]],
  email: ['', [Validators.required, Validators.email]],
  grade: [0, [Validators.required, Validators.min(0), Validators.max(100)]]
});
submit() {
  this.form.markAllAsTouched();
  if (this.form.invalid) return;
  const student = this.form.getRawValue();
  // Pass this typed DTO to a repository; retain form state on failure.
  this.saveStudent(student);
}
```

```html
<form [formGroup]="form" (ngSubmit)="submit()">
  <label>Name <input formControlName="name" autocomplete="name"></label>
  <label>Email <input type="email" formControlName="email"></label>
  <label>Roll number <input formControlName="rollNumber"></label>
  <label>Grade <input type="number" formControlName="grade"></label>
  <button type="submit">Save student</button>
</form>
```

`saveStudent` is the application's repository boundary, not supplied by Angular. Add touched-field errors and trim/revalidate whitespace-only names before submission.

<a id="18-weather"></a>
### Weather Dashboard

**Simplest Definition:** A weather dashboard searches locations and presents current conditions with explicit loading and failure states.

**How to Explain in an Interview:**
> I treat weather search as an asynchronous stream because users can type a new location before the previous request finishes. Debouncing reduces unnecessary calls and switchMap prevents an older response from replacing the latest result. I model loading, success, and failure in the stream so an error does not permanently stop future searches. I display units and the observation time to avoid misleading users. If the provider requires a private API key, a backend proxy owns it; embedding it in Angular configuration does not keep it secret.

**Real-World Analogy or Example:** A fast search for Paris followed by Perth must not show Paris when the slower first response arrives last.

**Implementation Details:** Independent component-body fragment. Dependencies: `FormControl` from `@angular/forms`, RxJS operators shown, `WeatherApi` injected as `api`, and `Weather` DTO. Import `AsyncPipe` and `ReactiveFormsModule` in the host.

```typescript
type WeatherState =
  | { kind: 'idle' | 'loading' }
  | { kind: 'ready'; weather: Weather }
  | { kind: 'error'; message: string };

readonly city = new FormControl('', { nonNullable: true });
readonly state$ = this.city.valueChanges.pipe(
  map(value => value.trim()),
  debounceTime(300),
  distinctUntilChanged(),
  switchMap(city => city.length < 2
    ? of<WeatherState>({ kind: 'idle' })
    : this.api.current(city).pipe(
        map((weather): WeatherState => ({ kind: 'ready', weather })),
        startWith<WeatherState>({ kind: 'loading' }),
        catchError(() => of<WeatherState>({
          kind: 'error', message: 'Weather unavailable. Try another location.'
        }))
      ))
);
```

Subscribe once with a template `@if (state$ | async; as state)` block. Test out-of-order results, unknown locations, and recovery after an error; canceling a request does not undo provider billing already incurred.

<a id="18-intermediate"></a>
## Intermediate

**Simplest Definition:** Intermediate projects coordinate forms, routing, shared state, and real API contracts across several screens.

**How to Explain in an Interview:**
> At this level I define which state belongs in the URL, which belongs locally in a component, and which is authoritative on the server. Search and paging parameters often belong in the URL so users can bookmark and navigate back. Writes need validation, pending indicators, and explicit conflict or failure behavior. I organize code by feature rather than a giant global components folder. The goal is not adding a state library automatically, but making ownership and asynchronous behavior clear enough that another developer can extend the workflow safely.

**Real-World Analogy or Example:** An employee list restores its department filter after visiting a detail page and pressing Back.

**Implementation Details:** Independent navigation fragment for an existing component. Inject `Router` as `router`; the list reads and validates route query parameters and requests server-side results.

```typescript
setDepartment(department: string) {
  return this.router.navigate([], {
    queryParams: { department: department || null, page: 1 },
    queryParamsHandling: 'merge'
  });
}
```

Reset page when changing filters. Treat URL values as untrusted strings and bound page size on both client and server.

<a id="18-employees"></a>
### Employee Management System

**Simplest Definition:** An employee system supports authorized staff search, paged browsing, and controlled updates to employee records.

**How to Explain in an Interview:**
> I make the server responsible for filtering, paging, and access control because downloading an entire employee database is neither scalable nor appropriate. The URL holds validated search parameters so the current view can be bookmarked. A request pipeline cancels obsolete queries and presents errors without pretending there are no employees. Sensitive fields are returned only to authorized roles, not merely hidden in the template. I test page-boundary behavior and overlapping searches, and I avoid using array position as the identity of an employee being edited.

**Real-World Analogy or Example:** A manager can view their department's staff, while payroll fields are excluded from the response unless separately authorized.

**Implementation Details:** Independent route-driven list fragment. Dependencies: `ActivatedRoute` injected as `route`, `HttpClient` as `http`, and RxJS `map`, `distinctUntilChanged`, `switchMap`. `Employee` excludes private payroll fields.

```typescript
interface Employee { id: number; name: string; department: string; }
interface Page<T> { items: T[]; total: number; }

readonly employees$ = this.route.queryParamMap.pipe(
  map(params => {
    const raw = Number(params.get('page') ?? '1');
    return {
      page: Number.isInteger(raw) && raw > 0 ? Math.min(raw, 10000) : 1,
      department: (params.get('department') ?? '').slice(0, 80)
    };
  }),
  distinctUntilChanged((a, b) => a.page === b.page && a.department === b.department),
  switchMap(query => this.http.get<Page<Employee>>('/api/employees', {
    params: { page: query.page, pageSize: 25, department: query.department }
  }))
);
```

Map request errors into a view state inside `switchMap` in the real screen so later route changes still work. Use a deterministic server sort to avoid unstable page boundaries.

<a id="18-products"></a>
### Product CRUD Application

**Simplest Definition:** A product CRUD app creates, reads, updates, and deletes products with validation and clear API ownership.

**How to Explain in an Interview:**
> I separate list and edit workflows and use a typed DTO rather than submitting the entire displayed object. The backend validates prices, SKU uniqueness, and permissions. For concurrent editing, I retain the record's version or ETag and send a conditional update so one user does not silently overwrite another. Deletion requires confirmation and a defined policy for products referenced by orders. I test failed saves and conflict responses, and I only update the displayed committed version after the server accepts the operation.

**Real-World Analogy or Example:** Two merchandisers edit one product; the second save gets a conflict message instead of overwriting a newly corrected price.

**Implementation Details:** Independent service-body sketch; inject `HttpClient` as `http`. The backend exposes ETag and honors `If-Match`; cross-origin deployments must expose ETag through CORS.

```typescript
interface ProductEdit { name: string; priceCents: number; }
load(id: number) {
  return this.http.get<ProductEdit>(`/api/products/${id}`, {
    observe: 'response'
  });
}
save(id: number, dto: ProductEdit, etag: string) {
  return this.http.put<ProductEdit>(`/api/products/${id}`, dto, {
    headers: { 'If-Match': etag },
    observe: 'response'
  });
}
remove(id: number, etag: string) {
  return this.http.delete<void>(`/api/products/${id}`, {
    headers: { 'If-Match': etag }
  });
}
```

Preserve the exact quoted ETag value. Handle 412 with reload/compare UI and keep unsaved edits; do not silently retry with the newest version. Validate nonnegative safe-integer cents before sending.

<a id="18-cart"></a>
### Shopping Cart Application

**Simplest Definition:** A cart maintains selected products and quantities and derives a provisional total before checkout.

**How to Explain in an Interview:**
> I keep cart lines as the source of truth and derive item count and total rather than maintaining several mutable totals that can drift. Quantities must be positive bounded integers, and adding an existing SKU updates that line. Display prices can be cached for responsiveness, but the server rechecks current price, tax, availability, and promotions before accepting an order. I make currency explicit and use integer minor units for a single-currency demo. A cart total is an estimate, not authorization to charge that amount.

**Real-World Analogy or Example:** Adding the same backpack twice creates one line with quantity two, while checkout may report that its price has changed.

**Implementation Details:** Independent cart-store body. Imports: `signal` and `computed` from `@angular/core`. This demo uses one currency and assumes trusted, safe-integer product prices from the catalog.

```typescript
interface CartLine { sku: string; unitCents: number; quantity: number; }
readonly lines = signal<CartLine[]>([]);
readonly subtotalCents = computed(() =>
  this.lines().reduce((sum, line) => sum + line.unitCents * line.quantity, 0));

add(sku: string, unitCents: number) {
  if (!sku || !Number.isSafeInteger(unitCents) || unitCents < 0) return;
  this.lines.update(lines => {
    const existing = lines.find(line => line.sku === sku);
    if (!existing) return [...lines, { sku, unitCents, quantity: 1 }];
    return lines.map(line => line.sku === sku
      ? { ...line, quantity: Math.min(99, line.quantity + 1) }
      : line);
  });
}
```

Send SKU and quantity to checkout, not a client-authoritative total. Test duplicate addition and quantity limits; enforce total safe-integer limits or a suitable decimal money model for larger real domains.

<a id="18-auth-dashboard"></a>
### Authentication Dashboard

**Simplest Definition:** An authentication dashboard displays session-aware navigation and account information while protected APIs enforce access.

**How to Explain in an Interview:**
> I model session state explicitly so the UI distinguishes an unknown session from a confirmed anonymous user. Startup checks the session endpoint, and guards wait for that result before deciding where to navigate. For a same-origin backend-for-frontend design I prefer secure HttpOnly cookies rather than storing long-lived tokens in browser storage, while accounting for CSRF. The dashboard hides unavailable actions for usability, but the API authorizes every operation. I test expired sessions, logout, and forbidden responses as separate cases instead of assuming every 403 means “sign in again.”

**Real-World Analogy or Example:** An authenticated viewer can see reports but cannot become an administrator by manually entering an admin route.

**Implementation Details:** Independent service-body sketch for a **same-origin cookie session**. Imports: `signal` from `@angular/core`, `tap` from `rxjs`; injected `HttpClient` is `http`. Backend sets secure cookie flags and validates anti-CSRF tokens on state-changing requests.

```typescript
interface User { id: string; displayName: string; roles: string[]; }
readonly session = signal<
  { kind: 'unknown' } |
  { kind: 'anonymous' } |
  { kind: 'authenticated'; user: User }
>({ kind: 'unknown' });

restore() {
  return this.http.get<User | null>('/api/session').pipe(
    tap(user => this.session.set(user
      ? { kind: 'authenticated', user }
      : { kind: 'anonymous' }))
  );
}
logout() {
  return this.http.post<void>('/api/logout', {}).pipe(
    tap(() => this.session.set({ kind: 'anonymous' }))
  );
}
```

Subscribe through a lifecycle-owned caller. On logout also clear user-scoped caches and store state; on restore network failure show a recoverable error rather than declaring the user anonymous. This contract returns `null` for no session; adapt if the backend instead uses 401.

<a id="18-inventory"></a>
### Inventory Management System

**Simplest Definition:** Inventory software records stock movements and derives availability under server-controlled consistency rules.

**How to Explain in an Interview:**
> I model inventory changes as audited movements rather than letting a user overwrite a stock number without explanation. A movement identifies the SKU, warehouse, quantity delta, reason, and expected version. The server validates permissions and applies the change atomically so concurrent operators cannot oversell or lose updates. The frontend shows the accepted result and handles conflicts by refreshing and asking the user to reconcile. I distinguish physical stock from reserved and available stock because those quantities support different workflows and should not be collapsed into one editable field.

**Real-World Analogy or Example:** Two warehouse workers cannot both reserve the last unit merely because their browsers displayed the same old available quantity.

**Implementation Details:** Independent service-body command sketch; injected `HttpClient` is `http`. The backend owns transactionality, idempotency storage, reason validation, and version checking.

```typescript
interface StockAdjustment {
  sku: string;
  warehouseId: string;
  delta: number;
  reason: 'receipt' | 'damage' | 'correction';
  expectedVersion: number;
  commandId: string;
}
adjust(command: StockAdjustment) {
  if (!Number.isSafeInteger(command.delta) || command.delta === 0) {
    throw new Error('A nonzero integer movement is required');
  }
  return this.http.post<{ onHand: number; reserved: number; version: number }>(
    '/api/stock-adjustments', command);
}
```

Generate `commandId` once per intended adjustment and reuse it only for retrying the same payload. Unit-test invalid deltas; integration-test simultaneous commands and duplicate command IDs. Do not implement server stock consistency as a frontend read-then-write sequence.

<a id="18-advanced"></a>
## Advanced

**Simplest Definition:** Advanced projects coordinate long-lived workflows, permissions, concurrent changes, and operational recovery across features and services.

**How to Explain in an Interview:**
> Advanced does not mean adding every framework. It means making difficult boundaries explicit: who owns each state transition, how duplicate commands are handled, what happens when a dependency fails, and how the team diagnoses production issues. I split features into lazy routes and keep domain calculations testable, while the server owns durable transactions and authorization. I describe consistency and recovery behavior as part of the design, not as future improvements. I can also explain why local component state remains preferable for a simple panel inside a larger system.

**Real-World Analogy or Example:** An invoice may be saved, approved, exported, and paid across several sessions; a spinner alone cannot represent those business states.

**Implementation Details:** Independent domain transition function; authoritative enforcement also belongs in the backend.

```typescript
type InvoiceStatus = 'draft' | 'submitted' | 'approved' | 'paid';
const next: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
  draft: ['submitted'],
  submitted: ['draft', 'approved'],
  approved: ['paid'],
  paid: []
};
export function canTransition(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return next[from].includes(to);
}
```

Use explicit commands such as approve or pay rather than exposing arbitrary status assignment. Test forbidden transitions and server permission failures.

<a id="18-ecommerce"></a>
### E-commerce Application

**Simplest Definition:** E-commerce combines product discovery, a cart, checkout, payment coordination, and order fulfillment.

**How to Explain in an Interview:**
> I separate the responsive shopping experience from authoritative order creation. The browser sends product identities and quantities, while the backend recalculates totals, checks stock, and creates a payment session. I use an idempotency key for an intended checkout attempt so network retries cannot create duplicate orders. A payment return page is not proof of settlement; the backend verifies the provider event. I cover price changes, unavailable stock, canceled payment, and repeated submit actions. Card details stay with an approved payment provider instead of passing through application logs.

**Real-World Analogy or Example:** A customer double-clicks Pay during a slow response and still receives one order and one payment session.

**Implementation Details:** Independent checkout coordinator body. Imports: `Subject`, `exhaustMap`, `tap`, `catchError`, `EMPTY` from `rxjs`, and `takeUntilDestroyed` from `@angular/core/rxjs-interop`. Existing fields: `http`, cart store `cart`, `checkoutError` signal. `attempt` holds a stable key and immutable payload for one logical attempt.

```typescript
readonly pay = new Subject<void>();
private attempt?: {
  key: string;
  lines: { sku: string; quantity: number }[];
};

constructor() {
  this.pay.pipe(
    exhaustMap(() => {
      this.attempt ??= {
        key: crypto.randomUUID(),
        lines: this.cart.lines().map(({ sku, quantity }) => ({ sku, quantity }))
      };
      return this.http.post<{ orderId: string }>('/api/checkouts',
        { lines: this.attempt.lines }, {
          headers: { 'Idempotency-Key': this.attempt.key }
        }).pipe(
          tap(result => this.showOrder(result.orderId)),
          catchError(() => {
            this.checkoutError.set('Checkout status unknown. Retry this attempt.');
            return EMPTY;
          })
        );
    }),
    takeUntilDestroyed()
  ).subscribe();
}
```

The backend must actually enforce idempotency and return the same result for a repeated key/payload. Reconcile an unknown outcome before resetting the attempt or editing the cart; persist/recover pending attempts for refresh safety in a production design. `exhaustMap` only suppresses overlapping local clicks.

<a id="18-ngrx"></a>
### Admin Dashboard with NgRx

**Simplest Definition:** An NgRx dashboard coordinates shared state through explicit actions, reducers, selectors, and effects.

**How to Explain in an Interview:**
> I choose NgRx when several features share state and explicit event history helps the team reason about updates. Components dispatch intentions, reducers make pure state changes, selectors derive views, and effects coordinate external work. I do not put every temporary field into the global store or duplicate all server data indefinitely. I define loading and failure actions and choose effect concurrency intentionally, such as switching obsolete searches or ignoring overlapping saves. User-scoped state must be cleared on logout, and client roles are still not server authorization.

**Real-World Analogy or Example:** Several admin widgets share a server summary and need one consistent loading state rather than issuing independent duplicate requests.

**Implementation Details:** Independent NgRx feature sketch; existing compatible `@ngrx/store` dependency is required. Register with `provideStore()` and `provideState(adminFeature)` in application or appropriate route providers.

```typescript
import { createActionGroup, createFeature, createReducer, emptyProps, on, props }
  from '@ngrx/store';

export const AdminEvents = createActionGroup({
  source: 'Admin',
  events: {
    Load: emptyProps(),
    Loaded: props<{ openOrders: number }>(),
    Failed: props<{ message: string }>()
  }
});
interface AdminState {
  openOrders: number | null;
  loading: boolean;
  error: string | null;
}
const initialState: AdminState = {
  openOrders: null, loading: false, error: null
};
export const adminFeature = createFeature({
  name: 'admin',
  reducer: createReducer(
    initialState,
    on(AdminEvents.load, state => ({ ...state, loading: true, error: null })),
    on(AdminEvents.loaded, (state, { openOrders }) =>
      ({ ...state, openOrders, loading: false })),
    on(AdminEvents.failed, (state, { message }) =>
      ({ ...state, error: message, loading: false }))
  )
});
```

An application effect, registered with `provideEffects`, maps `load` to its API request and dispatches `loaded`/`failed`; this reducer alone does not fetch. Test failure transitions and selector output, and keep nonserializable HTTP responses, subscriptions, and DOM nodes out of state.

<a id="18-invoices"></a>
### Invoice Management Portal

**Simplest Definition:** An invoice portal manages line items, monetary totals, approvals, and durable invoice documents.

**How to Explain in an Interview:**
> I define currency, rounding, tax rules, and status transitions before building the form because financial correctness is part of the product. The browser can show a preview, but the server recalculates and validates the final invoice and assigns authoritative identifiers. Issued invoices often need immutable snapshots so later catalog changes do not rewrite history. I test rounding boundaries, rejected approval transitions, and failed exports. A printable layout should be deliberate, and payment status should come from verified backend processing rather than a user-controlled route parameter.

**Real-World Analogy or Example:** Changing a product's current price must not alter an invoice already issued to a customer last month.

**Implementation Details:** Independent pure calculation for a **single currency, integer quantity, tax-exclusive, line-rounded demo policy**. Other jurisdictions may require different rules.

```typescript
interface InvoiceLine {
  quantity: number;
  unitCents: number;
  taxBasisPoints: number;
}
export function totals(lines: readonly InvoiceLine[]) {
  let netCents = 0;
  let taxCents = 0;
  for (const line of lines) {
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
        !Number.isSafeInteger(line.unitCents) || line.unitCents < 0 ||
        !Number.isSafeInteger(line.taxBasisPoints) ||
        line.taxBasisPoints < 0 || line.taxBasisPoints > 10000) {
      throw new Error('Invalid invoice line');
    }
    const net = line.quantity * line.unitCents;
    const taxNumerator = net * line.taxBasisPoints;
    if (!Number.isSafeInteger(net) || !Number.isSafeInteger(taxNumerator)) {
      throw new Error('Invoice line exceeds supported range');
    }
    netCents += net;
    taxCents += Math.round(taxNumerator / 10000);
  }
  if (!Number.isSafeInteger(netCents + taxCents)) {
    throw new Error('Invoice total exceeds supported range');
  }
  return { netCents, taxCents, totalCents: netCents + taxCents };
}
```

Unit-test fractional-cent tax and multi-line rounding. Use an appropriate decimal library/server decimal model for broader monetary requirements; `toFixed` formats output but is not a financial calculation policy.

<a id="18-suppliers"></a>
### Supplier Management Portal

**Simplest Definition:** A supplier portal coordinates supplier onboarding, document review, approval, and controlled changes to business details.

**How to Explain in an Interview:**
> I model onboarding as a workflow rather than one giant editable supplier object. A supplier can submit information, a reviewer can request changes, and only an authorized approver can activate the account. Bank-detail changes deserve stronger verification and audit than a contact-name edit. Uploaded documents need size and type checks, malware scanning, and access-controlled storage on the server. The frontend shows validation and progress but cannot certify a file as safe. I test permission failures and resubmission without losing the user's pending form data.

**Real-World Analogy or Example:** A procurement reviewer requests a missing compliance certificate without accidentally approving a new bank account.

**Implementation Details:** Independent document-upload service-body sketch; injected `HttpClient` is `http`. Browser validation is convenience only. The backend revalidates the file, checks ownership, scans it, and marks it pending review.

```typescript
uploadCertificate(supplierId: string, file: File) {
  if (file.type !== 'application/pdf' || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose a PDF no larger than 5 MiB');
  }
  const form = new FormData();
  form.append('certificate', file, file.name);
  return this.http.post<{ documentId: string; status: 'pending-scan' }>(
    `/api/suppliers/${encodeURIComponent(supplierId)}/documents`, form);
}
requestApproval(supplierId: string, version: number) {
  return this.http.post<void>(
    `/api/suppliers/${encodeURIComponent(supplierId)}/submit`, { version });
}
```

Do not set multipart `Content-Type` manually; the browser supplies its boundary. MIME types and extensions can be forged. Downloads require authorization, safe content disposition, and a separate origin or sandboxing strategy when untrusted active content is possible.

<a id="18-dotnet"></a>
### Angular + ASP.NET Core Web API

**Simplest Definition:** Angular supplies the browser UI while ASP.NET Core exposes authenticated, validated API endpoints and durable business operations.

**How to Explain in an Interview:**
> I define the HTTP contract explicitly: routes, request DTOs, response DTOs, validation errors, and pagination. Angular's TypeScript types improve development but do not validate incoming JSON at runtime or enforce backend rules. ASP.NET Core owns authentication, authorization, database access, and transactions. I prefer a same-origin reverse proxy where practical; cross-origin hosting requires a precise CORS and credential policy, not allowing every origin blindly. I test both the frontend request contract and the actual API behavior so mismatched names or status codes are caught before release.

**Real-World Analogy or Example:** An order list requests one page of records; the API selects only the current user's authorized orders and returns a bounded DTO.

**Implementation Details:** Paired client/server contract sketches, not a complete host. Client needs `provideHttpClient()`; server snippet assumes an existing ASP.NET Core application with EF Core, authentication, authorization, a registered `AppDbContext`, and `app.UseAuthentication()`/`app.UseAuthorization()`.

```typescript
// Angular service body; injected HttpClient is `http`.
interface OrderSummary { id: number; totalCents: number; }
listOrders() {
  return this.http.get<OrderSummary[]>('/api/orders');
}
```

```csharp
// ASP.NET Core endpoint fragment; default web JSON policy uses camelCase.
// AppDbContext exposes Orders with Id, TotalCents, OwnerId and CreatedAt.
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;

app.MapGet("/api/orders", async (
    ClaimsPrincipal user, AppDbContext db, CancellationToken cancellation) =>
{
    var ownerId = user.FindFirstValue(ClaimTypes.NameIdentifier);
    if (ownerId is null) return Results.Unauthorized();
    var orders = await db.Orders.AsNoTracking()
        .Where(order => order.OwnerId == ownerId)
        .OrderByDescending(order => order.CreatedAt)
        .ThenBy(order => order.Id)
        .Take(25)
        .Select(order => new { order.Id, order.TotalCents })
        .ToListAsync(cancellation);
    return Results.Ok(orders);
}).RequireAuthorization();
```

Validate that the configured identity provider maps the intended stable subject claim; never take ownership from a user-supplied query parameter. This fixed first-page sketch needs a cursor/page contract for full browsing. Keep connection strings and signing keys on the server.

<a id="18-enterprise"></a>
### Enterprise Application with Azure

**Simplest Definition:** An enterprise Angular application combines a maintainable frontend with managed identity, backend services, observability, and controlled delivery on Azure.

**How to Explain in an Interview:**
> I keep the architecture driven by requirements rather than selecting every cloud service. Angular delivers the UI, an authenticated API owns business operations, and only the server accesses private data stores and secret-bearing integrations. The browser receives public configuration and uses a supported identity flow or a backend-for-frontend session. I design tenant authorization, auditability, request correlation, and release recovery early. Static SPA hosting and server-rendered Angular have different runtime requirements, so I choose and document that model before discussing deployment or capacity.

**Real-World Analogy or Example:** A multi-department procurement portal shares one frontend but enforces department and tenant access for every supplier and invoice request on the API.

**Implementation Details:** Independent public-configuration contract plus a correlation interceptor for an existing app. This is architecture study material only; no Azure workflow or deployment is invoked. Browser configuration contains no service credentials.

```typescript
// Public JSON shape; values are visible to every browser user.
interface PublicConfig {
  apiBase: '/api';
  releaseId: string;
  features: { supplierReview: boolean };
}
```

```typescript
// Independent Angular interceptor; import from @angular/common/http.
import { HttpInterceptorFn } from '@angular/common/http';

export const correlationInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);
  return next(request.clone({
    setHeaders: { 'X-Client-Request-Id': crypto.randomUUID() }
  }));
};
// Register with provideHttpClient(withInterceptors([correlationInterceptor])).
```

The API validates/bounds client correlation values and emits its own authoritative trace context; a client ID is not a trusted identity or a replacement for W3C distributed tracing. For retries, distinguish logical operation IDs from per-request IDs.

```mermaid
flowchart LR
    Browser["Angular SPA: public config only"] --> Ingress["HTTPS ingress + SPA fallback"]
    Ingress --> API["Authenticated API: tenant/resource authorization"]
    API --> Database["Private database"]
    API --> Secrets["Server identity / secret store"]
    API --> Telemetry["Redacted logs and distributed traces"]
```

Hosting choices can include static hosting/CDN for browser output or App Service/container hosting for a server runtime. Configure fallback only for SPA navigation, never API or missing assets. Server-side managed identity and secret stores do not make a browser bundle secret. Test cross-tenant access denial, session expiration, backend failure recovery, and a direct deep link; use synthetic data and the explicit runner assumptions above.
