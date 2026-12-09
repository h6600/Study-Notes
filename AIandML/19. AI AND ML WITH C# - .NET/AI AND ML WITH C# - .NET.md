Notes are prepared by Harshal Dhake

```text
19. AI AND ML WITH C# / .NET
│   │
│   ├── 19.1 ML.NET
│   │   ├── ML.NET Fundamentals
│   │   ├── Classification
│   │   ├── Regression
│   │   ├── Clustering
│   │   ├── Model Training
│   │   ├── Model Evaluation
│   │   └── PredictionEnginePool
│   │
│   ├── 19.2 AI with .NET
│   │   ├── Microsoft.Extensions.AI
│   │   ├── Semantic Kernel
│   │   ├── Microsoft Agent Framework
│   │   ├── ONNX Runtime
│   │   ├── Azure AI SDKs
│   │   └── Model API Integration
│   │
│   ├── 19.3 ASP.NET Core Integration
│   │   ├── AI REST APIs
│   │   ├── ML Prediction APIs
│   │   ├── RAG-Based APIs
│   │   ├── AI Agent APIs
│   │   ├── Streaming Responses
│   │   ├── Authentication
│   │   └── Error Handling
│   │
│   └── 19.4 Full-Stack AI
│       ├── Angular + .NET + AI
│       ├── React + .NET + AI
│       ├── SQL / Cosmos DB
│       ├── Azure AI Search
│       ├── Azure OpenAI
│       └── Azure Deployment
│
```

## Applying AI with .NET

ML.NET supports training and consuming common machine-learning models in .NET applications. Define a data schema, build a pipeline of transforms and a trainer, evaluate on held-out data, then save and version the model. Choose a trainer that matches the task, such as binary classification or regression. PredictionEngine is convenient for single-threaded examples; use PredictionEnginePool or an appropriate model-scoring service for concurrent ASP.NET Core requests.

For broader AI integration, `Microsoft.Extensions.AI` provides abstractions for chat and embedding clients, while Semantic Kernel and Microsoft's agent tooling support orchestration. ONNX Runtime can execute compatible models locally. Azure SDKs and model APIs require secure configuration and explicit timeout, retry, and error-handling policies.

An ASP.NET Core AI endpoint should validate inputs, enforce authentication and rate limits, avoid logging secrets, and return predictable error responses. Streaming can improve perceived latency for generated text, but clients must handle cancellation and partial output. RAG endpoints should retrieve only documents the caller is allowed to see.

In a full-stack system, Angular or React can call a .NET API; the API can query SQL or Cosmos DB and retrieve authorized passages from Azure AI Search before calling a model. Keep model credentials on the server, not in browser code. Deploy with managed identity where available, observe latency and token cost, and test end-to-end behavior using non-production data.

## 19.1 ML.NET Workflow

### Data, pipeline, and training

ML.NET is a .NET machine-learning framework for loading data, transforming features, training supported models, evaluating, and saving/loading model artifacts. A typical supervised workflow is: define an input schema, split data into train/validation/test sets, build transforms and a trainer, fit only on training data, select using validation metrics, then evaluate once on a held-out test set. Preserve the preprocessing pipeline with the model so training and inference apply the same transformations.

The trainer must match the label and task. Binary classification predicts one of two classes, multiclass classification predicts one of several categories, regression predicts a numeric value, and clustering groups records without labels. Always verify the output column names/types expected by the trainer. Numeric labels, categorical labels, missing values, and text often need explicit transforms.

Illustrative ML.NET regression pipeline (requires `Microsoft.ML`):

```csharp
using Microsoft.ML;
using Microsoft.ML.Data;

var ml = new MLContext(seed: 42);
IDataView data = ml.Data.LoadFromTextFile<HouseRow>(
    "houses.csv", hasHeader: true, separatorChar: ',');
var split = ml.Data.TrainTestSplit(data, testFraction: 0.2);

var pipeline = ml.Transforms.Concatenate("Features",
        nameof(HouseRow.Area), nameof(HouseRow.Bedrooms))
    .Append(ml.Regression.Trainers.Sdca(
        labelColumnName: nameof(HouseRow.Price),
        featureColumnName: "Features"));

var model = pipeline.Fit(split.TrainSet);
var metrics = ml.Regression.Evaluate(
    model.Transform(split.TestSet), labelColumnName: nameof(HouseRow.Price));
Console.WriteLine($"RMSE: {metrics.RootMeanSquaredError:F2}");

public sealed class HouseRow
{
    [LoadColumn(0)] public float Area { get; set; }
    [LoadColumn(1)] public float Bedrooms { get; set; }
    [LoadColumn(2)] public float Price { get; set; }
}
```

This compact example assumes the CSV columns and numeric types match the class and that the random split is suitable. For time series or grouped entities, use a chronological or group-aware split rather than randomly mixing related observations. Validate input data before fitting, and never evaluate on the same records used to train.

### Metrics and serving

For regression, MAE is the average absolute error and is in the target's units; RMSE penalizes large errors more strongly. For classification, inspect a confusion matrix, precision/recall, and threshold behavior. Accuracy can be misleading on imbalanced data. Clustering scores such as the silhouette coefficient are diagnostics, not proof that groups have business meaning.

`PredictionEngine<TInput,TOutput>` is convenient for examples and single-threaded use but is not thread-safe. Do not keep one shared instance for concurrent ASP.NET Core requests. Use `PredictionEnginePool` from the appropriate ML.NET ASP.NET Core integration package, or create a thread-safe scoring abstraction with controlled model loading. Keep model loading out of the per-request path, validate inputs, and test parallel requests.

Version models together with their input/output contract and preprocessing. A model file with no schema/version metadata is difficult to safely replace. Use canary or staged release, compare production outcomes with a baseline, and preserve a rollback artifact.

## 19.2 .NET AI Libraries and Model Access

### Microsoft.Extensions.AI

`Microsoft.Extensions.AI` provides .NET abstractions for chat and embedding clients that integrate with common dependency-injection and middleware patterns. It helps application code depend on interfaces such as `IChatClient` rather than a provider-specific client, while provider adapters handle the service. An abstraction does not make providers behaviorally identical: streaming, tool calls, structured output, model settings, and error semantics can differ. Test the chosen provider and avoid relying on unsupported capabilities.

Small illustrative shape (exact extension packages and method overloads depend on the provider/version):

```csharp
using Microsoft.Extensions.AI;

// Register a provider-specific IChatClient in dependency injection.
// Inject IChatClient into an application service; keep endpoint credentials server-side.
public sealed class AssistantService(IChatClient chatClient)
{
    public async Task<string> AnswerAsync(
        string question, CancellationToken cancellationToken)
    {
        var response = await chatClient.GetResponseAsync(
            question, cancellationToken: cancellationToken);
        return response.Text;
    }
}
```

Pin package versions and use the matching provider adapter's documented registration and response API. Add an overall timeout, cancellation, bounded retry for transient failures, and a predictable error mapping. Do not retry a tool with side effects unless it is idempotent.

### Semantic Kernel, Agent Framework, and ONNX

Semantic Kernel composes model services, prompts, plugins, and application functions. Keep the kernel's exposed functions narrowly scoped and enforce authorization inside each function. Microsoft's newer Agent Framework is an evolving direction for agent workflows; check current release maturity and migration support before making it a production dependency. Agent abstractions do not remove the need for durable state, evaluation, approval gates, or execution limits.

ONNX Runtime runs compatible ONNX models from .NET on supported CPU/accelerator execution providers. Model conversion may not support every operator and can affect precision; compare predictions and benchmark end-to-end latency on target hardware. Manage native runtime packages and GPU drivers as deployment dependencies. A locally hosted model can reduce network dependence but shifts patching, capacity, and model-governance responsibilities to your team.

### Calling hosted model APIs safely

Use typed SDKs where possible, or a carefully implemented HTTP client with `IHttpClientFactory`. Configure endpoint and deployment through environment-specific settings, keep secrets in a managed secret store, and prefer managed identity when supported. Set request deadlines and cancellation tokens. Handle 429 throttling using provider retry guidance and `Retry-After`, with a maximum retry budget. Distinguish authentication, validation, quota, timeout, and provider errors in internal telemetry while returning safe public errors.

## 19.3 ASP.NET Core AI APIs

An AI endpoint is still a public API: authenticate the caller, authorize access to the requested data, validate payload size and type, rate-limit expensive calls, and apply request cancellation. Use a DTO with explicit fields rather than accepting arbitrary model instructions or unbounded conversation history. Return stable response contracts and use problem-details-style errors without leaking prompts, keys, or stack traces.

For RAG, apply tenant and document ACL filters at retrieval time. Include source IDs and citations in the response contract, but verify that generated citations refer to retrieved sources. Re-check access when serving cached results. Retrieval is not authorization, and a relevant document may still be forbidden to the caller.

For streaming, pass the client disconnect token through the model call and stop upstream work when possible. A stream may already have emitted partial text when an error occurs; define how clients recognize completion and failure. Do not stream sensitive or unreviewed content if the use case requires a full-response policy check before display.

Production error handling should include circuit breaking or load shedding where appropriate, but avoid retries at multiple layers that multiply load. Keep external calls out of database transactions. Use a durable queue and job status API for work that may exceed normal request deadlines.

## 19.4 Full-Stack AI Architecture

The browser (Angular or React) should call an authenticated ASP.NET Core backend; it should never contain a model API key or privileged search credential. The backend owns orchestration, access checks, prompt construction, model calls, and audit events. SQL is suited to relational business records; Cosmos DB suits partitioned document/operational workloads when its consistency and partition model fit. Azure AI Search supports retrieval, but its index is a derived representation, not the source of truth.

Example request path:

```text
Browser → ASP.NET Core authentication/authorization
        → retrieve caller-authorized records and passages
        → model/embedding service
        → validate and format response with source references
        → browser
```

Use a correlation ID across services. Keep prompts and retrieved context out of ordinary logs; collect redacted metadata, latency, token usage, model/index versions, and safe error categories. Add tests for cross-tenant retrieval, prompt injection in source documents, rate limiting, cancellation, and model outage. Deploy each component with independent configuration and rollback where practical, and include model/API costs in the application's capacity planning.

### Interview-ready summary

**Simplest definition:** .NET can train and serve supported ML.NET models and can integrate hosted or local AI through standard application, dependency-injection, and API patterns.

**How to explain it:** “I choose ML.NET when its supported algorithms and in-process deployment fit the problem; otherwise I call a model service or run a compatible model with ONNX Runtime. In ASP.NET Core I validate requests, enforce authorization and rate limits, use server-side credentials, propagate cancellation, and monitor model and service behavior. For concurrency I avoid sharing a non-thread-safe PredictionEngine.”

**Analogy:** The .NET API is a secure service counter: it checks who is asking and what they may access, then routes the request to the right specialist model without exposing the specialist's credentials.

## 19.5 Leaf-by-Leaf Study Notes

### ML.NET Fundamentals

**Definition:** ML.NET is a .NET framework for loading data, transforming features, training supported ML algorithms, evaluating, and consuming model artifacts.

**Why/when:** It fits .NET applications when task support, model quality, and development workflow meet the need without a separate Python serving service.

**Interview answer:** “I define a schema, split data correctly, build preprocessing and trainer steps, evaluate on data not used to fit, and save the complete pipeline with a versioned contract.”

**Example:** A .NET batch job trains a support-ticket classifier and exports a model consumed by an ASP.NET endpoint.

**Pitfalls/trade-offs:** The framework does not remove data leakage, schema drift, or the need for domain-appropriate metrics. Confirm trainer and transform support for your data type.

### Classification

**Definition:** Classification predicts a discrete label, such as a class or category, from input features.

**Why/when:** Use it for bounded labels like document type, not for estimating a continuous amount.

**Interview answer:** “I choose binary or multiclass training based on label cardinality and evaluate confusion matrices and class-sensitive metrics, not accuracy alone.”

**Example:** Categorize a support ticket as billing, delivery, or account access, then let an employee correct low-confidence routing.

**Pitfalls/trade-offs:** Class imbalance and threshold selection matter; reported probabilities may need calibration. A model's label is not an authoritative decision.

### Regression

**Definition:** Regression predicts a numeric value such as demand, price, or duration.

**Why/when:** It fits quantities where errors have meaningful magnitudes and units.

**Interview answer:** “I compare with a simple baseline, use MAE/RMSE or a business loss, inspect residuals by range, and evaluate on a split that matches deployment.”

**Example:** Forecast delivery time and report typical error separately from the point prediction.

**Pitfalls/trade-offs:** RMSE emphasizes large misses; MAE is easier to interpret robustly. Random splits may leak time or related entities.

### Clustering

**Definition:** Clustering groups records by similarity without using a known target label.

**Why/when:** It can help exploratory segmentation or anomaly investigation when labels are unavailable.

**Interview answer:** “I treat clusters as hypotheses, check stability and interpretability, and ask domain owners whether they support a useful action.”

**Example:** Group product usage patterns to explore onboarding needs, then validate the groups with product researchers.

**Pitfalls/trade-offs:** Cluster IDs are arbitrary and not ground truth. Scaling, distance measure, outliers, and chosen cluster count can radically change results.

### Model Training

**Definition:** Model training fits algorithm parameters to a training dataset using a defined loss or objective.

**Why/when:** Training is appropriate after the target, available data, baseline, split, and acceptance criteria are clear.

**Interview answer:** “I fit transforms only on training data, tune on validation data, preserve a final test set, and record the full training lineage.”

**Example:** A pipeline concatenates numeric features, applies a trainer, then writes the fitted preprocessing-plus-model artifact.

**Pitfalls/trade-offs:** Leakage through preprocessing or labels inflates scores. Fixing a poor dataset by trying many algorithms can create more overfit rather than more signal.

### Model Evaluation

**Definition:** Model evaluation estimates performance on data not used to fit the selected model and checks whether it meets task requirements.

**Why/when:** It supports model comparison and a justified release decision.

**Interview answer:** “I choose metrics according to error costs, inspect subgroup and slice behavior, and use a representative holdout only after selection is complete.”

**Example:** A rare-fraud detector reports precision at the investigation team's daily capacity and recall of confirmed fraud.

**Pitfalls/trade-offs:** The test set is not a tuning set. Accuracy, one score, or random cross-validation can hide imbalance, drift, or leakage.

### PredictionEnginePool

**Definition:** `PredictionEnginePool<TInput,TOutput>` manages reusable ML.NET prediction engines for dependency-injected applications.

**Why/when:** It avoids creating a prediction engine per request and supports concurrent ASP.NET use through a managed pool.

**Interview answer:** “A `PredictionEngine` instance is not thread-safe, so I do not share one globally; I use a pool or a purpose-built concurrent scoring service.”

**Example:**

```csharp
// Requires the ML.NET ASP.NET Core integration package and registered model.
builder.Services
    .AddPredictionEnginePool<ModelInput, ModelOutput>()
    .FromFile("ticket-model", modelPath);
```

Inject the pool and request the registered model for each prediction according to the package API. **Pitfall:** Keep model loading/version replacement controlled; validate input and measure concurrency rather than assuming a pool is unlimited.

### Microsoft.Extensions.AI

**Definition:** `Microsoft.Extensions.AI` provides .NET abstractions for chat and embedding clients and integrates with common dependency-injection patterns.

**Why/when:** It can decouple application services from one provider's client API.

**Interview answer:** “I depend on the abstraction where useful but still test provider-specific semantics, tool support, streaming, errors, and structured outputs.”

**Example:** Inject an `IChatClient` into an application service and configure a provider adapter in the composition root.

**Pitfalls/trade-offs:** An abstraction cannot make all models equivalent. Pin package and adapter versions and do not assume every optional capability is implemented.

### Semantic Kernel

**Definition:** Semantic Kernel is a Microsoft SDK for composing model services, prompts, plugins/functions, and orchestration in applications.

**Why/when:** It is useful when .NET applications need an SDK for composing model calls and domain functions.

**Interview answer:** “I treat plugins as exposed application APIs. The plugin delegates to domain services that enforce identity, authorization, validation, and audit.”

**Example:** A `GetMyOpenCases` plugin resolves the caller from server-side context rather than accepting an arbitrary customer ID from model output.

**Pitfalls/trade-offs:** Prompt descriptions are not access control. Plugin and orchestration APIs evolve; use current package docs and test the exact pinned version.

### Microsoft Agent Framework

**Definition:** Microsoft Agent Framework is Microsoft's toolkit for building agents and explicit multi-agent workflows, with integrations for models, tools, memory/context, and middleware.

**Why/when:** It may fit .NET teams that need reusable agent/workflow components and integrations across supported providers.

**Interview answer:** “I assess current .NET package maturity, workflow/state features, provider integration, and deployment support before choosing it; business authorization remains in my application services.”

**Example:** A .NET workflow invokes a read-only search tool, pauses at a review node, and records the result.

**Pitfalls/trade-offs:** Package APIs and maturity vary by runtime and provider; current Microsoft Learn's C# Foundry quickstart uses a prerelease package. Verify the [official overview](https://learn.microsoft.com/en-us/agent-framework/overview/) and do not equate an agent abstraction with production-grade security or evaluation.

### ONNX Runtime

**Definition:** ONNX Runtime executes compatible models serialized in the Open Neural Network Exchange format.

**Why/when:** It can run a supported model in a .NET process or across platforms without depending on the original training framework.

**Interview answer:** “I confirm converter/operator support, package and provider compatibility, compare predictions to the source framework, and benchmark on target hardware.”

**Example:** A document classifier exported to ONNX runs locally in a .NET worker when network access to a model service is not desired.

**Pitfalls/trade-offs:** Conversion may change precision or omit operators; hardware acceleration depends on runtime provider and drivers. Validate model license and update process.

### Azure AI SDKs

**Definition:** Azure AI SDKs are language libraries for calling supported Azure AI services using service-specific or common client patterns.

**Why/when:** They can provide typed requests, authentication helpers, and service integration in .NET.

**Interview answer:** “I choose a supported SDK version, use managed identity where available, and handle each service's quotas, errors, and API version lifecycle.”

**Example:** A backend calls a document-extraction service using a managed identity instead of a connection string embedded in configuration.

**Pitfalls/trade-offs:** SDK APIs can lag or differ by service. Keep secrets server-side, pin packages, and test region and endpoint configuration.

### Model API Integration

**Definition:** Model API integration is the application layer that sends validated inputs to a hosted model and safely handles the response.

**Why/when:** It is appropriate when a managed model is better than training and hosting locally.

**Interview answer:** “I wrap calls behind an interface, configure deadlines and bounded retries, classify errors, pass cancellation, and record safe version and latency metadata.”

**Example:** `IChatClient` or a typed HTTP client is registered in dependency injection and consumed by a domain service.

**Pitfalls/trade-offs:** Unbounded retries can amplify a provider outage. Do not log secrets or raw sensitive prompts and do not retry side effects without idempotency.

### AI REST APIs

**Definition:** An AI REST API exposes model-backed operations over HTTP using explicit request and response schemas.

**Why/when:** It lets web clients and other services consume inference without embedding credentials or model code in each client.

**Interview answer:** “The API validates payloads, authenticates the caller, enforces resource limits, authorizes the data, and returns stable error contracts.”

**Example:** `POST /api/predictions` accepts a bounded feature object and returns a model version and typed result.

**Pitfalls/trade-offs:** Do not expose internal stack traces, arbitrary prompts, or unrestricted model settings. Apply size limits and rate limits to control abuse and cost.

### ML Prediction APIs

**Definition:** An ML prediction API serves a trained model through an application contract.

**Why/when:** It separates model deployment from clients and supports independent scaling and versioning.

**Interview answer:** “I version the input/output contract, load a model safely, validate feature schema, and monitor latency plus delayed quality outcomes.”

**Example:** A request includes customer-safe features and the response includes a calibrated score, thresholded action recommendation, and model version.

**Pitfalls/trade-offs:** Clients can depend on model internals if the contract is unstable. Do not make consequential decisions from a score without policy and review.

### RAG-Based APIs

**Definition:** A RAG API retrieves relevant source material and supplies it to a generative model to produce a grounded response.

**Why/when:** It is useful for source-citable knowledge that changes more often than model weights.

**Interview answer:** “I authorize retrieval before context assembly, retain source identifiers, verify citations, and return an abstention when evidence is inadequate.”

**Example:** The API filters policy passages by caller permissions and returns answer text plus document and section references.

**Pitfalls/trade-offs:** Retrieval can miss evidence or return stale text. Similarity scores are not permission or truth; evaluate retrieval and generation separately.

### AI Agent APIs

**Definition:** An AI agent API exposes a bounded workflow that may call tools and persist state beyond a single model response.

**Why/when:** Use it when clients need task execution and status, not merely generated text.

**Interview answer:** “I return an operation ID for long work, constrain tools, persist checkpoints, and require approval for consequential side effects.”

**Example:** `POST /assistant/tasks` returns `202 Accepted` and a task URL; `GET /assistant/tasks/{id}` reports status and review needs.

**Pitfalls/trade-offs:** Avoid tying long workflows to an open HTTP connection. Enforce per-user budgets, access checks, cancellation, and idempotent retries.

### Streaming Responses

**Definition:** Streaming delivers partial model output as it is generated instead of waiting for the complete response.

**Why/when:** It can improve perceived latency for conversational interfaces.

**Interview answer:** “I propagate cancellation, define how the client detects completion/error, and decide whether content may be shown before full validation.”

**Example:** Server-sent events deliver text chunks while the browser displays a typing response.

**Pitfalls/trade-offs:** Partial output cannot always be retracted. Do not stream sensitive or high-risk instructions if policy requires validating the complete answer first.

### Authentication

**Definition:** Authentication establishes the identity of a user or workload; authorization determines which operations and data that identity may use.

**Why/when:** Both are essential before model calls, retrieval, and access to user-specific records.

**Interview answer:** “I authenticate at the API boundary, then authorize each resource and tool operation using server-side identity—not a user ID supplied by the model.”

**Example:** ASP.NET Core validates a bearer token, derives the tenant and subject, then applies tenant filtering to search.

**Pitfalls/trade-offs:** A valid token does not imply access to every record. Keep browser code free of model credentials and prevent IDOR/cross-tenant retrieval.

### Error Handling

**Definition:** Error handling maps failures from validation, identity, model providers, retrieval, and tools into safe, actionable outcomes.

**Why/when:** AI dependencies can throttle, time out, return malformed data, or become unavailable.

**Interview answer:** “I distinguish client errors, authorization, rate limits, timeouts, and provider failures; I expose safe messages and correlate detailed internal telemetry.”

**Example:** Return a retryable service-unavailable response for a provider outage, but a client error for an invalid request.

**Pitfalls/trade-offs:** Do not return stack traces or blindly retry non-idempotent tools. Use an overall deadline and avoid retries multiplied across layers.

### Angular + .NET + AI

**Definition:** This stack uses Angular for the client, ASP.NET Core for orchestration/security, and an AI service for inference or retrieval.

**Why/when:** It suits full-stack teams that want a typed frontend and a server-side policy boundary.

**Interview answer:** “The browser handles interaction; the .NET API owns identity, authorization, prompts, tool calls, and model credentials.”

**Example:** Angular submits an invoice ID; .NET checks its tenant scope, retrieves status, and requests a summary from a model.

**Pitfalls/trade-offs:** Never put provider keys in Angular environment bundles. Apply authorization on each API request, not just route guards.

### React + .NET + AI

**Definition:** This stack uses React as a UI client and ASP.NET Core as the protected backend for AI workflows.

**Why/when:** It fits teams using React components while preserving server-side service ownership.

**Interview answer:** “I treat React as an untrusted client and enforce all data and model permissions in the backend.”

**Example:** React streams an answer from a .NET endpoint that cancels the upstream model request when the client disconnects.

**Pitfalls/trade-offs:** Client-side state is not an authorization source. Protect against XSS and avoid rendering generated text as executable markup.

### SQL / Cosmos DB

**Definition:** SQL databases model relational constraints and transactions; Cosmos DB supports distributed NoSQL data models and partitioned access patterns.

**Why/when:** Choose according to relationships, consistency needs, query patterns, scale, and operational requirements—not AI branding.

**Interview answer:** “I keep authoritative workflow and business records in a suitable database and treat vector indexes and generated summaries as derived data.”

**Example:** SQL stores invoice approvals and normalized supplier data; Cosmos DB may store partitioned session or document state with a deliberate partition key.

**Pitfalls/trade-offs:** Cosmos partition design can create hot partitions; relational joins can become expensive at large scale. Avoid duplicating sensitive records without synchronization/deletion plans.

### Azure AI Search

**Definition:** Azure AI Search can index text and vectors for keyword, vector, and hybrid retrieval in a .NET application.

**Why/when:** It supports RAG when source documents need searchable indexing and filterable metadata.

**Interview answer:** “I preserve source IDs and ACL metadata, filter before generation, and evaluate retrieval independently.”

**Example:** A .NET service builds a search request with tenant and ACL filters derived from the authenticated principal.

**Pitfalls/trade-offs:** Search index is a derived copy, not system of record. Propagate source updates and deletes; don't trust a model to enforce the filter.

### Azure OpenAI

**Definition:** Azure OpenAI exposes supported generative model deployments through Azure-managed endpoints and controls.

**Why/when:** It can integrate with an existing Azure identity and deployment governance model.

**Interview answer:** “I configure the deployment and region outside source code, use managed identity where supported, and handle quota, throttling, and model-specific behavior.”

**Example:** A .NET backend uses an injected chat client configured for a selected model deployment and returns a typed result.

**Pitfalls/trade-offs:** Model names, deployments, quotas, and API versions change. Never rely on a frontend-held credential or assume provider availability is guaranteed.

### Azure Deployment

**Definition:** Azure deployment packages and releases the API, model/runtime, configuration, identity, and monitoring to Azure infrastructure.

**Why/when:** It makes a local prototype usable with production identity, scaling, and operational controls.

**Interview answer:** “I separate environments, use managed identity and secret stores, deploy immutable artifacts, test in staging, shift traffic gradually, and preserve rollback.”

**Example:** Deploy the API to App Service or Container Apps, keep the model endpoint configuration in environment settings, and emit correlated telemetry.

**Pitfalls/trade-offs:** Deployment choice affects cold start, cost, network path, and scaling. Do not promote a model solely because infrastructure health checks pass.
