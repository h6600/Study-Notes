Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-containers">14. Azure Containers</a>
│   ├── <a href="#docker">Docker</a>
│   ├── <a href="#azure-container-registry">Azure Container Registry</a>
│   ├── <a href="#azure-container-apps">Azure Container Apps</a>
│   └── <a href="#azure-kubernetes-service">Azure Kubernetes Service</a>
│
</pre>

> **Scope:** Independent learning examples, not executed builds, pushes, or deployments. The Dockerfile assumes one supported .NET 10 ASP.NET Core project named `Orders.Api.csproj` at the build-context root. Use Linux containers for that example. CLI and Kubernetes examples inspect existing resources and need the intended account or cluster context.

<a id="azure-containers"></a>
# 14. Azure Containers

**Simplest Definition:** Containers package an application and its runtime dependencies into an image that a compatible host can run.

**How to Explain in an Interview:** I separate image creation, image storage, and container hosting. Docker tooling builds images, Azure Container Registry stores them, and services such as Container Apps or AKS run them. Packaging improves consistency, but a container still depends on host capabilities, configuration, identity, network access, and persistent data services. The trade-off is portability versus another supply chain to maintain. I patch base images, scan dependencies, run with minimal privileges, and deploy immutable image identities rather than assuming a container is automatically isolated or secure.

**Real-World Analogy or Example:** A sealed shipping container standardizes packaging, but still needs a suitable ship, destination port, and trusted cargo.

**Implementation Details:** Inspect the exact image and configured user locally. These commands do not execute the application.

```powershell
docker image inspect orders-api:study --format '{{.Id}}'
if ($LASTEXITCODE -ne 0) { throw 'Image inspection failed.' }
docker image inspect orders-api:study --format '{{.Config.User}}'
if ($LASTEXITCODE -ne 0) { throw 'Image user inspection failed.' }
```

```mermaid
flowchart LR
    S[Source and dependencies] --> B[Build and scan image]
    B --> R[Azure Container Registry]
    R --> C[Container Apps]
    R --> K[AKS]
    C --> D[External durable data]
    K --> D
```

Image configuration alone does not prove effective runtime permissions or that the image is free of vulnerabilities.

---

<a id="docker"></a>
## Docker

**Simplest Definition:** Docker provides tools to build images and run containers from those images.

**How to Explain in an Interview:** An image is a layered package, while a container is a running instance with its own writable layer and process environment. A Dockerfile makes the build process repeatable, and a multi-stage build keeps compilers out of the final runtime image. I avoid placing secrets in image layers because deleting a file in a later layer does not erase the earlier layer. The trade-off is packaging convenience versus base-image maintenance and platform compatibility. Containers share the host kernel rather than behaving like complete independent virtual machines.

**Real-World Analogy or Example:** An image is a reusable recipe and packed ingredient kit; each running container is one prepared serving.

**Implementation Details:** This Dockerfile publishes the assumed project and runs it as the non-root user provided by the official .NET image.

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

Exclude local artifacts and credentials from the build context:

```dockerignore
**/bin
**/obj
.git
.env
**/appsettings.Local.json
```

`EXPOSE` documents a port; it does not publish it to the host. Tags such as `10.0` move over time: use reviewed digest pinning where required, with an explicit patch-update process. Applications still need graceful shutdown, health endpoints, and external durable storage.

---

<a id="azure-container-registry"></a>
## Azure Container Registry

**Simplest Definition:** Azure Container Registry privately stores container images and related artifacts for controlled distribution.

**How to Explain in an Interview:** ACR is a registry, not a container runtime. My pipeline builds and scans an image, pushes it, and records the digest that the release will run. I grant the hosting identity only the required pull permissions instead of embedding registry admin credentials. The trade-off is managing retention, access, and image provenance alongside storage cost. Tags are convenient names but can move, so a release identifier should resolve to an immutable digest and remain available for the intended rollback window.

**Real-World Analogy or Example:** A warehouse stores approved product batches, while a batch serial number identifies exact contents more reliably than a movable shelf label.

**Implementation Details:** Discover the registry login server and inspect manifests in an existing repository.

```powershell
az acr show --resource-group rg-study --name studymodelregistry --query "{loginServer:loginServer,adminEnabled:adminUserEnabled}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Registry inspection failed.' }
az acr manifest list-metadata --registry studymodelregistry --name orders-api --query "[].{digest:digest,tags:tags}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Manifest inspection failed.' }
```

Use the supported command/extension version for your environment. In classic RBAC mode, `AcrPull` is a common runtime role; ABAC-enabled repository permission mode uses different repository roles. Verify the registry mode before assigning permissions. An image-pull identity and the application's data-access identity are separate responsibilities even if one principal is deliberately used for both.

---

<a id="azure-container-apps"></a>
## Azure Container Apps

**Simplest Definition:** Container Apps runs containerized applications and jobs on a managed platform without exposing full Kubernetes cluster administration.

**How to Explain in an Interview:** I use Container Apps when I want container hosting with managed ingress, revisions, and event-driven scaling without operating Kubernetes directly. Scale rules can react to HTTP traffic or supported event sources, and revisions support controlled rollout patterns. I still configure identity, resource limits, probes, networking, and state. The trade-off is less cluster administration versus fewer low-level orchestration controls. Scale-to-zero is useful for some workloads, but it affects startup latency and is not appropriate for every background process or latency-sensitive service.

**Real-World Analogy or Example:** A managed food court provides shared utilities and customer access while each vendor supplies its packaged operation and staffing rules.

**Implementation Details:** Inspect the deployed image, revision state, and ingress target port.

```powershell
az containerapp show --resource-group rg-study --name orders-api --query "{revision:properties.latestRevisionName,containers:properties.template.containers[].{name:name,image:image},ingress:properties.configuration.ingress}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Container app inspection failed.' }
az containerapp revision list --resource-group rg-study --name orders-api --output table
if ($LASTEXITCODE -ne 0) { throw 'Revision inspection failed.' }
```

The Docker example listens on 8080, so ingress must target that port. Configure managed-identity image pulls and appropriate ACR permissions separately from runtime SDK permissions. A revision becoming active does not prove downstream dependencies or business workflows work; inspect probes, logs, metrics, and smoke-test results.

---

<a id="azure-kubernetes-service"></a>
## Azure Kubernetes Service

**Simplest Definition:** AKS provides a managed Kubernetes control plane for orchestrating containerized workloads.

**How to Explain in an Interview:** I choose AKS when the workload or organization needs Kubernetes APIs, ecosystem components, or orchestration control beyond simpler hosting platforms. Azure manages the control plane, but the team still owns workload configuration and significant cluster operations, including upgrades, node capacity, access, policies, and observability. The trade-off is flexibility versus operational responsibility. Kubernetes rescheduling does not make an application stateless or its data safe, and pod autoscaling does not instantly create unlimited node capacity or solve a slow database.

**Real-World Analogy or Example:** A managed transport-control center coordinates vehicles, but the operator still maintains its fleet, drivers, cargo policies, and route capacity.

**Implementation Details:** Verify context before inspecting a namespace. These commands use existing credentials and do not change the cluster.

```powershell
kubectl config current-context
if ($LASTEXITCODE -ne 0) { throw 'Kubernetes context inspection failed.' }
kubectl get deployments,pods,services --namespace orders
if ($LASTEXITCODE -ne 0) { throw 'Workload inspection failed.' }
kubectl get events --namespace orders --sort-by=.metadata.creationTimestamp
if ($LASTEXITCODE -ne 0) { throw 'Event inspection failed.' }
```

| Concern | Container Apps | AKS |
|---|---|---|
| Control surface | Application/revision abstractions | Kubernetes API and cluster configuration |
| Operational burden | More platform-managed | More customer cluster/workload operations |
| Scaling | Managed rules and platform capacity model | Pod scaling plus node-capacity planning |
| Best fit | Supported app/job patterns with less orchestration work | Required Kubernetes control or ecosystem |

For AKS, configure requests/limits, readiness/liveness/startup probes, disruption budgets, and workload identity. A private registry pull failure is not fixed by granting the application broader database access.

**References:** [.NET containers](https://learn.microsoft.com/dotnet/core/docker/introduction), [ACR overview](https://learn.microsoft.com/azure/container-registry/container-registry-intro), [Container Apps](https://learn.microsoft.com/azure/container-apps/overview), [managed-identity image pulls](https://learn.microsoft.com/azure/container-apps/managed-identity-image-pull), [AKS concepts](https://learn.microsoft.com/azure/aks/core-aks-concepts).
