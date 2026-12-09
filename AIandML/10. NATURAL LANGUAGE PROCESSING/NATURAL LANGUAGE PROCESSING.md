Notes are prepared by Harshal Dhake

```text
10. NATURAL LANGUAGE PROCESSING
│   │
│   ├── 10.1 NLP Fundamentals
│   │   ├── Text Cleaning
│   │   ├── Tokenization
│   │   ├── Stop Words
│   │   ├── Stemming
│   │   ├── Lemmatization
│   │   └── Text Classification
│   │
│   ├── 10.2 Text Representation
│   │   ├── Bag of Words
│   │   ├── TF-IDF
│   │   ├── Word2Vec
│   │   ├── GloVe
│   │   └── Embeddings
│   │
│   ├── 10.3 Advanced NLP
│   │   ├── Named Entity Recognition
│   │   ├── Sentiment Analysis
│   │   ├── Attention Mechanism
│   │   ├── Transformers
│   │   ├── BERT
│   │   └── Sequence-to-Sequence Models
│   │
│   └── 10.4 NLP Tools
│       ├── NLTK
│       ├── spaCy
│       ├── Hugging Face
│       └── Sentence Transformers
│
```

## From Text to Language Models

Natural language processing (NLP) builds systems that analyze or generate human language. Begin by specifying the unit (token, sentence, document, or conversation), task, labels, and evaluation population. Preserve raw text and make preprocessing reproducible: a normalization step that removes negation or changes identifiers can destroy precisely the signal the model needs.

### 10.1 NLP Fundamentals

**Text cleaning** may standardize Unicode, whitespace, casing, or markup. Keep transformations task-specific: lowercasing can help search but erase distinctions in names/acronyms; stripping punctuation can change meaning (`?`, decimals, emoticons); HTML removal should preserve useful text and boundaries. Avoid cleaning validation/test data differently from training.

**Tokenization** maps text to units. Word tokenizers split on language-specific rules; subword tokenizers (BPE/WordPiece/SentencePiece) handle rare words by composing smaller pieces; character tokenization handles arbitrary strings but produces longer sequences. The model's tokenizer and vocabulary must match its pretrained weights. Token boundaries are not always words and one visible word may produce several tokens.

**Stop words** are frequent function words such as “the.” Removing them can reduce sparse feature size in some retrieval/classification pipelines, but can reverse sentiment (“not useful”), remove grammatical signals, and damage phrase matching. Modern neural models generally learn which frequent tokens matter; do not remove them automatically.

**Stemming** crudely chops affixes (`connected`, `connecting` may reduce to a common stem); it is fast but can yield non-words. **Lemmatization** uses vocabulary and often part-of-speech context to return a canonical lemma (`was` → `be`); it is more linguistically informed and costlier. Neither is universally helpful for Transformer inputs.

**Text classification** assigns labels to a span, such as topic, intent, or spam. A practical pipeline includes a simple baseline (majority class or TF-IDF + logistic regression), a split that avoids duplicate/user leakage, class-aware metrics, and error review. For multi-label classification, labels are not mutually exclusive and per-label thresholds may be needed. Probability calibration and label definitions matter when predictions drive decisions.

### 10.2 Text Representation

- **Bag of Words (BoW)** represents a document by token counts (or binary occurrence). It is interpretable and efficient, but mostly ignores order and semantics: “dog bites man” and “man bites dog” share counts. N-grams add limited local order at the cost of a larger sparse vocabulary.
- **TF-IDF** weights term \(t\) in document \(d\), commonly \(tf(t,d)\log(N/df(t))\), where \(N\) is the corpus size and \(df(t)\) the number of documents containing \(t\). Common terms are downweighted. Fit the vocabulary and IDF on training documents only; TF-IDF remains lexical and may miss synonyms.
- **Word2Vec** learns word vectors via skip-gram (predict context from a word) or CBOW (predict a word from context). Similar contexts tend to yield nearby vectors. Standard Word2Vec gives one vector per word, so “bank” has one representation across senses; out-of-vocabulary items are a limitation.
- **GloVe** learns vectors from global word co-occurrence statistics, complementing Word2Vec's local prediction objective. Pretrained vectors can transfer useful patterns, but may encode corpus bias and may not fit a specialized domain.
- **Embeddings** map tokens, sentences, or documents to dense vectors. Contextual models generate token representations depending on surrounding text; sentence embedding models aim for meaningful whole-text geometry. Similarity commonly uses cosine \(u\cdot v/(||u||||v||)\), but vector normalization and the model's training objective affect its meaning. An embedding is not a guaranteed semantic truth or a probability.

### 10.3 Advanced NLP

**Named entity recognition (NER)** locates and classifies spans such as person, organization, location, and date. BIO tagging (`B-ORG`, `I-ORG`, `O`) is common. Boundary errors and domain-specific entities are frequent; evaluate span-level precision/recall/F1 rather than only token accuracy. Personal names and medical entities require privacy-aware handling.

**Sentiment analysis** predicts polarity (or finer emotions/aspects). Negation, irony, mixed sentiment, domain vocabulary, and quoted speech are difficult cases. Document-level sentiment may hide an opinion about a specific product feature; aspect-based sentiment pairs an aspect with its sentiment. Validate across demographic and domain slices.

**Attention** computes relevance-weighted combinations of value vectors using query-key compatibility. In scaled dot-product attention, \(\mathrm{softmax}(QK^\top/\sqrt{d_k})V\) forms a weighted output. Multi-head attention learns several relation patterns. Attention weights can help inspect model behavior but are not, by themselves, a faithful causal explanation.

**Transformers** stack attention and feed-forward blocks with residual connections and normalization. Positional encodings/information represent order. Self-attention can relate distant tokens in parallel, but standard full attention has \(O(n^2)\) interactions in sequence length; context length also consumes memory and compute.

**BERT** is a bidirectional Transformer encoder pretrained with objectives such as masked-language modeling. It produces contextual representations and is commonly fine-tuned for classification, token labeling, and extractive QA. BERT is not inherently a free-form text generator; encoder-decoder or decoder-only architectures are typical for generation. A [CLS]-style pooled representation is model-specific, not universally optimal.

**Sequence-to-sequence (seq2seq)** models map an input sequence to an output sequence, for example translation or summarization. Encoder-decoder Transformers encode source context and autoregressively decode outputs. Teacher forcing trains with gold prior tokens, while inference feeds generated tokens; this mismatch can cause exposure bias. Evaluate task quality and factuality, not only fluency.

### 10.4 NLP Tools

**NLTK** is useful for teaching, corpus access, and classical tokenization/stemming utilities. **spaCy** provides efficient tokenization, linguistic pipelines, entity recognition, and deployment-friendly components; model quality depends on language and domain. **Hugging Face** offers Transformers, tokenizers, datasets, and model distribution; check each model's license, data requirements, tokenizer, and intended use. **Sentence Transformers** supplies sentence/document embedding models and similarity utilities useful for semantic search, clustering, and duplicate detection.

**Worked baseline (scikit-learn):**

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

classifier = make_pipeline(
    TfidfVectorizer(ngram_range=(1, 2), min_df=2),
    LogisticRegression(max_iter=1000, class_weight="balanced"),
)
classifier.fit(train_texts, train_labels)
predictions = classifier.predict(test_texts)
```

`train_texts` and `test_texts` must be split before fitting; the pipeline ensures vocabulary/IDF are learned on training folds during cross-validation. `class_weight="balanced"` is one option, not a substitute for selecting metrics and reviewing threshold tradeoffs.

**Common mistakes:** applying generic cleaning that removes meaning; splitting sentences from the same source across train and test; using accuracy for imbalanced labels; confusing embedding similarity with entailment; and treating one benchmark score as evidence of broad language competence.

## Topic-by-Topic Interview Notes

### Text Cleaning

**Definition:** Text cleaning normalizes or removes unwanted artifacts while preparing text for a model.<br>
**Why it matters:** HTML, inconsistent Unicode, duplicated whitespace, and boilerplate can add noise; careless changes can erase meaning.<br>
**Interview answer:** “I inspect examples first, preserve the raw source, and apply only transformations justified by the task, such as normalizing whitespace without deleting negation.”<br>
**Example:** Normalize repeated spaces and Unicode to a consistent form, while keeping punctuation needed for sentiment or code.<br>
**Pitfall:** Do not use the same aggressive cleaning recipe for every language/task; transformations should be identical at training and inference.<br>

### Tokenization

**Definition:** Tokenization divides text into model units such as words, subwords, characters, or bytes.<br>
**Why it matters:** Token boundaries determine vocabulary, sequence length, and the units the model learns or processes.<br>
**Interview answer:** “I use the tokenizer paired with the pretrained checkpoint because the token IDs are meaningful only with its vocabulary and conventions.”<br>
**Example:** A subword tokenizer may split an uncommon word into a frequent stem plus suffix rather than produce an unknown whole-word token.<br>
**Pitfall:** Token is not synonymous with word; truncating to a token limit can cut off critical content or change labels.<br>

### Stop Words

**Definition:** Stop words are frequent terms often removed in selected classical NLP pipelines.<br>
**Why it matters:** Removing them can reduce a sparse vocabulary, but their grammatical roles may be meaningful.<br>
**Interview answer:** “I treat stop-word removal as an experiment, not a default; for sentiment, ‘not’ must remain, while a bag-of-words retrieval task may benefit from selective filtering.”<br>
**Example:** Removing “not” from “not safe” reverses the apparent meaning.<br>
**Pitfall:** A language-independent stop list can exclude domain-specific terms and performs poorly for languages with different morphology.<br>

### Stemming

**Definition:** Stemming heuristically removes prefixes/suffixes to reduce related forms to a stem.<br>
**Why it matters:** It can consolidate vocabulary and improve some keyword matching systems at low computational cost.<br>
**Interview answer:** “Stemming is a fast morphological shortcut; I accept non-word stems only when the downstream retrieval or classification result improves.”<br>
**Example:** An English stemmer may map “connected” and “connecting” to a common shortened form.<br>
**Pitfall:** It can over-stem unrelated words or under-stem related words; it is not grammatical analysis.<br>

### Lemmatization

**Definition:** Lemmatization maps an inflected word to a dictionary lemma, often using part of speech.<br>
**Why it matters:** It can normalize inflections more precisely for lexical analysis and search.<br>
**Interview answer:** “Unlike suffix chopping, lemmatization uses linguistic information; I use it when the task benefits from canonical forms and the added processing is justified.”<br>
**Example:** With context, “was” can lemmatize to “be,” while “better” can map to “good.”<br>
**Pitfall:** Without correct language/POS context it may return the wrong form; pretrained subword models generally should receive their expected raw text.<br>

### Text Classification

**Definition:** Text classification assigns one or more labels to a text span.<br>
**Why it matters:** It supports triage, moderation, intent routing, topic detection, and many other applications.<br>
**Interview answer:** “I define label boundaries, compare a TF-IDF baseline with a contextual model, use a split that prevents source/user leakage, and report class-specific metrics.”<br>
**Worked example:** A complaint can be multi-label (`billing` and `refund`); that differs from choosing exactly one class with softmax.<br>
**Pitfall:** Label ambiguity and class imbalance can dominate architecture choice; select thresholds using validation data and examine subgroup errors.<br>

### Bag of Words

**Definition:** Bag of Words represents a document by token counts or presence, disregarding most order.<br>
**Why it matters:** It is a fast, strong baseline and its terms are easy to inspect.<br>
**Interview answer:** “BoW captures lexical evidence but not meaning or long-range order; n-grams add local phrase information at vocabulary cost.”<br>
**Worked example:** With vocabulary `[cat, dog]`, “cat cat” maps to `[2,0]`; “cat dog” maps to `[1,1]`.<br>
**Pitfall:** Identical counts can correspond to opposite meanings; vocabulary and IDF must be learned only from training folds.<br>

### TF-IDF

**Definition:** Term frequency-inverse document frequency weights terms by their occurrence in a document and rarity across a corpus.<br>
**Why it matters:** It downweights ubiquitous terms and is an efficient basis for text retrieval and linear classification.<br>
**Interview answer:** “TF-IDF emphasizes terms that are frequent in this document but not everywhere in the corpus; it remains a lexical method, not a semantic embedding.”<br>
**Worked example:** A word appearing in one of 100 documents gets more IDF weight than one appearing in 90 of 100.<br>
**Pitfall:** Refit only on training data; rare spelling variants and synonyms may still fail to match.<br>

### Word2Vec

**Definition:** Word2Vec learns a dense vector per vocabulary word using local context prediction (skip-gram or CBOW).<br>
**Why it matters:** It captures distributional similarity and provides compact features compared with sparse one-hot vectors.<br>
**Interview answer:** “Skip-gram predicts surrounding words from a center word; CBOW predicts the center from context. Static vectors cannot represent different senses contextually.”<br>
**Example:** A learned space may put “doctor” near “nurse” because they occur in related contexts.<br>
**Pitfall:** Similarity reflects training-corpus co-occurrence and bias; rare/OOV words and polysemy are weaknesses.<br>

### GloVe

**Definition:** GloVe learns word vectors from global word-word co-occurrence statistics.<br>
**Why it matters:** Pretrained GloVe vectors can provide useful lexical relationships for small supervised datasets.<br>
**Interview answer:** “GloVe uses a global co-occurrence objective, while Word2Vec uses a local prediction objective; either may be useful depending on corpus and task.”<br>
**Example:** Vectors can encode directional relations such as city-country associations, although such arithmetic is approximate.<br>
**Pitfall:** Static vocabulary and training-domain bias remain; pretrained weights do not guarantee fairness or domain fit.<br>

### Embeddings

**Definition:** An embedding maps a token, sentence, or document to a dense vector representation.<br>
**Why it matters:** Vector representations enable similarity search, clustering, and learned features for downstream tasks.<br>
**Interview answer:** “I choose an embedding model trained for the intended comparison and verify retrieval on judged examples; cosine proximity is not a calibrated probability.”<br>
**Worked example:** For normalized \(u=(1,0)\), \(v=(0.8,0.6)\), cosine similarity is \(0.8\).<br>
**Pitfall:** Different models or versions produce incompatible spaces; a generic embedding can rank topical neighbors rather than answer-bearing passages.<br>

### Named Entity Recognition

**Definition:** NER identifies spans of text and assigns entity types such as person, organization, location, or date.<br>
**Why it matters:** It extracts structured fields from unstructured text for search, analytics, or workflow automation.<br>
**Interview answer:** “NER is a span-labeling task, so I evaluate exact entity boundaries and types, not only token accuracy, and adapt labels to the domain.”<br>
**Example:** In “Mira joined Northwind in May,” spans may be `Mira/PERSON`, `Northwind/ORG`, and `May/DATE`.<br>
**Pitfall:** Nested entities, ambiguous names, domain-specific labels, and annotation disagreement complicate evaluation; protect personal data.<br>

### Sentiment Analysis

**Definition:** Sentiment analysis estimates polarity, emotion, or opinion toward a text or an aspect.<br>
**Why it matters:** It summarizes feedback but can be used incorrectly if sentiment is mistaken for objective quality.<br>
**Interview answer:** “I clarify whether the label is document polarity, emotion, or aspect sentiment, then test sarcasm, negation, and domain vocabulary.”<br>
**Example:** “The camera is excellent, but the battery is awful” has opposite sentiment for two aspects.<br>
**Pitfall:** Sarcasm, quotations, mixed opinion, and demographic/language shift can produce confident errors.<br>

### Attention Mechanism

**Definition:** Attention forms weighted combinations of values based on compatibility between query and key representations.<br>
**Why it matters:** It lets a model use relevant context from other sequence positions rather than compressing everything into one fixed vector.<br>
**Interview answer:** “Scaled dot-product attention computes softmax of query-key scores divided by \(\sqrt{d_k}\), then applies those weights to values.”<br>
**Worked example:** If attention weights are `[0.8, 0.2]`, the output is \(0.8v_1+0.2v_2\).<br>
**Pitfall:** Attention weights are not guaranteed explanations; standard full attention has quadratic pairwise cost in sequence length.<br>

### Transformers

**Definition:** A Transformer stacks attention and feed-forward layers, residual connections, normalization, and positional information.<br>
**Why it matters:** It models contextual relationships in parallel and underpins modern NLP architectures.<br>
**Interview answer:** “Self-attention connects positions; positional signals encode order, and masks control which positions can interact. Full attention scales quadratically with sequence length.”<br>
**Example:** A causal mask prevents the token at position \(t\) from reading tokens after \(t\) during next-token training.<br>
**Pitfall:** Long-context inputs cost more and can still be ignored; attention is not the same as explicit reasoning or retrieval.<br>

### BERT

**Definition:** BERT is a bidirectional Transformer encoder pretrained with masked-token and related language objectives.<br>
**Why it matters:** It provides contextual representations that can be fine-tuned for classification, entity tagging, and extractive QA.<br>
**Interview answer:** “BERT reads context on both sides of a masked token, which is useful for understanding; its encoder is not designed as an autoregressive text generator.”<br>
**Example:** Fine-tune a classification head over a pooled representation for a sentiment label.<br>
**Pitfall:** Tokenizer/model mismatch, long-sequence truncation, and using a generic checkpoint outside its language/domain reduce performance.<br>

### Sequence-to-Sequence Models

**Definition:** A seq2seq model encodes an input sequence and generates a target sequence, often with an encoder-decoder architecture.<br>
**Why it matters:** It supports translation, summarization, and structured text transformation where input and output lengths differ.<br>
**Interview answer:** “The encoder represents source context and the decoder predicts output tokens autoregressively; I evaluate both content accuracy and generation behavior.”<br>
**Example:** A translation model maps a source sentence to a target-language token sequence.<br>
**Pitfall:** Teacher forcing trains with gold prior tokens while inference uses generated tokens, creating exposure bias; outputs may omit or invent information.<br>

### NLTK

**Definition:** NLTK is a Python toolkit for language-processing utilities, corpora, and educational algorithms.<br>
**Why it matters:** It is useful for learning tokenization, stemming, tagging, and classical text workflows.<br>
**Interview answer:** “I reach for NLTK for exploratory or pedagogical processing, but benchmark and package the exact tokenizer/resources needed in production.”<br>
**Example:** A stemmer can normalize inflected terms before a small keyword search experiment.<br>
**Pitfall:** Downloaded corpora/models and defaults can vary; resource availability and multilingual behavior need explicit validation.<br>

### spaCy

**Definition:** spaCy is a production-oriented NLP library with tokenization, linguistic pipelines, and trained components.<br>
**Why it matters:** It supports efficient entity extraction and pipeline integration for many languages.<br>
**Interview answer:** “I use spaCy when I need a fast, maintainable pipeline with tokens, lemmas, or NER, while checking the language model's domain fit.”<br>
**Example:** A pipeline can turn a sentence into tokens and entity spans with labels.<br>
**Pitfall:** The library alone does not provide every language model; package versions and pipeline models must be deployed together.<br>

### Hugging Face

**Definition:** Hugging Face provides libraries and repositories for pretrained models, tokenizers, datasets, and evaluation tooling.<br>
**Why it matters:** It accelerates checkpoint discovery, fine-tuning, and reproducible model loading.<br>
**Interview answer:** “I verify the model card, license, tokenizer, intended use, and dependency versions before using a checkpoint; I pin a revision for repeatability.”<br>
**Example:** Load a tokenizer and classifier from the same model identifier, then pass tokenized batches to the model.<br>
**Pitfall:** A public checkpoint is not automatically safe, licensed for every use, or compatible with arbitrary inputs.<br>

### Sentence Transformers

**Definition:** Sentence Transformers is a toolkit and model family for producing sentence/document embeddings optimized for similarity or retrieval.<br>
**Why it matters:** It makes semantic search and clustering accessible without training a full embedding model from scratch.<br>
**Interview answer:** “I select a model trained for the target language and task, embed both corpus and queries consistently, and evaluate Recall@k or judged relevance.”<br>
**Example:** Encode two paraphrases and compare normalized vectors by cosine similarity.<br>
**Pitfall:** Similarity does not guarantee entailment or answer completeness; changing model versions generally requires rebuilding the index.<br>