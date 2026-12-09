Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-storage">4. Azure Storage</a>
│   ├── <a href="#blob-storage">Blob Storage</a>
│   ├── <a href="#queue-storage">Queue Storage</a>
│   ├── <a href="#table-storage">Table Storage</a>
│   └── <a href="#sas-tokens">SAS Tokens</a>
│
</pre>

> **Setup:** Independent modern .NET examples use `Azure.Identity` and the relevant `Azure.Storage.Blobs`, `Azure.Storage.Queues`, or `Azure.Data.Tables` package. Standard .NET implicit usings are assumed. Resources already exist; code has not been executed.
>
> Deployed examples use a system-assigned `ManagedIdentityCredential` and require the appropriate data-plane role and network access. For local-only practice, use a developer credential such as `DefaultAzureCredential` instead. Reuse SDK clients and credential instances in long-lived applications.

<a id="azure-storage"></a>
# 4. Azure Storage

**Simplest Definition:** Azure Storage provides managed services for objects, messages, files, and structured key-value data.

**How to Explain in an Interview:** I select a storage service from the access pattern rather than treating an account as one universal database. Blob Storage fits objects, Queue Storage fits simple asynchronous work, and Table Storage fits partitioned key-value entities. I also choose redundancy, access controls, retention, and recovery requirements deliberately. Managed storage does not make every copy a backup or every regional failure transparent. The trade-off is operational simplicity versus service-specific limits and semantics, especially around query capabilities, consistency across replicas, and application-level retries.

**Real-World Analogy or Example:** A warehouse uses different areas for sealed packages, work tickets, and indexed records instead of storing everything in one undifferentiated pile.

**Implementation Details:** An account hosts distinct service endpoints. This Blob example reads object metadata and leaves missing-object or authorization errors visible to the caller.

```csharp
using Azure.Identity;
using Azure.Storage.Blobs;

string endpoint = Environment.GetEnvironmentVariable("BLOB_SERVICE_URI")
    ?? throw new InvalidOperationException("BLOB_SERVICE_URI is required.");
var service = new BlobServiceClient(new Uri(endpoint),
    new ManagedIdentityCredential());
var blob = service.GetBlobContainerClient("invoices").GetBlobClient("sample.pdf");
var properties = await blob.GetPropertiesAsync();
Console.WriteLine($"Object length: {properties.Value.ContentLength}");
```

| Need | Starting service | Important caveat |
|---|---|---|
| Documents, images, backups | Blob Storage | Not a relational query engine |
| Simple work queue | Queue Storage | At-least-once processing needs idempotency |
| Partitioned entities | Table Storage | Design queries around partition and row keys |
| Shared file-system access | Azure Files | Different access and protocol requirements |

---

<a id="blob-storage"></a>
## Blob Storage

**Simplest Definition:** Blob Storage holds unstructured objects such as documents, images, and application exports.

**How to Explain in an Interview:** I use blobs when the application needs durable object storage accessed through HTTP APIs and SDKs. Containers organize blobs, and object metadata, access tiers, lifecycle policies, and versioning support different usage patterns. I keep containers private and grant narrowly scoped access rather than assuming a hard-to-guess URL is protection. The trade-off is that blobs are objects, not arbitrary disk files or database rows. Concurrent writes need explicit conditions, and archive-tier retrieval has a rehydration process rather than normal immediate read behavior.

**Real-World Analogy or Example:** A document repository stores each invoice as an addressed package with metadata, rather than as a row containing searchable business rules.

**Implementation Details:** `BLOB_URI` is the URI of a specific destination blob, not a SAS-bearing secret. The identity needs suitable Blob data permissions.

```csharp
using Azure.Identity;
using Azure.Storage.Blobs;

string endpoint = Environment.GetEnvironmentVariable("BLOB_URI")
    ?? throw new InvalidOperationException("BLOB_URI is required.");
var blob = new BlobClient(new Uri(endpoint), new ManagedIdentityCredential());
await blob.UploadAsync(BinaryData.FromString("Synthetic invoice content"),
    overwrite: false);
Console.WriteLine("Blob created.");
```

`overwrite: false` rejects an existing object instead of silently replacing it. For updates, use ETag conditions where lost updates matter. Redundancy, soft delete, versioning, and backup address different failure modes.

---

<a id="queue-storage"></a>
## Queue Storage

**Simplest Definition:** Queue Storage holds messages so producers and consumers can work independently.

**How to Explain in an Interview:** A producer adds a message, and a consumer retrieves it with a temporary visibility window. The consumer deletes it only after successful processing; otherwise the message can become visible again. That makes duplicate handling essential. I choose Storage Queues for simple, economical work distribution and consider Service Bus when I need broker features such as topics, sessions, or built-in dead-lettering. The trade-off is simplicity versus richer coordination: ordering, poison-message policy, and durable deduplication are application concerns rather than automatic business guarantees.

**Real-World Analogy or Example:** A repair ticket is temporarily assigned to one technician, but returns to the shared tray if the technician cannot finish it.

**Implementation Details:** `QUEUE_URI` identifies an existing queue. This teaching handler only validates a JSON document and logs completion before deleting it.

```csharp
using System.Text.Json;
using Azure.Identity;
using Azure.Storage.Queues;

string endpoint = Environment.GetEnvironmentVariable("QUEUE_URI")
    ?? throw new InvalidOperationException("QUEUE_URI is required.");
var queue = new QueueClient(new Uri(endpoint), new ManagedIdentityCredential());
var response = await queue.ReceiveMessageAsync(
    visibilityTimeout: TimeSpan.FromMinutes(1));
var message = response.Value;
if (message is null)
{
    Console.WriteLine("No message available.");
}
else
{
    using var document = JsonDocument.Parse(message.Body.ToString());
    Console.WriteLine($"Validated JSON kind: {document.RootElement.ValueKind}");
    await queue.DeleteMessageAsync(message.MessageId, message.PopReceipt);
}
```

Real side effects must be durably committed before deletion and safe to repeat. Renew visibility for long processing, track dequeue counts, and implement or use framework-provided poison handling. Storage Queues do not automatically move failed messages into a native dead-letter queue.

---

<a id="table-storage"></a>
## Table Storage

**Simplest Definition:** Table Storage stores flexible entities identified by a partition key and a row key.

**How to Explain in an Interview:** I think of Table Storage as a scalable key-value store rather than a relational database. A good partition key distributes load while grouping entities that are read or transacted together, and the row key identifies an entity within that partition. Point lookups by both keys are especially useful. The trade-off is limited query flexibility: arbitrary filters can become expensive scans, and there are no general joins. I also use ETags for conditional updates instead of allowing two writers to overwrite each other's changes unnoticed.

**Real-World Analogy or Example:** Filing cabinets are divided by tenant, and each record has a unique folder number inside that tenant's cabinet.

**Implementation Details:** Use `Azure.Data.Tables`, not the legacy Storage client. `TABLE_SERVICE_URI` is an account's Table endpoint.

```csharp
using Azure.Data.Tables;
using Azure.Identity;

string endpoint = Environment.GetEnvironmentVariable("TABLE_SERVICE_URI")
    ?? throw new InvalidOperationException("TABLE_SERVICE_URI is required.");
var table = new TableClient(new Uri(endpoint), "orders",
    new ManagedIdentityCredential());
var entity = new TableEntity("tenant-a", "order-42")
{
    ["Status"] = "Received",
    ["Quantity"] = 2
};
await table.AddEntityAsync(entity);
```

An existing key produces a conflict instead of an unconditional overwrite. Entity-group transactions require the same table and partition and have additional batch limits. Azure Table Storage and the Cosmos DB Table API are related interfaces with different service capabilities.

---

<a id="sas-tokens"></a>
## SAS Tokens

**Simplest Definition:** A shared access signature grants constrained, time-limited access to selected storage operations and resources.

**How to Explain in an Interview:** A SAS lets a client transfer data directly without receiving the storage account key or my server's identity credentials. I restrict the target, permissions, protocol, and validity period, and I authorize the user before issuing it. For Blob scenarios I prefer a user delegation SAS signed using an Entra-authorized delegation key. The trade-off is delegation risk: a conventional SAS URL is a bearer credential, so anyone who obtains it may use its permissions until it expires or is otherwise invalidated. I never log the token.

**Real-World Analogy or Example:** A temporary visitor pass opens one room for a short period instead of handing out the building's master key.

**Implementation Details:** This helper signs a five-minute, HTTPS-only Blob read link. The server-owned `service` client is authenticated with Entra credentials.

```csharp
using Azure.Storage.Blobs;
using Azure.Storage.Sas;

public static class ReadLinkFactory
{
    public static async Task<Uri> CreateAsync(
        BlobServiceClient service, string container, string blobName,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var key = await service.GetUserDelegationKeyAsync(
            now.AddMinutes(-5), now.AddMinutes(10), cancellationToken);
        var sas = new BlobSasBuilder
        {
            BlobContainerName = container,
            BlobName = blobName,
            Resource = "b",
            StartsOn = now.AddMinutes(-5),
            ExpiresOn = now.AddMinutes(5),
            Protocol = SasProtocol.Https
        };
        sas.SetPermissions(BlobSasPermissions.Read);
        var target = service.GetBlobContainerClient(container)
            .GetBlobClient(blobName);
        var uri = new BlobUriBuilder(target.Uri)
        {
            Sas = sas.ToSasQueryParameters(key.Value, service.AccountName)
        };
        return uri.ToUri();
    }
}
```

Callers must first enforce ownership of the requested blob. Generating delegation keys requires an appropriate account-level action; data access also needs the relevant permission. Do not return broad or long-lived SAS tokens, print signed URIs, or assume a user delegation SAS supports stored access policies.

**References:** [Storage overview](https://learn.microsoft.com/azure/storage/common/storage-introduction), [Queue Storage](https://learn.microsoft.com/azure/storage/queues/storage-queues-introduction), [Table design](https://learn.microsoft.com/azure/storage/tables/table-storage-design), [user delegation SAS with .NET](https://learn.microsoft.com/azure/storage/blobs/storage-blob-user-delegation-sas-create-dotnet).
