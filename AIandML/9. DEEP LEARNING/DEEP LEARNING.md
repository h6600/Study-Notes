Notes are prepared by Harshal Dhake

```text
9. DEEP LEARNING
│   │
│   ├── 9.1 Neural Network Fundamentals
│   │   ├── Artificial Neurons
│   │   ├── Perceptron
│   │   ├── Weights and Biases
│   │   ├── Activation Functions
│   │   ├── Forward Propagation
│   │   ├── Backpropagation
│   │   ├── Gradient Descent
│   │   └── Optimizers
│   │
│   ├── 9.2 Deep Learning Frameworks
│   │   ├── PyTorch
│   │   ├── TensorFlow
│   │   └── Keras
│   │
│   ├── 9.3 Neural Network Architectures
│   │   ├── ANN / MLP
│   │   ├── CNN
│   │   ├── RNN
│   │   ├── LSTM
│   │   ├── GRU
│   │   ├── Autoencoders
│   │   ├── GANs
│   │   ├── Diffusion Models
│   │   └── Transformers
│   │
│   └── 9.4 Deep Learning Optimization
│       ├── Dropout
│       ├── Batch Normalization
│       ├── Learning Rate Scheduling
│       ├── Transfer Learning
│       ├── Fine-Tuning
│       └── GPU Training
│
```

## Neural Networks in Practice

Deep learning learns representations as well as predictions. A useful workflow is: establish a simple baseline, inspect and split data correctly, define a task-appropriate loss, train while monitoring validation behavior, and test only after choices are complete. A larger network is not automatically more accurate; data quality, leakage, optimization, and deployment constraints often dominate.

### 9.1 Neural Network Fundamentals

**Artificial neuron and perceptron.** A neuron forms a weighted sum \(z=w^\top x+b\), then applies an activation \(a=\phi(z)\). A perceptron uses a threshold/step decision and can represent a linear decision boundary, but a single perceptron cannot learn XOR because XOR is not linearly separable. Stacking layers with nonlinear activations allows an MLP to represent more complex functions.

**Weights and biases.** Weights control input contributions and biases shift activations. They are learned from data; initialization (often Xavier/Glorot or He, matched to activation) avoids starting every unit identically or with poorly scaled signals. Biases are not the same as statistical bias in the bias-variance tradeoff.

**Activation functions.** ReLU \(\max(0,z)\) is computationally simple but can leave units inactive; Leaky ReLU keeps a small negative slope. Sigmoid maps to (0,1), useful for a binary probability output but may saturate and yield small gradients. Softmax \(p_k=e^{z_k}/\sum_j e^{z_j}\) gives normalized class probabilities for mutually exclusive classes. Use logits-aware losses (for example, cross entropy) for numerical stability; do not apply softmax twice. Linear output is typical for unrestricted regression.

**Forward propagation** applies layers to inputs to produce logits/predictions. **Loss** quantifies disagreement: cross-entropy for classification, MSE/MAE for regression, with task-specific alternatives for imbalance or structured output. Loss is an optimization objective, not automatically the business success metric.

**Backpropagation** applies the chain rule from the loss backward through the computation graph to calculate parameter gradients. It does not itself update parameters. Gradient descent updates \(\theta \leftarrow \theta-\eta\nabla_\theta L\); mini-batch stochastic gradient descent estimates the gradient from a subset. Too-large learning rates may diverge; too-small rates learn slowly. Vanishing/exploding gradients are especially challenging in deep or recurrent networks.

**Optimizers.** SGD with momentum can generalize well and smooth directions; Adam adapts per-parameter step sizes and is a common starting point. AdamW decouples weight decay from Adam's gradient update. Optimizers are not interchangeable magic: tune learning rate, regularization, and schedule against validation data.

**One training step (PyTorch):**

```python
import torch
from torch import nn

model = nn.Sequential(nn.Linear(4, 16), nn.ReLU(), nn.Linear(16, 2))
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)
loss_fn = nn.CrossEntropyLoss()
x = torch.randn(32, 4)
y = torch.randint(0, 2, (32,))

model.train()
optimizer.zero_grad()
logits = model(x)             # forward pass; raw logits, shape [batch, classes]
loss = loss_fn(logits, y)
loss.backward()               # compute gradients
optimizer.step()              # update parameters
```

This is a minimal illustrative step, not a complete reproducible experiment: real training needs data loading, validation, checkpointing, device selection, and seeds.

### 9.2 Deep Learning Frameworks

- **PyTorch** provides tensors, automatic differentiation, modules, and a flexible training loop. It is often convenient for custom research or model behavior; eager execution does not remove the need to manage shapes, modes, and device placement.
- **TensorFlow** offers tensor operations, automatic differentiation, deployment and accelerator integrations. Keras is its high-level API for composing common models and training workflows.
- **Keras** emphasizes concise model definition and standard fit/evaluate workflows; it can be used through TensorFlow and, in newer releases, other backends.

In any framework, distinguish training and inference modes (`train()`/`eval()` where applicable), disable gradient tracking for inference, persist model weights together with preprocessing/configuration, and reproduce dependency versions. Select based on ecosystem and deployment needs rather than assuming one framework is universally faster.

### 9.3 Neural Network Architectures

- **ANN / MLP:** fully connected layers suit fixed-length feature vectors. Dense connectivity grows parameter count quickly and does not encode spatial locality or sequence order by itself.
- **CNN:** convolutions share local filters across image positions, reducing parameters and exploiting spatial structure. Pooling/strides reduce resolution; too much downsampling can erase small objects.
- **RNN:** recurrent hidden state summarizes a sequence one step at a time. It handles variable lengths but sequential computation limits parallelism, and long-range gradients can vanish or explode.
- **LSTM:** gates control what to forget, write, and expose from a cell state, improving long-range learning compared with a basic RNN. It remains sequential and can be costly.
- **GRU:** combines gating into a simpler recurrent cell, often with fewer parameters than LSTM; neither is guaranteed to outperform the other.
- **Autoencoder:** encoder maps input to a latent representation and decoder reconstructs it. Bottlenecks or regularization encourage useful compression; low reconstruction error does not guarantee a semantically meaningful latent space. Used in representation learning and anomaly detection, with careful threshold validation.
- **GAN:** generator creates samples while discriminator distinguishes generated from real data. Adversarial training can produce sharp outputs but is unstable and may suffer mode collapse (limited output diversity). Do not assess quality from a few samples alone.
- **Diffusion model:** learns to denoise data corrupted by progressively added noise, then samples by reversing the process. Quality and diversity can be strong, but iterative sampling may be compute-intensive; conditioning and guidance affect fidelity/diversity.
- **Transformer:** self-attention relates tokens or image patches; positional information is required because attention alone is permutation-equivariant. Standard attention has quadratic cost in sequence length, motivating efficient variants for long contexts. Transformers scale across language, vision, and multimodal tasks but require substantial data/compute.

### 9.4 Deep Learning Optimization

**Dropout** randomly zeros activations during training as regularization and is disabled/scaled appropriately during inference. It is not a substitute for a validation split and may hurt when the model is already underfit. **Batch normalization** normalizes activations using mini-batch statistics during training and stored running statistics at inference; very small or shifting batches can make it unreliable. Layer normalization uses per-example feature statistics and is common in Transformers.

**Learning-rate scheduling** changes the step size over training: warmup can stabilize early updates; cosine decay or step decay gradually reduces it; reduce-on-plateau reacts to validation behavior. A schedule is useful only when its duration and stopping criteria match the actual training run.

**Transfer learning** starts from a model pretrained on a related task/data distribution. Replace/adapt the output head, and initially freeze the backbone if the target dataset is small. **Fine-tuning** unfreezes some or all pretrained layers with a suitably small learning rate. Domain mismatch, label mismatch, and catastrophic forgetting can limit benefits; compare frozen-feature and fine-tuned baselines.

**GPU training** accelerates supported tensor operations but requires data transfer and memory planning. Use batches that fit memory, profile before optimizing, and consider mixed precision when hardware/software support it. GPU floating-point operations can be nondeterministic; set seeds and deterministic options when needed, recognizing that exact reproducibility may trade away speed or remain hardware-dependent. Monitor validation metrics, throughput, memory, and energy/cost.

**Common mistakes:** silently mixing train and eval modes; selecting checkpoints by training loss only; applying the wrong output activation/loss pair; forgetting label/shape conventions; overfitting a small dataset with a large model; and reporting a single lucky run without seed variability.

## Topic-by-Topic Interview Notes

### Artificial Neurons

**Definition:** A neuron computes an affine combination \(z=\sum_jw_jx_j+b\), then applies an activation \(a=\phi(z)\).<br>
**Why it matters:** This is the basic unit whose parameters are learned and composed to represent patterns.<br>
**Interview answer:** “A neuron combines evidence from input features with learned weights and bias, then applies a nonlinearity. The nonlinearity is what lets stacked layers represent more than one linear transform.”<br>
**Example:** For \(x=(2,1)\), \(w=(0.5,-1)\), \(b=0\), \(z=0\); ReLU output is 0.<br>
**Pitfall:** The linear weighted sum alone is not a powerful nonlinear model; initialization and activation scale also affect gradient flow.<br>

### Perceptron

**Definition:** A perceptron applies a threshold to a weighted sum and classifies into one of two classes.<br>
**Why it matters:** It introduces trainable linear decision boundaries and motivates multilayer networks.<br>
**Interview answer:** “A single perceptron can separate linearly separable classes, but cannot solve XOR without a hidden layer or nonlinear feature mapping.”<br>
**Example:** \(w=(1,1)\), threshold 1.5 classifies \((1,1)\) positive and \((1,0)\) negative.<br>
**Pitfall:** Do not imply that one perceptron can represent arbitrary decision boundaries or that its hard threshold is convenient for gradient-based training.<br>

### Weights and Biases

**Definition:** Weights scale input contributions; a bias shifts a unit's activation threshold. Both are learned parameters.<br>
**Why it matters:** They encode the model's fitted mapping and are the values optimizers update.<br>
**Interview answer:** “Weights express how inputs contribute to a unit, while bias lets the response shift independently of the input origin; initialization sets a useful starting scale.”<br>
**Example:** \(y=2x+3\) has weight 2 and bias 3, so at \(x=0\) the prediction is 3.<br>
**Pitfall:** Bias is not synonymous with statistical bias in bias-variance analysis; zeroing all weights can make hidden units learn identically.<br>

### Activation Functions

**Definition:** An activation transforms a layer's pre-activation value, usually introducing nonlinearity.<br>
**Why it matters:** It influences representational power, gradient behavior, and output interpretation.<br>
**Interview answer:** “I select hidden activations for optimization behavior and the output/loss pair for the task—for example, ReLU hidden layers and raw logits with cross-entropy for multiclass classification.”<br>
**Example:** ReLU maps \([-2,3]\) to \([0,3]\); sigmoid maps a scalar logit to a value between 0 and 1.<br>
**Pitfall:** Applying softmax before a loss that expects logits can harm numerical stability; sigmoid saturation can produce small gradients.<br>

### Forward Propagation

**Definition:** Forward propagation applies each model operation in order to produce predictions from inputs.<br>
**Why it matters:** It defines the prediction computation and creates intermediate values used by gradient calculation.<br>
**Interview answer:** “The forward pass maps a batch through layers to logits or outputs; I then compute a task-specific loss against labels.”<br>
**Example:** A two-layer MLP applies \(h=\mathrm{ReLU}(W_1x+b_1)\), then logits \(z=W_2h+b_2\).<br>
**Pitfall:** Shape mismatches, wrong feature scaling, or using the wrong mode for dropout/batch normalization can invalidate results.<br>

### Backpropagation

**Definition:** Backpropagation uses the chain rule to compute derivatives of a loss with respect to model parameters.<br>
**Why it matters:** It provides gradients efficiently for updating millions of parameters.<br>
**Interview answer:** “Backprop computes gradients through the computation graph; the optimizer uses those gradients to change parameters. It is not itself the update rule.”<br>
**Example:** If \(L=(wx-y)^2\), then \(\partial L/\partial w=2(wx-y)x\).<br>
**Pitfall:** Incorrect loss scaling, detached tensors, or stale accumulated gradients can break learning; gradients do not guarantee generalization.<br>

### Gradient Descent

**Definition:** Gradient descent updates parameters opposite the loss gradient: \(\theta_{t+1}=\theta_t-\eta\nabla_\theta L\).<br>
**Why it matters:** The learning rate and batch sampling determine optimization speed and stability.<br>
**Interview answer:** “Mini-batch gradient descent estimates the full-data gradient from a batch. I tune the learning rate first and monitor loss/validation behavior for divergence or stagnation.”<br>
**Worked example:** If \(w=2\), gradient \(=4\), and learning rate \(=0.1\), the next value is \(1.6\).<br>
**Pitfall:** A learning rate that is too high overshoots; one that is too low wastes compute. Training loss alone does not choose a generalizing model.<br>

### Optimizers

**Definition:** An optimizer implements a parameter-update rule using gradients and sometimes running state.<br>
**Why it matters:** Momentum or adaptive scaling can improve convergence on differently scaled parameters.<br>
**Interview answer:** “SGD with momentum is a strong controlled baseline; Adam/AdamW are practical defaults for many problems. I tune learning rate and weight decay rather than assuming an optimizer removes the need to tune.”<br>
**Example:** Adam maintains moving averages of gradients and squared gradients to adapt step sizes.<br>
**Pitfall:** AdamW's weight decay is not identical to adding an L2 penalty in all optimizers; compare equivalent regularization settings.<br>

### PyTorch

**Definition:** PyTorch is a tensor and deep-learning framework with automatic differentiation and neural-network modules.<br>
**Why it matters:** It supports flexible model/training code and a broad research and deployment ecosystem.<br>
**Interview answer:** “I define a `nn.Module`, compute logits and loss, clear gradients, backpropagate, and step the optimizer; I switch to eval mode and disable gradients for inference.”<br>
**Code example:** `optimizer.zero_grad(); loss.backward(); optimizer.step()` is the core update sequence.<br>
**Pitfall:** Forgetting `zero_grad()` accumulates gradients; forgetting `eval()` leaves dropout or batch norm in training behavior.<br>

### TensorFlow

**Definition:** TensorFlow is an ecosystem for tensor computation, autodiff, model training, and deployment.<br>
**Why it matters:** It provides accelerator integrations and production tools across training and serving.<br>
**Interview answer:** “TensorFlow offers eager workflows and graph compilation/deployment options; I select the execution path based on debugging, performance, and serving requirements.”<br>
**Example:** A `tf.GradientTape` records operations so gradients can be calculated for an optimizer update.<br>
**Pitfall:** Graph tracing and shape/dtype behavior can surprise when Python side effects or dynamic dimensions are assumed.<br>

### Keras

**Definition:** Keras is a high-level neural-network API for composing layers, losses, optimizers, and training workflows.<br>
**Why it matters:** It speeds up standard experiments and provides clear model-building abstractions.<br>
**Interview answer:** “For a standard feed-forward model I can define layers with Keras and use `compile`/`fit`; custom training loops remain available when the objective needs more control.”<br>
**Example:** `Dense(1, activation="sigmoid")` is an output choice for binary probabilities when paired consistently with the loss.<br>
**Pitfall:** High-level convenience does not validate split strategy, class weighting, preprocessing leakage, or output/loss compatibility.<br>

### ANN / MLP

**Definition:** An artificial neural network (often called an MLP for fully connected layers) composes dense layers and nonlinear activations.<br>
**Why it matters:** It is a useful baseline for fixed-size tabular or vector inputs.<br>
**Interview answer:** “An MLP can learn nonlinear feature interactions, but has no built-in notion of image locality or sequence order, so I compare it with architectures that encode those structures.”<br>
**Example:** Two ReLU hidden layers followed by a linear scalar output suit a basic regression task.<br>
**Pitfall:** Dense parameter counts grow quickly; scaling, regularization, and leakage-safe validation matter.<br>

### CNN

**Definition:** A convolutional neural network applies shared local filters across spatial positions.<br>
**Why it matters:** Weight sharing and locality exploit image structure with fewer parameters than dense pixel connections.<br>
**Interview answer:** “Convolution detects local patterns, and deeper layers combine them into larger-scale features. Stride and pooling reduce spatial resolution.”<br>
**Example:** A \(3\times3\) filter slides across an image to respond to a local edge pattern.<br>
**Pitfall:** Downsampling too aggressively loses small objects; CNNs may rely on background shortcuts without robust data design.<br>

### RNN

**Definition:** A recurrent neural network updates a hidden state sequentially as each time step arrives.<br>
**Why it matters:** It models order and variable-length sequences with a state summarizing preceding inputs.<br>
**Interview answer:** “An RNN shares transition parameters across sequence positions, but sequential computation limits parallelism and long dependencies are difficult to learn.”<br>
**Example:** A token-level RNN updates \(h_t=f(x_t,h_{t-1})\) and can classify using the final state.<br>
**Pitfall:** Hidden-state truncation and vanishing/exploding gradients can discard long-range information.<br>

### LSTM

**Definition:** Long short-term memory is a gated RNN with a cell state and gates controlling retention, writing, and output.<br>
**Why it matters:** Gating helps preserve useful information over longer sequences than a basic RNN.<br>
**Interview answer:** “LSTM's cell state and gates create paths for information to persist, but training still processes sequence steps sequentially.”<br>
**Example:** A forget gate near 1 retains a cell-state component; near 0 it discards it.<br>
**Pitfall:** More gates add compute and parameters; an LSTM is not automatically best for every sequence task.<br>

### GRU

**Definition:** A gated recurrent unit uses update/reset gates to control recurrent information flow with a simpler cell than an LSTM.<br>
**Why it matters:** It can offer a compact recurrent alternative for sequential data.<br>
**Interview answer:** “GRU merges some LSTM state/gate structure, often with fewer parameters; I compare both empirically because performance depends on data and task.”<br>
**Example:** An update gate controls how much new candidate state replaces the previous hidden state.<br>
**Pitfall:** Fewer parameters do not guarantee better generalization or faster end-to-end training.<br>

### Autoencoders

**Definition:** An autoencoder learns an encoder-decoder mapping that reconstructs its input, often through a bottleneck representation.<br>
**Why it matters:** It supports representation learning, compression, and some anomaly-detection workflows without labels.<br>
**Interview answer:** “The model is trained to reconstruct input; bottleneck or regularization pressures it to encode useful structure. I validate whether reconstruction errors separate anomalies in the target setting.”<br>
**Example:** Train on normal sensor sequences and flag high reconstruction error for review.<br>
**Pitfall:** A powerful autoencoder may reconstruct anomalies well; threshold and false-positive rates must be validated on realistic examples.<br>

### GANs

**Definition:** A generative adversarial network trains a generator to produce samples that a discriminator cannot distinguish from real data.<br>
**Why it matters:** Adversarial learning can produce realistic samples and conditional generation.<br>
**Interview answer:** “Generator and discriminator optimize competing objectives; balancing them is difficult, and a low loss does not guarantee diverse samples.”<br>
**Example:** A conditional generator takes a class label and noise vector to create a sample of that class.<br>
**Pitfall:** Mode collapse, unstable training, and memorization are risks; inspect diversity, nearest training examples, and downstream usefulness.<br>

### Diffusion Models

**Definition:** A diffusion model learns to reverse a gradual corruption/noising process and generates by iterative denoising.<br>
**Why it matters:** It produces high-quality diverse outputs and can be conditioned on text or other modalities.<br>
**Interview answer:** “Training learns denoising at noise levels; inference starts from noise and repeatedly predicts a cleaner sample, trading compute for quality and control.”<br>
**Example:** Starting from Gaussian latent noise, a sampler performs a sequence of denoising updates conditioned on a text embedding.<br>
**Pitfall:** Sampling cost, prompt sensitivity, artifacts, and training-data memorization need evaluation; guidance can reduce diversity.<br>

### Transformers

**Definition:** Transformers use attention and feed-forward blocks to process token/patch representations with positional information.<br>
**Why it matters:** They capture long-range interactions and parallelize token processing more readily than recurrent networks.<br>
**Interview answer:** “Self-attention computes interactions between positions; position information restores order. Full attention has quadratic sequence-length interaction cost.”<br>
**Example:** In translation, a decoder token can attend to relevant encoder outputs and prior generated tokens.<br>
**Pitfall:** Attention is not inherently an explanation; long context can be costly and still produce missed details.<br>

### Dropout

**Definition:** Dropout randomly masks activations during training and uses the full network at inference with appropriate scaling.<br>
**Why it matters:** It can reduce co-adaptation and overfitting.<br>
**Interview answer:** “Dropout is training-time stochastic regularization; I ensure it is disabled during evaluation and compare it with weight decay and early stopping.”<br>
**Example:** With dropout probability 0.2, roughly one in five eligible units is masked in a training pass.<br>
**Pitfall:** Too much dropout causes underfitting; it is not data augmentation and should not be active at inference unintentionally.<br>

### Batch Normalization

**Definition:** Batch normalization normalizes activations using mini-batch statistics during training and running statistics during inference.<br>
**Why it matters:** It can stabilize and accelerate optimization in suitable architectures.<br>
**Interview answer:** “The layer behaves differently in training and evaluation, so I track its running statistics and switch model modes correctly.”<br>
**Example:** A batch's channel activations are centered and scaled using the batch mean/variance, with learned scale and shift.<br>
**Pitfall:** Tiny or distribution-shifted batches produce poor statistics; it is not a substitute for input normalization.<br>

### Learning Rate Scheduling

**Definition:** A learning-rate schedule changes optimizer step size over training according to a rule or observed metric.<br>
**Why it matters:** Large early steps can learn quickly; smaller later steps can refine a solution.<br>
**Interview answer:** “I align warmup/decay with the actual number of steps and monitor the schedule alongside validation; an incorrectly configured schedule can decay too soon or too late.”<br>
**Example:** Linear warmup from 0 to \(10^{-3}\) for the first 500 steps, then cosine decay.<br>
**Pitfall:** Epoch-based schedules misbehave when dataset size or batch count changes; log the actual learning rate.<br>

### Transfer Learning

**Definition:** Transfer learning reuses representations or parameters learned from a source task for a related target task.<br>
**Why it matters:** Pretraining can reduce labeled-data and compute requirements.<br>
**Interview answer:** “I begin with a pretrained backbone, adapt the head, and compare frozen features with partial or full fine-tuning on a clean validation split.”<br>
**Example:** Reuse image features from a pretrained classifier to identify a small set of product categories.<br>
**Pitfall:** Domain mismatch or incompatible preprocessing can erase the benefit; pretrained data may have licensing or bias concerns.<br>

### Fine-Tuning

**Definition:** Fine-tuning continues training pretrained parameters on data from a downstream task.<br>
**Why it matters:** It adapts features or behavior more closely than a frozen embedding alone.<br>
**Interview answer:** “I typically use a lower learning rate than pretraining, monitor held-out task metrics, and consider freezing early layers when data is limited.”<br>
**Example:** Unfreeze the last two vision blocks and classification head after validating the new head alone.<br>
**Pitfall:** Small datasets can overfit or cause catastrophic forgetting; tuning and test data must remain separate.<br>

### GPU Training

**Definition:** GPU training executes supported tensor operations on graphics processors, often using parallelism and high-throughput matrix operations.<br>
**Why it matters:** It can reduce training time for large models and batches.<br>
**Interview answer:** “I move model and batches to the same device, profile input and compute bottlenecks, then optimize memory and precision without assuming the GPU is automatically faster.”<br>
**Example:** In PyTorch, select `device = torch.device("cuda" if torch.cuda.is_available() else "cpu")`, then move both model and tensors to it.<br>
**Pitfall:** Host-device transfer and data loading can dominate; mixed precision can affect numerical behavior, and GPU results may not be bitwise deterministic.<br>