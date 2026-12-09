Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-functions">3. Azure Functions ⭐</a>
│   ├── <a href="#serverless-computing">Serverless Computing</a>
│   ├── <a href="#http-trigger">HTTP Trigger</a>
│   ├── <a href="#timer-trigger">Timer Trigger</a>
│   ├── <a href="#queue-trigger">Queue Trigger</a>
│   └── <a href="#durable-functions">Durable Functions</a>
│
</pre>

> **Setup:** Use a supported Functions 4.x/.NET isolated-worker project and compatible current build tooling. These independent snippets use the worker API, not the legacy in-process API. Function classes belong in separate source files in that project. Required extensions are identified below; snippets have not been built or deployed.
>
> The core dependency is `Microsoft.Azure.Functions.Worker`, with a build SDK from the supported project template. Trigger extensions are `Microsoft.Azure.Functions.Worker.Extensions.Http`, `.Timer`, `.Storage.Queues`, and `.DurableTask` as applicable. Standard `System`, threading, and task namespaces are assumed available through implicit usings.

<a id="azure-functions"></a>
# 3. Azure Functions ⭐

**Simplest Definition:** Azure Functions runs event-triggered application code on a managed hosting platform.

**How to Explain in an Interview:** A function is a unit of code activated by one trigger, such as an HTTP request, a schedule, or a queue message. The Functions host coordinates triggers and bindings, while my code implements the business operation. I choose a hosting plan around startup latency, scaling, network access, and execution requirements. Managed hosting reduces server operations, but does not remove limits or application responsibility. Duplicate delivery, dependency failures, cancellation, and observability still need design, especially when one invocation changes an external system.

**Real-World Analogy or Example:** A maintenance team receives work orders and assigns workers when needed instead of requiring a dedicated person for every possible task.

**Implementation Details:** A traditional isolated-worker host uses standard .NET hosting. This is a startup example, not a complete project.

```csharp
using Microsoft.Extensions.Hosting;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .Build();
host.Run();
```

Current templates may use `FunctionsApplication.CreateBuilder` instead. Do not mix isolated `[Function]` APIs with in-process `[FunctionName]` APIs.

```mermaid
flowchart LR
    E[HTTP / timer / queue event] --> H[Functions host]
    H --> W[Isolated .NET worker]
    W --> B[Business operation]
    B --> D[Durable data or external dependency]
    H --> O[Telemetry and failure handling]
```

---

<a id="serverless-computing"></a>
## Serverless Computing

**Simplest Definition:** Serverless computing shifts server provisioning and much capacity management to the platform; servers still exist underneath.

**How to Explain in an Interview:** Serverless describes the operating model, not an absence of infrastructure or a promise of free execution. Event-driven plans can add and remove instances as demand changes, while other Functions plans reserve capacity. I evaluate cold starts, execution limits, networking, concurrency, and cost for the actual plan. The trade-off is less server administration versus less control over worker lifetime. Important state belongs in durable storage, and long workflows should be decomposed rather than depending on one process remaining alive indefinitely.

**Real-World Analogy or Example:** A delivery service supplies drivers as orders arrive; the shop pays for the chosen service model without managing every vehicle.

**Implementation Details:** This independent `host.json` fragment sets a bounded function timeout where the chosen plan permits it.

```json
{
  "version": "2.0",
  "functionTimeout": "00:05:00"
}
```

This setting does not allocate capacity, select a hosting plan, or extend an upstream HTTP gateway's timeout. For long-running HTTP work, accept a request, return an operation identifier, and process durably.

---

<a id="http-trigger"></a>
## HTTP Trigger

**Simplest Definition:** An HTTP trigger starts a function when an HTTP request matches its configured method and route.

**How to Explain in an Interview:** I use HTTP-triggered functions for small API operations, webhooks, or starting asynchronous workflows. The function should validate input, return meaningful HTTP status codes, and propagate request cancellation for real I/O. Trigger authorization levels control function-key requirements; a function key is a shared secret, not per-user authorization. For protected APIs I use an identity-aware authentication layer and enforce scopes or roles. The trade-off is convenient endpoints versus the same security, timeout, and contract responsibilities that any other API has.

**Real-World Analogy or Example:** A service desk starts handling a request when someone submits a form to the correct counter.

**Implementation Details:** Add the isolated HTTP extension. This complete function class demonstrates routing and a JSON response.

```csharp
using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;

public static class GreetingFunction
{
    [Function("Greeting")]
    public static async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Function, "get",
            Route = "greeting/{name}")] HttpRequestData request,
        string name)
    {
        var response = request.CreateResponse(HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new { Message = $"Hello, {name}." });
        return response;
    }
}
```

Local tooling may not enforce keys in the same way as Azure. Put keys in protected headers rather than logged query strings, and do not treat successful key validation as proof of a user's permissions.

---

<a id="timer-trigger"></a>
## Timer Trigger

**Simplest Definition:** A timer trigger starts a function according to a configured schedule.

**How to Explain in an Interview:** Timer functions suit periodic maintenance, scheduled imports, and reconciliation. I make the time zone and schedule explicit and keep each operation safe to repeat. The trigger uses host coordination rather than intentionally running once on every scaled-out instance, but that is not an end-to-end exactly-once business guarantee. A failed operation still needs monitoring and an appropriate retry or recovery policy. The trade-off is scheduling simplicity versus operational details such as missed schedules, daylight-saving behavior, and avoiding overlap with externally started work.

**Real-World Analogy or Example:** A night-shift checklist starts at scheduled times, but staff still record completed work so a restart does not duplicate a payment.

**Implementation Details:** Add the timer extension. Functions NCRONTAB expressions commonly include a seconds field; the following runs every five minutes.

```csharp
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

public sealed class ScheduledCheck(ILogger<ScheduledCheck> logger)
{
    [Function("ScheduledCheck")]
    public void Run([TimerTrigger("0 */5 * * * *")] TimerInfo timer)
    {
        logger.LogInformation("Scheduled check. PastDue={PastDue}",
            timer.IsPastDue);
    }
}
```

UTC is the default scheduling basis. Confirm time-zone support for the hosting OS and plan before depending on local time. Avoid `RunOnStartup` for production work that must not run merely because a worker starts.

---

<a id="queue-trigger"></a>
## Queue Trigger

**Simplest Definition:** A queue trigger starts a function when a message is available in a configured queue.

**How to Explain in an Interview:** A queue lets the caller hand off work and allows workers to process it independently. With an Azure Storage Queue trigger, successful processing removes the message, while failures can cause retries and eventually poison-message handling by the Functions extension. Duplicate processing is still possible, so business actions need durable idempotency rather than an in-memory flag. I tune concurrency around downstream capacity. The trade-off is improved decoupling and buffering versus delayed results, retry management, and the need to trace work across message boundaries.

**Real-World Analogy or Example:** A print shop accepts jobs into a work tray and processes them even after the customer leaves.

**Implementation Details:** Add the isolated Storage Queues extension. This function validates and logs a synthetic message; it does not implement a payment or other business side effect.

```csharp
using System.Text.Json;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

public sealed class OrderWorker(ILogger<OrderWorker> logger)
{
    [Function("ValidateOrderMessage")]
    public void Run(
        [QueueTrigger("orders", Connection = "OrdersStorage")] string body)
    {
        using var document = JsonDocument.Parse(body);
        string? id = document.RootElement.GetProperty("orderId").GetString();
        if (string.IsNullOrWhiteSpace(id))
            throw new JsonException("orderId is required.");
        logger.LogInformation("Validated order {OrderId}", id);
    }
}
```

Configure `OrdersStorage` through supported connection settings or an identity-based prefix such as `OrdersStorage__queueServiceUri`. The host's own storage configuration is separate. Azure Storage Queue itself does not provide a built-in dead-letter queue; the Functions extension implements its poison-queue behavior.

---

<a id="durable-functions"></a>
## Durable Functions

**Simplest Definition:** Durable Functions adds persisted workflow coordination to Functions through orchestrators, activities, and durable state.

**How to Explain in an Interview:** I use Durable Functions when a process has multiple steps, waits, retries, or human interaction that must survive worker restarts. The orchestrator records decisions and replays its history, while activities perform external work. That replay model requires deterministic orchestration code: I use the context's time and timers rather than arbitrary clocks, sleeps, or network calls. The trade-off is durable coordination versus replay constraints and operational state management. Activities can still execute more than once around failures, so external side effects must be idempotent.

**Real-World Analogy or Example:** A travel coordinator saves an itinerary after each booking so another employee can resume the same trip without starting from scratch.

**Implementation Details:** Add the isolated Durable Task extension. These are function definitions; a separate starter must schedule `GreetingWorkflow`, and the Durable backend must be configured.

```csharp
using Microsoft.Azure.Functions.Worker;
using Microsoft.DurableTask;

public static class GreetingWorkflowFunctions
{
    [Function(nameof(GreetingWorkflow))]
    public static Task<string> GreetingWorkflow(
        [OrchestrationTrigger] TaskOrchestrationContext context)
        => context.CallActivityAsync<string>(nameof(FormatGreeting), "Azure");

    [Function(nameof(FormatGreeting))]
    public static string FormatGreeting([ActivityTrigger] string name)
        => $"Hello, {name}.";
}
```

Use durable timers instead of `Task.Delay` in an orchestrator. Avoid secrets in orchestration input, output, or history; replay-safe logging prevents duplicate replay logs.

**References:** [Isolated-worker guide](https://learn.microsoft.com/azure/azure-functions/dotnet-isolated-process-guide), [hosting plans](https://learn.microsoft.com/azure/azure-functions/functions-scale), [Storage Queue trigger](https://learn.microsoft.com/azure/azure-functions/functions-bindings-storage-queue-trigger), [Durable isolated-worker APIs](https://learn.microsoft.com/azure/durable-task/durable-functions/durable-functions-dotnet-isolated-overview).
