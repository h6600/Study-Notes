Notes are prepared by Harshal Dhake

```text
6. SUPERVISED MACHINE LEARNING
│   │
│   ├── 6.1 Regression
│   │   ├── Linear Regression
│   │   ├── Multiple Regression
│   │   ├── Polynomial Regression
│   │   ├── Ridge Regression
│   │   ├── Lasso Regression
│   │   ├── Elastic Net
│   │   ├── Decision Tree Regression
│   │   └── Random Forest Regression
│   │
│   ├── 6.2 Classification
│   │   ├── Logistic Regression
│   │   ├── K-Nearest Neighbors
│   │   ├── Naive Bayes
│   │   ├── Decision Trees
│   │   ├── Random Forest
│   │   ├── Support Vector Machines
│   │   ├── Gradient Boosting
│   │   ├── XGBoost
│   │   ├── LightGBM
│   │   └── CatBoost
│   │
│   └── 6.3 Core ML Concepts
│       ├── Loss Functions
│       ├── Cost Functions
│       ├── Overfitting
│       ├── Underfitting
│       ├── Bias-Variance Tradeoff
│       ├── Regularization
│       └── Generalization
│
```

Supervised learning learns from labeled examples `(xᵢ,yᵢ)`. A regression model predicts a numeric target; a classifier predicts a class, often through probabilities followed by a decision threshold. Define the prediction moment and target carefully before comparing algorithms.

## 6.1 Regression

### Linear Regression

Linear regression predicts a numeric outcome as a weighted sum:

`ŷ = β₀ + β₁x₁ + … + βₚxₚ`.

Ordinary least squares (OLS) selects coefficients to minimize squared residuals, `Σᵢ(yᵢ−ŷᵢ)²`. For one feature, the slope describes the fitted change in prediction per unit increase in that feature, conditional on the model.

**Strengths:** Fast, interpretable baseline; coefficients and residuals are easy to inspect. **Limitations:** A linear form can miss nonlinear relationships and is sensitive to outliers in squared-error fitting. Correlated predictors make individual coefficients unstable. Good predictive fit does not prove a causal effect.

**Why/when:** Linear regression is a strong baseline when a numeric target has approximately additive relationships or when a transparent, fast estimate is valuable.

**Interview-ready explanation:**
> Linear regression predicts a continuous response as a weighted sum of features and commonly fits coefficients by minimizing squared error. It is interpretable and efficient, but assumes a linear form in the chosen features and can be affected by outliers and collinearity. I inspect residuals and validate on held-out data.

**Worked example:** With `ŷ=50+12x`, a house with `x=3` rooms gets prediction `86` in the target units. The slope is a conditional model association, not a causal claim that adding a room always raises price by 12.

### Multiple Regression

Multiple regression extends linear regression to several input features. Each coefficient describes the model's fitted relationship with its feature while holding the other included features fixed.

Before interpreting coefficients, check units, coding, multicollinearity, residual patterns, and whether the relationship is plausibly linear. Categorical variables need encoding; interactions can represent effects that vary by another feature. A high-dimensional model with too little data can overfit.

**Why/when:** Multiple regression controls the model's prediction for several measured variables at once and is a useful baseline for structured numeric outcomes.

**Interview-ready explanation:**
> Multiple regression includes several predictors in one linear equation. A coefficient is the model's fitted change in target per one-unit feature change, holding other included features fixed. That interpretation depends on coding and assumptions; correlated features can make coefficients unstable even when predictions remain useful.

**Example:** For `price=β₀+β₁ area+β₂ age`, `β₁` is conditional on age in this model. If area and age are highly correlated, the data may not identify their separate contributions precisely.

### Polynomial Regression

Polynomial regression adds powers and interactions, such as `x`, `x²`, and `x³`, then fits a linear model in those constructed features. It can represent curved relationships while remaining linear in its coefficients.

Center or scale inputs where helpful; high powers can become numerically unstable. Higher degree increases flexibility and boundary oscillation/overfitting risk. Select degree using cross-validation and inspect predictions over the meaningful input range; avoid extrapolating far beyond observed data.

**Why/when:** Polynomial terms model smooth curvature while retaining a linear least-squares fitting procedure.

**Interview-ready explanation:**
> Polynomial regression expands inputs with powers and then fits a linear model to those features. It can capture curvature, but degree controls flexibility and high-degree models can oscillate or extrapolate wildly. I center/scale where useful and select degree through cross-validation.

**Worked example:** If `ŷ=1+2x+0.5x²`, then at `x=2`, prediction is `1+4+2=7`. The coefficient on `x²` gives curvature; it is not the marginal slope at every `x`.

### Ridge Regression

Ridge regression minimizes squared error plus an L2 penalty:

`Σᵢ(yᵢ−ŷᵢ)² + λΣⱼβⱼ²`.

The penalty shrinks coefficients toward zero but generally does not set them exactly to zero. It can stabilize estimates when predictors are correlated. Standardize features so the penalty treats coefficient scales comparably; do not penalize the intercept in the usual formulation. Select `λ` using cross-validation.

**Why/when:** Ridge is helpful when many features contribute modest signal or predictors are correlated, and reducing variance matters more than exact sparsity.

**Interview-ready explanation:**
> Ridge adds an L2 coefficient penalty to the data-fit loss. Increasing the penalty shrinks weights and can stabilize predictions, but usually retains all features. I scale features, tune the penalty within cross-validation, and compare the bias introduced against validation error.

**Tradeoff:** `λ=0` gives the unregularized fit; very large `λ` drives slopes toward zero and underfits. The precise scale of `λ` depends on loss normalization and implementation.

### Lasso Regression

Lasso uses an L1 penalty, `Σᵢ(yᵢ−ŷᵢ)² + λΣⱼ|βⱼ|`. It can set some coefficients exactly to zero, giving a sparse model and a form of feature selection.

With strongly correlated features, lasso may select one somewhat arbitrarily; selected features can vary across samples. Standardize inputs, tune `λ` on training folds, and do not interpret zero coefficient as proof of no relationship.

**Why/when:** Lasso is useful when a compact linear model is desired and many candidate features may be irrelevant.

**Interview-ready explanation:**
> Lasso uses an L1 penalty, which can set coefficients exactly to zero. This creates sparse fits, but correlated variables may compete so the selected set is unstable. I validate predictive performance and selection stability rather than presenting the selected variables as causal discoveries.

**Example:** If a feature's fitted coefficient becomes zero at a chosen penalty, the model ignores it in that fit; a different sample or correlated feature set could produce a nonzero coefficient instead.

### Elastic Net

Elastic Net combines L1 and L2 penalties:

`Loss + λ[αΣ|βⱼ| + (1−α)Σβⱼ²/2]`.

It can encourage sparsity while being more stable than lasso for groups of correlated predictors. Tune both overall strength `λ` and mixture `α` using cross-validation. As with other penalized linear models, scale numerical features appropriately.

**Why/when:** Elastic Net is a compromise for high-dimensional data with correlated predictors, combining feature sparsity with group-like shrinkage.

**Interview-ready explanation:**
> Elastic Net combines L1 and L2 penalties. `α` controls the mixture and `λ` controls overall strength, so both need tuning. Compared with lasso, its L2 component can retain correlated variables more stably; compared with ridge, its L1 component can create zeros.

**Pitfall:** Library conventions for `alpha` and `l1_ratio` may differ from symbols in a textbook formula. Check parameter definitions and standardize before interpreting the penalty.

**Worked example:** If `α=1`, Elastic Net's mixture is entirely L1 (lasso-like); if `α=0`, it is entirely L2 (ridge-like). At an intermediate mixture such as `0.5`, both penalties contribute, while `λ` still controls their overall strength.

### Decision Tree Regression

A regression tree recursively splits feature space into regions and predicts a value (often the training target mean) in each leaf. Splits are chosen to reduce within-node error such as squared error.

Trees capture nonlinearities and interactions with little feature scaling, and rules can be visualized for shallow trees. Deep trees can memorize training examples and produce discontinuous predictions. Limit depth/leaf size, validate, and remember that a tree usually cannot extrapolate smoothly beyond the target ranges represented in leaves.

**Why/when:** A regression tree is useful for interpretable piecewise rules and nonlinear interactions without requiring standardized features.

**Interview-ready explanation:**
> A regression tree recursively partitions feature space and predicts a constant, often a mean, in each leaf. It can model thresholds and interactions but is unstable and prone to overfitting when deep. I control leaf size/depth and inspect whether the stepwise prediction is appropriate.

**Worked example:** A split `area < 100` creates two regions; each leaf predicts its training-set average price. Inputs just below and above 100 may receive very different predictions.

### Random Forest Regression

A random forest fits many decision trees on bootstrap samples, using feature subsampling, then averages their predictions. Averaging reduces the variance of unstable individual trees.

It handles nonlinear tabular patterns with modest preprocessing and is less prone to overfitting than a single deep tree, but may be large and less interpretable. It generally does not extrapolate beyond training target ranges. Tune tree count, depth, and leaf size; use held-out evaluation and treat feature-importance rankings cautiously when predictors are correlated.

**Why/when:** Random forests are a robust nonlinear baseline for tabular regression when a single tree is too unstable.

**Interview-ready explanation:**
> A random forest averages many decorrelated trees trained on bootstrap samples and feature subsets. Averaging reduces variance and captures nonlinear interactions, but costs memory and interpretability. It usually interpolates among training responses rather than extrapolating a trend beyond them.

**Pitfall:** Adding trees often stabilizes predictions but does not cure leakage or unlimited tree depth. Compare out-of-bag estimates cautiously and retain a deployment-matched test set.

**Example:** For predicting home prices with nonlinear area and neighborhood effects, a forest can average many partition-based estimates. It may interpolate a high-end price but should not be expected to extrapolate a rising price trend beyond all observed homes.
## 6.2 Classification

### Logistic Regression

Binary logistic regression maps a linear score to a probability with the sigmoid:

`P(y=1|x)=σ(w·x+b)=1/(1+e^(−(w·x+b)))`.

It is a linear decision boundary in the chosen feature representation. Coefficients describe changes in log-odds, not direct percentage-point changes. Regularization is common; scaling helps penalty behavior. Choose the decision threshold based on costs and capacity rather than assuming `0.5` is always right.

**Why/when:** Logistic regression is a strong binary-classification baseline when a relatively simple, calibrated-after-checking probability model is useful.

**Interview-ready explanation:**
> Logistic regression applies a sigmoid to a linear score and is trained with log loss. Its coefficients are additive in log-odds, and a threshold turns probabilities into class decisions. I encode categories, scale for regularization, and choose a threshold based on error costs rather than defaulting blindly to 0.5.

**Worked calculation:** A logit of 0 gives probability `0.5`; a logit of `ln(3)` gives `3/(1+3)=0.75`. A probability is not a decision until a threshold or utility rule is selected.

### K-Nearest Neighbors

K-nearest neighbors (KNN) predicts from the labels of the `k` closest training examples; classification may use a majority or distance-weighted vote.

It is simple and can form nonlinear boundaries, but inference and memory can be expensive for large datasets. Results depend on distance metric, feature scale, `k`, and irrelevant dimensions. Standardize numeric features and tune `k` on training validation folds. In high dimensions, “nearest” points may not be meaningfully close.

**Why/when:** KNN is useful as a simple local baseline when examples are dense in a meaningful low-dimensional feature space.

**Interview-ready explanation:**
> KNN stores the training examples and predicts from nearby points under a selected distance. Small `k` is sensitive to noise; large `k` smooths the boundary but can miss local patterns. It has almost no fitting cost but potentially high prediction cost and memory.

**Example:** With `k=3` and neighbor labels `[A,A,B]`, majority vote predicts A. If one feature has values in thousands and another in fractions, scale them before Euclidean distance.

### Naive Bayes

Naive Bayes applies Bayes' rule and assumes features are conditionally independent given the class:

`P(y|x₁,…,xₚ) ∝ P(y) Πⱼ P(xⱼ|y)`.

Variants include Gaussian (continuous features), multinomial (counts), and Bernoulli (binary indicators). It is fast and often effective for text classification, especially with limited data. The independence assumption is often false, so probability estimates may be poorly calibrated even when ranking/class predictions are useful. Smoothing prevents zero likelihoods.

**Why/when:** Naive Bayes is a fast baseline for text/count features and small datasets, especially when training speed and simplicity matter.

**Interview-ready explanation:**
> Naive Bayes combines class priors and feature likelihoods using Bayes' rule, with conditional independence simplifying the joint likelihood. The assumption is often unrealistic, but classification can still work well. I choose Gaussian, multinomial, or Bernoulli variants to match the feature representation and smooth zero counts.

**Worked example:** If a word is unseen in all positive training documents, without smoothing its likelihood may become zero and wipe out the class score. Additive smoothing avoids that brittle result.

### Decision Trees

A classification tree recursively splits data to create increasingly pure class groups, using criteria such as Gini impurity or entropy. A leaf predicts a class or class distribution.

Trees support nonlinear decision boundaries, mixed feature types, and rule inspection. Small data changes can produce a different tree; deep trees overfit and probability estimates may be coarse. Control depth, minimum samples per leaf, and pruning with validation data. Check for biased splits and sensitive proxy variables.

**Why/when:** Trees suit threshold-based decisions and interactions, and can be explained more readily than an ensemble when kept shallow.

**Interview-ready explanation:**
> A classification tree recursively selects splits that reduce impurity, such as Gini or entropy, and predicts a class distribution at the leaf. It handles nonlinear boundaries without scaling, but is high variance and can create unstable rules. I prune or constrain it and validate each subgroup's errors.

**Worked example:** Gini impurity is `1−Σₖpₖ²`; a node with class proportions `(0.5,0.5)` has Gini `0.5`, while a pure `(1,0)` node has `0`. A split is useful when its weighted child impurity falls.

### Random Forest

A classification random forest averages or votes across trees trained on bootstrap samples with feature subsampling. It reduces variance relative to a single tree and handles many nonlinear interactions.

It is a strong tabular baseline but can be larger and less transparent than a linear model. Class probabilities may need calibration; raw vote fractions are not guaranteed calibrated. Compare recall/precision and subgroup errors, not accuracy alone. Feature importance can favor high-cardinality variables or distribute importance across correlated features.

**Why/when:** A random forest often provides strong out-of-the-box classification on structured features where nonlinear boundaries are plausible.

**Interview-ready explanation:**
> A random forest trains diverse trees using bootstrap samples and feature subsampling, then aggregates their votes or probabilities. It reduces variance compared with one tree, but is less interpretable and does not guarantee calibrated probabilities. I evaluate threshold-specific outcomes and use permutation or held-out importance carefully.

**Tradeoff:** More trees primarily improve ensemble stability at a compute and storage cost; depth and leaf size more directly control individual tree complexity.

**Example:** For classifying equipment failures from sensor summaries, a forest can model thresholds and feature interactions. Use its score to rank inspections, then calibrate and set a review threshold against the actual maintenance capacity.

### Support Vector Machines

A support vector machine (SVM) finds a decision boundary with a large margin between classes. Kernel functions, such as the RBF kernel, allow nonlinear boundaries without explicitly constructing every transformed feature.

SVMs can work well in high-dimensional spaces, but require careful scaling and tuning of regularization `C` and kernel parameters. Training can be expensive on large datasets, and outputs are not probabilities by default; probability calibration adds a separate step. Multiclass classification is built from binary decisions under implementation-specific strategies.

**Why/when:** SVMs can work well when class separation has a useful margin, particularly in high-dimensional settings with moderate sample sizes.

**Interview-ready explanation:**
> An SVM chooses a separating boundary with a large margin, balancing margin width against training errors through `C`. A kernel enables nonlinear boundaries. I scale inputs, tune kernel and regularization parameters, and calibrate scores separately if probabilities are needed.

**Pitfall:** A very large `C` may fit training data too tightly; an RBF kernel with poor gamma can make a boundary either overly local or nearly linear.

### Gradient Boosting

Gradient boosting builds an additive sequence of weak learners, commonly shallow trees. Each new learner is fitted to improve the current objective, often using gradients of the loss.

It can achieve strong performance on structured/tabular data and model complex interactions. It is sensitive to learning rate, number of trees, depth, and regularization; too many rounds can overfit. Use validation or early stopping and keep the validation data separate from the final test set.

**Why/when:** Gradient boosting is useful when a sequence of modest learners can correct residual structure and predictive accuracy on tabular data is important.

**Interview-ready explanation:**
> Boosting adds learners sequentially to improve an objective, often following its negative gradient. Learning rate and number of rounds interact: smaller steps usually require more trees. I use validation-based early stopping and tune the whole procedure rather than judging by training loss.

**Comparison:** Bagging trains trees largely independently and averages them; boosting builds learners sequentially to correct previous errors. Both can use trees, but reduce error in different ways.

**Example:** A boosting model may first learn that temperature predicts failures, then add a tree to correct errors for high-load machines. That sequential fit can improve accuracy but can also chase label noise if the number of rounds is unchecked.

### XGBoost

XGBoost is an optimized gradient-boosted tree implementation with regularization, efficient split finding, missing-value handling, and systems features such as parallelization.

It is a strong option for tabular data, but has many interacting hyperparameters and can consume significant compute. Handle categorical features according to the library version/API, validate missing-value semantics, and use early stopping correctly. A powerful library cannot compensate for leakage or a poorly defined target.

**Why/when:** XGBoost is useful for strong, flexible tabular baselines with mature regularization and efficient tree-building options.

**Interview-ready explanation:**
> XGBoost is an optimized gradient-boosted tree implementation with regularization and efficient training features. I compare it to a simpler baseline, tune depth/learning rate/rounds, and use a separate validation set for early stopping. Its implementation details and categorical support can change by version.

**Practical caution:** Keep a test set untouched by early stopping and hyperparameter search; otherwise the final score reflects selection on that test set.

### LightGBM

LightGBM is a gradient-boosted tree framework designed for efficient training, including histogram-based split finding and leaf-wise growth in common configurations.

Leaf-wise growth can improve fit efficiently but may overfit small datasets unless leaf count, minimum leaf data, and depth are controlled. It can be fast on large tabular datasets; performance depends on feature types, data size, and configuration. Benchmark against simpler models using the same split and metric.

**Why/when:** LightGBM is considered for large tabular data where histogram-based training can reduce compute and memory.

**Interview-ready explanation:**
> LightGBM uses histogram-based gradient boosting and commonly grows trees leaf-wise, which can reduce loss quickly but create deep branches. I control leaves and minimum data per leaf, and benchmark speed and quality on the actual dataset rather than assuming the library is always faster or better.

**Pitfall:** A model can overfit small data while achieving a lower training loss. Use temporal/group-aware validation where relevant and record categorical handling and version.

**Example:** For a large click-through table, LightGBM's histogram splits can speed training; cap leaves and require enough examples per leaf when the positive class has few observations.

### CatBoost

CatBoost is a gradient-boosting library with techniques designed to handle categorical variables and reduce target leakage during categorical feature processing.

It can reduce manual one-hot encoding and perform well on tabular data with categories. Declare categorical columns correctly and use the library's supported data formats. It is not automatically superior for every dataset; compare training cost, deployment constraints, and validation performance fairly.

**Why/when:** CatBoost is a candidate when categorical fields are important and a boosting implementation with built-in categorical processing is desirable.

**Interview-ready explanation:**
> CatBoost is a gradient-boosting library that includes categorical-feature techniques designed to reduce target leakage during encoding. It can simplify preprocessing, but still needs correct categorical declarations, valid splits, and fair comparison to other models.

**Pitfall:** Native categorical support does not make target leakage impossible; split and validation design still matter, and model inference dependencies must be deployable.
## 6.3 Core ML Concepts

### Loss Functions

A loss function measures mismatch for a prediction or example. Common regression losses:

- Mean squared error: `MSE=(1/n)Σ(yᵢ−ŷᵢ)²`, strongly penalizes large errors.
- Mean absolute error: `MAE=(1/n)Σ|yᵢ−ŷᵢ|`, more robust to outliers but less smooth at zero.

For binary classification, cross-entropy is `−[y log p +(1−y)log(1−p)]`. A loss is chosen to support learning; it need not be the same quantity stakeholders ultimately care about.

**Why/when:** The loss determines what errors training penalizes and therefore strongly shapes the fitted model.

**Interview-ready explanation:**
> A loss quantifies prediction error for an example. Squared error emphasizes large residuals, absolute error is more robust, and cross-entropy strongly penalizes confident wrong probabilities. I select a loss that matches the target and optimization needs, then separately report metrics relevant to users.

**Worked calculation:** For a positive class with `y=1`, cross-entropy at `p=0.9` is `−ln(0.9)≈0.105`; at `p=0.1`, it is `−ln(0.1)≈2.303`. Both predict the class at a 0.5 threshold differently, and the loss reflects confidence.

### Cost Functions

A cost/objective commonly aggregates losses over examples and may add a penalty:

`J(θ) = (1/n)Σᵢ ℓ(yᵢ,fθ(xᵢ)) + λR(θ)`.

Terminology varies: “loss” may mean a per-example error or the aggregate objective. Be explicit about the formula, reduction (sum or mean), class weights, and regularization. The optimization objective is not automatically the evaluation metric or business cost.

**Why it matters:** The objective is what the optimizer actually minimizes; calling it “cost” does not guarantee it reflects the real-world cost of decisions.

**Interview-ready explanation:**
> A cost or objective aggregates example losses and may include regularization or constraints. A training objective can differ from the evaluation metric because the latter may be non-differentiable or operational. I state the exact aggregation and penalty, then verify that improvements correspond to useful outcomes.

**Example:** Cross-entropy can train a classifier, while product owners may care about recall at a fixed review capacity. Tune the threshold on validation data rather than assuming minimizing cross-entropy selects that operating point.

### Overfitting

Overfitting occurs when a model fits noise, quirks, or leakage in the training data and performs worse on new examples. A large train/validation gap is a common clue.

Possible responses include reducing complexity, regularizing, collecting representative data, using leakage-safe cross-validation, and stopping training based on validation performance. More data helps only if it represents the intended population and labels are reliable.

**Why/when:** Diagnosing overfitting prevents a model with excellent training scores from being mistaken for a reliable predictor.

**Interview-ready explanation:**
> Overfitting is fitting sample-specific noise or artifacts so training performance is much better than performance on new examples. I inspect learning curves and validation results, then check leakage and split validity before applying regularization or reducing complexity.

**Example:** A deep tree can memorize individual training rows; increasing minimum leaf size may reduce variance, but a poor random split of repeated customers can falsely hide the problem.

### Underfitting

Underfitting occurs when a model cannot capture enough of the useful structure, leading to poor training and validation performance. A model that is too constrained, poorly optimized, or given uninformative features may underfit.

Consider a more expressive model, useful features, reduced regularization, or improved optimization—but verify data and label quality first. Increasing model complexity is not a remedy for a broken target or distribution mismatch.

**Why/when:** Underfitting indicates the current representation or optimization cannot capture enough of the signal, even on training examples.

**Interview-ready explanation:**
> Underfitting produces poor performance on both training and validation data. I check whether the model has sufficient capacity, whether features contain the needed information, whether training converged, and whether labels are consistent. A more complex model is justified only after those checks.

**Example:** A straight line may underfit a clearly curved relationship; adding a polynomial term may help. If both train and validation errors remain high because labels are random, complexity will not recover nonexistent signal.

### Bias-Variance Tradeoff

Bias is error from restrictive assumptions; variance is sensitivity to the particular training sample. Simple models often have higher bias and lower variance; flexible models can lower bias while increasing variance.

The goal is not to minimize one term in isolation, but to achieve low expected error on new data. The textbook decomposition applies under assumptions (for example squared error); use validation results rather than treating it as a literal explanation for every model.

**Why it matters:** It explains why added flexibility can improve fit but increase sensitivity to the training sample, motivating validation and regularization.

**Interview-ready explanation:**
> Bias reflects systematic error from restrictive assumptions; variance reflects sensitivity to the particular sample. Increasing model flexibility often lowers bias and raises variance. I seek the best validation generalization rather than the lowest training error, while remembering the formal decomposition depends on assumptions.

**Example:** A shallow tree may miss a real interaction (high bias); an unconstrained tree may change dramatically when a few training rows change (high variance).

### Regularization

Regularization discourages overly complex fits by adding a penalty, constraining model capacity, or using techniques such as dropout in neural networks. L1 can encourage sparsity; L2 tends to shrink coefficients smoothly.

Tune regularization using training/validation procedures, and scale features where coefficient penalties require it. Excessive regularization leads to underfitting. Regularization reduces some overfitting risk but does not fix leakage, sampling bias, or wrong labels.

**Why/when:** Regularization is appropriate when model capacity is high relative to data or coefficients/structures are unstable.

**Interview-ready explanation:**
> Regularization adds a preference for simpler or smoother models, such as an L1 or L2 penalty. It trades a little training fit for potential improvement on unseen data. I tune its strength on validation data and make sure feature scaling and the penalty definition are understood.

**Tradeoff:** Stronger penalties can lower variance but increase bias; they cannot correct a wrong target or make a biased sample representative.

**Example:** Ridge's L2 penalty shrinks correlated linear-model coefficients; lasso's L1 penalty can set some to zero. A shallower tree is another capacity constraint. Choose among these by validation performance and interpretability needs.

### Generalization

Generalization is performance on unseen data from the intended deployment distribution. Estimate it with an untouched test set and later monitor it in production; population or process changes can make the original estimate stale.

Evaluate more than one summary score: inspect error types, calibration when probabilities matter, subgroup performance, and uncertainty. A random independent test split is invalid when deployment is temporal, grouped, or otherwise dependent.

**Why it matters:** Generalization is the actual objective of learning: performance on future cases, not examples used to fit parameters.

**Interview-ready explanation:**
> Generalization is estimated performance on unseen data from the intended deployment process. I reserve independent data or use a realistic group/time split, report uncertainty and error types, and monitor after release for shift. A test score is a snapshot, not a lifetime guarantee.

**Example:** A random test split can estimate interpolation among existing users but not future new-user performance. Group-held-out testing answers the latter question more directly.
### Worked Workflow: House-Price Regression

Define the target as sale price at a known cutoff; use only information available before that cutoff. Split by time or property grouping if that better represents deployment. Compare a median-price baseline with a regularized linear model and a tree ensemble. Report MAE in currency units and inspect residuals by region and price range. Tune only on training/validation data, then evaluate once on the held-out test set.

```python
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

numeric = Pipeline([
    ("impute", SimpleImputer(strategy="median")),
    ("scale", StandardScaler()),
])
categorical = Pipeline([
    ("impute", SimpleImputer(strategy="most_frequent")),
    ("encode", OneHotEncoder(handle_unknown="ignore")),
])
features = ColumnTransformer([
    ("num", numeric, ["area", "bedrooms"]),
    ("cat", categorical, ["neighborhood"]),
])
price_model = Pipeline([("features", features), ("regressor", Ridge(alpha=1.0))])
price_model.fit(X_train, y_train)
```

Keep the preprocessing inside the estimator pipeline so cross-validation fits transforms on each training fold only.
