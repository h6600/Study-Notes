Notes are prepared by Harshal Dhake

<pre>
<a href="#projects">14. REAL-WORLD NOSQL PROJECTS</a>
    │
    ├── <a href="#beginner">Beginner</a>
    │   ├── <a href="#students">Student Management with MongoDB</a>
    │   ├── <a href="#mongo-catalog">Product Catalog with MongoDB</a>
    │   ├── <a href="#employees">Employee CRUD with Cosmos DB</a>
    │   └── <a href="#document-search">Simple Document Search</a>
    │
    ├── <a href="#intermediate">Intermediate</a>
    │   ├── <a href="#mongo-api">ASP.NET Core + MongoDB CRUD API</a>
    │   ├── <a href="#cosmos-api">ASP.NET Core + Cosmos DB API</a>
    │   ├── <a href="#angular-mongo">Angular + MongoDB Application</a>
    │   ├── <a href="#invoices">Invoice Management System</a>
    │   └── <a href="#suppliers">Supplier Management System</a>
    │
    └── <a href="#advanced">Advanced</a>
        ├── <a href="#tenant-portal">Multi-Tenant Supplier Portal</a>
        ├── <a href="#invoice-events">Event-Driven Invoice Processing</a>
        ├── <a href="#feed-functions">Cosmos DB Change Feed + Azure Functions</a>
        ├── <a href="#mongo-reporting">MongoDB Aggregation Reporting</a>
        ├── <a href="#scale-catalog">High-Scale Product Catalog</a>
        └── <a href="#full-stack">Angular + .NET + Cosmos DB + Azure</a>
</pre>

> These are interview-sized project slices, not complete deployable applications. No database or Azure commands were executed to write these notes.
>
> C# examples target .NET 8 or later with implicit usings. Cosmos examples use **Microsoft.Azure.Cosmos 3.x**, **Newtonsoft.Json** explicitly referenced, and **Azure.Identity** where identity authentication appears. MongoDB examples use `mongosh` or **MongoDB.Driver 3.x**, as labelled. Never paste examples into a production database.
>
> Containers, indexes, authentication, and permissions are prerequisites where stated, not resources silently created by the snippets. A passed `Container` or `IMongoCollection<T>` is a reusable application handle, not a new connection per operation. Identifiers and schemas below are explicit teaching fixtures.

<a id="projects"></a>
# 14. REAL-WORLD NOSQL PROJECTS

**Simplest Definition:** A real-world NoSQL project connects a document model to actual read patterns, safe writes, and operational requirements rather than demonstrating isolated database commands.

**How to Explain in an Interview:** I start a NoSQL project with the queries and guarantees the product needs, not with a preferred database feature. I identify the ownership boundary, choose document and partition shapes, and implement one vertical slice with validation and observable failures. Then I test realistic data sizes, contention, and retry behavior. MongoDB and Cosmos DB share document concepts but differ in query APIs and transaction boundaries. A working CRUD demo is useful, but it does not prove tenant isolation, disaster recovery, or production performance.

**Real-World Analogy or Example:** A small shop needs a practical stockroom layout before buying shelves. The layout depends on how staff retrieve, restock, and count products.

**Implementation Details:** A Cosmos-backed API can register one client for its lifetime without creating databases or containers.

```csharp
// Program.cs: ASP.NET Core Web SDK project.
using Azure.Identity;
using Microsoft.Azure.Cosmos;

var builder = WebApplication.CreateBuilder(args);
string endpoint = builder.Configuration["Cosmos:Endpoint"]
    ?? throw new InvalidOperationException("Cosmos:Endpoint is required.");
var uri = new Uri(endpoint, UriKind.Absolute);
if (uri.Scheme != Uri.UriSchemeHttps)
    throw new InvalidOperationException("Cosmos endpoint must use HTTPS.");

builder.Services.AddSingleton<CosmosClient>(_ => new CosmosClient(
    endpoint,
    new DefaultAzureCredential(),
    new CosmosClientOptions { ApplicationName = "NoSqlStudyProjects" }));
builder.Services.AddSingleton<Container>(services =>
    services.GetRequiredService<CosmosClient>()
        .GetContainer("study", "employees"));

var app = builder.Build();
app.Run();
```

- The identity needs appropriate **Cosmos DB data-plane RBAC**, not merely an Azure resource-management role.
- `DefaultAzureCredential` uses an available supported developer credential locally and an appropriate workload identity in Azure. The host must have that identity configured.
- The DI container disposes its singleton client at shutdown; do not dispose it in request handlers.

| Stage | Demonstrate | Add before production |
|---|---|---|
| Beginner | Correct document operations | Validation and permission boundaries |
| Intermediate | API and UI integration | Concurrency, pagination, integration tests |
| Advanced | Distributed processing | Replay safety, recovery drills, load tests |

---

<a id="beginner"></a>
## Beginner

**Simplest Definition:** Beginner projects teach a small, complete flow: accept valid data, store it, and retrieve it with a predictable query.

**How to Explain in an Interview:** For a beginner project I choose a narrow domain, such as students or employees, and make the data contract explicit. I implement one reliable create-and-read flow before adding infrastructure. I still use stable identifiers, bounded reads, and meaningful error behavior because those are basic correctness concerns, not advanced extras. The main trade-off is scope: I deliberately postpone distributed workflows, but I document assumptions so a small learning example is not mistaken for a secure, fully operated application.

**Real-World Analogy or Example:** Learn to prepare one meal reliably before designing a restaurant menu. The meal should still be safe to eat.

**Implementation Details:** Create a dedicated MongoDB study collection with schema validation. Run only on a chosen development instance; the command fails if the collection already exists.

```javascript
// mongosh; this command creates a collection, not a production migration.
const demo = db.getSiblingDB("study_notes_demo");
demo.createCollection("students", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "name", "course"],
      properties: {
        _id: { bsonType: "string" },
        name: { bsonType: "string", minLength: 1 },
        course: { bsonType: "string", minLength: 1 }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
});
```

- Whitespace-only strings still need application validation.
- MongoDB's default unique `_id` index prevents duplicate student identifiers.
- Schema flexibility does not remove the need for contracts or migrations.

---

<a id="students"></a>
### Student Management with MongoDB

**Simplest Definition:** A student-management project stores student records and supports operations such as enrollment and course-based lookup.

**How to Explain in an Interview:** I model a student as one document with a stable identifier and a small set of validated profile fields. A course lookup gets an index that matches its filter and sort, and reads return only the fields needed by the screen. Updating one student is atomic at the document level. I would not embed an unlimited lifetime of attendance or payments in that document, because growth changes both document size and update behavior. Those records need separate bounded structures or referenced collections.

**Real-World Analogy or Example:** A student's current profile fits on one card, but years of attendance belong in a separate register.

**Implementation Details:** Assumes the validated `students` collection from the beginner example.

```javascript
// mongosh
const demo = db.getSiblingDB("study_notes_demo");
demo.students.insertOne({
  _id: "student-demo-001",
  name: "Alex",
  course: "databases"
});
demo.students.createIndex({ course: 1, _id: 1 });
demo.students.find(
  { course: "databases" },
  { _id: 1, name: 1 }
).sort({ _id: 1 }).limit(20);

const result = demo.students.updateOne(
  { _id: "student-demo-001", course: "databases" },
  { $set: { course: "distributed-systems" } }
);
if (result.matchedCount !== 1)
  throw new Error("Student is absent or the expected course changed.");
```

- Re-running the insert produces a duplicate-key error; it does not silently overwrite a record.
- The conditional update detects an unexpected current course. For general concurrent editing, use a version field and increment it conditionally.

---

<a id="mongo-catalog"></a>
### Product Catalog with MongoDB

**Simplest Definition:** A product catalog stores searchable product descriptions, prices, and category-specific attributes as documents.

**How to Explain in an Interview:** A document model suits a catalog because products can share common fields while having different attribute sets. I keep frequently displayed product data together and index the browsing paths, such as category plus price. I store money in a deliberate representation rather than relying on imprecise binary floating-point arithmetic. Inventory reservation is a different consistency problem from displaying product details. Combining both carelessly can create overselling even if the catalog queries are fast, so I define that boundary explicitly.

**Real-World Analogy or Example:** A catalog card for a laptop needs memory specifications, while a shoe needs size information. Both still have a SKU and price.

**Implementation Details:** Prices use integer minor units with an explicit currency; the fixture avoids floating-point money.

```javascript
// mongosh; isolated sample product.
const demo = db.getSiblingDB("study_notes_demo");
demo.products.insertOne({
  _id: "sku-demo-keyboard",
  category: "accessories",
  name: "Compact keyboard",
  currency: "USD",
  priceMinor: NumberInt(4900),
  attributes: { layout: "US", wireless: false }
});
demo.products.createIndex({ category: 1, priceMinor: 1, _id: 1 });
demo.products.find(
  { category: "accessories", currency: "USD", priceMinor: { $lte: 5000 } },
  { name: 1, currency: 1, priceMinor: 1 }
).sort({ priceMinor: 1, _id: 1 }).limit(20);
```

- Minor-unit scale depends on the currency; do not assume every currency has two decimal places.
- The shown index supports the category/price ordering; add or adjust indexes only after measuring actual query plans and workload.

---

<a id="employees"></a>
### Employee CRUD with Cosmos DB

**Simplest Definition:** Employee CRUD creates, reads, changes, and removes employee documents through Cosmos DB's SDK.

**How to Explain in an Interview:** I design an employee item with a string id and a partition key that fits the application's ownership and query patterns. A point read supplies both values, which avoids running a query to find a known item. Updates should preserve concurrent edits by using an ETag when required. An upsert is not automatically safer because it can replace existing data. For employee data I also separate application authorization from storage routing: knowing a department or tenant key must never be enough to read another user's records.

**Real-World Analogy or Example:** Finding a personnel folder requires both the cabinet location and folder number; neither is proof that the visitor is allowed to open it.

**Implementation Details:** Existing container `employees`, partitioned by `/departmentId`. `JObject` keeps stored property casing explicit.

```csharp
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json.Linq;

static async Task<JObject> RenameEmployeeAsync(
    Container employees, string id, string departmentId,
    string displayName, CancellationToken ct)
{
    if (string.IsNullOrWhiteSpace(displayName))
        throw new ArgumentException("A display name is required.", nameof(displayName));

    var key = new PartitionKey(departmentId);
    ItemResponse<JObject> current =
        await employees.ReadItemAsync<JObject>(id, key, cancellationToken: ct);
    current.Resource["displayName"] = displayName.Trim();
    ItemResponse<JObject> updated = await employees.ReplaceItemAsync(
        current.Resource, id, key,
        new ItemRequestOptions { IfMatchEtag = current.ETag },
        cancellationToken: ct);
    return updated.Resource;
}
```

- Example item: `{"id":"employee-1","departmentId":"engineering","displayName":"Alex"}`.
- A `412` means another writer changed the item. Surface a conflict rather than silently overwriting.
- This operation is the **update slice**, not a complete CRUD API; authorization and HTTP error mapping belong at the API boundary.

---

<a id="document-search"></a>
### Simple Document Search

**Simplest Definition:** Document search finds records whose text matches a user's search terms and returns a manageable set of results.

**How to Explain in an Interview:** I first distinguish structured filtering from text search. An equality or range index answers a different question from language-aware matching. For a small MongoDB study project, a text index can search a document's title and body without constructing an unsafe regular expression from user input. I limit returned results and project only useful fields. As requirements grow, I would evaluate relevance quality, language support, pagination, and dedicated search capabilities rather than promising that one basic text index behaves like a full search engine.

**Real-World Analogy or Example:** Looking up a book's exact catalog number differs from searching its description for the words "distributed systems."

**Implementation Details:** Local MongoDB text search; the collection holds articles with string `title` and `body` fields.

```javascript
// mongosh; create at most one text index per collection.
const demo = db.getSiblingDB("study_notes_demo");
demo.articles.createIndex({ title: "text", body: "text" });
demo.articles.insertOne({
  _id: "article-demo-1",
  title: "Distributed systems",
  body: "Replication and consistency in document databases."
});
const searchText = "replication consistency";
demo.articles.find(
  { $text: { $search: searchText } },
  { title: 1, score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } }).limit(10);
```

- This is MongoDB `$text`, not Atlas Search's `$search` aggregation stage and not Cosmos DB SQL.
- Validate search length at the API boundary; do not accept arbitrary raw query objects from browser clients.

---

<a id="intermediate"></a>
## Intermediate

**Simplest Definition:** Intermediate projects join database operations to an application boundary with validation, pagination, cancellation, and explicit failure responses.

**How to Explain in an Interview:** At the intermediate stage I move from database scripts to contracts between the UI, API, and storage layer. I validate inputs at the server, keep database clients reusable, and pass request cancellation through to database operations. Read endpoints need bounded pages and deterministic ordering. I test not-found, conflict, and unavailable-service cases instead of returning an empty list for every failure. The trade-off is more application structure, but it makes failures understandable and prevents a successful-looking interface from hiding broken persistence.

**Real-World Analogy or Example:** A service counter checks an order before sending it to the warehouse, and reports a stock problem rather than handing back an empty box labelled "success."

**Implementation Details:** A MongoDB query helper returns a bounded page with a stable keyset boundary.

```csharp
using MongoDB.Bson;
using MongoDB.Driver;

static async Task<List<BsonDocument>> ReadProductPageAsync(
    IMongoCollection<BsonDocument> products,
    string category, string? afterId, CancellationToken ct)
{
    var f = Builders<BsonDocument>.Filter;
    var filter = f.Eq("category", category);
    if (afterId is not null)
        filter &= f.Gt("_id", afterId);

    return await products.Find(filter)
        .Sort(Builders<BsonDocument>.Sort.Ascending("_id"))
        .Limit(20)
        .Project(Builders<BsonDocument>.Projection
            .Include("_id").Include("name").Include("priceMinor"))
        .ToListAsync(ct);
}
```

- This schema uses **string** `_id` values, matching the catalog fixture, not BSON ObjectIds.
- Index `{category: 1, _id: 1}` for this access path; bind a production cursor to its filter and caller.
- A page boundary is not a cross-request snapshot; concurrent inserts or changes can affect subsequent pages.

---

<a id="mongo-api"></a>
### ASP.NET Core + MongoDB CRUD API

**Simplest Definition:** This project exposes validated HTTP operations backed by MongoDB through an ASP.NET Core service.

**How to Explain in an Interview:** I keep the HTTP contract separate from MongoDB's document representation. The API validates the request, obtains the caller's authorized scope, and uses an injected collection backed by a long-lived MongoClient. For updates, I filter by the expected version and increment it atomically, so concurrent editors cannot silently overwrite one another. A missing match needs a deliberate response. The example can return a general conflict without leaking whether an inaccessible record exists, while a richer API might distinguish authorized not-found and stale-version cases.

**Real-World Analogy or Example:** A librarian checks both the borrower's permissions and the edition number before replacing a catalog entry.

**Implementation Details:** Add this route to an ASP.NET Core app already configured with authentication, authorization, and an injected Mongo collection. Policies must validate the `tenant_id` claim.

```csharp
using MongoDB.Bson;
using MongoDB.Driver;
using System.Security.Claims;

// app is the authenticated WebApplication from the host.
app.MapPut("/students/{id}", async (
    string id, RenameStudent request, ClaimsPrincipal user,
    IMongoCollection<BsonDocument> students, CancellationToken ct) =>
{
    string? tenantId = user.FindFirstValue("tenant_id");
    if (string.IsNullOrWhiteSpace(tenantId)) return Results.Forbid();
    if (string.IsNullOrWhiteSpace(request.Name) ||
        request.Name.Length > 120 || request.ExpectedVersion < 1)
        return Results.BadRequest("A valid name and version are required.");

    var f = Builders<BsonDocument>.Filter;
    var filter = f.Eq("_id", id) & f.Eq("tenantId", tenantId)
        & f.Eq("version", request.ExpectedVersion);
    var update = Builders<BsonDocument>.Update
        .Set("name", request.Name.Trim()).Inc("version", 1);
    UpdateResult result = await students.UpdateOneAsync(
        filter, update, cancellationToken: ct);
    return result.MatchedCount == 1
        ? Results.NoContent()
        : Results.Conflict("Record is unavailable or its version changed.");
}).RequireAuthorization();

record RenameStudent(string Name, long ExpectedVersion);
```

- Stored student documents for this API also need `tenantId` and numeric `version`, initially `1`.
- A compound index should match tenant-scoped access. Client-supplied tenant identifiers are not trusted authority.
- Database exceptions should reach centrally logged exception handling, not be converted to `200 OK`.

---

<a id="cosmos-api"></a>
### ASP.NET Core + Cosmos DB API

**Simplest Definition:** This API connects HTTP routes to Cosmos DB operations while preserving partition-aware access and clear error semantics.

**How to Explain in an Interview:** I use an injected Cosmos container and make the partition key explicit at the storage boundary. For a known item, a point read is simpler and usually cheaper than a query. The API resolves the caller's tenant from a validated identity instead of trusting a tenant value in the URL or body. I translate a genuine not-found response into HTTP 404, but let unavailable-service and authorization failures follow the host's logged error policy. This keeps operational failures distinct from empty business results.

**Real-World Analogy or Example:** A receptionist retrieves a file from the visitor's authorized cabinet, and distinguishes an absent file from a locked or unavailable records room.

**Implementation Details:** Existing `/tenantId` container with items such as `{"id":"supplier-1","tenantId":"tenant-a","name":"Northwind Parts"}`. Host authentication and authorization are prerequisites.

```csharp
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json.Linq;
using System.Net;
using System.Security.Claims;

app.MapGet("/suppliers/{id}", async (
    string id, ClaimsPrincipal user, Container suppliers,
    CancellationToken ct) =>
{
    string? tenantId = user.FindFirstValue("tenant_id");
    if (string.IsNullOrWhiteSpace(tenantId)) return Results.Forbid();
    try
    {
        var response = await suppliers.ReadItemAsync<JObject>(
            id, new PartitionKey(tenantId), cancellationToken: ct);
        JObject item = response.Resource;
        return Results.Ok(new
        {
            id = (string?)item["id"],
            name = (string?)item["name"]
        });
    }
    catch (CosmosException ex) when (ex.StatusCode == HttpStatusCode.NotFound)
    {
        return Results.NotFound();
    }
}).RequireAuthorization();
```

- Register the supplier container, not the employee container from the root setup.
- Project a response DTO so system metadata and internal fields do not leak into public contracts.
- A targeted 404 mapping is expected API behavior; do not broaden the catch into a success-shaped fallback.

---

<a id="angular-mongo"></a>
### Angular + MongoDB Application

**Simplest Definition:** An Angular application calls a backend API, and that backend accesses MongoDB; the browser never receives database credentials.

**How to Explain in an Interview:** I keep MongoDB behind the server because a browser is not a trusted place for database access or authorization rules. Angular owns presentation and request state, while the API validates identity, input, and database operations. I model loading, success, and failure separately and cancel obsolete work when appropriate. TypeScript interfaces improve development feedback but do not validate JSON at runtime. The trade-off is maintaining an API boundary, but that boundary is where access control, limits, and stable contracts belong.

**Real-World Analogy or Example:** Customers order through the counter rather than walking into the stockroom with the warehouse keys.

**Implementation Details:** Modern standalone Angular with `provideHttpClient()` configured at bootstrap. The sample's same-origin `/api/students` returns `[{id, name}]`; its API maps MongoDB `_id` to `id`.

```typescript
import { HttpClient } from "@angular/common/http";
import { Component, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { DestroyRef } from "@angular/core";

@Component({
  selector: "app-students",
  standalone: true,
  template: `
    @if (loading) { <p role="status">Loading students</p> }
    @if (error) { <p role="alert">{{ error }}</p> }
    @for (student of students; track student.id) {
      <p>{{ student.name }}</p>
    }
  `
})
export class StudentsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  students: { id: string; name: string }[] = [];
  loading = true;
  error = "";

  ngOnInit(): void {
    this.http.get<unknown>("/api/students")
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: value => {
          if (!Array.isArray(value) || !value.every(
            (row): row is { id: string; name: string } =>
              typeof row === "object" && row !== null &&
              "id" in row && typeof row.id === "string" &&
              "name" in row && typeof row.name === "string"
          )) {
            this.error = "The server returned an invalid student list.";
          } else {
            this.students = value;
          }
          this.loading = false;
        },
        error: () => {
          this.error = "Students could not be loaded.";
          this.loading = false;
        }
      });
  }
}
```

- The component handles this known flat response shape; use a shared schema validator as contracts grow.
- The backend must enforce page size and authorization regardless of what Angular displays.

---

<a id="invoices"></a>
### Invoice Management System

**Simplest Definition:** An invoice system stores a business document with line items, amounts, and a controlled lifecycle such as draft, issued, and paid.

**How to Explain in an Interview:** I model the invoice as a bounded aggregate with explicit currency, line items, and lifecycle rules. A transition such as issuing a draft must check its current state and version, because two callers can act concurrently. I snapshot legally relevant descriptions and prices instead of looking them up from a changing catalog whenever the invoice is displayed. The trade-off is deliberate duplication. Large attachments and unbounded audit histories belong elsewhere, and recording a payment requires stronger business rules than simply setting a status field.

**Real-World Analogy or Example:** A printed receipt preserves the price paid that day even when tomorrow's shelf price changes.

**Implementation Details:** Conditional MongoDB transition; fixture amounts use integer minor units and line-item snapshots.

```javascript
// mongosh
const demo = db.getSiblingDB("study_notes_demo");
demo.invoices.insertOne({
  _id: "invoice-demo-001",
  tenantId: "tenant-a",
  version: NumberInt(1),
  status: "draft",
  currency: "USD",
  lines: [{ sku: "sku-a", description: "Keyboard", quantity: 1, unitPriceMinor: 4900 }],
  totalMinor: NumberInt(4900)
});
const result = demo.invoices.updateOne(
  { _id: "invoice-demo-001", tenantId: "tenant-a", status: "draft", version: 1 },
  { $set: { status: "issued", issuedAt: new Date() }, $inc: { version: 1 } }
);
if (result.matchedCount !== 1)
  throw new Error("Invoice cannot be issued from its current state/version.");
```

- A real issuing service recomputes totals from validated lines and applies tax/rounding rules; it does not trust a browser-supplied total.
- This single-document update is atomic. It does not atomically charge a card or publish an external message.

---

<a id="suppliers"></a>
### Supplier Management System

**Simplest Definition:** Supplier management stores vendor profiles and tracks changes without losing business identifiers or concurrent edits.

**How to Explain in an Interview:** I distinguish a supplier's stable internal id from editable business fields such as name or contact details. If a business key must be unique within a tenant, I enforce that in the database with an index rather than a race-prone pre-check alone. Updates use a version or ETag when concurrent editing matters. The trade-off is handling constraint and conflict errors explicitly. I also avoid storing every historical interaction inside the profile, because a useful aggregate must remain bounded as the supplier relationship grows.

**Real-World Analogy or Example:** A vendor can change its display name without changing the account number that links existing purchase orders.

**Implementation Details:** MongoDB enforces tenant-local supplier-code uniqueness.

```javascript
// mongosh; index creation fails if existing data already violates uniqueness.
const demo = db.getSiblingDB("study_notes_demo");
demo.suppliers.createIndex(
  { tenantId: 1, supplierCode: 1 },
  { unique: true, name: "tenant_supplier_code_unique" }
);
demo.suppliers.insertOne({
  _id: "supplier-demo-001",
  tenantId: "tenant-a",
  supplierCode: "SUP-001",
  displayName: "Northwind Parts",
  version: NumberInt(1)
});
demo.suppliers.find(
  { tenantId: "tenant-a", supplierCode: "SUP-001" },
  { displayName: 1, version: 1 }
).limit(1);
```

- Validate required key fields; do not rely on missing/null behavior of a unique index.
- For a sharded Mongo collection, unique-index constraints must also satisfy the shard-key rules.
- Cosmos DB unique keys have their own logical-partition scope and creation-time configuration; this Mongo command is not portable.

---

<a id="advanced"></a>
## Advanced

**Simplest Definition:** Advanced projects handle multiple users, partitions, or services while preserving correctness when requests race, fail, or are repeated.

**How to Explain in an Interview:** Advanced work starts where a successful single request is no longer enough. I ask what happens when two writers race, a region is unavailable, or a worker crashes after performing a side effect but before checkpointing. I choose explicit consistency and recovery boundaries, make event handling replay-safe, and observe backlog and latency as well as errors. The trade-off is operational complexity and sometimes delayed views. I do not claim exactly-once behavior from a retry policy, a change feed, or an ETag alone.

**Real-World Analogy or Example:** A delivery service needs a parcel identifier and delivery record so retrying a route does not mean handing over the same parcel twice.

**Implementation Details:** A Cosmos batch can atomically claim an event and write its result **in one container and one full logical partition**.

```csharp
using Microsoft.Azure.Cosmos;
using System.Net;

static async Task<bool> ApplyInvoiceEventAsync(
    Container state, string tenantId, string eventId,
    string invoiceId, long totalMinor, CancellationToken ct)
{
    var receipt = new { id = $"receipt:{eventId}", tenantId, kind = "receipt" };
    var result = new
    {
        id = $"result:{eventId}", tenantId, kind = "invoice-result",
        invoiceId, totalMinor
    };
    using TransactionalBatchResponse response = await state
        .CreateTransactionalBatch(new PartitionKey(tenantId))
        .CreateItem(receipt)
        .CreateItem(result)
        .ExecuteAsync(ct);

    if (response.IsSuccessStatusCode) return true;
    if (response[0].StatusCode == HttpStatusCode.Conflict)
        return false; // Explicit duplicate outcome; caller records it as such.
    throw new InvalidOperationException(
        $"Invoice event batch failed: {response.StatusCode}; {response.ActivityId}");
}
```

- Prevalidate event IDs, amounts, tenant authorization, and schema at the boundary. The `state` container is partitioned by `/tenantId`.
- A receipt uses a stable, uniquely scoped source event ID. Keep it at least as long as replay remains possible.
- `false` specifically means the receipt already exists under this reserved ID scheme; it is not a catch-all failure result.
- This does **not** make an external payment or email part of the transaction.

---

<a id="tenant-portal"></a>
### Multi-Tenant Supplier Portal

**Simplest Definition:** A multi-tenant portal serves multiple organizations while ensuring each caller can access only their authorized organization's data.

**How to Explain in an Interview:** I derive tenant scope from a validated identity and enforce it on every server-side read and write. A partition key can make tenant-local access efficient, but partitioning is not authorization. I test cross-tenant access attempts, indirect references, exports, and background processing paths. One tenant per logical partition is simple for a bounded workload, but large or noisy tenants may require hierarchical or synthetic keys. That changes routing and transaction design, so I choose the model from expected growth rather than treating tenantId as universally sufficient.

**Real-World Analogy or Example:** Separate apartment mailboxes help sorting, but only a verified key should grant access to a mailbox.

**Implementation Details:** A storage helper derives the key from a trusted principal, not the submitted document.

```csharp
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json.Linq;
using System.Security.Claims;

static async Task<JObject> ReadSupplierForCallerAsync(
    Container suppliers, ClaimsPrincipal caller,
    string supplierId, CancellationToken ct)
{
    if (caller.Identity?.IsAuthenticated != true)
        throw new UnauthorizedAccessException("Authentication is required.");
    string? tenantId = caller.FindFirstValue("tenant_id");
    if (string.IsNullOrWhiteSpace(tenantId))
        throw new UnauthorizedAccessException("A validated tenant scope is required.");

    ItemResponse<JObject> response = await suppliers.ReadItemAsync<JObject>(
        supplierId, new PartitionKey(tenantId), cancellationToken: ct);
    return response.Resource;
}
```

- Existing container `/tenantId`; fixture supplier uses `id`, `tenantId`, and `displayName`.
- The host validates issuer, signature, audience, and tenant membership before constructing this principal. An arbitrary claim in an unvalidated token is not trusted.
- If identities can act for multiple tenants, authorize the requested tenant against membership; one fixed claim is only the simplified contract shown here.

---

<a id="invoice-events"></a>
### Event-Driven Invoice Processing

**Simplest Definition:** Event-driven processing records invoice work durably and lets workers perform follow-up steps asynchronously.

**How to Explain in an Interview:** I use an outbox to avoid the gap between changing an invoice and publishing its event. When both documents share a Cosmos container and logical partition, a transactional batch can write the invoice and outbox entry together. A worker later publishes the entry, and consumers deduplicate using a stable event id. The trade-off is eventual delivery and the need to monitor backlog, retries, and poison events. The database transaction does not include the message broker, so duplicate publication remains possible and must be designed for.

**Real-World Analogy or Example:** A dispatcher records both an accepted order and its delivery ticket in one ledger transaction. A courier may collect the ticket twice, so the destination still checks its number.

**Implementation Details:** One-time creation slice for an existing `/tenantId` container; the supplied event ID must be stable across retries of the same request.

```csharp
using Microsoft.Azure.Cosmos;

static async Task CreateInvoiceAndOutboxAsync(
    Container documents, string tenantId, string invoiceId,
    string eventId, long totalMinor, CancellationToken ct)
{
    var invoice = new
    {
        id = $"invoice:{invoiceId}", tenantId, kind = "invoice",
        status = "issued", totalMinor
    };
    var outbox = new
    {
        id = $"outbox:{eventId}", tenantId, kind = "outbox",
        eventId, invoiceId, eventType = "InvoiceIssued", totalMinor
    };
    using var response = await documents
        .CreateTransactionalBatch(new PartitionKey(tenantId))
        .CreateItem(invoice)
        .CreateItem(outbox)
        .ExecuteAsync(ct);
    if (!response.IsSuccessStatusCode)
        throw new InvalidOperationException(
            $"Invoice/outbox creation failed: {response.StatusCode}; {response.ActivityId}");
}
```

- Retrying a completed creation produces conflict; a production idempotency contract must verify the original request/result, not call every conflict success.
- A worker must filter `kind == "outbox"` and publish with `eventId`. Consumers need a durable deduplication strategy.
- Do not expire unprocessed outbox entries before the maximum outage/recovery window.

```mermaid
flowchart LR
  A[Authorized request] --> B[Same-partition batch]
  B --> C[Invoice]
  B --> D[Outbox item]
  D --> E[Change feed worker]
  E --> F[Broker: delivery may repeat]
  F --> G[Idempotent consumer]
```

---

<a id="feed-functions"></a>
### Cosmos DB Change Feed + Azure Functions

**Simplest Definition:** A Cosmos DB-triggered Azure Function runs when new or changed items appear in a container's change feed.

**How to Explain in an Interview:** A change-feed trigger lets me maintain a derived view without polling the whole source container. It uses leases to coordinate progress across worker instances and can deliver a batch again after failures, so my handler must be replay-safe. I use stable target ids and deterministic replacement for a simple projection. The latest-version feed does not provide every intermediate update or ordinary delete events, and ordering is not global across partitions. I document those limitations before using the view for business-critical decisions.

**Real-World Analogy or Example:** A branch office receives updated catalog cards and replaces matching cards by ID; receiving the same card again should not increment stock or charge a customer.

**Implementation Details:** Isolated-worker Functions project with `Microsoft.Azure.Functions.Worker`, its SDK, and `Microsoft.Azure.Functions.Worker.Extensions.CosmosDB` 4.x. The host injects a singleton `CosmosClient`; source `suppliers` and target `supplier-summary` use `/tenantId`.

```csharp
using Microsoft.Azure.Cosmos;
using Microsoft.Azure.Functions.Worker;
using Newtonsoft.Json.Linq;

public sealed class SupplierProjection
{
    private readonly Container target;

    public SupplierProjection(CosmosClient client) =>
        target = client.GetContainer("study", "supplier-summary");

    [Function(nameof(SupplierProjection))]
    public async Task Run(
        [CosmosDBTrigger(
            databaseName: "study",
            containerName: "suppliers",
            Connection = "CosmosConnection",
            LeaseContainerName = "leases",
            CreateLeaseContainerIfNotExists = false)]
        IReadOnlyList<JObject> changes,
        CancellationToken ct)
    {
        foreach (JObject item in changes)
        {
            string id = (string?)item["id"]
                ?? throw new InvalidOperationException("Supplier id is missing.");
            string tenantId = (string?)item["tenantId"]
                ?? throw new InvalidOperationException("Supplier tenantId is missing.");
            string name = (string?)item["displayName"]
                ?? throw new InvalidOperationException("Supplier displayName is missing.");
            var summary = new { id, tenantId, name };
            await target.UpsertItemAsync(
                summary, new PartitionKey(tenantId), cancellationToken: ct);
        }
    }
}
```

- Configure the extension's supported serializer for `JObject` as needed in the chosen worker/extension versions; verify the binding with an integration test. The injected SDK uses its Newtonsoft-compatible default serializer.
- Pre-create a lease container, commonly partitioned by `/id`. Identity-based trigger configuration uses a `CosmosConnection__accountEndpoint` setting plus appropriate source/lease data-plane permissions. The injected client separately needs target-write permission.
- Deterministic upserts make **duplicate application of the same projection** harmless. Arbitrary out-of-order historical replay can still overwrite a newer projection; version checks or a rebuild procedure are needed for that scenario.
- Latest-version feed semantics are not an immutable event log. Model soft deletes or choose a supported alternative feed mode if deletion history is required.
- Configure and test trigger failure/retry behavior, alerts, and recovery. Do not assume poison-item handling or a dead-letter queue appears automatically.

---

<a id="mongo-reporting"></a>
### MongoDB Aggregation Reporting

**Simplest Definition:** Aggregation reporting turns many MongoDB documents into summaries such as invoice counts and revenue by month.

**How to Explain in an Interview:** I use an aggregation pipeline to filter relevant documents early, group them by a business dimension, and return a small summary rather than transferring every source record to the application. An index can reduce the initial scan, but grouping and sorting still have memory and execution costs. I inspect explain output and test realistic cardinality. A report must also define which states and currencies it includes; adding draft, cancelled, and paid amounts together can produce a fast but meaningless revenue number.

**Real-World Analogy or Example:** An accountant first selects issued invoices for one currency and period, then adds the totals, rather than summing every piece of paper in the office.

**Implementation Details:** Fixture schema: `tenantId` string, `status` string, `currency` string, `issuedAt` BSON Date, `totalMinor` integer.

```javascript
// mongosh; read-only report over the chosen development dataset.
const demo = db.getSiblingDB("study_notes_demo");
demo.invoices.createIndex({
  tenantId: 1, status: 1, currency: 1, issuedAt: 1
});
demo.invoices.aggregate([
  {
    $match: {
      tenantId: "tenant-a",
      status: "issued",
      currency: "USD",
      issuedAt: {
        $gte: ISODate("2026-01-01T00:00:00Z"),
        $lt: ISODate("2027-01-01T00:00:00Z")
      }
    }
  },
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m", date: "$issuedAt", timezone: "UTC" } },
      invoiceCount: { $sum: 1 },
      totalMinor: { $sum: "$totalMinor" }
    }
  },
  { $sort: { _id: 1 } }
], { maxTimeMS: 5000 });
```

- This measures **issued invoice value**, not necessarily collected revenue.
- Fix missing or incorrectly typed amounts before relying on `$sum`; numeric aggregation can otherwise omit invalid data.
- For large recurring analytical workloads, consider a maintained summary or analytics store rather than repeatedly scanning operational history.

---

<a id="scale-catalog"></a>
### High-Scale Product Catalog

**Simplest Definition:** A high-scale catalog chooses storage and indexes so common product lookups stay efficient as traffic and data grow.

**How to Explain in an Interview:** I separate known-product lookups from browsing and search because their access paths differ. A Cosmos point read needs the exact id and partition key, while browsing may need query-specific indexes or a separate read model. I avoid concentrating all hot traffic on a low-cardinality category key. A synthetic bucket can distribute work, but category browsing then fans out or needs a derived view. I validate that trade-off with measured RU charges and tail latency rather than claiming that a larger throughput setting fixes every hot key.

**Real-World Analogy or Example:** A warehouse can distribute popular goods across several aisles, but the catalog must know which aisle holds a specific SKU.

**Implementation Details:** This design deliberately routes by a **versioned deterministic SKU bucket**. Container partition path `/catalogBucket`; item `id` is the canonical SKU.

```csharp
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json.Linq;
using System.Security.Cryptography;
using System.Text;

static string CatalogBucket(string sku)
{
    byte[] hash = SHA256.HashData(Encoding.UTF8.GetBytes(sku));
    return $"v1-{hash[0] % 64:D2}";
}

static async Task<JObject> ReadProductAsync(
    Container catalog, string canonicalSku, CancellationToken ct)
{
    if (string.IsNullOrWhiteSpace(canonicalSku))
        throw new ArgumentException("A canonical SKU is required.", nameof(canonicalSku));
    var response = await catalog.ReadItemAsync<JObject>(
        canonicalSku, new PartitionKey(CatalogBucket(canonicalSku)),
        cancellationToken: ct);
    return response.Resource;
}
```

- Writers must calculate `catalogBucket` using the **same** algorithm. Example shape: `{"id":"SKU-001","catalogBucket":"<computed value>","name":"Keyboard"}`.
- Hash buckets are a workload-specific trade-off, not a universal recommendation. Sixty-four values cap logical-key cardinality; capacity, growth, and distribution must be measured.
- A single extremely hot SKU remains hot. Caching or a different read architecture may still be necessary.
- Changing the bucket count or SKU normalization changes routing and requires migration; never use process-randomized `GetHashCode()` for persisted keys.

---

<a id="full-stack"></a>
### Angular + .NET + Cosmos DB + Azure

**Simplest Definition:** This project combines an Angular UI, an authenticated .NET API, and Cosmos DB storage, with Azure hosting and identity configured around those boundaries.

**How to Explain in an Interview:** I keep the architecture simple: Angular talks to an authenticated API, and the API uses its workload identity to access Cosmos DB. Browser identity proves the user, while backend policies determine what that user may do. The database identity is separate and receives narrowly scoped data-plane permissions. I deploy configuration without embedding secrets in frontend assets and test the complete request path. The trade-off is coordinating application and infrastructure configuration, especially token audiences, routing, network access, and monitoring, rather than assuming a successful deployment proves a working system.

**Real-World Analogy or Example:** A visitor badge gets a person to the reception desk; the receptionist uses a separate staff credential to retrieve only the records that visitor is permitted to see.

**Implementation Details:** ASP.NET Core host authentication configuration. Requires `Microsoft.AspNetCore.Authentication.JwtBearer` compatible with the target framework; trusted issuer and API audience are server configuration.

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;

var builder = WebApplication.CreateBuilder(args);
string authority = builder.Configuration["Auth:Authority"]
    ?? throw new InvalidOperationException("Auth:Authority is required.");
string audience = builder.Configuration["Auth:Audience"]
    ?? throw new InvalidOperationException("Auth:Audience is required.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = authority;
        options.Audience = audience;
        options.RequireHttpsMetadata = true;
        options.MapInboundClaims = false;
    });
builder.Services.AddAuthorization(options =>
    options.AddPolicy("SupplierRead", policy =>
        policy.RequireAuthenticatedUser().RequireAssertion(context =>
            context.User.FindAll("scp").Any(claim =>
                claim.Value.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                    .Contains("suppliers.read", StringComparer.Ordinal)))));

var app = builder.Build();
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/api/access-check", () => Results.NoContent())
    .RequireAuthorization("SupplierRead");
app.Run();
```

- This is a delegated-scope example; application roles need their own policy. Validate tenant membership separately before data access.
- Angular uses a supported OAuth/OIDC client and attaches an access token for **this API**, not an ID token. Never expose a database key or confidential-client secret in Angular configuration.
- Combine the authentication setup with the singleton Cosmos registration and authorized routes shown earlier; this snippet alone intentionally does not implement CRUD.
- Verify HTTPS, token rejection, cross-tenant denial, data-plane access, private-network DNS where used, cancellation, and logged failures before declaring the system ready.

```mermaid
flowchart LR
  U[Angular browser UI] -->|API access token| A[.NET API]
  I[Identity provider] -->|Validated issuer and audience| A
  A --> P[User and tenant policies]
  P -->|Workload identity + data-plane RBAC| C[Cosmos DB]
  A --> M[Operational telemetry without document secrets]
```
