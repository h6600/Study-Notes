Notes are prepared by Harshal Dhake

<pre>
<a href="#n11">11. COSMOS DB FOR MONGODB</a>
│   │
│   ├── <a href="#n11-1">11.1 Introduction</a>
│   │   ├── <a href="#n11-1-1">Cosmos DB MongoDB APIs</a>
│   │   ├── <a href="#n11-1-2">RU-Based MongoDB</a>
│   │   ├── <a href="#n11-1-3">MongoDB-Compatible Drivers</a>
│   │   ├── <a href="#n11-1-4">MongoDB Wire Protocol</a>
│   │   └── <a href="#n11-1-5">Compatibility Limitations</a>
│   │
│   ├── <a href="#n11-2">11.2 Cosmos DB for MongoDB vCore</a>
│   │   ├── <a href="#n11-2-1">vCore Architecture</a>
│   │   ├── <a href="#n11-2-2">Cluster Configuration</a>
│   │   ├── <a href="#n11-2-3">MongoDB Driver Connectivity</a>
│   │   ├── <a href="#n11-2-4">Indexing</a>
│   │   ├── <a href="#n11-2-5">Scaling</a>
│   │   └── <a href="#n11-2-6">MongoDB Workload Migration</a>
│   │
│   ├── <a href="#n11-3">11.3 MongoDB vs Cosmos DB for MongoDB</a>
│   │   ├── <a href="#n11-3-1">API Compatibility</a>
│   │   ├── <a href="#n11-3-2">Pricing Models</a>
│   │   ├── <a href="#n11-3-3">Partitioning and Sharding</a>
│   │   ├── <a href="#n11-3-4">Consistency</a>
│   │   ├── <a href="#n11-3-5">Indexing</a>
│   │   ├── <a href="#n11-3-6">Performance</a>
│   │   └── <a href="#n11-3-7">Migration Considerations</a>
│   │
│   └── <a href="#n11-4">11.4 Migration</a>
│       ├── <a href="#n11-4-1">MongoDB to Cosmos DB</a>
│       ├── <a href="#n11-4-2">Data Migration</a>
│       ├── <a href="#n11-4-3">Schema Compatibility</a>
│       ├── <a href="#n11-4-4">Query Compatibility</a>
│       ├── <a href="#n11-4-5">Application Changes</a>
│       └── <a href="#n11-4-6">Migration Testing</a>
│
</pre>

> **Product naming:** The roadmap's original vCore headings are preserved. The former **Azure Cosmos DB for MongoDB vCore** documentation now redirects to **Azure DocumentDB (with MongoDB compatibility)**. It is a different product/capacity model from **RU-based Cosmos DB for MongoDB** and from **Cosmos DB for NoSQL**. Do not mix their SDKs, pricing, RBAC, backup, or feature assumptions.
>
> **Scope:** Independent compatibility and migration examples, not an actual migration. No source database, tool, or cloud resource was contacted. Mongo shell examples assume an already authorized sandbox connection and the `orders` handle below. C# uses `MongoDB.Driver` 3.x, not `Microsoft.Azure.Cosmos`. Keep connection strings in protected configuration and retain the target product's documented TLS and retry-write options.

<a id="n11"></a>
# 11. COSMOS DB FOR MONGODB

**Simplest Definition:** MongoDB-compatible Azure services let supported MongoDB clients communicate through familiar interfaces, with product-specific behavior.

**How to Explain in an Interview:** I clarify the exact target before discussing compatibility. RU-based Cosmos MongoDB uses a request-unit capacity model and a versioned compatibility matrix, while the former vCore line is now documented as Azure DocumentDB with compute-oriented sizing. Neither should be confused with Cosmos NoSQL or assumed identical to MongoDB Server and Atlas. The trade-off is familiar drivers and managed operations versus validating commands, indexes, transactions, performance, and recovery semantics. A successful connection is only the first compatibility test.

**Real-World Analogy or Example:** A familiar plug can connect to different power systems whose limits still need checking.

**Implementation Details:** Shared synthetic shell fixture:

```javascript
const orders = db.getSiblingDB("interview_sandbox").orders;
orders.find({ tenantId: "demo" }, { _id: 1, status: 1 }).limit(5);
```

Declared example document:

```json
{
  "_id": "mongo-order-42",
  "tenantId": "demo",
  "status": "open",
  "totalMinor": 10000,
  "createdAt": "2026-12-08T10:00:00Z",
  "version": 1
}
```

```mermaid
flowchart TD
    M[MongoDB application workload] --> A[Compatibility and workload assessment]
    A --> R[RU-based Cosmos MongoDB]
    A --> D[Azure DocumentDB: former vCore line]
    A --> N[Native MongoDB deployment]
    R --> V[Validate features, results, cost, recovery]
    D --> V
    N --> V
```

The fixture uses string `_id`; do not convert an application's ObjectIds or other BSON types merely to resemble this example.

---

<a id="n11-1"></a>
## 11.1 Introduction

**Simplest Definition:** This introduction separates protocol compatibility from the target service's actual implementation and operating model.

**How to Explain in an Interview:** MongoDB applications use commands, BSON types, drivers, topology assumptions, and operational features, not just find and insert. I inventory those dependencies before selecting a compatible service. I then check the product's supported version and test representative operations, failures, and throughput. The trade-off is reducing application rewrites versus discovering unsupported behavior late. I avoid broad claims such as only changing the connection string until evidence shows that the specific application fits the chosen target.

**Real-World Analogy or Example:** Speaking the same language does not mean two organizations follow the same procedures.

**Implementation Details:** A bounded basic read verifies only a small part of compatibility.

```javascript
orders.find({ tenantId: "demo", status: "open" }, { _id: 1, totalMinor: 1 })
  .limit(10);
```

The second `find` argument is the `mongosh` projection. Verify driver-specific cursor APIs rather than assuming every driver's method names match the shell.

<a id="n11-1-1"></a>
### Cosmos DB MongoDB APIs

**Simplest Definition:** These APIs expose supported MongoDB protocol behavior through an Azure-managed target.

**How to Explain in an Interview:** I identify whether the account is RU-based Cosmos MongoDB or the distinct former vCore product before choosing setup or migration guidance. The MongoDB interface does not use NoSQL SELECT queries or CosmosClient item methods. The trade-off is preserving familiar application protocols versus product-specific limits and operations. I record account/protocol version, authentication, shard configuration, and required commands so the team has a concrete compatibility target rather than an ambiguous product name.

**Real-World Analogy or Example:** Write the exact adapter model on the equipment list, not just compatible adapter.

**Implementation Details:** A planning record, not resource configuration:

```json
{
  "targetProduct": "RU-based Cosmos DB for MongoDB",
  "compatibilityBaseline": "verify selected account version",
  "client": "MongoDB.Driver",
  "notApplicable": ["Cosmos NoSQL SELECT syntax", "CosmosClient item APIs"]
}
```

<a id="n11-1-2"></a>
### RU-Based MongoDB

**Simplest Definition:** RU-based MongoDB capacity is expressed through Cosmos request-unit concepts rather than simply reserved cluster CPU.

**How to Explain in an Interview:** I measure the target's request charges and throttling using its documented MongoDB-specific diagnostics. Query shape, item size, indexes, and shard routing affect cost. I do not assume MongoDB.Driver exposes the same ItemResponse metadata as the NoSQL SDK. The trade-off is a managed consumption/capacity model versus learning its limits and cost behavior. RU-based throttling can surface through MongoDB-specific error codes, so blindly checking only HTTP 429 in application code is not sufficient.

**Real-World Analogy or Example:** A shipping service charges effort per job rather than renting the customer a fixed truck engine.

**Implementation Details:** RU-target-specific diagnostic command, not a portable MongoDB Server or Azure DocumentDB command:

```javascript
orders.find({ tenantId: "demo", _id: "mongo-order-42" }).limit(1).toArray();
db.getSiblingDB("interview_sandbox").runCommand({
  getLastRequestStatistics: 1
});
```

Use the target's supported diagnostics and metrics for concurrent production workloads.

<a id="n11-1-3"></a>
### MongoDB-Compatible Drivers

**Simplest Definition:** A compatible driver speaks the required MongoDB protocol and exposes supported application APIs.

**How to Explain in an Interview:** I select an officially compatible driver version and preserve the target's documented connection options. The driver handles protocol details, pooling, and topology discovery, but cannot create server features that the target lacks. The trade-off is familiar code versus validating the whole combination of driver, API version, and service. I reuse MongoClient, bound server selection, propagate cancellation, and test both normal and failure paths rather than judging compatibility solely by successful object construction.

**Real-World Analogy or Example:** A translator helps communication but cannot authorize a procedure the destination does not offer.

**Implementation Details:** Independent .NET connectivity setup; no credentials are printed.

```csharp
using MongoDB.Driver;

string uri = Environment.GetEnvironmentVariable("MONGO_URI")
    ?? throw new InvalidOperationException("MONGO_URI is required.");
var settings = MongoClientSettings.FromConnectionString(uri);
settings.ServerSelectionTimeout = TimeSpan.FromSeconds(5);
var client = new MongoClient(settings);
```

Reuse `client`; use the product-provided TLS and retry-write settings rather than copying options from another target.

<a id="n11-1-4"></a>
### MongoDB Wire Protocol

**Simplest Definition:** The wire protocol defines how MongoDB clients and servers exchange commands and data.

**How to Explain in an Interview:** Protocol compatibility allows a standard driver to send familiar commands to another implementation. It does not imply the same storage engine, query optimizer, administrative commands, or operational guarantees. I check the negotiated/supported protocol version and the feature matrix separately. The trade-off is transport-level reuse versus semantic differences that still require tests. A ping proves that a server responded to a basic command, not that every aggregation, transaction, or backup workflow in the application is supported.

**Real-World Analogy or Example:** Two offices can use the same postal envelope format while processing its contents differently.

**Implementation Details:** Basic command through an authorized shell:

```javascript
db.getSiblingDB("interview_sandbox").runCommand({ ping: 1 });
```

Do not treat this as a readiness or full application-permission test.

<a id="n11-1-5"></a>
### Compatibility Limitations

**Simplest Definition:** Compatibility limitations are differences between the source's behavior and the selected target's supported features.

**How to Explain in an Interview:** I assess commands, operators, BSON types, indexes, transactions, change streams, sessions, and admin tooling. Limitations vary by product and advertised version, so one old unsupported-feature list is not a universal rule. The trade-off is migration convenience versus possible refactoring. I turn every required behavior into a testable requirement, including error semantics and performance. I also distinguish an unsupported feature from a supported feature whose option, scope, or scale limit differs from the source.

**Real-World Analogy or Example:** A replacement vehicle may tow a trailer but have a different weight limit and braking requirement.

**Implementation Details:** Example assessment checklist:

```json
{
  "mustVerify": [
    "required aggregation stages",
    "unique/index options",
    "transaction scope",
    "change-stream and resume behavior",
    "retryable write support"
  ]
}
```

For example, the RU-based 6.0 documentation limits multi-document transactions to a single nonsharded collection; do not generalize that statement to every MongoDB-compatible product.

---

<a id="n11-2"></a>
## 11.2 Cosmos DB for MongoDB vCore

**Simplest Definition:** This historical roadmap label refers to the compute-oriented offering now documented as Azure DocumentDB with MongoDB compatibility.

**How to Explain in an Interview:** I state the product naming explicitly so nobody applies RU-based NoSQL tuning to a different service. The compute-oriented model sizes resources such as vCores, memory, storage, and supported shard topology. MongoDB compatibility remains a workload-validation question, not a promise that every upstream behavior is identical. The trade-off is a familiar cluster-oriented model versus its own sizing, feature, and recovery choices. I use current Azure DocumentDB documentation while preserving legacy names when discussing an existing architecture.

**Real-World Analogy or Example:** A renamed vehicle line still needs its own manual rather than one for a different model sold under the old brand.

**Implementation Details:** Nonsecret product-selection record:

```json
{
  "roadmapLabel": "Cosmos DB for MongoDB vCore",
  "currentDocumentation": "Azure DocumentDB (with MongoDB compatibility)",
  "capacityPlanning": ["compute", "memory", "storage", "supported shard topology"],
  "notAnRUAccount": true
}
```

<a id="n11-2-1"></a>
### vCore Architecture

**Simplest Definition:** The vCore-style architecture sizes managed database compute and storage rather than assigning a NoSQL RU/s budget.

**How to Explain in an Interview:** I think in terms of workload demand on CPU, memory, storage, connections, and supported horizontal distribution. That model is different from interpreting each operation as a configured Cosmos NoSQL throughput allocation. The trade-off is familiar compute sizing versus monitoring several resource bottlenecks and selecting an appropriate tier. I also check high-availability and backup capabilities for the chosen configuration instead of assuming every cluster size provides the same guarantees or that a managed service eliminates capacity planning.

**Real-World Analogy or Example:** Rent a suitably sized kitchen rather than buying a fixed number of normalized meal-preparation units.

**Implementation Details:** Capacity-assessment inputs, not provider resource properties:

```json
{
  "measure": ["working-set size", "peak concurrency", "read/write mix", "storage IOPS"],
  "test": ["steady load", "burst load", "failover behavior"],
  "chooseTierAfterMeasurement": true
}
```

<a id="n11-2-2"></a>
### Cluster Configuration

**Simplest Definition:** Cluster configuration selects supported capacity, availability, connectivity, and identity settings for the target.

**How to Explain in an Interview:** I configure the environment around requirements, including region, compute tier, storage growth, high availability, private connectivity, and credentials or supported identity options. I keep those settings in reviewed automation and verify service limits before rollout. The trade-off is a repeatable secure target versus configuration work. Copying an application's URI is not enough if network access, user roles, backups, or the required features are absent, and a larger tier does not automatically repair a poor data model.

**Real-World Analogy or Example:** Leasing a building includes power, exits, access routes, and permissions, not just floor area.

**Implementation Details:** Read-only generic resource inspection avoids assuming an outdated service-specific CLI extension.

```powershell
if (-not $env:DOCUMENTDB_CLUSTER_ID) {
    throw 'DOCUMENTDB_CLUSTER_ID must identify the intended existing cluster.'
}
az resource show --ids $env:DOCUMENTDB_CLUSTER_ID --query "{name:name,type:type,location:location}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Cluster inspection failed.' }
```

<a id="n11-2-3"></a>
### MongoDB Driver Connectivity

**Simplest Definition:** Driver connectivity establishes authenticated, encrypted communication with the selected MongoDB-compatible endpoint.

**How to Explain in an Interview:** I obtain the correct target connection information, store credentials securely, and configure supported TLS, DNS, authentication, and retry options. I reuse one MongoClient and bound server selection and operation time. The trade-off is convenient pooling versus diagnosing distinct layers: DNS, transport, TLS, authentication, and authorization. Disabling certificate verification is not a proper connectivity fix. I test an actual authorized operation because creating a client or completing a ping does not establish access to the intended collection.

**Real-World Analogy or Example:** Reaching reception is different from proving identity and entering the correct archive.

**Implementation Details:** Using the C# `client` from the driver setup:

```csharp
using MongoDB.Bson;

var collection = client.GetDatabase("interview_sandbox")
    .GetCollection<BsonDocument>("orders");
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
var filter = Builders<BsonDocument>.Filter.Eq("tenantId", "demo");
var documents = await collection.Find(filter).Limit(5)
    .ToListAsync(deadline.Token);
Console.WriteLine($"Read {documents.Count} documents.");
```

Review the target-specific connection options instead of hard-coding one global retry-write setting for all products.

<a id="n11-2-4"></a>
### Indexing

**Simplest Definition:** Indexing provides supported lookup and ordering structures for the cluster's query workload.

**How to Explain in an Interview:** I inspect actual index definitions and query plans rather than assuming Cosmos NoSQL's default indexing policy applies to MongoDB-compatible collections. I add indexes for measured filters and sorts and validate supported options. The trade-off is faster reads versus write and storage amplification. Unique, wildcard, text, TTL, and other specialized behaviors need product-specific checks, especially during migration. I preserve index definitions and test important queries before declaring a copied collection ready for traffic.

**Real-World Analogy or Example:** Copying books does not automatically recreate every catalog used to find them.

**Implementation Details:** Inspect the existing collection indexes.

```javascript
orders.getIndexes();
```

A prospective compound index might cover `{ tenantId: 1, createdAt: -1 }`, but creation is a separate reviewed schema operation, not performed here.

<a id="n11-2-5"></a>
### Scaling

**Simplest Definition:** Scaling adjusts supported compute, storage, or distribution capacity to meet measured demand.

**How to Explain in an Interview:** I identify whether the bottleneck is CPU, working-set memory, I/O, connections, routing, or the query plan before changing capacity. Vertical and horizontal changes solve different problems and may have product-specific operational effects. The trade-off is additional cost and coordination versus improved capacity. I load-test representative data and skew, monitor during changes, and verify availability expectations. More compute cannot guarantee a fast unindexed query, and more shards do not automatically distribute a single hot key evenly.

**Real-World Analogy or Example:** A larger kitchen and more kitchens help different bottlenecks.

**Implementation Details:** A controlled scale decision record:

```json
{
  "bottleneck": "measure before selecting",
  "acceptance": {
    "p95LatencyMilliseconds": 100,
    "errorRateBelowPercent": 1
  },
  "checks": ["peak concurrency", "data skew", "cost", "recovery behavior"]
}
```

Thresholds are synthetic exercise goals, not service performance promises.

<a id="n11-2-6"></a>
### MongoDB Workload Migration

**Simplest Definition:** Workload migration moves data and application behavior to the target, with validation and controlled cutover.

**How to Explain in an Interview:** I assess feature compatibility, size the target, rehearse a representative copy, and choose offline or online migration around downtime and change-capture support. Then I validate data, indexes, queries, error behavior, performance, and recovery before switching traffic. The trade-off is lower downtime versus more synchronization and rollback complexity. I define write ownership during cutover and avoid assuming an online copy captures every change unless source retention, resume state, and final catch-up are verified.

**Real-World Analogy or Example:** Moving an active shop requires both transferring stock and reconciling sales made during the move.

**Implementation Details:** Migration state machine:

```text
Assess -> Prepare -> Trial copy -> Catch up changes -> Validate
       -> Approved cutover -> Observe -> Retire source only after sign-off
```

Use current supported migration tooling and obtain approval before modifying source retention or TTL indexes.

---

<a id="n11-3"></a>
## 11.3 MongoDB vs Cosmos DB for MongoDB

**Simplest Definition:** A useful comparison names exact products and compares required behavior rather than brand labels.

**How to Explain in an Interview:** I compare native MongoDB deployments, RU-based Cosmos MongoDB, and Azure DocumentDB against the application's required operations and operating model. Feature coverage, consistency, shard behavior, backup, pricing, and support differ. The trade-off is not simply managed versus unmanaged because each has managed deployment options. I benchmark a representative workload and include operational and migration costs. An advertised compatibility percentage or one fast demo query does not prove that the application's critical unsupported feature will work.

**Real-World Analogy or Example:** Compare the actual route, cargo limits, and cost of specific transport services.

**Implementation Details:** A decision table guides the proof of concept.

```json
{
  "candidates": ["MongoDB Server/Atlas", "Cosmos MongoDB RU", "Azure DocumentDB"],
  "requiredEvidence": ["feature tests", "peak-load results", "restore drill", "cost model"]
}
```

| Area | Native MongoDB | Cosmos MongoDB RU | Azure DocumentDB |
|---|---|---|---|
| Client interface | MongoDB drivers | Supported MongoDB protocol | Supported MongoDB protocol |
| Capacity lens | Deployment compute/storage | RU-based service model | Compute/storage-oriented model |
| Feature authority | Selected MongoDB version | Selected API compatibility matrix | Current DocumentDB compatibility matrix |
| Validation | Actual deployment | Actual account/version | Actual cluster/configuration |

<a id="n11-3-1"></a>
### API Compatibility

**Simplest Definition:** API compatibility measures whether required calls behave correctly on the selected target.

**How to Explain in an Interview:** I test more than whether an operator name appears in a list. Options, edge cases, result types, error codes, transaction scope, and concurrency semantics can differ. The trade-off is reusing application code versus a detailed compatibility assessment. I inventory actual production query shapes and critical failure paths and turn them into regression tests. I also track driver and server/API versions so a later upgrade is reviewed against the same behavioral contract rather than assumed harmless.

**Real-World Analogy or Example:** Two ticket machines may accept the same button press but enforce different refund rules.

**Implementation Details:** Basic aggregation smoke test using only declared fields:

```javascript
orders.aggregate([
  { $match: { tenantId: "demo", status: "open" } },
  { $group: { _id: "$status", count: { $sum: 1 } } }
]);
```

Successful execution of this pipeline does not validate unrelated stages or transactions.

<a id="n11-3-2"></a>
### Pricing Models

**Simplest Definition:** Pricing models determine how capacity, work, storage, and optional features contribute to cost.

**How to Explain in an Interview:** I compare complete workload cost rather than one advertised unit price. RU-based capacity and compute-sized clusters allocate cost differently, and storage, regions, backups, networking, and support can matter. The trade-off is workload-dependent economics, so a quiet test database and a busy production system may favor different options. I use measured demand, actual region/tier pricing, retention, and growth assumptions and include migration effort. I do not present marketing savings as a guarantee for this application.

**Real-World Analogy or Example:** Compare taxi, car rental, and delivery contracts using the actual route schedule.

**Implementation Details:** Cost inputs, not live price quotations:

```json
{
  "period": "one representative month",
  "inputs": ["peak and average load", "storage growth", "regions", "backup", "network"],
  "include": ["operations effort", "migration cost", "required availability"]
}
```

<a id="n11-3-3"></a>
### Partitioning and Sharding

**Simplest Definition:** Partitioning and sharding distribute data and requests, with product-specific key and routing rules.

**How to Explain in an Interview:** I examine the source shard key and dominant queries rather than assuming the same declaration gives identical distribution on another service. A targeted query should include the relevant key, while broad operations can scatter across shards. The trade-off is locality versus balanced growth and write distribution. I also check uniqueness and transaction restrictions because they can depend on shard configuration. A migration is an opportunity to validate key fitness, not permission to change routing silently and break existing lookup contracts.

**Real-World Analogy or Example:** A postal district map must fit the new delivery network's routes and capacity.

**Implementation Details:** Known-key lookup for a hypothetical `/tenantId`-equivalent shard design:

```javascript
orders.findOne({ tenantId: "demo", _id: "mongo-order-42" });
```

The actual shard-key definition must be inspected; this predicate alone does not create one.

<a id="n11-3-4"></a>
### Consistency

**Simplest Definition:** Consistency describes visibility, ordering, and acknowledgment guarantees for reads and writes.

**How to Explain in an Interview:** I translate the application's requirements into behaviors such as seeing an acknowledged write from a later request. Then I verify the target's supported read concern, write concern, sessions, and service consistency configuration. The trade-off is stronger guarantees versus coordination, latency, and availability. I do not assume a familiar MongoDB option has identical implementation on every compatible target, or that Cosmos NoSQL's five client options apply unchanged through MongoDB.Driver.

**Real-World Analogy or Example:** A receipt and a branch ledger must have a clearly defined relationship before customers rely on them.

**Implementation Details:** Behavioral acceptance record:

```json
{
  "requiredBehavior": "authorized caller observes its acknowledged update",
  "testAcross": ["new request", "different app instance", "supported failover"],
  "verifyOptions": ["read concern", "write concern", "session handling"]
}
```

Test real target behavior rather than merely comparing option names.

<a id="n11-3-5"></a>
### Indexing

**Simplest Definition:** Index compatibility includes supported definitions and the actual plans they enable.

**How to Explain in an Interview:** I inventory source indexes and verify every important target definition and option. Defaults, compound-sort support, uniqueness scope, TTL, text, wildcard, and specialized indexes can differ by product/version. The trade-off is preserving query performance versus extra write cost and possible redesign. I compare explain output and representative timing, not just index names. I also coordinate index build completion and retention-sensitive changes so a migration does not appear valid while required data is still expiring or an index is missing.

**Real-World Analogy or Example:** A copied catalog label is useless if the new shelf system interprets its ordering differently.

**Implementation Details:**

```javascript
orders.getIndexes().map(index => ({
  name: index.name,
  key: index.key,
  unique: index.unique === true
}));
```

Keep complete index definitions in the migration assessment, not only this small display projection.

<a id="n11-3-6"></a>
### Performance

**Simplest Definition:** Performance is the observed latency, throughput, and resource behavior of the required workload.

**How to Explain in an Interview:** I benchmark representative data sizes, indexes, queries, concurrency, and key skew with warm clients and realistic network placement. I compare p95/p99 latency, errors, throughput, resource saturation, and cost. The trade-off is rigorous testing effort versus misleading conclusions from one small sample. Different optimizers and capacity models can behave differently even when results match. I also include startup and failure recovery, because a target that wins a steady-state microbenchmark may still miss the application's availability requirements.

**Real-World Analogy or Example:** Test a delivery van on the actual route with its normal cargo, not empty in a parking lot.

**Implementation Details:** Bounded query for a repeatable workload case:

```javascript
orders.find({ tenantId: "demo", status: "open" })
  .sort({ createdAt: -1 })
  .limit(20);
```

Provision a supported matching index before attributing a slow sort solely to the product.

<a id="n11-3-7"></a>
### Migration Considerations

**Simplest Definition:** Migration considerations include every dependency needed to preserve behavior and operations after moving.

**How to Explain in an Interview:** I assess data types, IDs, key distribution, indexes, query features, transactions, users, monitoring, backups, and cutover ownership. I also account for application secrets, endpoint changes, and rollback after new writes reach the target. The trade-off is planning time versus hidden production risk. A successful bulk copy is not a completed migration, and a source retained for rollback can become stale as soon as the target accepts writes unless reverse synchronization or reconciliation is deliberately designed.

**Real-World Analogy or Example:** Moving an office includes access cards, filing rules, phone numbers, and recovery procedures, not only desks.

**Implementation Details:**

```json
{
  "cutoverPrerequisites": ["data validation", "feature tests", "load tests", "restore rehearsal"],
  "writeOwnership": "one defined source of truth at each phase",
  "rollback": "explicit post-cutover data reconciliation plan"
}
```

---

<a id="n11-4"></a>
## 11.4 Migration

**Simplest Definition:** Migration is a controlled change of data location and application behavior with verification before and after cutover.

**How to Explain in an Interview:** I split migration into assessment, preparation, rehearsal, copy, catch-up, validation, cutover, and observation. Each phase has evidence and an owner. The trade-off is downtime versus the complexity of online change capture and final synchronization. I use supported tooling for the exact source and target and avoid ad hoc copy loops that ignore deletes, BSON types, indexes, or failed batches. I also keep source retirement separate from initial cutover so recovery remains possible under an explicit plan.

**Real-World Analogy or Example:** Transfer a running warehouse with counted stock, tracked in-flight orders, and a signed handover.

**Implementation Details:** A concise migration gate record:

```json
{
  "phase": "validation",
  "requiredEvidence": ["counts by key range", "sample content comparison", "critical query results"],
  "nextPhaseRequiresApproval": true
}
```

<a id="n11-4-1"></a>
### MongoDB to Cosmos DB

**Simplest Definition:** This migration moves a MongoDB workload to a specifically selected Cosmos-compatible target.

**How to Explain in an Interview:** I clarify whether the destination is RU-based MongoDB compatibility, Azure DocumentDB, or NoSQL with an intentional application rewrite. These paths differ substantially in query language, SDK, data mapping, and operations. The trade-off is compatibility preservation versus redesign for a different native model. I run a proof of concept for critical features, choose supported migration tools, and document application changes before copying production data. An ambiguous requirement to move to Cosmos is not enough to select a safe migration strategy.

**Real-World Analogy or Example:** Specify whether cargo moves to another road carrier or is being repacked for rail.

**Implementation Details:**

```json
{
  "source": "MongoDB deployment",
  "target": "choose exact service and supported version",
  "driverRewriteRequiredForNoSQL": true,
  "proofOfConcept": ["critical queries", "transactions", "BSON types", "load"]
}
```

<a id="n11-4-2"></a>
### Data Migration

**Simplest Definition:** Data migration copies and reconciles records while preserving the types, identities, and changes the application requires.

**How to Explain in an Interview:** I choose an offline copy for an acceptable write pause or an online tool with supported change capture when downtime must be smaller. I preserve BSON types, IDs, and shard-key values and verify partial failures. The trade-off is simpler consistency during a pause versus source oplog/stream retention and catch-up complexity online. I validate by key ranges and representative content rather than trusting one total count, and I explicitly include updates and deletes made while copying.

**Real-World Analogy or Example:** Inventory transferred during active sales needs reconciliation, not just a count of the first truck.

**Implementation Details:** Read-only scoped count for comparison on both independently selected targets:

```javascript
orders.countDocuments({ tenantId: "demo" }, { maxTimeMS: 5000 });
```

Counts are only one check. Coordinate TTL behavior, source retention, and tool prerequisites through an approved migration runbook.

<a id="n11-4-3"></a>
### Schema Compatibility

**Simplest Definition:** Schema compatibility means documents and BSON types retain the meaning expected by the application.

**How to Explain in an Interview:** I inspect representative and rare documents for IDs, dates, numeric precision, nested arrays, optional fields, and validation rules. A JSON export can lose BSON distinctions unless the tool preserves them appropriately. The trade-off is flexible migration tooling versus type fidelity and compatibility. I test serialization round trips and business calculations and identify unsupported types or size limits early. Matching field names is not enough if a decimal becomes a double or a date becomes an inconsistent string.

**Real-World Analogy or Example:** Translating a financial ledger must preserve units and precision, not only column labels.

**Implementation Details:** Type-distribution inspection for declared amount/date fields:

```javascript
orders.aggregate([
  { $match: { tenantId: "demo" } },
  { $group: {
      _id: {
        amountType: { $type: "$totalMinor" },
        dateType: { $type: "$createdAt" }
      },
      count: { $sum: 1 }
  } }
]);
```

Verify these aggregation expressions on the selected compatibility version.

<a id="n11-4-4"></a>
### Query Compatibility

**Simplest Definition:** Query compatibility requires matching results and supported semantics for the application's actual query shapes.

**How to Explain in an Interview:** I capture important filters, projections, sorts, aggregations, and pagination patterns, then run them against representative source and target datasets. I compare values, types, ordering, ties, missing-field behavior, and error outcomes. The trade-off is building a regression corpus versus discovering differences through users. Passing one find query does not validate lookup, transactions, or specialized search. I also compare execution behavior because a semantically correct query can still be operationally unacceptable at production scale.

**Real-World Analogy or Example:** A replacement calculator must produce the right answer for the real formulas, not only addition.

**Implementation Details:** Fixed deterministic test query; `_id` is a string in this synthetic fixture.

```javascript
orders.find({ tenantId: "demo", status: "open" }, {
  _id: 1, totalMinor: 1
}).sort({ _id: 1 }).limit(20).toArray();
```

Compare supported sort/index behavior and do not rely on unspecified default ordering.

<a id="n11-4-5"></a>
### Application Changes

**Simplest Definition:** Application changes adapt configuration and behavior where the destination differs from the source.

**How to Explain in an Interview:** I separate endpoint and credential changes from semantic changes such as retries, sessions, transactions, indexes, and unsupported commands. A compatible driver can reduce rewrites, but every required difference still needs code or configuration and tests. The trade-off is preserving application structure versus making target assumptions explicit. I externalize configuration, validate it at startup, and monitor errors after rollout. I do not disable TLS, swallow unsupported-operation errors, or replace failed reads with empty success responses to make migration appear complete.

**Real-World Analogy or Example:** A new delivery carrier may use the same forms but require different pickup and exception procedures.

**Implementation Details:** Fail explicitly when the selected target connection is absent.

```csharp
string targetUri = Environment.GetEnvironmentVariable("TARGET_MONGO_URI")
    ?? throw new InvalidOperationException("TARGET_MONGO_URI is required.");
var targetSettings = MongoDB.Driver.MongoClientSettings
    .FromConnectionString(targetUri);
targetSettings.ServerSelectionTimeout = TimeSpan.FromSeconds(5);
var targetClient = new MongoDB.Driver.MongoClient(targetSettings);
```

Construct once per application and validate authorized operations before traffic cutover.

<a id="n11-4-6"></a>
### Migration Testing

**Simplest Definition:** Migration testing proves data, behavior, performance, security, and recovery meet the agreed contract on the target.

**How to Explain in an Interview:** I test normal reads and writes, negative permissions, malformed input, concurrent updates, duplicate retries, change capture, failover, and restore. I compare counts and sampled content and run load tests at representative volume and skew. The trade-off is rehearsal time versus production risk. Acceptance thresholds and rollback criteria are agreed before cutover, not invented after a failure. I also verify that monitoring detects problems and that post-cutover writes can be reconciled if the team must return to the source.

**Real-World Analogy or Example:** A shop move is complete only after real sales, refunds, inventory checks, and emergency procedures work.

**Implementation Details:** Synthetic acceptance contract:

```json
{
  "data": "counts plus sampled field/type checks",
  "behavior": "critical positive and negative regression cases pass",
  "performance": "agreed p95 and throughput under representative load",
  "recovery": "restore and rollback rehearsal completed",
  "approval": "explicit owner sign-off before source retirement"
}
```

**References:** [RU-based MongoDB API](https://learn.microsoft.com/azure/cosmos-db/mongodb/), [RU-based 6.0 compatibility](https://learn.microsoft.com/azure/cosmos-db/mongodb/feature-support-60), [MongoDB API errors](https://learn.microsoft.com/azure/cosmos-db/mongodb/error-codes-solutions), [Azure DocumentDB overview](https://learn.microsoft.com/azure/documentdb/overview), [DocumentDB compatibility](https://learn.microsoft.com/azure/documentdb/compatibility-query-language), [migration options](https://learn.microsoft.com/azure/documentdb/migration-options), [MongoDB .NET driver](https://www.mongodb.com/docs/drivers/csharp/current/).
