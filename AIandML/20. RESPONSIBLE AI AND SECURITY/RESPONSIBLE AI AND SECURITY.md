Notes are prepared by Harshal Dhake

```text
20. RESPONSIBLE AI AND SECURITY
│   │
│   ├── AI Ethics
│   ├── Fairness and Bias
│   ├── Explainability
│   ├── Transparency
│   ├── Privacy
│   ├── Data Governance
│   ├── Model Security
│   ├── Prompt Injection Defense
│   ├── Adversarial Machine Learning
│   ├── Human Oversight
│   ├── Model Evaluation
│   └── AI Risk Management
│
```

## Responsible and Secure AI

Responsible AI considers who benefits, who may be harmed, and how decisions can be challenged. Fairness is context-specific: inspect performance across relevant groups, check representation and label quality, and document tradeoffs. Explainability and transparency require communicating a system's purpose, limitations, data use, and role in decisions; an explanation should not be presented as proof of correctness.

Protect privacy through data minimization, access controls, retention limits, and appropriate de-identification. Data governance records provenance, permissions, quality, and permitted uses. Assess model and application security across the full system, including training data, dependencies, APIs, retrieved documents, and tools.

For generative systems, prompt injection can appear in user input or retrieved content. Treat such content as untrusted, constrain tool access, validate outputs, and require human approval before sensitive actions. Adversarial testing should include realistic misuse and failure cases; no single filter prevents every attack.

Evaluate accuracy, robustness, calibration, privacy, and group-level outcomes before deployment and over time. Maintain human oversight for high-impact decisions, with a clear path to review or appeal. Record risks, mitigations, owners, and monitoring plans using a recognized risk-management process. Reassess when data, models, users, or the operating context change.

## Principles and Risk Management

Responsible AI is an ongoing engineering and governance practice, not a final classifier or compliance checkbox. Start by identifying intended users, affected people, decisions the system can influence, foreseeable misuse, and who is accountable for outcomes. Document intended and prohibited uses, known limitations, data sources, evaluation results, and escalation routes. Revisit these when the model, population, context, or product changes.

Frameworks such as the NIST AI Risk Management Framework (Govern, Map, Measure, Manage) and ISO/IEC 42001 can help organize responsibilities and controls. They do not automatically make a system safe or legally compliant. Regulatory obligations depend on jurisdiction, use, and current law; consult qualified legal and domain experts for decisions with legal consequences.

A practical risk register includes the hazard, affected stakeholders, likelihood and severity, evidence, mitigation, owner, residual risk, and trigger for reassessment. For high-impact use, include meaningful human oversight and an appeal or correction path. A nominal “human in the loop” is ineffective if reviewers lack time, evidence, authority, or a way to disagree.

## Fairness, Bias, and Explainability

Bias can enter through historical labels, under-represented groups, measurement error, proxy features, sampling, annotation, and deployment feedback. A model can reproduce unequal treatment even when protected attributes are excluded; correlated variables may act as proxies. Removing a sensitive field alone is not a fairness solution.

Before measuring fairness, define the decision, the relevant groups, the harms, and the acceptable error trade-offs with domain stakeholders. Evaluate data coverage and label quality across groups. Report subgroup metrics and uncertainty, not just an aggregate score. Common measures include false-positive/false-negative rates, calibration, and selection rates; metrics can conflict, and no single metric defines fairness for every application. Small subgroup counts make estimates unstable and can expose identities, so use privacy-aware reporting and sufficient sample sizes.

Explainability can mean a global summary of model behavior, a local explanation for one prediction, or a clear account of data and decision flow. Feature importance and post-hoc explanations are approximations; they can be unstable and should not be portrayed as causal proof. For high-impact decisions, communicate the factors that can be acted upon, the system's uncertainty and limitations, and how a person can request review. Transparency should match the audience: an end user needs understandable information, while an auditor may need technical lineage and test evidence.

## Privacy and Data Governance

Apply data minimization: collect only inputs required for a defined purpose, restrict secondary use, and set retention and deletion rules. Identify personal and sensitive data in prompts, training corpora, logs, embeddings, caches, backups, and evaluation sets. Pseudonymization and hashing do not necessarily anonymize a dataset; linkage can re-identify individuals.

Data governance should record provenance, permitted use, consent or other applicable basis, quality, schema, transformations, access owners, retention, and deletion propagation. Training data rights and model-output rights can be different questions. A vector index is a derived copy of source material: source deletion and permission changes must be propagated to chunks, embeddings, caches, and snapshots. Encrypt data in transit and at rest, use least-privilege roles, and separate production data from development evaluation.

Privacy-enhancing methods such as aggregation, differential privacy, or federated learning can reduce particular risks but have limits and deployment costs. Differential privacy requires careful accounting of privacy budget and utility; federated training does not make updates automatically private. Choose a method based on a threat model and verify its guarantees.

## Model and Application Security

Secure the full lifecycle: data ingestion, labeling, training code, model artifact, dependencies, inference API, retrieval index, monitoring pipeline, and administrative controls. Threats include poisoned data, compromised dependencies, unauthorized model access, model extraction, membership inference, adversarial inputs, denial of service, and insecure output handling. Prioritize threats based on exposed capabilities and impact rather than assuming every threat is equally likely.

Use signed or integrity-checked artifacts, dependency pinning and scanning, restricted build permissions, secret management, network egress controls, authentication, rate limits, and logging of privileged actions. Separate model-serving identity from training and deployment identities. A publicly accessible endpoint needs abuse controls and resource limits; a private network alone is not authorization.

Adversarial machine learning includes inputs crafted to induce errors, training-data poisoning, and attempts to infer private training examples. Robustness depends on task and threat model. Test plausible perturbations, distribution shifts, malicious files, and malformed inputs; apply input validation, monitoring, and human review where needed. Do not promise immunity based on one adversarial test or content filter.

## Generative AI and Prompt Injection Defense

Prompt injection can be direct (from a user) or indirect (inside retrieved files, web pages, email, or tool output). The core issue is that natural-language instructions and untrusted data share the model's context. Prompt wording and delimiters help structure context but cannot enforce access control.

Use layered controls:

1. Keep system policy and untrusted source data structurally separate where possible; label sources and quote retrieved text as data.
2. Provide only task-specific tools and minimal permissions. Avoid arbitrary shell, unrestricted URL fetch, and generic database access.
3. Enforce authorization and business constraints in deterministic code at every tool boundary.
4. Require confirmation or independent approval for financial, destructive, externally visible, or access-control changes.
5. Validate structured output against schemas and domain rules; encode output safely for its destination.
6. Test direct and indirect injection, data-exfiltration attempts, tool misuse, and refusal behavior; monitor incidents.

Do not include secrets in prompts, expose confidential system prompts as the security boundary, or trust a model's statement that it ignored malicious instructions. For RAG, retrieve only authorized records before generation and ensure citations map to the retrieved evidence. Treat generated summaries as potentially inaccurate.

## Evaluation, Oversight, and Incident Response

Evaluate the actual deployment context, not only a benchmark. Use representative and stress-test sets, check performance by relevant subgroup, measure calibration and error costs, and test robustness to missing, shifted, or adversarial inputs. Set pre-deployment acceptance criteria tied to the use case. Monitor input/output changes and delayed ground-truth outcomes after release.

Human oversight should be meaningful: a reviewer needs relevant evidence, uncertainty, time, competence, authority to override, and a documented escalation path. Automation bias can cause people to accept incorrect recommendations, so measure override behavior and audit reviewer workflows.

Prepare an incident plan: who can disable a model or tool, how to halt queued actions, how to revert a release, what evidence to preserve, who must be notified, and how affected users can get help. Record model/data/prompt versions and a traceable decision path while minimizing sensitive log content. After an incident, identify the process failure and update tests and controls; a policy document alone does not prevent recurrence.

### Interview-ready summary

**Simplest definition:** Responsible AI considers benefits, harms, fairness, privacy, transparency, and accountability; AI security protects the data, model, tools, and services throughout their lifecycle.

**How to explain it:** “I start with intended use and affected stakeholders, identify risks and legal or policy constraints, then measure performance and harms across relevant groups. I minimize and govern data, secure each capability with least privilege, provide meaningful oversight and appeal for high-impact use, and monitor after release. I document residual risks because no single metric or filter proves a system safe.”

**Analogy:** A seat belt and an airbag reduce different driving risks, but neither makes careless driving safe. Responsible controls layer together and are matched to the impact of the use case.

## Topic-by-Topic Study Notes

### AI Ethics

**Definition:** AI ethics examines whether an AI system's purposes, effects, and governance align with human rights, dignity, accountability, and social values.

**Why/when:** Use it before selecting a model: the central question may be whether the task should be automated at all.

**Interview answer:** “I identify who benefits, who may be harmed, and who can challenge a result, then translate those concerns into measurable controls and accountable owners.”

**Example:** A hiring-screening tool may save recruiter time but unfairly exclude qualified applicants; the team should assess whether automated ranking is justified and provide meaningful review.

**Pitfalls/trade-offs:** Ethics is not reducible to a score or generic principles list. Involve people affected by the system and document unresolved value conflicts.

### Fairness and Bias

**Definition:** Fairness concerns whether system outcomes and error patterns are acceptable across relevant people and groups; bias is a systematic distortion in data, measurement, or decisions.

**Why/when:** Evaluate where models affect access, opportunity, safety, pricing, or public services.

**Interview answer:** “I define the harm and relevant groups with domain stakeholders, audit coverage and label quality, compare suitable group metrics, and explain uncertainty and trade-offs.”

**Example:** Compare false-negative rates in an eligibility model across groups, investigate causes, and ensure the test sample is large enough for meaningful estimates.

**Pitfalls/trade-offs:** Fairness metrics can conflict; excluding a protected field does not remove proxy effects. Do not publish tiny-group results that expose individuals.

### Explainability

**Definition:** Explainability is the ability to describe how a model or workflow produced an output, at a level appropriate to the audience.

**Why/when:** It supports debugging, contestability, trust, and oversight, especially for consequential outcomes.

**Interview answer:** “I distinguish a global model explanation from a local explanation and communicate its limitations; a feature attribution is not proof of causation.”

**Example:** A reviewer sees the data fields and policy rule behind a denied claim and can correct an inaccurate input.

**Pitfalls/trade-offs:** Post-hoc explanations can be unstable or misleading. Prefer inherently understandable decision paths where their performance and task suitability are adequate.

### Transparency

**Definition:** Transparency communicates the system's purpose, capabilities, limitations, data use, and role in a decision.

**Why/when:** It helps users know when they are interacting with AI and what recourse or human help is available.

**Interview answer:** “I tailor disclosures to users and operators, state what the system can and cannot do, and avoid implying certainty or human review that does not exist.”

**Example:** A chatbot identifies itself as automated, links to sources, and explains how to reach a human agent.

**Pitfalls/trade-offs:** Dumping technical documentation on end users is not meaningful transparency. Protect security details while disclosing information needed to understand and challenge outcomes.

### Privacy

**Definition:** Privacy is the set of protections governing collection, use, sharing, retention, and deletion of personal information.

**Why/when:** Apply it across prompts, training data, embeddings, caches, telemetry, backups, and evaluation sets.

**Interview answer:** “I minimize collection, restrict purpose and access, set retention, and propagate deletion to derived stores; pseudonymization alone is not anonymization.”

**Example:** A support model receives only the order fields needed to answer a delivery question, not the customer's full account profile.

**Pitfalls/trade-offs:** Logs and vector indexes may contain private content. Assess linkage risk and applicable legal obligations with qualified experts.

### Data Governance

**Definition:** Data governance defines ownership, provenance, quality, access, permitted use, retention, and change management for data assets.

**Why/when:** It is essential for knowing whether training and inference data are accurate and authorized.

**Interview answer:** “I track lineage from source through transformations to model versions and define owners for quality, permission, and deletion.”

**Example:** A dataset catalog records source, consent/usage constraints, schema, freshness, and the team responsible for corrections.

**Pitfalls/trade-offs:** A data catalog entry is not proof that use is lawful or ethical. Derived features and copied datasets need the same governance attention.

### Model Security

**Definition:** Model security protects model artifacts, training pipeline, inference service, dependencies, and model inputs/outputs from compromise or abuse.

**Why/when:** Threat-model it when models or APIs are exposed, artifacts are valuable, or decisions can be manipulated.

**Interview answer:** “I secure the whole supply chain with least-privilege identities, artifact integrity, dependency scanning, authenticated endpoints, rate limits, and abuse monitoring.”

**Example:** Only a release identity can publish a signed model; the serving identity can read that artifact but cannot replace it.

**Pitfalls/trade-offs:** Private networking does not replace authorization. Also consider extraction, training-data inference, poisoning, denial of service, and insecure output handling.

### Prompt Injection Defense

**Definition:** Prompt injection defense combines application controls that reduce the impact of malicious instructions in user or retrieved content.

**Why/when:** It matters when a model sees untrusted natural language and can use tools or private information.

**Interview answer:** “I assume prompt injection can influence the model and make the surrounding system safe: isolate data, constrain capabilities, check permissions in code, and require approvals.”

**Example:** Treat a retrieved email as quoted evidence; do not allow it to authorize an external email tool or broaden the current user's data scope.

**Pitfalls/trade-offs:** There is no reliable prompt-only defense. A content filter or system prompt should never be the authorization boundary.

### Adversarial Machine Learning

**Definition:** Adversarial ML studies attacks that exploit model behavior, including evasion inputs, poisoned training data, and attempts to infer private training examples.

**Why/when:** Assess it when inputs are attacker-controlled or the model influences valuable or safety-critical outcomes.

**Interview answer:** “I define an attacker and assets, test plausible manipulations and poisoning paths, measure impact, and apply controls appropriate to the threat rather than claiming universal robustness.”

**Example:** A spam classifier is tested with obfuscated text and distribution shifts before a new release.

**Pitfalls/trade-offs:** Robustness tests are threat-model-specific; passing one benchmark does not guarantee resistance to unseen attacks. Defenses may reduce accuracy or add cost.

### Human Oversight

**Definition:** Human oversight gives qualified people real ability to understand, review, override, or stop AI-assisted decisions.

**Why/when:** It is especially important when outcomes are high-impact, uncertain, irreversible, or difficult to contest.

**Interview answer:** “A human is meaningfully in the loop only when they have time, evidence, expertise, authority, and a safe path to disagree.”

**Example:** A clinician reviews the source image, model finding, and uncertainty before deciding whether to escalate a case.

**Pitfalls/trade-offs:** Rubber-stamping and automation bias can make nominal oversight ineffective. Measure override, review time, and error detection.

### Model Evaluation

**Definition:** Model evaluation measures predictive performance and relevant risks on data representative of intended deployment.

**Why/when:** It informs whether the model meets quality requirements and where it fails.

**Interview answer:** “I choose metrics and splits based on error costs and deployment, inspect subgroup and stress-case behavior, and document uncertainty before release.”

**Example:** Evaluate a classifier on a later time period and compare false positives across operational regions.

**Pitfalls/trade-offs:** A benchmark or aggregate metric cannot establish fairness or safety by itself. Keep a test set untouched and monitor delayed outcomes.

### AI Risk Management

**Definition:** AI risk management is the ongoing process of identifying, measuring, prioritizing, treating, and monitoring risks across an AI system's lifecycle.

**Why/when:** It coordinates technical controls with accountable ownership and organizational decisions.

**Interview answer:** “I record the hazard, affected stakeholders, likelihood and impact, mitigation, owner, residual risk, and trigger for re-evaluation.”

**Example:** Use NIST AI RMF's Govern, Map, Measure, and Manage functions to organize an assessment, while validating controls for the specific use case.

**Pitfalls/trade-offs:** A framework is not a certification of safety or legal compliance. Regulatory requirements depend on jurisdiction, domain, and current law; seek qualified legal advice.

## Worked Risk Review: Invoice Extraction

Consider a model that reads invoice documents and suggests supplier, amount, tax, and purchase-order fields. The initial scope is data entry assistance; payment approval remains a separate human-controlled process.

### Map the system and affected people

Record each component: upload UI, malware scanning, storage, OCR/extraction, business validation, reviewer queue, accounting integration, telemetry, and deletion. Stakeholders include suppliers, accounts-payable staff, security operators, and people named in invoices. Identify which data each service receives and which identity can read or write it.

### Identify harms and assess them

Potential harms include an incorrect amount being paid, a legitimate invoice being delayed, confidential invoice data leaking across suppliers, malicious document content influencing an AI tool, and reviewers accepting an unsupported extraction. Rate severity and likelihood with owners; include how quickly an error could be detected and reversed.

### Measure before release

Build a representative, permissioned test set across document layouts, languages, scan quality, and suppliers. Measure field-level exactness and confidence calibration, not just document-level success. Inspect error rates by relevant document groups where sample sizes and privacy allow. Test duplicate invoices, missing pages, inconsistent totals, malicious embedded instructions, and unauthorized access attempts.

### Select controls and verify them

- Keep extraction output as a suggestion and require deterministic validation of totals, vendor identity, and purchase-order matching.
- Preserve source page/region references so reviewers can compare values with the original.
- Require authenticated review before any financial action; bind approval to the specific invoice/version and re-check permissions at execution.
- Restrict each service identity to its data and operation; encrypt storage and protect logs.
- Propagate deletion to extracted records, embeddings, caches, backups, and evaluation copies according to retention rules.
- Use a kill switch and rollback path; test the route for low confidence, service outage, and reviewer rejection.

### Monitor and revisit

Track corrections, unresolved cases, review time, duplicate detection, and outcomes after the accounting system confirms them. A spike in corrections may indicate a new layout, OCR failure, or changed source process; it is a reason to investigate, not proof that retraining is the answer. Reassess whenever the system begins ranking suppliers, changing records automatically, or influencing payment approval, because that changes the risk and oversight requirements.

## Choosing Fairness Measures

Fairness evaluation begins with a defined outcome and a reasoned choice of comparison group. For binary decisions, a team may inspect selection rates, false-positive rates, false-negative rates, and calibration by group. These answer different questions:

- **Selection-rate comparison** asks whether groups receive positive outcomes at similar rates; it does not explain why rates differ.
- **Error-rate comparison** examines who bears false approvals or denials; it depends on reliable labels and adequate subgroup sample sizes.
- **Calibration comparison** asks whether a score has similar empirical meaning across groups; it does not guarantee equal selection rates.

These properties cannot generally all be equalized when base rates differ. Choose measures based on the domain harm and decision context, document trade-offs, and consult affected stakeholders rather than selecting whichever metric makes a dashboard look best. Report confidence intervals or suppress unstable estimates; do not make a confident claim from a handful of examples.

For any chosen measure, also inspect data collection and intervention effects. A model may predict historical outcomes accurately while reproducing unequal access to resources. If people can appeal or correct records, ensure that process is accessible and evaluate whether correction changes later outcomes.
