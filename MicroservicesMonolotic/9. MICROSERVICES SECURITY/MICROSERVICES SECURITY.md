Notes are prepared by Harshal Dhake

<pre>
<a href="#m9">9. MICROSERVICES SECURITY</a>
│   │
│   ├── <a href="#m9-1">9.1 Authentication</a>
│   │   ├── <a href="#m9-1-1">JWT</a>
│   │   ├── <a href="#m9-1-2">OAuth 2.0</a>
│   │   ├── <a href="#m9-1-3">OpenID Connect</a>
│   │   ├── <a href="#m9-1-4">Microsoft Entra ID</a>
│   │   └── <a href="#m9-1-5">Identity Provider</a>
│   │
│   ├── <a href="#m9-2">9.2 Authorization</a>
│   │   ├── <a href="#m9-2-1">Role-Based Access Control</a>
│   │   ├── <a href="#m9-2-2">Policy-Based Authorization</a>
│   │   ├── <a href="#m9-2-3">Claims-Based Authorization</a>
│   │   ├── <a href="#m9-2-4">Service-to-Service Authorization</a>
│   │   └── <a href="#m9-2-5">Least Privilege</a>
│   │
│   └── <a href="#m9-3">9.3 Advanced Security</a>
│       ├── <a href="#m9-3-1">API Security</a>
│       ├── <a href="#m9-3-2">Mutual TLS (mTLS)</a>
│       ├── <a href="#m9-3-3">Managed Identity</a>
│       ├── <a href="#m9-3-4">Azure Key Vault</a>
│       ├── <a href="#m9-3-5">Secret Management</a>
│       ├── <a href="#m9-3-6">Network Isolation</a>
│       └── <a href="#m9-3-7">Zero Trust Principles</a>
│
</pre>

> **Scope:** Defensive design notes and independent .NET 10 examples, not a security review or changes to an identity system. No registrations, role grants, token requests, or deployments were executed. API examples require compatible `Microsoft.Identity.Web` and JWT bearer packages. Azure SDK examples identify their packages and require authorized existing resources. Never log access tokens, secrets, or full credential-bearing configuration.

<a id="m9"></a>
# 9. MICROSERVICES SECURITY

**Simplest Definition:** Service security proves identity, enforces permissions, protects data paths, and limits the impact of mistakes or compromise.

**How to Explain in an Interview:** I separate authentication, authorization, network access, and data ownership. Each receiving API validates credentials for its own audience and enforces the requested operation and resource scope. Workload identities reduce shared secrets, while least privilege and private connectivity limit exposure. The trade-off is explicit configuration and lifecycle management versus relying on implicit trust. A gateway, encrypted connection, or private network is one layer, not a substitute for backend business authorization and observable failure handling.

**Real-World Analogy or Example:** A visitor needs a genuine badge, room permission, and an approved route.

**Implementation Details:** Separate single-tenant delegated-user API host. Configure `AzureAd` as shown below; no client secret is needed merely to validate inbound bearer tokens.

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Identity.Web;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(builder.Configuration.GetSection("AzureAd"));
builder.Services.Configure<JwtBearerOptions>(
    JwtBearerDefaults.AuthenticationScheme, o => o.MapInboundClaims = false);
builder.Services.AddAuthorization(options =>
    options.AddPolicy("Orders.Read", policy => policy
        .RequireAuthenticatedUser()
        .RequireAssertion(context => context.User.FindAll("scp").Any(claim =>
            claim.Value.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Contains("Orders.Read", StringComparer.Ordinal)))));
var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/orders-access-check", () => Results.Ok(new { Authorized = true }))
    .RequireAuthorization("Orders.Read");
app.Run();
```

```mermaid
sequenceDiagram
    participant C as Client
    participant I as Trusted identity provider
    participant A as API
    participant D as Data service
    C->>I: Appropriate authenticated token flow
    I-->>C: Access token for API
    C->>A: HTTPS with bearer token
    A->>A: Validate token and authorize resource
    A->>D: Workload identity and scoped data permission
```

The policy checks a delegated scope, not order ownership or application-only permissions.

---

<a id="m9-1"></a>
## 9.1 Authentication

**Simplest Definition:** Authentication establishes who or what is presenting a request through a trusted credential-validation process.

**How to Explain in an Interview:** I use supported identity middleware and validate the expected issuer, audience, signature, and lifetime. Reading token claims without verification is not authentication. The trade-off is relying on a maintained identity platform versus configuring registration, trust, and token flows correctly. Authentication also does not answer which order the caller may read. I test absent, expired, wrong-audience, and untrusted-issuer tokens and keep those failures distinct from downstream database connectivity or business authorization errors.

**Real-World Analogy or Example:** A guard verifies that a badge is genuine before consulting its access permissions.

**Implementation Details:** Nonsecret configuration for the root host:

```json
{
  "AzureAd": {
    "Instance": "https://login.microsoftonline.com/",
    "TenantId": "<intended-tenant-id>",
    "ClientId": "<api-application-client-id>"
  }
}
```

Use the API's actual registration and token-version audience configuration, not the frontend's client ID.

<a id="m9-1-1"></a>
### JWT

**Simplest Definition:** A JWT is a token format containing claims protected according to its signing or encryption scheme.

**How to Explain in an Interview:** A signed JWT is commonly readable, so it is not automatically encrypted or safe for secrets. An API must validate it through trusted metadata and keys before using claims. The trade-off is portable claims and local validation versus bearer-token theft and expiry/revocation considerations. I validate issuer, audience, lifetime, and signature and then apply authorization. A token's presence or successful Base64 decoding proves nothing, and an ID token should not be substituted for an API access token.

**Real-World Analogy or Example:** Reading a badge's text differs from verifying its issuer and validity.

**Implementation Details:** Validation settings fragment for a deliberately configured JWT bearer handler:

```csharp
var validation = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
{
    ValidateIssuer = true,
    ValidateAudience = true,
    ValidateLifetime = true,
    ValidateIssuerSigningKey = true,
    RequireSignedTokens = true
};
```

This object alone validates nothing; use a trusted Authority, intended audience, and supported middleware such as the root host.

<a id="m9-1-2"></a>
### OAuth 2.0

**Simplest Definition:** OAuth is an authorization framework for obtaining limited access to a protected resource.

**How to Explain in an Interview:** I choose the flow for the client type: authorization code with PKCE for interactive public clients, and an appropriate workload flow for unattended services. Access tokens target an API and carry delegated scopes or application permissions according to the flow. The trade-off is protocol and consent configuration versus avoiding shared user passwords. OAuth alone is not the sign-in identity layer, and a browser cannot safely keep a client secret. I use maintained libraries rather than hand-building protocol handling.

**Real-World Analogy or Example:** A limited collection permit lets a courier collect one parcel without receiving the owner's password.

**Implementation Details:** A protocol-selection record:

```json
{
  "interactivePublicClient": "authorization code with PKCE",
  "daemon": "supported workload credential flow",
  "tokenTarget": "receiving API audience",
  "never": "embed a secret in browser code"
}
```

<a id="m9-1-3"></a>
### OpenID Connect

**Simplest Definition:** OpenID Connect adds an authentication layer and identity information on top of OAuth.

**How to Explain in an Interview:** OIDC helps a client sign in a user through an identity provider and validate the returned identity response. An ID token is for that client; an access token is for the protected API. The trade-off is standardized sign-in versus correct redirect, nonce, state, cookie, and token validation. I use a supported client library and protect browser sessions appropriately. I do not forward an ID token to another API merely because it contains a username and appears to be a JWT.

**Real-World Analogy or Example:** A sign-in receipt for reception is not a permission slip for every records room.

**Implementation Details:**

```json
{
  "idTokenAudience": "signing-in client",
  "accessTokenAudience": "protected API",
  "browserSession": "secure server-managed session or reviewed token architecture"
}
```

Cookie-based application sessions also require appropriate CSRF protections.

<a id="m9-1-4"></a>
### Microsoft Entra ID

**Simplest Definition:** Entra ID manages identities, applications, and token issuance for supported authentication and authorization flows.

**How to Explain in an Interview:** I distinguish an app registration from its tenant service principal and configure exposed API scopes or roles deliberately. The API accepts only its intended issuer and audience configuration. The trade-off is central identity governance versus tenant, consent, and registration complexity. Entra directory roles, Azure resource RBAC, and an API's own application roles are different systems. Enabling sign-in does not automatically grant data access or prove that a caller may read another customer's resource.

**Real-World Analogy or Example:** A corporate identity directory knows staff identities while departments own their access rules.

**Implementation Details:** The root configuration identifies the API registration; a useful permission design record:

```json
{
  "delegatedScope": "Orders.Read",
  "applicationRole": "Orders.ServiceReader",
  "tenantPolicy": "single intended tenant",
  "resourcePolicy": "checked by Orders backend"
}
```

<a id="m9-1-5"></a>
### Identity Provider

**Simplest Definition:** An identity provider authenticates principals and issues credentials under a defined trust configuration.

**How to Explain in an Interview:** I configure which issuer the API trusts and how signing keys are discovered and rotated through supported metadata. The trade-off is centralized identity and federation versus an important security and availability dependency. I do not accept arbitrary issuer URLs from requests or build trust by decoding a token's own header. Key rotation and short-lived token behavior need testing, and multi-tenant acceptance requires explicit issuer and tenant policy rather than copying a broad common authority without review.

**Real-World Analogy or Example:** A building accepts badges only from approved issuers, not whichever office name is printed on the badge.

**Implementation Details:**

```json
{
  "trustedIssuer": "configured tenant authority",
  "keyDiscovery": "supported middleware metadata",
  "acceptCallerProvidedAuthority": false
}
```

---

<a id="m9-2"></a>
## 9.2 Authorization

**Simplest Definition:** Authorization decides whether an authenticated principal may perform a particular operation on a particular resource.

**How to Explain in an Interview:** I combine operation permissions with resource ownership and tenant boundaries. A valid token is only the starting point. The trade-off is explicit policy and testing versus dangerous assumptions that a role grants universal access. I use deny-by-default behavior and test both permitted and cross-tenant cases. Authorization belongs at every receiving service boundary, and gateway checks do not replace the backend's knowledge of order ownership, workflow state, or domain-specific restrictions.

**Real-World Analogy or Example:** A genuine employee badge does not open every case file.

**Implementation Details:** A resource decision requires trusted identity and the loaded resource.

```csharp
public static bool SameTenant(
    System.Security.Claims.ClaimsPrincipal user, string resourceTenant) =>
    user.Identity?.IsAuthenticated == true
    && string.Equals(user.FindFirst("tid")?.Value, resourceTenant,
        StringComparison.Ordinal);
```

This assumes an explicitly defined Entra-directory-to-data-tenant mapping; it is not a complete permission policy.

<a id="m9-2-1"></a>
### Role-Based Access Control

**Simplest Definition:** RBAC assigns permissions through roles granted to principals at a defined scope.

**How to Explain in an Interview:** I use roles for stable responsibility groupings and keep their scope explicit. API application roles are not the same as Azure management roles or database data roles. The trade-off is manageable permission assignment versus overly broad roles and role explosion. I still check resource ownership where required. A role claim must come from a validated token with the intended issuer and audience, not from a browser header or request body that happens to say administrator.

**Real-World Analogy or Example:** A librarian role permits archive work, but not every employee's payroll operation.

**Implementation Details:** Registration fragment for raw Entra `roles` claims:

```csharp
builder.Services.AddAuthorization(options =>
    options.AddPolicy("Orders.ServiceRead", policy => policy
        .RequireAuthenticatedUser()
        .RequireClaim("roles", "Orders.ServiceReader")));
```

Assign that application role deliberately; do not assume any authenticated workload has it.

<a id="m9-2-2"></a>
### Policy-Based Authorization

**Simplest Definition:** Policy authorization groups explicit requirements for an operation.

**How to Explain in an Interview:** I express required claims, scopes, roles, or custom resource checks in named policies or handlers. The trade-off is reusable declarative rules versus ensuring policies actually match domain semantics. Policies should not silently trust arbitrary caller data or omit resource ownership. I keep complex resource decisions in focused handlers and test denial paths. A policy attached to one route does not protect another accidental route exposing the same operation, so endpoint inventory and defaults also matter.

**Real-World Analogy or Example:** A room entry rule can require both a valid badge and a current assignment.

**Implementation Details:** Applying the root host's configured policy:

```csharp
var orderRoutes = app.MapGroup("/orders")
    .RequireAuthorization("Orders.Read");
```

Do not use a read-only policy for mutations; each capability needs appropriate permission requirements.

<a id="m9-2-3"></a>
### Claims-Based Authorization

**Simplest Definition:** Claims-based authorization evaluates trusted assertions about a principal.

**How to Explain in an Interview:** I use claims only after token validation and interpret them according to the issuer's contract. A delegated scope list may be space-separated, while application roles have different semantics. The trade-off is expressive rules versus subtle parsing and mapping mistakes. I avoid substring matching that could accept a longer unrelated scope and configure claim mapping deliberately. Tenant and subject claims identify context, but they do not automatically establish ownership of an arbitrary resource.

**Real-World Analogy or Example:** Read the exact permission codes on a verified badge, not a partial word match.

**Implementation Details:**

```csharp
bool hasReadScope = user.FindAll("scp").Any(claim =>
    claim.Value.Split(' ', StringSplitOptions.RemoveEmptyEntries)
        .Contains("Orders.Read", StringComparer.Ordinal));
```

`user` must be an authenticated principal from the configured middleware; still enforce resource scope.

<a id="m9-2-4"></a>
### Service-to-Service Authorization

**Simplest Definition:** A receiving service authorizes another workload's identity for a specific API capability.

**How to Explain in an Interview:** I choose whether the call acts as the service itself or on behalf of a user. An application token normally uses app permissions, while delegated flows preserve user context under an appropriate protocol. The trade-off is clear workload identity versus additional registration and permission configuration. I request a token for the receiving API, not reuse any token available. A gateway's token or a database token is not automatically valid for another audience, and network location alone does not grant access.

**Real-World Analogy or Example:** A department receives a service badge for a specific archive, not a universal master pass.

**Implementation Details:** Azure-hosted example requiring `Azure.Identity`:

```csharp
using Azure.Core;
using Azure.Identity;

var credential = new ManagedIdentityCredential();
var token = await credential.GetTokenAsync(
    new TokenRequestContext(new[] { "api://<receiving-api-id>/.default" }), ct);
```

The identity must have the intended API application permission. Attach the token to that request only and never log its value.

<a id="m9-2-5"></a>
### Least Privilege

**Simplest Definition:** Least privilege grants only the actions and scope a principal needs.

**How to Explain in an Interview:** I separate deployment, runtime, support, and data-access responsibilities. A read-only service does not need subscription Owner or database administrator rights. The trade-off is more explicit grants and lifecycle work versus a smaller blast radius. I review inherited permissions and unused identities and test actual denial. Managed identity removes a stored password but does not make an overprivileged role assignment safe. Permissions also need revocation and ownership when services or environments are retired.

**Real-World Analogy or Example:** A courier receives access to one collection desk, not every room in the building.

**Implementation Details:**

```json
{
  "runtime": ["read owned catalog data", "publish approved events"],
  "deployment": ["update intended application resources"],
  "runtimeCanAssignRoles": false,
  "productionAndTestIdentities": "separate"
}
```

---

<a id="m9-3"></a>
## 9.3 Advanced Security

**Simplest Definition:** Layered security combines identity, transport, secret lifecycle, network boundaries, and continuous verification.

**How to Explain in an Interview:** I treat each layer as complementary. TLS protects transport, authorization protects actions, private networking limits paths, and secret management governs unavoidable credentials. The trade-off is configuration and operating complexity versus reduced exposure. I also design auditability and recovery because an authorized bug can still damage data. Controls must be tested together: a private endpoint with broken DNS is unavailable, and a working mTLS connection without workload authorization can still allow the wrong service to act.

**Real-World Analogy or Example:** A secure facility uses approved roads, badges, room permissions, and recoverable records.

**Implementation Details:**

```json
{
  "verify": ["identity", "operation permission", "resource ownership", "network path"],
  "protect": ["transport", "stored data", "secrets", "audit access"],
  "assumePrivateMeansAuthorized": false
}
```

<a id="m9-3-1"></a>
### API Security

**Simplest Definition:** API security protects operations, inputs, outputs, and resource boundaries from unintended use.

**How to Explain in an Interview:** I validate input size and type, enforce authentication and resource authorization, bound pagination, and use safe database parameters. The trade-off is deliberate contract validation versus exposure from overly generic endpoints. I avoid overposting persistence entities, leaking exception details, and trusting client-supplied prices or tenant IDs. CORS controls browser access behavior, not API authorization. Rate limits and gateways help, but business checks remain in the owner, and tests must include cross-tenant and insufficient-permission requests.

**Real-World Analogy or Example:** A service desk accepts only the fields a customer may change.

**Implementation Details:** Input excludes trusted totals and ownership fields.

```csharp
public sealed record CreateOrderInput(string Sku, int Quantity);
```

The server validates quantity, resolves price, derives authorized tenant context, and applies idempotency as required.

<a id="m9-3-2"></a>
### Mutual TLS (mTLS)

**Simplest Definition:** mTLS authenticates both connection peers with certificates under a configured trust policy.

**How to Explain in an Interview:** Server TLS normally authenticates the server; mTLS also presents and validates a client certificate. I map that certificate to an allowed workload identity and plan issuance, rotation, revocation, and expiry. The trade-off is strong transport identity versus certificate operations and proxy-termination complexity. A valid chain alone may not authorize the intended service, and user-level business permissions remain separate. I never disable certificate validation or blindly trust forwarded certificate headers from untrusted network paths.

**Real-World Analogy or Example:** Both courier and recipient show verified credentials before exchanging a sealed package.

**Implementation Details:** Outbound-handler fragment; `certificate` is securely loaded with its private key from an approved source.

```csharp
var handler = new HttpClientHandler();
handler.ClientCertificates.Add(certificate);
```

The receiver must validate trust and workload mapping, and the sender must retain normal server certificate validation. This fragment is not a complete mTLS deployment.

<a id="m9-3-3"></a>
### Managed Identity

**Simplest Definition:** Managed identity lets supported Azure workloads obtain identity tokens without storing their own long-lived password.

**How to Explain in an Interview:** I enable or attach the intended identity, grant the correct resource-specific role, and configure networking separately. System-assigned and user-assigned identities have different lifecycles. The trade-off is less secret rotation versus explicit Azure-host configuration and permission management. Local development needs an authorized developer credential alternative. Enabling managed identity alone does not create database permissions or authorize another API, and replacement resources or deployment slots may not have the same identity as the original host.

**Real-World Analogy or Example:** A company-issued device proves identity but still needs room permissions.

**Implementation Details:** `Azure.Identity`, Azure-hosted system-assigned identity:

```csharp
using Azure.Identity;
var credential = new ManagedIdentityCredential();
```

Reuse it with supported SDK clients; explicitly select a user-assigned identity when that is the intended principal.

<a id="m9-3-4"></a>
### Azure Key Vault

**Simplest Definition:** Key Vault manages protected secrets, keys, and certificates with explicit access and auditing.

**How to Explain in an Interview:** I eliminate credentials with workload identity where possible and store unavoidable external secrets in Key Vault. Access requires both the appropriate data permission and a working network path. The trade-off is centralized control versus an external dependency, refresh policy, and rotation work. I distinguish secret retrieval from cryptographic key operations and platform Key Vault references. Fetching on every request can add latency and throttling, while caching requires a deliberate freshness and failure contract.

**Real-World Analogy or Example:** A controlled key cabinet records access but still needs a replacement-key procedure.

**Implementation Details:** `Azure.Security.KeyVault.Secrets` and `Azure.Identity`:

```csharp
using Azure.Security.KeyVault.Secrets;

string vault = Environment.GetEnvironmentVariable("KEY_VAULT_URI")
    ?? throw new InvalidOperationException("KEY_VAULT_URI is required.");
var client = new SecretClient(new Uri(vault), new ManagedIdentityCredential());
var secret = await client.GetSecretAsync("ExternalApiKey", cancellationToken: ct);
if (string.IsNullOrWhiteSpace(secret.Value.Value))
    throw new InvalidOperationException("ExternalApiKey is empty.");
```

Never log the value; reuse the client and define rotation/refresh behavior.

<a id="m9-3-5"></a>
### Secret Management

**Simplest Definition:** Secret management controls how credentials are created, delivered, used, rotated, and revoked.

**How to Explain in an Interview:** I keep secrets out of repositories, images, logs, URLs, and browser bundles. I prefer short-lived workload credentials and use a supported secret store for unavoidable static credentials. The trade-off is lifecycle work versus exposure and outages during rotation. A secret store does not help if the deployment copies its values into public configuration or logs them on failure. I rehearse rotation and incident revocation and review caches, backups, and access grants that may retain old values.

**Real-World Analogy or Example:** Protecting a key includes issuing and replacing it, not only locking its storage drawer.

**Implementation Details:** Startup fails explicitly without printing sensitive configuration.

```csharp
string key = Environment.GetEnvironmentVariable("EXTERNAL_API_KEY")
    ?? throw new InvalidOperationException("EXTERNAL_API_KEY is required.");
```

Environment injection is a delivery mechanism, not proof of secure storage or safe process access.

<a id="m9-3-6"></a>
### Network Isolation

**Simplest Definition:** Network isolation limits which paths can reach services and data endpoints.

**How to Explain in an Interview:** I design ingress, egress, DNS, private endpoints, and firewall rules together. The trade-off is reduced exposure versus connectivity and operational complexity. Private networking does not grant identity permissions or necessarily disable a public endpoint. I verify access from the workload's actual network and preserve service hostnames for TLS. I avoid opening all networks as a routine diagnostic shortcut and review outbound dependencies so isolation does not silently break token acquisition, telemetry, or required data access.

**Real-World Analogy or Example:** A private road reduces traffic but does not authorize everyone who reaches the gate.

**Implementation Details:**

```powershell
Resolve-DnsName -Name 'studycosmos.documents.azure.com' -ErrorAction Stop
$probe = Test-NetConnection -ComputerName 'studycosmos.documents.azure.com' -Port 443
if (-not $probe.TcpTestSucceeded) { throw 'Required HTTPS path is unavailable.' }
```

A TCP probe does not verify TLS or data-plane permission.

<a id="m9-3-7"></a>
### Zero Trust Principles

**Simplest Definition:** Zero Trust verifies explicitly, uses least privilege, and assumes breaches can occur.

**How to Explain in an Interview:** I do not grant trust merely because a request came from an internal IP or another service. I authenticate workloads, authorize each capability and resource, minimize credentials and permissions, and observe access. The trade-off is consistent verification and lifecycle work versus broad implicit trust. I also reduce blast radius and plan containment and recovery. Zero Trust is an architecture and operating discipline, not one gateway product, and it does not mean repeating expensive identity discovery unnecessarily on every line of code.

**Real-World Analogy or Example:** Every protected room checks the relevant permission rather than trusting entry to the campus.

**Implementation Details:**

```json
{
  "privateNetwork": "reduces exposure",
  "validatedIdentity": "establishes caller",
  "authorization": "permits this action on this resource",
  "telemetryAndRecovery": "detects and limits failures"
}
```

**References:** [Protected web APIs](https://learn.microsoft.com/entra/identity-platform/scenario-protected-web-api-overview), [JWT bearer validation](https://learn.microsoft.com/aspnet/core/security/authentication/configure-jwt-bearer-authentication), [resource authorization](https://learn.microsoft.com/aspnet/core/security/authorization/resourcebased), [managed identity](https://learn.microsoft.com/entra/identity/managed-identities-azure-resources/overview), [Key Vault authentication](https://learn.microsoft.com/azure/key-vault/general/authentication), [Zero Trust](https://learn.microsoft.com/security/zero-trust/zero-trust-overview).
