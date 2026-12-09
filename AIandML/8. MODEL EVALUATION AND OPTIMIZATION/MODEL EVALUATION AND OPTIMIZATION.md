Notes are prepared by Harshal Dhake

```text
8. MODEL EVALUATION AND OPTIMIZATION
│   │
│   ├── 8.1 Regression Metrics
│   │   ├── MAE
│   │   ├── MSE
│   │   ├── RMSE
│   │   └── R-Squared
│   │
│   ├── 8.2 Classification Metrics
│   │   ├── Confusion Matrix
│   │   ├── Accuracy
│   │   ├── Precision
│   │   ├── Recall
│   │   ├── F1-Score
│   │   ├── ROC-AUC
│   │   └── PR-AUC
│   │
│   ├── 8.3 Hyperparameter Tuning
│   │   ├── Grid Search
│   │   ├── Random Search
│   │   ├── Bayesian Optimization
│   │   └── Optuna
│   │
│   └── 8.4 Advanced Evaluation
│       ├── Cross Validation
│       ├── Error Analysis
│       ├── Model Calibration
│       ├── Feature Importance
│       ├── SHAP
│       └── LIME
│
```

## Metrics, Validation, and Tuning

Evaluation answers two different questions: **How well does the model perform on unseen data?** and **Is that performance useful for the decision being made?** Define the target population, prediction time, error costs, and success metric before tuning. Keep preprocessing and feature selection inside the training pipeline; computing them from the full dataset leaks information from validation/test data.

### 8.1 Regression Metrics

Let actual targets be \(y_i\), predictions be \(\hat y_i\), and \(n\) be the number of examples.

| Metric | Formula | Interpretation and caveat |
|---|---|---|
| MAE | \(\frac1n\sum_i |y_i-\hat y_i|\) | Average absolute miss in target units; relatively robust to outliers. |
| MSE | \(\frac1n\sum_i (y_i-\hat y_i)^2\) | Large errors receive quadratic penalty; units are squared. |
| RMSE | \(\sqrt{\text{MSE}}\) | Error in target units; still emphasizes large misses. |
| \(R^2\) | \(1-\frac{\sum_i(y_i-\hat y_i)^2}{\sum_i(y_i-\bar y)^2}\) | Improvement over predicting the evaluation-set mean; may be negative. |

**Worked example.** For actual values `[3, 5, 8]` and predictions `[2, 7, 8]`, absolute errors are `[1, 2, 0]`; MAE is \(1\), MSE is \(5/3\), and RMSE is about \(1.29\). The squared error makes the miss of 2 count more than twice the miss of 1. \(R^2\) is not “percent correct,” is not generally comparable across different target distributions, and does not prove that residuals are unbiased. Examine residuals versus fitted values and important input slices.

### 8.2 Classification Metrics

A binary confusion matrix compares actual and predicted labels:

| | Predicted positive | Predicted negative |
|---|---:|---:|
| Actual positive | TP | FN |
| Actual negative | FP | TN |

- **Accuracy** \(=(TP+TN)/(TP+FP+FN+TN)\): fraction correct. It can be misleading with imbalance; predicting “not fraud” for every transaction can be highly accurate and useless.
- **Precision** \(=TP/(TP+FP)\): among alerts, fraction that are truly positive. Relevant when false alarms are costly.
- **Recall / sensitivity** \(=TP/(TP+FN)\): fraction of positives detected. Relevant when misses are costly.
- **Specificity** \(=TN/(TN+FP)\): fraction of negatives correctly rejected.
- **F1** \(=2PR/(P+R)\): harmonic mean of precision and recall. It ignores true negatives and assumes equal emphasis on precision and recall. \(F_\beta=(1+\beta^2)PR/(\beta^2P+R)\) emphasizes recall for \(\beta>1\).

Thresholds matter: a classifier may output a probability, then a policy converts it to a class. A lower threshold usually raises recall and false positives; select it on validation data using real costs, not by inspecting the test set. In a review queue, for example, rank by risk and choose a threshold that matches review capacity, then report precision at that operating point.

**ROC-AUC** is the area under the receiver operating characteristic (TPR versus FPR) curve and measures ranking across thresholds. It can look strong when positives are extremely rare. **PR-AUC** summarizes precision versus recall and focuses on the positive class; its baseline depends on prevalence. State the averaging convention (micro, macro, weighted) for multiclass scores. For multiclass problems, inspect per-class confusion and scores: a weighted average can hide a poor minority class.

### 8.3 Hyperparameter Tuning

Parameters are learned from training data; hyperparameters (such as tree depth, regularization strength, learning rate, or number of neighbors) configure learning. Tune against a validation procedure, then evaluate once on the final untouched test set.

- **Grid search** enumerates every combination in a preselected finite grid. It is reproducible and convenient for a small space, but cost grows multiplicatively and coarse grids can miss good values.
- **Random search** samples combinations, often from suitable distributions (for example, log-uniform for a positive learning rate). It explores more distinct values for a fixed budget and is usually a stronger baseline for many continuous dimensions.
- **Bayesian optimization** models the relationship between settings and observed validation scores, then selects trials balancing exploration and exploitation. It can save expensive evaluations, but results depend on search-space definitions and noisy objectives.
- **Optuna** is a framework for defining objectives, suggesting parameters, recording trials, pruning unpromising runs, and parallelizing studies. It is a tool, not an optimization algorithm by itself; set seeds where possible and record data/model versions.

```python
# scikit-learn-style example: preprocessing is fitted within each CV fold.
from sklearn.model_selection import RandomizedSearchCV, StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

pipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000))
search = RandomizedSearchCV(
    pipe,
    {"logisticregression__C": [0.01, 0.1, 1, 10, 100]},
    n_iter=5,
    scoring="average_precision",
    cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=7),
    random_state=7,
)
search.fit(X_train, y_train)
```

The snippet assumes numeric features and an already separated training set. Fit the selected pipeline on training data only; do not repeatedly optimize against test results.

### 8.4 Advanced Evaluation

**Cross-validation.** Split data into folds, fit on all but one fold, score on the held-out fold, and aggregate. Stratified folds preserve class proportions for classification. Use grouped folds when multiple rows belong to one person/device, so that one entity cannot appear in both train and validation. Use forward-chaining or rolling-origin splits for time-ordered data; ordinary shuffled folds leak future information. Cross-validation estimates variability but does not remove dataset bias.

**Error analysis.** Start with a baseline and aggregate score, then review false positives, false negatives, large residuals, and borderline examples. Segment by meaningful cohorts (time, geography, device, language, or data quality), checking sample sizes and uncertainty. This often reveals label errors, missing features, distribution shift, or an inappropriate threshold. Avoid repeatedly changing the model based on the final test set.

**Model calibration.** A calibrated classifier's predictions near 0.8 should be positive about 80% of the time on comparable data. Calibration is distinct from discrimination/ranking. Check reliability diagrams and Brier score \(=\frac1n\sum_i(p_i-y_i)^2\); binning can obscure small groups. Platt/sigmoid or isotonic calibration should be fitted using held-out or cross-validated predictions, never predictions from the same observations used to fit the base model. Calibration can drift when prevalence changes.

**Feature importance.** Built-in tree impurity importance can favor high-cardinality features and correlated variables can divide importance. Permutation importance measures the score drop after shuffling a feature on held-out data; it can understate correlated features and may produce unrealistic combinations. Importance describes model reliance under a particular dataset and metric, not causation.

**SHAP.** Shapley additive explanations attribute a prediction relative to a chosen background/reference distribution. Values are useful for local and aggregated inspection, but depend on the explainer, baseline, feature dependence assumptions, and data. A positive contribution is not a causal effect.

**LIME.** Local Interpretable Model-agnostic Explanations fit a simple surrogate around one prediction using perturbed samples. Results can vary with sampling and neighborhood size; the explanation is local, not a faithful global model description. Validate explanations with domain experts and perturbation tests before using them in high-stakes decisions.

**Common mistakes:** choosing accuracy for a rare class; reporting a single metric without the operating threshold; leakage from preprocessing or repeated entity records; tuning on the test set; comparing metrics computed on different populations; and treating feature attribution as causal proof.

## Topic-by-Topic Interview Notes

### MAE

**Definition:** Mean absolute error is the arithmetic mean of \(|y_i-\hat y_i|\).<br>
**Why it matters:** It states the average size of a miss in the target's units and is less dominated by a few extreme residuals than squared-error metrics.<br>
**Interview answer:** “I use MAE when a typical absolute miss is easy to explain to stakeholders and I do not want large errors to receive a quadratic penalty. I still inspect the error distribution because the mean can hide a costly tail.”<br>
**Worked example:** Errors of 2, 1, and 5 units give \((2+1+5)/3=2.67\) units MAE.<br>
**Pitfall:** MAE is nondifferentiable at zero (handled by common optimizers) and gives equal weight to all absolute misses; that may not reflect asymmetric business costs.<br>

### MSE

**Definition:** Mean squared error is \(\frac1n\sum_i(y_i-\hat y_i)^2\).<br>
**Why it matters:** Squaring penalizes large residuals strongly and yields a smooth objective useful in many regression models.<br>
**Interview answer:** “MSE is appropriate when large errors should be disproportionately expensive. I remember that it is measured in squared target units, so I usually pair it with RMSE for communication.”<br>
**Worked example:** Residuals \([-1,2]\) give MSE \((1+4)/2=2.5\).<br>
**Pitfall:** A single outlier can dominate the score; investigate whether it is a valid rare event, label error, or evidence that a robust loss is needed.<br>

### RMSE

**Definition:** Root mean squared error is \(\sqrt{\mathrm{MSE}}\).<br>
**Why it matters:** It retains MSE's emphasis on large errors while returning the result to the target's units.<br>
**Interview answer:** “I report RMSE when large misses matter and stakeholders need an error scale in the original units. I compare it with MAE: a much larger RMSE often signals a long tail of large residuals.”<br>
**Worked example:** If MSE is 2.5, RMSE is \(\sqrt{2.5}\approx1.58\) units.<br>
**Pitfall:** It is not the typical absolute error and is not directly comparable across targets with different scales.<br>

### R-Squared

**Definition:** \(R^2=1-\mathrm{SSE}/\mathrm{SST}\), comparing residual sum of squares with a mean-prediction baseline on the evaluated sample.<br>
**Why it matters:** It describes relative squared-error improvement over that baseline and can flag a model worse than predicting the evaluation mean.<br>
**Interview answer:** “I use \(R^2\) as a relative fit summary, but I also report an error in domain units and inspect residuals; it does not say whether predictions are useful or unbiased.”<br>
**Worked example:** \(\mathrm{SSE}=20\), \(\mathrm{SST}=100\) gives \(R^2=0.8\).<br>
**Pitfall:** It may be negative on held-out data, does not mean ‘80% accurate,’ and can be undefined for a constant target.<br>

### Confusion Matrix

**Definition:** A confusion matrix tabulates actual versus predicted classes; binary cells are TP, FP, FN, and TN.<br>
**Why it matters:** It exposes which error type a model makes instead of collapsing all errors into one score.<br>
**Interview answer:** “I start with the confusion matrix at the chosen threshold, then compute the metrics that correspond to the costs of false alarms and missed positives.”<br>
**Worked example:** With TP=8, FP=2, FN=4, TN=86, there are 10 predicted positives and 12 actual positives.<br>
**Pitfall:** State which class is positive and the row/column convention. Counts alone are not comparable across datasets of different sizes or prevalence.<br>

### Accuracy

**Definition:** Accuracy is the fraction of examples correctly classified: \((TP+TN)/N\).<br>
**Why it matters:** It is intuitive when classes and error costs are reasonably balanced.<br>
**Interview answer:** “I include accuracy for a balanced problem, but I check per-class recall and a confusion matrix because overall correctness can hide minority-class failure.”<br>
**Worked example:** The matrix above has accuracy \((8+86)/100=94\%\), while it misses one third of actual positives.<br>
**Pitfall:** A classifier that always predicts the majority class can have high accuracy and zero usefulness for the rare class.<br>

### Precision

**Definition:** Precision \(=TP/(TP+FP)\) is the proportion of predicted positives that are truly positive.<br>
**Why it matters:** It matters when each alert triggers a costly review or intervention.<br>
**Interview answer:** “For a review queue, I ask how many flagged cases are actually relevant; then I evaluate precision at the capacity-compatible threshold.”<br>
**Worked example:** In the matrix above, precision \(=8/(8+2)=0.80\).<br>
**Pitfall:** Precision is undefined when the system predicts no positives; report the convention and counts, and do not optimize precision while ignoring missed cases.<br>

### Recall

**Definition:** Recall or sensitivity \(=TP/(TP+FN)\) is the proportion of actual positives detected.<br>
**Why it matters:** It matters when missing a positive case is especially costly, such as a safety defect or a screening signal.<br>
**Interview answer:** “I report recall alongside precision because finding more positives usually creates more false alarms. I select the operating point using the cost and capacity constraints.”<br>
**Worked example:** Recall \(=8/(8+4)=0.667\).<br>
**Pitfall:** A model that labels everything positive has perfect recall but may have unacceptable precision.<br>

### F1-Score

**Definition:** \(F_1=2PR/(P+R)\), the harmonic mean of precision and recall.<br>
**Why it matters:** It gives one summary when both false positives and false negatives matter and true negatives are not the focus.<br>
**Interview answer:** “F1 is useful for comparing a balance of precision and recall, but it does not encode the actual cost ratio; I also show each component and the threshold.”<br>
**Worked example:** \(P=0.8\), \(R=2/3\) gives \(F_1\approx0.727\).<br>
**Pitfall:** F1 ignores true negatives, depends on class prevalence, and does not have a universal best threshold.<br>

### ROC-AUC

**Definition:** Area under the ROC curve summarizes true-positive rate versus false-positive rate as the classification threshold varies.<br>
**Why it matters:** It assesses ranking quality without committing to a single threshold.<br>
**Interview answer:** “ROC-AUC estimates how often a random positive is ranked above a random negative. I still choose and report an operational threshold separately.”<br>
**Worked example:** AUC 0.5 corresponds to random ranking in expectation; 1.0 is perfect ranking on that sample.<br>
**Pitfall:** With severe imbalance, a low false-positive rate can still mean many false alarms; ROC-AUC does not measure calibration.<br>

### PR-AUC

**Definition:** Area under the precision-recall curve summarizes precision as recall changes across thresholds.<br>
**Why it matters:** It focuses on positive-class retrieval and is often more informative when positives are rare.<br>
**Interview answer:** “I prefer PR-AUC for rare-event detection because it makes the quality of positive predictions visible, and I compare it with the prevalence baseline.”<br>
**Worked example:** If positives make up 2% of examples, an uninformative ranking has roughly 2% precision across recall; improvement must be judged against that baseline.<br>
**Pitfall:** PR-AUC definitions/interpolation vary; specify the implementation and prevalence, and do not treat it as a threshold-specific score.<br>

### Grid Search

**Definition:** Grid search evaluates every combination in a finite, explicitly supplied hyperparameter grid.<br>
**Why it matters:** It is transparent and exhaustive for small discrete spaces.<br>
**Interview answer:** “I use a small grid when the search space is low-dimensional and interpretable, with cross-validation inside the training partition.”<br>
**Worked example:** Three values of `C` and two regularizers require six configurations; five folds require 30 fits.<br>
**Pitfall:** Runtime multiplies across combinations and folds; a grid can miss good values between points and waste trials on unimportant dimensions.<br>

### Random Search

**Definition:** Random search samples hyperparameter combinations from specified ranges or distributions.<br>
**Why it matters:** With a fixed budget it explores many values in influential dimensions without enumerating every combination.<br>
**Interview answer:** “I usually compare random search with a simple baseline when continuous hyperparameters are involved; I use log-scaled sampling for values spanning orders of magnitude.”<br>
**Worked example:** Ten trials from a 5-by-20-by-10 grid test ten distinct settings rather than only ten points along a fixed grid axis.<br>
**Pitfall:** Results depend on search distributions and random seed; preserve trial logs and never treat the best noisy trial as certainty.<br>

### Bayesian Optimization

**Definition:** Bayesian optimization uses a surrogate model of the objective and an acquisition rule to select the next expensive trial.<br>
**Why it matters:** It can use prior trial outcomes efficiently when each model fit is costly.<br>
**Interview answer:** “It is useful for expensive black-box tuning because it chooses promising yet informative experiments; I still define a sensible search space and validation objective.”<br>
**Worked example:** After several trials show strong scores near a learning rate of \(10^{-3}\), the next trial may explore nearby values while retaining some exploration elsewhere.<br>
**Pitfall:** It can be less useful for cheap, noisy, high-dimensional, or highly parallel objectives; it cannot compensate for leakage or a poor metric.<br>

### Optuna

**Definition:** Optuna is a hyperparameter optimization framework that provides search spaces, samplers, trial tracking, and pruning.<br>
**Why it matters:** It helps organize repeatable tuning studies and stop clearly unpromising trials early.<br>
**Interview answer:** “I define an objective that uses a leakage-safe validation scheme, let Optuna suggest settings, and save the study and data/model versions for reproducibility.”<br>
**Worked example:** A trial can suggest `C` on a log scale, fit cross-validation folds, and return mean validation average precision.<br>
**Pitfall:** Pruning based on an unrepresentative early metric can discard good configurations; the framework does not make an invalid objective valid.<br>

### Cross Validation

**Definition:** Cross-validation repeatedly fits on a subset of training data and evaluates on held-out folds.<br>
**Why it matters:** It gives a more stable model-selection estimate when data is limited.<br>
**Interview answer:** “I match the split to the data-generation process—stratified for labels, grouped for repeated entities, and chronological for forecasting—and keep an independent final test set.”<br>
**Worked example:** In 5-fold CV, each observation is validation once and training in the other four folds.<br>
**Pitfall:** Random folds leak across people, sites, or time; CV does not correct a biased or unrepresentative dataset.<br>

### Error Analysis

**Definition:** Error analysis is systematic inspection of incorrect or costly predictions and the conditions under which they occur.<br>
**Why it matters:** It turns a scalar score into actionable hypotheses about missing data, labels, features, thresholds, or subgroup performance.<br>
**Interview answer:** “I stratify errors by meaningful cohorts and review examples with domain experts, then test one concrete hypothesis on validation data.”<br>
**Worked example:** A false-negative review finds that all missed cases occur on low-resolution scans; this motivates a data-quality feature or targeted collection.<br>
**Pitfall:** Cherry-picking anecdotes or repeatedly tuning on the test set creates misleading improvements; include counts and uncertainty by slice.<br>

### Model Calibration

**Definition:** Calibration means predicted probabilities agree with empirical event frequencies among predictions with similar confidence.<br>
**Why it matters:** Decisions based on risk thresholds or expected cost require meaningful probabilities, not merely good ranking.<br>
**Interview answer:** “I distinguish calibration from discrimination, inspect a reliability curve and a proper scoring rule, and fit any calibrator on held-out predictions.”<br>
**Worked example:** Of 100 cases assigned probability near 0.7, calibration expects roughly 70 positives, subject to sampling uncertainty.<br>
**Pitfall:** Calibration can drift with prevalence or population changes; evaluate on representative data and do not calibrate on the final test set.<br>

### Feature Importance

**Definition:** Feature importance measures a model's reliance on a feature under a specified estimator, dataset, and score.<br>
**Why it matters:** It helps prioritize investigation and communicate patterns but does not establish a causal effect.<br>
**Interview answer:** “I prefer held-out permutation importance when I need model-agnostic reliance, and I check correlated features and subgroup stability.”<br>
**Worked example:** Shuffling one column lowers validation AUC by 0.08, suggesting the fitted model uses information in that column.<br>
**Pitfall:** Correlation can mask or split importance; impurity-based scores can favor high-cardinality variables; neither proves changing the feature changes the outcome.<br>

### SHAP

**Definition:** SHAP assigns additive feature contributions relative to a baseline using Shapley-value ideas.<br>
**Why it matters:** It offers consistent local attributions under chosen assumptions and can be aggregated to summarize patterns.<br>
**Interview answer:** “I explain a prediction as baseline plus feature contributions, while making clear that the baseline and dependence assumptions affect the result.”<br>
**Worked example:** A log-odds prediction may be decomposed into a baseline of 0.2 plus feature contributions summing to 0.9; contributions are not probabilities unless transformed carefully.<br>
**Pitfall:** SHAP values are not causal explanations, correlated inputs complicate allocation, and a plausible chart can still mislead if the background data is inappropriate.<br>

### LIME

**Definition:** LIME approximates a model near one observation with a simpler interpretable model fitted to perturbed samples.<br>
**Why it matters:** It can provide a local, model-agnostic sketch when the full predictor is complex.<br>
**Interview answer:** “I use LIME as a local diagnostic, test whether the explanation is stable under reasonable sampling choices, and never present it as a global rule.”<br>
**Worked example:** Around one email, a sparse linear surrogate may assign positive weight to a suspicious phrase and negative weight to a trusted sender feature.<br>
**Pitfall:** Perturbations may be unrealistic and explanations unstable; fidelity to the black box must be checked in the local neighborhood.<br>