Notes are prepared by Harshal Dhake

<pre>
<a href="#n9">9. AZURE COSMOS DB ADVANCED</a>
│   │
│   ├── <a href="#n9-1">9.1 Global Distribution</a>
│   │   ├── <a href="#n9-1-1">Multi-Region Replication</a>
│   │   ├── <a href="#n9-1-2">Single-Region Writes</a>
│   │   ├── <a href="#n9-1-3">Multi-Region Writes</a>
│   │   ├── <a href="#n9-1-4">Automatic Failover</a>
│   │   ├── <a href="#n9-1-5">Regional Failover</a>
│   │   └── <a href="#n9-1-6">Conflict Resolution</a>
│   │
│   ├── <a href="#n9-2">9.2 Change Feed</a>
│   │   ├── <a href="#n9-2-1">What is Change Feed?</a>
│   │   ├── <a href="#n9-2-2">Change Feed Processor</a>
│   │   ├── <a href="#n9-2-3">Lease Container</a>
│   │   ├── <a href="#n9-2-4">Azure Functions Trigger</a>
│   │   ├── <a href="#n9-2-5">Event-Driven Processing</a>
│   │   └── <a href="#n9-2-6">Change Feed Modes</a>
│   │
│   ├── <a href="#n9-3">9.3 Performance Optimization</a>
│   │   ├── <a href="#n9-3-1">RU Consumption</a>
│   │   ├── <a href="#n9-3-2">Query Metrics</a>
│   │   ├── <a href="#n9-3-3">Point Reads vs Queries</a>
│   │   ├── <a href="#n9-3-4">Partition Key Optimization</a>
│   │   ├── <a href="#n9-3-5">Index Optimization</a>
│   │   ├── <a href="#n9-3-6">Pagination</a>
│   │   ├── <a href="#n9-3-7">Continuation Tokens</a>
│   │   ├── <a href="#n9-3-8">Handling HTTP 429</a>
│   │   └── <a href="#n9-3-9">SDK Retry Policies</a>
│   │
│   ├── <a href="#n9-4">9.4 Security</a>
│   │   ├── <a href="#n9-4-1">Account Keys</a>
│   │   ├── <a href="#n9-4-2">Microsoft Entra ID</a>
│   │   ├── <a href="#n9-4-3">Cosmos DB Data-Plane RBAC</a>
│   │   ├── <a href="#n9-4-4">Managed Identity</a>
│   │   ├── <a href="#n9-4-5">Private Endpoints</a>
│   │   ├── <a href="#n9-4-6">Network Firewall</a>
│   │   ├── <a href="#n9-4-7">Encryption</a>
│   │   └── <a href="#n9-4-8">Key Vault Integration</a>
│   │
│   └── <a href="#n9-5">9.5 Backup and Monitoring</a>
│       ├── <a href="#n9-5-1">Periodic Backup</a>
│       ├── <a href="#n9-5-2">Continuous Backup</a>
│       ├── <a href="#n9-5-3">Point-in-Time Restore</a>
│       ├── <a href="#n9-5-4">Azure Monitor</a>
│       ├── <a href="#n9-5-5">Diagnostic Logs</a>
│       ├── <a href="#n9-5-6">Application Insights</a>
│       └── <a href="#n9-5-7">Cost Monitoring</a>
│
</pre>

> **Scope:** Cosmos DB for NoSQL study notes. Snippets are independent; no cloud access, failover, restore, or data operation was executed. Synthetic CLI resources are `rg-study` / `studycosmos`.
>
> **C# fixture:** Supported modern .NET, `Microsoft.Azure.Cosmos` v3, `Azure.Identity`, and explicit compatible `Newtonsoft.Json` 13.0.4+. Reuse a client for the application lifetime. Local examples use an authorized developer identity; deployed applications should deliberately choose their workload identity. A fresh deadline applies to each exercise.

<a id="n9"></a>
# 9. AZURE COSMOS DB ADVANCED

**Simplest Definition:** Advanced Cosmos design makes distributed behavior, change processing, performance, security, and recovery explicit.

**How to Explain in an Interview:** I move beyond successful CRUD calls to ask how the system behaves under skew, retries, regional outages, credential changes, and accidental data loss. Replication, change feed, backups, and diagnostics solve different problems and must not be confused. I define latency and recovery objectives, choose the simplest topology that meets them, and test failure behavior. The trade-off is resilience and visibility versus cost and operational complexity. A feature being enabled is not proof that the complete application can recover correctly.

**Real-World Analogy or Example:** A logistics network needs dispatch, incident response, access control, and recoverable records, not just warehouses.

**Implementation Details:** Shared fixture for bounded console exercises; `orders` and `/id`-partitioned `leases` already exist.

```csharp
using Azure.Identity;
using Microsoft.Azure.Cosmos;
using Newtonsoft.Json;

string endpoint = Environment.GetEnvironmentVariable("COSMOS_ENDPOINT")
    ?? throw new InvalidOperationException("COSMOS_ENDPOINT is required.");
using var client = new CosmosClient(endpoint, new DefaultAzureCredential());
var database = client.GetDatabase("interview_sandbox");
var container = database.GetContainer("orders"); // /tenantId
var leases = database.GetContainer("leases");    // /id
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
var ct = deadline.Token;

public sealed record OrderDoc(
    [property: JsonProperty("id")] string Id,
    [property: JsonProperty("tenantId")] string TenantId,
    [property: JsonProperty("status")] string Status);
```

Query examples use those three fields; performance examples also assume the declared optional ISO string `createdAt`. Types belong in separate files in a real project.

```mermaid
flowchart TD
    A[Application contract] --> R[Regional topology and failover]
    A --> C[Change processing and idempotency]
    A --> S[Identity and private access]
    A --> P[Measured performance]
    A --> B[Backup and restore drills]
    R --> V[Verified operating runbook]
    C --> V
    S --> V
    P --> V
    B --> V
```

---

<a id="n9-1"></a>
## 9.1 Global Distribution

**Simplest Definition:** Global distribution places database replicas in multiple Azure regions with defined read and write behavior.

**How to Explain in an Interview:** I start with user geography and recovery requirements, then choose regions, write topology, consistency, and SDK preferences together. More regions can improve read proximity and resilience, but they also increase costs and coordination. The trade-off is not solved by adding replicas alone: the API, identity path, network, and application tier must support the same recovery plan. I measure normal latency and rehearse regional failure with explicit RTO and RPO expectations rather than assuming failover means no interruption or possible data loss.

**Real-World Analogy or Example:** Regional branches help only if staff, routing, and the ledger can continue operating when one branch closes.

**Implementation Details:** Read the actual topology.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{locations:locations[].{region:locationName,priority:failoverPriority},multiWrite:enableMultipleWriteLocations}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Topology inspection failed.' }
```

<a id="n9-1-1"></a>
### Multi-Region Replication

**Simplest Definition:** Multi-region replication maintains copies of account data in configured geographic locations.

**How to Explain in an Interview:** Replication supports regional reads and resilience, with observed freshness governed by consistency and topology. I account for replicated data, capacity, and cross-region behavior in the design. Replicas are not independent historical backups, because a mistaken update or deletion can propagate. The trade-off is geographic availability and latency versus cost and coordination. I also verify that the SDK prefers appropriate regions and that private networking permits those paths, rather than assuming every client automatically takes the cheapest or nearest route.

**Real-World Analogy or Example:** Branch offices maintain working copies, while historical archives serve a different recovery purpose.

**Implementation Details:** Client options for a separately constructed long-lived client:

```csharp
var options = new CosmosClientOptions
{
    ApplicationPreferredRegions = new List<string>
    {
        Regions.EastUS, Regions.WestUS
    }
};
```

The listed regions must actually exist on the account; preferences do not add them.

<a id="n9-1-2"></a>
### Single-Region Writes

**Simplest Definition:** A single-write account has one active write region while supported additional regions serve replicas.

**How to Explain in an Interview:** Single-region writes simplify write ownership and avoid the same class of concurrent multi-region conflict resolution. Remote writers may pay geographic latency, and losing the write region requires the configured recovery behavior. The trade-off is simpler semantics versus write locality and failover dependence. I verify failover priorities, account policy, and SDK endpoint discovery. I also keep retry and idempotency logic because a single write region does not eliminate transient errors or uncertain commit outcomes.

**Real-World Analogy or Example:** Several offices can read the ledger, but one office approves changes at a time.

**Implementation Details:**

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{multiWrite:enableMultipleWriteLocations,writers:writeLocations[].locationName}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Write-region inspection failed.' }
```

One configured region is different from a multi-region account with one active writer.

<a id="n9-1-3"></a>
### Multi-Region Writes

**Simplest Definition:** Multi-region writes allow supported account regions to accept writes rather than routing all writes through one region.

**How to Explain in an Interview:** I choose multi-region writes only when active-active requirements justify the additional semantics and cost. Local writes can reduce geographic write latency, but concurrent updates to the same item need supported conflict behavior and careful business design. They are not a free performance switch or a substitute for an invariant-preserving model. The trade-off is write locality and resilience versus conflict complexity and topology constraints. I verify compatible consistency settings and test concurrent updates and regional failures before relying on the configuration.

**Real-World Analogy or Example:** Several offices can approve changes, so conflicting instructions need an agreed resolution rule.

**Implementation Details:** Inspect the flag rather than turning it on as an unreviewed optimization.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query enableMultipleWriteLocations --output json
if ($LASTEXITCODE -ne 0) { throw 'Multi-write inspection failed.' }
```

Prefer single-write topology when it already meets the requirements.

<a id="n9-1-4"></a>
### Automatic Failover

**Simplest Definition:** Automatic failover lets the service perform configured regional role changes when supported failure conditions occur.

**How to Explain in an Interview:** I configure failover as part of a tested recovery design, not as a promise of zero downtime. Account topology and priorities determine supported behavior, while clients must discover the new writable or readable endpoints. Consistency and failure timing affect the recovery contract. The trade-off is less manual incident work versus still needing appropriate application retries, timeouts, and dependency resilience. I monitor failover events and verify that DNS, network rules, and the application tier continue to work after the change.

**Real-World Analogy or Example:** A backup control room can take over, but phones and staff procedures must also switch.

**Implementation Details:**

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{automatic:enableAutomaticFailover,locations:locations[].{region:locationName,priority:failoverPriority}}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Failover configuration inspection failed.' }
```

A configuration read is not a failover test.

<a id="n9-1-5"></a>
### Regional Failover

**Simplest Definition:** Regional failover moves supported service roles or application traffic away from an unavailable or intentionally evacuated region.

**How to Explain in an Interview:** I distinguish planned drills from unplanned incidents and database failover from application traffic routing. A full exercise checks writes, reads, identities, private connectivity, queues, and recovery of normal operations. I measure time to useful service and any data-recovery gap rather than only the moment a portal status changes. The trade-off is rehearsal effort and controlled risk versus discovering hidden regional dependencies during an outage. Production drills need explicit approval, scope, rollback criteria, and operational ownership.

**Real-World Analogy or Example:** Evacuating a branch requires redirecting customers and restoring operations, not just changing the office nameplate.

**Implementation Details:** A runbook acceptance contract, not an executed failover command:

```json
{
  "exercise": "approved regional failover drill",
  "verify": ["authorized write", "read-your-writes contract", "dependency access"],
  "record": ["recovery duration", "errors", "data reconciliation"],
  "abortOn": ["unexpected data divergence", "uncontrolled dependency failures"]
}
```

<a id="n9-1-6"></a>
### Conflict Resolution

**Simplest Definition:** Conflict resolution decides how competing distributed writes are reconciled under the configured policy.

**How to Explain in an Interview:** In multi-write designs, two regions may update the same logical item concurrently. A supported policy can select or resolve a winning state, but that does not necessarily preserve a business invariant such as available stock. I prefer models that avoid needless contention and define which changes can safely merge. The trade-off is write availability versus application semantics. An ETag protects certain local optimistic-concurrency operations, but I do not treat it as a universal distributed merge algorithm.

**Real-World Analogy or Example:** Two branches can submit different corrections; choosing the latest form is not always the same as choosing the correct business outcome.

**Implementation Details:** Inspect the container's actual resolution mode.

```csharp
var response = await container.ReadContainerAsync(cancellationToken: ct);
Console.WriteLine(response.Resource.ConflictResolutionPolicy.Mode);
```

Verify the API/topology's supported policy and test conflicting updates with domain-specific assertions.

---

<a id="n9-2"></a>
## 9.2 Change Feed

**Simplest Definition:** Change feed exposes supported item changes for incremental downstream processing.

**How to Explain in an Interview:** I use change feed for projections, integration, and incremental processing rather than repeatedly scanning all items. Its mode determines whether I see only latest create/update versions or all supported versions and deletes. Processing can be repeated around failures, so consumers need durable idempotency. The trade-off is efficient incremental work versus checkpoints, lease management, and lag. I do not assume one global order across every partition or that change feed alone atomically commits a side effect in another system.

**Real-World Analogy or Example:** Follow a change log rather than rereading the entire filing cabinet after every update.

**Implementation Details:** Build a latest-version processor using precreated resources.

```csharp
var processor = container.GetChangeFeedProcessorBuilder<OrderDoc>(
        "order-observer",
        (IReadOnlyCollection<OrderDoc> changes, CancellationToken token) =>
        {
            Console.WriteLine($"Observed {changes.Count} changed items.");
            return Task.CompletedTask;
        })
    .WithInstanceName("worker-1")
    .WithLeaseContainer(leases)
    .Build();
```

This observer logs counts only. The host must start and stop the processor; a real handler awaits durable work before returning.

<a id="n9-2-1"></a>
### What is Change Feed?

**Simplest Definition:** It is an incremental sequence of supported changes from a Cosmos container.

**How to Explain in an Interview:** Change feed allows applications to react to data changes without an application-managed poll of every document. Latest-version mode can collapse intermediate updates and does not capture deletes; other supported modes have different prerequisites and retention. The trade-off is convenient incremental access versus not treating every mode as a complete audit log. I define required event fidelity, ordering scope, replay behavior, and retention before selecting the mode and deciding whether explicit domain events are still necessary.

**Real-World Analogy or Example:** A summary of current changed files differs from a complete record of every edit and deletion.

**Implementation Details:** A pull iterator for the latest-version feed:

```csharp
using var iterator = container.GetChangeFeedIterator<OrderDoc>(
    ChangeFeedStartFrom.Beginning(), ChangeFeedMode.LatestVersion);
var page = await iterator.ReadNextAsync(ct);
Console.WriteLine($"Changed items on this read: {page.Count}");
```

Do not run a full historic replay against production just to test connectivity.

<a id="n9-2-2"></a>
### Change Feed Processor

**Simplest Definition:** The processor coordinates change-feed consumption, leases, and checkpointing across application instances.

**How to Explain in an Interview:** The processor distributes work among instances sharing a processor identity and lease container. A successful callback allows progress to be checkpointed; failure or restart can lead to reprocessing. I await all durable work and make side effects idempotent rather than launching fire-and-forget tasks. The trade-off is managed coordination versus lifecycle, permissions, and handler correctness. I also monitor lag and throughput so downstream slowness is visible rather than assuming a running worker is keeping up.

**Real-World Analogy or Example:** Dispatchers divide routes and record completed checkpoints, but a lost completion receipt can cause a route segment to repeat.

**Implementation Details:** Using the processor built under 9.2, this bounded exercise always stops it.

```csharp
await processor.StartAsync();
try
{
    await Task.Delay(TimeSpan.FromSeconds(2), ct);
}
finally
{
    await processor.StopAsync();
}
```

Use the application's host lifecycle for a real long-running worker; two seconds is not a completeness test.

<a id="n9-2-3"></a>
### Lease Container

**Simplest Definition:** A lease container stores coordination and progress information for change-feed processing.

**How to Explain in an Interview:** Leases let processor instances share work and resume after restarts. The monitored data and lease container have different access needs: a worker may read source items but must write its lease state. I provision the expected partition key and capacity and choose processor names so independent consumers do not accidentally share progress. The trade-off is reliable coordination versus another resource and lifecycle to manage. Deleting leases can trigger replay or disrupt ownership, so it is an operational action, not routine cleanup.

**Real-World Analogy or Example:** A shared dispatch ledger records who owns each route and how far they have progressed.

**Implementation Details:** Validate the lease container's configured key.

```csharp
var response = await leases.ReadContainerAsync(cancellationToken: ct);
Console.WriteLine(string.Join(", ", response.Resource.PartitionKeyPaths));
```

This chapter assumes `/id`; use the processor/extension version's documented lease requirements and preprovision through deployment automation.

<a id="n9-2-4"></a>
### Azure Functions Trigger

**Simplest Definition:** The Cosmos DB Functions trigger invokes a function as supported changes are processed.

**How to Explain in an Interview:** A Functions trigger wraps change-feed processing in the Functions hosting model. I configure the monitored container, lease storage, identity, and supported extension version, then implement an idempotent handler. I do not assume broker-style retries, poison queues, or dead-letter behavior automatically apply to this trigger. The trade-off is less worker orchestration versus extension-specific failure and checkpoint semantics. Critical failures need explicit monitoring and a deliberate recovery design so a handler error does not silently lose a business action.

**Real-World Analogy or Example:** An automated clerk receives change batches, but its error-handling policy still needs to be defined.

**Implementation Details:** Independent .NET isolated-worker function with the current compatible Cosmos extension:

```csharp
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

public sealed class OrderChanges(ILogger<OrderChanges> logger)
{
    [Function("OrderChanges")]
    public void Run(
        [CosmosDBTrigger("interview_sandbox", "orders",
            Connection = "CosmosConnection",
            LeaseContainerName = "leases",
            CreateLeaseContainerIfNotExists = false)]
        IReadOnlyList<OrderDoc> changes)
        => logger.LogInformation("Received {Count} changes.", changes.Count);
}
```

Requires `Microsoft.Azure.Functions.Worker.Extensions.CosmosDB`, the shared `OrderDoc` in its own file, and configured identity-based connection settings. This function only logs; it does not claim to implement a durable business effect.

<a id="n9-2-5"></a>
### Event-Driven Processing

**Simplest Definition:** Event-driven processing reacts to changes rather than synchronously coupling every downstream action to the original request.

**How to Explain in an Interview:** I use change feed to update read models or publish integration messages, with explicit event IDs and versions where required. A database change and a message send are not automatically one cross-service transaction. An outbox can place the durable event record beside the business write, while a publisher and consumers tolerate repeats. The trade-off is decoupling and buffering versus eventual consistency, lag, and recovery state. I distinguish document-change notifications from domain events that intentionally preserve business meaning.

**Real-World Analogy or Example:** Recording a sale triggers billing and shipping work, but those departments finish on their own schedules.

**Implementation Details:** A synthetic outbox item written atomically with its business item in the same partition:

```json
{
  "id": "evt-order42-closed-v3",
  "tenantId": "demo",
  "type": "outbox",
  "eventType": "OrderClosed",
  "orderId": "order-42",
  "sourceVersion": 3
}
```

Consumers deduplicate durably by event identity; a process-memory set is not sufficient.

<a id="n9-2-6"></a>
### Change Feed Modes

**Simplest Definition:** Change-feed modes determine which versions and deletion information are available to a consumer.

**How to Explain in an Interview:** Latest-version mode is useful for consumers that need current changed items, but it can omit intermediate versions and does not capture deletes. All versions and deletes mode offers a richer history with continuous-backup and supported client/configuration requirements, bounded by its retention. The trade-off is fidelity versus prerequisites and operational constraints. I verify current feature support and choose the mode per consumer; enabling a richer mode elsewhere does not change an existing latest-version handler into an audit consumer.

**Real-World Analogy or Example:** A latest-file list and a version-control history answer different questions.

**Implementation Details:** Explicit mode selection for a latest-version pull reader:

```csharp
ChangeFeedMode mode = ChangeFeedMode.LatestVersion;
using var iterator = container.GetChangeFeedIterator<OrderDoc>(
    ChangeFeedStartFrom.Now(), mode);
```

| Mode | Captures | Main constraint |
|---|---|---|
| Latest version | Latest available creates/updates | No delete or every-intermediate-version guarantee |
| All versions and deletes | Supported creates, updates, deletes, versions | Continuous backup, retention, supported SDK/configuration |

---

<a id="n9-3"></a>
## 9.3 Performance Optimization

**Simplest Definition:** Performance optimization reduces measured work and latency while preserving the required data contract.

**How to Explain in an Interview:** I collect a baseline under representative volume, concurrency, and key skew. Then I target expensive query shapes, poor routing, excess payload, index amplification, client misuse, and saturation. I change one meaningful factor and compare request charge, tail latency, errors, and correctness. The trade-off is optimization effort and additional read models versus repeated runtime cost. I do not conclude that an operation is efficient from its row count or a single warm request, and I avoid using endless retries to hide sustained overload.

**Real-World Analogy or Example:** Measure the bottleneck before buying a faster conveyor belt.

**Implementation Details:** Record observable response properties without logging the document.

```csharp
var response = await container.ReadItemAsync<OrderDoc>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
Console.WriteLine($"RU={response.RequestCharge}, ActivityId={response.ActivityId}");
```

<a id="n9-3-1"></a>
### RU Consumption

**Simplest Definition:** RU consumption measures the work charged by database operations.

**How to Explain in an Interview:** I track RU per operation and aggregate across all query pages and request types. Large items, broad scans, indexing, consistency, and fan-out can change the charge substantially. The trade-off is a normalized cost signal versus incomplete conclusions from one number. I correlate it with latency, throttling, and workload distribution; a low average charge can still coexist with a hot key. Optimization must preserve results and reliability, not simply return less data than the business requested.

**Real-World Analogy or Example:** Track fuel per delivery and total route fuel, not just the number of receipts printed.

**Implementation Details:** Measure a bounded query page.

```csharp
using var iterator = container.GetItemQueryIterator<OrderDoc>(
    new QueryDefinition("SELECT TOP 20 * FROM c WHERE c.tenantId = @t")
        .WithParameter("@t", "demo"),
    requestOptions: new QueryRequestOptions
    {
        PartitionKey = new PartitionKey("demo"), MaxItemCount = 20
    });
var page = await iterator.ReadNextAsync(ct);
Console.WriteLine(page.RequestCharge);
```

Additional pages add additional charge.

<a id="n9-3-2"></a>
### Query Metrics

**Simplest Definition:** Query metrics and diagnostics explain aspects of a query's execution and index use.

**How to Explain in an Interview:** I use metrics to compare retrieved versus returned work, index utilization, timing, and request charge. They help distinguish scanning, fan-out, client delay, and other bottlenecks, but they still need workload context. The trade-off is useful evidence versus diagnostics overhead and sensitive operational detail. I enable detailed index metrics for investigation rather than every hot-path call, capture the complete page set when measuring totals, and avoid parsing diagnostic strings as a stable application protocol.

**Real-World Analogy or Example:** A delivery report showing distance, waiting time, and sorting time explains more than total duration alone.

**Implementation Details:**

```csharp
using var iterator = container.GetItemQueryIterator<OrderDoc>(
    "SELECT TOP 10 * FROM c",
    requestOptions: new QueryRequestOptions
    {
        PartitionKey = new PartitionKey("demo"),
        PopulateIndexMetrics = true,
        MaxItemCount = 10
    });
var page = await iterator.ReadNextAsync(ct);
Console.WriteLine(page.IndexMetrics);
```

This intentionally scopes the otherwise broad query through request options.

<a id="n9-3-3"></a>
### Point Reads vs Queries

**Simplest Definition:** A point read addresses one item by ID and partition key; a query evaluates a selection expression.

**How to Explain in an Interview:** When I know the complete item address, I prefer ReadItem because it avoids query-engine work. A SELECT filtered by ID and tenant is still a query and can have a different cost profile. Queries are appropriate for lists and unknown IDs, not inherently wrong. The trade-off is direct addressing versus flexible selection. I design application contracts to retain key information and measure comparable operations rather than claiming that a query returning one item must cost the same as a point read.

**Real-World Analogy or Example:** Retrieve a parcel from its exact locker instead of searching a catalog for the locker number you already know.

**Implementation Details:**

```csharp
var read = await container.ReadItemAsync<OrderDoc>(
    "order-42", new PartitionKey("demo"), cancellationToken: ct);
Console.WriteLine(read.Resource.Status);
```

Not-found remains an explicit outcome to map at the API boundary.

<a id="n9-3-4"></a>
### Partition Key Optimization

**Simplest Definition:** Key optimization aligns routing and distribution with the workload rather than repeatedly paying for fan-out or hotspots.

**How to Explain in an Interview:** I first check whether the application simply omitted a known key; adding correct request scoping can solve that without migration. If the dominant workload fundamentally needs another access dimension or one full key outgrows its limits, I evaluate a new model and supported re-key tooling. The trade-off is migration effort versus lasting operational cost. I validate full-key growth, prefix behavior, transaction needs, and access controls before choosing a replacement, not merely a property with many distinct values.

**Real-World Analogy or Example:** Sometimes a parcel only needs its missing postcode; sometimes the entire depot map needs redesign.

**Implementation Details:**

```csharp
var options = new QueryRequestOptions
{
    PartitionKey = new PartitionKey("demo"),
    MaxItemCount = 20
};
```

This scopes the current key. It cannot change a poorly chosen container key path.

<a id="n9-3-5"></a>
### Index Optimization

**Simplest Definition:** Index optimization keeps the index structures needed by real reads while avoiding unnecessary maintenance.

**How to Explain in an Interview:** I review high-cost queries and required sort shapes before changing indexes. A composite can be mandatory for a multi-property sort, while excluding unused payload paths can reduce write work. The trade-off is read flexibility versus write and storage amplification. I preserve the existing policy, wait for transformation, and test important queries before rollout. Adding every recommendation indiscriminately can bloat indexes, while removing a path based on one quiet day can break a less frequent but critical workflow.

**Real-World Analogy or Example:** Maintain the catalog entries readers need, not every imaginable ordering of every field.

**Implementation Details:** Inspect current path counts before proposing changes.

```csharp
var response = await container.ReadContainerAsync(cancellationToken: ct);
var policy = response.Resource.IndexingPolicy;
Console.WriteLine($"Included={policy.IncludedPaths.Count}, Composites={policy.CompositeIndexes.Count}");
```

See section 8 for valid path syntax and matching sort directions.

<a id="n9-3-6"></a>
### Pagination

**Simplest Definition:** Pagination returns bounded portions of a result instead of materializing an unlimited list.

**How to Explain in an Interview:** I use the SDK iterator and continuation mechanism for sequential navigation. MaxItemCount is a requested page size, not a guarantee of exactly that many rows; an empty page can still have more results. The trade-off is incremental work and bounded memory versus maintaining navigation context. I avoid deep OFFSET pagination and stop only when the iterator/token indicates completion, not simply when one page is short. Mutable data also means pagination is not automatically a frozen snapshot.

**Real-World Analogy or Example:** A clerk gives the next batch with a bookmark, even if one internal batch happens to contain no matching files.

**Implementation Details:**

```csharp
using var iterator = container.GetItemQueryIterator<OrderDoc>(
    "SELECT * FROM c",
    requestOptions: new QueryRequestOptions
    {
        PartitionKey = new PartitionKey("demo"), MaxItemCount = 20
    });
var page = await iterator.ReadNextAsync(ct);
Console.WriteLine($"Rows={page.Count}; HasMore={iterator.HasMoreResults}");
```

This reads one service page, not all results.

<a id="n9-3-7"></a>
### Continuation Tokens

**Simplest Definition:** A continuation token is an opaque bookmark for resuming a supported query.

**How to Explain in an Interview:** I return the token with a page and pass it back unchanged for the same query and authorized scope. I do not parse it, invent offsets from it, or reuse it with different filters and sort order. The trade-off is efficient sequential paging versus a navigation contract and query-shape limitations, including grouped and some distinct queries. A token is not authorization, encryption, or a permanent application identity, so I bound input size and protect any surrounding pagination envelope appropriately.

**Real-World Analogy or Example:** A bookmark belongs to one edition and reading order, not an arbitrary different book.

**Implementation Details:** `incomingToken` is a validated, bounded token or null for the first page.

```csharp
string? incomingToken = null;
using var iterator = container.GetItemQueryIterator<OrderDoc>(
    "SELECT * FROM c",
    continuationToken: incomingToken,
    requestOptions: new QueryRequestOptions
    {
        PartitionKey = new PartitionKey("demo"), MaxItemCount = 20
    });
var page = await iterator.ReadNextAsync(ct);
string? nextToken = page.ContinuationToken;
```

Do not log opaque tokens by default.

<a id="n9-3-8"></a>
### Handling HTTP 429

**Simplest Definition:** HTTP 429 indicates that a request encountered rate limiting or capacity pressure.

**How to Explain in an Interview:** The Cosmos SDK already retries supported throttled operations within configured limits and respects service retry guidance. If 429 reaches my code, I report it and decide how the API communicates bounded backpressure. I investigate sustained load and key skew instead of adding an immediate infinite retry loop. The trade-off is transient resilience versus latency and additional pressure. Some retries can be normal; sustained throttling that violates the user contract requires capacity or workload changes, not merely hiding the status.

**Real-World Analogy or Example:** A busy counter asks customers to wait; repeatedly barging in makes the queue worse.

**Implementation Details:** Independent diagnostic wrapper around a fixture read:

```csharp
try
{
    await container.ReadItemAsync<OrderDoc>(
        "order-42", new PartitionKey("demo"), cancellationToken: ct);
}
catch (CosmosException ex)
    when (ex.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
{
    Console.Error.WriteLine($"Throttled. RetryAfter={ex.RetryAfter}; ActivityId={ex.ActivityId}");
    throw;
}
```

The error remains visible; no successful empty result is fabricated.

<a id="n9-3-9"></a>
### SDK Retry Policies

**Simplest Definition:** SDK retry policies bound how eligible transient failures are retried.

**How to Explain in an Interview:** I configure retry attempts and wait budgets alongside the end-to-end request deadline. I distinguish retryable transport or throttling failures from validation, authorization, and optimistic-concurrency outcomes that require different decisions. The trade-off is resilience versus added latency and amplification. Stacking retries at the SDK, repository, API, and caller can multiply attempts, so I define one coherent budget. For writes with an uncertain result, I also need stable identifiers and idempotent semantics rather than assuming every timed-out write failed.

**Real-World Analogy or Example:** A delivery policy needs a total retry budget, not unlimited attempts by every subcontractor.

**Implementation Details:** Options for the long-lived client, not a new client per operation:

```csharp
var options = new CosmosClientOptions
{
    MaxRetryAttemptsOnRateLimitedRequests = 3,
    MaxRetryWaitTimeOnRateLimitedRequests = TimeSpan.FromSeconds(5)
};
```

Propagate cancellation and account for network time outside retry waiting.

---

<a id="n9-4"></a>
## 9.4 Security

**Simplest Definition:** Database security combines identity, permissions, network controls, encryption, and recoverability.

**How to Explain in an Interview:** I prefer an explicit workload identity and narrowly scoped data permissions, then restrict network paths and protect transport. Authentication, authorization, and connectivity are separate checks. I avoid account keys when managed identity can replace them, but enabling identity alone grants no data access. The trade-off is configuration and governance effort versus reduced credential exposure and blast radius. I also plan rotation, auditing, and recovery because a private endpoint or encrypted disk does not prevent an authorized application from making a destructive mistake.

**Real-World Analogy or Example:** A vault needs badges, permission lists, secure routes, locks, and recoverable records.

**Implementation Details:** Inspect nonsecret security posture.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{localAuthDisabled:disableLocalAuth,publicNetworkAccess:publicNetworkAccess}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Security configuration inspection failed.' }
```

<a id="n9-4-1"></a>
### Account Keys

**Simplest Definition:** Account keys are shared credentials that can grant broad account data access.

**How to Explain in an Interview:** I treat keys as high-impact secrets, not convenient strings to embed in an application. Where supported, I migrate clients to Entra-based data access and disable local key authentication only after validating every consumer. If keys remain necessary, I secure storage and rotation and avoid logging them or exposing them to a browser. The trade-off is broad compatibility versus weak per-workload attribution and blast-radius control. A read-only key still exposes data and is not equivalent to a narrowly scoped identity.

**Real-World Analogy or Example:** A shared master key is harder to attribute and restrict than an individually issued room badge.

**Implementation Details:** Check whether local authentication is disabled without retrieving keys.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query disableLocalAuth --output json
if ($LASTEXITCODE -ne 0) { throw 'Local-auth inspection failed.' }
```

Do not print connection strings as a debugging step.

<a id="n9-4-2"></a>
### Microsoft Entra ID

**Simplest Definition:** Entra ID authenticates users and workloads that request access to supported Cosmos data operations.

**How to Explain in an Interview:** Entra issues an access token for the intended resource, and Cosmos evaluates the caller's data-plane permissions. I distinguish the tenant, client/application identity, principal, and target audience. The trade-off is identity configuration versus avoiding broad shared keys and gaining clearer attribution. A successful token request proves neither Cosmos authorization nor network reachability. I also deliberately select developer credentials locally and workload credentials in production so the application does not unexpectedly authenticate as whichever account happens to be available.

**Real-World Analogy or Example:** A trusted identity office issues a badge, but the records room still checks its permissions.

**Implementation Details:** Authenticate without printing the token.

```csharp
var credential = new DefaultAzureCredential();
var token = await credential.GetTokenAsync(
    new Azure.Core.TokenRequestContext(
        new[] { "https://cosmos.azure.com/.default" }), ct);
Console.WriteLine($"Credential expires at {token.ExpiresOn:O}; value not logged.");
```

Reuse credentials through the application's composition root.

<a id="n9-4-3"></a>
### Cosmos DB Data-Plane RBAC

**Simplest Definition:** Data-plane RBAC grants a principal specific Cosmos data actions at a supported account, database, or container scope.

**How to Explain in an Interview:** I separate Azure resource management roles from Cosmos NoSQL data roles. A workload that reads one container should not receive account-wide data contribution or resource-management ownership. I verify effective scope, supported actions, and propagation before diagnosing a denied call. The trade-off is more explicit permission design versus much smaller blast radius. Metadata, query, change-feed, and lease operations can need different actions, and application-level tenant ownership still matters within whatever data scope the database role permits.

**Real-World Analogy or Example:** Permission to maintain the building is different from permission to read one archive.

**Implementation Details:** Inspect existing assignments; this does not create permissions.

```powershell
az cosmosdb sql role assignment list --resource-group rg-study --account-name studycosmos --query "[].{principal:principalId,role:roleDefinitionId,scope:scope}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Data-role inspection failed.' }
```

The `sql` management command group is also used for the NoSQL API.

<a id="n9-4-4"></a>
### Managed Identity

**Simplest Definition:** Managed identity lets a supported Azure workload authenticate without managing its own long-lived password.

**How to Explain in an Interview:** Azure manages the credential lifecycle, while I enable or attach the identity and grant the required Cosmos data role. A system-assigned identity follows its host, whereas a user-assigned identity has a separately managed lifecycle. The trade-off is less secret handling versus environment-specific setup and explicit identity selection. Managed identity does not configure private DNS or database permissions automatically, and a deployment slot or replacement host may not have the same identity as the original application.

**Real-World Analogy or Example:** A company-issued device proves its assigned identity, but still needs permission to open the archive.

**Implementation Details:** Production composition alternative to the local fixture:

```csharp
var credential = new ManagedIdentityCredential();
using var deployedClient = new CosmosClient(endpoint, credential);
```

Construct this once at startup, not beside the existing client in every request. Select the intended user-assigned identity explicitly when applicable.

<a id="n9-4-5"></a>
### Private Endpoints

**Simplest Definition:** A private endpoint exposes a supported Cosmos service connection through a private IP in a virtual network.

**How to Explain in an Interview:** I configure the endpoint, approval, DNS, client route, and application connectivity as one design. Clients should retain the normal service hostname so TLS and supported endpoint discovery work. A private endpoint does not itself disable the public endpoint or grant data permissions. The trade-off is network isolation versus DNS and multi-region path complexity. I test from the workload's actual network, because a successful lookup on my laptop may use a different resolver and tell me little about production.

**Real-World Analogy or Example:** A private entrance needs the correct route and an authorized badge; it does not necessarily close the public door.

**Implementation Details:** Read-only diagnostics from an appropriate Windows workload/network:

```powershell
Resolve-DnsName -Name 'studycosmos.documents.azure.com' -ErrorAction Stop
$test = Test-NetConnection -ComputerName 'studycosmos.documents.azure.com' -Port 443
if (-not $test.TcpTestSucceeded) { throw 'Cosmos HTTPS connectivity failed.' }
```

Direct-mode connectivity can require additional allowed paths/ports. A TCP test does not verify data authorization.

<a id="n9-4-6"></a>
### Network Firewall

**Simplest Definition:** Network firewall settings restrict which supported network paths may reach an account.

**How to Explain in an Interview:** I combine account network rules with identity permissions rather than treating an allowed IP as authorization. I review public access, selected network rules, private endpoints, and service-specific options. Broad exceptions can weaken intended isolation, and outbound address changes can break a previously allowed path. The trade-off is tighter access versus operational connectivity planning. I inspect the actual denied path and originating workload instead of temporarily opening the service to all networks as a routine troubleshooting shortcut.

**Real-World Analogy or Example:** A gate restricts roads into a facility, while badges restrict what visitors can do after arrival.

**Implementation Details:**

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{public:publicNetworkAccess,ipRules:ipRules[].ipAddressOrRange,vnetRules:virtualNetworkRules[].id}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Network-rule inspection failed.' }
```

Review rule output internally; network topology can itself be sensitive.

<a id="n9-4-7"></a>
### Encryption

**Simplest Definition:** Encryption protects data in transit or at rest using cryptographic keys.

**How to Explain in an Interview:** Cosmos provides encryption at rest and uses secure transport, while customer-managed keys add an explicit key-control responsibility where configured. Encryption does not authorize users or prevent an approved application from reading plaintext. The trade-off is stronger key governance versus availability and lifecycle risk if the key becomes inaccessible. I distinguish service-managed encryption, customer-managed key integration, and application/client-side encryption because each protects a different boundary and affects querying and operations differently.

**Real-World Analogy or Example:** A locked delivery box protects transport, but an authorized recipient still opens and reads the contents.

**Implementation Details:** Inspect whether a customer-managed key URI is configured, without reading key material.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{keyVaultKeyUri:keyVaultKeyUri,defaultIdentity:defaultIdentity}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Encryption configuration inspection failed.' }
```

Plan key rotation, access, recovery, and supported networking before changing CMK configuration.

<a id="n9-4-8"></a>
### Key Vault Integration

**Simplest Definition:** Key Vault can hold unavoidable secrets or keys used by the Cosmos application or supported service encryption configuration.

**How to Explain in an Interview:** I first eliminate database secrets through managed identity where possible. If an external secret remains, I retrieve it with a narrowly authorized identity and define caching and rotation. Cosmos customer-managed encryption keys use a separate service integration and permission model from application secret retrieval. The trade-off is centralized governance versus another dependency and failure path. I never assume placing a value in Key Vault automatically refreshes every application cache or grants the service access to the key.

**Real-World Analogy or Example:** A protected key cabinet helps only if the right person can open it and replacement keys reach the locks.

**Implementation Details:** Independent application-secret example requiring `Azure.Security.KeyVault.Secrets`:

```csharp
using Azure.Security.KeyVault.Secrets;

string vaultUri = Environment.GetEnvironmentVariable("KEY_VAULT_URI")
    ?? throw new InvalidOperationException("KEY_VAULT_URI is required.");
var secretClient = new SecretClient(new Uri(vaultUri), new ManagedIdentityCredential());
var secret = await secretClient.GetSecretAsync(
    "ExternalIntegrationKey", cancellationToken: ct);
Console.WriteLine($"Loaded secret version {secret.Value.Properties.Version}; value not logged.");
```

This does not configure Cosmos customer-managed encryption or require storing a Cosmos account key.

---

<a id="n9-5"></a>
## 9.5 Backup and Monitoring

**Simplest Definition:** Backups support recovery, while monitoring detects behavior and provides evidence for operations.

**How to Explain in an Interview:** I define recovery-time and recovery-point objectives, choose an eligible backup mode, and rehearse restoration into a safe target. Monitoring covers availability, latency, request charge, throttling, lag, and business impact. Replication does not replace backup, and a backup setting does not prove the application can reconnect after restoration. The trade-off is retention and observability cost versus recovery confidence. I protect diagnostic access and avoid logging document bodies or credentials merely because collecting more data seems useful.

**Real-World Analogy or Example:** Security cameras help explain an incident; archived records help rebuild afterward.

**Implementation Details:** Inspect backup policy before planning recovery.

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query backupPolicy --output json
if ($LASTEXITCODE -ne 0) { throw 'Backup policy inspection failed.' }
```

<a id="n9-5-1"></a>
### Periodic Backup

**Simplest Definition:** Periodic backup captures recoverable database state at configured intervals.

**How to Explain in an Interview:** I evaluate backup interval, retention, redundancy, supported restore workflow, and expected data-loss window. Periodic copies do not provide arbitrary point-in-time recovery between every write. The trade-off is a backup model that may fit the requirement versus coarser recovery and operational steps. I check the current service/API support rather than assuming every account has the same defaults or restore process. A recovery exercise must validate the restored data and application configuration, not merely confirm that a backup exists.

**Real-World Analogy or Example:** Nightly photocopies cannot reconstruct every correction made between copies.

**Implementation Details:**

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{type:backupPolicy.type,periodic:backupPolicy.periodicModeProperties}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Periodic backup inspection failed.' }
```

Interpret periodic properties only when that mode is actually configured.

<a id="n9-5-2"></a>
### Continuous Backup

**Simplest Definition:** Continuous backup supports eligible point-in-time restoration within the configured retention window.

**How to Explain in an Interview:** I choose continuous backup when the recovery requirement needs a finer restore point than periodic snapshots provide. I verify the account's supported API, retention tier, costs, and operational constraints. Switching backup modes can have lifecycle restrictions, so it is not an unreviewed toggle. The trade-off is stronger recovery options versus retention and governance considerations. I still need an incident timestamp, authorized restore workflow, network and identity reconfiguration, and a tested way to validate and reconnect the application.

**Real-World Analogy or Example:** A continuously recorded ledger allows reconstruction near a chosen moment, within its retained history.

**Implementation Details:**

```powershell
az cosmosdb show --resource-group rg-study --name studycosmos --query "{type:backupPolicy.type,tier:backupPolicy.continuousModeProperties.tier}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Continuous backup inspection failed.' }
```

Current tiers include documented 7-day and 30-day options; verify the selected account's eligibility and effective policy.

<a id="n9-5-3"></a>
### Point-in-Time Restore

**Simplest Definition:** Point-in-time restore reconstructs supported data at an eligible timestamp from retained backup history.

**How to Explain in an Interview:** I first stop or contain the source of corruption, identify a safe restore time, and preserve evidence. I restore to the supported target, validate representative data and invariants, then plan application cutover and reconciliation of later legitimate writes. The trade-off is recovery speed versus careful verification and possible data gaps. Restoration does not automatically reproduce every external dependency, permission, or application setting, so I include identity, networking, consistency, and downstream effects in the runbook.

**Real-World Analogy or Example:** Recover a ledger edition before the mistake, then reconcile legitimate transactions recorded afterward.

**Implementation Details:** Illustrative restore command only; running it creates a real target and requires an eligible continuous-backup source and authorized operator.

```powershell
az cosmosdb restore --account-name studycosmos --resource-group rg-study --target-database-account-name studycosmos-restored --restore-timestamp '2026-12-08T10:00:00Z' --location eastus
if ($LASTEXITCODE -ne 0) { throw 'Restore request failed.' }
```

The example timestamp is synthetic and may not be restorable. Do not delete the source or switch production traffic based only on command acceptance.

<a id="n9-5-4"></a>
### Azure Monitor

**Simplest Definition:** Azure Monitor collects and analyzes supported resource metrics, logs, and alerts.

**How to Explain in an Interview:** I monitor user-impact signals and database saturation together: latency, errors, RU consumption, throttling, storage, and regional health. Metrics, activity events, and resource logs have different collection paths and retention. The trade-off is useful visibility versus ingestion cost and alert noise. I discover actual metric definitions and configure actionable thresholds with owners and runbooks, rather than assuming CPU or one global average can describe a distributed database's health.

**Real-World Analogy or Example:** A control room needs both overall traffic and the queue at the busiest gate.

**Implementation Details:** Discover available metrics for the intended account.

```powershell
$id = az cosmosdb show --resource-group rg-study --name studycosmos --query id --output tsv
if ($LASTEXITCODE -ne 0) { throw 'Resource lookup failed.' }
az monitor metrics list-definitions --resource $id --query "[].{name:name.value,unit:unit}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Metric discovery failed.' }
```

<a id="n9-5-5"></a>
### Diagnostic Logs

**Simplest Definition:** Diagnostic logs provide detailed service events and request information when collection is configured.

**How to Explain in an Interview:** I enable the required categories and destination deliberately and understand whether the workspace uses resource-specific tables or a legacy schema. Detailed request logs can help correlate failures, charges, and activity IDs, but they add cost and may expose sensitive operational metadata. The trade-off is investigation depth versus volume and privacy. I bound queries by time and resource, verify ingestion, and do not conclude that no requests failed simply because the expected log table is empty.

**Real-World Analogy or Example:** A camera helps only if it was recording the correct entrance during the incident.

**Implementation Details:** Workspace query for configured resource-specific data-plane logs:

```kusto
CDBDataPlaneRequests
| where TimeGenerated > ago(1h)
| where toint(StatusCode) == 429
| summarize ThrottledRequests = count()
          by DatabaseName, CollectionName, bin(TimeGenerated, 5m)
```

Schema and available categories depend on configuration. Do not export raw query text or document identifiers without reviewing sensitivity.

<a id="n9-5-6"></a>
### Application Insights

**Simplest Definition:** Application Insights connects application requests, dependencies, logs, and traces for end-to-end diagnosis.

**How to Explain in an Interview:** Database metrics show service behavior, while application traces show which user operation was affected and where time was spent. I correlate Cosmos activity IDs and safe operation context with request traces and verify supported SDK instrumentation. The trade-off is richer diagnostics versus telemetry overhead and privacy. Automatic HTTP instrumentation alone may not describe every Cosmos transport operation, so I test actual spans and avoid duplicate telemetry pipelines. Sampling and ingestion delay also affect what the portal shows.

**Real-World Analogy or Example:** A parcel's complete journey connects the warehouse delay to the customer's late delivery.

**Implementation Details:** Independent ASP.NET Core startup with the compatible `Microsoft.OpenTelemetry` package; set the ingestion connection string externally.

```csharp
using Microsoft.OpenTelemetry;

var builder = WebApplication.CreateBuilder(args);
builder.UseMicrosoftOpenTelemetry(options =>
{
    options.Exporters = ExportTarget.AzureMonitor;
});
var app = builder.Build();
app.MapGet("/health/live", () => Results.Ok());
app.Run();
```

Configure Cosmos-specific tracing support for the selected SDK and verify emitted dependencies. Do not initialize a second overlapping distro in an already instrumented application.

<a id="n9-5-7"></a>
### Cost Monitoring

**Simplest Definition:** Cost monitoring connects actual spending with workload, capacity, storage, regions, and retention.

**How to Explain in an Interview:** I combine billing views with operational evidence because RU charge alone is not the whole invoice. Provisioned allocation, autoscale behavior, serverless consumption, storage, backup, and regions have different cost drivers. The trade-off is visibility and tagging effort versus finding waste before it becomes routine. I set budgets and anomaly alerts, but I do not assume a budget automatically stops the service. Optimization must preserve latency, correctness, and recovery requirements and be verified under representative demand.

**Real-World Analogy or Example:** Fuel receipts explain deliveries, but the fleet bill also includes reserved vehicles, warehouses, and insurance.

**Implementation Details:** This diagnostic-log query attributes observed RU, not complete currency cost.

```kusto
CDBDataPlaneRequests
| where TimeGenerated > ago(24h)
| summarize ObservedRU = sum(RequestCharge), Requests = count()
          by DatabaseName, CollectionName
| top 10 by ObservedRU desc
```

Compare with Azure Cost Management and the account's billing model; diagnostic collection itself can incur charges.

**References:** [Global distribution](https://learn.microsoft.com/azure/cosmos-db/distribute-data-globally), [change feed](https://learn.microsoft.com/azure/cosmos-db/change-feed), [change-feed modes](https://learn.microsoft.com/azure/cosmos-db/change-feed-modes), [.NET practices](https://learn.microsoft.com/azure/cosmos-db/nosql/best-practice-dotnet), [throttling](https://learn.microsoft.com/azure/cosmos-db/nosql/troubleshoot-request-rate-too-large), [data-plane RBAC](https://learn.microsoft.com/azure/cosmos-db/nosql/security/how-to-grant-data-plane-role-based-access), [continuous backup](https://learn.microsoft.com/azure/cosmos-db/continuous-backup-restore-introduction), [monitoring](https://learn.microsoft.com/azure/cosmos-db/monitor).
