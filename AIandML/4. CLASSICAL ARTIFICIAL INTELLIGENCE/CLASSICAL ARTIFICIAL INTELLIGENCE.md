Notes are prepared by Harshal Dhake

```text
4. CLASSICAL ARTIFICIAL INTELLIGENCE
│   │
│   ├── 4.1 Search Algorithms
│   │   ├── Breadth-First Search
│   │   ├── Depth-First Search
│   │   ├── Uniform Cost Search
│   │   ├── Greedy Best-First Search
│   │   └── A* Search
│   │
│   ├── 4.2 Knowledge Representation
│   │   ├── Propositional Logic
│   │   ├── First-Order Logic
│   │   ├── Knowledge Graphs
│   │   ├── Ontologies
│   │   └── Expert Systems
│   │
│   ├── 4.3 Reasoning and Planning
│   │   ├── Logical Inference
│   │   ├── Constraint Satisfaction
│   │   ├── Automated Planning
│   │   ├── Decision Making
│   │   └── Reasoning Under Uncertainty
│   │
│   └── 4.4 Optimization
│       ├── Hill Climbing
│       ├── Simulated Annealing
│       ├── Genetic Algorithms
│       └── Evolutionary Algorithms
│
```

Classical AI emphasizes explicit states, symbols, rules, and search. It is still useful where constraints and transitions can be represented clearly, and often complements learned perception or prediction.

## 4.1 Search Algorithms

Search problems are commonly described by an initial state, available actions, a transition model, a goal test, and optionally a path-cost function. Search returns a sequence of actions; it does not by itself guarantee that the model of the world is correct.

### Breadth-First Search

Breadth-first search (BFS) explores the shallowest unvisited states first, using a FIFO queue. For a finite graph with branching factor `b` and shallowest goal depth `d`, time and memory can both grow on the order of `O(b^d)`.

**Properties:** Complete for finite branching; optimal when every edge has the same cost. It is not appropriate for arbitrary costs.

```python
from collections import deque

def bfs_path(graph, start, goal):
    queue = deque([(start, [start])])
    visited = {start}
    while queue:
        node, path = queue.popleft()
        if node == goal:
            return path
        for neighbor in graph.get(node, []):
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, path + [neighbor]))
    return None
```

Marking nodes visited when enqueued prevents duplicate queue entries in an unweighted graph. For large graphs, storing full paths in each queue entry wastes memory; store parent links instead.

**Why/when it matters:** BFS is the right baseline for finding a minimum-number-of-edges route when all actions cost the same. Layer-by-layer exploration also gives shortest distances from the start to every reachable vertex.

**Interview-ready explanation:**
> BFS uses a FIFO queue, so states are removed in the order they were discovered. That makes it complete for a finite graph and shortest-path optimal for unweighted edges, but its frontier can become very large. I mark nodes when enqueuing them and use parent pointers if memory matters.

**Worked example:** With edges `A→B`, `A→C`, `B→D`, `C→D`, BFS from A visits by levels `{A}`, `{B,C}`, `{D}` and returns a two-edge path. Which equal-length path it returns depends on neighbor order.

### Depth-First Search

Depth-first search (DFS) follows one branch as far as possible, then backtracks. It uses a stack or recursion and can use less memory than BFS, roughly proportional to search depth and branching.

**Properties:** It is not generally optimal. It may fail to terminate in infinite-depth spaces without cycle checks or depth limits. Use it for reachability, backtracking, and exhaustive exploration when path optimality is not required.

**Pitfalls:** Track visited states in cyclic graphs; recursion depth can overflow; traversal order depends on neighbor ordering. Iterative deepening combines repeated depth-limited DFS with low memory and can find a shallowest solution when edge costs are equal.

**Why/when:** DFS fits reachability, maze backtracking, cycle discovery, and exhaustive traversal when a shortest path is not required and memory is limited.

**Interview-ready explanation:**
> DFS uses a stack, either explicit or through recursion, and explores one branch before backtracking. It can use less frontier memory than BFS, but may follow a deep or infinite branch and does not guarantee a shortest solution. I use a visited set for graphs and a depth limit when the state space may be unbounded.

**Example:** For connected-component discovery, start a DFS at each unvisited vertex and mark every reachable node. The traversal order is not the component itself; different neighbor orders may produce different visit sequences.

### Uniform Cost Search

Uniform cost search (UCS) expands the frontier state with the lowest accumulated path cost `g(n)`, typically using a priority queue. It is Dijkstra's algorithm when used to find shortest paths from a source.

UCS is complete and optimal under nonnegative edge costs (and standard conditions such as a positive lower bound for termination in infinite spaces). Unlike BFS, it handles unequal costs. Keep the best known cost per state and ignore stale priority-queue entries; mark a node final when removed at its current lowest cost, not merely when first generated.

**Why/when:** Use UCS when actions have different nonnegative costs and the goal is the least total-cost path, but no useful heuristic is available.

**Interview-ready explanation:**
> UCS is Dijkstra-style search: a priority queue expands the path with minimum accumulated cost `g(n)`. It is optimal for nonnegative edge costs, whereas BFS is only cost-optimal when all edges are equal. A node is finalized when removed at its current best cost, not when first discovered.

**Worked example:** If `S→A` costs 2, `S→B` costs 1, `B→A` costs 0.5, and `A→G` costs 2, the cheapest route is `S→B→A→G` with cost 3.5. Stopping when A is first generated would miss the cheaper route to A.

### Greedy Best-First Search

Greedy best-first search chooses the state with the smallest heuristic estimate `h(n)` of distance to the goal. It can reach a plausible goal quickly if the heuristic is informative.

It ignores the cost already spent, `g(n)`, so it may take a costly route and is not generally optimal. Depending on the graph and duplicate-state handling, it may also be incomplete in infinite spaces. A heuristic is an estimate, not a guarantee of closeness.

**Why/when:** Greedy best-first is useful when finding a quick plausible route matters more than guaranteed minimum cost and a domain heuristic is informative.

**Interview-ready explanation:**
> Greedy best-first search prioritizes only `h(n)`, the estimated remaining distance. It can move quickly toward a goal, but ignores the path already paid for and can be fooled by a misleading heuristic. A* differs by ranking on `g(n)+h(n)`.

**Example:** A route that looks geographically close may cross an expensive toll road; greedy search can prefer it even when a longer-looking route has lower total cost. Treat the result as a heuristic solution unless optimality is established separately.

### A* Search

A* orders the frontier by `f(n)=g(n)+h(n)`: cost so far plus estimated remaining cost. If `h` never overestimates the true remaining cost (admissibility), and the graph-search implementation handles consistency/reopening correctly, A* finds an optimal path under standard nonnegative-cost conditions.

**Example:** For route finding, `g` can be road distance already traveled and `h` straight-line distance to the destination. Straight-line distance is a lower bound when road distance cannot be shorter than the direct line.

**Tradeoff:** A more informative valid heuristic can reduce explored states, but A* may consume substantial memory. An overestimating heuristic can sacrifice optimality. `h(n)=0` reduces A* to UCS.

**Why it matters:** A* combines known path cost and a principled estimate, making it a standard choice for route planning, puzzles, and game navigation.

**Interview-ready explanation:**
> A* orders the frontier by `f=g+h`: exact cost so far plus estimated cost to the goal. An admissible heuristic never overestimates; with the appropriate graph-search conditions, A* returns an optimal path. If `h=0`, it becomes uniform-cost search. Better heuristics save work but must preserve the guarantee if optimality is required.

**Worked comparison:** On a 2D grid with four-neighbor unit moves, Manhattan distance `|x−x_g|+|y−y_g|` is a lower bound when obstacles only add detours. Euclidean distance can also be a lower bound but may guide less directly on that grid.

| Algorithm | Frontier priority | Cost-aware? | Optimality condition |
|---|---|---:|---|
| BFS | Depth | No varying costs | Equal edge costs |
| DFS | Most recently generated | No | Not generally optimal |
| UCS | `g(n)` | Yes | Nonnegative costs |
| Greedy | `h(n)` | No | Not generally optimal |
| A* | `g(n)+h(n)` | Yes | Admissible heuristic and proper graph handling |

## 4.2 Knowledge Representation

Knowledge representation encodes facts and relations in a form that supports queries or inference. Explicit representations are inspectable, but require careful modeling and updates.

### Propositional Logic

Propositional logic represents statements that are true or false and combines them with `AND (∧)`, `OR (∨)`, `NOT (¬)`, and implication (`→`).

**Example:** Let `R` mean “it is raining” and `W` mean “the ground is wet.” `R → W` states that rain implies wet ground in this model. It does not assert that rain is the only cause of wet ground.

Truth tables can test whether a conclusion follows from premises. Propositional logic is simple but treats each statement as indivisible; it cannot directly express arbitrary objects or quantified relationships.

**Why/when:** Propositional logic is useful for finite Boolean rules, policy checks, and verifying whether conclusions follow from a compact set of facts.

**Interview-ready explanation:**
> Propositional logic treats each proposition as true or false and combines them with logical connectives. An implication `P→Q` is false only when P is true and Q is false; it does not mean P causes Q. For objects and quantified relations, first-order logic is more expressive.

**Worked example:** `R→W`, `R`, therefore `W` is modus ponens. `W` alone does not let us conclude `R`, because another cause could make the ground wet.

### First-Order Logic

First-order logic adds predicates, variables, functions, and quantifiers. `∀x (Human(x) → Mortal(x))` says every human is mortal; `Human(Socrates)` then supports `Mortal(Socrates)`.

Existential quantification (`∃`) asserts that at least one object has a property. Scope matters: changing quantifier order can change meaning. Real-world knowledge may be incomplete or inconsistent, whereas classical first-order logic assumes truth values and has no built-in probability.

**Why it matters:** First-order logic expresses reusable rules over many objects instead of creating one proposition for every person or item.

**Interview-ready explanation:**
> First-order logic adds variables, predicates, and universal or existential quantifiers. It can represent rules such as “every researcher has an affiliation.” Quantifier scope matters, and classical logic does not naturally express confidence or unknown truth; those require a different or extended formalism.

**Example:** `∀x Researcher(x)→∃y WorksAt(x,y)` says each researcher works somewhere; it does not say all researchers work at the same organization.

### Knowledge Graphs

A knowledge graph represents entities and their relationships, often as triples `(subject, relation, object)`, such as `(Ada, works_at, Lab)`. Nodes may carry attributes, and edges can have provenance or timestamps.

Graphs make multi-hop relationship queries natural and can integrate data from different sources. Schema alignment, entity resolution, stale facts, and contradictory sources are practical challenges. Preserve source and confidence when facts need auditing.

**Why/when:** A graph is useful when questions traverse many relationships—such as people, projects, organizations, and the paths connecting them.

**Interview-ready explanation:**
> A knowledge graph stores entities and typed relationships, often as subject-predicate-object triples. It supports multi-hop queries and integration, while entity resolution and provenance determine whether edges are trustworthy. A graph schema still needs governance and does not automatically solve inconsistent source data.

**Example:** `(paper-7, authored_by, researcher-2)` and `(researcher-2, works_at, lab-A)` support a query for the lab associated with the paper's author. Add source and valid-time fields if affiliations change.

### Ontologies

An ontology defines concepts, categories, properties, and constraints in a domain. It can state, for example, that a `Researcher` is a `Person` and a `laboratory` relationship connects a person to an organization.

Ontologies support shared vocabulary and consistency checks. They are more formal than a loose list of labels, but expensive to design and govern. Avoid over-modeling; version changes and mapping existing data are part of ontology maintenance.

**Why/when:** Ontologies matter when multiple teams or datasets use terms differently and need agreed definitions, hierarchies, and relation constraints.

**Interview-ready explanation:**
> An ontology formally describes domain concepts and their permitted relationships. It can enable reasoning and consistency checks across systems, but it requires domain agreement and versioning. A taxonomy groups concepts; an ontology additionally defines richer properties and constraints.

**Example:** A data standard may define `ClinicalTrial` as a type of `ResearchStudy` and require that it has a sponsor. A consistency checker can flag a record missing that required relation.

### Expert Systems

An expert system applies encoded domain knowledge—often IF/THEN rules—to facts using an inference engine. A typical design has a knowledge base, working facts, an inference mechanism, and an explanation facility.

**Example:** A maintenance assistant checks sensor thresholds and service rules, then recommends an inspection and shows which rules fired.

Expert systems can be transparent and effective in bounded domains. Their knowledge must be elicited and maintained; unusual cases and conflicting rules need handling. They do not learn from new cases unless a separate learning process updates the knowledge base.

**Why/when:** Expert systems fit stable, bounded decision domains where reasons must be explicit and experts can articulate policy.

**Interview-ready explanation:**
> An expert system combines a knowledge base with an inference engine to derive recommendations from facts. It can explain which rules fired, but it inherits gaps and bias in those rules and does not automatically improve from experience. I include rule ownership, versioning, conflict resolution, and a way to escalate unknown cases.

**Practical example:** For equipment triage, a rule can recommend “inspect sensor” when a reading is invalid and “stop operation” when temperature exceeds a safety limit. Safety actions should have explicit priority over convenience rules.

## 4.3 Reasoning and Planning

### Logical Inference

Logical inference derives conclusions that follow from premises and inference rules. Modus ponens is the pattern: from `P` and `P → Q`, conclude `Q`.

An inference is sound if it derives only conclusions entailed by the premises; completeness means it can derive every entailed conclusion for the logic/procedure in question. In practice, conclusions are only as trustworthy as the premises and translation from domain language.

**Why it matters:** Inference is the mechanism that turns represented facts into new conclusions, and its soundness controls whether a derived claim is justified by the model.

**Interview-ready explanation:**
> Logical inference applies valid rules to premises. Soundness means no unsupported conclusion is produced; completeness means every logically entailed conclusion can be derived under the procedure. These properties concern the formal system—not whether the supplied facts accurately describe reality.

**Worked example:** From `All devices with status=retired are unavailable` and `device-4 is retired`, infer `device-4 is unavailable`. If the status record is stale, the inference is valid but the conclusion may still be wrong in the real world.

### Constraint Satisfaction

A constraint-satisfaction problem (CSP) consists of variables, domains of possible values, and constraints limiting allowed combinations. Sudoku assigns digits to cells subject to row, column, and box constraints; scheduling assigns times while preventing resource conflicts.

Backtracking search assigns a value, checks constraints, and backtracks on conflict. Heuristics such as minimum remaining values (choose the most constrained variable first) and forward checking can reduce search. CSP techniques solve feasibility; optimization variants additionally minimize a cost.

**Pitfall:** A solution satisfying encoded constraints may still be invalid in reality if an important rule was omitted.

**Why/when:** CSPs are useful for timetables, resource allocation, configuration, and puzzles where a valid assignment must obey many hard constraints.

**Interview-ready explanation:**
> A CSP has variables, domains, and constraints; the solver searches for an assignment satisfying all constraints. Backtracking is improved by choosing constrained variables early, ordering values intelligently, and propagating consequences. If preferences matter, I formulate an objective in addition to feasibility.

**Worked example:** If two exams share students, their time variables must differ. With three exams where A conflicts with B and B with C, A and C may share a slot; encoding all pairs as conflicting would overconstrain the schedule.

### Automated Planning

Automated planning finds a sequence of actions that transforms an initial state into a goal state. Actions have preconditions and effects; a plan is valid when each action is applicable and the final state satisfies the goal.

**Example:** A delivery plan may require a package to be at a location before a vehicle can move it. Classical planning often assumes a fully known, deterministic world; real systems need replanning when observations differ.

Planning can optimize length, cost, risk, or time. State-space size can grow rapidly, so abstractions, heuristics, and constraints are used. A plan must be monitored during execution.

**Why/when:** Planning is appropriate when actions have preconditions and effects and a sequence—not just a single prediction—is needed to reach a goal.

**Interview-ready explanation:**
> A planner searches over action sequences using a model of state transitions. A valid plan starts from the actual initial state, applies only available actions, and reaches the goal. Because the world may change, deployed planners need observations and replanning rather than executing an open-loop plan blindly.

**Example:** To move a box, the robot may need to reach the box, ensure the destination is clear, and then push. If a sensor reports a blocked path, the plan's state assumptions are false and it should replan.

### Decision Making

Decision making selects an action based on preferences and consequences. Under certainty, choose the action with the best known outcome; under uncertainty, expected utility is often used:

`EU(a) = Σ_s P(s | a) U(s)`,

where `s` is an outcome and `U(s)` is its utility. A risk-neutral decision maker may maximize expected utility, while real decisions may include risk limits, fairness constraints, or asymmetric costs.

Do not confuse a high predicted probability with a good decision. The action threshold depends on the costs of false positives, false negatives, and available alternatives.

**Why it matters:** Predictions become actions through utility, costs, and constraints; the best-probability outcome is not always the best decision.

**Interview-ready explanation:**
> Decision theory chooses an action based on possible outcomes, their probabilities, and utilities. I compare expected utility but also account for risk aversion, hard constraints, and who bears the costs. A classifier threshold should reflect those consequences and operational capacity.

**Worked calculation:** Suppose action A yields utility 10 with probability 0.5 and 0 otherwise, so `EU(A)=5`. Action B yields utility 4 with certainty, so `EU(B)=4`; a risk-neutral choice is A, while a risk-averse policy might prefer B.

### Reasoning Under Uncertainty

Classical logic is often too rigid when facts are uncertain or incomplete. Probabilistic reasoning represents uncertainty numerically; Bayesian networks factor a joint distribution into conditional dependencies. Fuzzy logic represents degrees of membership in vague categories, which is not the same as probability.

**Example:** “Temperature is high” could have a fuzzy membership score, while “there is a 70% chance the sensor exceeds 30°C” is probabilistic.

Models depend on assumptions about independence, likelihoods, and evidence quality. Do not present a confidence score as certainty; calibrate probabilities and preserve uncertainty through downstream decisions.

**Why/when:** Real sensors, records, and domain facts are incomplete or noisy; uncertainty-aware reasoning avoids treating every observation as certain truth.

**Interview-ready explanation:**
> Probabilistic models quantify uncertainty over hypotheses; fuzzy logic represents degrees to which a value belongs to a vague category. They answer different questions. I check calibration and dependence assumptions for probabilities, and define membership functions for fuzzy rules.

**Example:** A sensor reading may imply a 0.7 probability of a fault; “temperature is high” could instead have fuzzy membership 0.7. The first is uncertainty about an event; the second is a graded category.

## 4.4 Optimization

Optimization searches for a candidate that minimizes or maximizes an objective, often subject to constraints. Search heuristics can help when the space is large or gradients are unavailable, but heuristic success is not a proof of global optimality.

### Hill Climbing

Hill climbing repeatedly moves from the current candidate to a better neighboring candidate. It is simple and can quickly improve a solution.

It can stop at a local optimum, plateau, or ridge and depends on the neighborhood definition and starting point. Random restarts, sideways moves, or simulated annealing can improve exploration. Compare against a baseline and repeat runs because results can vary.

**Why/when:** Hill climbing is a practical local search when candidate scores are easy to calculate and a good approximate solution is acceptable.

**Interview-ready explanation:**
> Hill climbing repeatedly replaces a candidate with a better neighbor. It is cheap and simple, but only sees the local neighborhood and may stop at a local optimum or plateau. I define the neighborhood and stopping rule, try multiple starts, and compare the best result to a known baseline.

**Example:** For a seating layout, swap two people and keep the swap if the number of preference violations falls. A layout can be locally optimal even though a sequence of temporarily worse swaps would reach a much better one.

### Simulated Annealing

Simulated annealing sometimes accepts a worse move to escape local optima. For a minimization problem, a worse move with cost increase `ΔE>0` may be accepted with probability `exp(−ΔE/T)`, where temperature `T` gradually decreases.

At high temperature it explores more; at low temperature it behaves more greedily. A slow schedule can improve the chance of finding good solutions but takes longer; a fast schedule can freeze prematurely. It is a heuristic, not a general guarantee of a global optimum in finite practical runs.

**Why/when:** Simulated annealing is useful when local optima are common and the search can tolerate occasional worsening moves.

**Interview-ready explanation:**
> Simulated annealing uses a temperature-controlled probability to accept worse candidates, allowing exploration early and exploitation later. I specify a cooling schedule and compare multiple runs because a finite schedule gives no practical guarantee of the global optimum.

**Worked example:** If a move increases cost by `ΔE=2` and `T=1`, its acceptance probability is `e^-2≈0.135`; at `T=5`, it is `e^-0.4≈0.670`. So the same worse move is more likely early in the search.

### Genetic Algorithms

A genetic algorithm maintains a population of candidate solutions. It scores fitness, selects candidates, and applies crossover and mutation to create the next generation.

**Example:** Encode a delivery order as a sequence of stops, score total route cost, and mutate by swapping two stops.

Encoding, fitness design, and constraint handling strongly affect results. Premature loss of diversity can cause stagnation; too much mutation can disrupt useful solutions. An evolutionary search does not guarantee the best solution and should be compared with problem-specific algorithms.

**Why/when:** Genetic algorithms are worth considering when the search space is discrete or mixed, the objective is a black box, and many candidate evaluations can run in parallel.

**Interview-ready explanation:**
> A genetic algorithm encodes candidate solutions as chromosomes, selects fitter candidates, and applies crossover and mutation to form a new population. Its results depend heavily on representation and fitness design; constraint violations need repair or penalties. I track population diversity and compare repeated runs against simpler baselines.

**Example:** A route chromosome is a permutation of stops. A valid mutation should preserve a permutation; arbitrary bit flipping may create duplicate or missing stops and require repair.

### Evolutionary Algorithms

Evolutionary algorithms are a broader family inspired by population-based selection and variation; genetic algorithms are one type. Other methods may evolve real-valued vectors, strategies, or program structures.

They are useful when objectives are discontinuous, noisy, or difficult to differentiate and evaluations can be parallelized. They may require many objective evaluations and provide limited optimality guarantees. Respect safety constraints during candidate evaluation, and report repeated-run variability rather than only the best run.

**Why/when:** Evolutionary methods cover broader population-based search, including real-valued parameter optimization and multi-objective problems where a single gradient is unavailable.

**Interview-ready explanation:**
> Evolutionary algorithms iteratively select and vary a population according to fitness; genetic algorithms are one subclass. They are flexible and parallelizable but can be computationally expensive and stochastic. I report distributions across runs and use constraint-aware fitness instead of presenting the best observed candidate as guaranteed optimal.

**Comparison:** If gradients are reliable and the objective is smooth, gradient-based optimization is often more efficient. Evolutionary search is more attractive for discontinuous or simulation-only objectives, subject to evaluation budget.

**Example:** For tuning a simulator with no usable gradient, represent a candidate as `[sensor_threshold, timeout]`, score it by simulated failure rate plus operating cost, and evolve candidates. Keep safety bounds in the candidate generator so invalid settings are never deployed.
