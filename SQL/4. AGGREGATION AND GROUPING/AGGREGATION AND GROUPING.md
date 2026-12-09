Notes are prepared by Harshal Dhake

<pre>
<a href="#s4">4. AGGREGATION AND GROUPING</a>
│   │
│   ├── <a href="#s4-1">4.1 Aggregate Functions</a>
│   │   ├── <a href="#s4-1-1">COUNT()</a>
│   │   ├── <a href="#s4-1-2">SUM()</a>
│   │   ├── <a href="#s4-1-3">AVG()</a>
│   │   ├── <a href="#s4-1-4">MIN()</a>
│   │   └── <a href="#s4-1-5">MAX()</a>
│   │
│   ├── <a href="#s4-2">4.2 Grouping</a>
│   │   ├── <a href="#s4-2-1">GROUP BY</a>
│   │   ├── <a href="#s4-2-2">HAVING</a>
│   │   ├── <a href="#s4-2-3">WHERE vs HAVING</a>
│   │   ├── <a href="#s4-2-4">Multiple Column Grouping</a>
│   │   └── <a href="#s4-2-5">Conditional Aggregation</a>
│   │
│   └── <a href="#s4-3">4.3 Advanced Grouping</a>
│       ├── <a href="#s4-3-1">ROLLUP</a>
│       ├── <a href="#s4-3-2">CUBE</a>
│       └── <a href="#s4-3-3">GROUPING SETS</a>
│
</pre>

<a id="s4"></a>
# 4. AGGREGATION AND GROUPING

**Simplest Definition:** Aggregation summarizes rows; grouping determines which rows contribute to each summary.

**How to Explain in an Interview:** I begin an aggregation by defining the input grain and the output grain. If each input row is one sale and the output is one region, grouping deliberately collapses detail. WHERE filters input rows, while HAVING filters the resulting groups. I pay particular attention to missing values, numeric types, and joins that accidentally multiply inputs. Logical SQL processing explains the result, but physical operators such as hash or stream aggregates determine execution costs and may be reordered by the optimizer.

**Real-World Analogy or Example:** A sales ledger becomes a regional scorecard: each receipt contributes once to the relevant region's total.

**Implementation Details:** SQL Server/T-SQL baseline; examples are query text only, not executed or connected to a database. **Every subsequent snippet uses the following shared Sales fixture.** Prepend this fixture to each snippet independently in the **same batch**, without `GO`. `@Sales` is a T-SQL table variable; its scope is the batch. Aggregate concepts and basic `CASE` are portable SQL; `COUNT_BIG`, `DATEFROMPARTS`, table variables, and `N`-prefixed Unicode literal handling are dialect-specific.

```sql
DECLARE @Sales TABLE (
    SaleId int PRIMARY KEY,
    Region nvarchar(20) NULL,
    Channel nvarchar(20) NULL,
    Amount decimal(12,2) NULL,
    SoldAt datetime2(0) NOT NULL
);
INSERT INTO @Sales (SaleId, Region, Channel, Amount, SoldAt)
VALUES
    (1, N'North', N'Web',   100.00, '2026-01-01T09:00:00'),
    (2, N'North', N'Store',  50.00, '2026-01-02T10:00:00'),
    (3, N'South', N'Web',   200.00, '2026-01-03T11:00:00'),
    (4, N'South', N'Web',     NULL, '2026-01-04T12:00:00'),
    (5, NULL,     N'Store',  25.00, '2026-02-01T09:00:00'),
    (6, N'North', N'Web',   -10.00, '2026-02-02T10:00:00'),
    (7, N'North', NULL,       0.00, '2026-02-03T11:00:00');
SELECT COUNT(*) AS SalesRows, SUM(Amount) AS NetAmount FROM @Sales;
```

Fixture expectations: 7 rows, 6 known amounts, net 365.00. Negative amounts model refunds; NULL means unknown, not zero. Queries require no external tables. Table-variable plans are not representative performance benchmarks. Collation governs text equality and grouping. None of these aggregate queries has a guaranteed row order without its own `ORDER BY`.

---

<a id="s4-1"></a>
## 4.1 Aggregate Functions

**Simplest Definition:** Aggregate functions reduce a set of input values to summary values such as a count, sum, or average.

**How to Explain in an Interview:** An aggregate normally returns one value per group, or one summary for the whole input when GROUP BY is absent. COUNT star counts rows, while most expression aggregates ignore NULL inputs. This distinction changes denominators and missing-data interpretation. On an empty ungrouped input, COUNT returns zero while SUM, AVG, MIN, and MAX return NULL. Grouped empty input produces no groups at all. I also inspect return types because integer overflow and integer averaging can silently undermine an otherwise reasonable report design.

**Real-World Analogy or Example:** A cashier separately counts receipts, totals known payments, and calculates the average known payment.

**Implementation Details:** Uses the shared Sales fixture. The second query intentionally produces empty input without changing the table.

```sql
SELECT COUNT(*) AS RowsSeen, COUNT(Amount) AS KnownAmounts,
       SUM(Amount) AS NetAmount, AVG(Amount) AS MeanKnownAmount,
       MIN(Amount) AS SmallestAmount, MAX(Amount) AS LargestAmount
FROM @Sales;
SELECT COUNT(*) AS ZeroRows, SUM(Amount) AS NullSum
FROM @Sales
WHERE SaleId < 0;
```

Known amounts average about 60.833333, not 365/7. Returning zero with `COALESCE` is a business interpretation, not the native empty-sum behavior.

<a id="s4-1-1"></a>
### COUNT()

**Simplest Definition:** `COUNT(*)` counts rows; `COUNT(expression)` counts non-NULL expression values.

**How to Explain in an Interview:** I choose the COUNT form according to the question. COUNT star answers how many rows exist, COUNT amount answers how many amounts are known, and COUNT DISTINCT region answers how many distinct nonmissing regions exist. SQL Server COUNT returns INT, so very large counts need COUNT_BIG. A common outer-join mistake is counting star when I really want matching child rows; I count a nonnullable child key instead. COUNT of a constant such as one is still a row count, not a missing-value test.

**Real-World Analogy or Example:** Seven survey forms may contain only six salary answers and just two distinct named regions.

**Implementation Details:** Uses the shared Sales fixture; results are respectively 7, 6, 2, and 7.

```sql
SELECT COUNT(*) AS SalesRows,
       COUNT(Amount) AS KnownAmounts,
       COUNT(DISTINCT Region) AS NamedRegions,
       COUNT_BIG(*) AS BigSalesRows
FROM @Sales;
```

`COUNT(1)` counts rows because 1 is never NULL. SQL Server does not accept a simple `COUNT(DISTINCT a,b)` for pair counting; use a distinct subquery over both columns.

<a id="s4-1-2"></a>
### SUM()

**Simplest Definition:** `SUM` adds non-NULL numeric values within the input or each group.

**How to Explain in an Interview:** SUM answers an additive question such as net revenue, provided every input row contributes at the intended grain. It ignores NULL rather than treating missing values as known zeroes, and returns NULL when there are no known values. Refunds naturally reduce a signed total. I check the input and result types: SQL Server SUM over INT can overflow, while decimal inputs receive a wider decimal result. SUM DISTINCT removes repeated numeric values, so it is usually not a valid repair for duplicate joins.

**Real-World Analogy or Example:** Two separate fifty-unit receipts must both contribute, even though their amounts happen to be equal.

**Implementation Details:** Uses the shared Sales fixture. SQL Server returns `decimal(38,2)` for `SUM(Amount)` here.

```sql
SELECT SUM(Amount) AS NetAmount,
       SUM(CASE WHEN Amount > 0 THEN Amount ELSE 0 END) AS PositiveAmount,
       SUM(CASE WHEN Amount < 0 THEN Amount ELSE 0 END) AS RefundAmount
FROM @Sales;
```

Results: 365, 375, and −10. Fixed precision still has an upper bound; cast before aggregation when a different input type is required, not after an overflow.

<a id="s4-1-3"></a>
### AVG()

**Simplest Definition:** `AVG` divides the sum of known values by their non-NULL count.

**How to Explain in an Interview:** AVG means average over known inputs, not necessarily average over all rows. Missing amounts are excluded from both numerator and denominator unless I explicitly replace them. In SQL Server, averaging integer inputs returns an integer result, so I cast first when fractional results matter. I also avoid averaging regional averages when regions contain different numbers of observations. The correct overall average uses total sums and counts, or the original detail rows, and empty or entirely missing input needs an explicit reporting policy.

**Real-World Analogy or Example:** Averaging two classrooms' average scores gives each classroom equal weight, not each pupil.

**Implementation Details:** Uses the shared Sales fixture. The two averages deliberately answer different questions.

```sql
SELECT AVG(Amount) AS AverageKnown,
       AVG(COALESCE(Amount, CAST(0 AS decimal(12,2)))) AS MissingAsZero,
       CAST(SUM(Amount) / NULLIF(CAST(COUNT(Amount) AS decimal(19,6)), 0)
            AS decimal(19,6)) AS ExplicitKnownAverage
FROM @Sales;
```

The first is about 60.833333; missing-as-zero is about 52.142857. `NULLIF` protects the manually calculated denominator. Decimal AVG in SQL Server has scale at least six.

<a id="s4-1-4"></a>
### MIN()

**Simplest Definition:** `MIN` returns the smallest non-NULL value according to the expression's ordering rules.

**How to Explain in an Interview:** MIN can find an earliest date, smallest numeric value, or first text value under a collation. It ignores NULL and returns NULL when no known value exists. The key nuance is that it returns a scalar, not the entire row associated with that scalar. Selecting a customer beside a minimum amount therefore needs a separate deterministic row-selection strategy. Multiple independent MIN expressions may come from different rows, and text minima depend on comparison rules rather than a universal alphabetical order.

**Real-World Analogy or Example:** Finding the cheapest ticket price does not identify a unique flight when several flights share that price.

**Implementation Details:** Uses the shared Sales fixture. The first query summarizes; the second retrieves a deterministically selected row.

```sql
SELECT MIN(Amount) AS MinimumAmount, MIN(SoldAt) AS EarliestSale
FROM @Sales;
SELECT TOP (1) SaleId, Region, Amount
FROM @Sales
WHERE Amount IS NOT NULL
ORDER BY Amount ASC, SaleId ASC;
```

The minimum is −10. Filtering NULL matters because SQL Server places NULL before non-NULL in ascending order. `TOP` is T-SQL; the unique key resolves amount ties.

<a id="s4-1-5"></a>
### MAX()

**Simplest Definition:** `MAX` returns the greatest non-NULL value according to the expression's comparison rules.

**How to Explain in an Interview:** MAX is appropriate for the latest timestamp or largest value in a group, but it does not identify the rest of the winning row. A maximum timestamp and maximum identifier can belong to different records. If I need the latest complete record, I use an ordered row-selection pattern with a tie-breaker. For text, collation determines which value sorts last. I also never use MAX identifier plus one as a concurrent key generator, because two sessions can calculate the same next value.

**Real-World Analogy or Example:** The highest exam score and the alphabetically last student name do not necessarily describe the same student.

**Implementation Details:** Uses the shared Sales fixture; the explicit collation makes the text comparison rule visible.

```sql
SELECT MAX(Amount) AS HighestAmount, MAX(SoldAt) AS LatestSale,
       MAX(Region COLLATE Latin1_General_100_CS_AS) AS LastRegionByCollation
FROM @Sales;
SELECT TOP (1) SaleId, Region, SoldAt
FROM @Sales
ORDER BY SoldAt DESC, SaleId DESC;
```

The latest row is 7, while the maximum amount belongs to row 3. Grouped maxima do not automatically preserve source-row relationships.

---

<a id="s4-2"></a>
## 4.2 Grouping

**Simplest Definition:** Grouping partitions input rows by key values and produces summaries at that key's grain.

**How to Explain in an Interview:** I use grouping when the output needs one row per distinct combination of attributes rather than one row per input record. Every selected expression must either be grouped or aggregated under SQL Server's rules. NULL grouping keys are collected together, even though ordinary NULL equality is UNKNOWN. Text grouping follows collation, which may combine differently cased names. I define the intended grain before choosing aggregates, because summing after a one-to-many join can double-count values while still producing plausible-looking grouped results.

**Real-World Analogy or Example:** Sorting receipts into regional envelopes changes the report from individual transactions to one summary per envelope.

**Implementation Details:** Uses the shared Sales fixture; the missing-region row forms its own group.

```sql
SELECT Region, COUNT(*) AS SalesRows, SUM(Amount) AS NetAmount
FROM @Sales
GROUP BY Region
ORDER BY CASE WHEN Region IS NULL THEN 1 ELSE 0 END, Region;
```

Expected regional totals: North 140, South 200, missing region 25. Grouping does not imply sorted output. Hash aggregation needs memory for groups; stream aggregation needs suitable input order.

<a id="s4-2-1"></a>
### GROUP BY

**Simplest Definition:** `GROUP BY` specifies the expressions whose equal grouping values define each summary row.

**How to Explain in an Interview:** GROUP BY changes result granularity by collecting rows with the same grouping values. If I group by region, I cannot also select an arbitrary sale identifier without defining how to summarize or select it. In SQL Server a SELECT alias is generally unavailable in the same query's GROUP BY, so repeated expressions or a prior query layer are useful. Grouping NULL values together is intentional SQL behavior. The optimizer may implement grouping with a hash or ordered stream independently of the query's logical meaning.

**Real-World Analogy or Example:** A regional envelope contains many receipt identifiers; its label cannot truthfully show one arbitrary receipt as the region's identifier.

**Implementation Details:** Uses the shared Sales fixture. A CTE gives a derived grouping expression a name before aggregation.

```sql
;WITH SalesByDay AS (
    SELECT CAST(SoldAt AS date) AS SaleDay, Amount
    FROM @Sales
)
SELECT SaleDay, COUNT(*) AS SaleCount, SUM(Amount) AS NetAmount
FROM SalesByDay
GROUP BY SaleDay
ORDER BY SaleDay;
```

Converting in a grouping expression is not the same as converting an indexed column in a search predicate. Large distinct-group counts can increase memory needs and cause spills.

<a id="s4-2-2"></a>
### HAVING

**Simplest Definition:** `HAVING` filters groups according to group keys or aggregate conditions.

**How to Explain in an Interview:** HAVING answers questions about completed groups, such as regions whose net sales exceed a threshold. WHERE cannot directly test SUM for the same query level because its logical filtering happens before grouping. I put ordinary row eligibility in WHERE and aggregate eligibility in HAVING to make intent clear. NULL conditions still use three-valued logic, so an all-missing group's sum may not pass a numeric comparison. SQL Server also permits HAVING without GROUP BY, treating the input as one implicit group.

**Real-World Analogy or Example:** After totaling each regional envelope, management keeps only envelopes whose totals meet the target.

**Implementation Details:** Uses the shared Sales fixture; threshold is a typed variable, not concatenated SQL.

```sql
DECLARE @minimumNet decimal(12,2) = 150.00;
SELECT Region, COUNT(*) AS SalesRows, SUM(Amount) AS NetAmount
FROM @Sales
GROUP BY Region
HAVING SUM(Amount) >= @minimumNet
ORDER BY Region;
```

Only South qualifies with 200. Referencing `NetAmount` directly in this HAVING is not valid at the same SQL Server query level; use the aggregate or a later query layer.

<a id="s4-2-3"></a>
### WHERE vs HAVING

**Simplest Definition:** `WHERE` filters individual input rows; `HAVING` filters aggregated groups.

**How to Explain in an Interview:** WHERE and HAVING can change the answer in different ways. Removing refunds before summing computes positive sales, while keeping refunds and filtering groups afterward computes net sales. I use WHERE for date ranges and row-level conditions, then HAVING for requirements on totals or counts. Logical processing gives that interpretation even if the optimizer safely pushes a predicate earlier in the physical plan. For searchable timestamps I prefer typed half-open ranges over wrapping every column value in a date-conversion function.

**Real-World Analogy or Example:** Excluding returned receipts before totaling a drawer is different from totaling all receipts and rejecting drawers with low net revenue.

**Implementation Details:** Uses the shared Sales fixture. Both queries consider January and February; their handling of refunds differs.

```sql
DECLARE @start datetime2(0) = '2026-01-01T00:00:00';
DECLARE @end datetime2(0) = '2026-03-01T00:00:00';
SELECT Region, SUM(Amount) AS PositiveSales
FROM @Sales
WHERE SoldAt >= @start AND SoldAt < @end AND Amount > 0
GROUP BY Region
HAVING SUM(Amount) >= 145.00
ORDER BY Region;
SELECT Region, SUM(Amount) AS NetSales
FROM @Sales
WHERE SoldAt >= @start AND SoldAt < @end
GROUP BY Region
HAVING SUM(Amount) >= 145.00
ORDER BY Region;
```

North passes the first query at 150 but fails the second at 140. Range predicates can support indexes on permanent tables; this fixture does not demonstrate a guaranteed seek.

<a id="s4-2-4"></a>
### Multiple Column Grouping

**Simplest Definition:** Grouping multiple columns produces one group per distinct combination, not separate independent summaries for each column.

**How to Explain in an Interview:** When I group by region and channel, each region-channel combination is an output grain. This is different from one report by region and another by channel; those require separate grouping sets or queries. Missing values participate in combination grouping, and text comparison follows the relevant collations. Adding another key usually increases the number of groups and can significantly change the report. I never concatenate keys to simulate combinations, because delimiters, NULL handling, and collation can create collisions or unexpected equivalences.

**Real-World Analogy or Example:** A regional office keeps separate Web and Store envelopes rather than one regional total and one unrelated channel total.

**Implementation Details:** Uses the shared Sales fixture; keys remain separate typed values.

```sql
SELECT Region, Channel, COUNT(*) AS SalesRows, SUM(Amount) AS NetAmount
FROM @Sales
GROUP BY Region, Channel
ORDER BY
    CASE WHEN Region IS NULL THEN 1 ELSE 0 END, Region,
    CASE WHEN Channel IS NULL THEN 1 ELSE 0 END, Channel;
```

North/Web totals 90, North/Store 50, and North/missing-channel 0. The South/Web group has two rows but only one known amount. Grouping-key order does not sort output.

<a id="s4-2-5"></a>
### Conditional Aggregation

**Simplest Definition:** Conditional aggregation uses expressions such as `CASE` inside aggregates to compute several filtered measures together.

**How to Explain in an Interview:** Conditional aggregation gives me multiple measures at the same output grain without separate grouped queries for every condition. I commonly use SUM CASE for totals and COUNT CASE for qualifying row counts. The ELSE clause matters: COUNT counts every non-NULL expression, so ELSE zero would count nonqualifying rows too. Missing amounts require a distinct policy from missing categories. Conditions may overlap, meaning the resulting measures are not automatically additive partitions, and I verify that labels accurately describe what each measure includes.

**Real-World Analogy or Example:** One cashier pass can tally Web receipt counts and known Web amounts in separate boxes on the same form.

**Implementation Details:** Uses the shared Sales fixture. `CASE` is portable; SQL Server does not support PostgreSQL's aggregate `FILTER` syntax.

```sql
SELECT Region,
       COUNT(CASE WHEN Channel = N'Web' THEN 1 END) AS WebRows,
       COUNT(CASE WHEN Channel = N'Web' THEN Amount END) AS KnownWebAmounts,
       SUM(CASE WHEN Channel = N'Web' THEN Amount
                ELSE CAST(0 AS decimal(12,2)) END) AS WebAmount,
       COUNT(CASE WHEN Channel IS NULL THEN 1 END) AS UnknownChannelRows
FROM @Sales
GROUP BY Region
ORDER BY Region;
```

South has two Web rows but one known Web amount. No `ELSE` means NULL. A group's conditional sum can still be NULL if all contributing expressions are NULL.

---

<a id="s4-3"></a>
## 4.3 Advanced Grouping

**Simplest Definition:** Advanced grouping computes detail summaries, subtotals, and totals for multiple grains in one query.

**How to Explain in an Interview:** ROLLUP, CUBE, and GROUPING SETS describe multiple aggregation levels without manually repeating nearly identical queries. ROLLUP follows a hierarchy, CUBE includes every subset of dimensions, and GROUPING SETS lists exactly the grains I want. Subtotal placeholders appear as NULL, so I use GROUPING metadata to distinguish them from genuinely missing data. These are standard SQL features supported by SQL Server, not identical features on every engine. More grouping levels increase output and resource demands, and results still need explicit ordering.

**Real-World Analogy or Example:** A sales workbook can include region-channel pages, region summaries, and an overall cover-sheet total.

**Implementation Details:** Uses the shared Sales fixture. `GROUPING(Region)` is 1 only for the generated overall grouping row.

```sql
SELECT Region, GROUPING(Region) AS IsAllRegions, SUM(Amount) AS NetAmount
FROM @Sales
GROUP BY GROUPING SETS ((Region), ())
ORDER BY GROUPING(Region), Region;
```

Both a real NULL region and a grand total appear, distinguished by metadata. Physical plans may share work but are not guaranteed to use one scan or one aggregate operator.

<a id="s4-3-1"></a>
### ROLLUP

**Simplest Definition:** `ROLLUP` generates hierarchical grouping sets by successively removing trailing grouping keys, including the grand total.

**How to Explain in an Interview:** ROLLUP suits hierarchical reports such as region, then channel within region, then the overall total. For two keys it returns the full pair, the first key alone, and the empty grouping set. Key order therefore matters: reversing the list produces a different subtotal level. Real missing keys can look identical to generated subtotal NULLs, so I preserve GROUPING or GROUPING_ID in the result. Consumers must also avoid summing detail and subtotal rows together, because that double-counts the same underlying facts.

**Real-World Analogy or Example:** A regional binder totals each channel section, then the region, then the complete company's binder.

**Implementation Details:** Uses the shared Sales fixture. Codes for this argument order: 0 = pair, 1 = region subtotal, 3 = grand total.

```sql
SELECT Region, Channel,
       GROUPING(Region) AS AllRegions,
       GROUPING(Channel) AS AllChannels,
       GROUPING_ID(Region, Channel) AS GroupingLevel,
       SUM(Amount) AS NetAmount
FROM @Sales
GROUP BY ROLLUP (Region, Channel)
ORDER BY GROUPING(Region), Region, GROUPING(Channel), Channel;
```

Equivalent sets are `(Region,Channel)`, `(Region)`, `()`. The fixture produces 9 rows. A real missing channel at level 0 is not a region subtotal at level 1.

<a id="s4-3-2"></a>
### CUBE

**Simplest Definition:** `CUBE` computes aggregates for every subset of the listed grouping dimensions.

**How to Explain in an Interview:** CUBE is useful for cross-dimensional analysis when I need totals by every combination of selected dimensions. With region and channel, it includes pair summaries, region-only summaries, channel-only summaries, and an overall total. The number of grouping sets grows exponentially with the dimension count, so I do not apply it casually to a wide report. GROUPING_ID identifies the level, and the client must keep levels separate. Missing source values and generated subtotal markers still require explicit distinction rather than a blanket NULL label replacement.

**Real-World Analogy or Example:** A pivot workbook offers every view: by office, by sales channel, by both, and for the entire business.

**Implementation Details:** Uses the shared Sales fixture. There are four grouping sets for two dimensions, not necessarily four result rows.

```sql
SELECT Region, Channel, GROUPING_ID(Region, Channel) AS GroupingLevel,
       COUNT(*) AS SalesRows, SUM(Amount) AS NetAmount
FROM @Sales
GROUP BY CUBE (Region, Channel)
ORDER BY GROUPING_ID(Region, Channel), Region, Channel;
```

The fixture produces 12 rows. Codes are 0 pair, 1 region-only, 2 channel-only, 3 total; the rightmost argument supplies the low bit. Increasing dimensions increases work, memory demand, and possible spill risk.

<a id="s4-3-3"></a>
### GROUPING SETS

**Simplest Definition:** `GROUPING SETS` explicitly lists the distinct grouping grains a query should compute.

**How to Explain in an Interview:** GROUPING SETS is my choice when required report grains do not match a complete hierarchy or every possible dimension subset. I name exactly the grouping combinations and include an empty set when I need a grand total. It can replace repeated aggregation queries while keeping a shared filtering definition. It does not imply final order or guaranteed physical work sharing. I retain grouping metadata so downstream code understands each row's grain and never combines a subtotal with its contributing detail as if they were independent facts.

**Real-World Analogy or Example:** Management requests only a regional report, a channel report, and one overall total, not a full matrix.

**Implementation Details:** Uses the shared Sales fixture. Labels inspect grouping metadata before handling real missing values.

```sql
SELECT
    CASE WHEN GROUPING(Region) = 1 THEN N'[All regions]'
         WHEN Region IS NULL THEN N'[Unknown region]' ELSE Region END AS RegionLabel,
    CASE WHEN GROUPING(Channel) = 1 THEN N'[All channels]'
         WHEN Channel IS NULL THEN N'[Unknown channel]' ELSE Channel END AS ChannelLabel,
    GROUPING_ID(Region, Channel) AS GroupingLevel,
    SUM(Amount) AS NetAmount
FROM @Sales
GROUP BY GROUPING SETS ((Region), (Channel), ())
ORDER BY GROUPING_ID(Region, Channel), RegionLabel, ChannelLabel;
```

The fixture produces 7 rows and no pair-level summaries. Keep the numeric grouping code for machines; display labels can collide with real business text. Avoid repeating equivalent sets unless duplicate result levels are intentional.
