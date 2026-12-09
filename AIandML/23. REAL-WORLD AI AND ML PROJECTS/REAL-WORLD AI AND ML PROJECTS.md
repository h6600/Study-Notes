Notes are prepared by Harshal Dhake

```text
23. REAL-WORLD AI AND ML PROJECTS
    │
    ├── Beginner
    │   ├── House Price Prediction
    │   ├── Iris Classification
    │   ├── Student Performance Prediction
    │   ├── Spam Detection
    │   └── Customer Segmentation
    │
    ├── Intermediate
    │   ├── Customer Churn Prediction
    │   ├── Sales Forecasting
    │   ├── Fraud Detection
    │   ├── Recommendation System
    │   ├── Sentiment Analysis
    │   └── Image Classification
    │
    └── Advanced
        ├── RAG-Based Enterprise Chatbot
        ├── AI Document Processing
        ├── Intelligent Invoice Processing
        ├── AI-Powered Supplier Portal
        ├── Multi-Agent Automation
        ├── Predictive Maintenance
        ├── ML Deployment on Azure
        └── Angular + .NET + Azure AI Application


Recommended AI + ML Path for Your .NET Background

For a Full-Stack .NET Developer moving toward AI Engineering, prioritize:

Python + Data Science: NumPy, Pandas, Scikit-learn.
Machine Learning: Regression, classification, clustering, evaluation.
Deep Learning: Neural networks, PyTorch, Transformers.
Generative AI: LLMs, embeddings, prompt engineering.
RAG: Vector databases, Azure AI Search, retrieval evaluation.
AI Agents: Tool calling, Semantic Kernel, agent workflows.
Azure AI: Azure Machine Learning, Azure OpenAI, Document Intelligence.
.NET AI Integration: ASP.NET Core, ML.NET, ONNX Runtime.
MLOps: Model deployment, monitoring, versioning, CI/CD.
AI System Design: Security, scalability, performance, and cost.

Best capstone project: Build an AI-Powered Supplier Invoice Management Portal using Angular or React, ASP.NET Core, Azure AI Document Intelligence, Azure AI Search, SQL/Cosmos DB, and Azure AI services.
```

## Project Paths and Deliverables

Choose a project with an observable outcome and data you are permitted to use. Write a short problem statement, define a baseline, identify the target and evaluation metric, and document assumptions before training. Split data to reflect real use; time-based problems need chronological evaluation.

**Beginner projects:** House-price prediction is a regression task; compare against a median-price baseline and inspect errors by price range. Iris classification practices a small multiclass workflow. Student-performance prediction needs careful handling of sensitive attributes and should not be used to make consequential judgments without safeguards. Spam detection introduces class imbalance and threshold selection. Customer segmentation is unsupervised, so validate whether clusters are useful instead of claiming they are ground-truth groups.

**Intermediate projects:** Churn and fraud prediction require leakage-aware splits and attention to rare positives. Sales forecasting should compare with seasonal baselines. Recommendation systems need ranking metrics and exposure checks. Sentiment analysis needs representative language and domain-specific review. Image classification requires duplicate-safe splits and per-class evaluation.

**Advanced projects:** A RAG chatbot should retrieve authorized sources and show citations. Document or invoice processing should validate extracted fields against source pages and route uncertain cases for review. Predictive maintenance needs time-aware labels and measures of missed failures. Multi-agent automation should begin with a bounded workflow and approval gates. A cloud deployment should include model versioning, monitoring, access controls, cost limits, and rollback.

For every project, publish a reproducible README, data limitations, evaluation results, example inputs and outputs, and known risks. Never include private data or credentials in a public repository.

## A Repeatable Project Method

Treat a project as a small product, not just a notebook that trains a model. Start with a one-paragraph problem statement: user, decision, prediction time, available inputs, and consequence of an error. Check that the data is licensed and permitted for the proposed use. Define a simple baseline and success metric before modeling. Split by time, person, organization, or other grouping when that matches how the model will be used. Keep a final holdout set untouched during experimentation.

Then build in stages:

1. Inspect schema, missingness, duplicates, label quality, class balance, and potential leakage.
2. Create a baseline (constant predictor, simple rule, seasonal-naive forecast, or keyword search).
3. Train a modest model and evaluate with task-appropriate metrics and error slices.
4. Review data rights, privacy, fairness, and misuse risks; document limitations.
5. Package preprocessing and prediction behind a stable interface; add tests and input validation.
6. Deploy only if useful; add authentication, monitoring, cost controls, and rollback.
7. Publish reproducible instructions, a model/data card, example outputs, and known limitations.

Use synthetic or properly licensed sample data in public repositories. Never commit credentials, private records, or a dataset merely because it was downloadable. Results from a small demonstration are not evidence of production readiness.

## Beginner Projects

### House price prediction (regression)

**Question:** Estimate a property's sale price from information available at listing time. Start with median or neighborhood-level baselines and compare MAE/RMSE. Split by time or geography when the intended task predicts future listings; random row splitting can make nearby or repeated properties leak across sets. Inspect errors across price bands, property types, and areas. Avoid presenting a point estimate as an appraisal or financial guarantee.

### Iris and student-performance classification

Iris is a compact multiclass exercise for data loading, train/test splits, confusion matrices, and model comparison. Its small, clean dataset does not represent the messiness of production data. Student-performance prediction can be an educational exercise, but grades or engagement data may be sensitive and reflect structural inequities. Do not use a classroom demo to label students, deny opportunities, or make consequential decisions. Report uncertainty, data limitations, and why the output should not be used for high-impact judgment.

### Spam detection

Build a text baseline (for example, TF-IDF with a linear classifier) before trying a neural model. Evaluate precision and recall at a threshold aligned with the cost of hiding legitimate messages versus allowing spam. Avoid train/test duplicates and evaluate on newer messages if deployment is future-facing. Protect message content and test adversarial spelling or obfuscation. Include a way to recover messages incorrectly marked as spam.

### Customer segmentation

Scale and inspect features before clustering; one large-range feature can dominate distance. Try a simple baseline and compare cluster stability across samples and parameters. Use visualizations and domain review to determine whether clusters support an action. Cluster IDs have no inherent order or meaning and should not be described as objectively discovered customer “types.” Check that segmentation does not encode sensitive traits or lead to unfair exclusion.

## Intermediate Projects

### Churn prediction

Define the prediction horizon and what counts as churn. Construct features only from information available before the prediction date, and split chronologically or by customer to avoid leakage. Report PR-AUC, recall at the intervention capacity, calibration, and lift over a baseline. Evaluate whether interventions help; accurately predicting churn does not prove that a discount will retain a customer.

### Sales forecasting

Begin with a seasonal-naive baseline. Use rolling-origin or chronological validation, preserving calendar effects and known future inputs. Report MAE or another business-relevant measure by horizon and product segment. Distinguish forecast error from inventory or revenue impact. Avoid random shuffling, which allows future observations to inform past forecasts.

### Fraud detection

Fraud labels are often delayed and extremely imbalanced. Use time-aware splits, precision-recall metrics, cost-sensitive thresholds, and review-capacity constraints. Track false positives and false negatives by relevant segment. Build a human investigation path and monitor adversarial adaptation. Do not automatically block or accuse a person based only on a demo score.

### Recommendations, sentiment, and vision

Recommendation projects should distinguish candidate retrieval from ranking and use ranking metrics (such as NDCG or Recall@k) plus exposure/diversity checks. Offline interaction logs encode prior exposure bias; evaluate online changes cautiously. Sentiment models need domain-specific and multilingual examples, error analysis, and careful handling of sarcasm or quoted text. Image classification needs duplicate-safe, subject-aware splits, class-level metrics, and testing under changes in lighting, camera, or background. For all three, explain where the model is unreliable.

## Advanced Projects

### Enterprise RAG assistant

Use a permissioned document corpus, preserve source and ACL metadata during chunking, and retrieve with the caller's authorization filter. Return source citations that can be checked against retrieved passages. Create tests for stale documents, missing evidence, conflicting sources, prompt injection, and cross-tenant access. Measure retrieval recall separately from answer groundedness and user task completion. A safe “no supported answer found” is often better than a plausible fabrication.

### Document and invoice processing

An extraction pipeline can ingest files, classify document type, OCR/extract fields, validate totals and identifiers, and route low-confidence or inconsistent cases to a human. Keep page/region provenance so reviewers can compare extracted values with the source. Confidence scores need calibration; thresholds should be based on measured error costs. Never equate successful extraction with payment approval.

### Supplier portal and multi-agent automation

An AI-powered supplier portal might accept invoices, extract structured fields, match purchase orders, explain missing information, and expose status through an authenticated web application. Begin with deterministic validation and a review queue; only automate low-risk actions after measured quality and approval. If agents help with document triage or research, constrain their tools and data access, make every state transition auditable, and require human approval before changes to payments or supplier records.

### Predictive maintenance and Azure deployment

Predictive maintenance needs sensor and maintenance history aligned to a defined prediction horizon. Prevent leakage from post-failure data, use temporal validation, and compare missed failures and unnecessary inspections in operational terms. Account for machine-level differences and sensor outages.

An Azure deployment should identify the data and model owners, use managed identity and least privilege, protect secrets in Key Vault, version artifacts, monitor latency and quality, and set budgets/quotas. Choose managed endpoints, a web API, Functions, Container Apps, or AKS based on runtime and operational requirements—not familiarity alone. Demonstrate staging, health checks, gradual rollout, and rollback.

## Capstone: Supplier Invoice Management Portal

For a full-stack .NET developer, a useful capstone is a portal with an Angular or React client, ASP.NET Core API, SQL/Cosmos DB for workflow records, document storage, Document Intelligence for extraction, Azure AI Search for permitted supporting policies, and a hosted language model only for bounded assistance such as explaining validation issues.

Keep the workflow state authoritative in the backend. The browser uploads through an authenticated, size-limited path; the API records a document ID and queues extraction. The worker stores extracted fields with source page references, applies deterministic validation, then routes uncertain or high-impact cases to a reviewer. Search and model access must respect supplier/user permissions. Payment approval remains a separate controlled business process.

Demonstrate:

- Threat model and data-flow diagram, including retention and deletion.
- Unit/integration tests for parsing, validation, authorization, retries, and duplicate submissions.
- Evaluation set with representative document layouts and field-level precision/recall.
- Human review and correction workflow with audit history.
- Monitoring for processing failures, queue age, extraction quality, latency, and cost.
- Deployment instructions, environment configuration, secret handling, and rollback procedure.

The best capstone is not the one with the most AI services. It is the one that solves a clear problem, shows measurable quality, protects the data, handles uncertainty safely, and can be reproduced by another developer.

### Interview-ready summary

**Simplest definition:** A real-world AI project applies a measured model or AI capability to a defined workflow, with data, evaluation, deployment, and risk controls.

**How to explain it:** “I define the user and decision, check data rights, build a baseline, and select a split and metric that reflect deployment. I then analyze errors and risks, package the workflow behind a tested interface, and add monitoring and rollback if it is deployed. I report limitations and avoid claiming production impact from a small offline demo.”

**Analogy:** A project portfolio is closer to a tested recipe than a food photograph: it should say what ingredients were permitted, how the result was measured, what can go wrong, and how another person can reproduce it.

## Project-by-Project Study Notes

The projects below are individual learning exercises, not pre-approved production use cases. Use lawful data, define a baseline, and state what the model must never decide on its own.

## Beginner Projects

### House Price Prediction

**Goal/definition:** Estimate a property's numeric sale price from permitted features known at the intended prediction time; this is a regression problem.

**Why/when:** It is a useful first project for numeric preprocessing, baselines, error analysis, and feature leakage.

**Approach and example:** Start with median price and a simple linear/tree model. Evaluate MAE in currency units, inspect residuals by region and price band, and split chronologically or geographically if the product predicts future listings.

**Interview-ready explanation:** “I compare against a simple baseline, use a deployment-representative split, and report where estimates are least reliable rather than presenting a single score.”

**Pitfalls/trade-offs:** Listing price, post-sale fields, or location identifiers can leak the target. A demo estimate is not a professional appraisal or lending decision.

### Iris Classification

**Goal/definition:** Predict one of three Iris species from a small set of flower measurements; this is a multiclass classification exercise.

**Why/when:** It is a compact example for a full train/validation/evaluation loop and visualization.

**Approach and example:** Compare a majority-class baseline with logistic regression or a tree; report a confusion matrix and per-class recall.

**Interview-ready explanation:** “I use Iris to demonstrate mechanics and diagnostics, not to claim that a model trained on a tiny clean dataset is production-ready.”

**Pitfalls/trade-offs:** The dataset is small and unusually tidy. A random split can produce unstable estimates; report that limitation.

### Student Performance Prediction

**Goal/definition:** Estimate an educational outcome from student-related data; technically it may be regression or classification depending on the target.

**Why/when:** It can demonstrate missing values, correlated features, and responsible data use.

**Approach and example:** Use de-identified or synthetic data, define a supportive use such as identifying where extra tutoring may help, and evaluate calibration and errors across relevant groups.

**Interview-ready explanation:** “I would not use a score to label a student's potential or deny opportunity; any use must be validated with educators and affected students and preserve human judgment.”

**Pitfalls/trade-offs:** Historical grades can encode unequal resources and interventions. Sensitive data and feedback loops make this a high-risk example, not a harmless demo.

### Spam Detection

**Goal/definition:** Classify messages as spam or legitimate using message content or metadata.

**Why/when:** It teaches text vectorization, class imbalance, threshold tuning, and feedback from user corrections.

**Approach and example:** Establish a TF-IDF plus linear model baseline; measure precision and recall at a threshold that reflects the cost of hiding valid messages.

**Interview-ready explanation:** “I report the threshold and error trade-off, support unmarking false positives, and test newer examples and obfuscated text.”

**Pitfalls/trade-offs:** Message contents are private, text distribution shifts, and spammers adapt. Random duplicate messages across train/test inflate performance.

### Customer Segmentation

**Goal/definition:** Group customers by similarity without known labels; this is an unsupervised clustering task.

**Why/when:** It can support exploratory analysis when the business has a clear action to test for each group.

**Approach and example:** Normalize features, compare clustering stability, inspect representative records, and ask domain experts whether resulting groups suggest useful product changes.

**Interview-ready explanation:** “Clusters are hypotheses, not natural or permanent customer identities. I evaluate stability and usefulness, then check how actions affect each group.”

**Pitfalls/trade-offs:** Sensitive proxies, arbitrary cluster labels, and unstable parameters can create harmful segments. A silhouette score does not establish business value.

## Intermediate Projects

### Customer Churn Prediction

**Goal/definition:** Estimate whether an account will stop using a service during a defined future horizon.

**Why/when:** It supports prioritizing retention outreach when intervention capacity is limited.

**Approach and example:** Define churn and the prediction date, use only features available then, split by time/customer, and report PR-AUC, calibration, recall at capacity, and baseline lift.

**Interview-ready explanation:** “A churn score predicts risk, not whether an offer will work. I run an intervention experiment to measure incremental retention.”

**Pitfalls/trade-offs:** Post-churn activity leaks the label. Outreach can create feedback loops and unfairly burden groups; monitor outcomes of the intervention.

### Sales Forecasting

**Goal/definition:** Predict future sales quantities or values over specified time horizons.

**Why/when:** Forecasts inform inventory, staffing, and budgets where decisions depend on future demand.

**Approach and example:** Begin with seasonal-naive forecasts; use rolling-origin validation, compare MAE or weighted business loss by horizon, and show uncertainty intervals when appropriate.

**Interview-ready explanation:** “I preserve time order, forecast each planning horizon separately, and connect error to inventory or service-level costs.”

**Pitfalls/trade-offs:** Random splits leak the future. Promotions, stock-outs, holidays, and changing product mixes can break patterns; distinguish known future covariates from unknowable ones.

### Fraud Detection

**Goal/definition:** Rank or classify transactions for possible fraud using signals available at transaction time.

**Why/when:** It helps prioritize investigation or step-up checks under limited review capacity.

**Approach and example:** Use a time-aware split, PR-AUC, calibration, recall at fixed review volume, and cost-weighted analysis. Keep a human investigator in the loop for adverse actions.

**Interview-ready explanation:** “I account for delayed and imbalanced labels, tune the threshold to operational capacity, and avoid automatic accusation from one model score.”

**Pitfalls/trade-offs:** Adversaries adapt; historical labels can reflect prior enforcement bias. Monitor false positives, new attack patterns, and appeal outcomes.

### Recommendation System

**Goal/definition:** Rank items for a user based on preferences, context, and candidate availability.

**Why/when:** It helps users discover relevant content or products from a large catalog.

**Approach and example:** Separate candidate retrieval from ranking, evaluate Recall@k or NDCG, compare with popularity, and run carefully designed online experiments.

**Interview-ready explanation:** “Offline interactions are shaped by prior exposure, so I measure ranking quality and exposure/diversity and validate impact in a controlled rollout.”

**Pitfalls/trade-offs:** Popularity bias can narrow discovery; cold-start users/items need fallbacks. Optimize user value, not clicks alone.

### Sentiment Analysis

**Goal/definition:** Classify or score expressed sentiment in text, usually by polarity or emotion categories.

**Why/when:** It can summarize large feedback volumes when human review alone is too slow.

**Approach and example:** Create domain-specific labeled examples, test sarcasm and negation, inspect confusion by language and product area, and use aggregate insights rather than judging individuals.

**Interview-ready explanation:** “Sentiment is an imperfect signal, not a direct measurement of customer intent; I validate it against human annotations and use it to guide review.”

**Pitfalls/trade-offs:** Quoting a complaint, irony, dialect, and mixed sentiment cause errors. Keep source context and protect personal information.

### Image Classification

**Goal/definition:** Assign one or more labels to an image.

**Why/when:** It suits bounded visual categorization such as product catalog organization or quality-control triage.

**Approach and example:** Use subject-aware duplicate-safe splits, per-class precision/recall, and tests for lighting, camera, background, and uncommon conditions.

**Interview-ready explanation:** “I test whether the model relies on the intended object rather than a correlated background and provide a review path for uncertain cases.”

**Pitfalls/trade-offs:** Dataset shortcuts and demographic imbalance can create uneven performance. A confident output can still fail out of distribution.

## Advanced Projects

### RAG-Based Enterprise Chatbot

**Goal/definition:** Answer employee questions using retrieved, access-controlled enterprise documents and a generative model.

**Why/when:** It supports source-based answers over content that changes and cannot simply be placed in model weights.

**Approach and example:** Preserve ACLs through ingestion and chunking, retrieve with caller permissions, return source references, and abstain when evidence is weak.

**Interview-ready explanation:** “I measure retrieval recall, citation correctness, grounded answer quality, cross-tenant isolation, latency, and cost—not fluency alone.”

**Pitfalls/trade-offs:** Index staleness and indirect prompt injection matter. Never rely on generated text to enforce permissions.

### AI Document Processing

**Goal/definition:** Automate extraction, classification, or routing of information from documents using OCR, models, and deterministic validation.

**Why/when:** It can reduce repetitive data entry when documents share enough structure and uncertain cases can be reviewed.

**Approach and example:** Store a source ID, run OCR/extraction, validate schema and field relationships, retain page-level provenance, and route low-confidence results to a reviewer.

**Interview-ready explanation:** “I measure field-level quality and human correction effort, and I keep extracted data traceable to the original page.”

**Pitfalls/trade-offs:** Poor scans, tables, languages, and new layouts cause errors. Automated extraction is not automatically authorization to act on a document.

### Intelligent Invoice Processing

**Goal/definition:** Extract invoice fields and reconcile them with vendor, purchase-order, and accounting rules.

**Why/when:** It is a focused document workflow that can reduce manual entry while preserving finance controls.

**Approach and example:** Extract totals, compare line items and tax arithmetic, match an approved purchase order, then route discrepancies to accounts payable.

**Interview-ready explanation:** “I separate extraction confidence from business validation and payment authorization; no model output directly releases funds.”

**Pitfalls/trade-offs:** Confidence scores may be uncalibrated. Duplicate invoices, vendor spoofing, and changed bank details require deterministic checks and independent approval.

### AI-Powered Supplier Portal

**Goal/definition:** A supplier portal lets vendors submit documents and view workflow status, with AI assisting bounded steps such as extraction or explanation.

**Why/when:** It can reduce back-and-forth when suppliers need clear validation feedback and status transparency.

**Approach and example:** Authenticate supplier users, enforce tenant data boundaries, upload through a size-limited flow, queue extraction, and show review status.

**Interview-ready explanation:** “The backend owns workflow state and permissions; AI may explain a validation issue but cannot modify supplier or payment records without controlled approval.”

**Pitfalls/trade-offs:** Multi-tenant leakage, malware uploads, and generated explanations that promise unsupported outcomes are key risks.

### Multi-Agent Automation

**Goal/definition:** Multi-agent automation delegates bounded subtasks to multiple model-driven agents and coordinates their results.

**Why/when:** Use it when tasks can be separated or independent checks deliver measurable benefit.

**Approach and example:** A research agent gathers evidence; a reviewer checks coverage; deterministic policy code validates the proposed action before human approval.

**Interview-ready explanation:** “I compare this with one agent and a fixed workflow, set budgets and permissions per role, and measure quality gain against extra cost and latency.”

**Pitfalls/trade-offs:** Agents can repeat errors and amplify false claims. Limit delegation depth, context sharing, and write permissions.

### Predictive Maintenance

**Goal/definition:** Predict equipment failure risk or remaining useful life from sensor and maintenance history.

**Why/when:** It can help schedule inspections before failure while avoiding unnecessary downtime and maintenance.

**Approach and example:** Define the warning horizon, align sensor windows to maintenance records, use chronological/machine-aware splits, and measure missed failures versus unnecessary inspections.

**Interview-ready explanation:** “I evaluate at the operational decision horizon and compare intervention cost, false alarms, and failures avoided—not only classification accuracy.”

**Pitfalls/trade-offs:** Post-failure data leakage, sensor outages, rare failures, and machine-specific behavior can invalidate results.

### ML Deployment on Azure

**Goal/definition:** ML deployment on Azure releases a versioned model or model-backed API using Azure compute, identity, network, and monitoring services.

**Why/when:** It is relevant when the organization already operates Azure and needs managed training or inference.

**Approach and example:** Register a validated artifact, choose managed endpoint or app/container hosting, configure identity and quotas, canary traffic, and monitor model and service metrics.

**Interview-ready explanation:** “I choose hosting from latency, runtime, network, and operational needs; then use least privilege, immutable versions, staging, rollback, and cost alerts.”

**Pitfalls/trade-offs:** Regional availability, model quotas, GPU capacity, and egress affect design. Healthy infrastructure does not prove model quality.

### Angular + .NET + Azure AI Application

**Goal/definition:** A full-stack AI application uses a browser UI, ASP.NET Core orchestration, and Azure AI services for model or retrieval capabilities.

**Why/when:** It combines a familiar enterprise web stack with server-side AI integration.

**Approach and example:** Angular sends an authenticated request; .NET authorizes it, retrieves permitted data, calls an AI service, validates output, and returns a traceable result.

**Interview-ready explanation:** “The browser is an untrusted client; credentials, tenant filters, prompts, and tool permissions remain in the backend.”

**Pitfalls/trade-offs:** Never expose API keys in frontend bundles. Test cross-tenant access, prompt injection, cancellation, provider outages, token cost, and latency end to end.
