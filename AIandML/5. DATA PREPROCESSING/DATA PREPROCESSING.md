Notes are prepared by Harshal Dhake

```text
5. DATA PREPROCESSING
│   │
│   ├── 5.1 Data Collection
│   │   ├── Structured Data
│   │   ├── Unstructured Data
│   │   ├── Databases
│   │   ├── APIs
│   │   └── Data Labeling
│   │
│   ├── 5.2 Data Cleaning
│   │   ├── Missing Values
│   │   ├── Duplicate Data
│   │   ├── Outlier Detection
│   │   ├── Data Validation
│   │   └── Handling Imbalanced Data
│   │
│   ├── 5.3 Feature Engineering
│   │   ├── Feature Selection
│   │   ├── Feature Extraction
│   │   ├── One-Hot Encoding
│   │   ├── Ordinal Encoding
│   │   ├── Normalization
│   │   ├── Standardization
│   │   └── Dimensionality Reduction
│   │
│   └── 5.4 Data Preparation
│       ├── Train-Test Split
│       ├── Cross Validation
│       ├── Stratified Sampling
│       ├── Data Leakage Prevention
│       └── Preprocessing Pipelines
│
```

Preprocessing converts source data into reliable inputs and targets while preserving the meaning needed at prediction time. It is not a one-time cosmetic cleanup: decisions must be reproducible, learned only from training data, and monitored as source data changes.

## 5.1 Data Collection

### Structured Data

Structured data follows a defined schema, commonly rows and typed columns in a relational table or CSV. Each row should have a well-defined unit of observation and keys that support joins.

**Example:** One row per customer per billing month is not equivalent to one row per customer. Document units, allowed values, null meaning, timezone, and grain before modeling.

**Why it matters:** The grain controls aggregation, leakage risk, and the statistical unit. An ambiguous row definition can make every later metric misleading.

**Interview-ready explanation:**
> Structured data has a declared organization and schema, but I still verify the grain, types, units, keys, and null semantics. I define what one row represents before joining or modeling because one customer and one customer-month are different prediction examples.

**Example check:** Assert uniqueness of `(customer_id, billing_month)` if that pair defines a record; separately check whether all expected months are present.

### Unstructured Data

Unstructured data includes free text, images, audio, video, and documents that do not fit a simple fixed-column schema. It often needs parsing, annotation, and domain-specific representations before model input.

Keep metadata such as language, capture time, source, and consent where relevant. Avoid assuming that a file extension guarantees format or safety; validate content, size, and provenance.

**Why/when:** Text, images, and audio contain valuable signals but need modality-specific parsing, annotation, and quality checks before they can be used as features.

**Interview-ready explanation:**
> Unstructured data lacks a single simple tabular schema, not all structure. I preserve useful metadata and provenance, validate file contents, and define a representation such as tokens, embeddings, or image tensors. I also check rights and consent before using it.

**Pitfalls:** OCR errors, image duplicates, language imbalance, and recording conditions can create spurious signals. Keep train/test splits grouped by source or entity when near-duplicates might cross partitions.

**Example:** For product photos, validate image dimensions and color mode, retain product ID and capture source, detect duplicate images, and split by product so alternate photos of one product cannot appear in both train and test.

### Databases

Databases are structured stores queried through SQL or database-specific interfaces. Extract only the required fields, use stable keys, define snapshot time, and record query logic so training data can be recreated.

Joins can multiply rows when keys are not unique; check row counts and join cardinality. Use read-only credentials for extraction where possible and follow privacy and retention rules.

**Why/when:** Databases provide authoritative, queryable records and are often preferable to copying entire tables into ad hoc files.

**Interview-ready explanation:**
> I query only needed columns and rows, define the extraction snapshot and event-time cutoff, and validate join keys and row counts. Reproducible ML data requires the query and source snapshot to be versioned, not just the final CSV.

**Example:** For a transaction-level target, joining customer demographics should be many-to-one. Enforce or verify that relationship so one transaction does not appear multiple times.

### APIs

APIs provide data through request/response interfaces. Collection code should handle authentication, pagination, rate limits, timeouts, retries, and schema evolution.

Save retrieval timestamps and source identifiers. Treat the response as untrusted input and validate it. Do not expose API keys in notebooks, logs, source control, or shared datasets.

**Why/when:** APIs provide live or partner data when direct database access is unavailable, but are less stable than a fixed local file.

**Interview-ready explanation:**
> API collection is a versioned ingestion step: I authenticate securely, handle pagination and rate limiting, validate response schemas, and record retrieval time. I design retries around transient failure and ensure rerunning an extraction does not silently duplicate data.

**Practical example:** Store each page with a request window and source cursor; on a timeout, resume from the last confirmed cursor rather than restarting and appending duplicate rows.

### Data Labeling

Data labeling assigns the target or annotation used to train or evaluate a model. Create precise label definitions, examples and edge cases, annotator instructions, and an adjudication process.

Measure agreement when multiple annotators are involved, but do not assume disagreement means one annotator is always wrong; ambiguity may be inherent. Track label provenance and time. Keep evaluation labels independent of training labels and avoid leaking annotator or workflow artifacts into features.

**Why it matters:** The model can only learn the label definition it receives. Unclear or inconsistent labels create a noisy target and may make a high score irrelevant to the intended decision.

**Interview-ready explanation:**
> Labeling turns a domain outcome into a target variable. I define inclusion rules and edge cases, train annotators, measure disagreement, adjudicate ambiguous cases, and preserve label provenance. I also keep evaluation labels independently reviewed so they are not merely a replay of training shortcuts.

**Example:** “Fraud” may mean confirmed fraud, suspected fraud, or a chargeback. Choose the definition and observation window explicitly; delayed confirmation changes what is knowable at prediction time.

## 5.2 Data Cleaning

### Missing Values

First determine why a value is missing: not collected, not applicable, suppressed, or lost. Missingness itself can be informative, but may also reflect a biased process.

Common approaches include dropping rows/columns when justified, imputing a statistic or domain-specific value, adding a missingness indicator, or using a model that supports missing values. Fit imputation statistics on training data only. Do not replace every missing value with zero unless zero has the correct domain meaning.

**Why/when:** Most algorithms require a numeric input, and missingness can reveal collection process or population differences.

**Interview-ready explanation:**
> I first diagnose why a value is missing, then choose a handling strategy based on that mechanism and deployment. Imputation values are learned from training data and reused unchanged. I add an indicator when missingness itself may carry signal, while checking that it does not encode a post-outcome process.

**Practical example:** Median-impute a skewed income field and add `income_was_missing`; compare against a model that supports missing values. Never impute the entire dataset before splitting.

### Duplicate Data

Duplicates can be exact repeated rows or repeated entities with conflicting timestamps/values. Define a duplicate key and business rule (keep latest, aggregate, or investigate) instead of blindly calling `drop_duplicates`.

Near-duplicates can leak between training and test sets, especially for images, text, or repeated customers. Deduplicate or group records before splitting where appropriate.

**Why it matters:** Duplicate examples inflate effective sample size and can make evaluation appear better when the same entity or content is present in train and test.

**Interview-ready explanation:**
> Duplicate handling starts with a domain-specific key and rule. Exact duplicates can be removed, but repeated measurements may be valid longitudinal observations. I distinguish those cases, resolve conflicting records deliberately, and group related examples during evaluation.

**Example:** Multiple clicks from one session are not necessarily duplicate rows; they may need aggregation into a session-level feature. Identical images with different filenames should not be split across training and test.

### Outlier Detection

An outlier is unusually far from a reference distribution or local neighborhood. Detection methods include domain-range checks, robust quantiles/IQR, z-scores under suitable distribution assumptions, and model-based anomaly scores.

An extreme value may be a valid rare event, a measurement error, or evidence of a different population. Investigate before removing, clipping, or transforming it. Outlier treatment must be learned on training data and consistently applied; rare but important fraud or safety events should not be erased automatically.

**Why/when:** Outliers can dominate squared-error models and scaling, but may be the exact events a monitoring or fraud model must detect.

**Interview-ready explanation:**
> An outlier is unusual relative to a chosen reference, not automatically an error. I check domain constraints, source quality, and context before deciding whether to correct, transform, clip, or retain it. Any threshold is fitted on training data and tested for impact on rare but important cases.

**Worked example:** For a highly skewed positive measurement, `log1p(x)` can reduce scale dominance, but the transformed model's predictions must be mapped back carefully and zero/negative values handled explicitly.

### Data Validation

Validation checks that data satisfy a contract: expected columns and types, allowed categories, ranges, uniqueness, referential integrity, and freshness.

Example checks: a nonnegative age, a valid timestamp, a unique transaction ID, and a known currency code. Fail loudly or quarantine invalid records rather than silently coercing them. Distinguish schema validation from checking whether the data are representative or unbiased.

**Why it matters:** Validation detects upstream schema and quality changes before they turn into silent model failures.

**Interview-ready explanation:**
> Data validation checks structural and semantic contracts such as types, ranges, uniqueness, referential integrity, and freshness. I define which failures stop a pipeline and which can be quarantined, with alerts and clear error counts. Passing schema checks does not prove representativeness or fairness.

**Example:** Validate that `event_time` is parseable and no later than extraction time, `amount >= 0`, and transaction IDs are unique. Track both the failure rate and the affected source partition.

### Handling Imbalanced Data

Class imbalance means some labels occur much less often than others. Accuracy can be misleading: if only 1% of events are positive, predicting “negative” always is 99% accurate and detects none.

Options include class-weighted losses, oversampling minority examples, undersampling majority examples, collecting more minority cases, and selecting a decision threshold based on costs. Resampling must occur inside each training fold only; never resample the test set. Evaluate precision, recall, PR-AUC, calibration, and workload at a chosen threshold. Synthetic examples may not reflect real rare cases.

**Why/when:** Imbalance matters when positive outcomes are rare and the default majority prediction hides failure to detect the cases of interest.

**Interview-ready explanation:**
> I do not judge an imbalanced classifier by accuracy alone. I select metrics and threshold based on the cost of missed positives and review capacity, and compare class weighting, sampling, and better data. Any resampling happens only within the training fold so validation retains the real prevalence.

**Worked example:** At 1% prevalence, a classifier with 80% recall that flags 10% of records has approximate precision `0.8×0.01 / 0.10 = 8%` if the flagged rate is exactly 10%; operational review cost still matters.

## 5.3 Feature Engineering

### Feature Selection

Feature selection chooses a subset of available variables. It can reduce cost, improve interpretability, reduce overfitting, and remove irrelevant or redundant inputs.

Methods include domain-based selection, filter scores, wrapper searches, and model-based importance. Perform data-driven selection inside cross-validation to avoid optimistic estimates. Correlated features can make importance unstable. Do not select features using test labels or post-outcome information.

**Why/when:** Fewer features can reduce collection cost, inference latency, leakage exposure, and overfitting while improving interpretability.

**Interview-ready explanation:**
> Feature selection chooses existing variables; feature extraction creates transformed representations. Selection can be domain-driven or learned from data, but any label-informed selection belongs inside each training fold. Correlated predictors complicate importance, so I test selection stability rather than trusting one ranking.

**Example:** Remove a post-decision account status because it is unavailable at prediction time, regardless of how predictive it looks in retrospective data.

### Feature Extraction

Feature extraction transforms raw data into a representation suitable for modeling. Examples include deriving day-of-week from timestamps, tokenizing text, or computing image embeddings.

Use only information available at prediction time; handle units, timezone, and edge cases explicitly. Keep feature definitions versioned and consistent between training and production. A high-dimensional embedding may be useful but can obscure interpretation and add cost.

**Why/when:** Useful representations can expose patterns that raw input fields do not directly encode, such as a rolling average or text token sequence.

**Interview-ready explanation:**
> Feature extraction transforms raw observations into model inputs, while preserving prediction-time availability. I document the transformation, units, window boundaries, and missing-value behavior, then ensure training and online inference compute it identically.

**Worked example:** A 7-day purchase count for a prediction at midnight must include only events before that cutoff. Including the next day's activity is future leakage.

### One-Hot Encoding

One-hot encoding represents a category using a binary indicator column per category. For `color ∈ {red, blue, green}`, `blue` becomes `[0,1,0]` under a fixed category order. It avoids imposing a false numeric order.

It can create many columns for high-cardinality variables. Define how unseen categories are handled, usually by an explicit unknown category or ignored indicator, and fit category vocabulary on training data. For tree models, alternative encodings may be more compact, but target encodings must be fitted leakage-safely.

**Why/when:** One-hot encoding is a safe default for nominal categories when the number of unique values is manageable and the model needs numeric inputs.

**Interview-ready explanation:**
> One-hot encoding creates an indicator for each category and avoids imposing an artificial order. I fit the category vocabulary on training data and define behavior for unseen levels. High-cardinality fields may need hashing, grouping, or a model with native categorical support.

**Practical example:** `["red","blue","red"]` maps to two indicator columns. If a new value `"green"` arrives, the pipeline should route it to a known unknown representation rather than failing unpredictably.

### Ordinal Encoding

Ordinal encoding maps categories to integers, such as `low=0`, `medium=1`, `high=2`, when the values have a meaningful order.

For unordered categories, integer codes can falsely imply distance and ordering (e.g., `red=0`, `blue=1`, `green=2`). Specify category order explicitly; handle missing and previously unseen values intentionally.

**Why/when:** Ordinal encoding is suitable for ordered levels such as low/medium/high when the order is meaningful and the chosen model can use the representation sensibly.

**Interview-ready explanation:**
> Ordinal encoding maps categories to ordered numbers. It should not be applied to nominal labels because many models interpret the numeric distances as meaningful. I define the order explicitly, encode unknowns separately, and test whether the model's assumptions match the categories.

**Example:** Education levels may have an order, but the difference between adjacent levels is not necessarily equal; a linear model treating codes 0,1,2 as equally spaced makes an additional assumption.

### Normalization

Normalization often rescales a feature to a bounded interval, commonly min-max scaling:

`x' = (x − x_min) / (x_max − x_min)`.

If training values range from 10 to 30, value 20 maps to `(20−10)/(30−10)=0.5`. Min-max scaling is sensitive to outliers and future values may fall outside `[0,1]`. Learn min/max on training data only. “Normalization” can also refer to vector-length scaling, so state the exact operation.

**Why/when:** Scaling features to a common range helps distance-based algorithms and optimization when raw units differ.

**Interview-ready explanation:**
> Min-max normalization subtracts the training minimum and divides by the training range. It preserves ordering but is sensitive to extremes; future observations can lie outside the fitted range. I specify which normalization is intended and fit parameters only on the training partition.

**Pitfall:** Recomputing min and max on each inference batch makes the same record's transformed value depend on its batch neighbors and is inconsistent with training.

**Worked example:** With training minimum 10 and maximum 30, `x=20` maps to `(20−10)/(30−10)=0.5`. If a later valid input is 35, its transformed value is 1.25, not a reason to refit the scaler on the inference batch.

### Standardization

Standardization centers a feature and scales it by its standard deviation:

`z = (x − μ_train) / σ_train`.

Training mean and standard deviation are reused at validation, test, and inference time. Standardization is useful for distance-based and gradient-based models; many tree splits are largely insensitive to monotonic scaling. Outliers affect mean and standard deviation, so robust scaling may be preferable. If `σ=0`, handle the constant feature safely.

**Why/when:** Standardization places numeric variables on comparable units, particularly for regularized linear models, KNN, SVM, and gradient-based learning.

**Interview-ready explanation:**
> Standardization uses training mean and standard deviation to map a feature to zero-centered, unit-scale values. It is not the same as making the data normally distributed. I reuse the fitted statistics and consider robust scaling when outliers dominate.

**Worked example:** If training `μ=10` and `σ=2`, input `x=14` maps to `z=(14−10)/2=2`. A test-set value does not change `μ` or `σ`.

### Dimensionality Reduction

Dimensionality reduction maps features into a smaller representation. PCA is a linear method that projects centered data onto directions of high variance; feature scaling often matters. Other methods may preserve neighborhoods or use learned nonlinear encodings.

It can reduce noise and computational burden, but may discard low-variance predictive signals and reduce interpretability. Fit the transform within the training fold. For visualization methods, apparent separation in two dimensions is not proof that real classes are separable.

**Why/when:** Reduction can make high-dimensional inputs smaller, denoise correlated features, or create a visualization for exploration.

**Interview-ready explanation:**
> Dimensionality reduction maps inputs into fewer coordinates. PCA preserves directions of high variance; nonlinear methods may preserve local neighborhoods. The transform is learned from training data, and I evaluate downstream performance because explained variance does not guarantee predictive usefulness.

**Pitfall:** A low-variance component can contain the only signal for a rare target. Do not select components using a plot alone or fit the projection on the full dataset.

**Example:** If two sensor measurements are nearly redundant, PCA may compress them into one component. Compare downstream validation performance before replacing the original readings, because a low-variance difference may distinguish a rare failure mode.

## 5.4 Data Preparation

### Train-Test Split

Partition examples before fitting data-dependent transformations. The training split fits the model; validation data guide choices; the test split is reserved for final evaluation.

Choose splitting units to match deployment. Use group splits for repeated people/devices and chronological splits for future prediction. A random split of time-dependent data can train on the future and test on the past, creating leakage.

**Why it matters:** A split estimates how a model will behave on genuinely unseen deployment cases; a poor split produces an irrelevant performance number.

**Interview-ready explanation:**
> I split before fitting data-dependent preprocessing and choose random, grouped, or temporal partitions to mimic the intended prediction setting. I preserve a final test set that is not used for model selection and record the split seed or rule.

**Example:** If the use case predicts next month's demand, train on earlier months and test on a later period rather than randomly shuffling all months.

### Cross Validation

K-fold cross-validation divides training data into `k` folds, fits on `k−1`, evaluates on the remaining fold, and repeats so each fold is held out once. Average scores and inspect variability.

Use stratified folds for suitable classification tasks and group/time-aware variants when observations are dependent. Preprocessing, feature selection, and resampling belong inside each fold's pipeline. Cross-validation does not replace a final untouched test set when enough data are available.

**Why/when:** Cross-validation provides a less split-sensitive estimate when data are limited and supports model/hyperparameter comparison using development data.

**Interview-ready explanation:**
> In k-fold CV I train on k−1 partitions and validate on the remaining fold, repeating until every fold has been held out. I summarize the scores and their variation, while keeping all learned preprocessing inside each fold. The folds must respect groups or time dependencies.

**Worked example:** In 5-fold CV, each model fit uses about 80% of the development examples and validates on 20%; those validation predictions are not a separate final test estimate if they were used to choose the model.

### Stratified Sampling

Stratified sampling splits data so selected groups—often target classes—keep approximately their original proportions. It can make classification evaluation more stable when classes are imbalanced.

It is not suitable in every setting: time series need temporal order, and group dependence needs group-aware splits. Stratifying on a label does not fix a biased or unrepresentative sample.

**Why/when:** Stratification can reduce fold-to-fold variation when class proportions are important and examples are otherwise independent.

**Interview-ready explanation:**
> Stratification preserves approximate proportions of a specified category in each partition. It improves comparability for imbalanced classification, but it does not ensure representativeness and should not break time or group boundaries. I select the split strategy from the data-generating process.

**Example:** With 10% positive cases, each independent fold can retain close to 10% positives; for repeated patients, use group-aware splitting first so patients never cross folds.

### Data Leakage Prevention

Data leakage occurs when training or model selection uses information unavailable at the real prediction point or information from evaluation examples.

Examples include target-derived features, future timestamps, duplicates across splits, scaling on the full dataset, selecting features with test labels, and resampling before cross-validation. Define a prediction-time cutoff for every feature, split first, and fit transforms only on training folds. Leakage can produce excellent offline scores and disappointing deployment performance.

**Why it matters:** Leakage produces invalid evaluation and can lead to deploying a model that appears accurate only because it has seen the answer indirectly.

**Interview-ready explanation:**
> Leakage is information crossing the prediction boundary, either from the future or from evaluation data into training and model selection. I define the prediction timestamp, audit feature lineage, split by the correct unit, and put preprocessing inside the CV pipeline. I also check for duplicate entities and target-derived fields.

**Practical audit:** For every feature ask: “Could this value be computed exactly as of the decision time?” If not, remove it or redesign the feature before scoring the model.

**Example:** A hospital readmission prediction made at discharge cannot use a later billing code that is finalized weeks afterward, even if it is present in the historical table at model-training time.

### Preprocessing Pipelines

A preprocessing pipeline chains transformations and a model so the same fitted operations run at training and inference. For example, numeric imputation/scaling and categorical imputation/one-hot encoding can be combined with a classifier.

```python
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression

numeric = Pipeline([
    ("impute", SimpleImputer(strategy="median")),
    ("scale", StandardScaler()),
])
categorical = Pipeline([
    ("impute", SimpleImputer(strategy="most_frequent")),
    ("encode", OneHotEncoder(handle_unknown="ignore")),
])
preprocess = ColumnTransformer([
    ("num", numeric, ["age", "income"]),
    ("cat", categorical, ["region"]),
])
model = Pipeline([
    ("preprocess", preprocess),
    ("classifier", LogisticRegression(max_iter=1000)),
])
model.fit(X_train, y_train)
```

The pipeline learns imputation values, scales, and categories from `X_train` only. Put the complete pipeline inside cross-validation. Keep its input schema and library versions with the saved model, and verify that production feature generation matches training.

**Why/when:** A pipeline makes preprocessing part of the estimator, preventing train/serve differences and making cross-validation safer.

**Interview-ready explanation:**
> A pipeline is a sequence of fitted transformations followed by an estimator. Calling `fit` learns each transform from training data; `predict` applies those stored transforms in the same order. I cross-validate the whole pipeline, version its dependencies and schema, and test it on production-shaped inputs.

**Pitfalls:** A pipeline cannot prevent leakage if an upstream feature was computed using future data. Custom steps must implement fit/transform correctly, and external services or mutable lookup tables should be versioned too.
