Notes are prepared by Harshal Dhake

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#authentication-security">13. ANGULAR AUTHENTICATION AND SECURITY</a>
│   │
│   ├── <a href="#authentication">13.1 Authentication</a>
│   │   ├── <a href="#login-logout">Login and Logout</a>
│   │   ├── <a href="#jwt">JWT Authentication</a>
│   │   ├── <a href="#oauth">OAuth 2.0</a>
│   │   ├── <a href="#oidc">OpenID Connect</a>
│   │   ├── <a href="#entra-msal">Microsoft Entra ID / MSAL</a>
│   │   └── <a href="#sessions">Session Management</a>
│   │
│   ├── <a href="#authorization">13.2 Authorization</a>
│   │   ├── <a href="#rbac">Role-Based Access Control</a>
│   │   ├── <a href="#guards">Route Guards</a>
│   │   ├── <a href="#permission-ui">Permission-Based UI</a>
│   │   └── <a href="#server-authorization">Server-Side Authorization</a>
│   │
│   └── <a href="#security-practices">13.3 Security Best Practices</a>
│       ├── <a href="#xss">XSS Prevention</a>
│       ├── <a href="#csrf">CSRF Protection</a>
│       ├── <a href="#sanitization">Angular Sanitization</a>
│       ├── <a href="#csp">Content Security Policy</a>
│       ├── <a href="#tokens">Secure Token Handling</a>
│       ├── <a href="#https">HTTPS</a>
│       └── <a href="#dependencies">Dependency Security</a>
│
</pre>

> Independent defensive examples, not a complete identity implementation. Prefer a maintained OAuth/OIDC library or a same-origin backend-for-frontend (BFF). `AuthState`, `SessionService`, and application API types in fragments are explicitly application-defined contracts, not Angular APIs. Standalone Angular uses `provideHttpClient` and functional guards/interceptors here. No browser-delivered configuration can contain a confidential secret. Security decisions and resource authorization must be enforced by trusted servers.

<a id="authentication-security"></a>
# 13. ANGULAR AUTHENTICATION AND SECURITY

**Simplest Definition:** Authentication establishes identity; authorization controls access; application security protects those processes and the data around them.

**How to Explain in an Interview:** Angular runs in a browser controlled by the user, so I never treat its guards, hidden buttons, or decoded claims as a security boundary. The client provides a usable sign-in experience and sends credentials through a deliberate architecture, while the backend validates sessions or access tokens and authorizes every operation. I also address XSS, CSRF, transport security, dependencies, and sensitive logging. There is no single secure storage switch: cookie sessions and browser-held tokens have different threats and operational trade-offs.

**Real-World Analogy or Example:** A building directory can hide restricted rooms, but only the locked door and access-control system actually enforce entry.

**Implementation Details:** A same-origin session-based application can query a minimal identity endpoint:

```ts
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  currentUser() {
    return this.http.get<{ id: string; displayName: string }>('/api/session');
  }
}
```

| Layer | Responsibility | Not sufficient alone |
|---|---|---|
| Client | Navigation and permission-aware UI | Guard or hidden button |
| Identity provider | Authenticate and issue protocol responses | Decoding JWT payload |
| API/BFF | Validate credentials; authorize resource access | Trusting client role flags |
| Browser defenses | Reduce XSS/CSRF impact | “Secure” storage claims |

<a id="authentication"></a>
## 13.1 Authentication

**Simplest Definition:** Authentication verifies which identity is interacting with the application.

**How to Explain in an Interview:** I avoid implementing an identity protocol from scratch. I select a maintained provider integration and decide whether the browser holds access tokens or uses a backend session. The client needs explicit unknown, authenticated, and anonymous states so startup does not briefly show protected content or redirect incorrectly. Authentication is not authorization: even a valid session may lack access to a particular account. I handle expiry, logout, and network failure separately instead of treating every request error as proof that the user signed out.

**Real-World Analogy or Example:** A support portal first checks the existing session before deciding whether to show the dashboard or sign-in page.

**Implementation Details:**

```ts
import { signal } from '@angular/core';
type IdentityState =
  | { kind: 'unknown' }
  | { kind: 'anonymous' }
  | { kind: 'authenticated'; user: { id: string; name: string } }
  | { kind: 'unavailable' };
const identity = signal<IdentityState>({ kind: 'unknown' });
```

Treat an unavailable session endpoint differently from a confirmed 401; avoid rendering privileged data during unresolved initialization.

<a id="login-logout"></a>
### Login and Logout

**Simplest Definition:** Login establishes an authenticated session; logout ends local and, where supported, server or identity-provider sessions.

**How to Explain in an Interview:** Login is more than toggling an isLoggedIn flag. A trusted server or identity provider verifies credentials and creates an appropriate session or protocol response. On logout I invalidate the application session, clear user-scoped caches, and handle provider logout according to the product's needs. Clearing browser state alone does not revoke a stolen credential. I also validate return destinations and protect state-changing logout endpoints against CSRF, because redirect handling and session termination are part of the security design.

**Real-World Analogy or Example:** A shared computer must not show the previous user's cached invoices after logout and a different user's login.

**Implementation Details:** Component fields; same-origin BFF handles identity-provider redirect and session invalidation:

```ts
import { inject, DestroyRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
private readonly http = inject(HttpClient);
private readonly destroyRef = inject(DestroyRef);
logout() {
  this.http.post<void>('/api/logout', {}).pipe(
    takeUntilDestroyed(this.destroyRef)
  ).subscribe({
    next: () => this.userCache.clear(),
    error: () => this.logoutError.set('Logout could not be confirmed. Retry.')
  });
}
```

`userCache` and `logoutError` are application members. Do not claim server logout succeeded when the request failed.

<a id="jwt"></a>
### JWT Authentication

**Simplest Definition:** JWT is a signed claims format often used for access tokens; the format itself is not a complete authentication protocol.

**How to Explain in an Interview:** A JWT payload is encoded, not encrypted by default, so I do not put secrets in it or trust it simply because I can decode it. The API validates the signature with trusted keys, allowed algorithms, issuer, audience, and relevant time claims, then applies authorization rules. The browser may use claims for presentation only. Access tokens and ID tokens have different intended recipients. Key rotation, token lifetime, and revocation strategy matter because a valid stolen bearer token can usually be replayed until it expires.

**Real-World Analogy or Example:** A signed visitor pass can be read by anyone holding it, but a guard verifies its issuer, destination, and validity before entry.

**Implementation Details:** Trusted Node/TypeScript API boundary, assuming the optional `jose` library and a configured trusted issuer:

```ts
import { createRemoteJWKSet, jwtVerify } from 'jose';
const trustedKeys = createRemoteJWKSet(
  new URL('https://identity.example.com/.well-known/jwks.json')
);
async function verifyAccessToken(token: string) {
  return jwtVerify(token, trustedKeys, {
    issuer: 'https://identity.example.com/',
    audience: 'orders-api',
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'sub']
  });
}
```

Provider-specific validation can require more checks. Never choose the trusted key URL or expected issuer from unvalidated token content.

<a id="oauth"></a>
### OAuth 2.0

**Simplest Definition:** OAuth 2.0 delegates permission to access an API without sharing the resource owner's password with the client.

**How to Explain in an Interview:** OAuth is primarily an authorization framework, not a standalone login identity protocol. For browser applications I use a maintained library implementing authorization code flow with PKCE and provider-recommended protections. The browser is a public client and cannot keep a client secret. Requested scopes should be minimal, redirect URIs exact, and state validation handled correctly. PKCE protects authorization-code exchange, but it does not make an XSS-compromised page trustworthy or remove the need for the resource server to validate access tokens.

**Real-World Analogy or Example:** A calendar application receives permission to read events without learning the user's identity-provider password.

**Implementation Details:** Public-client configuration contract to map into a provider SDK, not a homemade protocol implementation:

```ts
const oauthSettings = {
  clientId: 'public-spa-client-id',
  authority: 'https://identity.example.com',
  redirectUri: 'https://app.example.com/auth/callback',
  responseType: 'code',
  scopes: ['calendar.read']
} as const;
```

No client secret belongs here. The selected SDK must generate and validate PKCE/state, process redirects, and enforce its documented flow requirements.

<a id="oidc"></a>
### OpenID Connect

**Simplest Definition:** OpenID Connect adds an identity layer to OAuth 2.0 using standardized authentication responses and ID tokens.

**How to Explain in an Interview:** I use OIDC when the application needs to sign users in, not merely obtain delegated API permission. The openid scope requests that identity layer, and the library validates the ID token and relevant nonce, issuer, audience, and timing requirements. An ID token is for the client and is not a substitute for an API access token. I use a stable subject plus issuer to identify an account rather than an editable email address, and I let a maintained library handle discovery and protocol validation.

**Real-World Analogy or Example:** A company portal signs a user in with OIDC, then obtains a separate access token for its expense API.

**Implementation Details:** Provider SDK request fragment:

```ts
const signInRequest = {
  scopes: ['openid', 'profile', 'api://expenses/expenses.read']
};
type AccountKey = { issuer: string; subject: string };
const accountKey = (claims: AccountKey) => JSON.stringify([claims.issuer, claims.subject]);
```

Only map claims into `AccountKey` after protocol validation. Email and display name are presentation data, not durable authorization keys.

<a id="entra-msal"></a>
### Microsoft Entra ID / MSAL

**Simplest Definition:** Microsoft Entra ID is an identity provider; MSAL is Microsoft's optional client library family for integrating its authentication flows.

**How to Explain in an Interview:** I register a public SPA client with appropriate redirect URIs and use supported MSAL Angular and browser package versions. MSAL handles protocol mechanics, account selection, and token acquisition; I request only the API scopes needed. Initialization and redirect handling must finish before interactive calls, and interaction-required responses need an intentional user flow. MSAL guards improve navigation but cannot protect backend data. I also narrowly configure any token-attaching interceptor and treat cache location as a threat-model decision, not a guarantee of security.

**Real-World Analogy or Example:** An employee application signs in through Entra and requests an access token only for the organization's expense API.

**Implementation Details:** Component method fragment using configured `MsalService`; initialization and redirect handling are prerequisites:

```ts
import { inject, DestroyRef } from '@angular/core';
import { MsalService } from '@azure/msal-angular';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
private readonly msal = inject(MsalService);
private readonly destroyRef = inject(DestroyRef);
signIn() {
  this.msal.loginPopup({
    scopes: ['api://YOUR-API-CLIENT-ID/expenses.read']
  }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
    next: result => this.msal.instance.setActiveAccount(result.account),
    error: () => this.signInError.set('Sign-in did not complete.')
  });
}
```

`signInError` is a component signal. Configure MSAL providers per the installed major; do not combine redirect-bootstrap and popup examples as if they were a complete setup.

<a id="sessions"></a>
### Session Management

**Simplest Definition:** Session management controls authenticated lifetime, renewal, expiry, revocation, and account transitions.

**How to Explain in an Interview:** A good session design defines idle and absolute timeouts, refresh behavior, logout semantics, and what happens across tabs or devices. With a BFF, an HttpOnly cookie can keep session credentials out of JavaScript, but XSS may still act through the user's session and CSRF remains relevant. With browser tokens, I avoid unbounded refresh loops and coordinate renewal through the identity library. The server enforces expiry and revocation; a client countdown is only helpful presentation and cannot extend a session.

**Real-World Analogy or Example:** A banking app warns before inactivity logout while the server independently refuses an expired session.

**Implementation Details:** Example response header from a trusted same-origin server, not Angular:

```http
Set-Cookie: __Host-session=opaque-random-id; Path=/; Secure; HttpOnly; SameSite=Lax
Cache-Control: no-store
```

Use high-entropy server-generated IDs, rotate on authentication/privilege changes, invalidate server-side on logout, and choose SameSite policy with the actual redirect flow. Do not log cookie values.

<a id="authorization"></a>
## 13.2 Authorization

**Simplest Definition:** Authorization decides whether an authenticated or anonymous caller may perform a particular operation on a resource.

**How to Explain in an Interview:** I separate identity from permission. A signed-in user may read their own invoice but not another customer's invoice, and an administrator may still be restricted by tenant or workflow state. The API evaluates those rules on every relevant request using trusted identity and current resource data. Angular can mirror permissions to guide users, but any browser value can be changed. I prefer deny-by-default policies and explicit operation names so business rules remain understandable and testable as the system grows.

**Real-World Analogy or Example:** Being an employee proves membership, not permission to approve every department's expenses.

**Implementation Details:** Pure policy illustration, invoked on a trusted server after authentication:

```ts
type Actor = { tenantId: string; permissions: readonly string[] };
type Invoice = { tenantId: string; status: 'draft' | 'approved' };
function mayApprove(actor: Actor, invoice: Invoice): boolean {
  return actor.tenantId === invoice.tenantId &&
    actor.permissions.includes('invoice.approve') &&
    invoice.status === 'draft';
}
```

Use trusted server records for both objects; never accept caller-supplied permissions as proof.

<a id="rbac"></a>
### Role-Based Access Control

**Simplest Definition:** RBAC assigns permissions through roles such as reader, editor, or administrator.

**How to Explain in an Interview:** Roles group capabilities so access administration stays manageable. I prefer mapping roles to named permissions rather than scattering role-name checks through every component and endpoint. Roles can be scoped to an organization or project, and permission changes may need faster enforcement than a long-lived token allows. RBAC is easy to understand for broad responsibilities, but resource ownership and contextual rules often require additional policy checks. A role label in browser state is only useful for presentation until a trusted server verifies it.

**Real-World Analogy or Example:** A project editor can update one project's tasks but cannot administer another project's membership.

**Implementation Details:** Server-side role mapping illustration:

```ts
type Role = 'reader' | 'editor';
const permissions: Record<Role, readonly string[]> = {
  reader: ['document.read'],
  editor: ['document.read', 'document.update']
};
function hasPermission(roles: readonly Role[], required: string) {
  return roles.some(role => permissions[role].includes(required));
}
```

Also enforce project membership and record-level constraints; a role map alone is incomplete authorization.

<a id="guards"></a>
### Route Guards

**Simplest Definition:** Route guards control Angular navigation decisions, not server access.

**How to Explain in an Interview:** I use guards to avoid sending users into pages they cannot use and to preserve a clear sign-in experience. A functional guard can return a boolean, a redirect tree, a promise, or an observable. If authentication initialization is asynchronous, the guard must wait rather than treating unknown state as logged out. I return a redirect instead of navigating imperatively and then returning false. Guards remain client-side convenience: users can bypass them, so APIs must independently authenticate and authorize every protected operation.

**Real-World Analogy or Example:** A dashboard route redirects an anonymous user to sign-in while the dashboard API separately refuses anonymous requests.

**Implementation Details:** Assumes application `AuthState.isAuthenticated()` reflects already resolved initialization:

```ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthState } from './auth-state';
export const signedInGuard: CanActivateFn = () => {
  const auth = inject(AuthState);
  return auth.isAuthenticated()
    ? true
    : inject(Router).createUrlTree(['/login']);
};
```

For unresolved state return a resolving observable/promise. Validate any post-login return URL; do not redirect to arbitrary supplied origins.

<a id="permission-ui"></a>
### Permission-Based UI

**Simplest Definition:** Permission-aware UI shows or enables actions based on the capabilities the application believes the user has.

**How to Explain in an Interview:** I use permission-aware UI to reduce confusion, not to enforce security. Hiding an irrelevant action makes workflows clearer, while disabling it with an explanation can help users understand requirements. The permission view should update after account or tenant changes and should not be inferred from a single hard-coded role name everywhere. Every corresponding backend operation still performs authorization. I also handle a server 403 gracefully because permissions may change after the page loads or depend on resource conditions the client does not know.

**Real-World Analogy or Example:** An invoice page offers Approve only to eligible reviewers, but the server rechecks amount limits and separation-of-duties rules.

**Implementation Details:** Template assumes an injected permission facade with a synchronous check:

```html
@if (permissions.has('invoice.approve')) {
  <button type="button" [disabled]="submitting()" (click)="approve()">
    Approve invoice
  </button>
}
@if (approvalDenied()) {
  <p role="status">Approval is no longer available. Refresh permissions or contact support.</p>
}
```

Do not preload unauthorized sensitive data and merely hide it with CSS.

<a id="server-authorization"></a>
### Server-Side Authorization

**Simplest Definition:** Server-side authorization enforces access rules in a trusted environment before data is returned or changed.

**How to Explain in an Interview:** The server must validate credentials and then authorize the specific action on the specific resource. I scope database queries by tenant or owner rather than fetching arbitrary IDs and trusting a client filter. I also enforce allowed field changes so a caller cannot elevate privileges through extra JSON properties. Some operations need transactional checks to prevent races between authorization and mutation. Consistent denial responses, audit records, and tests for cross-tenant access are important; a frontend guard cannot compensate for a missing server policy.

**Real-World Analogy or Example:** Changing `/invoices/123` to another ID must not reveal another customer's invoice.

**Implementation Details:** Trusted API pseudocode; `db` and `requireIdentity` are application server functions:

```ts
async function readInvoice(request: Request, invoiceId: string) {
  const actor = await requireIdentity(request);
  const invoice = await db.invoice.findFirst({
    where: { id: invoiceId, tenantId: actor.tenantId }
  });
  if (!invoice) return new Response('Not found', { status: 404 });
  if (!actor.permissions.includes('invoice.read'))
    return new Response('Forbidden', { status: 403 });
  return Response.json({ id: invoice.id, total: invoice.total });
}
```

Return an explicit safe projection; never serialize secret-bearing database records indiscriminately.

<a id="security-practices"></a>
## 13.3 Security Best Practices

**Simplest Definition:** Security practices combine safe rendering, request protections, trusted enforcement, and maintained dependencies.

**How to Explain in an Interview:** I approach security as layers with different responsibilities. Angular's binding protections reduce XSS risk, cookies and request tokens help address CSRF in the right architecture, and HTTPS protects transport. None of those replaces API authorization or secure identity handling. I keep dependencies supported, avoid logging credentials, and use CSP as defense in depth. I also examine failure paths and account switching because sensitive data leaks often come from stale caches or permissive fallback behavior rather than the primary login screen.

**Real-World Analogy or Example:** A secure account page needs safe message rendering, protected updates, correct cache headers, and backend policy checks together.

**Implementation Details:** Standalone HTTP bootstrap fragment:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withXsrfConfiguration } from '@angular/common/http';
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withXsrfConfiguration({
    cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN'
  }))]
};
```

This configures client token copying for supported requests; the server must issue and validate the CSRF token. It is not complete security middleware.

<a id="xss"></a>
### XSS Prevention

**Simplest Definition:** XSS prevention stops untrusted content from executing as application-origin script.

**How to Explain in an Interview:** I prefer text interpolation and normal Angular bindings instead of writing untrusted strings into DOM APIs. User-provided content is data, never a template to compile or script to execute. Angular protects supported binding contexts, but direct DOM manipulation, third-party widgets, and sanitizer bypass calls can escape those protections. For genuine rich text I use a carefully maintained sanitization policy and still apply defense in depth such as CSP. XSS can read JavaScript-accessible tokens and can also act through a cookie-backed session.

**Real-World Analogy or Example:** A support message containing markup should display as text unless the product deliberately supports sanitized rich text.

**Implementation Details:**

```html
<p>{{ customerMessage() }}</p>
<pre [textContent]="logText()"></pre>
```

Do not assign untrusted strings to `nativeElement.innerHTML`, create scripts from them, or dynamically compile them as Angular templates. Sanitization does not replace server validation and authorization.

<a id="csrf"></a>
### CSRF Protection

**Simplest Definition:** CSRF protection prevents another site from causing a browser to perform unauthorized state-changing requests using automatically sent credentials.

**How to Explain in an Interview:** CSRF matters especially with cookie authentication because the browser may attach credentials without the attacking site knowing their value. I combine a server-validated anti-CSRF mechanism, appropriate SameSite cookies, origin checks, and safe HTTP semantics. Angular can copy a readable XSRF cookie into a header for supported same-origin requests, but the server must verify it and tie it to the session according to the chosen pattern. CORS is not a universal CSRF defense, and GET requests must never perform state-changing business operations.

**Real-World Analogy or Example:** A transfer endpoint requires a legitimate session plus a CSRF proof, not merely a session cookie sent by the browser.

**Implementation Details:** Same-origin Angular request, paired with the `withXsrfConfiguration` example:

```ts
// Inside a service with injected HttpClient:
renameProject(id: string, name: string) {
  return this.http.patch<void>(`/api/projects/${encodeURIComponent(id)}`, { name });
}
```

The CSRF cookie is intentionally readable by JavaScript; the authentication cookie can remain HttpOnly. Angular does not add its XSRF header to arbitrary cross-origin URLs; design and validate those flows separately.

<a id="sanitization"></a>
### Angular Sanitization

**Simplest Definition:** Angular sanitization removes unsafe values from supported binding contexts, such as untrusted HTML.

**How to Explain in an Interview:** Angular treats bound values as untrusted and applies context-sensitive protection where it can. Text interpolation escapes content, while HTML bindings can sanitize unsafe markup. Resource URLs and direct DOM APIs require special care because Angular cannot safely infer every intent. I do not call bypassSecurityTrustHtml merely to make a sanitizer warning disappear: that marks a value trusted and disables a protection rather than cleaning it. I prefer plain text or a narrowly defined rich-text pipeline, with review for any unavoidable trust boundary.

**Real-World Analogy or Example:** A CMS description may allow basic formatting, but a user-supplied script must never become executable content.

**Implementation Details:** Ordinary HTML binding:

```html
<article [innerHTML]="cmsDescription()"></article>
```

Angular sanitizes this supported HTML binding, but do not assume it enforces a product-specific allowlist, validates URLs for every business rule, or protects later third-party DOM rewrites. No sanitizer-bypass example is appropriate for untrusted CMS input.

<a id="csp"></a>
### Content Security Policy

**Simplest Definition:** CSP is a browser-enforced response policy that restricts resource loading and script execution.

**How to Explain in an Interview:** I use CSP as defense in depth alongside safe rendering. A nonce-based policy allows explicitly approved scripts and styles while making injected inline content harder to execute. The server must generate a fresh unpredictable nonce per response and apply it consistently to intended content and Angular's dynamic styles. I roll policies out with reporting and test third-party integrations. CSP is not an excuse to allow unsafe DOM insertion, and broad wildcards or unsafe-inline can undermine the protection I expected to gain.

**Real-World Analogy or Example:** The browser accepts the application's approved startup script but blocks an injected inline script without the response nonce.

**Implementation Details:** Illustrative server-generated response; replace the placeholder with the same fresh nonce throughout:

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-RESPONSE_NONCE'; style-src 'self' 'nonce-RESPONSE_NONCE'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
```

```html
<app-root ngCspNonce="RESPONSE_NONCE"></app-root>
<script nonce="RESPONSE_NONCE" src="main.js" type="module"></script>
```

Adapt `connect-src`, images, fonts, and identity-provider requirements explicitly. Never deploy a fixed nonce; SSR/hydration and Trusted Types need version-specific testing.

<a id="tokens"></a>
### Secure Token Handling

**Simplest Definition:** Token handling minimizes credential exposure, limits where credentials are sent, and manages their lifetime deliberately.

**How to Explain in an Interview:** There is no browser token storage location that makes a compromised application safe. Local storage persists and is readable by JavaScript; memory reduces persistence but remains exposed to active XSS; HttpOnly cookies prevent direct script reads but still need CSRF defenses and do not stop all session abuse. I prefer a BFF when its operational trade-offs fit, otherwise I use a maintained identity library. I request minimal scopes, use short lifetimes, never log tokens, and attach bearer credentials only to explicitly trusted API destinations.

**Real-World Analogy or Example:** A telemetry request or external image request must never receive the expense API access token.

**Implementation Details:** Functional interceptor fragment with an application-defined memory credential service; intentionally same-origin and tightly path-scoped:

```ts
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { AccessTokenSource } from './access-token-source';
export const apiTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const tokens = inject(AccessTokenSource);
  const trustedOrigin = 'https://app.example.com';
  const target = new URL(req.url, trustedOrigin);
  const allowed = req.url.startsWith('/api/expenses/') &&
    target.origin === trustedOrigin &&
    target.pathname.startsWith('/api/expenses/');
  const token = allowed ? tokens.current() : null;
  return next(token ? req.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  }) : req);
};
```

Replace the example origin with the deployed application origin. The parsed pathname check rejects normalized parent-path traversal outside the API prefix; the API must use consistent URL normalization. `current()` assumes a valid acquired token; expiry/renewal belongs to the identity integration. Memory is not inherently secure, and this example is not needed for a cookie-only BFF.

<a id="https"></a>
### HTTPS

**Simplest Definition:** HTTPS uses TLS to authenticate the server and protect data in transit.

**How to Explain in an Interview:** I serve the application and APIs over HTTPS, avoid mixed content, and configure secure redirects and cookies at the server or edge. TLS prevents network observers from casually reading or altering traffic, but it does not make a malicious origin trustworthy or protect data after XSS executes in the page. I use HSTS only after verifying that the intended host configuration is ready, especially before including subdomains. Certificate renewal and proxy settings are operational security concerns, not Angular template settings.

**Real-World Analogy or Example:** A user on public Wi-Fi should not expose session credentials while opening the account dashboard.

**Implementation Details:** Production server response-header fragment:

```http
Strict-Transport-Security: max-age=31536000
Set-Cookie: __Host-session=opaque-id; Secure; HttpOnly; Path=/; SameSite=Lax
```

Add `includeSubDomains` only when every relevant subdomain supports HTTPS. Do not disable certificate validation to “fix” API connectivity, and keep production API URLs on HTTPS.

<a id="dependencies"></a>
### Dependency Security

**Simplest Definition:** Dependency security reduces risk from vulnerable, abandoned, compromised, or unexpectedly changed packages.

**How to Explain in an Interview:** I keep Angular and identity libraries on supported compatible releases, review advisories, and commit lockfiles for reproducible dependency resolution. Automated audit output is useful input, not a complete security verdict: reachability, runtime exposure, and available fixes matter. I review new dependencies and update changes rather than running forced upgrades blindly. CI should test updates, scan for accidental secrets, and protect publishing credentials. Browser bundles are public artifacts, so environment files and build-time replacement cannot hide confidential keys.

**Real-World Analogy or Example:** A rich-text library advisory triggers a targeted upgrade and regression tests for content rendering, not merely suppression of the warning.

**Implementation Details:** Illustrative CI steps, not commands required for these notes:

```yaml
steps:
  - run: npm ci
  - run: npm audit --omit=dev
  - run: npm test -- --watch=false
  - run: npm run build
```

Use the repository's actual runner flags and CI platform syntax. Review dev/build dependencies too; omitting them from one runtime audit does not make the build chain safe.

Official references: [Angular security](https://angular.dev/best-practices/security), [HTTP security](https://angular.dev/guide/http/security), [Route guards](https://angular.dev/guide/routing/route-guards), [MSAL guard limitations](https://learn.microsoft.com/en-us/entra/msal/javascript/angular/msal-guard), [OAuth security best current practice (RFC 9700)](https://www.rfc-editor.org/rfc/rfc9700.html). Library initialization details evolve; verify the version used by your project.
