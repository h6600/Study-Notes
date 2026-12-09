Notes are prepared by Harshal Dhake

```text
11. COMPUTER VISION
│   │
│   ├── 11.1 Image Processing
│   │   ├── Pixels and Channels
│   │   ├── Image Resizing
│   │   ├── Image Normalization
│   │   ├── Image Augmentation
│   │   └── OpenCV
│   │
│   ├── 11.2 Vision Models
│   │   ├── CNN
│   │   ├── ResNet
│   │   ├── YOLO
│   │   ├── Vision Transformers
│   │   └── Vision-Language Models
│   │
│   └── 11.3 Computer Vision Tasks
│       ├── Image Classification
│       ├── Object Detection
│       ├── Image Segmentation
│       ├── OCR
│       ├── Document Understanding
│       └── Image Search
│
```

## Image Processing, Models, and Tasks

Computer vision (CV) extracts information or generates representations from images and video. A reliable workflow records source, labels, and transformations; separates related captures before training; and evaluates under the lighting, camera, scale, and environment expected at use. Images can contain sensitive personal data, so collection and retention need appropriate consent and safeguards.

### 11.1 Image Processing

**Pixels and channels.** A digital image is a grid of pixel values. Grayscale often has shape \(H\times W\); color commonly has three channels (RGB or BGR), sometimes with alpha. Bit depth and color space affect value range and interpretation. Libraries disagree about channel order and integer ranges—OpenCV commonly reads BGR `uint8` values in 0–255, while many pretrained models expect RGB floats.

**Image resizing** changes spatial dimensions to satisfy model input shapes. Stretching distorts aspect ratio; center-cropping can remove edge objects; letterboxing preserves aspect ratio with padding. Record the exact resize/crop policy and apply consistent transforms to boxes/masks as well as images.

**Image normalization** converts pixel scale/distribution, often to `[0,1]` or by channel-wise \((x-\mu)/\sigma\). Use the mean and standard deviation expected by the pretrained model or estimated from training data—not test data. Confusing 0–255 with 0–1 or RGB with BGR can make an otherwise correct model fail.

**Image augmentation** applies plausible transformations (crop, flip, small rotation, color jitter, blur) to improve robustness. An augmentation must preserve the label: a horizontal flip can invalidate text/left-right labels, and aggressive crops can remove the object. Apply geometric transforms consistently to boxes and masks. Augment training examples only, not validation/test images.

**OpenCV** supports image I/O, color conversion, resizing, filtering, geometry, video capture, and traditional vision methods. Check `imread` for failure, understand BGR ordering, and distinguish pixel coordinates (often x=column, y=row) from array indexing `[row, column]`.

### 11.2 Vision Models

**CNNs** apply learned convolutional filters across spatial locations, detecting local edges and textures that build into higher-level patterns. Pooling/strides control resolution; convolution weight sharing reduces parameters versus dense connections. CNNs can still overfit backgrounds or dataset artifacts.

**ResNet** introduces identity skip connections, allowing information and gradients to pass through deeper networks. Residual blocks ease optimization; they do not guarantee that a model generalizes or that all layers are necessary.

**YOLO** names a family of one-stage object detectors that predict classes and bounding boxes in a single model pass for low-latency detection. Variants differ in architecture, training and post-processing. Non-maximum suppression (NMS) removes overlapping duplicate detections using a score and IoU threshold; thresholds trade duplicate suppression against removing nearby true objects.

**Vision Transformers (ViTs)** split an image into patches, embed them as tokens, add positional information, and use Transformer layers. They model global relationships but standard self-attention scales quadratically with patch count. Pretraining/data scale often matters; CNN inductive biases can be beneficial when data is limited.

**Vision-language models (VLMs)** align or jointly process images and text for tasks such as text-image retrieval, captioning, and visual question answering. Contrastive models can compare image/text embeddings; generative models can produce responses conditioned on both modalities. Outputs can hallucinate objects or details—visual fluency is not verification.

### 11.3 Computer Vision Tasks

- **Image classification:** one or more labels for an entire image. Use top-1/top-k accuracy and per-class precision/recall; inspect whether the model attends to the object rather than a correlated background.
- **Object detection:** class and location for each object, typically boxes \((x_{\min},y_{\min},x_{\max},y_{\max})\). Intersection over Union is \(\mathrm{IoU}=|A\cap B|/|A\cup B|\). Average precision (AP) summarizes precision-recall for a class at a specified IoU criterion; mean AP averages classes/criteria according to the benchmark convention. Always state that convention and assess small-object performance.
- **Image segmentation:** assign a class to each pixel. Semantic segmentation gives pixel classes; instance segmentation distinguishes separate objects; panoptic segmentation combines them. IoU and Dice \(=2|A\cap B|/(|A|+|B|)\) quantify overlap; report per-class values because background pixels can dominate overall accuracy.
- **OCR:** optical character recognition detects and transcribes text. Recognition quality (often character/word error rate) and text localization are different components. Skew, blur, handwriting, language, and reading order matter.
- **Document understanding:** combines OCR text with layout, tables, and field relations to extract structure (for example, invoice total linked to its label). Test exact field extraction and table behavior, not OCR alone; preserve provenance and validate high-impact fields.
- **Image search:** retrieves similar images using visual embeddings, metadata, or both. Exact duplicate, visual similarity, and semantic similarity are distinct goals. Evaluate Recall@k / Precision@k on relevant queries and check for near-duplicate leakage between index and test.

**Preprocessing example (OpenCV + NumPy):**

```python
import cv2
import numpy as np

bgr = cv2.imread("sample.jpg")
if bgr is None:
    raise FileNotFoundError("Could not read sample.jpg")
rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
resized = cv2.resize(rgb, (224, 224), interpolation=cv2.INTER_AREA)
image = resized.astype(np.float32) / 255.0
```

This only illustrates channel conversion, resizing, and scaling; use the normalization and geometry expected by the chosen model.

**Common mistakes:** random-splitting frames from the same video; forgetting box/mask transforms during augmentation; evaluating with mismatched resize/channel order; reporting overall pixel accuracy on imbalanced segmentation; and overlooking privacy, dataset bias, or domain shift.

## Topic-by-Topic Interview Notes

### Pixels and Channels

**Definition:** Pixels are sampled image values arranged in a spatial grid; channels encode components such as red, green, blue, or alpha.<br>
**Why it matters:** Tensor shape, color order, bit depth, and range determine what values the model actually receives.<br>
**Interview answer:** “I confirm height-width-channel ordering, RGB/BGR convention, dtype, range, and color space at ingestion before debugging the network.”<br>
**Example:** An RGB image might have shape `(224, 224, 3)` and `uint8` values in `[0,255]`; grayscale often has one channel.<br>
**Pitfall:** Some APIs index `[row, column]` while coordinates are `(x,y)`; mixing channels or scales corrupts input silently.<br>

### Image Resizing

**Definition:** Resizing resamples an image to a different spatial resolution using an interpolation method.<br>
**Why it matters:** Models often expect a fixed input size, and resolution affects small-detail visibility and inference cost.<br>
**Interview answer:** “I preserve aspect ratio with padding or a documented crop when stretching would distort geometry, and transform labels consistently.”<br>
**Example:** Letterbox a 640×480 image into 224×224 by scaling to 224×168 and padding 28 pixels above and below.<br>
**Pitfall:** Crops can remove objects; interpolation choice matters for images versus categorical masks, where nearest-neighbor is usually appropriate.<br>

### Image Normalization

**Definition:** Normalization rescales pixel values, often by dividing by 255 and optionally subtracting per-channel means/dividing by standard deviations.<br>
**Why it matters:** It places input magnitudes in the distribution expected by the model and can improve optimization.<br>
**Interview answer:** “For a pretrained network I use its documented channel order and mean/std; for learned statistics I estimate them from training data only.”<br>
**Worked example:** If a channel value is 128, dividing by 255 gives approximately 0.502.<br>
**Pitfall:** Applying normalization twice or using statistics for the wrong model/checkpoint creates a distribution shift.<br>

### Image Augmentation

**Definition:** Augmentation creates transformed training examples intended to preserve the underlying label.<br>
**Why it matters:** It can improve generalization to plausible variation when labeled data is limited.<br>
**Interview answer:** “I choose transformations based on real deployment variation and apply the same geometry to images, boxes, and masks.”<br>
**Example:** A small brightness shift can represent camera exposure variation for product recognition.<br>
**Pitfall:** A horizontal flip may invalidate text or laterality labels; unrealistic augmentation teaches the wrong invariances.<br>

### OpenCV

**Definition:** OpenCV is a library for image/video processing, classical vision, and computer-vision utilities.<br>
**Why it matters:** It handles common I/O, geometric transforms, color conversion, filtering, and video capture efficiently.<br>
**Interview answer:** “I check image reads for failure and explicitly convert OpenCV's common BGR ordering to RGB when passing data to RGB-trained models.”<br>
**Example:** `rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)` performs the channel-order conversion.<br>
**Pitfall:** A failed `imread` returns no image; assumptions about dtype, coordinates, and channel order should be tested.<br>

### CNN

**Definition:** A CNN applies learned filters locally and reuses them across spatial positions.<br>
**Why it matters:** It efficiently extracts translation-tolerant patterns such as edges, textures, and object parts.<br>
**Interview answer:** “Convolution uses shared kernels to exploit image locality; deeper layers combine receptive fields into larger patterns.”<br>
**Example:** A 3×3 convolution with 16 filters creates 16 feature maps from local neighborhoods.<br>
**Pitfall:** Pooling/stride can erase small structures, while dataset shortcuts such as backgrounds can drive apparent accuracy.<br>

### ResNet

**Definition:** ResNet is a residual network family whose blocks add a transformed signal to an identity/shortcut path.<br>
**Why it matters:** Skip connections ease optimization of deep networks by supporting signal and gradient flow.<br>
**Interview answer:** “A residual block learns a correction \(F(x)\) and outputs \(F(x)+x\) when shapes match; projection shortcuts handle shape changes.”<br>
**Example:** If a block's input is \(x\) and its learned residual is near zero, the block can approximate an identity mapping.<br>
**Pitfall:** Skip connections help train depth but do not prevent overfitting or compensate for poor data and preprocessing.<br>

### YOLO

**Definition:** YOLO is a family of one-stage object detectors that predict classes and box locations with a single model pass.<br>
**Why it matters:** One-stage detection is often selected for real-time throughput and practical localization.<br>
**Interview answer:** “The detector predicts candidate boxes and class scores; post-processing such as NMS removes duplicates, while IoU-based AP measures detection quality.”<br>
**Example:** Two overlapping boxes for one object may be reduced to the higher-confidence box by NMS.<br>
**Pitfall:** Confidence/IoU/NMS thresholds alter precision-recall; variants differ, and tiny or crowded objects remain challenging.<br>

### Vision Transformers

**Definition:** A Vision Transformer turns image patches into tokens and processes them with Transformer attention and positional information.<br>
**Why it matters:** It can model global image relationships and transfer well when pretrained at scale.<br>
**Interview answer:** “Patch embeddings convert spatial input to a sequence; self-attention relates patches, with full attention cost growing quadratically in patch count.”<br>
**Example:** A 224×224 image split into 16×16 patches yields 196 patch tokens before any special tokens.<br>
**Pitfall:** More patches raise compute; limited training data may favor CNN inductive bias or require strong pretraining.<br>

### Vision-Language Models

**Definition:** VLMs jointly represent or condition across visual and linguistic inputs/outputs.<br>
**Why it matters:** They enable image-text retrieval, captioning, visual QA, and multimodal assistants.<br>
**Interview answer:** “A contrastive model can align image/text embeddings for retrieval, while a generative model may answer questions; I validate visual claims against the image.”<br>
**Example:** Compare an image embedding to candidate text embeddings and rank by cosine similarity.<br>
**Pitfall:** Models can hallucinate objects, fail on counting or fine detail, or expose sensitive image content; confidence is not evidence.<br>

### Image Classification

**Definition:** Image classification assigns one or more categories to an entire image.<br>
**Why it matters:** It is a basic vision task and often a fast first baseline for image collections.<br>
**Interview answer:** “I distinguish single-label softmax from multi-label sigmoid outputs and report per-class performance for imbalanced data.”<br>
**Example:** A photo can be assigned `cat` as its top class, or both `person` and `bicycle` for multilabel tagging.<br>
**Pitfall:** Whole-image labels do not localize objects; top-1 accuracy can obscure minority classes and shortcut features.<br>

### Object Detection

**Definition:** Object detection predicts a class and location, usually a bounding box, for each visible object.<br>
**Why it matters:** It supports counting, tracking initialization, inspection, and localized alerts.<br>
**Interview answer:** “A correct detection must match both class and location under an IoU criterion; I report AP/mAP with the evaluation convention and threshold.”<br>
**Worked example:** If predicted and true boxes overlap by 80 pixels and union is 100, IoU is 0.8.<br>
**Pitfall:** Matching rules, class imbalance, small objects, and confidence thresholds materially affect results; include missed and duplicate detections in analysis.<br>

### Image Segmentation

**Definition:** Segmentation assigns a class to each pixel or separates individual object masks.<br>
**Why it matters:** It provides fine-grained boundaries for medical, industrial, and scene-understanding tasks.<br>
**Interview answer:** “Semantic segmentation labels categories; instance segmentation distinguishes separate objects. I report per-class IoU/Dice because background can dominate pixel accuracy.”<br>
**Worked example:** For masks with intersection 60 pixels and union 100, IoU is 0.6.<br>
**Pitfall:** Resize labels with nearest-neighbor, define ignore regions consistently, and do not let huge background regions hide poor object masks.<br>

### OCR

**Definition:** Optical character recognition detects and transcribes text from images.<br>
**Why it matters:** OCR makes scans, signs, and screenshots searchable and machine-readable.<br>
**Interview answer:** “OCR includes localization and recognition; I assess transcription separately using character/word error rates and test layout/reading order.”<br>
**Example:** Character error rate \(=(S+D+I)/N\), where substitutions, deletions, and insertions are normalized by reference characters.<br>
**Pitfall:** Blur, skew, handwriting, language, and unusual fonts alter errors; low OCR confidence should trigger review for important fields.<br>

### Document Understanding

**Definition:** Document understanding extracts meaning and structure by combining text, layout, and relations among elements.<br>
**Why it matters:** It turns forms and invoices into fields while preserving links such as label-to-value and table row structure.<br>
**Interview answer:** “I treat OCR as one stage; field extraction must also resolve layout and relationships, and business-critical values need validation against source.”<br>
**Example:** Extract `Invoice total: $125` as a typed amount linked to the total label and page location.<br>
**Pitfall:** OCR errors propagate, tables can be misread, and plausible field values may be assigned to the wrong label.<br>

### Image Search

**Definition:** Image search retrieves items matching a visual, textual, or semantic query.<br>
**Why it matters:** It supports deduplication, catalog lookup, and finding visually related content at scale.<br>
**Interview answer:** “I embed query and corpus items consistently, then evaluate Recall@k/Precision@k with judged queries and distinguish exact duplicate from semantic similarity.”<br>
**Example:** A query image can retrieve visually similar products even when filename metadata differs.<br>
**Pitfall:** Similarity may reflect background or color rather than object identity; test hard negatives and consider privacy/access controls.<br>