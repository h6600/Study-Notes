Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-identity-and-security">6. Azure Identity and Security ⭐</a>
│   ├── <a href="#microsoft-entra-id">Microsoft Entra ID</a>
│   ├── <a href="#oauth">OAuth 2.0</a>
│   ├── <a href="#jwt-authentication">JWT Authentication</a>
│   ├── <a href="#rbac">RBAC</a>
│   ├── <a href="#managed-identity">Managed Identity</a>
│   └── <a href="#azure-key-vault">Azure Key Vault</a>
│
</pre>

> **Scope:** Independent educational .NET/PowerShell examples, not executed identity changes or deployments. Identifiers, endpoints, and names are placeholders. Keep production credentials and tokens out of code, logs, screenshots, and source control.
>
> .NET samples identify their additional packages. Managed-identity samples run only on a properly configured Azure host with the required data roles and network access; use a developer credential for explicitly local practice.

<a id="azure-identity-and-security"></a>
# 6. Azure Identity and Security ⭐

**Simplest Definition:** Azure security combines proving an identity, checking its permissions, protecting data, and controlling how resources are reached.

**How to Explain in an Interview:** I separate authentication from authorization and treat each service boundary explicitly. Entra ID establishes identities and issues tokens, while the API or data service decides which operations those identities may perform. Managed identity removes many stored credentials, but it does not grant permissions by itself. I combine least privilege with secure transport, network controls, auditing, and appropriate secret management. The trade-off is operational complexity, but no single control, including a private endpoint or successful token validation, replaces the rest of the security model.

**Real-World Analogy or Example:** A hospital badge identifies a worker, departmental permissions control records access, and locked rooms provide an additional physical boundary.

**Implementation Details:** Inspect inherited Azure RBAC grants at a known scope before adding permissions. Required environment values identify the intended example workload and resource.

```powershell
if (-not $env:WORKLOAD_PRINCIPAL_ID -or -not $env:AZURE_RESOURCE_ID) {
    throw 'Set the intended workload principal ID and resource ID first.'
}
az role assignment list --assignee $env:WORKLOAD_PRINCIPAL_ID --scope $env:AZURE_RESOURCE_ID --include-inherited --query "[].{role:roleDefinitionName,scope:scope}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Role assignment inspection failed.' }
```

This does not enumerate every application role, SQL database permission, or Cosmos data-plane assignment.

```mermaid
sequenceDiagram
    participant W as User or workload
    participant E as Entra ID
    participant A as API
    participant D as Data service
    W->>E: Authenticate using an appropriate flow
    E-->>W: Access token for intended audience
    W->>A: HTTPS + access token
    A->>A: Validate token and authorize operation
    A->>D: Managed identity + data permissions
    D-->>A: Authorized data response
```

---

<a id="microsoft-entra-id"></a>
## Microsoft Entra ID

**Simplest Definition:** Microsoft Entra ID manages identities and authentication for users and applications.

**How to Explain in an Interview:** Entra ID is the identity provider formerly called Azure Active Directory. An app registration describes an application's identity and protocol configuration, while a service principal represents that application in a tenant. For an API I expose the required permissions and configure the intended token audience; for a client I choose a suitable sign-in flow and request only necessary permissions. The trade-off is careful tenant and consent design. Entra directory roles, Azure resource RBAC, and application-specific authorization are different systems and should not be confused.

**Real-World Analogy or Example:** A corporate identity directory knows who employees and approved partner applications are, but each business system still decides what they may do.

**Implementation Details:** This nonsecret configuration fragment fits the common `AzureAd` section consumed by `Microsoft.Identity.Web`.

```json
{
  "AzureAd": {
    "Instance": "https://login.microsoftonline.com/",
    "TenantId": "<tenant-id>",
    "ClientId": "<api-application-client-id>"
  }
}
```

The API's client ID is not a client secret. Configure supported tenants, exposed scopes or app roles, and the expected token version deliberately. Do not enable broad multitenant access accidentally by copying a sample's authority.

---

<a id="oauth"></a>
## OAuth 2.0

**Simplest Definition:** OAuth 2.0 lets a client obtain limited authorization to call a resource without receiving the user's password.

**How to Explain in an Interview:** OAuth is an authorization framework, while OpenID Connect adds an authentication layer. I use authorization code with PKCE for interactive public clients, and an appropriate workload flow for service-to-service access. Access tokens are intended for APIs; ID tokens are intended for the signing-in client. I request the correct audience and least-privilege scopes rather than reusing any available token. The trade-off is protocol and consent complexity, which is why I rely on a supported identity library instead of constructing token requests or validation logic manually.

**Real-World Analogy or Example:** Authorizing a courier to collect one parcel does not reveal the warehouse owner's password or authorize access to every parcel.

**Implementation Details:** This standalone desktop/console sign-in example uses `Microsoft.Identity.Client` (MSAL). Register it as a public client with a matching loopback redirect URI; MSAL handles the interactive flow and PKCE.

```csharp
using Microsoft.Identity.Client;

string clientId = Environment.GetEnvironmentVariable("PUBLIC_CLIENT_ID")
    ?? throw new InvalidOperationException("PUBLIC_CLIENT_ID is required.");
string tenantId = Environment.GetEnvironmentVariable("TENANT_ID")
    ?? throw new InvalidOperationException("TENANT_ID is required.");
string scope = Environment.GetEnvironmentVariable("API_DELEGATED_SCOPE")
    ?? throw new InvalidOperationException("API_DELEGATED_SCOPE is required.");
var client = PublicClientApplicationBuilder.Create(clientId)
    .WithAuthority(AzureCloudInstance.AzurePublic, tenantId)
    .WithRedirectUri("http://localhost")
    .Build();
var result = await client.AcquireTokenInteractive(new[] { scope }).ExecuteAsync();
Console.WriteLine($"Token expires at {result.ExpiresOn:O}; value not logged.");
```

An interactive flow does not belong in an unattended server request. Browser apps cannot keep a client secret; application permissions and delegated permissions also have different consent and authorization semantics.

---

<a id="jwt-authentication"></a>
## JWT Authentication

**Simplest Definition:** JWT bearer authentication validates a presented token before treating its claims as trusted identity information.

**How to Explain in an Interview:** A JWT is a token format, not a complete authentication or authorization protocol. Decoding it only reads data; the API must validate its signature, issuer, audience, and lifetime using trusted issuer metadata and keys. After authentication I enforce the API's scopes, roles, and resource ownership rules. The trade-off is that stateless bearer tokens can remain usable until expiry and must be protected from theft. Signed tokens are not automatically encrypted, so sensitive data does not belong in readable claims.

**Real-World Analogy or Example:** Reading a visitor badge is not enough; the guard checks who issued it, whether it belongs at this building, and whether it is still valid.

**Implementation Details:** This ASP.NET Core example requires a matching `Microsoft.AspNetCore.Authentication.JwtBearer` package. It intentionally targets a single Entra tenant and a delegated `Orders.Read` permission.

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
string tenantId = builder.Configuration["TenantId"]
    ?? throw new InvalidOperationException("TenantId is required.");
string audience = builder.Configuration["ApiAudience"]
    ?? throw new InvalidOperationException("ApiAudience is required.");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = $"https://login.microsoftonline.com/{tenantId}/v2.0";
        options.Audience = audience;
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            RequireSignedTokens = true,
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });
builder.Services.AddAuthorization(options =>
    options.AddPolicy("ReadOrders", policy => policy
        .RequireAuthenticatedUser()
        .RequireAssertion(context => context.User.FindAll("scp").Any(claim =>
            claim.Value.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Contains("Orders.Read", StringComparer.Ordinal)))));
var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/orders", () => Results.Ok(Array.Empty<string>()))
    .RequireAuthorization("ReadOrders");
app.Run();
```

Set `ApiAudience` to the actual API access-token audience for its registration/token version, not the frontend's identifier. Application-only tokens normally use app roles rather than `scp`; give them a deliberately separate policy. A 401 indicates missing/invalid authentication, while a 403 usually indicates insufficient authorization after authentication.

---

<a id="rbac"></a>
## RBAC

**Simplest Definition:** Role-based access control grants a principal a defined set of permissions at a particular scope.

**How to Explain in an Interview:** An Azure RBAC assignment connects who, what permissions, and where: a security principal, a role definition, and a scope. Assignments can inherit down the resource hierarchy, so I review parent grants before assuming a resource is restricted. Management-plane roles and data-plane permissions are distinct; a role that manages a storage account is not equivalent to a narrowly scoped blob-reading role. The trade-off is administrative convenience versus excessive reach, so I use the smallest practical scope and avoid broad Owner grants for application workloads.

**Real-World Analogy or Example:** A librarian may read one archive without receiving permission to redesign the building or access every archive in the organization.

**Implementation Details:** This documented administrator action assigns read access to a single existing container. It is not executed here.

```powershell
if (-not $env:WORKLOAD_PRINCIPAL_ID -or -not $env:STORAGE_ACCOUNT_ID) {
    throw 'Set the intended principal ID and storage account resource ID.'
}
$scope = $env:STORAGE_ACCOUNT_ID + '/blobServices/default/containers/invoices'
az role assignment create --assignee-object-id $env:WORKLOAD_PRINCIPAL_ID --assignee-principal-type ServicePrincipal --role "Storage Blob Data Reader" --scope $scope
if ($LASTEXITCODE -ne 0) { throw 'Role assignment failed.' }
```

The administrator needs role-assignment permission at the scope. Account for propagation delay, deny assignments, applicable conditions, and resource-specific authorization systems when diagnosing a denied request.

---

<a id="managed-identity"></a>
## Managed Identity

**Simplest Definition:** A managed identity lets an Azure workload authenticate as an Entra identity without managing its own long-lived password.

**How to Explain in an Interview:** Azure provides and rotates the identity credentials, and the application asks the platform for a token for the target service. A system-assigned identity follows its host resource's lifecycle; a user-assigned identity is an independent resource that can be attached to supported hosts. I still grant data permissions and configure networking separately. The trade-off is reduced secret management versus environment-specific setup and identity lifecycle considerations. Enabling managed identity alone neither creates a database user nor grants a Key Vault secret-reading role.

**Real-World Analogy or Example:** A company-issued device proves its assigned identity automatically, but still needs permission to enter the records room.

**Implementation Details:** This Azure-hosted sample uses `Azure.Identity` and requests a storage access token without logging its value.

```csharp
using Azure.Core;
using Azure.Identity;

var credential = new ManagedIdentityCredential();
AccessToken token = await credential.GetTokenAsync(
    new TokenRequestContext(new[] { "https://storage.azure.com/.default" }));
Console.WriteLine($"Credential acquired; expires at {token.ExpiresOn:O}.");
```

The scope/audience must match the target service. This does not test storage authorization. Select the intended identity explicitly for a user-assigned setup, reuse credentials, and let Azure SDK clients handle normal token acquisition and caching.

---

<a id="azure-key-vault"></a>
## Azure Key Vault

**Simplest Definition:** Azure Key Vault manages protected secrets, cryptographic keys, and certificates with controlled access and auditing.

**How to Explain in an Interview:** I use Key Vault for secrets that cannot be eliminated, such as a third-party API credential, and managed identity to avoid a separate vault password. Keys, secrets, and certificates have different operations and access requirements. I assign a narrow data role, apply suitable network controls, and design rotation and recovery procedures. The trade-off is a new external dependency: fetching a secret on every request adds latency and failure risk, while caching requires an explicit refresh policy. Vault access does not justify logging the retrieved value.

**Real-World Analogy or Example:** A secured key cabinet records who accesses a key, but the business must still decide when keys are replaced and who is allowed to borrow them.

**Implementation Details:** This isolated startup-style example requires `Azure.Security.KeyVault.Secrets` and `Azure.Identity`, plus the appropriate vault data role.

```csharp
using Azure.Identity;
using Azure.Security.KeyVault.Secrets;

string endpoint = Environment.GetEnvironmentVariable("KEY_VAULT_URI")
    ?? throw new InvalidOperationException("KEY_VAULT_URI is required.");
var client = new SecretClient(new Uri(endpoint), new ManagedIdentityCredential());
KeyVaultSecret secret = await client.GetSecretAsync("ThirdPartyApiKey");
if (string.IsNullOrWhiteSpace(secret.Value))
    throw new InvalidOperationException("ThirdPartyApiKey is empty.");
Console.WriteLine("Required secret loaded; value intentionally not logged.");
```

Use the secret value only for the intended dependency. Choose a bounded caching/rotation policy, monitor access failures and expiry, and plan for soft-delete and purge-protection settings. Reading secrets and managing the vault are different permissions.

**References:** [Entra identity platform](https://learn.microsoft.com/entra/identity-platform/v2-overview), [OAuth and OIDC](https://learn.microsoft.com/entra/identity-platform/v2-protocols), [JWT bearer validation](https://learn.microsoft.com/aspnet/core/security/authentication/configure-jwt-bearer-authentication), [Azure RBAC](https://learn.microsoft.com/azure/role-based-access-control/overview), [managed identity](https://learn.microsoft.com/entra/identity/managed-identities-azure-resources/overview), [Key Vault authentication](https://learn.microsoft.com/azure/key-vault/general/authentication).
