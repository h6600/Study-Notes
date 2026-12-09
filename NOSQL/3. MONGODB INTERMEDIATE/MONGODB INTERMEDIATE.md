Notes are prepared by Harshal Dhake

<pre>
<a href="#n3">3. MONGODB INTERMEDIATE</a>
│   │
│   ├── <a href="#n3-1">3.1 Query Operations</a>
│   │   ├── <a href="#n3-1-1">Filtering</a>
│   │   ├── <a href="#n3-1-2">Sorting</a>
│   │   ├── <a href="#n3-1-3">Projection</a>
│   │   ├── <a href="#n3-1-4">Pagination</a>
│   │   ├── <a href="#n3-1-5">limit()</a>
│   │   ├── <a href="#n3-1-6">skip()</a>
│   │   ├── <a href="#n3-1-7">sort()</a>
│   │   ├── <a href="#n3-1-8">countDocuments()</a>
│   │   └── <a href="#n3-1-9">distinct()</a>
│   │
│   ├── <a href="#n3-2">3.2 Aggregation Framework</a>
│   │   ├── <a href="#n3-2-1">Aggregation Pipeline</a>
│   │   ├── <a href="#n3-2-2">$match</a>
│   │   ├── <a href="#n3-2-3">$project</a>
│   │   ├── <a href="#n3-2-4">$group</a>
│   │   ├── <a href="#n3-2-5">$sort</a>
│   │   ├── <a href="#n3-2-6">$limit</a>
│   │   ├── <a href="#n3-2-7">$skip</a>
│   │   ├── <a href="#n3-2-8">$unwind</a>
│   │   ├── <a href="#n3-2-9">$lookup</a>
│   │   ├── <a href="#n3-2-10">$facet</a>
│   │   ├── <a href="#n3-2-11">$addFields</a>
│   │   └── <a href="#n3-2-12">$count</a>
│   │
│   ├── <a href="#n3-3">3.3 MongoDB Data Modeling</a>
│   │   ├── <a href="#n3-3-1">Embedded Documents</a>
│   │   ├── <a href="#n3-3-2">References</a>
│   │   ├── <a href="#n3-3-3">One-to-One</a>
│   │   ├── <a href="#n3-3-4">One-to-Many</a>
│   │   ├── <a href="#n3-3-5">Many-to-Many</a>
│   │   ├── <a href="#n3-3-6">Embedding vs Referencing</a>
│   │   ├── <a href="#n3-3-7">Schema Validation</a>
│   │   └── <a href="#n3-3-8">Denormalization</a>
│   │
│   ├── <a href="#n3-4">3.4 MongoDB Indexing</a>
│   │   ├── <a href="#n3-4-1">Single-Field Index</a>
│   │   ├── <a href="#n3-4-2">Compound Index</a>
│   │   ├── <a href="#n3-4-3">Multikey Index</a>
│   │   ├── <a href="#n3-4-4">Text Index</a>
│   │   ├── <a href="#n3-4-5">Unique Index</a>
│   │   ├── <a href="#n3-4-6">TTL Index</a>
│   │   ├── <a href="#n3-4-7">Partial Index</a>
│   │   └── <a href="#n3-4-8">Index Performance</a>
│   │
│   └── <a href="#n3-5">3.5 MongoDB Transactions</a>
│       ├── <a href="#n3-5-1">Atomic Operations</a>
│       ├── <a href="#n3-5-2">Multi-Document Transactions</a>
│       ├── <a href="#n3-5-3">Sessions</a>
│       ├── <a href="#n3-5-4">Read Concern</a>
│       ├── <a href="#n3-5-5">Write Concern</a>
│       └── <a href="#n3-5-6">Transaction Best Practices</a>
│
</pre>

<a id="n3"></a>
# 3. MONGODB INTERMEDIATE

**Simplest Definition:** Intermediate MongoDB work connects queries, document design, indexes, and consistency guarantees.

**How to Explain in an Interview:** I start with the access patterns rather than translating relational tables mechanically. Documents should keep related, bounded data together, queries should return only what the caller needs, and indexes should support the important filters and ordering. I then choose consistency deliberately: updating one document is atomic, while coordinating several documents may require a transaction. The trade-off is that more indexes, duplication, and stronger coordination all increase write cost or operational complexity.

**Real-World Analogy or Example:** A checkout service reads order summaries quickly but protects stock changes separately.

**Implementation Details:** Documentation examples only; nothing here is executed. Baseline: MongoDB Server 7.0+ and mongosh 2.x; transactions require a replica set or sharded deployment, not a standalone server. All shell examples use the following disposable, explicitly named sandbox and BSON types. Writes and index builds are opt-in sandbox exercises; do not point this setup at production. Run this fixture once before examples; individual examples illustrate alternatives and need not be run sequentially.

```javascript
var db = db.getSiblingDB("interview_sandbox");
var customerId = ObjectId("650000000000000000000001");
var orderId = ObjectId("650000000000000000000101");
db.customers.updateOne({_id: customerId},
  {$setOnInsert: {name: "Mira", tier: "gold"}}, {upsert: true});
db.orders.updateOne({_id: orderId}, {$setOnInsert: {
  tenantId: "demo", customerId, status: "paid", total: NumberDecimal("40.00"),
  createdAt: ISODate("2025-01-01T10:00:00Z"),
  items: [{sku: "BOOK", quantity: 2, price: NumberDecimal("20.00")}],
  tags: ["education"], shipping: {city: "Pune"}, version: 1
}}, {upsert: true});
db.inventory.updateOne({_id: "BOOK"},
  {$setOnInsert: {available: 10}}, {upsert: true});
db.orders.find({tenantId: "demo"}, {_id: 1, total: 1}).limit(5);
```

Queries may return different values after a write exercise. Empty results are valid. Explain plans and latency depend on actual data distribution; one fixture document cannot establish performance.

---

<a id="n3-1"></a>
## 3.1 Query Operations

**Simplest Definition:** Query operations select, shape, order, and bound documents returned by MongoDB.

**How to Explain in an Interview:** A useful query is more than a filter. I identify the tenant and business predicate, choose an explicit projection, define a deterministic order, and cap the result count. Those choices become an index design problem, not just syntax. Returning fewer fields saves network and deserialization work, but only a covered query avoids fetching documents altogether. I also distinguish an empty result from an error and avoid materializing an unlimited collection in application memory.

**Real-World Analogy or Example:** An order-history screen needs twenty summaries, not every full order.

**Implementation Details:** Uses the root fixture. A maximum execution time limits server work, not an entire distributed application deadline.

```javascript
db.orders.find(
  {tenantId: "demo", status: "paid"},
  {_id: 1, createdAt: 1, total: 1}
).sort({createdAt: -1, _id: -1}).limit(20).maxTimeMS(1500);
```

<a id="n3-1-1"></a>
### Filtering

**Simplest Definition:** Filtering describes which documents satisfy a predicate.

**How to Explain in an Interview:** MongoDB filters can combine equality, ranges, logical operators, and conditions inside arrays. I pay particular attention to BSON types and array semantics. An ObjectId is not equal to its hexadecimal string, and separate predicates on array fields can accidentally match different elements. When conditions must describe the same item, I use element matching. For externally supplied filters, I accept typed business inputs and build the predicate myself instead of forwarding arbitrary operator documents.

**Real-World Analogy or Example:** Find orders with one BOOK line whose quantity is at least two.

**Implementation Details:** `$elemMatch` binds both conditions to one array element. Missing fields and explicit null require deliberate treatment.

```javascript
db.orders.find({
  tenantId: "demo",
  items: {$elemMatch: {sku: "BOOK", quantity: {$gte: 2}}},
  customerId: ObjectId("650000000000000000000001")
}, {_id: 1, items: 1}).limit(20);
```

<a id="n3-1-2"></a>
### Sorting

**Simplest Definition:** Sorting orders matching documents by one or more fields.

**How to Explain in an Interview:** I treat sorting as part of the API contract. If two orders share a timestamp, sorting only by that timestamp does not define their relative order, so I add a unique tie-breaker. An index can supply the requested order when its key order and preceding equality predicates align. Otherwise MongoDB may perform a blocking sort, increasing memory and latency. Collation also matters because text ordering must agree with the index used by the query.

**Real-World Analogy or Example:** A receipt list orders by purchase time, then receipt identifier.

**Implementation Details:** Direction `-1` means descending. This compound index supports the tenant equality and requested order.

```javascript
db.orders.createIndex({tenantId: 1, createdAt: -1, _id: -1});
db.orders.find({tenantId: "demo"})
  .sort({createdAt: -1, _id: -1}).limit(20);
```

<a id="n3-1-3"></a>
### Projection

**Simplest Definition:** Projection controls which fields appear in query results.

**How to Explain in an Interview:** I use projections to make result shapes intentional and avoid transferring fields the client does not need. Inclusion projections name the fields to keep; exclusion projections name those to remove. Apart from the identifier exception, I do not mix the two styles. A projection reduces payload size, but does not automatically mean less storage access. For a covered query, every required predicate and returned field must be available from a suitable index.

**Real-World Analogy or Example:** A dispatch list reveals the shipping city without returning customer or payment details.

**Implementation Details:** `_id` is included by default; suppress it explicitly when appropriate. Projection is not authorization.

```javascript
db.orders.find({tenantId: "demo"}, {
  _id: 0, status: 1, total: 1, "shipping.city": 1
}).limit(20);
```

<a id="n3-1-4"></a>
### Pagination

**Simplest Definition:** Pagination divides a result set into bounded pages.

**How to Explain in an Interview:** For small administrative lists, offset pagination is simple. For deep order histories, I prefer keyset pagination: the next request supplies the last timestamp and identifier, and the query seeks past that pair. This avoids scanning increasingly large offsets. I cap page sizes and include a unique tie-breaker in the ordering. It is not a frozen snapshot across requests, so concurrent inserts, updates to sort fields, and deletions still need documented API semantics.

**Real-World Analogy or Example:** Continue a delivery timeline after the last visible event instead of recounting every preceding event.

**Implementation Details:** Cursor values below come from the root fixture; validate any decoded client cursor and bind it to its tenant/filter.

```javascript
var lastTime = ISODate("2025-01-01T10:00:00Z");
var lastId = ObjectId("650000000000000000000101");
db.orders.find({tenantId: "demo", $or: [
  {createdAt: {$lt: lastTime}},
  {createdAt: lastTime, _id: {$lt: lastId}}
]}).sort({createdAt: -1, _id: -1}).limit(20);
```

<a id="n3-1-5"></a>
### limit()

**Simplest Definition:** `limit()` caps how many documents a cursor returns.

**How to Explain in an Interview:** I use limits as a resource boundary, not just a user-interface preference. They bound the returned document count, but an inefficient filter or blocking sort may still inspect many documents before producing those results. For a predictable first page, I combine the limit with a defined sort and an appropriate index. I validate requested sizes carefully because a zero limit means no limit, which is the opposite of an empty page.

**Real-World Analogy or Example:** A dashboard asks for ten recent orders rather than loading the full archive.

**Implementation Details:** Reject invalid sizes; do not silently turn zero into an unlimited query.

```javascript
var requestedSize = 10;
if (!Number.isInteger(requestedSize) || requestedSize < 1 || requestedSize > 100)
  throw new Error("Page size must be an integer from 1 to 100");
db.orders.find({tenantId: "demo"}).sort({_id: -1}).limit(requestedSize);
```

<a id="n3-1-6"></a>
### skip()

**Simplest Definition:** `skip()` omits a number of matching documents before returning results.

**How to Explain in an Interview:** Skip is convenient when a user needs numbered pages and the data set is modest. The important limitation is that the server generally must advance past the skipped entries, so a deep offset becomes progressively more expensive. I always pair skip with stable ordering and a bounded limit. Concurrent changes can shift page boundaries and create duplicates or omissions between requests. For large feeds, I replace offsets with a range over an indexed cursor.

**Real-World Analogy or Example:** Jumping to page three of a small support queue is reasonable; jumping to page fifty thousand is costly.

**Implementation Details:** This example intentionally caps offset depth; it does not promise snapshot consistency.

```javascript
var page = 3, size = 20;
if (!Number.isInteger(page) || page < 1 || page > 50)
  throw new Error("Page outside supported range");
db.orders.find({tenantId: "demo"}).sort({_id: 1})
  .skip((page - 1) * size).limit(size);
```

<a id="n3-1-7"></a>
### sort()

**Simplest Definition:** Cursor `sort()` expresses the desired order before a find query is consumed.

**How to Explain in an Interview:** The sort method specifies field precedence and direction. In a compound sort, MongoDB compares the first key, then uses later keys to break ties. I inspect the actual execution plan to verify whether an index supplies that ordering. For a compound index, the sort direction must match the relevant key pattern or its full reverse, subject to equality-prefix rules. Sorting on missing fields or mixed BSON types can surprise consumers expecting a uniform business value.

**Real-World Analogy or Example:** Rank expensive orders first, using their identifiers to make equal totals deterministic.

**Implementation Details:** This is find-cursor syntax, unlike the aggregation `$sort` stage.

```javascript
db.orders.createIndex({tenantId: 1, total: -1, _id: 1});
db.orders.find({tenantId: "demo"}, {_id: 1, total: 1})
  .sort({total: -1, _id: 1}).limit(10);
```

<a id="n3-1-8"></a>
### countDocuments()

**Simplest Definition:** `countDocuments()` counts documents matching a query predicate.

**How to Explain in an Interview:** I choose countDocuments when the business needs a count for a particular filter, rather than a metadata-based estimate of collection size. The count still costs work, especially for broad predicates, so I do not automatically add it to every paginated endpoint. Indexes can reduce that work. A separately executed count and page are not necessarily from the same point in time, so I explain that distinction when users expect an exact, synchronized total.

**Real-World Analogy or Example:** Count paid orders for one tenant before showing a billing summary.

**Implementation Details:** `maxTimeMS` prevents an unrestricted count from running indefinitely. Empty matches produce zero.

```javascript
db.orders.countDocuments(
  {tenantId: "demo", status: "paid"},
  {maxTimeMS: 1500}
);
```

<a id="n3-1-9"></a>
### distinct()

**Simplest Definition:** `distinct()` returns unique values of a field among matching documents.

**How to Explain in an Interview:** Distinct is useful for a small filter menu, such as the statuses present in a tenant's orders. On array fields, individual elements contribute values rather than the array being treated as one scalar. I avoid using it for high-cardinality exports because the command returns a single result subject to BSON size limits. A grouping pipeline with a cursor is a better fit for larger result sets, and useful indexes still matter for filtering.

**Real-World Analogy or Example:** Populate a status dropdown from actual order states without downloading each order.

**Implementation Details:** The fixture has one status and one tag; real cardinality must be assessed separately.

```javascript
db.orders.distinct("status", {tenantId: "demo"}, {maxTimeMS: 1500});
db.orders.distinct("tags", {tenantId: "demo"}, {maxTimeMS: 1500});
```

---

<a id="n3-2"></a>
## 3.2 Aggregation Framework

**Simplest Definition:** Aggregation transforms document streams through ordered processing stages.

**How to Explain in an Interview:** I use aggregation when an answer needs grouping, calculated fields, joins, or several transformations that belong near the data. A pipeline passes each stage's output to the next, so stage ordering affects both meaning and performance. I reduce input early when semantics permit, watch stages that expand arrays or hold groups in memory, and inspect explain output. The framework is powerful, but it does not make an unindexed scan or an oversized result inexpensive.

**Real-World Analogy or Example:** A revenue report filters paid orders, groups by status, and returns totals.

**Implementation Details:** Root fixture totals are Decimal128, avoiding binary floating-point money calculations.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo", status: "paid"}},
  {$group: {_id: "$status", revenue: {$sum: "$total"}, orders: {$sum: 1}}},
  {$sort: {revenue: -1}}
], {maxTimeMS: 2000});
```

<a id="n3-2-1"></a>
### Aggregation Pipeline

**Simplest Definition:** A pipeline is a sequence of stages that consume and produce documents.

**How to Explain in an Interview:** I think of a pipeline as a data-flow program, not a list of independent clauses. A projection can remove a field needed later, an unwind can multiply rows, and moving a limit before a group can change the answer. I track the shape and approximate cardinality after each stage. The optimizer can rearrange some operations safely, but I still express the business semantics clearly and verify expensive stages against representative data and indexes.

**Real-World Analogy or Example:** An assembly line narrows orders, extracts totals, then calculates one summary.

**Implementation Details:** `$project` preserves `total` for the following group; limiting before this group would calculate a sample, not the full total.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$project: {_id: 0, total: 1}},
  {$group: {_id: null, averageOrder: {$avg: "$total"}, count: {$sum: 1}}}
], {maxTimeMS: 2000});
```

<a id="n3-2-2"></a>
### $match

**Simplest Definition:** `$match` keeps only documents satisfying a filter inside a pipeline.

**How to Explain in an Interview:** Match usually belongs early because reducing the input decreases later sorting, grouping, and joining work. An initial match can use suitable collection indexes, much like a find predicate. However, a condition on a computed field cannot be moved ahead of the stage that creates it. I distinguish ordinary field predicates from aggregation expressions and preserve tenant restrictions explicitly. The goal is to discard irrelevant documents without changing what the pipeline is supposed to calculate.

**Real-World Analogy or Example:** Only this year's paid orders should enter a revenue calculation.

**Implementation Details:** This date predicate uses BSON dates and a half-open interval to avoid end-of-day precision mistakes.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo", status: "paid", createdAt: {
    $gte: ISODate("2025-01-01T00:00:00Z"),
    $lt: ISODate("2026-01-01T00:00:00Z")
  }}},
  {$count: "paidOrders"}
], {maxTimeMS: 1500});
```

<a id="n3-2-3"></a>
### $project

**Simplest Definition:** `$project` reshapes documents and can calculate new fields.

**How to Explain in an Interview:** Projection in aggregation can do more than hide fields: it can rename values and build expressions for an explicit output contract. I use it to create report or API shapes while keeping numeric types intentional. I avoid accidentally deleting fields that later stages need and remember that a missing source field is not always equivalent to zero. Although projection reduces output width, an early projection is not a substitute for selective filtering or a suitable index.

**Real-World Analogy or Example:** Produce a receipt summary that labels an internal identifier as orderId.

**Implementation Details:** `$size` needs an array; `$ifNull` supplies one for missing or null `items`, not incorrectly typed scalars.

```javascript
db.orders.aggregate([
  {$match: {_id: orderId}},
  {$project: {_id: 0, orderId: "$_id", total: 1,
    lineCount: {$size: {$ifNull: ["$items", []]}}}}
], {maxTimeMS: 1500});
```

<a id="n3-2-4"></a>
### $group

**Simplest Definition:** `$group` combines documents sharing a key and calculates accumulator results.

**How to Explain in an Interview:** Group changes the unit of output from individual documents to one document per group key. I choose that key from the business question and use accumulators such as sum or average. Grouping can be memory-intensive because the server may retain state for many distinct keys. I avoid pushing entire documents into unbounded arrays and do not assume group output is ordered. If a report needs ranked results, I explicitly sort after calculating its aggregates.

**Real-World Analogy or Example:** Combine all orders per customer into a spend summary.

**Implementation Details:** Large blocking stages may spill where permitted; disk use does not remove final document-size limits.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$group: {_id: "$customerId", spent: {$sum: "$total"}, orders: {$sum: 1}}},
  {$sort: {spent: -1, _id: 1}},
  {$limit: 20}
], {allowDiskUse: true, maxTimeMS: 2000});
```

<a id="n3-2-5"></a>
### $sort

**Simplest Definition:** `$sort` orders the document stream within an aggregation.

**How to Explain in an Interview:** A pipeline sort may use an index when it occurs early enough and the preceding stages preserve the necessary access path. Sorting calculated group totals normally requires a blocking sort because those values do not exist in the source index. I add deterministic tie-breakers when a limit or pagination follows. Sort can consume significant memory; allowing disk spill can prevent a memory error for eligible stages, but it may add latency and does not fix a bad pipeline.

**Real-World Analogy or Example:** Sort calculated customer totals to produce a leaderboard.

**Implementation Details:** Here sorting after grouping is semantically necessary; sorting original orders would not rank customer spend.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$group: {_id: "$customerId", spend: {$sum: "$total"}}},
  {$sort: {spend: -1, _id: 1}},
  {$limit: 5}
], {allowDiskUse: true, maxTimeMS: 2000});
```

<a id="n3-2-6"></a>
### $limit

**Simplest Definition:** `$limit` passes at most a specified positive number of documents onward.

**How to Explain in an Interview:** Limit is useful for top results and for protecting downstream work, but its placement changes semantics. Before grouping, it restricts the source sample; after grouping and sorting, it returns the top groups. I define the order before claiming something is the latest or greatest. MongoDB can optimize some adjacent sort-and-limit combinations to retain fewer candidates, yet a limit alone does not guarantee that the server examines only that many input documents.

**Real-World Analogy or Example:** Select five newest orders, not five arbitrary orders later sorted by date.

**Implementation Details:** Unlike cursor `limit(0)`, aggregation `$limit` requires a positive integer.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$sort: {createdAt: -1, _id: -1}},
  {$limit: 5},
  {$project: {_id: 1, createdAt: 1, total: 1}}
], {maxTimeMS: 1500});
```

<a id="n3-2-7"></a>
### $skip

**Simplest Definition:** `$skip` discards a specified number of documents at its point in a pipeline.

**How to Explain in an Interview:** Pipeline skip is an offset operation, so I use it only after establishing the intended order. A skip before a group discards source records, while a skip after grouping paginates summaries; those are different business questions. Deep offsets still create work even when a small limit follows. For frequently accessed large lists, I prefer a seek predicate before the sort, and I document that ordinary paginated requests do not share a single snapshot.

**Real-World Analogy or Example:** A small report's second page skips its first twenty sorted summaries.

**Implementation Details:** The offset below is fixed and bounded; validate a client-supplied offset before constructing the pipeline.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$sort: {createdAt: -1, _id: -1}},
  {$skip: 20},
  {$limit: 20}
], {maxTimeMS: 1500});
```

<a id="n3-2-8"></a>
### $unwind

**Simplest Definition:** `$unwind` emits a separate document for each element of an array.

**How to Explain in an Interview:** Unwind is how I move from order-level analysis to line-item analysis. Each emitted document retains the order fields but contains one array element, so summing the order total afterward would double-count multi-line orders. By default, empty, missing, or null arrays do not contribute ordinary output documents. I choose preservation options deliberately and estimate the expansion factor, because a large array can multiply the workload for every later stage in the pipeline.

**Real-World Analogy or Example:** Turn each receipt into its purchased lines to count units per SKU.

**Implementation Details:** The result counts item quantities, not orders; enforce array and numeric types through validation.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$unwind: "$items"},
  {$group: {_id: "$items.sku", units: {$sum: "$items.quantity"}}},
  {$sort: {units: -1, _id: 1}},
  {$limit: 20}
], {maxTimeMS: 2000});
```

<a id="n3-2-9"></a>
### $lookup

**Simplest Definition:** `$lookup` adds related documents from another collection as an array.

**How to Explain in an Interview:** Lookup supports server-side relationships when embedding is not appropriate. I treat it as a join with cost, not as evidence that document design no longer matters. The foreign join field should have a useful index, and both sides must use compatible BSON types. I inspect the fan-out and project only needed fields. An unmatched relationship gives an empty array, so a later unwind must explicitly preserve it if the original document should remain visible.

**Real-World Analogy or Example:** Enrich an order with the current customer name rather than duplicating that name everywhere.

**Implementation Details:** The root fixture uses ObjectId on both sides; the foreign `_id` index already exists.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$limit: 20},
  {$lookup: {from: "customers", localField: "customerId",
    foreignField: "_id", as: "customer"}},
  {$project: {_id: 1, total: 1, "customer.name": 1}}
], {maxTimeMS: 2000});
```

<a id="n3-2-10"></a>
### $facet

**Simplest Definition:** `$facet` runs multiple subpipelines over the same incoming document stream.

**How to Explain in an Interview:** I use facet when one filtered input needs several bounded views, such as a page of results and a count. Each branch receives the same incoming documents, but branches do not feed one another. It can reduce application round trips, yet an exact count still processes the qualifying input. Facet has important memory and output limits; allowing disk use does not remove its own limit. I keep branch outputs small and avoid collecting an entire collection into arrays.

**Real-World Analogy or Example:** One search response contains twenty orders and a matching-total box.

**Implementation Details:** `$facet` has a 100 MB stage result limit and the final document remains subject to 16 MiB. No matches makes `total` an empty array.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo"}},
  {$sort: {createdAt: -1, _id: -1}},
  {$facet: {
    page: [{$limit: 20}, {$project: {_id: 1, total: 1}}],
    total: [{$count: "value"}]
  }}
], {maxTimeMS: 2000});
```

<a id="n3-2-11"></a>
### $addFields

**Simplest Definition:** `$addFields` adds or replaces fields while retaining other fields.

**How to Explain in an Interview:** AddFields is useful when a pipeline needs a calculated value without rebuilding the complete document shape. It leaves existing fields in place unless I reuse a field name, in which case that value is replaced in the output stream. It does not update stored documents by itself. I use expressions with explicit handling for missing values and correct numeric types. If the final response should expose only a few fields, I still finish with a projection.

**Real-World Analogy or Example:** Attach a display label indicating whether an order qualifies as high value.

**Implementation Details:** `$set` is an alias in aggregation; neither stage persists changes without an explicit write stage.

```javascript
db.orders.aggregate([
  {$match: {_id: orderId}},
  {$addFields: {highValue: {$gte: ["$total", NumberDecimal("100.00")]}}},
  {$project: {_id: 1, total: 1, highValue: 1}}
], {maxTimeMS: 1500});
```

<a id="n3-2-12"></a>
### $count

**Simplest Definition:** `$count` replaces the incoming stream with a document containing its document count.

**How to Explain in an Interview:** Count measures the documents at its position in the pipeline, which may no longer correspond to source records. After unwind it can count line items; after group it can count groups. I place it according to the actual question and normalize the empty-input case in application code because the stage returns no document rather than a zero-valued one. A count after a limit is intentionally capped and must not be presented as the full matching total.

**Real-World Analogy or Example:** Count the number of item lines in paid orders rather than the number of orders.

**Implementation Details:** The fixture produces one item line, regardless of its quantity of two.

```javascript
db.orders.aggregate([
  {$match: {tenantId: "demo", status: "paid"}},
  {$unwind: "$items"},
  {$count: "itemLines"}
], {maxTimeMS: 1500});
```

---

<a id="n3-3"></a>
## 3.3 MongoDB Data Modeling

**Simplest Definition:** Document modeling organizes data around access patterns and lifecycle boundaries.

**How to Explain in an Interview:** I model from reads, writes, cardinality, and ownership. Data read together and updated together can be embedded when its growth is bounded. Independently managed or highly shared data usually deserves references. I also identify which invariants fit inside one document, because that gives atomic updates without a multi-document transaction. The trade-off is balancing read locality against duplication, document growth, and synchronization work rather than seeking a universally normalized or universally embedded schema.

**Real-World Analogy or Example:** An order stores its purchased lines and shipping snapshot but references the customer account.

**Implementation Details:** BSON documents have a 16 MiB limit. Bound arrays in business rules; this query inspects a known order shape.

```javascript
db.orders.find({_id: orderId}, {
  _id: 1, customerId: 1, items: 1, shipping: 1
}).limit(1);
```

<a id="n3-3-1"></a>
### Embedded Documents

**Simplest Definition:** Embedded documents store related objects inside their owning document.

**How to Explain in an Interview:** Embedding makes a bounded object graph available in one read and lets related changes happen atomically within one document. Shipping details on an order are a good example because they belong to that order's history. I avoid embedding an unlimited activity stream or every child of a high-cardinality relationship. Large documents increase transfer and update costs, and repeated shared data creates consistency obligations. Embedded boundaries should follow business ownership rather than merely the shape of an object-oriented class.

**Real-World Analogy or Example:** An envelope carries its delivery address instead of requiring a separate address lookup.

**Implementation Details:** Dot-path updates preserve other embedded fields; setting the entire `shipping` object replaces it.

```javascript
db.orders.updateOne(
  {_id: orderId, tenantId: "demo"},
  {$set: {"shipping.city": "Mumbai", "shipping.postalCode": "400001"}}
);
```

<a id="n3-3-2"></a>
### References

**Simplest Definition:** A reference stores another document's identifier instead of embedding its data.

**How to Explain in an Interview:** References suit entities that are shared, independently updated, or too numerous to embed safely. They keep documents smaller but introduce another query, a lookup, or application-side assembly. MongoDB does not enforce foreign keys automatically, so I define how missing references, deletion, and orphan cleanup are handled. I also preserve BSON type consistency: storing a customer identifier as a string will not match a customer whose identifier is an ObjectId during a normal equality lookup.

**Real-World Analogy or Example:** Many orders point to one customer account whose current contact details change independently.

**Implementation Details:** This bounded two-query example tolerates a missing order and does not pretend the two reads form a snapshot.

```javascript
var linkedOrder = db.orders.findOne({_id: orderId}, {customerId: 1});
var linkedCustomer = linkedOrder
  ? db.customers.findOne({_id: linkedOrder.customerId}, {name: 1, tier: 1})
  : null;
printjson(linkedCustomer);
```

<a id="n3-3-3"></a>
### One-to-One

**Simplest Definition:** A one-to-one relationship associates at most one related object with each owner.

**How to Explain in an Interview:** For a one-to-one relationship, embedding is often simplest when both values share access, security, and lifecycle requirements. I split the documents when the secondary object is large, rarely read, or governed by different permissions. If I split them, a unique index on the owner's identifier can enforce the at-most-one rule. That still does not guarantee every owner has a corresponding detail document, so required existence remains an application or transactional invariant.

**Real-World Analogy or Example:** A customer has one separately protected preference document, keyed by customer identifier.

**Implementation Details:** Using the owner's ObjectId as `_id` supplies uniqueness automatically; this is a sandbox upsert.

```javascript
db.customerPreferences.updateOne(
  {_id: customerId},
  {$set: {newsletter: false, language: "en"}},
  {upsert: true}
);
db.customerPreferences.findOne({_id: customerId});
```

<a id="n3-3-4"></a>
### One-to-Many

**Simplest Definition:** One owner can be associated with multiple child objects.

**How to Explain in an Interview:** I choose between an embedded array and referenced children based mainly on cardinality and access. A small, bounded set of order lines fits naturally inside an order. An ever-growing set of customer orders should remain in a separate collection indexed by customer identifier and time. Embedding every child eventually creates document-size and hot-document problems. Referencing spreads writes and supports independent pagination, but the application must assemble relationships and decide how to handle deletion consistency.

**Real-World Analogy or Example:** A customer account links to years of orders without carrying that full history in one document.

**Implementation Details:** The compound index supports a bounded newest-orders lookup.

```javascript
db.orders.createIndex({tenantId: 1, customerId: 1, createdAt: -1, _id: -1});
db.orders.find({tenantId: "demo", customerId})
  .sort({createdAt: -1, _id: -1}).limit(20);
```

<a id="n3-3-5"></a>
### Many-to-Many

**Simplest Definition:** Many-to-many relationships allow multiple entities on both sides to relate.

**How to Explain in an Interview:** Small, bounded relationships can sometimes be represented with identifier arrays, but large many-to-many relationships usually benefit from an edge collection. Each edge stores both identifiers and any relationship attributes, such as a role or enrollment date. A compound unique index prevents duplicate edges, and reverse-direction indexes support the other traversal. This costs an additional query or lookup, yet avoids unbounded arrays and makes relationship lifecycle management explicit instead of synchronizing two ever-growing copies.

**Real-World Analogy or Example:** Students enroll in many courses, and courses contain many students.

**Implementation Details:** Strings here are intentionally business identifiers, unlike the root fixture's ObjectIds.

```javascript
db.enrollments.createIndex({studentId: 1, courseId: 1}, {unique: true});
db.enrollments.createIndex({courseId: 1, studentId: 1});
db.enrollments.updateOne(
  {studentId: "student-demo", courseId: "mongo-101"},
  {$setOnInsert: {joinedAt: new Date()}}, {upsert: true});
db.enrollments.find({courseId: "mongo-101"}).limit(20);
```

<a id="n3-3-6"></a>
### Embedding vs Referencing

**Simplest Definition:** Embedding favors locality; referencing favors independent lifecycles and bounded document size.

**How to Explain in an Interview:** My decision starts with what must be read and changed together, then checks cardinality, update frequency, and historical meaning. An order can reference the current product while embedding the purchased name and price as a historical snapshot. That duplication is intentional rather than a consistency bug. Conversely, duplicating a live customer address into every record creates synchronization work if all copies must stay current. Often the best document design combines references with carefully chosen embedded snapshots.

**Real-World Analogy or Example:** A receipt preserves the purchased title even when the catalog later renames the product.

**Implementation Details:** This update adds a historical line-item snapshot without changing the catalog or growing an unbounded array.

```javascript
db.orders.updateOne(
  {_id: orderId, "items.sku": "BOOK"},
  {$set: {"items.$.purchasedName": "MongoDB Workbook"}}
);
db.orders.find({_id: orderId}, {items: 1, customerId: 1}).limit(1);
```

<a id="n3-3-7"></a>
### Schema Validation

**Simplest Definition:** Schema validation rejects writes that violate configured document rules.

**How to Explain in an Interview:** Flexible schema means documents can evolve, not that every value should be accepted. I use validation for stable invariants such as required fields, BSON types, and allowed states, while the application handles richer business rules and friendly errors. Adding validation to an existing collection requires a migration plan because old documents may not comply. Validation does not create foreign keys or automatically repair historical data, and bypass privileges should be tightly controlled rather than used as routine error recovery.

**Real-World Analogy or Example:** A packing form cannot accept a negative quantity or a text value where a monetary decimal belongs.

**Implementation Details:** Opt-in sandbox collection creation; run once on a fresh name. The monetary BSON type is explicitly decimal.

```javascript
db.createCollection("validatedOrdersDemo", {validator: {$jsonSchema: {
  bsonType: "object", required: ["tenantId", "total"],
  properties: {
    tenantId: {bsonType: "string", minLength: 1},
    total: {bsonType: "decimal", minimum: NumberDecimal("0")}
  }
}}, validationLevel: "strict", validationAction: "error"});
```

<a id="n3-3-8"></a>
### Denormalization

**Simplest Definition:** Denormalization duplicates or precomputes data to make important reads cheaper.

**How to Explain in an Interview:** I denormalize when a measured read path benefits enough to justify extra write work. The key question is whether a copied value is a historical snapshot or a live projection. Snapshots intentionally remain unchanged; live projections need an update strategy, reconciliation, and a documented staleness budget. I also define the authoritative source. Without those decisions, a fast query can produce inconsistent business answers, especially when partial failures leave some duplicated values updated and others unchanged.

**Real-World Analogy or Example:** Store an order's line count for a summary screen while retaining its item array as the source.

**Implementation Details:** An update pipeline recomputes the summary atomically in the same document. Cross-document summaries need separate coordination.

```javascript
db.orders.updateOne({_id: orderId}, [
  {$set: {lineCount: {$size: {$ifNull: ["$items", []]}}}}
]);
db.orders.find({_id: orderId}, {lineCount: 1}).limit(1);
```

---

<a id="n3-4"></a>
## 3.4 MongoDB Indexing

**Simplest Definition:** Indexes maintain ordered access structures that can reduce query work.

**How to Explain in an Interview:** I design indexes from actual filter and sort combinations, then verify the execution plan. An index can reduce examined documents or provide ordering, but it consumes storage and memory and adds maintenance work to writes. More indexes are not automatically better, and a small fixture can mislead performance comparisons. I look at selectivity, compound prefixes, coverage, and the read-to-write mix before keeping an index, especially when several candidates overlap or duplicate existing access paths.

**Real-World Analogy or Example:** An order directory organized by tenant and date avoids reading every receipt.

**Implementation Details:** Index builds change sandbox metadata and can be costly on large collections. No index drops are demonstrated.

```javascript
db.orders.createIndex({tenantId: 1, status: 1, createdAt: -1});
db.orders.find({tenantId: "demo", status: "paid"})
  .sort({createdAt: -1}).limit(20).explain("executionStats");
```

<a id="n3-4-1"></a>
### Single-Field Index

**Simplest Definition:** A single-field index orders entries by one document field.

**How to Explain in an Interview:** A single-field index is a good starting point for a selective equality or range lookup on one field. It can also support forward or reverse traversal for ordering on that field. I do not assume it solves a query involving several predicates and a different sort, because the server may still fetch and filter many candidates. Index usefulness depends on selectivity and workload, while maintaining the index adds overhead to every write that changes the indexed value.

**Real-World Analogy or Example:** Find orders by customer identifier using a directory rather than checking each record.

**Implementation Details:** This index is educational; the compound tenant/customer index may better serve a tenant-scoped production workload.

```javascript
db.orders.createIndex({customerId: 1});
db.orders.find({customerId}, {_id: 1, total: 1})
  .limit(20).explain("executionStats");
```

<a id="n3-4-2"></a>
### Compound Index

**Simplest Definition:** A compound index orders entries by a sequence of fields.

**How to Explain in an Interview:** Field order determines which prefixes are efficient and whether the index can supply a requested sort. I commonly start with equality fields, then consider sort and range requirements, but I validate that heuristic against selectivity and the actual plan. An index beginning with tenant and status is not equivalent to one beginning with creation time. I also consider full reverse traversal, collation, and write cost rather than treating a compound index as a bag of individually indexed fields.

**Real-World Analogy or Example:** A filing cabinet sorted by tenant, then status, then date answers one specific queue efficiently.

**Implementation Details:** The final identifier makes ordering deterministic when timestamps tie.

```javascript
db.orders.createIndex({tenantId: 1, status: 1, createdAt: -1, _id: -1});
db.orders.find({tenantId: "demo", status: "paid"})
  .sort({createdAt: -1, _id: -1}).limit(20)
  .explain("executionStats");
```

<a id="n3-4-3"></a>
### Multikey Index

**Simplest Definition:** MongoDB makes an index multikey when it indexes array values.

**How to Explain in an Interview:** Multikey indexes let a query find documents through values inside arrays. They are useful for tags and embedded item properties, but they have constraints that scalar indexes do not. In particular, a compound multikey index cannot index parallel array fields in the same document. I use element matching when several conditions must apply to the same embedded array element. Large arrays also generate many index entries, increasing index size and the work associated with updates.

**Real-World Analogy or Example:** One order appears under each of its searchable tags.

**Implementation Details:** Only `tags` is an array in this compound key; do not add `items.sku` as a parallel array key.

```javascript
db.orders.createIndex({tenantId: 1, tags: 1});
db.orders.find({tenantId: "demo", tags: "education"})
  .limit(20).explain("executionStats");
```

<a id="n3-4-4"></a>
### Text Index

**Simplest Definition:** A text index supports MongoDB's built-in token-based text search.

**How to Explain in an Interview:** A classic text index is useful for basic word search with language-aware tokenization and relevance scores. It is not the same as substring matching, arbitrary regular expressions, or Atlas Search. I explain the chosen language and stemming behavior because they affect which terms match. A collection can have only one classic text index, although it can include multiple fields. Ranking by text score is explicit, and more advanced analyzers or autocomplete may require a different search feature.

**Real-World Analogy or Example:** Search a small article library for documents about MongoDB indexing.

**Implementation Details:** Separate sandbox collection avoids conflicts with order indexes; fixtures are idempotent.

```javascript
db.articles.updateOne({_id: "demo-index"},
  {$set: {title: "MongoDB indexing", body: "Indexes support selective queries"}},
  {upsert: true});
db.articles.createIndex({title: "text", body: "text"});
db.articles.find({$text: {$search: "MongoDB"}},
  {score: {$meta: "textScore"}, title: 1})
  .sort({score: {$meta: "textScore"}}).limit(10);
```

<a id="n3-4-5"></a>
### Unique Index

**Simplest Definition:** A unique index rejects duplicate indexed key values.

**How to Explain in an Interview:** I use a unique index to enforce identity rules under concurrency, because an application-level check followed by an insert has a race. Compound uniqueness can scope a business key to a tenant. Before adding the index, I inspect existing duplicates and decide how missing or null values should behave. The application still needs to translate duplicate-key errors into a useful conflict response. In sharded collections, unique-index rules are constrained by the shard-key prefix.

**Real-World Analogy or Example:** Two customers in different tenants may share an email, but one tenant cannot register it twice.

**Implementation Details:** Normalize emails consistently before storage; this example demonstrates uniqueness, not complete email identity policy.

```javascript
db.customerAccountsDemo.createIndex(
  {tenantId: 1, normalizedEmail: 1}, {unique: true});
db.customerAccountsDemo.updateOne(
  {tenantId: "demo", normalizedEmail: "mira@example.invalid"},
  {$setOnInsert: {createdAt: new Date()}}, {upsert: true});
```

<a id="n3-4-6"></a>
### TTL Index

**Simplest Definition:** A TTL index schedules automatic removal of expired documents using a date field.

**How to Explain in an Interview:** TTL indexes are useful for temporary sessions and telemetry retention, but expiration is asynchronous rather than an exact deletion deadline. I store a BSON date and use either a relative lifetime or an absolute expiration timestamp. A normal TTL index is single-field, and it is not a substitute for an authorization check: an expired session might still exist before the background cleanup runs. I also consider clock correctness, deletion load, and backup retention when describing the overall lifecycle.

**Real-World Analogy or Example:** Expired demonstration sessions become eligible for background cleanup.

**Implementation Details:** This is an opt-in automatic deletion policy on a dedicated sandbox collection, never the main orders collection.

```javascript
db.expiringSessionsDemo.createIndex({expiresAt: 1}, {expireAfterSeconds: 0});
db.expiringSessionsDemo.updateOne({_id: "demo-session"},
  {$set: {expiresAt: new Date(Date.now() + 3600000)}}, {upsert: true});
db.expiringSessionsDemo.find({
  _id: "demo-session", expiresAt: {$gt: new Date()}
}).limit(1);
```

<a id="n3-4-7"></a>
### Partial Index

**Simplest Definition:** A partial index includes only documents matching its filter expression.

**How to Explain in an Interview:** I use a partial index when an important query targets a subset, such as open orders, and indexing historical documents adds little value. It saves index space and maintenance for excluded records. The query must imply the partial filter for the optimizer to use the index safely; otherwise results could be incomplete. A partial unique index enforces uniqueness only within that subset, so I describe its scope carefully instead of claiming a collection-wide constraint.

**Real-World Analogy or Example:** Maintain a compact directory of unpaid orders while leaving settled history outside it.

**Implementation Details:** The query includes `status: "pending"`, which satisfies the partial predicate; the fixture may return no results.

```javascript
db.orders.createIndex({tenantId: 1, createdAt: 1}, {
  name: "pending_by_tenant_demo",
  partialFilterExpression: {status: "pending"}
});
db.orders.find({tenantId: "demo", status: "pending"})
  .sort({createdAt: 1}).limit(20).explain("executionStats");
```

<a id="n3-4-8"></a>
### Index Performance

**Simplest Definition:** Index performance measures whether index benefits justify their read, write, and storage costs.

**How to Explain in an Interview:** I compare examined keys and documents with the number returned, check for blocking sorts, and test with realistic selectivity. An index scan is not automatically efficient if it scans most of the index and fetches many documents. I also measure writes because each extra index needs maintenance. Explain execution time is useful evidence but not a full benchmark, especially with warm caches or tiny data. I retain indexes based on representative workload benefits rather than a single fast demonstration.

**Real-World Analogy or Example:** A directory is valuable only if finding an entry is cheaper than reading nearly every page.

**Implementation Details:** `executionStats` executes the read; keep its filter bounded. No production hint or index removal is prescribed.

```javascript
var plan = db.orders.find({tenantId: "demo", status: "paid"})
  .sort({createdAt: -1, _id: -1}).limit(20)
  .maxTimeMS(1500).explain("executionStats");
printjson(plan.executionStats);
```

---

<a id="n3-5"></a>
## 3.5 MongoDB Transactions

**Simplest Definition:** Transactions coordinate multiple operations as one commit or rollback unit.

**How to Explain in an Interview:** MongoDB already makes a single-document write atomic, including changes to multiple embedded fields. I add a multi-document transaction only when an invariant genuinely spans documents or collections. Transactions require a replica set or sharded cluster and introduce coordination, retries, and resource costs. I keep them short, use the same session for every participating operation, and avoid external side effects inside retryable callbacks. Read concern, write concern, and read preference remain separate choices rather than one general consistency switch.

**Real-World Analogy or Example:** Reserving stock and recording a separate reservation must either both succeed or neither succeed.

**Implementation Details:** Inspect topology before transaction exercises. `setName` indicates a replica set; `msg: "isdbgrid"` indicates mongos.

```javascript
var topology = db.adminCommand({hello: 1});
printjson({replicaSet: topology.setName, router: topology.msg});
db.inventory.find({_id: "BOOK", available: {$gte: 1}}).limit(1);
```

<a id="n3-5-1"></a>
### Atomic Operations

**Simplest Definition:** A single-document write applies all its changes atomically.

**How to Explain in an Interview:** Atomicity means another observer does not see half of one document's update. For stock decrement, I combine the availability check and decrement in the same update filter and inspect the matched count. Reading first and writing later would introduce a race. Optimistic concurrency similarly includes an expected version in the predicate. None of this makes a multi-document update atomic as a whole; each document can succeed independently unless the operations run within a suitable transaction.

**Real-World Analogy or Example:** A ticket counter sells only when the same protected update finds stock remaining.

**Implementation Details:** Sandbox mutation decrements one item only if available; no read-then-write race.

```javascript
var reservationResult = db.inventory.updateOne(
  {_id: "BOOK", available: {$gte: 1}},
  {$inc: {available: -1}}
);
printjson({reserved: reservationResult.matchedCount === 1});
```

<a id="n3-5-2"></a>
### Multi-Document Transactions

**Simplest Definition:** A multi-document transaction makes several writes commit or abort together.

**How to Explain in an Interview:** I use a transaction when two documents must preserve a shared invariant, such as stock and a reservation record. All participating operations must use collections obtained through the transaction's session. A callback can be retried, so its work must not send email or charge a payment system directly. I check conditional update results and abort on failed business conditions. Transactions provide database coordination, not distributed atomicity with outside services, and they should remain short enough to avoid unnecessary contention.

**Real-World Analogy or Example:** Record a reservation only if its stock decrement succeeds.

**Implementation Details:** Requires the root fixture on a replica set/sharded cluster. Precreate `reservationsDemo` outside the transaction if required by deployment/version policy. No external actions occur in the callback.

```javascript
var txSession = db.getMongo().startSession();
try {
  var txDb = txSession.getDatabase("interview_sandbox");
  await txSession.withTransaction(async () => {
    var changed = await txDb.inventory.updateOne(
      {_id: "BOOK", available: {$gte: 1}}, {$inc: {available: -1}});
    if (changed.matchedCount !== 1) throw new Error("Insufficient stock");
    await txDb.reservationsDemo.insertOne({
      _id: ObjectId(), sku: "BOOK", quantity: 1
    });
  }, {readConcern: {level: "snapshot"},
      writeConcern: {w: "majority"}, readPreference: "primary"});
} finally {
  await txSession.endSession();
}
```

<a id="n3-5-3"></a>
### Sessions

**Simplest Definition:** A session groups related operations and carries transaction or causal-consistency state.

**How to Explain in an Interview:** A session is not itself a transaction. It can support causal ordering across operations, while a transaction is explicitly started or run through a transaction helper. I keep related operations on the same session and close it when the unit of work ends. Causally consistent sessions need appropriate read and write concerns for their documented guarantees, especially when reading from secondaries. I also avoid concurrent operations on one transaction session because drivers do not support parallel transaction work safely.

**Real-World Analogy or Example:** One request writes a preference and then reads it using the same causal context.

**Implementation Details:** Replica-set exercise; root fixture identifies the customer. Majority concerns support causal guarantees here, not universal linearizable reads.

```javascript
var causal = db.getMongo().startSession({causalConsistency: true});
try {
  var sessionDb = causal.getDatabase("interview_sandbox");
  sessionDb.customers.updateOne({_id: customerId},
    {$set: {tier: "gold"}}, {writeConcern: {w: "majority"}});
  sessionDb.runCommand({find: "customers", filter: {_id: customerId},
    limit: 1, readConcern: {level: "majority"}});
} finally {
  causal.endSession();
}
```

<a id="n3-5-4"></a>
### Read Concern

**Simplest Definition:** Read concern controls the visibility and isolation guarantees of a read.

**How to Explain in an Interview:** Read concern answers what data a read may observe, while read preference selects where it runs. Majority reads see majority-committed data, but do not by themselves guarantee the newest real-time value or make every read linearizable. Snapshot concern provides a consistent point-in-time view in supported contexts, including transactions. Linearizable reads have narrower primary-only semantics and latency implications. I choose the weakest guarantee that satisfies the business requirement and combine it with appropriate writes and session behavior.

**Real-World Analogy or Example:** A reporting read avoids values that have not reached majority commitment, while tolerating some freshness delay.

**Implementation Details:** Requires suitable replica-set/sharded deployment. A command cursor may need subsequent batches for larger queries; this one is bounded to one result.

```javascript
db.runCommand({
  find: "orders", filter: {_id: orderId}, limit: 1,
  readConcern: {level: "majority"}, maxTimeMS: 1500
});
```

<a id="n3-5-5"></a>
### Write Concern

**Simplest Definition:** Write concern specifies the acknowledgement required before a write reports success.

**How to Explain in an Interview:** I separate write acknowledgement from read visibility. A majority write waits for the required voting-member acknowledgement under the deployment's rules, improving durability across ordinary failovers, but it does not force all later reads to be current or linearizable. Timeouts are especially important: a write-concern timeout does not prove that the write was undone. I therefore design idempotent operations and reconcile uncertain outcomes rather than blindly repeating a business action that might already have succeeded.

**Real-World Analogy or Example:** A shipping-state change waits for majority acknowledgement before the service confirms it.

**Implementation Details:** Requires a replica set or sharded cluster. `wtimeout` bounds acknowledgement waiting, not the entire operation; inspect write concern errors.

```javascript
db.orders.updateOne(
  {_id: orderId, tenantId: "demo"},
  {$set: {status: "paid"}},
  {writeConcern: {w: "majority", wtimeout: 2000}}
);
```

<a id="n3-5-6"></a>
### Transaction Best Practices

**Simplest Definition:** Good transaction design minimizes scope, contention, and ambiguous side effects.

**How to Explain in an Interview:** I first ask whether a single-document model or conditional update can enforce the invariant more cheaply. If a transaction is necessary, I validate input before entering it, use indexed predicates, keep the callback short, and pass the session consistently. Retryable callbacks must contain database work that remains correct when rerun, not external payments or messages. For integration, I write an outbox record in the transaction and publish afterward with deduplication. Monitoring conflicts and transaction duration is part of the design.

**Real-World Analogy or Example:** A checkout writes an outbox notification alongside its state change, then a separate worker delivers it.

**Implementation Details:** Replica-set/sharded prerequisite. The callback uses a stable event identifier; an actual publisher additionally needs leasing, retries, and consumer deduplication.

```javascript
var eventId = "demo-order-paid-650000000000000000000101";
var outboxSession = db.getMongo().startSession();
try {
  var outboxDb = outboxSession.getDatabase("interview_sandbox");
  await outboxSession.withTransaction(async () => {
    await outboxDb.orders.updateOne({_id: orderId},
      {$set: {status: "paid"}});
    await outboxDb.outboxDemo.updateOne({_id: eventId},
      {$setOnInsert: {type: "OrderPaid", orderId, published: false}},
      {upsert: true});
  }, {writeConcern: {w: "majority"}, readConcern: {level: "snapshot"}});
} finally {
  await outboxSession.endSession();
}
```
