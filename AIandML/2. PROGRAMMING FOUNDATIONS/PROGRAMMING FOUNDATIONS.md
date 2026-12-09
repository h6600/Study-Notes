Notes are prepared by Harshal Dhake

```text
2. PROGRAMMING FOUNDATIONS
│   │
│   ├── 2.1 Python
│   │   ├── Variables and Data Types
│   │   ├── Conditions and Loops
│   │   ├── Functions
│   │   ├── Lists / Tuples / Sets
│   │   ├── Dictionaries
│   │   ├── OOPs
│   │   ├── Exception Handling
│   │   ├── File Handling
│   │   ├── Generators
│   │   └── Virtual Environments
│   │
│   ├── 2.2 Data Science Libraries
│   │   ├── NumPy
│   │   ├── Pandas
│   │   ├── SciPy
│   │   ├── Matplotlib
│   │   ├── Seaborn
│   │   └── Plotly
│   │
│   ├── 2.3 Development Tools
│   │   ├── Jupyter Notebook
│   │   ├── Google Colab
│   │   ├── VS Code
│   │   ├── Git / GitHub
│   │   ├── pip / uv
│   │   └── Docker
│   │
│   └── 2.4 Data Engineering Basics
│       ├── SQL
│       ├── NoSQL
│       ├── CSV / JSON / Parquet
│       ├── REST APIs
│       ├── ETL / ELT
│       └── Data Pipelines
│
```

## 2.1 Python

Python is a readable, general-purpose language with a large data and ML ecosystem. Its dynamic typing speeds exploration, while type hints, tests, small functions, and explicit environments make projects safer to maintain. Examples below use Python 3 and common standard-library conventions.

### Variables and Data Types

A variable name refers to a value; Python determines the value's type at runtime. Common built-ins include `int`, `float`, `bool`, `str`, `None`, and collection types. Assignment binds a name; it does not necessarily copy an object.

```python
count = 12
ratio = 0.75
active = True
name = "sensor-A"
reading = None

features = [1.2, 0.8]     # Mutable list
alias = features
alias.append(0.5)
assert features == [1.2, 0.8, 0.5]  # Both names refer to the same list
```

Use `is None` to test for `None`, and `==` to compare values. A type hint such as `score: float` documents intent but does not enforce the type at runtime. Convert inputs deliberately and validate ranges at system boundaries.

**Why it matters:** Data and ML code crosses boundaries between untyped files, Python objects, and typed numerical arrays. Explicit conversions and null checks prevent silent coercion and invalid features.

**Interview-ready explanation:**
> Python names are references bound to objects, and types belong to objects rather than variable declarations. Mutable objects such as lists can be changed through any alias, while immutable values such as integers and strings cannot be changed in place. I use type hints for readability and static analysis, but validate external inputs at runtime.

**Example:** `x = [1]; y = x; y.append(2)` changes the list observed through both names. Use `y = x.copy()` for a shallow copy; nested mutable values still require a deeper copy or an explicit transformation.

### Conditions and Loops

`if`/`elif`/`else` select a branch; `for` iterates over an iterable; `while` repeats while a condition remains true. `break` exits a loop and `continue` skips to its next iteration.

```python
scores = [0.91, None, 0.42]
valid = []
for score in scores:
    if score is None:
        continue
    if not 0 <= score <= 1:
        raise ValueError("Scores must be probabilities")
    valid.append(score)
```

Prefer iterating directly over values or use `enumerate` when an index is needed. A `while` loop must make progress toward termination. Python treats empty collections and zero as false, but explicit checks often make business logic clearer.

**Why it matters:** Control flow expresses data-quality rules, filtering, retries, and iterative algorithms. A wrong branch condition can silently select or drop training examples.

**Interview-ready explanation:**
> Conditions select a path and loops repeat work over an iterable or until a condition changes. I prefer `for` for finite collections and `while` when termination depends on state. I avoid mutating a collection while iterating over it and test boundary cases such as empty input.

**Practical example:** To filter rows, use a comprehension for a simple transformation and a named loop for validation with multiple failure cases. Add an explicit maximum-attempt count to retry loops.

### Functions

Functions package reusable behavior behind parameters and a return value. Use descriptive names, validate assumptions, and keep one clear responsibility.

```python
def mean(values: list[float]) -> float:
    if not values:
        raise ValueError("At least one value is required")
    return sum(values) / len(values)
```

Arguments can be positional or keyword; defaults should generally be immutable. Avoid `def add_item(item, items=[]):` because that list is shared between calls. Use `None` and create a fresh list instead. A function without an explicit `return` returns `None`. Type hints improve editor support but require a type checker or runtime validation for enforcement.

**Why it matters:** Functions make transformations testable and reusable, and they provide a natural boundary for validating units, shapes, and assumptions.

**Interview-ready explanation:**
> A function names an operation and communicates its inputs and result. I keep functions focused and avoid hidden mutation. Python passes object references by assignment: rebinding a parameter does not rebind the caller's name, but mutating a shared mutable object can be visible to the caller.

**Implementation pattern:** Use keyword-only parameters for settings that are easy to confuse, return a new value when practical, and raise a specific exception for invalid inputs. Avoid functions that depend on notebook globals.

### Lists / Tuples / Sets

- **List:** ordered, mutable sequence; supports indexing and repeated values.
- **Tuple:** ordered, fixed-size conventionally immutable sequence; useful for records or unpacking.
- **Set:** unique hashable values; supports fast membership checks and set operations.

```python
ids = [10, 11, 10]
unique_ids = set(ids)                 # {10, 11}
coordinates = (4.2, 1.7)
left = {"email", "sms"}
right = {"sms", "push"}
shared_channels = left & right       # {"sms"}
```

Lists and tuples use zero-based indexing. A tuple is only shallowly immutable: it can contain a mutable object. Sets have no positional order contract; do not rely on their display order.

**Why/when:** Choose a list for an ordered sequence that changes, a tuple for a fixed record or multiple return values, and a set for uniqueness or membership. Membership in a set is average O(1), while scanning a list is O(n).

**Interview-ready explanation:**
> Lists preserve order and are mutable; tuples are fixed sequences and can serve as hashable keys if their elements are hashable; sets contain unique hashable values. I select based on semantics, not just syntax, and preserve explicit ordering when it matters.

**Pitfalls:** `list * n` repeats references to nested mutable elements rather than cloning them. Set iteration order is not a contract for sorting. A tuple containing a list cannot be used as a dictionary key.

### Dictionaries

A dictionary maps hashable keys to values and is useful for lookups, counters, and named records. Insertion order is preserved in modern Python, but use an explicit sorting rule when output order is meaningful.

```python
counts: dict[str, int] = {}
for label in ["cat", "dog", "cat"]:
    counts[label] = counts.get(label, 0) + 1
```

Keys must be hashable. `mapping[key]` raises `KeyError` for a missing key; `.get()` supplies a default. Validate external JSON or API dictionaries rather than assuming every field exists or has the expected type.

**Why it matters:** Dictionaries are the standard representation for named records, category-to-ID maps, counters, configuration, and parsed JSON.

**Interview-ready explanation:**
> A dictionary is a hash map from unique hashable keys to values. Lookup is average constant time, though worst-case behavior and resizing are implementation concerns. I use `.get` when a default is meaningful and direct indexing when a missing key is an error that should be visible.

**Example:** For a frequency table, `counts[label] = counts.get(label, 0) + 1`; use `collections.Counter` when its counting operations make intent clearer. Be careful not to silently map malformed categories to the same default.

### OOPs

Object-oriented programming combines related state and behavior. A class defines an object type; instances carry their own state. Use objects where they express a meaningful responsibility, not simply to wrap every function.

```python
class RunningMean:
    def __init__(self) -> None:
        self._count = 0
        self._total = 0.0

    def add(self, value: float) -> None:
        self._count += 1
        self._total += value

    @property
    def value(self) -> float:
        if self._count == 0:
            raise ValueError("No observations yet")
        return self._total / self._count
```

`self` refers to the current instance; `_name` is a convention for internal use, not strict privacy. Prefer composition for assembling behavior and small, focused classes over deep inheritance. A dataclass can reduce boilerplate for simple data records.

**Why/when:** Objects are useful when state and invariants have a clear owner, such as a fitted preprocessing object that must reuse training statistics at inference.

**Interview-ready explanation:**
> A class defines behavior and state; an instance is one object created from that definition. Encapsulation protects invariants, while composition assembles collaborators without a deep inheritance hierarchy. I use a plain function or dataclass when an object would add ceremony without owning meaningful behavior.

**Pitfalls:** A leading underscore is a convention, not a security boundary. Shared mutable state complicates tests and concurrency. Keep I/O and model fitting explicit so objects remain testable.

### Exception Handling

Exceptions signal errors or unusual conditions. Catch only errors the current layer can handle; otherwise let them propagate with useful context.

```python
from pathlib import Path

try:
    text = Path("config.json").read_text(encoding="utf-8")
except FileNotFoundError as exc:
    raise RuntimeError("Required configuration is missing") from exc
```

Use `try`/`except` for expected failure paths, `else` for code that should run only when no exception occurred, and `finally` for cleanup. Avoid broad `except Exception: pass`: it hides defects and corrupts observability. Context managers (`with`) are usually the right way to close resources.

**Why it matters:** File, network, parsing, and numerical operations fail in normal operation. Clear exception boundaries let a pipeline retry transient problems without hiding invalid data or programming errors.

**Interview-ready explanation:**
> Exceptions represent failures that interrupt normal control flow. I catch the narrow exception I can recover from, add context while preserving the original cause, and let unexpected failures surface. Cleanup belongs in a context manager or `finally`, not in a success-only path.

**Example:** Retry a timeout with bounded backoff, but do not retry a schema-validation error indefinitely. Include record identifiers in logs without logging private payloads.

### File Handling

Use `pathlib.Path` and context managers; specify an encoding for text. Select the correct mode (`"r"`, `"w"`, `"a"`, or binary modes) and be aware that `"w"` truncates an existing file.

```python
from pathlib import Path
import json

path = Path("config.json")
config = json.loads(path.read_text(encoding="utf-8"))
path.with_name("config-copy.json").write_text(
    json.dumps(config, indent=2), encoding="utf-8"
)
```

For large files, stream rows rather than loading everything into memory. Handle malformed data and permissions explicitly. Never load untrusted pickle files: deserialization can execute code.

**Why/when:** Training inputs and model artifacts often arrive as files, so encoding, atomic writes, and streaming determine both correctness and reliability.

**Interview-ready explanation:**
> I use `Path` for path manipulation and `with` to close file handles even when an error occurs. Text needs an explicit encoding; large files should be streamed or processed in chunks. I choose a safe, documented format and avoid deserializing untrusted executable formats such as pickle.

**Pitfall:** Relative paths depend on the process working directory, which differs between notebook, test runner, and production service. Resolve paths from configuration or a known project root.

### Generators

A generator produces values lazily, commonly using `yield`; it can process a large stream without retaining every result in memory.

```python
def read_nonempty_lines(path: str):
    with open(path, encoding="utf-8") as file:
        for line in file:
            line = line.strip()
            if line:
                yield line
```

Generators are single-pass iterators: once exhausted, they do not restart automatically. Convert to a list only when the data fits in memory and repeated traversal is needed. A generator reduces memory pressure, but does not make an expensive computation itself faster.

**Why it matters:** Lazy iteration supports streaming logs, records, and large datasets with bounded memory. Generator pipelines can compose filters without constructing intermediate lists.

**Interview-ready explanation:**
> A generator yields values on demand and resumes execution after each yield. It saves memory when the consumer can process items incrementally, but it is usually one-shot and exceptions occur during iteration rather than at generator creation.

**Example:** `sum(len(line) for line in read_nonempty_lines(path))` consumes a file line by line. Calling `list(...)` materializes every item and removes the memory benefit.

### Virtual Environments

A virtual environment isolates one project's installed Python packages from other projects and the system interpreter.

```text
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
python -m pip install numpy pandas scikit-learn
```

Use the intended interpreter consistently in the terminal, notebook kernel, and IDE. Record dependencies in a project manifest or lock file, and do not commit the environment directory. A virtual environment isolates Python packages, not operating-system libraries or secrets.

**Why/when:** Isolation prevents one project's dependency upgrade from unexpectedly breaking another project and makes local setup more reproducible.

**Interview-ready explanation:**
> A virtual environment gives a project its own Python package installation. I create it with the interpreter version expected by the project, install from a recorded dependency specification, and ensure notebooks and tools use that same interpreter. It is not a complete container or security boundary.

**Pitfalls:** Activation is shell-specific; using a global `pip` can install into the wrong interpreter. Recreate an environment from declared dependencies instead of copying `.venv` between machines.

## 2.2 Data Science Libraries

### NumPy

NumPy supplies homogeneous, N-dimensional arrays and vectorized numerical operations. An array's shape and dtype affect valid operations and memory use.

```python
import numpy as np

X = np.array([[1.0, 2.0], [3.0, 4.0]])
column_means = X.mean(axis=0)          # [2., 3.]
centered = X - column_means            # Broadcasting across rows
```

Vectorization avoids many Python-level loops, but creates care around broadcasting and views versus copies. Check dimensions (`shape`) and missing/invalid values. NumPy's default floating-point arithmetic may have rounding error; integer arrays can overflow.

**Why it matters:** NumPy provides the array computation on which much of the Python ML stack is built; vectorized operations are compact and use optimized native kernels.

**Interview-ready explanation:**
> An ndarray stores a homogeneous array with shape and dtype. Vectorized operations apply elementwise or linear algebra kernels without Python loops. I inspect shapes and broadcasting explicitly, and distinguish a view from a copy before mutating an array.

**Worked example:** If `X` has shape `(100, 4)` and `mean` has shape `(4,)`, then `X - mean` broadcasts the four feature means across 100 rows. A wrong shape can either raise an error or silently broadcast along the unintended axis.

### Pandas

Pandas provides labeled `Series` and two-dimensional `DataFrame` structures for tabular data, joins, grouping, and missing-value handling.

```python
import pandas as pd

df = pd.read_csv("sales.csv")
print(df.shape, df.dtypes)
print(df.isna().sum())
monthly = df.groupby("month", as_index=False)["revenue"].sum()
```

Inspect schema and missingness before analysis. Use explicit merge keys and validate expected cardinality to avoid accidental row multiplication. Chained assignment can be ambiguous; prefer `.loc` and make copies intentionally. For very large data, use chunking or a database/columnar engine instead of assuming everything fits in memory.

**Why it matters:** DataFrames make it convenient to inspect, clean, join, and summarize the tabular data commonly used in applied ML.

**Interview-ready explanation:**
> A Series is a labeled one-dimensional array and a DataFrame is a labeled table with an index and columns. I inspect types and nulls, use explicit keys for joins, and verify row counts after transformations. Pandas is an in-memory tool, not a replacement for a data warehouse at any scale.

**Practical check:** `df.merge(dim, on="region", validate="many_to_one")` asserts a relationship that prevents an accidental many-to-many row explosion.

### SciPy

SciPy builds on NumPy and provides scientific algorithms: optimization, statistics, signal processing, sparse matrices, and spatial routines.

```python
from scipy import stats

result = stats.describe([2.0, 3.0, 5.0, 8.0])
print(result.mean, result.variance)
```

Choose a routine whose assumptions match the problem. Statistical functions may differ in conventions (for example, population versus sample variance or tail definitions). Read function documentation and inspect convergence/status outputs from optimization; a returned value is not proof that the assumptions are valid.

**Why/when:** SciPy is appropriate when a task needs a tested numerical method—optimization, probability distributions, sparse linear algebra, signal processing—rather than a hand-written approximation.

**Interview-ready explanation:**
> SciPy provides scientific algorithms built around NumPy arrays. I select a routine based on mathematical assumptions, check convergence and boundary conditions, and test it against a known small example. The library implements the method; it cannot establish that the method's model assumptions fit the data.

**Pitfall:** Numerical solvers can stop because of an iteration limit or tolerance without finding a useful optimum; inspect the result's status and residuals.

### Matplotlib

Matplotlib is a flexible plotting library for static figures. Its explicit figure/axes interface is useful for repeatable reports.

```python
import matplotlib.pyplot as plt

fig, ax = plt.subplots()
ax.hist(df["revenue"].dropna(), bins=30)
ax.set(title="Revenue distribution", xlabel="Revenue", ylabel="Rows")
fig.tight_layout()
```

Label axes with units, show relevant baselines, and choose scales that do not distort comparisons. A histogram depends on bin width; inspect more than one view before inferring shape.

**Why it matters:** Static plots preserve a reproducible view for reports, model reviews, and experiment comparisons.

**Interview-ready explanation:**
> Matplotlib exposes figures and axes for fine-grained, scriptable plotting. I label units, note the sample or time window, and choose scales that reveal rather than exaggerate comparisons. A plot is an exploratory summary, not proof of a causal relationship.

**Example:** Plot residuals against fitted values to look for changing variance or structure the model missed; then quantify and investigate the pattern.

### Seaborn

Seaborn provides higher-level statistical visualizations built on Matplotlib, with useful defaults and DataFrame-aware grouping.

```python
import seaborn as sns

sns.scatterplot(data=df, x="ad_spend", y="revenue", hue="region")
```

Use plots to explore relationships and detect anomalies, not to infer causation from association. Overplotting and uneven group sizes can conceal patterns; add transparent points, summarize carefully, and report sample sizes when appropriate.

**Why/when:** Seaborn quickly compares groups and distributions using tidy DataFrames, making it useful for exploratory analysis and statistical diagnostics.

**Interview-ready explanation:**
> Seaborn builds statistical visualizations on Matplotlib and maps DataFrame columns to visual encodings such as color and facets. I use it to inspect distributions and relationships, then verify observations with counts and statistical summaries rather than relying on plot appearance alone.

**Pitfall:** A violin, box, or regression plot can hide small group sizes, outliers, or overlapping points. Include sample sizes and choose an appropriate representation for discrete versus continuous data.

### Plotly

Plotly creates interactive charts, useful for exploring data and sharing dashboards. Plotly Express offers a concise interface; graph objects allow detailed control.

```python
import plotly.express as px

fig = px.scatter(df, x="ad_spend", y="revenue", color="region",
                 hover_data=["month"])
fig.show()
```

Interactivity helps exploration but does not replace a clear static summary. Large browser-rendered charts can become slow, and interactive artifacts may expose sensitive row-level information; aggregate or de-identify before sharing.

**Why/when:** Interactive hover, zoom, and filtering help analysts explore a dataset or let users inspect a dashboard without generating a separate plot for every slice.

**Interview-ready explanation:**
> Plotly creates interactive figures that can be rendered in notebooks or web applications. I use it when the interaction supports a concrete exploration task, and keep a static summary for reports. Before sharing, I check data volume, accessibility, and whether hover details reveal sensitive records.

**Tradeoff:** Interactivity adds browser payload and user-interface complexity; a small static chart is often more reliable for a fixed comparison.

## 2.3 Development Tools

### Jupyter Notebook

Jupyter notebooks combine executable code, results, and narrative, making them useful for exploration and teaching. Cells can be run out of order, so the visible order may not match the kernel's actual state.

**Good practice:** Restart the kernel and run all cells before sharing; seed randomness when reproducibility matters; keep reusable production logic in importable modules; remove sensitive outputs.

**Why/when:** A notebook is effective for explaining an experiment because code, plots, and narrative are adjacent; it is weaker as the sole home for long-lived application logic.

**Interview-ready explanation:**
> Jupyter executes code in a persistent kernel and stores outputs with notebook cells. Since execution order can differ from display order, I restart and run all cells to verify a clean execution. I move stable functions to modules and record package versions and random seeds.

**Pitfall:** Hidden state can make a notebook appear correct only after a particular manual cell sequence. Clear outputs containing credentials or personal data before committing or sharing.

**Example:** A notebook can load a small CSV, inspect nulls, plot a distribution, and document why a baseline is chosen; move the reusable cleaning function into a tested `.py` module once it becomes part of a scheduled pipeline.

### Google Colab

Colab is a hosted notebook environment that can provide managed compute, including optional accelerators. It is convenient for quick experiments and collaboration.

**Tradeoffs:** Runtime availability, storage, and session lifetime can vary. Save source and data explicitly, pin or record package versions, never embed credentials in a shared notebook, and test that code works outside the hosted runtime if it is intended for deployment.

**Why/when:** A hosted notebook is convenient for workshops and experiments that need a temporary shared environment or optional accelerator without local setup.

**Interview-ready explanation:**
> Colab provides a managed notebook runtime, but it is ephemeral and its resources can vary. I persist code and permitted data to a controlled location, record dependencies, and avoid assuming that an experiment is reproducible merely because it ran in one session.

**Pitfall:** Mounting a personal drive into an untrusted notebook can expose more data than the experiment requires. Use least privilege and remove access when it is no longer needed.

**Example:** Colab is convenient for a short GPU-backed image-classification lesson. Save the notebook and permitted training data to approved storage because the runtime may disappear after the session.

### VS Code

VS Code is an editor with extensions for Python, notebooks, Git, debugging, and environment selection. Select the same interpreter used to install dependencies; otherwise imports may fail in the editor even when another environment works.

Use the debugger to inspect state and breakpoints to isolate errors. Linting, formatting, and tests catch different classes of problems; none replaces code review or runtime validation.

**Why/when:** An IDE improves navigation, debugging, and environment management as exploratory code becomes a maintained project.

**Interview-ready explanation:**
> VS Code is an editor whose language features depend on the selected interpreter and extensions. I verify the active environment, use breakpoints to inspect actual values, and run tests from the same environment used by automation.

**Practical setup:** Keep project configuration and task commands in the repository so another developer can reproduce linting and tests without relying on personal editor settings.

**Example:** Configure the editor to use `.venv`, put a breakpoint before `model.fit`, and inspect the feature matrix shape and missing values rather than adding print statements throughout the code.

### Git / GitHub

Git records versioned snapshots and supports branching, comparison, and collaboration. GitHub hosts Git repositories and adds review, issue, and automation workflows.

```text
git status
git add src/experiment.py
git commit -m "Add baseline experiment"
git diff
```

Commit source, configuration, and small reproducible metadata—not secrets, virtual environments, private raw datasets, or generated model files without a deliberate storage plan. A commit is not a backup or proof that code works. Use branches and review diffs before merging.

**Why it matters:** Version control makes experiments and code review traceable, helping identify which source and configuration produced an artifact.

**Interview-ready explanation:**
> Git records content snapshots and supports branching and merging; GitHub hosts repositories and collaboration workflows. I make focused commits, inspect `git diff`, and use review and automated checks before merging. Large datasets and model artifacts need an approved storage/versioning strategy, not an accidental repository commit.

**Pitfalls:** A commit does not include ignored files or external data automatically. Never commit credentials; if one is exposed, revoke and rotate it rather than merely deleting the latest line.

### pip / uv

`pip` is Python's standard package installer; `uv` is a fast tool that can manage environments and dependencies as well as install packages.

```text
python -m pip install pandas
python -m pip freeze
```

Install into the project's selected environment and record direct dependencies and compatible versions. Locking improves repeatability but does not guarantee bit-for-bit reproducibility across operating systems or hardware. Avoid installing packages from untrusted sources and do not confuse a package name with a trustworthy publisher.

**Why/when:** Package tools install and resolve dependencies; a lock file records a concrete environment for repeatable CI and deployment.

**Interview-ready explanation:**
> `pip` installs packages into a Python environment, while `uv` can also manage project environments and lock dependencies. I declare direct dependencies, use a lock for repeatable installs, and verify the interpreter and package index. Reproducibility also depends on Python version, system libraries, and hardware.

**Pitfall:** `pip freeze` can capture every transitive package in an environment but does not explain which ones the project directly depends on. Keep direct declarations clear and regenerate lock data intentionally.

### Docker

Docker packages an application and its runtime dependencies into an image, then runs the image in a container. It can reduce environment drift between development and deployment.

**Tradeoffs and pitfalls:** Containers are not virtual machines and share the host kernel. Use a small, maintained base image; pin dependencies; avoid baking credentials into image layers; define resource limits; and persist data outside the disposable container. GPU workloads need compatible host drivers and runtime configuration.

**Why/when:** A container is useful when local, CI, and production environments need a repeatable OS-level runtime and dependency boundary.

**Interview-ready explanation:**
> A Docker image is a built, layered filesystem and runtime configuration; a container is an instance of that image. Containers package user-space dependencies but share the host kernel. I build reproducible images, run as a non-root user where practical, and keep secrets and persistent data outside image layers.

**Tradeoff:** Docker reduces environment drift but does not guarantee deterministic computation or compatible accelerators; model libraries can still differ by driver, hardware, and numerical precision.

**Example:** Package a batch-scoring script and pinned Python libraries into an image, mount the input/output locations at runtime, and pass credentials through a secret manager rather than copying them into the image.

## 2.4 Data Engineering Basics

### SQL

SQL is a language for querying and managing relational data organized in tables. A `SELECT` query filters, joins, groups, and aggregates records.

```sql
SELECT region, AVG(revenue) AS mean_revenue
FROM sales
WHERE sale_date >= '2025-01-01'
GROUP BY region
ORDER BY mean_revenue DESC;
```

Tables have schemas and constraints; joins require correct keys. `NULL` is not equal to any value, so use `IS NULL`. Use parameterized queries for user-supplied values, not string concatenation. Aggregates should be checked for duplicate multiplication caused by joins.

**Why it matters:** SQL lets analysts retrieve and aggregate data close to where it is stored, avoiding unnecessary transfer of entire tables into Python.

**Interview-ready explanation:**
> SQL declaratively describes which rows and aggregates are needed. I make filters and join keys explicit, understand NULL semantics, and validate output grain and row counts. A query can be syntactically valid but analytically wrong if joins duplicate entities or timestamps use different timezones.

**Example:** Before training, aggregate event rows to one row per account and prediction date; check that each `(account_id, prediction_date)` is unique after the query.

### NoSQL

NoSQL databases include document, key-value, wide-column, and graph systems. They trade a single relational model for access patterns and scaling strategies suited to particular workloads.

**Example:** A document store can keep an order and nested line items together for a common read. The same denormalization can make updates or cross-document consistency harder.

Choose based on query patterns, consistency needs, data relationships, operational expertise, and scale—not because a database is labeled “NoSQL.” “Schema-less” means schema enforcement may be flexible, not that data has no structure.

**Why/when:** NoSQL designs can fit high-throughput key lookups, flexible documents, large distributed workloads, or relationship traversals depending on the database family.

**Interview-ready explanation:**
> NoSQL is a set of database models rather than one product or one guarantee. I choose the model by access pattern, consistency, transactions, and operational requirements. Flexible schema moves some validation responsibility to application code; it does not remove schema design.

**Tradeoff:** Denormalizing for fast reads may duplicate data and make updates harder. Define authoritative fields and consistency rules before creating multiple copies.

### CSV / JSON / Parquet

| Format | Structure | Useful for | Cautions |
|---|---|---|---|
| CSV | Text rows and delimiters | Simple interchange | Weak typing; escaping, nulls, and delimiters need conventions |
| JSON | Nested key/value and array data | APIs and documents | Verbose; inconsistent records can complicate analysis |
| Parquet | Typed columnar binary | Analytics and large tables | Requires compatible tools/schema; not intended for manual editing |

Include schema, encoding, timezone, units, and null conventions in data contracts. Treat parsed external data as untrusted and validate required fields and ranges.

**Why/when:** Interchange formats determine how reliably types, nested structure, and large analytical tables survive a handoff between tools.

**Interview-ready explanation:**
> CSV is simple text but has weak typing; JSON represents nested API objects; Parquet stores typed columns efficiently for analytics. I choose based on consumer and query pattern, and document schema, nulls, units, encoding, and timestamp conventions.

**Practical example:** Use Parquet for repeated column-selective scans over a large feature table; use JSON for an API payload; export CSV only with explicit quoting and encoding rules.

### REST APIs

A REST-style API exposes resources over HTTP using methods such as `GET`, `POST`, `PUT`, and `DELETE`. Responses commonly contain JSON; status codes communicate success or failure.

When consuming an API, use timeouts, validate status and response schema, handle pagination and rate limits, and retry only transient failures with bounded backoff. Respect authentication, authorization, privacy, and the provider's usage limits. Do not log access tokens or sensitive payloads.

**Why it matters:** APIs are common data sources and service boundaries; robust ingestion must tolerate partial outages and evolving response schemas.

**Interview-ready explanation:**
> A REST-style service uses HTTP resources and methods with status codes and representations such as JSON. A client should set a timeout, check status, validate the response, paginate, and apply bounded retries to transient errors. Idempotency and authentication are part of correctness, not optional polish.

**Example:** Retry a `429` or temporary `5xx` with respect for `Retry-After`; do not blindly retry a non-idempotent `POST` if the server may already have processed it.

### ETL / ELT

**ETL** means extract data from sources, transform it, then load it into the target. **ELT** loads source data first and performs transformations in the target platform. Both need clear schemas, lineage, and data-quality checks.

Use ETL when transformation before storage is required; ELT is common when the target can scale transformations and retaining raw data is useful. Neither guarantees correctness. Make jobs idempotent where possible so a retry does not duplicate records.

**Interview-ready explanation:**
> ETL transforms before loading into the destination; ELT loads source data first and transforms inside the destination. The choice depends on privacy, target compute, audit needs, and storage costs. In either pattern I retain lineage and validate transformations rather than assuming pipeline completion means data are correct.

**Example:** A privacy filter may be required before raw data enter a shared warehouse, favoring a pre-load transformation. A columnar warehouse may make ELT transformations efficient when raw retention is approved.

### Data Pipelines

A data pipeline automates steps such as ingestion, validation, transformation, feature creation, and publishing. Production pipelines should be observable and restartable.

**Reliable pipeline checklist:** validate schema and row counts; record source and code versions; handle late or duplicate events; retry transient failures with limits; isolate bad records; alert on freshness and quality; protect personal data; and make outputs reproducible. Schedule dependencies explicitly and make reruns safe.

**Why/when:** An automated pipeline removes manual inconsistency and creates repeatable features, but failures can propagate silently unless data quality and lineage are first-class outputs.

**Interview-ready explanation:**
> A data pipeline is a dependency graph of ingestion and transformation steps that produces a versioned output. I design stages to be observable, restartable, and idempotent, with schema and freshness checks. A successful process exit is not enough; downstream consumers need valid and timely data.

**Practical example:** For a daily feature build, store the source snapshot ID and code version, validate row-count ranges, write to a staging location, and publish atomically only after checks pass.
