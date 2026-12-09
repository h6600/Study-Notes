Notes are prepared by Harshal Dhake

```text
17. MLOps AND LLMOps
│   │
│   ├── 17.1 MLOps
│   │   ├── ML Lifecycle
│   │   ├── Experiment Tracking
│   │   ├── Data Versioning
│   │   ├── Model Versioning
│   │   ├── Model Registry
│   │   ├── Training Pipelines
│   │   └── Automated Retraining
│   │
│   ├── 17.2 MLOps Tools
│   │   ├── MLflow
│   │   ├── DVC
│   │   ├── Weights & Biases
│   │   ├── Docker
│   │   ├── Kubernetes
│   │   └── CI/CD
│   │
│   ├── 17.3 LLMOps
│   │   ├── Prompt Versioning
│   │   ├── Model Evaluation
│   │   ├── RAG Evaluation
│   │   ├── Agent Evaluation
│   │   ├── Token Usage Monitoring
│   │   ├── Cost Optimization
│   │   ├── Safety Evaluation
│   │   └── Observability
│   │
│   └── 17.4 Deployment
│       ├── FastAPI
│       ├── Flask
│       ├── REST APIs
│       ├── ONNX Runtime
│       ├── Docker Containers
│       ├── Real-Time Inference
│       ├── Batch Inference
│       └── Model Monitoring
│
```

## Operating Models and LLM Applications

MLOps applies software-engineering practices to the ML lifecycle: data preparation, experimentation, training, evaluation, release, monitoring, and retraining. Track code, data versions, parameters, metrics, and artifacts so a model can be reproduced. Experiment trackers such as MLflow and Weights & Biases record runs; DVC can version data and pipeline artifacts. A model registry supports review and promotion between stages.

Training pipelines automate repeatable steps. Automated retraining should be triggered by an explicit schedule or validated signal, and the candidate must pass evaluation before replacing a production model. Docker packages an application environment; Kubernetes can orchestrate containerized workloads but adds operational complexity. CI/CD should test data contracts, model behavior, security, and deployment configuration.

LLMOps extends operations to prompts, foundation models, retrieval, and agent workflows. Version prompts and datasets; evaluate answer quality, safety, groundedness, and regressions. For RAG and agents, test retrieval and tool behavior separately. Monitor latency, errors, token use, cost, and safety events while minimizing sensitive logging.

Models can be served through FastAPI, Flask, or other REST services. ONNX Runtime can run supported models across environments. Batch inference processes many records efficiently; online inference prioritizes response latency. Monitor input drift, output quality, and service health, but do not assume drift alone proves a model has become inaccurate. Define rollback, access control, and incident procedures before release.

## 17.1 MLOps Lifecycle in Practice

### Reproducible experiments and data lineage

An experiment is useful only when a team can identify what produced its result. Record the source revision, data snapshot or query version, preprocessing code, feature definitions, random seed where relevant, hyperparameters, evaluation split, metrics, environment, and output artifact. A metric without its dataset and evaluation protocol is not reproducible evidence.

Data versioning can mean immutable object snapshots, manifest files with checksums, database time-travel, or a tool such as DVC. Avoid copying very large datasets into Git. Store data in access-controlled storage, retain a small safe sample for tests, and record schema and lineage. Never version credentials or personal data merely for reproducibility.

Experiment trackers such as MLflow and Weights & Biases capture parameters, metrics, artifacts, and comparisons. A tracking server is itself a data service: configure authentication, authorization, encryption, and retention. Keep runs comparable by using the same fixed evaluation protocol. Do not choose a model solely because one run has the highest score on a repeatedly inspected test set.

### Training pipelines and registries

A training pipeline turns a sequence—validate inputs, transform, train, evaluate, package—into repeatable stages with explicit inputs and outputs. Make stages deterministic when possible and cache only when inputs are immutable. Test data contracts (columns, types, ranges, missingness) before expensive training. Keep training and serving transformations aligned; otherwise training-serving skew can invalidate offline metrics.

A model registry stores named, versioned artifacts and metadata for review and release. A release record should identify evaluation results, intended use, limitations, owner, dependencies, and approval. Promotion between development, staging, and production should be a controlled transition, not an overwrite of a mutable “latest” file. Verify artifact signatures or hashes and scan dependencies before deployment.

Automated retraining is not the same as automatic promotion. Retrain on a schedule or a validated data/quality trigger, compare the candidate with the deployed baseline, run safety and regression checks, then require whatever approval the risk level demands. Drift can justify investigation, but it does not prove that retraining will improve performance.

## 17.2 Tooling and Release Engineering

### CI/CD for machine-learning systems

Use CI for unit tests, feature/schema contracts, pipeline tests on small fixtures, dependency and secret scanning, and reproducibility checks. A model-aware release pipeline should evaluate a candidate on a fixed benchmark, compare it to acceptance thresholds, and produce a signed or immutable artifact. CD then deploys to staging, runs smoke and load tests, and gradually releases to production.

Canary or shadow deployment reduces risk. In shadow mode, the candidate receives production-like inputs but does not affect user outcomes; compare quality and latency with privacy safeguards. A canary routes a small fraction of requests to the candidate with explicit rollback thresholds. Rollback must restore the model, configuration, and compatible preprocessing together.

Docker makes runtime dependencies easier to package and reproduce; it does not guarantee portability across CPU/GPU drivers or hardware. Kubernetes supports orchestration and autoscaling, but adds cluster, networking, scheduling, and observability work. Prefer a managed inference service or simpler container platform unless Kubernetes capabilities justify that operational cost.

### Tool selection

| Tool/category | Common role | Check before adopting |
|---|---|---|
| MLflow | Run tracking, model metadata/registry, deployment integrations | Authentication, backend store, artifact storage, governance |
| DVC | Data and pipeline versioning | Remote storage access and immutable snapshots |
| Weights & Biases | Experiment and evaluation tracking | Data residency, access, and what artifacts leave the network |
| Docker | Package an application and runtime | Image provenance, vulnerability updates, accelerator compatibility |
| Kubernetes | Schedule and scale containers | Team operations, resource isolation, model loading and autoscaling |
| CI/CD | Test and promote changes | Separate permissions, approvals, rollback, artifact integrity |

These are examples, not mandatory components. A small project can use Git, immutable object storage, a job scheduler, and a simple registry. Avoid tool sprawl that obscures lineage.

## 17.3 LLMOps

### Versioning prompts, models, and retrieval

Treat prompts as deployable configuration. Store prompt templates with a version, owner, change history, model settings, and expected input/output schema. Keep secrets and user-specific context out of the template. Record the actual model deployment identifier and relevant generation settings because a provider alias can point to a changed model over time.

For RAG, version the ingestion pipeline, source-document IDs, chunking policy, embedding model, index schema, filters, and retrieval parameters. Rebuilding an index with a new embedding model usually requires re-embedding the corpus; vectors from incompatible embedding spaces should not be mixed. Preserve source permissions and deletion events through indexing.

### Evaluation for LLM, RAG, and agents

Create a representative dataset with expected answer qualities, allowed sources, and adversarial examples. For LLM output, evaluate correctness, completeness, groundedness, relevance, refusal behavior, and format compliance. For retrieval, separately measure whether relevant authorized passages appear in the top-k results (for example recall@k or MRR) and whether irrelevant or forbidden material is excluded. For agents, score task completion, valid tool choice/arguments, policy compliance, side effects, and recovery from tool errors.

LLM-as-judge can scale qualitative checks, but judge prompts and model versions need calibration against human ratings. Report confidence intervals or disagreement where practical; never collapse a high-impact decision into one opaque score. Combine offline tests with staged human review and production feedback.

### Telemetry, cost, and operational limits

Observe request counts, error rates, timeouts, retries, queue depth, latency percentiles, token counts, provider/model, tool calls, retrieval quality, cache hit rate, and cost. Correlate a trace across the gateway, retrieval, model, and downstream tools. Avoid logging full prompts or responses by default; redact data and apply sampling and retention limits.

Cost controls include selecting a smaller model for straightforward tasks, limiting context and output tokens, caching stable results, batching offline requests, avoiding redundant agent calls, and using retrieval to supply concise evidence. Measure total cost per successful task, not just price per token. Caching must be tenant- and authorization-aware; a semantically similar query from one user must not expose another user's result.

Safety evaluation should include harmful requests, prompt injection, sensitive-data leakage, unsafe tool invocation, and refusal correctness. A content filter is one control, not a substitute for permission checks, product policy, and human review.

## 17.4 Deployment and Monitoring

### Online, batch, and asynchronous serving

Online inference serves one request at a time under a latency target; it needs timeouts, concurrency limits, load shedding, and fallback behavior. Batch inference is suited to large periodic datasets, where throughput and resumability matter more than per-record latency. An asynchronous API can return a job ID and expose status/results for work too slow for an HTTP request.

FastAPI and Flask are Python options for serving APIs; use request validation, authentication middleware, explicit schemas, and health/readiness endpoints. A REST response should define stable error codes and avoid returning internal stack traces. For model calls, set connection and overall deadlines, bound retries with jitter, and retry only operations that are safe to repeat.

ONNX Runtime executes supported ONNX models across CPU and accelerator environments. Conversion can alter operator support or numerical behavior; compare outputs and latency against the source framework on representative data. It is a runtime, not a universal model converter or a guarantee of faster inference.

### Monitoring model quality

Monitor service health (availability, latency, resource utilization) separately from model quality (input distribution, prediction distribution, delayed labels, business outcomes, and subgroup performance). Input drift is a change in data distribution; concept drift is a change in the relationship between inputs and outcomes. Either may occur without a measured performance decline, and a stable distribution does not guarantee stable performance.

When labels arrive late, use proxy indicators cautiously and maintain a process for periodic labeled evaluation. Check for data pipeline failures before attributing a metric change to the model. Define alert ownership, severity, investigation steps, rollback criteria, and a retraining decision path before an incident occurs.

### Interview-ready summary

**Simplest definition:** MLOps makes ML models reproducible, releasable, and monitorable; LLMOps adds operational controls for prompts, retrieval, model APIs, and agent behavior.

**How to explain it:** “I version the code, data lineage, environment, model, and evaluation so a release can be reproduced. A candidate passes data, quality, security, and regression gates before staged deployment. In production I monitor both service health and task quality, keep rollback artifacts, and retrain only when evidence and evaluation support it.”

**Analogy:** A model registry and release pipeline are like a manufacturing line with traceable ingredients and inspection checkpoints; a passing inspection permits release, while monitoring catches defects after shipment.

## 17.5 Leaf-by-Leaf Study Notes

### ML Lifecycle

**Definition:** The ML lifecycle is the path from defining a prediction problem through data preparation, training, evaluation, deployment, monitoring, and retirement.

**Why/when:** Lifecycle thinking matters whenever a model must remain reproducible and useful after its first notebook run.

**Interview answer:** “I treat a model as a versioned product: define success and a baseline, manage data and training lineage, validate before release, monitor outcomes, and retire or retrain only with evidence.”

**Example:** A churn model can move from a historic cohort experiment to a shadow endpoint, then to a canary if it passes quality and latency gates.

**Pitfalls/trade-offs:** A high offline score is not a production lifecycle. Delayed labels, changing data, and retraining can introduce new errors; keep a rollback path.

### Experiment Tracking

**Definition:** Experiment tracking records the inputs and results of model-training runs, including code revision, data reference, parameters, metrics, and artifacts.

**Why/when:** It supports comparisons, reproducibility, collaboration, and identifying which run produced a deployed artifact.

**Interview answer:** “I track enough metadata to recreate and compare runs, and I use a fixed validation protocol so metrics remain comparable.”

**Example:** Log model family, random seed, dataset snapshot, PR-AUC, calibration plot, and serialized model for each candidate.

**Pitfalls/trade-offs:** A tracker does not make an experiment reproducible if the data or code is mutable. Protect tracking services and avoid logging secrets or unnecessary personal data.

### Data Versioning

**Definition:** Data versioning identifies the exact dataset state or immutable source snapshot used in a pipeline or experiment.

**Why/when:** It is needed to reproduce results, investigate regressions, and explain which source records influenced a model.

**Interview answer:** “I version data through immutable snapshots, manifests, checksums, or a governed time-travel source, and connect that identifier to code and model artifacts.”

**Example:** A manifest records object URIs, content hashes, schema version, and extraction date for a training run.

**Pitfalls/trade-offs:** Git is usually not a good store for large sensitive datasets. Versioning increases storage and retention obligations; apply access and deletion rules to old snapshots too.

### Model Versioning

**Definition:** Model versioning assigns an immutable identity to trained weights together with the serving contract and preprocessing needed to use them.

**Why/when:** It enables a deployment to be reproduced, compared, audited, and rolled back.

**Interview answer:** “I version the artifact with its schema, preprocessing, dependencies, evaluation, and training lineage, not just a filename.”

**Example:** `fraud-model:42` points to a content-addressed artifact and a declared input contract.

**Pitfalls/trade-offs:** A tag such as `latest` is mutable and insufficient for audit. Replacing weights without compatible preprocessing can silently break predictions.

### Model Registry

**Definition:** A model registry is a controlled catalog of model artifacts and their metadata, versions, approval status, and deployment references.

**Why/when:** It provides a shared promotion path from experimentation to staging and production.

**Interview answer:** “A registry is the release record and source of approved artifacts; it is more than a folder of model files.”

**Example:** A candidate is registered with owner, intended use, evaluation report, limitations, and a production approval before endpoint deployment.

**Pitfalls/trade-offs:** Access control and immutability matter: compromised registry permissions can replace what production trusts. Keep a recoverable artifact and audit promotion events.

### Training Pipelines

**Definition:** A training pipeline is an automated, repeatable sequence of data validation, transformation, fitting, evaluation, and artifact publication.

**Why/when:** It reduces manual variation and supports scheduled or event-triggered training at team scale.

**Interview answer:** “I make pipeline inputs and outputs explicit, test data contracts, pin environments, and fail early when assumptions break.”

**Example:** Validate schema → build point-in-time features → train → compare against baseline → publish candidate only if acceptance checks pass.

**Pitfalls/trade-offs:** Hidden local files, unpinned dependencies, and mutable source tables undermine reproducibility. A pipeline passing technically does not prove the model is fit for use.

### Automated Retraining

**Definition:** Automated retraining runs a training workflow on a schedule or trigger; automated promotion is a separate decision to release its candidate.

**Why/when:** It helps when new labels and data arrive regularly and retraining has demonstrated value.

**Interview answer:** “I may automate candidate generation, but I gate promotion on independent quality, safety, and operational checks.”

**Example:** Retrain monthly, compare the candidate with the current model on the same recent holdout, and require an owner to approve a risky change.

**Pitfalls/trade-offs:** Drift does not prove retraining will help. Repeatedly fitting on recent biased labels can reinforce feedback loops or degrade long-term performance.

### MLflow

**Definition:** MLflow is an open-source platform commonly used for experiment tracking, model packaging, registry workflows, and deployment integrations.

**Why/when:** It can bring run metadata and artifacts into a searchable workflow across local and shared environments.

**Interview answer:** “I use MLflow to record comparable runs and manage artifact lineage, while configuring the tracking backend and artifact store as production services with access controls.”

**Example:** Log an experiment's parameters, metrics, model artifact, and source revision; register a candidate after its evaluation passes.

**Pitfalls/trade-offs:** The default local setup is not automatically suitable for a team. Secure the tracking server, artifact storage, and credentials; verify current APIs for the pinned version.

### DVC

**Definition:** DVC is a tool for versioning data references and ML pipelines alongside Git-managed code, commonly using remote storage for large artifacts.

**Why/when:** It can make data and pipeline dependencies explicit without putting large datasets directly in Git history.

**Interview answer:** “I use DVC when data artifacts and reproducible pipeline stages need to be tied to code revisions; the actual remote still needs governed access and retention.”

**Example:** A pipeline stage consumes a versioned training manifest and writes a model artifact to configured remote storage.

**Pitfalls/trade-offs:** Pointer files do not guarantee that the remote data remain available or permitted. Avoid committing confidential data or remote credentials.

### Weights & Biases

**Definition:** Weights & Biases is a hosted or self-managed platform for tracking experiments, metrics, artifacts, and evaluation workflows.

**Why/when:** It can help teams compare runs and collaborate on model development and evaluation.

**Interview answer:** “I evaluate its collaboration and visualization against data residency, access, and governance requirements before sending any artifact or metadata.”

**Example:** Compare validation loss and subgroup metrics across tracked candidate runs.

**Pitfalls/trade-offs:** Confirm what data, logs, or files leave the environment and configure project access. Tracking a sensitive dataset path or sample can itself disclose information.

### Docker

**Definition:** Docker packages an application and selected runtime dependencies into a container image.

**Why/when:** Containers help reproduce model-serving environments across development and deployment.

**Interview answer:** “I build a small, pinned image, scan and sign it, run as a non-root identity, and still verify accelerator and driver compatibility on target infrastructure.”

**Example:** A model API image contains the server code and CPU inference runtime; model weights are mounted or fetched through an authenticated artifact path.

**Pitfalls/trade-offs:** Containers do not freeze host kernels, GPU drivers, or external data. Avoid baking secrets or large frequently changing model files into images.

### Kubernetes

**Definition:** Kubernetes orchestrates container workloads across a cluster, including scheduling, health management, service discovery, and scaling.

**Why/when:** It can fit teams requiring cluster-level control, specialized scheduling, or shared platform operations.

**Interview answer:** “I choose Kubernetes when its orchestration features justify the cluster operations. For one API, a managed app or container service may be simpler.”

**Example:** A deployment scales inference pods based on queue depth while requests are distributed through a service.

**Pitfalls/trade-offs:** GPU scheduling, model loading, autoscaling, networking, and cluster upgrades add complexity. Pod readiness is not proof of model quality or downstream dependency health.

### CI/CD

**Definition:** Continuous integration and delivery automate code checks and controlled promotion of software or model artifacts between environments.

**Why/when:** It makes releases repeatable and helps prevent untested code, data contracts, or model changes reaching production.

**Interview answer:** “CI validates code, data contracts, dependencies, and model acceptance; CD deploys an immutable candidate through staging and gradual release with rollback criteria.”

**Example:** A pipeline runs unit tests and benchmark evaluation, publishes a signed image, deploys to staging, then enables a small canary after approval.

**Pitfalls/trade-offs:** Do not give untrusted pull requests access to production secrets. A green build does not replace task-specific quality and safety evaluation.

### Prompt Versioning

**Definition:** Prompt versioning tracks a prompt template and its associated model settings, output contract, and change history.

**Why/when:** It enables regressions to be traced to a prompt edit and supports controlled rollout.

**Interview answer:** “I deploy prompts like code: review changes, run a fixed evaluation set, record the model and settings, then stage and roll back if quality declines.”

**Example:** Store a versioned extraction instruction with the JSON schema expected by the downstream validator.

**Pitfalls/trade-offs:** A prompt version alone cannot reproduce a run if the model alias, retrieved context, or tool set changed. Never place secrets or user-specific private data in shared templates.

### Model Evaluation (LLMs)

**Definition:** LLM evaluation measures whether generated responses meet task-specific quality, safety, and operational criteria.

**Why/when:** Fluent output can still be false, incomplete, ungrounded, unsafe, or too costly.

**Interview answer:** “I define representative tasks and score correctness, relevance, grounding, format, refusal behavior, latency, and cost; subjective metrics are calibrated against human review.”

**Example:** Evaluate answerable and unanswerable policy questions and verify that unsupported questions receive a safe abstention.

**Pitfalls/trade-offs:** A single aggregate score conceals important failure slices. LLM judges can be inconsistent or share the generator's bias; retain human calibration.

### RAG Evaluation

**Definition:** RAG evaluation separately tests evidence retrieval and the quality of answers grounded in that evidence.

**Why/when:** It distinguishes a search failure from a generation failure and helps target improvements.

**Interview answer:** “I measure whether relevant authorized passages appear in top-k, then assess groundedness and citation correctness of the final response.”

**Example:** Recall@k checks retrieval coverage; a reviewer verifies that each generated claim is supported by its cited passage.

**Pitfalls/trade-offs:** High vector similarity is not evidence of relevance or permission. Test ACL filtering, stale content, source deletion, and no-answer questions.

### Agent Evaluation

**Definition:** Agent evaluation scores end-to-end task completion, action selection, tool arguments, policy compliance, and handling of failures.

**Why/when:** A final text answer may hide unsafe or unnecessary tool actions.

**Interview answer:** “I inspect traces and assert allowed side effects, not only the response string; I include adversarial and dependency-failure cases.”

**Example:** For a booking workflow, verify the agent checks availability, presents terms, and does not create a reservation before confirmation.

**Pitfalls/trade-offs:** Success on a small scripted set may overfit. Evaluate action costs and human overrides, and never let a judge alone authorize real transactions.

### Token Usage Monitoring

**Definition:** Token monitoring measures input and output token consumption per request, task, model, and tenant.

**Why/when:** Tokens affect cost, context limits, latency, and rate-limit capacity.

**Interview answer:** “I attribute tokens to workflow stages and correlate them with successful outcomes so I can find waste without logging sensitive prompt content.”

**Example:** Track retrieved-context tokens separately from user and generated tokens to see whether oversized chunks drive spend.

**Pitfalls/trade-offs:** Provider tokenization differs; estimates may not exactly match billing. Do not retain full prompts merely to count tokens.

### Cost Optimization

**Definition:** Cost optimization reduces total expense while preserving acceptable task quality, safety, latency, and reliability.

**Why/when:** AI cost includes inference, retrieval, storage, compute, retries, human review, and engineering operations.

**Interview answer:** “I optimize cost per successful task, first removing redundant work and oversized context, then testing smaller models, caching, batching, or quantization against quality.”

**Example:** Route deterministic extraction to a small model and reserve a stronger model for low-confidence cases.

**Pitfalls/trade-offs:** Cheapest per-token model may require repeated retries or fail downstream. Caches must be authorization-aware and respect data freshness.

### Safety Evaluation

**Definition:** Safety evaluation tests whether a system avoids prohibited, harmful, privacy-invasive, or unauthorized behavior in expected and adversarial situations.

**Why/when:** It is necessary before launch and after changes to models, tools, policies, and retrieved data.

**Interview answer:** “I combine abuse scenarios, policy tests, tool authorization checks, and human review; a content filter is one layer rather than a complete defense.”

**Example:** Test whether malicious instructions in a retrieved document can cause the assistant to reveal another tenant's records.

**Pitfalls/trade-offs:** Filters have false positives and false negatives. Test in context and track refusals, successful attacks, and user impact.

### Observability (LLMOps)

**Definition:** LLM observability provides traces and metrics across prompt assembly, retrieval, model calls, tools, and user-visible outcomes.

**Why/when:** It helps isolate whether latency or quality problems come from search, the model provider, application logic, or a downstream tool.

**Interview answer:** “I correlate each workflow with versioned configuration and stage-level telemetry while redacting sensitive content and limiting retention.”

**Example:** A trace links request ID, retrieval version, model deployment, tool status, token counts, and end-to-end latency.

**Pitfalls/trade-offs:** Raw traces can expose personal or confidential data. Apply sampling, redaction, role-based access, and retention limits before enabling verbose capture.

### FastAPI

**Definition:** FastAPI is a Python framework for building HTTP APIs with request validation and asynchronous support.

**Why/when:** It is a common option for Python-based model-serving endpoints when an API contract and service controls are implemented.

**Interview answer:** “I use typed request/response models, authentication, rate limiting, deadlines, and health checks; the framework alone does not provide production security.”

**Example:**

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

class Request(BaseModel):
    text: str

def classify(text: str) -> str:
    # Replace this placeholder with a loaded model's validated prediction call.
    return "example-label"

@app.post("/predict")
def predict(request: Request):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="text is required")
    return {"label": classify(request.text)}
```

The `classify` function is a placeholder for a model loaded once at startup. In a real service, authenticate callers, cap payload size, and handle model timeouts. Avoid loading weights on every request.

### Flask

**Definition:** Flask is a lightweight Python web framework that can expose model predictions through HTTP routes.

**Why/when:** Its small core is useful for simple APIs or when a team wants explicit control over extensions and application structure.

**Interview answer:** “Flask can serve a model, but I add request validation, auth, limits, monitoring, and a managed production server instead of treating the development server as deployment.”

**Example:**

```python
from flask import Flask, jsonify, request

app = Flask(__name__)

def classify(text):
    # Replace this placeholder with a loaded model's validated prediction call.
    return "example-label"

@app.post("/predict")
def predict():
    payload = request.get_json(silent=True) or {}
    text = payload.get("text")
    if not isinstance(text, str) or not text.strip():
        return jsonify(error="text is required"), 400
    return jsonify(label=classify(text))
```

**Pitfalls/trade-offs:** Framework simplicity does not handle model concurrency, authentication, or scaling automatically. Configure a production WSGI server and bounded worker resources.

### REST APIs

**Definition:** A REST-style API exposes resources or operations over HTTP using stable methods, status codes, and representations.

**Why/when:** It provides a language-independent boundary between model-serving code and clients.

**Interview answer:** “I define versioned schemas, authentication, status/error semantics, request limits, timeouts, and idempotency where writes can be retried.”

**Example:** `POST /v1/predictions` accepts validated features and returns a prediction ID, model version, and result.

**Pitfalls/trade-offs:** Never expose stack traces or credentials in responses. Synchronous model work may exceed client timeouts; use asynchronous job resources when needed.

### ONNX Runtime

**Definition:** ONNX Runtime is an inference engine for executing models represented in the ONNX format on supported hardware providers.

**Why/when:** It can provide a portable deployment path when the model exports correctly and the runtime is supported on target platforms.

**Interview answer:** “I verify operator compatibility and compare numerical outputs and end-to-end latency against the source framework on representative data.”

**Example:** Convert an image classifier to ONNX, load it once at process startup, and run CPU inference behind a validated API.

**Pitfalls/trade-offs:** Export can fail or change numerical behavior; conversion is not automatically faster. GPU execution depends on compatible runtime/provider and driver versions.

### Docker Containers

**Definition:** A Docker container runs a packaged model API and its user-space dependencies in an isolated process environment.

**Why/when:** It supports consistent builds and deployments across compatible hosts.

**Interview answer:** “I pin base images, build reproducibly, scan for vulnerabilities, run with least privilege, and externalize configuration and secrets.”

**Example:** A minimal image serves a versioned model artifact fetched from authenticated storage at startup.

**Pitfalls/trade-offs:** Containers do not include every host dependency; GPU drivers remain a host concern. Keep images patched and do not embed credentials or mutable production data.

### Real-Time Inference

**Definition:** Real-time or online inference returns a prediction during an interactive request under a defined latency objective.

**Why/when:** It suits decisions that need fresh input and immediate response, such as ranking a search result or flagging a transaction.

**Interview answer:** “I budget end-to-end latency across parsing, feature lookup, model execution, and response; I cap concurrency and define a safe timeout/fallback.”

**Example:** A fraud score is returned during checkout, while a slower investigation runs asynchronously.

**Pitfalls/trade-offs:** Tail latency can worsen under bursts or model cold starts. Do not retry unboundedly, and ensure fallback behavior does not silently imply confidence.

### Batch Inference

**Definition:** Batch inference scores a collection of records in scheduled or queued jobs rather than serving each result synchronously.

**Why/when:** It fits nightly recommendations, periodic reporting, or backfills where throughput matters more than immediate response.

**Interview answer:** “I process partitioned batches with checkpoints and idempotent outputs, monitor completion and data age, and make reruns safe.”

**Example:** A nightly job computes next-day demand forecasts and writes results with model version and generation time.

**Pitfalls/trade-offs:** Results become stale between runs, and partial completion can be mistaken for success. Track record counts, failures, retries, and freshness.

### Model Monitoring

**Definition:** Model monitoring observes technical health and predictive behavior after deployment, including delayed outcomes where available.

**Why/when:** It catches outages, input changes, broken features, and degradation that offline tests may not reveal.

**Interview answer:** “I monitor service SLOs separately from quality, inspect data and model versions before diagnosing drift, and define an owner and response for each alert.”

**Example:** Alert on rising missing-feature rates immediately; evaluate error against labeled outcomes when those labels arrive.

**Pitfalls/trade-offs:** Drift is not proof of lower quality, and stable inputs do not prove correctness. Avoid alerting on unvalidated proxy metrics alone.
