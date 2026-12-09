Notes are prepared by Harshal Dhake

```text
7. UNSUPERVISED MACHINE LEARNING
│   │
│   ├── 7.1 Clustering
│   │   ├── K-Means
│   │   ├── Hierarchical Clustering
│   │   ├── DBSCAN
│   │   └── Gaussian Mixture Models
│   │
│   ├── 7.2 Dimensionality Reduction
│   │   ├── PCA
│   │   ├── t-SNE
│   │   ├── UMAP
│   │   └── Autoencoders
│   │
│   ├── 7.3 Association Rules
│   │   ├── Apriori
│   │   ├── FP-Growth
│   │   ├── Support
│   │   ├── Confidence
│   │   └── Lift
│   │
│   └── 7.4 Anomaly Detection
│       ├── Isolation Forest
│       ├── Local Outlier Factor
│       ├── One-Class SVM
│       └── Fraud Detection
│
```

Unsupervised learning searches for structure in features without a supplied target label. It is exploratory: assumptions about distance, scale, density, and representation determine what “similar” means. Validate discovered structure before using it for decisions.

## 7.1 Clustering

Clustering assigns observations to groups based on a similarity or distance rule. There is often no single objectively correct clustering; assess usefulness, stability, and domain meaning.

### K-Means

K-means partitions numeric observations into a chosen `k` groups by minimizing within-cluster squared distance:

`Σᵢ ||xᵢ − μ_(cᵢ)||²`,

where `μ_(cᵢ)` is the centroid of the assigned cluster. It alternates between assigning points to their nearest centroid and recomputing centroids.

It is fast and works well for compact, roughly spherical groups. It requires choosing `k`, is sensitive to scaling, initialization, and outliers, and can perform poorly for irregular shapes or unequal densities. Standardize appropriate features, try multiple initializations, inspect cluster sizes, and use elbow/silhouette scores as aids—not proof that a `k` is meaningful.

**Why/when:** K-means is a useful first clustering baseline for numeric data when distance to a centroid is a sensible notion of similarity and the number of groups is known or can be explored.

**Interview-ready explanation:**
> K-means alternates assignment to the nearest centroid and centroid recomputation to reduce within-cluster squared distance. It is efficient but assumes roughly compact, similarly scaled groups and requires `k`. I standardize where appropriate, use multiple starts, and validate clusters with stability and domain interpretation.

**Implementation sketch:**
```python
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

Z = StandardScaler().fit_transform(X_train)  # fit only on training data
labels = KMeans(n_clusters=3, n_init=10, random_state=7).fit_predict(Z)
```
For a final evaluation or assignment of new records, persist and reuse the fitted scaler and clusterer instead of fitting a new scaler on each batch.

**Worked step:** For points `1` and `3` assigned to a one-dimensional cluster, centroid is `(1+3)/2=2`; their squared error is `1+1=2`. A point at `100` can pull the centroid sharply.

### Hierarchical Clustering

Hierarchical clustering builds a nested tree (dendrogram) of merged or split clusters. Agglomerative methods start with individual observations and repeatedly merge the closest clusters; linkage choices include single, complete, average, and Ward.

Cutting the dendrogram at a chosen level yields clusters without fitting a single global centroid. It can reveal nested structure but can be expensive in memory/time for large datasets and is sensitive to distance and linkage. Ward linkage is associated with Euclidean geometry; choose a linkage compatible with the feature and distance interpretation.

**Why/when:** Hierarchical clustering helps when nested relationships or a dendrogram are useful and the dataset is small enough for its memory and distance costs.

**Interview-ready explanation:**
> Agglomerative hierarchical clustering starts with singleton clusters and merges the closest pair according to a linkage rule. The dendrogram represents merge distances; cutting it at a level or choosing a cluster count produces a partition. Linkage and distance choice can change the result substantially.

**Comparison:** Single linkage can connect long chains; complete linkage favors compact groups; average linkage averages pairwise distances; Ward chooses merges that increase within-cluster variance least and uses Euclidean geometry.

**Example:** For six products, a dendrogram can show two groups merging at a small distance and only joining the rest at a much larger distance. That suggests a possible cut, but domain review is needed before naming those groups “premium” and “standard.”

### DBSCAN

DBSCAN groups regions of high point density using a neighborhood radius `ε` and minimum neighbor count `min_samples`. Points are labeled as core, border, or noise.

It can find irregularly shaped clusters and mark isolated observations as noise without specifying the number of clusters. It struggles when densities vary greatly, and results are sensitive to `ε`, `min_samples`, and feature scale. In high dimensions distances become less informative. Scale features thoughtfully and inspect parameter sensitivity.

**Why/when:** DBSCAN is useful when clusters are dense regions of arbitrary shape and noise points should remain unassigned.

**Interview-ready explanation:**
> DBSCAN defines core points by a minimum number of neighbors within radius epsilon, grows clusters through density reachability, and labels remaining points as noise or border points. It does not need `k`, but assumes densities are distinguishable with one radius and becomes difficult in high dimensions.

**Practical choice:** Inspect k-distance plots as a way to propose epsilon, then test nearby settings and cluster stability. A visual elbow is only a heuristic.

**Example:** DBSCAN can group a crescent-shaped point cloud and label scattered points as noise, where k-means would instead force every point into a compact centroid cluster.

### Gaussian Mixture Models

A Gaussian mixture model (GMM) assumes data arise from a mixture of Gaussian components. It estimates component means, covariances, and mixture weights; each point receives soft membership probabilities.

Unlike k-means, GMM can model elliptical groups and uncertain membership. It requires choosing the number of components, may converge to a local optimum, and Gaussian assumptions may be unrealistic. Use multiple initializations, compare information criteria cautiously, and check whether probabilities are stable and interpretable.

**Why/when:** GMM fits when groups can be approximated as overlapping Gaussian components and soft membership is useful.

**Interview-ready explanation:**
> A GMM models density as a weighted sum of Gaussian distributions and uses expectation-maximization to estimate component parameters. It returns posterior membership probabilities, unlike hard k-means assignments. Component count and covariance structure are assumptions that should be validated.

**Worked example:** If an observation has posterior probabilities `[0.55,0.45]`, it lies near an ambiguous boundary; forcing it into one cluster hides useful uncertainty.

## 7.2 Dimensionality Reduction

Dimensionality reduction maps features into fewer dimensions to support compression, visualization, denoising, or downstream modeling. Information is generally lost, and a convenient 2D plot is not a faithful map of all high-dimensional relationships.

### PCA

Principal component analysis (PCA) finds orthogonal directions of greatest variance in centered data. The first principal component maximizes projected variance; subsequent components maximize remaining variance subject to orthogonality.

PCA is linear and unsupervised. Center features; scale them when different units should contribute comparably. Retaining `k` components trades compression against explained variance, but high variance is not necessarily predictive or important to a specific task. Fit PCA on training data only and interpret loadings with care when features are correlated.

**Why/when:** PCA is used for compact linear representations, correlated-variable summaries, compression, and sometimes noise reduction before another model.

**Interview-ready explanation:**
> PCA rotates centered features into orthogonal principal components ordered by explained variance. I select components based on downstream validation and interpret loadings, not only a variance threshold. Because PCA is unsupervised, high variance does not guarantee relevance to the target.

**Implementation example:**
```python
from sklearn.decomposition import PCA

pca = PCA(n_components=0.95)
X_train_small = pca.fit_transform(X_train_scaled)
X_test_small = pca.transform(X_test_scaled)
```
`X_test_scaled` must come from the scaler fitted on `X_train`; fitting PCA on combined train/test data leaks test distribution information into development.

**Worked example:** If component variances are `8` and `2`, total variance is `10`; the first component explains `80%`. A low-variance direction may still separate a rare but important outcome.

### t-SNE

t-distributed stochastic neighbor embedding (t-SNE) creates a low-dimensional visualization that tries to preserve local neighborhood relationships. It is often used to explore high-dimensional embeddings.

The plot is sensitive to perplexity, initialization, and random seed; cluster sizes and distances between separated groups can be misleading. t-SNE is mainly a visualization technique, not a general-purpose feature transform for new observations in its usual form. Do not infer class separation or global geometry from an attractive plot alone.

**Why/when:** t-SNE is useful for visual exploration of local neighborhoods in embeddings when a 2D/3D picture can help identify questions for further analysis.

**Interview-ready explanation:**
> t-SNE converts high-dimensional neighbor similarities into a low-dimensional layout that preserves local neighborhoods approximately. It is stochastic and distorts global distances and cluster sizes, so I compare multiple seeds and do not treat visual gaps as statistical evidence.

**Pitfall:** Perplexity is related to neighborhood scale, not a cluster-count setting. Coloring a plot by labels can be useful diagnostically but does not mean labels were used by the embedding or that a model can classify them.

**Example:** Plot image embeddings for a random sample of labeled animal photos to inspect whether similar poses form neighborhoods. Repeat with multiple seeds; do not infer that the gap between two visible islands equals a meaningful semantic distance.

### UMAP

Uniform Manifold Approximation and Projection (UMAP) constructs a neighborhood graph and optimizes a low-dimensional representation intended to preserve local structure, with some global structure depending on data and settings.

It can be faster than t-SNE on larger data and may support transforming new points in common implementations. Results still depend on neighborhood size, minimum distance, metric, and randomness. Visual clusters are hypotheses, not labels; repeat runs and validate conclusions in the original feature space.

**Why/when:** UMAP is useful for exploratory low-dimensional embeddings and, in supported workflows, mapping new observations into a learned space.

**Interview-ready explanation:**
> UMAP builds a weighted neighborhood graph and optimizes a low-dimensional representation of its structure. Settings such as `n_neighbors` and `min_dist` change the local/global balance. I treat the result as a visualization or feature candidate, not an objective proof that groups exist.

**Comparison:** Both UMAP and t-SNE are nonlinear visualization tools. UMAP may preserve more global structure and support transforms, but neither guarantees faithful global distances; compare original-space metrics and task performance.

**Example:** UMAP can project document embeddings into two dimensions so a reviewer can explore possible topic neighborhoods, then inspect original texts and validate any proposed taxonomy on a separate sample.

### Autoencoders

An autoencoder is a neural network trained to reconstruct its input. An encoder maps input `x` to a lower-dimensional latent code `z`; a decoder maps `z` back to reconstruction `x̂`. Training minimizes a reconstruction loss such as `||x−x̂||²`.

The latent representation may capture nonlinear structure, and reconstruction error can assist anomaly detection. A powerful model may learn near-identity copying rather than useful compression; architecture, bottleneck, regularization, and data scale matter. Validate downstream usefulness and avoid training/evaluating on overlapping records when assessing generalization.

**Why/when:** Autoencoders can learn nonlinear representations when linear PCA is insufficient and reconstruction is a meaningful objective.

**Interview-ready explanation:**
> An autoencoder learns an encoder and decoder by minimizing reconstruction loss through a latent bottleneck. A bottleneck encourages compression but does not guarantee a semantically useful code. I compare reconstructions and downstream utility, and for anomaly detection I calibrate error thresholds on representative validation data.

**Example:** For standardized numeric inputs, mean squared reconstruction error is `mean((x−x̂)²)`; raw pixel error may instead be more appropriate for normalized image values. Loss choice should match data type.

## 7.3 Association Rules

Association-rule mining finds co-occurrence patterns in transactions, such as items bought together. A rule `A → B` describes an association, not a causal effect or necessarily a useful recommendation.

### Apriori

Apriori searches frequent itemsets level by level. Its key property is downward closure: if an itemset is frequent, every subset must also be frequent. Infrequent subsets allow pruning of larger candidates.

It is conceptually simple but can generate many candidates and require repeated database scans, making it expensive for dense data or low support thresholds. Choose thresholds based on dataset size and use a held-out period to check whether discovered rules persist.

**Why/when:** Apriori is useful for teaching and moderate transaction datasets where frequent itemsets are interpretable and candidate generation is manageable.

**Interview-ready explanation:**
> Apriori uses the downward-closure property: any subset of a frequent itemset must also be frequent. It grows candidate sets level by level and prunes candidates whose subsets are infrequent. Candidate explosion and repeated scans are its main cost.

**Example:** If `{bread, milk}` is infrequent, any superset such as `{bread, milk, eggs}` must also be infrequent, so Apriori never needs to count it.

### FP-Growth

FP-Growth compresses transactions into an FP-tree and mines frequent patterns without explicit candidate generation for every itemset.

It can be more efficient than Apriori on suitable large datasets, but the tree and conditional pattern processing can still consume substantial memory. The underlying output is still association patterns; algorithm choice does not make a rule causal or automatically actionable.

**Why/when:** FP-Growth is a candidate when Apriori's large candidate sets and repeated scans become a bottleneck.

**Interview-ready explanation:**
> FP-Growth compresses transactions into a frequent-pattern tree and recursively mines conditional pattern bases, avoiding broad explicit candidate generation. Its efficiency depends on how well the data compress and available memory; it finds patterns, not causal relationships.

**Tradeoff:** The algorithm can be faster on dense repeated baskets, but a tree that does not compress the data may still use substantial memory. Benchmark on representative transaction shapes.

**Example:** If the transaction set repeatedly contains `{bread, milk, eggs}`, an FP-tree shares common prefixes instead of storing each basket as an unrelated candidate list; a sparse set of mostly unique items offers less compression.

### Support

For itemset `A`, support is the fraction of transactions containing `A`:

`support(A) = count(A) / N`.

If 100 baskets include 20 with bread, support(`bread`)=`20/100=0.20`. For a rule `A→B`, rule support is `support(A∪B)`. High support finds common patterns but can miss rare, high-value events.

**Why it matters:** Support filters patterns by prevalence and exposes how much evidence a rule is based on.

**Interview-ready explanation:**
> Support is the fraction of all transactions containing an itemset. Rule support counts transactions containing both antecedent and consequent. I report counts as well as proportions, because a high relative lift on only a handful of transactions may be unstable.

**Worked example:** 15 of 200 baskets contain both coffee and filters, so joint support is `15/200=0.075` (7.5%).

### Confidence

Confidence measures how often `B` appears among transactions containing `A`:

`confidence(A→B) = support(A∪B) / support(A) = P(B|A)`.

If 12 of 20 bread baskets also contain milk, confidence(`bread→milk`)=`12/20=0.60`. Confidence can be high simply because `B` is common; compare it with the baseline frequency of `B`.

**Why it matters:** Confidence is an intuitive conditional frequency useful for estimating how often a consequent follows an antecedent in observed data.

**Interview-ready explanation:**
> Confidence of `A→B` estimates `P(B|A)` in the transaction sample. It is directional, so confidence of `A→B` differs from `B→A`. I compare confidence with the consequent's base rate and check support before prioritizing rules.

**Worked comparison:** If milk is in 70% of all baskets, confidence 0.60 for bread→milk is below baseline, despite looking like a majority.

**Worked example:** If 40 baskets contain bread and 24 contain both bread and milk, confidence(`bread→milk`)=`24/40=0.60`. The reverse confidence uses milk as its denominator and can differ.

### Lift

Lift compares rule confidence with the independent baseline:

`lift(A→B) = confidence(A→B) / support(B)`.

If confidence is `0.60` and milk support is `0.30`, lift is `2`: milk appears twice as often among bread baskets as overall, in this sample. Lift above 1 indicates positive association, below 1 negative association, and near 1 little association under this measure.

Lift can be unstable for rare items and does not establish causation. Report support and counts with lift, validate on later data, and account for the many patterns searched.

**Why it matters:** Lift adjusts confidence for the consequent's overall prevalence, helping identify associations that are stronger than a common-item baseline.

**Interview-ready explanation:**
> Lift is `P(B|A)/P(B)`. A lift of 1 corresponds to independence under this measure, above 1 indicates positive association, and below 1 negative association. It is an association statistic, not evidence that placing A causes B.

**Pitfall:** Searching millions of itemsets produces some extreme lifts by chance. Set minimum support, validate on a later period, and account for the number of tested rules.

**Worked example:** If `support(bread)=0.4`, `support(milk)=0.3`, and joint support is `0.18`, confidence is `0.18/0.4=0.45` and lift is `0.45/0.3=1.5`. The observed co-occurrence is 1.5 times the independent baseline in this sample.

## 7.4 Anomaly Detection

Anomaly detection identifies observations that differ from a model of typical data. An anomaly score is not a verified label; thresholds should reflect review capacity and false-alarm costs.

### Isolation Forest

Isolation Forest repeatedly partitions features at random. Anomalies tend to be isolated in fewer splits, yielding shorter average path lengths.

It scales well to many samples and does not require an explicit density estimate. Results depend on subsampling, contamination/threshold settings, and feature representation. Scale may be less critical than distance-based methods, but irrelevant dimensions can still obscure anomalies. Treat output as a ranking until validated.

**Why/when:** Isolation Forest is useful for ranking unusual observations in moderately high-dimensional data without labeled anomalies.

**Interview-ready explanation:**
> Isolation Forest builds random partition trees; points isolated in fewer splits tend to receive more anomalous scores. It does not require a normal-density model, but its threshold and feature representation still require validation. I treat scores as rankings until reviewed labels establish a useful operating point.

**Example:** A single transaction with an unusual combination of amount, time, and device may be isolated quickly even if no individual feature is extreme.

### Local Outlier Factor

Local Outlier Factor (LOF) compares a point's local density with the density of its nearest neighbors. A point in a much sparser neighborhood than its neighbors receives an outlier score.

LOF can identify local anomalies that are not globally extreme, but depends on neighborhood size and distance scaling. It is sensitive to varying-density clusters and may not naturally score entirely new observations in every usage mode; check the library's novelty-detection setting before deployment.

**Why/when:** LOF is useful when anomalies are locally sparse compared with their immediate neighbors, even though they may be common in the global distribution.

**Interview-ready explanation:**
> LOF compares local reachability density of a point with the density of its neighbors. A point with much lower local density gets a higher outlier score. It relies on meaningful distances and neighborhood size, and fit/novelty modes differ across implementations.

**Example:** A low-volume transaction may be normal for a small merchant but anomalous for a high-volume merchant; a global threshold could miss that context while local density may surface it.

### One-Class SVM

One-Class SVM learns a boundary around a set of examples considered typical, using a kernel such as RBF. Points outside that boundary are treated as novel.

It can model nonlinear boundaries but may be computationally expensive on large datasets and sensitive to scaling, kernel parameters, and the `ν` parameter controlling the allowed fraction of training errors/support vectors. Train on representative normal data; contamination in training can distort the boundary.

**Why/when:** One-Class SVM can model a nonlinear boundary around known typical examples when a representative normal training set is available.

**Interview-ready explanation:**
> One-Class SVM estimates a boundary that encloses most training data in a feature space, using a kernel for nonlinear shapes. It needs careful scaling and kernel tuning, and `ν` influences the expected outlier fraction and support-vector count. It can be costly as sample size grows.

**Pitfall:** If training data contain many anomalies or a narrow slice of normal behavior, the learned boundary will not represent deployment. Select `ν` and threshold with domain review, not as a guaranteed anomaly prevalence.

**Example:** A manufacturer can fit a One-Class SVM on verified normal vibration readings, then flag readings outside the learned boundary for an engineer to inspect. Include normal variation across machines and operating modes or the detector may flag an entire valid machine type.

### Fraud Detection

Fraud detection is a rare-event problem with changing adversaries, delayed labels, and asymmetric error costs. Anomaly detection can prioritize review, while supervised classifiers can use verified historical outcomes; neither should make unsupported accusations automatically.

Use time-based evaluation, realistic label delays, and metrics such as precision-recall and recall at a fixed review budget. Calibrate/choose thresholds with operational costs, monitor drift and feedback loops, and protect personal data. Random splits may leak repeated accounts or future behavior and overstate performance.

**Why/when:** Fraud is a concrete anomaly/rare-event use case where detection delay, investigation capacity, false accusations, and adversarial adaptation all affect the objective.

**Interview-ready explanation:**
> Fraud detection can combine supervised scores from confirmed labels with anomaly rankings for novel behavior. I evaluate on future periods with realistic label delay and repeated-entity controls, then choose a threshold based on recall, precision, and investigation capacity. A flag should trigger review, not be treated as proof of fraud.

**Worked example:** If a daily team can review 500 cases, evaluate precision and recall among the top 500 scored events rather than optimizing an arbitrary 0.5 threshold. Track confirmed outcomes later because labels arrive after investigation.
