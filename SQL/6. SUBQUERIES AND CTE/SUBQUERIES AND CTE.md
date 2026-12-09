Notes are prepared by Harshal Dhake

<pre>
<a href="#s6">6. SUBQUERIES AND CTE</a>
│   │
│   ├── <a href="#s6-1">6.1 Subqueries</a>
│   │   ├── <a href="#s6-1-1">What is a Subquery?</a>
│   │   ├── <a href="#s6-1-2">Single-Row Subquery</a>
│   │   ├── <a href="#s6-1-3">Multiple-Row Subquery</a>
│   │   ├── <a href="#s6-1-4">Correlated Subquery</a>
│   │   ├── <a href="#s6-1-5">Nested Subquery</a>
│   │   ├── <a href="#s6-1-6">EXISTS</a>
│   │   ├── <a href="#s6-1-7">NOT EXISTS</a>
│   │   ├── <a href="#s6-1-8">IN vs EXISTS</a>
│   │   └── <a href="#s6-1-9">Scalar Subquery</a>
│   │
│   ├── <a href="#s6-2">6.2 Common Table Expressions</a>
│   │   ├── <a href="#s6-2-1">WITH Clause</a>
│   │   ├── <a href="#s6-2-2">Simple CTE</a>
│   │   ├── <a href="#s6-2-3">Multiple CTEs</a>
│   │   ├── <a href="#s6-2-4">Recursive CTE</a>
│   │   └── <a href="#s6-2-5">CTE vs Subquery</a>
│   │
│   └── <a href="#s6-3">6.3 Set Operators</a>
│       ├── <a href="#s6-3-1">UNION</a>
│       ├── <a href="#s6-3-2">UNION ALL</a>
│       ├── <a href="#s6-3-3">INTERSECT</a>
│       └── <a href="#s6-3-4">EXCEPT</a>
│
</pre>

<a id="s6"></a>
# 6. SUBQUERIES AND CTE

**Simplest Definition:** Subqueries and CTEs compose queries from smaller expressions; set operators combine compatible result rows.

**How to Explain in an Interview:** I use query composition to separate business rules into understandable steps without assuming those steps become stored intermediate tables. A scalar subquery supplies one value, EXISTS tests whether rows are present, and a CTE names an expression for one following statement. Set operators combine whole rows instead of joining columns. I pay particular attention to cardinality and NULL semantics because an empty scalar result, an empty aggregate input, and a NULL inside an IN list have different effects. Execution plans determine physical work.

**Real-World Analogy or Example:** A sales dashboard first selects qualifying customers, then computes their order statistics and compares regional customer lists.

**Implementation Details:** T-SQL baseline. Run this isolated temporary fixture once in a fresh session; all later examples use that session. No permanent objects are required or modified.

```sql
CREATE TABLE #Customer (
    CustomerId int NOT NULL PRIMARY KEY,
    CustomerName nvarchar(40) NOT NULL,
    Region varchar(10) NOT NULL
);
CREATE TABLE #Orders (
    OrderId int NOT NULL PRIMARY KEY,
    CustomerId int NULL,
    Amount decimal(12,2) NULL,
    Status varchar(10) NOT NULL
);
CREATE TABLE #Employee (
    EmployeeId int NOT NULL PRIMARY KEY,
    ManagerId int NULL,
    EmployeeName nvarchar(40) NOT NULL
);
INSERT #Customer VALUES
 (1,N'Ada','West'),(2,N'Ben','East'),(3,N'Cy','West');
INSERT #Orders VALUES
 (10,1,100,'Paid'),(11,1,NULL,'Open'),
 (12,2,50,'Paid'),(13,NULL,20,'Open');
INSERT #Employee VALUES
 (1,NULL,N'Lead'),(2,1,N'Dev'),(3,2,N'Junior');
SELECT c.CustomerName
FROM #Customer AS c
WHERE EXISTS (
    SELECT 1 FROM #Orders AS o
    WHERE o.CustomerId=c.CustomerId
);
```

```mermaid
flowchart LR
    A[Base rows] --> B[WHERE filters rows]
    B --> C[GROUP BY builds groups]
    C --> D[HAVING filters groups]
    D --> E[SELECT projects values]
    E --> F[ORDER BY presents result]
```

This is a logical reasoning model, not a mandated physical execution sequence.

---

<a id="s6-1"></a>
## 6.1 Subqueries

**Simplest Definition:** A subquery is a SELECT expression nested inside another SQL statement.

**How to Explain in an Interview:** I choose a subquery based on the shape the surrounding expression expects. A scalar context needs one column and at most one row, membership tests accept a single-column set, and EXISTS only checks whether any row qualifies. A derived table can expose several columns for further querying. Correlated subqueries reference the outer row, but SQL Server may transform them into joins or other operators. I qualify column references explicitly so a missing inner column cannot accidentally bind to an outer scope and silently change meaning.

**Real-World Analogy or Example:** Compare each known order amount with the average known amount across all orders.

**Implementation Details:**

```sql
SELECT o.OrderId,o.Amount
FROM #Orders AS o
WHERE o.Amount>(
    SELECT AVG(i.Amount) FROM #Orders AS i
);
```

`AVG` ignores NULL and uses three known amounts here. On empty input, an aggregate without GROUP BY returns one row: COUNT is zero, while SUM, AVG, MIN, and MAX are NULL.

<a id="s6-1-1"></a>
### What is a Subquery?

**Simplest Definition:** A subquery embeds one query's result or existence test within a larger query.

**How to Explain in an Interview:** A subquery lets me express a dependent question inside a larger one, such as selecting customers whose identifiers appear among paid orders. It can occur in filtering, projection, or a FROM expression, subject to the syntax of that position. I do not assume the database executes the text from the innermost SELECT outward; the optimizer can rewrite equivalent expressions. The important contract is the result shape and NULL behavior. For existence requirements, I prefer a form that avoids unnecessary duplicate parent rows.

**Real-World Analogy or Example:** Build a customer contact list from the answer to “which customer IDs have paid orders?”

**Implementation Details:**

```sql
SELECT c.CustomerId,c.CustomerName
FROM #Customer AS c
WHERE c.CustomerId IN (
    SELECT o.CustomerId
    FROM #Orders AS o
    WHERE o.Status='Paid'
);
```

Each customer appears at most once because the outer primary key is unique. Repeated IDs in the subquery do not multiply outer rows, unlike a direct one-to-many join.

<a id="s6-1-2"></a>
### Single-Row Subquery

**Simplest Definition:** A single-row subquery is designed to return at most one row for use in a single-value comparison.

**How to Explain in an Interview:** I rely on a unique constraint, an aggregate, or an explicitly defined selection rule to justify a single-row subquery. A sample dataset containing one matching row is not a guarantee. In a scalar comparison, no returned row becomes NULL and more than one row raises an error. TOP one can impose a selection rule, but without ORDER BY the choice is unspecified, and using it merely to suppress a cardinality error hides a likely modeling or query defect.

**Real-World Analogy or Example:** Retrieve the customer who owns one specifically identified order.

**Implementation Details:**

```sql
SELECT c.CustomerName
FROM #Customer AS c
WHERE c.CustomerId=(
    SELECT o.CustomerId
    FROM #Orders AS o
    WHERE o.OrderId=10
);
```

`OrderId` is a primary key, guaranteeing at most one row. Substituting nonexistent ID 999 produces NULL and no equality match; substituting anonymous order 13 has the same filtering outcome for a different reason.

<a id="s6-1-3"></a>
### Multiple-Row Subquery

**Simplest Definition:** A multiple-row subquery supplies a collection consumed by operators such as IN, EXISTS, ANY, or ALL.

**How to Explain in an Interview:** When a subquery can return several rows, I use an operator that defines how to compare against that collection rather than ordinary scalar equality. IN asks for membership, while ANY and ALL quantify comparisons over the rows. Duplicates do not change simple membership, but NULL can introduce UNKNOWN when no true comparison exists. Empty sets also matter: a comparison against ANY is false and against ALL is true. I state those edge cases explicitly rather than treating the subquery as an ordinary programming-language list.

**Real-World Analogy or Example:** Find orders whose amount exceeds at least one known paid-order amount.

**Implementation Details:**

```sql
SELECT o.OrderId,o.Amount
FROM #Orders AS o
WHERE o.Amount > ANY (
    SELECT p.Amount
    FROM #Orders AS p
    WHERE p.Status='Paid' AND p.Amount IS NOT NULL
);
```

Only order 10 exceeds the known paid amount 50. Excluding NULL makes the comparison policy explicit; `> ALL` asks a different question.

<a id="s6-1-4"></a>
### Correlated Subquery

**Simplest Definition:** A correlated subquery references columns from an enclosing query scope.

**How to Explain in an Interview:** A correlated subquery describes a calculation or condition relative to each outer row, such as comparing an order with its own customer's average. Conceptually the inner result depends on the outer row, but SQL Server may decorrelate it or reuse work, so it is not automatically a slow procedural loop. Appropriate indexes and data distribution still matter. I use clear aliases, check behavior for NULL correlation keys, and compare equivalent grouped or window-function approaches when the same aggregate would otherwise be needed repeatedly.

**Real-World Analogy or Example:** Flag an order that is above the average known order amount for its customer.

**Implementation Details:**

```sql
SELECT o.OrderId,o.CustomerId,o.Amount
FROM #Orders AS o
WHERE o.Amount>(
    SELECT AVG(i.Amount)
    FROM #Orders AS i
    WHERE i.CustomerId=o.CustomerId
);
```

This fixture returns no rows: Ada's known average is 100, Ben's is 50. Anonymous orders do not correlate through `NULL = NULL`; unknown amounts fail the greater-than test.

<a id="s6-1-5"></a>
### Nested Subquery

**Simplest Definition:** A nested subquery contains another subquery inside its own expression.

**How to Explain in an Interview:** Nested subqueries can closely mirror a chain of business questions, such as orders belonging to customers in the same region as a selected customer. I keep each level's contract clear and qualify every column to avoid scope mistakes. Excessive nesting makes debugging and maintenance difficult, so I may replace levels with named CTEs or joins without assuming the replacement is faster. I also avoid TOP one shortcuts when the deepest query should be guaranteed unique, because an arbitrary value can change every outer level's result.

**Real-World Analogy or Example:** Select orders from customers in Ada's region, resolving Ada by her stable customer ID.

**Implementation Details:**

```sql
SELECT o.OrderId
FROM #Orders AS o
WHERE o.CustomerId IN (
    SELECT c.CustomerId
    FROM #Customer AS c
    WHERE c.Region=(
        SELECT target.Region
        FROM #Customer AS target
        WHERE target.CustomerId=1
    )
);
```

The innermost primary-key lookup is scalar-safe; the middle query intentionally returns multiple customers. An absent target causes no regional equality matches.

<a id="s6-1-6"></a>
### EXISTS

**Simplest Definition:** EXISTS is true when its subquery returns at least one row.

**How to Explain in an Interview:** EXISTS expresses a yes-or-no relationship without adding child rows to the result. It is especially useful when I need customers with qualifying orders but do not need order columns. Duplicates inside the subquery do not duplicate the customer. The selected expression is irrelevant to existence, so SELECT one communicates intent; even a selected NULL still represents a row. SQL Server can implement this as a semi join and need not enumerate all matches, but I avoid claiming that source text guarantees a particular short-circuit execution sequence.

**Real-World Analogy or Example:** Contact customers who have at least one paid order, once per customer.

**Implementation Details:**

```sql
SELECT c.CustomerId,c.CustomerName
FROM #Customer AS c
WHERE EXISTS (
    SELECT 1 FROM #Orders AS o
    WHERE o.CustomerId=c.CustomerId AND o.Status='Paid'
);
```

Returns Ada and Ben. `EXISTS(SELECT COUNT(*) ... )` is usually a bug: the scalar aggregate returns a row even when its count is zero.

<a id="s6-1-7"></a>
### NOT EXISTS

**Simplest Definition:** NOT EXISTS is true when its subquery returns no qualifying rows.

**How to Explain in an Interview:** I use NOT EXISTS for absence questions, such as customers with no paid order. It avoids the common NOT IN trap where a NULL in the subquery can make every otherwise nonmatching comparison UNKNOWN. The correlation predicate still defines matching, so equality does not match NULL outer keys to NULL inner keys. If the business considers those equivalent, that requires an explicit policy. For concurrent integrity requirements, a read-time absence check is not sufficient; uniqueness or transaction design must prevent competing writes.

**Real-World Analogy or Example:** Find registered customers who have never placed any order, even though anonymous orders also exist.

**Implementation Details:**

```sql
SELECT c.CustomerId,c.CustomerName
FROM #Customer AS c
WHERE NOT EXISTS (
    SELECT 1 FROM #Orders AS o
    WHERE o.CustomerId=c.CustomerId
);
```

Returns Cy. The NULL customer reference in order 13 does not poison the absence test. Do not replace this with `NOT IN (SELECT CustomerId FROM #Orders)` without addressing NULLs.

<a id="s6-1-8"></a>
### IN vs EXISTS

**Simplest Definition:** IN tests value membership; EXISTS tests whether a query produces rows, commonly through correlation.

**How to Explain in an Interview:** For positive filtering on nonnullable customer identifiers, IN and a correctly correlated EXISTS often express the same requirement and can receive similar plans. I choose the clearer form rather than asserting EXISTS is always faster. NULL matters more when negating: NOT IN can become UNKNOWN because of one NULL candidate, while NOT EXISTS checks whether any equality match exists. Neither form multiplies outer rows due to duplicate inner matches. For nullable outer values, I define whether missing identifiers should be included before choosing an anti-match formulation.

**Real-World Analogy or Example:** Anonymous orders should not prevent discovering customers with no registered orders.

**Implementation Details:**

```sql
SELECT c.CustomerId
FROM #Customer AS c
WHERE c.CustomerId NOT IN (
    SELECT o.CustomerId FROM #Orders AS o
    WHERE o.CustomerId IS NOT NULL
);
```

Returns Cy because the inner NULL is excluded and outer IDs are nonnullable.

| Expression | With inner `{1, NULL}` and outer value `3` |
|---|---|
| `3 IN (...)` | UNKNOWN |
| `3 NOT IN (...)` | UNKNOWN |
| Correlated `EXISTS` equality | FALSE |
| Correlated `NOT EXISTS` equality | TRUE |

WHERE keeps only TRUE, not UNKNOWN. On an empty inner set, IN is false and NOT IN is true, even for a NULL outer value.

<a id="s6-1-9"></a>
### Scalar Subquery

**Simplest Definition:** A scalar subquery returns one column and at most one row, used as a single value.

**How to Explain in an Interview:** A scalar subquery can appear in the SELECT list or another expression requiring one value. Zero rows evaluate to NULL and multiple rows raise an error, unless the query structure guarantees a single row. An aggregate without GROUP BY always produces one row: COUNT returns zero on empty input, while SUM and AVG return NULL. That differs from a grouped aggregate, which can return no rows or many groups. I choose COALESCE only when converting an unknown or missing total to zero matches the reporting requirement.

**Real-World Analogy or Example:** Attach an order count and known sales total to every customer without multiplying customer rows.

**Implementation Details:**

```sql
SELECT c.CustomerId,
       (SELECT COUNT(*) FROM #Orders AS o
        WHERE o.CustomerId=c.CustomerId) AS OrderCount,
       (SELECT SUM(o.Amount) FROM #Orders AS o
        WHERE o.CustomerId=c.CustomerId) AS KnownTotal
FROM #Customer AS c;
```

Cy gets zero and NULL; Ada gets two and 100. Separate correlated calculations may repeat work; inspect plans or consider one grouped expression for larger workloads.

---

<a id="s6-2"></a>
## 6.2 Common Table Expressions

**Simplest Definition:** A CTE is a named query expression scoped to one following statement.

**How to Explain in an Interview:** I use a common table expression to name a meaningful intermediate relation, making a complex query easier to read and test. It is not a persistent object or a guaranteed materialized cache. Multiple references can repeat underlying work, although the optimizer may introduce a spool when useful. CTEs can also support recursive traversal. Their scope ends with the consuming statement, and their output has no guaranteed order. If I need reusable indexed intermediate data with statistics, I consider a temporary table instead.

**Real-World Analogy or Example:** Name the per-customer sales summary before joining it to customer names.

**Implementation Details:**

```sql
;WITH Sales AS (
    SELECT CustomerId,SUM(Amount) AS Total,COUNT(*) AS Orders
    FROM #Orders
    WHERE Status='Paid'
    GROUP BY CustomerId
)
SELECT c.CustomerName,s.Total,s.Orders
FROM #Customer AS c
LEFT JOIN Sales AS s ON s.CustomerId=c.CustomerId;
```

The summary contains one row per paid-order customer. Cy's joined count is NULL because no group exists, not zero from a scalar aggregate.

<a id="s6-2-1"></a>
### WITH Clause

**Simplest Definition:** WITH introduces one or more CTE definitions immediately before their consuming statement.

**How to Explain in an Interview:** In T-SQL, WITH names a query expression and its optional column list before the statement that uses it. I terminate the preceding statement with a semicolon, often writing semicolon WITH defensively. Multiple CTEs share one WITH and are separated by commas; a later definition can reference an earlier one, but forward references are not allowed. The name is not available to the next independent statement. ORDER BY normally belongs in the consuming query, not inside a CTE as an attempt to preserve presentation order.

**Real-World Analogy or Example:** Introduce a name for paid order rows, then query that named expression once.

**Implementation Details:**

```sql
;WITH PaidOrders (OrderId,CustomerId,Amount) AS (
    SELECT o.OrderId,o.CustomerId,o.Amount
    FROM #Orders AS o
    WHERE o.Status='Paid'
)
SELECT OrderId,CustomerId,Amount
FROM PaidOrders
ORDER BY OrderId;
```

The optional column list must match the projection count and use distinct names. A second statement cannot refer to `PaidOrders` without defining it again.

<a id="s6-2-2"></a>
### Simple CTE

**Simplest Definition:** A simple nonrecursive CTE names a single query result for a following statement.

**How to Explain in an Interview:** A simple CTE is useful for separating row filtering from grouping and later presentation. I put conditions on individual rows in WHERE, and conditions on aggregate groups in HAVING. A SELECT alias is generally not available to HAVING in the same query block, so I repeat the aggregate or filter the CTE from an outer query. Naming the expression improves clarity but does not force SQL Server to execute it first or store it. Empty input and all-NULL amounts still need deliberate reporting semantics.

**Real-World Analogy or Example:** Identify customers whose paid orders have a known combined amount of at least 75.

**Implementation Details:**

```sql
;WITH HighValue AS (
    SELECT CustomerId,SUM(Amount) AS Total
    FROM #Orders
    WHERE Status='Paid'
    GROUP BY CustomerId
    HAVING SUM(Amount)>=75
)
SELECT CustomerId,Total FROM HighValue;
```

Only Ada qualifies. WHERE removes unpaid rows before grouping; HAVING removes groups afterward. SUM over only NULL amounts is NULL and fails `>=75`; COUNT of an empty grouped input produces no groups.

<a id="s6-2-3"></a>
### Multiple CTEs

**Simplest Definition:** Multiple CTEs define several named query expressions within one statement's WITH clause.

**How to Explain in an Interview:** I use multiple CTEs to express a pipeline of business transformations, giving each stage a clear grain and purpose. Later CTEs may consume earlier definitions, which avoids deeply nested derived tables. These names are organizational boundaries rather than mandatory execution or materialization boundaries. Referencing an expensive stage several times may repeat work, so I inspect the plan and use a temporary table when deliberate reuse is needed. I also avoid hiding unnecessary stages behind attractive names because every stage should make the logic easier to understand.

**Real-World Analogy or Example:** Compute customer totals first, then select customers exceeding the average of those totals.

**Implementation Details:**

```sql
;WITH Totals AS (
    SELECT CustomerId,SUM(Amount) AS Total
    FROM #Orders
    WHERE CustomerId IS NOT NULL
    GROUP BY CustomerId
), AboveAverage AS (
    SELECT CustomerId,Total
    FROM Totals
    WHERE Total>(SELECT AVG(Total) FROM Totals)
)
SELECT c.CustomerName,a.Total
FROM AboveAverage AS a
JOIN #Customer AS c ON c.CustomerId=a.CustomerId;
```

Ada's total 100 exceeds 75. This averages customer totals, not individual order amounts; those answer different questions.

<a id="s6-2-4"></a>
### Recursive CTE

**Simplest Definition:** A recursive CTE repeatedly applies a recursive member to rows produced by an anchor and previous iterations.

**How to Explain in an Interview:** A recursive CTE models hierarchy traversal with an anchor for starting rows and a recursive member that finds the next level. SQL Server uses WITH, not WITH RECURSIVE. I define termination through data relationships and defensive bounds; MAXRECURSION is a safety limit, not a substitute for cycle handling. Recursive output is not inherently sorted. Deep or broad hierarchies can consume significant worktable resources, and anchor and recursive column types must agree. For arbitrary graph traversal, I also define whether revisiting a node is allowed.

**Real-World Analogy or Example:** Walk the reporting chain from Lead to Dev to Junior, tracking depth and avoiding a repeated employee ID.

**Implementation Details:**

```sql
;WITH Org AS (
    SELECT e.EmployeeId,e.ManagerId,0 AS Depth,
           CAST('/'+CONVERT(varchar(11),e.EmployeeId)+'/'
                AS varchar(4000)) AS Path
    FROM #Employee AS e WHERE e.EmployeeId=1
    UNION ALL
    SELECT e.EmployeeId,e.ManagerId,p.Depth+1,
           CAST(p.Path+CONVERT(varchar(11),e.EmployeeId)+'/'
                AS varchar(4000))
    FROM #Employee AS e
    JOIN Org AS p ON e.ManagerId=p.EmployeeId
    WHERE p.Depth<20
      AND CHARINDEX('/'+CONVERT(varchar(11),e.EmployeeId)+'/',p.Path)=0
)
SELECT EmployeeId,ManagerId,Depth
FROM Org ORDER BY Depth,EmployeeId
OPTION (MAXRECURSION 25);
```

The bounded depth keeps this teaching path within its declared size; truncation would otherwise undermine cycle detection. A real reporting system must report cycles or truncation rather than silently treating partial traversal as complete.

<a id="s6-2-5"></a>
### CTE vs Subquery

**Simplest Definition:** CTEs name expressions outside the consuming query block; subqueries embed them directly where used.

**How to Explain in an Interview:** I choose between a CTE and a subquery mainly for readability and scope, not because one is intrinsically faster. Equivalent definitions can produce the same execution plan. A derived table is local to its FROM position, while a CTE can be referenced multiple times in one statement and can express recursion. Neither guarantees materialization. A temporary table is different: it deliberately stores intermediate rows and can have indexes and statistics, but adds writes, lifecycle considerations, and another optimization boundary.

**Real-World Analogy or Example:** Name the sales summary when several later expressions need it; inline it when used once and still readable.

**Implementation Details:**

```sql
SELECT c.CustomerName,s.Total
FROM #Customer AS c
LEFT JOIN (
    SELECT CustomerId,SUM(Amount) AS Total
    FROM #Orders GROUP BY CustomerId
) AS s ON s.CustomerId=c.CustomerId;
```

| Form | Scope | Guaranteed stored result? |
|---|---|---|
| Derived table | Its query block | No |
| CTE | One following statement | No |
| `#temp` table | Session, subject to creation scope | Yes |

This derived table is semantically equivalent to naming the grouped expression with a CTE; benchmark actual workloads instead of syntax.

---

<a id="s6-3"></a>
## 6.3 Set Operators

**Simplest Definition:** Set operators combine compatible SELECT results by whole-row membership or concatenation.

**How to Explain in an Interview:** Set operators stack or compare result rows, whereas joins combine columns from related inputs. Each branch must expose the same number of columns in corresponding positions with compatible types; names come from the first branch. UNION removes duplicates, UNION ALL preserves them, INTERSECT returns common distinct rows, and EXCEPT returns distinct left-only rows. For duplicate comparison, NULLs are treated as equal, unlike ordinary join equality. I use explicit casts where necessary and one final ORDER BY rather than expecting branch order to survive.

**Real-World Analogy or Example:** Compare registered customer IDs with order customer IDs to discover coverage gaps.

**Implementation Details:**

```sql
SELECT c.CustomerId FROM #Customer AS c
EXCEPT
SELECT o.CustomerId FROM #Orders AS o
ORDER BY CustomerId;
```

Returns Cy's ID 3.

| Operator | Membership rule | Duplicate handling |
|---|---|---|
| UNION | Either side | Distinct |
| UNION ALL | Concatenation | Preserved |
| INTERSECT | Both sides | Distinct |
| EXCEPT | Left but not right | Distinct |

`INTERSECT` has higher precedence than UNION/EXCEPT in T-SQL; parenthesize mixed expressions to document intent.

<a id="s6-3-1"></a>
### UNION

**Simplest Definition:** UNION combines both inputs and removes duplicate complete rows.

**How to Explain in an Interview:** I use UNION when the business result is a distinct set across multiple sources, not simply when I need to append rows. Duplicate removal considers every projected column, so adding a source label makes otherwise identical records different. SQL Server may sort or hash to eliminate duplicates, with corresponding memory and spill costs. NULL values compare equal for this duplicate-elimination purpose. I align column meanings and types explicitly because UNION matches positions, not column names, and place ORDER BY only on the combined result.

**Real-World Analogy or Example:** Produce one mailing list for customers in the West region or customers who have paid orders.

**Implementation Details:**

```sql
SELECT c.CustomerId
FROM #Customer AS c WHERE c.Region='West'
UNION
SELECT o.CustomerId
FROM #Orders AS o
WHERE o.Status='Paid' AND o.CustomerId IS NOT NULL
ORDER BY CustomerId;
```

Returns 1, 2, and 3, with Ada only once. UNION does not select “the latest” of conflicting records; distinct complete rows can still share a customer ID.

<a id="s6-3-2"></a>
### UNION ALL

**Simplest Definition:** UNION ALL appends input rows without removing duplicates.

**How to Explain in an Interview:** UNION ALL is appropriate when repeated rows represent legitimate events or when branches are known to be disjoint. It avoids the duplicate-elimination work required by UNION, although the rest of the query may still involve sorts, exchanges, or aggregation. Its row count is the sum of branch row counts. Input ordering is not a result-order guarantee, and compatible column types still matter. I check whether branches overlap before summing measures afterward, because preserving the same fact from two sources can double-count it.

**Real-World Analogy or Example:** Build a labeled stream of paid and open orders, keeping each source event intact.

**Implementation Details:**

```sql
SELECT o.OrderId,o.Amount,CAST('Paid' AS varchar(10)) AS Source
FROM #Orders AS o WHERE o.Status='Paid'
UNION ALL
SELECT o.OrderId,o.Amount,CAST('Open' AS varchar(10))
FROM #Orders AS o WHERE o.Status='Open'
ORDER BY OrderId;
```

These fixture branches are disjoint by status and produce four rows. UNION ALL retains repeated NULLs and repeated values; it does not enforce source uniqueness.

<a id="s6-3-3"></a>
### INTERSECT

**Simplest Definition:** INTERSECT returns distinct complete rows present in both inputs.

**How to Explain in an Interview:** I use INTERSECT to compare compatible result sets when I want their common distinct rows. It is not a join: it does not attach extra columns from the other input or preserve matching multiplicity. SQL Server treats two NULLs as equal for set comparison, which can make it useful for nullable row comparisons but different from a simple equality join. The engine may need hashing or sorting to establish membership and remove duplicates. I project only the business attributes that should define equivalence.

**Real-World Analogy or Example:** Find registered customers who also appear in the order system.

**Implementation Details:**

```sql
SELECT c.CustomerId FROM #Customer AS c
INTERSECT
SELECT o.CustomerId FROM #Orders AS o
ORDER BY CustomerId;
```

Returns 1 and 2, once each, despite Ada's two orders. T-SQL supports distinct INTERSECT, not `INTERSECT ALL`; use a different explicit multiplicity design if occurrence counts matter.

<a id="s6-3-4"></a>
### EXCEPT

**Simplest Definition:** EXCEPT returns distinct rows from its left input that are absent from its right input.

**How to Explain in an Interview:** EXCEPT expresses directional set difference, so swapping its operands changes the question. It removes duplicates from the result and compares whole projected rows, treating NULLs as equal for set membership. That differs from NOT EXISTS with ordinary equality on nullable columns. I use EXCEPT for reconciliation when distinct row identity is the desired contract; I use an anti-semi join when I need original left-row multiplicity or a more specialized matching predicate. Compatible types, collation, and column order must describe the intended comparison.

**Real-World Analogy or Example:** Identify customer references in orders that are not registered customer IDs, including an explicit missing reference.

**Implementation Details:**

```sql
SELECT o.CustomerId FROM #Orders AS o
EXCEPT
SELECT c.CustomerId FROM #Customer AS c;
```

Returns one NULL in this fixture. It denotes an absent reference, not a confirmed non-NULL orphan. Add `WHERE o.CustomerId IS NOT NULL` on the left when the audit should flag only invalid populated references.
