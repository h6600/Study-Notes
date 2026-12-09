Notes are prepared by Harshal Dhake

```text
1. AI & ML FUNDAMENTALS
│   │
│   ├── 1.1 Artificial Intelligence
│   │   ├── What is AI?
│   │   ├── History of AI
│   │   ├── Types of AI
│   │   ├── Narrow AI vs General AI
│   │   ├── Symbolic AI
│   │   ├── Rule-Based Systems
│   │   ├── Knowledge Representation
│   │   └── AI Applications
│   │
│   ├── 1.2 Machine Learning
│   │   ├── What is ML?
│   │   ├── AI vs ML vs Deep Learning
│   │   ├── Traditional Programming vs ML
│   │   ├── Supervised Learning
│   │   ├── Unsupervised Learning
│   │   ├── Semi-Supervised Learning
│   │   ├── Self-Supervised Learning
│   │   └── Reinforcement Learning
│   │
│   └── 1.3 Core Concepts
│       ├── Dataset
│       ├── Features and Labels
│       ├── Training / Validation / Testing
│       ├── Model and Parameters
│       ├── Hyperparameters
│       ├── Training vs Inference
│       ├── Generalization
│       └── AI/ML Lifecycle
│
```

## 1.1 Artificial Intelligence

### What is AI?

**Simple definition:** Artificial intelligence (AI) is the study and engineering of systems that perform tasks requiring capabilities such as perception, language, planning, reasoning, or decision-making.

**Interview explanation:** AI is the broad field, not a synonym for neural networks. A chess search program, a rule-based tax assistant, a speech recognizer, and a learned image classifier can all be AI systems. Whether a solution is useful depends on how reliably it meets its goal in a real environment, not on whether it imitates a person.

**Example:** A route planner represents intersections and roads, then finds a low-cost path. It may use graph search without learning from a dataset.

**Pitfall:** Calling any automated software “intelligent” is not a technical evaluation. State the task, inputs, outputs, constraints, and success measure.

**Why it matters:** A clear task boundary stops teams from buying an “AI” solution when a deterministic calculation, search procedure, or workflow is safer and cheaper. It also makes evaluation possible: specify the user, decision, operating conditions, and acceptable error rates.

**Interview-ready explanation:**
> AI is the broad discipline of building systems that carry out tasks such as perception, reasoning, language, planning, and decision-making. It includes both explicit symbolic programs and systems that learn from data. I judge an AI system by whether it reliably solves its stated task under real constraints, not by whether it sounds human.

**Practical example:** In a help desk, a conventional rules engine may route requests by account tier, while an ML classifier may categorize free-text requests. A human escalation path handles low-confidence or high-impact cases.

### History of AI

AI developed through several overlapping approaches rather than one steady march toward human-level intelligence. Early work explored formal logic, search, and symbolic problem solving. Knowledge-based expert systems encoded domain rules; their cost of authoring and maintaining knowledge limited their reach. Statistical machine learning then made data-driven prediction increasingly practical, and larger datasets and compute accelerated neural-network methods. Deep learning advanced speech, vision, and language; foundation models and generative AI broadened language and content tasks.

**Interview explanation:** Progress has depended on ideas, data, compute, and evaluation together. “AI winters” describe periods when expectations and funding fell after systems failed to meet broad claims; they do not mean that all research stopped.

**Takeaway:** Historical milestones are useful context, but methods coexist. A modern product may combine rules, search, databases, and a learned model.

**Why it matters:** Knowing the history helps separate durable technical capabilities from temporary claims. The “AI winter” lesson is that demonstrations and narrow benchmarks do not guarantee robust products or general intelligence.

**Interview-ready explanation:**
> AI has moved between symbolic reasoning, knowledge-based systems, statistical learning, and neural methods as data, algorithms, and compute changed. These approaches did not simply replace one another; production systems still combine them. Progress is strongest when claims are tied to a defined task and reproducible evaluation.

**Example:** A modern voice assistant may use a neural model for speech recognition, a language model for intent, explicit permissions for account access, and conventional code to execute a transaction.

### Types of AI

“Types of AI” can mean different classifications; name the axis being used:

| Classification | Categories | Meaning |
|---|---|---|
| Capability (a popular conceptual taxonomy) | Narrow, general, superintelligence | Scope of abilities; general and superintelligent AI are not established deployed systems |
| Method | Symbolic, statistical/ML, hybrid | How knowledge or behavior is represented and computed |
| Functionality (a common textbook taxonomy) | Reactive, limited-memory, theory-of-mind, self-aware | Proposed behavior or memory capabilities; later categories are largely hypothetical |
| Learning setup | Supervised, unsupervised, self-supervised, reinforcement | How a learning system receives signal or feedback |

These are not interchangeable taxonomies. For example, “generative” describes a task/model capability, not a mutually exclusive intelligence level.

**Why/when it matters:** Classification clarifies what capability is actually being discussed and prevents category errors in product or interview conversations.

**Interview-ready explanation:**
> I first ask which taxonomy is intended. Narrow versus general concerns breadth of capability; symbolic versus learned concerns method; supervised versus self-supervised concerns training signal. A single system can be, for example, narrow, hybrid, and supervised at the same time.

**Practical example:** A supervised image classifier is narrow by capability, statistical by method, and predictive rather than generative by task.

### Narrow AI vs General AI

**Narrow AI** is designed or trained for a bounded set of tasks, even if it performs them impressively. A spam classifier or image generator is narrow AI. **Artificial general intelligence (AGI)** is a proposed system with broadly transferable competence across many domains; there is no universally accepted test or settled definition, and current products should not be casually described as AGI.

**Comparison:** Narrow systems can be highly capable within scope but brittle when inputs, goals, or context shift. General intelligence would imply much broader adaptation. Neither benchmark scores nor fluent language alone establish human-like understanding.

**Pitfall:** “General-purpose interface” does not mean “general intelligence.” Describe observable capabilities and limitations.

**When it matters:** Product scope, safety testing, and fallback design should be based on demonstrated tasks, not an assumed ability to transfer competence to unfamiliar domains.

**Interview-ready explanation:**
> Narrow AI performs a bounded task or family of tasks, even if it is excellent at them. AGI is a proposed broad, transferable capability without a settled operational definition or accepted achievement criterion. I would describe a deployed system by measured capabilities and failure modes instead of claiming AGI.

**Example:** A model that writes code, summarizes documents, and answers general questions still needs independent validation for each task and can fail in ways unlike a human expert.

### Symbolic AI

**Simple definition:** Symbolic AI represents concepts explicitly—as symbols, facts, rules, or logical expressions—and manipulates them to derive answers.

**Example:** A troubleshooting system may encode `IF battery_low AND charger_connected THEN wait_and_retest`. Search and theorem proving are also symbolic techniques.

**Strengths:** Rules can be inspectable, exact constraints are easy to express, and a small knowledge base can work without a large labeled dataset.

**Limitations:** People must supply and maintain much of the knowledge. Exceptions, ambiguity, and noisy perception are difficult to enumerate; a brittle rule base can fail outside its authored cases. Hybrid systems often use learned perception with symbolic constraints or tools.

**Why/when it matters:** Symbolic methods fit domains with explicit rules, exact constraints, explainability needs, or relatively small knowledge bases. They are also useful as guardrails around uncertain model outputs.

**Interview-ready explanation:**
> Symbolic AI manipulates explicit representations such as facts, predicates, and rules. Its strength is that the reasoning steps can be inspected and constraints can be applied exactly. Its weakness is knowledge acquisition and brittleness: someone must encode exceptions, and the system cannot infer reliable perception from raw noisy data without another method.

**Example:** A scheduling system can use a learned estimate of task duration, then apply symbolic rules that prohibit assigning one technician to overlapping jobs.

### Rule-Based Systems

A rule-based system applies conditions and actions, commonly in the form `IF condition THEN conclusion/action`. An inference engine matches rules against facts and may use forward chaining (derive consequences from known facts) or backward chaining (work backward from a query).

**Example:** For a simple eligibility workflow, rules might first check age, residency, and required documents, then return an explanation of the failed condition.

**Tradeoffs and pitfalls:** Rules are deterministic and auditable when the rule set is small and consistent. Rule interactions can become difficult to predict as the number grows; conflicting rules need explicit priority or resolution. A rule engine does not automatically learn, and a rule result is only as current and correct as its encoded facts and policy.

**When to use:** Choose rules for stable policy, explicit eligibility checks, and decisions that need a traceable reason. Avoid a large hand-maintained rule base for ambiguous patterns whose exceptions change frequently.

**Interview-ready explanation:**
> A rule-based system stores domain rules separately from an inference engine. Forward chaining starts with facts and derives consequences; backward chaining starts with a goal and asks which facts would prove it. Rules are predictable, but rule ordering, conflicts, and stale policy need deliberate governance.

**Practical example:** A policy engine can return both `eligible=false` and the specific missing requirement. Keep rule versions so an old decision can be explained against the policy active at that time.

### Knowledge Representation

Knowledge representation (KR) is the choice of structures for storing facts and relationships so a program can use them. Options include propositional and first-order logic, rules, frames, ontologies, and knowledge graphs.

**Example:** Representing `Ada works_at Lab` as a graph triple makes the entities and relation explicit. An ontology can additionally define that `works_at` connects a `Person` to an `Organization`.

**How to choose:** Use tables for regular records and queries, a graph for relationship-heavy traversal, logic for precise constraints, and rules for explicit conditional policy. These can coexist.

**Pitfall:** A representation is not the truth itself. Capture provenance, time, uncertainty, and conflicting sources where they matter; otherwise a plausible-looking graph may encode stale or ambiguous facts.

**Why it matters:** The representation determines which questions are easy to answer, which constraints can be checked, and how costly updates become.

**Interview-ready explanation:**
> Knowledge representation makes domain facts machine-usable. I choose a representation from the queries and reasoning needed: relational tables for regular records, graphs for traversing relationships, logic for precise entailment, or rules for explicit policy. I also store provenance and timestamps because a clean schema cannot guarantee that a fact is true or current.

**Worked example:** To answer “which researchers collaborate with a lab through a grant,” a graph supports a multi-edge traversal; a flat table may require several carefully keyed joins. The graph is not inherently better for simple account lookups.

### AI Applications

AI is used in perception (image and speech recognition), language (search, translation, summarization), prediction (demand or risk estimates), recommendation, planning, robotics, scientific analysis, and accessibility.

**Practical selection checklist:** Identify a measurable user need; check whether simpler rules or conventional software suffice; assess data rights and quality; define errors that are costly; evaluate on representative cases; and plan human review, monitoring, and fallback behavior.

**Example:** A medical-image model can prioritize images for clinician review, but its output should be validated in the intended clinical setting and should not silently replace professional judgment.

**How to decide:** Compare the value of automation with its error costs, latency, throughput, privacy, and review burden. Establish a non-AI baseline and a safe fallback before deployment.

**Interview-ready explanation:**
> I select an AI application by starting from a user problem and checking whether the data and task support a measurable improvement. I would evaluate representative cases and harmful failure modes, then deploy with human oversight or a fallback where consequences warrant it. A model score alone is not evidence that the whole workflow is better.

**Example:** A support team might use a model to rank likely duplicate tickets, leaving a human to confirm merges so unrelated customer reports are not lost.

## 1.2 Machine Learning

### What is ML?

**Simple definition:** Machine learning (ML) uses data and an optimization procedure to fit a model whose behavior can improve on a defined task.

**Interview explanation:** Instead of writing every mapping by hand, we choose a model family and objective, then estimate parameters from examples. The learned relationship is useful only if it performs on new cases and does not rely on unavailable or inappropriate information.

**Example:** Fit a model from past transactions to estimate whether a new transaction is likely fraudulent. The estimate is evidence for a workflow, not proof that the transaction is fraud.

**Why it matters:** ML is useful where a reliable pattern is hard to encode manually and enough representative examples exist to learn and test it.

**Interview-ready explanation:**
> ML estimates a function from examples by optimizing an objective. I separate training performance from generalization: the model must work on data not used to fit or tune it. I also check whether the target and data collection process represent the real decision, since an algorithm can learn a biased or leaked signal very effectively.

**Example:** For product demand, predict units sold next week from information available at the forecast date. Compare with a seasonal-naive forecast before adopting a more complex learner.

### AI vs ML vs Deep Learning

AI is the broad field; ML is one approach within AI; deep learning (DL) is ML based on neural networks with multiple learned layers.

| Term | Scope | Example |
|---|---|---|
| AI | Systems performing intelligent tasks | A rule-driven planning program |
| ML | Behavior fitted from data | A spam classifier |
| Deep learning | Multi-layer neural ML models | A neural speech recognizer |

**Tradeoff:** Deep learning can learn complex representations from large datasets, but often needs more data and compute and may be harder to interpret. It is not automatically better than a linear model, tree, or hand-written rule for small tabular tasks.

**Interview-ready comparison:** AI is the umbrella field; ML is one way to create AI behavior by fitting from data; deep learning is ML using multi-layer neural networks. Thus, every deep-learning system is ML, and ML is within AI, but not every AI program is learned or deep.

**When the distinction matters:** Start with the simplest approach that meets requirements. Use deep learning when representation complexity and data scale justify its compute and deployment cost, not merely because the project is called AI.

**Example:** An exact discount policy is better implemented as a rule; detecting objects in varied camera images is a plausible deep-learning task.

### Traditional Programming vs ML

Traditional programming supplies explicit instructions: `data + rules → output`. In ML, training data and a learning algorithm produce a model: `examples + learning procedure → model`; at inference, `new input + model → prediction`.

**Example:** A fixed tax calculation is usually best expressed as tested rules. Recognizing varied handwritten digits is difficult to capture with a manageable set of exact rules and can benefit from learned visual patterns.

**Pitfalls:** ML is not “programming without rules”—data definitions, objectives, features, constraints, and evaluation remain engineered. Use deterministic code when policy must be exact; use ML when a pattern is difficult to specify and representative examples exist.

**Interview-ready explanation:**
> Traditional programming encodes the mapping as rules written by developers. ML uses examples and an objective to estimate a model that implements an approximate mapping. Both require software engineering; ML additionally requires data quality, leakage-safe evaluation, and ongoing monitoring.

**Practical comparison:** A bank's interest formula should be explicit and testable. A model might estimate default risk, while explicit policy translates calibrated risk into a decision with governed thresholds.

### Supervised Learning

Supervised learning fits a mapping from inputs `X` to known target labels `y`. **Regression** predicts a numeric quantity; **classification** predicts a class or class probabilities.

**Example:** A model learns from house attributes and known sale prices, then predicts price for a new house. The training label is sale price; the attributes are features.

**Strengths/limits:** Metrics and targets are explicit, but labels can be costly, inconsistent, delayed, or biased. Check that the label matches the real decision; a model can accurately reproduce a flawed historical process.

**Why/when:** Use supervised learning when examples can be paired with a meaningful outcome and future cases resemble the labeled population.

**Interview-ready explanation:**
> In supervised learning, each training example has inputs and a target. Regression predicts a number; classification predicts a category or probability. The labels define what the model learns, so I verify how they were produced and evaluate with a split that mimics deployment.

**Example:** For predicting delivery delay, define the label as “arrived more than 15 minutes after promise” and calculate features only from information available when the delivery was dispatched.

### Unsupervised Learning

Unsupervised learning seeks structure in inputs without a supplied target, for example clusters, compressed representations, or unusual observations.

**Example:** Group customers by purchasing behavior to generate hypotheses for further analysis.

**Pitfall:** A mathematically distinct cluster is not automatically a meaningful customer segment. Results depend on representation, scale, distance measure, and algorithm; validate stability and business interpretation before acting.

**Why/when:** It is useful for exploration, compression, or finding unusual records when a trustworthy target is unavailable, but it does not provide an objective answer key.

**Interview-ready explanation:**
> Unsupervised learning finds patterns in inputs without a target label. I treat clusters or anomaly scores as hypotheses, then check stability, domain meaning, and consequences before using them. A metric such as silhouette measures geometric separation under a chosen distance; it does not establish business usefulness.

**Example:** Cluster equipment by vibration summaries to investigate operating modes; confirm clusters with maintenance experts and later measurements.

### Semi-Supervised Learning

Semi-supervised learning uses a relatively small labeled dataset together with a larger unlabeled dataset. Methods may use consistency constraints or high-confidence pseudo-labels to exploit unlabeled examples.

**Example:** Label a carefully selected subset of product photos and use a much larger unlabeled collection during training.

**Tradeoffs:** It can reduce labeling effort when labeled and unlabeled examples come from a compatible distribution. Incorrect pseudo-labels can reinforce themselves, and extra unlabeled data can hurt if it comes from a different population. Compare against a supervised baseline and retain a clean labeled evaluation set.

**Interview-ready explanation:**
> Semi-supervised learning combines a labeled subset with unlabeled examples. It can help when labels are expensive but unlabeled data is abundant and relevant. I would ensure the unlabeled data matches deployment and keep validation/test examples independently labeled; otherwise pseudo-label feedback can make an apparent gain misleading.

**Example:** For a wildlife camera, experts label a small sample of images and a consistency-based learner uses more unlabeled images captured with similar cameras.

### Self-Supervised Learning

Self-supervised learning creates training targets from the input data itself. A language model may predict masked or next tokens; an image model may learn to match different views of the same image.

**Why it matters:** Large unlabeled corpora can teach reusable representations before a model is fine-tuned for a labeled downstream task.

**Distinction:** Self-supervision describes how a training signal is formed; it is not the same as semi-supervision, which combines labeled and unlabeled examples. Pretraining data still needs privacy, quality, and contamination checks.

**Interview-ready explanation:**
> Self-supervised learning constructs targets from the input itself, such as predicting a hidden word or matching two augmented views. It enables pretraining on unlabeled data; a downstream task can then fine-tune or evaluate the learned representation. It still has objectives, data assumptions, and possible shortcut learning.

**Example:** A text model predicts the next token in a sequence. Good next-token performance does not by itself prove factual correctness or safe behavior.

### Reinforcement Learning

Reinforcement learning (RL) trains an agent to choose actions in an environment and receive rewards. A policy maps states or observations to actions; the objective is commonly to maximize expected cumulative discounted reward:

`G_t = r_(t+1) + γ r_(t+2) + γ² r_(t+3) + …`, where `0 ≤ γ ≤ 1` discounts distant rewards.

**Example:** A simulated robot learns movements by receiving reward for reaching a target while avoiding collisions.

**Tradeoffs:** RL can learn sequential behavior where actions affect future states, but exploration can be expensive or unsafe, rewards can be misspecified, and simulated success may not transfer to reality. Begin in a safe simulator and include constraints beyond a single reward score.

**Why it matters:** Unlike static prediction, RL must account for delayed outcomes: an action may improve immediate reward while making future states worse.

**Interview-ready explanation:**
> An RL agent interacts with an environment, observes a state, chooses an action, and receives a reward and next state. It learns a policy that maximizes expected long-term return. I would state the reward and safety constraints explicitly, since optimizing a proxy reward can produce unintended behavior.

**Example:** A warehouse robot's reward could favor completed deliveries, but it also needs hard collision constraints and safe recovery for blocked aisles; reward penalties alone may be insufficient.

## 1.3 Core Concepts

### Dataset

A dataset is a collection of examples and associated variables, often arranged as rows (observations) and columns (features and possibly targets). A dataset also has a population, collection process, time range, and schema.

**Example:** A training table may contain one row per customer at a prediction date. Define the row unit carefully—one row per customer differs from one row per customer-week.

**Pitfall:** Duplicate entities, future records, or train/test overlap can make performance look unrealistically high. Keep a data dictionary and track lineage and inclusion criteria.

**Why it matters:** The row definition determines the question a model answers and the independence assumptions behind evaluation.

**Interview-ready explanation:**
> A dataset is not just a file; it is examples generated by a collection process over a defined population and time. I document its unit of observation, schema, provenance, coverage, and known gaps, then check whether the evaluation split represents future use.

**Example:** A customer-month dataset has repeated customers. Split by customer if the deployed model must generalize to unseen customers; otherwise the same customer's history may appear in both train and test.

### Features and Labels

**Features** (`X`) are information supplied to a model; **labels/targets** (`y`) are the values it is trained to predict. A feature must be available at the time the prediction is made.

**Example:** For predicting whether a loan becomes delinquent in the next 90 days, the target is future delinquency and features are facts known at the application date.

**Pitfall:** A post-outcome field such as “collections status” leaks the answer. Labels may also encode human disagreement or historical bias; document exactly how they were constructed.

**Interview-ready explanation:**
> Features are inputs available to the predictor; the label is the outcome the training procedure tries to estimate. I define a prediction timestamp and verify every feature existed then. A target should measure the intended outcome rather than a convenient proxy produced by a different workflow.

**Example:** For churn prediction, decide whether churn means cancellation, inactivity for a fixed period, or non-renewal. Those labels lead to different models and interventions.

### Training / Validation / Testing

- **Training set:** estimates model parameters.
- **Validation set:** compares models, selects hyperparameters, or sets a threshold.
- **Test set:** estimates final performance after choices are complete.

Repeatedly tuning against the test set turns it into a validation set and biases the reported score upward. Use cross-validation within training data when samples are limited. Keep records from the same person, device, or event together when their presence in both splits would leak identity or context. For temporal prediction, respect time order.

**Interview-ready explanation:**
> Training data fit parameters, validation data guide model and threshold choices, and the test set is held back for a final estimate. The split design must reflect deployment, such as time or customer groups. Once I use test results to make another choice, the test set is no longer an unbiased final check.

**Example:** With 10,000 independent examples, one possible split is 70/15/15, but a small dataset may use cross-validation for development. The percentages matter less than preventing dependence and leakage across partitions.

### Model and Parameters

A model is a parameterized function, such as `ŷ = w·x + b`. Parameters (`w`, `b`) are the values learned during fitting. Training searches for parameters that reduce an objective on training examples.

**Example:** In linear regression, changing coefficient `w_j` changes the predicted effect of feature `j`. The model's form defines which relationships it can represent; fitting selects values within that form.

**Pitfall:** A good training objective does not guarantee a good real-world decision. Validate data assumptions, error costs, and performance on held-out examples.

**Interview-ready explanation:**
> A model is a function from inputs to outputs; its parameters are learned during training. For linear regression, the coefficients and intercept are parameters. The architecture or model family controls what functions can be represented, so fitting cannot recover relationships that the chosen model cannot express.

**Worked example:** If `ŷ=2x+1`, then for `x=3`, prediction is `7`. Training chooses `2` and `1` from data; a later input uses those fixed fitted values until the model is retrained.

### Hyperparameters

Hyperparameters are settings not directly learned as ordinary model parameters during a fit. Examples include tree depth, regularization strength, learning rate, number of clusters, and neural-network width.

Choose them using a validation set or cross-validation; do not use test performance to repeatedly guide tuning. A very large search can overfit the validation data, so use sensible ranges, track experiments, and prefer simpler settings when performance is similar.

**Interview-ready explanation:**
> Parameters are fitted from training data; hyperparameters define the learning procedure or model capacity and are selected using development data. Examples are tree depth and regularization strength. I tune them without looking at the final test results and log the search so comparisons remain reproducible.

**Example:** A decision tree's `max_depth` limits complexity. Compare depths 2, 4, and 8 by cross-validation; a deeper tree is not automatically better if its validation score is unstable.

### Training vs Inference

**Training** uses examples and an optimization procedure to create or update a model. **Inference** applies the fitted model to new inputs to obtain predictions.

Training may be computationally expensive and happen periodically; inference may need low latency and high availability. Preprocessing at inference must match training preprocessing, and the deployed model version should be paired with its schema and transformation logic.

**Interview-ready explanation:**
> Training estimates a model from historical examples; inference runs the frozen or versioned model on new inputs. They have different resource and reliability constraints, but must share the same feature definitions and preprocessing. I monitor inference latency, input validity, and prediction behavior after release.

**Example:** Training may fit a text vocabulary and model weights once; each online request must apply the saved vocabulary and tokenization, not rebuild them from that request.

### Generalization

Generalization is performance on new examples drawn from the intended use population. It is estimated with held-out data, then monitored after deployment because populations and behavior can change.

**Overfitting** means fitting accidental training details; **underfitting** means failing to capture useful signal. A training/test gap can indicate overfitting, but a poor test score may instead reflect label noise, distribution shift, leakage mistakes, or a mismatch between the metric and goal.

**Interview-ready explanation:**
> Generalization is the model's ability to perform on new examples from the intended population. I estimate it with held-out data designed to resemble deployment, then monitor for distribution or concept drift. A train/test gap is a clue, not a diagnosis: I check leakage, label quality, split design, and metrics before changing model complexity.

**Practical example:** A demand model trained before a major product change may lose accuracy even if the code is unchanged; new feature distributions or customer behavior may require a new evaluation and possibly retraining.

### AI/ML Lifecycle

1. Define the user decision, constraints, and success metric.
2. Verify that AI is appropriate; establish a simple baseline.
3. Collect lawful, representative data; document labels and known limitations.
4. Split data appropriately, build preprocessing and training pipelines, and tune only on development data.
5. Evaluate overall and subgroup performance, error costs, robustness, and operational requirements.
6. Deploy with a versioned model, safe fallback, access controls, and monitoring.
7. Review drift, incidents, feedback, and changing requirements; retrain or retire only through controlled validation.

**Interview summary:** A model is one component of a maintained product. Reliable performance requires sound data, a useful target, leakage-safe evaluation, and monitoring—not just selecting an algorithm.

**Why it matters:** Skipping problem framing or post-deployment monitoring can make a technically accurate model harmful, unusable, or stale.

**Interview-ready explanation:**
> I treat ML as an end-to-end lifecycle: frame the decision, confirm that a model is appropriate, prepare data, establish a baseline, train and evaluate, deploy safely, and monitor outcomes. Retraining is triggered by evidence and revalidated like a new release; it is not an automatic fix for every performance change.

**Worked example:** For a loan-risk model, define the decision and review process first, compare with the current policy, evaluate error and subgroup impacts, deploy in a monitored shadow mode, then expand only after operational and governance checks pass.
