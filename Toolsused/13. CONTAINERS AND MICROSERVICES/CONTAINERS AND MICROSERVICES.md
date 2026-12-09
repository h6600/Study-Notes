Notes are prepared by Harshal Dhake

<pre>
<a href="#containers-microservices">13. CONTAINERS AND MICROSERVICES</a>
│   ├── <a href="#docker">Docker</a>
│   ├── <a href="#docker-compose">Docker Compose</a>
│   ├── <a href="#docker-desktop">Docker Desktop</a>
│   ├── <a href="#kubernetes">Kubernetes</a>
│   ├── <a href="#kubectl">kubectl</a>
│   ├── <a href="#helm">Helm</a>
│   ├── <a href="#lens">Lens</a>
│   ├── <a href="#dotnet-aspire">.NET Aspire</a>
│   ├── <a href="#rabbitmq-management-ui">RabbitMQ Management UI</a>
│   └── <a href="#azure-service-bus-explorer">Azure Service Bus Explorer</a>
│
</pre>

<a id="containers-microservices"></a>
# 13. CONTAINERS AND MICROSERVICES

**Simplest Definition:** Containers package processes and dependencies; microservices split a system into independently owned services. Orchestration manages service workloads across machines.

**How to Explain in an Interview:** I separate packaging from architecture: a monolith can run in a container, and microservices do not require containers. Containers normally share a host kernel, whereas virtual machines include guest operating systems and provide a different isolation boundary. Orchestration schedules workloads, maintains desired replicas, and coordinates networking and recovery. Microservices can enable independent changes and scaling, but introduce network failures, distributed tracing, data ownership, and operational overhead. I would choose those boundaries for a business reason rather than split every class into a separate service.

**Real-World Analogy or Example:** A container is a standardized shipping box, a VM is a separate furnished building, and an orchestrator assigns boxes to suitable warehouses.

**Implementation Details:** All snippets are instructional only; no containers, clusters, cloud resources, or deployment files were created. For a service-boundary review, record actual ownership and failure behavior before choosing tooling:

```yaml
services:
  orders:
    owner: order-team
    ownsData: orders
    synchronousDependency: inventory
    failurePolicy: reject-with-retryable-error
  notifications:
    owner: messaging-team
    input: order-confirmed-event
    deliveryAssumption: at-least-once
    duplicateHandling: persist-event-id-with-result
```

This is design data, not a Compose or Kubernetes manifest. Define timeouts and idempotency explicitly; retries alone cannot make distributed writes atomic.

<a id="docker"></a>
## Docker

**Simplest Definition:** Docker builds container images and runs isolated containers from those images.

**How to Explain in an Interview:** I use Docker to package an application with a predictable runtime so development and CI do not depend on manually configured machines. An image is the packaged template; a container is a running instance with a writable layer. Multi stage builds keep compilers out of the runtime image. Containers are not small virtual machines and do not provide identical isolation guarantees. I still manage base image updates, resource limits, runtime identity, and persistent storage because packaging reproducibly does not make an application secure or production ready.

**Real-World Analogy or Example:** An image is a sealed meal recipe kit; each container prepares one serving, and throwing away that serving should not erase the restaurant's order records.

**Implementation Details:** Example Dockerfile only. Assumes a .NET 8 ASP.NET Core project named `Orders.csproj` at the build-context root; choose a supported target/runtime combination for a real project.

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY Orders.csproj .
RUN dotnet restore Orders.csproj
COPY . .
RUN dotnet publish Orders.csproj -c Release --no-restore -o /out

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /out .
USER app
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "Orders.dll"]
```

Use an appropriate `.dockerignore` to exclude secrets, `.git`, `bin`, and `obj`; this example assumes no additional referenced projects. `EXPOSE` does not publish a host port. Use reviewed image digests and external volumes for durable data.

<a id="docker-compose"></a>
## Docker Compose

**Simplest Definition:** Docker Compose defines and runs a related set of containers, networks, and volumes as one application.

**How to Explain in an Interview:** I use Compose to reproduce a local environment containing an API and its supporting services without manually remembering several run commands. A YAML model names services, connections, health checks, and volumes. Service names provide discovery inside the Compose network, while published ports make selected endpoints reachable from the host. Compose is useful for developer integration testing, but it is not equivalent to a multi node production orchestrator. Startup order also does not guarantee application readiness, so clients still need bounded retries and useful failure messages.

**Real-World Analogy or Example:** Compose is a rehearsal plan that starts the performers and equipment together; each performer must still signal when ready.

**Implementation Details:** Example YAML only, not saved or run. Requires Docker Engine and Compose, plus an already-built local `study-orders:local` API image listening on 8080 with a `/health` endpoint.

```yaml
services:
  orders:
    image: study-orders:local
    ports:
      - "127.0.0.1:8080:8080"
    environment:
      ASPNETCORE_ENVIRONMENT: Development
  probe:
    image: curlimages/curl:8.10.1
    depends_on:
      orders:
        condition: service_started
    command:
      - "--retry"
      - "8"
      - "--retry-connrefused"
      - "--retry-delay"
      - "2"
      - "--fail"
      - "http://orders:8080/health"
```

The probe image tag is illustrative, not a current-version recommendation. The probe verifies readiness separately; `service_started` alone does not. Inside `probe`, `localhost` would mean the probe itself, not the API.

<a id="docker-desktop"></a>
## Docker Desktop

**Simplest Definition:** Docker Desktop provides a desktop interface and local container tooling, including access to a container engine.

**How to Explain in an Interview:** I use Docker Desktop to inspect local containers, images, logs, ports, and resource consumption while developing. On Windows, Linux containers typically run through a Linux environment rather than directly sharing the Windows kernel. Desktop is the developer interface, not the same thing as an image registry or a production container platform. Its convenience comes with host resource consumption and configuration differences across machines. I verify which engine and context the CLI uses before troubleshooting because a healthy container in another context does not explain my local failure.

**Real-World Analogy or Example:** Desktop is a garage dashboard showing local engines and gauges; it is not the fleet scheduler running every vehicle in production.

**Implementation Details:** Prerequisites: Docker Desktop already configured and a local development container. Open Containers, select the container, inspect Logs and Inspect, and compare published ports with application startup logs. Record a useful diagnostic artifact:

```markdown
Local container check
- Docker context: copied from `docker context show`
- Container name / image ID: copied from Inspect
- State / restart count: copied from the container view
- Application listen port: 8080, confirmed in sanitized startup log
- Host mapping: 127.0.0.1:8080 -> container 8080
- Symptom: browser connection refused
- Next check: verify process startup and listen address
```

Do not delete volumes as a generic reset; that can destroy data. Keep logs free of credentials and distinguish Linux versus Windows container mode before blaming the image.

<a id="kubernetes"></a>
## Kubernetes

**Simplest Definition:** Kubernetes reconciles declared workloads with running containers across a cluster of machines.

**How to Explain in an Interview:** I explain Kubernetes as a desired state control system. A Deployment manages replica rollout, Pods host running containers, and Services provide stable discovery despite changing Pod addresses. Controllers continuously react when the observed state differs from the declared state. That supports resilience and scaling, but it does not fix a broken application or provide backups automatically. The operational tradeoff includes cluster upgrades, networking, access control, and resource planning. I use probes and resource requests carefully because incorrect settings can create outages instead of preventing them.

**Real-World Analogy or Example:** A shift manager keeps two staffed counters open; replacing an absent worker does not teach the replacement how to process an order.

**Implementation Details:** Read-only inspection example, not a deployment. Requires `kubectl`, authorized access, and an existing Deployment named `orders` in a dedicated `study` namespace of a development cluster.

```powershell
$context = 'approved-dev-context'
$namespace = 'study'
$current = kubectl config current-context
if ($LASTEXITCODE -ne 0 -or $current.Trim() -ne $context) {
    throw 'Select and independently verify the approved development context'
}
kubectl --context $context --namespace $namespace get deployment orders -o wide
kubectl --context $context --namespace $namespace get pods -l app=orders
kubectl --context $context --namespace $namespace get services
```

Verify the context's server and identity before use; a context name alone is not a security guarantee. Ready replicas do not establish end-to-end business correctness. Namespace isolation is not a substitute for RBAC or network policy.

<a id="kubectl"></a>
## kubectl

**Simplest Definition:** `kubectl` is the command-line client for interacting with a Kubernetes API server.

**How to Explain in an Interview:** I use kubectl to inspect workload state, events, and logs before changing anything. Its behavior depends on kubeconfig context, identity, and namespace, so I make the intended target explicit rather than trusting a previous terminal session. Get summarizes objects, describe adds conditions and events, and logs retrieves container output. The strength is precise, scriptable diagnosis; the risk is that similarly named resources exist in different environments. I prefer narrow read only commands first and treat delete, apply, exec, and port forwarding as separately authorized actions.

**Real-World Analogy or Example:** It is a remote control whose selected room matters: the same button can operate a completely different device if the target is wrong.

**Implementation Details:** Prerequisites: existing authorized development context, namespace `study`, and a Pod selected after inspection. These commands do not change the active context or namespace:

```powershell
$expected = 'approved-dev-context'
$namespace = 'study'
$current = kubectl config current-context
if ($LASTEXITCODE -ne 0 -or $current.Trim() -ne $expected) {
    throw 'Unexpected current context'
}
kubectl config view --minify
# Verify server, user, and the displayed current namespace before proceeding.
kubectl --context $expected --namespace $namespace get pods
$pod = 'orders-example-pod' # Replace with an actual name from the list.
kubectl --context $expected --namespace $namespace describe pod $pod
kubectl --context $expected --namespace $namespace logs $pod --all-containers=true --tail=50
```

Never paste kubeconfig credentials or sensitive logs into tickets. Avoid `config view --raw`; a missing configured namespace usually means `default`, not the intended application namespace.

<a id="helm"></a>
## Helm

**Simplest Definition:** Helm packages Kubernetes templates into charts and manages configured chart installations called releases.

**How to Explain in an Interview:** I use Helm when related Kubernetes resources need reusable templates with environment specific values. A chart contains templates and defaults; a release is a configured instance tracked in a namespace. Rendering lets me inspect the resulting YAML before deciding whether a change is appropriate. The benefit is consistent reuse, but nested values and conditionals can hide important behavior. I review generated resources and chart dependencies rather than assuming a chart is safe, and I do not equate release rollback with reversing database migrations or recovering deleted data.

**Real-World Analogy or Example:** A chart is a configurable construction kit, values select its options, and each assembled installation is a separate release.

**Implementation Details:** Offline example only. Requires Helm and an existing reviewed chart at `.\charts\orders`; no cluster connection, install, upgrade, or deployment is shown.

```powershell
helm lint .\charts\orders --strict
if ($LASTEXITCODE -ne 0) { throw 'Chart lint failed' }
helm template study-orders .\charts\orders `
    --namespace study `
    --set replicaCount=2 `
    --set image.tag=reviewed-example
if ($LASTEXITCODE -ne 0) { throw 'Chart rendering failed' }
```

Inspect rendered namespaces, image references, privileges, and persistent volume claims. Lint and local rendering cannot prove server-side API compatibility. Generated YAML may include secrets, so do not attach full rendered output to public review systems.

<a id="lens"></a>
## Lens

**Simplest Definition:** Lens is a graphical Kubernetes client for exploring cluster resources and troubleshooting workloads.

**How to Explain in an Interview:** I use Lens when a visual resource view helps connect Deployments, Pods, events, and logs during troubleshooting. It communicates with Kubernetes using configured credentials, so it has the same access boundaries and targeting risks as other clients. I first verify cluster and namespace, then inspect symptoms before considering any mutation. The advantage is faster navigation and correlation; the tradeoff is that convenient buttons can obscure the underlying operation. I keep diagnostic evidence reproducible with resource names and timestamps rather than relying only on a screenshot of a dashboard.

**Real-World Analogy or Example:** Lens is a control-room display over the same machinery that command-line operators inspect; changing the display does not change the machinery's permissions.

**Implementation Details:** With an already-connected authorized development cluster, confirm its API server and identity, select `study`, open Workloads → Pods, select a failing Pod, and inspect Events and container logs. Capture a sanitized artifact:

```markdown
Workload observation
- Cluster/context: approved development target, server verified
- Namespace: study
- Deployment / Pod: actual names copied from resource details
- Observation time (UTC): recorded at inspection
- Ready condition: False
- Event reason: copied verbatim, with sensitive text removed
- Hypothesis: probe path does not match the application route
- Evidence needed: compare probe configuration with application routes
```

Do not use restart, shell, edit, or delete controls during read-only diagnosis. Missing metrics may mean the required metrics source is unavailable, not zero utilization.

<a id="dotnet-aspire"></a>
## .NET Aspire

**Simplest Definition:** .NET Aspire provides tools and integrations for composing and observing distributed applications during development.

**How to Explain in an Interview:** I use Aspire to describe how local application projects and dependencies fit together, then start them with consistent service discovery and observability conventions. An AppHost models resources and references, while service defaults can centralize health checks and telemetry setup. Its dashboard makes local logs and traces easier to follow. Aspire development orchestration is not itself a production hosting platform or a replacement for Kubernetes. The tradeoff is adopting its conventions and compatible integrations, while still needing explicit decisions about production infrastructure, identity, resilience, and secret management.

**Real-World Analogy or Example:** Aspire is a rehearsal coordinator that brings the cast and equipment together and shows what each is doing; it is not the production theater.

**Implementation Details:** C# for an existing, version-aligned Aspire AppHost using the `Aspire.AppHost.Sdk` and `Aspire.Hosting.AppHost` package. The AppHost must reference the `Orders.Api` and `Storefront.Web` projects, producing the generated `Projects` types below.

```csharp
using Aspire.Hosting;

var builder = DistributedApplication.CreateBuilder(args);

var orders = builder.AddProject<Projects.Orders_Api>("orders");

builder.AddProject<Projects.Storefront_Web>("storefront")
    .WithReference(orders)
    .WaitFor(orders);

builder.Build().Run();
```

The storefront can use the configured discovery name when its HTTP client/service-discovery integration is registered. `WaitFor` does not replace runtime retry handling. Configure service defaults in the child projects; merely adding them to AppHost does not automatically instrument arbitrary code.

<a id="rabbitmq-management-ui"></a>
## RabbitMQ Management UI

**Simplest Definition:** RabbitMQ Management UI is a browser interface for inspecting and managing a RabbitMQ broker when its management plugin is enabled.

**How to Explain in an Interview:** I distinguish RabbitMQ, which routes and stores messages, from its management UI, which displays broker state and exposes administrative operations. I use the UI to inspect exchanges, bindings, queues, consumer counts, and ready versus unacknowledged messages. A growing queue can indicate slow consumers, failed processing, or routing expectations that do not match reality. The convenience comes with risk: publishing, purging, or fetching messages can affect a live system. I start with authorized read only inspection and avoid treating a dashboard as a message processing application.

**Real-World Analogy or Example:** The broker is a mail sorting center; its management UI is the supervisor's console showing bins and workers, not the delivery worker itself.

**Implementation Details:** In an existing isolated test broker, sign in through an approved connection, select the correct virtual host, and inspect Queues → `orders.test`. Compare Ready, Unacked, consumer count, and binding details. Save a sanitized observation:

```markdown
Queue inspection
- Environment / virtual host: isolated test / study
- Queue: orders.test
- Ready: 25
- Unacked: 0
- Consumers: 0
- Expected binding: orders exchange, routing key order.created
- Interpretation: no active consumer; inspect worker startup next
- Actions taken: inspection only; no get, purge, publish, or delete
```

Counts are illustrative, not live observations. “Get messages” may consume or requeue messages and expose payloads; it is not inherently passive. Restrict management access and never paste connection passwords into notes.

<a id="azure-service-bus-explorer"></a>
## Azure Service Bus Explorer

**Simplest Definition:** Azure Service Bus Explorer is tooling for inspecting and interacting with Service Bus entities and messages.

**How to Explain in an Interview:** I explain Service Bus as the messaging broker and Explorer as a diagnostic or administrative client, not the broker itself. For a known test queue or subscription, I can inspect message counts and peek at messages to understand delivery and dead lettering. Peek is different from receiving and completing a message, which changes delivery state. Explorer is useful for diagnosis, but manual actions can disrupt consumers or reveal sensitive payloads. I verify namespace, entity, authorization, and receive mode before interacting, and prefer metadata over copying message bodies.

**Real-World Analogy or Example:** Explorer is a postal tracking counter; looking up an envelope differs from taking it out of circulation and marking it delivered.

**Implementation Details:** Textual workflow only; no Azure connection was made. In an already-authorized isolated test namespace, open the portal's Service Bus Explorer for a queue, verify the namespace and queue, choose Peek rather than Receive, and inspect metadata. Interfaces may expose different operations, so confirm labels before proceeding.

```json
{
  "environment": "isolated-test",
  "entity": "orders-test",
  "operation": "peek",
  "sampleMetadata": {
    "messageId": "example-order-001",
    "deliveryCount": 1,
    "contentType": "application/json"
  },
  "payloadRecorded": false,
  "followUp": "Compare consumer logs using the message identifier"
}
```

This is an evidence-record format, not a Service Bus API payload. A dead-letter queue requires separate inspection; completing, abandoning, deferring, or replaying messages is stateful and requires explicit authorization and idempotency planning.
