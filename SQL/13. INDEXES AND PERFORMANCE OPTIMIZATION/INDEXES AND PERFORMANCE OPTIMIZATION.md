Notes are prepared by Harshal Dhake

<pre>
<a href="#s13">13. INDEXES AND PERFORMANCE OPTIMIZATION</a>
│   │
│   ├── <a href="#s13-fundamentals">13.1 Index Fundamentals</a>
│   │   ├── <a href="#s13-what">What is an Index?</a>
│   │   ├── <a href="#s13-clustered">Clustered Index</a>
│   │   ├── <a href="#s13-nonclustered">Nonclustered Index</a>
│   │   ├── <a href="#s13-unique">Unique Index</a>
│   │   ├── <a href="#s13-composite">Composite Index</a>
│   │   ├── <a href="#s13-filtered">Filtered Index</a>
│   │   ├── <a href="#s13-covering">Covering Index</a>
│   │   └── <a href="#s13-columnstore">Columnstore Index</a>
│   │
│   ├── <a href="#s13-execution">13.2 Query Execution</a>
│   │   ├── <a href="#s13-processing">SQL Query Processing</a>
│   │   ├── <a href="#s13-optimizer">Query Optimizer</a>
│   │   ├── <a href="#s13-plans">Execution Plans</a>
│   │   ├── <a href="#s13-seek">Index Seek</a>
│   │   ├── <a href="#s13-indexscan">Index Scan</a>
│   │   ├── <a href="#s13-tablescan">Table Scan</a>
│   │   ├── <a href="#s13-lookup">Key Lookup</a>
│   │   └── <a href="#s13-cardinality">Cardinality Estimation</a>
│   │
│   ├── <a href="#s13-optimization">13.3 Query Optimization</a>
│   │   ├── <a href="#s13-star">Avoid SELECT *</a>
│   │   ├── <a href="#s13-sargable">SARGable Queries</a>
│   │   ├── <a href="#s13-where">Optimize WHERE Conditions</a>
│   │   ├── <a href="#s13-joins">Optimize JOINs</a>
│   │   ├── <a href="#s13-subqueries">Optimize Subqueries</a>
│   │   ├── <a href="#s13-selection">Index Selection</a>
│   │   ├── <a href="#s13-statistics">Statistics</a>
│   │   ├── <a href="#s13-sniffing">Parameter Sniffing</a>
│   │   └── <a href="#s13-rewriting">Query Rewriting</a>
│   │
│   └── <a href="#s13-tools">13.4 Performance Tools</a>
│       ├── <a href="#s13-io">SET STATISTICS IO</a>
│       ├── <a href="#s13-time">SET STATISTICS TIME</a>
│       ├── <a href="#s13-store">Query Store</a>
│       ├── <a href="#s13-dmv">Dynamic Management Views</a>
│       ├── <a href="#s13-xe">Extended Events</a>
│       └── <a href="#s13-profiler">SQL Server Profiler (Legacy)</a>
│
</pre>

<a id="s13"></a>
# 13. INDEXES AND PERFORMANCE OPTIMIZATION

**Simplest Definition:** Performance optimization reduces the resources and latency needed to produce correct SQL results under a real workload.

**How to Explain in an Interview:** I start tuning with a measured problem and a representative workload, not a rule that every scan is bad. I inspect the query, actual execution plan, logical reads, elapsed time, and cardinality errors, then test one change at a time. Indexes can reduce reads and sorting but consume storage and increase write work. Query shape, statistics, concurrency, and parameter distribution all matter. I validate correctness and measure regressions across different inputs before treating a faster isolated execution as a successful optimization.

**Real-World Analogy or Example:** A sales report must become faster without making checkout inserts unacceptably expensive.

**Implementation Details:** SQL Server/T-SQL teaching examples only; **not executed**, no configuration changes or cache clearing. Run fixture-dependent examples only in an isolated disposable session/database. These few rows prove shape, not performance or operator selection. Index designs below are alternatives to evaluate separately, not a recommendation to deploy all overlapping indexes.

```sql
CREATE TABLE #Customers
(
    CustomerId int NOT NULL PRIMARY KEY,
    CustomerName nvarchar(80) NOT NULL
);
CREATE TABLE #Orders
(
    OrderId int NOT NULL PRIMARY KEY CLUSTERED,
    CustomerId int NOT NULL,
    OrderDate datetime2(0) NOT NULL,
    Status char(1) NOT NULL CHECK (Status IN ('O', 'C')),
    Total decimal(12,2) NOT NULL,
    ExternalRef varchar(30) NULL
);
INSERT #Customers VALUES (1, N'Ada'), (2, N'Grace'), (3, N'Linus');
INSERT #Orders VALUES
 (101, 1, '20250101', 'O', 20.00, 'WEB-101'),
 (102, 1, '20250115', 'C', 80.00, 'WEB-102'),
 (103, 2, '20250201', 'O', 40.00, NULL);
SELECT CustomerId, SUM(Total) AS Revenue
FROM #Orders GROUP BY CustomerId;
```

In production, add the appropriate foreign key for `CustomerId`; temporary-table fixtures do not enforce it. Each snippet labels additional prerequisites. DMV/catalog examples inspect the current database/server and may require elevated, version-dependent viewing permissions.

---

<a id="s13-fundamentals"></a>
## 13.1 Index Fundamentals

**Simplest Definition:** An index is a maintained access structure that trades storage and write cost for useful retrieval, ordering, or integrity properties.

**How to Explain in an Interview:** I choose index structure and keys from the workload's predicates, joins, ordering, and projections. A rowstore B tree supports targeted ranges and ordered access, while columnstore suits large analytic scans and aggregation. A clustered index contains the table rows at its leaf; a nonclustered index stores a separate structure with row locators. Wider keys and extra included columns consume more pages and maintenance work. I therefore evaluate the entire read and write workload instead of creating an index for each individual query.

**Real-World Analogy or Example:** A customer/date index helps retrieve one customer's recent orders without reading every sale.

**Implementation Details:** Candidate index for the root fixture. Equality on the leading key and a range on the second key are a useful starting pattern, not a universal rule.

```sql
CREATE INDEX IX_Fundamentals_CustomerDate
ON #Orders (CustomerId, OrderDate) INCLUDE (Total);
SELECT OrderId, OrderDate, Total
FROM #Orders
WHERE CustomerId = 1 AND OrderDate >= '20250101'
ORDER BY OrderDate;
```

<a id="s13-what"></a>
### What is an Index?

**Simplest Definition:** A rowstore index organizes key values into pages so the engine can find rows or read ordered ranges efficiently.

**How to Explain in an Interview:** I describe a rowstore index as an ordered search structure, not a magic speed flag. A seek navigates to a key range, while a scan reads across part or all of an index. Whether the optimizer uses either depends on estimated cost, selectivity, coverage, and statistics. Every insert, delete, or indexed value update may also maintain that structure. The benefit is fewer pages or less sorting for specific workloads, and the cost is extra storage, log generation, memory pressure, and write latency.

**Real-World Analogy or Example:** A book's customer-name index shortens lookup but must be updated whenever indexed entries change.

**Implementation Details:** Inspect the fixture's already defined clustered primary-key index without adding a redundant one.

```sql
SELECT i.name, i.type_desc, c.name AS ColumnName, ic.key_ordinal,
       ic.is_included_column
FROM tempdb.sys.indexes AS i
JOIN tempdb.sys.index_columns AS ic
  ON ic.object_id = i.object_id AND ic.index_id = i.index_id
JOIN tempdb.sys.columns AS c
  ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE i.object_id = OBJECT_ID('tempdb..#Orders')
ORDER BY i.index_id, ic.key_ordinal, ic.index_column_id;
```

<a id="s13-clustered"></a>
### Clustered Index

**Simplest Definition:** A clustered rowstore index stores the actual table rows at its leaf level in logical key order.

**How to Explain in an Interview:** A table can have one clustered index because its leaf pages are the table's rowstore data. I prefer a key that is suitably narrow, stable, and usually unique, since the clustered key also participates in nonclustered row locators. Sequential keys can reduce random splits but may create last-page contention at high insert rates. A clustered index does not guarantee result ordering without ORDER BY, and logical key order does not imply contiguous physical disk layout. Primary keys and clustering are separate design decisions.

**Real-World Analogy or Example:** Store a small archive by document number, while recognizing that another filing order might suit a different workload.

**Implementation Details:** An independent local fixture shows clustering distinct from an explicitly nonclustered primary key. Do not add a second clustered index to `#Orders`.

```sql
CREATE TABLE #Archive
(
    DocumentId int NOT NULL PRIMARY KEY NONCLUSTERED,
    ReceivedAt datetime2(0) NOT NULL,
    Body nvarchar(100) NOT NULL
);
CREATE UNIQUE CLUSTERED INDEX CX_Archive
ON #Archive (ReceivedAt, DocumentId);
INSERT #Archive VALUES (1, '20250101', N'Invoice');
SELECT DocumentId, ReceivedAt FROM #Archive ORDER BY ReceivedAt, DocumentId;
DROP TABLE #Archive;
```

<a id="s13-nonclustered"></a>
### Nonclustered Index

**Simplest Definition:** A nonclustered rowstore index is a separate ordered structure containing keys, optional payload columns, and base-row locators.

**How to Explain in an Interview:** A nonclustered index gives the same table another access path without replacing its clustered layout. On a clustered table its locator includes the clustered key; on a heap it uses a row identifier. A narrow index can be cheap to scan, but missing projected columns may require many lookups into the base table. Including those columns can avoid lookups at the cost of more leaf storage and write maintenance. I choose nonclustered indexes for recurring access patterns, not simply because a column appears in WHERE.

**Real-World Analogy or Example:** A separate date catalog points to full orders filed by order ID.

**Implementation Details:** `OrderId` is already available through the clustered locator. Adding a key also affects statistics and modifications; inspect representative plans rather than forcing use.

```sql
CREATE INDEX IX_Nonclustered_Date ON #Orders (OrderDate);
SELECT OrderId, OrderDate
FROM #Orders
WHERE OrderDate >= '20250201' AND OrderDate < '20250301';
```

<a id="s13-unique"></a>
### Unique Index

**Simplest Definition:** A unique index prevents duplicate key values and can also support efficient access.

**How to Explain in an Interview:** Uniqueness is both a business integrity guarantee and information the optimizer can use when estimating joins and choosing operators. An application-side existence check alone is unsafe under concurrency, so the database should enforce the key. SQL Server's ordinary single-column unique index permits only one NULL key, which can surprise developers expecting many missing values. If the requirement is uniqueness only for provided values, a filtered unique index can express it. I distinguish business key constraints from purely performance-oriented access paths.

**Real-World Analogy or Example:** Imported web order references must be unique when supplied, while unreferenced manual orders remain valid.

**Implementation Details:** Existing fixture rows satisfy the rule. A duplicate non-NULL reference raises an error even if concurrent application checks both initially pass.

```sql
CREATE UNIQUE INDEX UX_Orders_ExternalRef
ON #Orders (ExternalRef)
WHERE ExternalRef IS NOT NULL;
INSERT #Orders VALUES (104, 3, '20250202', 'O', 15.00, NULL);
SELECT OrderId, ExternalRef FROM #Orders WHERE ExternalRef IS NULL;
```

<a id="s13-composite"></a>
### Composite Index

**Simplest Definition:** A composite index has multiple ordered key columns, compared lexicographically from left to right.

**How to Explain in an Interview:** Composite key order determines which predicates can efficiently define a contiguous search range and which orderings may be satisfied without sorting. Equality keys commonly come before a range key for a specific query, but selectivity alone is not a universal ordering rule. I consider other queries, joins, sorting, and statistics as well. A predicate only on the second key often cannot use a narrow leading-key seek. Extra keys widen every level, whereas included columns add payload mainly at the leaf.

**Real-World Analogy or Example:** A directory ordered by customer then date quickly locates one customer's time range, not necessarily every customer's February orders.

**Implementation Details:** For one fixed customer, the index also supplies date/order-ID ordering. The explicit `OrderId` tie-breaker supports deterministic pagination.

```sql
CREATE INDEX IX_Composite_CustomerDateId
ON #Orders (CustomerId, OrderDate, OrderId) INCLUDE (Total);
SELECT TOP (20) OrderId, OrderDate, Total
FROM #Orders
WHERE CustomerId = 1 AND OrderDate >= '20250101'
ORDER BY OrderDate, OrderId;
```

<a id="s13-filtered"></a>
### Filtered Index

**Simplest Definition:** A filtered index stores only rows satisfying a defined predicate.

**How to Explain in an Interview:** A filtered index is useful when an important query repeatedly targets a small, well-defined subset such as open orders. It can reduce storage and maintenance compared with indexing all rows, and its filtered statistics can describe that subset more accurately. The optimizer must be able to prove the query's predicate fits the filter. A reusable parameterized plan may not safely assume that a status parameter is always open. I therefore test actual parameterization behavior and avoid blanket hints intended to force an ineligible filtered index.

**Real-World Analogy or Example:** Keep a short active-work queue rather than copying the entire history into every dispatch list.

**Implementation Details:** This literal predicate matches the filter. Supported filter expressions are restricted; filtered indexes are rowstore nonclustered designs.

```sql
CREATE INDEX IX_Filtered_Open
ON #Orders (OrderDate, OrderId) INCLUDE (CustomerId, Total)
WHERE Status = 'O';
SELECT OrderId, CustomerId, Total
FROM #Orders
WHERE Status = 'O' AND OrderDate >= '20250101'
ORDER BY OrderDate, OrderId;
```

<a id="s13-covering"></a>
### Covering Index

**Simplest Definition:** An index covers a query when it contains every column needed to answer that query without base-row lookups.

**How to Explain in an Interview:** Covering is a relationship between an index and a query, not a distinct storage type. Key columns support searching and ordering, while INCLUDE columns provide extra leaf-level payload. A covering nonclustered index can remove many expensive lookups, especially when a query returns a moderate number of rows. However, including every possible output column creates a wide structure that takes more pages and maintenance. I start with an important projection, inspect lookup counts, and compare the read savings against additional write and storage costs.

**Real-World Analogy or Example:** Put the amount on a customer's order summary card so the clerk need not fetch each full invoice.

**Implementation Details:** `Total` is payload, not a seek key; `OrderId` is available as clustered locator. Coverage does not ensure the optimizer selects this index.

```sql
CREATE INDEX IX_Covering_CustomerDate
ON #Orders (CustomerId, OrderDate) INCLUDE (Status, Total);
SELECT OrderId, OrderDate, Status, Total
FROM #Orders
WHERE CustomerId = 2 AND OrderDate >= '20250101';
```

<a id="s13-columnstore"></a>
### Columnstore Index

**Simplest Definition:** Columnstore organizes data by columns in compressed rowgroups, favoring analytic scans and aggregation.

**How to Explain in an Interview:** Columnstore can dramatically reduce analytic I/O because queries read only needed columns and often process compressed batches. Segment elimination can skip rowgroups using metadata, but it depends on data distribution and organization rather than behaving like a rowstore key seek. Small loads, updates, deletes, and poorly filled rowgroups can reduce benefits or increase maintenance. I usually evaluate it for large reporting tables and mixed-workload designs carefully, since version, edition, rowgroup health, and transactional requirements influence the right choice.

**Real-World Analogy or Example:** A warehouse report sums millions of sale amounts without reading every order's descriptive text.

**Implementation Details:** Isolated SQL Server 2016+ teaching shape; edition/build support should be checked. Three rows do not demonstrate compression or batch-mode performance, and small inserts initially use delta storage.

```sql
CREATE TABLE #SalesColumnar
(
    SaleDate date NOT NULL,
    CustomerId int NOT NULL,
    Amount decimal(12,2) NOT NULL
);
CREATE CLUSTERED COLUMNSTORE INDEX CCI_SalesColumnar ON #SalesColumnar;
INSERT #SalesColumnar VALUES
 ('20250101', 1, 20), ('20250102', 1, 30), ('20250102', 2, 40);
SELECT CustomerId, SUM(Amount) AS Revenue
FROM #SalesColumnar GROUP BY CustomerId;
DROP TABLE #SalesColumnar;
```

---

<a id="s13-execution"></a>
## 13.2 Query Execution

**Simplest Definition:** Query execution turns declarative SQL into physical operators that read, join, transform, and return rows.

**How to Explain in an Interview:** SQL states the required result, while the optimizer chooses a physical strategy based on metadata and estimated costs. The execution engine then runs that plan with actual data and resources. A plan that looks reasonable at compile time can perform badly when cardinality estimates are wrong, parameters are skewed, or concurrency changes memory and I/O availability. I compare estimates with actual row counts and examine the earliest important divergence rather than judging performance solely from operator icons or relative estimated cost percentages.

**Real-World Analogy or Example:** A delivery planner estimates a route; the driver's actual traffic and parcel counts reveal whether that route worked.

**Implementation Details:** Client must support STATISTICS XML results. This executes the SELECT and returns actual runtime plan XML; inspect estimated versus actual rows, warnings, and accesses.

```sql
SET STATISTICS XML ON;
SELECT c.CustomerName, SUM(o.Total) AS Revenue
FROM #Customers AS c
JOIN #Orders AS o ON o.CustomerId = c.CustomerId
GROUP BY c.CustomerName;
SET STATISTICS XML OFF;
```

<a id="s13-processing"></a>
### SQL Query Processing

**Simplest Definition:** SQL Server parses, binds, optimizes, and executes a statement, possibly reusing a cached plan.

**How to Explain in an Interview:** I distinguish logical processing order from physical execution. Logically, FROM and filtering establish rows before grouping and projection, which explains why a SELECT alias is usually unavailable in WHERE. Physically, the optimizer may reorder joins, push predicates, or choose different aggregation operators as long as semantics are preserved. Parsing and binding validate syntax and object references; optimization searches alternatives, and execution consumes the plan. Cached plans can avoid repeated compilation, but reuse also makes parameter sensitivity important for some workloads.

**Real-World Analogy or Example:** The sales requirement is fixed even if the engine filters orders before looking up customer names.

**Implementation Details:** `HAVING` filters groups; `WHERE` filters input rows. The alias is valid in ORDER BY, not in this query's WHERE or HAVING.

```sql
SELECT CustomerId, SUM(Total) AS Revenue
FROM #Orders
WHERE OrderDate >= '20250101'
GROUP BY CustomerId
HAVING SUM(Total) >= 30
ORDER BY Revenue DESC, CustomerId;
```

<a id="s13-optimizer"></a>
### Query Optimizer

**Simplest Definition:** The cost-based optimizer chooses a feasible execution plan using estimates, statistics, metadata, and search rules.

**How to Explain in an Interview:** The optimizer does not execute every possible plan and select the fastest. It explores alternatives within time and complexity limits, estimating resource costs from cardinalities and available access paths. Statistics, constraints, compatibility level, and parameter values influence its choices. A poor plan can therefore be rational given inaccurate inputs. I improve the information and query shape first, then consider targeted interventions when evidence supports them. Hints restrict the search space and can age poorly as row counts, distributions, and engine capabilities change.

**Real-World Analogy or Example:** A planner may choose nested loops for a small estimated customer set but prefer a hash join for a large one.

**Implementation Details:** Compare plans for selective and broad predicates without forcing an operator. Tiny fixture plans may be identical; realistic distribution is essential.

```sql
SET STATISTICS XML ON;
SELECT OrderId, Total FROM #Orders WHERE CustomerId = 2;
SELECT OrderId, Total FROM #Orders WHERE Total >= 0;
SET STATISTICS XML OFF;
```

<a id="s13-plans"></a>
### Execution Plans

**Simplest Definition:** An execution plan describes chosen operators, access paths, estimates, and, for actual plans, runtime observations.

**How to Explain in an Interview:** An estimated plan shows the compiled strategy without running the statement, while an actual plan adds runtime information from an execution. Actual does not mean every number shown is measured: cost percentages remain estimates. I inspect row estimates versus actuals, execution counts, residual predicates, memory grants, spills, and warnings alongside reads and time. A visually expensive operator may be appropriate, and a cheap-looking operator repeated many times may dominate. Plan interpretation also needs parameter values and the relevant workload context.

**Real-World Analogy or Example:** A lookup estimated to run once but actually executed thousands of times can explain unexpected latency.

**Implementation Details:** This is a safe SELECT for capturing an actual plan; actual-plan capture on DML really performs the modifications and must not be used casually.

```sql
SET STATISTICS IO ON;
SET STATISTICS XML ON;
SELECT o.OrderId, c.CustomerName, o.Total
FROM #Orders AS o
JOIN #Customers AS c ON c.CustomerId = o.CustomerId
WHERE o.OrderDate >= '20250101';
SET STATISTICS XML OFF;
SET STATISTICS IO OFF;
```

<a id="s13-seek"></a>
### Index Seek

**Simplest Definition:** An index seek navigates to a key value or range rather than starting with a full sequential traversal.

**How to Explain in an Interview:** A seek is useful when its access range is selective, but the operator name alone does not prove efficiency. A broad range seek can read most of an index, and residual predicates can discard many rows after access. Nested loops can also repeat a small seek an enormous number of times. I examine seek predicates, residual predicates, rows read, rows returned, and execution counts. A scan may legitimately be cheaper when most rows are needed or when the table is tiny.

**Real-World Analogy or Example:** Opening a directory at customer one helps only if that customer's matching section is relatively small.

**Implementation Details:** Candidate leading-key index below; avoid forcing a seek just to obtain a preferred icon. Implicit conversions on indexed columns can defeat efficient access.

```sql
CREATE INDEX IX_Seek_Customer ON #Orders (CustomerId) INCLUDE (Total);
SET STATISTICS XML ON;
SELECT OrderId, Total FROM #Orders WHERE CustomerId = 2;
SET STATISTICS XML OFF;
```

<a id="s13-indexscan"></a>
### Index Scan

**Simplest Definition:** An index scan reads across index pages instead of navigating directly to a narrow search range.

**How to Explain in an Interview:** An index scan is not automatically a tuning problem. Reading a narrow covering index can be ideal for an aggregate over most rows, and a tiny table may be cheaper to scan than to seek and perform lookups. The important questions are how many pages were read, whether useful rows were discarded, and whether an alternative would reduce total work. I distinguish a nonclustered scan from a clustered scan, since the latter reads the table's clustered leaf data.

**Real-World Analogy or Example:** Summing every sale may be faster from a compact amounts list than from full invoice records.

**Implementation Details:** A narrow index can support full aggregation. SQL Server still chooses its plan; inspect rather than assume this sample forces a particular operator.

```sql
CREATE INDEX IX_Scan_Total ON #Orders (Total);
SET STATISTICS IO ON;
SELECT SUM(Total) AS AllRevenue FROM #Orders;
SET STATISTICS IO OFF;
```

<a id="s13-tablescan"></a>
### Table Scan

**Simplest Definition:** A Table Scan operator reads heap data pages when the table has no clustered index.

**How to Explain in an Interview:** In SQL Server plan terminology, a Table Scan usually refers to a heap, whereas reading all clustered leaf rows is a Clustered Index Scan. A heap scan can be perfectly appropriate for a small staging table or a query needing most of its data. It becomes concerning when a large table is repeatedly read to retrieve very few rows. I measure I/O and inspect predicates before adding indexes, while also considering heap-specific issues such as forwarded records after expanding updates.

**Real-World Analogy or Example:** Reading an entire tiny staging tray is reasonable; searching a warehouse that way for one package is not.

**Implementation Details:** Independent heap fixture. No index is present; even so, operator selection and runtime should be observed, not inferred from elapsed time on two rows.

```sql
CREATE TABLE #HeapStage (Code int NOT NULL, Payload varchar(40) NOT NULL);
INSERT #HeapStage VALUES (1, 'pending'), (2, 'complete');
SET STATISTICS XML ON;
SELECT Code, Payload FROM #HeapStage WHERE Code = 2;
SET STATISTICS XML OFF;
DROP TABLE #HeapStage;
```

<a id="s13-lookup"></a>
### Key Lookup

**Simplest Definition:** A Key Lookup retrieves missing columns from a clustered index after a nonclustered access finds matching row locators.

**How to Explain in an Interview:** A key lookup is a bookmark access into clustered rows, often driven by nested loops from a nonclustered seek. A few lookups are inexpensive and may be better than maintaining a wide index. Thousands of random lookups can dominate I/O, especially when estimates predicted only a handful of matches. I compare actual lookup executions and pages with a covering design or a broader scan. On heaps the corresponding operator is a RID Lookup, and including columns trades lookup avoidance for additional maintenance.

**Real-World Analogy or Example:** A date catalog identifies invoices, but the clerk must fetch each invoice to discover its total.

**Implementation Details:** Additional isolated fixture avoids accidental coverage by other examples. With only two rows a scan may win; the access pattern illustrates the lookup opportunity, not a guaranteed plan.

```sql
CREATE TABLE #LookupLab
(
    Id int NOT NULL PRIMARY KEY CLUSTERED,
    CustomerId int NOT NULL,
    Notes varchar(100) NOT NULL
);
CREATE INDEX IX_Lookup_Customer ON #LookupLab(CustomerId);
INSERT #LookupLab VALUES (1, 7, 'Fragile'), (2, 8, 'Express');
SET STATISTICS XML ON;
SELECT Id, Notes FROM #LookupLab WHERE CustomerId = 7;
SET STATISTICS XML OFF;
DROP TABLE #LookupLab;
```

<a id="s13-cardinality"></a>
### Cardinality Estimation

**Simplest Definition:** Cardinality estimation predicts how many rows flow through each part of a plan.

**How to Explain in an Interview:** Cardinality estimates drive join algorithms, access paths, parallelism, and memory grants. Statistics describe distributions approximately, so correlated columns, skew, stale samples, and unknown parameter values can make estimates inaccurate. I locate the earliest meaningful estimate error because later mismatches may merely propagate it. A bad estimate can cause spills or excessive lookups, while an overestimate can reserve unnecessary memory. SQL Server's estimator and adaptive features vary by version and compatibility level, so I test targeted fixes under the actual deployment settings.

**Real-World Analogy or Example:** Estimating one open order for a customer who has a million leads to the wrong staffing and route.

**Implementation Details:** Correlation between customer and status is worth checking before assuming independent predicates. A handful of fixture rows cannot validate a cardinality model.

```sql
SET STATISTICS XML ON;
SELECT OrderId, Total
FROM #Orders
WHERE CustomerId = 1 AND Status = 'O';
SET STATISTICS XML OFF;
SELECT CustomerId, Status, COUNT_BIG(*) AS ObservedRows
FROM #Orders GROUP BY CustomerId, Status;
```

---

<a id="s13-optimization"></a>
## 13.3 Query Optimization

**Simplest Definition:** Query optimization improves SQL access and processing while preserving the intended result and operational behavior.

**How to Explain in an Interview:** I tune from a baseline that includes correctness, representative parameters, logical reads, elapsed time, and concurrency. Typical improvements include narrower projections, searchable predicates, suitable join keys, and an index that matches important access patterns. Rewriting syntax alone may change nothing because the optimizer can transform equivalent forms. I also verify duplicates, NULL semantics, and ordering so a faster query is not silently answering a different question. Finally, I test read improvements against write overhead and different parameter distributions before recommending rollout.

**Real-World Analogy or Example:** A customer summary should avoid reading unused invoice fields while returning exactly the same customers and amounts.

**Implementation Details:** This bounded date range preserves time-of-day correctness. Measure against a representative data set and approved baseline, without clearing shared caches.

```sql
DECLARE @From datetime2(0) = '20250101', @To datetime2(0) = '20250201';
SET STATISTICS IO ON;
SET STATISTICS TIME ON;
SELECT CustomerId, SUM(Total) AS Revenue
FROM #Orders
WHERE OrderDate >= @From AND OrderDate < @To
GROUP BY CustomerId;
SET STATISTICS TIME OFF;
SET STATISTICS IO OFF;
```

<a id="s13-star"></a>
### Avoid SELECT *

**Simplest Definition:** Select only the columns required by the consumer instead of requesting the entire row.

**How to Explain in an Interview:** Explicit projection reduces unnecessary data transfer, client allocation, and sometimes memory grants or lookup work. It also makes an API or report less vulnerable to schema changes that add unexpected columns. A narrow projection may be covered by an existing index, while SELECT star can require base-table access. I do not claim star is always slower: EXISTS ignores the projected payload, and tiny ad hoc inspection is different from a stable production contract. The goal is intentional data access rather than a blanket syntax ban.

**Real-World Analogy or Example:** A shipping list needs order IDs and customer IDs, not every accounting or descriptive field.

**Implementation Details:** Keep consumer column names and types explicit. Covering depends on the chosen index, not just on avoiding `*`.

```sql
SELECT OrderId, CustomerId, OrderDate
FROM #Orders
WHERE Status = 'O';
SELECT CustomerId
FROM #Customers AS c
WHERE EXISTS (SELECT 1 FROM #Orders AS o WHERE o.CustomerId = c.CustomerId);
```

<a id="s13-sargable"></a>
### SARGable Queries

**Simplest Definition:** A SARGable predicate can be used as an efficient search argument against a suitable index.

**How to Explain in an Interview:** I try to compare the indexed column directly with correctly typed values or ranges, instead of transforming every stored value before comparison. For a date filter, a half-open range often preserves semantics and supports an index better than applying YEAR to the column. Functions, leading wildcards, arithmetic, and implicit conversions can make access less searchable, although the optimizer recognizes some special cases. SARGability only creates an opportunity: selectivity, coverage, statistics, and table size still determine whether the chosen plan seeks or scans.

**Real-World Analogy or Example:** Find January invoices by the date directory's boundaries rather than calculate the month of every invoice.

**Implementation Details:** `datetime2(0)` matches the fixture. The exclusive upper bound works for every time on the final day and avoids precision-dependent end-of-day literals.

```sql
DECLARE @Start datetime2(0) = '20250101', @End datetime2(0) = '20250201';
SELECT OrderId, Total
FROM #Orders
WHERE OrderDate >= @Start AND OrderDate < @End;
-- Contrast: WHERE YEAR(OrderDate) = 2025 AND MONTH(OrderDate) = 1
```

<a id="s13-where"></a>
### Optimize WHERE Conditions

**Simplest Definition:** Efficient filters express the intended row set with clear, typed, searchable predicates and correct NULL semantics.

**How to Explain in an Interview:** I simplify filters around the actual business rule, align parameter types with columns, and inspect whether predicates become seeks or residual tests. Reordering AND clauses does not force SQL Server to evaluate them in that order, so I never use that as a safety barrier around conversions or division. Optional parameter patterns can also produce compromise plans that suit neither selective nor broad requests. I choose a tested branching or parameterization strategy where necessary, while preserving three-valued logic for NULLs and avoiding injection.

**Real-World Analogy or Example:** A filter for orders with no external reference must use IS NULL, not equality to NULL.

**Implementation Details:** `TRY_CONVERT` safely handles malformed user input before use. Bound and parameterize inputs in the application; do not concatenate them into SQL.

```sql
DECLARE @CustomerText nvarchar(20) = N'1';
DECLARE @CustomerId int = TRY_CONVERT(int, @CustomerText);
IF @CustomerId IS NULL THROW 50100, 'Invalid customer ID.', 1;
SELECT OrderId, Total
FROM #Orders
WHERE CustomerId = @CustomerId
  AND Status = 'O'
  AND ExternalRef IS NOT NULL;
```

<a id="s13-joins"></a>
### Optimize JOINs

**Simplest Definition:** Optimize joins by preserving the right relationship semantics and providing useful types, keys, statistics, and access paths.

**How to Explain in an Interview:** I first check that the join expresses the intended relationship and does not accidentally multiply rows. Matching key types, trustworthy uniqueness, and useful indexes help the optimizer estimate and execute it. INNER and OUTER joins are not interchangeable, and moving a right-side filter from ON to WHERE can remove unmatched outer rows. I inspect row counts and join inputs before forcing a join algorithm. A hash join is not inherently bad, and nested loops are not inherently good; input sizes and available ordering matter.

**Real-World Analogy or Example:** A customer list should include customers with no open orders, rather than silently dropping them.

**Implementation Details:** Keeping the status filter in ON preserves customers without matching open orders. `COUNT(o.OrderId)` returns zero for unmatched rows, unlike `COUNT(*)`.

```sql
SELECT c.CustomerId, c.CustomerName, COUNT(o.OrderId) AS OpenOrderCount
FROM #Customers AS c
LEFT JOIN #Orders AS o
  ON o.CustomerId = c.CustomerId AND o.Status = 'O'
GROUP BY c.CustomerId, c.CustomerName;
```

<a id="s13-subqueries"></a>
### Optimize Subqueries

**Simplest Definition:** Optimize subqueries by choosing the intended existence, membership, or scalar semantics and verifying the resulting plan.

**How to Explain in an Interview:** A correlated subquery is not automatically executed inefficiently once per outer row; the optimizer can transform many forms into joins or semi joins. EXISTS is a clear expression when only existence matters and avoids accidental duplicate outer rows from an ordinary join. For anti-membership, NOT IN can behave unexpectedly if the subquery returns NULL, so NOT EXISTS often states the rule more safely. I compare actual plans and preserve scalar-subquery and duplicate semantics rather than mechanically replacing every subquery with a join.

**Real-World Analogy or Example:** Find customers who have never placed an order without multiplying customers who have many orders.

**Implementation Details:** Correlate explicitly and qualify columns to avoid accidental outer-column binding. The fixture's non-NULL customer keys make the intended anti-join straightforward.

```sql
SELECT c.CustomerId, c.CustomerName
FROM #Customers AS c
WHERE NOT EXISTS
(
    SELECT 1 FROM #Orders AS o
    WHERE o.CustomerId = c.CustomerId
);
```

<a id="s13-selection"></a>
### Index Selection

**Simplest Definition:** Index selection balances workload-wide read benefits against storage, memory, logging, and modification costs.

**How to Explain in an Interview:** I map important queries to equality predicates, ranges, joins, ordering, and projected columns, then examine whether existing indexes can serve them. Missing-index suggestions are clues, not deployment scripts: they may overlap, omit ordering considerations, or ignore write cost. I test a small candidate set with representative parameters and concurrent reads and writes. Unused-index counters also need context because restarts reset them and infrequent critical jobs may not have run. The objective is a maintainable workload design rather than maximizing the number of seeks.

**Real-World Analogy or Example:** A sales dashboard index is useful only if its read savings justify maintaining it for every new checkout.

**Implementation Details:** Read the fixture's current index inventory before proposing more. Consolidating overlapping candidates requires semantic and performance checks, not just comparing names.

```sql
SELECT i.name, i.type_desc, i.is_unique, i.has_filter, i.filter_definition
FROM tempdb.sys.indexes AS i
WHERE i.object_id = OBJECT_ID('tempdb..#Orders')
  AND i.index_id > 0
ORDER BY i.index_id;
```

<a id="s13-statistics"></a>
### Statistics

**Simplest Definition:** Statistics summarize column distributions so the optimizer can estimate predicate and join cardinalities.

**How to Explain in an Interview:** Statistics are compact approximations, not a complete copy of the data. A SQL Server histogram describes the first statistics key, while additional density information can help with key combinations. Sampling, skew, correlation, and changing data can make estimates diverge from reality even when statistics are fairly recent. I inspect the relevant statistics and modification context before proposing maintenance. Updating every statistic with fullscan by default can waste resources, trigger recompiles, and still fail to solve a problem caused by query shape or parameter sensitivity.

**Real-World Analogy or Example:** A customer distribution summary helps estimate how many orders a filter will return, but may hide one unusually large customer.

**Implementation Details:** Explicit teaching statistic on the local fixture only. No DBCC or real-database maintenance is issued. Temporary-table statistics require the current TempDB object identity.

```sql
CREATE STATISTICS ST_Orders_CustomerStatus
ON #Orders (CustomerId, Status);
SELECT s.name, s.auto_created, s.user_created, s.no_recompute
FROM tempdb.sys.stats AS s
WHERE s.object_id = OBJECT_ID('tempdb..#Orders');
```

<a id="s13-sniffing"></a>
### Parameter Sniffing

**Simplest Definition:** Parameter sniffing uses parameter values available at compilation to estimate and optimize a reusable plan.

**How to Explain in an Interview:** Parameter sniffing is normally beneficial because known values improve estimates. Trouble appears when one reused plan performs poorly for a different part of a skewed distribution. I compare compiled and runtime values, plan history, statistics, and representative inputs before blaming sniffing. Possible responses include better indexing, query separation, targeted recompilation, or version-supported parameter-sensitive plan optimization. SQL Server 2022 at suitable compatibility can help eligible queries, but not every case. Blanket local variables, forced hints, or recompilation everywhere can replace one problem with unnecessary CPU or mediocre estimates.

**Real-World Analogy or Example:** A plan compiled for a customer with one order may perform badly for a customer with millions.

**Implementation Details:** Parameterized execution against the fixture, using stable text. Tiny uniform data cannot demonstrate a sniffing regression. Do not clear shared plan caches to test.

```sql
DECLARE @Sql nvarchar(max) =
    N'SELECT OrderId, OrderDate, Total
      FROM #Orders WHERE CustomerId = @CustomerId;';
EXEC sys.sp_executesql @Sql, N'@CustomerId int', @CustomerId = 1;
EXEC sys.sp_executesql @Sql, N'@CustomerId int', @CustomerId = 2;
```

<a id="s13-rewriting"></a>
### Query Rewriting

**Simplest Definition:** Query rewriting changes SQL formulation to expose better access or processing while keeping the required semantics.

**How to Explain in an Interview:** I rewrite queries to remove unnecessary work or make useful operations clearer, then check whether the optimizer actually chooses a better plan. For example, aggregating order detail before a later join can reduce rows, but it must preserve the intended grouping and unmatched rows. UNION ALL preserves duplicates while UNION removes them, so they are not interchangeable performance switches. I verify NULL handling, duplicate counts, data types, and deterministic ordering with representative cases, then measure the resulting plan rather than assuming shorter SQL is faster.

**Real-World Analogy or Example:** Summarize orders once per customer before attaching customer names, instead of carrying names through every detail row.

**Implementation Details:** A CTE is not a promised materialization. The left join plus COALESCE explicitly returns zero for customers without orders; that is a chosen business rule.

```sql
;WITH Revenue AS
(
    SELECT CustomerId, SUM(Total) AS TotalRevenue
    FROM #Orders GROUP BY CustomerId
)
SELECT c.CustomerId, c.CustomerName, COALESCE(r.TotalRevenue, 0) AS Revenue
FROM #Customers AS c
LEFT JOIN Revenue AS r ON r.CustomerId = c.CustomerId;
```

---

<a id="s13-tools"></a>
## 13.4 Performance Tools

**Simplest Definition:** Performance tools collect plan, resource, wait, and history evidence needed to diagnose bottlenecks.

**How to Explain in an Interview:** I choose tools based on the question and overhead budget. STATISTICS IO and TIME help compare local query experiments, actual plans explain execution details, Query Store provides persistent query and plan history, and DMVs expose current or cached state. Extended Events supports targeted event capture, while SQL Server Profiler is legacy and not my default production choice. I scope collection carefully, respect permissions and sensitive query text, and correlate multiple signals because a single elapsed-time sample or expensive-query list rarely proves the root cause.

**Real-World Analogy or Example:** Use a stopwatch for a query trial and historical telemetry to decide whether the issue is recurrent or isolated.

**Implementation Details:** Inspect current database identity, version context, and Query Store state before interpreting evidence. No capture session or database option is changed.

```sql
SELECT DB_NAME() AS DatabaseName,
       SERVERPROPERTY('ProductVersion') AS ProductVersion;
SELECT compatibility_level FROM sys.databases WHERE database_id = DB_ID();
SELECT actual_state_desc, desired_state_desc, readonly_reason
FROM sys.database_query_store_options;
```

<a id="s13-io"></a>
### SET STATISTICS IO

**Simplest Definition:** `SET STATISTICS IO` reports page-read activity for statements in the current session.

**How to Explain in an Interview:** I use logical reads to compare how much page access a query performs, because elapsed time alone varies with caching and concurrent load. Logical reads count accesses to cached pages, while physical and read-ahead reads describe other aspects of fetching pages. Counts can include worktables and repeated operator access, so they are not simply the number of unique data pages. Lower reads are useful evidence, not the sole objective: CPU-heavy expressions, blocking, and network transfer may still dominate total latency.

**Real-World Analogy or Example:** Count how often a clerk opens ledger pages, not only how long the queue happens to take today.

**Implementation Details:** Output appears in client messages. Compare identical results and similar workload conditions; never flush shared buffers just to manufacture cold-cache numbers.

```sql
SET STATISTICS IO ON;
SELECT OrderId, Total FROM #Orders WHERE CustomerId = 1;
SELECT CustomerId, SUM(Total) AS Revenue
FROM #Orders GROUP BY CustomerId;
SET STATISTICS IO OFF;
```

<a id="s13-time"></a>
### SET STATISTICS TIME

**Simplest Definition:** `SET STATISTICS TIME` reports compilation and execution CPU and elapsed-time measurements for the session.

**How to Explain in an Interview:** CPU time measures processor work, while elapsed time includes waiting and scheduling effects. Parallel workers can accumulate more CPU milliseconds than wall-clock milliseconds, so that comparison is not itself an error. Repeated samples help distinguish compilation overhead, warm-cache behavior, and random variation. I pair TIME with reads, plans, and waits because a slow elapsed result could mean blocking rather than expensive computation. Client rendering and network effects also need separate attention when reproducing an end-user response-time complaint.

**Real-World Analogy or Example:** Several clerks may spend a combined minute of effort completing a task in twenty seconds.

**Implementation Details:** Measure a bounded query repeatedly in a controlled environment and preserve inputs. The tiny fixture is not a benchmark.

```sql
SET STATISTICS TIME ON;
SELECT CustomerId, COUNT_BIG(*) AS Orders, SUM(Total) AS Revenue
FROM #Orders
GROUP BY CustomerId
ORDER BY CustomerId;
SET STATISTICS TIME OFF;
```

<a id="s13-store"></a>
### Query Store

**Simplest Definition:** Query Store retains query texts, plans, and aggregated runtime history inside a database when enabled and capturing.

**How to Explain in an Interview:** Query Store helps distinguish a sustained regression from a transient slow execution by connecting query identity, plan changes, and runtime intervals. Its statistics are aggregated, so averages do not describe every execution or prove why a particular request waited. Capture policy, retention, storage limits, and read-only state affect what history is available. I inspect those settings before drawing conclusions. Plan forcing can be a targeted mitigation after verification, but it is not a substitute for diagnosing changing data, estimates, or workload requirements.

**Real-World Analogy or Example:** Compare a report's behavior before and after a plan change instead of relying on the current cached plan alone.

**Implementation Details:** SQL Server 2016+; read-only query assumes Query Store already enabled with data. No enabling or forcing commands. Runtime durations are microseconds; aggregate by execution count, not average of averages.

```sql
SELECT TOP (10) p.query_id, rs.plan_id,
       SUM(rs.count_executions) AS Executions,
       SUM(CONVERT(float, rs.count_executions) * rs.avg_duration)
         / NULLIF(SUM(rs.count_executions), 0) / 1000.0 AS AvgDurationMs
FROM sys.query_store_runtime_stats AS rs
JOIN sys.query_store_plan AS p ON p.plan_id = rs.plan_id
JOIN sys.query_store_runtime_stats_interval AS i
  ON i.runtime_stats_interval_id = rs.runtime_stats_interval_id
WHERE i.start_time >= DATEADD(hour, -24, SYSDATETIMEOFFSET())
  AND rs.execution_type = 0
GROUP BY p.query_id, rs.plan_id
ORDER BY AvgDurationMs DESC;
```

<a id="s13-dmv"></a>
### Dynamic Management Views

**Simplest Definition:** DMVs expose current engine state or accumulated operational statistics through queryable views and functions.

**How to Explain in an Interview:** I use DMVs to inspect active requests, waits, cached query statistics, and resource state, but I always ask what lifetime the values represent. Some counters reset on restart or cache eviction, and live requests may disappear between samples. A top CPU list from cache is therefore not a durable workload history. Permissions differ across SQL Server versions and environments, so limited visibility is not proof of no activity. I scope collection and avoid exposing other sessions' sensitive statement text unnecessarily.

**Real-World Analogy or Example:** A live waiting-room board shows who is waiting now, not every patient seen this month.

**Implementation Details:** Read-only, filtered to requests in the current database and excluding the diagnostic request. Viewing others typically needs VIEW SERVER STATE or newer performance-state equivalents.

```sql
SELECT session_id, status, command, blocking_session_id,
       wait_type, wait_time, cpu_time, total_elapsed_time,
       logical_reads, reads, writes
FROM sys.dm_exec_requests
WHERE database_id = DB_ID() AND session_id <> @@SPID
ORDER BY total_elapsed_time DESC;
```

<a id="s13-xe"></a>
### Extended Events

**Simplest Definition:** Extended Events is SQL Server's event framework for selectively observing engine activity and diagnostics.

**How to Explain in an Interview:** Extended Events is my normal event-capture choice instead of a new Profiler trace. I start with a specific question, select a small event and action set, add restrictive predicates, and choose a suitable target and retention policy. Capturing every event or full query text still creates overhead and privacy risk. Existing system_health data can help with deadlocks without immediately creating a new session. Target formats, permissions, and event availability vary, so I verify coverage and possible event loss before interpreting absence as evidence.

**Real-World Analogy or Example:** Place a focused sensor at a suspected bottleneck rather than recording every conversation in the building.

**Implementation Details:** Discover the existing `system_health` targets without modifying server capture. Target XML and event files may contain sensitive text; do not indiscriminately export them.

```sql
SELECT s.name, t.target_name, t.execution_count, t.execution_duration_ms
FROM sys.dm_xe_sessions AS s
JOIN sys.dm_xe_session_targets AS t
  ON t.event_session_address = s.address
WHERE s.name = N'system_health';
```

Use the available deadlock report events and target-specific readers in an authorized investigation; this example does not create an unbounded trace.

<a id="s13-profiler"></a>
### SQL Server Profiler (Legacy)

**Simplest Definition:** SQL Server Profiler is a legacy graphical client for SQL Trace, superseded for most new tracing work by Extended Events.

**How to Explain in an Interview:** Profiler remains relevant when interpreting an inherited trace or supporting a legacy workflow, but I do not recommend it as the default production performance tool. Broad interactive traces can add substantial overhead and collect sensitive statement text. For new investigations I prefer carefully scoped Extended Events, supported plan capture, or Query Store history depending on the question. If a legacy trace must be used, I limit events, columns, duration, and scope, and plan migration rather than copying an old catch-everything template.

**Real-World Analogy or Example:** Read an old flight recorder format when necessary, but instrument new flights with the supported targeted system.

**Implementation Details:** Read-only legacy catalog discovery, not a trace start. SQL Trace/Profiler availability varies by platform; no configuration or trace state is changed.

```sql
SELECT trace_event_id, name
FROM sys.trace_events
WHERE name IN (N'RPC:Completed', N'SQL:BatchCompleted',
               N'Deadlock graph')
ORDER BY trace_event_id;
```

Equivalent Extended Events and their payloads should be chosen and validated for the engine version rather than assuming event names and columns map one-to-one.
