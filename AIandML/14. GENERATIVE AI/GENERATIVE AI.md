Notes are prepared by Harshal Dhake

```text
14. GENERATIVE AI
│   │
│   ├── 14.1 GenAI Fundamentals
│   │   ├── What is Generative AI?
│   │   ├── Generative vs Predictive AI
│   │   ├── Foundation Models
│   │   ├── Transformers
│   │   ├── Diffusion Models
│   │   └── Multimodal AI
│   │
│   ├── 14.2 Large Language Models
│   │   ├── What are LLMs?
│   │   ├── Tokens
│   │   ├── Tokenization
│   │   ├── Context Window
│   │   ├── Embeddings
│   │   ├── Attention
│   │   ├── Pretraining
│   │   ├── Instruction Tuning
│   │   ├── Fine-Tuning
│   │   └── Model Quantization
│   │
│   ├── 14.3 Prompt Engineering
│   │   ├── Zero-Shot Prompting
│   │   ├── Few-Shot Prompting
│   │   ├── Prompt Templates
│   │   ├── Structured Outputs
│   │   ├── Tool / Function Calling
│   │   └── Prompt Evaluation
│   │
│   └── 14.4 GenAI Development
│       ├── Hugging Face Transformers
│       ├── LangChain
│       ├── LlamaIndex
│       ├── Semantic Kernel
│       ├── Model APIs
│       └── Local Model Inference
│
```

## Generative Models and LLM Applications

Generative AI learns patterns in data to produce new text, images, audio, video, or code. A generated answer is a model output, not proof of truth. Design applications around verified use cases, representative evaluation, privacy, and human oversight where errors matter.

### 14.1 GenAI Fundamentals

**What is Generative AI?** A generative model estimates a data distribution (often conditionally, given a prompt) and samples outputs from it. Text models commonly predict next tokens; image models may generate pixels or latent representations. Sampling settings affect diversity and repeatability.

**Generative vs Predictive AI.** Predictive systems estimate a label/value (for example, churn probability); generative systems produce a sample or sequence. The boundary is not absolute: a generative model can support classification and a predictive model can be probabilistic. Use a simple predictive model when the task is a stable score; generation adds flexibility but also output variability and verification costs.

**Foundation models** are large pretrained models adapted to multiple downstream tasks, often using prompting, adapters, fine-tuning, or retrieval. “Foundation” describes broad reuse, not guaranteed completeness, fairness, or reliability. Data provenance, license, privacy, and intended use matter.

**Transformers** build representations using attention and feed-forward layers. Causal decoder-only models predict future tokens from prior context; encoder-only models build contextual representations; encoder-decoder models transform an input sequence into an output. Standard self-attention is expensive for long sequences. Attention weights alone do not guarantee interpretable reasoning.

**Diffusion models** train to reverse a gradual noising process, then iteratively denoise random noise (often in a compressed latent space) into a sample. Text conditioning guides the output; guidance can improve prompt alignment while reducing diversity or introducing artifacts. Many denoising steps can make inference slower.

**Multimodal AI** takes or produces combinations of text, images, audio, and video. Modalities are encoded and aligned or fused. A model that accepts an image can still miss small details, confuse counts, or infer unsupported content; verify outputs against the original input.

### 14.2 Large Language Models

**LLMs** are language models trained on large text corpora, commonly to predict the next token. They can generate, summarize, classify, or transform text, but may produce plausible falsehoods, reflect training bias, or fail outside their context.

**Tokens and tokenization.** A token is a model-specific unit—not necessarily a word. Tokenizers split text into subwords, bytes, or other pieces; token count determines context and often API cost. Different languages, code, and unusual strings may tokenize at different rates. Always use the model's tokenizer when estimating limits.

**Context window** is the maximum input plus generated-token budget for a model invocation (exact accounting is model-specific). Long context can increase cost and still lead to missed details. Prioritize relevant context, reserve room for output, and do not assume earlier instructions or evidence will always be followed.

**Embeddings** map tokens or text passages to vectors for similarity, clustering, or retrieval. They are distinct from the LLM's generated token probabilities; vectors capture relationships according to the embedding model's training objective. Version model/index together when changing embedding models.

**Attention** allows each token representation to incorporate information from other allowed positions. Causal masks prevent a decoder from attending to future tokens during generation. Attention supports contextual behavior but is not equivalent to explicit database lookup or a human explanation.

**Pretraining** learns broad statistical patterns from large corpora, typically with self-supervised objectives. **Instruction tuning** further trains on prompt-response demonstrations or preference data to improve instruction following. **Fine-tuning** updates some model parameters for a target domain/task; it can teach style or behavior but is not a dependable mechanism for frequently changing factual data. Compare against prompting/RAG and protect evaluation sets.

**Model quantization** stores/operates weights at reduced precision (such as 8-bit or 4-bit), often lowering memory and improving throughput. It may affect quality, hardware compatibility, and latency; weight-only quantization differs from quantizing activations. Evaluate the quantized model on task-specific tests rather than assuming quality is unchanged.

### 14.3 Prompt Engineering

A useful prompt clearly defines the task, context, constraints, and output expectations. Separate trusted instructions from untrusted user-provided content; the model may not reliably obey boundaries, so enforce policy in application logic.

- **Zero-shot prompting** provides instructions without examples. It is quick and works well for clear familiar tasks; ambiguity often produces inconsistent interpretations.
- **Few-shot prompting** gives representative input/output examples. Examples clarify format and edge cases, but can bias the answer or consume context. Keep examples correct and varied.
- **Prompt templates** hold reusable instructions with explicit variables and escaping. Validate inserted data and avoid accidental prompt injection from documents or user content.
- **Structured outputs** use a schema/constrained decoding where available, then validate types, required fields, ranges, and business rules in code. Valid JSON can still contain false or unsafe values.
- **Tool/function calling** lets the model request a typed function with arguments. The application—not the model—executes it. Validate arguments, check user authorization, use least privilege, require confirmation for consequential actions, and treat tool results as untrusted input.
- **Prompt evaluation** tests a fixed, versioned set of representative and adversarial examples. Measure task success, schema validity, unsupported claims, refusal behavior, latency, and cost. A prompt change that improves examples used during authoring may overfit; reserve a holdout set.

```text
System: Classify support requests using only the supplied message.
Return an object with category (billing|account|technical) and evidence (short quote).
If evidence is insufficient, use category "uncertain".
Message: "I was charged twice for this month's plan."
```

For production, enforce the enum and evidence rule in code and test examples such as ambiguous or multi-issue messages.

### 14.4 GenAI Development

- **Hugging Face Transformers** provides pretrained model/tokenizer APIs and pipelines; check model cards, licenses, hardware requirements, and tokenizer compatibility.
- **LangChain** offers composable abstractions for prompts, models, tools, and chains. Abstractions can accelerate prototyping but can obscure data flow; inspect traces and pin versions.
- **LlamaIndex** focuses on data connectors, indexing, retrieval, and query workflows; understand chunking/index freshness rather than treating defaults as universal.
- **Semantic Kernel** provides orchestration, plugins, and integrations in Microsoft-oriented ecosystems. Keep function authorization and validation in your own application boundary.
- **Model APIs** simplify access to hosted models but introduce provider dependency, rate limits, network latency, data-handling terms, and variable pricing. Review retention and regional requirements before sending inputs.
- **Local model inference** offers greater deployment control and can keep data on-device, but requires model hosting, compatible hardware, updates, security, and capacity planning. Local does not mean inherently private if logs or telemetry expose prompts.

Choose by task quality, safety, privacy, latency, throughput, cost, licensing, and operational support. Cache only when policy permits; monitor drift and failures; provide fallbacks and human review. Common mistakes include assuming fluent output is grounded, trusting model-generated JSON without validation, exposing unrestricted tools, and evaluating only a handful of handpicked prompts.

## Topic-by-Topic Interview Notes

### What is Generative AI?

**Definition:** Generative AI models a data distribution and produces new samples, often conditioned on a prompt or other input.<br>
**Why it matters:** It enables flexible content creation and transformations, but outputs are probabilistic and require evaluation.<br>
**Interview answer:** “A generative system samples a plausible continuation or artifact from patterns learned during training; plausibility does not establish truth or originality.”<br>
**Example:** Given a short brief, a language model drafts a summary rather than returning only a fixed label.<br>
**Pitfall:** Fluency creates over-trust; evaluate factuality, provenance, privacy, and task success.<br>

### Generative vs Predictive AI

**Definition:** Predictive AI estimates outcomes such as labels or values; generative AI produces content or samples.<br>
**Why it matters:** Choosing the simpler class of system can reduce cost and uncertainty when a score is sufficient.<br>
**Interview answer:** “For a fixed risk score I would start with a predictive classifier; generation is useful when the output needs flexible language or content.”<br>
**Example:** A classifier flags a ticket as billing; a generator drafts a response using approved policy.<br>
**Pitfall:** Generative and predictive capabilities overlap; neither label guarantees quality, fairness, or correctness.<br>

### Foundation Models

**Definition:** A foundation model is pretrained broadly and adapted to many downstream tasks.<br>
**Why it matters:** Reuse can lower task-specific data requirements and support diverse applications.<br>
**Interview answer:** “I evaluate a foundation model as a starting point, checking intended use, training-data limitations, license, privacy, and task-specific performance.”<br>
**Example:** A pretrained text encoder can be fine-tuned for a domain classifier rather than trained from random initialization.<br>
**Pitfall:** Broad pretraining does not guarantee current factual knowledge, safe behavior, or suitability for regulated use.<br>

### Transformers

**Definition:** Transformers process token representations using attention, feed-forward blocks, residual connections, and positional information.<br>
**Why it matters:** They efficiently model contextual relationships and power many language and multimodal systems.<br>
**Interview answer:** “Attention creates content-dependent interactions between positions; causal masking supports next-token generation, and full attention cost grows quadratically with sequence length.”<br>
**Example:** A decoder attends only to earlier tokens when predicting the next token.<br>
**Pitfall:** Attention is not a knowledge database or a causal reasoning guarantee; long context can be costly and still miss relevant details.<br>

### Diffusion Models

**Definition:** Diffusion models learn to denoise data after a forward process gradually adds noise.<br>
**Why it matters:** Iterative denoising provides a flexible route to high-quality image, audio, and other generation.<br>
**Interview answer:** “Training predicts noise or a related denoising target at sampled time steps; generation reverses that process from noise, often conditioned on text.”<br>
**Example:** A text prompt conditions latent denoising steps to produce an image aligned with the requested scene.<br>
**Pitfall:** More sampling steps cost latency; artifacts, prompt sensitivity, and memorization need explicit evaluation.<br>

### Multimodal AI

**Definition:** Multimodal AI processes or generates across modalities such as text, images, audio, and video.<br>
**Why it matters:** Real tasks often combine visual/audio evidence with natural-language instructions.<br>
**Interview answer:** “The model must align or fuse modality representations; I separately test each modality and cross-modal grounding rather than assuming input support implies accuracy.”<br>
**Example:** A visual QA system answers a question about a photographed chart.<br>
**Pitfall:** Models can miss small text, confuse counts, or invent visual evidence; protect sensitive inputs and verify high-impact claims.<br>

### What are LLMs?

**Definition:** Large language models are neural language models with many parameters, commonly trained to predict token sequences.<br>
**Why it matters:** They provide general-purpose language generation and transformation interfaces.<br>
**Interview answer:** “An LLM estimates likely token continuations conditioned on context. It can be useful for language tasks but does not inherently verify each claim against reality.”<br>
**Example:** Continue a prompt to draft a response, then use a separate validation or retrieval step to check facts.<br>
**Pitfall:** Training objective and scale do not eliminate hallucination, bias, or outdated knowledge.<br>

### Tokens

**Definition:** Tokens are vocabulary units processed by a language model, often subwords or byte sequences.<br>
**Why it matters:** Token count governs context limits, model compute, and often request cost.<br>
**Interview answer:** “I budget with the model's tokenizer because words and tokens do not map one-to-one; code and non-English text can use many tokens.”<br>
**Example:** A rare compound may split into several subword pieces rather than one token.<br>
**Pitfall:** Character/word counts are poor substitutes for token counts; truncation can remove constraints or evidence.<br>

### Tokenization

**Definition:** Tokenization maps input text to token IDs and generated IDs back to text.<br>
**Why it matters:** Pretrained weights are indexed by a specific vocabulary and segmentation scheme.<br>
**Interview answer:** “The tokenizer is part of the model interface; I load the matching tokenizer and account for special tokens, padding, and truncation.”<br>
**Example:** A prompt may be encoded with beginning-of-sequence and instruction-boundary tokens not visible in plain text.<br>
**Pitfall:** A mismatched tokenizer can make token IDs meaningless; control characters or adversarial Unicode can create unexpected inputs.<br>

### Context Window

**Definition:** The context window is the maximum model input/output token budget for a request.<br>
**Why it matters:** It limits how much history, instructions, and evidence can be supplied at once.<br>
**Interview answer:** “I count prompt plus reserved output tokens, prioritize relevant context, and test long inputs because capacity does not guarantee attention to every detail.”<br>
**Example:** If the budget is 8,000 tokens and output reservation is 1,000, no more than about 7,000 tokens remain for instructions and context.<br>
**Pitfall:** Filling the entire window increases cost and may bury evidence; truncation policy should be explicit.<br>

### Embeddings

**Definition:** Embeddings are dense vector representations of tokens or text spans.<br>
**Why it matters:** They support retrieval, clustering, semantic comparison, and sometimes input features.<br>
**Interview answer:** “An embedding is a task-shaped coordinate representation, not a probability; the model and similarity metric must be evaluated together.”<br>
**Worked example:** Normalized vectors with dot product 0.9 have cosine similarity 0.9, but this is not ‘90% semantically equal.’<br>
**Pitfall:** Embedding versions produce different vector spaces; reindex and retest after model changes.<br>

### Attention

**Definition:** Attention combines value vectors using normalized compatibility scores between queries and keys.<br>
**Why it matters:** It provides content-dependent access to contextual positions in a sequence.<br>
**Interview answer:** “Scaled dot-product attention is \(\mathrm{softmax}(QK^\top/\sqrt{d_k})V\); masks control allowed interactions.”<br>
**Example:** If a token's attention weights on three context positions are `[.1,.7,.2]`, the second value contributes most to its output.<br>
**Pitfall:** Attention maps are not inherently faithful explanations and do not imply retrieval from external sources.<br>

### Pretraining

**Definition:** Pretraining learns general representations or generation behavior from large datasets, often using self-supervised objectives.<br>
**Why it matters:** It gives downstream models useful structure before task-specific labeled data is available.<br>
**Interview answer:** “Pretraining learns broad statistical patterns; data selection, deduplication, and objective determine what is learned and what limitations remain.”<br>
**Example:** Next-token prediction learns to predict held-out tokens from preceding context.<br>
**Pitfall:** Corpus scale does not ensure data quality, representativeness, freshness, or rights to use the data.<br>

### Instruction Tuning

**Definition:** Instruction tuning trains a pretrained model on examples of instructions and desired responses.<br>
**Why it matters:** It improves the model's ability to respond in task-oriented formats.<br>
**Interview answer:** “Instruction tuning changes response behavior using demonstrations or preference signals; it does not guarantee truthful or policy-compliant answers.”<br>
**Example:** Train on prompt/response pairs where the assistant classifies a request and explains the chosen label.<br>
**Pitfall:** Tuning data can encode unwanted behavior or overfit a narrow response style; hold out evaluation prompts.<br>

### Fine-Tuning

**Definition:** Fine-tuning continues training model parameters on a task/domain dataset.<br>
**Why it matters:** It can adapt style, format, and task behavior beyond prompt-only control.<br>
**Interview answer:** “I compare fine-tuning with prompting and retrieval, choose parameter-efficient methods if appropriate, and validate for regressions and memorization.”<br>
**Example:** Fine-tune on reviewed examples of support-ticket intent labels and use a held-out test set.<br>
**Pitfall:** Fine-tuning is not a reliable way to keep rapidly changing facts current; it can overfit, expose sensitive training data, or degrade prior abilities.<br>

### Model Quantization

**Definition:** Quantization represents model weights and/or activations using lower-precision numeric formats.<br>
**Why it matters:** It can reduce memory and improve inference throughput on compatible hardware.<br>
**Interview answer:** “I treat quantization as a quality-latency-memory tradeoff and measure the quantized model on task-specific evaluation, not only perplexity.”<br>
**Example:** Storing weights at 8 bits uses fewer raw weight bits than 16-bit representation, before metadata and runtime overhead.<br>
**Pitfall:** Quality can drop on sensitive tasks; supported operators, hardware, and activation quantization differ by runtime.<br>

### Zero-Shot Prompting

**Definition:** Zero-shot prompting specifies a task without providing task examples in the prompt.<br>
**Why it matters:** It is fast to author and avoids example-maintenance overhead.<br>
**Interview answer:** “I use zero-shot first for clear tasks, but define constraints and test ambiguous cases before relying on it.”<br>
**Example:** “Label this sentence as positive, neutral, or negative and return only the label.”<br>
**Pitfall:** The model may interpret underspecified labels differently; one successful sample is not an evaluation.<br>

### Few-Shot Prompting

**Definition:** Few-shot prompting includes a small set of input-output demonstrations in the context.<br>
**Why it matters:** Examples clarify label meanings, formatting, and desired behavior without updating model weights.<br>
**Interview answer:** “I select representative, correct examples, including boundary cases when context permits, and verify that ordering/content does not bias the result.”<br>
**Example:** Show one positive and one negative support message before classifying a new message.<br>
**Pitfall:** Bad examples teach the wrong pattern and consume context; prompt examples are not a replacement for a robust held-out test set.<br>

### Prompt Templates

**Definition:** A prompt template is a reusable instruction with named input variables.<br>
**Why it matters:** It improves consistency and makes it easier to version and test prompts.<br>
**Interview answer:** “I separate fixed instructions from variable content, escape or delimit untrusted input, and keep template changes under evaluation.”<br>
**Example:** `Summarize the following report: {report_text}` with a clear maximum length and audience.<br>
**Pitfall:** User content can imitate instructions; templating alone does not prevent prompt injection or unsafe tool use.<br>

### Structured Outputs

**Definition:** Structured output constrains or requests results in formats such as JSON or a typed schema.<br>
**Why it matters:** Machine-readable output can be integrated into downstream systems.<br>
**Interview answer:** “I use constrained generation where available, then parse and validate types, allowed values, and business rules in application code.”<br>
**Example:** Require `{ "priority": "low|medium|high", "reason": "string" }` and reject invalid enum values.<br>
**Pitfall:** Valid syntax does not imply factual correctness; never pass unvalidated model values directly into consequential actions.<br>

### Tool / Function Calling

**Definition:** Tool calling is a model-generated request for an application-defined operation with structured arguments.<br>
**Why it matters:** It connects language interfaces to search, calculators, or business systems.<br>
**Interview answer:** “The model proposes a call; my trusted application validates schema, authorization, scope, and user confirmation before executing it.”<br>
**Example:** A model requests `lookup_order(order_id)`, but application code first checks the signed-in user's access to that order.<br>
**Pitfall:** Never treat generated arguments or tool output as trusted; unrestricted tools create security and data-loss risks.<br>

### Prompt Evaluation

**Definition:** Prompt evaluation measures task behavior on a fixed, representative set of inputs.<br>
**Why it matters:** Prompt/model changes can improve one example while regressing another.<br>
**Interview answer:** “I version prompts and evaluate a holdout suite for accuracy, format compliance, safety, latency, and cost, with human review for nuanced outcomes.”<br>
**Example:** Track exact-label accuracy and JSON validity over a stratified test set of support messages.<br>
**Pitfall:** Handpicked examples and one-off LLM judges are unreliable; include adversarial and unanswerable cases.<br>

### Hugging Face Transformers

**Definition:** Transformers is a library for loading and running many pretrained Transformer models and tokenizers.<br>
**Why it matters:** It provides shared APIs for inference, training, and model configuration.<br>
**Interview answer:** “I load compatible tokenizer and model revisions, check task heads and model-card constraints, and profile device/memory use.”<br>
**Example:** Use a sequence-classification head for labels rather than assuming a text-generation checkpoint has that interface.<br>
**Pitfall:** Checkpoint code, license, dependencies, and remote-code settings require review; do not blindly load untrusted code.<br>

### LangChain

**Definition:** LangChain is an orchestration framework for composing model calls, prompts, tools, and application chains.<br>
**Why it matters:** It can accelerate integration and prototyping of multi-step LLM workflows.<br>
**Interview answer:** “I use framework abstractions when they reduce glue code, but inspect the actual prompts, tool permissions, retries, and traces.”<br>
**Example:** A chain can route a question to retrieval and pass selected context to a model.<br>
**Pitfall:** Abstraction layers can hide latency, prompts, and failure modes; pin versions and test behavior when components change.<br>

### LlamaIndex

**Definition:** LlamaIndex is a framework for connecting data sources, indexing content, and building retrieval/query workflows.<br>
**Why it matters:** It provides components for turning private or domain documents into model-accessible context.<br>
**Interview answer:** “I treat it as data/retrieval orchestration and still validate extraction, chunking, ACL filters, and retrieval quality end to end.”<br>
**Example:** Index document chunks with source metadata and retrieve candidates for a question.<br>
**Pitfall:** Framework defaults do not guarantee optimal chunking, freshness, permissions, or grounded responses.<br>

### Semantic Kernel

**Definition:** Semantic Kernel is an SDK for composing model interactions, plugins/functions, and orchestration in applications.<br>
**Why it matters:** It helps connect model capabilities to application services in supported language ecosystems.<br>
**Interview answer:** “I keep plugin execution behind application authorization and validation; the orchestration layer does not decide which user is permitted to act.”<br>
**Example:** A plugin exposes a read-only product lookup to answer a catalog question.<br>
**Pitfall:** Plugin descriptions are not access control; sensitive or mutating functions need explicit user and policy checks.<br>

### Model APIs

**Definition:** Model APIs expose hosted inference through network requests.<br>
**Why it matters:** They avoid operating model infrastructure and offer access to large hosted models.<br>
**Interview answer:** “I compare quality, latency, rate limits, data terms, region, cost, and vendor dependence, and build timeouts and fallback behavior.”<br>
**Example:** Send a prompt with an idempotency-aware request wrapper and record model/version and token usage.<br>
**Pitfall:** Network failures, service changes, retention policies, and costs must be planned; do not send secrets without approved controls.<br>

### Local Model Inference

**Definition:** Local inference runs model computation on controlled hardware rather than a hosted inference endpoint.<br>
**Why it matters:** It can improve deployment control, offline availability, and data locality.<br>
**Interview answer:** “Local hosting shifts responsibility to us for hardware, updates, access control, monitoring, and capacity; locality alone does not guarantee privacy.”<br>
**Example:** Serve a quantized model behind an internal authenticated API with request logging that redacts sensitive prompts.<br>
**Pitfall:** Hardware limits can raise latency; model files and dependencies still need provenance and security updates.<br>