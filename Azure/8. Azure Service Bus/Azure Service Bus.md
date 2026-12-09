Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-service-bus">8. Azure Service Bus ⭐</a>
│   ├── <a href="#queues">Queues</a>
│   ├── <a href="#topics-and-subscriptions">Topics and Subscriptions</a>
│   ├── <a href="#dead-letter-queue">Dead-Letter Queue</a>
│   └── <a href="#message-retry">Message Retry</a>
│
</pre>

> **Setup:** Independent modern .NET snippets use `Azure.Messaging.ServiceBus` and `Azure.Identity`, not retired older messaging libraries. Existing queues, topics, and subscriptions are assumed. `SERVICE_BUS_NAMESPACE` is a fully qualified namespace such as `study-namespace.servicebus.windows.net`, without a URL scheme.
>
> Managed identity needs the appropriate **Azure Service Bus Data Sender**, **Data Receiver**, or other narrowly scoped data role. Reuse clients, senders, and processors in hosted applications; these console-sized examples own and asynchronously dispose them. Nothing has been sent or received while creating these notes.

<a id="azure-service-bus"></a>
# 8. Azure Service Bus ⭐

**Simplest Definition:** Service Bus is a managed message broker for reliable asynchronous communication between applications.

**How to Explain in an Interview:** I use Service Bus to decouple producers from consumers and buffer work during bursts or temporary outages. Queues support competing consumers, while topics and subscriptions distribute events to independent subscriber groups. Broker features include locks, dead-lettering, and optional session or duplicate-detection capabilities, depending on configuration and tier. The trade-off is eventual processing and operational state: a successful send means the broker accepted the message, not that the business operation completed. Consumers still need durable idempotency, monitoring, and a recovery plan for messages they cannot process.

**Real-World Analogy or Example:** A dispatch office records delivery jobs and assigns them to workers even when the original caller is no longer waiting.

**Implementation Details:** This example awaits broker acceptance and uses a stable synthetic business identifier.

```csharp
using Azure.Identity;
using Azure.Messaging.ServiceBus;

string host = Environment.GetEnvironmentVariable("SERVICE_BUS_NAMESPACE")
    ?? throw new InvalidOperationException("SERVICE_BUS_NAMESPACE is required.");
await using var client = new ServiceBusClient(host,
    new ManagedIdentityCredential());
await using var sender = client.CreateSender("orders");
var message = new ServiceBusMessage(BinaryData.FromObjectAsJson(new
{
    schemaVersion = 1, orderId = "order-42"
}))
{
    MessageId = "order-42",
    Subject = "OrderSubmitted"
};
await sender.SendMessageAsync(message);
Console.WriteLine("Broker accepted the message.");
```

A message ID does not enable duplicate detection by itself; that feature must be configured and has a detection window. Keep payloads small, avoid secrets, and use an outbox where database changes and publication must be coordinated.

```mermaid
flowchart LR
    P[Producer] --> Q[Queue: competing consumers]
    Q --> W1[Worker A]
    Q --> W2[Worker B]
    P --> T[Topic]
    T --> S1[Billing subscription]
    T --> S2[Shipping subscription]
    Q -. permanent or repeated failures .-> D[Dead-letter subqueue]
```

---

<a id="queues"></a>
## Queues

**Simplest Definition:** A Service Bus queue holds messages for processing by one of its competing consumers.

**How to Explain in an Interview:** With PeekLock, a receiver temporarily owns a message and explicitly completes it only after successful processing. Abandoning it or allowing its lock to expire can make it available again, so a crash after a database commit but before completion can produce duplicate business execution. I keep handlers idempotent and ensure lock duration, renewal, concurrency, and prefetch suit the workload. The trade-off is safe redelivery versus extra coordination. ReceiveAndDelete has different loss semantics and is not a substitute for reliable processing when messages matter.

**Real-World Analogy or Example:** A warehouse worker checks out a job ticket and returns a completed receipt; an unfinished ticket becomes available to another worker.

**Implementation Details:** This bounded receive example validates and logs a message, then completes it. Real business persistence is intentionally outside this teaching handler.

```csharp
using System.Text.Json;
using Azure.Identity;
using Azure.Messaging.ServiceBus;

string host = Environment.GetEnvironmentVariable("SERVICE_BUS_NAMESPACE")
    ?? throw new InvalidOperationException("SERVICE_BUS_NAMESPACE is required.");
await using var client = new ServiceBusClient(host,
    new ManagedIdentityCredential());
await using var receiver = client.CreateReceiver("orders",
    new ServiceBusReceiverOptions { ReceiveMode = ServiceBusReceiveMode.PeekLock });
var message = await receiver.ReceiveMessageAsync(TimeSpan.FromSeconds(5));
if (message is null)
{
    Console.WriteLine("No message available.");
}
else
{
    using var document = JsonDocument.Parse(message.Body.ToString());
    if (document.RootElement.GetProperty("schemaVersion").GetInt32() != 1)
        throw new InvalidDataException("Unsupported message schema version.");
    Console.WriteLine($"Validated message {message.MessageId}.");
    await receiver.CompleteMessageAsync(message);
}
```

Production must commit the durable business effect and its idempotency record before completion. Bound processing time, surface failures, and use lock renewal when needed; losing a lock does not prove that earlier external work was undone.

---

<a id="topics-and-subscriptions"></a>
## Topics and Subscriptions

**Simplest Definition:** A topic accepts published messages, and subscriptions provide independent filtered message streams for different consumers.

**How to Explain in an Interview:** A queue distributes work among competing receivers, but a topic can deliver a matching copy to each subscription. Billing and shipping can therefore process the same event independently, with their own backlogs and failures. Consumers read subscriptions, not the topic directly. Filters decide which published messages enter each subscription; multiple consumers on one subscription compete for its messages. The trade-off is additional copies, configuration, and monitoring. I also distinguish event publication from synchronous request-response because publishers do not wait for every subscriber's business result.

**Real-World Analogy or Example:** A newspaper publisher sends an edition to each subscriber, while staff within one subscriber's office share that office's single copy.

**Implementation Details:** This example peeks at one existing subscription without consuming or settling its message.

```csharp
using Azure.Identity;
using Azure.Messaging.ServiceBus;

string host = Environment.GetEnvironmentVariable("SERVICE_BUS_NAMESPACE")
    ?? throw new InvalidOperationException("SERVICE_BUS_NAMESPACE is required.");
await using var client = new ServiceBusClient(host,
    new ManagedIdentityCredential());
await using var billing = client.CreateReceiver("order-events", "billing");
var message = await billing.PeekMessageAsync();
Console.WriteLine(message is null
    ? "No visible billing event."
    : $"Next billing event: {message.MessageId}");
```

Provision subscriptions before relying on them to receive events. Review default rules when adding filters: a permissive default rule can defeat an intended filter. Use sessions where supported for a designed per-session ordering requirement, not an assumption of global business ordering.

---

<a id="dead-letter-queue"></a>
## Dead-Letter Queue

**Simplest Definition:** A dead-letter queue is a subqueue that holds messages removed from normal delivery because of specified failures or explicit rejection.

**How to Explain in an Interview:** I treat the dead-letter queue as an operational recovery mechanism, not a message graveyard. Messages can enter it after exceeding delivery limits, through explicit dead-lettering, or for other configured broker conditions. I monitor its count and reasons, inspect safely, fix the root cause, and replay deliberately with auditing and idempotent consumers. The trade-off is retained work that needs active ownership. A dead-letter message does not automatically disappear or resume processing just because the application was redeployed, and blindly replaying everything can recreate the incident.

**Real-World Analogy or Example:** A delivery depot puts undeliverable parcels in an exception area with a reason label, awaiting investigation rather than discarding them.

**Implementation Details:** Inspect the existing queue's dead-letter subqueue without removing the message.

```csharp
using Azure.Identity;
using Azure.Messaging.ServiceBus;

string host = Environment.GetEnvironmentVariable("SERVICE_BUS_NAMESPACE")
    ?? throw new InvalidOperationException("SERVICE_BUS_NAMESPACE is required.");
await using var client = new ServiceBusClient(host,
    new ManagedIdentityCredential());
await using var deadLetters = client.CreateReceiver("orders",
    new ServiceBusReceiverOptions { SubQueue = SubQueue.DeadLetter });
var message = await deadLetters.PeekMessageAsync();
Console.WriteLine(message is null
    ? "Dead-letter queue is empty."
    : $"Message {message.MessageId}; reason: {message.DeadLetterReason}");
```

Peek does not acquire a processing lock or settle the message. An authorized recovery worker must explicitly receive, resolve, and settle messages. Keep sensitive payloads and exception descriptions out of routine logs; replays must account for broker duplicate-detection windows.

---

<a id="message-retry"></a>
## Message Retry

**Simplest Definition:** Retry attempts an operation again after an appropriate failure; transport retries and business-message redelivery are different mechanisms.

**How to Explain in an Interview:** The SDK can retry transient broker operations such as a send, while the broker can redeliver a message after failed processing. I bound both paths and classify permanent validation failures separately from temporary dependency failures. Backoff and jitter reduce synchronized pressure, but retries do not fix invalid credentials, malformed data, or sustained overload. The trade-off is greater resilience versus extra latency and duplicate effects. A send whose acknowledgment is lost may have succeeded, so stable identifiers and durable consumer idempotency remain necessary even when the SDK retries correctly.

**Real-World Analogy or Example:** Calling again after a busy signal is reasonable; repeatedly submitting a completed bank transfer because its receipt was lost is dangerous without a transaction identifier.

**Implementation Details:** These options bound individual transport attempts; the cancellation token bounds this overall send operation.

```csharp
using Azure.Identity;
using Azure.Messaging.ServiceBus;

string host = Environment.GetEnvironmentVariable("SERVICE_BUS_NAMESPACE")
    ?? throw new InvalidOperationException("SERVICE_BUS_NAMESPACE is required.");
var options = new ServiceBusClientOptions
{
    RetryOptions = new ServiceBusRetryOptions
    {
        Mode = ServiceBusRetryMode.Exponential,
        MaxRetries = 3,
        Delay = TimeSpan.FromSeconds(1),
        MaxDelay = TimeSpan.FromSeconds(5),
        TryTimeout = TimeSpan.FromSeconds(10)
    }
};
await using var client = new ServiceBusClient(host,
    new ManagedIdentityCredential(), options);
await using var sender = client.CreateSender("orders");
using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(30));
await sender.SendMessageAsync(
    new ServiceBusMessage("Synthetic work") { MessageId = "work-42" },
    deadline.Token);
```

This transport example is independent of the earlier JSON handler. Exceptions and cancellation remain visible. Broker `MaxDeliveryCount`, processor error handling, lock renewal, and scheduled business retries require separate design; avoid stacked unbounded retries at every application layer.

**References:** [Service Bus overview](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-messaging-overview), [message settlement and locks](https://learn.microsoft.com/azure/service-bus-messaging/message-transfers-locks-settlement), [topics and subscriptions](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-queues-topics-subscriptions), [dead-letter queues](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-dead-letter-queues).
