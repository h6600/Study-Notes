Notes are prepared by Harshal Dhake

<pre>
<a href="#r12">12. REACT AUTHENTICATION AND SECURITY</a>
│   │
│   ├── <a href="#r12-authentication">12.1 Authentication</a>
│   │   ├── <a href="#r12-login">Login and Logout</a>
│   │   ├── <a href="#r12-jwt">JWT Authentication</a>
│   │   ├── <a href="#r12-cookie">Cookie-Based Authentication</a>
│   │   ├── <a href="#r12-oauth">OAuth 2.0</a>
│   │   ├── <a href="#r12-oidc">OpenID Connect</a>
│   │   ├── <a href="#r12-entra">Microsoft Entra ID</a>
│   │   └── <a href="#r12-msal">MSAL React</a>
│   │
│   ├── <a href="#r12-authorization">12.2 Authorization</a>
│   │   ├── <a href="#r12-rbac">Role-Based Access Control</a>
│   │   ├── <a href="#r12-permissions">Permission-Based UI</a>
│   │   ├── <a href="#r12-routes">Protected Routes</a>
│   │   └── <a href="#r12-backend">Backend Authorization</a>
│   │
│   └── <a href="#r12-practices">12.3 Security Best Practices</a>
│       ├── <a href="#r12-xss">XSS Prevention</a>
│       ├── <a href="#r12-csrf">CSRF Protection</a>
│       ├── <a href="#r12-tokens">Secure Token Handling</a>
│       ├── <a href="#r12-https">HTTPS</a>
│       ├── <a href="#r12-cors">CORS</a>
│       ├── <a href="#r12-csp">Content Security Policy</a>
│       ├── <a href="#r12-dependencies">Dependency Security</a>
│       └── <a href="#r12-env">Environment Variable Safety</a>
│
</pre>

Targets: React 19, TypeScript 5 strict mode, React Router 7 declarative routing where shown, MSAL Browser 4 / MSAL React 3, and Node.js 22 with Express 5 / jose 6 for explicitly labeled backend examples. Dependencies and identity configuration are prerequisites, not instructions to install packages or provision resources. Examples are independent and teaching-sized.

<a id="r12"></a>
# 12. REACT AUTHENTICATION AND SECURITY

**Simplest Definition:** Authentication identifies a caller; authorization decides what that caller may do. React can display these decisions but cannot enforce backend security.

**How to Explain in an Interview:** I separate identity, permissions, and presentation. The browser is an untrusted client, so hiding a button or protecting a route only improves user experience. The server validates the session or access token and checks permissions for every sensitive operation, including access to the specific record. I choose a session or identity-provider design deliberately, account for XSS and CSRF, and avoid storing secrets in frontend bundles. Security also includes dependency hygiene, secure transport, and predictable handling of expired or revoked sessions.

**Real-World Analogy or Example:** A visitor badge identifies someone; a locked records room independently checks their access rights.

**Implementation Details:** A browser request handles authentication and permission failures separately:

```ts
export async function readAccount(): Promise<unknown> {
  const response = await fetch("/api/account", {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  if (response.status === 401) throw new Error("Please sign in again.");
  if (response.status === 403) throw new Error("You cannot access this account.");
  if (!response.ok) throw new Error("Account could not be loaded.");
  return response.json();
}
```

Returned JSON remains untrusted until runtime validation. Do not log cookies or authorization headers.

---

<a id="r12-authentication"></a>
## 12.1 Authentication

**Simplest Definition:** Authentication establishes who is making a request using a trusted identity mechanism.

**How to Explain in an Interview:** In a React application, authentication state usually comes from a server session or an identity-provider SDK, not a boolean saved in local storage. I represent checking, anonymous, and authenticated states separately so the UI does not flash protected content during initialization. The server remains the source of truth and can reject a request after the UI believes the user is signed in. I also distinguish an unavailable identity service from an anonymous user, because treating every network failure as logout hides operational problems.

**Real-World Analogy or Example:** A receptionist checks the official directory before printing a badge rather than trusting a handwritten name.

**Implementation Details:** Runtime-validated session bootstrap:

```ts
type Session = { user: { id: string; name: string } };
function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null || !("user" in value)) return false;
  const user = value.user;
  return typeof user === "object" && user !== null
    && "id" in user && typeof user.id === "string"
    && "name" in user && typeof user.name === "string";
}
export async function loadSession(): Promise<Session | null> {
  const response = await fetch("/api/session", { credentials: "same-origin" });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Session service unavailable.");
  const value: unknown = await response.json();
  if (!isSession(value)) throw new Error("Invalid session response.");
  return value;
}
```

Never infer authenticity from the shape of the response alone; this relies on the trusted HTTPS same-origin endpoint.

<a id="r12-login"></a>
### Login and Logout

**Simplest Definition:** Login establishes an authenticated session; logout ends the application's ability to use that session.

**How to Explain in an Interview:** Login should use a trusted server flow or an identity SDK instead of custom credential or token plumbing. After success, I refresh application identity state and clear data belonging to any previous account. Logout must invalidate a server session when one exists, not simply hide the profile menu. Federated provider logout and application logout may be separate decisions. I handle pending and error states accessibly, prevent accidental duplicate requests, and ensure return destinations cannot become arbitrary external redirects.

**Real-World Analogy or Example:** Returning a hotel key should deactivate it, not just remove its picture from your phone.

**Implementation Details:** Session logout with a server-issued CSRF token:

```tsx
import { useState } from "react";
export function LogoutButton({ csrfToken, onSignedOut }: {
  csrfToken: string; onSignedOut: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/logout", {
        method: "POST", credentials: "same-origin",
        headers: { "X-CSRF-Token": csrfToken },
      });
      if (!response.ok) throw new Error("Logout failed. Please retry.");
      onSignedOut();
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Logout failed.");
    } finally { setBusy(false); }
  }
  return <><button type="button" disabled={busy} onClick={logout}>
    {busy ? "Signing out…" : "Sign out"}
  </button>{error && <p role="alert">{error}</p>}</>;
}
```

The server invalidates the session and expires the cookie. `onSignedOut` must clear account-specific caches.

<a id="r12-jwt"></a>
### JWT Authentication

**Simplest Definition:** A JWT is a signed claims container; an API may accept a correctly validated access token in this format.

**How to Explain in an Interview:** A JWT is a format, not a complete authentication protocol. Its payload is normally readable, and decoding it does not prove that the issuer signed it. The API must verify the signature with trusted keys, allow only expected algorithms, and validate issuer, audience, expiry, and applicable time claims. It then checks scopes or roles and resource access. An ID token is not an API access token. Short lifetimes reduce exposure, but revocation and account changes still require an explicit design.

**Real-World Analogy or Example:** Reading a printed ticket is different from verifying the security seal and destination.

**Implementation Details:** Node backend verification using `jose` and a configured issuer's documented JWKS endpoint:

```ts
import { createRemoteJWKSet, jwtVerify } from "jose";
const issuer = process.env.OIDC_ISSUER;
const audience = process.env.API_AUDIENCE;
const jwksUrl = process.env.OIDC_JWKS_URL;
if (!issuer || !audience || !jwksUrl) throw new Error("Missing identity configuration.");
const jwks = createRemoteJWKSet(new URL(jwksUrl));
export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, jwks, {
    issuer, audience, algorithms: ["RS256"], requiredClaims: ["exp", "sub"],
  });
  return payload;
}
```

Only use issuer/JWKS configuration controlled by operators, never a URL from an unverified token. Match algorithm and audience to the actual provider; verification alone grants no permission.

<a id="r12-cookie"></a>
### Cookie-Based Authentication

**Simplest Definition:** Cookie authentication sends a browser-managed cookie that the server uses to identify a session.

**How to Explain in an Interview:** With server sessions, the browser holds an opaque session identifier while the server stores session state. An HttpOnly cookie prevents JavaScript from reading it, Secure restricts transport to HTTPS, and SameSite reduces some cross-site request risks. These flags do not eliminate XSS or every CSRF scenario. I rotate the identifier after login, enforce idle and absolute expiry, and invalidate sessions at logout. Cookie sessions simplify browser token handling but require a deliberate session store and CSRF protection for state-changing endpoints.

**Real-World Analogy or Example:** A cloakroom ticket points to a server-held record instead of carrying the entire coat inventory.

**Implementation Details:** Express 5 cookie issuance; session ID must already be cryptographically random and stored server-side:

```ts
import type { Response } from "express";
export function issueSessionCookie(res: Response, sessionId: string) {
  res.cookie("__Host-session", sessionId, {
    httpOnly: true, secure: true, sameSite: "lax",
    path: "/", maxAge: 30 * 60 * 1000,
  });
}
export function clearSessionCookie(res: Response) {
  res.clearCookie("__Host-session", {
    httpOnly: true, secure: true, sameSite: "lax", path: "/",
  });
}
```

`__Host-` requires Secure, path `/`, and no Domain attribute. Clearing the cookie must accompany server-side invalidation.

<a id="r12-oauth"></a>
### OAuth 2.0

**Simplest Definition:** OAuth 2.0 delegates permission for a client to access a resource without receiving the user's password.

**How to Explain in an Interview:** OAuth is primarily an authorization framework. A browser SPA is a public client because anything shipped to it can be inspected, so it cannot keep a client secret. I use authorization code flow with PKCE through a maintained SDK, request only required delegated scopes, and register exact SPA redirect URIs. PKCE binds the returned code to the initiating client instance. State protects the authorization response correlation. APIs receive access tokens intended for their audience, while user login semantics are supplied by OpenID Connect.

**Real-World Analogy or Example:** A valet key grants limited car access without sharing the owner's master key.

**Implementation Details:** MSAL Browser 4 authorization-code-with-PKCE flow; SDK handles protocol details:

```ts
import { PublicClientApplication } from "@azure/msal-browser";
const clientId = import.meta.env.VITE_ENTRA_CLIENT_ID;
const tenantId = import.meta.env.VITE_ENTRA_TENANT_ID;
if (!clientId || !tenantId) throw new Error("Missing public identity configuration.");
export const oauthClient = new PublicClientApplication({
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri: window.location.origin,
  },
});
export async function startLogin() {
  await oauthClient.initialize();
  await oauthClient.loginRedirect({ scopes: ["User.Read"] });
}
```

Vite types are assumed. `User.Read` targets Microsoft Graph; use your API's exposed scope for your API. Configure redirect handling at application startup.

<a id="r12-oidc"></a>
### OpenID Connect

**Simplest Definition:** OpenID Connect adds an identity layer to OAuth 2.0 using standardized identity claims and ID tokens.

**How to Explain in an Interview:** OpenID Connect answers who signed in, while OAuth access tokens answer what a client may call. Requesting the openid scope enables the identity layer; profile and email request additional identity information where supported. I let a trusted SDK validate the response, including nonce correlation, and do not send an ID token to an API as authorization. I use stable provider identifiers for account linking because email can change or be absent. Provider metadata and issuer policies must match the intended tenant model.

**Real-World Analogy or Example:** A passport proves identity, while a separately issued permit allows a particular activity.

**Implementation Details:** SDK-mediated identity display; no manual JWT parsing:

```ts
import type { PublicClientApplication } from "@azure/msal-browser";
export async function identifyUser(client: PublicClientApplication) {
  const result = await client.loginPopup({ scopes: ["openid", "profile"] });
  client.setActiveAccount(result.account);
  return {
    accountKey: result.account.homeAccountId,
    displayName: result.account.name ?? "Signed-in user",
  };
}
```

Assumes initialized MSAL and popup invocation from a user action. A display name is untrusted text; let React escape it. Backend identity mapping must use validated provider claims.

<a id="r12-entra"></a>
### Microsoft Entra ID

**Simplest Definition:** Microsoft Entra ID is an identity provider that issues tokens and applies organization identity policies.

**How to Explain in an Interview:** For an Entra-backed SPA, I configure a public client registration with the SPA platform and exact redirect URIs, then use MSAL for authorization code flow with PKCE. The SPA has no client secret. The API has its own audience and exposed permissions, and validates tokens independently. I choose single-tenant or multi-tenant behavior deliberately because accepted issuers and account policies differ. Tenant policies such as consent or conditional access can change the interactive flow, so the UI needs understandable failure and retry paths.

**Real-World Analogy or Example:** A corporate identity desk issues badges, but each building checks whether the badge is valid for its doors.

**Implementation Details:** Public configuration for an already registered single-tenant SPA:

```ts
import type { Configuration } from "@azure/msal-browser";
export function entraConfiguration(
  clientId: string, tenantId: string, registeredRedirectUri: string,
): Configuration {
  const redirect = new URL(registeredRedirectUri);
  if (redirect.protocol !== "https:" && redirect.hostname !== "localhost") {
    throw new Error("Use an HTTPS redirect URI outside local development.");
  }
  return {
    auth: { clientId, authority: `https://login.microsoftonline.com/${tenantId}`,
      redirectUri: redirect.href },
    cache: { cacheLocation: "sessionStorage" },
  };
}
```

Client and tenant IDs are public identifiers, not credentials. This function does not register anything or prove the redirect matches the registration; deployment configuration must ensure that.

<a id="r12-msal"></a>
### MSAL React

**Simplest Definition:** MSAL React integrates MSAL identity state and token acquisition with React providers and hooks.

**How to Explain in an Interview:** I create and initialize one MSAL browser instance, complete redirect handling, and pass it to MsalProvider. Components then use hooks for account state and token requests. I select an account deliberately rather than blindly assuming the first cached account is correct. For API calls, I try acquireTokenSilent first and request interaction only for interaction-required errors. I do not build a parallel token cache or manually refresh tokens. UI authentication remains advisory; the receiving API still validates its own access token and permissions.

**Real-World Analogy or Example:** A reception adapter translates the identity desk's process into the application's normal workflow.

**Implementation Details:** MSAL Browser 4 / React 3; bootstrap before rendering:

```tsx
import { createRoot } from "react-dom/client";
import { MsalProvider, useMsal } from "@azure/msal-react";
import { PublicClientApplication, InteractionRequiredAuthError } from "@azure/msal-browser";
export async function mountIdentity(client: PublicClientApplication, root: HTMLElement) {
  await client.initialize();
  const result = await client.handleRedirectPromise();
  if (result?.account) client.setActiveAccount(result.account);
  createRoot(root).render(<MsalProvider instance={client}><IdentityStatus /></MsalProvider>);
}
function IdentityStatus() {
  const { instance } = useMsal();
  const account = instance.getActiveAccount();
  return <p>{account ? `Signed in as ${account.name ?? "user"}` : "Not signed in"}</p>;
}
export async function graphToken(client: PublicClientApplication) {
  const account = client.getActiveAccount();
  if (!account) throw new Error("Select an account before requesting a token.");
  const request = { account, scopes: ["User.Read"] };
  try { return (await client.acquireTokenSilent(request)).accessToken; }
  catch (error: unknown) {
    if (error instanceof InteractionRequiredAuthError) {
      await client.acquireTokenRedirect(request);
      throw new Error("Redirecting for consent; retry after returning.");
    }
    throw error;
  }
}
```

Use the Graph token only for Graph. Surface non-interaction errors to an error boundary or explicit error UI; never loop automatically on consent failures.

---

<a id="r12-authorization"></a>
## 12.2 Authorization

**Simplest Definition:** Authorization determines whether an authenticated or anonymous principal may perform a specific operation.

**How to Explain in an Interview:** I enforce authorization on the server for every protected operation and record. Authentication alone does not mean a user owns the requested invoice or may approve it. I prefer deny-by-default policies, derive identity from validated credentials, and check both broad permissions and resource relationships. The frontend receives only enough capability information to present a sensible interface. A stale UI permission must not make an unsafe action succeed, so the server always re-evaluates the decision when the request actually arrives.

**Real-World Analogy or Example:** A bank recognizes a customer but still checks ownership before revealing a particular account balance.

**Implementation Details:** A pure policy used after trusted identity and resource loading:

```ts
type Principal = { id: string; permissions: ReadonlySet<string> };
type Invoice = { ownerId: string; status: "draft" | "sent" };
export function mayEditInvoice(user: Principal, invoice: Invoice): boolean {
  return user.permissions.has("invoice:edit")
    && user.id === invoice.ownerId
    && invoice.status === "draft";
}
```

Construct `Principal` only from verified server identity. Never accept `ownerId` or the permission list from the request body as proof.

<a id="r12-rbac"></a>
### Role-Based Access Control

**Simplest Definition:** RBAC assigns permissions to named roles and assigns those roles to users or service principals.

**How to Explain in an Interview:** RBAC makes access manageable when many users share stable job responsibilities. Instead of assigning every permission individually, I map roles to capabilities and evaluate those capabilities at the API boundary. Roles should come from trusted identity or server records, not browser input. I avoid treating a role label as a universal entitlement because tenant, resource, and workflow conditions may still apply. The trade-off is role explosion when requirements become highly contextual; resource-based or attribute-based checks can complement RBAC.

**Real-World Analogy or Example:** A hospital's nurse role grants standard duties but does not automatically grant access to every patient's file.

**Implementation Details:** Server-side role mapping with deny-by-default behavior:

```ts
const rolePermissions = {
  reader: ["invoice:read"],
  editor: ["invoice:read", "invoice:edit"],
  approver: ["invoice:read", "invoice:approve"],
} as const;
export function permissionsForRoles(roles: readonly string[]): Set<string> {
  const permissions = new Set<string>();
  for (const role of roles) {
    if (Object.hasOwn(rolePermissions, role)) {
      for (const permission of rolePermissions[role as keyof typeof rolePermissions]) {
        permissions.add(permission);
      }
    }
  }
  return permissions;
}
```

Unknown roles grant nothing. Entra `roles` claims and delegated `scp` claims have different semantics; map them deliberately.

<a id="r12-permissions"></a>
### Permission-Based UI

**Simplest Definition:** Permission-based UI displays available actions using capabilities supplied by a trusted application service.

**How to Explain in an Interview:** Permission-based UI prevents users from repeatedly discovering that visible actions are unavailable. I prefer capability names such as invoice:approve over scattering role names throughout components, because roles and organizational structure can change. I distinguish hidden actions from disabled actions with an explanation, depending on usability needs. This is not a security boundary: users can modify JavaScript or call endpoints directly. The server independently checks the capability and the specific resource at execution time, including changes made since the page loaded.

**Real-World Analogy or Example:** A menu lists services available to your membership, but the service desk still checks eligibility.

**Implementation Details:** Explicit UI capability contract:

```tsx
type InvoiceCapabilities = { canApprove: boolean; reason?: string };
export function ApproveButton({ capabilities, onApprove }: {
  capabilities: InvoiceCapabilities; onApprove: () => void;
}) {
  if (!capabilities.canApprove) {
    return <p>{capabilities.reason ?? "Approval is unavailable for this invoice."}</p>;
  }
  return <button type="button" onClick={onApprove}>Approve invoice</button>;
}
```

Validate capabilities when reading JSON. `onApprove` must handle a fresh 403 or workflow conflict without pretending success.

<a id="r12-routes"></a>
### Protected Routes

**Simplest Definition:** A protected frontend route delays or redirects navigation based on current authentication state.

**How to Explain in an Interview:** A route guard is a navigation convenience, not authorization. I wait for authentication initialization before deciding whether to render an outlet or send the user to login. I also represent identity-service failures separately so an outage does not create redirect loops. The server still protects every data endpoint, including those fetched directly outside the route. If I preserve a return location, I constrain it to safe application paths and never pass an arbitrary URL into a redirect after successful authentication.

**Real-World Analogy or Example:** A receptionist can direct visitors away from a corridor, but the secure door still needs a lock.

**Implementation Details:** React Router 7 declarative guard:

```tsx
import { Navigate, Outlet } from "react-router";
type AuthState =
  | { kind: "checking" }
  | { kind: "error"; message: string }
  | { kind: "anonymous" }
  | { kind: "authenticated" };
export function RequireLogin({ auth }: { auth: AuthState }) {
  if (auth.kind === "checking") return <p role="status">Checking your session…</p>;
  if (auth.kind === "error") return <p role="alert">{auth.message}</p>;
  if (auth.kind === "anonymous") return <Navigate to="/login" replace />;
  return <Outlet />;
}
```

Place this under an existing router and nest protected routes beneath it. Never ship private data in initial HTML merely because this guard hides it.

<a id="r12-backend"></a>
### Backend Authorization

**Simplest Definition:** Backend authorization enforces access policy in the trusted service handling the request.

**How to Explain in an Interview:** I first authenticate the request, then evaluate the requested operation against validated permissions and the target resource. For JWT APIs, validation includes issuer, audience, signature, expiry, and the intended token type or provider contract. Delegated scopes and application roles are not interchangeable. I check tenant and ownership boundaries to prevent insecure direct object access, even if identifiers are unguessable. I return an appropriate failure without exposing sensitive existence details and record security-relevant decisions without logging credentials or full token contents.

**Real-World Analogy or Example:** A warehouse checks both the signed collection permit and which customer's parcel is being collected.

**Implementation Details:** Express 5 delegated Entra API example; existing read-only repository is injected:

```ts
import type { Express } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
type Invoice = { id: string; ownerSubject: string; tenantId: string; total: number };
type Repository = { findInvoice: (id: string) => Promise<Invoice | null> };
export function registerInvoiceRoute(app: Express, repo: Repository, config: {
  issuer: string; audience: string; jwksUrl: string; tenantId: string;
}) {
  const jwks = createRemoteJWKSet(new URL(config.jwksUrl));
  app.get("/api/invoices/:id", async (req, res) => {
    const header = req.get("authorization");
    if (!header?.startsWith("Bearer ")) { res.sendStatus(401); return; }
    const claims = await jwtVerify(header.slice(7), jwks, {
      issuer: config.issuer, audience: config.audience,
      algorithms: ["RS256"], requiredClaims: ["exp", "sub"],
    }).then(result => result.payload, () => null);
    if (!claims) { res.sendStatus(401); return; }
    const scopes = typeof claims.scp === "string" ? claims.scp.split(" ") : [];
    if (claims.tid !== config.tenantId || !scopes.includes("Invoices.Read")) {
      res.sendStatus(403); return;
    }
    const invoice = await repo.findInvoice(req.params.id);
    if (!invoice || invoice.ownerSubject !== claims.sub ||
        invoice.tenantId !== config.tenantId) { res.sendStatus(404); return; }
    res.json({ id: invoice.id, total: invoice.total });
  });
}
```

Use immutable validated subject/tenant mappings for ownership. Verification failures deliberately produce 401; repository failures propagate to Express error middleware. Add audited error handling, request limits, and provider-specific configuration in a real service.

---

<a id="r12-practices"></a>
## 12.3 Security Best Practices

**Simplest Definition:** Security best practices reduce attack opportunities at browser, network, dependency, and server boundaries.

**How to Explain in an Interview:** I start with trust boundaries and likely threats rather than a checklist of buzzwords. Inputs from URLs, storage, network responses, and third-party scripts are not automatically trustworthy. I combine server authorization, safe rendering, request validation, secure cookies, transport protection, and dependency maintenance because no individual defense covers every attack. I also design observable failures and least-privilege access. The goal is to make unsafe behavior difficult and detectable while keeping normal workflows understandable, rather than silently accepting errors or exposing sensitive debugging details.

**Real-World Analogy or Example:** A bank combines locks, identity checks, transaction limits, and monitoring instead of relying on one camera.

**Implementation Details:** Bounded runtime validation at an API trust boundary:

```ts
type RenameRequest = { name: string };
export function parseRename(value: unknown): RenameRequest {
  if (typeof value !== "object" || value === null || !("name" in value)
      || typeof value.name !== "string") {
    throw new Error("A name is required.");
  }
  const name = value.name.trim();
  if (name.length < 1 || name.length > 80) throw new Error("Name must be 1–80 characters.");
  return { name };
}
```

Validation complements parameterized database operations and authorization; it replaces neither. Apply body-size limits before JSON parsing.

<a id="r12-xss"></a>
### XSS Prevention

**Simplest Definition:** XSS prevention stops untrusted content from executing as script in another user's browser.

**How to Explain in an Interview:** React escapes ordinary text children, which removes many common HTML injection mistakes, but it does not make all browser APIs safe. Dangerous HTML insertion, unsafe URL schemes, third-party scripts, and direct DOM manipulation can still create XSS. I render plain text by default, validate link protocols, and use a maintained sanitizer when rich HTML is genuinely required. Sanitization must match the rendering context. CSP adds defense in depth, while HttpOnly cookies limit token reading but cannot stop injected code from making authenticated requests.

**Real-World Analogy or Example:** Quoting a stranger's words on paper is safe; letting those words operate the building controls is not.

**Implementation Details:** Safe link protocol allowlist and React text escaping:

```tsx
export function ExternalLink({ url, label }: { url: string; label: string }) {
  let parsed: URL;
  try { parsed = new URL(url); }
  catch { return <span>{label} (invalid link)</span>; }
  if (parsed.protocol !== "https:") return <span>{label} (unsupported link)</span>;
  return <a href={parsed.href} target="_blank" rel="noopener noreferrer">{label}</a>;
}
```

For intentional HTML, use an already maintained sanitizer such as DOMPurify with a restrictive policy; never a regular-expression tag remover.

<a id="r12-csrf"></a>
### CSRF Protection

**Simplest Definition:** CSRF protection prevents another site from causing unwanted authenticated state-changing requests.

**How to Explain in an Interview:** CSRF matters when browsers automatically attach credentials, especially cookies. I protect state-changing endpoints with a server-verified CSRF token or another framework-supported strategy, validate expected origins where appropriate, and set suitable SameSite cookies. GET requests must not change state. SameSite and CORS are not complete substitutes for CSRF defenses, and a token that the server never checks achieves nothing. XSS can often defeat CSRF protections, so I treat safe rendering as a separate necessary layer rather than choosing between them.

**Real-World Analogy or Example:** A signed bank session is not enough; a transfer also needs a request-specific confirmation the attacker cannot supply.

**Implementation Details:** Constant-time synchronizer-token comparison after session authentication:

```ts
import { timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
export function csrfGuard(expectedOrigin: string,
  readSessionToken: (req: Request) => string | undefined) {
  return (req: Request, res: Response, next: NextFunction) => {
    const expected = readSessionToken(req);
    const supplied = req.get("x-csrf-token");
    if (req.get("origin") !== expectedOrigin || !expected || !supplied
        || supplied.length > 256) { res.sendStatus(403); return; }
    const a = Buffer.from(expected);
    const b = Buffer.from(supplied);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      res.sendStatus(403); return;
    }
    next();
  };
}
```

Mount on browser-only mutations after session middleware; generate tokens cryptographically and bind them to sessions. Define a deliberate policy for clients without Origin rather than blindly weakening this check.

<a id="r12-tokens"></a>
### Secure Token Handling

**Simplest Definition:** Secure token handling limits where credentials exist, how long they work, and which resources receive them.

**How to Explain in an Interview:** An access token is a bearer credential, so possession can be enough to use it. I request minimal scopes, acquire tokens through the identity SDK, and send them only to the intended HTTPS resource. Browser storage choices have trade-offs: persistent storage increases exposure duration, while memory does not survive reloads and still cannot defeat active XSS. I never log tokens or put them in query strings. A backend-for-frontend can keep tokens out of JavaScript, but then cookie and CSRF defenses become important.

**Real-World Analogy or Example:** A temporary access badge should open one building and should not be photocopied into every document.

**Implementation Details:** A token is sent only to a fixed API origin:

```ts
export async function getInvoiceSummary(accessToken: string, signal?: AbortSignal) {
  const response = await fetch("https://api.example.com/invoices/summary", {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    redirect: "error", signal,
  });
  if (!response.ok) throw new Error(`Summary request failed (${response.status}).`);
  const body: unknown = await response.json();
  return body;
}
```

The reserved example domain is a placeholder for your API; acquire a token for that API's audience, not Graph. Validate the response before use. Do not create a generic authenticated fetch that accepts arbitrary URLs.

<a id="r12-https"></a>
### HTTPS

**Simplest Definition:** HTTPS encrypts and authenticates HTTP transport using TLS.

**How to Explain in an Interview:** HTTPS protects requests and responses from passive reading and many forms of network tampering, including credentials and application code. It does not fix a compromised endpoint, XSS, or missing authorization. I terminate TLS at a controlled proxy or server, redirect HTTP safely, and use Secure cookies. HSTS tells browsers to require HTTPS after receiving the policy, but enabling subdomain coverage or preload has operational consequences. Behind proxies, trusted forwarding configuration matters because blindly trusting client-supplied protocol headers can create incorrect security decisions.

**Real-World Analogy or Example:** An armored delivery truck protects the journey, not the honesty of the warehouse receiving it.

**Implementation Details:** Nginx HTTPS-only application endpoint; certificate paths are deployment prerequisites:

```nginx
server {
    listen 80;
    server_name app.example.com;
    return 308 https://app.example.com$request_uri;
}
server {
    listen 443 ssl;
    server_name app.example.com;
    ssl_certificate /etc/nginx/tls/fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    add_header Strict-Transport-Security "max-age=31536000" always;
    location / { proxy_pass http://127.0.0.1:3000; }
}
```

These are server-native paths, not local commands. Verify TLS readiness before enabling long-lived HSTS; do not casually add `includeSubDomains` or preload.

<a id="r12-cors"></a>
### CORS

**Simplest Definition:** CORS controls which browser origins may read cross-origin HTTP responses.

**How to Explain in an Interview:** CORS is a browser-enforced response-sharing policy, not authentication or a firewall. A script may be blocked from reading a response even though a request reaches the server, and non-browser clients are not constrained by it. I allow known origins, methods, and headers, and use credentialed requests only when needed. A wildcard origin cannot be used with credentialed response sharing. I handle preflight requests and cache variation correctly, while keeping server authorization and CSRF protections independent of the CORS configuration.

**Real-World Analogy or Example:** A receptionist decides which neighboring offices may read a notice; that is not permission to withdraw money.

**Implementation Details:** Express 5 with the existing `cors` middleware package:

```ts
import express from "express";
import cors from "cors";
const app = express();
app.use("/api", cors({
  origin: "https://app.example.com",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  credentials: true,
  maxAge: 600,
}));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
export default app;
```

Middleware handles OPTIONS preflights. This example does not authenticate anything; mount real authentication and CSRF checks on protected routes. Add Authorization only when using bearer requests.

<a id="r12-csp"></a>
### Content Security Policy

**Simplest Definition:** CSP is a response-header policy restricting where a page may load or execute resources.

**How to Explain in an Interview:** CSP reduces the impact of injection by restricting script sources and other capabilities. I deploy it as a response header, start with report-only observation when migrating an existing application, and remove unnecessary sources rather than adding unsafe-inline to silence every failure. Nonces must be unpredictable, generated per response, and attached only to trusted scripts. Framework hydration, styling libraries, and identity-provider endpoints need intentional integration. CSP is defense in depth, not a replacement for output escaping, sanitization, or server authorization.

**Real-World Analogy or Example:** A venue admits only approved suppliers, reducing damage if someone slips an unexpected delivery request into the paperwork.

**Implementation Details:** Static external-script SPA policy, not a universal Next.js policy:

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://api.example.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'
```

For diagnosis without enforcement:

```http
Content-Security-Policy-Report-Only: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'
```

MSAL applications must allow their exact identity/token endpoints and any required frames. Inline styles/scripts and SSR streaming need a deliberate nonce/hash strategy; do not claim this static policy fits them unchanged.

<a id="r12-dependencies"></a>
### Dependency Security

**Simplest Definition:** Dependency security manages risks introduced by packages, transitive packages, build scripts, and update practices.

**How to Explain in an Interview:** I treat dependencies as executable supply-chain inputs rather than harmless utilities. I keep a lockfile, use reproducible CI installs, review advisories and package changes, and remove unused packages. An audit warning needs contextual triage: reachability, environment, exploit conditions, and available fixes matter. Conversely, a clean audit is not proof of safety. I avoid automatic force upgrades because they can introduce breaking changes, and I run focused tests after updates. Build-time packages and install scripts can also affect credentials and generated artifacts.

**Real-World Analogy or Example:** A restaurant checks both ingredients and suppliers, including ingredients hidden inside prepared sauces.

**Implementation Details:** Review-only local/CI checklist, shown as configuration rather than commands executed here:

```yaml
# Checklist consumed by a team's review process, not a CI runner.
dependency_review:
  required_evidence:
    - committed lockfile matches manifest
    - direct and transitive advisory impact assessed
    - package maintainer and release changes reviewed
    - install scripts and license changes reviewed
    - targeted tests pass after update
  reject:
    - unexplained lockfile source changes
    - forced major upgrades without migration review
    - credentials embedded in registry URLs
```

Use your platform's actual dependency review/scanning integration in CI. No audit, install, or network request was performed for these notes.

<a id="r12-env"></a>
### Environment Variable Safety

**Simplest Definition:** Environment variable safety keeps server secrets out of client-visible configuration and build output.

**How to Explain in an Interview:** Frontend environment variables are usually build-time substitutions, not a secret store. Vite variables with its public prefix and Next variables with NEXT_PUBLIC can appear in downloaded JavaScript. Public API origins, tenant IDs, and SPA client IDs can be exposed; passwords, signing keys, and client secrets cannot. I keep privileged calls on a server and validate configuration early. A missing variable should fail clearly rather than silently choosing an unsafe default, and source maps or generated files must not accidentally disclose server configuration.

**Real-World Analogy or Example:** Printing a phone number on a brochure is fine; printing the office alarm code there is not.

**Implementation Details:** Vite public configuration with runtime protocol validation:

```ts
/// <reference types="vite/client" />
const rawOrigin: unknown = import.meta.env.VITE_API_ORIGIN;
if (typeof rawOrigin !== "string") throw new Error("VITE_API_ORIGIN is required.");
const api = new URL(rawOrigin);
const local = api.hostname === "localhost" || api.hostname === "127.0.0.1";
if (api.protocol !== "https:" && !(import.meta.env.DEV && local && api.protocol === "http:")) {
  throw new Error("API origin must use HTTPS outside local development.");
}
if (api.username || api.password) throw new Error("Do not embed credentials in API URLs.");
export const apiOrigin = api.origin;
```

Browser visibility is expected here. A SPA must never receive a client secret, even through an unprefixed variable manually injected by build tooling.
