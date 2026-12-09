Notes are prepared by Harshal Dhake

<pre>
<a href="#n8">8. AZURE COSMOS DB INTERMEDIATE</a>
│   │
│   ├── <a href="#n8-1">8.1 Partitioning</a>
│   │   ├── <a href="#n8-1-1">Logical Partitions</a>
│   │   ├── <a href="#n8-1-2">Physical Partitions</a>
│   │   ├── <a href="#n8-1-3">Partition Key Selection</a>
│   │   ├── <a href="#n8-1-4">Hierarchical Partition Keys</a>
│   │   ├── <a href="#n8-1-5">Hot Partitions</a>
│   │   ├── <a href="#n8-1-6">Cross-Partition Queries</a>
│   │   └── <a href="#n8-1-7">Partitioning Best Practices</a>
│   │
│   ├── <a href="#n8-2">8.2 Indexing</a>
│   │   ├── <a href="#n8-2-1">Automatic Indexing</a>
│   │   ├── <a href="#n8-2-2">Indexing Policies</a>
│   │   ├── <a href="#n8-2-3">Included Paths</a>
│   │   ├── <a href="#n8-2-4">Excluded Paths</a>
│   │   ├── <a href="#n8-2-5">Composite Indexes</a>
│   │   ├── <a href="#n8-2-6">Spatial Indexes</a>
│   │   └── <a href="#n8-2-7">Index Optimization</a>
│   │
│   ├── <a href="#n8-3">8.3 Data Modeling</a>
│   │   ├── <a href="#n8-3-1">Embedded Documents</a>
│   │   ├── <a href="#n8-3-2">Referenced Documents</a>
│   │   ├── <a href="#n8-3-3">Denormalization</a>
│   │   ├── <a href="#n8-3-4">One-to-Many Relationships</a>
│   │   ├── <a href="#n8-3-5">Many-to-Many Relationships</a>
│   │   ├── <a href="#n8-3-6">Data Duplication</a>
│   │   └── <a href="#n8-3-7">Partition-Aware Design</a>
│   │
│   ├── <a href="#n8-4">8.4 Transactions</a>
│   │   ├── <a href="#n8-4-1">ACID Transactions</a>
│   │   ├── <a href="#n8-4-2">Transactional Batch</a>
│   │   ├── <a href="#n8-4-3">Stored Procedures</a>
│   │   ├── <a href="#n8-4-4">Same Partition Transactions</a>
│   │   ├── <a href="#n8-4-5">Optimistic Concurrency</a>
│   │   └── <a href="#n8-4-6">ETag</a>
│   │
│   └── <a href="#n8-5">8.5 Time to Live</a>
│       ├── <a href="#n8-5-1">TTL Configuration</a>
│       ├── <a href="#n8-5-2">Container-Level TTL</a>
│       ├── <a href="#n8-5-3">Item-Level TTL</a>
│       └── <a href="#n8-5-4">Automatic Expiration</a>
│
</pre>

> **Scope:** Cosmos DB for NoSQL only. Examples are independent study fragments; nothing was provisioned, updated, or queried. Policy JSON is a labeled configuration fragment, not a complete ARM template. Before applying a policy, read the current policy and preserve unrelated settings.
>
> **C# fixture:** Modern .NET, `Microsoft.Azure.Cosmos` v3, `Azure.Identity`, and explicit compatible `Newtonsoft.Json` 13.0.4+ dependency. Use the existing sandbox container `orders` with `/tenantId`. Start a fresh deadline for each exercise. In production, reuse the client through DI and select the intended credential; the developer credential below is for authorized local study.

<a id="n8"></a>
# 8. AZURE COSMOS DB INTERMEDIATE

**Simplest Definition:** Intermediate Cosmos design connects data shape, partition routing, indexes, atomic changes, and retention.

**How to Explain in an Interview:** I design these concerns together because they constrain each other. A partition key decides locality and common transaction scope; an index policy supports selected queries while increasing write and storage work. Embedding can simplify an atomic aggregate but must remain bounded. TTL expresses retention rather than exact scheduling. The trade-off is optimizing one operation without harming the larger workload. I measure realistic queries and concurrent updates before accepting a model that merely looks tidy in a diagram.

**Real-World Analogy or Example:** A warehouse layout must account for routing, cataloging, package size, and expiry rules together.

**Implementation Details:** Shared fixture:

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;

string endpoint = Environment.GetEnvironmentVariable("COSMOS_ENDPOINT")
    ?? throw new InvalidOperationException("COSMOS_ENDPOINT is required.");
using var client = new CosmosClient(endpoint, new DefaultAzureCredential());
var database = client.GetDatabase("interview_sandbox");
var container = database.GetContainer("orders");
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
var ct = deadline.Token;
```

Synthetic baseline item:

```json
{
  "id": "order-42",
  "tenantId": "demo",
  "type": "order",
  "status": "open",
  "createdAt": "2026-12-08T10:00:00Z",
  "total": 100,
  "items": [{ "sku": "pen", "quantity": 2 }]
}
```

```mermaid
flowchart LR
    Q[Required reads and writes] --> M[Bounded aggregate model]
    M --> P[Partition and transaction boundary]
    Q --> I[Required indexes]
    M --> T[Retention and TTL]
    P --> V[Load and concurrency verification]
    I --> V
    T --> V
```

---

<a id="n8-1"></a>
## 8.1 Partitioning

**Simplest Definition:** Partitioning distributes items and requests using configured key values.

**How to Explain in an Interview:** I distinguish the logical grouping I control from the physical placement the service manages. A good key supports efficient routing while spreading traffic and data over time. It also shapes transaction boundaries and tenant-growth limits. The trade-off is locality versus distribution: grouping too broadly creates hotspots, while grouping too narrowly can force fan-out for common reads. I evaluate representative tenant sizes, request rates, and future growth instead of choosing a property solely because it has many distinct values.

**Real-World Analogy or Example:** Delivery districts should keep related stops together without assigning nearly the whole city to one driver.

**Implementation Details:** A request option explicitly targets one full logical key.

```csharp
var options = new QueryRequestOptions
{
    PartitionKey = new PartitionKey("demo"),
    MaxItemCount = 20
};
```

For hierarchical keys, use the configured ordered components rather than this single-key fixture.

<a id="n8-1-1"></a>
### Logical Partitions

**Simplest Definition:** A logical partition groups items sharing the same complete partition-key value.

**How to Explain in an Interview:** A logical partition is the routing and common atomicity boundary visible to the application. In a single-level tenant-key container, all of one tenant's items share that boundary. In a hierarchical design, the full key combination defines the logical partition, not just its first component. The trade-off is useful locality versus storage and throughput concentration. Standard logical-partition limits still apply to the full key, so I estimate the largest and busiest key rather than only the average tenant.

**Real-World Analogy or Example:** A depot section groups packages under one complete routing label.

**Implementation Details:** These objects share a logical partition but have different IDs.

```json
[
  { "id": "order-42", "tenantId": "demo", "type": "order" },
  { "id": "audit-42", "tenantId": "demo", "type": "audit" }
]
```

The normal full-key logical-partition storage limit is 20 GB; verify current documented limits and any explicitly enabled exceptions.

<a id="n8-1-2"></a>
### Physical Partitions

**Simplest Definition:** A physical partition is a service-managed storage and throughput placement unit containing logical partitions.

**How to Explain in an Interview:** Cosmos manages physical partitions and their splits as storage or throughput needs grow. I do not assign an item to a particular physical server. More physical capacity does not automatically distribute the work of one hot full logical key across unrelated keys. The trade-off is reduced infrastructure administration versus needing to understand how logical key skew affects available capacity. I inspect partition-level metrics when account totals look healthy but latency or throttling suggests a concentrated workload.

**Real-World Analogy or Example:** A provider adds warehouses automatically, but a single overloaded routing label may still direct work to one area.

**Implementation Details:** Read the container's feed ranges for diagnostic exploration.

```csharp
IReadOnlyList<FeedRange> ranges = await container.GetFeedRangesAsync(ct);
Console.WriteLine($"Observed feed ranges: {ranges.Count}");
```

Feed ranges support routing and parallelism; do not treat their count as a permanent physical-server inventory.

<a id="n8-1-3"></a>
### Partition Key Selection

**Simplest Definition:** Key selection chooses the stable fields that best balance common access patterns and workload distribution.

**How to Explain in an Interview:** I list the important reads, writes, transaction groups, and largest growth units before selecting a key. High cardinality, stability, and even load all matter; a mutable status or monotonically increasing timestamp can be a poor choice despite convenient queries. The trade-off is routing efficiency versus concentration or fan-out. I test worst-case tenants and future retention, not just a uniform sample. Changing a container's key is a migration to a destination, even when managed tooling simplifies the copy.

**Real-World Analogy or Example:** Choose delivery districts based on real routes and population, not just visually equal areas on a map.

**Implementation Details:** A planning record, not a deployable policy:

```json
{
  "candidate": "/tenantId",
  "dominantRead": "list one tenant's recent orders",
  "largestTenantRisk": "may exceed one logical partition",
  "alternativesToTest": ["hierarchical tenant/order key", "bounded tenant/time buckets"]
}
```

<a id="n8-1-4"></a>
### Hierarchical Partition Keys

**Simplest Definition:** Hierarchical keys use an ordered sequence of partition properties and support prefix-aware routing.

**How to Explain in an Interview:** I use hierarchical keys when a broad unit such as a tenant needs to span multiple full logical keys while queries commonly include a prefix. I order components around the actual routing pattern, usually broad to narrow. A prefix is not one full-key transaction boundary, and a low-cardinality first level can still constrain early distribution. The trade-off is more flexible locality versus key complexity. Each complete combination still has normal logical-partition limits, and suffix-only queries may fan out widely.

**Real-World Analogy or Example:** Route by company, then year, then order, rather than expecting an order suffix to identify the whole address.

**Implementation Details:** Properties for a separate, hypothetical hierarchical container; no container is created.

```csharp
var properties = new ContainerProperties
{
    Id = "events",
    PartitionKeyPaths = new List<string> { "/tenantId", "/year", "/month" }
};
var fullKey = new PartitionKeyBuilder()
    .Add("demo").Add(2026).Add(12).Build();
```

A point read needs the full configured key, while supported prefix queries have a broader scope.

<a id="n8-1-5"></a>
### Hot Partitions

**Simplest Definition:** A hot partition receives disproportionate work or data compared with the rest of the container.

**How to Explain in an Interview:** I suspect a hotspot when some requests throttle while total provisioned throughput appears underused. I examine normalized RU consumption by partition range, key skew, large tenants, and repeated updates to one item. The trade-off is that more total throughput may provide temporary relief but cannot repair every full-key bottleneck. I consider changing the model, bucketing, caching safe reads, or distributing writes, while preserving required transactions and avoiding an arbitrary random key that makes every read expensive.

**Real-World Analogy or Example:** Ten checkout counters do not help if every customer must use one specialist counter.

**Implementation Details:** A simple local skew calculation illustrates why average load is misleading.

```csharp
int[] observedRequestsByTenant = [9000, 100, 100, 100];
double busiestShare = (double)observedRequestsByTenant.Max()
    / observedRequestsByTenant.Sum();
Console.WriteLine($"Busiest tenant share: {busiestShare:P1}");
```

Use production metrics and safe identifiers rather than logging raw sensitive keys.

<a id="n8-1-6"></a>
### Cross-Partition Queries

**Simplest Definition:** Cross-partition queries read across more than one logical routing scope.

**How to Explain in an Interview:** Fan-out is sometimes necessary, such as a controlled administrative report, but it should not be accidental on a high-traffic request path. Its cost and latency depend on the partitions visited and the work done, not just returned rows. The trade-off is broad querying flexibility versus distributed execution. I prefer known-key point reads or scoped queries for routine operations and consider maintained views for common alternate lookups. A small TOP does not automatically remove every partition's contribution.

**Real-World Analogy or Example:** Asking every warehouse to search is more coordination than sending a request to one known depot.

**Implementation Details:** This intentionally broad query finds open orders across tenants.

```sql
SELECT TOP 20 c.id, c.tenantId
FROM c
WHERE c.status = "open"
```

For a tenant request, include the authorized tenant and set its key in SDK request options.

<a id="n8-1-7"></a>
### Partitioning Best Practices

**Simplest Definition:** Good partitioning aligns stable routing keys with growth, workload balance, and required transactions.

**How to Explain in an Interview:** I validate a candidate with real cardinality and skew, projected storage, common query shapes, and transaction needs. I include the key in requests whenever it is known and keep tenant authorization separate from caller-supplied values. The trade-off is a deliberate upfront design effort versus expensive migrations later. When a key is structurally misaligned, I evaluate supported Change partition key/container-copy tooling and its limits rather than assuming I can update the key path or patch each item in place.

**Real-World Analogy or Example:** Plan the warehouse's address system before millions of packages depend on it.

**Implementation Details:** Capture a full item address in an application contract.

```csharp
public sealed record OrderAddress(string TenantId, string OrderId);
```

The server validates `TenantId` against the authenticated context before using the address.

---

<a id="n8-2"></a>
## 8.2 Indexing

**Simplest Definition:** Indexes organize document paths so selected queries can avoid unnecessary scanning or support required sorts.

**How to Explain in an Interview:** I view indexing as part of the read/write contract. Broader indexes support more queries but cost storage and write work; narrower policies can break or slow queries that depend on excluded paths. Multi-property sorts need appropriate composites, and spatial operations need suitable spatial indexes. The trade-off is query flexibility versus amplification. I measure representative operations before and after a policy change and wait for index transformation before drawing conclusions about its performance or support.

**Real-World Analogy or Example:** A library catalog saves searches but requires updates whenever books change.

**Implementation Details:** Inspect the existing policy without replacing it.

```csharp
var response = await container.ReadContainerAsync(cancellationToken: ct);
Console.WriteLine(response.Resource.IndexingPolicy.IndexingMode);
Console.WriteLine(response.Resource.IndexingPolicy.IncludedPaths.Count);
```

<a id="n8-2-1"></a>
### Automatic Indexing

**Simplest Definition:** Automatic indexing lets the service maintain indexes as items change according to the policy.

**How to Explain in an Interview:** Default NoSQL containers commonly index document properties automatically with consistent indexing. That helps exploration, but it is not evidence that every query shape has the best index or that every feature uses only the default range index. Writes pay for maintained index entries. The trade-off is convenient query flexibility versus storage and write cost. I keep indexing mode and path selection explicit for important workloads and avoid disabling indexing merely to make a benchmark's writes look faster.

**Real-World Analogy or Example:** Automatically cataloging incoming files helps searches, but the catalog still needs the right categories.

**Implementation Details:** Illustrative indexing-policy fragment:

```json
{
  "automatic": true,
  "indexingMode": "consistent",
  "includedPaths": [{ "path": "/*" }],
  "excludedPaths": [{ "path": "/_etag/?" }]
}
```

This is not a full container definition.

<a id="n8-2-2"></a>
### Indexing Policies

**Simplest Definition:** An indexing policy selects indexed paths, index types, and related behavior for a container.

**How to Explain in an Interview:** I derive policies from supported queries rather than blindly indexing everything or excluding everything. Policies combine included and excluded paths with composite or spatial definitions where needed. Path specificity affects which rule wins, and policy replacement must preserve unrelated settings. The trade-off is efficient writes versus reliable query support. I version the intended policy, review the impact, and monitor transformation progress because a configuration update is not the same as all new indexes being fully ready.

**Real-World Analogy or Example:** A filing policy specifies which fields receive catalog cards and which specialized catalogs are maintained.

**Implementation Details:** This independent opt-in policy indexes only the named query paths.

```json
{
  "automatic": true,
  "indexingMode": "consistent",
  "includedPaths": [
    { "path": "/tenantId/?" },
    { "path": "/status/?" },
    { "path": "/createdAt/?" }
  ],
  "excludedPaths": [{ "path": "/*" }]
}
```

Other business queries need an explicit review before applying such a restrictive policy.

<a id="n8-2-3"></a>
### Included Paths

**Simplest Definition:** Included paths specify properties or subtrees the indexing policy should cover.

**How to Explain in an Interview:** I use included paths to make required search fields explicit, especially in an opt-in policy. A scalar path, subtree wildcard, and array-element path have different syntax. The trade-off is reduced indexing work versus maintaining the query contract as fields evolve. I do not assume a property is indexed because it appears in a projection, and a partition-key path may still need explicit index inclusion in a restrictive policy when queries use it as an indexed filter.

**Real-World Analogy or Example:** Add catalog entries for the fields people actually search.

**Implementation Details:** Snippet from an included-paths array:

```json
{
  "includedPaths": [
    { "path": "/status/?" },
    { "path": "/items/[]/sku/?" }
  ]
}
```

`/?` targets a scalar value; `/[]/` traverses array elements. Merge this fragment into a complete reviewed policy.

<a id="n8-2-4"></a>
### Excluded Paths

**Simplest Definition:** Excluded paths remove selected properties or subtrees from index maintenance.

**How to Explain in an Interview:** I exclude data that is genuinely not queried, such as a large opaque payload, to reduce unnecessary index storage and write work. I verify current and planned filters first because an excluded path can make a query unsupported or force expensive work under specific options. The trade-off is lower write amplification versus less query flexibility. More specific path rules can override broader ones, so I test the full policy rather than reading a single exclusion in isolation.

**Real-World Analogy or Example:** Store sealed attachments without creating a catalog card for every word inside them.

**Implementation Details:** `rawPayload` is a hypothetical separate opaque field, not part of the baseline order query contract.

```json
{
  "includedPaths": [{ "path": "/*" }],
  "excludedPaths": [
    { "path": "/rawPayload/*" },
    { "path": "/_etag/?" }
  ]
}
```

Do not exclude fields used by required sorts or filters without testing the resulting behavior.

<a id="n8-2-5"></a>
### Composite Indexes

**Simplest Definition:** A composite index covers an ordered combination of document paths.

**How to Explain in an Interview:** I add a composite when a required multi-property ORDER BY needs it or metrics justify a supported filter optimization. Path order and sort direction matter. One composite supports its declared directions and the full inverse, not arbitrary partial direction changes. The trade-off is additional write/storage work versus required query support. A cross-partition single-property sort does not need a composite just because it crosses partitions, and I avoid adding redundant inverse composites without a distinct query need.

**Real-World Analogy or Example:** A directory sorted by city and then date is not interchangeable with one sorted by date and then city.

**Implementation Details:** Merge this into the container's indexing policy before relying on the matching sort.

```json
{
  "compositeIndexes": [
    [
      { "path": "/status", "order": "ascending" },
      { "path": "/createdAt", "order": "descending" }
    ]
  ]
}
```

```sql
SELECT c.id, c.status, c.createdAt
FROM c
WHERE c.tenantId = "demo"
ORDER BY c.status ASC, c.createdAt DESC
```

<a id="n8-2-6"></a>
### Spatial Indexes

**Simplest Definition:** Spatial indexes support selected geographic or geometric operations over location data.

**How to Explain in an Interview:** I use a spatial index when the workload actually performs supported distance or containment operations, not just because an item stores two numbers. The JSON geometry shape, coordinate order, and container geospatial configuration must match the query's meaning. The trade-off is specialized query support versus additional indexing and modeling choices. I test points near boundaries and remember that a latitude/longitude pair is not automatically a valid GeoJSON object or a correctly indexed geographic location.

**Real-World Analogy or Example:** A map index supports nearby-store searches that a plain alphabetical address list cannot.

**Implementation Details:** A separate synthetic location and matching policy fragment:

```json
{
  "location": { "type": "Point", "coordinates": [73.8567, 18.5204] }
}
```

```json
{
  "spatialIndexes": [{ "path": "/location/*", "types": ["Point"] }]
}
```

GeoJSON coordinates are longitude, then latitude. Configure the correct geography/geometry mode for the application.

<a id="n8-2-7"></a>
### Index Optimization

**Simplest Definition:** Index optimization matches maintained indexes to measured query needs with minimal unnecessary write work.

**How to Explain in an Interview:** I collect important query shapes and measure their request charges, latency, retrieved documents, and index recommendations. Then I add required composites or remove truly unused paths and repeat the measurements. The trade-off is read performance versus write and storage overhead; a large index is not automatically a good one. I test policy changes with representative data and wait for transformation completion. Query metrics are evidence, not permission to remove security filters or silently change the result contract.

**Real-World Analogy or Example:** Improve the catalog people use instead of creating every possible cross-reference.

**Implementation Details:** Enable index diagnostics for a bounded diagnostic query, not indiscriminately for every production request.

```csharp
var options = new QueryRequestOptions
{
    PartitionKey = new PartitionKey("demo"),
    MaxItemCount = 20,
    PopulateIndexMetrics = true
};
```

Read `IndexMetrics` from the returned page; review diagnostics before sharing them externally.

---

<a id="n8-3"></a>
## 8.3 Data Modeling

**Simplest Definition:** Data modeling chooses document boundaries and relationships around the operations the application needs.

**How to Explain in an Interview:** I start with reads, writes, invariants, and growth rather than normalizing or embedding by reflex. Bounded data read and updated together can fit one document; independently growing data often needs references. Partition choice influences both query cost and atomicity. The trade-off is read convenience versus duplication, contention, and update complexity. A flexible document schema still needs validation and versioning, and I plan how older document shapes remain readable while new application versions are rolled out.

**Real-World Analogy or Example:** Put a purchase's fixed details in one folder, but do not append every future customer interaction to it forever.

**Implementation Details:** A schema version makes evolution explicit.

```json
{
  "id": "order-42",
  "tenantId": "demo",
  "schemaVersion": 1,
  "type": "order",
  "status": "open"
}
```

<a id="n8-3-1"></a>
### Embedded Documents

**Simplest Definition:** Embedding stores related data inside its parent item.

**How to Explain in an Interview:** I embed bounded data that is read together and shares the parent's lifecycle, such as an order's address snapshot or limited lines. This can reduce round trips and allow atomic item updates. The trade-off is item growth, duplication, and write contention. I do not embed an unbounded activity history or assume a large array remains cheap to read and update. I also distinguish a historical snapshot from a live reference that should track later changes elsewhere.

**Real-World Analogy or Example:** An invoice includes the shipping address used for that purchase, even if the customer moves later.

**Implementation Details:** Independent order fragment:

```json
{
  "id": "order-42",
  "tenantId": "demo",
  "shipping": { "city": "Pune", "postalCode": "411001" },
  "items": [{ "sku": "pen", "quantity": 2 }]
}
```

Apply size and count limits during input validation; the standard NoSQL item limit is 2 MB.

<a id="n8-3-2"></a>
### Referenced Documents

**Simplest Definition:** Referencing stores identifiers that point to separately managed items.

**How to Explain in an Interview:** I reference related data when it grows independently, is large, or has its own lifecycle. A useful reference often includes both ID and partition-key information so the application can perform a targeted read. Cosmos NoSQL does not automatically enforce foreign keys or join arbitrary referenced containers. The trade-off is smaller independent items versus extra requests and consistency work. I explicitly define behavior when a referenced item is missing, inaccessible, or has changed since the reference was written.

**Real-World Analogy or Example:** A case folder stores a link to a separately maintained customer record.

**Implementation Details:**

```json
{
  "id": "order-42",
  "tenantId": "demo",
  "customer": { "id": "customer-7", "partitionKey": "demo" }
}
```

Hydrate through a service/repository using authorized context; an arbitrary document link is not proof of access.

<a id="n8-3-3"></a>
### Denormalization

**Simplest Definition:** Denormalization stores derived or duplicated data to make important reads simpler or cheaper.

**How to Explain in an Interview:** I denormalize around measured read patterns, such as storing an order's display summary rather than recomputing it through several requests. I identify the source of truth and whether each copied value is a historical snapshot or a synchronized projection. The trade-off is lower read work versus write amplification and possible staleness. I define update, retry, and reconciliation behavior before creating copies, because a fast read of permanently incorrect data is not a successful optimization.

**Real-World Analogy or Example:** A delivery label repeats the destination from the order so the driver does not open the whole order system.

**Implementation Details:**

```json
{
  "id": "order-42",
  "tenantId": "demo",
  "customerId": "customer-7",
  "customerNameSnapshot": "Demo Customer",
  "summaryVersion": 1
}
```

The `Snapshot` suffix states that later profile edits need not rewrite historical orders.

<a id="n8-3-4"></a>
### One-to-Many Relationships

**Simplest Definition:** One parent relates to several children, either embedded or stored as separate items.

**How to Explain in an Interview:** I decide from child count, growth, lifecycle, and access patterns. A small bounded set of order lines can be embedded; an unlimited stream of comments should usually be separate and paged. Sharing a partition can support local operations but must still distribute growth safely. The trade-off is one-read convenience versus item size and parent contention. I design child lookup and ordering explicitly instead of replacing one unbounded array with an unbounded cross-partition query.

**Real-World Analogy or Example:** A short checklist belongs in a folder; years of correspondence need their own indexed archive.

**Implementation Details:** Separate synthetic comments use a parent-aware key and sortable timestamp.

```json
{
  "id": "comment-8",
  "threadKey": "demo:thread-3",
  "threadId": "thread-3",
  "createdAt": "2026-12-08T10:00:00Z",
  "text": "Synthetic example."
}
```

This is a different hypothetical container partitioned on `/threadKey`.

<a id="n8-3-5"></a>
### Many-to-Many Relationships

**Simplest Definition:** Many-to-many relationships connect multiple items on both sides, such as users and groups.

**How to Explain in an Interview:** I choose a representation around traversal direction and update behavior. A membership document can represent an edge, while separate read projections may support lookups from each side. Large arrays of every related ID can become unbounded and hard to update atomically. The trade-off is efficient direction-specific reads versus duplicate edge data and synchronization. Cosmos NoSQL does not provide a general relational join over those documents, so I plan hydration, authorization, deletion, and reconciliation explicitly.

**Real-World Analogy or Example:** A club needs both a member's groups and a group's members, which are different filing views.

**Implementation Details:** Independent membership-item design:

```json
{
  "id": "membership-user7-group3",
  "tenantId": "demo",
  "userId": "user-7",
  "groupId": "group-3",
  "type": "membership"
}
```

A large tenant may need a more granular key than `/tenantId`; evaluate both traversal workloads.

<a id="n8-3-6"></a>
### Data Duplication

**Simplest Definition:** Data duplication stores more than one copy of a fact or representation.

**How to Explain in an Interview:** Duplication is useful when it has a clear purpose, owner, and freshness contract. A snapshot intentionally preserves history, whereas a materialized view should eventually reflect its source. I include source IDs and versions so consumers can detect stale or repeated changes. The trade-off is faster reads versus storage, writes, and repair work. I do not call two uncontrolled mutable copies a data model; I define which one wins and how failed synchronization is discovered.

**Real-World Analogy or Example:** A photocopy may be a permanent signed record or a working copy that needs updates; those are different contracts.

**Implementation Details:**

```json
{
  "id": "order-summary-42",
  "tenantId": "demo",
  "sourceId": "order-42",
  "sourceVersion": 4,
  "status": "closed"
}
```

A projection consumer should not overwrite version four with a delayed version-three event.

<a id="n8-3-7"></a>
### Partition-Aware Design

**Simplest Definition:** Partition-aware design includes routing and atomicity requirements in the model and application contracts.

**How to Explain in an Interview:** I carry the required key alongside IDs through trusted application boundaries so reads and writes do not need a discovery query. I group data that must change atomically only when that grouping remains bounded and balanced. The trade-off is exposing routing concerns in the design versus predictable operation cost and correctness. I avoid accepting an arbitrary client-provided partition as authorization and do not assume two items with the same tenant prefix share a full hierarchical transaction key.

**Real-World Analogy or Example:** A complete shipping address travels with the parcel instead of being rediscovered at every depot.

**Implementation Details:**

```csharp
public sealed record TenantOrderKey(string TenantId, string Id)
{
    public PartitionKey ToPartitionKey() => new(TenantId);
}
```

This type assumes the chapter's single-level `/tenantId` container.

---

<a id="n8-4"></a>
## 8.4 Transactions

**Simplest Definition:** Transactions group operations so their supported changes commit together or fail together.

**How to Explain in an Interview:** I begin with the invariant and identify the database boundary that can enforce it. For the standard NoSQL mechanisms discussed here, transactional batches and stored procedures operate within one container and full logical partition. Several awaited SDK calls are not automatically a transaction. The trade-off is local atomicity versus partition-model constraints. Cross-service workflows need a different design, such as outbox and compensation, rather than assuming stronger read consistency turns separate writes into one atomic business operation.

**Real-World Analogy or Example:** One cashier can atomically exchange a ticket and receipt at one counter, but two independent offices need a coordinated process.

**Implementation Details:** Construct a batch for one full key; adding operations and executing are separate steps.

```csharp
TransactionalBatch batch =
    container.CreateTransactionalBatch(new PartitionKey("demo"));
```

Always inspect the eventual batch response before reporting success.

<a id="n8-4-1"></a>
### ACID Transactions

**Simplest Definition:** ACID describes atomicity, consistency, isolation, and durability within a supported transaction boundary.

**How to Explain in an Interview:** Atomicity means all included changes commit or none do; isolation controls concurrent observations, and durability preserves committed work under the service contract. Database consistency in ACID means preserving declared invariants, not the same thing as a distributed read consistency level. The trade-off is coordination and scope. In Cosmos NoSQL I design around the supported local transaction boundary, and I explicitly validate business rules rather than assuming the acronym guarantees every application invariant automatically.

**Real-World Analogy or Example:** A receipt and its ledger entry must agree as one accepted transaction.

**Implementation Details:** A local create pair illustrates all-or-nothing behavior if manually executed.

```csharp
using var response = await container.CreateTransactionalBatch(
        new PartitionKey("demo"))
    .CreateItem(new { id = "order-43", tenantId = "demo", type = "order" })
    .CreateItem(new { id = "audit-43", tenantId = "demo", type = "audit" })
    .ExecuteAsync(ct);
if (!response.IsSuccessStatusCode)
    throw new InvalidOperationException($"Batch failed: {response.StatusCode}");
```

An existing ID makes the create fail; it is not an implicit upsert.

<a id="n8-4-2"></a>
### Transactional Batch

**Simplest Definition:** TransactionalBatch sends several supported operations for one partition as an atomic unit.

**How to Explain in an Interview:** I use a batch for a bounded group of operations in one container and full logical partition. It avoids client-side partial commits and can combine creates, patches, or other supported operations. I still check the response because a failed batch is not a successful request merely because no transport exception occurred. The trade-off is efficient atomic changes versus operation-count, payload, time, and partition limits. I also design idempotency around retries when the client cannot determine whether a commit succeeded.

**Real-World Analogy or Example:** Submit one sealed instruction packet that the clerk accepts entirely or rejects entirely.

**Implementation Details:** Conditional update plus append-only outbox item in the same key:

```csharp
var read = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
using var response = await container.CreateTransactionalBatch(
        new PartitionKey("demo"))
    .PatchItem("order-42", [PatchOperation.Set("/status", "closed")],
        new TransactionalBatchPatchItemRequestOptions { IfMatchEtag = read.ETag })
    .CreateItem(new { id = "outbox-order42-close", tenantId = "demo", type = "outbox" })
    .ExecuteAsync(ct);
if (!response.IsSuccessStatusCode)
    throw new InvalidOperationException($"Batch failed: {response.StatusCode}");
```

Publishing that outbox message is separate and must tolerate duplicates.

<a id="n8-4-3"></a>
### Stored Procedures

**Simplest Definition:** Cosmos stored procedures run registered JavaScript transaction logic within one logical partition.

**How to Explain in an Interview:** I consider a stored procedure when server-side conditional logic is necessary and the work fits its execution budget and partition scope. It runs in a constrained database JavaScript environment, not Node.js or a general network client. The application invokes it with the partition key and arguments. The trade-off is server-side atomic logic versus deployment, testing, language, and runtime limits. I handle the API's accepted-work return values and do not assume an unbounded loop can process an entire container.

**Real-World Analogy or Example:** A trusted local clerk can execute a short approved procedure inside one records room.

**Implementation Details:** Illustrative registered procedure body, not executed or registered here:

```javascript
function createOrder(document) {
  var context = getContext();
  var collection = context.getCollection();
  var accepted = collection.createDocument(
    collection.getSelfLink(), document, function (error, created) {
      if (error) throw error;
      context.getResponse().setBody(created.id);
    });
  if (!accepted) throw new Error("Stored procedure execution budget exhausted.");
}
```

The supplied item must match the invocation's partition.

<a id="n8-4-4"></a>
### Same Partition Transactions

**Simplest Definition:** These transactions require every operation to target the same complete logical partition key.

**How to Explain in an Interview:** I verify the full key value, not just a shared account, database, or tenant prefix. Two hierarchical items with the same tenant but different later components do not share one full-key batch boundary. The trade-off is grouping related changes atomically versus concentrating data and load. If the required invariant naturally crosses that boundary, I reconsider aggregate design or use an explicit distributed workflow instead of pretending that separate writes become atomic because they run in one repository method.

**Real-World Analogy or Example:** Two documents must be in the same locked transaction room, not merely in the same building.

**Implementation Details:** Full hierarchical keys differ despite sharing a tenant.

```csharp
var january = new PartitionKeyBuilder().Add("demo").Add(2026).Add(1).Build();
var february = new PartitionKeyBuilder().Add("demo").Add(2026).Add(2).Build();
Console.WriteLine($"{january} differs from {february}");
```

These are not interchangeable batch keys for the hypothetical hierarchical container.

<a id="n8-4-5"></a>
### Optimistic Concurrency

**Simplest Definition:** Optimistic concurrency rejects a write when the item changed since the version the caller observed.

**How to Explain in an Interview:** I use an ETag precondition for read-modify-write so concurrent updates do not silently overwrite each other. If another writer commits first, the condition fails and the application decides whether to re-read and recompute, ask the user to resolve a conflict, or stop. The trade-off is avoiding long-held locks versus handling conflicts explicitly. Blindly retrying the same stale replacement defeats the purpose; a retry must preserve business semantics and be bounded by a request deadline.

**Real-World Analogy or Example:** An editor can save only if nobody has replaced the draft version they opened.

**Implementation Details:** This preserves unknown fields through the dictionary and checks the observed version.

```csharp
var read = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
read.Resource["status"] = "closed";
await container.ReplaceItemAsync(read.Resource, "order-42",
    new PartitionKey("demo"),
    new ItemRequestOptions { IfMatchEtag = read.ETag }, ct);
```

HTTP 412 is an explicit concurrency outcome, not a reason to report a successful update.

<a id="n8-4-6"></a>
### ETag

**Simplest Definition:** An ETag is an opaque item-version identifier used for conditional operations.

**How to Explain in an Interview:** I obtain the ETag from the SDK response and send it back as an If-Match precondition when protecting a later mutation. It changes when the item changes, but I do not parse it as a timestamp or compare its lexical order. The trade-off is a simple concurrency token versus needing to preserve it through an application's edit workflow. An ETag proves a version, not authorization or a global transaction sequence, and a missing token must not silently disable required concurrency checks.

**Real-World Analogy or Example:** A document revision stamp identifies the exact edition, not the identity of the person allowed to edit it.

**Implementation Details:**

```csharp
var response = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
string observedVersion = response.ETag;
Console.WriteLine($"Version token present: {!string.IsNullOrEmpty(observedVersion)}");
```

Keep tokens opaque when exposing an authorized edit contract.

---

<a id="n8-5"></a>
## 8.5 Time to Live

**Simplest Definition:** TTL tells Cosmos when an item should expire relative to its last modification.

**How to Explain in an Interview:** TTL is a retention mechanism, not a precise job scheduler or authorization system. The container enables TTL and optionally provides a default; an item can override it where enabled. Updating an item resets its last-modified basis. The trade-off is automatic cleanup versus less exact physical-deletion timing and the need to understand inheritance. I use an explicit absolute-expiry check in business/security logic when exact validity matters, and I separately plan backup retention and legal-deletion requirements.

**Real-World Analogy or Example:** A temporary record can have a retention label, but that label is not a security guard or an exact alarm clock.

**Implementation Details:** A not-yet-deployed container definition enables item-specific expiry without a default countdown.

```csharp
var properties = new ContainerProperties("sessions", "/tenantId")
{
    DefaultTimeToLive = -1
};
```

<a id="n8-5-1"></a>
### TTL Configuration

**Simplest Definition:** TTL configuration chooses whether expiry is disabled, enabled without a default, or enabled with a default duration.

**How to Explain in an Interview:** I distinguish three container states: null or unset disables TTL, minus one enables it without a default expiry, and a positive number sets the default seconds. Item values matter only when the container enables TTL. The trade-off is simple centralized retention versus accidental data loss from a broad policy change. I inspect the existing setting, test on synthetic data, and review whether updates extend retention before applying a change to an established container.

**Real-World Analogy or Example:** A records room can have no expiry policy, item-specific expiry labels, or a default rule for every folder.

**Implementation Details:** Read the current setting.

```csharp
var response = await container.ReadContainerAsync(cancellationToken: ct);
int? ttl = response.Resource.DefaultTimeToLive;
Console.WriteLine(ttl.HasValue ? ttl.Value.ToString() : "TTL disabled");
```

Never set zero as a substitute for one of the documented modes.

<a id="n8-5-2"></a>
### Container-Level TTL

**Simplest Definition:** A positive container TTL supplies the default lifetime for items without their own override.

**How to Explain in an Interview:** I use a default when a container has a coherent retention requirement, such as one-day transient sessions. It reduces per-item configuration, but changing it can affect existing items as well as future ones. The countdown uses each item's last modification, not a fixed business creation date. The trade-off is consistency and convenience versus broad impact. I do not place permanent audit records and short-lived cache entries under one default without explicit overrides and a reviewed lifecycle design.

**Real-World Analogy or Example:** A tray labeled keep for one day applies to all unlabeled papers already in it as well as new arrivals.

**Implementation Details:** Definition for a separate hypothetical container, not an update to the shared fixture.

```csharp
var properties = new ContainerProperties("temporary-sessions", "/tenantId")
{
    DefaultTimeToLive = 86400
};
```

Physical deletion remains asynchronous even though expired items stop qualifying for normal queries.

<a id="n8-5-3"></a>
### Item-Level TTL

**Simplest Definition:** An item's `ttl` property overrides the container's default lifetime when TTL is enabled.

**How to Explain in an Interview:** I use per-item TTL for exceptions to a shared retention rule, such as a five-minute challenge in a container without default expiration. A positive value sets seconds, and minus one keeps an item from expiring under an enabled container policy. The trade-off is flexible retention versus more lifecycle states to validate. I remember that updating the item restarts its TTL window, and a client cannot activate TTL simply by writing a ttl field into a container where the feature is disabled.

**Real-World Analogy or Example:** A folder has its own discard-after label that overrides the room's default.

**Implementation Details:** Independent item for a TTL-enabled sandbox container:

```json
{
  "id": "challenge-42",
  "tenantId": "demo",
  "ttl": 300,
  "expiresAt": "2026-12-08T10:05:00Z"
}
```

`expiresAt` is an application contract; enforce it separately when exact validity matters.

<a id="n8-5-4"></a>
### Automatic Expiration

**Simplest Definition:** Automatic expiration removes expired items from query visibility and eventually deletes their stored data.

**How to Explain in an Interview:** I distinguish logical expiry from background physical deletion. Once the TTL has elapsed, normal queries no longer return the expired item, but cleanup timing depends on the service's execution and capacity model. Provisioned accounts use available capacity for cleanup; serverless deletion has its own charged operations. The trade-off is less custom cleanup code versus not using TTL as an exact scheduler or complete erasure guarantee. Backup copies, projections, and external caches have separate retention and deletion policies.

**Real-World Analogy or Example:** An expired pass stops being valid before staff finish shredding the paper copy.

**Implementation Details:** A local check can enforce a business expiry independent of physical cleanup.

```csharp
public static bool IsExpired(
    DateTimeOffset expiresAt, DateTimeOffset now) => now >= expiresAt;
```

This helper does not query TTL state or authorize a user. Test exact-boundary behavior and use a controllable clock for application tests.

**References:** [Partitioning](https://learn.microsoft.com/azure/cosmos-db/partitioning-overview), [hierarchical keys](https://learn.microsoft.com/azure/cosmos-db/hierarchical-partition-keys), [change partition key](https://learn.microsoft.com/azure/cosmos-db/change-partition-key), [indexing policies](https://learn.microsoft.com/azure/cosmos-db/index-policy), [transactional batch](https://learn.microsoft.com/azure/cosmos-db/nosql/transactional-batch), [optimistic concurrency](https://learn.microsoft.com/azure/cosmos-db/nosql/database-transactions-optimistic-concurrency), [TTL](https://learn.microsoft.com/azure/cosmos-db/time-to-live).
