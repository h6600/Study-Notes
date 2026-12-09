Notes are prepared by Harshal Dhake

<pre>
<a href="#m6">6. API GATEWAY AND SERVICE DISCOVERY</a>
│   │
│   ├── <a href="#m6-1">6.1 API Gateway</a>
│   │   ├── <a href="#m6-1-1">What is API Gateway?</a>
│   │   ├── <a href="#m6-1-2">Request Routing</a>
│   │   ├── <a href="#m6-1-3">Authentication</a>
│   │   ├── <a href="#m6-1-4">Rate Limiting</a>
│   │   ├── <a href="#m6-1-5">Load Balancing</a>
│   │   ├── <a href="#m6-1-6">Request Aggregation</a>
│   │   └── <a href="#m6-1-7">API Gateway vs Reverse Proxy</a>
│   │
│   ├── <a href="#m6-2">6.2 API Gateway Technologies</a>
│   │   ├── <a href="#m6-2-1">YARP (.NET)</a>
│   │   ├── <a href="#m6-2-2">Ocelot</a>
│   │   ├── <a href="#m6-2-3">Azure API Management</a>
│   │   ├── <a href="#m6-2-4">Nginx</a>
│   │   └── <a href="#m6-2-5">Kong</a>
│   │
│   └── <a href="#m6-3">6.3 Service Discovery</a>
│       ├── <a href="#m6-3-1">Client-Side Discovery</a>
│       ├── <a href="#m6-3-2">Server-Side Discovery</a>
│       ├── <a href="#m6-3-3">DNS-Based Discovery</a>
│       ├── <a href="#m6-3-4">Kubernetes Services</a>
│       └── <a href="#m6-3-5">Service Registry</a>
│
</pre>

> **Scope:** Alternative study configurations for separate gateway technologies, not one combined deployment. .NET fragments assume a compatible supported package and host. Named auth policies require the real token-validation setup in section 9. Kubernetes and Kong YAML are labeled examples. No proxy, gateway, cluster, or cloud resource was changed or run. Synthetic endpoints must be replaced with authorized targets and a valid TLS strategy.

<a id="m6"></a>
# 6. API GATEWAY AND SERVICE DISCOVERY

**Simplest Definition:** Gateways control and route API traffic; discovery resolves logical service names to available destinations.

**How to Explain in an Interview:** I separate finding a service from deciding how requests pass through a shared entry point. A gateway can apply traffic and authentication policy, while discovery updates destination information as instances move. The trade-off is simpler clients and centralized controls versus another dependency and stale-routing risks. Backends still own business authorization and invariants. I verify paths, TLS, identity, health, connection reuse, and failure responses rather than assuming a routing rule makes the complete request path reliable.

**Real-World Analogy or Example:** A reception desk routes visitors using a directory, while departments retain their own access rules.

**Implementation Details:** A topology record identifies distinct responsibilities.

```json
{
  "publicEntry": "gateway.example.test",
  "logicalService": "Orders",
  "discovery": "platform service endpoint",
  "backendChecks": ["caller permissions", "resource ownership", "valid transition"]
}
```

```mermaid
flowchart LR
    C[Client] --> G[Gateway policies and routes]
    G --> D[Discovery or stable service endpoint]
    D --> S1[Orders instance A]
    D --> S2[Orders instance B]
    S1 --> DB[(Owned data)]
    S2 --> DB
```

---

<a id="m6-1"></a>
## 6.1 API Gateway

**Simplest Definition:** A gateway presents a controlled API surface in front of backend capabilities.

**How to Explain in an Interview:** I use it for routing and selected shared mechanisms such as throttling, token checks, and telemetry. I avoid placing complex business workflows there because that couples every backend to gateway releases and makes testing harder. The trade-off is a consistent entry point versus an extra hop and shared failure boundary. I also secure gateway-to-backend communication and prevent unauthorized bypass where the design requires gateway enforcement. Successful edge authentication is not sufficient resource-level authorization.

**Real-World Analogy or Example:** Reception checks and directs visitors but does not approve their bank loans.

**Implementation Details:** Keep policy and domain ownership distinct.

```json
{
  "gateway": ["route", "validate API audience", "limit traffic"],
  "Orders": ["authorize order ownership", "enforce state transition"],
  "notGatewayWork": ["calculate customer credit"]
}
```

<a id="m6-1-1"></a>
### What is API Gateway?

**Simplest Definition:** It is an API-focused entry component that routes requests and applies shared runtime controls.

**How to Explain in an Interview:** A gateway hides backend topology and offers consumers a stable interface. Products differ in policies, management, developer tooling, and hosting model. The trade-off is centralized convenience versus coupling and capacity planning at the edge. A gateway is not automatically a WAF, identity provider, or workflow engine. I choose only needed features and test error behavior so a backend outage remains an explicit failure or a deliberately documented partial result, not a success-shaped empty response.

**Real-World Analogy or Example:** A front desk provides one address without replacing every department behind it.

**Implementation Details:**

```http
GET /orders/42 HTTP/1.1
Host: api.example.test
Accept: application/json
```

The client uses a stable public contract; routing does not expose a pod address.

<a id="m6-1-2"></a>
### Request Routing

**Simplest Definition:** Routing maps incoming methods, paths, or hosts to intended backend operations.

**How to Explain in an Interview:** I define matching and transformation separately so the final backend URL is predictable. Path prefixes, query strings, encoded segments, and trailing slashes deserve tests. The trade-off is a clean external API versus transformation complexity and accidental exposure. I do not accept arbitrary caller-provided backend URLs because that can create request-forgery risks. Route precedence and authentication policy must be reviewed together so a broad catch-all does not bypass a more restricted operation.

**Real-World Analogy or Example:** A directory maps one public counter name to a specific department.

**Implementation Details:** YARP route fragment under `ReverseProxy:Routes`:

```json
{
  "orders": {
    "ClusterId": "orders",
    "Match": { "Path": "/orders/{**catch-all}" }
  }
}
```

This preserves the path by default; add deliberate transforms only if the backend contract requires them.

<a id="m6-1-3"></a>
### Authentication

**Simplest Definition:** Gateway authentication validates the caller's presented identity credential before forwarding authorized traffic.

**How to Explain in an Interview:** I validate issuer, signature, audience, and lifetime through supported middleware or gateway policy, then enforce required scopes or roles. A decoded JWT is not validated identity. The trade-off is early rejection and consistent checks versus configuration at multiple boundaries. Backend business authorization remains necessary, and forwarded headers cannot be trusted from arbitrary callers. I define whether the backend receives the original access token or a separately acquired workload token and ensure its audience matches the receiving API.

**Real-World Analogy or Example:** Reception verifies a badge; the records room still checks whether that badge may access a case.

**Implementation Details:** YARP route policy fragment:

```json
{
  "ClusterId": "orders",
  "AuthorizationPolicy": "Orders.Read",
  "Match": { "Path": "/orders/{**catch-all}" }
}
```

Register real authentication and the named policy before mapping the proxy; this fragment supplies neither.

<a id="m6-1-4"></a>
### Rate Limiting

**Simplest Definition:** Rate limiting bounds accepted traffic within a chosen key and time or concurrency scope.

**How to Explain in an Interview:** I choose whether the policy protects a whole service, a validated tenant, or a particular operation. A local in-memory limiter is per instance, not a globally exact quota. The trade-off is capacity protection versus legitimate burst handling and fairness. I return an explicit 429 and meaningful retry guidance where supported. I avoid trusting a caller-supplied identity key without authentication and remember that a gateway limit does not replace downstream concurrency and database capacity controls.

**Real-World Analogy or Example:** A ticket desk admits a bounded queue rather than letting everyone overwhelm the room.

**Implementation Details:** ASP.NET Core per-process policy:

```csharp
using Microsoft.AspNetCore.RateLimiting;

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddFixedWindowLimiter("read-budget", limiter =>
    {
        limiter.PermitLimit = 100;
        limiter.Window = TimeSpan.FromSeconds(1);
        limiter.QueueLimit = 0;
    });
});
```

Call UseRateLimiter and attach RequireRateLimiting to the intended endpoint. This is one shared local budget, not per-user distributed quota accounting.

<a id="m6-1-5"></a>
### Load Balancing

**Simplest Definition:** Load balancing distributes traffic across eligible backend destinations.

**How to Explain in an Interview:** I choose an algorithm and health behavior suitable for request and connection patterns. Round-robin is simple but not a guarantee of equal CPU or latency, especially with long-lived connections. The trade-off is improved capacity and failure avoidance versus state and session assumptions. Instances must share authoritative state safely, and removing one from routing should allow in-flight work to drain. I distinguish transport-layer and HTTP-layer balancing because their routing and TLS capabilities differ.

**Real-World Analogy or Example:** A receptionist assigns visitors to available clerks without assuming every case takes equal time.

**Implementation Details:** YARP cluster fragment:

```json
{
  "LoadBalancingPolicy": "RoundRobin",
  "Destinations": {
    "a": { "Address": "https://orders-a.example.test/" },
    "b": { "Address": "https://orders-b.example.test/" }
  }
}
```

Configure supported health checks and TLS; two configured destinations do not prove redundancy of their shared database.

<a id="m6-1-6"></a>
### Request Aggregation

**Simplest Definition:** Aggregation combines results from several backend operations into one client-facing response.

**How to Explain in an Interview:** I aggregate when a client benefits from a coherent screen-oriented response and the fan-out is bounded. The trade-off is fewer client round trips versus gateway or BFF complexity and coupling to slow dependencies. I define total deadlines and whether partial data is acceptable. A missing optional recommendation can be explicit, but a failed balance lookup cannot become zero silently. Parallel calls can reduce latency while increasing downstream concurrency, so I budget and observe them.

**Real-World Analogy or Example:** A concierge gathers several reports but must label unavailable information honestly.

**Implementation Details:** A response contract makes partiality explicit.

```csharp
public sealed record Dashboard(
    string OrderStatus, IReadOnlyList<string>? Recommendations,
    bool RecommendationsUnavailable);
```

Only optional recommendations may degrade under an explicit contract; required order-state failure should remain a failure.

<a id="m6-1-7"></a>
### API Gateway vs Reverse Proxy

**Simplest Definition:** A reverse proxy forwards requests; an API gateway typically adds API-focused policy and management capabilities.

**How to Explain in an Interview:** The terms overlap because a gateway usually performs reverse proxying, and a proxy can add plugins or custom policy. I compare actual features rather than names. The trade-off is lightweight routing and control versus managed lifecycle features, developer tooling, and policy administration. I do not assume a proxy validates tokens or a gateway protects against every application attack by default. Configuration, backend enforcement, capacity, and operational ownership determine the real security and reliability.

**Real-World Analogy or Example:** A switchboard routes calls; a service desk may also manage customer access and usage rules.

**Implementation Details:**

```json
{
  "minimumNeed": ["HTTP routing", "TLS strategy"],
  "possibleGatewayNeeds": ["consumer products", "quotas", "developer portal"],
  "chooseBy": "required features and operating model"
}
```

---

<a id="m6-2"></a>
## 6.2 API Gateway Technologies

**Simplest Definition:** Gateway technologies provide different combinations of proxying, policy, extensibility, and managed operation.

**How to Explain in an Interview:** I compare supported protocols, authentication integration, dynamic configuration, resilience, observability, and management needs. YARP is a .NET proxy toolkit, while managed API products may include consumer management and a portal. The trade-off is customization and hosting control versus operational burden and feature cost. I test the exact version and deployment model and avoid using several overlapping gateways unless each has a clear responsibility and the extra hops are justified.

**Real-World Analogy or Example:** A custom reception desk and a managed reception service offer different control and staffing obligations.

**Implementation Details:**

```json
{
  "evaluate": ["YARP", "Ocelot", "Azure API Management", "Nginx", "Kong"],
  "requiredTests": ["routing", "auth denial", "backend failure", "load", "config rollout"]
}
```

<a id="m6-2-1"></a>
### YARP (.NET)

**Simplest Definition:** YARP is Microsoft's extensible reverse-proxy toolkit for ASP.NET Core.

**How to Explain in an Interview:** I use YARP when a .NET-hosted proxy and custom middleware fit the requirement. Routes map to clusters, and clusters contain destinations with configurable transforms and balancing. The trade-off is flexibility versus owning hosting, policy configuration, and operations. It is not automatically a complete API management product. I integrate real auth and telemetry, validate configuration changes, and test path transforms and forwarded headers instead of assuming a working happy-path proxy is production-ready.

**Real-World Analogy or Example:** Build a tailored reception desk from supported components.

**Implementation Details:** Requires compatible `Yarp.ReverseProxy`; complete proxy startup:

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddReverseProxy()
    .LoadFromConfig(builder.Configuration.GetSection("ReverseProxy"));
var app = builder.Build();
app.MapReverseProxy();
app.Run();
```

Pair with the route/cluster fragments above. This minimal host has no business authentication until configured deliberately.

<a id="m6-2-2"></a>
### Ocelot

**Simplest Definition:** Ocelot is a .NET gateway framework with configuration-driven routing and supported gateway features.

**How to Explain in an Interview:** I consider Ocelot when its routing and integration model match the application and supported runtime. The trade-off is packaged gateway functionality versus dependency/version constraints and operating responsibility. I verify middleware ordering, authentication, and downstream behavior against the selected release, not an outdated blog. Configuration is part of the public traffic boundary, so I test routes and failures and do not assume another framework's transform, discovery, or rate-limit semantics apply unchanged.

**Real-World Analogy or Example:** Use a prebuilt reception system while checking its supported procedures.

**Implementation Details:** Illustrative Ocelot route document for a compatible version:

```json
{
  "Routes": [{
    "UpstreamPathTemplate": "/orders/{everything}",
    "UpstreamHttpMethod": ["GET"],
    "DownstreamPathTemplate": "/orders/{everything}",
    "DownstreamScheme": "https",
    "DownstreamHostAndPorts": [{ "Host": "orders.example.test", "Port": 443 }]
  }]
}
```

Load the configuration and register/use Ocelot according to that version; this file alone does not start a gateway.

<a id="m6-2-3"></a>
### Azure API Management

**Simplest Definition:** APIM provides managed API publication, gateway policies, and supported consumer-management capabilities.

**How to Explain in an Interview:** I choose APIM when centralized API policy and lifecycle features justify its tier and cost. Policies execute in pipeline sections and inherit through scopes, so base policy placement matters. The trade-off is managed functionality versus tier-specific networking, throughput, and policy constraints. APIM does not deploy the backend or replace its business authorization. I test effective policy, token audience, backend identity, and error responses, and avoid moving an entire business workflow into policy expressions.

**Real-World Analogy or Example:** A managed reception service provides access rules and consumer administration.

**Implementation Details:** Existing named value and backend endpoint assumed:

```xml
<policies>
  <inbound>
    <base />
    <set-backend-service base-url="{{orders-backend-url}}" />
  </inbound>
  <backend><base /></backend>
  <outbound><base /></outbound>
  <on-error><base /></on-error>
</policies>
```

Authentication policy is separate; preserve required inherited checks.

<a id="m6-2-4"></a>
### Nginx

**Simplest Definition:** Nginx is a web server and reverse proxy with configurable routing and upstream handling.

**How to Explain in an Interview:** I use Nginx for supported HTTP proxying and edge behavior when its operational model fits. The trade-off is mature lightweight infrastructure versus owning TLS, authentication integration, configuration validation, and reload behavior. Path handling differs depending on proxy_pass syntax, so I test the final upstream URL. I also configure timeouts and trusted forwarding rules and do not assume forwarding an Authorization header means the proxy validated it or the backend can skip authorization.

**Real-World Analogy or Example:** A configurable switchboard forwards callers according to explicit routing rules.

**Implementation Details:** Fragment inside the appropriate Nginx `http` configuration; TLS ingress is intentionally outside this fragment.

```nginx
upstream orders_backend {
    server orders:8080;
}
server {
    listen 8080;
    location /orders/ {
        proxy_pass http://orders_backend;
        proxy_connect_timeout 2s;
        proxy_read_timeout 5s;
    }
}
```

This preserves the URI path. Use a reviewed TLS/mTLS strategy beyond an isolated development network.

<a id="m6-2-5"></a>
### Kong

**Simplest Definition:** Kong is an API gateway platform with services, routes, and supported plugins.

**How to Explain in an Interview:** I evaluate Kong's deployment mode, plugin support, control plane, and operational model for the required API policies. The trade-off is extensible gateway features versus configuration, version, licensing, and platform management. A plugin name in an example does not guarantee availability in every edition. I verify routing and auth behavior and manage configuration as a reviewed artifact. The backend still validates domain permissions, and direct access must be restricted where gateway enforcement is part of the design.

**Real-World Analogy or Example:** A reception platform can add specialized checks through supported modules.

**Implementation Details:** Minimal declarative configuration for a compatible Kong deployment:

```yaml
_format_version: "3.0"
services:
  - name: orders
    url: https://orders.example.test
    routes:
      - name: orders-route
        paths: ["/orders"]
        strip_path: false
```

This contains no authentication plugin or complete production TLS configuration.

---

<a id="m6-3"></a>
## 6.3 Service Discovery

**Simplest Definition:** Discovery maps service identity to current reachable routing destinations.

**How to Explain in an Interview:** I choose discovery from the hosting platform rather than automatically adding a registry. Kubernetes Services or managed endpoints may already provide a stable abstraction. The trade-off is location transparency versus stale caches, health evaluation, and connection lifetime. Discovery does not authenticate a peer or guarantee readiness, and a registry can become a dependency itself. I test scaling and replacement with long-lived clients because a correct lookup can still coexist with connections pinned to an old destination.

**Real-World Analogy or Example:** The directory updates office locations, but callers still need valid access and a working line.

**Implementation Details:** DNS inspection from an authorized Windows client:

```powershell
Resolve-DnsName -Name 'orders.example.test' -ErrorAction Stop
```

Run diagnostics from the failing workload's network where possible.

<a id="m6-3-1"></a>
### Client-Side Discovery

**Simplest Definition:** The client obtains candidate instances and selects a destination itself.

**How to Explain in an Interview:** Client-side discovery can integrate selection and health awareness into a supported client stack. The trade-off is control and potentially direct routing versus distributing discovery logic and failure handling across consumers. I use a maintained platform library where appropriate rather than inventing a registry protocol for each application. Membership can be stale, so calls still need deadlines and failure handling. The selected address must also fit TLS identity and authorization; discovery is not a trusted-user credential.

**Real-World Analogy or Example:** A caller consults the branch directory and chooses which office to contact.

**Implementation Details:** A discovery contract makes the required capability explicit.

```csharp
public interface IServiceResolver
{
    ValueTask<Uri> ResolveAsync(string serviceName, CancellationToken ct);
}
```

This interface is not a registry implementation; define caching, health, and identity semantics before implementing it.

<a id="m6-3-2"></a>
### Server-Side Discovery

**Simplest Definition:** A proxy or platform endpoint selects service instances on behalf of callers.

**How to Explain in an Interview:** Clients use a stable address while infrastructure tracks backend membership and routes traffic. The trade-off is simpler clients versus another routing dependency and the need to understand connection-level behavior. Health checks and draining determine whether an instance receives new work during replacement. I do not assume every request is independently balanced when a persistent connection is reused. Backend state and authorization remain service concerns even when the platform handles destination selection.

**Real-World Analogy or Example:** A switchboard chooses an available clerk behind one published phone number.

**Implementation Details:**

```json
{
  "callerUses": "https://orders.example.test",
  "platformTracks": ["orders-instance-a", "orders-instance-b"],
  "replacementRule": "stop new routing, drain in-flight work"
}
```

<a id="m6-3-3"></a>
### DNS-Based Discovery

**Simplest Definition:** DNS resolves a logical name to addresses or records used to reach a service.

**How to Explain in an Interview:** I use platform DNS when it satisfies service naming and placement needs. DNS caches and connection pools mean an address change is not necessarily observed immediately by every client. The trade-off is simple ubiquitous discovery versus limited health and balancing semantics. I configure client connection reuse appropriately and verify resolution from the actual workload network. Private DNS, search suffixes, and certificate names matter; hard-coding a resolved private IP often breaks TLS and future endpoint changes.

**Real-World Analogy or Example:** A phonebook entry can change while an existing call stays connected to the old desk.

**Implementation Details:**

```csharp
var handler = new SocketsHttpHandler
{
    PooledConnectionLifetime = TimeSpan.FromMinutes(2)
};
```

Use it in a long-lived client where appropriate; the interval is a design choice, not a universal DNS TTL.

<a id="m6-3-4"></a>
### Kubernetes Services

**Simplest Definition:** A Kubernetes Service provides a stable access abstraction over selected workload endpoints.

**How to Explain in an Interview:** I use a Service instead of targeting ephemeral Pod IPs. Its selector associates Pods, and readiness affects which endpoints are eligible under the configured behavior. The trade-off is stable routing versus still needing correct labels, ports, network policy, and DNS. A ClusterIP Service is not public ingress and does not automatically add TLS or authentication. I inspect EndpointSlices when traffic fails because a healthy Service object can have no matching ready backends.

**Real-World Analogy or Example:** A department phone number stays stable while individual desks change.

**Implementation Details:** Complete development Service manifest, not applied:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: orders
spec:
  selector:
    app: orders
  ports:
    - name: http
      port: 80
      targetPort: 8080
  type: ClusterIP
```

Matching Pods must listen on 8080; transport security is a separate architecture decision.

<a id="m6-3-5"></a>
### Service Registry

**Simplest Definition:** A registry records service instances and metadata for discovery consumers.

**How to Explain in an Interview:** A registry needs registration, health or lease expiration, deregistration, and protection against stale or unauthorized entries. The trade-off is dynamic placement information versus another stateful operating dependency. I use the platform's existing mechanism when possible and define how consumers behave if the registry is briefly unavailable. Presence in the registry is not proof of readiness or permission. I test instance termination and renewal failures rather than only the initial successful registration.

**Real-World Analogy or Example:** A maintained branch directory removes closed offices and restricts who can edit addresses.

**Implementation Details:** A conceptual registration record:

```json
{
  "service": "orders",
  "instance": "orders-a",
  "endpoint": "https://orders-a.example.test",
  "leaseExpiresAt": "2026-12-08T16:00:00Z"
}
```

This is not a specific registry product's API; use its documented secure client and lease protocol.

**References:** [YARP configuration](https://learn.microsoft.com/aspnet/core/fundamentals/servers/yarp/config-files), [ASP.NET Core rate limiting](https://learn.microsoft.com/aspnet/core/performance/rate-limit), [APIM policies](https://learn.microsoft.com/azure/api-management/api-management-howto-policies), [Kubernetes Services](https://kubernetes.io/docs/concepts/services-networking/service/).
