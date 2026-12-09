Notes are prepared by Harshal Dhake

<pre>
<a href="#m10">10. DOCKER AND CONTAINERIZATION</a>
│   │
│   ├── <a href="#m10-1">10.1 Docker Fundamentals</a>
│   │   ├── <a href="#m10-1-1">What is Docker?</a>
│   │   ├── <a href="#m10-1-2">Containers vs Virtual Machines</a>
│   │   ├── <a href="#m10-1-3">Docker Images</a>
│   │   ├── <a href="#m10-1-4">Docker Containers</a>
│   │   ├── <a href="#m10-1-5">Dockerfile</a>
│   │   ├── <a href="#m10-1-6">Docker Volumes</a>
│   │   └── <a href="#m10-1-7">Docker Networks</a>
│   │
│   ├── <a href="#m10-2">10.2 Docker with .NET</a>
│   │   ├── <a href="#m10-2-1">Containerize ASP.NET Core API</a>
│   │   ├── <a href="#m10-2-2">Multi-Stage Dockerfile</a>
│   │   ├── <a href="#m10-2-3">Docker Compose</a>
│   │   ├── <a href="#m10-2-4">Multiple Service Containers</a>
│   │   └── <a href="#m10-2-5">Container Configuration</a>
│   │
│   └── <a href="#m10-3">10.3 Container Registry</a>
│       ├── <a href="#m10-3-1">Docker Hub</a>
│       ├── <a href="#m10-3-2">Azure Container Registry</a>
│       ├── <a href="#m10-3-3">Image Tagging</a>
│       ├── <a href="#m10-3-4">Image Versioning</a>
│       └── <a href="#m10-3-5">Image Security</a>
│
</pre>

> **Scope:** Study-only Linux-container examples for Docker Desktop on Windows or another compatible host. Commands use PowerShell; paths **inside Linux images** use Linux syntax. The application example assumes one .NET 10 ASP.NET Core project, `Orders.Api.csproj`, at its build-context root. No image was built, pulled, pushed, or run. Compose examples are alternatives or labeled fragments, not complete production infrastructure.

<a id="m10"></a>
# 10. DOCKER AND CONTAINERIZATION

**Simplest Definition:** Containerization packages an application and runtime dependencies into an image for a compatible container host.

**How to Explain in an Interview:** I distinguish building an image, storing it in a registry, and running containers from it. Packaging improves repeatability but does not remove configuration, identity, network, persistence, or host-kernel requirements. The trade-off is consistent distribution versus an image supply chain and runtime controls to maintain. I use minimal supported runtime images, avoid embedded secrets, run with limited privileges, and deploy a known image identity. A container is not automatically a strong security boundary or a durable data store.

**Real-World Analogy or Example:** A standardized shipping container still needs a suitable vehicle, destination, and trusted cargo.

**Implementation Details:** A release record connects source and immutable content.

```json
{
  "repository": "studyregistry.azurecr.io/orders-api",
  "tag": "2026.12.08.1",
  "digest": "<actual registry digest recorded by CI>",
  "runtimePort": 8080
}
```

```mermaid
flowchart LR
    S[Source and dependency lock data] --> B[Build and scan]
    B --> I[Versioned image]
    I --> R[Registry]
    R --> C[Container instance]
    C --> D[External durable data]
```

---

<a id="m10-1"></a>
## 10.1 Docker Fundamentals

**Simplest Definition:** Docker tooling builds images and manages containers, networks, and supported storage attachments.

**How to Explain in an Interview:** An image is a packaged template, and a container is one running or stopped instance with its own writable layer. Networking and volumes are separate resources with their own lifecycle. The trade-off is a convenient application package versus needing to understand what persists and what is isolated. I inspect the daemon and target context before changes, especially on a shared machine, and avoid broad cleanup commands that could delete unrelated containers, images, or data.

**Real-World Analogy or Example:** A recipe, one prepared meal, the kitchen, and the pantry are separate things.

**Implementation Details:** Read-only context inspection:

```powershell
docker context show
if ($LASTEXITCODE -ne 0) { throw 'Docker context inspection failed.' }
docker version
if ($LASTEXITCODE -ne 0) { throw 'Docker version inspection failed.' }
```

These illustrative commands are not executed while writing notes.

<a id="m10-1-1"></a>
### What is Docker?

**Simplest Definition:** Docker is a container toolchain and runtime platform for building and running packaged workloads.

**How to Explain in an Interview:** I use Dockerfiles and build tooling to produce images and a compatible runtime to start containers. Docker Desktop may provide a Linux VM on a Windows machine, so host and container environments are not identical. The trade-off is repeatable developer packaging versus daemon, architecture, filesystem, and resource constraints. Docker is not Kubernetes and does not by itself provide a production cluster, database backup, or complete release process. I verify the target context and workload requirements before running commands.

**Real-World Analogy or Example:** A packing and handling system is not the entire international delivery network.

**Implementation Details:**

```powershell
docker info --format '{{.OSType}}'
if ($LASTEXITCODE -ne 0) { throw 'Container engine inspection failed.' }
```

The Dockerfile later in this chapter requires a Linux-container engine.

<a id="m10-1-2"></a>
### Containers vs Virtual Machines

**Simplest Definition:** Containers isolate processes on a compatible kernel; VMs provide virtualized machines with guest operating systems.

**How to Explain in an Interview:** Containers usually start with less guest-OS overhead, while VMs provide a different isolation and operating-system boundary. They are often combined: a container cluster can run on VMs. The trade-off is density and packaging versus kernel compatibility and security assumptions. I do not claim containers are tiny independent VMs or that one technology is always safer or faster. Resource limits, host configuration, workload trust, and operational needs determine the appropriate deployment model.

**Real-World Analogy or Example:** Apartments share a building's structure; separate houses have different isolation and maintenance costs.

**Implementation Details:**

```json
{
  "LinuxContainerRequires": "compatible Linux kernel/runtime",
  "WindowsHostOption": "Docker Desktop Linux VM",
  "isolationReview": ["kernel sharing", "privileges", "mounts", "resource limits"]
}
```

<a id="m10-1-3"></a>
### Docker Images

**Simplest Definition:** An image is a content-addressed package of filesystem layers and runtime metadata.

**How to Explain in an Interview:** I treat images as build artifacts and create a new image rather than editing a running production container. Tags are mutable references, while a digest identifies specific content. The trade-off is layer reuse and repeatability versus base-image updates and cached vulnerable dependencies. Deleting a secret in a later layer does not erase it from earlier layers. I record provenance and rebuild on a deliberate patch schedule rather than assuming an old successful build remains safe indefinitely.

**Real-World Analogy or Example:** A sealed product batch has exact contents even if a shelf label can move.

**Implementation Details:** Inspect an already present image:

```powershell
docker image inspect orders-api:study --format '{{.Id}}'
if ($LASTEXITCODE -ne 0) { throw 'Image inspection failed.' }
```

Local image IDs and published multi-platform manifest digests describe related but not always identical artifact levels.

<a id="m10-1-4"></a>
### Docker Containers

**Simplest Definition:** A container is an instance of an image with runtime configuration and a writable layer.

**How to Explain in an Interview:** Several containers can run from one image with different configuration and identities. Stopping a container differs from removing it, and replacing it normally discards its unpersisted writable-layer data. The trade-off is disposable application instances versus explicit persistence and shutdown design. I send logs to supported output, handle termination, and avoid storing authoritative business state only in the container filesystem. An application can exit while the image remains available; those lifecycles must not be confused.

**Real-World Analogy or Example:** Many performances use one script, but each has its own live state.

**Implementation Details:** Read-only inspection of a specifically named development container:

```powershell
docker container inspect orders-study --format '{{.State.Status}}'
if ($LASTEXITCODE -ne 0) { throw 'Container inspection failed.' }
```

Do not infer application readiness from a Running state alone.

<a id="m10-1-5"></a>
### Dockerfile

**Simplest Definition:** A Dockerfile describes how to assemble an image and its default runtime command.

**How to Explain in an Interview:** I order instructions for useful build caching and copy only the required application output into the runtime stage. The trade-off is repeatable builds versus context and dependency management. COPY can unintentionally include secrets or local artifacts unless the context is controlled. EXPOSE documents a port but does not publish it, and a shell-form command can affect signal handling. I use supported base images and a clear entry point and review changes as part of the application supply chain.

**Real-World Analogy or Example:** A manufacturing recipe specifies ingredients and assembly, not the final delivery route.

**Implementation Details:** Runtime-stage fragment for an already published API:

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY publish/ .
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Orders.Api.dll"]
```

Use the full multi-stage example below when compilation is part of the image build.

<a id="m10-1-6"></a>
### Docker Volumes

**Simplest Definition:** Volumes provide storage whose lifecycle is separate from an individual container's writable layer.

**How to Explain in an Interview:** I use volumes or supported managed storage when data must survive container replacement. Persistence still needs backup, permissions, capacity, and recovery design. The trade-off is durable local attachment versus host and orchestration coupling. A named development volume is not automatically highly available or portable to another machine, and several database instances cannot safely share one filesystem merely because it is mounted. I also distinguish volumes from bind mounts that expose host paths and can broaden access.

**Real-World Analogy or Example:** A rented locker can outlive one worker's shift but still needs security and backup.

**Implementation Details:** Compose fragment illustrating a named development volume:

```yaml
services:
  app:
    image: orders-api:study
    volumes:
      - study-exports:/app/exports
volumes:
  study-exports: {}
```

Ensure the non-root application user can write only the intended directory. Do not mount the Docker socket for convenience.

<a id="m10-1-7"></a>
### Docker Networks

**Simplest Definition:** Docker networks connect containers and provide supported name resolution and isolation behavior.

**How to Explain in an Interview:** On a user-defined network, services can reach each other through their configured names and container ports. Localhost inside a container refers to that container, not the host or a neighbor. The trade-off is convenient local composition versus needing deliberate published ports, DNS, and security. A private Docker network does not authenticate services or encrypt traffic automatically. I expose only intended development ports and avoid assuming the same network behavior will apply unchanged in Kubernetes or a managed hosting service.

**Real-World Analogy or Example:** Offices share an internal corridor, but each room still needs its own permissions.

**Implementation Details:**

```yaml
services:
  orders:
    image: orders-api:study
    networks: [study]
  inventory:
    image: inventory-api:study
    networks: [study]
networks:
  study: {}
```

Use `inventory:8080` only if that container actually listens there; TLS/authentication remain separate.

---

<a id="m10-2"></a>
## 10.2 Docker with .NET

**Simplest Definition:** .NET containerization packages compiled application output into a compatible runtime image.

**How to Explain in an Interview:** I match the SDK, target framework, runtime image, operating system, and processor architecture. A multi-stage build separates compilation from execution and can run the app with a non-root identity. The trade-off is repeatable packaging versus image maintenance and runtime configuration. I verify listening ports, health endpoints, graceful shutdown, and external dependencies. A successful image build does not prove that the app can authenticate to its database or serve an authorized business request.

**Real-World Analogy or Example:** A packaged appliance still needs the correct power, connections, and operating settings.

**Implementation Details:** Exclude irrelevant or sensitive local files from the build context.

```dockerignore
**/bin
**/obj
.git
.env
**/appsettings.Local.json
```

Use supported secret injection for build credentials; never COPY a private NuGet credential file into a permanent layer.

<a id="m10-2-1"></a>
### Containerize ASP.NET Core API

**Simplest Definition:** Package an API and configure its actual runtime listener and dependencies for container execution.

**How to Explain in an Interview:** I publish the API, select a compatible ASP.NET runtime image, and make its port explicit. I externalize configuration and keep durable state outside the container. The trade-off is portable packaging versus deployment-specific identity, networking, and resource settings. I test health and a real authorized operation, not just container startup. Non-root execution affects writable directories and privileged ports, and host port mapping is separate from the port the application listens on inside the container.

**Real-World Analogy or Example:** Install the appliance and verify it works with the destination's connections.

**Implementation Details:** Illustrative local run after an image has been built:

```powershell
docker run --name orders-study --publish 127.0.0.1:8081:8080 orders-api:study
if ($LASTEXITCODE -ne 0) { throw 'Development container exited unsuccessfully.' }
```

This foreground command is shown only, not executed. It binds a local development port and still needs the app's required configuration.

<a id="m10-2-2"></a>
### Multi-Stage Dockerfile

**Simplest Definition:** A multi-stage build uses separate compilation and runtime stages and copies only needed output.

**How to Explain in an Interview:** I restore and publish in an SDK image, then copy the output into a smaller runtime image. The trade-off is a cleaner production artifact versus maintaining a correct build context and dependency restore strategy. I keep project files early for caching and source later, while remembering that caching is not proof of dependency freshness. Tags can move, so reproducibility-sensitive releases use reviewed digest and dependency pinning with an update process. Build success still needs runtime verification.

**Real-World Analogy or Example:** Manufacturing tools stay in the factory rather than shipping with every product.

**Implementation Details:** Complete example for the stated single-project context:

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Orders.Api.csproj .
RUN dotnet restore Orders.Api.csproj
COPY . .
RUN dotnet publish Orders.Api.csproj -c Release --no-restore -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /out .
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Orders.Api.dll"]
```

Projects with referenced projects or centralized build files must copy those inputs before restore.

<a id="m10-2-3"></a>
### Docker Compose

**Simplest Definition:** Compose describes a group of containers and their local configuration in one application model.

**How to Explain in an Interview:** I use Compose for repeatable development dependencies and multi-container exercises. It manages service names, environment settings, ports, networks, and volumes, but it is not automatically a highly available production orchestrator. The trade-off is simple local integration versus differences from the target environment. Startup order does not prove dependency readiness, so applications still need bounded connection handling. I keep credentials outside the file and use explicit project names to avoid colliding with other work on a shared machine.

**Real-World Analogy or Example:** A setup checklist prepares several workstations together.

**Implementation Details:** Development-only two-image example:

```yaml
services:
  orders:
    image: orders-api:study
    ports:
      - "127.0.0.1:8081:8080"
    environment:
      Inventory__BaseUrl: http://inventory:8080
  inventory:
    image: inventory-api:study
```

Both apps must exist and support the shown configuration. Internal HTTP here is a local exercise, not production transport guidance.

<a id="m10-2-4"></a>
### Multiple Service Containers

**Simplest Definition:** Separate service containers run independently configured processes that communicate through explicit network contracts.

**How to Explain in an Interview:** I give each service its own image, configuration, identity, and health behavior. The trade-off is independent process lifecycle versus network failures and dependency startup issues. Containers on one machine still share host capacity and failure risk. I use service DNS names and container ports, not a neighbor's loopback address, and I avoid sharing private database files across services. Local orchestration proves integration only for that environment, not cloud identity, regional resilience, or production performance.

**Real-World Analogy or Example:** Two workshops share a site but still exchange explicit work requests.

**Implementation Details:** Inspect only the intended Compose project:

```powershell
docker compose --project-name studyshop ps
if ($LASTEXITCODE -ne 0) { throw 'Compose project inspection failed.' }
```

No containers are started by this inspection; use logs and health probes to investigate application readiness.

<a id="m10-2-5"></a>
### Container Configuration

**Simplest Definition:** Runtime configuration supplies environment-specific values without rebuilding the image.

**How to Explain in an Interview:** I promote the same image between environments and inject endpoints, limits, and supported credentials at runtime. The trade-off is reusable artifacts versus configuration drift and exposure if secrets appear in command history or inspection output. In ASP.NET Core, double underscores represent hierarchical configuration keys. I validate required settings at startup and do not assume setting ASPNETCORE_ENVIRONMENT makes an image secure. Secret files, workload identities, and refresh behavior need deliberate platform-specific choices.

**Real-World Analogy or Example:** One appliance model receives different store settings after installation.

**Implementation Details:** Nonsecret Compose environment fragment:

```yaml
environment:
  ASPNETCORE_HTTP_PORTS: "8080"
  Orders__MaxPageSize: "100"
  ASPNETCORE_ENVIRONMENT: Production
```

Do not add production tokens or passwords to a committed Compose file.

---

<a id="m10-3"></a>
## 10.3 Container Registry

**Simplest Definition:** A registry stores and distributes images and related artifacts through controlled repositories.

**How to Explain in an Interview:** I separate image storage from runtime hosting. CI builds, scans, and pushes an artifact, and deployment records its digest. The trade-off is centralized distribution and provenance versus registry access, retention, and availability operations. Tags can move, so a release must identify exact content and keep it available for rollback. I grant the runtime pull-only access where possible and keep registry administration separate from ordinary application identity and database permissions.

**Real-World Analogy or Example:** A warehouse stores approved product batches but does not operate the shop selling them.

**Implementation Details:**

```text
registry host / repository : tag
registry host / repository @ sha256:content-digest
```

Resolve the real digest from CI or the registry; never invent a value and call it a verified artifact.

<a id="m10-3-1"></a>
### Docker Hub

**Simplest Definition:** Docker Hub is a hosted registry service for public and private image repositories.

**How to Explain in an Interview:** I consider trust, publisher identity, rate limits, credentials, and retention rather than pulling any similarly named image. The trade-off is broad distribution and ecosystem convenience versus external dependency and supply-chain review. Official images still need supported versions and patching, and a familiar tag can change contents. I use scoped credentials for private access and avoid embedding them in images or pipeline logs. Public availability is not proof that an image is appropriate for a production workload.

**Real-World Analogy or Example:** A large marketplace offers many suppliers, so source verification still matters.

**Implementation Details:** Inspect an already pulled public image reference locally:

```powershell
docker image inspect nginx:stable --format '{{json .RepoDigests}}'
if ($LASTEXITCODE -ne 0) { throw 'Local image digest inspection failed.' }
```

`stable` is a moving tag; record and approve actual content before release.

<a id="m10-3-2"></a>
### Azure Container Registry

**Simplest Definition:** ACR is Azure's managed registry for images and supported related artifacts.

**How to Explain in an Interview:** I use ACR to distribute approved artifacts with Azure identity and network controls. A runtime's pull identity is separate from its application data permissions. The trade-off is integrated managed storage versus role-mode, networking, retention, and cost decisions. Classic RBAC AcrPull guidance differs from ABAC repository-permission mode, so I verify the registry configuration. I avoid registry admin credentials in applications and ensure images remain available through the supported rollback period.

**Real-World Analogy or Example:** A controlled warehouse releases approved batches only to authorized transport.

**Implementation Details:** Read-only metadata inspection:

```powershell
az acr show --resource-group rg-study --name studyregistry --query "{loginServer:loginServer,adminEnabled:adminUserEnabled}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Registry inspection failed.' }
```

Nothing is provisioned or pushed by these notes.

<a id="m10-3-3"></a>
### Image Tagging

**Simplest Definition:** A tag is a human-readable reference to an image manifest.

**How to Explain in an Interview:** I use meaningful release tags but remember that tags can be reassigned. Latest is only a conventional name and does not prove freshness or compatibility. The trade-off is readable references versus ambiguity if release content moves. I record the digest and source revision and apply registry policies that fit the release process. Re-tagging an image does not rebuild it or patch its dependencies, so I distinguish naming from producing and verifying a new artifact.

**Real-World Analogy or Example:** A shelf label can move while a batch serial number identifies exact contents.

**Implementation Details:** Illustrative local tagging command:

```powershell
docker tag orders-api:study studyregistry.azurecr.io/orders-api:2026.12.08.1
if ($LASTEXITCODE -ne 0) { throw 'Image tagging failed.' }
```

Tagging does not push to the registry and is not executed here.

<a id="m10-3-4"></a>
### Image Versioning

**Simplest Definition:** Image versioning connects release identity to exact packaged contents and source provenance.

**How to Explain in an Interview:** I build once, record the source and digest, and promote that artifact through environments. The trade-off is disciplined artifact management versus accidental rebuild differences and difficult rollback. Human version strings help support, but exact digest identity supports reproducibility. I also maintain a patch/rebuild process because pinning a digest freezes vulnerabilities as well as behavior. Multi-platform images need the intended architecture recorded, and database compatibility remains separate from application image version.

**Real-World Analogy or Example:** One approved batch is delivered to each store rather than remanufactured at every checkpoint.

**Implementation Details:**

```json
{
  "release": "2026.12.08.1",
  "sourceRevision": "<reviewed-commit-id>",
  "manifestDigest": "<CI-recorded-digest>",
  "platform": "linux/amd64",
  "schemaCompatibility": "old and new app versions supported during rollout"
}
```

<a id="m10-3-5"></a>
### Image Security

**Simplest Definition:** Image security controls the contents, provenance, privileges, and update lifecycle of packaged workloads.

**How to Explain in an Interview:** I use trusted supported base images, scan dependencies, exclude secrets, and run with minimal privileges. The trade-off is supply-chain and runtime hardening work versus reduced exposure. A clean scan is a time-bound signal, not proof of no vulnerabilities. I also review capabilities, mounts, writable paths, and host access, because an image can be safe while its runtime configuration is dangerous. Signing and admission controls help only when the platform actually verifies the required policy.

**Real-World Analogy or Example:** Inspect cargo and verify its seal, then restrict what the delivered equipment can access.

**Implementation Details:** Inspect the configured runtime user without running the image.

```powershell
docker image inspect orders-api:study --format '{{.Config.User}}'
if ($LASTEXITCODE -ne 0) { throw 'Image user inspection failed.' }
```

A non-root user is one layer; test required filesystem access and configure resource and privilege limits separately.

**References:** [.NET container images](https://learn.microsoft.com/dotnet/core/docker/container-images), [ASP.NET Core Docker images](https://learn.microsoft.com/aspnet/core/host-and-deploy/docker/building-net-docker-images), [Docker multi-stage builds](https://docs.docker.com/build/building/multi-stage/), [Compose](https://docs.docker.com/compose/), [ACR](https://learn.microsoft.com/azure/container-registry/container-registry-intro).
