Notes are prepared by Harshal Dhake

<pre>
<a href="#m15">15. MONOLITH TO MICROSERVICES MIGRATION</a>
│   │
│   ├── <a href="#m15-1">15.1 Migration Fundamentals</a>
│   │   ├── <a href="#m15-1-1">Why Migrate?</a>
│   │   ├── <a href="#m15-1-2">When Not to Migrate</a>
│   │   ├── <a href="#m15-1-3">Migration Challenges</a>
│   │   ├── <a href="#m15-1-4">Identify Business Capabilities</a>
│   │   └── <a href="#m15-1-5">Identify Service Boundaries</a>
│   │
│   ├── <a href="#m15-2">15.2 Migration Strategies</a>
│   │   ├── <a href="#m15-2-1">Strangler Fig Pattern</a>
│   │   ├── <a href="#m15-2-2">Incremental Migration</a>
│   │   ├── <a href="#m15-2-3">Extract Service Pattern</a>
│   │   ├── <a href="#m15-2-4">Database Decomposition</a>
│   │   ├── <a href="#m15-2-5">Anti-Corruption Layer</a>
│   │   └── <a href="#m15-2-6">Parallel Running</a>
│   │
│   ├── <a href="#m15-3">15.3 Data Migration</a>
│   │   ├── <a href="#m15-3-1">Shared Database Challenges</a>
│   │   ├── <a href="#m15-3-2">Database per Service</a>
│   │   ├── <a href="#m15-3-3">Data Synchronization</a>
│   │   ├── <a href="#m15-3-4">Change Data Capture</a>
│   │   ├── <a href="#m15-3-5">Eventual Consistency</a>
│   │   └── <a href="#m15-3-6">Data Validation</a>
│   │
│   └── <a href="#m15-4">15.4 Migration Best Practices</a>
│       ├── <a href="#m15-4-1">Start with Low-Risk Services</a>
│       ├── <a href="#m15-4-2">Define Service Contracts</a>
│       ├── <a href="#m15-4-3">Add Monitoring</a>
│       ├── <a href="#m15-4-4">Automated Testing</a>
│       ├── <a href="#m15-4-5">Incremental Deployment</a>
│       └── <a href="#m15-4-6">Rollback Planning</a>
│
</pre>

> **Scope:** Migration study notes, not an actual modernization or data move. No applications, routes, databases, flags, or cloud resources were changed. C#/.NET 10 examples are independent. JSON records describe plans, not vendor deployment schemas. Any real migration requires approved targets, data handling, capacity/cost checks, and operational owners.

<a id="m15"></a>
# 15. MONOLITH TO MICROSERVICES MIGRATION

**Simplest Definition:** Migration moves selected capabilities and ownership boundaries out of a monolith through controlled, verified steps.

**How to Explain in an Interview:** I begin with a measurable business or operating problem and compare extraction with improving the monolith. If extraction is justified, I choose a bounded capability, establish contracts and observability, and move traffic and data ownership incrementally. The trade-off is lower replacement risk versus a period of coexistence and synchronization. I define one authoritative writer for each fact and plan rollback after new writes. A separate process is not success unless independent operation and behavior are verified.

**Real-World Analogy or Example:** Relocate one department while the business continues serving customers.

**Implementation Details:** A shared pure translation fixture for several examples:

```csharp
public sealed record LegacyOrder(string Number, string State, long TotalMinor);
public sealed record MigratedOrder(string ExternalId, string State, long TotalMinor);

public static class LegacyOrderMapper
{
    public static MigratedOrder Map(LegacyOrder source) => new(
        source.Number,
        source.State switch
        {
            "N" => "Pending",
            "A" => "Confirmed",
            "X" => "Cancelled",
            _ => throw new InvalidDataException("Unsupported legacy order state.")
        },
        source.TotalMinor);
}
```

```mermaid
flowchart LR
    U[Client] --> R[Controlled routing seam]
    R --> M[Legacy capabilities]
    R --> N[Extracted capability]
    M --> MD[(Legacy-owned data)]
    MD -. approved backfill/CDC during transition .-> ND[(New-owned data)]
    N --> ND
```

The diagram represents phases, not permission for simultaneous uncontrolled writers.

---

<a id="m15-1"></a>
## 15.1 Migration Fundamentals

**Simplest Definition:** Migration fundamentals establish the reason, scope, risks, and acceptance evidence before extraction.

**How to Explain in an Interview:** I map business flows, code and data dependencies, release pain, and operating constraints. Then I define what should improve and what behavior must remain unchanged. The trade-off is discovery effort versus moving hidden coupling into a network. I include data, identities, observability, recovery, and team ownership in the scope. I also identify reasons not to migrate, because a rewrite that preserves the bottleneck and adds distributed failures has not solved the original problem.

**Real-World Analogy or Example:** Survey the building and workflows before relocating a department.

**Implementation Details:**

```json
{
  "baseline": ["release lead time", "failure rate", "cost", "p95 latency"],
  "candidate": "one capability",
  "mustPreserve": ["permissions", "business results", "committed data"],
  "owner": "named service team"
}
```

<a id="m15-1-1"></a>
### Why Migrate?

**Simplest Definition:** Migrate when a separate capability boundary offers measurable value that local improvements cannot provide affordably.

**How to Explain in an Interview:** I look for blocked independent releases, distinct scaling profiles, clear team ownership, or a necessary isolation boundary. The trade-off is that each extracted service adds contracts, infrastructure, and on-call work. I compare alternatives such as modularization, better pipelines, or database optimization. I state the expected benefit and how it will be measured after extraction. Microservices are not an automatic cure for slow queries, tangled business language, or missing tests.

**Real-World Analogy or Example:** A specialized workshop is useful when its equipment and schedule genuinely differ.

**Implementation Details:**

```json
{
  "problem": "report export deployment blocks checkout releases",
  "hypothesis": "separate reporting lifecycle reduces coordination",
  "success": "reporting releases without checkout restart and within cost budget"
}
```

<a id="m15-1-2"></a>
### When Not to Migrate

**Simplest Definition:** Avoid migration when distribution costs exceed a clearly demonstrated benefit.

**How to Explain in an Interview:** I hesitate when one small team changes everything together, domain boundaries are unclear, or the real issue is a fixable database or testing problem. The trade-off is preserving simplicity versus missing a genuine autonomy opportunity. I can improve module boundaries and operations first and collect evidence. An organization without service ownership and incident capability may create more fragile delivery by multiplying deployments. Keeping a monolith is a deliberate valid decision when it meets the requirements.

**Real-World Analogy or Example:** Do not build several offices to solve a disorganized filing cabinet.

**Implementation Details:**

```json
{
  "decision": "retain modular monolith for now",
  "reasons": ["one team", "local invariants", "no measured independent scaling need"],
  "nextActions": ["enforce boundaries", "fix query bottleneck", "improve release checks"]
}
```

<a id="m15-1-3"></a>
### Migration Challenges

**Simplest Definition:** Challenges include hidden dependencies, shared data, compatibility, partial failure, and operating two systems during transition.

**How to Explain in an Interview:** I expect undocumented table readers, scheduled jobs, shared libraries, and assumptions about local transactions. Extraction exposes these dependencies as contracts or remote calls. The trade-off is eventual independence versus a temporarily more complex system. I inventory identities, data flows, reports, and recovery procedures and make acceptance gates explicit. A compiling new service is not enough if the old application still writes its private tables or if rollback cannot reconcile new production writes.

**Real-World Analogy or Example:** Moving a department reveals shared keys, phone lines, and records nobody documented.

**Implementation Details:**

```json
{
  "dependencyInventory": ["table readers/writers", "jobs", "events", "shared libraries"],
  "runtimeRisks": ["latency", "timeouts", "duplicates"],
  "transitionRisks": ["two writers", "stale rollback source", "missing deletes"]
}
```

<a id="m15-1-4"></a>
### Identify Business Capabilities

**Simplest Definition:** Identify complete business functions before deciding which code becomes a service.

**How to Explain in an Interview:** I work with domain experts to map outcomes, rules, language, and ownership. Capabilities such as invoicing or fulfillment often make better candidates than technical layers or individual tables. The trade-off is analysis time versus boundaries that require constant remote coordination. I examine which changes occur together and which invariants must remain local. The organization chart can inform ownership, but it should not be copied blindly if it produces unstable or contradictory data authority.

**Real-World Analogy or Example:** Move the entire lending function, not only the shelf containing loan IDs.

**Implementation Details:**

```json
{
  "capability": "Invoicing",
  "owns": ["invoice numbering", "issue/cancel rules", "invoice records"],
  "consumes": ["approved order facts"],
  "publishes": ["InvoiceIssued", "InvoiceCancelled"]
}
```

<a id="m15-1-5"></a>
### Identify Service Boundaries

**Simplest Definition:** Service boundaries group related decisions and data so independent operation is practical.

**How to Explain in an Interview:** I test a candidate against invariants, call frequency, data ownership, team changes, and failure behavior. A boundary that requires several chatty calls for every local decision may be misplaced. The trade-off is cohesion versus autonomy. I keep tightly coupled state together and expose deliberate commands and queries. A bounded context is a useful guide but does not force one service immediately. I also check whether the candidate can be observed, deployed, and recovered independently.

**Real-World Analogy or Example:** Separate a department only if it can complete a coherent job.

**Implementation Details:**

```json
{
  "InventoryBoundary": ["stock", "reservations", "release rules"],
  "notSplit": "stock count and reservation authority",
  "contract": ["ReserveStock", "ReservationOutcome"]
}
```

---

<a id="m15-2"></a>
## 15.2 Migration Strategies

**Simplest Definition:** Strategies control how old and new implementations coexist and exchange responsibility.

**How to Explain in an Interview:** I prefer incremental approaches with clear routing and data ownership over a big-bang replacement. Strangler routing, an anti-corruption layer, and targeted service extraction can create reversible seams. The trade-off is reduced cutover risk versus temporary duplication and synchronization. I define phase-specific writers and acceptance evidence and avoid dual execution of side-effecting commands during comparison. The strategy includes contracts and data, not merely moving code to a new repository.

**Real-World Analogy or Example:** Replace a shop section by section while tracking which counter owns each transaction.

**Implementation Details:**

```text
Map dependencies -> create seam -> test replacement -> backfill/catch up
-> validate -> transfer write ownership -> shift traffic -> observe -> retire old path
```

<a id="m15-2-1"></a>
### Strangler Fig Pattern

**Simplest Definition:** Strangler migration gradually redirects selected functionality to a replacement behind a stable entry point.

**How to Explain in an Interview:** I route one capability at a time and keep the remaining paths on the monolith. The trade-off is smaller release risk versus managing coexistence and ensuring requests reach the correct data owner. I verify authentication, path transformation, and backward compatibility and define a rollback route. Routing alone cannot solve data synchronization or reverse new writes. I retire the legacy path only after behavior, operations, and recovery evidence show that the new owner is ready.

**Real-World Analogy or Example:** A reception desk directs one department's visitors to its new location.

**Implementation Details:**

```json
{
  "/catalog/*": "new-catalog",
  "/orders/*": "legacy-shop",
  "catalogAuthority": "new service after approved cutover"
}
```

This is a routing decision record; section 6 supplies concrete gateway configuration forms.

<a id="m15-2-2"></a>
### Incremental Migration

**Simplest Definition:** Incremental migration moves small verified slices rather than replacing the entire system at once.

**How to Explain in an Interview:** I choose a slice with clear ownership and measurable acceptance, deploy it, observe it, and learn before the next extraction. The trade-off is lower individual change risk versus a longer coexistence period. I avoid leaving the system permanently halfway through without owners for adapters and synchronization. Each increment should improve the original objective and preserve a workable recovery path. Progress is verified behavior and reduced coupling, not only the number of services created.

**Real-World Analogy or Example:** Renovate one occupied floor at a time with an inspection after each step.

**Implementation Details:**

```json
{
  "increment": "catalog read API",
  "gates": ["result equivalence", "permission tests", "latency target", "telemetry"],
  "nextIncrement": "only after operating evidence"
}
```

<a id="m15-2-3"></a>
### Extract Service Pattern

**Simplest Definition:** Extract a service by moving one capability's behavior, contract, and data authority into an independent host.

**How to Explain in an Interview:** I first isolate the capability inside the monolith so its dependencies are visible. Then I replace local dependencies with explicit contracts and transfer data ownership through a controlled plan. The trade-off is independent release and scaling versus network, security, and recovery work. Copying a controller while retaining shared-table writes is incomplete extraction. I validate timeout, duplicate, and unavailable-dependency behavior and ensure the new team can operate the service without relying on undocumented monolith internals.

**Real-World Analogy or Example:** A department moves with its procedures, records, staff, and support obligations.

**Implementation Details:**

```csharp
public interface ICatalogReader
{
    Task<string?> GetProductNameAsync(string sku, CancellationToken ct);
}
```

A local adapter can later become an HTTP adapter without pretending network failure semantics are unchanged.

<a id="m15-2-4"></a>
### Database Decomposition

**Simplest Definition:** Database decomposition separates data ownership and access previously shared inside one database.

**How to Explain in an Interview:** I map writers, readers, foreign keys, reports, and transaction dependencies before splitting storage. I then move authority and replace private-table access with contracts or projections. The trade-off is independent schema evolution versus distributed consistency and query work. I do not drop constraints until their business protection has a replacement. Backfill, CDC, delete handling, and cutover need verification, and separate physical servers are optional if logical isolation meets the current risk and capacity requirements.

**Real-World Analogy or Example:** Divide an archive without losing the cross-references that protect important records.

**Implementation Details:**

```json
{
  "table": "Invoices",
  "before": "shared unrestricted writes",
  "after": "Billing-owned writes",
  "replaceReadersWith": ["Billing query", "approved reporting projection"]
}
```

<a id="m15-2-5"></a>
### Anti-Corruption Layer

**Simplest Definition:** An anti-corruption layer translates legacy meanings into the new model without importing its assumptions everywhere.

**How to Explain in an Interview:** I isolate status codes, units, identifiers, and error semantics in one adapter. The trade-off is explicit mapping work versus contaminating the new domain with legacy details. Unknown values fail visibly rather than becoming an arbitrary successful state. The adapter can support comparison and phased replacement, but it must not become an unowned permanent integration hub. I test semantic edge cases, not only field renaming, and preserve important source identifiers for reconciliation.

**Real-World Analogy or Example:** A translator preserves meaning between two departments' different forms.

**Implementation Details:** Uses the root mapper:

```csharp
var legacy = new LegacyOrder("legacy-42", "A", 10000);
MigratedOrder mapped = LegacyOrderMapper.Map(legacy);
Console.WriteLine(mapped.State); // Confirmed.
```

An unrecognized state throws instead of silently approving the order.

<a id="m15-2-6"></a>
### Parallel Running

**Simplest Definition:** Parallel running compares old and new behavior during a controlled transition.

**How to Explain in an Interview:** I shadow read-only or explicitly side-effect-free operations and compare normalized outcomes. I do not send a payment or reservation to both systems merely to compare responses. The trade-off is real-traffic confidence versus extra load, privacy, and divergence analysis. Differences need classification because timestamps and generated IDs may legitimately differ. I keep one authority for mutations and use safe replay or isolated test environments for write behavior, with explicit controls on external effects.

**Real-World Analogy or Example:** Two calculators check the same invoice, but only one cashier charges the customer.

**Implementation Details:** Pure comparison of already obtained results:

```csharp
public static bool Equivalent(LegacyOrder oldValue, MigratedOrder newValue) =>
    LegacyOrderMapper.Map(oldValue) == newValue;
```

Log safe mismatch categories and identifiers, not full sensitive payloads.

---

<a id="m15-3"></a>
## 15.3 Data Migration

**Simplest Definition:** Data migration copies and reconciles state while moving authority under a defined cutover contract.

**How to Explain in an Interview:** I choose offline or online movement from acceptable downtime and supported change capture. I preserve types, IDs, ownership, updates, and deletes and validate more than total counts. The trade-off is reduced interruption versus catch-up, checkpoints, and rollback complexity. I define which system accepts writes in every phase and ensure source retention covers the migration window. A completed bulk copy is not a completed migration if later changes, permissions, indexes, or application behavior are missing.

**Real-World Analogy or Example:** Move stock while tracking sales and corrections made during the move.

**Implementation Details:**

```json
{
  "phases": ["snapshot", "backfill", "catch up", "validate", "cut over"],
  "preserve": ["IDs", "types", "versions", "deletes", "ownership"],
  "authoritativeWriter": "explicit per phase"
}
```

<a id="m15-3-1"></a>
### Shared Database Challenges

**Simplest Definition:** Shared databases hide dependencies through direct reads, writes, constraints, jobs, and reports.

**How to Explain in an Interview:** I inspect actual access rather than assuming application project references reveal all coupling. A scheduled report or trigger may depend on a column another team considers private. The trade-off is convenient local integration versus coordinated migrations and difficult extraction. I identify the source of each invariant and replace cross-owner access deliberately. Removing a foreign key or shared transaction without a new consistency mechanism can silently weaken correctness, even if the extracted API compiles and its happy path works.

**Real-World Analogy or Example:** A shared filing room has unofficial users whose access must be discovered before relocation.

**Implementation Details:**

```json
{
  "inventory": ["application queries", "stored procedures", "triggers", "jobs", "reports"],
  "forEachDependency": ["owner", "purpose", "replacement", "cutover test"]
}
```

<a id="m15-3-2"></a>
### Database per Service

**Simplest Definition:** The destination service becomes the authoritative owner of its data and schema.

**How to Explain in an Interview:** I transfer write authority and restrict old access, not merely copy tables into another database. Consumers receive stable contracts or their own projections. The trade-off is independent changes versus distributed queries and local transaction boundaries. I can use logical isolation before separate servers if it satisfies requirements. The migration plan must account for hidden readers and rollback after new writes, and credentials must stop permitting bypass of the new owner's business rules.

**Real-World Analogy or Example:** Move the ledger and its authority, not just a photocopy.

**Implementation Details:**

```json
{
  "afterCutover": {
    "writer": "Billing service",
    "legacyDirectWrites": "revoked",
    "legacyReads": "approved Billing contract"
  }
}
```

<a id="m15-3-3"></a>
### Data Synchronization

**Simplest Definition:** Synchronization keeps the migration target aligned with permitted source changes during coexistence.

**How to Explain in an Interview:** I use supported capture or reliable publication with stable positions and idempotent application. The trade-off is lower cutover downtime versus lag, retention, and reconciliation work. I handle updates and deletes and prevent late older changes from overwriting newer data. Uncoordinated dual writes can diverge when either side fails, so I prefer one authoritative writer and a defined replication path. I measure catch-up and verify final consistency before changing ownership.

**Real-World Analogy or Example:** A moving stockroom needs numbered corrections for everything sold or returned during transfer.

**Implementation Details:**

```csharp
public sealed record MigrationChange(
    string SourcePosition, string EntityId, long Version, string Operation);
```

Persist target effect and checkpoint according to the tool's guarantees; an in-memory bookmark is not restart-safe.

<a id="m15-3-4"></a>
### Change Data Capture

**Simplest Definition:** CDC exposes source changes so a migration can catch up after the initial copy.

**How to Explain in an Interview:** I verify source support, retention, ordering, delete coverage, and resume behavior before selecting a tool. The trade-off is continuous writes during migration versus operating a capture stream and final cutover coordination. Source positions can expire if the migration falls behind. I also distinguish storage changes from domain events and use explicit transformations. A latest-version change feed may not include deletes or every intermediate version, so I do not claim it provides complete migration fidelity without checking mode and requirements.

**Real-World Analogy or Example:** A correction log must include discarded records, not only new arrivals.

**Implementation Details:**

```json
{
  "captureMustCover": ["create", "update", "delete"],
  "checkpoint": "durable opaque source position",
  "monitor": ["lag", "retention headroom", "apply failures"],
  "onExpiredPosition": "explicit resnapshot/recovery plan"
}
```

<a id="m15-3-5"></a>
### Eventual Consistency

**Simplest Definition:** During online migration, a target may temporarily lag behind its authoritative source.

**How to Explain in an Interview:** I define where lag is acceptable and which operations must continue reading the source until cutover. The trade-off is ongoing availability versus temporary divergent views and reconciliation. I expose pending states where necessary and do not route strict decisions to a stale copy accidentally. Final catch-up and write ownership transfer need an explicit barrier or supported tool procedure. Eventual consistency is not permission to ignore permanently failed changes, and a low average lag does not prove every key is current.

**Real-World Analogy or Example:** A copied ledger may trail head office until the final approved handover.

**Implementation Details:**

```json
{
  "beforeCutover": "legacy owns writes",
  "targetReads": "shadow or approved stale use only",
  "cutoverGate": "capture caught up and validation passed",
  "afterCutover": "new owner accepts writes"
}
```

<a id="m15-3-6"></a>
### Data Validation

**Simplest Definition:** Data validation proves the destination preserves required records, types, relationships, and business meaning.

**How to Explain in an Interview:** I compare counts by meaningful ranges, sample or fully compare critical content, and test invariants and query outcomes. Total count equality can hide one missing and one extra record. The trade-off is validation cost versus confidence, so I prioritize high-risk data and use repeatable checks. I account for live writes and timestamps and validate indexes, permissions, and deletion handling. The target is accepted only when the agreed evidence is complete, not merely when the copy tool reports finished.

**Real-World Analogy or Example:** Matching box counts does not prove each box contains the right inventory.

**Implementation Details:** Pure semantic normalization supports deterministic comparison.

```csharp
var oldValue = new LegacyOrder("legacy-42", "A", 10000);
var newValue = new MigratedOrder("legacy-42", "Confirmed", 10000);
if (LegacyOrderMapper.Map(oldValue) != newValue)
    throw new InvalidDataException("Migration content mismatch.");
```

Use authorized controlled data and preserve numeric units and identifiers.

---

<a id="m15-4"></a>
## 15.4 Migration Best Practices

**Simplest Definition:** Good migration practice makes each increment observable, testable, owned, and recoverable.

**How to Explain in an Interview:** I start with a bounded candidate, define contracts and data authority, build tests and telemetry, and move traffic gradually. The trade-off is preparation and coexistence overhead versus lower production risk. I include rollback after new writes, not just a route reversal before launch. Every temporary adapter or synchronization path has an owner and retirement condition. I verify improvements against the original baseline so the migration delivers business value rather than only a new deployment diagram.

**Real-World Analogy or Example:** A staged move includes inspections, responsibilities, and an exit plan for temporary arrangements.

**Implementation Details:**

```json
{
  "incrementRequires": ["owner", "contract", "data plan", "tests", "telemetry", "recovery"],
  "temporaryComponents": "each has removal criteria",
  "measureBenefitAgainstBaseline": true
}
```

<a id="m15-4-1"></a>
### Start with Low-Risk Services

**Simplest Definition:** Choose an early extraction with clear boundaries and manageable failure consequences.

**How to Explain in an Interview:** I prefer a capability that teaches the delivery and operating model without putting the most critical invariant at risk first. A read-oriented catalog or bounded export may be suitable, depending on dependencies. The trade-off is lower initial risk versus ensuring the exercise is representative enough to learn. I do not pick something trivial merely to declare success, and I avoid extracting central shared data before the team has contracts, observability, and recovery skills.

**Real-World Analogy or Example:** Rehearse relocation with a bounded department before moving the main cash office.

**Implementation Details:**

```json
{
  "candidate": "catalog read API",
  "riskReview": ["no payment side effects", "clear data owner", "bounded dependencies"],
  "learningGoals": ["identity", "pipeline", "trace correlation", "rollback"]
}
```

<a id="m15-4-2"></a>
### Define Service Contracts

**Simplest Definition:** Define stable operations, data shapes, permissions, and error semantics before consumers depend on the extracted service.

**How to Explain in an Interview:** I document success, not-found, rejection, timeout, and accepted-but-pending outcomes. I keep legacy storage details behind translation and plan compatible evolution. The trade-off is contract design and tests versus accidental synchronized releases. I include idempotency and expected versions for mutations and bound list results. A generated OpenAPI file helps describe syntax but does not prove ownership, transaction semantics, or failure recovery, so those need explicit tests and documentation.

**Real-World Analogy or Example:** Publish the new department's form and service promises before redirecting customers.

**Implementation Details:**

```csharp
public sealed record CatalogItemView(string Sku, string Name, long Version);
public sealed record CatalogPage(
    IReadOnlyList<CatalogItemView> Items, string? ContinuationToken);
```

Tokens remain opaque and authorization is checked on every page.

<a id="m15-4-3"></a>
### Add Monitoring

**Simplest Definition:** Add telemetry that compares old and new behavior and detects migration-specific failures.

**How to Explain in an Interview:** I establish a baseline and track latency, errors, traffic split, synchronization lag, mismatch rates, and business outcomes. The trade-off is telemetry cost and privacy versus evidence for safe cutover. I propagate trace context across the new boundary and test alert delivery. A new service's process health does not prove result equivalence or complete replication. I also monitor the old path because coexistence load can overload it even while the replacement appears healthy.

**Real-World Analogy or Example:** Count customers and errors at both old and new counters during the move.

**Implementation Details:**

```json
{
  "migrationSignals": ["traffic by route", "semantic mismatches", "capture lag"],
  "serviceSignals": ["p95", "errors", "saturation"],
  "businessGuardrails": ["duplicate payment count", "missing accepted orders"]
}
```

<a id="m15-4-4"></a>
### Automated Testing

**Simplest Definition:** Migration tests verify preserved behavior and the new boundary's failure and compatibility semantics.

**How to Explain in an Interview:** I build characterization tests for important legacy behavior, contract tests for consumers, and integration tests for data and identity. The trade-off is rehearsal time versus production surprises. I include unknown legacy codes, duplicate requests, stale versions, and dependency outages. Shadow reads cannot prove side-effect safety, and mocks cannot validate real broker or database behavior. Tests should fail for the actual migration mistakes we fear rather than merely restating configuration constants or checking that a class exists.

**Real-World Analogy or Example:** Inspect the transferred procedure and its real connections, not only the new office sign.

**Implementation Details:** xUnit test using the root mapper:

```csharp
[Xunit.Fact]
public void Unknown_legacy_state_is_not_silently_approved()
{
    var source = new LegacyOrder("legacy-42", "?", 10000);
    Xunit.Assert.Throws<InvalidDataException>(() => LegacyOrderMapper.Map(source));
}
```

Also verify supported mappings and numeric fidelity in the application's test suite.

<a id="m15-4-5"></a>
### Incremental Deployment

**Simplest Definition:** Incremental deployment releases the replacement to controlled environments or cohorts before broader exposure.

**How to Explain in an Interview:** I deploy a known artifact, verify it without unauthorized side effects, and shift a bounded compatible workload. The trade-off is lower exposure versus temporary routing and configuration complexity. I define observation windows and stop thresholds and keep the old path available under the data-ownership plan. A canary must be representative, and replica count is not necessarily traffic percentage. I verify actual users and data outcomes rather than expanding merely because the deployment task completed.

**Real-World Analogy or Example:** Open a limited service counter and observe real work before redirecting everyone.

**Implementation Details:**

```json
{
  "rollout": ["staging", "approved test cohort", "measured expansion"],
  "haltOn": ["permission mismatch", "data divergence", "latency regression"],
  "writeRouting": "follows explicit owner, not random mirroring"
}
```

<a id="m15-4-6"></a>
### Rollback Planning

**Simplest Definition:** Rollback planning defines how to restore useful service and reconcile data if the extraction regresses.

**How to Explain in an Interview:** I distinguish rollback before write cutover from recovery after the new owner has accepted writes. Reversing routing after that point can expose stale legacy data unless changes are synchronized or reconciled. The trade-off is fast mitigation versus data correctness and recovery work. I retain artifacts and compatibility evidence, define stop conditions, and rehearse the process. Source retirement is a separate approved step, and sometimes controlled roll-forward is safer than pretending every action can be undone.

**Real-World Analogy or Example:** Returning to the old office requires bringing back records created after the move.

**Implementation Details:**

```json
{
  "beforeWriteCutover": "route back after compatibility checks",
  "afterWriteCutover": "contain writes and reconcile target-only changes",
  "retain": ["source backup", "previous artifact", "capture positions", "audit evidence"],
  "sourceDeletion": "separate explicit approval"
}
```

**References:** [Strangler Fig](https://learn.microsoft.com/azure/architecture/patterns/strangler-fig), [anti-corruption layer](https://learn.microsoft.com/azure/architecture/patterns/anti-corruption-layer), [microservice boundaries](https://learn.microsoft.com/azure/architecture/microservices/model/microservice-boundaries), [data sovereignty](https://learn.microsoft.com/dotnet/architecture/microservices/architect-microservice-container-applications/data-sovereignty-per-microservice), [safe deployment](https://learn.microsoft.com/azure/well-architected/operational-excellence/safe-deployments).
