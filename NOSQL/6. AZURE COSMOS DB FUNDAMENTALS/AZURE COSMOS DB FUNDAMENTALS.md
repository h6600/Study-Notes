Notes are prepared by Harshal Dhake

<pre>
<a href="#n6">6. AZURE COSMOS DB FUNDAMENTALS</a>
│   │
│   ├── <a href="#n6-1">6.1 Introduction to Cosmos DB</a>
│   │   ├── <a href="#n6-1-1">What is Azure Cosmos DB?</a>
│   │   ├── <a href="#n6-1-2">Cosmos DB Architecture</a>
│   │   ├── <a href="#n6-1-3">Globally Distributed Database</a>
│   │   ├── <a href="#n6-1-4">Supported APIs</a>
│   │   ├── <a href="#n6-1-5">Cosmos DB for NoSQL</a>
│   │   ├── <a href="#n6-1-6">Cosmos DB for MongoDB</a>
│   │   ├── <a href="#n6-1-7">Cosmos DB for Apache Cassandra</a>
│   │   └── <a href="#n6-1-8">Cosmos DB vs MongoDB</a>
│   │
│   ├── <a href="#n6-2">6.2 Cosmos DB Structure</a>
│   │   ├── <a href="#n6-2-1">Azure Cosmos DB Account</a>
│   │   ├── <a href="#n6-2-2">Database</a>
│   │   ├── <a href="#n6-2-3">Container</a>
│   │   ├── <a href="#n6-2-4">Item</a>
│   │   ├── <a href="#n6-2-5">JSON Document</a>
│   │   ├── <a href="#n6-2-6">id Property</a>
│   │   ├── <a href="#n6-2-7">Partition Key</a>
│   │   └── <a href="#n6-2-8">Data Explorer</a>
│   │
│   ├── <a href="#n6-3">6.3 Cosmos DB Capacity</a>
│   │   ├── <a href="#n6-3-1">Request Units (RU)</a>
│   │   ├── <a href="#n6-3-2">RU/s</a>
│   │   ├── <a href="#n6-3-3">Provisioned Throughput</a>
│   │   ├── <a href="#n6-3-4">Autoscale Throughput</a>
│   │   ├── <a href="#n6-3-5">Serverless</a>
│   │   ├── <a href="#n6-3-6">Storage Consumption</a>
│   │   └── <a href="#n6-3-7">Cost Optimization</a>
│   │
│   └── <a href="#n6-4">6.4 Cosmos DB Consistency</a>
│       ├── <a href="#n6-4-1">Strong</a>
│       ├── <a href="#n6-4-2">Bounded Staleness</a>
│       ├── <a href="#n6-4-3">Session</a>
│       ├── <a href="#n6-4-4">Consistent Prefix</a>
│       ├── <a href="#n6-4-5">Eventual</a>
│       └── <a href="#n6-4-6">Consistency vs Performance</a>
│
</pre>

> **Scope:** Independent learning examples, not executed provisioning or data operations. Unless marked otherwise, examples describe **Cosmos DB for NoSQL**. MongoDB-compatible and Cassandra APIs have different capabilities; do not apply NoSQL SDK examples to them.
>
> **C# fixture:** Supported modern .NET, `Microsoft.Azure.Cosmos` v3, `Azure.Identity`, and an explicit compatible `Newtonsoft.Json` dependency (13.0.4 or newer compatible release). Reuse one client per application/account. `DefaultAzureCredential` is convenient for local study; production should select its intended workload credential deliberately. The identity needs Cosmos data-plane permissions and network access. Each snippet is a separate exercise using this fixture, not a program assembled by concatenating all blocks.

<a id="n6"></a>
# 6. AZURE COSMOS DB FUNDAMENTALS

**Simplest Definition:** Azure Cosmos DB is a managed distributed database platform. Its NoSQL API stores JSON items and scales access through partitioning.

**How to Explain in an Interview:** I choose Cosmos DB when its access patterns, distribution options, and operational model match the application. The important design decisions are the API, document shape, partition key, throughput mode, consistency, and regional topology. Managed hosting removes server maintenance, not data modeling or application correctness. A fast point read needs both an item ID and its partition key. The trade-off is predictable partitioned access and managed distribution versus capacity costs, transaction boundaries, and the need to design queries deliberately.

**Real-World Analogy or Example:** A distributed warehouse routes a package directly when both its depot and package number are known.

**Implementation Details:** Shared fixture for the C# exercises; existing database/container and demo item are assumed, not created.

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;

string endpoint = Environment.GetEnvironmentVariable("COSMOS_ENDPOINT")
    ?? throw new InvalidOperationException("COSMOS_ENDPOINT is required.");
using var client = new CosmosClient(endpoint, new DefaultAzureCredential());
var database = client.GetDatabase("interview_sandbox");
var container = database.GetContainer("orders"); // Partition key: /tenantId.
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
var ct = deadline.Token;
```

Synthetic item shape used in examples:

```json
{
  "id": "order-42",
  "tenantId": "demo",
  "status": "open",
  "total": 100,
  "createdAt": "2026-12-08T10:00:00Z"
}
```

```mermaid
flowchart TD
    A[Account: API, regions, consistency] --> D[Database]
    D --> C[Container: partition and indexing policies]
    C --> L1[Logical partition: tenant demo]
    C --> L2[Logical partition: tenant other]
    L1 --> I[Items addressed by partition key and id]
```

---

<a id="n6-1"></a>
## 6.1 Introduction to Cosmos DB

**Simplest Definition:** The introduction connects Cosmos DB's service model to the applications it can support.

**How to Explain in an Interview:** I start with requirements rather than assuming a cloud document database is automatically the right answer. I identify the data model, transaction scope, latency targets, distribution needs, and expected request volume. Then I select the API and capacity model and test representative operations. Different Cosmos APIs expose different protocols, not interchangeable client libraries. The practical trade-off is that adopting a managed service simplifies infrastructure operations but still requires careful workload design, security configuration, and validation of feature compatibility.

**Real-World Analogy or Example:** Choose the right vehicle for the cargo before optimizing the route.

**Implementation Details:** Inspect account metadata without reading application documents.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{kind:kind,capabilities:capabilities[].name,regions:locations[].locationName}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Account inspection failed.' }
```

Synthetic CLI names refer to an existing account; no command is run by these notes.

<a id="n6-1-1"></a>
### What is Azure Cosmos DB?

**Simplest Definition:** It is an Azure-managed database service designed for partitioned, distributed data access.

**How to Explain in an Interview:** Cosmos DB manages data replication, storage, and partition placement while applications use a supported API. For NoSQL, I work with JSON items, partition-aware operations, request units, and configurable consistency. The database can serve globally distributed applications, but that does not make every query cheap or every transaction global. I evaluate the actual API and account configuration. The trade-off is less infrastructure administration versus a service-specific capacity and data model that the application must understand.

**Real-World Analogy or Example:** A managed delivery network handles depots and routing, while the sender still addresses each parcel correctly.

**Implementation Details:** With the fixture, a known ID/key pair permits a point read.

```csharp
var response = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
Console.WriteLine($"Read charge: {response.RequestCharge} RU");
```

Missing items and access failures remain explicit SDK exceptions.

<a id="n6-1-2"></a>
### Cosmos DB Architecture

**Simplest Definition:** Cosmos DB maps application-visible logical partitions onto service-managed physical partitions and replicas.

**How to Explain in an Interview:** The application chooses a partition-key path and item values; Cosmos DB manages the physical placement and replication underneath. A logical partition groups items with the same full key value, while physical partitions host logical partitions and can split as the service scales. I do not choose a server for each document. The trade-off is managed distribution versus the consequences of my key choice: one hot logical partition cannot be repaired merely by adding more total account capacity.

**Real-World Analogy or Example:** Customers choose delivery addresses, while the logistics provider decides which trucks and depots serve them.

**Implementation Details:** Inspect the configured partition-key paths, not an assumed physical-server layout.

```csharp
var metadata = await container.ReadContainerAsync(cancellationToken: ct);
Console.WriteLine(string.Join(", ", metadata.Resource.PartitionKeyPaths));
```

Metadata access also requires suitable permissions.

<a id="n6-1-3"></a>
### Globally Distributed Database

**Simplest Definition:** A globally distributed database places and replicates data across geographic regions.

**How to Explain in an Interview:** Regional replicas can reduce read latency and support resilience, but geography alone does not determine correctness or recovery behavior. I configure read/write regions, SDK region preferences, consistency, and failover together. Replication is not a substitute for backup because accidental logical changes can replicate too. The trade-off is lower geographic latency and regional resilience versus additional cost, coordination, and operational testing. I also verify that the application's other dependencies can survive the same regional failure.

**Real-World Analogy or Example:** Regional warehouses shorten deliveries, but the order ledger still needs clear rules about which warehouse can accept changes.

**Implementation Details:** Inspect the actual read/write locations.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{reads:readLocations[].locationName,writes:writeLocations[].locationName,multiWrite:enableMultipleWriteLocations}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Region inspection failed.' }
```

Account replication does not automatically make the web tier multi-region.

<a id="n6-1-4"></a>
### Supported APIs

**Simplest Definition:** Cosmos DB offers API-specific interfaces such as NoSQL, MongoDB, Cassandra, Gremlin, and Table.

**How to Explain in an Interview:** I select an API based on the application's model, protocol, and compatibility requirements. The NoSQL API uses Cosmos queries and SDKs, whereas MongoDB or Cassandra applications use their corresponding protocol-compatible clients. Supporting a protocol is not the same as running the upstream database engine with every feature enabled. The trade-off is familiar tooling versus compatibility differences, so I check the exact product, supported version, commands, transaction scope, and operational behavior before choosing a migration target.

**Real-World Analogy or Example:** Different service counters accept different forms even if the same organization operates them.

**Implementation Details:** This conceptual mapping is not a deployable account definition.

```json
{
  "NoSQL": "Microsoft.Azure.Cosmos",
  "MongoDB-compatible": "MongoDB.Driver",
  "Cassandra-compatible": "CQL-compatible driver",
  "Gremlin": "Gremlin-compatible client",
  "Table": "Azure.Data.Tables"
}
```

Do not treat one account as a universal endpoint for all protocols. Azure DocumentDB, formerly the MongoDB vCore offering, is discussed separately in section 11.

<a id="n6-1-5"></a>
### Cosmos DB for NoSQL

**Simplest Definition:** The NoSQL API stores JSON items and exposes Cosmos-specific queries and item operations.

**How to Explain in an Interview:** I use this API directly when building a new document application around Cosmos capabilities. It supports point reads, SQL-like SELECT queries, indexes, change feed, and partition-scoped transaction mechanisms. Its query syntax resembles SQL but does not support arbitrary relational joins or SQL INSERT statements. The trade-off is an expressive document interface versus the need to model for partition routing and bounded aggregates. Correct API choice also matters because the MongoDB driver cannot operate on this endpoint.

**Real-World Analogy or Example:** Use a document catalog's native search system rather than sending it commands intended for another database.

**Implementation Details:** The synthetic fixture defines every property referenced here.

```sql
SELECT c.id, c.status
FROM c
WHERE c.tenantId = "demo" AND c.status = "open"
```

Use SDK parameters for request-derived values and SDK item methods for writes.

<a id="n6-1-6"></a>
### Cosmos DB for MongoDB

**Simplest Definition:** The RU-based MongoDB API provides MongoDB-compatible wire-protocol access over a managed Cosmos service.

**How to Explain in an Interview:** MongoDB compatibility lets supported drivers and commands communicate with the service, but it does not guarantee feature parity with MongoDB Server. I verify the account's supported protocol version, operators, indexes, transaction restrictions, and shard-key behavior. RU-based billing and throughput differ from a compute-sized MongoDB cluster. The trade-off is using familiar application interfaces while adapting to the target's limits. I also distinguish this offering from Azure DocumentDB, the product formerly called Cosmos DB for MongoDB vCore.

**Real-World Analogy or Example:** A compatible charging adapter accepts a familiar plug but still has its own voltage and power limits.

**Implementation Details:** Illustrative `mongosh` query for an already connected MongoDB-compatible sandbox, not the NoSQL fixture endpoint.

```javascript
db.getSiblingDB("interview_sandbox").orders
  .find({ tenantId: "demo", status: "open" }, { _id: 1, status: 1 })
  .limit(10);
```

Check the selected API version's feature matrix before reusing a larger aggregation pipeline.

<a id="n6-1-7"></a>
### Cosmos DB for Apache Cassandra

**Simplest Definition:** This API exposes supported Cassandra-compatible CQL access without operating Cassandra nodes yourself.

**How to Explain in an Interview:** I consider the Cassandra API for workloads already organized around CQL and partitioned wide-column access. I still validate supported CQL features, driver behavior, consistency semantics, and migration constraints because compatibility is not identical to managing an Apache Cassandra cluster. NoSQL SDK methods and Cosmos SELECT-over-JSON examples do not transfer directly. The trade-off is managed operations and familiar protocol access versus service-specific limits, pricing, and behavior that must be tested with the real application workload.

**Real-World Analogy or Example:** A managed rail service accepts a familiar ticket format, but its routes and operating rules remain its own.

**Implementation Details:** CQL example for a hypothetical existing table keyed by tenant and order; this is not Cosmos NoSQL SQL.

```cql
SELECT order_id, status
FROM interview_sandbox.orders
WHERE tenant_id = 'demo' AND order_id = 'order-42';
```

The table definition must make those predicates valid. Do not copy Cassandra cluster-tuning advice onto a managed API without checking support.

<a id="n6-1-8"></a>
### Cosmos DB vs MongoDB

**Simplest Definition:** Cosmos DB is an Azure-managed database platform; MongoDB is a document database ecosystem with its own server, tooling, and managed offerings.

**How to Explain in an Interview:** I clarify which Cosmos API and which MongoDB deployment are being compared. Cosmos NoSQL has its own query language, SDK, capacity model, and consistency options. MongoDB Server and Atlas use MongoDB's native feature and deployment model, while Cosmos MongoDB compatibility supports a defined subset and service-specific behavior. The trade-off depends on required features, partitioning, operations, distribution, and cost. I benchmark representative workloads instead of claiming either product is universally faster or more scalable.

**Real-World Analogy or Example:** Compare a specific train route with a specific flight, not an entire airline with all rail transport.

**Implementation Details:** This decision record lists testable requirements rather than a universal ranking.

```json
{
  "requiredOperations": ["pointRead", "tenantList"],
  "transactionBoundary": "one tenant aggregate",
  "compare": ["NoSQL API", "MongoDB Server/Atlas", "MongoDB-compatible Azure target"],
  "measure": ["p95 latency", "error rate", "monthly cost", "feature compatibility"]
}
```

---

<a id="n6-2"></a>
## 6.2 Cosmos DB Structure

**Simplest Definition:** Accounts contain databases, databases contain containers, and containers hold items.

**How to Explain in an Interview:** I use the hierarchy to separate account-level decisions from data organization. Regions, API, and default consistency are account concerns; a database groups containers and can optionally share provisioned throughput. A container defines partitioning and indexing, and each item is addressed by ID plus partition key. Names are not authorization by themselves. The trade-off is administrative convenience versus isolation and capacity coupling, so I choose boundaries around lifecycle, permissions, and workload needs rather than copying a relational schema mechanically.

**Real-World Analogy or Example:** A warehouse company has regional policies, buildings, storage sections, and individually addressed parcels.

**Implementation Details:** Handles identify resources; obtaining them does not create resources or test connectivity.

```csharp
Console.WriteLine(client.Endpoint);
Console.WriteLine(database.Id);
Console.WriteLine(container.Id);
```

Use trusted configuration for database/container names.

<a id="n6-2-1"></a>
### Azure Cosmos DB Account

**Simplest Definition:** An account is the service boundary for API selection, regional topology, connectivity, and several database-wide policies.

**How to Explain in an Interview:** I create separate accounts where applications need different APIs, security boundaries, regional policies, or operational lifecycles. An account endpoint identifies the service but does not grant data access. I configure authentication, firewall or private connectivity, backup, and consistency explicitly. The trade-off is isolation versus governance and cost overhead. A single shared account can be convenient, but it couples important settings and can make production recovery or permission management harder when unrelated applications share it.

**Real-World Analogy or Example:** A corporate facility has organization-wide access and safety policies that individual filing cabinets cannot override.

**Implementation Details:** Inspect nonsecret account properties.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{endpoint:documentEndpoint,publicAccess:publicNetworkAccess,backup:backupPolicy.type}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Account policy inspection failed.' }
```

Do not list or print account keys to test basic configuration.

<a id="n6-2-2"></a>
### Database

**Simplest Definition:** A Cosmos database groups containers and can be a boundary for shared provisioned throughput.

**How to Explain in an Interview:** A database is a logical management container, not a guarantee of relational joins or transactions across all of its containers. I can provision throughput on supported individual containers or share throughput through a database, with different capacity-isolation consequences. I choose names and permissions from application configuration. The trade-off is cheaper sharing for suitable workloads versus noisy-neighbor contention and lifecycle coupling. Merely putting two datasets in the same database does not make cross-container operations atomic.

**Real-World Analogy or Example:** Several departments can share a building budget without sharing one atomic approval process.

**Implementation Details:** A metadata read verifies that the named database exists and is accessible.

```csharp
var response = await database.ReadAsync(cancellationToken: ct);
Console.WriteLine(response.Resource.Id);
```

`GetDatabase` alone would only construct a handle.

<a id="n6-2-3"></a>
### Container

**Simplest Definition:** A container holds items and defines their partition-key path, indexing policy, and optional retention settings.

**How to Explain in an Interview:** I treat a container as a workload-design boundary, not simply a SQL table renamed. Items may have different shapes, but their access patterns must work with the same partitioning and indexing choices. Container-level policies include TTL and supported uniqueness rules. The trade-off is grouping related data for efficient operations versus coupling policy and capacity. I avoid creating a separate container for every tiny entity type unless lifecycle, permissions, or throughput isolation actually justify it.

**Real-World Analogy or Example:** A storage section can hold several package shapes if they follow the same addressing and handling rules.

**Implementation Details:** Read the real policy rather than assuming defaults.

```csharp
var response = await container.ReadContainerAsync(cancellationToken: ct);
Console.WriteLine(response.Resource.IndexingPolicy.IndexingMode);
Console.WriteLine(response.Resource.DefaultTimeToLive);
```

Partition-key redesign normally requires a destination container or supported service migration tooling, not an in-place item field edit.

<a id="n6-2-4"></a>
### Item

**Simplest Definition:** An item is one stored document and the basic unit of common NoSQL read/write operations.

**How to Explain in an Interview:** An item has application properties and system metadata, including a version ETag. Reads, creates, replaces, patches, and deletes operate on an item identified by ID and partition key. An individual item update is atomic, but several separate requests are not one transaction. The trade-off is convenient aggregate storage versus item-size and contention limits. I keep an item bounded and put together data that must be read or changed atomically, rather than appending unlimited history forever.

**Real-World Analogy or Example:** One sealed order packet contains the fields that must be updated together.

**Implementation Details:** This creates a synthetic item only if manually run in the authorized sandbox.

```csharp
var item = new { id = "order-43", tenantId = "demo", status = "open" };
await container.CreateItemAsync(item, new PartitionKey(item.tenantId),
    cancellationToken: ct);
```

Reusing the same ID/key pair produces a conflict instead of silently overwriting.

<a id="n6-2-5"></a>
### JSON Document

**Simplest Definition:** A JSON document represents an item through named values, objects, arrays, numbers, booleans, and nulls.

**How to Explain in an Interview:** Cosmos NoSQL stores JSON, so property spelling, casing, and types affect both serialization and queries. A missing property is different from one explicitly set to null, and numeric values are not automatically arbitrary-precision financial amounts. I define application validation and schema versions even when the database permits flexible shapes. The trade-off is easy model evolution versus the need to handle older and optional fields deliberately. A flexible schema does not mean there is no contract.

**Real-World Analogy or Example:** A flexible registration form still distinguishes a blank answer, an omitted question, and an invalid number.

**Implementation Details:** This independent example makes an optional value explicit.

```json
{
  "id": "order-44",
  "tenantId": "demo",
  "schemaVersion": 1,
  "discountCode": null,
  "items": [{ "sku": "pen", "quantity": 2 }]
}
```

For money, choose an intentional representation such as bounded integer minor units with currency, not unexplained binary floating-point arithmetic.

<a id="n6-2-6"></a>
### id Property

**Simplest Definition:** The `id` property is the required case-sensitive string identifier of a NoSQL item.

**How to Explain in an Interview:** I distinguish an item's ID from its full address. In a partitioned container, the same ID can exist under different partition-key values, so I need both values for an unambiguous point read. The JSON property must be named lowercase id, and serialization must preserve it. I prefer stable application IDs and validate documented character and length constraints. The trade-off is convenient identifiers versus collision, routing, and privacy considerations; an ID is not a permission check.

**Real-World Analogy or Example:** Apartment number 42 is unique only after the building is specified.

**Implementation Details:** These two keys address different logical items despite sharing an ID.

```csharp
var demoKey = new PartitionKey("demo");
var otherKey = new PartitionKey("other");
Console.WriteLine($"Same id, distinct keys: {demoKey} / {otherKey}");
```

Never authorize an item read based only on a user-supplied tenant value.

<a id="n6-2-7"></a>
### Partition Key

**Simplest Definition:** A partition key is the item property or configured property combination used to group and route data.

**How to Explain in an Interview:** I choose a stable key that balances load and supports the dominant operations. High cardinality helps, but one extremely large or busy tenant can still make a tenant key unsuitable. The full logical key also defines the usual transactional-batch boundary. The trade-off is data locality versus distribution. I estimate growth and traffic skew before choosing, and I do not assume an equality filter on an unrelated field gives the SDK a single-partition request.

**Real-World Analogy or Example:** A postal district groups deliveries efficiently only if districts are neither all identical nor overwhelmingly concentrated.

**Implementation Details:** Explicit request options scope the query to the fixture's `/tenantId` value.

```csharp
var options = new QueryRequestOptions
{
    PartitionKey = new PartitionKey("demo"),
    MaxItemCount = 20
};
```

The partition value must match the configured path's JSON type and casing.

<a id="n6-2-8"></a>
### Data Explorer

**Simplest Definition:** Data Explorer is a visual tool for inspecting and managing Cosmos resources and documents.

**How to Explain in an Interview:** I use Data Explorer to inspect a known account, database, container, item shape, and query result. Before doing anything I verify the environment and permissions, because a convenient editor can still target production. Read-only inspection is different from changing data, indexing, or throughput. The trade-off is fast exploration versus accidental broad operations. A query returning the right result also does not prove efficiency, so I inspect request charge and metrics rather than relying only on the visible rows.

**Real-World Analogy or Example:** A database console is a control panel: useful for diagnosis, but every switch still has a real target.

**Implementation Details:** This bounded NoSQL query uses the declared synthetic item shape.

```sql
SELECT TOP 5 c.id, c.tenantId, c.status
FROM c
WHERE c.tenantId = "demo"
```

Use a sandbox and confirm the account label before running any exercise. No live container is queried while writing these notes.

---

<a id="n6-3"></a>
## 6.3 Cosmos DB Capacity

**Simplest Definition:** Capacity describes how much work and storage a Cosmos workload requires and how that work is allocated or billed.

**How to Explain in an Interview:** I distinguish operation cost in RU from an available rate in RU per second. Then I compare manual provisioned throughput, autoscale, and serverless against actual demand and service constraints. Storage, indexes, regions, and backup can contribute additional cost. The trade-off is reserved capacity predictability versus consumption flexibility. I measure representative operations and traffic bursts, because an average daily request count says little about a short hot-partition spike or a query that performs much more work than a point read.

**Real-World Analogy or Example:** A restaurant's daily meal count differs from the number of meals its kitchen must produce during the busiest minute.

**Implementation Details:** Inspect the account's declared capacity capabilities.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{capabilities:capabilities[].name,capacity:capacity}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Capacity inspection failed.' }
```

Use resource-level throughput settings and metrics for the complete picture.

<a id="n6-3-1"></a>
### Request Units (RU)

**Simplest Definition:** RU measure the database resources consumed by an operation.

**How to Explain in an Interview:** An RU normalizes work involving CPU, memory, and I/O; it is not one request or one document. Item size, query shape, indexing, and consistency affect the charge. I read RequestCharge from SDK responses and sum charges across all query pages. The trade-off is a useful normalized cost model versus the need to measure real operations. Returning one row through a fan-out query can cost more than a direct read of that same item.

**Real-World Analogy or Example:** One delivery can cost different amounts depending on parcel size and route complexity.

**Implementation Details:** The fixture read exposes the measured charge.

```csharp
var response = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
Console.WriteLine(response.RequestCharge);
```

A roughly 1 KB point read under weaker consistency is a common baseline, not a universal promise for every item and configuration.

<a id="n6-3-2"></a>
### RU/s

**Simplest Definition:** RU/s is a rate of available request-unit capacity per second.

**How to Explain in an Interview:** RU describes how much one operation costs, while RU/s describes how quickly provisioned capacity can serve work. I estimate rate from measured operation charges and peak operations per second, then allow for bursts, partition distribution, and dependencies. Unused capacity is not simply a bank balance of RUs that can always be spent later. The trade-off is rate predictability versus paying for provisioned headroom, and total throughput can look adequate while one logical partition is still throttled.

**Real-World Analogy or Example:** A machine producing 100 parts per minute is different from a job requiring 100 units of effort.

**Implementation Details:** A simple planning calculation, not a load test:

```csharp
double measuredRuPerRead = 2.4;
double peakReadsPerSecond = 200;
Console.WriteLine(measuredRuPerRead * peakReadsPerSecond); // 480 RU/s for reads.
```

Add writes, queries, retries, skew, and other workloads before making a capacity decision.

<a id="n6-3-3"></a>
### Provisioned Throughput

**Simplest Definition:** Provisioned throughput reserves an available RU/s rate for a supported container or shared database.

**How to Explain in an Interview:** Manual provisioned throughput gives a configured rate that I size for sustained and peak work. It can provide predictable capacity, but I pay for that allocation even when usage is low. Throughput placed on a database is shared differently from dedicated container throughput, so isolation matters. The trade-off is predictable provisioning versus idle capacity and scaling responsibility. I verify minimums and supported limits and monitor per-partition behavior instead of assuming the configured total is equally usable by every request pattern.

**Real-World Analogy or Example:** Reserving delivery trucks guarantees access but costs money even during quiet hours.

**Implementation Details:** Read the throughput of a container that actually owns dedicated throughput.

```csharp
int? ruPerSecond = await container.ReadThroughputAsync(cancellationToken: ct);
Console.WriteLine(ruPerSecond);
```

This is not a general inspection method for shared-database or serverless capacity; inspect the owning resource and account mode.

<a id="n6-3-4"></a>
### Autoscale Throughput

**Simplest Definition:** Autoscale adjusts provisioned throughput within a configured range around a chosen maximum.

**How to Explain in an Interview:** I consider autoscale when traffic varies enough that a fixed rate wastes capacity or needs frequent manual changes. I choose a maximum that the workload and budget can support, then monitor actual scaling and throttling. Autoscale does not remove partition limits or repair inefficient queries. The trade-off is reduced manual capacity work versus its pricing model and minimum allocation. I evaluate the actual account capabilities and billing behavior rather than claiming that an arbitrary burst will always be absorbed instantly and without limits.

**Real-World Analogy or Example:** A venue can open additional staffed counters up to a contracted maximum, but one blocked counter still needs attention.

**Implementation Details:** Inspect an autoscale-enabled, dedicated container's setting.

```csharp
var response = await container.ReadThroughputAsync(
    new RequestOptions(), ct);
Console.WriteLine(response.Resource.AutoscaleMaxThroughput);
```

The overload returns throughput metadata. Database-shared throughput must be inspected at the database instead.

<a id="n6-3-5"></a>
### Serverless

**Simplest Definition:** Serverless bills supported database work by consumption rather than a manually reserved RU/s allocation.

**How to Explain in an Interview:** I consider serverless for intermittent or low-duty-cycle workloads after checking current feature and capacity support. It changes the billing and provisioning model, not the need for partitioning, indexing, deadlines, or monitoring. Bursts still meet service limits and can be throttled. The trade-off is avoiding always-reserved throughput versus workload-dependent unit economics and service constraints. I compare realistic request charges and storage needs with provisioned options instead of assuming serverless is always cheaper or supports every provisioned-account capability.

**Real-World Analogy or Example:** Paying per taxi journey suits occasional trips, but a heavily used daily route may justify reserved transport.

**Implementation Details:** Check for the account capability; do not call throughput-update APIs on a serverless assumption.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "capabilities[].name" --output json
if ($LASTEXITCODE -ne 0) { throw 'Serverless capability inspection failed.' }
```

Consult current regional, scale, and feature support before selecting or migrating modes.

<a id="n6-3-6"></a>
### Storage Consumption

**Simplest Definition:** Storage consumption includes persisted data and indexes, with additional cost considerations for regions and backup choices.

**How to Explain in an Interview:** I estimate storage from the actual serialized item size, index policy, retention period, and growth distribution. Duplicated data and unbounded arrays can increase both storage and operation cost. Replicated regions and backup configurations add their own billing and recovery considerations. The trade-off is read convenience versus amplification. I monitor logical-partition growth as well as total account size because a container can have ample total capacity while one key accumulates more data than its design can support.

**Real-World Analogy or Example:** A library pays for books, catalogs, replicas at branches, and archived editions, not just the number of titles.

**Implementation Details:** Local serialized size is a useful estimate, not the complete billable storage measurement.

```csharp
string json = """{"id":"order-42","tenantId":"demo","status":"open"}""";
int bytes = System.Text.Encoding.UTF8.GetByteCount(json);
Console.WriteLine($"Application JSON bytes: {bytes}");
```

Include service metadata, indexes, retention, and replication in real measurements.

<a id="n6-3-7"></a>
### Cost Optimization

**Simplest Definition:** Cost optimization reduces unnecessary database work and allocation while keeping the required behavior and reliability.

**How to Explain in an Interview:** I begin with measured high-cost operations, idle capacity, partition skew, indexing, retention, and regional requirements. Point reads, bounded projections, targeted queries, and suitable throughput modes often matter more than a blanket capacity reduction. I also preserve recovery and security requirements rather than calling their removal an optimization. The trade-off is cost versus latency, operational effort, and resilience. I compare before-and-after request charge, tail latency, errors, and the complete monthly bill under representative load.

**Real-World Analogy or Example:** Reduce unnecessary delivery trips before canceling trucks that are needed during peak demand.

**Implementation Details:** This projection returns only the fields needed by a status screen.

```sql
SELECT c.id, c.status
FROM c
WHERE c.tenantId = "demo"
```

Projection reduces response payload; it is not a guarantee of a particular RU reduction. For one known order, use the ID/key point-read API instead.

---

<a id="n6-4"></a>
## 6.4 Cosmos DB Consistency

**Simplest Definition:** A consistency level defines which committed versions and ordering a read is guaranteed to observe.

**How to Explain in an Interview:** I select consistency from the user-visible contract rather than treating it as a generic speed setting. Strong, bounded staleness, session, consistent prefix, and eventual provide different guarantees and trade-offs. Account policy and topology constrain what a request can select. Consistency is separate from transaction scope and business invariants. The trade-off involves read cost, latency, and availability, so I test the required semantics across application instances and regions instead of assuming a successful write is immediately visible to every independent reader.

**Real-World Analogy or Example:** Seeing your own address update is different from requiring every branch office to see it at the same instant.

**Implementation Details:** Inspect the actual account policy.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query consistencyPolicy --output json
if ($LASTEXITCODE -ne 0) { throw 'Consistency inspection failed.' }
```

| Level | Main guarantee | Important design point |
|---|---|---|
| Strong | Linearizable reads | Coordination and topology constraints |
| Bounded staleness | Defined lag bound | Bound by configured versions/time |
| Session | Session-scoped ordering and read-your-writes | Preserve session context |
| Consistent prefix | Ordered prefix of writes | May remain stale |
| Eventual | Convergence without further writes | No immediate ordering/freshness guarantee |

<a id="n6-4-1"></a>
### Strong

**Simplest Definition:** Strong consistency makes a read observe the most recent committed write according to the service's linearizable guarantees.

**How to Explain in an Interview:** I use strong consistency when the read contract requires the latest committed version rather than merely the caller's own updates. That coordination can increase cost and affect latency or availability under failures. It does not create an arbitrary cross-container transaction or enforce an inventory business rule by itself. The trade-off must be justified by the application requirement. I verify account topology and supported configuration, because requesting Strong from a weaker account policy cannot upgrade the account's guarantees.

**Real-World Analogy or Example:** Every clerk checks one coordinated authoritative ledger before answering.

**Implementation Details:** For an account already configured to permit it:

```csharp
var options = new ItemRequestOptions
{
    ConsistencyLevel = ConsistencyLevel.Strong
};
var read = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), options, ct);
```

This request does not reconfigure the account.

<a id="n6-4-2"></a>
### Bounded Staleness

**Simplest Definition:** Bounded staleness permits reads to lag within configured version-count or time bounds.

**How to Explain in an Interview:** I consider bounded staleness when the application can tolerate a precisely limited lag while preserving ordered reads. The account defines the bounds and the service enforces them, with coordination and supported topology constraints. It is not the same as eventually being fresh at an unspecified time. The trade-off is a stronger freshness contract than weaker models, potentially with greater read cost or reduced availability during replication problems. I verify actual supported minimum bounds rather than choosing an arbitrary millisecond number.

**Real-World Analogy or Example:** A branch ledger may trail head office, but only within an explicitly agreed update window.

**Implementation Details:** Inspect the configured bounds rather than inventing request-level settings.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{level:consistencyPolicy.defaultConsistencyLevel,versions:consistencyPolicy.maxStalenessPrefix,seconds:consistencyPolicy.maxIntervalInSeconds}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Staleness policy inspection failed.' }
```

An application freshness requirement must also account for its own caches.

<a id="n6-4-3"></a>
### Session

**Simplest Definition:** Session consistency gives guarantees such as read-your-writes within the relevant session context.

**How to Explain in an Interview:** Session consistency often matches interactive applications because a caller expects to see their own successful changes. The SDK tracks observed session tokens within its client, but separate clients or application instances do not automatically share that state. I propagate the appropriate session context where a workflow requires it and authorize requests independently. The trade-off is useful guarantees without global strong reads, provided session handling is correct. A session token is not an identity credential and does not replace tenant or resource permissions.

**Real-World Analogy or Example:** A receipt proves which ledger update your next visit must include, even if another counter has not caught up yet.

**Implementation Details:** This one-client exercise carries an observed session token into a later read.

```csharp
var first = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
var options = new ItemRequestOptions
{
    ConsistencyLevel = ConsistencyLevel.Session,
    SessionToken = first.Headers.Session
};
var later = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), options, ct);
```

The account must permit the requested level; do not expose opaque tokens unnecessarily.

<a id="n6-4-4"></a>
### Consistent Prefix

**Simplest Definition:** Consistent prefix ensures that reads observe an ordered prefix of writes rather than writes appearing out of order.

**How to Explain in an Interview:** I use consistent prefix when seeing an earlier ordered history is acceptable but seeing its later steps without their predecessors is not. It does not promise that reads are current or provide the session model's read-your-writes guarantee. I also respect the defined scope of ordering instead of assuming one total order across unrelated partitions. The trade-off is weaker freshness with useful ordering semantics. Application caches, message delivery, and multi-service workflows still need their own ordering and consistency design.

**Real-World Analogy or Example:** A viewer may be behind on an ordered episode stream, but should not see episode three before episode two.

**Implementation Details:** A permitted per-request override selects this read level.

```csharp
var options = new ItemRequestOptions
{
    ConsistencyLevel = ConsistencyLevel.ConsistentPrefix
};
var result = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), options, ct);
```

Do not infer a cross-partition business transaction from this option.

<a id="n6-4-5"></a>
### Eventual

**Simplest Definition:** Eventual consistency allows replicas to converge when updates stop, without immediate freshness or ordering guarantees.

**How to Explain in an Interview:** I consider eventual consistency for views that can safely show stale data, such as approximate counters or noncritical summaries. It does not guarantee that the next read includes my own write or that successive reads always move forward. The trade-off is weaker coordination requirements against a less strict user-visible contract. I explain the potential staleness clearly and avoid using it as a shortcut for operations such as authorization revocation or stock reservation that require stronger application-level correctness.

**Real-World Analogy or Example:** Noticeboards eventually receive the same announcement, but a person walking between boards may see older information.

**Implementation Details:** This selects a permitted weaker read guarantee, not an account-wide change.

```csharp
var options = new ItemRequestOptions
{
    ConsistencyLevel = ConsistencyLevel.Eventual
};
var result = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), options, ct);
```

Weaker consistency does not make writes or index maintenance free.

<a id="n6-4-6"></a>
### Consistency vs Performance

**Simplest Definition:** Stronger read guarantees can require more coordination and resources; the correct choice preserves the required behavior at an acceptable cost.

**How to Explain in an Interview:** I benchmark consistency under the actual topology and access pattern instead of assuming the weakest setting always improves every operation. Strong and bounded-staleness reads generally have higher RU costs than session, prefix, or eventual reads. Network distance, caching, item size, and partition routing can dominate latency independently. The trade-off is semantic correctness versus coordination cost, not correctness versus speed in the abstract. I first define what stale data is acceptable, then measure request charge, latency percentiles, and behavior during failures.

**Real-World Analogy or Example:** Checking the central ledger costs more coordination than reading a local copy, but only some decisions require that coordination.

**Implementation Details:** Measure a representative operation; compare separate controlled runs with approved policies and the same workload.

```csharp
var timer = System.Diagnostics.Stopwatch.StartNew();
var response = await container.ReadItemAsync<Dictionary<string, object>>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
timer.Stop();
Console.WriteLine($"ElapsedMs={timer.Elapsed.TotalMilliseconds}, RU={response.RequestCharge}");
```

One measurement is not a percentile or a capacity test. Warm the client, repeat under representative concurrency, and test required semantics as well as timing.

**References:** [Cosmos DB overview](https://learn.microsoft.com/azure/cosmos-db/overview), [partitioning](https://learn.microsoft.com/azure/cosmos-db/partitioning-overview), [request units](https://learn.microsoft.com/azure/cosmos-db/request-units), [consistency levels](https://learn.microsoft.com/azure/cosmos-db/consistency-levels), [API choice](https://learn.microsoft.com/azure/cosmos-db/choose-api), [Azure DocumentDB](https://learn.microsoft.com/azure/documentdb/overview).
