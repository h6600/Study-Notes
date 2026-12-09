Notes are prepared by Harshal Dhake

<pre>
<a href="#s2-root">2. BASIC SQL QUERIES</a>
│   │
│   ├── <a href="#s2-select">2.1 SELECT Statement</a>
│   │   ├── <a href="#s2-star">SELECT *</a>
│   │   ├── <a href="#s2-columns">SELECT Specific Columns</a>
│   │   ├── <a href="#s2-alias">Column Aliases (AS)</a>
│   │   ├── <a href="#s2-distinct">DISTINCT</a>
│   │   └── <a href="#s2-select-top">TOP</a>
│   │
│   ├── <a href="#s2-filter">2.2 Filtering Data</a>
│   │   ├── <a href="#s2-where">WHERE</a>
│   │   ├── <a href="#s2-and">AND</a>
│   │   ├── <a href="#s2-or">OR</a>
│   │   ├── <a href="#s2-not">NOT</a>
│   │   ├── <a href="#s2-in">IN</a>
│   │   ├── <a href="#s2-not-in">NOT IN</a>
│   │   ├── <a href="#s2-between">BETWEEN</a>
│   │   ├── <a href="#s2-like">LIKE</a>
│   │   ├── <a href="#s2-null">IS NULL</a>
│   │   └── <a href="#s2-not-null">IS NOT NULL</a>
│   │
│   ├── <a href="#s2-sort">2.3 Sorting Data</a>
│   │   ├── <a href="#s2-order">ORDER BY</a>
│   │   ├── <a href="#s2-asc">ASC</a>
│   │   ├── <a href="#s2-desc">DESC</a>
│   │   └── <a href="#s2-multisort">Multiple Column Sorting</a>
│   │
│   ├── <a href="#s2-pagination">2.4 Pagination</a>
│   │   ├── <a href="#s2-page-top">TOP</a>
│   │   ├── <a href="#s2-offset">OFFSET</a>
│   │   ├── <a href="#s2-fetch">FETCH NEXT</a>
│   │   └── <a href="#s2-server-page">Server-Side Pagination</a>
│   │
│   └── <a href="#s2-modification">2.5 Data Modification</a>
│       ├── <a href="#s2-insert">INSERT INTO</a>
│       ├── <a href="#s2-insert-many">INSERT Multiple Rows</a>
│       ├── <a href="#s2-update">UPDATE</a>
│       ├── <a href="#s2-delete">DELETE</a>
│       ├── <a href="#s2-select-into">SELECT INTO</a>
│       └── <a href="#s2-insert-select">INSERT INTO SELECT</a>
│
</pre>

<a id="s2-root"></a>
# 2. BASIC SQL QUERIES

**Simplest Definition:** Basic queries retrieve, filter, order, and modify relational rows using SQL Server's T-SQL language.

**How to Explain in an Interview:** I start with the question the application needs answered, then choose the columns, qualifying rows, and ordering explicitly. SQL describes the result rather than prescribing a loop, so the optimizer chooses a physical execution plan. Reads and writes also participate in transactions, which matters for consistency and concurrency. I use typed parameters rather than string concatenation, inspect affected row counts for writes, and avoid assuming that stored rows have an inherent display order.

**Real-World Analogy or Example:** A sales screen asks for a small, ordered subset of orders, not a copy of the entire filing cabinet.

**Implementation Details:** SQL Server 2017+ baseline; run the following fixture **once in a fresh disposable session** if experimenting later. All section examples referencing `#StudySales` use this exact schema and the same connection. No database execution is required to study these notes. Use separate batches for snippets reusing variable names. Temporary objects disappear with the connection.

```sql
CREATE TABLE #StudySales
(
    SaleId int IDENTITY(1,1) PRIMARY KEY,
    Customer nvarchar(80) COLLATE Latin1_General_100_CI_AS NOT NULL,
    Region varchar(10) COLLATE Latin1_General_100_CI_AS NULL,
    Amount decimal(12,2) NULL CHECK (Amount >= 0),
    Quantity int NOT NULL CHECK (Quantity > 0),
    Status varchar(12) NOT NULL DEFAULT ('Pending'),
    CreatedAt datetime2(3) NOT NULL
);
INSERT INTO #StudySales (Customer, Region, Amount, Quantity, Status, CreatedAt)
VALUES
 (N'Ada', 'West', 125.50, 2, 'Paid', '20260101T09:00:00'),
 (N'Béla', 'East', 200.00, 1, 'Pending', '20260102T10:00:00'),
 (N'Chen', NULL, NULL, 3, 'Pending', '20260102T10:00:00'),
 (N'Ada', 'West', 125.50, 1, 'Paid', '20260103T11:00:00');
SELECT SaleId, Customer, Amount FROM #StudySales ORDER BY SaleId;
```

`decimal(12,2)` has twelve total digits, two fractional; values outside its range fail. `nvarchar(80)` supports Unicode using up to 80 UTF-16 code units; `varchar(10)` uses the chosen collation's code page, not universal Unicode. Collation governs comparisons and sorting. `datetime2(3)` has millisecond fractional precision but **no timezone**; this fixture adopts a UTC convention. Use `datetimeoffset` when an offset must be retained. `IDENTITY` generates numbers with possible gaps; the separate primary key enforces uniqueness. `CHECK` accepts UNKNOWN, so the nullable amount permits NULL; `NOT NULL` is a separate rule.

---

<a id="s2-select"></a>
## 2.1 SELECT Statement

**Simplest Definition:** `SELECT` constructs a result set from expressions and optional table sources.

**How to Explain in an Interview:** I describe SELECT as a projection over a set of qualifying rows. Conceptually, the source and filters are resolved before the output expressions, although the optimizer can reorganize physical work without changing the result. I select named columns to make an application's contract clear and give computed values meaningful aliases. SELECT alone does not guarantee order or uniqueness, and reading under the default isolation level is not automatically a stable snapshot across multiple statements.

**Real-World Analogy or Example:** An invoice summary prints identifiers and totals instead of every internal order attribute.

**Implementation Details:** Uses the root fixture. A computed decimal expression follows SQL Server's precision/scale derivation; cast deliberately for a defined output contract.

```sql
SELECT SaleId, Customer,
       CAST(Amount / NULLIF(Quantity, 0) AS decimal(12,2)) AS UnitAmount
FROM #StudySales
ORDER BY SaleId;
```

NULL amounts propagate. Logical processing is approximately FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → TOP; physical operators need not follow that sequence.

<a id="s2-star"></a>
### SELECT *

**Simplest Definition:** `SELECT *` returns all visible columns from the selected source.

**How to Explain in an Interview:** I use SELECT star for quick exploration of a small disposable table, not as the default application query. It makes output depend on schema changes and can pull large or sensitive columns that the caller never needed. More data increases network traffic and client memory, and it can prevent an otherwise narrow covering index from satisfying the request. When exploring, I still bound the result and provide an explicit ordering so the sample is repeatable.

**Real-World Analogy or Example:** Inspecting one complete demonstration order helps discover fields before designing a narrower customer-facing response.

**Implementation Details:** This is a bounded fixture inspection, not a stable API contract.

```sql
SELECT TOP (2) *
FROM #StudySales
ORDER BY SaleId;
```

The star does not mean “all rows”; that is controlled by predicates and limits. Joined stars can also produce duplicate column names.

<a id="s2-columns"></a>
### SELECT Specific Columns

**Simplest Definition:** An explicit select list returns only the named columns or expressions, in that listed order.

**How to Explain in an Interview:** I prefer explicit projections because they document exactly what a caller consumes. Selecting fewer columns reduces transferred bytes and can enable a covering index, though the actual benefit depends on the execution plan and storage layout. It also avoids accidentally exposing a newly added confidential field through an existing endpoint. Column order in the result follows the select list, but row order remains unspecified unless ORDER BY is present. Schema compatibility still needs deliberate versioning.

**Real-World Analogy or Example:** A shipping list needs the order identifier and customer name, not the amount or payment status.

**Implementation Details:** Qualify columns with a source alias, particularly when adding joins later.

```sql
SELECT s.SaleId, s.Customer
FROM #StudySales AS s
ORDER BY s.SaleId;
```

An explicit projection is not an authorization boundary by itself; permissions or a controlled view must enforce access.

<a id="s2-alias"></a>
### Column Aliases (AS)

**Simplest Definition:** A column alias labels a result column without renaming its stored source.

**How to Explain in an Interview:** I assign aliases when a calculation or database column needs a clearer name in the returned result. The alias is part of the output contract, not a schema change. ORDER BY can usually reference it because ordering is logically later than projection, but WHERE in the same query block cannot. For reuse in filtering, I introduce a derived table or another query layer rather than relying on ambiguous name resolution or copying complicated expressions everywhere.

**Real-World Analogy or Example:** A report calls a per-item calculation “UnitAmount” while the original table still stores total amount and quantity.

**Implementation Details:** Square brackets support spaces, but simple identifiers are easier for clients.

```sql
SELECT SaleId, Customer AS CustomerName,
       CAST(Amount / Quantity AS decimal(12,2)) AS UnitAmount
FROM #StudySales
ORDER BY UnitAmount DESC, SaleId;
```

Do not use string-literal quoting for aliases; it obscures the difference between names and values.

<a id="s2-distinct"></a>
### DISTINCT

**Simplest Definition:** `DISTINCT` removes duplicate combinations of all selected expressions.

**How to Explain in an Interview:** I use DISTINCT when the business question genuinely asks for unique projected values, such as the regions represented in sales. It applies to the complete selected tuple, so adding an identifier usually makes previously duplicate rows different. SQL Server treats NULL values as duplicates for this operation. Deduplication may require sorting or hashing and consume memory, so I do not use it to hide an incorrect join. I first explain why duplicates exist and whether they should be removed.

**Real-World Analogy or Example:** A region filter shows West once even when many sales belong to West.

**Implementation Details:** The fixture yields NULL, East, and West under its collation.

```sql
SELECT DISTINCT Region
FROM #StudySales
ORDER BY Region;
```

Case/accent equivalence depends on collation. A hash or sort can spill to tempdb if its memory grant is insufficient.

<a id="s2-select-top"></a>
### TOP

**Simplest Definition:** `TOP` limits the number or percentage of rows returned by a query.

**How to Explain in an Interview:** I use TOP for a bounded question such as the three highest value sales. Without ORDER BY, SQL Server may return any qualifying rows, not necessarily the earliest inserted ones. Ordering by amount alone still leaves tied rows ambiguous, so I append a unique identifier for a repeatable exact count. WITH TIES expresses a different requirement and can return more rows than requested. A useful ordered index may reduce work, but TOP does not guarantee a cheap execution plan.

**Real-World Analogy or Example:** A dashboard highlights the three biggest sales with a defined tie-breaking policy.

**Implementation Details:** The parameter is typed, and the identifier breaks amount ties.

```sql
DECLARE @Take int = 3;
SELECT TOP (@Take) SaleId, Amount
FROM #StudySales
WHERE Amount IS NOT NULL
ORDER BY Amount DESC, SaleId ASC;
```

Validate a caller-supplied count before use; large limits still produce large responses.

---

<a id="s2-filter"></a>
## 2.2 Filtering Data

**Simplest Definition:** Filtering retains rows whose predicate evaluates to TRUE.

**How to Explain in an Interview:** I translate the business rule into a predicate with explicit parentheses and typed inputs. SQL uses three-valued logic, so a comparison involving NULL is often UNKNOWN rather than false, and WHERE retains only true results. This matters when excluding values or combining optional fields. I also try to leave indexed columns unwrapped in functions so the optimizer can consider an index seek. Parameterization prevents values from becoming executable SQL, but it does not replace input validation or authorization.

**Real-World Analogy or Example:** An operations queue lists only paid West sales above a chosen minimum amount.

**Implementation Details:** Uses the shared fixture; real drivers should bind parameters rather than concatenate input strings.

```sql
DECLARE @Region varchar(10) = 'West', @Minimum decimal(12,2) = 100.00;
SELECT SaleId, Customer, Amount
FROM #StudySales
WHERE Region = @Region AND Amount >= @Minimum AND Status = 'Paid'
ORDER BY SaleId;
```

Parameter types and lengths should match columns to avoid conversions and truncation.

<a id="s2-where"></a>
### WHERE

**Simplest Definition:** `WHERE` filters source rows before grouping and projection in logical query processing.

**How to Explain in an Interview:** I use WHERE to specify which individual rows qualify, not to control their display order. A predicate can be simple or composed, but only TRUE survives; false and unknown are both excluded. Aggregate conditions normally belong in HAVING after grouping. For searchable date ranges I compare the stored column against typed boundaries instead of converting every row to a date. That preserves the intended interval and gives suitable indexes a better chance of being used efficiently.

**Real-World Analogy or Example:** A daily sales list includes every timestamp on January second, including fractional seconds.

**Implementation Details:** Half-open ranges avoid guessing the last representable time of a day.

```sql
DECLARE @Start datetime2(3) = '20260102T00:00:00';
DECLARE @End datetime2(3) = DATEADD(day, 1, @Start);
SELECT SaleId, CreatedAt FROM #StudySales
WHERE CreatedAt >= @Start AND CreatedAt < @End
ORDER BY CreatedAt, SaleId;
```

The fixture's UTC convention must match the boundaries; a user's local calendar day needs timezone-aware boundary conversion.

<a id="s2-and"></a>
### AND

**Simplest Definition:** `AND` requires both combined conditions to be TRUE for a row to pass.

**How to Explain in an Interview:** I use AND to intersect requirements, such as a minimum amount and a paid status. Both predicates must evaluate to true for WHERE to keep the row. FALSE combined with UNKNOWN is false, while TRUE combined with UNKNOWN remains unknown. SQL is declarative, so textual order is not a promise of short-circuit evaluation. I never depend on an earlier predicate to prevent division by zero or a conversion error in a later expression; I make that expression safe itself.

**Real-World Analogy or Example:** A reimbursement requires both manager approval and a qualifying receipt, not just one condition.

**Implementation Details:** `NULLIF` makes the arithmetic safe independently of evaluation order.

```sql
DECLARE @MinUnitAmount decimal(12,2) = 50.00;
SELECT SaleId, Amount, Quantity FROM #StudySales
WHERE Status = 'Paid'
  AND Amount / NULLIF(Quantity, 0) >= @MinUnitAmount
ORDER BY SaleId;
```

The fixture enforces positive quantities; defensive arithmetic remains useful when adapting the query to other sources.

<a id="s2-or"></a>
### OR

**Simplest Definition:** `OR` keeps a row when at least one combined condition is TRUE.

**How to Explain in an Interview:** I use OR when alternative business conditions qualify a row. A true branch is enough even if another branch is unknown, but false combined with unknown remains unknown. AND has higher precedence than OR, which makes parentheses essential when combining a shared restriction with alternatives. OR predicates can also affect selectivity estimates and access paths, so I inspect the plan for important workloads rather than automatically rewriting them as unions and accidentally changing duplicate handling.

**Real-World Analogy or Example:** A queue includes paid sales from either East or West, while still excluding unpaid sales from both.

**Implementation Details:** Parentheses apply the paid requirement to both alternatives.

```sql
DECLARE @First varchar(10) = 'East', @Second varchar(10) = 'West';
SELECT SaleId, Region, Status FROM #StudySales
WHERE Status = 'Paid' AND (Region = @First OR Region = @Second)
ORDER BY SaleId;
```

Without parentheses the second region could qualify regardless of status.

<a id="s2-not"></a>
### NOT

**Simplest Definition:** `NOT` negates a condition, switching TRUE and FALSE while leaving UNKNOWN unchanged.

**How to Explain in an Interview:** I use NOT to express the complement of a known condition, but I check nullable inputs carefully. NOT does not turn an unknown comparison into true, so excluding a region by negation still excludes rows whose region is missing. If missing values should qualify, I state that separately with IS NULL. Parentheses make the scope of negation explicit, and De Morgan's laws help explain compound rules without pretending that SQL has only ordinary two-valued boolean logic.

**Real-World Analogy or Example:** “Not West” and “West is not recorded” are distinct business categories.

**Implementation Details:** This version deliberately includes unknown regions.

```sql
DECLARE @Excluded varchar(10) = 'West';
SELECT SaleId, Region FROM #StudySales
WHERE NOT (Region = @Excluded) OR Region IS NULL
ORDER BY SaleId;
```

Omit the explicit NULL branch only when unknown regions truly should be excluded.

<a id="s2-in"></a>
### IN

**Simplest Definition:** `IN` checks whether a value matches any member of a list or single-column subquery.

**How to Explain in an Interview:** I use IN to express membership more directly than a long chain of equality predicates. Duplicates in the membership source do not multiply output rows, unlike an ordinary join that can match several source records. Types should align to avoid unwanted implicit conversions. If no match exists but a comparison involves NULL, the result can be unknown. For a variable application list, I prefer a table-valued parameter or another typed row source rather than concatenating comma-separated SQL.

**Real-World Analogy or Example:** A sales screen accepts a selected set of regions as membership criteria.

**Implementation Details:** A local table variable models the structure of a typed list; production table-valued parameters require a defined user table type.

```sql
DECLARE @Regions table (Region varchar(10) PRIMARY KEY);
INSERT INTO @Regions (Region) VALUES ('East'), ('West');
SELECT SaleId, Region FROM #StudySales
WHERE Region IN (SELECT Region FROM @Regions)
ORDER BY SaleId;
```

The NULL fixture region does not match these nonnullable members.

<a id="s2-not-in"></a>
### NOT IN

**Simplest Definition:** `NOT IN` excludes matching members, but nullable membership values can make nonmatches UNKNOWN.

**How to Explain in an Interview:** I am especially cautious with NOT IN because one NULL in its input can prevent all otherwise nonmatching rows from passing. SQL cannot prove inequality against an unknown value, so the resulting predicate is unknown rather than true. When expressing an anti-membership rule over nullable data, I usually prefer NOT EXISTS with an explicit equality comparison. That also forces me to decide whether an unknown value on the outer row should count as unmatched or should be excluded separately.

**Real-World Analogy or Example:** An exclusion list with an unreadable entry cannot safely establish that a name is absent.

**Implementation Details:** The safe alternative below intentionally retains unknown outer regions.

```sql
DECLARE @Blocked table (Region varchar(10) NULL);
INSERT INTO @Blocked (Region) VALUES ('West'), (NULL);
SELECT s.SaleId, s.Region FROM #StudySales AS s
WHERE NOT EXISTS
 (SELECT 1 FROM @Blocked AS b WHERE b.Region = s.Region)
ORDER BY s.SaleId;
-- Region NOT IN (SELECT Region FROM @Blocked) returns no rows here.
```

Add `s.Region IS NOT NULL` if unknown outer values must be rejected.

<a id="s2-between"></a>
### BETWEEN

**Simplest Definition:** `BETWEEN` tests an inclusive lower and upper bound.

**How to Explain in an Interview:** I explain BETWEEN as greater than or equal to the lower bound and less than or equal to the upper bound. That works naturally for inclusive numeric business ranges, but it often causes timestamp bugs when the upper input represents midnight at the beginning of a day. I use half-open date intervals instead of inventing an end-of-day timestamp. Reversed boundaries are not automatically swapped, and nullable operands can make the predicate unknown rather than selecting the row.

**Real-World Analogy or Example:** A price band from one hundred through two hundred includes both exact endpoint amounts.

**Implementation Details:** Typed decimal parameters match the amount column.

```sql
DECLARE @Low decimal(12,2) = 100.00, @High decimal(12,2) = 200.00;
SELECT SaleId, Amount FROM #StudySales
WHERE Amount BETWEEN @Low AND @High
ORDER BY Amount, SaleId;
```

Validate `@Low <= @High`; text ranges use collation ordering, not a universal alphabet.

<a id="s2-like"></a>
### LIKE

**Simplest Definition:** `LIKE` compares text with a pattern containing optional wildcard characters.

**How to Explain in an Interview:** I use LIKE for simple pattern matching, such as a name prefix. Percent matches any sequence and underscore matches one character; SQL Server also supports bracket patterns. Parameterization prevents injection, but it does not make wildcard characters literal, so user-entered search text needs an explicit escaping policy. Collation determines case and accent behavior. Prefix patterns may use a suitable index, whereas a leading wildcard commonly requires scanning many values and should not be confused with full-text search.

**Real-World Analogy or Example:** A customer search for names beginning with “A” is different from searching anywhere inside a name.

**Implementation Details:** Escape the escape character first, then SQL Server pattern metacharacters.

```sql
DECLARE @Prefix nvarchar(80) = N'A';
DECLARE @Pattern nvarchar(200) =
 REPLACE(REPLACE(REPLACE(REPLACE(@Prefix, N'~', N'~~'),
 N'%', N'~%'), N'_', N'~_'), N'[', N'~[') + N'%';
SELECT SaleId, Customer FROM #StudySales
WHERE Customer LIKE @Pattern ESCAPE N'~'
ORDER BY Customer, SaleId;
```

The fixture uses case-insensitive, accent-sensitive comparisons; do not assume the server default matches it.

<a id="s2-null"></a>
### IS NULL

**Simplest Definition:** `IS NULL` tests whether a value is missing or unknown.

**How to Explain in an Interview:** I use IS NULL rather than equality to NULL because NULL is a marker for missing information, not an ordinary comparable value. A comparison such as amount equals NULL produces unknown and does not pass WHERE. I also distinguish missing data from zero, an empty string, and a business status such as not applicable. Indexes can contain NULL values, so testing for NULL is not inherently unsearchable. The data model should explain what absence means before the query assigns behavior.

**Real-World Analogy or Example:** A sale awaiting valuation has no known amount, which is not the same as a free sale.

**Implementation Details:** Region and amount are independently nullable in the fixture.

```sql
SELECT SaleId, Customer, Amount
FROM #StudySales
WHERE Amount IS NULL
ORDER BY SaleId;
```

The amount `CHECK` does not reject NULL because UNKNOWN satisfies a check constraint; add `NOT NULL` when absence is forbidden.

<a id="s2-not-null"></a>
### IS NOT NULL

**Simplest Definition:** `IS NOT NULL` tests whether an expression has a known, non-NULL value.

**How to Explain in an Interview:** I use IS NOT NULL when a downstream operation requires an available value, such as exporting only valued sales. It does not prove that the value is positive, meaningful, or valid according to a business rule. Empty text and zero still qualify because they are real values. Replacing NULL with a default merely to test availability loses the distinction between absent data and an actual default value. I preserve that distinction until the application deliberately chooses a presentation fallback.

**Real-World Analogy or Example:** A valuation export includes known amounts, while a separate workflow handles records still awaiting pricing.

**Implementation Details:** This returns stored values without replacing missing amounts.

```sql
SELECT SaleId, Amount
FROM #StudySales
WHERE Amount IS NOT NULL
ORDER BY SaleId;
```

An empty region string also passes `IS NOT NULL`; use a separate normalization or validation rule if it should be rejected.

---

<a id="s2-sort"></a>
## 2.3 Sorting Data

**Simplest Definition:** Sorting establishes the requested presentation order of a result set.

**How to Explain in an Interview:** I treat ordering as an explicit part of the query contract, especially for limits and pagination. Tables and intermediate results have no guaranteed inherent order, even when a clustered index appears to produce a familiar sequence during testing. A sort can use memory and spill to tempdb, while an appropriately ordered index may avoid a separate sorting operator. I choose meaningful business keys first, then add a unique tie breaker whenever the caller needs repeatable positioning among equal values.

**Real-World Analogy or Example:** A work queue prioritizes pending records, then puts earlier sales before later ones.

**Implementation Details:** A CASE expression defines business priority instead of relying on alphabetical status order.

```sql
SELECT SaleId, Status, CreatedAt FROM #StudySales
ORDER BY CASE WHEN Status = 'Pending' THEN 0 ELSE 1 END,
         CreatedAt ASC, SaleId ASC;
```

Computed order expressions may require sorting even when an index supports the underlying timestamp.

<a id="s2-order"></a>
### ORDER BY

**Simplest Definition:** `ORDER BY` specifies the sequence of rows returned by the outer query.

**How to Explain in an Interview:** I use ORDER BY on the final result whenever consumers depend on row sequence. An inner query's ordering generally does not establish an outer query's order, even when the inner query uses ordering to choose TOP rows. I name columns or expressions instead of ordinal positions because select-list changes can silently alter positional sorting. If values tie, a unique key finishes the ordering. Text ordering follows collation, so user expectations about case, accents, and language need explicit consideration.

**Real-World Analogy or Example:** A customer directory sorts by displayed name and then by sale identifier to keep repeated names stable.

**Implementation Details:** NULLs sort low in SQL Server: first for ascending, last for descending.

```sql
SELECT SaleId, Customer, Region
FROM #StudySales
ORDER BY Customer ASC, SaleId ASC;
```

Do not infer a guaranteed sequence from an execution plan without an outer ORDER BY.

<a id="s2-asc"></a>
### ASC

**Simplest Definition:** `ASC` orders values from lower to higher and is the default direction.

**How to Explain in an Interview:** I use ascending order for natural sequences such as the oldest event first or the smallest amount first. SQL Server places NULL before nonnull values in ascending order, which may not match the business meaning of missing information. I can make that policy explicit with a CASE expression while keeping the actual value as the next sort key. Text follows collation rather than raw visual appearance, and equal values still need a tie breaker when repeatability matters to the caller.

**Real-World Analogy or Example:** A valuation review shows low amounts first but defers records with no amount to the end.

**Implementation Details:** The NULL-ranking expression overrides SQL Server's default NULL placement.

```sql
SELECT SaleId, Amount FROM #StudySales
ORDER BY CASE WHEN Amount IS NULL THEN 1 ELSE 0 END ASC,
         Amount ASC, SaleId ASC;
```

Direction applies per expression; it is not inherited from the preceding key.

<a id="s2-desc"></a>
### DESC

**Simplest Definition:** `DESC` orders values from higher to lower.

**How to Explain in an Interview:** I use descending order for newest-first feeds and highest-value rankings. DESC reverses only the expression immediately before it, not every column in the ordering list. SQL Server naturally places NULL last when sorting descending, but equal timestamps or amounts still leave relative positions undefined without another key. An index can sometimes be scanned backward to satisfy an order, though mixed directions and additional predicates affect whether a separate sort is needed. I verify the plan instead of assuming direction alone determines performance.

**Real-World Analogy or Example:** A recent-sales feed presents the latest event first, with the highest identifier first among simultaneous events.

**Implementation Details:** Both keys explicitly use descending order.

```sql
SELECT SaleId, CreatedAt, Customer
FROM #StudySales
ORDER BY CreatedAt DESC, SaleId DESC;
```

This order is deterministic for the current rows, not a frozen view across concurrent modifications.

<a id="s2-multisort"></a>
### Multiple Column Sorting

**Simplest Definition:** Multiple sort keys establish lexicographic order: later keys resolve ties in earlier keys.

**How to Explain in an Interview:** I explain a multicolumn order as sorting into groups by the first key, then ordering within each tied group by the next key. Every key has its own direction. This is important for paginated queries because a nonunique business key alone cannot define stable boundaries. Composite indexes can support useful key sequences, but the leading columns and directions must fit the access pattern. I avoid adding arbitrary columns that change business priority merely to make a plan look simpler.

**Real-World Analogy or Example:** A regional report groups regions alphabetically, ranks amounts within each region, and resolves equal amounts by identifier.

**Implementation Details:** This mixes directions deliberately and ends with the unique primary key.

```sql
SELECT SaleId, Region, Amount FROM #StudySales
ORDER BY Region ASC, Amount DESC, SaleId ASC;
```

A composite order does not group or aggregate rows; all qualifying sale rows remain present.

---

<a id="s2-pagination"></a>
## 2.4 Pagination

**Simplest Definition:** Pagination divides an ordered result into bounded portions for clients.

**How to Explain in an Interview:** I choose pagination based on navigation requirements and data volatility. OFFSET and FETCH support jumping to numbered pages but deep offsets can require processing many skipped rows. Keyset pagination resumes after a known ordered key and often scales better for sequential browsing. Both need a total ordering with a unique tie breaker. Concurrent inserts, deletes, or sort-key changes can shift page membership, so stable traversal may require an explicit consistency strategy rather than assuming a deterministic ORDER BY freezes the underlying data.

**Real-World Analogy or Example:** A browser shows two sales per page instead of downloading every sale and discarding most locally.

**Implementation Details:** SQL Server 2012+ supports OFFSET/FETCH; this section's overall baseline is 2017+.

```sql
DECLARE @PageSize int = 2;
SELECT SaleId, Customer, CreatedAt FROM #StudySales
ORDER BY CreatedAt, SaleId
OFFSET 0 ROWS FETCH NEXT @PageSize ROWS ONLY;
```

Validate page sizes and consider a matching index in a real schema; no index changes are needed for this fixture.

<a id="s2-page-top"></a>
### TOP

**Simplest Definition:** In pagination, `TOP` can fetch the first bounded page or the next keyset window.

**How to Explain in an Interview:** I use TOP with a seek predicate when the caller provides the last key from the previous page. Unlike OFFSET, this does not express a count of rows to discard; it expresses where the next range begins. The continuation predicate must match the ordering exactly, including direction and tie breakers. TOP alone cannot jump reliably to an arbitrary page number. I also validate the requested size and avoid treating an identity value as a guarantee of transaction commit order or gapless numbering.

**Real-World Analogy or Example:** A reader resumes after a saved bookmark rather than recounting all earlier records.

**Implementation Details:** This simple continuation uses only the unique identifier as its ordering key.

```sql
DECLARE @AfterId int = 2, @Take int = 2;
SELECT TOP (@Take) SaleId, Customer
FROM #StudySales
WHERE SaleId > @AfterId
ORDER BY SaleId ASC;
```

Gaps from rolled-back identity allocations do not break this predicate; it searches values, not row positions.

<a id="s2-offset"></a>
### OFFSET

**Simplest Definition:** `OFFSET` skips a specified number of rows in an ordered result.

**How to Explain in an Interview:** I use OFFSET when the interface needs positional navigation, such as page three of a filtered report. It requires ORDER BY and a nonnegative offset. The database may still scan or sort rows before discarding them, so deep pages can be substantially more expensive than early ones. A unique order resolves ties, but concurrent changes before the boundary can still cause duplicates or omissions between requests. I also calculate offsets using a sufficiently wide integer to avoid arithmetic overflow for large page numbers.

**Real-World Analogy or Example:** Opening the second pair of records means skipping the first two in the defined order.

**Implementation Details:** OFFSET alone returns all remaining rows; use FETCH to bound a client response.

```sql
DECLARE @Skip bigint = 2;
SELECT SaleId, Customer FROM #StudySales
ORDER BY SaleId
OFFSET @Skip ROWS;
```

This teaching example has four fixture rows; an unbounded remainder is unsuitable for a large API response.

<a id="s2-fetch"></a>
### FETCH NEXT

**Simplest Definition:** `FETCH NEXT` limits how many rows follow an OFFSET boundary.

**How to Explain in an Interview:** I pair FETCH NEXT with OFFSET to return a controlled page from a deterministic order. The fetch count must be positive, while the offset may be zero. Returning fewer rows than requested can indicate the end of the current result, although concurrent writes mean that is not a permanent guarantee. FETCH limits the response size, not necessarily the database work required to find it. I avoid combining TOP and OFFSET in the same query scope and validate both paging inputs before execution.

**Real-World Analogy or Example:** A page request asks to skip two records and then display at most the next two.

**Implementation Details:** The query is parameterized through typed local variables.

```sql
DECLARE @Skip bigint = 2, @Take int = 2;
SELECT SaleId, Customer FROM #StudySales
ORDER BY SaleId
OFFSET @Skip ROWS FETCH NEXT @Take ROWS ONLY;
```

`FIRST`/`NEXT` and `ROW`/`ROWS` are syntactic alternatives; they do not imply cursor state.

<a id="s2-server-page"></a>
### Server-Side Pagination

**Simplest Definition:** Server-side pagination selects a bounded ordered page in SQL instead of trimming a full dataset in the client.

**How to Explain in an Interview:** I keep filtering, ordering, and limiting on the server so network and client memory scale with page size rather than the full result. For sequential feeds I often use a composite continuation token containing the timestamp and unique identifier. The next-page predicate must use both keys so tied timestamps are neither skipped nor repeated. Tokens also need to preserve filter context and exact timestamp precision. For a truly stable export, I discuss snapshot isolation or materialized membership instead of promising consistency across independent live requests.

**Real-World Analogy or Example:** A sales activity feed continues after the exact last event, including its identifier when event times tie.

**Implementation Details:** Inputs model a continuation token; validate token ownership and filter context at the application boundary.

```sql
DECLARE @AfterTime datetime2(3) = '20260102T10:00:00';
DECLARE @AfterId int = 2, @Take int = 2;
IF @Take < 1 OR @Take > 100
    THROW 50001, 'Page size must be from 1 to 100.', 1;
SELECT TOP (@Take) SaleId, Customer, CreatedAt FROM #StudySales
WHERE CreatedAt > @AfterTime
   OR (CreatedAt = @AfterTime AND SaleId > @AfterId)
ORDER BY CreatedAt, SaleId;
```

Changing a row's ordered timestamp can move it across the bookmark. A real index on `(CreatedAt, SaleId)` may help.

---

<a id="s2-modification"></a>
## 2.5 Data Modification

**Simplest Definition:** Data modification statements insert, update, delete, or copy stored rows.

**How to Explain in an Interview:** I treat a write as a transaction and a business invariant, not just a SQL keyword. In autocommit mode each statement is its own transaction; an explicit transaction groups related statements into one unit. ACID means atomicity, consistency, isolation, and durability, with isolation behavior depending on configuration. Constraints protect declared rules but cannot supply every business rule automatically. I parameterize values, target rows precisely, inspect affected counts, and design error handling so failures do not leave an open or partially completed transaction.

**Real-World Analogy or Example:** Changing a demonstration sale status should either meet the expected condition completely or leave that sale unchanged.

**Implementation Details:** **Write safety:** all following writes target isolated temporary demo objects only. Run transaction snippets with no pre-existing transaction. They roll back changes deliberately; production commits require an explicitly reviewed workflow.

```sql
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #StudySales SET Status = 'Reviewed' WHERE SaleId = 1;
    DECLARE @Changed int = @@ROWCOUNT;
    IF @Changed <> 1
        THROW 50002, 'Expected exactly one demo sale.', 1;
    SELECT SaleId, Status FROM #StudySales WHERE SaleId = 1;
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

Rollbacks do not reclaim identity numbers. Real concurrent workflows may need optimistic concurrency tokens or locking strategies.

<a id="s2-insert"></a>
### INSERT INTO

**Simplest Definition:** `INSERT INTO` adds rows to an existing table according to its schema and constraints.

**How to Explain in an Interview:** I insert using an explicit column list so values cannot silently shift when the schema changes. Defaults apply when a column is omitted or DEFAULT is requested, not when an explicit NULL is supplied. Identity generation is separate from uniqueness enforcement, and rolled-back inserts can leave identity gaps. I use OUTPUT when the application needs generated identifiers. Constraint failures prevent invalid statements from succeeding, but surrounding multi-statement work still requires a deliberate transaction boundary and error-handling policy.

**Real-World Analogy or Example:** Creating a new demo sale supplies business fields while the database generates the identifier and default status.

**Implementation Details:** **Demo write only; rolled back.** Uses the shared fixture and no ambient transaction.

```sql
DECLARE @Customer nvarchar(80) = N'Dina', @Amount decimal(12,2) = 45.00;
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    INSERT INTO #StudySales (Customer, Amount, Quantity, CreatedAt)
    OUTPUT inserted.SaleId, inserted.Status
    VALUES (@Customer, @Amount, 1, SYSUTCDATETIME());
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

OUTPUT results are not proof of commit; callers must handle transaction success separately. Assignment rounds UTC clock precision to `datetime2(3)`.

<a id="s2-insert-many"></a>
### INSERT Multiple Rows

**Simplest Definition:** A multirow `VALUES` constructor inserts several rows with one statement.

**How to Explain in an Interview:** I use a multirow insert for small batches to reduce round trips and express the operation as a set. Every row must match the explicit target columns and compatible data types. The direct VALUES form has a one-thousand-row limit in SQL Server, so larger application batches usually need table-valued parameters, staging, or a bulk mechanism. A statement is atomic, but output order is not a reliable mapping to input order. For generated identifiers, I design an explicit correlation strategy when needed.

**Real-World Analogy or Example:** An intake batch creates two demo orders together rather than sending two independent commands.

**Implementation Details:** **Isolated demo insert; rolled back.** Typed inputs stand in for driver-bound parameters.

```sql
DECLARE @First nvarchar(80) = N'Eli', @Second nvarchar(80) = N'Faye';
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    INSERT INTO #StudySales (Customer, Amount, Quantity, CreatedAt)
    VALUES (@First, 10.00, 1, '20260104T09:00:00'),
           (@Second, 25.00, 2, '20260104T09:01:00');
    SELECT @@ROWCOUNT AS InsertedRows;
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

Mixed expressions in a VALUES column undergo type-precedence rules before target conversion.

<a id="s2-update"></a>
### UPDATE

**Simplest Definition:** `UPDATE` changes column values on rows matching its predicate.

**How to Explain in an Interview:** I make the target predicate as important as the assignment because an omitted WHERE changes every row. For workflows with concurrent writers, I often include the expected prior state or a rowversion token and verify that exactly one row changed. This detects a stale decision rather than overwriting another operation silently. OUTPUT can show before and after values. I keep transactions short because updates take locks and generate log records, and I test the exact predicate on isolated demonstration data first.

**Real-World Analogy or Example:** A pending demo sale becomes paid only if it is still pending when the write occurs.

**Implementation Details:** **Demo update only; rolled back.** The expected-state predicate models optimistic concurrency.

```sql
DECLARE @Id int = 2, @Expected varchar(12) = 'Pending';
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #StudySales SET Status = 'Paid'
    OUTPUT deleted.Status AS BeforeStatus, inserted.Status AS AfterStatus
    WHERE SaleId = @Id AND Status = @Expected;
    IF @@ROWCOUNT <> 1
        THROW 50003, 'Demo sale missing or state changed.', 1;
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

An unchanged assigned value can still count as an affected row; row count alone does not prove a value differed.

<a id="s2-delete"></a>
### DELETE

**Simplest Definition:** `DELETE` removes matching rows while leaving the table definition intact.

**How to Explain in an Interview:** I use DELETE with an explicit, reviewed predicate and expected affected count. Without WHERE it targets the entire table, so I never use an unrestricted production example. Deletes participate in transactions and can be rolled back before commit, but foreign keys, cascades, and triggers may extend their effects. Large deletions can cause blocking and substantial transaction log growth. For operational cleanup I would design bounded batches and a retention policy rather than treating one large statement as automatically safe or cheap.

**Real-World Analogy or Example:** Removing one canceled demonstration sale is like removing one file, not destroying the cabinet.

**Implementation Details:** **Destructive demo only; rollback preserves fixture rows.** No production objects are referenced.

```sql
DECLARE @Id int = 4;
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    DELETE FROM #StudySales
    OUTPUT deleted.SaleId, deleted.Customer
    WHERE SaleId = @Id;
    IF @@ROWCOUNT <> 1
        THROW 50004, 'Expected one demo deletion.', 1;
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

DELETE does not normally reset identity generation; rollback also does not mean previously allocated identifiers become reusable.

<a id="s2-select-into"></a>
### SELECT INTO

**Simplest Definition:** `SELECT INTO` creates a new table from a query's projected columns and rows.

**How to Explain in an Interview:** I use SELECT INTO for a disposable staging snapshot when inferring column definitions is acceptable. It creates a new target rather than filling an existing table, but it does not clone indexes, constraints, or triggers. Identity inheritance has conditions, and expressions or joins can change it, so I inspect the resulting schema instead of assuming a faithful copy. Creation and insertion should be enclosed in an explicit transaction when failure must not leave an empty target behind. Logging behavior depends on context.

**Real-World Analogy or Example:** A temporary paid-sales worksheet copies selected facts, not all the filing rules of the original register.

**Implementation Details:** **Isolated temporary DDL/DML; rolled back.** `#StudyPaidSnapshot` must not already exist. Rollback removes the newly created target.

```sql
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    SELECT SaleId + 0 AS SourceSaleId, Customer, Amount
    INTO #StudyPaidSnapshot
    FROM #StudySales WHERE Status = 'Paid';
    SELECT SourceSaleId, Customer, Amount
    FROM #StudyPaidSnapshot ORDER BY SourceSaleId;
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

The identifier expression deliberately prevents identity inheritance; query ordering would not guarantee insertion/storage order.

<a id="s2-insert-select"></a>
### INSERT INTO SELECT

**Simplest Definition:** `INSERT INTO ... SELECT` copies query results into an already defined target.

**How to Explain in an Interview:** I use INSERT SELECT when the target schema is deliberate and rows should be transformed or filtered in one set-based operation. Source expressions map to target columns by position, not by their aliases, so explicit lists are essential. Existing target constraints remain active, and copying keys may create duplicate-key failures. Repeating the operation is not automatically idempotent. For real ingestion I define a durable business key and concurrency-safe duplicate policy instead of assuming a preliminary existence check alone guarantees uniqueness.

**Real-World Analogy or Example:** A typed export tray accepts only paid-sale identifiers and amounts, rather than inheriting an entire source schema.

**Implementation Details:** **Temporary demo target; transaction rollback removes it.** `#StudySalesExport` must not already exist.

```sql
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    CREATE TABLE #StudySalesExport
    (
        SourceSaleId int PRIMARY KEY,
        Amount decimal(12,2) NOT NULL
    );
    INSERT INTO #StudySalesExport (SourceSaleId, Amount)
    SELECT SaleId, Amount FROM #StudySales
    WHERE Status = 'Paid' AND Amount IS NOT NULL;
    SELECT SourceSaleId, Amount FROM #StudySalesExport ORDER BY SourceSaleId;
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

Unlike SELECT INTO, the explicit target enforces its key and nullability before accepting data.
