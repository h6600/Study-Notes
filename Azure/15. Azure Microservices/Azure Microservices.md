Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-microservices">15. Azure Microservices</a>
│   ├── <a href="#api-gateway">API Gateway</a>
│   ├── <a href="#event-driven-architecture">Event-Driven Architecture</a>
│   ├── <a href="#service-communication">Service Communication</a>
│   └── <a href="#distributed-tracing">Distributed Tracing</a>
│
</pre>

> **Scope:** Independent architecture examples, not a deployed system. C# uses supported ASP.NET Core/.NET APIs; HTTP examples assume an existing HTTPS endpoint and explicit service authentication where needed. JSON illustrates message contracts. XML illustrates APIM policies. Production reliability requires implementations of the persistence and delivery boundaries described here.

<a id="azure-microservices"></a>
# 15. Azure Microservices

**Simplest Definition:** Microservices split a system into independently deployable services organized around clear business responsibilities.

**How to Explain in an Interview:** I treat microservices as an organizational and operational choice, not simply many small APIs. A service owns its business rules and data boundary, and other services interact through explicit contracts rather than shared database assumptions. Independent deployment can help teams evolve at different speeds, but it introduces network failure, eventual consistency, tracing, and release coordination. The trade-off is autonomy versus distributed-system complexity. I often prefer a modular monolith until independent scaling, ownership, or deployment needs justify paying that cost.

**Real-World Analogy or Example:** A company gives billing and shipping independent teams with documented handoffs instead of making every employee edit one shared spreadsheet.

**Implementation Details:** A shared contract can describe what a consumer needs without exposing the provider's persistence entity.

```csharp
public sealed record InventoryAvailability(
    string ProductId, int AvailableQuantity, DateTimeOffset ObservedAt);

public interface IInventoryReader
{
    Task<InventoryAvailability> GetAsync(
        string productId, CancellationToken cancellationToken);
}
```

This is a contract sketch, not an implemented service. An observed inventory count is not a reservation: the inventory owner must enforce stock invariants atomically.

```mermaid
flowchart LR
    U[Client] --> G[API gateway]
    G --> O[Orders service]
    O --> OD[(Orders-owned data)]
    O --> B[Event broker]
    B --> I[Inventory service]
    B --> S[Shipping service]
    I --> ID[(Inventory-owned data)]
    S --> SD[(Shipping-owned data)]
```

Do not grant all services unrestricted access to every service database merely to simplify integration.

---

<a id="api-gateway"></a>
## API Gateway

**Simplest Definition:** In a microservice system, a gateway presents a controlled client-facing entry point over multiple backend services.

**How to Explain in an Interview:** A gateway keeps clients from needing to know every internal service address and can apply consistent routing, authentication checks, traffic controls, and API versioning. I keep domain decisions inside the owning service and use a backend-for-frontend when different clients genuinely need different compositions. The trade-off is simpler clients versus another dependency and potential coordination bottleneck. A gateway does not eliminate service-to-service authentication, and a request that bypasses it must not gain access simply because it originated inside a private network.

**Real-World Analogy or Example:** A hotel concierge directs guests to facilities while each facility still enforces its own booking and safety rules.

**Implementation Details:** This APIM policy routes one API to an existing named backend. The backend entity must be configured separately with its endpoint and authentication.

```xml
<policies>
  <inbound>
    <base />
    <set-backend-service backend-id="orders-backend" />
  </inbound>
  <backend><base /></backend>
  <outbound><base /></outbound>
  <on-error><base /></on-error>
</policies>
```

Avoid long chains of synchronous gateway aggregation. Timeouts and partial failures need an explicit API contract, not fabricated successful empty results. See [API Management](../9.%20Azure%20API%20Management/Azure%20API%20Management.md) for authentication and throttling examples.

---

<a id="event-driven-architecture"></a>
## Event-Driven Architecture

**Simplest Definition:** Services publish events about completed facts, and other services react asynchronously.

**How to Explain in an Interview:** An event such as OrderPlaced records something that happened, while a command asks an owner to do something. Events decouple producers from consumers and let subscribers evolve independently, but business state becomes eventually consistent. I design stable schemas, durable idempotency, and clear ordering requirements. When a database update must lead to publication, I use an outbox to avoid a lost dual write. The trade-off is extra operational state and recovery work; broker delivery alone does not provide exactly-once business effects across services.

**Real-World Analogy or Example:** Once a sale is recorded, billing and shipping receive notifications and perform their own work rather than keeping the checkout caller waiting for every department.

**Implementation Details:** This event envelope separates event identity, aggregate identity, and schema version.

```json
{
  "eventId": "evt-order-42-placed",
  "eventType": "OrderPlaced",
  "schemaVersion": 1,
  "occurredAt": "2026-12-08T10:00:00Z",
  "orderId": "order-42",
  "tenantId": "tenant-a",
  "items": [
    { "productId": "product-7", "quantity": 2 }
  ]
}
```

| Boundary | Required reliability rule |
|---|---|
| Order write + outbox insert | One supported local transaction |
| Outbox publisher | Retry publish and tolerate duplicate delivery |
| Consumer effect + inbox record | One durable atomic boundary where feasible |
| External nontransactional action | Stable idempotency key and reconciliation |

Recording an inbox flag before an uncommitted side effect can lose work; recording it afterward without atomicity can duplicate work. Use per-aggregate sequencing where order matters and use compensating actions for multi-service workflows.

---

<a id="service-communication"></a>
## Service Communication

**Simplest Definition:** Service communication is the contract and transport used for services to exchange requests, responses, commands, and events.

**How to Explain in an Interview:** I use synchronous HTTP or gRPC when the caller needs an immediate answer, and messaging when buffering, independent processing, or fan-out matters more. Every remote call needs timeouts, cancellation, authentication, and a failure contract. I avoid chatty request chains and retry only operations whose semantics make repetition safe. The trade-off is immediacy versus coupling: synchronous dependencies can amplify outages, while asynchronous workflows require status tracking and eventual-consistency handling. Network proximity does not make a remote dependency behave like an in-process method.

**Real-World Analogy or Example:** A phone call requires both people to be available now; a tracked work ticket allows the recipient to respond later.

**Implementation Details:** This independent ASP.NET Core example uses `IHttpClientFactory` and a bounded timeout. The catalog health endpoint is assumed not to require authentication; protected calls need an appropriate token handler.

```csharp
var builder = WebApplication.CreateBuilder(args);
string endpoint = builder.Configuration["CatalogBaseUrl"]
    ?? throw new InvalidOperationException("CatalogBaseUrl is required.");
var catalogUri = new Uri(endpoint, UriKind.Absolute);
if (catalogUri.Scheme != Uri.UriSchemeHttps)
    throw new InvalidOperationException("CatalogBaseUrl must use HTTPS.");
builder.Services.AddHttpClient("catalog", client =>
{
    client.BaseAddress = catalogUri;
    client.Timeout = TimeSpan.FromSeconds(5);
});
var app = builder.Build();
app.MapGet("/diagnostics/catalog", async (
    IHttpClientFactory clients, CancellationToken cancellationToken) =>
{
    using var client = clients.CreateClient("catalog");
    using var response = await client.GetAsync(
        "/health/ready", cancellationToken);
    response.EnsureSuccessStatusCode();
    return Results.Ok(new { CatalogReachable = true });
});
app.Run();
```

This diagnostic endpoint should be restricted in a real app. Failures are not converted into fake empty catalogs. Configure standard exception handling and logging at the API boundary, and add resilience policies only with a deliberate retry budget.

---

<a id="distributed-tracing"></a>
## Distributed Tracing

**Simplest Definition:** Distributed tracing connects related operations across services using a shared trace identity and individual spans.

**How to Explain in an Interview:** A trace describes the path of one logical operation, while spans describe timed units of work and their parent-child relationships. I propagate W3C trace context through supported HTTP and messaging instrumentation and give each service a stable identity. Logs can then be correlated with the trace instead of joined only by timestamp. The trade-off is instrumentation, sampling, and privacy management. An arbitrary correlation header helps support, but does not automatically create a valid distributed trace, and missing spans can reflect sampling or broken propagation.

**Real-World Analogy or Example:** One shipment tracking number connects events across carriers, while each leg records its own timing and responsible organization.

**Implementation Details:** With the `Microsoft.OpenTelemetry` distro initialized once as shown in [Monitoring](../10.%20Azure%20Monitoring/Azure%20Monitoring.md), register this custom source in startup.

```csharp
using OpenTelemetry.Trace;

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing.AddSource("Study.Orders"));
```

This independent helper creates a child span when called inside an active, instrumented request:

```csharp
using System.Diagnostics;

public static class OrderValidation
{
    private static readonly ActivitySource Source = new("Study.Orders");

    public static bool IsValidQuantity(int quantity)
    {
        using var activity = Source.StartActivity("order.validate-quantity");
        bool valid = quantity is > 0 and <= 100;
        activity?.SetTag("order.quantity_valid", valid);
        return valid;
    }
```

No listener or a sampling decision can make `StartActivity` return null; that is normal. Do not tag secrets, raw payloads, or unbounded identifiers indiscriminately. For queued work, use the transport's supported context propagation and appropriate parent/link semantics rather than copying arbitrary inbound headers.

**References:** [Microservice architecture](https://learn.microsoft.com/azure/architecture/guide/architecture-styles/microservices), [event-driven architecture](https://learn.microsoft.com/azure/architecture/guide/architecture-styles/event-driven), [transactional outbox with Cosmos DB](https://learn.microsoft.com/azure/architecture/databases/guide/transactional-out-box-cosmos), [HTTP client factory](https://learn.microsoft.com/dotnet/core/extensions/httpclient-factory), [.NET distributed tracing](https://learn.microsoft.com/dotnet/core/diagnostics/distributed-tracing).
