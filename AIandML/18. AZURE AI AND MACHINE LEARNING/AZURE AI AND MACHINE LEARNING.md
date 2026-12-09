Notes are prepared by Harshal Dhake

```text
18. AZURE AI AND MACHINE LEARNING
│   │
│   ├── 18.1 Azure Machine Learning
│   │   ├── Azure ML Workspace
│   │   ├── Compute Instances
│   │   ├── Compute Clusters
│   │   ├── Training Jobs
│   │   ├── Automated ML
│   │   ├── ML Pipelines
│   │   ├── Model Registry
│   │   └── Managed Endpoints
│   │
│   ├── 18.2 Azure AI Services
│   │   ├── Azure AI Foundry / Microsoft Foundry
│   │   ├── Azure OpenAI
│   │   ├── Azure AI Search
│   │   ├── Document Intelligence
│   │   ├── Azure AI Vision
│   │   ├── Azure AI Language
│   │   └── Content Safety
│   │
│   ├── 18.3 Azure Data Services
│   │   ├── Azure Blob Storage
│   │   ├── Azure Data Lake
│   │   ├── Azure Databricks
│   │   ├── Azure Data Factory
│   │   ├── Azure Cosmos DB
│   │   └── Microsoft Fabric
│   │
│   └── 18.4 Azure Deployment
│       ├── Azure App Service
│       ├── Azure Functions
│       ├── Azure Container Apps
│       ├── Azure Kubernetes Service
│       ├── Azure Key Vault
│       ├── Microsoft Entra ID
│       ├── Azure Monitor
│       └── Application Insights
│
```

## Building an AI Workload on Azure

Azure Machine Learning provides workspaces for organizing assets, compute, jobs, pipelines, registries, and managed endpoints. Use compute instances for interactive work and clusters for scalable jobs. Automated ML can compare candidate models, but the selected model still needs independent validation against the task's requirements.

Azure AI services provide prebuilt capabilities such as language, vision, document extraction, and content-safety checks. Azure OpenAI provides access to supported foundation models. Azure AI Search can index documents and support keyword, vector, and hybrid retrieval for RAG. Review service availability, data residency, identity, and model-specific limitations for the target region.

Blob Storage and Data Lake store files and large datasets; Data Factory orchestrates data movement; Databricks supports distributed analytics; Cosmos DB stores globally distributed operational data; Microsoft Fabric provides an integrated analytics environment. Choose only the services required by the workload.

For deployment, App Service and Functions fit managed web apps and event-driven tasks; Container Apps runs containerized services with a managed platform; AKS provides Kubernetes control when its flexibility is needed. Use Microsoft Entra ID for identity, Key Vault for secrets, and Azure Monitor and Application Insights for telemetry. Apply least privilege, private networking where appropriate, budget limits, and operational alerts. A safe rollout validates the model, deploys to a test endpoint, checks health and quality, then gradually shifts traffic with a rollback plan.

## 18.1 Azure Machine Learning

### Workspace and compute

An Azure Machine Learning workspace is a collaboration and management boundary for jobs, environments, data references, models, experiments, endpoints, and related resources. It is not necessarily the place where all dataset bytes live: data can remain in Azure Storage and be referenced with governed access. A well-designed environment uses separate development and production workspaces or subscriptions when isolation, access, and release control require it.

Compute instances are interactive managed development machines. Stop or schedule them when idle and restrict access because they may contain notebooks, credentials, or cached data. Compute clusters provide scalable job capacity; configure minimum/maximum nodes, idle shutdown, VM family, quota, and network access. Availability and GPU capacity vary by region and subscription, so verify quotas early.

### Jobs, pipelines, AutoML, and registry

A training job specifies code, data inputs, environment, compute, and outputs. Use a pinned environment (for example a curated base plus explicit dependencies) and log the source revision and data snapshot. Pipelines connect repeatable jobs such as validation, feature creation, training, and evaluation; pass outputs explicitly and avoid hidden dependencies on a developer's local files.

Automated ML can search model families and parameters for supported tasks. It accelerates candidate generation but does not define the right split, leakage policy, fairness review, or deployment acceptance threshold for you. Inspect the selected metric, validation strategy, feature importance limitations, and representative errors.

Register models with immutable versions and useful metadata. Managed online endpoints support synchronous serving; batch endpoints suit large offline scoring workloads. Configure authentication, network access, instance sizing, scale limits, liveness/readiness, and deployment traffic deliberately. Test a new deployment with a small allocation or a separate endpoint before promoting it.

## 18.2 Azure AI Services and Retrieval

### Foundry, Azure OpenAI, and AI Search

Microsoft's AI platform naming has evolved: documentation and portals may refer to Azure AI Foundry and the newer Microsoft Foundry branding. Underlying resource types, capabilities, regional support, and billing can differ. Always verify the current product name, model availability, service limits, and deployment/API version in the target Azure region rather than assuming a name change means every feature is identical.

Azure OpenAI provides access to supported model deployments under Azure service controls. A deployment name is an application-level identifier and may not equal the model's public name. Use managed identity or a secret store where supported, configure quotas and rate limits, and design for throttling, timeouts, and deployment updates. Review applicable data-processing terms and retention settings for the specific feature; do not make blanket claims that all prompts are retained or never retained.

Azure AI Search can combine text search, vector search, filters, and semantic ranking depending on configuration and availability. For RAG, index source IDs, ACL/tenant metadata, timestamps, and content hashes alongside chunks. Apply authorization filters during retrieval, not after the model has seen the text. Re-index when source permissions change and remove deleted documents. Evaluate retrieval recall and relevance before tuning generation prompts.

### Prebuilt AI services

Document Intelligence extracts text, tables, and structured fields from supported documents. It can reduce custom OCR work, but extracted values need confidence thresholds and business validation; a model's confidence is not an approval to pay an invoice. Azure AI Vision handles supported image-analysis tasks; Azure AI Language supports language-related tasks such as entity or sentiment analysis; Content Safety helps detect defined categories of harmful content.

Treat these as components with supported inputs and limitations, not infallible decisions. Test the actual document/image languages, quality, layout, and edge cases. Keep an audit trail to the source page or region when a human must verify extraction. Safety classifiers can produce false positives and false negatives and should be calibrated to the application context.

## 18.3 Data Services for AI

| Service | Typical fit | Design consideration |
|---|---|---|
| Blob Storage / Data Lake Storage | Documents, media, datasets, model artifacts | Access tiers, lifecycle, ACLs, encryption, and data retention |
| Data Factory | Scheduled or event-driven data movement and orchestration | Connector behavior, retries, schema changes, and lineage |
| Azure Databricks | Collaborative Spark-based data engineering and ML | Cluster cost, workspace security, and data governance |
| Cosmos DB | Globally distributed operational/document workloads | Partition key, consistency, RU/s, and regional replication |
| Microsoft Fabric | Integrated analytics and data engineering experiences | Capacity planning, governance, and integration with existing estate |

Choose a system of record and ownership for each dataset. Copying everything to every service creates stale indexes, unclear deletion semantics, and more access paths. Maintain lineage from source to feature, training set, model, and prediction. Apply retention and deletion policies to derived datasets and vector indexes, not only the original files.

## 18.4 Secure Azure Deployment

### Hosting choices

Use App Service for managed web/API hosting when the application fits its runtime and scaling model. Azure Functions suits event-triggered or short-lived serverless work; long-running AI calls need carefully configured timeouts or a durable/asynchronous pattern. Container Apps runs containers with managed revisions and scaling, often a simpler choice than operating a cluster. AKS is appropriate when Kubernetes APIs, specialized networking, or platform-wide orchestration justify its operational burden.

Keep model serving close to the data and users where latency, residency, and egress costs require it. Configure autoscaling limits as well as minimum capacity; unconstrained scale-out can create an unexpected bill or overload a downstream model endpoint. A readiness check should verify that the application can serve traffic, not expose secrets or perform an expensive model call each time.

### Identity, secrets, network, and monitoring

Use Microsoft Entra ID for workforce and workload identities. Prefer managed identity for Azure-to-Azure access and grant the smallest role at the narrowest scope. Key Vault stores secrets and keys; applications should retrieve secrets at runtime using identity rather than embedding them in source, images, or deployment logs. Rotate credentials and test failure behavior when a secret or permission is unavailable.

Use private endpoints and network restrictions when required by the threat model and service support, while preserving required DNS and outbound connectivity. Private networking does not replace identity-based authorization. Separate dev/test/prod resources, avoid shared broad credentials, and use policy/locks/budgets appropriate to the organization.

Azure Monitor and Application Insights can collect metrics, logs, traces, and dependency telemetry. Add correlation IDs across API, search, model, and data-service calls. Record model/deployment and prompt/index versions, status, latency, and token usage where applicable, but filter personal data and secrets. Set alerts on actionable thresholds and assign an owner. Before release, test throttling, regional unavailability, quota exhaustion, rollback, and data-access denial.

### Deployment checklist

1. Confirm region, model/service availability, quota, and data residency requirements.
2. Create least-privilege workload identity and configure secret/network access.
3. Pin application, model, prompt, and index versions; validate the candidate on a fixed test set.
4. Deploy to staging and run functional, security, latency, and load tests.
5. Shift traffic gradually; observe service and quality metrics with explicit rollback criteria.
6. Document ownership, incident response, data retention, and estimated operating cost.

### Interview-ready summary

**Simplest definition:** Azure provides managed data, model-development, AI, hosting, identity, and monitoring services that can be assembled into an AI workload.

**How to explain it:** “I choose the smallest set of Azure services that meet the data, latency, security, and operations requirements. I use Azure Machine Learning for governed training and model lifecycle needs, AI services for suitable prebuilt capabilities, and an appropriate hosting service for inference. Managed identity, least privilege, regional availability checks, telemetry, budgets, and staged rollout are part of the design.”

**Analogy:** An Azure AI solution is like a workshop: storage is the warehouse, compute is the equipment, identity controls who can enter each area, and monitoring is the safety and maintenance system. A managed platform reduces setup but does not remove design responsibility.

## 18.5 Leaf-by-Leaf Study Notes

### Azure ML Workspace

**Definition:** An Azure Machine Learning workspace is a resource boundary for organizing ML jobs, experiments, data references, environments, models, endpoints, and related collaborators.

**Why/when:** It is useful when teams need managed experiment tracking, governed training, registries, or online/batch deployment under Azure identities.

**Interview answer:** “The workspace is the control and collaboration surface; large source datasets can remain in governed storage and be referenced by jobs.”

**Example:** Separate development and production workspaces can use different identities, network policies, and release permissions.

**Pitfalls/trade-offs:** A workspace is not an automatic data-isolation policy. Scope role assignments, managed networking, storage access, and diagnostic retention deliberately.

### Compute Instances

**Definition:** A compute instance is a managed interactive development machine used for notebooks, experimentation, or authoring.

**Why/when:** It fits exploratory work that needs a persistent personal environment.

**Interview answer:** “I use an instance for interactive development and move repeatable work to an automated job; I stop idle instances and avoid treating notebooks as production pipelines.”

**Example:** An analyst prototypes feature transformations on a small, approved sample, then submits a pipeline job for full training.

**Pitfalls/trade-offs:** Persistent disks may retain sensitive data. Limit access, set idle shutdown where possible, and select VM size based on quota and cost.

### Compute Clusters

**Definition:** A compute cluster provides managed, scalable nodes for submitted training or batch workloads.

**Why/when:** Clusters suit jobs that need parallel capacity without maintaining a permanent VM.

**Interview answer:** “I configure minimum and maximum nodes, idle scale-down, VM family, quota, and network access based on measured job requirements.”

**Example:** A cluster scales from zero for a weekly training run to several CPU nodes for a grid search.

**Pitfalls/trade-offs:** Cold start and capacity availability affect job time. GPU quotas and regional SKU availability should be checked before promising a schedule.

### Training Jobs

**Definition:** A training job executes a declared code entry point with specified inputs, environment, compute, and outputs.

**Why/when:** It turns a local experiment into a trackable, repeatable managed workload.

**Interview answer:** “I make the code, data references, environment, compute, and output locations explicit, then record the job identity with the resulting artifact.”

**Example:** A job reads a versioned feature dataset, trains a candidate, evaluates it, and writes model plus metrics to an output location.

**Pitfalls/trade-offs:** Local paths and unpinned dependencies often fail remotely. Ensure the job identity has only the required data/storage permissions and test on a small sample first.

Illustrative Azure ML v2 command-job configuration (the named assets are placeholders that must exist in the workspace):

```yaml
$schema: https://azuremlschemas.azureedge.net/latest/commandJob.schema.json
type: command
code: ./src
command: >-
  python train.py
  --input ${{inputs.training_data}}
  --output ${{outputs.model_output}}
inputs:
  training_data:
    type: uri_folder
    path: azureml:training-data:3
outputs:
  model_output:
    type: uri_folder
environment: azureml:sklearn-env:2
compute: azureml:cpu-cluster
experiment_name: churn-training
```

Submit it with the Azure ML CLI extension after authenticating and selecting the intended subscription:

```powershell
az ml job create --file job.yml --resource-group $env:AZURE_RESOURCE_GROUP --workspace-name $env:AZURE_ML_WORKSPACE
```

Keep identity and data permissions outside the YAML, and verify the referenced data, environment, and compute assets before submission.

### Automated ML

**Definition:** Automated ML searches supported model families and parameters for a specified ML task and metric.

**Why/when:** It speeds baseline creation and candidate exploration when the data and task are supported.

**Interview answer:** “AutoML automates search, not problem definition; I still choose leakage-safe splits, a meaningful metric, and acceptance criteria.”

**Example:** Compare tabular classification candidates using PR-AUC on a stratified validation set when positive outcomes are rare.

**Pitfalls/trade-offs:** Search can consume substantial compute and over-optimize a flawed validation setup. Inspect explainability limitations and errors across relevant slices.

### ML Pipelines

**Definition:** An ML pipeline connects data preparation, validation, training, evaluation, and publishing into reusable workflow steps.

**Why/when:** It helps repeat work consistently, cache safe stages, and support scheduled or event-triggered execution.

**Interview answer:** “I pass versioned inputs and outputs between stages, validate data contracts early, and make retries safe.”

**Example:** Ingest → validate schema → build features → train → compare with baseline → register candidate only when gates pass.

**Pitfalls/trade-offs:** Hidden dependencies and mutable upstream data defeat reproducibility. Cache only when all relevant inputs are represented in the cache key.

### Model Registry

**Definition:** The Azure ML registry/catalog stores versioned model artifacts and metadata for governed reuse and deployment.

**Why/when:** It provides a controlled handoff between experiment owners and deployment systems.

**Interview answer:** “I register an immutable, evaluated candidate with its lineage and contract, then deploy that exact version rather than resolving a mutable name at runtime.”

**Example:** A deployment manifest records model name/version, schema, metrics, and approving change request.

**Pitfalls/trade-offs:** A registered model is not automatically approved or safe. Control who can publish/promote and keep artifacts available for rollback.

### Managed Endpoints

**Definition:** Managed endpoints provide Azure-hosted interfaces for online or batch model inference.

**Why/when:** They reduce the work of operating inference infrastructure when the model/runtime is supported.

**Interview answer:** “I choose online endpoints for request/response and batch endpoints for large asynchronous scoring, then configure identity, network, scale, health, and traffic explicitly.”

**Example:** Route a small percentage of online traffic to a candidate deployment before making it the default.

**Pitfalls/trade-offs:** Endpoint capacity and model startup affect latency and cost. Validate regional availability, quotas, authorization, traffic split, and rollback behavior.

### Azure AI Foundry / Microsoft Foundry

**Definition:** Microsoft Foundry is Microsoft's unified platform for building and managing AI agents, models, and applications, with shared management capabilities such as role-based access, networking, and policy. Azure AI Foundry remains a prior name in documentation and some existing workflows.

**Why/when:** It can group model, agent, and tool workflows under an Azure management experience with platform controls; capability availability and maturity vary.

**Interview answer:** “I verify the current Foundry resource type, feature maturity, SDK, model, region, quota, and cost. The portal brand does not mean every model or capability is generally available in every tenant.”

**Example:** A team tests supported models in a development project and deploys a chosen model to a governed endpoint in an approved region.

**Pitfalls/trade-offs:** Features, APIs, regions, and migration paths can change; some capabilities remain preview. Review the [Microsoft Foundry overview](https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry) and avoid hard-coding assumptions from a screenshot or old tutorial.

### Azure OpenAI

**Definition:** Azure OpenAI provides supported OpenAI model capabilities through Azure resource and deployment controls.

**Why/when:** It may fit organizations requiring Azure identity, network, governance, and enterprise billing integration.

**Interview answer:** “I treat the deployment name as configuration, handle throttling and timeouts, and check model-specific data handling and regional terms rather than making blanket privacy claims.”

**Example:** An ASP.NET Core API calls a configured model deployment using managed identity where supported and keeps credentials server-side.

**Pitfalls/trade-offs:** Quotas, API versions, and model availability vary. A deployment is not unlimited capacity; implement per-user rate limits and provider-specific error handling.

### Azure AI Search

**Definition:** Azure AI Search is a managed search service that supports text search and, depending on configuration, vector and hybrid retrieval capabilities.

**Why/when:** It can index knowledge sources for search applications and RAG.

**Interview answer:** “I use it as a retrieval layer, not a source of truth or authorization substitute; identity/ACL filters must be applied before passages reach the model.”

**Example:** An index stores document ID, chunk, tenant, ACL, source version, and embedding; the query filters by the caller's permitted tenant/documents.

**Pitfalls/trade-offs:** Indexes can be stale and derived vectors must be rebuilt when embedding spaces change. Validate deletion propagation, filtering semantics, relevance, and region/service limits.

### Document Intelligence

**Definition:** Azure AI Document Intelligence extracts text and structured fields from supported document types using OCR and trained/prebuilt models.

**Why/when:** It is useful for forms, receipts, invoices, and other recurring document-processing workflows.

**Interview answer:** “I treat extracted values as candidates: validate them against business rules and retain page/region provenance so a person can review uncertain fields.”

**Example:** Extract invoice number and total, verify arithmetic and purchase-order match, and route low-confidence mismatches to a reviewer.

**Pitfalls/trade-offs:** Layout, scan quality, language, and model support affect results. Confidence is not correctness or payment approval.

### Azure AI Vision

**Definition:** Azure AI Vision provides managed capabilities for supported image and video analysis tasks.

**Why/when:** It can avoid training a custom vision model when the prebuilt capability matches the task.

**Interview answer:** “I verify supported formats and task limits, test representative images, and inspect failure cases before integrating a prebuilt vision result into a workflow.”

**Example:** Classify product images for catalog triage, with human review for uncertain or out-of-domain images.

**Pitfalls/trade-offs:** Lighting, orientation, occlusion, and demographic representation can affect performance. Do not equate tags or OCR output with a complete understanding of an image.

### Azure AI Language

**Definition:** Azure AI Language offers managed text-processing capabilities such as supported entity, classification, or sentiment tasks.

**Why/when:** It can support language workflows without custom model training when task and language coverage fit.

**Interview answer:** “I confirm language/task support and evaluate on domain examples; generic sentiment scores are not reliable measurements of every user's intent.”

**Example:** Detect named entities in incoming support messages, then validate them before linking to customer records.

**Pitfalls/trade-offs:** Sarcasm, domain terminology, mixed-language text, and context can lead to errors. Apply access controls to text sent to a service.

### Content Safety

**Definition:** Azure AI Content Safety provides classifiers and related capabilities for detecting defined harmful-content categories in supported content.

**Why/when:** It can add a screening signal to a user-generated or model-generated content workflow.

**Interview answer:** “I treat classifier outputs as risk signals with thresholds and escalation policy, then test false positives and false negatives for this product.”

**Example:** Flag a generated response for review when its category score exceeds a calibrated threshold.

**Pitfalls/trade-offs:** No classifier catches every abuse case or understands all context. Pair it with authorization, product policy, and human review where stakes warrant.

### Azure Blob Storage

**Definition:** Blob Storage stores unstructured objects such as documents, images, datasets, and model artifacts.

**Why/when:** It is a common durable store for raw and derived AI inputs/outputs.

**Interview answer:** “I choose container and access policies, lifecycle tiers, encryption, and identity scope based on data sensitivity and access patterns.”

**Example:** Upload source files to a private container and store only a document ID and processing status in the application database.

**Pitfalls/trade-offs:** A storage URL or blob name is not authorization. Protect SAS tokens, set expiry and scope, and apply retention/deletion to derived copies.

### Azure Data Lake

**Definition:** Azure Data Lake Storage provides hierarchical-namespace storage capabilities on Blob Storage for analytics-oriented data lake organization.

**Why/when:** It suits large datasets and analytics pipelines that need directory semantics and fine-grained data organization.

**Interview answer:** “I organize zones and ownership, control access at appropriate scopes, and preserve lineage from raw data through curated training features.”

**Example:** Keep immutable raw snapshots separate from cleaned and feature-ready datasets.

**Pitfalls/trade-offs:** A lake can become an ungoverned data swamp. Define schemas, catalogs, lifecycle rules, and access reviews rather than relying on folder names alone.

### Azure Databricks

**Definition:** Azure Databricks is a managed analytics platform built around Apache Spark and collaborative data/ML workflows.

**Why/when:** It fits distributed transformations or collaborative analytics that exceed simpler single-node tools.

**Interview answer:** “I choose it when distributed processing and team workflow justify cluster cost and platform complexity, and I govern workspace and data access.”

**Example:** A scheduled Spark job prepares point-in-time features from event history for a training pipeline.

**Pitfalls/trade-offs:** Clusters can be expensive when idle or oversized. Apply identity controls, cluster policies, data lineage, and cost monitoring.

### Azure Data Factory

**Definition:** Azure Data Factory is a data integration and orchestration service for moving and transforming data across supported sources.

**Why/when:** It is useful for scheduled or event-driven ingestion steps in a wider ML workflow.

**Interview answer:** “I use it to orchestrate data movement, while validating schema and quality in the pipeline that consumes those data.”

**Example:** Copy source records to a governed landing zone, then trigger a validation/feature job.

**Pitfalls/trade-offs:** A successful copy does not guarantee semantic correctness. Plan for schema drift, retries, duplicate delivery, secrets, and lineage.

### Azure Cosmos DB

**Definition:** Azure Cosmos DB is a globally distributed database service for supported NoSQL APIs and data models.

**Why/when:** It can fit operational workloads that need low-latency access, partitioning, or multi-region distribution.

**Interview answer:** “I choose the partition key and consistency model from access patterns, then size throughput and test hot partitions and cross-region behavior.”

**Example:** Store a supplier's workflow record partitioned by supplier ID, while keeping relational reporting needs in a suitable analytics path.

**Pitfalls/trade-offs:** Poor partition keys cause hot spots or expensive cross-partition queries. Cosmos DB is not automatically the right vector index or relational warehouse.

### Microsoft Fabric

**Definition:** Microsoft Fabric is an integrated analytics platform covering data engineering, warehousing, real-time analytics, and BI experiences.

**Why/when:** It may simplify an organization's analytics workflow when its governance, capacity, and existing Microsoft ecosystem align.

**Interview answer:** “I compare Fabric's integration and capacity model with existing lakehouse/warehouse services rather than duplicating data platforms by default.”

**Example:** A team curates analytics data and dashboards in Fabric while a separately managed inference API serves interactive requests.

**Pitfalls/trade-offs:** Capacity planning and governance remain essential. Integrated analytics does not mean every operational inference workload belongs on the same platform.

### Azure App Service

**Definition:** App Service is a managed hosting service for supported web applications and APIs.

**Why/when:** It suits a conventional web/API workload when its runtime, scaling, and networking fit the application.

**Interview answer:** “I use App Service to reduce server management, configure identity and deployment slots, and separately control model-service latency and cost.”

**Example:** Host an ASP.NET Core API that validates requests and calls a model endpoint.

**Pitfalls/trade-offs:** Runtime and network constraints matter. Keep long-running model processing asynchronous and set resource limits for scale-out.

### Azure Functions

**Definition:** Azure Functions runs event-triggered or HTTP-triggered code in a managed serverless model.

**Why/when:** It fits bounded event processing, lightweight transformations, and integration tasks.

**Interview answer:** “I use Functions when event-driven execution and scale-to-demand match the task; for long AI jobs, I use a durable/asynchronous workflow rather than assuming an HTTP invocation can wait indefinitely.”

**Example:** A blob-created event queues a document extraction job and records its tracking ID.

**Pitfalls/trade-offs:** Cold starts, execution limits, concurrency, and retries matter. Event handlers must be idempotent and safe under duplicate delivery.

### Azure Container Apps

**Definition:** Azure Container Apps hosts containerized applications with managed revisions and scaling capabilities.

**Why/when:** It can fit APIs and background workers when containers are needed without operating a Kubernetes cluster.

**Interview answer:** “I consider Container Apps for managed container hosting and use AKS only when Kubernetes control is a real requirement.”

**Example:** Run a web API and a queue-triggered worker as separate revisions with distinct scaling rules.

**Pitfalls/trade-offs:** Understand ingress, identity, scale-to-zero behavior, secrets, and startup/readiness semantics. Validate GPU or specialized hardware support for the workload.

### Azure Kubernetes Service

**Definition:** AKS is Azure's managed Kubernetes service for orchestrating containerized workloads.

**Why/when:** It fits workloads needing Kubernetes APIs, specialized scheduling, or a shared cluster platform with operational expertise.

**Interview answer:** “I choose AKS when the control and ecosystem benefits exceed the cost of operating clusters, upgrades, networking, security, and observability.”

**Example:** A platform team deploys multiple independently scaled inference services under common cluster policies.

**Pitfalls/trade-offs:** Managed control planes do not eliminate node-pool, cluster, GPU-driver, or workload operations. Kubernetes is not automatically cheaper or simpler than a managed app.

### Azure Key Vault

**Definition:** Key Vault securely stores and controls access to secrets, keys, and certificates.

**Why/when:** It centralizes secret lifecycle and supports access through workload identity.

**Interview answer:** “I keep credentials out of code and images, grant the app identity the narrowest secret access, and plan rotation and audit.”

**Example:** An API retrieves a third-party API secret at runtime using its managed identity.

**Pitfalls/trade-offs:** Key Vault does not help if the app identity is over-privileged or logs the retrieved secret. Plan network access, throttling, and secret refresh behavior.

### Microsoft Entra ID

**Definition:** Microsoft Entra ID provides identity and access capabilities for users, applications, and workloads.

**Why/when:** It enables authentication and role-based authorization across supported Azure services.

**Interview answer:** “I use workload identity or managed identity where supported and grant roles at the narrowest scope; authentication tells me who is calling, authorization decides what they can do.”

**Example:** A web API's managed identity receives read access to one storage container and no production deployment rights.

**Pitfalls/trade-offs:** Broad roles and shared service principals weaken isolation. Separate deployment identity from runtime identity and periodically review role assignments.

### Azure Monitor

**Definition:** Azure Monitor collects and analyzes metrics, logs, and alerts across Azure resources and applications.

**Why/when:** It provides operational visibility and can trigger investigation when service indicators cross thresholds.

**Interview answer:** “I define actionable alerts tied to SLOs and ownership, and I distinguish infrastructure symptoms from model-quality evidence.”

**Example:** Alert on rising endpoint 5xx errors and queue backlog age with a runbook link.

**Pitfalls/trade-offs:** Excessive telemetry can be costly or sensitive. Filter/redact data and avoid alerts that have no owner or response.

### Application Insights

**Definition:** Application Insights is an application performance monitoring capability integrated with Azure Monitor for traces, dependencies, requests, and exceptions.

**Why/when:** It helps trace an AI request through web API, search, model provider, and downstream dependencies.

**Interview answer:** “I propagate correlation IDs and record stage timings and version metadata, while redacting prompts and personal data.”

**Example:** A trace shows that p95 latency rose in retrieval rather than in generation.

**Pitfalls/trade-offs:** Automatically captured request bodies can expose confidential data. Configure telemetry processors, sampling, access, and retention before production.
