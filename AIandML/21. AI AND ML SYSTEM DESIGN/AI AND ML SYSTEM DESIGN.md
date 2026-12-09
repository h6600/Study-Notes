Notes are prepared by Harshal Dhake

```text
21. AI AND ML SYSTEM DESIGN
│   │
│   ├── 21.1 ML System Design
│   │   ├── Data Pipelines
│   │   ├── Feature Stores
│   │   ├── Training Architecture
│   │   ├── Batch Inference
│   │   ├── Online Inference
│   │   ├── Model Serving
│   │   ├── Model Monitoring
│   │   └── Model Retraining
│   │
│   ├── 21.2 GenAI System Design
│   │   ├── LLM Gateway
│   │   ├── Prompt Management
│   │   ├── Vector Database
│   │   ├── RAG Architecture
│   │   ├── Caching
│   │   ├── Rate Limiting
│   │   ├── Token Optimization
│   │   └── Observability
│   │
│   └── 21.3 Advanced Architecture
│       ├── Distributed Inference
│       ├── Model Scaling
│       ├── GPU Optimization
│       ├── Event-Driven AI
│       ├── AI Microservices
│       ├── Multi-Agent Architecture
│       └── Cost and Performance Tradeoffs
│
```

## Designing Production AI Systems

Start with the user need, quality targets, data permissions, latency, availability, and cost budget. An ML system commonly includes data ingestion and validation, feature computation, training, a model registry, model serving, and monitoring. Batch inference suits periodic large-scale predictions; online inference serves interactive requests and needs explicit latency and availability targets. Feature stores can keep training and serving features consistent, but they add infrastructure and governance requirements.

A GenAI application may include an API gateway, prompt and model configuration, retrieval, vector storage, model calls, caching, rate limits, and observability. Enforce authorization before retrieval, since filtering after generation can expose sensitive content. Record model and prompt versions to reproduce behavior. Caching can reduce cost but must account for user permissions and changing data.

Distributed inference and model scaling can improve throughput, but introduce network, queueing, and coordination costs. GPU optimization may use batching, quantization, or smaller models; measure quality and end-to-end latency before adopting optimizations. Event-driven pipelines separate ingestion from processing and can absorb workload spikes.

Use AI microservices when independent scaling or ownership justifies the operational overhead. Multi-agent architectures need clear task boundaries and validation between agents. Compare cost, quality, latency, reliability, and maintainability with a simpler baseline; deploy incrementally and preserve rollback capability.

## 21.1 Requirements and ML Architecture

### Start with requirements

Before choosing a model or database, clarify:

- Who is the user, and what decision or workflow does the prediction support?
- What is the target and what is the baseline? What are the costs of false positives, false negatives, and abstention?
- What are the data sources, permission boundaries, freshness requirements, label delay, and retention rules?
- What are the p50/p95 latency, throughput, availability, recovery, and cost targets?
- Is inference online, batch, streaming, or a combination? How will a human correct or override results?

Translate qualitative needs into measurable service-level indicators. For an interactive API, include end-to-end latency—not only model execution—and specify a fallback for unavailable dependencies. A fast but inaccurate result is not a success; a high offline score that cannot be served within the budget is not a deployable design.

### Data and feature pipelines

A robust path commonly includes source ingestion, schema validation, deduplication, quality checks, transformation, feature creation, training-set construction, and lineage. Use idempotent jobs so a retry does not duplicate records. Handle late and corrected events explicitly. Track schema versions and reject or quarantine incompatible data rather than silently coercing it.

Feature stores can centralize feature definitions and offer offline/online access, helping prevent training-serving skew. They add another system to secure, operate, and keep fresh. Adopt one when multiple teams or online/offline consistency justify it; a simple versioned transformation library may be sufficient for one model. Avoid calculating a feature differently at training and inference.

Prevent leakage by ensuring features are available at prediction time and by choosing a split that reflects deployment. For repeat users, group-aware splits may be necessary; for forecasting, split chronologically. Record a point-in-time-correct training dataset when historical features can change.

### Training, registry, and release

Separate training jobs from request-serving services. A training pipeline validates data, computes features, trains candidate models, evaluates against a fixed benchmark, records artifacts, and seeks approval. Store code/data lineage, schema, metrics, and model card or release notes with each version. Do not make a mutable `latest` artifact the only production reference.

Release patterns include canary traffic, shadow inference, blue/green deployment, and batch backfill. Shadow inference measures behavior without changing user outcomes, but must still respect data privacy and capacity budgets. A canary needs clear promotion and rollback thresholds. Roll back model, preprocessing, feature schema, and configuration as a compatible unit.

## 21.1 Serving Patterns and Monitoring

| Pattern | Strengths | Risks and controls |
|---|---|---|
| Batch scoring | High throughput, efficient compute, easy replay | Results can be stale; track batch age and partial failures |
| Online synchronous | Fresh, immediate response | Latency, availability, and dependency fan-out |
| Streaming/event-driven | Near-real-time processing and buffering | Ordering, duplicates, replay, and eventual consistency |
| Edge/local inference | Lower network dependence and local response | Hardware limits, update distribution, and artifact security |

Online inference should have bounded queues, concurrency, request sizes, and deadlines. Keep a lightweight baseline or cached response only when it is safe and semantically valid. A fallback must not silently produce a misleading decision. Use asynchronous jobs for expensive work rather than allowing request timeouts to create duplicate work.

Monitor infrastructure and model behavior separately. Infrastructure indicators include availability, latency percentiles, CPU/GPU/memory, queue depth, errors, and throttling. Model indicators include input validity, prediction distribution, confidence/calibration, delayed-label metrics, subgroup outcomes, and downstream business measures. A change in input distribution is a prompt to investigate, not proof of quality degradation. Concept drift and data pipeline bugs require different responses.

## 21.2 GenAI and RAG System Design

### Gateway and request flow

An LLM gateway can centralize authentication, model routing, quotas, policy, telemetry, retries, and provider abstraction. Avoid making it a single unbounded bottleneck; define failure behavior and capacity. The application should still own domain authorization and task-specific validation.

A common RAG flow is:

```text
Authorized request → query normalization/embedding → ACL-filtered retrieval
                   → reranking and context selection → prompt assembly
                   → model generation → output/citation validation → response
```

Ingestion runs separately: parse source, preserve source ID and ACL metadata, chunk with overlap appropriate to the content, embed, index, and propagate updates/deletions. Chunking trades context completeness against retrieval precision and token cost. Evaluate actual query/document pairs instead of choosing chunk size by convention.

A vector database or search engine stores embeddings and supports nearest-neighbor retrieval. Vector similarity is not the same as truth or authorization. Hybrid keyword/vector search can help with identifiers and exact terms; filters enforce scope. Reranking can improve relevance at extra latency and cost. Measure recall@k, precision/relevance, and end-to-end grounded answer quality.

Never fetch broad candidate passages and filter sensitive ones after they have reached the model. Apply tenant and document permissions inside retrieval. A cache must include authorization scope, model/prompt/index version, and relevant freshness semantics in its key; otherwise it may serve another user's data.

### Prompt, caching, rate limits, and token budget

Version prompt templates, system policy, model deployment, temperature/settings, tools, and index configuration. Bound context size and output tokens. Use concise retrieved passages, remove duplicates, and prioritize evidence by relevance. Summarization can reduce context but may discard critical qualifiers; verify against original sources for sensitive answers.

Cache deterministic embeddings and stable public data where appropriate. Cache generated answers only when the query's authorization, source freshness, and generation settings are represented in the key. Use tenant-aware quotas and per-user rate limits, plus global concurrency limits to protect provider capacity. A queue can smooth bursts but adds time-to-result and needs expiration/cancellation policies.

Use token-aware routing and model selection, but compare quality and total cost per successful task. Smaller models may be adequate for classification or extraction; high-impact outputs may warrant a stronger model plus verification. Provider fallbacks must have compatible privacy, capability, and data-residency properties, not just a lower price.

### Observability and evaluation

Trace request ID, retrieval/index version, prompt/model version, tool calls, latency by stage, retry count, token usage, outcome status, and safe evaluation signals. Avoid default retention of raw user prompts, source content, or generated output. Redact and sample, control access, and define retention.

Offline evaluation should separately assess retrieval and generation, including source-grounded questions, unanswerable questions, stale documents, access-boundary tests, and prompt injection. Online monitoring should include user correction/feedback and sampled review; feedback is noisy and can be biased by who chooses to respond.

## 21.3 Scale, Distributed Inference, and Architecture Choices

### Scaling models and GPUs

Scale horizontally when requests can be served independently and model weights fit the available memory; coordinate batching and replicas against latency targets. Dynamic batching improves accelerator utilization but increases waiting time for early requests. Quantization can reduce memory and cost, but may degrade quality or numerical stability; validate on task-specific tests. Distillation or smaller models reduce serving cost but require retraining and acceptance tests.

GPU design must account for model weights, activations, KV cache for generation, batch size, sequence length, and concurrent requests. GPU utilization alone is not a user-facing SLO. Benchmark cold start, warm latency, throughput at target concurrency, memory pressure, and tail latency. Hardware availability, drivers, and region capacity can constrain deployment; reserve or fallback capacity for critical workloads.

Distributed inference can split work across replicas or devices, but network transfer, synchronization, and queueing can outweigh compute gains. Keep model/data placement aligned with latency and residency requirements. Use autoscaling signals such as queue depth and tokens-per-second as well as CPU/GPU usage, with sensible minimum and maximum replica counts.

### Event-driven AI and microservices

An event-driven pipeline is useful when ingestion, OCR, embedding, inference, and review have different runtimes or scaling needs. Use durable queues, idempotency keys, dead-letter handling, schema versioning, and observable job states. A queue smooths spikes but does not create unlimited capacity; measure backlog age and define backpressure.

Split AI microservices around clear ownership or scaling boundaries, not because every model deserves a service. Each service adds deployment, networking, data contracts, monitoring, and failure modes. Keep tightly coupled steps together when latency and operational simplicity matter. Use explicit timeouts and circuit breakers at service boundaries and avoid cascading retries.

### Multi-agent architecture and tradeoffs

Model agents as bounded workflow components with explicit inputs/outputs, permissions, deadlines, and budgets. A coordinator can validate each stage and expose approval states. Multi-agent systems can improve parallel research or independent critique, but they add model calls, latency, coordination failures, and correlated errors. Compare to a single-agent and deterministic baseline on the same task set.

Evaluate architecture using a scorecard across quality, latency, availability, cost, privacy, maintainability, and operational skill requirements. Start with the simplest viable topology, instrument it, and add components only to resolve measured bottlenecks or risks. For every dependency, define what happens when it is slow, unavailable, throttled, stale, or returns malformed data.

## Example Design Exercise: Internal Knowledge Assistant

Assume employees ask questions over internal policies. First require authenticated identity and document-level permissions. Ingest approved sources to object storage, track source version and ACL, chunk and index them, then propagate source updates and deletions. The API applies identity filters in Azure AI Search, retrieves a small set of passages, asks a model to answer only from that context, and returns citations. If no relevant evidence is found, the system says it cannot answer and routes the user to the source owner.

Measure retrieval recall on a curated question set, citation correctness, grounded answer quality, cross-tenant leakage, p95 end-to-end latency, availability, and cost per resolved question. Cache only with identity and index version in scope. Log model/index versions and redacted metrics. Add source review and correction workflows; a polished answer without reliable retrieval is not sufficient.

### Interview-ready summary

**Simplest definition:** AI system design connects data, training or retrieval, inference, application workflows, and operations to meet measurable user and service requirements.

**How to explain it:** “I begin with the decision, data permissions, error costs, scale, latency, availability, and budget. I draw the data and serving paths, identify leakage and failure modes, and choose a simple baseline. Then I add feature stores, retrieval, accelerators, or service boundaries only when requirements justify them, with monitoring, staged release, and rollback.”

**Analogy:** Designing an AI system is like planning a delivery network: the model is only one sorting station; input quality, routing, authorization, peak capacity, failed deliveries, and customer feedback all affect whether the package arrives correctly.

## 21.4 Leaf-by-Leaf Study Notes

### Data Pipelines

**Definition:** A data pipeline ingests, validates, transforms, and delivers data for training, retrieval, or inference.

**Why/when:** It is needed whenever source data arrive from multiple systems or require repeatable cleaning and lineage.

**Interview answer:** “I make stages idempotent, validate schemas and quality early, record lineage, and isolate malformed records instead of silently coercing them.”

**Example:** Raw events land immutably, a validated job deduplicates them, then a point-in-time feature set is written for training.

**Pitfalls/trade-offs:** Late events, schema drift, duplicate delivery, and backfills can invalidate metrics. Track freshness and deletion propagation, not just job success.

### Feature Stores

**Definition:** A feature store manages reusable feature definitions and can provide offline training values and online serving values.

**Why/when:** It helps when many models or teams need consistent, governed features across training and live inference.

**Interview answer:** “I adopt a feature store when shared definitions and point-in-time consistency justify the added operational system; otherwise a versioned transformation package may be simpler.”

**Example:** A user's 30-day purchase count is computed from historical events for training and served from a low-latency online store.

**Pitfalls/trade-offs:** Feature freshness, point-in-time joins, access control, and backfills matter. A feature store does not automatically prevent leakage or training-serving skew.

### Training Architecture

**Definition:** Training architecture covers data access, compute, preprocessing, experiment tracking, evaluation, artifact registration, and release approval.

**Why/when:** It should be designed separately from online serving when resource needs and security boundaries differ.

**Interview answer:** “I use isolated, reproducible jobs with explicit data snapshots and environments; candidates pass acceptance gates before becoming deployable artifacts.”

**Example:** A scheduled pipeline trains on a dated snapshot in a restricted workspace and publishes a candidate to a registry.

**Pitfalls/trade-offs:** Training compute can be expensive and may expose sensitive data. Limit job identity and do not let an unreviewed candidate self-promote.

### Batch Inference

**Definition:** Batch inference scores many records in a job and writes results for downstream consumers.

**Why/when:** Use it when throughput and cost per record matter more than an immediate response.

**Interview answer:** “I partition the input, checkpoint progress, make writes idempotent, and monitor batch freshness and completeness.”

**Example:** A nightly process scores the next day's product recommendations.

**Pitfalls/trade-offs:** Results become stale until the next run. Track partial failures and records processed; a successful job exit can still hide missing rows.

### Online Inference

**Definition:** Online inference serves predictions synchronously in response to individual requests.

**Why/when:** It suits interactive decisions needing current input and a low-latency response.

**Interview answer:** “I define end-to-end latency and availability targets, bound concurrency and input size, and design timeouts and safe fallback behavior.”

**Example:** A search service ranks results during a user query.

**Pitfalls/trade-offs:** Dependency fan-out, cold starts, and tail latency can dominate model time. A fallback must not silently return a misleading decision.

### Model Serving

**Definition:** Model serving is the runtime and interface that loads a model, validates requests, executes inference, and returns results.

**Why/when:** It is the boundary between a trained artifact and production callers.

**Interview answer:** “I pin the model and preprocessing contract, authenticate callers, validate inputs, scale to observed load, and expose health and quality telemetry.”

**Example:** A versioned HTTP endpoint serves a classifier with response metadata containing model version and request ID.

**Pitfalls/trade-offs:** Model loading per request is costly; globally sharing a non-thread-safe predictor is unsafe. Health endpoints should not reveal secrets or run expensive inference.

### Model Monitoring

**Definition:** Model monitoring observes service operation, input changes, prediction behavior, and eventually measured outcomes.

**Why/when:** It detects failures that a pre-release benchmark cannot, including broken features or changing populations.

**Interview answer:** “I separate infrastructure SLOs from model-quality measures and investigate data and release changes before concluding that drift caused an issue.”

**Example:** Alert on missing features immediately; use later verified labels to track precision and recall.

**Pitfalls/trade-offs:** Input drift is not proof of model degradation. Delayed or biased feedback can mislead; document label latency and use human review.

### Model Retraining

**Definition:** Model retraining fits a new candidate using updated or corrected data, then evaluates whether it should replace the deployed version.

**Why/when:** It is useful when a measured performance change or planned cadence supports a new candidate.

**Interview answer:** “I separate triggering a training job from approving production promotion; the candidate must beat a baseline under a fixed evaluation protocol.”

**Example:** A monthly candidate is compared with the current model on the same recent, time-based holdout.

**Pitfalls/trade-offs:** Frequent retraining can overfit noise, amplify biased feedback, or break behavior. Keep the prior artifact and a rollback plan.

### LLM Gateway

**Definition:** An LLM gateway centralizes routing, authentication, quotas, policy, telemetry, and provider-specific calls for model applications.

**Why/when:** It can give multiple applications a consistent interface and usage controls.

**Interview answer:** “I place shared controls in a gateway but keep domain authorization in the application and avoid making the gateway an unbounded single point of failure.”

**Example:** Route low-risk classification to a small model and complex support requests to a stronger approved deployment.

**Pitfalls/trade-offs:** The gateway adds latency, operational coupling, and another sensitive logging point. Define capacity, failover, and provider data policies.

### Prompt Management

**Definition:** Prompt management versions templates, instructions, model settings, output schema, and rollout history as application configuration.

**Why/when:** It enables review and reproducibility as prompts change.

**Interview answer:** “I test each prompt revision on a fixed dataset and record its model, tools, retrieval version, and acceptance results.”

**Example:** A prompt for document extraction includes a versioned JSON schema and a rule to return null for absent fields.

**Pitfalls/trade-offs:** Prompt-only controls cannot enforce permissions. Avoid secrets in templates and test prompt injection and format regressions.

### Vector Database

**Definition:** A vector database or vector index stores embeddings and supports nearest-neighbor search over them.

**Why/when:** It helps retrieve semantically related content from a corpus.

**Interview answer:** “I select an index based on scale, filtering, update semantics, latency, and governance; similarity is a retrieval signal, not truth or authorization.”

**Example:** Search policy chunks by embedding and apply tenant/ACL filters before returning candidates.

**Pitfalls/trade-offs:** Embedding versions may be incompatible, and vector indexes are derived data that must support source deletion. Evaluate recall, relevance, and filter correctness.

### RAG Architecture

**Definition:** Retrieval-augmented generation retrieves external evidence and supplies it to a model for a context-grounded response.

**Why/when:** It fits changing, source-citable knowledge that should not be encoded only in model weights.

**Interview answer:** “I authorize at retrieval, preserve source IDs, measure retrieval separately from generation, and abstain if evidence is missing.”

**Example:** Ingest approved documents, chunk and index them, retrieve with user ACLs, rerank, generate a cited answer, and validate source references.

**Pitfalls/trade-offs:** Chunk size, query formulation, and stale indexing affect quality. RAG can still hallucinate or miss an answer; citations need verification.

### Caching

**Definition:** Caching reuses prior computations or responses to reduce latency and cost.

**Why/when:** It helps for repeated embeddings, stable public content, or deterministic results with clear freshness.

**Interview answer:** “I define a cache key from tenant/authorization scope, prompt and model versions, relevant data version, and request settings.”

**Example:** Cache document embeddings by content hash and embedding-model version.

**Pitfalls/trade-offs:** A shared answer cache can leak one user's data to another. Invalidate on source permission changes and measure stale-result risk.

### Rate Limiting

**Definition:** Rate limiting constrains request frequency or concurrent work per user, tenant, model, or service.

**Why/when:** It protects availability and budgets against bursts, misuse, and provider quotas.

**Interview answer:** “I apply both per-caller quotas and global concurrency controls, return clear retry guidance, and use backpressure rather than accepting unlimited queues.”

**Example:** Limit generation requests per user per minute and bound global in-flight calls.

**Pitfalls/trade-offs:** Static limits can unfairly penalize valid peaks; tune by workload and plan for distributed counters. A queue shifts latency; it does not add capacity.

### Token Optimization

**Definition:** Token optimization reduces prompt and response length while preserving sufficient context and answer quality.

**Why/when:** Token count affects cost, rate limits, context capacity, and often latency.

**Interview answer:** “I remove duplicate context, retrieve only relevant passages, cap output length, and test smaller-model routing against quality and safety.”

**Example:** Use a reranker to send the best few authorized chunks instead of a whole document collection.

**Pitfalls/trade-offs:** Over-truncation can remove qualifiers or evidence. Measure task success and groundedness, not tokens saved alone.

### Observability (GenAI)

**Definition:** GenAI observability correlates application traces, retrieval, prompts/models, tools, safety results, tokens, latency, and outcomes.

**Why/when:** It is needed to diagnose multi-stage failures and explain cost or quality regressions.

**Interview answer:** “I log versioned, redacted metadata and stage timings; raw content is sampled only under strict access and retention controls.”

**Example:** Trace a request through ACL-filtered search, reranking, model generation, and citation checks.

**Pitfalls/trade-offs:** More telemetry creates cost and privacy risk. Define retention and owners before capturing prompts or output bodies.

### Distributed Inference

**Definition:** Distributed inference serves a model across multiple devices, processes, or hosts to handle capacity or model-size requirements.

**Why/when:** It is useful when one device cannot meet throughput, memory, or availability targets.

**Interview answer:** “I benchmark end-to-end throughput and tail latency, including communication and synchronization, before distributing computation.”

**Example:** Replicate an independent model across several workers behind a load balancer for throughput.

**Pitfalls/trade-offs:** Network transfer and coordination can erase compute gains. Replicas need consistent model versions and health-aware routing.

### Model Scaling

**Definition:** Model scaling adjusts replicas, compute resources, batching, or model size to meet load and latency objectives.

**Why/when:** It matters when request volume varies or workload growth exceeds one serving instance.

**Interview answer:** “I scale from measured bottlenecks and SLOs, use bounded autoscaling, and consider a smaller model or batch execution before adding replicas.”

**Example:** Autoscale workers using queue age and throughput rather than CPU alone.

**Pitfalls/trade-offs:** Scale-out may hit provider quotas or create larger bills. Cold starts and model-download time should be part of capacity planning.

### GPU Optimization

**Definition:** GPU optimization improves model throughput, latency, or memory use on accelerator hardware.

**Why/when:** Use it when profiling shows inference compute is a material bottleneck and compatible hardware is available.

**Interview answer:** “I benchmark target sequence lengths and concurrency, then evaluate batching, quantization, or smaller models for both quality and end-to-end latency.”

**Example:** Dynamic batching increases throughput for text generation but is capped to protect p95 response latency.

**Pitfalls/trade-offs:** GPU utilization alone is not success. Quantization can alter quality, and drivers, memory, and regional capacity constrain deployment.

### Event-Driven AI

**Definition:** Event-driven AI starts processing in response to messages or data changes rather than an interactive call.

**Why/when:** It fits ingestion, document extraction, periodic scoring, and workloads that need queue-based decoupling.

**Interview answer:** “I use durable queues, idempotency, dead-letter recovery, schema versions, and backlog-age alerts.”

**Example:** A document-upload event queues OCR, extraction, validation, and human review as separately observable stages.

**Pitfalls/trade-offs:** Events may be duplicated, delayed, or out of order. A queue buffers spikes but can hide overload if backlog age is not monitored.

### AI Microservices

**Definition:** AI microservices separate capabilities such as retrieval, model inference, or ingestion behind independently owned network APIs.

**Why/when:** Split services when they need independent scaling, ownership, security boundaries, or release cadence.

**Interview answer:** “I avoid a service per model by default; each boundary must justify its operational cost and have explicit contracts and failure behavior.”

**Example:** A document ingestion service writes versioned chunks; a separate query service retrieves and generates answers.

**Pitfalls/trade-offs:** Network failures, schema evolution, observability, and deployment overhead increase. Avoid synchronous chains with unbounded retries.

### Multi-Agent Architecture

**Definition:** Multi-agent architecture coordinates multiple model-driven roles or workflows, each with a scoped context and capability set.

**Why/when:** It may help when subtasks are separable or require independent review.

**Interview answer:** “I compare agents with a single-model and deterministic baseline, constrain each role, and validate handoffs and the final outcome.”

**Example:** Research agents gather separate authorized sources while a deterministic coordinator checks citations and coverage.

**Pitfalls/trade-offs:** Parallelism raises cost and error correlation; extra agents are not extra independent truth. Bound delegation depth and shared data.

### Cost and Performance Tradeoffs

**Definition:** Cost/performance trade-offs compare quality, latency, throughput, reliability, engineering effort, and operating expense.

**Why/when:** They guide model, hosting, caching, batching, and architecture choices.

**Interview answer:** “I optimize cost per successful task against explicit quality and latency thresholds, and I keep safety and privacy as constraints rather than optional score bonuses.”

**Example:** Compare a small model with retrieval and a larger model without retrieval on the same answer set, measuring accuracy, p95 latency, and total cost.

**Pitfalls/trade-offs:** Token price or benchmark throughput alone is incomplete. Include human-review effort, retries, cold starts, data egress, and failure recovery.
