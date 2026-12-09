Notes are prepared by Harshal Dhake

```text
15. RETRIEVAL-AUGMENTED GENERATION
│   │
│   ├── 15.1 RAG Fundamentals
│   │   ├── What is RAG?
│   │   ├── RAG vs Fine-Tuning
│   │   ├── Document Ingestion
│   │   ├── Text Chunking
│   │   ├── Embedding Models
│   │   └── Vector Representations
│   │
│   ├── 15.2 Retrieval
│   │   ├── Vector Search
│   │   ├── Semantic Search
│   │   ├── Keyword Search
│   │   ├── Hybrid Search
│   │   ├── Reranking
│   │   └── Metadata Filtering
│   │
│   ├── 15.3 Vector Databases
│   │   ├── FAISS
│   │   ├── Chroma
│   │   ├── Pinecone
│   │   ├── Weaviate
│   │   ├── Qdrant
│   │   └── Azure AI Search
│   │
│   └── 15.4 Advanced RAG
│       ├── Query Rewriting
│       ├── Multi-Query Retrieval
│       ├── Context Compression
│       ├── Grounded Generation
│       ├── Citation Generation
│       ├── RAG Evaluation
│       └── Retrieval Optimization
│
```

## RAG Pipeline and Evaluation

Retrieval-augmented generation (RAG) retrieves external content at question time and supplies selected passages to a generative model. It is useful when answers should reflect a controlled, updateable corpus. RAG improves access to evidence but cannot guarantee the evidence is relevant, current, complete, or correctly interpreted.

### 15.1 RAG Fundamentals

**What is RAG?** A RAG system combines an information retrieval stage with answer generation. The system should return “not enough evidence” when retrieval does not support an answer; prompting alone cannot reliably guarantee this, so validate evidence and define fallback behavior.

**RAG vs fine-tuning.** RAG can update knowledge by refreshing an index, offers source passages for citations, and avoids changing base model weights. Fine-tuning changes model behavior/parameters and may be useful for style, task format, or domain patterns. Fine-tuning is not a database update mechanism; RAG does not teach a model new behavioral skills. They can be combined. Compare total data, compute, maintenance, privacy, and evaluation costs.

**Document ingestion** loads source files, extracts text, normalizes structure, attaches metadata (source, page, date, access group), deduplicates, and indexes. Preserve source identifiers and versioning so answers can cite and trace content. OCR/extraction errors, stale documents, and ACL mistakes propagate downstream. Re-index or delete vectors when source permissions/content change.

**Text chunking** divides content into retrievable units. Small chunks are specific but may lose context; large chunks preserve context but dilute relevance and consume model context. Split on semantic structure (headings, paragraphs, tables) where possible; use overlap selectively. Keep page/section/source metadata and test alternative chunk sizes empirically. Chunk boundaries should not split definitions, table rows, or code examples arbitrarily.

**Embedding models** encode text into vectors for similarity search. Query and corpus vectors must be produced by compatible models and preprocessing; changing model/version usually requires re-embedding. Consider multilingual coverage, domain vocabulary, vector dimensions, license, latency, and data handling. An embedding score is a retrieval signal, not proof of relevance.

**Vector representations** are numeric vectors in a space where a trained similarity metric can bring related content closer. Cosine similarity, dot product, and Euclidean distance are common; index configuration must match the model's intended metric and normalization. Similarity scores are not generally calibrated probabilities.

### 15.2 Retrieval

- **Vector search** finds nearest document vectors, often with approximate-nearest-neighbor indexes for scale. Approximation trades some recall for speed/memory; tune candidate count and index parameters using judged queries.
- **Semantic search** uses embeddings to find conceptually related passages despite different wording. It may miss exact identifiers, rare terms, or negation and can return topically similar but non-answering text.
- **Keyword search** (for example, BM25) scores lexical overlap using term frequency and document rarity/length. It is strong for exact terms, names, error codes, and quotations, but weaker with synonyms or paraphrases.
- **Hybrid search** combines lexical and vector rankings/scores. Rank fusion (such as reciprocal rank fusion) avoids directly combining incomparable raw scores; weights and candidate depth should be validated on the corpus.
- **Reranking** scores query-candidate pairs with a more expensive model to reorder a retrieved shortlist. It often improves precision at the top but cannot recover a relevant passage never retrieved and adds latency.
- **Metadata filtering** restricts retrieval by fields such as date, product, language, or authorization. Apply access-control filters before content reaches the model; post-filtering alone can leak unauthorized passages in intermediate results.

### 15.3 Vector Databases

These are options rather than interchangeable guarantees; compare query semantics, filters, persistence, scaling, backups, access control, hosting, and operational costs.

- **FAISS** is a library for efficient similarity search and clustering, suitable for building local indexes. Persistence, metadata filtering, replication, and access control are application responsibilities.
- **Chroma** offers a developer-oriented vector store with collections and metadata. Verify deployment and persistence mode for production requirements.
- **Pinecone** is a managed vector database; evaluate its service limits, regions, pricing, and data policies against the workload.
- **Weaviate** provides vector search and schema/filter capabilities with deployment options; plan resource sizing and schema/index management.
- **Qdrant** offers vector search with payload filtering and self-managed or hosted deployment choices; understand index and storage configuration.
- **Azure AI Search** combines search capabilities, including lexical and vector retrieval, with Azure integrations. Configure identity, network, index fields, and filtering for the deployment.

For all choices, protect tenant boundaries, encrypt data, manage deletion/retention, and test index backup/rebuild. A vector store is an index, not automatically a source of truth.

### 15.4 Advanced RAG

**Query rewriting** transforms conversational or underspecified questions into a retrieval-friendly query while preserving intent and constraints. Keep the original question for answer generation and audit; rewriting can distort names, dates, or negation.

**Multi-query retrieval** creates several query variants (subquestions or paraphrases) and merges results. It can improve recall for ambiguous queries but increases latency, duplicate results, and noise. Deduplicate and rerank with a clear budget.

**Context compression** removes irrelevant passages or extracts focused spans to fit a context budget. Compression may discard qualifiers, exceptions, or provenance; retain original passage references and verify compressed evidence against source.

**Grounded generation** instructs the model to answer only from supplied evidence and distinguish supported facts from uncertainty. Grounding is an end-to-end property: relevant retrieval, clear source boundaries, model behavior, and post-generation checks all matter.

**Citation generation** should map each claim to the exact retrieved passage/source, not ask the model to invent URLs or page numbers. Store stable source IDs, offsets/pages, and text spans during ingestion. Validate that cited passages actually entail the associated claim; a plausible citation can still be irrelevant.

**RAG evaluation** separates retrieval and generation:

| Layer | Useful checks |
|---|---|
| Retrieval | Recall@k (is a relevant passage present?), precision@k, reciprocal rank, relevance judgments, ACL correctness |
| Answer | Correctness, completeness, faithfulness to retrieved context, abstention quality, citation precision/recall |
| System | Latency, token use/cost, availability, freshness, privacy and access-control tests |

Use representative questions with verified relevant passages and expected answers, plus unanswerable, ambiguous, stale-content, and adversarial cases. Human review remains important; automated LLM-judge scores can be inconsistent and should be calibrated against human judgments.

**Retrieval optimization.** Tune extraction, chunk boundaries, embedding model, hybrid weights, candidate count, filters, and reranking in controlled experiments. Diagnose each error: corpus missing/stale, extraction broken, chunking, query mismatch, ranking, or generation. Improve the failing stage instead of changing the prompt reflexively. Track index versions and rebuild when source or embedding model changes.

**Small end-to-end pattern (pseudocode):**

```text
question -> authorized hybrid retrieval(top 30)
          -> rerank and retain top 5 passages with source IDs
          -> generate answer from those passages only
          -> validate citations and output schema
          -> abstain or ask for clarification when evidence is weak
```

Common mistakes include assuming vector similarity equals answer relevance, ignoring document permissions, sending too many irrelevant chunks, citing whole documents without claim support, and evaluating only fluent answers while retrieval failures remain hidden.

## Topic-by-Topic Interview Notes

### What is RAG?

**Definition:** Retrieval-augmented generation retrieves external evidence and conditions a generative model on that evidence.<br>
**Why it matters:** It can ground answers in private or frequently updated sources without retraining model weights for every content change.<br>
**Interview answer:** “RAG is a retrieve-then-generate pipeline; answer quality depends on corpus coverage, retrieval relevance, context handling, and faithful generation.”<br>
**Example:** Retrieve the current return policy before answering a customer question about eligibility.<br>
**Pitfall:** RAG cannot answer from documents it fails to retrieve, and supplied text does not force the model to reason correctly.<br>

### RAG vs Fine-Tuning

**Definition:** RAG provides evidence at inference time; fine-tuning updates model parameters using task examples.<br>
**Why it matters:** The distinction determines how knowledge is updated, traced, and maintained.<br>
**Interview answer:** “I use RAG for changing facts and source-grounded answers, fine-tuning for repeated behavior or format; I may combine them when both are needed.”<br>
**Example:** Re-index a revised handbook for a policy update rather than fine-tune the LLM on the new paragraph.<br>
**Pitfall:** Fine-tuning does not guarantee precise factual recall, and RAG does not teach a model a new policy-following skill.<br>

### Document Ingestion

**Definition:** Ingestion extracts source content and metadata, normalizes it, and prepares records for indexing.<br>
**Why it matters:** Retrieval cannot recover information omitted or corrupted during extraction.<br>
**Interview answer:** “I preserve provenance, source version, access metadata, and extraction quality so every answer can be traced and permissions can be enforced.”<br>
**Example:** A PDF page becomes text chunks carrying document ID, page number, revision date, and ACL tags.<br>
**Pitfall:** OCR, hidden text, stale copies, and incorrect permissions cause silent errors; deletion and updates must propagate to the index.<br>

### Text Chunking

**Definition:** Chunking splits documents into smaller searchable passages.<br>
**Why it matters:** Retrieval granularity and model context are affected directly by chunk size and boundaries.<br>
**Interview answer:** “I preserve semantic units and source metadata, then test chunk size/overlap against retrieval relevance and answer quality.”<br>
**Example:** Split an FAQ by question-answer pair rather than cutting at arbitrary character counts.<br>
**Pitfall:** Tiny chunks lose context; huge chunks dilute relevance; overlap inflates index size and can return duplicates.<br>

### Embedding Models

**Definition:** An embedding model maps text into dense vectors used to compare semantic representations.<br>
**Why it matters:** The model shapes which paraphrases, terms, and language varieties are close in the retrieval space.<br>
**Interview answer:** “I select using judged retrieval queries, verify query/document compatibility, and re-embed the corpus when the model changes.”<br>
**Example:** Embed both a policy passage and query “Can I return this?” using the same model before nearest-neighbor search.<br>
**Pitfall:** Embedding similarity is not a relevance probability; domain mismatch, language coverage, cost, and licensing need assessment.<br>

### Vector Representations

**Definition:** Vector representations encode each chunk as coordinates in a learned embedding space.<br>
**Why it matters:** They enable nearest-neighbor retrieval and semantic clustering.<br>
**Interview answer:** “I configure cosine, dot-product, or Euclidean distance consistently with the embedding model and normalization convention.”<br>
**Worked example:** If normalized vectors have dot product 0.9, their cosine similarity is 0.9—not a 90% chance of relevance.<br>
**Pitfall:** Different embedding versions have incompatible spaces, and approximate search may trade recall for speed.<br>

### Vector Search

**Definition:** Vector search retrieves indexed vectors nearest to a query vector under a selected distance metric.<br>
**Why it matters:** It finds semantically related text even when query and source use different words.<br>
**Interview answer:** “I retrieve a candidate set with an ANN index, tune recall/latency, and evaluate whether the top passages actually answer the queries.”<br>
**Example:** Search `top_k=20`, then assess whether a relevant policy passage appears among those candidates.<br>
**Pitfall:** Approximate neighbors, wrong normalization, stale embeddings, and unrelated semantic neighbors reduce recall or precision.<br>

### Semantic Search

**Definition:** Semantic search ranks results by meaning-oriented representations rather than exact term overlap alone.<br>
**Why it matters:** It supports natural-language questions and paraphrase matching.<br>
**Interview answer:** “Semantic search helps with synonyms, but I retain lexical signals for exact identifiers and validate relevance with task-specific judgments.”<br>
**Example:** “laptop won't power on” may retrieve a document titled “Troubleshooting a device that fails to start.”<br>
**Pitfall:** Semantically similar content may not answer the specific question; negation, dates, and rare names can be missed.<br>

### Keyword Search

**Definition:** Keyword search ranks documents using token matching and term statistics, commonly BM25-like scoring.<br>
**Why it matters:** It performs well for exact names, codes, quoted phrases, and identifiers.<br>
**Interview answer:** “Lexical retrieval is a strong complement to vector search because exact terms can matter more than broad semantic similarity.”<br>
**Example:** Searching error code `E1042` should find the exact troubleshooting entry even if embeddings deem another passage more semantically similar.<br>
**Pitfall:** Synonyms, paraphrases, spelling variants, and morphology can reduce matches; analyze tokenization and indexing.<br>

### Hybrid Search

**Definition:** Hybrid search combines lexical and vector retrieval signals.<br>
**Why it matters:** It can balance exact-match precision with semantic recall.<br>
**Interview answer:** “I combine rankings with a validated method such as reciprocal rank fusion rather than assuming raw BM25 and cosine scores share a scale.”<br>
**Worked example:** A passage ranked 1st lexically and 4th semantically can remain a strong fused candidate even if scores differ numerically.<br>
**Pitfall:** Poor weights or candidate limits can suppress one signal; tune on representative queries and evaluate each stage.<br>

### Reranking

**Definition:** Reranking applies a more expressive query-document scorer to reorder an initial retrieval shortlist.<br>
**Why it matters:** It can improve top-result precision without applying expensive scoring to the full corpus.<br>
**Interview answer:** “A reranker refines candidates, but it cannot recover relevant passages outside the candidate set; I measure its gain and latency.”<br>
**Example:** Retrieve 50 candidates cheaply, then use a cross-encoder to select the best 5 for generation.<br>
**Pitfall:** Increased latency/cost, context truncation, and domain mismatch can erase the benefit.<br>

### Metadata Filtering

**Definition:** Metadata filtering restricts retrieval by structured attributes such as tenant, date, product, or access group.<br>
**Why it matters:** Filters enforce scope and improve relevance before evidence is sent to generation.<br>
**Interview answer:** “Authorization filters must be applied at retrieval using trusted identity context; I do not depend on the LLM to ignore unauthorized passages.”<br>
**Example:** Add a server-derived tenant filter to every vector query for a multi-tenant knowledge base.<br>
**Pitfall:** User-controlled filters can be bypassed; metadata may be stale, and post-filtering can expose data in logs or intermediate context.<br>

### FAISS

**Definition:** FAISS is a library for similarity search and clustering over dense vectors.<br>
**Why it matters:** It offers local index choices for efficient nearest-neighbor search.<br>
**Interview answer:** “FAISS provides vector indexing primitives; the application must handle document metadata, persistence, updates, access control, and service operations.”<br>
**Example:** Build an index for vectors and use it to retrieve nearest chunk IDs for a query.<br>
**Pitfall:** Index type trades memory, build time, and recall; FAISS alone is not a complete managed document platform.<br>

### Chroma

**Definition:** Chroma is a vector database/tooling option for storing embeddings, documents, and metadata.<br>
**Why it matters:** It supports quick development of semantic retrieval workflows.<br>
**Interview answer:** “I verify persistence, filtering, deployment, backup, and scaling modes before using a development setup in production.”<br>
**Example:** Store a chunk's embedding together with source ID and page metadata in a collection.<br>
**Pitfall:** Development convenience does not settle access-control, durability, or multi-tenant design requirements.<br>

### Pinecone

**Definition:** Pinecone is a managed vector database service.<br>
**Why it matters:** A managed service can reduce operational work for vector indexing and availability.<br>
**Interview answer:** “I assess hosted region, service limits, filtering, pricing, integration, and data-processing terms against workload requirements.”<br>
**Example:** Upsert vectors with IDs and metadata, then query with a namespace or filter appropriate to the tenant design.<br>
**Pitfall:** Managed does not mean automatically compliant, inexpensive, or portable; plan export and vendor-dependency options.<br>

### Weaviate

**Definition:** Weaviate is a vector database with schema, metadata, and search capabilities.<br>
**Why it matters:** It can combine vector and structured retrieval in self-managed or hosted deployments.<br>
**Interview answer:** “I match schema and indexing configuration to the corpus, then benchmark filters and retrieval on production-like data.”<br>
**Example:** Store product description vectors with category and locale properties for filtered retrieval.<br>
**Pitfall:** Index configuration and resource sizing affect performance; database choice does not solve chunking or relevance quality.<br>

### Qdrant

**Definition:** Qdrant is a vector search engine/database with payload filtering and deployment options.<br>
**Why it matters:** It supports vector retrieval with structured constraints and scalable indexing choices.<br>
**Interview answer:** “I validate payload indexes, vector metric, persistence, replication, and filter performance for the expected query patterns.”<br>
**Example:** Restrict nearest-neighbor search to chunks with `language = "en"` and an authorized collection.<br>
**Pitfall:** Incorrect filter/index planning harms latency; secure network and credentials independently of vector relevance.<br>

### Azure AI Search

**Definition:** Azure AI Search is a managed search service with lexical, vector, and hybrid retrieval capabilities.<br>
**Why it matters:** It integrates search/indexing with Azure identity and application infrastructure.<br>
**Interview answer:** “I design index fields, vector configuration, semantic/lexical query flow, identity, network boundaries, and ACL filtering together.”<br>
**Example:** Query a vector field plus lexical text with a filter for permitted document IDs.<br>
**Pitfall:** Service features and limits vary by configuration/region; validate deployment cost, access, and index freshness.<br>

### Query Rewriting

**Definition:** Query rewriting transforms a user question into a retrieval-oriented query while aiming to preserve intent.<br>
**Why it matters:** It can resolve pronouns, conversational context, or terminology mismatch before search.<br>
**Interview answer:** “I keep the original query, inspect the rewrite, and test that names, negation, and date constraints survive unchanged.”<br>
**Example:** Rewrite “What about the second plan?” using conversation context as “What is the cancellation policy for Plan B?”<br>
**Pitfall:** Rewrites can invent assumptions or alter constraints; use original question when generating the final response.<br>

### Multi-Query Retrieval

**Definition:** Multi-query retrieval issues several related queries and merges the resulting candidate lists.<br>
**Why it matters:** Query variants can improve recall for ambiguous wording or multi-part questions.<br>
**Interview answer:** “I generate a bounded number of variants, deduplicate results, and measure recall gain against added cost and noise.”<br>
**Example:** Search a maintenance question using both the user phrasing and the product's official error-code terminology.<br>
**Pitfall:** More queries amplify irrelevant results and latency; retrieval breadth still needs reranking and evidence checks.<br>

### Context Compression

**Definition:** Context compression selects or condenses retrieved material to fit the model's input budget.<br>
**Why it matters:** It reduces token cost and focuses generation on answer-bearing evidence.<br>
**Interview answer:** “I preserve qualifiers, source IDs, and surrounding context, and verify compressed evidence against original passages.”<br>
**Example:** Keep the paragraph stating a return window and its exception instead of sending a whole handbook chapter.<br>
**Pitfall:** Compression can drop exceptions or negate conditions; lossy summaries should not replace evidence provenance.<br>

### Grounded Generation

**Definition:** Grounded generation produces an answer constrained by retrieved evidence and communicates uncertainty when support is absent.<br>
**Why it matters:** It reduces unsupported claims in knowledge-intensive applications.<br>
**Interview answer:** “Grounding is end-to-end: retrieval must find evidence, the prompt must delimit it, and the answer must be checked for support.”<br>
**Example:** If the documents state a deadline but not eligibility, answer the deadline and explicitly say eligibility is not established.<br>
**Pitfall:** A ‘use only context’ instruction is not a proof; contradictory or stale evidence requires conflict handling.<br>

### Citation Generation

**Definition:** Citation generation links answer claims to specific source passages and stable references.<br>
**Why it matters:** It allows users and auditors to verify where an answer came from.<br>
**Interview answer:** “I attach citation IDs during retrieval and validate claim-to-passage support instead of asking the model to fabricate a source reference.”<br>
**Example:** Cite a page and paragraph identifier associated with the passage that supports a stated policy date.<br>
**Pitfall:** Correct source but irrelevant passage is still a bad citation; preserve page/offset through extraction and chunking.<br>

### RAG Evaluation

**Definition:** RAG evaluation measures retrieval quality, answer quality, citations, system behavior, and operational cost.<br>
**Why it matters:** It isolates whether a failure came from missing evidence, poor ranking, or generation.<br>
**Interview answer:** “I separately score Recall@k/relevance, answer correctness/faithfulness, citation support, abstention, latency, and cost on a reviewed test set.”<br>
**Example:** If answer is wrong and gold evidence is absent from top-k, fix ingestion/retrieval before changing generation.<br>
**Pitfall:** LLM judges can be inconsistent; use human-labeled examples, unanswerable cases, permission tests, and versioned evaluations.<br>

### Retrieval Optimization

**Definition:** Retrieval optimization improves candidate discovery and ranking through changes to ingestion, chunking, representations, indexes, filters, and reranking.<br>
**Why it matters:** Better evidence often improves answer quality more reliably than prompt-only changes.<br>
**Interview answer:** “I categorize misses—source absent, extraction, chunk boundary, query, rank, filter—and run controlled ablations to find the bottleneck.”<br>
**Example:** Increasing top-k may improve recall but also increase noise; reranking can then improve precision among the larger candidate pool.<br>
**Pitfall:** Optimizing a single metric can increase latency or security risk; monitor freshness, ACL correctness, and end-to-end utility.<br>