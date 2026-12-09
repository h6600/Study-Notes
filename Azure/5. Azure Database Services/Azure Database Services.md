Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-database-services">5. Azure Database Services ⭐</a>
│   ├── <a href="#azure-sql-database">Azure SQL Database</a>
│   ├── <a href="#cosmos-db">Cosmos DB</a>
│   ├── <a href="#partition-keys">Partition Keys</a>
│   ├── <a href="#request-units">Request Units (RU)</a>
│   └── <a href="#consistency-levels">Consistency Levels</a>
│
</pre>

> **Setup:** Independent modern .NET examples use `Microsoft.Data.SqlClient` for SQL and `Microsoft.Azure.Cosmos` v3 with `Azure.Identity` for Cosmos DB for NoSQL. Cosmos applications must explicitly reference a compatible `Newtonsoft.Json` package, using 13.0.4 or a newer compatible supported version. Do not substitute the abandoned `Azure.Cosmos` preview package.
>
> Resources and data already exist unless a snippet explicitly illustrates a write. Examples have not been executed. Production uses a managed identity with the service's data permissions and network access. Local practice requires an explicitly configured developer credential instead.

<a id="azure-database-services"></a>
# 5. Azure Database Services ⭐

**Simplest Definition:** Azure offers managed databases with different data models, query capabilities, and scaling approaches.

**How to Explain in an Interview:** I start with the data's invariants and access patterns. Azure SQL is a strong starting point for relational models, joins, and multi-row transactions. Cosmos DB for NoSQL suits document-oriented access patterns and distributed workloads when partitioning is designed carefully. Neither service removes schema decisions, backup planning, access control, or capacity management. The trade-off is not simply SQL versus speed: transaction boundaries, query shape, global distribution, consistency requirements, and operational cost determine which design will behave predictably under real load.

**Real-World Analogy or Example:** A bank ledger and a globally distributed product catalog organize information differently even if both store customer-facing business data.

**Implementation Details:** These read-only inventory examples inspect two existing managed services; they do not prove that the caller can read application data.

```powershell
az sql db show --resource-group rg-study --server study-sql --name Orders --query "{name:name,status:status,sku:sku.name}"
az cosmosdb show --resource-group rg-study --name study-orders-cosmos --query "{name:name,kind:kind,consistency:consistencyPolicy.defaultConsistencyLevel}"
```

| Requirement | Azure SQL Database | Cosmos DB for NoSQL |
|---|---|---|
| Relational joins | Native relational model | Model and denormalize around reads |
| Transaction boundary | SQL transaction within database capabilities | Common transactional operations within a logical partition |
| Main capacity consideration | Chosen service tier and compute/storage | RU consumption, partitioning, storage, deployment mode |
| Distribution decision | Replicas and supported failover features | Regions, partition layout, consistency policy |

---

<a id="azure-sql-database"></a>
## Azure SQL Database

**Simplest Definition:** Azure SQL Database is a managed relational database service based on the SQL Server engine.

**How to Explain in an Interview:** Azure SQL lets me use relational schemas, constraints, transactions, and T-SQL while Azure manages much of the database platform. I still own indexing, query efficiency, access rights, and the recovery settings my application needs. For application access I prefer Entra-based authentication over stored database passwords and use parameterized commands. The trade-off is that managed service boundaries differ from operating a full SQL Server instance: instance-level features, networking, cross-database assumptions, and tier limits must be checked rather than inferred from a local installation.

**Real-World Analogy or Example:** A managed accounting office maintains the filing infrastructure, but the business still defines valid ledger entries and who may read them.

**Implementation Details:** `SQL_CONNECTION_STRING` must use the intended Azure SQL endpoint, encryption, and identity authentication, for example `Authentication=Active Directory Managed Identity;Encrypt=True;TrustServerCertificate=False`. The identity also needs a database user with suitable SQL permissions.

```csharp
using System.Data;
using Microsoft.Data.SqlClient;

string connectionString =
    Environment.GetEnvironmentVariable("SQL_CONNECTION_STRING")
    ?? throw new InvalidOperationException("SQL_CONNECTION_STRING is required.");
await using var connection = new SqlConnection(connectionString);
await connection.OpenAsync();
await using var command = connection.CreateCommand();
command.CommandText = "SELECT Status FROM dbo.Orders WHERE Id = @id";
command.Parameters.Add("@id", SqlDbType.Int).Value = 42;
await using var reader = await command.ExecuteReaderAsync();
Console.WriteLine(await reader.ReadAsync()
    ? reader.GetString(0)
    : "Order not found.");
```

This assumes an integer key and a non-null string `Status` column. Dispose connections promptly so pooling can reuse them. Retry transient failures within a bounded policy, but do not blindly retry a transaction whose commit outcome is unknown.

---

<a id="cosmos-db"></a>
## Cosmos DB

**Simplest Definition:** Azure Cosmos DB is a managed distributed database platform; its NoSQL API stores and queries JSON documents.

**How to Explain in an Interview:** I use Cosmos DB for NoSQL when document access, predictable partitioned operations, and regional distribution match the workload. A document is addressed by its identifier and partition key value, so that pair is central to efficient reads. I reuse one CosmosClient per account and application lifetime instead of rebuilding connections for every request. The trade-off is that document modeling, partition choice, indexing, and consistency affect both cost and behavior. It is not a relational database that becomes efficient merely by storing existing tables as JSON.

**Real-World Analogy or Example:** Each tenant's orders are addressed packages in a distributed warehouse; knowing both the warehouse section and package number avoids searching every section.

**Implementation Details:** This console-sized example owns one client until exit. A hosted application should register and reuse its client as a singleton and let the host dispose it.

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json;

string endpoint = Environment.GetEnvironmentVariable("COSMOS_ENDPOINT")
    ?? throw new InvalidOperationException("COSMOS_ENDPOINT is required.");
using var client = new CosmosClient(endpoint, new ManagedIdentityCredential());
var container = client.GetContainer("study", "orders");
var response = await container.ReadItemAsync<Order>(
    "order-42", new PartitionKey("tenant-a"));
Console.WriteLine(response.Resource.Status);

public sealed record Order(
    [property: JsonProperty("id")] string Id,
    [property: JsonProperty("tenantId")] string TenantId,
    [property: JsonProperty("status")] string Status);
```

The container uses `/tenantId`. A missing item raises a 404 `CosmosException`; map expected not-found results at the API boundary, not by swallowing every database failure. Cosmos data-plane RBAC is distinct from general Azure management roles.

---

<a id="partition-keys"></a>
## Partition Keys

**Simplest Definition:** A partition key groups documents and determines how Cosmos DB distributes and routes their data and operations.

**How to Explain in an Interview:** I choose a partition key from actual read, write, and growth patterns. It should distribute load and data well while allowing important operations to target a known partition. A tenant identifier can work well, but one very large or busy tenant can become a hotspot, so high cardinality alone is not enough. The trade-off is locality versus distribution: grouping related documents enables efficient reads and transactions, while overly broad grouping concentrates capacity and storage pressure. Repartitioning later is a migration decision, not a cheap per-document edit.

**Real-World Analogy or Example:** Sorting parcels by delivery district reduces routing work, but assigning nearly every parcel to one district overloads that depot.

**Implementation Details:** This helper illustrates an atomic batch in one existing `/tenantId` container. It accepts a container obtained from a reused client.

```csharp
using Microsoft.Azure.Cosmos;

public static class OrderBatch
{
    public static async Task CreateAsync(
        Container container, CancellationToken cancellationToken)
    {
        using var response = await container
            .CreateTransactionalBatch(new PartitionKey("tenant-a"))
            .CreateItem(new
            {
                id = "order-42", tenantId = "tenant-a", status = "Received"
            })
            .CreateItem(new
            {
                id = "audit-42", tenantId = "tenant-a", kind = "OrderCreated"
            })
            .ExecuteAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException(
                $"Order batch failed: {response.StatusCode}.");
    }
}
```

All batch operations share a logical partition and remain subject to batch limits. An existing item makes this create batch fail rather than overwrite data. Model real retry/idempotency behavior separately; hierarchical partition keys can help some workloads but are not an automatic cure for every hotspot.

---

<a id="request-units"></a>
## Request Units (RU)

**Simplest Definition:** Request units measure the resources consumed by a Cosmos DB operation, not a fixed number of documents or requests.

**How to Explain in an Interview:** RU cost reflects work such as item size, indexing, query execution, and consistency. Provisioned throughput expresses an available rate in RU per second, while serverless billing uses its own consumption model. I measure representative operations instead of estimating cost from request count alone. Point reads are generally cheaper than equivalent queries when the identifier and partition key are known. The trade-off is that scaling total throughput does not necessarily fix a hot partition or an inefficient query, and retries cannot manufacture missing sustained capacity.

**Real-World Analogy or Example:** A delivery service charges for effort: delivering one heavy crate costs more work than handing over one small envelope.

**Implementation Details:** The SDK exposes the actual charge of a successful response. This helper measures a point read without assuming a universal fixed cost.

```csharp
using Microsoft.Azure.Cosmos;

public static class ReadCost
{
    public static async Task<double> MeasureAsync(
        Container container, string id, string tenantId,
        CancellationToken cancellationToken)
    {
        var response = await container.ReadItemAsync<object>(
            id, new PartitionKey(tenantId),
            cancellationToken: cancellationToken);
        return response.RequestCharge;
    }
}
```

Monitor latency, partition distribution, RU consumption, and 429 responses together. The SDK already performs bounded throttling retries; respect retry-after information and request deadlines rather than adding an immediate infinite retry loop.

---

<a id="consistency-levels"></a>
## Consistency Levels

**Simplest Definition:** A consistency level defines the read-visibility guarantees an application receives after data changes.

**How to Explain in an Interview:** Cosmos DB offers strong, bounded staleness, session, consistent prefix, and eventual consistency. I select the weakest guarantees that still satisfy the user-visible contract rather than assuming strongest is always best or fastest. Session consistency is common because a correctly propagated session can support read-your-writes behavior without demanding global strong reads. The trade-off includes latency, availability, and read cost. Consistency does not create cross-partition business transactions, and a client cannot request stronger guarantees than the account's configured policy supports.

**Real-World Analogy or Example:** After updating a delivery address, seeing your own change immediately is different from requiring every office worldwide to see it at the same instant.

**Implementation Details:** This helper shows a session read for an account whose policy permits it. The caller must propagate an appropriate session token when the workflow crosses client instances.

```csharp
using Microsoft.Azure.Cosmos;

public static class SessionRead
{
    public static Task<ItemResponse<object>> ReadAsync(
        Container container, string id, string tenantId,
        string sessionToken, CancellationToken cancellationToken)
        => container.ReadItemAsync<object>(
            id, new PartitionKey(tenantId),
            new ItemRequestOptions
            {
                ConsistencyLevel = ConsistencyLevel.Session,
                SessionToken = sessionToken
            },
            cancellationToken);
}
```

| Level | Main read guarantee | Design consideration |
|---|---|---|
| Strong | Most recent committed write | Coordination, topology, latency |
| Bounded staleness | Lag bounded by configured versions or time | Bounds are an account-policy decision |
| Session | Session-scoped ordering and read-your-writes guarantees | Preserve session context across relevant requests |
| Consistent prefix | Writes are not observed out of prefix order | Reads can still be stale |
| Eventual | Replicas converge without further updates | No immediate freshness or ordering guarantee |

Guarantees have defined scopes; do not infer global transaction ordering across unrelated partitions. A singleton client manages observed session tokens locally but does not automatically transfer them between independent application instances.

**References:** [Azure SQL overview](https://learn.microsoft.com/azure/azure-sql/database/sql-database-paas-overview), [Cosmos .NET practices](https://learn.microsoft.com/azure/cosmos-db/nosql/best-practice-dotnet), [partitioning](https://learn.microsoft.com/azure/cosmos-db/partitioning-overview), [request units](https://learn.microsoft.com/azure/cosmos-db/request-units), [consistency](https://learn.microsoft.com/azure/cosmos-db/consistency-levels).
