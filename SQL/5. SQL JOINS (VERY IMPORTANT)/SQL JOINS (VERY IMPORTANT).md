Notes are prepared by Harshal Dhake

<pre>
<a href="#s5">5. SQL JOINS (VERY IMPORTANT)</a>
│   │
│   ├── <a href="#s5-1">5.1 Join Fundamentals</a>
│   │   ├── <a href="#s5-1-1">What is a JOIN?</a>
│   │   ├── <a href="#s5-1-2">Primary Key</a>
│   │   ├── <a href="#s5-1-3">Foreign Key</a>
│   │   └── <a href="#s5-1-4">Table Relationships</a>
│   │
│   ├── <a href="#s5-2">5.2 Types of Joins</a>
│   │   ├── <a href="#s5-2-1">INNER JOIN</a>
│   │   ├── <a href="#s5-2-2">LEFT JOIN</a>
│   │   ├── <a href="#s5-2-3">RIGHT JOIN</a>
│   │   ├── <a href="#s5-2-4">FULL OUTER JOIN</a>
│   │   ├── <a href="#s5-2-5">CROSS JOIN</a>
│   │   └── <a href="#s5-2-6">SELF JOIN</a>
│   │
│   ├── <a href="#s5-3">5.3 Advanced Joins</a>
│   │   ├── <a href="#s5-3-1">Multiple Table Joins</a>
│   │   ├── <a href="#s5-3-2">Non-Equi Joins</a>
│   │   ├── <a href="#s5-3-3">Joining on Multiple Conditions</a>
│   │   ├── <a href="#s5-3-4">CROSS APPLY</a>
│   │   └── <a href="#s5-3-5">OUTER APPLY</a>
│   │
│   └── <a href="#s5-4">5.4 Join Optimization</a>
│       ├── <a href="#s5-4-1">Join Performance</a>
│       ├── <a href="#s5-4-2">Join Order</a>
│       ├── <a href="#s5-4-3">Nested Loop Join</a>
│       ├── <a href="#s5-4-4">Hash Join</a>
│       └── <a href="#s5-4-5">Merge Join</a>
│
</pre>

<a id="s5"></a>
# 5. SQL JOINS (VERY IMPORTANT)

**Simplest Definition:** Joins combine rows from related inputs according to a matching rule and a row-preservation policy.

**How to Explain in an Interview:** I start a join by defining the grain of the result, such as one row per order rather than one row per customer. Then I identify the relationship and decide whether unmatched rows must survive. A join returns matching pairs, so several matches legitimately multiply rows; DISTINCT is not a general repair. SQL Server chooses physical operators independently of the logical join syntax. I verify keys, NULL handling, and predicate placement before tuning indexes or considering execution-plan details.

**Real-World Analogy or Example:** A sales report attaches a customer's name to each order without pretending that one customer has only one order.

**Implementation Details:** SQL Server/T-SQL baseline throughout. Run this demo-only temporary fixture once, in a fresh session, then run subsequent examples in that same session. No permanent tables are changed. Temporary tables disappear when the session ends.

```sql
CREATE TABLE #Customer (
    CustomerId int NOT NULL PRIMARY KEY,
    CustomerName nvarchar(40) NOT NULL
);
CREATE TABLE #Orders (
    OrderId int NOT NULL PRIMARY KEY,
    CustomerId int NULL,
    Amount decimal(12,2) NULL,
    OrderedAt date NOT NULL,
    Status varchar(10) NOT NULL
);
CREATE TABLE #Line (
    OrderId int NOT NULL,
    LineNo int NOT NULL,
    Quantity int NOT NULL,
    PRIMARY KEY (OrderId, LineNo)
);
CREATE TABLE #Employee (
    EmployeeId int NOT NULL PRIMARY KEY,
    EmployeeName nvarchar(40) NOT NULL,
    ManagerId int NULL
);
INSERT #Customer VALUES (1,N'Ada'),(2,N'Ben'),(3,N'Cy');
INSERT #Orders VALUES
 (10,1,100,'20260101','Paid'),(11,1,NULL,'20260102','Open'),
 (12,2,50,'20260103','Paid'),(13,NULL,20,'20260104','Open');
INSERT #Line VALUES (10,1,2),(10,2,1),(12,1,3);
INSERT #Employee VALUES (1,N'Lead',NULL),(2,N'Dev',1),(3,N'QA',1);
SELECT o.OrderId,c.CustomerName
FROM #Orders AS o
LEFT JOIN #Customer AS c ON c.CustomerId=o.CustomerId;
```

Temporary tables do not enforce foreign keys in SQL Server; this fixture intentionally demonstrates relationships through values. Later permanent-schema examples describe enforced constraints separately.

```mermaid
erDiagram
    CUSTOMER ||--o{ ORDERS : places
    ORDERS ||--o{ LINE : contains
    EMPLOYEE o|--o{ EMPLOYEE : manages
```

---

<a id="s5-1"></a>
## 5.1 Join Fundamentals

**Simplest Definition:** Join fundamentals are row grain, matching predicates, key relationships, and the treatment of unmatched rows.

**How to Explain in an Interview:** Before writing SQL, I ask what uniquely identifies each input row and what the output represents. A primary key identifies a parent, while a foreign key can associate many child rows with it. Joining those tables produces one result row for each matching pair, not one row for each distinct parent. NULL equality does not evaluate to true. These rules explain most apparent duplicates and missing rows, and they matter more than memorizing the spelling of individual join operators.

**Real-World Analogy or Example:** Ada has two orders, so her name appears twice in an order-detail report.

**Implementation Details:**

```sql
SELECT c.CustomerId, COUNT(o.OrderId) AS OrderCount,
       COUNT(o.Amount) AS KnownAmounts, SUM(o.Amount) AS Total
FROM #Customer AS c
LEFT JOIN #Orders AS o ON o.CustomerId=c.CustomerId
GROUP BY c.CustomerId;
```

Cy has `OrderCount=0`, `KnownAmounts=0`, and `Total=NULL`. `COUNT(*)` would count the null-extended row as one. `SUM` ignores NULL inputs; an all-NULL group yields NULL.

<a id="s5-1-1"></a>
### What is a JOIN?

**Simplest Definition:** A JOIN constructs a result from pairs of input rows whose join condition is true, optionally preserving unmatched rows.

**How to Explain in an Interview:** A join is a relational operation, not a lookup that automatically returns one value. For each row on one side, there may be zero, one, or many qualifying rows on the other side. Inner joins keep qualifying pairs; outer joins also preserve specified unmatched inputs with NULL placeholders. The ON clause determines matches, while WHERE filters the resulting rows. I use explicit aliases and predicates so the intended relationship is visible and accidental Cartesian products are easy to spot.

**Real-World Analogy or Example:** Pair each paid invoice with its customer record; a customer with several invoices generates several pairs.

**Implementation Details:**

```sql
SELECT c.CustomerName,o.OrderId,o.Amount
FROM #Customer AS c
JOIN #Orders AS o ON o.CustomerId=c.CustomerId
WHERE o.Status='Paid';
```

Returns Ada/10 and Ben/12. Missing join conditions can create up to `left rows × right rows`; SQL results retain duplicate projected values unless explicitly removed.

<a id="s5-1-2"></a>
### Primary Key

**Simplest Definition:** A primary key is the chosen non-NULL unique identifier of a table row.

**How to Explain in an Interview:** A primary key guarantees that a key value identifies at most one row, which makes joins to that key predictable. It does not imply that the referencing side is unique, so joining customers to orders still expands one customer into several order rows. A primary key may contain several columns and SQL Server enforces it using a unique index. Clustered storage is a separate choice. I select stable, narrow keys and ensure every component appears in joins when the key is composite.

**Real-World Analogy or Example:** An order number identifies one order; a line needs both its order number and its line number.

**Implementation Details:**

```sql
SELECT o.OrderId,l.LineNo,l.Quantity
FROM #Orders AS o
JOIN #Line AS l ON l.OrderId=o.OrderId
WHERE o.OrderId=10;
```

The fixture's composite primary key prevents duplicate `(OrderId,LineNo)` pairs, but permits multiple line numbers for one order. Joining to `#Orders.OrderId` cannot multiply a line through duplicate parent keys.

<a id="s5-1-3"></a>
### Foreign Key

**Simplest Definition:** A foreign key requires each non-NULL child reference to match an eligible unique key in the parent table.

**How to Explain in an Interview:** A foreign key protects a relationship when data changes; the join merely reads a relationship. SQL Server allows nullable references unless NOT NULL is declared, and a foreign key does not make the child reference unique. Consequently, it usually models many children per parent. It also does not automatically create an index on the child columns. I consider that index for joins and parent modification checks, and I choose delete behavior deliberately rather than enabling cascading actions by habit.

**Real-World Analogy or Example:** An optional customer reference on an order can be unknown, but an enforced non-NULL customer ID cannot point to a nonexistent customer.

**Implementation Details:**

```sql
SELECT o.OrderId,o.CustomerId
FROM #Orders AS o
WHERE o.CustomerId IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM #Customer AS c
      WHERE c.CustomerId=o.CustomerId
  );
```

This diagnostic returns no rows in the fixture. It detects orphans but does not prevent concurrent writes; use a real `FOREIGN KEY` constraint for enforcement on permanent tables.

<a id="s5-1-4"></a>
### Table Relationships

**Simplest Definition:** Relationships describe whether one row can be associated with one, many, or no rows in another table.

**How to Explain in an Interview:** I distinguish relationship cardinality from the number of rows currently in a table. A foreign key normally permits many children; adding a unique constraint on it limits the relationship to at most one child per parent. Many-to-many relationships need a junction table with keys for both ends. Joining multiple independent child collections can multiply their counts together. For summaries, I aggregate each collection at the intended parent grain before joining rather than trying to correct inflated totals afterward.

**Real-World Analogy or Example:** Counting orders after attaching every order line counts line matches, not distinct orders.

**Implementation Details:**

```sql
WITH LinesPerOrder AS (
    SELECT OrderId, SUM(Quantity) AS Units
    FROM #Line GROUP BY OrderId
)
SELECT c.CustomerId,COUNT(o.OrderId) AS Orders,
       COALESCE(SUM(l.Units),0) AS Units
FROM #Customer AS c
LEFT JOIN #Orders AS o ON o.CustomerId=c.CustomerId
LEFT JOIN LinesPerOrder AS l ON l.OrderId=o.OrderId
GROUP BY c.CustomerId;
```

The CTE has one row per order. Preaggregation prevents line multiplicity from inflating the order count; it is not a promise of CTE materialization.

---

<a id="s5-2"></a>
## 5.2 Types of Joins

**Simplest Definition:** Logical join types specify which matched and unmatched rows belong in the result.

**How to Explain in an Interview:** I choose a join type from the business requirement rather than from whichever query returns the expected sample rows. Inner joins require a match; left and right joins preserve one input; full joins preserve both. Cross joins produce every combination. A self join is an ordinary join with different aliases for the same table. These choices do not dictate nested loops, hash, or merge execution. I also inspect later filters because a WHERE predicate can remove rows an outer join originally preserved.

**Real-World Analogy or Example:** Customer coverage reports must show customers with no orders, so they need left-preserving semantics.

**Implementation Details:**

```sql
SELECT c.CustomerId,o.OrderId
FROM #Customer AS c
LEFT JOIN #Orders AS o ON o.CustomerId=c.CustomerId;
```

| Logical operation | Preserved unmatched input | Fixture row count |
|---|---|---:|
| INNER | Neither | 3 |
| LEFT, customer first | Customers | 4 |
| RIGHT, customer first | Orders | 4 |
| FULL | Both | 5 |
| CROSS | All combinations, not match-based | 12 |

<a id="s5-2-1"></a>
### INNER JOIN

**Simplest Definition:** An inner join returns only pairs satisfying the join predicate.

**How to Explain in an Interview:** I use an inner join when the result should contain only rows with a matching related row. A customer with no order disappears, and an order with a NULL customer reference also has no equality match. Multiple matching orders repeat the customer's projected values, which is correct for order grain. For inner joins, ordinary deterministic filtering predicates can often move between ON and WHERE without changing results, but I keep relationship predicates in ON for clarity and let the optimizer choose execution order.

**Real-World Analogy or Example:** A shipment queue includes only orders that can be associated with a known customer.

**Implementation Details:**

```sql
SELECT o.OrderId,c.CustomerName
FROM #Orders AS o
INNER JOIN #Customer AS c ON c.CustomerId=o.CustomerId
ORDER BY o.OrderId;
```

Orders 10, 11, and 12 remain; 13 does not. A join does not establish a foreign key and cannot guarantee that future records remain valid.

<a id="s5-2-2"></a>
### LEFT JOIN

**Simplest Definition:** A left join returns matching pairs plus a NULL-extended row for each left row with no qualifying match.

**How to Explain in an Interview:** I use a left join when every row from the left input must remain visible, even without related data. The ON clause decides which right rows qualify as matches. If I put a right-side status test in WHERE instead, it rejects the NULL placeholders and can effectively turn the result into an inner join. Counting a nonnullable right key measures real matches; COUNT star also counts placeholders. I avoid replacing all NULL values indiscriminately because missing relationships and unknown stored values mean different things.

**Real-World Analogy or Example:** Show every customer and only their paid orders, including Cy even though Cy has none.

**Implementation Details:**

```sql
SELECT c.CustomerId,o.OrderId
FROM #Customer AS c
LEFT JOIN #Orders AS o
  ON o.CustomerId=c.CustomerId AND o.Status='Paid';
```

Cy remains with a NULL order ID. Even `WHERE o.Status='Paid' OR o.OrderId IS NULL` can wrongly omit a customer whose only existing orders are unpaid; filter matches in ON.

<a id="s5-2-3"></a>
### RIGHT JOIN

**Simplest Definition:** A right join preserves all rows from its right input, adding NULLs for missing left matches.

**How to Explain in an Interview:** A right join is the mirror image of a left join. I explain it by identifying the preserved input, not by assuming the first table is always the driving table. Swapping the table positions and using LEFT JOIN expresses the same relationship when I keep the predicate and projection consistent. Teams often standardize on left joins because long mixed-direction queries are harder to read. The logical preservation rule still does not determine the physical build side or which input the optimizer reads first.

**Real-World Analogy or Example:** An order audit retains an anonymous order even when no customer record can be attached.

**Implementation Details:**

```sql
SELECT o.OrderId,c.CustomerName
FROM #Customer AS c
RIGHT JOIN #Orders AS o ON o.CustomerId=c.CustomerId;

SELECT o.OrderId,c.CustomerName
FROM #Orders AS o
LEFT JOIN #Customer AS c ON c.CustomerId=o.CustomerId;
```

Both queries return the same multiset, including order 13 with a NULL name. Output order requires `ORDER BY`.

<a id="s5-2-4"></a>
### FULL OUTER JOIN

**Simplest Definition:** A full outer join preserves unmatched rows from both inputs as well as all matching pairs.

**How to Explain in an Interview:** I use a full outer join for reconciliation when either source may contain records absent from the other. It returns matching pairs plus left-only and right-only rows, not just the differences. I classify rows using nonnullable source keys because nullable business attributes cannot reliably signal a missing side. Duplicate keys still produce every matching pair, so reconciliation usually needs a defined unique comparison grain. Filtering after the join can remove unmatched rows, and combining projected keys with COALESCE can conceal which source supplied a value.

**Real-World Analogy or Example:** Reconcile customer registrations against orders, exposing both customers without orders and orders without customers.

**Implementation Details:**

```sql
SELECT c.CustomerId,o.OrderId,
       CASE WHEN c.CustomerId IS NULL THEN 'Order only'
            WHEN o.OrderId IS NULL THEN 'Customer only'
            ELSE 'Matched' END AS MatchState
FROM #Customer AS c
FULL OUTER JOIN #Orders AS o ON o.CustomerId=c.CustomerId;
```

Five rows result. `NULL = NULL` is not true, so NULL join keys do not match one another under ordinary equality.

<a id="s5-2-5"></a>
### CROSS JOIN

**Simplest Definition:** A cross join returns every combination of rows from its two inputs.

**How to Explain in an Interview:** A cross join is appropriate when combinations themselves are the requirement, such as generating every customer and reporting-period pair before attaching facts. Its output size is the product of input sizes, which can become enormous even when each input seems manageable. If either input is empty, the product is empty. CROSS JOIN has no ON predicate; a later filter can restrict combinations. I explicitly bound small generated sets and check expected row counts so an intentional scaffold does not become an accidental resource-intensive query.

**Real-World Analogy or Example:** A report needs a row for each customer for January and February, including months without sales.

**Implementation Details:**

```sql
SELECT c.CustomerId,m.MonthStart
FROM #Customer AS c
CROSS JOIN (VALUES
    (CONVERT(date,'20260101')),
    (CONVERT(date,'20260201'))
) AS m(MonthStart);
```

Three customers times two months gives six rows. This generates a scaffold; joining orders afterward must use half-open date ranges to avoid double-counting boundaries.

<a id="s5-2-6"></a>
### SELF JOIN

**Simplest Definition:** A self join joins a table to another alias of itself.

**How to Explain in an Interview:** A self join gives separate roles to rows from the same table, such as employee and manager. Each alias is a distinct logical input, so normal join rules still apply. A left self join preserves top-level employees whose manager reference is NULL. It handles a fixed relationship depth, whereas a recursive CTE is better for an arbitrary hierarchy. For pair comparisons, I impose a directional condition to avoid pairing a row with itself or returning both orientations of the same pair.

**Real-World Analogy or Example:** An organization directory displays each employee alongside their immediate manager, including the lead with no manager.

**Implementation Details:**

```sql
SELECT e.EmployeeName,m.EmployeeName AS Manager
FROM #Employee AS e
LEFT JOIN #Employee AS m ON m.EmployeeId=e.ManagerId;

SELECT a.EmployeeName,b.EmployeeName AS Colleague
FROM #Employee AS a
JOIN #Employee AS b
  ON b.ManagerId=a.ManagerId AND a.EmployeeId<b.EmployeeId;
```

The second query produces Dev/QA once. Root rows with NULL manager IDs do not form equality matches.

---

<a id="s5-3"></a>
## 5.3 Advanced Joins

**Simplest Definition:** Advanced joins combine multiple relationships, range predicates, composite matches, or correlated table expressions.

**How to Explain in an Interview:** Advanced join work is mostly about controlling semantics as relationships become more complex. I track the grain after every join, use all components of a composite relationship, and check whether ranges overlap. APPLY is useful when a right-side table expression depends on each left row, such as finding its latest order. CROSS APPLY removes left rows with no result, while OUTER APPLY preserves them. None of these constructs guarantees a particular execution strategy, so I separate logical correctness from plan-based performance decisions.

**Real-World Analogy or Example:** A customer overview can attach only the most recent order instead of every order and every line.

**Implementation Details:**

```sql
SELECT c.CustomerName,recent.OrderId,recent.OrderedAt
FROM #Customer AS c
OUTER APPLY (
    SELECT TOP (1) o.OrderId,o.OrderedAt
    FROM #Orders AS o
    WHERE o.CustomerId=c.CustomerId
    ORDER BY o.OrderedAt DESC,o.OrderId DESC
) AS recent;
```

The unique order ID breaks date ties deterministically. Each customer produces exactly one output row here, including a NULL-extended row for Cy.

<a id="s5-3-1"></a>
### Multiple Table Joins

**Simplest Definition:** A multiple-table join connects three or more inputs through explicit relationships.

**How to Explain in an Interview:** When joining several tables, I describe the output grain before writing the query and annotate each relationship mentally as one-to-one or one-to-many. Customer to order to line naturally gives line-level output, not customer-level output. Two independent child collections can create a fan-out that inflates aggregates. I preaggregate where necessary and ensure an inner join later in the chain does not discard rows preserved by an earlier outer join. Selecting explicit columns also avoids ambiguous names and unnecessary row width.

**Real-World Analogy or Example:** A packing report lists customer, order number, and item-line quantity; two lines are supposed to produce two report rows.

**Implementation Details:**

```sql
SELECT c.CustomerName,o.OrderId,l.LineNo,l.Quantity
FROM #Customer AS c
LEFT JOIN #Orders AS o ON o.CustomerId=c.CustomerId
LEFT JOIN #Line AS l ON l.OrderId=o.OrderId
ORDER BY c.CustomerId,o.OrderId,l.LineNo;
```

Keeping both joins left-preserving retains customers without orders and orders without lines. An inner join to `#Line` here would remove those unmatched branches.

<a id="s5-3-2"></a>
### Non-Equi Joins

**Simplest Definition:** A non-equi join uses comparisons other than, or in addition to, equality to match rows.

**How to Explain in an Interview:** I use non-equi joins for effective-date lookups, price bands, and interval membership. The key challenge is specifying boundaries so each fact matches exactly the intended interval. Half-open intervals include the lower bound and exclude the upper bound, preventing adjacent intervals from both matching a boundary value. Overlapping ranges can still multiply rows, so valid data design matters as much as query syntax. NULL endpoints need an explicit open-ended rule, and range joins may require different indexing and estimation considerations from equality joins.

**Real-World Analogy or Example:** An order amount belongs to either a low-value or high-value pricing band.

**Implementation Details:**

```sql
SELECT o.OrderId,b.Band
FROM #Orders AS o
JOIN (VALUES
    ('Low',CONVERT(decimal(12,2),0),CONVERT(decimal(12,2),100)),
    ('High',CONVERT(decimal(12,2),100),CONVERT(decimal(12,2),1000))
) AS b(Band,Minimum,Maximum)
  ON o.Amount>=b.Minimum AND o.Amount<b.Maximum;
```

Amount 100 matches only High; unknown amounts match neither. The example's bands are bounded and nonoverlapping; SQL Server CHECK constraints alone do not generally prevent overlaps across rows.

<a id="s5-3-3"></a>
### Joining on Multiple Conditions

**Simplest Definition:** Multiple-condition joins require several predicates to be true for a pair to match.

**How to Explain in an Interview:** Multiple conditions often represent a composite business identity, such as tenant plus customer number, or they combine a relationship with a qualifying filter. Omitting part of a composite key can associate unrelated rows and leak data across tenants. AND requires every predicate to be true; OR changes the matching relationship and needs careful parentheses. Nullable components do not match through ordinary equality. For outer joins, additional right-side qualifications usually belong in ON when the left row must remain even if no qualifying child exists.

**Real-World Analogy or Example:** Attach only the paid January order for a customer, while retaining customers without such an order.

**Implementation Details:**

```sql
SELECT c.CustomerId,o.OrderId
FROM #Customer AS c
LEFT JOIN #Orders AS o
  ON o.CustomerId=c.CustomerId
 AND o.Status='Paid'
 AND o.OrderedAt>='20260101'
 AND o.OrderedAt<'20260201';
```

Half-open date ranges remain correct if the column later becomes a datetime type. In multitenant schemas, also join `TenantId` on both sides and enforce the corresponding composite relationship.

<a id="s5-3-4"></a>
### CROSS APPLY

**Simplest Definition:** CROSS APPLY combines each left row with the rows produced by a right table expression that can reference it.

**How to Explain in an Interview:** CROSS APPLY expresses lateral correlation: the right table expression can use columns from the current left row. It is convenient for top-per-parent queries and table-valued functions. If the expression returns no rows, that left row disappears; if it returns several, the left row repeats. TOP needs a deterministic ORDER BY when a specific row matters. An aggregate without GROUP BY still returns one row on an empty input, so CROSS APPLY with that aggregate does not necessarily remove parents without matching children.

**Real-World Analogy or Example:** A customer service queue shows only customers who have an order, attaching their latest order.

**Implementation Details:**

```sql
SELECT c.CustomerId,r.OrderId
FROM #Customer AS c
CROSS APPLY (
    SELECT TOP (1) o.OrderId
    FROM #Orders AS o
    WHERE o.CustomerId=c.CustomerId
    ORDER BY o.OrderedAt DESC,o.OrderId DESC
) AS r;
```

Returns Ada/11 and Ben/12, not Cy. A supporting `(CustomerId,OrderedAt DESC,OrderId DESC)` index can make this pattern efficient for selective workloads.

<a id="s5-3-5"></a>
### OUTER APPLY

**Simplest Definition:** OUTER APPLY preserves each left row even when its correlated right table expression returns no rows.

**How to Explain in an Interview:** OUTER APPLY is the left-preserving form of APPLY. I use it when a per-parent calculation or latest-child lookup is optional but the parent still belongs in the report. Zero right rows produce a NULL-extended row, and multiple right rows still multiply output. A later WHERE predicate on right-side values can remove preserved parents, just as with a left join. I also distinguish an empty right result from a one-row aggregate whose SUM is NULL and COUNT is zero.

**Real-World Analogy or Example:** A customer dashboard displays every customer with an optional latest paid order.

**Implementation Details:**

```sql
SELECT c.CustomerId,r.OrderId,r.Amount
FROM #Customer AS c
OUTER APPLY (
    SELECT TOP (1) o.OrderId,o.Amount
    FROM #Orders AS o
    WHERE o.CustomerId=c.CustomerId AND o.Status='Paid'
    ORDER BY o.OrderedAt DESC,o.OrderId DESC
) AS r;
```

Cy remains. Put the paid filter inside the expression, not in an outer WHERE. SQL Server may transform APPLY internally; syntax alone does not prove row-by-row physical execution.

---

<a id="s5-4"></a>
## 5.4 Join Optimization

**Simplest Definition:** Join optimization finds an efficient execution plan without changing which rows the query should return.

**How to Explain in an Interview:** I optimize joins only after checking correctness and expected cardinality. The optimizer estimates input sizes and selectivity, then chooses join order, access paths, and physical operators. Useful indexes, accurate statistics, compatible data types, and narrow projections improve its options. I inspect actual versus estimated rows, logical reads, memory grants, and spills rather than judging by operator names alone. A tiny teaching fixture cannot establish production performance, and hints that improve one parameter value can make other workloads much worse.

**Real-World Analogy or Example:** A warehouse may search a short customer list by index but scan and hash a whole year's orders for a broad report.

**Implementation Details:**

```sql
CREATE INDEX IX_DemoOrders_CustomerDate
ON #Orders(CustomerId,OrderedAt) INCLUDE (OrderId,Amount,Status);
SELECT o.OrderId,o.Amount
FROM #Customer AS c
JOIN #Orders AS o ON o.CustomerId=c.CustomerId
WHERE c.CustomerId=1 AND o.OrderedAt>='20260101';
```

Index creation is limited to the session's demo table; run once. Inspect a plan manually in a SQL Server client if desired; these notes do not execute SQL.

| Operator | Often useful when | Typical risk |
|---|---|---|
| Nested loops | Small outer input, selective indexed inner | Repeated expensive probes |
| Hash | Large unsorted equality inputs | Memory grant and spills |
| Merge | Inputs ordered on compatible join keys | Sort costs and duplicate work |

<a id="s5-4-1"></a>
### Join Performance

**Simplest Definition:** Join performance depends on input sizes, access paths, estimates, data distribution, and the work needed to produce the result.

**How to Explain in an Interview:** I first check whether a slow join is returning more rows than intended, since an accidental fan-out cannot be solved with an index alone. Next I compare estimated and actual rows and look for scans, repeated lookups, spills, and implicit conversions. Searchable predicates and indexes aligned with filtering and join keys can reduce work, but every index has storage and write costs. I measure representative parameters and concurrency because a plan that performs well for a small customer may struggle with a very large one.

**Real-World Analogy or Example:** Searching a January date range directly avoids calculating the year and month for every order.

**Implementation Details:**

```sql
SELECT c.CustomerName,o.OrderId
FROM #Orders AS o
JOIN #Customer AS c ON c.CustomerId=o.CustomerId
WHERE o.OrderedAt>='20260101'
  AND o.OrderedAt<'20260201';
```

Prefer this range to wrapping `OrderedAt` in `YEAR` and `MONTH`. An index is not guaranteed to be selected; low selectivity or tiny inputs can make a scan cheaper.

<a id="s5-4-2"></a>
### Join Order

**Simplest Definition:** Join order is the sequence of logical input combinations chosen during query execution planning.

**How to Explain in an Interview:** For inner joins, SQL Server can usually reorder equivalent relationships to reduce intermediate work, so writing the smallest table first is not a reliable tuning method. Outer joins and correlated expressions impose additional semantic restrictions; moving them casually can change which rows survive. I focus on clear predicates and reliable cardinality information, then inspect the chosen plan. FORCE ORDER and join hints constrain the optimizer and should be evidence-based exceptions, not default fixes for queries whose real problem is stale statistics or incorrect relationships.

**Real-World Analogy or Example:** A line-detail query filtered to one order should narrow work early, regardless of textual table order.

**Implementation Details:**

```sql
SELECT c.CustomerName,o.OrderId,l.LineNo
FROM #Customer AS c
JOIN #Orders AS o ON o.CustomerId=c.CustomerId
JOIN #Line AS l ON l.OrderId=o.OrderId
WHERE o.OrderId=10;
```

The optimizer may propagate the order filter and access lines first. Do not extrapolate inner-join reorderability to `(A LEFT JOIN B) INNER JOIN C`; associativity is not universal for outer joins.

<a id="s5-4-3"></a>
### Nested Loop Join

**Simplest Definition:** A nested loops operator obtains outer rows and finds matching inner rows for each one.

**How to Explain in an Interview:** Nested loops works particularly well when the outer input is small and the inner side has a cheap selective lookup. It can produce initial rows quickly without building a large hash table. The danger is repeating expensive inner work many more times than estimated, especially with skewed data or missing indexes. A conceptual unindexed loop can approach the product of input sizes, while indexed probes are much cheaper. I inspect execution counts and reads on the inner branch instead of labeling every loops operator good or bad.

**Real-World Analogy or Example:** For one selected customer, look up their orders by an index rather than scanning all customers' orders repeatedly.

**Implementation Details:**

```sql
SELECT c.CustomerName,o.OrderId
FROM #Customer AS c
JOIN #Orders AS o ON o.CustomerId=c.CustomerId
WHERE c.CustomerId=1;
```

The optional demo index above supports a seek by customer. No hint forces loops here; only an actual plan can show the selected operator, and this four-order fixture is not a benchmark.

<a id="s5-4-4"></a>
### Hash Join

**Simplest Definition:** A hash join builds a hash structure on one input and probes it with rows from the other.

**How to Explain in an Interview:** Hash joins are often effective for large equality joins when useful ordering or selective indexes are absent. SQL Server hashes a build input, then probes with the other input and checks matching keys. The memory requirement depends on build rows and row width; underestimated inputs may spill partitions to tempdb. Under suitable conditions, processing is roughly linear in inputs plus output, but skew and spills change that picture. I reduce unnecessary columns and investigate estimates before assuming the hash operator itself is the problem.

**Real-World Analogy or Example:** A broad sales export can load customer identifiers into a lookup structure and match a scan of orders.

**Implementation Details:**

```sql
SELECT o.OrderId,c.CustomerName,o.Amount
FROM #Orders AS o
INNER JOIN #Customer AS c ON c.CustomerId=o.CustomerId;
```

This is a candidate equality workload, not a guarantee of hashing. Hash collisions require key comparison; they do not justify false matches. Large output from duplicate keys remains costly regardless of hashing.

<a id="s5-4-5"></a>
### Merge Join

**Simplest Definition:** A merge join matches inputs ordered by compatible join keys by advancing through those ordered streams.

**How to Explain in an Interview:** Merge joins can be efficient when both inputs already arrive in join-key order, often through indexes. They compare the current keys and advance the appropriate stream rather than repeatedly searching the other table. If the inputs need sorting, that extra work and memory can outweigh the merge benefit. Duplicate keys can require many-to-many processing and worktables, so linear input scanning does not mean the result is small. I check whether ordering is genuinely available and never assume the physical operator guarantees the final presentation order.

**Real-World Analogy or Example:** Matching two alphabetized rosters resembles walking both lists forward rather than starting a fresh search for every name.

**Implementation Details:**

```sql
SELECT o.OrderId,l.LineNo
FROM #Orders AS o
JOIN #Line AS l ON l.OrderId=o.OrderId
ORDER BY o.OrderId,l.LineNo;
```

The primary-key indexes provide potentially useful key order, but SQL Server can still choose another operator. `ORDER BY` explicitly defines presentation; neither a clustered index nor a merge join alone promises ordered results.
