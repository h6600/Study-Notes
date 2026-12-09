Notes are prepared by Harshal Dhake

<a id="s8-root"></a>
# 8. HTTP CLIENT AND API INTEGRATION

**Topic tree navigation:** Click any node.

<pre>
<a href="#s8-root">8. HTTP CLIENT AND API INTEGRATION</a>
│   │
│   ├── <a href="#s8-1">8.1 HTTP Fundamentals</a>
│   │   ├── <a href="#s8-https">HTTP vs HTTPS</a>
│   │   ├── <a href="#s8-rest">REST API</a>
│   │   ├── <a href="#s8-json">JSON</a>
│   │   ├── <a href="#s8-status">HTTP Status Codes</a>
│   │   ├── <a href="#s8-get">GET</a>
│   │   ├── <a href="#s8-post">POST</a>
│   │   ├── <a href="#s8-put">PUT</a>
│   │   ├── <a href="#s8-patch">PATCH</a>
│   │   └── <a href="#s8-delete">DELETE</a>
│   │
│   ├── <a href="#s8-2">8.2 Angular HttpClient</a>
│   │   ├── <a href="#s8-provide">provideHttpClient()</a>
│   │   ├── <a href="#s8-client">HttpClient Service</a>
│   │   ├── <a href="#s8-get-request">GET Requests</a>
│   │   ├── <a href="#s8-post-request">POST Requests</a>
│   │   ├── <a href="#s8-update-request">PUT/PATCH Requests</a>
│   │   ├── <a href="#s8-delete-request">DELETE Requests</a>
│   │   ├── <a href="#s8-headers">Request Headers</a>
│   │   ├── <a href="#s8-query">Query Parameters</a>
│   │   └── <a href="#s8-typed">Typed API Responses</a>
│   │
│   ├── <a href="#s8-3">8.3 HTTP Interceptors</a>
│   │   ├── <a href="#s8-functional">Functional Interceptors</a>
│   │   ├── <a href="#s8-auth">Authentication Interceptor</a>
│   │   ├── <a href="#s8-error-interceptor">Error Interceptor</a>
│   │   ├── <a href="#s8-loading-interceptor">Loading Interceptor</a>
│   │   └── <a href="#s8-retry-logic">Retry Logic</a>
│   │
│   └── <a href="#s8-4">8.4 API Error Handling</a>
│       ├── <a href="#s8-http-error">HttpErrorResponse</a>
│       ├── <a href="#s8-catch">catchError</a>
│       ├── <a href="#s8-timeout">Timeout Handling</a>
│       ├── <a href="#s8-retry-strategy">Retry Strategies</a>
│       ├── <a href="#s8-global">Global Error Handling</a>
│       └── <a href="#s8-ui-states">Loading and Error States</a>
│
</pre>

> Independent examples, not a runnable application. Endpoints are illustrative server contracts.
> Standalone bootstrap uses `provideHttpClient()`. “HTTP member fragment” means code inside
> an injectable service or component with `private readonly http = inject(HttpClient)`:
> import `inject` from `@angular/core` and `HttpClient` from `@angular/common/http`.
> Each such example uses `User = { id: string; name: string }`, declared locally or imported
> from an application model. Additional imports are shown. Service methods return Observables;
> consumers must subscribe with a visible error path or use the state pattern at the end.
> No example requires installing packages or creating an application for these notes.

**Simplest Definition:** HTTP integration exchanges requests and responses with a server and makes their success, delay, and failure explicit in the UI.

**How to Explain in an Interview:**
> I start with the API contract: resource URLs, method semantics, payloads, and failure responses. Angular HttpClient gives observable requests and typed development ergonomics, while interceptors handle carefully scoped cross-cutting concerns. I still validate untrusted response data because generic types are not runtime checks. Loading, empty, success, and error states belong in the feature design. Retry and cancellation need particular care because cancelling a browser request does not undo a write already committed by the server.

**Real-World Analogy or Example:** A customer screen loads account data, shows a retry message during an outage, and avoids blindly resubmitting a payment.

**Implementation Details:** Independent application configuration:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient()]
};
```

```mermaid
flowchart LR
    Component["UI: loading / data / error"] --> API["API service"]
    API --> Interceptors["Functional interceptor chain"]
    Interceptors --> Server["HTTPS server"]
    Server --> Validation["Response / runtime validation"]
    Validation --> Component
    Server --> Failure["Typed error handling"]
    Failure --> Component
```

<a id="s8-1"></a>
## 8.1 HTTP Fundamentals

**Simplest Definition:** HTTP defines request methods, headers, response status codes, and message bodies for client-server communication.

**How to Explain in an Interview:**
> I describe HTTP as a request-response protocol with explicit semantics rather than just a way to send JSON. The method indicates intent, headers carry metadata and conditions, status codes summarize outcomes, and the body carries a representation when appropriate. Safe reads and idempotent operations matter for caching and retries. HTTP itself does not define application authorization or guarantee business success, so I interpret both transport status and the endpoint's documented contract.

**Real-World Analogy or Example:** Updating an order with an old version should report a conflict rather than silently overwrite another user's edit.

**Implementation Details:** Independent CLI request; assumes the example server exists:

```powershell
Invoke-WebRequest -UseBasicParsing -Method Put -Uri 'https://api.example.com/orders/42' -ContentType 'application/json' -Headers @{ 'If-Match' = '"version-7"' } -Body '{"status":"approved"}'
```

This PowerShell command performs a real write if pointed at a live server; it is documentation, not a command to run here. The server must implement ETag preconditions; the header alone does not provide concurrency control.

<a id="s8-https"></a>
### HTTP vs HTTPS

**Simplest Definition:** HTTPS carries HTTP over TLS, protecting transport confidentiality, integrity, and authenticated server identity.

**How to Explain in an Interview:**
> HTTPS encrypts traffic in transit and helps the browser verify the server it is talking to. Plain HTTP does not provide those protections, so credentials and sensitive data must not travel over it in production. HTTPS does not make an application trustworthy, authorize a user, or hide data from the endpoints themselves. I use valid certificates and secure deployment settings, and avoid mixed-content requests from an HTTPS page. Local development exceptions should not leak into production configuration.

**Real-World Analogy or Example:** A login page sends credentials through an encrypted connection rather than an observable plain-text network hop.

**Implementation Details:** Independent browser API call configuration:

```typescript
export const apiBase = 'https://api.example.com';
// An HttpClient service can request `${apiBase}/users`.
// Same-origin '/api' also uses HTTPS when the hosting page uses HTTPS.
```

Do not disable certificate checks or place passwords/tokens in query strings. TLS does not solve XSS, CSRF, CORS policy, or insecure token storage.

<a id="s8-rest"></a>
### REST API

**Simplest Definition:** A REST-style API exposes resources through representations and standard HTTP semantics.

**How to Explain in an Interview:**
> I model resources with stable URLs and use methods consistently, such as GET to retrieve a representation and POST to create a subordinate resource. REST also includes architectural constraints such as stateless interactions and a uniform interface; an API returning JSON is not automatically fully RESTful. In practice I follow the documented contract rather than arguing over labels. Resource-oriented APIs work well for CRUD, while complex workflows may benefit from explicit domain operations with clear semantics.

**Real-World Analogy or Example:** An order collection accepts a new order and returns its identity and location.

**Implementation Details:** Independent HTTP member fragment; server creates IDs:

```typescript
createOrder(itemIds: readonly string[]) {
  return this.http.post<{ id: string }>('/api/orders', { itemIds }, {
    observe: 'response'
  });
}
```

The full response exposes status and `Location` when present. Cross-origin access to non-safelisted response headers requires appropriate server CORS exposure.

<a id="s8-json"></a>
### JSON

**Simplest Definition:** JSON is a text representation for objects, arrays, strings, numbers, booleans, and null.

**How to Explain in an Interview:**
> JSON is a wire format, not a JavaScript class instance. Dates arrive as strings, methods and undefined are not representable, and large integers can exceed JavaScript's safe numeric range. HttpClient normally parses JSON for me, but a TypeScript response type does not validate the parsed structure. I model wire DTOs explicitly and convert them into domain values when needed. This adds mapping code but prevents accidental assumptions about dates, precision, and trusted object shapes.

**Real-World Analogy or Example:** An invoice timestamp must be converted from ISO text before date arithmetic.

**Implementation Details:** Independent validated conversion:

```typescript
export function parseCreatedAt(raw: unknown): Date {
  if (typeof raw !== 'string') throw new Error('Expected ISO timestamp text');
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid timestamp');
  return date;
}
```

This checks date parseability, not a strict ISO grammar. Represent large identifiers as strings rather than risking numeric precision loss.

<a id="s8-status"></a>
### HTTP Status Codes

**Simplest Definition:** Status codes categorize how a server handled a request.

**How to Explain in an Interview:**
> I distinguish successful transport outcomes from the business meaning of a response. Two hundred means a successful response, while two hundred and one commonly identifies creation and two hundred and four means no body. Four hundred-level responses usually require a client or user change, and five hundred-level responses indicate server-side failure. Authentication, permission, missing-resource, and conflict responses need different UX. I avoid retrying every non-success status because many failures will not improve without corrective action.

**Real-World Analogy or Example:** A 409 on an edited record asks the user to reconcile changes instead of repeatedly resending stale data.

**Implementation Details:** Independent status-to-message function:

```typescript
export function statusMessage(status: number): string {
  switch (status) {
    case 401: return 'Your session needs attention. Sign in again.';
    case 403: return 'You do not have permission for this action.';
    case 404: return 'This resource was not found.';
    case 409: return 'The record changed. Reload and review your changes.';
    case 429: return 'Too many requests. Wait before retrying.';
    default: return 'The request failed. Please try again later.';
  }
}
```

Status `0` in Angular is not an HTTP response code; investigate connectivity, browser blocking, or similar transport-level failures.

<a id="s8-get"></a>
### GET

**Simplest Definition:** GET retrieves a representation and should not request a state-changing operation.

**How to Explain in an Interview:**
> GET is intended to be safe and idempotent, making it suitable for reads, caching, and controlled retries. It may still produce incidental effects such as access logs, but it should not perform actions like charging a card. Parameters commonly live in the path or query rather than a request body. Responses may be cacheable under HTTP rules, so sensitive data and freshness need deliberate headers. I never assume repeated subscriptions will share a single Angular HTTP request.

**Real-World Analogy or Example:** Opening a product page retrieves its current description without reserving stock.

**Implementation Details:** Independent HTTP member fragment:

```typescript
getProduct(id: string) {
  return this.http.get<{ id: string; stock: number }>(
    `/api/products/${encodeURIComponent(id)}`
  );
}
```

Path encoding protects URL structure, not authorization. A GET request must still be permitted to see the requested product or private record.

<a id="s8-post"></a>
### POST

**Simplest Definition:** POST asks the target resource to process a submitted representation, commonly creating a new resource.

**How to Explain in an Interview:**
> POST is commonly used for creation and domain commands, but its exact semantics come from the endpoint contract. It is not inherently idempotent: resending a request after a timeout may create a duplicate even if the first response was lost. For critical operations I use a server-supported idempotency key and keep the same key across retries of the same logical operation. Disabling a button helps UX but does not solve duplicates across network retries or browser sessions.

**Real-World Analogy or Example:** A payment attempt needs deduplication so a lost response does not trigger a second charge.

**Implementation Details:** Independent HTTP member fragment; server must implement the key contract:

```typescript
createPayment(amountMinor: number, operationKey: string) {
  return this.http.post<{ paymentId: string }>('/api/payments',
    { amountMinor },
    { headers: { 'Idempotency-Key': operationKey } }
  );
}
```

Generate and persist the key per logical payment attempt, not per retry. Never log card data or authentication secrets.

<a id="s8-put"></a>
### PUT

**Simplest Definition:** PUT creates or replaces the representation at a known target URL according to the server's contract.

**How to Explain in an Interview:**
> PUT expresses replacement at a known resource URI and is idempotent in intended effect. Repeating the same request should leave the target in the same state, although responses and incidental logs can differ. I send the complete writable representation expected by the endpoint rather than assuming omitted fields remain unchanged. For concurrent editing I use a version or ETag precondition. Idempotency helps retries, but a stale replacement can still overwrite another person's changes without concurrency control.

**Real-World Analogy or Example:** Replace a user's complete notification preferences document while checking its current version.

**Implementation Details:** Independent HTTP member fragment:

```typescript
replacePreferences(id: string, value: { email: boolean; sms: boolean }, etag: string) {
  return this.http.put<void>(
    `/api/users/${encodeURIComponent(id)}/preferences`, value,
    { headers: { 'If-Match': etag } }
  );
}
```

Handle `412 Precondition Failed` or the API's documented conflict response with a reload-and-review flow.

<a id="s8-patch"></a>
### PATCH

**Simplest Definition:** PATCH applies a partial modification described in a server-defined patch format.

**How to Explain in an Interview:**
> I use PATCH for partial changes when the API defines what omission, null, and individual operations mean. A plain partial JSON object, JSON Merge Patch, and JSON Patch are different contracts. PATCH is not automatically idempotent: setting a name can be, while incrementing a balance may not be. I use the correct media type and concurrency controls, and I avoid blindly sending the entire form value because that can update fields the user never intended to change.

**Real-World Analogy or Example:** Change only a profile's display name without replacing contact preferences.

**Implementation Details:** Independent HTTP member fragment for a server explicitly supporting JSON Merge Patch:

```typescript
rename(id: string, name: string) {
  return this.http.patch<User>(
    `/api/users/${encodeURIComponent(id)}`,
    { name },
    { headers: { 'Content-Type': 'application/merge-patch+json' } }
  );
}
```

In Merge Patch, null commonly removes a member; do not assume it simply means “leave unchanged.”

<a id="s8-delete"></a>
### DELETE

**Simplest Definition:** DELETE requests removal of the target resource's association with its current functionality.

**How to Explain in an Interview:**
> DELETE is idempotent in intended effect, so removing an already removed resource does not need to recreate or change anything further. The server may return a different status for repeated calls, such as 204 first and 404 later. The operation may mean soft deletion or scheduled deletion rather than immediate physical erasure. I confirm destructive intent when appropriate and update the UI after the documented success outcome, preserving a visible recovery path on failure.

**Real-World Analogy or Example:** Removing a saved address hides it from future checkout choices even if an audit record remains.

**Implementation Details:** Independent HTTP member fragment:

```typescript
deleteAddress(id: string) {
  return this.http.delete<void>(`/api/addresses/${encodeURIComponent(id)}`);
}
```

For `202 Accepted`, show deletion as pending and follow the server's completion mechanism rather than claiming it has finished.

<a id="s8-2"></a>
## 8.2 Angular HttpClient

**Simplest Definition:** HttpClient is Angular's injectable HTTP API, returning observable response streams.

**How to Explain in an Interview:**
> I configure HttpClient through provideHttpClient and keep endpoint details inside focused API services. Its observables are normally cold: subscribing dispatches a request, and separate subscriptions can produce separate requests. Unsubscribing cancels client-side interest and usually aborts the underlying transport, but cannot undo server work. I let features decide how to render loading and errors, while interceptors handle shared concerns. Generic response types help consumers but do not validate actual server JSON.

**Real-World Analogy or Example:** A users API service hides URL construction while a page owns retry buttons and selection state.

**Implementation Details:** Independent API service:

```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
export interface User { id: string; name: string; }
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  list() { return this.http.get<readonly User[]>('/api/users'); }
}
```

Register `provideHttpClient()` once at the application boundary; return the Observable instead of subscribing invisibly inside `list()`.

<a id="s8-provide"></a>
### provideHttpClient()

**Simplest Definition:** `provideHttpClient()` registers HttpClient and optional HTTP features in an environment injector.

**How to Explain in an Interview:**
> In a standalone app I configure HTTP with provideHttpClient in bootstrap or application configuration. Feature functions opt into behavior such as functional interceptors. This differs from importing a template directive: it configures DI infrastructure. I normally register the client at the root and avoid accidental child reconfiguration that changes interceptor behavior. Existing module-based applications can still use their established setup, but I do not mix several registration styles without understanding their scope and ordering.

**Real-World Analogy or Example:** The application installs one HTTP pipeline that all root API services use.

**Implementation Details:** Independent app configuration with an identity interceptor:

```typescript
import { ApplicationConfig } from '@angular/core';
import {
  HttpInterceptorFn, provideHttpClient, withInterceptors
} from '@angular/common/http';
const passThrough: HttpInterceptorFn = (request, next) => next(request);
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([passThrough]))]
};
```

The pass-through demonstrates registration only. Replace it with actual narrowly scoped behavior rather than keeping redundant middleware.

<a id="s8-client"></a>
### HttpClient Service

**Simplest Definition:** The HttpClient service constructs requests and emits parsed bodies, full responses, or request events.

**How to Explain in an Interview:**
> I inject HttpClient into API services and choose the response mode that matches the endpoint. The default emits a parsed body, observe response includes headers and status, and responseType text handles non-JSON responses. These options affect TypeScript overloads, so literal types matter when options are extracted into variables. The request starts on subscription and normally completes after the response. I avoid nested subscriptions by returning requests and composing them with operators.

**Real-World Analogy or Example:** A report endpoint returns CSV text rather than JSON.

**Implementation Details:** Independent HTTP member fragment:

```typescript
downloadCsv() {
  const options = { responseType: 'text' as const, observe: 'response' as const };
  return this.http.get('/api/reports/sales.csv', options);
}
```

This yields `HttpResponse<string>`, whose body can be null. Choose `blob` for binary downloads and manage any created object URLs explicitly.

<a id="s8-get-request"></a>
### GET Requests

**Simplest Definition:** An Angular GET request returns an Observable of the endpoint's response representation.

**How to Explain in an Interview:**
> I build GET requests in an API service and consume them through a view-state stream or a destruction-aware subscription. For URL-driven detail screens, switchMap replaces older requests when the ID changes so late responses do not overwrite the current page. I handle errors inside the inner stream if future IDs should still load after one failure. Caching is a separate policy; storing an Observable reference alone does not make repeated subscriptions share a response.

**Real-World Analogy or Example:** Rapidly selecting users shows only the final selected user's details.

**Implementation Details:** Component member fragment; imports `catchError`, `map`, `of`, `switchMap` from `rxjs`; assumes `id$` emits validated strings and `http` is injected:

```typescript
readonly userState$ = this.id$.pipe(
  switchMap(id => this.http.get<User>(`/api/users/${encodeURIComponent(id)}`).pipe(
    map(user => ({ kind: 'ready' as const, user })),
    catchError(() => of({
      kind: 'error' as const, message: 'User could not be loaded.'
    }))
  ))
);
```

Consume with `AsyncPipe` and render the error branch. Add an inner loading emission if needed, as in the final topic.

<a id="s8-post-request"></a>
### POST Requests

**Simplest Definition:** Angular's `post()` sends a request body and emits the created or processed result.

**How to Explain in an Interview:**
> I pass a plain object for a JSON body and let HttpClient serialize it. The API response often differs from the submitted form, so I model creation input and output separately. The caller should show saving state, prevent accidental duplicate interactions, and handle failure without clearing entered data. I do not automatically retry creation requests because an uncertain response may hide a successful server write. Important commands need server-side idempotency or a reconciliation endpoint.

**Real-World Analogy or Example:** Creating a user sends a name and receives a server-generated ID.

**Implementation Details:** Independent HTTP member fragment:

```typescript
createUser(input: { name: string }) {
  return this.http.post<User>('/api/users', input);
}
```

Do not `JSON.stringify` ordinary object bodies unnecessarily. For `FormData`, do not manually set a multipart boundary; the browser supplies the correct content type.

<a id="s8-update-request"></a>
### PUT/PATCH Requests

**Simplest Definition:** Angular exposes `put()` for replacement and `patch()` for contract-defined partial updates.

**How to Explain in an Interview:**
> I choose PUT or PATCH from the server contract rather than from how many fields happen to be on the form. PUT generally sends the complete writable representation, while PATCH sends a partial change in a documented format. I keep request types narrow so clients cannot accidentally update server-managed fields. For editing shared records, optimistic concurrency is as important as method choice. A successful response should update the view from the authoritative server result when normalization is possible.

**Real-World Analogy or Example:** A profile editor replaces all writable preferences but a quick rename only changes the name.

**Implementation Details:** Independent HTTP member fragments for a server accepting partial JSON:

```typescript
replaceUser(id: string, input: { name: string }) {
  return this.http.put<User>(`/api/users/${encodeURIComponent(id)}`, input);
}
patchUserName(id: string, input: { name: string }) {
  return this.http.patch<User>(`/api/users/${encodeURIComponent(id)}`, input);
}
```

These method signatures deliberately exclude `id` from writable input. Add version preconditions when the API supports them.

<a id="s8-delete-request"></a>
### DELETE Requests

**Simplest Definition:** Angular's `delete()` requests deletion and emits the server's documented response type.

**How to Explain in an Interview:**
> I use a void response for endpoints that confirm deletion without a body and observe the full response when I need status distinctions. The UI can wait for confirmation or optimistically remove an item with rollback on failure. Waiting is simpler and safer for many business screens; optimistic updates feel faster but require conflict and failure design. I do not ignore an error and leave an item looking deleted when the server rejected the operation.

**Real-World Analogy or Example:** A saved-search row disappears only after deletion is confirmed, otherwise a visible message explains why it remains.

**Implementation Details:** Independent HTTP member fragment:

```typescript
removeUser(id: string) {
  return this.http.delete<void>(`/api/users/${encodeURIComponent(id)}`, {
    observe: 'response'
  });
}
```

The consuming handler must distinguish a completed `204` from asynchronous `202` if the server supports both. Do not retry destructive operations without understanding the endpoint semantics.

<a id="s8-headers"></a>
### Request Headers

**Simplest Definition:** Headers carry request metadata such as content negotiation, authorization, and conditional update information.

**How to Explain in an Interview:**
> I add only headers required by the endpoint and remember that HttpHeaders is immutable: set and append return a new instance. Content-Type describes the submitted representation, while Accept describes preferred response formats. Authentication headers belong in a carefully scoped interceptor rather than being repeated everywhere. On cross-origin calls, custom headers can trigger preflight requests, and CORS must be configured by the server. Adding Access-Control-Allow-Origin to a client request does not grant browser permission.

**Real-World Analogy or Example:** An API requires a specific version in Accept without changing every resource URL.

**Implementation Details:** Independent HTTP member fragment:

```typescript
// import { HttpHeaders } from '@angular/common/http';
listVersioned() {
  const headers = new HttpHeaders()
    .set('Accept', 'application/vnd.example.users.v2+json');
  return this.http.get<readonly User[]>('/api/users', { headers });
}
```

Never attach authorization to arbitrary third-party URLs. Avoid overriding browser-managed headers such as Host or multipart boundaries.

<a id="s8-query"></a>
### Query Parameters

**Simplest Definition:** HttpClient query parameters serialize optional request inputs into the URL.

**How to Explain in an Interview:**
> I use the params option rather than manually concatenating question marks and escaped values. HttpParams is immutable, so I retain the returned object after each change. Set replaces a value, while append supports repeated keys when the server expects them. I omit absent filters intentionally and validate pagination and sorting on the server. Queries are visible in URLs and logs, so they are not appropriate for secrets even when the request uses HTTPS.

**Real-World Analogy or Example:** A user list requests page two with two selected roles.

**Implementation Details:** Independent HTTP member fragment:

```typescript
// import { HttpParams } from '@angular/common/http';
searchUsers(query: string) {
  const params = new HttpParams()
    .set('q', query).set('page', 2)
    .append('role', 'editor').append('role', 'reviewer');
  return this.http.get<readonly User[]>('/api/users', { params });
}
```

Confirm whether the server expects repeated keys, comma-separated values, or another array encoding.

<a id="s8-typed"></a>
### Typed API Responses

**Simplest Definition:** Response generics describe expected TypeScript shapes but do not check incoming data at runtime.

**How to Explain in an Interview:**
> HttpClient.get of User tells the compiler what I expect, not what the server actually returned. At an untrusted boundary I request unknown and validate required fields before exposing domain data. This catches schema drift and malformed values early, at the cost of parsing code or a schema library. I keep wire types distinct when the server uses strings for dates or large numbers. Validation failures should flow into visible feature error handling rather than produce partially initialized objects.

**Real-World Analogy or Example:** A backend change returning numeric IDs is rejected instead of silently breaking route construction.

**Implementation Details:** Independent parser and HTTP member usage:

```typescript
type User = { id: string; name: string };
export function parseUser(raw: unknown): User {
  if (typeof raw !== 'object' || raw === null ||
      !('id' in raw) || typeof raw.id !== 'string' ||
      !('name' in raw) || typeof raw.name !== 'string') {
    throw new Error('Invalid user response');
  }
  return { id: raw.id, name: raw.name };
}
// In an HTTP service, import map from 'rxjs':
// return this.http.get<unknown>('/api/users/42').pipe(map(parseUser));
```

This parser validates only the fields it returns, not every possible business invariant.

<a id="s8-3"></a>
## 8.3 HTTP Interceptors

**Simplest Definition:** Interceptors compose request and response middleware around HttpClient's backend.

**How to Explain in an Interview:**
> I use interceptors for shared transport policies such as scoped authentication, correlation IDs, and consistent telemetry. Functional interceptors form an ordered chain, so placement matters for retries and loading counters. Requests are immutable and must be cloned to change headers or options; nested body objects are not automatically deeply immutable. I keep business-specific recovery in API services or features. An interceptor that swallows errors or retries every write makes debugging and correctness much worse.

**Real-World Analogy or Example:** A common pipeline adds a trace identifier while each feature decides how to explain its own failure.

**Implementation Details:** Independent registration fragment; referenced interceptors must be exported from the indicated file:

```typescript
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor, errorInterceptor } from './http-interceptors';
export const httpProvider =
  provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]));
```

Requests pass left to right; responses unwind through the chain. Register once at the intended environment scope.

<a id="s8-functional"></a>
### Functional Interceptors

**Simplest Definition:** A functional interceptor takes an immutable request and a next handler, then returns the response-event Observable.

**How to Explain in an Interview:**
> I write functional interceptors as small, composable functions with explicit registration order. They can inject dependencies synchronously and use operators on the returned event stream. Cloning preserves immutability when changing a request. Because interceptors can run again on retry, their behavior should be safe to repeat and should not mutate a shared body object. I avoid logging raw request or response content because a generally useful diagnostic hook can otherwise leak credentials or personal data.

**Real-World Analogy or Example:** Add a consistent client-platform header to first-party API requests.

**Implementation Details:** Independent interceptor:

```typescript
import { HttpInterceptorFn } from '@angular/common/http';
export const platformHeader: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);
  return next(request.clone({ setHeaders: { 'X-Client-Platform': 'web' } }));
};
```

This relative-only allowlist deliberately excludes external URLs. Cross-origin custom headers require server CORS support.

<a id="s8-auth"></a>
### Authentication Interceptor

**Simplest Definition:** An authentication interceptor attaches credentials only to the API requests intended to receive them.

**How to Explain in an Interview:**
> I centralize credential attachment but strictly scope it to known API destinations. Blindly attaching a bearer token to every HttpClient request can leak it to third-party services. The token source should be an explicit session service, not an assumption that localStorage is always safe or available during rendering. Cookie-based sessions need a separate CSRF and credentials policy. Refresh flows require single-flight coordination and loop prevention; an interceptor never replaces server-side authentication and resource authorization.

**Real-World Analogy or Example:** The company API receives a session token while a public map service does not.

**Implementation Details:** Independent bearer interceptor; `SessionToken.current()` returns `string | null` from an application-defined memory-backed session source:

```typescript
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { SessionToken } from './session-token';
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const tokens = inject(SessionToken);
  if (!request.url.startsWith('/api/')) return next(request);
  const token = tokens.current();
  return next(token ? request.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  }) : request);
};
```

Allow only HTTPS trusted origins if absolute API URLs are supported; compare parsed origins rather than unsafe string prefixes.

<a id="s8-error-interceptor"></a>
### Error Interceptor

**Simplest Definition:** An error interceptor observes or translates shared HTTP failures while preserving a failure signal for callers.

**How to Explain in an Interview:**
> I use an error interceptor to record sanitized transport diagnostics or apply a narrow cross-cutting policy. The feature still needs the failure to render a meaningful message. Returning an empty array, EMPTY, or a fake success can make users believe an operation succeeded or that no data exists. I normally rethrow after reporting. I also avoid duplicate global toasts for every failed request, especially when a screen issues several parallel calls and can present one coherent recovery message.

**Real-World Analogy or Example:** Record a failed request's status without hiding the profile editor's save failure.

**Implementation Details:** Independent interceptor:

```typescript
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
export const errorInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(catchError((error: unknown) => {
    if (error instanceof HttpErrorResponse) {
      console.error('HTTP request failed', {
        method: request.method, status: error.status
      });
    }
    return throwError(() => error);
  }));
```

The consuming feature must render a message. Avoid including raw URLs with personal query data or raw response bodies in telemetry.

<a id="s8-loading-interceptor"></a>
### Loading Interceptor

**Simplest Definition:** A loading interceptor tracks active requests and releases that state on success, error, or cancellation.

**How to Explain in an Interview:**
> A global boolean fails when requests overlap: one request finishing can hide the spinner while another is still running. I use an active counter and finalize for every termination path. Defer ensures the counter increments per subscription rather than once when a stream is built. Global activity is useful for shell feedback, but individual screens still need local loading states and background polling should often opt out. Retry placement determines whether the counter represents attempts or one logical operation.

**Real-World Analogy or Example:** A dashboard spinner stays active until both user and permissions requests finish.

**Implementation Details:** Independent state service and interceptor:

```typescript
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { defer, finalize } from 'rxjs';
@Injectable({ providedIn: 'root' })
export class HttpActivity {
  private readonly count = signal(0);
  readonly busy = computed(() => this.count() > 0);
  start() { this.count.update(n => n + 1); }
  finish() { this.count.update(n => n - 1); }
}
export const loadingInterceptor: HttpInterceptorFn = (request, next) => {
  const activity = inject(HttpActivity);
  return defer(() => {
    activity.start();
    return next(request).pipe(finalize(() => activity.finish()));
  });
};
```

Bind a shell indicator to `activity.busy()`. Keep start/finish balanced and consider a context-token opt-out for background requests.

<a id="s8-retry-logic"></a>
### Retry Logic

**Simplest Definition:** Retry logic resubscribes to a failed request under a bounded policy.

**How to Explain in an Interview:**
> A retry sends another HTTP request; it is not just waiting for the original one. I restrict automatic retries to operations and statuses that are safe and plausibly transient. GET requests can often retry selected gateway failures, while POST may require server-supported idempotency. I bound attempt counts and delay them to avoid amplifying an outage. Authentication, validation, and permission errors normally need a different action. After the retry budget is exhausted, the original failure must still reach a visible recovery state.

**Real-World Analogy or Example:** A product read retries a brief 503 outage twice, then offers the user a retry button.

**Implementation Details:** Independent GET-only interceptor:

```typescript
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';
export const retryReads: HttpInterceptorFn = (request, next) => {
  if (request.method !== 'GET') return next(request);
  return next(request).pipe(retry({
    count: 2,
    delay: (error: unknown, attempt) =>
      error instanceof HttpErrorResponse && [502, 503, 504].includes(error.status)
        ? timer(250 * 2 ** (attempt - 1))
        : throwError(() => error)
  }));
};
```

This is a small illustrative policy, not production overload protection. Consider jitter, Retry-After, cancellation, and total latency budgets.

<a id="s8-4"></a>
## 8.4 API Error Handling

**Simplest Definition:** API error handling turns transport, protocol, and payload failures into recoverable application outcomes.

**How to Explain in an Interview:**
> I handle errors at the layer that has enough context to act. A transport layer can classify or log failures, an API boundary can validate payloads, and a feature can decide whether to retry, show a conflict, or preserve a draft. I distinguish empty successful data from failure and avoid returning success-shaped placeholders. Cancellation is not necessarily a user-visible error. The trade-off is keeping error handling consistent without moving all domain-specific recovery into one oversized global interceptor.

**Real-World Analogy or Example:** A missing invoice, expired session, and unavailable server each lead to different recovery guidance.

**Implementation Details:** Independent UI error classification:

```typescript
import { HttpErrorResponse } from '@angular/common/http';
export function requestMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Unexpected response. Try again.';
  if (error.status === 0) return 'Cannot reach the service. Check connectivity and retry.';
  if (error.status === 404) return 'The requested record no longer exists.';
  if (error.status === 409) return 'The record changed. Reload before saving.';
  return 'The service request failed. Please retry.';
}
```

Show this message in the feature; separately record sanitized diagnostics needed for support.

<a id="s8-http-error"></a>
### HttpErrorResponse

**Simplest Definition:** `HttpErrorResponse` carries Angular HTTP failure metadata, including status and an untrusted error payload.

**How to Explain in an Interview:**
> I narrow unknown errors with instanceof HttpErrorResponse before using HTTP-specific fields. A nonzero status describes an HTTP response, while status zero often indicates a network or browser-level problem and does not prove the user is offline. The error body is untrusted and may have different shapes, so I do not assume a message property is safe or meaningful. Parsing failures can also appear as HTTP errors even when the server status itself looked successful.

**Real-World Analogy or Example:** A proxy returns HTML where JSON was expected, so the client reports an invalid response rather than pretending the list is empty.

**Implementation Details:** Independent classification function:

```typescript
import { HttpErrorResponse } from '@angular/common/http';
export function classify(error: unknown): 'transport' | 'http' | 'unexpected' {
  if (!(error instanceof HttpErrorResponse)) return 'unexpected';
  return error.status === 0 ? 'transport' : 'http';
}
```

Use the category for UX and telemetry, not as a definitive root-cause diagnosis. Never trust `error.error` without validating its schema.

<a id="s8-catch"></a>
### catchError

**Simplest Definition:** `catchError` replaces a failed Observable with a deliberate fallback stream or a rethrown failure.

**How to Explain in an Interview:**
> CatchError changes stream behavior, so its placement matters. Inside switchMap it can recover one failed request while allowing future user actions; outside it may replace and complete the entire action stream. I return an explicit error-state value when the UI is meant to recover, or rethrow when a higher layer should decide. I do not return an empty array merely to stop an error because that confuses failure with a valid empty result.

**Real-World Analogy or Example:** A search field remains usable after one search request fails.

**Implementation Details:** HTTP member fragment; import `catchError`, `map`, `of` from `rxjs`:

```typescript
loadState() {
  return this.http.get<readonly User[]>('/api/users').pipe(
    map(users => ({ kind: 'ready' as const, users })),
    catchError(() => of({
      kind: 'error' as const,
      message: 'Users could not be loaded. Please retry.'
    }))
  );
}
```

The template must render the `error` branch. This fallback is an honest UI state, not a fabricated API success.

<a id="s8-timeout"></a>
### Timeout Handling

**Simplest Definition:** Timeout handling stops waiting after a defined period and reports that the operation's outcome may be unknown.

**How to Explain in an Interview:**
> I set time budgets appropriate to the operation instead of allowing an indefinite spinner. RxJS timeout bounds observable waiting and produces a TimeoutError, which I distinguish from ordinary HTTP responses. The timeout does not prove the server failed to process a write. For a payment or order I may need to query operation status before resubmitting. A user-friendly timeout message should describe the uncertainty and safe next step rather than encouraging duplicate actions.

**Real-World Analogy or Example:** A slow profile read can be retried; a timed-out payment must be reconciled first.

**Implementation Details:** HTTP member fragment; imports from `rxjs`:

```typescript
// import { TimeoutError, catchError, of, timeout, map } from 'rxjs';
loadWithBudget() {
  return this.http.get<User>('/api/users/me').pipe(
    timeout(5000),
    map(user => ({ kind: 'ready' as const, user })),
    catchError((error: unknown) => of({
      kind: 'error' as const,
      message: error instanceof TimeoutError
        ? 'The service took too long. Retry this read.'
        : 'Profile could not be loaded.'
    }))
  );
}
```

Render the message visibly. With progress-event streams, define whether the budget is for the first event, inactivity, or the whole operation.

<a id="s8-retry-strategy"></a>
### Retry Strategies

**Simplest Definition:** A retry strategy defines which failures to repeat, how long to wait, and when to stop.

**How to Explain in an Interview:**
> I design retries around operation semantics, not just status codes. Bounded exponential backoff with jitter reduces synchronized retry storms, while Retry-After should be honored where applicable. A total deadline prevents a sequence of individually reasonable retries from taking too long. I do not stack independent retry layers because their attempt counts multiply. Writes need idempotency guarantees or reconciliation, and exhausted retries still become a visible failure with an intentional manual recovery option.

**Real-World Analogy or Example:** Thousands of clients recovering from a gateway outage spread their next read attempts over time.

**Implementation Details:** Independent reusable read policy helper; use only for safe operations:

```typescript
import { HttpErrorResponse } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';
export const retryTransientRead = () => retry({
  count: 3,
  delay: (error: unknown, attempt: number) => {
    if (!(error instanceof HttpErrorResponse) ||
        ![502, 503, 504].includes(error.status)) {
      return throwError(() => error);
    }
    const ceiling = Math.min(4000, 300 * 2 ** (attempt - 1));
    return timer(Math.random() * ceiling);
  }
});
```

This helper excludes 429 intentionally; production support should parse Retry-After and enforce a total budget. Do not combine with another automatic retry interceptor.

<a id="s8-global"></a>
### Global Error Handling

**Simplest Definition:** Global error handling provides a final safety net and shared reporting, not a replacement for contextual request recovery.

**How to Explain in an Interview:**
> I handle expected request failures in the feature or API stream and reserve Angular's ErrorHandler for unexpected uncaught errors. A global handler can publish a generic visible failure and send sanitized diagnostics, but it should not expose stack traces or reset every form. HTTP interceptors are a better transport-wide hook when needed. The trade-off is avoiding both silent failures and duplicate notifications; reporting ownership should be clear so one failing request does not create several competing alerts.

**Real-World Analogy or Example:** An unexpected rendering exception activates a shell warning, while an invalid password stays a sign-in form error.

**Implementation Details:** Independent global safety net:

```typescript
import { ErrorHandler, Injectable, inject, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class UnexpectedErrorNotice { readonly message = signal(''); }
@Injectable()
export class AppErrors implements ErrorHandler {
  private readonly notice = inject(UnexpectedErrorNotice);
  handleError(_error: unknown) {
    this.notice.message.set('An unexpected error occurred. Reload if the page stops responding.');
    console.error('Unexpected application error'); // Add redacted telemetry in production.
  }
}
export const errorProvider = { provide: ErrorHandler, useClass: AppErrors };
```

Register `errorProvider`; the shell must inject `UnexpectedErrorNotice` and render `message()` in an alert. This cannot recover every fatal bootstrap failure.

<a id="s8-ui-states"></a>
### Loading and Error States

**Simplest Definition:** Explicit request states distinguish waiting, successful data, empty results, and recoverable failure.

**How to Explain in an Interview:**
> I model request state explicitly instead of combining several booleans that can contradict each other. Each load emits loading, then ready or error; an empty ready list gets a different message from a failed request. A retry action starts a new load, and switchMap cancels stale client work. AsyncPipe owns subscription cleanup. This adds a little state modeling but makes UX and tests much clearer than a spinner that disappears while errors are only written to the console.

**Real-World Analogy or Example:** A user directory shows “No users” only after a successful empty response, not during an outage.

**Implementation Details:** Independent complete component using the `UsersApi` service defined earlier:

```typescript
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { UsersApi } from './users-api';
@Component({ standalone: true, selector: 'app-users',
  imports: [AsyncPipe],
  template: `
    @if (state$ | async; as state) {
      @switch (state.kind) {
        @case ('loading') { <p role="status">Loading users…</p> }
        @case ('error') {
          <p role="alert">{{ state.message }}</p>
          <button (click)="reload.next()">Retry</button>
        }
        @case ('ready') {
          @for (user of state.users; track user.id) { <p>{{ user.name }}</p> }
          @empty { <p>No users found.</p> }
        }
      }
    }
  ` })
export class UsersPage {
  private readonly api = inject(UsersApi);
  readonly reload = new Subject<void>();
  readonly state$ = this.reload.pipe(
    startWith(undefined),
    switchMap(() => this.api.list().pipe(
      map(users => ({ kind: 'ready' as const, users })),
      catchError(() => of({
        kind: 'error' as const, message: 'Users could not be loaded.'
      })),
      startWith({ kind: 'loading' as const })
    ))
  );
}
```

Place `catchError` inside the reload mapping so one failure does not permanently terminate retries. Add runtime response parsing at the API boundary for untrusted contracts.
