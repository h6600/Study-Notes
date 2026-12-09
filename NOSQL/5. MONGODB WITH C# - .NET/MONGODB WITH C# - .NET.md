Notes are prepared by Harshal Dhake

<pre>
<a href="#n5">5. MONGODB WITH C# / .NET</a>
│   │
│   ├── <a href="#n5-1">5.1 MongoDB .NET Driver</a>
│   │   ├── <a href="#n5-1-1">MongoDB.Driver</a>
│   │   ├── <a href="#n5-1-2">MongoClient</a>
│   │   ├── <a href="#n5-1-3">IMongoDatabase</a>
│   │   ├── <a href="#n5-1-4">IMongoCollection&lt;T&gt;</a>
│   │   ├── <a href="#n5-1-5">BSON Serialization</a>
│   │   └── <a href="#n5-1-6">Connection Configuration</a>
│   │
│   ├── <a href="#n5-2">5.2 CRUD with C#</a>
│   │   ├── <a href="#n5-2-1">InsertOneAsync()</a>
│   │   ├── <a href="#n5-2-2">InsertManyAsync()</a>
│   │   ├── <a href="#n5-2-3">Find()</a>
│   │   ├── <a href="#n5-2-4">FindAsync()</a>
│   │   ├── <a href="#n5-2-5">UpdateOneAsync()</a>
│   │   ├── <a href="#n5-2-6">ReplaceOneAsync()</a>
│   │   └── <a href="#n5-2-7">DeleteOneAsync()</a>
│   │
│   ├── <a href="#n5-3">5.3 Advanced .NET Integration</a>
│   │   ├── <a href="#n5-3-1">FilterDefinition</a>
│   │   ├── <a href="#n5-3-2">Builders&lt;T&gt;</a>
│   │   ├── <a href="#n5-3-3">Aggregation Pipelines</a>
│   │   ├── <a href="#n5-3-4">LINQ Provider</a>
│   │   ├── <a href="#n5-3-5">Async Operations</a>
│   │   ├── <a href="#n5-3-6">Dependency Injection</a>
│   │   └── <a href="#n5-3-7">Repository Pattern</a>
│   │
│   └── <a href="#n5-4">5.4 ASP.NET Core Web API</a>
│       ├── <a href="#n5-4-1">MongoDB Configuration</a>
│       ├── <a href="#n5-4-2">Models</a>
│       ├── <a href="#n5-4-3">Services</a>
│       ├── <a href="#n5-4-4">Controllers</a>
│       ├── <a href="#n5-4-5">CRUD APIs</a>
│       ├── <a href="#n5-4-6">Validation</a>
│       ├── <a href="#n5-4-7">Error Handling</a>
│       └── <a href="#n5-4-8">Unit Testing</a>
│
</pre>

<a id="n5"></a>
# 5. MONGODB WITH C# / .NET

**Simplest Definition:** The MongoDB .NET driver maps C# operations and objects to MongoDB commands and BSON.

**How to Explain in an Interview:** I integrate MongoDB through a reused client, typed collection handles, explicit BSON mappings, and asynchronous operations that receive cancellation. I keep database concerns separate from HTTP contracts and design filters to include tenant and concurrency boundaries. Single-document updates are atomic, but several driver calls do not become a transaction just because they run in one method. I also verify query translation and bound result sizes, because clean C# syntax does not automatically produce an efficient database request.

**Real-World Analogy or Example:** A .NET order service translates business requests into bounded, tenant-scoped MongoDB operations.

**Implementation Details:** Documentation only; no packages, commands, or examples were executed. Baseline: .NET 8/C# 12, MongoDB.Driver 3.x, MongoDB Server 7.0+. Console snippets below are alternatives using this shared fixture and imports, not one concatenated program. Start a fresh request deadline for each exercise. Supply `MONGO_URI` securely for a local/test deployment; never embed credentials. Only the explicitly named sandbox is used.

```csharp
using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Driver;
using MongoDB.Driver.Linq;
using System.Linq.Expressions;

var uri = Environment.GetEnvironmentVariable("MONGO_URI")
    ?? throw new InvalidOperationException("Set MONGO_URI for the test deployment");
var settings = MongoClientSettings.FromConnectionString(uri);
settings.ServerSelectionTimeout = TimeSpan.FromSeconds(5);
var client = new MongoClient(settings); // One instance per configuration/application.
var database = client.GetDatabase("interview_sandbox");
var orders = database.GetCollection<OrderDoc>("dotnetOrdersDemo");
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
var ct = deadline.Token;
var demoId = ObjectId.Parse("650000000000000000000501");
await orders.UpdateOneAsync(o => o.Id == demoId,
    Builders<OrderDoc>.Update
        .SetOnInsert(o => o.TenantId, "demo")
        .SetOnInsert(o => o.Status, "draft")
        .SetOnInsert(o => o.Total, 40m)
        .SetOnInsert(o => o.CreatedAt, DateTime.UtcNow)
        .SetOnInsert(o => o.Version, 1),
    new UpdateOptions { IsUpsert = true }, ct);

[BsonIgnoreExtraElements]
public sealed class OrderDoc
{
    [BsonId] public ObjectId Id { get; set; } = ObjectId.GenerateNewId();
    [BsonElement("tenantId")] public string TenantId { get; set; } = "";
    [BsonElement("status")] public string Status { get; set; } = "draft";
    [BsonElement("total"), BsonRepresentation(BsonType.Decimal128)]
    public decimal Total { get; set; }
    [BsonElement("createdAt"), BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [BsonElement("version")] public int Version { get; set; } = 1;
}
```

Implicit BCL usings include System, collections, LINQ, threading, and tasks. Type declarations belong in their own files in a real project. Re-running fixture setup does not reset modified values. API examples share `OrderDoc` but are a separate ASP.NET Core host, with additional imports and composition described under 5.4.

---

<a id="n5-1"></a>
## 5.1 MongoDB .NET Driver

**Simplest Definition:** The driver supplies clients, collection APIs, BSON serialization, and asynchronous database operations.

**How to Explain in an Interview:** I distinguish the driver's three common handles. MongoClient owns connectivity and pools, IMongoDatabase names a database context, and IMongoCollection provides a typed view of a collection. Getting these handles is cheap and does not prove connectivity or create data by itself. Operations serialize filters and models according to the registered mappings. I use supported async APIs, propagate cancellation, and inspect server results instead of interpreting a completed task as proof that a document matched or changed.

**Real-World Analogy or Example:** The client is a shared transport service; database and collection handles identify destinations.

**Implementation Details:** Uses the root fixture. A ping checks reachability and server response, not every application permission or collection invariant.

```csharp
var ping = await database.RunCommandAsync<BsonDocument>(
    new BsonDocument("ping", 1), cancellationToken: ct);
Console.WriteLine(ping["ok"]);
```

<a id="n5-1-1"></a>
### MongoDB.Driver

**Simplest Definition:** MongoDB.Driver is the official .NET package exposing MongoDB database APIs.

**How to Explain in an Interview:** I use the official driver for topology discovery, connection management, BSON mapping, CRUD, and aggregation rather than building commands over raw sockets. I keep package and server compatibility explicit, especially when upgrading major driver versions. Typed APIs improve refactoring support but do not validate every business invariant or guarantee index use. I read operation result objects and distinguish transport failures, write conflicts, and validation errors. The driver is infrastructure; application policies such as tenant isolation remain my responsibility.

**Real-World Analogy or Example:** A maintained courier protocol carries orders reliably, but it does not decide which customer may access them.

**Implementation Details:** Root fixture and MongoDB.Driver 3.x; this records the actual referenced assembly version without installing anything.

```csharp
Console.WriteLine(typeof(MongoClient).Assembly.GetName().Version);
var count = await orders.CountDocumentsAsync(
    o => o.TenantId == "demo",
    new CountOptions { MaxTime = TimeSpan.FromSeconds(2) }, ct);
Console.WriteLine($"Sandbox orders: {count}");
```

<a id="n5-1-2"></a>
### MongoClient

**Simplest Definition:** MongoClient is a thread-safe, reusable entry point that manages topology and connections.

**How to Explain in an Interview:** I create a MongoClient once per distinct application configuration and reuse it across requests. It manages server discovery, monitoring, and connection pools, so constructing one in every repository call wastes resources. Database and collection handles obtained from it are also safe to reuse. A client is not a transaction boundary; sessions provide that context. Pool sizing should reflect concurrency and server capacity, and client configuration must bound server selection rather than allowing request handling to wait without a useful deadline.

**Real-World Analogy or Example:** One shared dispatch center manages many deliveries instead of rebuilding the center for each package.

**Implementation Details:** Uses the existing root client; no second MongoClient is created by obtaining another handle.

```csharp
IMongoDatabase sameDatabase = client.GetDatabase("interview_sandbox");
IMongoCollection<OrderDoc> sameOrders =
    sameDatabase.GetCollection<OrderDoc>("dotnetOrdersDemo");
var first = await sameOrders.Find(o => o.TenantId == "demo")
    .SortBy(o => o.Id).Limit(1).FirstOrDefaultAsync(ct);
Console.WriteLine(first?.Id.ToString() ?? "No order");
```

<a id="n5-1-3"></a>
### IMongoDatabase

**Simplest Definition:** IMongoDatabase is a handle for database-scoped collections and commands.

**How to Explain in an Interview:** A database handle provides collection access and database-level operations while sharing its client's connectivity. Calling GetDatabase does not eagerly create a physical database or verify that the account can use it. I choose database names from trusted configuration rather than accepting arbitrary request values. I also avoid creating a separate client for every tenant database. Database-level concerns can be overridden deliberately, but changing a handle's options is not equivalent to changing server-wide defaults.

**Real-World Analogy or Example:** Selecting a filing room identifies a namespace; it does not create all its cabinets or grant access.

**Implementation Details:** Root fixture; bounded metadata query checks whether the expected sandbox collection exists.

```csharp
using var names = await database.ListCollectionNamesAsync(
    new ListCollectionNamesOptions {
        Filter = new BsonDocument("name", "dotnetOrdersDemo")
    }, ct);
while (await names.MoveNextAsync(ct))
    foreach (var name in names.Current) Console.WriteLine(name);
```

<a id="n5-1-4"></a>
### IMongoCollection&lt;T&gt;

**Simplest Definition:** IMongoCollection&lt;T&gt; is a typed collection handle using a chosen document serializer.

**How to Explain in an Interview:** The generic document type determines how the driver serializes filters, writes, and results; it does not impose a server-side schema by itself. Two typed handles can refer to the same collection, so mappings need deliberate ownership. I use expression-based filters and projections for refactoring safety and enforce stable server invariants with validation where appropriate. Returning every document into a list is still unbounded work, even though the collection API is strongly typed and asynchronous.

**Real-World Analogy or Example:** A typed form describes how an application reads each order, not what every historical record must contain.

**Implementation Details:** Root fixture; a projection avoids transferring unnecessary fields.

```csharp
IMongoCollection<OrderDoc> typed = orders;
var summaries = await typed.Find(o => o.TenantId == "demo")
    .SortByDescending(o => o.Id).Limit(20)
    .Project(o => new { o.Id, o.Total, o.Status })
    .ToListAsync(ct);
```

<a id="n5-1-5"></a>
### BSON Serialization

**Simplest Definition:** BSON serialization maps .NET members and types to stored MongoDB values.

**How to Explain in an Interview:** I make identifier, money, date, and field-name mappings explicit because subtle mismatches can make otherwise valid queries return nothing. An ObjectId stored in BSON is not a string, even when both display the same hexadecimal characters. Decimal values should preserve the intended Decimal128 representation, and dates should use a clear UTC policy. Ignoring extra fields can aid compatibility, but a full replacement may then discard those fields. Global conventions must be registered before dependent serializers are first used.

**Real-World Analogy or Example:** A shipping label and its printed text may look equivalent, but the scanner expects the correct encoded type.

**Implementation Details:** Root `OrderDoc` uses BSON ObjectId and Decimal128. Demonstrate mapping without any database write.

```csharp
var serialized = new OrderDoc { TenantId = "demo", Total = 12.50m }
    .ToBsonDocument();
Console.WriteLine(serialized["_id"].BsonType); // ObjectId
Console.WriteLine(serialized["total"].BsonType); // Decimal128
var roundTrip = BsonSerializer.Deserialize<OrderDoc>(serialized);
Console.WriteLine(roundTrip.Total);
```

<a id="n5-1-6"></a>
### Connection Configuration

**Simplest Definition:** Connection configuration defines topology discovery, transport, credentials, and client resource limits.

**How to Explain in an Interview:** I load the URI from a protected configuration source and avoid logging credentials or disabling TLS validation. For replica sets, topology discovery should know the set and reachable members rather than assuming one primary stays permanent. Server-selection timeout, pool limits, and request cancellation address different waiting conditions. Retryable writes can help supported individual operations, but they do not justify blindly repeating a whole business workflow. I tune settings against deployment behavior and keep production and sandbox namespaces clearly separated.

**Real-World Analogy or Example:** Delivery instructions identify trusted destinations and waiting limits, not just a street address.

**Implementation Details:** Alternative startup settings fragment using root imports and `uri`; use it instead of the root settings block, not to create per-request clients.

```csharp
var configured = MongoClientSettings.FromConnectionString(uri);
configured.ApplicationName = "InterviewSandbox";
configured.ServerSelectionTimeout = TimeSpan.FromSeconds(5);
configured.ConnectTimeout = TimeSpan.FromSeconds(3);
configured.MaxConnectionPoolSize = 100;
configured.RetryWrites = true; // Supported topology/operation required.
// Construct and retain one MongoClient(configured) during application startup.
```

---

<a id="n5-2"></a>
## 5.2 CRUD with C#

**Simplest Definition:** CRUD APIs create, read, modify, and remove documents through typed asynchronous calls.

**How to Explain in an Interview:** I make each CRUD operation explicit about identity, tenant scope, cancellation, and its result. Inserts need duplicate-handling policy, reads need bounded output, updates need deliberate partial-versus-replacement semantics, and deletes need a narrowly scoped filter. Matched count and modified count answer different questions. One document's write is atomic, but a sequence of CRUD calls is not a transaction. Where a workflow spans documents, I evaluate a session-based transaction on a supported topology rather than assuming async sequencing provides atomicity.

**Real-World Analogy or Example:** A draft-order editor creates one document, changes approved fields, and removes only explicitly identified drafts.

**Implementation Details:** Root fixture; query-then-update is avoided by placing the expected state in the update filter.

```csharp
var changed = await orders.UpdateOneAsync(
    o => o.Id == demoId && o.TenantId == "demo" && o.Status == "draft",
    Builders<OrderDoc>.Update.Set(o => o.Total, 42m),
    cancellationToken: ct);
Console.WriteLine($"Matched {changed.MatchedCount}, modified {changed.ModifiedCount}");
```

<a id="n5-2-1"></a>
### InsertOneAsync()

**Simplest Definition:** InsertOneAsync inserts one document and reports failures through exceptions.

**How to Explain in an Interview:** I assign or accept a stable identifier before an insert so the business operation can have a meaningful identity. A successful insert does not return a newly queried document; the model already contains its generated identifier. Duplicate-key errors should be translated according to the contract, not treated as generic success. Network failures can leave the outcome uncertain, so retries need an idempotency strategy. I validate required fields and pass cancellation rather than blocking on the task or swallowing write exceptions.

**Real-World Analogy or Example:** Creating a draft assigns its receipt identifier before sending it to storage.

**Implementation Details:** Root fixture. This opt-in sandbox insert creates a new draft each time; it is not an idempotent public endpoint.

```csharp
var draft = new OrderDoc {
    Id = ObjectId.GenerateNewId(), TenantId = "demo",
    Status = "draft", Total = 25m
};
await orders.InsertOneAsync(draft, cancellationToken: ct);
Console.WriteLine(draft.Id.ToString());
```

<a id="n5-2-2"></a>
### InsertManyAsync()

**Simplest Definition:** InsertManyAsync submits multiple documents for insertion in a bounded batch.

**How to Explain in an Interview:** I use bulk insertion to reduce network round trips when documents are independent. Ordered insertion stops processing after a failure, while unordered insertion may continue, so the caller must understand partial success. Neither mode creates all-or-nothing transaction semantics. I keep batches bounded in count and payload, inspect bulk exceptions, and avoid blindly retrying the complete batch with new identifiers. Stable identities and reconciliation are especially important if the connection fails after some documents were already inserted.

**Real-World Analogy or Example:** Import two independent demonstration drafts together, while tracking whether either was already accepted.

**Implementation Details:** Root fixture. Fixed small batch; intentionally generates new sandbox records if repeated.

```csharp
var batch = new[] {
    new OrderDoc { TenantId = "demo", Total = 10m },
    new OrderDoc { TenantId = "demo", Total = 20m }
};
await orders.InsertManyAsync(batch,
    new InsertManyOptions { IsOrdered = false }, ct);
Console.WriteLine(string.Join(", ", batch.Select(o => o.Id.ToString())));
```

<a id="n5-2-3"></a>
### Find()

**Simplest Definition:** Find builds a fluent query whose terminal operation executes it.

**How to Explain in an Interview:** Find lets me compose a filter, sort, projection, and limit before choosing how to consume results. Building the fluent object does not itself fetch documents. I use a terminal async method with cancellation, and I cap results before converting to a list. For pagination, the ordering must be deterministic and supported by an appropriate index. A projection reduces transferred fields, while the actual plan determines whether the server can avoid fetching complete stored documents.

**Real-World Analogy or Example:** Prepare an order-history request, then execute it only after its shape and page boundary are defined.

**Implementation Details:** Root fixture; ObjectId keyset provides deterministic ordering, not a guaranteed exact business creation timestamp.

```csharp
var next = await orders.Find(o => o.TenantId == "demo" && o.Id > demoId)
    .SortBy(o => o.Id).Limit(20)
    .Project(o => new { o.Id, o.Total })
    .ToListAsync(ct);
```

<a id="n5-2-4"></a>
### FindAsync()

**Simplest Definition:** FindAsync executes a find operation and returns an asynchronous cursor.

**How to Explain in an Interview:** I use FindAsync when I want explicit batch consumption rather than immediately materializing a list. The cursor holds resources, so I dispose it and pass cancellation to both the initial request and later batch retrieval. BatchSize controls transfer batches, not the total number of returned documents; Limit supplies the total boundary here. Streaming reduces application memory when processing results incrementally, but the query can still be expensive on the server if its predicate or ordering is inefficient.

**Real-World Analogy or Example:** Process a bounded shipment of orders in small trays rather than placing all records on one desk.

**Implementation Details:** Root fixture; maximum twenty documents with batches of five.

```csharp
using var cursor = await orders.FindAsync(
    o => o.TenantId == "demo",
    new FindOptions<OrderDoc> {
        Limit = 20, BatchSize = 5,
        Sort = Builders<OrderDoc>.Sort.Ascending(o => o.Id)
    }, ct);
while (await cursor.MoveNextAsync(ct))
    foreach (var order in cursor.Current)
        Console.WriteLine($"{order.Id}: {order.Total}");
```

<a id="n5-2-5"></a>
### UpdateOneAsync()

**Simplest Definition:** UpdateOneAsync applies update operators to at most one matching document.

**How to Explain in an Interview:** I use partial updates when only approved fields should change. For optimistic concurrency, the filter includes the expected version and the update increments it atomically, so two editors cannot both overwrite the same version successfully. I inspect matched count to detect a stale version or missing document; modified count can be zero even when a document matched. Upsert is deliberate, not a default fix for missing records, because it changes the operation from editing into possible creation.

**Real-World Analogy or Example:** An editor can change a draft only if no one has saved a newer version.

**Implementation Details:** Root fixture; version one is an example caller-supplied precondition, not a value repeatedly read before writing.

```csharp
var expectedVersion = 1;
var result = await orders.UpdateOneAsync(
    o => o.Id == demoId && o.TenantId == "demo" && o.Version == expectedVersion,
    Builders<OrderDoc>.Update.Set(o => o.Total, 44m).Inc(o => o.Version, 1),
    cancellationToken: ct);
Console.WriteLine(result.MatchedCount == 1 ? "Updated" : "Missing or stale");
```

<a id="n5-2-6"></a>
### ReplaceOneAsync()

**Simplest Definition:** ReplaceOneAsync substitutes a complete document while preserving its identifier.

**How to Explain in an Interview:** Replacement is appropriate only when the caller intentionally owns the full stored document shape. Unlike a partial update, omitted fields disappear, which is risky when older application models ignore newer fields. The replacement must keep the same identifier, and I protect concurrent edits with an expected-version predicate. I leave upsert disabled unless creation is explicitly part of the contract. For ordinary form edits, targeted update operators are often safer because they preserve unrelated data and make permitted changes clearer.

**Real-World Analogy or Example:** Replacing an entire application form is different from correcting one address line.

**Implementation Details:** Sandbox alternative only. The read supplies a version for compare-and-swap; concurrent changes cause no match. Unknown fields ignored by `OrderDoc` would be lost.

```csharp
var current = await orders.Find(o => o.Id == demoId && o.TenantId == "demo")
    .FirstOrDefaultAsync(ct);
if (current is not null)
{
    var version = current.Version;
    current.Total = 45m;
    current.Version++;
    var replaced = await orders.ReplaceOneAsync(
        o => o.Id == demoId && o.TenantId == "demo" && o.Version == version,
        current, new ReplaceOptions { IsUpsert = false }, ct);
    Console.WriteLine(replaced.MatchedCount);
}
```

<a id="n5-2-7"></a>
### DeleteOneAsync()

**Simplest Definition:** DeleteOneAsync removes at most one document matching a filter.

**How to Explain in an Interview:** I make deletion filters explicit about document identity, tenant, and any required business state. An empty filter is not a safe default, even though DeleteOne removes only one record. I inspect deleted count and decide whether repeated deletion should return not found or an idempotent response. For regulated or recoverable workflows, a state transition may be more appropriate than physical deletion. Cancellation or an interrupted connection does not prove the delete failed, so uncertain outcomes still need careful handling.

**Real-World Analogy or Example:** A customer may remove a specific draft, but cannot delete an arbitrary paid order.

**Implementation Details:** Opt-in sandbox mutation; use an explicitly supplied draft identifier. No collection-wide deletion is shown.

```csharp
var suppliedId = "650000000000000000000599"; // Deliberate demonstration target.
if (!ObjectId.TryParse(suppliedId, out var deleteId))
    throw new ArgumentException("Invalid ObjectId", nameof(suppliedId));
var deleted = await orders.DeleteOneAsync(
    o => o.Id == deleteId && o.TenantId == "demo" && o.Status == "draft", ct);
Console.WriteLine($"Drafts deleted: {deleted.DeletedCount}");
```

---

<a id="n5-3"></a>
## 5.3 Advanced .NET Integration

**Simplest Definition:** Advanced integration connects typed querying, async execution, dependency lifetimes, and application boundaries.

**How to Explain in an Interview:** I keep the driver visible enough to use MongoDB well while isolating application rules from transport details. Typed builders, LINQ, and aggregation are alternative query tools, each requiring translation awareness and bounded results. Dependency injection should reuse the client and collection handles, not create new pools for each request. When a business unit spans documents, a session must flow through every participating operation. Abstractions are useful when they preserve these semantics rather than hiding them behind generic CRUD methods.

**Real-World Analogy or Example:** An order application exposes a focused draft-edit operation instead of allowing callers to issue arbitrary database commands.

**Implementation Details:** Root fixture; composing typed components still executes as one conditional single-document update.

```csharp
FilterDefinition<OrderDoc> editable =
    Builders<OrderDoc>.Filter.Eq(o => o.TenantId, "demo") &
    Builders<OrderDoc>.Filter.Eq(o => o.Id, demoId) &
    Builders<OrderDoc>.Filter.Eq(o => o.Status, "draft");
var edited = await orders.UpdateOneAsync(editable,
    Builders<OrderDoc>.Update.Set(o => o.Total, 46m),
    cancellationToken: ct);
Console.WriteLine(edited.MatchedCount);
```

<a id="n5-3-1"></a>
### FilterDefinition

**Simplest Definition:** FilterDefinition represents a MongoDB predicate independently of query execution.

**How to Explain in an Interview:** I compose filter definitions from trusted business inputs so optional conditions can be added without losing mandatory tenant restrictions. Strongly typed field expressions follow BSON mappings and are easier to refactor than handwritten field strings. I avoid accepting arbitrary JSON filters from a public API, because that exposes operators and query costs the service did not intend. A correctly composed filter still needs suitable indexes, and ObjectId inputs should be parsed before executing the database call.

**Real-World Analogy or Example:** Every order search starts with a tenant boundary, then optionally adds a status selection.

**Implementation Details:** Root fixture; status is selected from a closed allowlist, not forwarded as arbitrary BSON.

```csharp
string? requestedStatus = "draft";
var filter = Builders<OrderDoc>.Filter.Eq(o => o.TenantId, "demo");
if (requestedStatus is not null)
{
    if (requestedStatus is not ("draft" or "paid"))
        throw new ArgumentException("Unsupported status");
    filter &= Builders<OrderDoc>.Filter.Eq(o => o.Status, requestedStatus);
}
var found = await orders.Find(filter).SortBy(o => o.Id).Limit(20).ToListAsync(ct);
```

<a id="n5-3-2"></a>
### Builders&lt;T&gt;

**Simplest Definition:** Builders&lt;T&gt; creates typed filters, updates, sorts, projections, and index definitions.

**How to Explain in an Interview:** Builders give me explicit MongoDB operations while preserving the document serializer's field mapping. I use them when dynamic composition is clearer than one large expression or when I need update operators rather than replacing a document. They are definitions until passed to a driver operation. The type parameter does not enforce business permissions or server schema rules. I still constrain mutable fields, validate input, and verify that the resulting query and sort have an appropriate index.

**Real-World Analogy or Example:** Typed construction tools assemble a precise order-summary request without handwritten field-name guesses.

**Implementation Details:** Root fixture; projection creates a smaller result, and the explicit limit protects materialization.

```csharp
var builderFilter = Builders<OrderDoc>.Filter.Eq(o => o.TenantId, "demo");
var builderSort = Builders<OrderDoc>.Sort.Descending(o => o.CreatedAt)
    .Descending(o => o.Id);
var builderProjection = Builders<OrderDoc>.Projection
    .Expression(o => new { o.Id, o.Status, o.Total });
var builtPage = await orders.Find(builderFilter).Sort(builderSort)
    .Limit(20).Project(builderProjection).ToListAsync(ct);
```

<a id="n5-3-3"></a>
### Aggregation Pipelines

**Simplest Definition:** Driver aggregation pipelines send staged document transformations to MongoDB.

**How to Explain in an Interview:** I use aggregation for grouped reports and server-side transformations that would otherwise transfer too much data to the application. Typed stages can improve readability, while BSON stages expose the full server syntax but require exact stored field names. I track how each stage changes shape and cardinality, especially unwind, lookup, and group. A final limit bounds returned groups, not necessarily input processing. Cancellation, execution budgets, indexes, and realistic explain analysis are still necessary for expensive reports.

**Real-World Analogy or Example:** Calculate total draft and paid revenue in the database instead of downloading every order.

**Implementation Details:** Root imports and fixture. BSON field names below match the attributes on `OrderDoc`.

```csharp
PipelineDefinition<OrderDoc, BsonDocument> pipeline = new BsonDocument[] {
    new("$match", new BsonDocument("tenantId", "demo")),
    new("$group", new BsonDocument {
        { "_id", "$status" }, { "revenue", new BsonDocument("$sum", "$total") }
    }),
    new("$sort", new BsonDocument("_id", 1)),
    new("$limit", 10)
};
using var report = await orders.AggregateAsync(pipeline,
    new AggregateOptions { MaxTime = TimeSpan.FromSeconds(2) }, ct);
var groups = await report.ToListAsync(ct);
```

<a id="n5-3-4"></a>
### LINQ Provider

**Simplest Definition:** The driver's LINQ provider translates supported C# query expressions into MongoDB operations.

**How to Explain in an Interview:** LINQ makes straightforward queries readable, but I distinguish server-translatable expressions from ordinary in-memory code. Driver versions support a defined subset, so an arbitrary C# helper method cannot be assumed to run in MongoDB. Calling AsEnumerable or materializing early moves later processing into application memory, which can hide an expensive full read. I keep filters and limits before materialization, inspect translation when needed, and use aggregation or builders when their database semantics are clearer.

**Real-World Analogy or Example:** Express a bounded draft-order list in familiar C# without first loading the full collection.

**Implementation Details:** Root `using MongoDB.Driver.Linq` is required. Driver 3.x uses the modern LINQ provider; translation remains version-dependent.

```csharp
var query = orders.AsQueryable()
    .Where(o => o.TenantId == "demo" && o.Status == "draft")
    .OrderBy(o => o.Id)
    .Take(20)
    .Select(o => new { o.Id, o.Total });
Console.WriteLine(query.ToString());
var linqPage = await query.ToListAsync(ct);
```

<a id="n5-3-5"></a>
### Async Operations

**Simplest Definition:** Async driver operations allow waiting for database I/O without blocking a request thread.

**How to Explain in an Interview:** Async improves thread utilization while the application waits on network I/O; it does not make an expensive query intrinsically faster. I await operations directly, propagate request cancellation, and avoid Result, Wait, or wrapping driver calls in Task.Run. I also control concurrency because launching thousands of tasks can exhaust pools and overload the database. Transaction operations on one session must run sequentially. A cancellation exception indicates interrupted waiting, not a guarantee that a write was rolled back.

**Real-World Analogy or Example:** A clerk can serve another caller while one database response is in transit.

**Implementation Details:** Root fixture. Link an incoming token with an operation deadline; dispose linked sources after the operation.

```csharp
using var operationDeadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
operationDeadline.CancelAfter(TimeSpan.FromSeconds(2));
var asyncPage = await orders.Find(o => o.TenantId == "demo")
    .SortBy(o => o.Id).Limit(20)
    .ToListAsync(operationDeadline.Token);
```

<a id="n5-3-6"></a>
### Dependency Injection

**Simplest Definition:** Dependency injection supplies shared database infrastructure and scoped application services.

**How to Explain in an Interview:** I register MongoClient as a singleton because it owns reusable connection pools and is safe for concurrent callers. Database and collection handles can also be singleton services. Request-specific state, such as a tenant or unit-of-work session, must not be captured in singleton mutable fields. Application services can be scoped while using the shared collection. DI improves composition and testing, but it does not automatically provide transactions, tenant isolation, or correct cancellation; those remain explicit method and workflow responsibilities.

**Real-World Analogy or Example:** Every request receives access to one shared transport fleet but keeps its own delivery instructions.

**Implementation Details:** ASP.NET Core 8 startup fragment, using root model and `Microsoft.Extensions.DependencyInjection`; trusted configuration provides URI.

```csharp
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<IMongoClient>(_ => {
    var connection = builder.Configuration["Mongo:Uri"]
        ?? throw new InvalidOperationException("Mongo:Uri is required");
    var s = MongoClientSettings.FromConnectionString(connection);
    s.ServerSelectionTimeout = TimeSpan.FromSeconds(5);
    return new MongoClient(s);
});
builder.Services.AddSingleton(sp => sp.GetRequiredService<IMongoClient>()
    .GetDatabase("interview_sandbox").GetCollection<OrderDoc>("dotnetOrdersDemo"));
```

<a id="n5-3-7"></a>
### Repository Pattern

**Simplest Definition:** A repository exposes application-focused persistence operations behind a boundary.

**How to Explain in an Interview:** I use a repository when it gives the application a useful business-oriented contract, such as finding editable orders or applying a versioned change. A universal generic repository can become a leaky wrapper that hides projections, sessions, and MongoDB-specific capabilities without improving design. I avoid exposing unrestricted queryables across layers because callers then control database cost. The repository accepts cancellation and explicit tenant context, and transaction participation must be designed rather than silently starting an independent session inside every method.

**Real-World Analogy or Example:** A draft-order desk exposes find and edit tasks rather than handing every caller a database terminal.

**Implementation Details:** Standalone teaching type using root imports/model; method returns a bounded page and never creates a client.

```csharp
public sealed class DraftOrderReader(IMongoCollection<OrderDoc> collection)
{
    public Task<List<OrderDoc>> PageAsync(
        string tenant, ObjectId? after, int size, CancellationToken ct)
    {
        if (size is < 1 or > 100) throw new ArgumentOutOfRangeException(nameof(size));
        var f = Builders<OrderDoc>.Filter;
        var filter = f.Eq(o => o.TenantId, tenant) & f.Eq(o => o.Status, "draft");
        if (after.HasValue) filter &= f.Gt(o => o.Id, after.Value);
        return collection.Find(filter).SortBy(o => o.Id).Limit(size).ToListAsync(ct);
    }
}
```

---

<a id="n5-4"></a>
## 5.4 ASP.NET Core Web API

**Simplest Definition:** An ASP.NET Core API exposes validated HTTP contracts over MongoDB-backed application operations.

**How to Explain in an Interview:** I separate HTTP models, application operations, and stored documents so a public request cannot choose protected fields such as tenant or identifier. Controllers validate route and body inputs, pass cancellation, and translate outcomes into meaningful status codes. Services enforce tenant scope and concurrency conditions in database predicates. The host reuses MongoClient through DI and handles known infrastructure failures centrally. Authentication must validate real tokens, and tenant claims must come from that trusted identity rather than a caller-controlled query parameter.

**Real-World Analogy or Example:** A draft-order API accepts an amount but obtains ownership from the authenticated user's tenant.

**Implementation Details:** Separate ASP.NET Core 8 project with MongoDB.Driver 3.x and Microsoft.AspNetCore.Authentication.JwtBearer 8.x. The following subsections supply `AddSandboxMongo`, DTOs, store, partial controller, and exception handler. Reuse root `OrderDoc` and MongoDB imports; API files additionally use MVC, authorization, claims, validation, configuration, and DI namespaces as shown. A real external token issuer and trusted tenant claims are prerequisites. This is teaching-sized, not a full commerce API.

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o => {
        o.Authority = builder.Configuration["Jwt:Authority"]
            ?? throw new InvalidOperationException("Jwt:Authority is required");
        o.Audience = builder.Configuration["Jwt:Audience"]
            ?? throw new InvalidOperationException("Jwt:Audience is required");
        o.RequireHttpsMetadata = true;
    });
builder.Services.AddAuthorization(o => o.AddPolicy("Tenant",
    p => p.RequireAuthenticatedUser().RequireClaim("tenant_id")));
builder.Services.AddSandboxMongo(builder.Configuration);
builder.Services.AddScoped<IOrderStore, OrderStore>();
builder.Services.AddExceptionHandler<MongoApiExceptionHandler>();
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
```

Use HTTPS hosting configuration and issuer/audience validation appropriate to the deployment. Supply configuration through environment variables or a secret provider, not source-controlled credentials. Tests below do not verify token issuance, TLS, or database connectivity.

<a id="n5-4-1"></a>
### MongoDB Configuration

**Simplest Definition:** API configuration supplies validated database settings at startup.

**How to Explain in an Interview:** I fail startup for missing database configuration instead of letting the first customer request discover it. The URI belongs in a protected provider, while database and collection choices come from trusted application configuration. The client remains singleton, and its server-selection behavior is bounded. Validation should cover allowed settings without printing the secret value in an exception or log. Configuration validation does not establish server connectivity, so readiness checks and deployment verification are separate responsibilities.

**Real-World Analogy or Example:** The dispatch desk checks that destination instructions exist before opening for business.

**Implementation Details:** API composition helper used by 5.4; sandbox database is intentionally fixed. Environment variable `Mongo__Uri` maps to `Mongo:Uri`.

```csharp
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MongoDB.Driver;

public static class MongoRegistration
{
    public static IServiceCollection AddSandboxMongo(
        this IServiceCollection services, IConfiguration config)
    {
        var uri = config["Mongo:Uri"];
        if (string.IsNullOrWhiteSpace(uri))
            throw new InvalidOperationException("Mongo:Uri is required");
        var settings = MongoClientSettings.FromConnectionString(uri);
        settings.ServerSelectionTimeout = TimeSpan.FromSeconds(3);
        settings.ApplicationName = "SandboxOrdersApi";
        services.AddSingleton<IMongoClient>(new MongoClient(settings));
        services.AddSingleton(sp => sp.GetRequiredService<IMongoClient>()
            .GetDatabase("interview_sandbox")
            .GetCollection<OrderDoc>("dotnetOrdersDemo"));
        return services;
    }
}
```

<a id="n5-4-2"></a>
### Models

**Simplest Definition:** Request, response, and persistence models express different trust and representation boundaries.

**How to Explain in an Interview:** I do not bind public requests directly onto stored documents because that can allow overposting identifiers, tenant ownership, or workflow status. Request DTOs contain only writable fields, while response DTOs expose a deliberate public representation. ObjectId remains a BSON identifier internally and becomes a validated hexadecimal string at the HTTP boundary. Monetary decimal values and version tokens keep their intended meaning. Separating these models also lets storage evolve without forcing every internal field into the external API contract.

**Real-World Analogy or Example:** A customer form contains an amount, while the office adds ownership, receipt number, and internal version.

**Implementation Details:** API DTOs use root `OrderDoc` for persistence. Amount bounds are teaching business rules; they do not encode currency or taxation.

```csharp
using System.ComponentModel.DataAnnotations;

public sealed class CreateOrderRequest
{
    [Range(typeof(decimal), "0.01", "1000000")]
    public decimal Total { get; init; }
}
public sealed class UpdateOrderRequest
{
    [Range(typeof(decimal), "0.01", "1000000")]
    public decimal Total { get; init; }
    [Range(1, int.MaxValue)]
    public int ExpectedVersion { get; init; }
}
public sealed record OrderResponse(string Id, decimal Total, string Status, int Version)
{
    public static OrderResponse From(OrderDoc doc) =>
        new(doc.Id.ToString(), doc.Total, doc.Status, doc.Version);
}
```

<a id="n5-4-3"></a>
### Services

**Simplest Definition:** Services implement application persistence operations independently of HTTP routing.

**How to Explain in an Interview:** I keep database predicates close to application invariants. Every order operation includes the trusted tenant, and a draft update also checks state and expected version in the same atomic write. The service returns a meaningful outcome rather than pretending no match is success. It receives the shared collection and cancellation token instead of constructing clients. If an operation later spans documents, its session and transaction requirements must become explicit; grouping calls inside the service alone does not provide atomicity.

**Real-World Analogy or Example:** A draft-edit service acts like a clerk who verifies ownership and revision before accepting a change.

**Implementation Details:** API shared contract and implementation. No-match conflates missing, non-draft, and stale records deliberately; the controller reports a generic conflict without leaking another tenant's data.

```csharp
using MongoDB.Bson;
using MongoDB.Driver;

public interface IOrderStore
{
    Task<OrderDoc?> GetAsync(ObjectId id, string tenant, CancellationToken ct);
    Task CreateAsync(OrderDoc doc, CancellationToken ct);
    Task<bool> UpdateDraftAsync(ObjectId id, string tenant, int version,
        decimal total, CancellationToken ct);
    Task<bool> DeleteDraftAsync(ObjectId id, string tenant, CancellationToken ct);
}

public sealed class OrderStore(IMongoCollection<OrderDoc> collection) : IOrderStore
{
    public async Task<OrderDoc?> GetAsync(ObjectId id, string tenant, CancellationToken ct) =>
        await collection.Find(o => o.Id == id && o.TenantId == tenant)
            .FirstOrDefaultAsync(ct);

    public Task CreateAsync(OrderDoc doc, CancellationToken ct) =>
        collection.InsertOneAsync(doc, cancellationToken: ct);

    public async Task<bool> UpdateDraftAsync(ObjectId id, string tenant, int version,
        decimal total, CancellationToken ct)
    {
        if (total is <= 0 or > 1000000) throw new ArgumentOutOfRangeException(nameof(total));
        var result = await collection.UpdateOneAsync(
            o => o.Id == id && o.TenantId == tenant &&
                 o.Status == "draft" && o.Version == version,
            Builders<OrderDoc>.Update.Set(o => o.Total, total).Inc(o => o.Version, 1),
            cancellationToken: ct);
        return result.MatchedCount == 1;
    }

    public async Task<bool> DeleteDraftAsync(ObjectId id, string tenant, CancellationToken ct)
    {
        var result = await collection.DeleteOneAsync(
            o => o.Id == id && o.TenantId == tenant && o.Status == "draft", ct);
        return result.DeletedCount == 1;
    }
}
```

Create-time validation is performed by the API DTO; a service exposed to additional callers should apply the same invariant or a shared domain validator. No operation accepts arbitrary collection names or raw filters.

<a id="n5-4-4"></a>
### Controllers

**Simplest Definition:** Controllers translate validated HTTP requests into service calls and HTTP responses.

**How to Explain in an Interview:** I keep a controller focused on HTTP concerns: parse identifiers, obtain trusted identity context, forward cancellation, and map service outcomes. It should not create a MongoClient or accept a tenant directly from an untrusted body. A malformed identifier is a bad request, while a valid identifier with no visible order is not found. Authorization runs before the action, but tenant filtering still belongs in the persistence predicate. Returning explicit DTOs avoids accidental exposure of internal storage fields.

**Real-World Analogy or Example:** A reception desk checks the request format and identity before asking the records clerk for one order.

**Implementation Details:** API controller part one; uses DTOs and store above. The policy requires a validated `tenant_id` claim. No ObjectId parser exception reaches the client.

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;

[ApiController]
[Route("api/orders")]
[Authorize(Policy = "Tenant")]
public sealed partial class OrdersController : ControllerBase
{
    private readonly IOrderStore _store;
    public OrdersController(IOrderStore store) => _store = store;
    private string Tenant => User.FindFirst("tenant_id")?.Value
        ?? throw new InvalidOperationException("Tenant policy was not applied");

    [HttpGet("{id}")]
    public async Task<IActionResult> Get(string id, CancellationToken ct)
    {
        if (!ObjectId.TryParse(id, out var parsed))
            return BadRequest(new { error = "Invalid order identifier" });
        var doc = await _store.GetAsync(parsed, Tenant, ct);
        return doc is null ? NotFound() : Ok(OrderResponse.From(doc));
    }
}
```

<a id="n5-4-5"></a>
### CRUD APIs

**Simplest Definition:** CRUD endpoints expose creation, retrieval, constrained updates, and explicit deletion over HTTP.

**How to Explain in an Interview:** I give each endpoint precise semantics rather than merely matching an HTTP verb to a driver method. Creation returns a resource location, updates accept a concurrency precondition, and deletion is restricted to the workflow state the business permits. Tenant ownership comes from authenticated context. Retries need a contract: a generated identifier alone does not make repeated POST requests idempotent. I also avoid returning a fabricated updated document when concurrent writers could change it; a no-content response can be more honest.

**Real-World Analogy or Example:** A draft-order API issues a receipt location and rejects edits based on stale versions.

**Implementation Details:** API controller part two; same class, imports, DTOs, and service as above. These mutate only the configured sandbox. Missing/non-draft/stale update returns generic 409. POST idempotency keys and collection-list endpoints are deliberately outside this small example.

```csharp
public sealed partial class OrdersController
{
    [HttpPost]
    public async Task<IActionResult> Create(CreateOrderRequest request, CancellationToken ct)
    {
        var doc = new OrderDoc { TenantId = Tenant, Total = request.Total };
        await _store.CreateAsync(doc, ct);
        return CreatedAtAction(nameof(Get), new { id = doc.Id.ToString() },
            OrderResponse.From(doc));
    }

    [HttpPatch("{id}")]
    public async Task<IActionResult> Update(
        string id, UpdateOrderRequest request, CancellationToken ct)
    {
        if (!ObjectId.TryParse(id, out var parsed)) return BadRequest();
        var changed = await _store.UpdateDraftAsync(
            parsed, Tenant, request.ExpectedVersion, request.Total, ct);
        return changed ? NoContent() : Conflict(new { error = "Draft not editable" });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct)
    {
        if (!ObjectId.TryParse(id, out var parsed)) return BadRequest();
        var removed = await _store.DeleteDraftAsync(parsed, Tenant, ct);
        return removed ? NoContent() : NotFound();
    }
}
```

<a id="n5-4-6"></a>
### Validation

**Simplest Definition:** Validation rejects malformed or disallowed inputs before persistence.

**How to Explain in an Interview:** I validate at several boundaries for different reasons. HTTP DTO validation gives callers useful errors, domain validation protects business invariants, and database validation can protect stable storage rules across writers. An ApiController automatically handles model-state failures during real HTTP execution, but direct unit calls bypass that filter pipeline. I also validate page sizes and cursor formats, because a syntactically valid request can still create an expensive query. Client-side checks are only convenience; they are not a trusted security boundary.

**Real-World Analogy or Example:** A public form rejects negative totals before the order clerk attempts a database write.

**Implementation Details:** Root DTO attributes; pure C# validation example does not need a database or model-binding pipeline.

```csharp
using System.ComponentModel.DataAnnotations;

var invalid = new CreateOrderRequest { Total = -1m };
var errors = new List<ValidationResult>();
var valid = Validator.TryValidateObject(invalid,
    new ValidationContext(invalid), errors, validateAllProperties: true);
Console.WriteLine(valid); // False
foreach (var error in errors) Console.WriteLine(error.ErrorMessage);
```

For paginated endpoints require sizes from 1 to 100 and validate cursor ObjectIds before building a tenant-scoped seek predicate, as in the repository example. Database schema validation is configured separately and does not follow automatically from DataAnnotations.

<a id="n5-4-7"></a>
### Error Handling

**Simplest Definition:** Error handling maps known failures to stable responses without hiding or exposing internals.

**How to Explain in an Interview:** I distinguish invalid input, missing data, concurrency conflicts, duplicate keys, and infrastructure failures. I handle only errors I can classify and let central middleware log unexpected failures with a correlation identifier rather than returning raw exception messages. Cancellation should not be turned into a successful response, and a network timeout does not prove a write never occurred. Retrying must respect idempotency and uncertain outcomes. A concise public error contract can coexist with detailed protected operational telemetry.

**Real-World Analogy or Example:** The front desk reports a conflict without handing the caller a database connection string or stack trace.

**Implementation Details:** ASP.NET Core 8 `IExceptionHandler`, registered in 5.4. This handler classifies duplicate keys and driver connection failures only; all other errors flow to standard exception middleware. No broad catch, false success, or automatic business retry.

```csharp
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using MongoDB.Driver;

public sealed class MongoApiExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception error, CancellationToken ct)
    {
        var status = error switch {
            MongoWriteException write when
                write.WriteError.Category == ServerErrorCategory.DuplicateKey => 409,
            MongoConnectionException => 503,
            _ => 0
        };
        if (status == 0) return false;
        await Results.Problem(statusCode: status,
            title: status == 409 ? "Resource conflict" : "Database unavailable",
            extensions: new Dictionary<string, object?> {
                ["traceId"] = context.TraceIdentifier
            }).ExecuteAsync(context);
        return true;
    }
}
```

Server selection can throw `TimeoutException`; classify that only at a known database boundary, not globally for unrelated application timeouts. A 503 does not assert that a preceding write was rolled back.

<a id="n5-4-8"></a>
### Unit Testing

**Simplest Definition:** Unit tests isolate application behavior from a real database and HTTP host.

**How to Explain in an Interview:** I unit test controller decisions against a focused service contract instead of mocking every fluent driver interface. Tests can verify malformed identifiers, tenant forwarding, missing records, and cancellation propagation. They do not prove BSON mappings, query translation, indexes, authentication middleware, or transaction behavior. Those need integration tests against the intended server topology and a real HTTP test host where relevant. I keep that distinction explicit so a green mock-based suite does not create false confidence in database correctness.

**Real-World Analogy or Example:** Rehearsing the receptionist's response proves desk procedure, not that the warehouse contains the requested parcel.

**Implementation Details:** Separate test project referencing the API, xUnit 2.x and Moq 4.x; packages are prerequisites, not installed or run here. Focused cases exercise parsing and trusted tenant/cancellation forwarding. Direct calls bypass authorization and automatic model-state filters.

```csharp
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using Moq;
using System.Security.Claims;
using Xunit;

public sealed class OrdersControllerTests
{
    [Fact]
    public async Task Invalid_id_does_not_call_store()
    {
        var store = new Mock<IOrderStore>(MockBehavior.Strict);
        var controller = new OrdersController(store.Object);
        Assert.IsType<BadRequestObjectResult>(
            await controller.Get("not-an-objectid", CancellationToken.None));
        store.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task Missing_order_forwards_tenant_and_cancellation()
    {
        var id = ObjectId.GenerateNewId();
        using var cts = new CancellationTokenSource();
        var store = new Mock<IOrderStore>(MockBehavior.Strict);
        store.Setup(s => s.GetAsync(id, "demo", cts.Token))
            .ReturnsAsync((OrderDoc?)null);
        var controller = new OrdersController(store.Object) {
            ControllerContext = new ControllerContext {
                HttpContext = new DefaultHttpContext {
                    User = new ClaimsPrincipal(new ClaimsIdentity(
                        new[] { new Claim("tenant_id", "demo") }, "UnitTest"))
                }
            }
        };
        Assert.IsType<NotFoundResult>(await controller.Get(id.ToString(), cts.Token));
        store.Verify(s => s.GetAsync(id, "demo", cts.Token), Times.Once);
        store.VerifyNoOtherCalls();
    }
}
```
