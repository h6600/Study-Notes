Notes are prepared by Harshal Dhake

```text
3. MATHEMATICS AND STATISTICS
│   │
│   ├── 3.1 Linear Algebra
│   │   ├── Scalars
│   │   ├── Vectors
│   │   ├── Matrices
│   │   ├── Tensors
│   │   ├── Dot Product
│   │   ├── Matrix Multiplication
│   │   ├── Eigenvalues / Eigenvectors
│   │   └── Singular Value Decomposition
│   │
│   ├── 3.2 Calculus
│   │   ├── Functions and Limits
│   │   ├── Derivatives
│   │   ├── Partial Derivatives
│   │   ├── Chain Rule
│   │   ├── Gradients
│   │   └── Gradient Descent
│   │
│   ├── 3.3 Probability
│   │   ├── Probability Rules
│   │   ├── Conditional Probability
│   │   ├── Bayes Theorem
│   │   ├── Random Variables
│   │   ├── Probability Distributions
│   │   └── Expected Value
│   │
│   └── 3.4 Statistics
│       ├── Mean / Median / Mode
│       ├── Variance
│       ├── Standard Deviation
│       ├── Correlation / Covariance
│       ├── Hypothesis Testing
│       ├── Confidence Intervals
│       ├── P-Values
│       └── Statistical Sampling
│
```

## 3.1 Linear Algebra

Linear algebra provides compact notation for datasets, transformations, and model parameters. In a common tabular convention, `X ∈ R^(n×p)` has `n` observations as rows and `p` features as columns.

### Scalars

A scalar is a single number, such as a learning rate `η = 0.01`. It has magnitude but no array axes. Scalars can scale vectors and matrices: `2[1, 3] = [2, 6]`.

**Why it matters:** Model coefficients, loss values, thresholds, and learning rates are scalars; confusing a scalar with an array can cause shape and broadcasting errors in code.

**Interview-ready explanation:**
> A scalar is a single numerical value, the zero-dimensional case of an array. Multiplying a vector or matrix by a scalar scales each element. I still pay attention to units and dtype because a scalar learning rate of 0.01 has different meaning from 0.01 percent.

**Worked example:** If `x=[2,−1]` and the scalar weight is `3`, then `3x=[6,−3]`; the direction is retained and the magnitude is tripled.

### Vectors

A vector is an ordered one-dimensional collection. A feature row might be `x = [2, 5, 1]`; its order and meaning must match the model's training schema. The length of a vector is its dimension. A vector's norm measures magnitude, for example the Euclidean norm `||x||₂ = sqrt(Σᵢ xᵢ²)`.

**Pitfall:** A row vector and column vector are not interchangeable in matrix algebra even if software stores both as one-dimensional arrays. Shapes matter.

**Why/when it matters:** A feature vector represents one observation; a parameter vector represents learned weights. Dot products and distances operate on vectors, so consistent feature order is essential.

**Interview-ready explanation:**
> A vector is an ordered list of values in a vector space. Its coordinates have meaning relative to a basis and schema, and its norm measures magnitude. Before comparing vectors I check dimensions, scaling, and whether Euclidean distance is appropriate.

**Worked example:** Euclidean distance from `[1,2]` to `[4,6]` is `sqrt((4−1)²+(6−2)²)=5`. If the second feature is measured in thousands and the first in units, standardization may be needed before this distance is meaningful.

### Matrices

A matrix is a two-dimensional array of numbers. A dataset is often represented as a matrix; a linear transformation can be written `y = Ax`. Matrix shape determines which operations are valid. For `A` of shape `m×n` and `x` of shape `n×1`, `Ax` has shape `m×1`.

**Why it matters:** A batch of examples can be processed together as `Xw`; this is the basic computational form of many linear predictors and neural-network layers.

**Interview-ready explanation:**
> A matrix stores values in rows and columns and can represent either tabular examples or a linear transformation. For `X` shaped `n×p` and weights `w` shaped `p×1`, `Xw` produces one prediction per row. I check dimensions before multiplying and remember that multiplication order matters.

**Worked example:** If `X=[[1,2],[3,4]]` and `w=[2,−1]ᵀ`, then `Xw=[0,2]ᵀ`. Each row is a separate dot product with the same weights.

### Tensors

A tensor generalizes scalars, vectors, and matrices to arrays with more axes. For example, a batch of color images may have shape `(batch, height, width, channels)`. “Tensor” describes the array structure; it does not imply a particular framework or hardware.

**Pitfall:** Confirm axis order, dtype, and units. A silent channel-order mismatch can make image inputs meaningless while still being numerically valid.

**Why it matters:** Deep-learning libraries batch multiple examples and represent sequences, images, and video as tensors; the axes determine how an operation is applied.

**Interview-ready explanation:**
> A tensor is a multidimensional array: a scalar has rank zero, a vector rank one, and a matrix rank two. The tensor's shape describes each axis, while rank is the number of axes. I state axis meanings—such as batch, time, and feature—because equal shapes can still encode different data layouts.

**Example:** A batch of 32 RGB images at 224×224 may have shape `(32,224,224,3)` in channels-last form or `(32,3,224,224)` in channels-first form; the model must receive the layout it expects.

### Dot Product

For `a,b ∈ Rⁿ`, the dot product is `a·b = Σᵢ aᵢbᵢ`. Example: `[2, 1]·[3, 4] = 2×3 + 1×4 = 10`.

In a linear model, `ŷ = w·x + b` combines weighted features. Geometrically, the dot product is related to vector alignment: `a·b = ||a|| ||b|| cos θ`. It is sensitive to vector scale, so cosine similarity divides by the norms when direction rather than magnitude is the desired comparison.

**Why it matters:** Linear prediction, attention scores, projections, and cosine similarity all rely on dot products.

**Interview-ready explanation:**
> The dot product multiplies corresponding coordinates and sums them. It is a scalar measure of weighted alignment; with a model weight vector, it becomes the linear part of a prediction. Magnitude affects the result, so I normalize vectors when I specifically want directional similarity.

**Worked calculation:** `a=[1,2,−1]`, `b=[3,0,4]`: `a·b=3+0−4=−1`. A negative result indicates opposing aggregate alignment in this coordinate system, not a probability.

### Matrix Multiplication

For `A` with shape `m×n` and `B` with shape `n×k`, `C = AB` has shape `m×k`, with `Cᵢⱼ = Σᵣ AᵢᵣBᵣⱼ`. Example:

`[[1, 2], [3, 4]] [[2], [1]] = [[4], [10]]`.

Matrix multiplication is generally not commutative: `AB` may differ from `BA`, or only one product may be defined. It composes linear transformations and batches many dot products efficiently.

**Why it matters:** Matrix multiplication is the central operation in linear layers and efficient batch inference; optimized numerical libraries execute it on CPUs and accelerators.

**Interview-ready explanation:**
> To multiply `A(m×n)` by `B(n×k)`, inner dimensions must match and the result has shape `m×k`. Each output cell is a row-column dot product. I check both shape and orientation, since transposing a matrix changes the operation and `AB` is not generally `BA`.

**Common pitfall:** Elementwise multiplication is not matrix multiplication. For a batch `X(n×p)` and weights `W(p×q)`, `X @ W` returns `n×q`, while `X * W` applies broadcasting rules instead.

### Eigenvalues / Eigenvectors

For a square matrix `A`, a nonzero vector `v` is an eigenvector if `Av = λv`; `λ` is its eigenvalue. The transformation changes the vector's scale (or sign) without changing its direction.

**Example:** For `A = [[2,0],[0,3]]`, `[1,0]` is an eigenvector with eigenvalue `2`; `[0,1]` has eigenvalue `3`.

Eigenvectors appear in PCA and dynamical systems. Not every matrix has a full set of real eigenvectors, and eigenvector signs are arbitrary. Numerical results can be sensitive when eigenvalues are close.

**Why it matters:** Eigenvectors identify directions preserved by a transformation; eigenvalues quantify scaling along those directions. PCA uses eigenvectors of a covariance matrix to find principal axes.

**Interview-ready explanation:**
> An eigenvector of a square matrix is a nonzero direction that the matrix maps to a scaled version of itself; the scale is its eigenvalue. This helps analyze repeated transformations and variance directions. I do not assume every matrix has real eigenvectors or that a numerical eigenvector's sign has meaning.

**Worked example:** For `A=diag(2,3)`, applying `A` to `[1,0]` gives `[2,0]`, so the direction is unchanged and eigenvalue is 2. Applying it to `[0,1]` gives `[0,3]`, eigenvalue 3.

### Singular Value Decomposition

Any real matrix `A` can be factored as `A = UΣVᵀ`, where `U` and `V` have orthonormal columns and `Σ` contains nonnegative singular values. Large singular values correspond to directions that explain more of the matrix's magnitude/variation.

Keeping only the largest `k` singular values gives a rank-`k` approximation. It can compress data or reveal low-dimensional structure. Truncation loses information; whether it is useful depends on the application and scaling. PCA can be computed through SVD of centered data.

**Why/when:** SVD is useful for low-rank approximation, least-squares problems, and robust numerical analysis, including rectangular or rank-deficient matrices.

**Interview-ready explanation:**
> SVD factors any real matrix into left singular directions, nonnegative singular values, and right singular directions. Truncating small singular values gives the best rank-k approximation under common matrix norms. In PCA, SVD of centered data avoids explicitly forming a covariance matrix and is often numerically preferable.

**Worked example:** If singular values are `[10,2,0.1]`, keeping the first two retains most energy: squared singular-value energy is `100+4+0.01`; the first two account for `104/104.01≈99.99%`. This does not guarantee retaining all predictive information.

## 3.2 Calculus

Calculus describes how a function changes. In ML, derivatives reveal how an objective changes as model parameters move.

### Functions and Limits

A function maps input values to output values, such as `f(x)=x²`. A limit describes the value a function approaches near an input: `lim_(x→2) x² = 4`. Continuity means small input changes produce small output changes at that point.

Optimization methods often assume the objective is sufficiently smooth. Real models can include non-differentiable points (for example ReLU at zero); many such functions still have usable subgradients.

**Why/when:** Limits formalize slopes and convergence; continuity helps reason about small input changes, numerical approximations, and whether optimization is well-behaved.

**Interview-ready explanation:**
> A function maps an input to an output, while a limit describes the value approached as the input approaches a point. Continuity means the function's value agrees with that limit. ML objectives are often differentiable almost everywhere, though kinks can be handled with subgradients or implementation-specific derivative conventions.

**Example:** `f(x)=x²` approaches 4 from either side as `x` approaches 2. By contrast, a step function jumps at its threshold, so a tiny input change there can produce a large output change.

### Derivatives

The derivative is the instantaneous rate of change:

`f'(x) = lim_(h→0) [f(x+h)-f(x)]/h`.

For `f(x)=x²`, `f'(x)=2x`; at `x=3`, the slope is `6`. A positive derivative means a small increase in `x` increases `f` locally; a negative derivative means it decreases it. A zero derivative is a stationary point, not necessarily a minimum.

**Why it matters:** Derivatives provide efficient direction and sensitivity information for fitting models and understanding how predictions respond to parameter changes.

**Interview-ready explanation:**
> A derivative is the limit of the average rate of change as the input interval shrinks to zero. It is the local slope for a scalar function. At a stationary point the derivative is zero, but the point could be a minimum, maximum, or saddle in higher dimensions.

**Worked calculation:** For `f(x)=x²+2x`, `f'(x)=2x+2`; at `x=1`, the slope is 4. A small increase of 0.01 changes `f` by approximately `4×0.01=0.04`.

### Partial Derivatives

For a multivariable function, a partial derivative changes one variable while holding the others fixed. If `f(x,y)=x²+3y`, then `∂f/∂x=2x` and `∂f/∂y=3`.

At `(2,1)`, the partial derivatives are `(4,3)`. They describe coordinate-wise local sensitivity. Feature scale matters: a derivative's magnitude depends on units.

**Why/when:** A model objective depends on many parameters; partial derivatives identify how changing each one alone affects the objective locally.

**Interview-ready explanation:**
> A partial derivative differentiates with respect to one variable while holding the others fixed. It is one component of the gradient. This is a local sensitivity, not a causal effect, and its numerical size depends on the parameter's units and scale.

**Worked calculation:** For `f(x,y)=x²+3y`, at `(2,1)` a small change `Δx=0.1` with `y` fixed changes `f` by approximately `(∂f/∂x)Δx=4×0.1=0.4`.

### Chain Rule

The chain rule differentiates a composition: if `z=f(u)` and `u=g(x)`, then `dz/dx = (df/du)(du/dx)`. For `z=(3x+1)²`, `dz/dx = 2(3x+1)×3 = 18x+6`.

Neural-network backpropagation applies the chain rule from output layers back through earlier operations, reusing intermediate derivatives. A common error is omitting a derivative factor from an intermediate layer.

**Why it matters:** Deep models are compositions of functions. The chain rule lets training compute how an early parameter affects a final loss without perturbing every parameter separately.

**Interview-ready explanation:**
> The chain rule multiplies local derivatives along a composition. Backpropagation is an efficient application of it through a computational graph, using cached activations and gradients. If a layer's local derivative is omitted or shapes are misaligned, gradients are wrong even if the forward prediction looks valid.

**Worked example:** For `z=(3x+1)²` at `x=1`, the inner value is 4; outer derivative is `2×4=8`, inner derivative is 3, so `dz/dx=24`, matching `18x+6` at 1.

### Gradients

The gradient of scalar-valued `L(θ₁,…,θₚ)` is the vector of partial derivatives:

`∇L(θ) = [∂L/∂θ₁, …, ∂L/∂θₚ]`.

It points in the direction of steepest local increase under the usual Euclidean geometry; `−∇L` points toward steepest local decrease. If parameters use different units or geometry, this direction may not be the best-scaled update.

**Why/when:** Gradients let optimizers update many parameters together and are the core signal in neural-network backpropagation.

**Interview-ready explanation:**
> The gradient stacks every partial derivative of a scalar objective. Under Euclidean distance, it points toward the steepest local increase, so gradient descent steps in the negative direction. A gradient is local; it does not promise a global optimum, and feature scaling can affect optimization conditioning.

**Worked calculation:** For `L(w,b)=(w−2)²+(b+1)²`, at `(w,b)=(0,0)`, the gradient is `(-4,2)`. A small descent step decreases `w` and decreases `b`, moving toward `(2,-1)`.

### Gradient Descent

Gradient descent updates parameters by

`θ_(t+1) = θ_t − η ∇L(θ_t)`,

where `η` is the learning rate. For `L(w)=(w−3)²`, `dL/dw=2(w−3)`. Starting at `w=0` with `η=0.1`, the first update is `0−0.1×(−6)=0.6`, closer to the minimum `w=3`.

Too-large a learning rate can overshoot or diverge; too-small a rate can make progress slow. Batch gradient descent uses all training examples per step; stochastic and mini-batch variants use subsets, trading gradient noise for computational efficiency. Monitor a held-out objective as well as training loss.

**Worked example:** For `L(w)=(w−3)²`, start at `w=0`, use `η=0.1`, and compute gradient `2(0−3)=−6`. The next point is `w=0−0.1(−6)=0.6`; the loss falls from 9 to 5.76.

**Why/when:** Gradient descent is a general optimization method for differentiable or subdifferentiable objectives, especially when closed-form fitting is impractical.

**Interview-ready explanation:**
> Gradient descent repeatedly subtracts a learning-rate-scaled gradient from the parameters. The learning rate controls step size; mini-batches make updates cheaper and noisier. I monitor loss, check gradient/learning-rate behavior, and use validation performance to detect when optimization no longer improves generalization.

**Common pitfalls:** A decreasing training loss can coexist with overfitting. Poor scaling creates ill-conditioned contours; a single global learning rate may then progress slowly in one direction and overshoot another.

## 3.3 Probability

Probability quantifies uncertainty. Events are subsets of possible outcomes; a probability lies between 0 and 1.

### Probability Rules

For events `A` and `B`:

- Complement: `P(Aᶜ)=1−P(A)`.
- Addition: `P(A∪B)=P(A)+P(B)−P(A∩B)`.
- If `A` and `B` are mutually exclusive, `P(A∩B)=0`.
- Independence means `P(A∩B)=P(A)P(B)` (equivalently, conditioning on one does not change the other's probability when defined).

**Example:** If a fair six-sided die is rolled, `P(even)=3/6=1/2`. Do not use the mutually-exclusive addition rule for overlapping events without subtracting their intersection.

**Why it matters:** Probability rules are the consistency constraints behind uncertainty estimates, Bayesian inference, and classification probabilities.

**Interview-ready explanation:**
> Probabilities lie between zero and one and sum to one over mutually exclusive exhaustive outcomes. The addition rule subtracts overlap; multiplication uses conditional probability, and the simpler product applies only under independence. I state the event and assumptions instead of treating events as automatically independent.

**Worked example:** For a die, `P(even or greater than 4)=3/6+2/6−1/6=4/6=2/3`; the overlap is the outcome 6.

### Conditional Probability

The probability of `A` given `B` is `P(A|B)=P(A∩B)/P(B)`, provided `P(B)>0`. It answers a different question from `P(A)`.

**Example:** In a population of 100 people, 20 have a condition and 16 of those test positive. Then `P(positive|condition)=16/20=0.80`. This is sensitivity, not the probability that a positive result means the person has the condition.

**Why it matters:** Conditional probabilities distinguish model sensitivity, false-positive rates, and the probability of a condition after observing an output.

**Interview-ready explanation:**
> Conditional probability restricts the sample space to cases where the given event occurred. `P(A|B)` need not equal `P(B|A)`. I write out the conditioning event because swapping the order is a common error in interpreting tests and classifiers.

**Worked calculation:** If 30 of 50 rainy days have traffic delays, then `P(delay|rain)=30/50=0.6`; this says nothing by itself about `P(rain|delay)`.

### Bayes Theorem

Bayes' theorem reverses a conditional probability:

`P(A|B) = P(B|A)P(A) / P(B)`.

**Worked example:** Suppose prevalence is 1% (`P(C)=0.01`), sensitivity is 90% (`P(+|C)=0.90`), and specificity is 95% (`P(−|not C)=0.95`). Then false-positive rate is 5%, and

`P(C|+) = (0.90×0.01) / [(0.90×0.01)+(0.05×0.99)]`
`= 0.009 / 0.0585 ≈ 0.154`.

So only about 15.4% of positive results indicate the condition under these assumptions. This illustrates the base-rate effect; the numbers are illustrative, not medical guidance.

**Why/when:** Bayes' theorem updates a prior belief using how likely the observed evidence is under competing hypotheses. It is central to Bayesian classifiers, diagnostic reasoning, and probabilistic models.

**Interview-ready explanation:**
> Posterior probability is proportional to likelihood times prior. The prior base rate matters: even a fairly accurate detector can produce many false positives when the event is rare. I normalize across all ways the evidence could arise and state assumptions about the population and test.

**Common pitfall:** Sensitivity is `P(+|condition)`, not `P(condition|+)`. The latter requires prevalence and the false-positive rate as in the worked calculation above.

### Random Variables

A random variable maps outcomes to numerical values. A discrete variable has countable outcomes; a continuous variable is modeled with a density. For continuous variables, probability is area over an interval, and the probability of any exact point is generally zero.

The cumulative distribution function is `F(x)=P(X≤x)`. A probability mass function gives `P(X=x)` for a discrete variable; a probability density function integrates to probabilities for continuous variables.

**Why it matters:** Random variables turn uncertain outcomes into quantities whose averages, spread, and probabilities can be analyzed.

**Interview-ready explanation:**
> A random variable assigns a numerical value to each outcome. Discrete variables use probability masses; continuous variables use densities, where area over an interval gives probability. I distinguish the variable's distribution from one realized observation.

**Example:** For a fair die, `X` is discrete and `P(X=3)=1/6`. For a continuous waiting time, a density height is not itself a probability; `P(2<X<3)` is the integral of the density over that interval.

### Probability Distributions

Distributions describe possible values and their probabilities. Common examples:

| Distribution | Typical use | Key parameters |
|---|---|---|
| Bernoulli | One binary outcome | Success probability `p` |
| Binomial | Success count across `n` independent trials | `n`, `p` |
| Normal | Symmetric continuous measurements/errors (when justified) | Mean `μ`, standard deviation `σ` |
| Poisson | Count of events in a fixed interval under assumptions | Rate `λ` |

Distribution choice is a modeling assumption, not a cosmetic preference. Check support, independence, and fit; real data may be skewed, heavy-tailed, or multimodal.

**Worked example:** If `X~Bernoulli(0.3)`, then `P(X=1)=0.3`, `P(X=0)=0.7`, `E[X]=0.3`, and `Var(X)=0.3×0.7=0.21`. Ten independent such trials have a binomial count with expected value 3.

**Why/when:** A distribution supplies a probability model for uncertainty, helps derive likelihoods, and determines valid intervals and tail probabilities.

**Interview-ready explanation:**
> A probability distribution describes the possible values of a random variable and their probabilities. I select one based on the data-generating process and validate its assumptions; a familiar distribution is not automatically appropriate. Parameters such as mean and variance summarize only part of its behavior.

**Worked comparison:** A Bernoulli variable with `p=0.3` has mean `0.3` and variance `p(1−p)=0.21`; the count of 10 independent Bernoulli trials is binomial with mean `3` and variance `2.1`.

### Expected Value

The expected value is the probability-weighted average of a random variable. For discrete `X`, `E[X]=Σₓ xP(X=x)`; for continuous `X`, `E[X]=∫ x f(x) dx`.

**Worked example:** A game pays `$10` with probability `0.2` and `$0` otherwise. Its expected payout is `10×0.2 + 0×0.8 = $2`. Expected value describes long-run average, not the result of one play. For a cost-sensitive decision, include all relevant costs and outcomes.

**Interview-ready explanation:**
> Expected value is the average outcome weighted by its probability. It is linear, so the expectation of a sum is the sum of expectations even without independence. It does not describe risk or guarantee a typical single outcome; I pair it with variance or risk constraints when needed.

**When it matters:** Compare actions with different possible outcomes, such as expected loss from false positives versus false negatives, while remembering that risk tolerance and fairness constraints may also matter.

## 3.4 Statistics

Statistics uses observed samples to describe data and reason about a larger population. Always distinguish a population quantity (parameter) from a sample estimate (statistic).

### Mean / Median / Mode

For values `[1, 2, 2, 9]`, mean is `(1+2+2+9)/4=3.5`, median is `(2+2)/2=2`, and mode is `2`.

**Worked example:** The value 9 pulls the mean up to 3.5, while the median remains 2; reporting both reveals the skew better than calling either one universally “typical.”

- **Mean:** uses every value, but is sensitive to extreme observations.
- **Median:** middle ordered value, robust to many outliers.
- **Mode:** most frequent value; useful for categorical data and may not be unique.

Choose a summary that fits the distribution and question. For skewed income, median and quantiles often communicate a typical value better than mean alone.

**Why/when:** These summaries answer different questions: arithmetic average, central ordered value, and most common value. Reporting an appropriate one can prevent a misleading account of a skewed or multimodal dataset.

**Interview-ready explanation:**
> The mean is sensitive to every value, the median is robust to many extreme observations, and the mode identifies a most frequent value. I choose based on distribution shape and use case, and often report quantiles alongside a central estimate.

**Worked comparison:** For `[2,2,3,3,100]`, mean is `22`, median is `3`, and modes are `2` and `3`. The mean is pulled upward by the extreme value.

### Variance

Variance measures squared spread around the mean. Population variance is `σ² = Σ(xᵢ−μ)²/N`. The unbiased sample variance is `s² = Σ(xᵢ−x̄)²/(n−1)`, under the usual independent-sample setting.

For `[1,2,3]`, `x̄=2`, squared deviations sum to `2`, so sample variance is `2/(3−1)=1`. Squared units make variance less intuitive than standard deviation. Outliers have a squared influence.

**Worked example:** Deviations from 2 are `−1,0,1`; their squares sum to `2`. Dividing by the sample degrees of freedom `n−1=2` gives sample variance `1`.

**Why it matters:** Variance quantifies dispersion and appears in uncertainty estimates, Gaussian models, PCA, and optimization objectives.

**Interview-ready explanation:**
> Variance is the average squared deviation from a mean; sample variance commonly divides by `n−1` to correct bias when estimating population variance from independent observations. It has squared units and is sensitive to outliers, so I interpret it alongside standard deviation or robust summaries.

**Pitfall:** Dividing by `n` describes population variance when the full population is observed; using it for a sample estimator can underestimate variability under the usual assumptions.

### Standard Deviation

Standard deviation is the square root of variance and is expressed in the original measurement units. The sample standard deviation for `[1,2,3]` is `sqrt(1)=1`.

For an approximately normal distribution, roughly 68% of observations lie within one standard deviation of the mean and 95% within two; these are approximations that do not apply to every distribution. A small standard deviation does not mean data are accurate or unbiased.

**Why/when:** Standard deviation expresses typical spread in the original units and is easier to compare with the scale of a measurement than variance.

**Interview-ready explanation:**
> Standard deviation is the square root of variance. It describes spread around a mean under a chosen distribution and estimator; the familiar 68–95 rule assumes approximately normal data. It does not measure uncertainty in the sample mean—that standard error decreases with sample size.

**Worked example:** If sample variance is `9 dollars²`, sample standard deviation is `3 dollars`, not 9 dollars.

### Correlation / Covariance

Sample covariance is `cov(X,Y)=Σ(xᵢ−x̄)(yᵢ−ȳ)/(n−1)`. It indicates whether variables tend to move together, but its magnitude depends on units. Pearson correlation standardizes covariance:

`r = cov(X,Y)/(s_X s_Y)`, with `−1 ≤ r ≤ 1`.

`r` measures linear association; a value near zero does not rule out nonlinear dependence. Correlation does not establish causation: confounding, reverse causality, selection, and coincidence can explain an association.

**Why it matters:** Covariance and correlation reveal relationships among variables, support feature analysis, and can expose collinearity that destabilizes regression coefficients.

**Interview-ready explanation:**
> Covariance measures joint deviation in original units; Pearson correlation divides by standard deviations to give a scale-free linear association from −1 to 1. Correlation is symmetric and descriptive, not causal. I also inspect plots because a zero linear correlation can hide a strong nonlinear pattern.

**Example:** Height and weight may be positively correlated, but age, activity, and population selection can affect the relationship. A correlation alone cannot establish that changing one causes a change in the other.

### Hypothesis Testing

A hypothesis test evaluates data against a specified null model `H₀` and alternative `H₁`. Choose the test and significance level before inspecting results when possible. A test statistic is compared with its null distribution to assess evidence.

Errors have different costs: Type I error rejects a true null; Type II error fails to reject a false null. Statistical significance does not imply practical importance. Repeatedly testing many outcomes increases false-positive risk unless multiplicity is addressed.

**Why/when:** Tests provide a framework for quantifying evidence under a specified null and sampling model; they are not a substitute for estimating effect size or study design.

**Interview-ready explanation:**
> A hypothesis test asks how compatible observed data are with a null model, given assumptions. I specify hypotheses and an error threshold before analysis, report the effect and uncertainty, and address multiple comparisons. Failing to reject the null is not proof that the null is true.

**Example:** To compare two treatment means, define the population contrast first, then choose a test that reflects independent or paired observations. A paired test is inappropriate if the measurements are not naturally matched.

### Confidence Intervals

A confidence interval is produced by a procedure that, under its assumptions and repeated sampling, covers the true parameter at a stated rate. A 95% frequentist interval does not mean there is a 95% probability that this already-fixed parameter lies in this particular interval.

For a sample mean with known population standard deviation under normal/large-sample conditions, a simple interval is `x̄ ± 1.96 σ/√n`. If `x̄=10`, `σ=4`, and `n=100`, this is `10 ± 0.784`, or approximately `[9.216, 10.784]`. In practice, estimate uncertainty appropriately (often using a `t` distribution or bootstrap) and report the sampling design.

**Worked example:** The standard error is `4/√100=0.4`; multiplying by 1.96 gives a margin of `0.784`. Doubling the sample size does not halve the margin; it shrinks it by a factor of `√2` when other assumptions hold.

**Why it matters:** Intervals communicate the precision of an estimate and help distinguish a plausible range from a single point estimate.

**Interview-ready explanation:**
> A confidence interval is generated by a procedure with a long-run coverage rate under its assumptions. Its width depends on variability, sample size, and confidence level. I report the target parameter and method, and avoid interpreting a 95% frequentist interval as a 95% posterior probability for a fixed parameter.

**Tradeoff:** A higher confidence level generally widens the interval; a larger representative sample generally narrows it. A narrow interval from a biased sample can still be wrong.

### P-Values

A p-value is the probability, assuming the null hypothesis and test assumptions, of observing a test statistic at least as extreme as the one observed. It is not `P(H₀ is true)`, not the chance results are “due to luck,” and not an effect-size measure.

Report the estimate, interval, design, and p-value where useful. A small p-value can accompany a tiny effect in a large sample; a large p-value does not prove no effect.

**Interview-ready explanation:**
> The p-value is a tail probability calculated assuming the null hypothesis and test assumptions. It measures compatibility of the observed statistic with that null, not the probability the null is true or the size of an effect. I interpret it with the estimate, interval, design, and multiplicity.

**Example:** If `p=0.03` at a preselected `α=0.05`, the result meets that decision rule. It does not mean there is a 3% chance the finding is false or that the effect is important.

### Statistical Sampling

Sampling is how observations are selected from a target population. Random sampling can support statistical inference when selection and nonresponse are handled appropriately; stratified sampling ensures representation of specified groups; cluster sampling samples groups for practical reasons.

Convenience samples, survivorship, nonresponse, and measurement error can bias conclusions even with a large `n`. For ML, the split should reflect deployment: group-aware splits prevent related records crossing partitions, and time-based splits mimic future prediction. A representative test set and correct unit of analysis are more important than simply collecting more rows.

**Why it matters:** Sampling determines which population the conclusions can describe. Large sample size reduces random error but cannot remove systematic selection or measurement bias.

**Interview-ready explanation:**
> Sampling is the procedure that selects observations from a target population. Random sampling supports inference only when the design and nonresponse assumptions are credible. For ML evaluation, I choose random, stratified, grouped, or temporal splits based on how future data will arrive.

**Worked example:** If a survey samples 1,000 volunteers who all use one product, a narrow confidence interval cannot justify claims about all consumers. Coverage and selection matter before sample size.
