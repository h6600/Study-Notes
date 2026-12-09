Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-api-management">9. Azure API Management</a>
│   ├── <a href="#api-gateway">API Gateway</a>
│   ├── <a href="#rate-limiting">Rate Limiting</a>
│   ├── <a href="#api-policies">API Policies</a>
│   └── <a href="#api-security">API Security</a>
│
</pre>

> **Scope:** Independent policy examples for an existing API Management instance, not executed deployments. XML samples are complete policy documents; named values such as `orders-backend-url`, `tenant-id`, and `api-audience` must already be configured. Replace them with nonsecret values appropriate to the API. Policy and networking support depend on the gateway type and tier.

<a id="azure-api-management"></a>
# 9. Azure API Management

**Simplest Definition:** Azure API Management publishes APIs through a managed gateway with centralized access rules, traffic controls, and API-consumer tooling.

**How to Explain in an Interview:** I use API Management to provide a consistent entry point in front of backend APIs. The gateway applies runtime policies, while the management plane configures APIs and products, and the developer portal helps consumers discover them. This centralizes cross-cutting concerns without moving business rules out of the service that owns them. The trade-off is another network hop and an operational dependency. I choose a tier around capacity, networking, availability, and required policies rather than assuming every gateway has identical capabilities.

**Real-World Analogy or Example:** A building reception desk checks visitors, directs them to departments, and manages queues without performing the departments' actual work.

**Implementation Details:** This policy routes an existing API to a configured backend. Preserve inherited policies unless overriding them is deliberate.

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

```mermaid
flowchart LR
    C[API consumer] --> G[APIM gateway: validate and route]
    G --> A[Orders API: business authorization]
    G --> B[Catalog API]
    M[Management plane] -. policy configuration .-> G
    P[Developer portal] -. API discovery .-> C
```

Importing an OpenAPI definition does not deploy the backend or guarantee that its implementation matches the contract.

---

<a id="api-gateway"></a>
## API Gateway

**Simplest Definition:** An API gateway receives client API requests and routes them to the intended backend, applying shared rules along the way.

**How to Explain in an Interview:** A gateway hides backend topology and gives clients a stable API surface. It can handle routing, protocol mediation, authentication checks, and telemetry, but the backend should still enforce business authorization and input invariants. I avoid placing complex domain workflows in gateway policies because those become difficult to test and evolve. The trade-off is centralization versus coupling: a useful shared control point can also become a shared failure or bottleneck, so capacity, health, and bypass protection matter.

**Real-World Analogy or Example:** A switchboard routes callers to the right team; it does not decide whether a customer's refund is legitimate.

**Implementation Details:** Apply this policy to a configured operation such as `GET /orders/{id}`. The backend endpoint is assumed to expose `/v1/orders/{id}`.

```xml
<policies>
  <inbound>
    <base />
    <set-backend-service base-url="{{orders-backend-url}}" />
    <rewrite-uri template="/v1/orders/{id}" />
  </inbound>
  <backend><base /></backend>
  <outbound><base /></outbound>
  <on-error><base /></on-error>
</policies>
```

Verify the final backend URL, query-string handling, and timeout behavior. A gateway's public TLS endpoint and its authentication to the backend are separate connections. Restrict direct backend access where the architecture requires gateway enforcement.

---

<a id="rate-limiting"></a>
## Rate Limiting

**Simplest Definition:** Rate limiting restricts how quickly a caller can make requests so one workload does not overwhelm the API.

**How to Explain in an Interview:** I distinguish short-term rate limits from longer-term consumption quotas. A rate limit protects against bursts, while a quota controls usage over a larger period. I choose a counter key that represents the intended caller boundary, such as a validated subscription or tenant identity. IP addresses are weaker boundaries because users may share an address or change addresses. Distributed counters are not exact accounting, so I still design backend capacity controls. Clients should handle 429 responses using bounded backoff and retry guidance.

**Real-World Analogy or Example:** A ticket desk admits a limited number of visitors per minute, separately from a customer's monthly visit allowance.

**Implementation Details:** This teaching policy limits calls per source IP and API. It is not a robust per-user entitlement system. `rate-limit-by-key` is not available in every tier, including Consumption.

```xml
<policies>
  <inbound>
    <base />
    <rate-limit-by-key calls="60" renewal-period="60"
      counter-key='@(context.Api.Id + ":" + context.Request.IpAddress)' />
  </inbound>
  <backend><base /></backend>
  <outbound><base /></outbound>
  <on-error><base /></on-error>
</policies>
```

Exceeded limits return HTTP 429. Check the effective `Retry-After` behavior and test the selected gateway topology: counters are not universally synchronized across regions or gateways. Never use an unvalidated caller-supplied user ID as a trusted identity boundary.

---

<a id="api-policies"></a>
## API Policies

**Simplest Definition:** API Management policies are ordered XML rules that change how the gateway processes requests, backend calls, responses, and errors.

**How to Explain in an Interview:** Policies execute in pipeline sections: inbound, backend, outbound, and on-error. Their scope and inheritance are as important as their individual statements. I use the base element deliberately so an operation does not accidentally bypass shared authentication or traffic rules. Expressions support selected C# functionality, but they are not an unrestricted application runtime. The trade-off is fast centralized change versus potentially broad impact, so I version policies, test effective configuration, and avoid returning success-shaped responses when a backend operation fails.

**Real-World Analogy or Example:** A parcel passes through inspection, dispatch, delivery, and exception handling in a defined order; changing one checkpoint can affect everything downstream.

**Implementation Details:** This policy adds a gateway-generated request identifier to both directions without trusting a client-supplied value.

```xml
<policies>
  <inbound>
    <base />
    <set-header name="X-Gateway-Request-Id" exists-action="override">
      <value>@(context.RequestId.ToString())</value>
    </set-header>
  </inbound>
  <backend><base /></backend>
  <outbound>
    <base />
    <set-header name="X-Gateway-Request-Id" exists-action="override">
      <value>@(context.RequestId.ToString())</value>
    </set-header>
  </outbound>
  <on-error><base /></on-error>
</policies>
```

This identifier helps gateway support; it does not replace W3C distributed-trace propagation.

| Section | Typical responsibility |
|---|---|
| Inbound | Validate, throttle, transform, select backend |
| Backend | Forward request, apply supported backend-call rules |
| Outbound | Transform response and set response headers |
| On-error | Handle pipeline errors without concealing failure |

APIM policies are not Azure Policy, which governs resource compliance.

---

<a id="api-security"></a>
## API Security

**Simplest Definition:** API security ensures that callers are authenticated, allowed to perform the requested operation, and unable to bypass protections.

**How to Explain in an Interview:** I validate access tokens for the correct issuer, audience, and lifetime, then enforce scopes or roles and resource-level permissions. API Management can reject invalid calls early, but a subscription key is not a user's identity and CORS is not an authorization mechanism. I also secure gateway-to-backend traffic and prevent unauthorized direct access to the backend. The trade-off is layered configuration, but relying on only one public entry point or token decoding leaves important gaps in a real system.

**Real-World Analogy or Example:** A badge must be authentic, valid for this building, and allow this room; reaching reception alone grants none of those permissions.

**Implementation Details:** This delegated-user policy requires an Entra token for one tenant and API audience with the `Orders.Read` scope. Configure named values before applying it.

```xml
<policies>
  <inbound>
    <base />
    <validate-azure-ad-token tenant-id="{{tenant-id}}"
      header-name="Authorization"
      failed-validation-httpcode="401"
      failed-validation-error-message="A valid API access token is required.">
      <audiences>
        <audience>{{api-audience}}</audience>
      </audiences>
      <required-claims>
        <claim name="scp" match="any" separator=" ">
          <value>Orders.Read</value>
        </claim>
      </required-claims>
    </validate-azure-ad-token>
  </inbound>
  <backend><base /></backend>
  <outbound><base /></outbound>
  <on-error><base /></on-error>
</policies>
```

This example deliberately returns 401 on policy-validation failure; gateway and backend status behavior can differ. Application-only tokens normally use `roles`, not delegated `scp`. The API still checks order ownership, validates payloads, and enforces its own authorization. Never log bearer tokens or subscription keys.

**References:** [APIM concepts](https://learn.microsoft.com/azure/api-management/api-management-key-concepts), [policies and inheritance](https://learn.microsoft.com/azure/api-management/api-management-howto-policies), [rate-limit-by-key](https://learn.microsoft.com/azure/api-management/rate-limit-by-key-policy), [Entra token validation](https://learn.microsoft.com/azure/api-management/validate-azure-ad-token-policy).
