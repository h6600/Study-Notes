Notes are prepared by Harshal Dhake

<pre>
<a href="#m11">11. KUBERNETES AND ORCHESTRATION</a>
│   │
│   ├── <a href="#m11-1">11.1 Kubernetes Fundamentals</a>
│   │   ├── <a href="#m11-1-1">What is Kubernetes?</a>
│   │   ├── <a href="#m11-1-2">Cluster</a>
│   │   ├── <a href="#m11-1-3">Node</a>
│   │   ├── <a href="#m11-1-4">Pod</a>
│   │   ├── <a href="#m11-1-5">Deployment</a>
│   │   ├── <a href="#m11-1-6">Service</a>
│   │   ├── <a href="#m11-1-7">Namespace</a>
│   │   └── <a href="#m11-1-8">ConfigMap and Secret</a>
│   │
│   ├── <a href="#m11-2">11.2 Advanced Kubernetes</a>
│   │   ├── <a href="#m11-2-1">Ingress</a>
│   │   ├── <a href="#m11-2-2">Horizontal Pod Autoscaler</a>
│   │   ├── <a href="#m11-2-3">Rolling Updates</a>
│   │   ├── <a href="#m11-2-4">Liveness Probe</a>
│   │   ├── <a href="#m11-2-5">Readiness Probe</a>
│   │   ├── <a href="#m11-2-6">Resource Limits</a>
│   │   └── <a href="#m11-2-7">Helm Charts</a>
│   │
│   └── <a href="#m11-3">11.3 Azure Kubernetes Service</a>
│       ├── <a href="#m11-3-1">Azure Kubernetes Service (AKS)</a>
│       ├── <a href="#m11-3-2">AKS Cluster Creation</a>
│       ├── <a href="#m11-3-3">Azure Container Registry</a>
│       ├── <a href="#m11-3-4">AKS Networking</a>
│       ├── <a href="#m11-3-5">AKS Monitoring</a>
│       └── <a href="#m11-3-6">AKS Deployment</a>
│
</pre>

> **Scope:** Study-only Kubernetes manifests, fragments, and PowerShell commands. No cluster was created or contacted, and nothing was applied. Examples assume an existing authorized test context, namespace `study`, a reachable approved image, and an API listening on 8080 with actual `/health/live` and `/health/ready` endpoints. Resource values are exercise values to measure, not production sizing recommendations.
>
> The versioned image tag is synthetic; a real release should resolve and record an approved digest. Kubernetes support, controller lifecycle, metrics, identity, network policy, and platform-specific extensions must be verified for the target cluster.

<a id="m11"></a>
# 11. KUBERNETES AND ORCHESTRATION

**Simplest Definition:** Kubernetes reconciles declared workload state and provides scheduling, service access, rollout, and related orchestration mechanisms.

**How to Explain in an Interview:** I declare the desired application state and controllers work toward it. Kubernetes can restart containers and replace Pods, but it does not make an application stateless, its database correct, or its business workflow exactly once. The trade-off is a powerful operating platform versus cluster and workload complexity. I define resources, probes, identities, graceful shutdown, and recovery explicitly. Managed Kubernetes reduces some infrastructure work but still requires application ownership and operational expertise.

**Real-World Analogy or Example:** A fleet dispatcher replaces unavailable vehicles while drivers still need valid routes and safe cargo handling.

**Implementation Details:** Complete illustrative Deployment, referenced by later fragments:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders
  namespace: study
spec:
  replicas: 2
  selector:
    matchLabels: {app: orders}
  template:
    metadata:
      labels: {app: orders}
    spec:
      terminationGracePeriodSeconds: 30
      containers:
        - name: orders
          image: studyregistry.azurecr.io/orders-api:2026.12.08.1
          ports:
            - name: http
              containerPort: 8080
          securityContext:
            runAsNonRoot: true
            runAsUser: 1654
            allowPrivilegeEscalation: false
            capabilities:
              drop: ["ALL"]
            seccompProfile:
              type: RuntimeDefault
          resources:
            requests: {cpu: "100m", memory: "256Mi"}
            limits: {cpu: "500m", memory: "512Mi"}
          startupProbe:
            httpGet: {path: /health/live, port: http}
            periodSeconds: 5
            failureThreshold: 24
          livenessProbe:
            httpGet: {path: /health/live, port: http}
            periodSeconds: 10
          readinessProbe:
            httpGet: {path: /health/ready, port: http}
            periodSeconds: 5
```

```mermaid
flowchart LR
    U[Client or ingress] --> S[Service]
    S --> P1[Ready Pod A]
    S --> P2[Ready Pod B]
    D[Deployment controller] -. desired replicas .-> P1
    D -. desired replicas .-> P2
    N[Nodes provide capacity] --> P1
    N --> P2
```

---

<a id="m11-1"></a>
## 11.1 Kubernetes Fundamentals

**Simplest Definition:** The core objects describe workloads, placement, configuration, and network access.

**How to Explain in an Interview:** I distinguish the cluster, nodes, Pods, controllers, Services, and namespaces because each owns a different concern. A Deployment manages Pods, while a Service routes to selected endpoints. The trade-off is declarative automation versus learning actual reconciliation and failure behavior. An object existing in the API does not prove a running healthy workload. I inspect status, events, selectors, and endpoints and use a known context and namespace before making changes.

**Real-World Analogy or Example:** A dispatch plan, vehicle, driver group, and public contact number are different operating objects.

**Implementation Details:** Read-only inspection examples:

```powershell
kubectl config current-context
if ($LASTEXITCODE -ne 0) { throw 'Context inspection failed.' }
kubectl get deployments,pods,services --namespace study
if ($LASTEXITCODE -ne 0) { throw 'Workload inspection failed.' }
```

<a id="m11-1-1"></a>
### What is Kubernetes?

**Simplest Definition:** Kubernetes is an orchestration system that manages declared containerized workload state.

**How to Explain in an Interview:** I use Kubernetes when its APIs and ecosystem provide justified value over a simpler host. Controllers reconcile desired state, scheduling places Pods, and services support access to workloads. The trade-off is flexibility versus operating and configuration complexity. It is not a container-image builder or a universal application reliability engine. The team still owns probes, resources, permissions, updates, state, and recovery. I select it because requirements need its control surface, not simply because the application uses containers.

**Real-World Analogy or Example:** A transport-control platform coordinates vehicles but does not manufacture them.

**Implementation Details:**

```powershell
kubectl version --client
if ($LASTEXITCODE -ne 0) { throw 'Client version inspection failed.' }
```

Client version alone does not establish server compatibility or access.

<a id="m11-1-2"></a>
### Cluster

**Simplest Definition:** A cluster combines a control plane and worker capacity into a Kubernetes operating environment.

**How to Explain in an Interview:** The control plane stores and reconciles declared state, while worker nodes run scheduled workloads. Managed offerings operate some control-plane responsibilities but leave significant workload and node choices to the customer. The trade-off is a shared platform versus a shared failure and security boundary. I plan access, supported versions, networking, upgrades, and recovery. Multiple namespaces do not automatically provide the same isolation as separate clusters, and control-plane availability is not identical to application availability.

**Real-World Analogy or Example:** A campus has central coordination and several work buildings.

**Implementation Details:**

```powershell
kubectl cluster-info
if ($LASTEXITCODE -ne 0) { throw 'Cluster inspection failed.' }
```

Run only against the intended authorized context; no cluster inspection is performed here.

<a id="m11-1-3"></a>
### Node

**Simplest Definition:** A node provides the compute and runtime capacity on which Pods execute.

**How to Explain in an Interview:** Nodes have allocatable resources, operating-system constraints, labels, and health. The scheduler uses requests and placement rules, not just current CPU usage. The trade-off is capacity and placement control versus upgrades, disruption, and cost. Adding Pods does not create nodes instantly, and adding nodes does not fix a hot database. I separate system and application needs where required and test disruption and drain behavior so one node replacement does not unexpectedly remove all replicas of a capability.

**Real-World Analogy or Example:** A worksite has finite floor space and utilities for the teams assigned to it.

**Implementation Details:**

```powershell
kubectl get nodes -o wide
if ($LASTEXITCODE -ne 0) { throw 'Node inspection failed.' }
```

Review zones and placement, not only Ready status.

<a id="m11-1-4"></a>
### Pod

**Simplest Definition:** A Pod is a scheduled group of containers sharing selected network and storage context.

**How to Explain in an Interview:** I treat Pods as replaceable execution units rather than durable machine identities. Containers in a Pod share the network namespace, while replicas are separate Pods. The trade-off is tightly colocated helpers versus shared lifecycle and resources. A Pod IP can change, so callers should use a supported service abstraction. Readiness, restart state, and scheduling conditions describe different health aspects, and a Running phase alone does not prove the application can serve valid business requests.

**Real-World Analogy or Example:** A work crew and its companion equipment are assigned together to one site.

**Implementation Details:**

```powershell
kubectl get pods --namespace study -l app=orders -o wide
if ($LASTEXITCODE -ne 0) { throw 'Pod inspection failed.' }
```

Use the actual selected Pod name for detailed logs; do not rely on one permanent instance name.

<a id="m11-1-5"></a>
### Deployment

**Simplest Definition:** A Deployment manages replaceable replicas and controlled updates for a Pod template.

**How to Explain in an Interview:** I declare replicas and a template, and the controller manages ReplicaSets toward that state. It is appropriate for many stateless APIs but not a complete persistence solution. The trade-off is rollout automation versus requiring correct readiness, capacity, and compatibility. Desired replicas do not guarantee scheduled or ready replicas. I watch rollout conditions and application metrics and define rollback, while remembering that reverting a Deployment does not reverse database changes or messages already emitted.

**Real-World Analogy or Example:** A staffing plan replaces workers gradually while keeping enough service counters open.

**Implementation Details:**

```powershell
kubectl rollout status deployment/orders --namespace study --timeout=120s
if ($LASTEXITCODE -ne 0) { throw 'Orders rollout did not become ready in time.' }
```

This would observe an existing rollout; it is not run here.

<a id="m11-1-6"></a>
### Service

**Simplest Definition:** A Service supplies a stable access abstraction over selected endpoints.

**How to Explain in an Interview:** I use labels and selectors to connect a Service to eligible Pods and map its port to the application's actual target port. The trade-off is stable access versus selector, readiness, and network-policy configuration. A ClusterIP Service is normally internal and does not add authentication or TLS. It can exist with no ready endpoints. I inspect EndpointSlices and container listeners when traffic fails instead of assuming the Service name itself guarantees a healthy backend.

**Real-World Analogy or Example:** A department phone number remains stable while individual desks change.

**Implementation Details:** Complete Service for the root Deployment:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: orders
  namespace: study
spec:
  selector: {app: orders}
  ports:
    - name: http
      port: 80
      targetPort: http
  type: ClusterIP
```

<a id="m11-1-7"></a>
### Namespace

**Simplest Definition:** A namespace scopes many Kubernetes object names and supports selected governance boundaries.

**How to Explain in an Interview:** Namespaces help organize workloads and apply RBAC, quotas, and policies. They are not an automatic network or hard security boundary. The trade-off is practical shared-cluster organization versus needing additional controls for stronger tenant isolation. I use explicit namespaces in commands and define who can create Pods, read Secrets, and change routing. Some resources are cluster-scoped, so namespace permissions alone do not describe the complete access model or blast radius of a privileged workload.

**Real-World Analogy or Example:** Department labels organize rooms, but locks and fire barriers are separate.

**Implementation Details:**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: study
```

The manifest is not applied. Add appropriate RBAC, quotas, network policies, and workload security controls.

<a id="m11-1-8"></a>
### ConfigMap and Secret

**Simplest Definition:** ConfigMaps hold nonsecret configuration; Secrets hold sensitive values under Kubernetes access controls.

**How to Explain in an Interview:** I keep ordinary settings separate from credentials and restrict who can read or mount Secrets. Base64 representation is not encryption, and etcd encryption and external secret integration require actual platform configuration. The trade-off is convenient workload configuration versus access and rotation responsibilities. Environment-injected values may require a restart to refresh. I avoid committing real Secret values, printing them in diagnostics, or assuming a namespace label alone prevents another privileged workload from accessing them.

**Real-World Analogy or Example:** A noticeboard and a locked key drawer have different contents and access rules.

**Implementation Details:** Nonsecret ConfigMap:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: orders-settings
  namespace: study
data:
  Orders__MaxPageSize: "100"
```

Use supported workload identity or external secret integration for credentials; no synthetic password manifest is needed to learn the distinction.

---

<a id="m11-2"></a>
## 11.2 Advanced Kubernetes

**Simplest Definition:** Advanced workload operation coordinates ingress, scaling, updates, probes, resources, and packaged configuration.

**How to Explain in an Interview:** I design these controls together because one misconfiguration can undermine the others. Autoscaling needs capacity and metrics, rollout needs readiness and spare resources, and probes need the correct business-independent meaning. The trade-off is powerful automation versus configuration interactions. I test startup, shutdown, dependency failure, and node disruption under representative load. Helm or a controller can render and reconcile objects but cannot determine whether the application's data model or recovery behavior is correct.

**Real-World Analogy or Example:** A busy station needs coordinated entry, staffing, health checks, and maintenance.

**Implementation Details:**

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxUnavailable: 0
    maxSurge: 1
```

This is a Deployment `spec` fragment, not a standalone resource.

<a id="m11-2-1"></a>
### Ingress

**Simplest Definition:** Ingress defines supported HTTP routing rules implemented by an installed controller.

**How to Explain in an Interview:** An Ingress object requires a compatible controller and class; the API object alone routes no traffic. The trade-off is centralized HTTP entry versus controller lifecycle, TLS, and policy configuration. I distinguish the stable Ingress API from a specific controller's support status and evaluate Gateway API for new designs where the platform recommends it. I test host and path matching and certificate handling and avoid assuming ingress automatically supplies API authorization or a WAF.

**Real-World Analogy or Example:** A routing form needs an actual staffed reception desk to carry it out.

**Implementation Details:** Example requiring a separately installed supported `study-ingress` class and TLS Secret:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: orders
  namespace: study
spec:
  ingressClassName: study-ingress
  tls:
    - hosts: [orders.example.test]
      secretName: orders-tls
  rules:
    - host: orders.example.test
      http:
        paths:
          - path: /orders
            pathType: Prefix
            backend:
              service:
                name: orders
                port: {number: 80}
```

No certificate or controller is provisioned by this example.

<a id="m11-2-2"></a>
### Horizontal Pod Autoscaler

**Simplest Definition:** HPA adjusts a workload's desired replica count using configured metrics.

**How to Explain in an Interview:** I choose a metric tied to demand and ensure requests, metrics collection, and node capacity support it. CPU utilization targets depend on declared CPU requests. The trade-off is adaptive capacity versus lag, oscillation, and downstream pressure. HPA scales Pods, not unlimited nodes or database throughput. I set minimums, maximums, and stabilization and test real traffic, because a queue backlog or latency bottleneck may need a different signal than CPU.

**Real-World Analogy or Example:** A manager opens more counters when demand rises, provided staff and space exist.

**Implementation Details:** Complete HPA for the root Deployment; requires the resource metrics API.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: orders
  namespace: study
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: orders}
  minReplicas: 2
  maxReplicas: 6
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: {type: Utilization, averageUtilization: 70}
```

<a id="m11-2-3"></a>
### Rolling Updates

**Simplest Definition:** Rolling updates replace replicas gradually rather than switching every instance simultaneously.

**How to Explain in an Interview:** I configure surge and unavailable budgets and ensure enough capacity for the intended overlap. Readiness determines when new instances can receive work, and shutdown should drain existing work. The trade-off is reduced disruption versus mixed-version compatibility and temporary extra resources. A rolling strategy does not guarantee zero downtime or roll back database changes. I monitor rollout and business metrics and use compatible schemas and contracts so old and new instances can coexist safely.

**Real-World Analogy or Example:** Replace service counters one at a time while customers continue to be served.

**Implementation Details:** Deployment spec fragment:

```yaml
minReadySeconds: 10
progressDeadlineSeconds: 180
strategy:
  type: RollingUpdate
  rollingUpdate: {maxSurge: 1, maxUnavailable: 0}
```

Set request budgets and graceful shutdown consistently; an impossible capacity request can stall this rollout.

<a id="m11-2-4"></a>
### Liveness Probe

**Simplest Definition:** A liveness probe detects a condition for which restarting the container is appropriate.

**How to Explain in an Interview:** I keep liveness focused on the process's ability to recover useful operation rather than every remote dependency. Restarting all replicas during a temporary database outage usually makes recovery worse. The trade-off is automatic repair versus false-positive restart storms. I give slow-starting applications a startup probe and tune thresholds with measurements. A liveness endpoint should be cheap and avoid exposing detailed internals, and passing it does not establish readiness or business correctness.

**Real-World Analogy or Example:** Check whether a clerk is functioning, not whether an external supplier is open.

**Implementation Details:** Container fragment:

```yaml
livenessProbe:
  httpGet: {path: /health/live, port: http}
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
```

The application must actually implement the endpoint with appropriate semantics.

<a id="m11-2-5"></a>
### Readiness Probe

**Simplest Definition:** A readiness probe determines whether an instance should receive new traffic.

**How to Explain in an Interview:** I use readiness for conditions that prevent this instance from serving its contract, with bounded checks and an explicit dependency policy. Failing readiness removes eligibility for relevant routing; it does not necessarily restart the process. The trade-off is avoiding bad traffic targets versus reducing available capacity during shared dependency incidents. I consider whether every dependency is truly required and test recovery. A process-only readiness endpoint can be misleading if the application cannot perform any useful authorized operation.

**Real-World Analogy or Example:** A counter can be staffed but temporarily unable to accept new cases.

**Implementation Details:**

```yaml
readinessProbe:
  httpGet: {path: /health/ready, port: http}
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 3
```

Use the API's actual readiness implementation and do not turn an optional recommendation outage into total service unavailability.

<a id="m11-2-6"></a>
### Resource Limits

**Simplest Definition:** Requests guide scheduling; limits constrain supported runtime resource consumption.

**How to Explain in an Interview:** I size requests from representative usage and headroom, not arbitrary tiny defaults. CPU limits can throttle, and memory overuse can lead to termination under the runtime's rules. The trade-off is predictable sharing versus throttling, wasted reservation, or instability. HPA and scheduling rely on these settings, so they interact with scaling. I observe tail latency, memory behavior, and startup peaks and do not assume one limit value fits every service or runtime version.

**Real-World Analogy or Example:** Reserved desk space and a maximum electricity allowance constrain different things.

**Implementation Details:** Container fragment with synthetic exercise values:

```yaml
resources:
  requests:
    cpu: "100m"
    memory: "256Mi"
  limits:
    cpu: "500m"
    memory: "512Mi"
```

Measure before production; a request is not a hard runtime cap.

<a id="m11-2-7"></a>
### Helm Charts

**Simplest Definition:** Helm packages Kubernetes templates with values and release-management conventions.

**How to Explain in an Interview:** I use Helm when reusable deployment packaging is worth the templating layer. Values specialize a chart, while rendered manifests remain the actual Kubernetes objects. The trade-off is reuse versus indirection and configuration combinations to test. Helm success does not prove application health or undo external side effects. I render and inspect the intended environment, protect secret values, and review chart dependencies and version compatibility rather than applying an unreviewed community chart directly to production.

**Real-World Analogy or Example:** A standardized building plan takes approved site-specific parameters.

**Implementation Details:** Illustrative local validation for an existing chart:

```powershell
helm lint .\charts\orders
if ($LASTEXITCODE -ne 0) { throw 'Chart lint failed.' }
helm template study-orders .\charts\orders --namespace study
if ($LASTEXITCODE -ne 0) { throw 'Chart rendering failed.' }
```

Rendering can expose supplied secrets; use synthetic values and protected output.

---

<a id="m11-3"></a>
## 11.3 Azure Kubernetes Service

**Simplest Definition:** AKS provides managed Kubernetes with Azure-specific identity, networking, governance, and operations.

**How to Explain in an Interview:** Azure operates the managed control plane, while customers retain important cluster and workload responsibilities. I compare AKS Automatic's curated operation with Standard's customization needs and choose from requirements. The trade-off is Kubernetes control versus operating complexity; simpler container hosting may be enough. I plan network ranges, API access, egress, workload identity, image pulls, upgrades, and observability. A healthy control plane does not establish application availability or correct database access.

**Real-World Analogy or Example:** A managed campus supplies central coordination, but tenants still operate their own workloads.

**Implementation Details:** Read-only metadata inspection:

```powershell
az aks show --resource-group rg-study --name aks-study --query "{name:name,version:kubernetesVersion,sku:sku,network:networkProfile.networkPlugin}" --output json
if ($LASTEXITCODE -ne 0) { throw 'AKS inspection failed.' }
```

No Azure command is executed here.

<a id="m11-3-1"></a>
### Azure Kubernetes Service (AKS)

**Simplest Definition:** AKS hosts Kubernetes clusters with managed Azure control-plane integration.

**How to Explain in an Interview:** I choose AKS when Kubernetes APIs or ecosystem requirements justify the platform. Automatic can reduce routine choices, while Standard supports more explicit customization. The trade-off is orchestration flexibility versus node/workload governance, upgrades, capacity, and security work. I use Entra integration and supported workload identity rather than broad static credentials. Availability zones, replicas, disruption controls, and recovery planning must align with the application's objectives; the product name alone does not make a workload highly available.

**Real-World Analogy or Example:** A managed transport center still needs safe vehicles, staffing, and route plans.

**Implementation Details:**

```json
{
  "prefer": "AKS Automatic when its supported defaults meet requirements",
  "chooseStandardFor": "documented customization needs",
  "alwaysOwn": ["workload correctness", "permissions", "recovery", "cost"]
}
```

<a id="m11-3-2"></a>
### AKS Cluster Creation

**Simplest Definition:** Cluster creation establishes foundational compute, network, identity, and governance decisions.

**How to Explain in an Interview:** I agree the environment, region, capacity, and security requirements before provisioning. Day-zero choices such as address space, API-server access, and egress can be difficult to change later. The trade-off is safe planning versus rushing into defaults that conflict with production needs. I check quotas and supported versions and estimate cost before approval. An illustrative create command is not a production plan, so these notes do not create a cluster or assume permission to incur cloud charges.

**Real-World Analogy or Example:** Choose roads and utilities before constructing the campus.

**Implementation Details:** A creation checklist, not an ARM/CLI resource schema:

```json
{
  "dayZero": ["Automatic vs Standard", "region/zones", "nonoverlapping network ranges",
              "private API access", "egress", "identity"],
  "beforeApproval": ["quota", "cost", "supported SKUs", "upgrade policy"],
  "workloadSafeguards": ["replicas", "probes", "PDB", "topology spread"]
}
```

<a id="m11-3-3"></a>
### Azure Container Registry

**Simplest Definition:** ACR supplies approved container images to AKS through configured registry access.

**How to Explain in an Interview:** I separate image-pull identity from the identity used by application code to access data. AKS image pulls commonly use a node/kubelet identity path, while workload identity supports pod-level application authentication. The trade-off is integrated secretless access versus explicit role and network setup. Registry RBAC and ABAC repository modes differ, so I verify the mode instead of applying an old AcrPull recipe universally. Pull success also depends on image existence, architecture, DNS, and connectivity.

**Real-World Analogy or Example:** The delivery crew's warehouse pass differs from the employee's records-room badge.

**Implementation Details:**

```powershell
az aks show --resource-group rg-study --name aks-study --query identityProfile.kubeletidentity --output json
if ($LASTEXITCODE -ne 0) { throw 'Kubelet identity inspection failed.' }
```

Inspect intended identities internally; do not grant broad registry admin credentials to every Pod.

<a id="m11-3-4"></a>
### AKS Networking

**Simplest Definition:** AKS networking connects Pods, nodes, Services, ingress, egress, and external dependencies.

**How to Explain in an Interview:** I choose pod addressing, network policy, API access, and outbound routing together. Azure CNI Overlay is a useful default where directly VNet-routable Pod IPs are not required; other needs may justify another supported model. The trade-off is address efficiency and simplicity versus integration constraints. I plan DNS and private endpoints and use a supported policy dataplane such as Cilium where appropriate. Network policy and private subnets do not replace service authentication or automatically grant database permission.

**Real-World Analogy or Example:** Internal roads, gates, public entrances, and outbound deliveries need one coherent map.

**Implementation Details:**

```powershell
az aks show --resource-group rg-study --name aks-study --query "{network:networkProfile,privateApi:apiServerAccessProfile.enablePrivateCluster}" --output json
if ($LASTEXITCODE -ne 0) { throw 'AKS networking inspection failed.' }
```

Review topology details as potentially sensitive operational information.

<a id="m11-3-5"></a>
### AKS Monitoring

**Simplest Definition:** AKS monitoring combines cluster, node, workload, application, and control-plane signals.

**How to Explain in an Interview:** I use suitable metrics and logs, such as managed Prometheus/Grafana and Container Insights, plus application traces and selected control-plane diagnostics. The trade-off is visibility versus cost, cardinality, and access governance. Pod restart counts alone do not explain user impact. I correlate readiness, scheduling, node pressure, dependency failures, and rollout changes and test alert delivery. Collection must be configured; an empty log table can mean missing ingestion rather than a healthy application.

**Real-World Analogy or Example:** Observe the campus, departments, and customer journeys rather than only the central switchboard.

**Implementation Details:** Read-only namespace events:

```powershell
kubectl get events --namespace study --sort-by=.metadata.creationTimestamp
if ($LASTEXITCODE -ne 0) { throw 'Workload event inspection failed.' }
```

Events have limited retention and are not a durable complete audit history.

<a id="m11-3-6"></a>
### AKS Deployment

**Simplest Definition:** Deploying to AKS applies reviewed workload configuration and verifies the resulting application behavior.

**How to Explain in an Interview:** I build and scan an image, record its digest, configure identities and settings, validate manifests, then release through an approved pipeline. The trade-off is repeatable orchestration versus needing readiness, capacity, compatibility, and rollback controls. I verify rollout and actual authorized workflows and monitor after release. Kubernetes acceptance or Helm success does not prove business correctness. I also handle database migrations and external effects separately because reverting the Pod template cannot undo them.

**Real-World Analogy or Example:** Installing equipment includes connection tests and acceptance checks, not just unloading it.

**Implementation Details:** Illustrative validation/observation commands only:

```powershell
kubectl apply --dry-run=client -f .\orders.yaml
if ($LASTEXITCODE -ne 0) { throw 'Manifest validation failed.' }
kubectl rollout status deployment/orders --namespace study --timeout=120s
if ($LASTEXITCODE -ne 0) { throw 'Rollout verification failed.' }
```

Client dry-run is not full admission, policy, capacity, or runtime validation. Actual apply requires a separately approved target and release.

**References:** [Kubernetes concepts](https://kubernetes.io/docs/concepts/), [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/), [probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/), [HPA](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/), [AKS](https://learn.microsoft.com/azure/aks/what-is-aks), [AKS workload identity](https://learn.microsoft.com/azure/aks/workload-identity-overview), [AKS baseline](https://learn.microsoft.com/azure/architecture/reference-architectures/containers/aks/baseline-aks).
