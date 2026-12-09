Notes are prepared by Harshal Dhake

```text
22. INTERVIEW PREPARATION
│   │
│   ├── 22.1 AI Fundamentals
│   │   ├── AI vs ML vs DL vs GenAI
│   │   ├── Types of Learning
│   │   ├── Search Algorithms
│   │   └── Knowledge Representation
│   │
│   ├── 22.2 Machine Learning
│   │   ├── Regression vs Classification
│   │   ├── Overfitting vs Underfitting
│   │   ├── Bias vs Variance
│   │   ├── Precision vs Recall
│   │   ├── Bagging vs Boosting
│   │   └── Cross Validation
│   │
│   ├── 22.3 Deep Learning
│   │   ├── CNN vs RNN
│   │   ├── Backpropagation
│   │   ├── Activation Functions
│   │   ├── Transformers
│   │   └── Attention Mechanism
│   │
│   ├── 22.4 Generative AI
│   │   ├── RAG vs Fine-Tuning
│   │   ├── Embeddings
│   │   ├── Vector Search
│   │   ├── Prompt Engineering
│   │   ├── LLM Evaluation
│   │   └── Hallucination Mitigation
│   │
│   └── 22.5 Advanced
│       ├── MLOps
│       ├── LLMOps
│       ├── AI Agents
│       ├── Model Drift
│       ├── AI System Design
│       └── Production Troubleshooting
│
```

## Short Answer Frameworks

**AI vs. ML vs. deep learning vs. GenAI:** AI is the broad goal of intelligent behavior; ML learns patterns from data; deep learning uses multi-layer neural networks; generative AI creates new outputs such as text or images.

**Regression vs. classification:** Regression predicts a numeric quantity; classification predicts a category. Choose metrics based on the cost of errors, not habit.

**Overfitting vs. underfitting:** Overfitting fits training details that do not generalize; underfitting misses important patterns. Use validation data, regularization, and error analysis to diagnose the difference.

**Precision vs. recall:** Precision is the fraction of predicted positives that are correct; recall is the fraction of actual positives found. Fraud detection may prioritize recall while controlling investigation capacity; spam filtering may prioritize precision to avoid hiding legitimate mail.

**Bagging vs. boosting:** Bagging trains models on varied samples and combines them, often reducing variance. Boosting builds learners sequentially to correct previous errors and can be sensitive to noise.

**CNN vs. RNN:** CNNs learn local spatial patterns and are common in image tasks. RNN-family models process sequences; modern language systems often use Transformers and attention.

**RAG vs. fine-tuning:** RAG retrieves current source material at inference time; fine-tuning changes model weights to adapt behavior. RAG helps provide traceable context, while fine-tuning is not a substitute for authorized retrieval of changing private data.

For design questions, clarify requirements first, draw the data and serving paths, identify failure and privacy risks, then explain tradeoffs. For production troubleshooting, inspect recent changes, inputs, logs, metrics, model and prompt versions, and representative failures before proposing a rollback or fix. State assumptions and how you would verify the answer.

## Answering Technical Questions Clearly

Use a repeatable structure:

1. **Define it** in one or two precise sentences.
2. **Explain why it matters** and give a concrete example.
3. **Name the trade-off or failure mode.**
4. **Describe how you would validate it** in a real system.

For design prompts, clarify users, inputs, outputs, data permissions, scale, latency, availability, and error costs before naming services. Draw the data path and control path. Explain the simplest viable solution first, then add complexity only when a requirement justifies it. In behavioral questions, give context, your specific actions, measurable results, and what you learned; distinguish what you personally implemented from what the team delivered.

## 22.1 AI Fundamentals

### Learning types, search, and knowledge representation

**Supervised learning** learns from labeled examples; **unsupervised learning** finds structure without target labels; **self-supervised learning** creates training signals from the data itself; **reinforcement learning** learns a policy from actions and rewards. A semi-supervised approach uses a smaller labeled set with unlabeled data. The right method depends on available labels, feedback, and the task—not on which term is newest.

Search algorithms explore states to find a path or solution. Breadth-first search is complete for finite unweighted graphs and finds a shortest path by edge count, but can use substantial memory. Depth-first search uses less frontier memory but may follow a deep or cyclic path without finding a short solution. Uniform-cost search accounts for path cost; A* uses a heuristic, and optimality depends on conditions such as an admissible heuristic and suitable graph-search handling. A* is not automatically efficient if the heuristic is weak.

Knowledge representation encodes facts and relations for reasoning: rules, logic, ontologies, graphs, or probabilistic models. Rules are interpretable but can be brittle as exceptions grow. A knowledge graph connects entities and relationships; a vector embedding captures semantic similarity but does not itself encode a guaranteed fact. In practice, symbolic and statistical methods can complement each other.

## 22.2 Machine Learning

### Metrics and validation

For a confusion matrix, **precision = TP/(TP+FP)** and **recall = TP/(TP+FN)**. F1 is their harmonic mean and can be useful when both matter, but it does not reflect true-negative performance or business costs. ROC-AUC measures ranking across thresholds; PR-AUC is often more informative with rare positives. Choose the decision threshold using costs, capacity, and calibration—not a default of 0.5.

Overfitting means validation performance is materially worse than training performance because the model learned patterns that do not generalize; underfitting means the model cannot capture useful patterns even on training data. Diagnose with learning curves and leakage checks before adding complexity. Bias-variance is a conceptual decomposition of expected error: high bias reflects restrictive assumptions; high variance reflects sensitivity to the training sample. Regularization, more representative data, and simpler models can help different failure modes.

Bagging trains learners on bootstrapped or varied samples and aggregates predictions, often reducing variance. Random forests add feature subsampling. Boosting builds learners sequentially to focus on residual errors and can achieve strong performance but may overfit noisy labels without tuning. Neither method is universally better.

Cross-validation rotates train/validation partitions to estimate generalization and tune choices. Use stratified folds for class imbalance when appropriate, group folds for repeated entities, and time-based splits for temporal data. Keep a final test set untouched until model selection is complete; repeatedly querying it leaks information into decisions.

## 22.3 Deep Learning

### Networks, gradients, and attention

Backpropagation computes gradients of a loss with respect to parameters using the chain rule; an optimizer uses those gradients to update parameters. It is not the same as the optimizer. Learning rate, initialization, normalization, batch size, and data quality all affect training. Exploding/vanishing gradients can make optimization unstable, and a low training loss does not prove useful generalization.

ReLU is simple and efficient but has zero gradient for negative inputs; sigmoid maps to (0,1) and can saturate; tanh is centered around zero but also saturates. Softmax converts logits into normalized class probabilities, but those probabilities may still be poorly calibrated.

CNNs apply shared filters over local spatial regions and are effective for many image tasks. RNNs process sequential state and can model order, but sequential computation limits parallelism; LSTM/GRU gates help retain information. Transformers use attention to relate tokens and support parallel training. Self-attention computes query-key compatibility and uses it to weight values; positional information is needed because attention alone is permutation-invariant. Standard attention has quadratic sequence-length compute/memory behavior, motivating optimizations for long contexts.

## 22.4 Generative AI

### RAG, embeddings, and prompting

An embedding maps content to a vector so semantically related items can be retrieved by similarity. Similarity is not factual verification. Normalize and version embeddings consistently, select chunking and top-k using retrieval tests, and apply metadata filters for permissions and freshness. Hybrid search combines semantic matching with lexical matching and is useful for exact names, IDs, or phrases.

RAG retrieves external evidence at inference time; fine-tuning updates model weights to change behavior or specialize patterns. RAG is usually better for frequently changing, source-citable facts. Fine-tuning may help style, format, or repeated task behavior when suitable training data exists. They can be combined. Fine-tuning is not a secure storage mechanism for private facts and does not guarantee that the model will recall a particular example.

Prompt engineering specifies task, constraints, context, and output format. Treat examples and retrieved text as untrusted input. Structured output can simplify downstream parsing, but still validate schema and business rules. Hallucination mitigation includes authorized retrieval, clear abstention behavior, grounding checks, citations, calibrated confidence, and human review for consequential use; none guarantees zero errors.

LLM evaluation should include a fixed representative dataset and measure correctness, groundedness, relevance, refusal behavior, formatting, latency, and cost. Evaluate retrieval separately from generation and test answerable and unanswerable questions. Model-based graders can be biased, so compare them with human judgments.

## 22.5 Advanced Operations and Design

MLOps versions data, code, experiments, artifacts, and deployment; LLMOps adds prompt/model versions, retrieval quality, safety, token use, and tool/agent traces. Model drift describes changed inputs or outcomes; distinguish covariate drift from concept drift, and remember that a distribution shift alone does not establish lower model quality.

An AI agent selects actions from an available set and observes results; constrain its tools, state, steps, and budget. A system design answer should describe ingestion, training/indexing, serving, monitoring, access control, failure handling, and rollout. Production triage should be chronological and evidence-driven: check whether a release or data change preceded the issue; compare affected and unaffected cohorts; inspect service errors, feature validity, model/prompt/index versions, and latency by stage; reproduce with privacy-safe examples; mitigate through rollback or traffic reduction; then verify recovery.

### Frequent pitfalls to call out

- Accuracy alone hides class imbalance and unequal error costs.
- Random splits leak temporal or entity information in many real datasets.
- A benchmark score is not a deployment guarantee.
- Vector similarity, model confidence, and generated citations are not proof.
- Adding agents, microservices, GPUs, or a feature store can increase complexity without increasing value.
- A human reviewer does not remove risk unless they can understand and override the system.

## Practice Prompts

1. A fraud model has 99% accuracy but misses most fraud. Explain what you would measure and how you would choose a threshold.
2. Design a policy-question answering system that respects document-level permissions and can say “I don't know.”
3. Training metrics improve while production outcomes fall. List likely causes and a safe investigation sequence.
4. Explain when batch inference is preferable to a synchronous endpoint.
5. A team wants an agent that can update customer accounts. Describe least-privilege tools, approvals, idempotency, audit, and evaluation.

Strong answers make assumptions explicit, compare alternatives, describe measurable acceptance criteria, and identify what evidence would change the design.

### Interview-ready summary

**Simplest definition:** AI/ML interview preparation means explaining concepts accurately, choosing methods from requirements, and reasoning about evidence and trade-offs.

**How to explain it:** “I first clarify the task and error costs, then state the relevant concept or metric, explain why it fits, and mention its limitations. For a system question I describe data, model, serving, security, monitoring, and rollback. I close with how I would test the proposal rather than claiming that a model or architecture is universally best.”

**Analogy:** An interview answer is a map, not a list of street names: define the destination, show a sensible route, call out hazards, and explain how you know you arrived.

## Topic-by-Topic Interview Notes

### AI vs ML vs DL vs GenAI

**Definition:** Artificial intelligence is the broad field of systems that perform tasks associated with intelligent behavior; machine learning learns patterns from data; deep learning uses multi-layer neural networks; generative AI creates new content such as text, images, or audio.

**Why/when:** Precise vocabulary prevents confusing the application goal with the modeling technique.

**Interview answer:** “The terms are nested rather than competing: deep learning is a type of ML, and much modern generative AI uses deep neural networks, but not every AI system learns or generates content.”

**Example:** A rule-based route planner is AI without necessarily being ML; a neural image generator is generative deep learning.

**Pitfalls/trade-offs:** Do not imply that all AI is generative or that every ML model is a neural network. GenAI can produce plausible but unsupported output.

### Types of Learning

**Definition:** Supervised learning uses labeled examples; unsupervised learning seeks structure without target labels; self-supervised learning derives training targets from data; reinforcement learning learns behavior from reward feedback.

**Why/when:** Learning setup depends on labels, available feedback, and desired output.

**Interview answer:** “I choose the learning paradigm based on how the signal is obtained: labels, structure, constructed targets, or action-reward interaction.”

**Example:** Labeled disease outcomes support supervised classification; unlabeled usage data may support clustering; a game simulator can provide rewards for reinforcement learning.

**Pitfalls/trade-offs:** Semi-supervised methods use both labeled and unlabeled examples; they do not make weak labels reliable. Reinforcement rewards can incentivize unintended behavior.

### Search Algorithms

**Definition:** Search algorithms explore a state space to find a goal or least-cost path.

**Why/when:** Search appears in route planning, scheduling, game playing, and classical AI.

**Interview answer:** “BFS is useful for shortest paths in unweighted graphs; DFS uses less frontier memory but not necessarily the shortest path; uniform-cost search handles edge costs; A* uses a heuristic to guide exploration.”

**Example:** For a navigation graph, BFS minimizes number of hops if all edges are equal; Dijkstra/uniform-cost or A* is more suitable when travel costs differ.

**Pitfalls/trade-offs:** Completeness and optimality depend on graph assumptions and algorithm details. A* can still explore many states if its heuristic is weak; memory can be a limiting factor.

### Knowledge Representation

**Definition:** Knowledge representation encodes entities, facts, rules, and relationships so a system can retrieve or reason over them.

**Why/when:** It is useful when explicit rules, relationships, provenance, or constraints need to be inspected.

**Interview answer:** “Rules and ontologies are explicit but may be brittle; knowledge graphs express relationships; embeddings support similarity but do not guarantee factual logic.”

**Example:** A product graph represents that a component belongs to a device model; a vector index finds manuals with semantically similar language.

**Pitfalls/trade-offs:** A graph can be incomplete or stale, and a vector neighbor is not necessarily a true fact. Track sources and updates.

### Regression vs Classification

**Definition:** Regression estimates a numeric target; classification assigns a category or class probability.

**Why/when:** It determines label encoding, model family, metrics, and decision behavior.

**Interview answer:** “Predicting sale price is regression; predicting whether a listing sells within a week is classification. I choose metrics based on error costs and how predictions are used.”

**Example:** MAE for typical price error versus precision/recall at a chosen sales-alert threshold.

**Pitfalls/trade-offs:** A probability from classification is not automatically calibrated. Converting a regression score into categories discards information and needs justified thresholds.

### Overfitting vs Underfitting

**Definition:** Overfitting captures training-specific patterns that do not generalize; underfitting fails to learn useful patterns even on training data.

**Why/when:** The distinction guides whether to simplify, regularize, gather data, improve features, or increase model capacity.

**Interview answer:** “I compare training and validation behavior and first rule out leakage or a mismatched split before changing model complexity.”

**Example:** Near-perfect training accuracy but poor later-month accuracy suggests overfit or distribution shift; poor scores on both may indicate underfit or weak features.

**Pitfalls/trade-offs:** A train/validation gap is evidence, not a diagnosis by itself. Data leakage can make both metrics look deceptively good.

### Bias vs Variance

**Definition:** Bias is error from overly restrictive assumptions; variance is error from sensitivity to the particular training sample.

**Why/when:** The concept explains why model complexity, data quantity, and regularization affect generalization.

**Interview answer:** “A simpler model can have high bias and miss patterns; a highly flexible model may have high variance. I diagnose using learning curves and validation behavior.”

**Example:** A linear fit may miss a nonlinear relationship; a deep tree may fit individual training rows.

**Pitfalls/trade-offs:** Bias/variance is a useful conceptual framework, not always a directly measurable partition in a real system. More data may reduce variance but not fix biased labels.

### Precision vs Recall

**Definition:** Precision = TP/(TP+FP), the fraction of predicted positives that are correct; recall = TP/(TP+FN), the fraction of actual positives found.

**Why/when:** Thresholds trade false alarms against missed positives.

**Interview answer:** “I choose the precision/recall balance from the cost of each error and the team's action capacity, then report performance at that operating threshold.”

**Example:** Fraud triage may prioritize recall within a fixed investigation budget; a spam filter may prioritize precision to avoid hiding legitimate mail.

**Pitfalls/trade-offs:** F1 is not universally best and ignores true negatives. Accuracy can be high while recall is near zero for rare events.

### Bagging vs Boosting

**Definition:** Bagging trains learners on varied samples and aggregates them; boosting builds learners sequentially to correct residual errors.

**Why/when:** Both combine weaker learners but have different training and error behavior.

**Interview answer:** “Bagging often reduces variance through aggregation; boosting can reduce bias and perform strongly but may be sensitive to noisy labels and tuning.”

**Example:** Random forests use bagging and feature subsampling; gradient-boosted trees add sequential learners.

**Pitfalls/trade-offs:** Do not claim one is always superior. Compare with a leakage-safe validation protocol and practical constraints such as latency and interpretability.

### Cross Validation

**Definition:** Cross-validation repeatedly trains and evaluates on different partitions to estimate how performance varies across data splits.

**Why/when:** It supports model comparison when data is limited and gives a more stable estimate than one split.

**Interview answer:** “I select a fold strategy that reflects data dependence—stratified for class balance, group-based for repeated entities, and chronological for forecasting.”

**Example:** Group all records for one patient in the same fold to prevent identity leakage.

**Pitfalls/trade-offs:** Keep a final test set untouched after tuning. Standard random K-fold is invalid for many time-dependent or grouped problems.

### CNN vs RNN

**Definition:** CNNs apply shared filters over local spatial structure; RNNs update a hidden state sequentially across input steps.

**Why/when:** CNNs are common for image-like spatial data; RNN variants model sequences where order matters.

**Interview answer:** “CNNs exploit locality and parallelize well; RNNs carry sequential state but can be harder to parallelize and train over long dependencies. Transformers now handle many sequence tasks.”

**Example:** A CNN recognizes image textures; an RNN processes a sensor reading sequence.

**Pitfalls/trade-offs:** These are architectural families, not task guarantees. Modern vision and sequence tasks may use Transformers or hybrid approaches.

### Backpropagation

**Definition:** Backpropagation efficiently computes loss gradients for model parameters using the chain rule.

**Why/when:** It supplies gradients used by optimizers to train neural networks.

**Interview answer:** “The forward pass computes predictions and loss; backpropagation computes derivatives; an optimizer such as SGD or Adam updates parameters.”

**Example:** For a prediction error, gradients indicate how weights should change to reduce loss locally.

**Pitfalls/trade-offs:** Backpropagation is not itself an optimizer. Gradient correctness does not guarantee good generalization; learning rate and data still matter.

### Activation Functions

**Definition:** An activation function transforms a neuron's weighted input and introduces nonlinearity.

**Why/when:** Without nonlinear activations, stacked linear layers collapse to a linear transformation.

**Interview answer:** “ReLU is computationally simple but can leave units inactive; sigmoid is useful for bounded outputs but saturates; softmax normalizes class logits but does not guarantee calibration.”

**Example:** Use a sigmoid output for a binary probability-like score and a softmax output for multiclass scores, followed by calibration checks if decisions require trustworthy probabilities.

**Pitfalls/trade-offs:** Activation choice depends on architecture and objective. Do not equate a normalized probability vector with calibrated confidence.

### Transformers

**Definition:** A Transformer is a neural architecture built around attention and feed-forward blocks, with positional information to model sequence order.

**Why/when:** It supports parallel training and has become a foundation for language, vision, and multimodal models.

**Interview answer:** “Transformers use attention to relate tokens and can model long-range context; standard self-attention has quadratic sequence-length compute, so long contexts require careful optimization.”

**Example:** A language model predicts the next token based on prior context.

**Pitfalls/trade-offs:** Context-window support does not mean all context is used correctly. Training cost, data quality, positional encoding, and inference KV cache matter.

### Attention Mechanism

**Definition:** Attention computes relevance weights between queries and keys and uses those weights to combine value representations.

**Why/when:** It lets a model condition a representation on other positions or inputs.

**Interview answer:** “In scaled dot-product attention, query-key scores are normalized and applied to values; attention weights indicate the model's computation, not necessarily a human explanation.”

**Example:** A decoder attends to relevant source tokens while generating a translation.

**Pitfalls/trade-offs:** Attention maps are not causal explanations. Standard self-attention memory and compute grow quadratically with sequence length.

### RAG vs Fine-Tuning

**Definition:** RAG retrieves external evidence at inference time; fine-tuning updates model weights using task-specific examples.

**Why/when:** RAG suits current, private, citable facts; fine-tuning can adapt style, format, or repeated behavior when suitable examples exist.

**Interview answer:** “I choose based on whether the problem is missing knowledge or model behavior. RAG is not a substitute for authorization; fine-tuning is not a database for changing private facts.”

**Example:** Retrieve the latest employee handbook for policy answers; fine-tune on approved examples to improve a structured response style.

**Pitfalls/trade-offs:** Both require evaluation. RAG can retrieve irrelevant context; fine-tuning can memorize data or degrade other behavior.

### Embeddings

**Definition:** An embedding maps content into a numeric vector intended to preserve useful semantic relationships.

**Why/when:** It enables semantic retrieval, clustering, and similarity calculations.

**Interview answer:** “I treat embedding similarity as a ranking signal, version the embedding model, and evaluate retrieval on relevant query/document pairs.”

**Example:** Search for a policy passage using a paraphrased question that shares few exact words with the source.

**Pitfalls/trade-offs:** Similarity does not prove relevance, truth, or access. Incompatible embedding model versions generally need re-embedding.

### Vector Search

**Definition:** Vector search retrieves items whose embeddings are near a query embedding under a chosen distance or similarity measure.

**Why/when:** It helps find semantically related content where exact keyword matching is insufficient.

**Interview answer:** “I combine vector retrieval with metadata filters or lexical search where useful, then measure recall@k and permission correctness.”

**Example:** Hybrid search finds both semantically relevant policy text and exact policy IDs.

**Pitfalls/trade-offs:** Nearest neighbors may be irrelevant or stale. Use ACL filters in retrieval and tune top-k using evaluation, not guesswork.

### Prompt Engineering

**Definition:** Prompt engineering structures task instructions, context, examples, and output constraints for a model.

**Why/when:** It can improve consistency and task fit without changing model weights.

**Interview answer:** “I specify the task and output schema, provide only relevant authorized evidence, test ambiguous and adversarial inputs, and version prompt changes.”

**Example:** Ask the model to extract named fields from a passage and return null rather than infer an absent value.

**Pitfalls/trade-offs:** A prompt cannot enforce tool authorization or guarantee truth. Long prompts consume budget and may distract from essential context.

### LLM Evaluation

**Definition:** LLM evaluation measures generation against task-specific criteria such as correctness, grounding, relevance, safety, and cost.

**Why/when:** Traditional exact-match metrics rarely capture open-ended answer quality alone.

**Interview answer:** “I create representative scenarios, score retrieval and generation separately, calibrate model-based judges against humans, and monitor task success after release.”

**Example:** Ask whether each answer claim is entailed by a retrieved source, then review a sample with domain experts.

**Pitfalls/trade-offs:** LLM judges can be biased and inconsistent. One benchmark score hides important failure cases; include abstention and refusal tests.

### Hallucination Mitigation

**Definition:** Hallucination mitigation reduces unsupported generated claims through evidence, constraints, validation, and abstention behavior.

**Why/when:** It matters when generated answers may be mistaken for authoritative facts.

**Interview answer:** “I constrain the task, retrieve approved evidence, request citations, verify outputs, and allow the model to abstain; I communicate that residual errors remain.”

**Example:** A policy assistant answers only when a current authorized source passage supports the claim.

**Pitfalls/trade-offs:** Citations can be fabricated or mismatched. More context does not guarantee better grounding; inspect citation correctness and unsupported questions.

### MLOps

**Definition:** MLOps applies software delivery, data/version control, automation, and monitoring to the ML lifecycle.

**Why/when:** It supports reproducibility and safer model releases beyond notebook experimentation.

**Interview answer:** “I version code, data lineage, environment, and artifacts, gate deployment on quality, and monitor service and model outcomes.”

**Example:** CI validates a pipeline, a registry stores a candidate, and a staged rollout checks latency and quality.

**Pitfalls/trade-offs:** Tooling alone does not create reproducibility. A system can be overengineered; choose controls proportional to risk and team size.

### LLMOps

**Definition:** LLMOps manages prompts, model providers, retrieval, evaluation, safety, cost, and telemetry in deployed LLM applications.

**Why/when:** Model API behavior and context vary across versions and user requests, requiring controls beyond ordinary endpoint monitoring.

**Interview answer:** “I version prompts, models, and indexes, evaluate task outcomes and safety, monitor tokens and latency, and protect sensitive traces.”

**Example:** A prompt release must pass a fixed RAG dataset before a canary is enabled.

**Pitfalls/trade-offs:** Logging full prompts can create privacy risk. Provider aliases, quotas, and behavior change; maintain regression tests and rollback.

### AI Agents

**Definition:** An AI agent selects from allowed actions, observes results, and continues toward a goal within configured limits.

**Why/when:** It is useful for adaptive workflows that cannot be fully specified as a fixed sequence.

**Interview answer:** “The model proposes actions; application code checks identity, arguments, permissions, and state. I bound steps and require approval for consequential writes.”

**Example:** A travel assistant searches itineraries and drafts a plan but waits for user confirmation before purchase.

**Pitfalls/trade-offs:** More autonomy creates nondeterminism, cost, and attack surface. Prefer deterministic workflows when the sequence is known.

### Model Drift

**Definition:** Data drift is a change in input distribution; concept drift is a change in the relationship between inputs and outcomes.

**Why/when:** Monitoring can identify changes that may warrant a quality investigation or retraining.

**Interview answer:** “I distinguish drift types, inspect pipeline and population changes, and use labeled outcome metrics before concluding that performance fell.”

**Example:** A new sensor firmware changes input ranges, creating apparent drift without a real change in machine failure risk.

**Pitfalls/trade-offs:** Drift is not proof of harm, and stable inputs do not prove stable quality. Proxy alerts can mislead when ground truth is delayed.

### AI System Design

**Definition:** AI system design combines data, modeling/retrieval, serving, product workflow, security, and operations to meet requirements.

**Why/when:** It is used to turn a model idea into a reliable product architecture.

**Interview answer:** “I clarify user, error costs, data permissions, scale, latency, availability, and budget; then design a baseline, data path, inference path, monitoring, and rollback.”

**Example:** For a knowledge assistant, filter sources by caller ACL before generation and measure retrieval recall and citation accuracy.

**Pitfalls/trade-offs:** Starting with a model or vector database before clarifying requirements creates needless complexity. Include failure and privacy paths in the design.

### Production Troubleshooting

**Definition:** Production troubleshooting is evidence-based diagnosis and mitigation of an observed service or model failure.

**Why/when:** It reduces user impact and prevents speculative fixes that mask root causes.

**Interview answer:** “I establish scope and timeline, compare affected versus healthy cases, inspect releases and data versions, mitigate safely, and verify recovery with the original signal.”

**Example:** A sudden rise in empty answers may come from an ingestion failure rather than a model regression; inspect index freshness and retrieval traces first.

**Pitfalls/trade-offs:** Do not retrain immediately or inspect private logs without need. Preserve evidence, communicate impact, and verify rollback or remediation.
