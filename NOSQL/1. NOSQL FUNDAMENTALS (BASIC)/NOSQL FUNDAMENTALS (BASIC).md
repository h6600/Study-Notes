Notes are prepared by Harshal Dhake

<pre>
<a href="#n1">1. NOSQL FUNDAMENTALS (BASIC)</a>
│   │
│   ├── <a href="#n1-1">1.1 Introduction to NoSQL</a>
│   │   ├── <a href="#n1-2">What is NoSQL?</a>
│   │   ├── <a href="#n1-3">Why use NoSQL?</a>
│   │   ├── <a href="#n1-4">SQL vs NoSQL</a>
│   │   ├── <a href="#n1-5">RDBMS vs NoSQL</a>
│   │   ├── <a href="#n1-6">Structured vs Semi-Structured Data</a>
│   │   ├── <a href="#n1-7">Schema vs Schema Flexibility</a>
│   │   └── <a href="#n1-8">Advantages and Disadvantages</a>
│   │
│   ├── <a href="#n1-9">1.2 Types of NoSQL Databases</a>
│   │   ├── <a href="#n1-10">Document Database</a>
│   │   ├── <a href="#n1-11">Key-Value Database</a>
│   │   ├── <a href="#n1-12">Column-Family Database</a>
│   │   └── <a href="#n1-13">Graph Database</a>
│   │
│   ├── <a href="#n1-14">1.3 NoSQL Core Concepts</a>
│   │   ├── <a href="#n1-15">Documents</a>
│   │   ├── <a href="#n1-16">Collections</a>
│   │   ├── <a href="#n1-17">JSON</a>
│   │   ├── <a href="#n1-18">BSON</a>
│   │   ├── <a href="#n1-19">Embedded Documents</a>
│   │   ├── <a href="#n1-20">Arrays</a>
│   │   ├── <a href="#n1-21">Unique Identifiers</a>
│   │   └── <a href="#n1-22">Data Modeling</a>
│   │
│   └── <a href="#n1-23">1.4 Distributed Database Concepts</a>
│       ├── <a href="#n1-24">Horizontal Scaling</a>
│       ├── <a href="#n1-25">Vertical Scaling</a>
│       ├── <a href="#n1-26">Replication</a>
│       ├── <a href="#n1-27">Sharding</a>
│       ├── <a href="#n1-28">Partitioning</a>
│       ├── <a href="#n1-29">CAP Theorem</a>
│       ├── <a href="#n1-30">Consistency Models</a>
│       └── <a href="#n1-31">High Availability</a>
│
</pre>

<a id="n1"></a>
# 1. NOSQL FUNDAMENTALS (BASIC)

**Simplest Definition:** NoSQL describes several nonrelational database families, each optimized around particular data structures and access patterns.

**How to Explain in an Interview:** I start with the workload rather than assuming NoSQL is automatically faster than a relational database. Document, key-value, wide-column, and graph systems organize data differently, so the important questions are what we read together, how we update it, and which guarantees we need. Scaling and flexible records can help, but indexing, duplicated data, and operational complexity still matter. I would compare a concrete access pattern and failure requirement before choosing a product.

**Real-World Analogy or Example:** A catalog may store each product as a document because customers usually request a complete product, not individual table fragments.

**Implementation Details:** Examples are teaching material, not executed here. MongoDB examples require `mongosh` and a disposable local MongoDB server, not a production connection. This fixture uses only three explicit IDs in one sandbox collection; later snippets reuse `people`. Updates can affect subsequent examples; rerun this fixture to restore it. JavaScript configuration objects elsewhere describe design decisions, not executable cluster provisioning.

```javascript
// mongosh, connected only to a disposable local instance.
const lab = db.getSiblingDB("interview_notes_sandbox");
const people = lab.getCollection("fundamentals_people");
[
  { _id: "p1", name: "Asha", age: 28, city: "Pune",
    address: { country: "IN", postalCode: "411001" }, skills: ["mongo", "js"] },
  { _id: "p2", name: "Ben", age: 35, city: "Leeds", skills: ["sql"] },
  { _id: "p3", name: "Chen", age: null, skills: [] }
].forEach(p => people.replaceOne({ _id: p._id }, p, { upsert: true }));
people.find({ _id: { $in: ["p1", "p2", "p3"] } }).limit(3);
```

---

<a id="n1-1"></a>
## 1.1 Introduction to NoSQL

**Simplest Definition:** NoSQL is an approach to persistence that does not require the relational table model.

**How to Explain in an Interview:** I use NoSQL as a family name, not as a promise about transactions or consistency. Some products support rich queries and transactions, while others prioritize simple key lookups or relationship traversal. My introduction would connect the chosen model to one business request, then explain its costs. For example, a profile document can simplify fetching a user, but frequently changing shared information may be better referenced to avoid updating many copied values.

**Real-World Analogy or Example:** A customer profile bundles contact preferences the way an application screen consumes them.

**Implementation Details:** Query an identified profile rather than assuming flexible storage removes query planning. `_id` is indexed by default.

```javascript
people.findOne(
  { _id: "p1" },
  { name: 1, address: 1, skills: 1 }
);
```

<a id="n1-2"></a>
### What is NoSQL?

**Simplest Definition:** NoSQL databases store and retrieve data using models such as documents, keys, wide rows, or graphs.

**How to Explain in an Interview:** NoSQL does not literally mean that a database can never offer a SQL-like language. It means the relational model is not its defining storage abstraction. MongoDB, for instance, exposes BSON documents and collection queries. That makes nested application data natural to store, but it does not eliminate schema decisions or indexes. I would name the database family first because a graph traversal and a key-value lookup solve very different problems despite sharing the NoSQL label.

**Real-World Analogy or Example:** A profile object moves between an application and a document collection without first splitting into several tables.

**Implementation Details:** MongoDB uses its own query document syntax; this is not SQL or Cosmos SQL.

```javascript
people.find(
  { _id: { $in: ["p1", "p2"] }, skills: "mongo" },
  { name: 1, skills: 1 }
).limit(2);
```

<a id="n1-3"></a>
### Why use NoSQL?

**Simplest Definition:** Use NoSQL when its data model and operational behavior match the application's access patterns better than alternatives.

**How to Explain in an Interview:** I would choose NoSQL for a specific advantage, such as storing variable product attributes or distributing a very large key-oriented workload. The business requirement must justify the choice; a small application with complex relational reporting might be simpler on SQL. I would measure typical reads, write rates, record growth, and failure expectations. A useful document model can avoid repeated joins, but denormalization also creates synchronization work when the same fact appears in multiple places.

**Real-World Analogy or Example:** Different sellers can provide different product attributes while customers still retrieve complete product cards.

**Implementation Details:** This bounded, in-memory catalog illustrates variable attributes without claiming a database benchmark.

```javascript
const catalogExamples = [
  { sku: "book-1", kind: "book", attributes: { pages: 320 } },
  { sku: "shirt-1", kind: "shirt", attributes: { size: "M" } }
];
catalogExamples.map(p => ({ sku: p.sku, attributes: p.attributes }));
```

<a id="n1-4"></a>
### SQL vs NoSQL

**Simplest Definition:** SQL is a query language commonly associated with relational databases; NoSQL is a group of database models.

**How to Explain in an Interview:** I separate language from data model when comparing SQL and NoSQL. A relational database is strong at joins, constraints, and many changing reporting questions, while a document database can make aggregate-oriented reads straightforward. Neither label alone determines speed, consistency, or transaction support. I would compare the same workload with realistic indexes and data sizes. MongoDB supports aggregation and transactions, but using it like a relational database without considering document boundaries often loses its main advantages.

**Real-World Analogy or Example:** A SQL selection of people aged at least thirty maps to a MongoDB filter, but join-heavy reporting requires a broader comparison.

**Implementation Details:** Both queries select the same fields conceptually; database schemas and drivers still differ.

```javascript
// SQL equivalent: SELECT name, age FROM People WHERE age >= 30;
people.find(
  { _id: { $in: ["p1", "p2", "p3"] }, age: { $gte: 30 } },
  { _id: 0, name: 1, age: 1 }
).limit(3);
```

<a id="n1-5"></a>
### RDBMS vs NoSQL

**Simplest Definition:** An RDBMS organizes relations with relational constraints; NoSQL systems use other primary organizing models.

**How to Explain in an Interview:** An RDBMS encourages explicit relationships between tables and can enforce foreign keys and other invariants centrally. A document database often places related values inside one aggregate, making a single-record change atomic and a common read cheaper. References between MongoDB documents do not automatically enforce foreign keys. I would choose boundaries around business invariants and update patterns, not just translate each table into a collection. Cross-document transactions are available, but introduce coordination and should serve a genuine requirement.

**Real-World Analogy or Example:** Embedding a shipping-address snapshot preserves the address used for an order, even after the customer moves.

**Implementation Details:** An in-memory order demonstrates intentional duplication and an application-managed reference.

```javascript
const orderExample = {
  _id: "order-example-1",
  customerId: "p1", // Reference: MongoDB does not enforce a foreign key.
  shippingSnapshot: { city: "Pune", postalCode: "411001" },
  lines: [{ sku: "book-1", quantity: 1 }]
};
orderExample.shippingSnapshot;
```

<a id="n1-6"></a>
### Structured vs Semi-Structured Data

**Simplest Definition:** Structured data has a consistent predefined shape; semi-structured data retains identifiable fields while permitting shape variation.

**How to Explain in an Interview:** Semi-structured does not mean structureless. JSON and BSON records still contain names, values, arrays, and nested objects that applications must interpret. One customer may have an address while another has no address field, and a third may explicitly store null. Those states can carry different business meanings. I would document required fields and optional variants, validate important types, and make queries deliberate about absent values rather than treating every record as an arbitrary bag.

**Real-World Analogy or Example:** A registration form always requires an identifier but lets customers omit an optional postal address.

**Implementation Details:** `$exists: false` finds absence, not explicit null. Equality to null matches both null and missing fields.

```javascript
people.find(
  { _id: { $in: ["p1", "p2", "p3"] }, address: { $exists: false } },
  { name: 1, address: 1 }
).limit(3); // Fixture: p2 and p3.
```

<a id="n1-7"></a>
### Schema vs Schema Flexibility

**Simplest Definition:** A schema defines valid data; schema flexibility allows records or versions to differ without requiring identical columns.

**How to Explain in an Interview:** Flexible schema moves some responsibility from table definitions into validation rules, application code, and migration practices. I still define invariants such as a required identifier and a numeric age when age is present. For gradual changes, I might support two documented schema versions while migrating old records. The benefit is easier evolution; the cost is handling mixed shapes during that transition. Without validation and compatibility tests, flexibility becomes inconsistent data rather than useful adaptability.

**Real-World Analogy or Example:** A profile can add optional communication preferences without forcing all old profiles to acquire empty placeholder values.

**Implementation Details:** The aggregation evaluates a validation-like condition without changing collection validators.

```javascript
people.aggregate([
  { $match: { _id: { $in: ["p1", "p2", "p3"] } } },
  { $project: {
    name: 1,
    ageState: { $type: "$age" },
    hasSchemaVersion: { $ne: [{ $type: "$schemaVersion" }, "missing"] }
  } },
  { $limit: 3 }
]);
```

<a id="n1-8"></a>
### Advantages and Disadvantages

**Simplest Definition:** NoSQL offers workload-specific modeling and scaling benefits in exchange for different querying, consistency, and operational trade-offs.

**How to Explain in an Interview:** The advantage I emphasize is matching storage to how the application works, not simply having fewer rules. Embedding can reduce read round trips, and distribution can increase capacity. The disadvantages can include duplicated facts, more complicated cross-record invariants, and operational costs from indexes and replication. These are product-dependent rather than universal limitations. I would support the choice with latency measurements, a clear update strategy, and an explanation of what happens when dependencies or network links fail.

**Real-World Analogy or Example:** A preassembled product card loads quickly, but copied seller details require a refresh policy.

**Implementation Details:** Inspect the plan before adding indexes. `explain("queryPlanner")` does not execute the query to completion.

```javascript
people.find(
  { _id: { $in: ["p1", "p2", "p3"] }, city: "Pune" }
).limit(3).explain("queryPlanner");
```

---

<a id="n1-9"></a>
## 1.2 Types of NoSQL Databases

**Simplest Definition:** The major NoSQL families are document, key-value, column-family, and graph databases.

**How to Explain in an Interview:** I classify databases by the operations their model makes natural. Documents suit aggregate reads with nested fields, key-value stores suit retrieval by a known key, wide-column stores suit partition-oriented rows, and graphs suit relationship traversal. Product boundaries can overlap, so the label is only a starting point. I would describe the dominant query, expected growth, and consistency needs before selecting a family. Supporting every model in one application can also increase operational and integration complexity.

**Real-World Analogy or Example:** A shop might need product documents and relationship recommendations, but not every feature warrants a separate database.

**Implementation Details:** This decision matrix is executable JavaScript data, not a configuration for a particular vendor.

```javascript
const modelChoices = [
  { request: "Load product with attributes", candidate: "document" },
  { request: "Fetch session by token hash", candidate: "key-value" },
  { request: "Read device events by day", candidate: "column-family" },
  { request: "Traverse supplier dependencies", candidate: "graph" }
];
modelChoices.filter(x => x.candidate === "document");
```

<a id="n1-10"></a>
### Document Database

**Simplest Definition:** A document database stores addressable records containing fields, nested objects, and arrays.

**How to Explain in an Interview:** A document database works well when related values are usually retrieved and changed together. MongoDB stores BSON documents, allowing queries on nested fields and arrays rather than only fetching an opaque blob by key. I would keep documents bounded and align them with business aggregates. Embedding every relationship is not a good design: unbounded history, shared mutable facts, and large collections of children may need references or separate documents to control size and write contention.

**Real-World Analogy or Example:** A profile document carries one person's contact address and a small set of skills.

**Implementation Details:** Dot notation accesses embedded fields. MongoDB documents have a 16 MiB BSON size limit.

```javascript
people.find(
  { _id: "p1", "address.country": "IN" },
  { name: 1, "address.postalCode": 1 }
).limit(1);
```

<a id="n1-11"></a>
### Key-Value Database

**Simplest Definition:** A key-value database retrieves a value using a unique key, often with limited querying inside that value.

**How to Explain in an Interview:** I choose a key-value model when the application already knows the lookup key and does not need rich secondary queries for the main path. Session state and cached computed results are typical examples. Simplicity can deliver predictable operations, but key naming, expiration, value size, and hot keys still need design. I would also distinguish a disposable cache from a durable system of record, because eviction or expiration must not silently destroy authoritative business data.

**Real-World Analogy or Example:** A cloakroom ticket maps directly to one stored coat; it does not help search coats by fabric.

**Implementation Details:** This JavaScript `Map` demonstrates the model only; it has no persistence, replication, or automatic expiry.

```javascript
const sessionsExample = new Map();
sessionsExample.set("session-demo-1", {
  userId: "p1", expiresAt: new Date("2030-01-01T00:00:00Z")
});
const sessionExample = sessionsExample.get("session-demo-1");
sessionExample?.userId;
```

<a id="n1-12"></a>
### Column-Family Database

**Simplest Definition:** A column-family or wide-column database groups data by partition keys and often orders rows by clustering keys.

**How to Explain in an Interview:** Wide-column modeling starts with the queries that must be efficient. In systems such as Cassandra, a partition key determines placement and clustering columns determine ordering within a partition. This is different from an analytical columnar database, even though the names sound similar. I would bound each partition, spread writes, and often duplicate data into query-specific tables. Arbitrary joins and filtering across all partitions are not the access pattern this model is designed to make cheap.

**Real-World Analogy or Example:** Device readings are filed by device and day, then arranged by timestamp inside that day's folder.

**Implementation Details:** This bounded JavaScript grouping illustrates the model without requiring Cassandra or executing CQL.

```javascript
const eventExample = {
  deviceId: "sensor-1",
  day: "2030-01-01",
  timestamp: "2030-01-01T10:00:00Z",
  temperature: 21
};
const partitionExample = `${eventExample.deviceId}|${eventExample.day}`;
({ partitionKey: partitionExample, clusteringKey: eventExample.timestamp });
```

<a id="n1-13"></a>
### Graph Database

**Simplest Definition:** A graph database represents entities as nodes and relationships as edges.

**How to Explain in an Interview:** A graph database is useful when relationships are central to the questions, especially when paths have varying depth. Fraud rings, dependency analysis, and recommendation networks are examples. I would compare traversal patterns rather than assume that any data containing relationships requires a graph. A simple known-key lookup may not benefit. Traversals also need bounds, selective starting points, and cycle handling, because a highly connected graph can expand dramatically even when each individual relationship lookup is fast.

**Real-World Analogy or Example:** A dependency graph answers which services indirectly depend on a failed component.

**Implementation Details:** This in-memory one-hop traversal is intentionally bounded; a real graph engine supplies indexing and persistence.

```javascript
const dependenciesExample = [
  { from: "checkout", to: "payments" },
  { from: "checkout", to: "inventory" },
  { from: "payments", to: "ledger" }
];
dependenciesExample
  .filter(edge => edge.from === "checkout")
  .map(edge => edge.to);
```

---

<a id="n1-14"></a>
## 1.3 NoSQL Core Concepts

**Simplest Definition:** Core document concepts include records, collections, typed values, nested data, identity, and workload-driven modeling.

**How to Explain in an Interview:** I explain the core concepts by walking through one aggregate. A collection holds profile documents, each document has an identifier, and BSON preserves values such as dates and numbers alongside nested objects and arrays. The important design question is which values belong in that aggregate. That determines atomic updates, size growth, and common read costs. Flexible fields do not remove the need for stable meanings, validation, indexes, or explicit handling of absent and null values.

**Real-World Analogy or Example:** One profile screen retrieves a name, a bounded address, and a small skills array as a single unit.

**Implementation Details:** Projection limits the returned shape, not the size of the stored source document.

```javascript
people.findOne(
  { _id: "p1" },
  { _id: 1, name: 1, address: 1, skills: 1 }
);
```

<a id="n1-15"></a>
### Documents

**Simplest Definition:** A document is one stored record made of named, typed values.

**How to Explain in an Interview:** A MongoDB document is both a modeling unit and the default atomic update boundary. If a business change fits in one document, MongoDB can change multiple fields together without a multi-document transaction. That is a reason to group related values, but not a reason to keep every related entity in one giant record. I would keep growth bounded, choose clear field types, and avoid dynamic field names when a stable array or object structure is easier to query.

**Real-World Analogy or Example:** Updating a profile's city and postal code together prevents an address from being only half changed.

**Implementation Details:** This update is limited to one known fixture. Changing nested fields preserves other address fields.

```javascript
people.updateOne(
  { _id: "p1" },
  { $set: { city: "Pune", "address.postalCode": "411001" } }
);
```

<a id="n1-16"></a>
### Collections

**Simplest Definition:** A collection is a named group of documents with shared indexes and optional validation rules.

**How to Explain in an Interview:** I treat a collection as a storage and policy boundary, not just a folder of unrelated JSON. Documents may vary, but usually share access patterns, lifecycle rules, and important fields. Indexes and validation apply at collection level, so mixing unrelated workloads can make those policies awkward. Conversely, creating a collection for every individual user can become operationally unwieldy. I would group coherent entities and use explicit tenant or owner fields when the application needs logical separation.

**Real-World Analogy or Example:** Customer profiles share one collection, while high-volume sensor readings have a different retention policy and collection.

**Implementation Details:** Inspect only the sandbox collection's metadata; obtaining a handle alone does not create stored data.

```javascript
lab.getCollectionInfos({ name: "fundamentals_people" });
people.getIndexes();
```

<a id="n1-17"></a>
### JSON

**Simplest Definition:** JSON is a text interchange format with objects, arrays, strings, numbers, booleans, and null.

**How to Explain in an Interview:** JSON is useful for exchanging application data because it is readable and widely supported. It is not the same as BSON, and it has no native date, binary, ObjectId, or separate decimal type. JavaScript numbers also cannot exactly represent every large integer. I would avoid assuming that serializing and parsing ordinary JSON preserves all database types. For MongoDB exports or typed interchange, Extended JSON provides explicit representations, while ordinary APIs may intentionally use simpler string conventions.

**Real-World Analogy or Example:** A public API sends a date as a documented string, but the database may store a native BSON date.

**Implementation Details:** Parsing JSON does not revive date strings automatically; JSON syntax requires quoted property names.

```javascript
const jsonProfileExample = '{"name":"Asha","joinedAt":"2030-01-01T00:00:00Z"}';
const parsedProfileExample = JSON.parse(jsonProfileExample);
({
  value: parsedProfileExample.joinedAt,
  type: typeof parsedProfileExample.joinedAt // "string", not Date
});
```

<a id="n1-18"></a>
### BSON

**Simplest Definition:** BSON is MongoDB's binary document representation with types beyond those available in ordinary JSON.

**How to Explain in an Interview:** BSON carries type information for values such as dates, ObjectIds, binary data, decimal numbers, and integer widths. That lets MongoDB preserve distinctions ordinary JSON cannot express directly. Binary does not mean BSON is always smaller than JSON, because field names and metadata also occupy space. I would choose types deliberately, particularly for money, time, and identifiers, then use a driver or Extended JSON when crossing boundaries so those types do not accidentally become strings or imprecise numbers.

**Real-World Analogy or Example:** A price stored as Decimal128 retains decimal intent instead of relying on binary floating-point approximations.

**Implementation Details:** `EJSON` and BSON constructors are available in `mongosh`; this example performs no write.

```javascript
const bsonExample = {
  _id: ObjectId("65a000000000000000000001"),
  joinedAt: ISODate("2030-01-01T00:00:00Z"),
  price: NumberDecimal("19.99")
};
EJSON.stringify(bsonExample, null, 2, { relaxed: false });
```

<a id="n1-19"></a>
### Embedded Documents

**Simplest Definition:** An embedded document is an object stored inside another document.

**How to Explain in an Interview:** Embedding is useful when a child belongs to one parent, stays reasonably small, and is commonly read or updated with that parent. An address inside a profile is a straightforward example. It reduces coordination and keeps related changes within one atomic document update. I would avoid embedding unbounded event history or heavily shared mutable entities. MongoDB limits each BSON document to sixteen mebibytes, and even smaller growing documents can create write contention or unnecessary transfer costs.

**Real-World Analogy or Example:** Keep a current address inside a profile, but store years of delivery events as separate records.

**Implementation Details:** `$set` on a dotted path preserves siblings; assigning the whole `address` object would replace those siblings.

```javascript
people.updateOne(
  { _id: "p1" },
  { $set: { "address.country": "IN" } }
);
people.findOne({ _id: "p1" }, { address: 1 });
```

<a id="n1-20"></a>
### Arrays

**Simplest Definition:** An array stores an ordered list of values or embedded documents within a document.

**How to Explain in an Interview:** Arrays naturally represent bounded lists such as tags, preferences, or order lines. MongoDB can query elements and build multikey indexes, but I would not use an ever-growing array as an unlimited activity log. Large arrays increase document size and update work. For arrays of objects, predicates on separate dotted paths can match different elements; when several conditions must hold on the same element, I use elemMatch. I also distinguish preserving order from enforcing uniqueness.

**Real-World Analogy or Example:** A person's skills form a small list, while every login attempt belongs in a separate event collection.

**Implementation Details:** `$all` requires both values somewhere in the array; it does not require the array to equal that exact list.

```javascript
people.find(
  { _id: "p1", skills: { $all: ["mongo", "js"] } },
  { name: 1, skills: 1 }
).limit(1);
```

<a id="n1-21"></a>
### Unique Identifiers

**Simplest Definition:** A unique identifier distinguishes one record from all others within its required scope.

**How to Explain in an Interview:** MongoDB requires an immutable id field and normally creates a unique index on it. Applications can provide an identifier or let the driver generate an ObjectId. I would decide whether identity is technical, business-facing, or both, and preserve the same BSON type across reads and writes. A string that resembles an ObjectId is not equal to that ObjectId. In sharded collections, uniqueness enforcement also depends on the shard key and index rules, so scope must be explicit.

**Real-World Analogy or Example:** A customer's internal ID remains stable even when their display name or email changes.

**Implementation Details:** Fixture IDs are strings, deliberately distinct from native ObjectIds.

```javascript
const identityExample = {
  stringId: "65a000000000000000000001",
  nativeId: ObjectId("65a000000000000000000001")
};
people.findOne({ _id: "p1" });
EJSON.stringify(identityExample, null, 2, { relaxed: false });
```

<a id="n1-22"></a>
### Data Modeling

**Simplest Definition:** Data modeling chooses entity boundaries, field types, relationships, and indexes to support business operations.

**How to Explain in an Interview:** I begin with the highest-value reads and the invariants that writes must preserve. Then I decide what to embed, what to reference, and which fields identify and route requests. I estimate document and partition growth rather than just drawing today's sample data. Denormalization can improve reads, but I need an ownership and refresh strategy for every duplicated fact. Finally, I validate the model with representative queries, indexes, and failure cases instead of assuming flexible storage guarantees a good design.

**Real-World Analogy or Example:** A product page embeds a bounded current specification but references a seller whose contact details change independently.

**Implementation Details:** This model separates current state from unbounded review history; references are application-managed.

```javascript
const productModelExample = {
  _id: "product-demo-1",
  sellerId: "seller-demo-1",
  specification: { weightGrams: 250, color: "blue" },
  reviewSummary: { count: 125, average: 4.4 }
};
const reviewModelExample = {
  _id: "review-demo-1", productId: productModelExample._id, rating: 5
};
```

---

<a id="n1-23"></a>
## 1.4 Distributed Database Concepts

**Simplest Definition:** Distributed databases coordinate data placement and access across multiple machines.

**How to Explain in an Interview:** I separate capacity, durability, and availability because adding servers does not improve all three in the same way. Sharding distributes ownership, replication copies data, and coordination determines what clients observe during concurrent work or failures. Networks can delay or lose messages, so timeouts and retry behavior become part of correctness. I would describe a concrete topology, its quorum requirements, and its failure mode before claiming that a distributed design is scalable or highly available.

**Real-World Analogy or Example:** Several branches may own different inventory ranges while also keeping copies for recovery.

**Implementation Details:** This design object distinguishes roles; it does not change a MongoDB deployment.

```javascript
const topologyExample = {
  shards: 2,
  replicaMembersPerShard: 3,
  applicationWrites: "route through mongos",
  failurePlan: "retain a voting majority in each replica set"
};
topologyExample.shards * topologyExample.replicaMembersPerShard;
```

<a id="n1-24"></a>
### Horizontal Scaling

**Simplest Definition:** Horizontal scaling adds machines and distributes work among them.

**How to Explain in an Interview:** Horizontal scaling can increase capacity when the workload can be divided without creating a shared bottleneck. For MongoDB writes, that generally means sharding; adding secondaries alone does not split primary write ownership. I would choose a shard key that balances traffic and supports targeted queries. More machines also mean routing, balancing, network cost, and operational work. A hot tenant or a query that touches every shard can still limit performance even when total hardware capacity looks generous.

**Real-World Analogy or Example:** Adding checkout lanes helps only when customers actually spread across the lanes.

**Implementation Details:** Examine routing-related metadata in a plan when available; this read works without enabling sharding.

```javascript
people.find(
  { _id: { $in: ["p1", "p2"] } },
  { name: 1 }
).limit(2).explain("queryPlanner");
```

<a id="n1-25"></a>
### Vertical Scaling

**Simplest Definition:** Vertical scaling gives an existing machine more CPU, memory, or storage capacity.

**How to Explain in an Interview:** Vertical scaling is often the simplest first step when a database has outgrown one resource. More memory can improve the working-set fit, faster storage can reduce latency, and additional CPU can help suitable queries. It does not repair missing indexes or an inefficient data model. I would first identify the bottleneck, compare cost and headroom, and check whether resizing causes downtime. A larger server still represents one failure boundary unless a separate replication strategy protects availability.

**Real-World Analogy or Example:** Expanding one warehouse makes it hold more stock but does not create another warehouse if it closes.

**Implementation Details:** This capacity calculation is illustrative, not a sizing recommendation; indexes and cache overhead also consume memory.

```javascript
const capacityExample = {
  ramGiB: 32, estimatedHotDataGiB: 12, estimatedHotIndexesGiB: 4
};
({
  estimatedHotGiB: capacityExample.estimatedHotDataGiB +
    capacityExample.estimatedHotIndexesGiB,
  totalRamGiB: capacityExample.ramGiB
});
```

<a id="n1-26"></a>
### Replication

**Simplest Definition:** Replication maintains copies of database data on multiple members.

**How to Explain in an Interview:** MongoDB replica sets usually have a primary that accepts writes and secondaries that replicate the operation history asynchronously. Replication supports failover and can serve selected reads, but secondaries may lag. Write concern controls acknowledgment requirements, and read concern plus read preference influence what a client observes. I would not confuse replicas with a backup: an accidental delete can replicate too. Recovery still needs tested backups, and automatic election requires an eligible member and a voting majority.

**Real-World Analogy or Example:** Multiple synchronized ledgers protect against one office failing, not against everyone copying an incorrect entry.

**Implementation Details:** A topology handshake is read-only. `setName` is absent on a standalone server.

```javascript
const helloExample = lab.runCommand({ hello: 1 });
({
  replicaSet: helloExample.setName ?? "standalone",
  writablePrimary: helloExample.isWritablePrimary,
  knownHosts: helloExample.hosts ?? []
});
```

<a id="n1-27"></a>
### Sharding

**Simplest Definition:** Sharding distributes a collection's data across independent storage partitions hosted by different servers.

**How to Explain in an Interview:** In MongoDB, a sharded cluster uses routers, configuration metadata, and shards that are normally replica sets. The shard key influences data placement, write distribution, and whether a query can target a subset of shards. I would evaluate cardinality, frequency, monotonic growth, and actual filters before choosing it. A hashed key can spread writes but can make range access less targeted. Sharding adds capacity; it does not automatically make every query faster or remove cross-shard coordination costs.

**Real-World Analogy or Example:** Customer records are assigned to different branches, and a directory routes each request to the owning branch.

**Implementation Details:** This proposed design is documentation-as-data only; no `shardCollection` or administrative mutation is performed.

```javascript
const shardDesignExample = {
  namespace: "interview_notes_sandbox.profiles_example",
  candidateKey: { customerId: "hashed" },
  commonFilter: { customerId: "customer-demo-1" },
  concern: "Queries without customerId may scatter across shards"
};
shardDesignExample.candidateKey;
```

<a id="n1-28"></a>
### Partitioning

**Simplest Definition:** Partitioning divides data into subsets according to a placement rule.

**How to Explain in an Interview:** Partitioning is the general concept, while sharding usually means distributing partitions across machines. Range partitioning groups nearby key values, and hash partitioning spreads keys more evenly but weakens range locality. I would choose based on query routing, growth, and hot-key risk rather than just total record count. Time buckets can bound event data, but all current writes may still concentrate in the newest bucket. Retention and repartitioning costs should be part of the original design discussion.

**Real-World Analogy or Example:** Filing events into daily folders controls folder size, but today's folder still receives all today's traffic.

**Implementation Details:** This key function illustrates a bounded time bucket, not MongoDB's internal hash algorithm.

```javascript
function eventBucketExample(deviceId, timestamp) {
  return `${deviceId}:${timestamp.toISOString().slice(0, 10)}`;
}
eventBucketExample("sensor-1", new Date("2030-01-01T12:00:00Z"));
```

<a id="n1-29"></a>
### CAP Theorem

**Simplest Definition:** During a network partition, a distributed system cannot guarantee both linearizable consistency and availability for every request.

**How to Explain in an Interview:** CAP is not a blanket instruction to pick any two features forever. The trade-off appears when network partitions prevent nodes from coordinating. Consistency here means a single up-to-date view, and availability has the theorem's strict meaning that every request to a nonfailed node receives a response. A system may reject some operations to preserve consistency, or accept operations that need later reconciliation. Outside partitions, other latency and consistency trade-offs remain, but those are not the CAP impossibility claim itself.

**Real-World Analogy or Example:** Two disconnected bank branches cannot both promise the latest balance while independently approving every withdrawal.

**Implementation Details:** This decision table models behavior rather than simulating a distributed database.

```javascript
const partitionPolicyExample = [
  { side: "majority", action: "may elect primary and acknowledge eligible writes" },
  { side: "minority", action: "cannot safely keep accepting primary writes" }
];
partitionPolicyExample.map(p => `${p.side}: ${p.action}`);
```

<a id="n1-30"></a>
### Consistency Models

**Simplest Definition:** A consistency model defines which ordering and visibility guarantees clients receive for database operations.

**How to Explain in an Interview:** I ask what the application must observe instead of describing consistency as simply strong or weak. A user may require reading their own update, a ledger may require stricter ordering, and a dashboard may tolerate lag. In MongoDB, read preference, read concern, write concern, and sessions address different parts of that requirement. Majority reads are not automatically linearizable reads. Causal sessions can preserve causal relationships when used with appropriate majority concerns, but deployment capabilities and transaction restrictions still matter.

**Real-World Analogy or Example:** A profile editor should immediately show the user's change even if an analytics view updates later.

**Implementation Details:** This bounded primary read requests majority-committed data. It requires a suitable replica-set deployment; it is not a linearizability demonstration.

```javascript
lab.runCommand({
  find: "fundamentals_people",
  filter: { _id: "p1" },
  limit: 1,
  singleBatch: true,
  readConcern: { level: "majority" }
});
```

<a id="n1-31"></a>
### High Availability

**Simplest Definition:** High availability minimizes service interruption through redundancy, failover, and operational readiness.

**How to Explain in an Interview:** High availability is a measurable service property, not merely having three servers. A replica set needs members in suitable failure domains, a voting majority for elections, and clients configured to discover topology changes. Failover still causes an interruption, so applications need timeouts and carefully controlled retry behavior. I would define recovery objectives, test failures, and monitor replication lag. Backups and disaster recovery complement availability because a live replica does not protect against every form of corruption or operator error.

**Real-World Analogy or Example:** A standby checkout desk helps only if staff, routing, and payment connectivity are ready when the main desk fails.

**Implementation Details:** This credential-free URI is an illustrative local three-member topology, not a command to connect or provision members.

```javascript
const availabilityUriExample =
  "mongodb://localhost:27017,localhost:27018,localhost:27019/" +
  "interview_notes_sandbox?replicaSet=rsStudy&retryWrites=true&w=majority";
const availabilityChecksExample = {
  electionTested: false,
  restoreTested: false,
  clientTimeoutBudgetMs: 10000
};
```
