Notes are prepared by Harshal Dhake

<pre>
<a href="#s11">11. WINDOW FUNCTIONS (ADVANCED)</a>
│   │
│   ├── <a href="#s11-ranking">11.1 Ranking Functions</a>
│   │   ├── <a href="#s11-row-number">ROW_NUMBER()</a>
│   │   ├── <a href="#s11-rank">RANK()</a>
│   │   ├── <a href="#s11-dense-rank">DENSE_RANK()</a>
│   │   └── <a href="#s11-ntile">NTILE()</a>
│   │
│   ├── <a href="#s11-analytical">11.2 Analytical Functions</a>
│   │   ├── <a href="#s11-lag">LAG()</a>
│   │   ├── <a href="#s11-lead">LEAD()</a>
│   │   ├── <a href="#s11-first">FIRST_VALUE()</a>
│   │   └── <a href="#s11-last">LAST_VALUE()</a>
│   │
│   ├── <a href="#s11-aggregation">11.3 Window Aggregation</a>
│   │   ├── <a href="#s11-over">OVER()</a>
│   │   ├── <a href="#s11-partition">PARTITION BY</a>
│   │   ├── <a href="#s11-order">ORDER BY</a>
│   │   ├── <a href="#s11-rows">ROWS BETWEEN</a>
│   │   ├── <a href="#s11-running">Running Totals</a>
│   │   └── <a href="#s11-moving">Moving Averages</a>
│   │
│   └── <a href="#s11-reporting">11.4 Advanced Query Operations</a>
│       ├── <a href="#s11-pivot">PIVOT</a>
│       ├── <a href="#s11-unpivot">UNPIVOT</a>
│       ├── <a href="#s11-dynamic-pivot">Dynamic PIVOT</a>
│       └── <a href="#s11-advanced-reports">Advanced Reporting Queries</a>
│
</pre>

<a id="s11"></a>
# 11. WINDOW FUNCTIONS (ADVANCED)

**Simplest Definition:** Window functions calculate across related rows while preserving each row; advanced reporting also reshapes and summarizes those rows.

**How to Explain in an Interview:** I use window functions when a report needs detail rows alongside comparisons, rankings, or cumulative measures. Unlike GROUP BY, they do not collapse each partition into one row. I specify the partition, logical order, and frame according to the business meaning, then choose a final display order separately. Ties and default frames are common correctness traps. For wide reports, I may add pivoting after establishing the right grain. I validate results on duplicate dates, tied amounts, and boundary rows before considering performance.

**Real-World Analogy or Example:** A sales ledger shows each sale, its regional share, and its running position without replacing the ledger with a single regional total.

**Implementation Details:** One-time shared fixture in a disposable study database. All objects use isolated `Notes11`. Window examples require SQL Server 2012+; this file's overall baseline is SQL Server 2017+ with compatibility level 140+ because Dynamic PIVOT uses `STRING_AGG`. No newer `IGNORE NULLS` syntax is assumed. `GO` is an SSMS/sqlcmd batch separator; API clients split it themselves.

```sql
IF SCHEMA_ID(N'Notes11') IS NULL EXEC(N'CREATE SCHEMA Notes11');
GO
CREATE TABLE Notes11.Sale (
    SaleId int NOT NULL PRIMARY KEY,
    Region nvarchar(20) NOT NULL,
    Rep nvarchar(30) NOT NULL,
    SaleDate date NOT NULL,
    Amount decimal(12,2) NOT NULL CHECK (Amount >= 0)
);
INSERT Notes11.Sale VALUES
    (1, N'East', N'Ada',  '20251231', 100),
    (2, N'East', N'Ada',  '20260101', 100),
    (3, N'East', N'Lin',  '20260101', 200),
    (4, N'East', N'Lin',  '20260103',  50),
    (5, N'West', N'Noah', '20260101',  80),
    (6, N'West', N'Noah', '20260102', 120),
    (7, N'West', N'Mira', '20260103', 120),
    (8, N'West', N'Mira', '20260104', 160);
SELECT SaleId, Region, Amount,
       SUM(Amount) OVER (PARTITION BY Region) AS RegionalTotal
FROM Notes11.Sale ORDER BY Region, SaleDate, SaleId;
```

Fixtures intentionally contain date and amount ties. Sorts, spools, and large frames may require memory or spill to tempdb; inspect actual plans on realistic volumes rather than inferring cost from concise syntax.

---

<a id="s11-ranking"></a>
## 11.1 Ranking Functions

**Simplest Definition:** Ranking functions assign positions or groups within an ordered partition of rows.

**How to Explain in an Interview:** I choose a ranking function based on the treatment of ties and the question being asked. ROW_NUMBER assigns a unique sequence, RANK gives tied rows the same rank with gaps, DENSE_RANK removes those gaps, and NTILE distributes rows into roughly equal buckets. The window ORDER BY defines ranking, not final presentation. Adding a unique tie-breaker makes row sequencing predictable, but adding it to RANK can accidentally eliminate business ties. I therefore distinguish ordering for deterministic selection from ordering that defines equality.

**Real-World Analogy or Example:** A sales competition may award shared second place, while a paged work queue needs exactly one first, second, and third row.

**Implementation Details:** Two functions answer different questions on the same regional data.

```sql
SELECT SaleId, Region, Amount,
       ROW_NUMBER() OVER (
           PARTITION BY Region ORDER BY Amount DESC, SaleId
       ) AS QueuePosition,
       RANK() OVER (
           PARTITION BY Region ORDER BY Amount DESC
       ) AS AmountRank
FROM Notes11.Sale
ORDER BY Region, QueuePosition;
```

Ranking functions do not accept a `ROWS`/`RANGE` frame. Ordered partitions often require a sort unless an appropriate access path supplies order.

<a id="s11-row-number"></a>
### ROW_NUMBER()

**Simplest Definition:** `ROW_NUMBER()` assigns consecutive distinct numbers starting at one inside each ordered partition.

**How to Explain in an Interview:** I use ROW_NUMBER when I need exactly one row per position, such as selecting the latest record per customer or choosing a fixed number of rows per group. The ordering must include a stable unique tie-breaker when repeatable selection matters. Otherwise tied ordering values can be assigned different numbers across executions. I compute the number in a CTE or subquery and filter outside it because window results are not available in the same query's WHERE clause. The sequence is query-derived, not a stored identity.

**Real-World Analogy or Example:** A dashboard selects the single most recent sale in each region, breaking same-day ties by sale identifier.

**Implementation Details:** The outer filter selects one row per region without modifying data.

```sql
WITH Numbered AS (
    SELECT SaleId, Region, SaleDate, Amount,
           ROW_NUMBER() OVER (
               PARTITION BY Region ORDER BY SaleDate DESC, SaleId DESC
           ) AS rn
    FROM Notes11.Sale
)
SELECT SaleId, Region, SaleDate, Amount
FROM Numbered WHERE rn = 1 ORDER BY Region;
```

`ROW_NUMBER` returns `bigint`. Filtering to `rn <= 3` means at most three rows, not all rows tied at the third distinct amount.

<a id="s11-rank"></a>
### RANK()

**Simplest Definition:** `RANK()` gives peers the same rank and leaves gaps after ties.

**How to Explain in an Interview:** I use RANK when competition-style positions are meaningful. If two rows tie for second place, both receive rank two and the next receives rank four. Peers are determined by the complete window ORDER BY list, so adding a unique identifier there changes the business rule by breaking ties. I keep display tie-breakers in the final ORDER BY instead. Filtering to a maximum rank can return more rows than that number because ties are included, which should be part of the report contract.

**Real-World Analogy or Example:** Two West sales of 120 share second place behind 160; the sale of 80 is fourth, not third.

**Implementation Details:** The CTE permits filtering on the derived rank.

```sql
WITH Ranked AS (
    SELECT SaleId, Region, Amount,
           RANK() OVER (PARTITION BY Region ORDER BY Amount DESC) AS AmountRank
    FROM Notes11.Sale
)
SELECT SaleId, Region, Amount, AmountRank
FROM Ranked
WHERE AmountRank <= 2
ORDER BY Region, AmountRank, SaleId;
```

West returns three sales. The final `SaleId` ordering only stabilizes display; it intentionally does not alter rank peer groups.

<a id="s11-dense-rank"></a>
### DENSE_RANK()

**Simplest Definition:** `DENSE_RANK()` gives peers the same rank and numbers distinct ordered values without gaps.

**How to Explain in an Interview:** I use DENSE_RANK when the requirement refers to distinct value levels rather than physical row positions. For example, the top three distinct sale amounts per region should include every sale at those levels, even when earlier levels contain ties. Unlike RANK, the next distinct value advances by one regardless of how many peers preceded it. I preserve the intended equality definition in the window ORDER BY and apply separate display tie-breakers outside. This can produce more than three rows and should be explained to report consumers.

**Real-World Analogy or Example:** West's amount levels are 160, 120, and 80; the two sales at 120 belong to the same second level.

**Implementation Details:** Selects the top two distinct amount levels, not exactly two sales.

```sql
WITH Levels AS (
    SELECT SaleId, Region, Amount,
           DENSE_RANK() OVER (
               PARTITION BY Region ORDER BY Amount DESC
           ) AS AmountLevel
    FROM Notes11.Sale
)
SELECT SaleId, Region, Amount, AmountLevel
FROM Levels WHERE AmountLevel <= 2
ORDER BY Region, AmountLevel, SaleId;
```

For East, amounts 200 and 100 qualify, including both 100 rows. Do not confuse dense ranks with percentiles or equal-size buckets.

<a id="s11-ntile"></a>
### NTILE()

**Simplest Definition:** `NTILE(n)` assigns ordered rows to up to n buckets whose sizes differ by at most one.

**How to Explain in an Interview:** I use NTILE for row-count-based segmentation, such as dividing customers into approximately equal-sized score groups. Larger buckets appear first when the row count is not divisible by the requested bucket count. It does not preserve equal-value peer groups, so tied scores can fall into different buckets. I add a stable ordering key when reproducible assignment matters and explain that this is not an exact percentile calculation. If there are fewer rows than buckets, some bucket numbers simply do not appear in the result.

**Real-World Analogy or Example:** Divide a region's sales into a high and low half for workload review, even if a tied amount straddles the boundary.

**Implementation Details:** West's tied 120 values split between its two equal-size buckets.

```sql
SELECT SaleId, Region, Amount,
       NTILE(2) OVER (
           PARTITION BY Region ORDER BY Amount DESC, SaleId
       ) AS ReviewHalf
FROM Notes11.Sale
ORDER BY Region, ReviewHalf, Amount DESC, SaleId;
```

Bucket count must be a positive integer expression. Use ranking or explicit business thresholds when equal amounts must always remain in the same segment.

---

<a id="s11-analytical"></a>
## 11.2 Analytical Functions

**Simplest Definition:** Analytical window functions retrieve neighboring or boundary values while retaining each detail row.

**How to Explain in an Interview:** I use analytical functions to compare a row with an earlier, later, first, or last row in a defined sequence. The partition determines which rows can be related, and the ordering must match the business chronology. LAG and LEAD use row offsets, not calendar intervals, while FIRST_VALUE and LAST_VALUE depend on their window frames. I explicitly handle boundaries and ties, because a missing prior row differs from a prior row whose value is null. A deterministic sequence is essential for trustworthy comparisons.

**Real-World Analogy or Example:** A sales ledger displays the previous sale's amount beside the current one so reviewers can spot sudden changes.

**Implementation Details:** The first row in each region intentionally has no previous sale.

```sql
WITH Sequenced AS (
    SELECT SaleId, Region, SaleDate, Amount,
           LAG(Amount) OVER (
               PARTITION BY Region ORDER BY SaleDate, SaleId
           ) AS PreviousAmount
    FROM Notes11.Sale
)
SELECT SaleId, Region, Amount, PreviousAmount,
       Amount - PreviousAmount AS ChangeFromPrevious
FROM Sequenced ORDER BY Region, SaleDate, SaleId;
```

This compares sale events, not daily totals. Aggregate to the desired time grain before applying offsets when the business asks for day-over-day comparisons.

<a id="s11-lag"></a>
### LAG()

**Simplest Definition:** `LAG()` retrieves a value from a preceding row at a specified offset within an ordered partition.

**How to Explain in an Interview:** I use LAG for previous-event comparisons without writing a self-join. Its offset counts rows in the window sequence, not elapsed days or identifiers. The first row normally receives null, or a supplied default when the offset is outside the partition. That default does not replace a null value found in an existing prior row. I order by a timestamp plus a unique tie-breaker when events can share time values. If the requirement is previous calendar day, I first establish a complete daily series.

**Real-World Analogy or Example:** Compare a sale to the preceding regional sale, even when both occurred on the same date.

**Implementation Details:** Both amount and date are offset using the same stable sequence.

```sql
SELECT SaleId, Region, SaleDate, Amount,
       LAG(Amount, 1) OVER (
           PARTITION BY Region ORDER BY SaleDate, SaleId
       ) AS PreviousAmount,
       LAG(SaleDate, 1) OVER (
           PARTITION BY Region ORDER BY SaleDate, SaleId
       ) AS PreviousSaleDate
FROM Notes11.Sale
ORDER BY Region, SaleDate, SaleId;
```

LAG does not take a frame clause. The baseline respects nulls; SQL Server 2022's optional `IGNORE NULLS` is a separate, version-specific feature not used here.

<a id="s11-lead"></a>
### LEAD()

**Simplest Definition:** `LEAD()` retrieves a value from a later row at a specified offset within an ordered partition.

**How to Explain in an Interview:** I use LEAD when a row needs information about its next event, such as the next status-change time or next purchase date. It avoids a self-join while preserving detail rows. The last row has no successor and receives null unless an out-of-range default is provided. I do not substitute today's date automatically, because that changes an unknown future boundary into a business assumption. As with LAG, offsets count ordered rows and require explicit tie-breaking when events share the same ordering value.

**Real-World Analogy or Example:** A regional sales review measures the gap until the next sale, leaving the final observed sale's future gap unknown.

**Implementation Details:** Same-day East sales correctly have a zero-day gap.

```sql
WITH NextSale AS (
    SELECT SaleId, Region, SaleDate,
           LEAD(SaleDate) OVER (
               PARTITION BY Region ORDER BY SaleDate, SaleId
           ) AS NextSaleDate
    FROM Notes11.Sale
)
SELECT SaleId, Region, SaleDate, NextSaleDate,
       DATEDIFF(day, SaleDate, NextSaleDate) AS DaysUntilNext
FROM NextSale ORDER BY Region, SaleDate, SaleId;
```

`DATEDIFF(day, ...)` counts date boundaries, not exact 24-hour durations when timestamps are used. Do not infer missing calendar rows from a one-row offset.

<a id="s11-first"></a>
### FIRST_VALUE()

**Simplest Definition:** `FIRST_VALUE()` returns the expression from the first row in the current window frame.

**How to Explain in an Interview:** I use FIRST_VALUE to compare each row with a sequence baseline, such as the first observed sale in a region. The phrase first only has meaning after specifying the window order. Ties need a deterministic tie-breaker when different peer rows can supply different values. I normally state a frame explicitly so readers can see that the intended baseline covers the partition rather than relying on defaults. FIRST_VALUE is not the same as MIN, because it returns the value associated with the first ordered row.

**Real-World Analogy or Example:** A report compares every regional sale amount with that region's earliest sale, not necessarily its smallest sale.

**Implementation Details:** Full-partition frame makes the baseline intention explicit.

```sql
SELECT SaleId, Region, SaleDate, Amount,
       FIRST_VALUE(Amount) OVER (
           PARTITION BY Region ORDER BY SaleDate, SaleId
           ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
       ) AS FirstObservedAmount
FROM Notes11.Sale
ORDER BY Region, SaleDate, SaleId;
```

For this ordering, the default frame would still include the first row, but an explicit frame documents intent. Nulls are respected on this baseline.

<a id="s11-last"></a>
### LAST_VALUE()

**Simplest Definition:** `LAST_VALUE()` returns the expression from the last row in the current frame, which is not necessarily the partition's last row.

**How to Explain in an Interview:** I am especially careful with LAST_VALUE because its default ordered frame usually ends at the current row's peer group. That often returns the current value or a tied peer's value, not the last value in the partition. For a full-period closing value, I explicitly extend the frame to UNBOUNDED FOLLOWING and provide a stable order. This can require looking ahead and buffering more work. I distinguish last observed value from maximum value, because chronology and magnitude answer different business questions.

**Real-World Analogy or Example:** Every row in a regional report shows the final observed sale amount as the closing reference, even for earlier dates.

**Implementation Details:** Compare current-frame behavior with the intended full-partition closing value.

```sql
SELECT SaleId, Region, SaleDate, Amount,
       LAST_VALUE(Amount) OVER (
           PARTITION BY Region ORDER BY SaleDate, SaleId
       ) AS DefaultFrameValue,
       LAST_VALUE(Amount) OVER (
           PARTITION BY Region ORDER BY SaleDate, SaleId
           ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
       ) AS ClosingAmount
FROM Notes11.Sale
ORDER BY Region, SaleDate, SaleId;
```

With the unique order here, the default value is the current amount. Ordering only by date would create peer groups on duplicate dates.

---

<a id="s11-aggregation"></a>
## 11.3 Window Aggregation

**Simplest Definition:** A window aggregate computes totals, counts, or averages across a defined window without collapsing detail rows.

**How to Explain in an Interview:** I use window aggregation when a row needs both its own values and a group-level measure, such as a sale's percentage of regional revenue. A partition-wide aggregate needs no window order, while a cumulative measure does. Once ordering appears, the default frame may become a cumulative RANGE frame, so I specify ROWS when row-by-row accumulation is intended. I also choose numeric types deliberately to avoid integer division or overflow. Multiple window definitions may introduce extra sorts, making actual-plan inspection important for large reports.

**Real-World Analogy or Example:** Each invoice line displays its own amount and its share of the regional total without a separate summary join.

**Implementation Details:** `NULLIF` gives an undefined percentage for a hypothetical all-zero region rather than a divide-by-zero error.

```sql
SELECT SaleId, Region, Amount,
       SUM(Amount) OVER (PARTITION BY Region) AS RegionAmount,
       CAST(100.0 * Amount /
            NULLIF(SUM(Amount) OVER (PARTITION BY Region), 0)
            AS decimal(9,2)) AS RegionPercent
FROM Notes11.Sale
ORDER BY Region, SaleId;
```

Rounded percentages may not sum to exactly 100. Windowed distinct aggregates such as `COUNT(DISTINCT Rep) OVER (...)` are not supported by SQL Server; use an appropriate grouped relation instead.

<a id="s11-over"></a>
### OVER()

**Simplest Definition:** `OVER` defines the rows, order, and optional frame used by a window function.

**How to Explain in an Interview:** I read an OVER clause as three separate choices: partition membership, logical ordering, and frame boundaries. Without PARTITION BY, all qualifying rows form one partition. Without an ordering requirement, an aggregate such as SUM over empty parentheses covers the full input relation while preserving rows. Ranking functions require an order, but not every window function accepts a frame. These calculations operate after the query's filtering and grouping stages, so a report's denominator changes if the input rows are filtered before the window is computed.

**Real-World Analogy or Example:** A sale can show its share of the entire selected reporting period rather than its share of all historical sales.

**Implementation Details:** Here the total includes only 2026 sales because filtering occurs before the window.

```sql
SELECT SaleId, Region, SaleDate, Amount,
       SUM(Amount) OVER () AS SelectedPeriodTotal,
       COUNT_BIG(*) OVER () AS SelectedPeriodSaleCount
FROM Notes11.Sale
WHERE SaleDate >= '20260101' AND SaleDate < '20270101'
ORDER BY SaleId;
```

Use an inner query to compute an all-history denominator before an outer display filter if that is the actual requirement. Empty input still produces no detail rows.

<a id="s11-partition"></a>
### PARTITION BY

**Simplest Definition:** `PARTITION BY` divides window input into independent groups without merging their rows.

**How to Explain in an Interview:** I use PARTITION BY to restart a window calculation for each logical group, such as region or customer. Unlike GROUP BY, it keeps every qualifying detail row. Several expressions can define the partition, which is useful when totals should reset for each region and year. I check the intended grain carefully because leaving out a partition key can mix unrelated periods. Null partition values group together, so nullable dimensions can create an unexpected shared bucket. Filtering still determines which rows are available before partitioning.

**Real-World Analogy or Example:** A regional sales total resets in January instead of carrying the previous year's sales into the current year's figure.

**Implementation Details:** The fixture contains one East sale in 2025 to expose the year boundary.

```sql
SELECT SaleId, Region, YEAR(SaleDate) AS SalesYear, Amount,
       SUM(Amount) OVER (
           PARTITION BY Region, YEAR(SaleDate)
       ) AS RegionYearTotal
FROM Notes11.Sale
ORDER BY Region, SalesYear, SaleId;
```

The expression groups calendar years, not fiscal years. Using `YEAR` in partitioning is semantically valid; separate sargable range predicates should be used for efficient date filtering.

<a id="s11-order"></a>
### ORDER BY

**Simplest Definition:** Window `ORDER BY` defines calculation sequence or peers; the query's final `ORDER BY` defines display order.

**How to Explain in an Interview:** I distinguish the ordering inside OVER from the ordering of the final result. The inner ordering decides previous rows, ranks, or cumulative progress, but SQL Server can return those calculated rows in any presentation order unless the outer query requests one. Ties also affect semantics: ranking treats equal ordered values as peers, and a default RANGE frame includes all current peers. A unique tie-breaker is appropriate for event sequencing but can destroy intentional ties in ranking, so I add it only where the requirement calls for it.

**Real-World Analogy or Example:** Revenue accumulates chronologically, while a reviewer displays the most recent sales first.

**Implementation Details:** Calculation order and output order are intentionally different.

```sql
SELECT SaleId, Region, SaleDate, Amount,
       SUM(Amount) OVER (
           PARTITION BY Region ORDER BY SaleDate, SaleId
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS ChronologicalTotal
FROM Notes11.Sale
ORDER BY Region, SaleDate DESC, SaleId DESC;
```

The highest cumulative total can appear first. Do not depend on insertion order, clustered index order, or a window sort as a substitute for final presentation ordering.

<a id="s11-rows"></a>
### ROWS BETWEEN

**Simplest Definition:** `ROWS BETWEEN` defines frame boundaries by physical row positions in the window's logical sequence.

**How to Explain in an Interview:** I use ROWS when the frame should contain a specific number of observations or accumulate one ordered row at a time. RANGE instead groups peers according to ordering values; with an ordered aggregate's default frame, rows sharing the current ordering value are included together. A bounded ROWS frame at the partition edge naturally contains fewer rows. I add a deterministic ordering key when the identity of those observations matters. SQL Server's RANGE syntax also has limitations, so I do not assume interval-based date frames from other database products are available.

**Real-World Analogy or Example:** A running ledger advances sale by sale, whereas a date-peer total advances all same-day sales together.

**Implementation Details:** East's two January 1 sales reveal the difference.

```sql
SELECT SaleId, Region, SaleDate, Amount,
       SUM(Amount) OVER (
           PARTITION BY Region ORDER BY SaleDate, SaleId
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS ByIndividualSale,
       SUM(Amount) OVER (
           PARTITION BY Region ORDER BY SaleDate
           RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS ThroughEntireDate
FROM Notes11.Sale
ORDER BY Region, SaleDate, SaleId;
```

For frame-capable ordered aggregates, omitted frame defaults to `RANGE UNBOUNDED PRECEDING ... CURRENT ROW`. SQL Server does not support a numeric date-offset `RANGE 6 PRECEDING`.

<a id="s11-running"></a>
### Running Totals

**Simplest Definition:** A running total accumulates values from the start of a sequence through each current row.

**How to Explain in an Interview:** I implement running totals with SUM over an explicit ordered ROWS frame, choosing where the accumulation resets through PARTITION BY. A stable tie-breaker gives each event a predictable cumulative value. I also decide whether filtering should exclude earlier history or only hide it after calculation; those produce different opening balances. For daily totals, I aggregate to daily grain before accumulating. Compared with repeated correlated sums, the window form is usually clearer and can avoid repeated work, although sorting and memory still matter.

**Real-World Analogy or Example:** A 2026 dashboard displays cumulative regional revenue including the opening balance from December 2025.

**Implementation Details:** Compute before the outer date filter to retain prior history.

```sql
WITH Ledger AS (
    SELECT SaleId, Region, SaleDate, Amount,
           SUM(Amount) OVER (
               PARTITION BY Region ORDER BY SaleDate, SaleId
               ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
           ) AS AllHistoryRunningTotal
    FROM Notes11.Sale
)
SELECT SaleId, Region, SaleDate, Amount, AllHistoryRunningTotal
FROM Ledger
WHERE SaleDate >= '20260101'
ORDER BY Region, SaleDate, SaleId;
```

Moving the filter into the CTE would reset the opening balance. An index on `(Region, SaleDate, SaleId)` including Amount may help, but should be justified with plans and write costs.

<a id="s11-moving"></a>
### Moving Averages

**Simplest Definition:** A moving average calculates an average over a frame that advances with each observation.

**How to Explain in an Interview:** I define the moving window before choosing syntax. A three-observation average is not the same as a three-day average when dates have gaps or multiple events. ROWS BETWEEN two preceding and current row covers up to three observations and naturally produces shorter windows at the start. If only complete windows should appear, I also count the observations. AVG ignores nulls, so missing values require an explicit policy. For calendar-day smoothing, I first construct daily grain and decide whether missing days mean zero or unknown.

**Real-World Analogy or Example:** A sales analyst smooths the most recent three sale events but suppresses the first two incomplete windows in each region.

**Implementation Details:** The fixture's non-null Amount means row count and contributing-value count coincide.

```sql
WITH Smoothed AS (
    SELECT SaleId, Region, SaleDate, Amount,
           AVG(Amount) OVER (
               PARTITION BY Region ORDER BY SaleDate, SaleId
               ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
           ) AS AverageOfThree,
           COUNT(*) OVER (
               PARTITION BY Region ORDER BY SaleDate, SaleId
               ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
           ) AS WindowSize
    FROM Notes11.Sale
)
SELECT SaleId, Region, Amount,
       CASE WHEN WindowSize = 3 THEN AverageOfThree END AS CompleteWindowAverage
FROM Smoothed ORDER BY Region, SaleDate, SaleId;
```

For nullable Amount, count Amount rather than rows if completeness means three known amounts. Cast integer input before `AVG` when fractional precision is required.

---

<a id="s11-reporting"></a>
## 11.4 Advanced Query Operations

**Simplest Definition:** Advanced reporting combines reshaping, aggregation, and analytic stages while preserving a clearly defined grain.

**How to Explain in an Interview:** I build advanced reports as a sequence of transformations with an explicit row grain at every stage. I first filter and aggregate the source, then calculate comparisons or rankings, and only then reshape columns if the presentation requires it. This avoids common mistakes such as ranking raw transactions when the business asks for top representatives. I also separate missing values from zeros and define date boundaries precisely. PIVOT is one presentation option, while conditional aggregation is often easier to extend with several measures.

**Real-World Analogy or Example:** A regional dashboard first totals annual sales and only afterward places each year in a separate display column.

**Implementation Details:** Conditional aggregation provides a static alternative to PIVOT and explicitly turns missing year contributions into zero.

```sql
SELECT Region,
       SUM(CASE WHEN SaleDate >= '20250101' AND SaleDate < '20260101'
                THEN Amount ELSE 0 END) AS Sales2025,
       SUM(CASE WHEN SaleDate >= '20260101' AND SaleDate < '20270101'
                THEN Amount ELSE 0 END) AS Sales2026
FROM Notes11.Sale
WHERE SaleDate >= '20250101' AND SaleDate < '20270101'
GROUP BY Region
ORDER BY Region;
```

No region row appears if it has no source sales at all; drive from a region dimension for that requirement. Time boundaries are calendar-year assumptions.

<a id="s11-pivot"></a>
### PIVOT

**Simplest Definition:** `PIVOT` aggregates row values and exposes selected category values as named columns.

**How to Explain in an Interview:** I use PIVOT when a fixed set of categories should become columns, such as annual totals in a regional report. The aggregate resolves multiple source rows for each group and category. I project only the intended grouping columns, category, and measure into the source because extra columns become implicit grouping keys and can unexpectedly multiply rows. The output column list is static SQL syntax, not a parameterized value list. Missing combinations yield null, and I convert them to zero only when that matches the business meaning.

**Real-World Analogy or Example:** A regional sales ledger becomes a cross-tab with one column for 2025 and another for 2026.

**Implementation Details:** The source excludes SaleId and Rep so the output grain remains one row per region.

```sql
SELECT Region, COALESCE([2025], 0) AS Sales2025,
       COALESCE([2026], 0) AS Sales2026
FROM (
    SELECT Region, YEAR(SaleDate) AS SalesYear, Amount
    FROM Notes11.Sale
    WHERE SaleDate >= '20250101' AND SaleDate < '20270101'
) AS SourceSales
PIVOT (
    SUM(Amount) FOR SalesYear IN ([2025], [2026])
) AS AnnualSales
ORDER BY Region;
```

Static identifiers are bracket-quoted literals. Filters on user-supplied values must remain parameters when this pattern is embedded in dynamic SQL.

<a id="s11-unpivot"></a>
### UNPIVOT

**Simplest Definition:** `UNPIVOT` turns selected columns into category-and-value rows.

**How to Explain in an Interview:** I use UNPIVOT to normalize a wide reporting or import shape into a row-oriented structure that is easier to filter, join, and aggregate. The source columns must have compatible types, and the generated category contains column names rather than business values inferred from elsewhere. SQL Server UNPIVOT omits null-valued source cells, which matters when missing observations must be retained. It is not a true inverse of PIVOT after aggregation has combined rows. CROSS APPLY with VALUES is a useful alternative when explicit null preservation or richer mappings are needed.

**Real-World Analogy or Example:** A spreadsheet with separate yearly total columns becomes a sequence of region-year-amount rows for another reporting stage.

**Implementation Details:** West's unknown 2025 cell is intentionally omitted.

```sql
WITH Wide AS (
    SELECT N'East' AS Region,
           CAST(100 AS decimal(12,2)) AS Y2025,
           CAST(350 AS decimal(12,2)) AS Y2026
    UNION ALL
    SELECT N'West', CAST(NULL AS decimal(12,2)), CAST(480 AS decimal(12,2))
)
SELECT Region, YearColumn, Amount
FROM Wide
UNPIVOT (Amount FOR YearColumn IN (Y2025, Y2026)) AS LongForm
ORDER BY Region, YearColumn;
```

There are three output rows, not four. Cast wide columns to a consistent type before unpivoting; map `Y2025` to an actual year explicitly if needed downstream.

<a id="s11-dynamic-pivot"></a>
### Dynamic PIVOT

**Simplest Definition:** Dynamic PIVOT constructs an approved, safely quoted category-column list at runtime while parameterizing data filters.

**How to Explain in an Interview:** I use a dynamic pivot only when the output categories cannot be fixed in advance and the caller can handle a changing result schema. Category names become identifiers, so I derive them from controlled data, validate their domain, and quote each with QUOTENAME. Filter values remain typed sp_executesql parameters instead of being concatenated into the SQL. I handle the empty-category case and define column ordering explicitly. Identifier quoting prevents malformed names, but it does not make concatenated predicates or arbitrary SQL fragments safe.

**Real-World Analogy or Example:** A report automatically adds columns for the years present in a requested date range without accepting raw SQL from its user.

**Implementation Details:** SQL Server 2017+ `STRING_AGG`; four-digit years derived from typed dates are bounded trusted identifiers. Both metadata discovery and execution use the same value filters.

```sql
DECLARE @FromDate date = '20250101', @ToDate date = '20270101';
IF @FromDate IS NULL OR @ToDate IS NULL OR @FromDate >= @ToDate
    THROW 51020, 'Invalid report interval.', 1;
DECLARE @Columns nvarchar(max), @Sql nvarchar(max);
SELECT @Columns =
    STRING_AGG(CAST(QUOTENAME(YearLabel) AS nvarchar(max)), N',')
        WITHIN GROUP (ORDER BY YearLabel)
FROM (
    SELECT DISTINCT CONVERT(nvarchar(4), YEAR(SaleDate)) AS YearLabel
    FROM Notes11.Sale
    WHERE SaleDate >= @FromDate AND SaleDate < @ToDate
) AS AllowedYears;
IF @Columns IS NULL THROW 51021, 'No report categories.', 1;
SET @Sql = N'
SELECT Region, ' + @Columns + N'
FROM (
    SELECT Region, CONVERT(nvarchar(4), YEAR(SaleDate)) AS YearLabel, Amount
    FROM Notes11.Sale
    WHERE SaleDate >= @FromDate AND SaleDate < @ToDate
) AS s
PIVOT (SUM(Amount) FOR YearLabel IN (' + @Columns + N')) AS p
ORDER BY Region;';
EXEC sys.sp_executesql @Sql, N'@FromDate date, @ToDate date',
    @FromDate = @FromDate, @ToDate = @ToDate;
```

The cast to `nvarchar(max)` avoids a fixed-length `STRING_AGG` result limit. For arbitrary labels, reject over-128-character identifiers before `QUOTENAME`, and bound category count. Discovery and execution can see different committed data; use an appropriate consistent snapshot or staged source when schema/data consistency must be guaranteed.

<a id="s11-advanced-reports"></a>
### Advanced Reporting Queries

**Simplest Definition:** Advanced reports combine grain-aware aggregation, ranking, comparisons, and clear business rules into a reproducible result.

**How to Explain in an Interview:** I design an advanced report by defining its grain, period, tie policy, and denominator before writing SQL. I separate aggregation from window calculation so rankings operate on the intended entities rather than raw transactions. I then filter computed window values in an outer query and apply a final presentation order. I test totals against independent reconciliations and inspect plans for sorts, memory grants, and spills. Consistent isolation matters for reports spanning several statements, and parameterized date ranges keep the query both safer and easier to optimize.

**Real-World Analogy or Example:** A regional performance report ranks representatives by 2026 revenue and shows each representative's percentage of their region's total.

**Implementation Details:** Aggregate first to region-representative grain, then calculate regional rank and share before selecting winners.

```sql
DECLARE @FromDate date = '20260101', @ToDate date = '20270101';
WITH RepTotals AS (
    SELECT Region, Rep, SUM(Amount) AS Revenue
    FROM Notes11.Sale
    WHERE SaleDate >= @FromDate AND SaleDate < @ToDate
    GROUP BY Region, Rep
), Scored AS (
    SELECT Region, Rep, Revenue,
           DENSE_RANK() OVER (
               PARTITION BY Region ORDER BY Revenue DESC
           ) AS RevenueRank,
           SUM(Revenue) OVER (PARTITION BY Region) AS RegionRevenue
    FROM RepTotals
)
SELECT Region, Rep, Revenue, RevenueRank,
       CAST(100.0 * Revenue / NULLIF(RegionRevenue, 0)
            AS decimal(9,2)) AS RegionPercent
FROM Scored WHERE RevenueRank = 1
ORDER BY Region, Rep;
```

Tied winners all appear. The denominator includes all representatives because filtering winners happens afterward. This is a teaching-sized report, not a full fiscal-calendar, currency-conversion, or row-security implementation.
