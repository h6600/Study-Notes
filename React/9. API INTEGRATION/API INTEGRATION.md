Notes are prepared by Harshal Dhake

<pre>
<a href="#r9-01">9. API INTEGRATION</a>
│   │
│   ├── <a href="#r9-02">9.1 HTTP Fundamentals</a>
│   │   ├── <a href="#r9-03">REST API</a>
│   │   ├── <a href="#r9-04">HTTP Methods</a>
│   │   │   ├── <a href="#r9-05">GET</a>
│   │   │   ├── <a href="#r9-06">POST</a>
│   │   │   ├── <a href="#r9-07">PUT</a>
│   │   │   ├── <a href="#r9-08">PATCH</a>
│   │   │   └── <a href="#r9-09">DELETE</a>
│   │   ├── <a href="#r9-10">HTTP Status Codes</a>
│   │   ├── <a href="#r9-11">JSON</a>
│   │   └── <a href="#r9-12">Request / Response</a>
│   │
│   ├── <a href="#r9-13">9.2 API Calls</a>
│   │   ├── <a href="#r9-14">Fetch API</a>
│   │   ├── <a href="#r9-15">Axios</a>
│   │   ├── <a href="#r9-16">async / await</a>
│   │   ├── <a href="#r9-17">GET Requests</a>
│   │   ├── <a href="#r9-18">POST Requests</a>
│   │   ├── <a href="#r9-19">PUT/PATCH Requests</a>
│   │   └── <a href="#r9-20">DELETE Requests</a>
│   │
│   ├── <a href="#r9-21">9.3 API State</a>
│   │   ├── <a href="#r9-22">Loading State</a>
│   │   ├── <a href="#r9-23">Error State</a>
│   │   ├── <a href="#r9-24">Success State</a>
│   │   ├── <a href="#r9-25">Retry Logic</a>
│   │   ├── <a href="#r9-26">Request Cancellation</a>
│   │   └── <a href="#r9-27">Pagination</a>
│   │
│   └── <a href="#r9-28">9.4 Advanced API Integration</a>
│       ├── <a href="#r9-29">TanStack Query</a>
│       ├── <a href="#r9-30">Query Caching</a>
│       ├── <a href="#r9-31">Cache Invalidation</a>
│       ├── <a href="#r9-32">Optimistic Updates</a>
│       ├── <a href="#r9-33">Infinite Queries</a>
│       ├── <a href="#r9-34">Axios Interceptors</a>
│       └── <a href="#r9-35">API Error Handling</a>
│
</pre>

<a id="r9-01"></a>
# 9. API INTEGRATION

**Simplest Definition:** API integration connects a React interface to remote data and operations through a defined communication contract.

**How to Explain in an Interview:** I separate the transport layer from the components that render data. The transport layer handles URLs, serialization, HTTP failures, and cancellation; components or a query library handle loading, errors, and freshness. A resolved fetch promise does not mean the operation succeeded, so status checking is essential. I also distinguish server state from local editing state and avoid copying every response into another store. For mutations, I consider duplicate submissions, authorization, concurrency, and how the cache will be reconciled.

**Real-World Analogy or Example:** A restaurant's ordering protocol separates how a waiter transmits an order from how the kitchen prepares it and how the diner sees its progress.

**Implementation Details:** Browser examples target React 18+, Fetch/AbortController, Axios 1.x, and TanStack Query **v5**. Endpoints are illustrative same-origin contracts, not provided services. For examples importing `./api`, place this shared implementation in `api.js`. Other snippets are separate modules. Event-handler promise failures are handled explicitly or intentionally propagated to a named caller.

Example — shared JSON transport with explicit non-2xx handling:

```js
export class ApiError extends Error {
  constructor(status) {
    super(`Request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
  }
}
export async function requestJSON(url, options = {}) {
  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) throw new ApiError(response.status);
  if (response.status === 204 || response.status === 205) return null;
  return response.json();
}
```

Contract: successful nonempty responses contain valid JSON; HEAD and non-JSON endpoints use raw fetch instead. This helper deliberately does not retry, infer authorization, or claim runtime schema validation. JSON parse failures reject. CORS is a server policy; `mode: "no-cors"` is not a workaround.

---

<a id="r9-02"></a>
## 9.1 HTTP Fundamentals

**Simplest Definition:** HTTP defines request methods, resource addresses, headers, response status codes, and message bodies.

**How to Explain in an Interview:** I explain HTTP as a request-response protocol whose semantics guide both client behavior and server implementation. The method expresses intent, the URL identifies a resource, headers carry metadata, and the status code summarizes the result. Those semantics affect caching and retries, not just naming conventions. HTTPS protects traffic in transit but does not replace authentication or authorization. In a browser, cross-origin access is additionally constrained by CORS, and JavaScript cannot simply override those server-controlled permissions.

**Real-World Analogy or Example:** A tracked letter has a destination, an instruction, attached information, and a delivery result; each has a different purpose.

**Implementation Details:** Example — read response metadata without downloading a body:

```js
export async function inspectReport(signal) {
  const response = await fetch("/api/reports/monthly", {
    method: "HEAD", signal, headers: { Accept: "application/pdf" }
  });
  if (!response.ok) throw new Error(`Metadata failed (${response.status})`);
  return {
    size: response.headers.get("Content-Length"),
    etag: response.headers.get("ETag")
  };
}
```

Assumes the endpoint supports HEAD. Cross-origin response headers may need explicit server exposure. Never parse a HEAD response as JSON.

<a id="r9-03"></a>
### REST API

**Simplest Definition:** A REST-style HTTP API models resources through URLs and uses standard HTTP operations to interact with their representations.

**How to Explain in an Interview:** In a REST-style API I think in resources, such as orders and customers, rather than a different verb in every endpoint name. The method expresses the operation, and each request carries the context needed for processing. Resource representations can include links, pagination information, and concurrency metadata. Not every JSON endpoint fully implements REST constraints, and that distinction is worth acknowledging. For React, the practical concerns are a clear contract, predictable error responses, stable identifiers, and sensible caching behavior.

**Real-World Analogy or Example:** A library catalog gives every book a stable identifier and uses consistent borrowing and returning procedures.

**Implementation Details:** Example — encode an untrusted resource identifier:

```js
import { requestJSON } from "./api";

export function getOrder(orderId, signal) {
  if (typeof orderId !== "string" || !orderId) {
    throw new TypeError("An order ID is required.");
  }
  return requestJSON(`/api/orders/${encodeURIComponent(orderId)}`, { signal });
}
```

The server must authorize access to that specific order. A difficult-to-guess identifier is not an authorization mechanism.

<a id="r9-04"></a>
### HTTP Methods

**Simplest Definition:** HTTP methods describe the intended operation and define properties such as safety and idempotence.

**How to Explain in an Interview:** I distinguish safe operations from idempotent ones. GET is intended to read without changing application state, while PUT and DELETE are idempotent in their intended effect even though they modify data. POST and PATCH are not automatically idempotent. These properties influence retries, caches, and infrastructure behavior, but the server must implement them correctly. Repeating an idempotent request can still return a different status, and a timeout does not reveal whether the server already completed the original operation.

**Real-World Analogy or Example:** Setting a thermostat to twenty degrees repeatedly has the same target effect; asking it to increase by one degree repeatedly does not.

**Implementation Details:** Example — explicit operation policy, not automatic retry logic:

```js
export const httpPolicy = Object.freeze({
  GET:    { safe: true,  idempotent: true },
  POST:   { safe: false, idempotent: false },
  PUT:    { safe: false, idempotent: true },
  PATCH:  { safe: false, idempotent: false },
  DELETE: { safe: false, idempotent: true }
});
export function mayConsiderReadRetry(method, status) {
  return method.toUpperCase() === "GET" && [502, 503, 504].includes(status);
}
```

Retry eligibility still needs bounds, cancellation, and any documented `Retry-After` policy.

<a id="r9-05"></a>
#### GET

**Simplest Definition:** GET retrieves a representation of a resource and should not perform an application write.

**How to Explain in an Interview:** GET is the normal choice for reading data because its safe and idempotent semantics support caching and bounded retries. I put ordinary filters and pagination in the query string, encode them correctly, and avoid using a request body because browser and intermediary support is not reliable. Sensitive information should not casually appear in URLs, where logs and history may capture it. A backend must not attach destructive side effects to GET simply because the client can conveniently navigate to that URL.

**Real-World Analogy or Example:** Looking at a bank statement should not move money or close the account.

**Implementation Details:** Example — safely build query parameters:

```js
import { requestJSON } from "./api";

export function searchProducts(term, signal) {
  const query = new URLSearchParams({ q: term, limit: "20" });
  return requestJSON(`/api/products?${query}`, { signal });
}
```

The endpoint should bound result size and validate filters. Cacheability also depends on response headers and authentication context, not only the method.

<a id="r9-06"></a>
#### POST

**Simplest Definition:** POST asks a resource to process submitted data, commonly creating a new resource.

**How to Explain in an Interview:** I use POST when the server processes a command or assigns a new resource identity. The response may return a created representation, a Location header, or an accepted job reference depending on the contract. POST is not automatically idempotent, so blindly retrying a timed-out create can duplicate work. For operations where duplication is expensive, I use a server-supported idempotency key and reuse it for the same logical attempt. Disabling a button helps usability but is not backend duplicate protection.

**Real-World Analogy or Example:** Mailing the same purchase order twice can create two deliveries unless the supplier recognizes the shared order reference.

**Implementation Details:** Example — explicit JSON creation without an automatic retry:

```js
import { requestJSON } from "./api";

export function createProject(name, signal) {
  const normalized = name.trim();
  if (!normalized) throw new Error("Project name is required.");
  return requestJSON("/api/projects", {
    method: "POST", signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: normalized })
  });
}
```

Caller displays rejection and preserves input. Add an idempotency header only when the server documents its storage, scope, and replay behavior.

<a id="r9-07"></a>
#### PUT

**Simplest Definition:** PUT replaces the representation at a known resource URL according to the endpoint's contract.

**How to Explain in an Interview:** I describe PUT as setting a resource to a supplied representation, rather than sending only a small edit. Its intended effect is idempotent: repeating the same replacement should not keep adding changes. However, a stale full representation can overwrite another user's edits. I use version metadata or an ETag with If-Match when the API supports optimistic concurrency. I also check which fields the contract requires, because omitted fields may be cleared rather than preserved as they would be in a partial update.

**Real-World Analogy or Example:** Replacing a noticeboard with a new complete notice is different from changing one line on the existing notice.

**Implementation Details:** Example — conditional replacement:

```js
import { requestJSON } from "./api";

export function replacePreferences(preferences, etag, signal) {
  return requestJSON("/api/me/preferences", {
    method: "PUT", signal,
    headers: { "Content-Type": "application/json", "If-Match": etag },
    body: JSON.stringify({
      theme: preferences.theme,
      locale: preferences.locale
    })
  });
}
```

Requires a server-issued ETag and documented complete writable representation. A 412 response requires conflict handling, not a blind overwrite.

<a id="r9-08"></a>
#### PATCH

**Simplest Definition:** PATCH applies a partial modification whose exact meaning is defined by the patch format and endpoint contract.

**How to Explain in an Interview:** PATCH is useful when I want to change a subset of a resource without replacing the whole representation. I do not assume every patch is idempotent: assigning a title can be, while incrementing a counter is not. The Content-Type matters because JSON Patch, JSON Merge Patch, and a custom partial object have different semantics. I validate allowed fields and use concurrency controls where updates could collide. Sending arbitrary client objects directly can accidentally expose fields that should never be writable.

**Real-World Analogy or Example:** “Set the room name to Studio” differs from “add one chair”; repeating those instructions has different effects.

**Implementation Details:** Example — JSON Merge Patch with an allowlisted field:

```js
import { requestJSON } from "./api";

export function renameProject(id, title, signal) {
  return requestJSON(`/api/projects/${encodeURIComponent(id)}`, {
    method: "PATCH", signal,
    headers: { "Content-Type": "application/merge-patch+json" },
    body: JSON.stringify({ title })
  });
}
```

Requires Merge Patch support; `null` generally removes a member in that format. Do not retry arbitrary patches merely because they use HTTP.

<a id="r9-09"></a>
#### DELETE

**Simplest Definition:** DELETE requests removal of the target resource's association at its URL.

**How to Explain in an Interview:** DELETE is idempotent in intended effect, but repeated calls need not return the same response. The first call might return no content and a later one might report not found. I follow the API contract rather than assuming every response has JSON or every 404 is success. In the interface I prevent accidental duplicate interactions and handle authorization or conflict failures explicitly. For sensitive deletion, confirmation, undo windows, or soft-delete policies are product decisions backed by server enforcement.

**Real-World Analogy or Example:** Removing a reservation from a calendar twice does not remove two different reservations, but the second attempt can report that it is already absent.

**Implementation Details:** Example — accept the shared helper's 204 handling:

```js
import { requestJSON } from "./api";

export async function deleteDraft(id, signal) {
  await requestJSON(`/api/drafts/${encodeURIComponent(id)}`, {
    method: "DELETE", signal
  });
  return { removedId: id };
}
```

The caller removes the row only after success, or uses an explicit rollback strategy. Cancellation cannot guarantee that server deletion was undone.

<a id="r9-10"></a>
### HTTP Status Codes

**Simplest Definition:** HTTP status codes classify whether a request succeeded and what kind of failure or follow-up occurred.

**How to Explain in an Interview:** I use status codes to choose a response strategy, not just to display a number. A 401 usually means authentication is needed, while 403 means the current identity lacks permission. Validation errors need field feedback, conflicts need reconciliation, and transient gateway failures may justify bounded read retries. A successful 204 has no response body. Fetch does not reject on 4xx or 5xx, so the client must classify them, and not every server error should be retried automatically.

**Real-World Analogy or Example:** Delivery tracking distinguishes delivered, incorrect address, access denied, and temporary depot outage because each requires a different action.

**Implementation Details:** Example — status classification for user-facing handling:

```js
export function classifyStatus(status) {
  if (status >= 200 && status < 300) return "success";
  if (status === 401) return "sign-in";
  if (status === 403) return "forbidden";
  if (status === 409 || status === 412) return "conflict";
  if (status === 400 || status === 422) return "validation";
  if (status === 429) return "rate-limited";
  if ([502, 503, 504].includes(status)) return "temporary-upstream";
  return "other-failure";
}
```

304 is a cache revalidation response, not ordinary application JSON success; browser-managed caching normally handles it.

<a id="r9-11"></a>
### JSON

**Simplest Definition:** JSON is a text representation for objects, arrays, strings, numbers, booleans, and null.

**How to Explain in an Interview:** JSON is a serialization format, not a runtime type guarantee. Parsing confirms syntax but does not prove that the response contains the fields or types my UI expects. I validate important boundaries with a schema or focused checks. Dates arrive as strings, undefined object properties disappear during serialization, and BigInt is not directly supported. I avoid assuming JavaScript numeric precision can represent every database identifier and use strings for large IDs or exact decimal representations when the contract requires them.

**Real-World Analogy or Example:** An envelope containing a neatly printed form can still have the wrong fields; readability is not correctness.

**Implementation Details:** Example — focused runtime validation:

```js
export function parseProduct(value) {
  if (!value || typeof value !== "object" ||
      typeof value.id !== "string" ||
      typeof value.name !== "string" ||
      !Number.isSafeInteger(value.priceCents) || value.priceCents < 0) {
    throw new TypeError("Invalid product response");
  }
  return { id: value.id, name: value.name, priceCents: value.priceCents };
}
```

This validates a deliberately small contract, not arbitrary nested JSON. Rendering strings through JSX escapes markup; do not inject response HTML unsafely.

<a id="r9-12"></a>
### Request / Response

**Simplest Definition:** A request describes the desired operation; a response reports the result through status, headers, and an optional body.

**How to Explain in an Interview:** I treat requests and responses as a contract covering more than the JSON body. Content-Type describes the transmitted representation, Accept expresses what the client can consume, and headers can carry correlation or concurrency metadata. Response bodies are streams and are normally consumed once, so I avoid parsing the same response twice. I also pass cancellation from the owning UI operation. Authentication, cookie credentials, and cross-origin behavior need deliberate policies rather than indiscriminately attaching tokens to every destination.

**Real-World Analogy or Example:** A courier receipt contains handling instructions and tracking metadata in addition to the package contents.

**Implementation Details:** Example — return both parsed data and concurrency metadata:

```js
export async function getVersionedProfile(signal) {
  const response = await fetch("/api/me", {
    signal, headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`Profile failed (${response.status})`);
  return {
    profile: await response.json(),
    etag: response.headers.get("ETag")
  };
}
```

This endpoint contract requires a JSON body. Never put secrets into query strings or assume browser code can conceal a private API key.

---

<a id="r9-13"></a>
## 9.2 API Calls

**Simplest Definition:** API calls are asynchronous operations that send requests, interpret responses, and expose useful results or failures to the interface.

**How to Explain in an Interview:** I keep API functions small and focused on one documented operation. They accept explicit inputs and a cancellation signal, serialize only supported fields, check HTTP success, and return a meaningful result. The UI owns whether to display loading feedback or preserve stale data. I avoid hiding errors inside transport helpers because callers need to decide how to recover. When requests are independent I can run them concurrently, but dependent calls should express their ordering rather than relying on incidental timing.

**Real-World Analogy or Example:** A travel dashboard can request weather and exchange rates independently, while a hotel quote may need the selected city first.

**Implementation Details:** Example — parallel independent GETs with caller-owned cancellation:

```js
import { requestJSON } from "./api";

export async function loadDashboard(signal) {
  const [summary, notifications] = await Promise.all([
    requestJSON("/api/dashboard/summary", { signal }),
    requestJSON("/api/notifications?limit=10", { signal })
  ]);
  return { summary, notifications };
}
```

`Promise.all` rejects on one failure but does not automatically cancel sibling requests. Use the shared controller when the whole operation is abandoned.

<a id="r9-14"></a>
### Fetch API

**Simplest Definition:** Fetch is the browser's promise-based interface for making HTTP requests.

**How to Explain in an Interview:** Fetch gives me native request and response objects without an additional dependency. Its most important interview nuance is that HTTP error statuses still resolve the promise; I must check response.ok myself. Parsing the body is another asynchronous operation and can fail independently. I pass an AbortSignal when the result is tied to a component's lifetime or changing parameters. Fetch does not provide application caching or mutation coordination by itself, so those responsibilities belong in my own layer or a query library.

**Real-World Analogy or Example:** A courier can successfully deliver a rejection letter; transport success and business success are different events.

**Implementation Details:** Example — correctly consume a text endpoint:

```js
export async function getServiceNotice(signal) {
  const response = await fetch("/api/service-notice", {
    signal, headers: { Accept: "text/plain" }
  });
  if (!response.ok) throw new Error(`Notice unavailable (${response.status})`);
  return response.text();
}
```

Do not force all endpoints through a JSON helper. Fetch rejects for network/CORS failures and aborts, but status-based failures need explicit checks.

<a id="r9-15"></a>
### Axios

**Simplest Definition:** Axios is an HTTP client library with instance configuration, interceptors, JSON conveniences, and default rejection for non-success statuses.

**How to Explain in an Interview:** Axios is useful when a team wants shared client configuration or interceptor-based cross-cutting behavior. Unlike fetch, it normally rejects responses outside the successful status range, and parsed response data is under response.data. Modern Axios supports AbortSignal, so cancellation can follow the same ownership model as native fetch. I distinguish server responses from requests that received no response and from setup failures. Adding Axios does not eliminate the need for runtime validation, bounded retries, or server-state cache management.

**Real-World Analogy or Example:** Axios is a configured delivery service that automatically flags rejected deliveries, while the application still decides what the rejection means.

**Implementation Details:** Example — Axios 1.x scoped instance and cancellable read:

```js
import axios from "axios";

const client = axios.create({ baseURL: "/api", timeout: 8000 });
export async function getTeams(signal) {
  try {
    const response = await client.get("/teams", { signal });
    return response.data;
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error;
    if (error.code === "ERR_CANCELED") throw error;
    throw new Error(error.response
      ? `Teams request failed (${error.response.status})`
      : "Teams service could not be reached", { cause: error });
  }
}
```

Error `cause` requires a modern JavaScript runtime. No automatic retries or global interceptors are installed here.

<a id="r9-16"></a>
### async / await

**Simplest Definition:** Async functions return promises, and await lets their asynchronous steps be expressed in sequential-looking code.

**How to Explain in an Interview:** Async and await improve readability, but they do not make a request synchronous or block the whole browser thread while waiting. I await operations that depend on earlier results and use Promise.all for independent work. Rejections propagate unless handled, so event handlers need an explicit error boundary in their own control flow. A try block must include the awaited promise if I want its rejection caught there. I also avoid async callbacks in array methods that do not wait for them.

**Real-World Analogy or Example:** A chef waits for dough to rise before baking it, but can prepare an unrelated salad during that waiting period.

**Implementation Details:** Example — an async operation and a caller that owns feedback:

```js
import { requestJSON } from "./api";

export async function loadAccountAndOrders(signal) {
  const account = await requestJSON("/api/me", { signal });
  const orders = await requestJSON(
    `/api/accounts/${encodeURIComponent(account.id)}/orders?limit=20`, { signal }
  );
  return { account, orders };
}
```

The second request depends on the first ID. This function intentionally propagates rejection to its UI/query caller; it does not swallow failures.

<a id="r9-17"></a>
### GET Requests

**Simplest Definition:** In React, GET requests load remote data and synchronize the displayed result with the current request inputs.

**How to Explain in an Interview:** A React GET request is not finished when I write fetch in an effect. I also need loading and error state, cleanup, and protection from stale responses when inputs change. I include request-driving values in the effect dependencies and encode them into the URL. Cancellation saves unnecessary work, while a stale-result guard prevents outdated completion from committing state. For shared or frequently revisited data, I prefer a query library so caching and deduplication are not rebuilt in every component.

**Real-World Analogy or Example:** When a user switches from customer A to customer B, a slow response for A must not relabel B's profile.

**Implementation Details:** Example — standalone hook with explicit lifecycle:

```jsx
import { useEffect, useState } from "react";
import { requestJSON } from "./api";

export function useUser(id) {
  const [state, setState] = useState({ status: "loading", data: null, error: null });
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState({ status: "loading", data: null, error: null });
    requestJSON(`/api/users/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(data => {
        if (active) setState({ status: "success", data, error: null });
      })
      .catch(error => {
        if (active && !controller.signal.aborted) {
          setState({ status: "error", data: null, error });
        }
      });
    return () => { active = false; controller.abort(); };
  }, [id]);
  return state;
}
```

The catch stores the failure for UI handling, not a silent fallback. Development Strict Mode may start and clean up an extra request.

<a id="r9-18"></a>
### POST Requests

**Simplest Definition:** A React POST request sends a user action or new-resource payload to the server.

**How to Explain in an Interview:** I normally start a POST from an explicit event or mutation API, not an effect that can rerun during mounting or dependency changes. I snapshot and validate the intended payload, expose pending state, and prevent accidental duplicate clicks. A non-success response must become a failure even if fetch resolved. After success I reconcile the server result and invalidate affected queries. If the response is lost, I avoid pretending the write definitely failed; safe retries require an appropriate backend idempotency contract.

**Real-World Analogy or Example:** Clicking “place order” is an explicit transaction, not a side effect of merely opening the order page.

**Implementation Details:** Example — mutation event with visible failure, requiring the v5 provider shown under Advanced API Integration:

```jsx
import { useMutation } from "@tanstack/react-query";
import { requestJSON } from "./api";

export default function CreateDraftButton() {
  const create = useMutation({
    mutationFn: () => requestJSON("/api/drafts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Untitled" })
    }),
    retry: false
  });
  return <div>
    <button disabled={create.isPending} onClick={() => create.mutate()}>
      Create draft
    </button>
    {create.isError && <p role="alert">Could not confirm creation. Check before retrying.</p>}
    {create.isSuccess && <p>Draft created.</p>}
  </div>;
}
```

`mutate` records errors in mutation state; `mutateAsync` would require awaiting and catching its rejection.

<a id="r9-19"></a>
### PUT/PATCH Requests

**Simplest Definition:** PUT and PATCH requests update existing server resources using replacement or partial-change semantics.

**How to Explain in an Interview:** When implementing an edit screen, I first confirm whether the API expects a complete replacement or a partial update. I submit an allowlisted writable payload, not the entire cached object with server-owned fields. Concurrency metadata can prevent overwriting someone else's work. I retain the draft on failure, surface conflicts distinctly, and update or invalidate the relevant cache on success. A changed form is local state until the server accepts it; rendering the edit immediately does not make it authoritative.

**Real-World Analogy or Example:** Editing a shared document requires checking whether another editor has changed the version you originally opened.

**Implementation Details:** Example — explicit partial update with ETag:

```js
import { requestJSON } from "./api";

export function updateTaskTitle({ id, title, etag }, signal) {
  return requestJSON(`/api/tasks/${encodeURIComponent(id)}`, {
    method: "PATCH", signal,
    headers: {
      "Content-Type": "application/merge-patch+json",
      "If-Match": etag
    },
    body: JSON.stringify({ title: title.trim() })
  });
}
```

The caller treats 412 as a conflict and offers refresh/merge, not automatic overwrite. Requires server support for Merge Patch and conditional requests.

<a id="r9-20"></a>
### DELETE Requests

**Simplest Definition:** A React DELETE flow coordinates removal intent, the server request, and the resulting UI/cache changes.

**How to Explain in an Interview:** For deletion I think beyond the HTTP method. The interface should clearly identify what will disappear, disable conflicting actions while pending, and explain failures without removing the wrong row. I can wait for server confirmation or remove optimistically with a rollback snapshot. A 204 response should not be parsed as JSON. After confirmed deletion I invalidate affected lists and counts, while authorization and referential-integrity decisions remain on the server. Aborting the browser request does not guarantee that the deletion was canceled.

**Real-World Analogy or Example:** Crossing a task off a shared board before its deletion is confirmed needs an undo plan if the server refuses.

**Implementation Details:** Example — conservative v5 mutation with cache invalidation:

```jsx
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { requestJSON } from "./api";

export function DeleteTask({ id }) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => requestJSON(`/api/tasks/${encodeURIComponent(id)}`, {
      method: "DELETE"
    }),
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey: ["tasks"] })
  });
  return <div>
    <button disabled={mutation.isPending} onClick={() => mutation.mutate()}>Delete task</button>
    {mutation.isError && <p role="alert">Deletion was not confirmed.</p>}
  </div>;
}
```

Use within the QueryClient provider. For destructive records, add a confirmation or undo design appropriate to the product.

---

<a id="r9-21"></a>
## 9.3 API State

**Simplest Definition:** API state represents an asynchronous operation's progress, data, failure, and freshness.

**How to Explain in an Interview:** I model asynchronous state so the UI cannot accidentally claim success and failure at the same time. Initial loading, successful empty data, and an error are distinct outcomes. Background refetching is another useful distinction because existing data can remain visible while it is refreshed. State must belong to a specific request identity, including filters or page numbers. I also distinguish canceling obsolete work from a failure the user needs to act on, and avoid duplicating a query cache in unrelated local state.

**Real-World Analogy or Example:** A parcel tracker distinguishes not yet shipped, in transit, delivered, and delayed, instead of using one ambiguous “busy” flag.

**Implementation Details:** Example — discriminated union for a manual initial-load model:

```ts
export type LoadState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

export function describeLoad(state: LoadState<readonly unknown[]>): string {
  switch (state.status) {
    case "idle": return "Not started";
    case "loading": return "Loading";
    case "success": return `${state.data.length} results`;
    case "error": return state.message;
  }
}
```

A stale-while-revalidate model additionally retains data during refresh; TanStack Query supplies that richer lifecycle.

<a id="r9-22"></a>
### Loading State

**Simplest Definition:** Loading state tells users that requested data or an action is still pending.

**How to Explain in an Interview:** I distinguish the first load from a background refresh because the right interface is different. With no data, a skeleton or loading message may be appropriate. With cached data, I often keep the content visible and show a small refreshing indicator. For mutations I disable only the relevant action rather than freezing the entire page. Loading indicators should be accessible and should not flicker unnecessarily. I also ensure stale requests cannot clear a newer request's pending state in a shared finally block.

**Real-World Analogy or Example:** A shop can keep displaying yesterday's exchange rate while clearly marking that today's rate is being fetched.

**Implementation Details:** Example — v5 initial versus background feedback:

```jsx
import { useQuery } from "@tanstack/react-query";
import { requestJSON } from "./api";

export default function TeamCount() {
  const query = useQuery({
    queryKey: ["teams"],
    queryFn: ({ signal }) => requestJSON("/api/teams", { signal }),
    retry: false
  });
  if (query.isPending) return <p role="status">Loading teams…</p>;
  if (query.isError && !query.data) return <p role="alert">Teams unavailable.</p>;
  return <div aria-busy={query.isFetching}>
    <p>{query.data.length} teams</p>
    {query.isFetching && <span role="status">Refreshing…</span>}
    {query.isError && <p role="alert">Refresh failed; showing cached teams.</p>}
  </div>;
}
```

Assumes a JSON array and the provider below. `isPending` is a data-status flag; disabled queries can be pending without actively fetching.

<a id="r9-23"></a>
### Error State

**Simplest Definition:** Error state records an operation failure and provides a useful recovery path.

**How to Explain in an Interview:** I classify errors before deciding what recovery to offer. Validation problems need corrected input, authorization failures need a permission decision, and a temporary read failure may offer retry. I do not replace every error with an empty array because that makes outages look like legitimate empty results. If a background refresh fails, keeping previously confirmed data can be better than clearing the screen. Canceled obsolete requests normally should not create a visible error, and raw internal server messages should not be shown indiscriminately.

**Real-World Analogy or Example:** “No trains scheduled” and “the timetable service is offline” must not produce the same travel advice.

**Implementation Details:** Example — targeted error presentation using the shared error class:

```jsx
import { ApiError } from "./api";

export function ReadFailure({ error, onRetry }) {
  if (error instanceof ApiError && error.status === 403) {
    return <p role="alert">You do not have access to this resource.</p>;
  }
  if (error instanceof ApiError && error.status === 404) {
    return <p role="alert">The requested resource was not found.</p>;
  }
  return <div role="alert">
    <p>Data could not be loaded.</p>
    <button type="button" onClick={onRetry}>Try loading again</button>
  </div>;
}
```

`onRetry` is an explicit caller-supplied read callback, not an undefined helper. Do not reuse this retry UI for uncertain writes.

<a id="r9-24"></a>
### Success State

**Simplest Definition:** Success state means the operation completed according to its contract, including valid empty results.

**How to Explain in an Interview:** A successful request can return zero records, no body, or an accepted job that is not yet complete. I render those outcomes according to the API contract instead of treating all falsy values as failures. For reads I distinguish an empty collection from missing data. For writes I use the authoritative server result or revalidate affected queries, rather than assuming the draft exactly matches what was saved. Success messaging should describe what is actually confirmed, especially for asynchronous processing.

**Real-World Analogy or Example:** “Your application was received” is different from “your application was approved,” even though both can be successful stages.

**Implementation Details:** Example — successful empty list versus populated list:

```jsx
export function OrdersResult({ orders }) {
  if (orders.length === 0) {
    return <p>No orders match these filters.</p>;
  }
  return <ul>
    {orders.map(order => <li key={order.id}>
      Order {order.id}: {order.status}
    </li>)}
  </ul>;
}
```

This component receives an already validated successful array; the caller handles loading/error separately. A 202 response may require polling a job resource with bounded frequency and cancellation.

<a id="r9-25"></a>
### Retry Logic

**Simplest Definition:** Retry logic repeats a failed operation only when repetition is appropriate and within explicit limits.

**How to Explain in an Interview:** I retry selectively, usually transient failures of idempotent reads. I do not retry validation errors, permission failures, or arbitrary mutations. Retries need a maximum attempt count, backoff, jitter, and cancellation so they do not amplify an outage or outlive the screen. If the server supplies Retry-After, I respect the contract rather than hammering it. A network error during a write is ambiguous, so safe repetition depends on server idempotency support, not on the client guessing that nothing happened.

**Real-World Analogy or Example:** Redialing a busy information line is reasonable; repeatedly submitting a bank transfer without knowing its outcome is not.

**Implementation Details:** Example — TanStack Query v5 read-only bounded retry policy. This deliberately does **not** retry 429; a separate policy must parse and honor its `Retry-After`.

```jsx
import { useQuery } from "@tanstack/react-query";
import { ApiError, requestJSON } from "./api";

export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: ({ signal }) => requestJSON("/api/catalog", { signal }),
    retry: (failureCount, error) =>
      failureCount < 2 &&
      error instanceof ApiError &&
      [502, 503, 504].includes(error.status),
    retryDelay: attempt => Math.min(1000 * 2 ** attempt, 4000) +
      Math.floor(Math.random() * 250)
  });
}
```

At most two retries follow the initial GET. No retry for parsing errors or unknown failures. Query cancellation consumes the supplied signal and stops obsolete work.

<a id="r9-26"></a>
### Request Cancellation

**Simplest Definition:** Cancellation aborts client-side request work and prevents obsolete results from driving the current interface.

**How to Explain in an Interview:** I create an AbortController for the operation that owns a request and pass its signal through every layer. Cleanup aborts when the component unmounts or its request inputs change. I still use identity or active guards where needed because cancellation and promise completion can race, and not every asynchronous operation honors a signal. An intentional abort is not a user-facing failure. Most importantly, canceling a mutation's client connection does not roll back a server transaction that may already have committed.

**Real-World Analogy or Example:** Hanging up a phone call stops you hearing the operator, but does not necessarily undo the booking they already entered.

**Implementation Details:** Example — cancellable manual read with a timeout:

```js
import { requestJSON } from "./api";

export function beginReportRead() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  const result = requestJSON("/api/reports/latest", { signal: controller.signal })
    .finally(() => clearTimeout(timer));
  return { result, cancel: () => controller.abort() };
}
```

The caller must await/catch `result` and distinguish cancellation from timeout in its own UX if needed. The timer is cleared on either resolution or rejection; this snippet does not silently consume errors.

<a id="r9-27"></a>
### Pagination

**Simplest Definition:** Pagination divides a large result set into bounded pages that the client requests separately.

**How to Explain in an Interview:** I include page, page size, filters, and sorting in request identity so different result sets do not share the wrong cache entry. Offset pagination is simple but can skip or duplicate records when data changes; cursor pagination is often better for moving datasets. The server needs a stable ordering with a tie-breaker. In the interface I disable navigation when no next page exists and label retained previous data carefully. I also reset pagination when filters change rather than requesting an irrelevant old page.

**Real-World Analogy or Example:** A catalog index needs both a page number and a particular edition; page five of a different sort order is a different result.

**Implementation Details:** Example — v5 key includes pagination; server returns `{ items, hasMore }`:

```jsx
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { requestJSON } from "./api";

export default function ProductPages() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["products", { page, size: 20 }],
    queryFn: ({ signal }) => requestJSON(`/api/products?page=${page}&size=20`, { signal }),
    placeholderData: keepPreviousData, retry: false
  });
  return <section aria-busy={query.isFetching}>
    <p>{query.isPlaceholderData ? "Showing previous results while loading" : `Page ${page}`}</p>
    {query.isError && <p role="alert">Page could not be loaded.</p>}
    <ul>{query.data?.items.map(item => <li key={item.id}>{item.name}</li>)}</ul>
    <button disabled={page === 1 || query.isFetching}
      onClick={() => setPage(value => value - 1)}>Previous</button>
    <button disabled={query.isFetching || !query.data?.hasMore}
      onClick={() => setPage(value => value + 1)}>Next</button>
  </section>;
}
```

The backend enforces the maximum page size. Retained placeholder results are not confirmation that the requested page loaded.

---

<a id="r9-28"></a>
## 9.4 Advanced API Integration

**Simplest Definition:** Advanced integration coordinates shared caching, mutations, refresh policies, optimistic UI, and cross-cutting transport behavior.

**How to Explain in an Interview:** Once several components depend on the same remote data, I prefer an explicit server-state layer over many independent fetching effects. It can deduplicate reads, track freshness, cancel obsolete requests, and coordinate mutation invalidation. I still need good query keys, runtime contracts, and deliberate retry policies. Optimistic changes need rollback and concurrency reasoning, not just an immediate visual update. Cross-cutting transport features should stay scoped so an interceptor or authentication rule does not unexpectedly affect unrelated services or leak credentials.

**Real-World Analogy or Example:** A shared train departure board should have one coordinated feed rather than each screen inventing its own refresh and correction rules.

**Implementation Details:** Example — TanStack Query v5 provider required by all `useQuery`, `useMutation`, and `useInfiniteQuery` snippets here:

```jsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30_000 },
    mutations: { retry: false }
  }
});
export function ApiProvider({ children }) {
  return <QueryClientProvider client={queryClient}>
    {children}
  </QueryClientProvider>;
}
```

Mount `<ApiProvider>` above consumers. A browser SPA may share this stable client; SSR must isolate clients per request to avoid cross-user cache leakage.

<a id="r9-29"></a>
### TanStack Query

**Simplest Definition:** TanStack Query manages asynchronous server state with query keys, observers, caching, and mutation lifecycles.

**How to Explain in an Interview:** TanStack Query does not replace fetch or Axios; it orchestrates the asynchronous state around those functions. A query key identifies the data, the query function retrieves it, and observers subscribe to cached results. I include all server-data inputs in the key and consume the supplied AbortSignal. I configure freshness and retry policies according to the operation instead of accepting accidental behavior. Local UI concerns such as an open dialog or unsaved input usually remain in component state rather than the query cache.

**Real-World Analogy or Example:** It is a shared newsroom desk that stores the latest report and coordinates updates, not the reporter's telephone.

**Implementation Details:** Example — v5 reusable query hook with a disabled empty selection:

```jsx
import { useQuery } from "@tanstack/react-query";
import { requestJSON } from "./api";

export function useProject(id) {
  return useQuery({
    queryKey: ["project", id],
    enabled: Boolean(id),
    queryFn: ({ signal }) => requestJSON(
      `/api/projects/${encodeURIComponent(id)}`, { signal }
    ),
    staleTime: 60_000, retry: false
  });
}
```

Use the provider above. In v5 the object-style API is standard; old positional examples and older `cacheTime` naming should not be mixed into these examples.

<a id="r9-30"></a>
### Query Caching

**Simplest Definition:** Query caching stores server results by key so later consumers can reuse them while freshness policies control refetching.

**How to Explain in an Interview:** I distinguish freshness from retention. staleTime says how long data is considered fresh, while gcTime controls how long an inactive query remains eligible for reuse before garbage collection. Stale data is not automatically deleted; it can remain visible during a background refetch. Query keys must include the relevant inputs and should avoid secret values. I also clear or partition user-specific caches when identity changes. A cache improves latency, but an incorrect key can show the wrong person's or filter's data.

**Real-World Analogy or Example:** A newspaper archive may retain an old issue even though it is no longer today's authoritative report.

**Implementation Details:** Example — distinct product filter caches in v5:

```jsx
import { useQuery } from "@tanstack/react-query";
import { requestJSON } from "./api";

export function useCategoryProducts(category) {
  return useQuery({
    queryKey: ["products", { category }],
    queryFn: ({ signal }) => requestJSON(
      `/api/products?${new URLSearchParams({ category })}`, { signal }
    ),
    staleTime: 2 * 60_000,
    gcTime: 10 * 60_000,
    retry: false
  });
}
```

Cache memory grows with retained query identities and result size; bound query cardinality and server page size. `gcTime` applies once a query has no active observers.

<a id="r9-31"></a>
### Cache Invalidation

**Simplest Definition:** Invalidation marks cached results as outdated and can trigger refetching of active queries.

**How to Explain in an Interview:** After a mutation I identify which cached views may now be wrong. Invalidating a key prefix is simple for related lists, while setting exact cache data can immediately use a complete authoritative mutation response. I avoid indiscriminately invalidating everything because it increases traffic and hides ownership problems. In TanStack Query, invalidation normally refetches active matches and marks inactive ones stale. Returning or awaiting the invalidation promise can keep the mutation lifecycle pending until the relevant refresh work completes.

**Real-World Analogy or Example:** When a library book is borrowed, the availability display needs refreshing, not the building's entire cataloging system.

**Implementation Details:** Example — update exact detail data and refresh lists:

```jsx
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { requestJSON } from "./api";

export function useRenameProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }) => requestJSON(
      `/api/projects/${encodeURIComponent(id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/merge-patch+json" },
        body: JSON.stringify({ title })
      }
    ),
    retry: false,
    onSuccess: async project => {
      client.setQueryData(["project", project.id], project);
      await client.invalidateQueries({ queryKey: ["projects"] });
    }
  });
}
```

Contract: PATCH returns the complete project including `id`. A 204 response requires invalidating detail instead of writing `null` into a complete-object cache.

<a id="r9-32"></a>
### Optimistic Updates

**Simplest Definition:** An optimistic update changes cached UI data before the server confirms the mutation, then reconciles or rolls back.

**How to Explain in an Interview:** I use optimistic updates when immediate feedback is valuable and rejection is relatively uncommon. Before changing the cache, I cancel relevant reads and snapshot the previous value. If the mutation fails, I restore that snapshot; when it settles, I invalidate to reconcile with the server. The tricky part is concurrency: one failed mutation must not restore a snapshot over a newer successful edit. I either prevent overlapping edits for that resource or implement a versioned operation model rather than pretending a simple snapshot handles every race.

**Real-World Analogy or Example:** A shared task checkbox can flip immediately, but the app needs an eraser if the server rejects the change.

**Implementation Details:** Example — v5 single-flight, exact-detail optimistic update. All writes to this item must use the same parent-owned hook instance; the ref enforces no overlapping writes in that scope. Cache contract: `{ id, done }`.

```jsx
import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { requestJSON } from "./api";

export function useOptimisticTask(id) {
  const client = useQueryClient();
  const busy = useRef(false);
  const key = ["task", id];
  const mutation = useMutation({
    mutationFn: done => requestJSON(`/api/tasks/${encodeURIComponent(id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/merge-patch+json" },
      body: JSON.stringify({ done })
    }),
    retry: false,
    onMutate: async done => {
      await client.cancelQueries({ queryKey: key, exact: true });
      const previous = client.getQueryData(key);
      if (previous !== undefined) client.setQueryData(key, { ...previous, done });
      return { previous };
    },
    onError: (_error, _done, snapshot) => {
      if (snapshot?.previous !== undefined) {
        client.setQueryData(key, snapshot.previous);
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey: key, exact: true })
  });
  async function setDone(done) {
    if (busy.current) return { accepted: false };
    busy.current = true;
    try {
      await mutation.mutateAsync(done);
      return { accepted: true };
    } finally {
      busy.current = false;
    }
  }
  return { ...mutation, setDone };
}
```

Caller catches `setDone` rejections and shows `mutation.error`; do not call it without handling its promise. Keep `id` stable for the mounted editor. This is not a multi-client conflict-resolution protocol; server version checks are needed for that.

<a id="r9-33"></a>
### Infinite Queries

**Simplest Definition:** Infinite queries retain a sequence of pages and fetch the next page through a server-provided cursor.

**How to Explain in an Interview:** I use infinite queries for feeds where users progressively load more results. The query key describes the feed, while pageParam carries the cursor for a particular page. In version five I provide an explicit initialPageParam and return undefined when no next page exists. I guard against duplicate next-page requests and handle failures without discarding earlier pages. Infinite scrolling also needs memory limits, accessible navigation, and a stable backend sort; loading forever into one unbounded array is not a complete design.

**Real-World Analogy or Example:** A bookmark tells the librarian where to continue a reading list without asking the client to count every book already returned.

**Implementation Details:** Example — TanStack Query v5 with bounded retained pages and an accessible load button. Response contract: `{ items, nextCursor: string | null }`.

```jsx
import { useInfiniteQuery } from "@tanstack/react-query";
import { requestJSON } from "./api";

export default function Feed() {
  const query = useInfiniteQuery({
    queryKey: ["feed"],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => requestJSON(
      `/api/feed?${new URLSearchParams({ cursor: pageParam, limit: "20" })}`, { signal }
    ),
    getNextPageParam: page => page.nextCursor ?? undefined,
    maxPages: 5, retry: false
  });
  return <section>
    {query.isPending && <p role="status">Loading feed…</p>}
    <ul>{query.data?.pages.flatMap(page => page.items).map(item =>
      <li key={item.id}>{item.title}</li>
    )}</ul>
    {query.isError && <p role="alert">Feed request failed.</p>}
    <button disabled={!query.hasNextPage || query.isFetching}
      onClick={() => { void query.fetchNextPage(); }}>Load more</button>
  </section>;
}
```

`fetchNextPage` uses its default non-throwing observer result; errors are rendered from query state. `maxPages` drops older pages, so a product needing backward navigation must also design previous-page cursors and scroll restoration.

<a id="r9-34"></a>
### Axios Interceptors

**Simplest Definition:** Axios interceptors run shared request or response logic on a configured client instance.

**How to Explain in an Interview:** I use interceptors for narrow cross-cutting concerns such as request metadata or consistent error translation. I attach them to a dedicated Axios instance, not a global client used for unrelated destinations. Interceptors must return the request or response, or reject errors, otherwise they can silently break the promise chain. When installed by a component or reusable setup function, they need cleanup. Token-refresh logic is particularly delicate because it needs loop prevention and single-flight coordination rather than recursively retrying every unauthorized request.

**Real-World Analogy or Example:** A company's mailroom can stamp outgoing internal letters, but should not attach confidential company credentials to every package in the city.

**Implementation Details:** Example — Axios 1.x metadata interceptor with explicit ejection:

```js
import axios from "axios";

export const apiClient = axios.create({ baseURL: "/api", timeout: 8000 });
export function installRequestMetadata() {
  const requestId = apiClient.interceptors.request.use(config => {
    config.headers.set("X-Client-Request-Id", crypto.randomUUID());
    return config;
  });
  const responseId = apiClient.interceptors.response.use(
    response => response,
    error => Promise.reject(error)
  );
  return () => {
    apiClient.interceptors.request.eject(requestId);
    apiClient.interceptors.response.eject(responseId);
  };
}
```

Requires modern HTTPS/secure-context `crypto.randomUUID`. Install once and call the returned cleanup when the owning integration is disposed; do not accumulate interceptors on every render.

<a id="r9-35"></a>
### API Error Handling

**Simplest Definition:** API error handling translates transport, HTTP, parsing, and domain failures into safe, actionable application outcomes.

**How to Explain in an Interview:** I handle errors at the layer that has enough context to respond meaningfully. The transport layer detects non-success statuses and malformed responses; the form maps documented validation fields; the screen decides whether to retry a read or keep stale data. Cancellation is usually not an error message. Logs can retain correlation metadata, but not secrets or unrestricted response bodies. I catch expected failures without disguising programming errors as successful empty data, and I avoid automatic write retries when the outcome is uncertain.

**Real-World Analogy or Example:** A hospital triage desk routes different problems to the right specialist instead of giving every patient the same generic instruction.

**Implementation Details:** Example — documented validation response extraction without exposing arbitrary server bodies:

```js
export async function submitProfile(values, signal) {
  const response = await fetch("/api/me/profile", {
    method: "PATCH", signal,
    headers: { "Content-Type": "application/merge-patch+json" },
    body: JSON.stringify({ displayName: values.displayName })
  });
  if (response.status === 422) {
    const body = await response.json();
    const message = body.errors?.displayName;
    return {
      ok: false,
      fieldErrors: typeof message === "string"
        ? { displayName: message } : {},
      message: "Review your profile details."
    };
  }
  if (!response.ok) throw new Error(`Profile update failed (${response.status})`);
  return { ok: true };
}
```

Contract: 422 uses safe documented field messages; success needs no body. Caller handles rejection, displays field errors through accessible associations, and retains edits. Malformed JSON rejects instead of manufacturing a successful result.
