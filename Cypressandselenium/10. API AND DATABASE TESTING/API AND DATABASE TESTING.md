Notes are prepared by Harshal Dhake

<pre>
<a href="#t10">10. API AND DATABASE TESTING</a>
│   │
│   ├── <a href="#t10-1">10.1 API Testing</a>
│   │   ├── <a href="#t10-1-1">Postman</a>
│   │   ├── <a href="#t10-1-2">REST APIs</a>
│   │   ├── <a href="#t10-1-3">HTTP Status Codes</a>
│   │   ├── <a href="#t10-1-4">JSON Validation</a>
│   │   ├── <a href="#t10-1-5">Authentication Testing</a>
│   │   ├── <a href="#t10-1-6">API Error Handling</a>
│   │   └── <a href="#t10-1-7">Contract Testing</a>
│   │
│   ├── <a href="#t10-2">10.2 Database Testing</a>
│   │   ├── <a href="#t10-2-1">SQL Queries</a>
│   │   ├── <a href="#t10-2-2">CRUD Validation</a>
│   │   ├── <a href="#t10-2-3">Data Integrity</a>
│   │   ├── <a href="#t10-2-4">SQL Server</a>
│   │   ├── <a href="#t10-2-5">MongoDB</a>
│   │   └── <a href="#t10-2-6">Azure Cosmos DB</a>
│   │
│   └── <a href="#t10-3">10.3 Backend Testing</a>
│       ├── <a href="#t10-3-1">ASP.NET Core API Testing</a>
│       ├── <a href="#t10-3-2">Integration Testing</a>
│       ├── <a href="#t10-3-3">Testcontainers</a>
│       ├── <a href="#t10-3-4">Mock Services</a>
│       └── <a href="#t10-3-5">Test Data Setup</a>
│
</pre>

> **Scope:** Independent examples against declared synthetic contracts, not actual workspace services. Nothing was run, installed, queried, migrated, or provisioned. Use isolated authorized test environments and synthetic records, never customer data.
>
> **HTTP contract:** `POST /api/delivery-quote` takes `{totalMinor}` and returns `{feeMinor}`; negative totals return 400 with `code: "invalid_total"`. Protected `/api/orders/{id}` requires a valid role-bearing token; `/api/admin/audit` rejects a reader with 403. `/api/test/runs` is a protected **nonproduction-only** setup API: POST `{runId}` creates an owned draft order and returns 201 `{orderId}`; DELETE by run ID idempotently returns 204 after deleting only that run's data. Do not expose such hooks in production.
>
> Cypress snippets use `API` and `headersFor` below; tokens come from an approved secret mechanism and command logging is disabled on authenticated requests. C# uses .NET 10, NUnit 4, explicit package assumptions, and fresh cancellation deadlines. Snippets are not one concatenated program.

<a id="t10"></a>
# 10. API AND DATABASE TESTING

**Simplest Definition:** API and database tests verify service contracts, stored effects, and integration behavior without relying on every check going through a browser.

**How to Explain in an Interview:** I test business rules and boundaries at the lowest useful level, then add integration checks for serialization, validation, authorization, and persistence. API success is not automatically proof that the right data was stored, and a database row alone does not prove the user-facing contract. The trade-off is stronger focused evidence versus maintaining isolated environments and data. I explicitly state which dependencies are real, parameterize data access, protect credentials, and keep cleanup scoped to records owned by the test.

**Real-World Analogy or Example:** Check both the service desk's receipt and the ledger entry it is supposed to create.

**Implementation Details:** Shared Cypress configuration values for independent specs:

```javascript
const API = "http://127.0.0.1:3000";
function headersFor(variable) {
  const token = Cypress.env(variable);
  if (typeof token !== "string" || token.length === 0) {
    throw new Error(`Missing approved test credential: ${variable}`);
  }
  return { Authorization: `Bearer ${token}` };
}
```

```mermaid
flowchart LR
    T[Controlled test and identity] --> A[HTTP contract]
    A --> V[Validation and authorization]
    V --> B[Business behavior]
    B --> D[(Isolated database)]
    D --> E[Owned data verification and cleanup]
```

Do not print returned headers or credentials in custom diagnostics.

---

<a id="t10-1"></a>
## 10.1 API Testing

**Simplest Definition:** API testing checks requests, responses, permissions, and observable service effects.

**How to Explain in an Interview:** I verify method, route, headers, body, status, schema, and business meaning together. I include invalid and unauthorized cases and distinguish expected error contracts from infrastructure failures. The trade-off is faster focused feedback versus not exercising browser behavior such as CORS, rendering, or native form interaction. I use stable synthetic data and appropriate timeouts and do not accept any response as success just because the server returned JSON. A useful API test has a precise oracle.

**Real-World Analogy or Example:** Test a service counter's rules directly before checking the kiosk that calls it.

**Implementation Details:**

```javascript
it("quotes the exact free-delivery boundary", () => {
  cy.request("POST", `${API}/api/delivery-quote`, { totalMinor: 5000 })
    .then(response => {
      expect(response.status).to.eq(200);
      expect(response.body).to.deep.eq({ feeMinor: 0 });
    });
});
```

<a id="t10-1-1"></a>
### Postman

**Simplest Definition:** Postman builds and executes API requests with reusable collections, variables, and assertions.

**How to Explain in an Interview:** I use an API client to explore a contract and preserve meaningful requests as automated collection checks where useful. Variables separate environment configuration from test intent, but secrets must use an approved private mechanism rather than a synced public collection. The trade-off is convenient exploration and collaboration versus duplicating test logic across tools. I assert status and response meaning, control execution order and data, and distinguish a successful manual request from repeatable evidence in a clean environment.

**Real-World Analogy or Example:** A service inspector uses a reusable request form and records an explicit verdict.

**Implementation Details:** Post-response script for the declared public quote request:

```javascript
pm.test("quote succeeds", () => pm.response.to.have.status(200));
pm.test("qualifying total receives no fee", () => {
  pm.expect(pm.response.json()).to.deep.equal({ feeMinor: 0 });
});
```

Configure POST JSON `{ "totalMinor": 5000 }` to the authorized local endpoint. Do not upload proprietary requests, tokens, or real data to an unapproved cloud workspace.

<a id="t10-1-2"></a>
### REST APIs

**Simplest Definition:** REST-style APIs expose resources through HTTP methods and representations with defined semantics.

**How to Explain in an Interview:** I test the application's actual resource contract rather than assuming every API uses identical conventions. GET should not unexpectedly mutate business state; creation, update, and deletion have different idempotency and status expectations. The trade-off is familiar HTTP conventions versus still needing domain-specific validation. I test representations and effects as well as status codes and account for pagination, version conditions, and authorization. Repeating an uncertain POST is not automatically safe merely because repeating a GET usually is.

**Real-World Analogy or Example:** Reading a file, filing a new case, and canceling a case are different operations.

**Implementation Details:** A protected read using an ID created by owned setup:

```javascript
function readOwnedOrder(orderId) {
  return cy.request({
    method: "GET",
    url: `${API}/api/orders/${encodeURIComponent(orderId)}`,
    headers: headersFor("WRITER_TOKEN"),
    log: false
  }).then(response => {
    expect(response.status).to.eq(200);
    expect(response.body.id).to.eq(orderId);
  });
}
```

The helper does not create data or prove database persistence by itself.

<a id="t10-1-3"></a>
### HTTP Status Codes

**Simplest Definition:** Status codes communicate the HTTP outcome, but not every detail of business correctness.

**How to Explain in an Interview:** I assert the specific status required by the contract, not simply any value below five hundred. Success, validation failure, authentication failure, authorization denial, missing resources, conflicts, and throttling mean different things. The trade-off is a concise machine signal versus incomplete evidence if I ignore the body and effects. I also identify which component returned the status, because a gateway and an application may enforce different rules and produce different diagnostics.

**Real-World Analogy or Example:** Invalid badge, forbidden room, and missing file are distinct service-desk outcomes.

**Implementation Details:**

```javascript
cy.request({
  url: `${API}/api/orders/nonexistent`,
  failOnStatusCode: false
}).its("status").should("eq", 401);
```

| Code | Typical meaning |
|---|---|
| 200 / 201 / 204 | Success / created / successful no-content response |
| 400 | Invalid request |
| 401 / 403 | Missing/invalid authentication / insufficient permission |
| 404 / 409 / 412 | Not found / conflict / precondition failed |
| 429 / 5xx | Backpressure / server or dependency failure |

Contract and middleware order determine exact behavior; this example explicitly expects authentication first.

<a id="t10-1-4"></a>
### JSON Validation

**Simplest Definition:** JSON validation checks response structure and value constraints, not just whether parsing succeeds.

**How to Explain in an Interview:** I distinguish valid JSON from the schema and business values the client requires. Required properties, numeric bounds, arrays, nullability, and extension policy all matter. The trade-off is precise contracts versus overly strict schemas that reject intended compatible changes. I use a schema validator where it adds value and still assert the specific outcome for the test input. A response can satisfy a generic number schema while returning the wrong fee, so structure alone is not enough.

**Real-World Analogy or Example:** A correctly formatted invoice can still contain the wrong amount.

**Implementation Details:** Optional Ajv dependency, compatible with the project's bundler:

```javascript
import Ajv from "ajv";

const validateQuote = new Ajv({ allErrors: true }).compile({
  type: "object",
  required: ["feeMinor"],
  additionalProperties: false,
  properties: { feeMinor: { type: "integer", minimum: 0 } }
});
cy.request("POST", `${API}/api/delivery-quote`, { totalMinor: 5000 })
  .then(({ body }) => {
    expect(validateQuote(body), JSON.stringify(validateQuote.errors)).to.eq(true);
    expect(body.feeMinor).to.eq(0);
  });
```

`additionalProperties: false` is intentional for this exact teaching contract, not a universal API evolution rule.

<a id="t10-1-5"></a>
### Authentication Testing

**Simplest Definition:** Authentication testing checks identity validation and distinguishes it from permission enforcement.

**How to Explain in an Interview:** I cover absent, invalid, expired, wrong-audience, and otherwise inappropriate tokens using controlled identities. I separately check that a valid but insufficiently privileged caller is denied. The trade-off is meaningful negative coverage versus managing safe credentials and test isolation. I never disable signature or audience validation to make a test pass or put tokens in fixture files and logs. A hidden admin button is not server authorization, and decoding a token is not proof that the server validated it.

**Real-World Analogy or Example:** A valid visitor badge does not grant access to the finance archive.

**Implementation Details:** Defensive role-boundary check with an approved reader token:

```javascript
cy.request({
  url: `${API}/api/admin/audit`,
  headers: headersFor("READER_TOKEN"),
  failOnStatusCode: false,
  log: false
}).its("status").should("eq", 403);
```

Use the real test identity provider for identity-integration checks; a fake authentication handler only tests the application boundary it replaces.

<a id="t10-1-6"></a>
### API Error Handling

**Simplest Definition:** Error-handling tests check meaningful failure responses without leaking internal implementation details.

**How to Explain in an Interview:** I send a controlled invalid request and verify its documented status and stable machine-readable error code. I distinguish that from an unavailable dependency or unexpected server exception. The trade-off is useful diagnostics versus exposing stack traces, SQL, tokens, or sensitive payloads. I do not make a test accept either success or failure arbitrarily. For client error UI tests I can stub an error deliberately, but that does not prove the real backend maps its own exceptions correctly.

**Real-World Analogy or Example:** A customer needs a clear rejection reason, not the office's passwords and internal repair notes.

**Implementation Details:**

```javascript
cy.request({
  method: "POST",
  url: `${API}/api/delivery-quote`,
  body: { totalMinor: -1 },
  failOnStatusCode: false
}).then(response => {
  expect(response.status).to.eq(400);
  expect(response.body.code).to.eq("invalid_total");
  expect(response.body).not.to.have.property("stack");
});
```

<a id="t10-1-7"></a>
### Contract Testing

**Simplest Definition:** Contract testing checks that communicating components agree on required requests, responses, and semantics.

**How to Explain in an Interview:** I distinguish schema checks, consumer-driven contracts, and provider verification. A schema can catch shape changes, while a consumer contract captures the interactions that a client relies on and should be verified against the provider. The trade-off is focused compatibility feedback versus maintaining realistic expectations and versioning rules. A passing stub on the consumer side is not evidence that the actual provider supports it. I also test important semantics that a type schema cannot express, such as ownership and an exact calculation.

**Real-World Analogy or Example:** Both supplier and buyer must honor the same order form, not just each keep a plausible-looking copy.

**Implementation Details:** Illustrative interaction record, not a tool-specific Pact file:

```json
{
  "request": {
    "method": "POST",
    "path": "/api/delivery-quote",
    "body": { "totalMinor": 5000 }
  },
  "expectedResponse": {
    "status": 200,
    "body": { "feeMinor": 0 }
  },
  "providerVerificationRequired": true
}
```

---

<a id="t10-2"></a>
## 10.2 Database Testing

**Simplest Definition:** Database testing checks stored state, constraints, transactions, queries, and persistence behavior.

**How to Explain in an Interview:** I use an isolated database or namespace and parameterized access to verify the specific effect the test owns. I test relevant constraints and concurrency behavior without coupling every UI test to internal schema. The trade-off is strong persistence evidence versus maintenance and environment cost. I keep identities and permissions narrow and scope cleanup by generated IDs or run ownership. A broad delete or a test against a shared production database is not an acceptable shortcut to a clean starting state.

**Real-World Analogy or Example:** Audit the specific ledger entry and its constraints without rewriting unrelated customers' books.

**Implementation Details:** SQL Server query contract; the test binds both identifiers.

```sql
SELECT Status, TotalMinor
FROM dbo.Orders
WHERE Id = @id AND TestRunId = @runId;
```

Examples assume a synthetic table with `Id uniqueidentifier`, `TestRunId uniqueidentifier`, `Status nvarchar(32)`, and `TotalMinor bigint`.

<a id="t10-2-1"></a>
### SQL Queries

**Simplest Definition:** SQL queries select or manipulate relational data under a defined schema and transaction model.

**How to Explain in an Interview:** In tests I use parameterized SQL to inspect owned rows and compare exact expected values. I avoid interpolating IDs or accepting arbitrary table names from input. The trade-off is direct precise evidence versus coupling to storage details. Queries need deterministic selection and ordering where relevant, and a total count over a shared table is usually a poor oracle. I also distinguish SQL Server T-SQL from Cosmos NoSQL's SELECT language; similar syntax does not imply identical capabilities.

**Real-World Analogy or Example:** Ask for one numbered entry in one test ledger, not the whole archive.

**Implementation Details:** Microsoft.Data.SqlClient fragment with existing open `connection`, known `Guid orderId/runId`, and a fresh `ct`.

```csharp
await using var command = connection.CreateCommand();
command.CommandTimeout = 5;
command.CommandText =
    "SELECT Status FROM dbo.Orders WHERE Id = @id AND TestRunId = @runId";
command.Parameters.Add("@id", System.Data.SqlDbType.UniqueIdentifier).Value = orderId;
command.Parameters.Add("@runId", System.Data.SqlDbType.UniqueIdentifier).Value = runId;
object? status = await command.ExecuteScalarAsync(ct);
NUnit.Framework.Assert.That(status, NUnit.Framework.Is.EqualTo("draft"));
```

<a id="t10-2-2"></a>
### CRUD Validation

**Simplest Definition:** CRUD validation checks that create, read, update, and delete produce the intended persisted results.

**How to Explain in an Interview:** I verify each operation's effect and expected failures, including duplicates, missing records, and stale versions where relevant. I use test-owned data and do not assume an HTTP success or affected-row count alone proves the full state is correct. The trade-off is useful storage confidence versus redundant tests and schema coupling. I also test rollback and transaction boundaries when they protect business invariants, and keep cleanup narrow so a failed run cannot remove unrelated records.

**Real-World Analogy or Example:** File, retrieve, revise, and remove one labeled sample while checking the archive after each action.

**Implementation Details:** T-SQL transaction against the declared sandbox table; only generated records are touched.

```sql
SET XACT_ABORT ON;
BEGIN TRANSACTION;
BEGIN TRY
    DECLARE @id uniqueidentifier = NEWID();
    DECLARE @runId uniqueidentifier = NEWID();
    INSERT dbo.Orders (Id, TestRunId, Status, TotalMinor)
    VALUES (@id, @runId, N'draft', 10000);
    UPDATE dbo.Orders SET Status = N'approved'
    WHERE Id = @id AND TestRunId = @runId;
    IF NOT EXISTS (
        SELECT 1 FROM dbo.Orders
        WHERE Id = @id AND TestRunId = @runId AND Status = N'approved'
    ) THROW 51000, 'Stored update was not observed.', 1;
    DELETE dbo.Orders WHERE Id = @id AND TestRunId = @runId;
    IF @@ROWCOUNT <> 1 THROW 51001, 'Expected one owned deletion.', 1;
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

This is a storage exercise, not proof the API uses the same transaction correctly.

<a id="t10-2-3"></a>
### Data Integrity

**Simplest Definition:** Data integrity keeps stored relationships and values consistent with declared rules.

**How to Explain in an Interview:** I test required fields, uniqueness, valid ranges, references, and atomic changes at their real enforcement boundary. A UI validation message does not prove the database or API rejects an invalid direct request. The trade-off is defense in depth versus duplicated rules that must remain consistent. I also distinguish engine-enforced constraints from application conventions in document databases. For cross-record invariants I verify the actual transaction or concurrency design, not just one happy-path insert.

**Real-World Analogy or Example:** A ledger should not contain a line for an order that does not exist.

**Implementation Details:** Hypothetical relational `OrderLines` table with `OrderId` and `TestRunId`; bind the run parameter.

```sql
SELECT COUNT_BIG(*) AS OrphanCount
FROM dbo.OrderLines AS line
LEFT JOIN dbo.Orders AS orders ON orders.Id = line.OrderId
WHERE line.TestRunId = @runId AND orders.Id IS NULL;
```

Assert zero and separately test the declared foreign-key enforcement. A query finding no current orphan is not proof that a constraint exists.

<a id="t10-2-4"></a>
### SQL Server

**Simplest Definition:** SQL Server is a relational engine whose real schema, queries, and transaction behavior can be exercised in integration tests.

**How to Explain in an Interview:** I prefer a representative SQL Server test instance when the code depends on its provider behavior. An in-memory substitute may miss collation, constraints, translation, locking, and transaction differences. The trade-off is higher setup cost versus much better fidelity. I use a disposable container or isolated database, parameterized commands, and narrowly scoped credentials. I also wait for actual readiness and bound connection and command timeouts instead of adding a fixed sleep and hoping the server has started.

**Real-World Analogy or Example:** Test the real lock mechanism, not only a cardboard model of its keyhole.

**Implementation Details:** Existing test connection string from protected configuration:

```csharp
using Microsoft.Data.SqlClient;

string connectionString = Environment.GetEnvironmentVariable("TEST_SQL_CONNECTION")
    ?? throw new InvalidOperationException("TEST_SQL_CONNECTION is required.");
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
await using var connection = new SqlConnection(connectionString);
await connection.OpenAsync(deadline.Token);
```

Never print the connection string to diagnose a failed test.

<a id="t10-2-5"></a>
### MongoDB

**Simplest Definition:** MongoDB testing checks document shape, query behavior, constraints, and persisted effects using the actual selected deployment.

**How to Explain in an Interview:** I isolate a test database or run key and use the official driver's typed or BSON APIs. I verify IDs and BSON types deliberately and check affected counts and version conditions. The trade-off is realistic document behavior versus environment and cleanup work. Native MongoDB and compatible Azure targets can differ, so passing a native test does not prove compatibility. I reuse MongoClient and avoid broad collection deletion, fixed shared IDs, or interpreting a driver failure as an absent document.

**Real-World Analogy or Example:** Inspect one labeled document packet while preserving its type-specific contents.

**Implementation Details:** Independent `MongoDB.Driver` 3.x fragment; `orderId/runId` are owned string IDs and `ct` is bounded.

```csharp
using MongoDB.Bson;
using MongoDB.Driver;

string uri = Environment.GetEnvironmentVariable("TEST_MONGO_URI")
    ?? throw new InvalidOperationException("TEST_MONGO_URI is required.");
var client = new MongoClient(uri);
var orders = client.GetDatabase("interview_sandbox")
    .GetCollection<BsonDocument>("orders");
var filter = Builders<BsonDocument>.Filter.Eq("_id", orderId)
    & Builders<BsonDocument>.Filter.Eq("testRunId", runId);
var document = await orders.Find(filter).SingleAsync(ct);
NUnit.Framework.Assert.That(document["status"].AsString,
    NUnit.Framework.Is.EqualTo("draft"));
```

Use one client per application/test-host configuration, not one per assertion.

<a id="t10-2-6"></a>
### Azure Cosmos DB

**Simplest Definition:** Cosmos NoSQL tests verify document serialization, key-aware access, concurrency, and service-specific behavior.

**How to Explain in an Interview:** I use the supported NoSQL SDK and an emulator or authorized sandbox whose limitations are understood. A known ID and partition key allow a point read, while wrong keys, stale ETags, and throttling need distinct tests. The trade-off is fast local testing versus incomplete parity with cloud distribution and identity. I reuse the client, grant narrow data-plane access, and keep test-owned partitions. MongoDB-compatible Cosmos testing uses a different driver and must not be confused with these APIs.

**Real-World Analogy or Example:** Retrieve the test parcel from its complete depot-and-item address, then inspect its contents.

**Implementation Details:** Requires `Microsoft.Azure.Cosmos` v3, `Azure.Identity`, and explicit compatible `Newtonsoft.Json` 13.0.4+.

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json;

string endpoint = Environment.GetEnvironmentVariable("TEST_COSMOS_ENDPOINT")
    ?? throw new InvalidOperationException("TEST_COSMOS_ENDPOINT is required.");
using var client = new CosmosClient(endpoint, new DefaultAzureCredential());
var container = client.GetContainer("interview_sandbox", "testOrders");
var response = await container.ReadItemAsync<TestOrder>(
    orderId, new PartitionKey(runId), cancellationToken: ct);
NUnit.Framework.Assert.That(response.Resource.Status,
    NUnit.Framework.Is.EqualTo("draft"));

public sealed record TestOrder(
    [property: JsonProperty("id")] string Id,
    [property: JsonProperty("testRunId")] string TestRunId,
    [property: JsonProperty("status")] string Status);
```

This separate container is partitioned on `/testRunId`. Reuse the client in a real test host; the console-sized example owns it only for its lifetime.

---

<a id="t10-3"></a>
## 10.3 Backend Testing

**Simplest Definition:** Backend testing exercises server behavior, middleware, persistence, and dependency integration.

**How to Explain in an Interview:** I choose a test host that includes the components needed for the risk, then replace only dependencies that are intentionally outside scope. In-process API tests can check routing and authorization quickly, while real-database tests verify provider semantics. The trade-off is fidelity versus setup and diagnosis cost. I state which boundary each test proves and avoid labeling a fully mocked request as end-to-end. Controlled data, startup configuration, readiness, and cleanup are part of the test design.

**Real-World Analogy or Example:** Inspect the service office and its records process without needing to operate every customer kiosk.

**Implementation Details:** A scope declaration keeps evidence honest.

```json
{
  "real": ["ASP.NET Core middleware", "routing", "validation"],
  "optionalRealDependency": "disposable SQL Server",
  "notProvenByInProcessHost": ["public TLS", "reverse-proxy routing", "browser CORS"],
  "data": "owned synthetic run"
}
```

<a id="t10-3-1"></a>
### ASP.NET Core API Testing

**Simplest Definition:** ASP.NET Core test hosting runs the application's request pipeline in a controlled test process.

**How to Explain in an Interview:** I use WebApplicationFactory to exercise real middleware, routing, serialization, and endpoints without deploying a public server. I provide test configuration and deliberately choose whether authentication or external dependencies are real or replaced. The trade-off is fast integration feedback versus not covering production TLS, ingress, or every deployment setting. The application entry point must be accessible to the test assembly, and a fake identity handler cannot prove real token validation by Entra or another provider.

**Real-World Analogy or Example:** Test the office's internal service workflow before testing its public entrance and street access.

**Implementation Details:** NUnit example with compatible `Microsoft.AspNetCore.Mvc.Testing`; application project reference and `public partial class Program` in the API are required.

```csharp
using Microsoft.AspNetCore.Mvc.Testing;
using NUnit.Framework;

[Test]
public async Task Protected_orders_reject_anonymous_requests()
{
    using var factory = new WebApplicationFactory<Program>();
    using var client = factory.CreateClient(new()
    {
        AllowAutoRedirect = false
    });
    using var response = await client.GetAsync("/api/orders");
    Assert.That((int)response.StatusCode, Is.EqualTo(401));
}
```

Supply the real application's required test startup settings and dependencies; this is a project-integration example, not a standalone program.

<a id="t10-3-2"></a>
### Integration Testing

**Simplest Definition:** Integration tests verify a selected set of real backend components working together.

**How to Explain in an Interview:** I define the boundary explicitly, such as API parsing plus business validation or API plus a real SQL provider. I use deterministic setup and verify an observable result across that boundary. The trade-off is stronger evidence than isolated mocks versus more failure sources. A test host alone does not imply a real database, and a real database ping does not prove application persistence. I add the specific stored-state assertion when that is the required outcome.

**Real-World Analogy or Example:** Test that the clerk passes the right instruction to the ledger system, not just that each can start.

**Implementation Details:** WAF/NUnit test for the real validation/serialization pipeline:

```csharp
using System.Net.Http.Json;

[Test]
public async Task Negative_total_is_rejected_by_the_real_pipeline()
{
    using var factory =
        new Microsoft.AspNetCore.Mvc.Testing.WebApplicationFactory<Program>();
    using var client = factory.CreateClient();
    using var response = await client.PostAsJsonAsync(
        "/api/delivery-quote", new { totalMinor = -1 });
    NUnit.Framework.Assert.That((int)response.StatusCode,
        NUnit.Framework.Is.EqualTo(400));
}
```

This does not claim database coverage; configure an actual provider and inspect owned persisted data for that separate test.

<a id="t10-3-3"></a>
### Testcontainers

**Simplest Definition:** Testcontainers manages disposable container dependencies for automated integration tests.

**How to Explain in an Interview:** I use a product-specific module to start a real dependency with readiness handling and obtain its mapped connection details. I inject those settings into the test host and dispose the container reliably. The trade-off is fidelity and isolation versus Docker availability, image startup, and resource cost. I pin reviewed images and package versions and distinguish a dependency smoke test from a complete API integration. Parallel workers also need bounded resources and independent data rather than competing for one fixed host port.

**Real-World Analogy or Example:** Bring up a temporary realistic workshop for a controlled inspection and dismantle it afterward.

**Implementation Details:** Independent NUnit test requiring Docker, compatible `Testcontainers.MsSql`, and `Microsoft.Data.SqlClient`. The generated ephemeral password is never logged.

```csharp
using Microsoft.Data.SqlClient;
using NUnit.Framework;
using Testcontainers.MsSql;

[Test]
public async Task Sql_dependency_accepts_a_real_command()
{
    string password = "T-" + Guid.NewGuid().ToString("N") + "!Aa9";
    await using var sql = new MsSqlBuilder()
        .WithImage("mcr.microsoft.com/mssql/server:2022-latest")
        .WithPassword(password)
        .Build();
    using var deadline = new CancellationTokenSource(TimeSpan.FromMinutes(2));
    await sql.StartAsync(deadline.Token);
    await using var connection = new SqlConnection(sql.GetConnectionString());
    await connection.OpenAsync(deadline.Token);
    await using var command = connection.CreateCommand();
    command.CommandText = "SELECT CAST(1 AS int)";
    command.CommandTimeout = 5;
    Assert.That(await command.ExecuteScalarAsync(deadline.Token), Is.EqualTo(1));
}
```

The tag is illustrative and mutable; pin a reviewed digest for reproducible CI. This checks dependency readiness only. A real application test must run migrations, inject this connection into its host, and assert the application's stored effect.

<a id="t10-3-4"></a>
### Mock Services

**Simplest Definition:** A mock or stub service supplies controlled responses at a chosen dependency boundary.

**How to Explain in an Interview:** I use controlled dependencies for deterministic error, delay, and rare-state cases and state clearly what they replace. A browser intercept can test the frontend's response handling, while backend HttpClient dependencies need an appropriate server or handler test double. The trade-off is speed and control versus missing real integration defects. I keep stub payloads aligned with provider contracts and retain some real-boundary checks. A passing mocked response cannot prove the provider actually returns that response.

**Real-World Analogy or Example:** A training simulator creates a storm condition but does not certify the real weather service.

**Implementation Details:** Cypress frontend-error check; the cart contract includes `data-cy="quote-error"`.

```javascript
cy.intercept("POST", "**/api/delivery-quote", {
  statusCode: 503,
  body: { code: "quote_unavailable" }
}).as("quote");
cy.visit(`${API}/cart`);
cy.get('[data-cy="basket-total-minor"]').type("5000");
cy.get('[data-cy="quote-delivery"]').click();
cy.wait("@quote").its("response.statusCode").should("eq", 503);
cy.get('[data-cy="quote-error"]').should("be.visible");
```

`cy.request` bypasses browser intercepts; do not use it to claim this stub was exercised.

<a id="t10-3-5"></a>
### Test Data Setup

**Simplest Definition:** Test-data setup creates the exact isolated state a test owns before exercising behavior.

**How to Explain in an Interview:** I prefer a controlled setup API, builder, or direct fixture at the right boundary rather than a long UI journey for every test. I generate run identities, preserve ownership, and clean only those records. The trade-off is fast reliable setup versus maintaining privileged test hooks that must be restricted to approved nonproduction environments. I also design cleanup for failure and interrupted runs and do not depend on tests executing in sequence. Shared static users or rows often cause avoidable parallel flakiness.

**Real-World Analogy or Example:** Label every inspection sample and remove only the samples from that inspection.

**Implementation Details:** Cypress hooks for the declared protected setup API:

```javascript
let runId;
beforeEach(() => {
  runId = crypto.randomUUID();
  cy.request({
    method: "POST", url: `${API}/api/test/runs`,
    headers: headersFor("TEST_SETUP_TOKEN"),
    body: { runId }, log: false
  }).then(response => {
    expect(response.status).to.eq(201);
    expect(response.body.orderId).to.be.a("string").and.not.be.empty;
    cy.wrap(response.body.orderId, { log: false })
      .as("orderId", { type: "static" });
  });
});
afterEach(() => {
  cy.request({
    method: "DELETE", url: `${API}/api/test/runs/${runId}`,
    headers: headersFor("TEST_SETUP_TOKEN"), log: false
  }).its("status").should("eq", 204);
});
```

The server validates ownership and makes cleanup idempotent. Add server-side expiry/reconciliation for workers that terminate before teardown.

**References:** [Cypress request](https://docs.cypress.io/api/commands/request), [Cypress intercept](https://docs.cypress.io/api/commands/intercept), [Ajv](https://ajv.js.org/), [ASP.NET Core integration tests](https://learn.microsoft.com/aspnet/core/test/integration-tests), [Testcontainers .NET](https://dotnet.testcontainers.org/), [SQL parameters](https://learn.microsoft.com/dotnet/framework/data/adonet/configuring-parameters-and-parameter-data-types), [MongoDB .NET driver](https://www.mongodb.com/docs/drivers/csharp/current/), [Cosmos .NET practices](https://learn.microsoft.com/azure/cosmos-db/nosql/best-practice-dotnet).
