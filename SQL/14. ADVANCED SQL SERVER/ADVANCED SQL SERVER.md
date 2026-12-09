Notes are prepared by Harshal Dhake

<pre>
<a href="#s14">14. ADVANCED SQL SERVER</a>
│   │
│   ├── <a href="#s14-temporary">14.1 Temporary Data</a>
│   │   ├── <a href="#s14-local">Local Temporary Tables</a>
│   │   ├── <a href="#s14-global">Global Temporary Tables</a>
│   │   ├── <a href="#s14-variables">Table Variables</a>
│   │   ├── <a href="#s14-cte">CTE vs Temp Table</a>
│   │   └── <a href="#s14-tempdb">TempDB</a>
│   │
│   ├── <a href="#s14-querying">14.2 Advanced Querying</a>
│   │   ├── <a href="#s14-merge">MERGE</a>
│   │   ├── <a href="#s14-output">OUTPUT Clause</a>
│   │   ├── <a href="#s14-dynamic">Dynamic SQL</a>
│   │   ├── <a href="#s14-recursive">Recursive Queries</a>
│   │   ├── <a href="#s14-json">JSON</a>
</pre>

<a id="s14"></a>
# 14. ADVANCED SQL SERVER

**Simplest Definition:** Advanced SQL Server techniques combine intermediate data, richer querying, and careful statement semantics to solve multi-step data problems.

**How to Explain in an Interview:** I choose advanced features to make a concrete operation clearer or more efficient, not to make SQL look sophisticated. Temporary storage can improve reuse and estimates, dynamic SQL can express changing query shapes, and JSON can bridge relational data with document payloads. Each feature has scope, version, concurrency, and error-handling implications. I establish those prerequisites before comparing alternatives and preserve constraints and NULL semantics throughout. A teaching example demonstrates a mechanism, while production use still requires workload testing, permissions, and a documented transaction boundary.

**Real-World Analogy or Example:** A stock-import pipeline stages validated quantities, applies changes, and produces a machine-readable result.

**Implementation Details:** **All examples are isolated teaching scripts and have not been executed.** SQL Server/T-SQL; no database options are changed. This tree is intentionally truncated at the existing JSON node. Only the original 13 nodes are preserved; no unseen continuation is invented or claimed covered.

Shared fixture: create once in an isolated disposable session; root-dependent examples below use these exact local tables. Examples modify fixture data, so recreate a fresh session for independent comparisons.

```sql
CREATE TABLE #Inventory
(
    ProductId int NOT NULL PRIMARY KEY,
    ProductName nvarchar(60) NOT NULL,
    Qty int NOT NULL CHECK (Qty >= 0)
);
CREATE TABLE #Incoming
(
    ProductId int NOT NULL PRIMARY KEY,
    ProductName nvarchar(60) NOT NULL,
    Qty int NOT NULL CHECK (Qty >= 0)
);
INSERT #Inventory VALUES (1, N'Notebook', 10), (2, N'Pencil', 30);
INSERT #Incoming VALUES (1, N'Notebook', 12), (3, N'Eraser', 8);
SELECT ProductId, ProductName, Qty FROM #Incoming ORDER BY ProductId;
```

---

<a id="s14-temporary"></a>
## 14.1 Temporary Data

**Simplest Definition:** Temporary data structures retain intermediate rows for a session, scope, statement, or coordinated shared lifetime.

**How to Explain in an Interview:** I choose temporary storage by reuse, row volume, scope, and plan quality. A local temporary table supports indexes and statistics and can separate a complex pipeline into measured phases. A table variable is convenient for small scoped sets, but it does not gain ordinary column statistics just because newer versions support deferred compilation. A CTE is a statement expression, not automatically a stored result. Global temporary tables cross session boundaries and therefore introduce naming, security, and lifetime coordination concerns that local staging often avoids.

**Real-World Analogy or Example:** A stock reconciliation uses a private workbench to stage only the products needing changes.

**Implementation Details:** Uses the root fixture. Define the table explicitly to control types and constraints; the primary key provides both integrity and an access path. Materialization costs writes and TempDB space.

```sql
CREATE TABLE #ChangedProducts
(
    ProductId int NOT NULL PRIMARY KEY,
    NewQty int NOT NULL
);
INSERT #ChangedProducts (ProductId, NewQty)
SELECT i.ProductId, i.Qty
FROM #Incoming AS i
LEFT JOIN #Inventory AS p ON p.ProductId = i.ProductId
WHERE p.ProductId IS NULL OR p.Qty <> i.Qty;
SELECT ProductId, NewQty FROM #ChangedProducts ORDER BY ProductId;
DROP TABLE #ChangedProducts;
```

<a id="s14-local"></a>
### Local Temporary Tables

**Simplest Definition:** A local temporary table uses a `#` name and is visible in its session and qualifying nested scopes.

**How to Explain in an Interview:** Local temporary tables are useful when a result must be reused, indexed, or given a compilation boundary with better cardinality information. SQL Server stores them in TempDB and distinguishes identical visible names across sessions internally. A table created inside a stored procedure normally disappears when that procedure finishes, while one created by a caller can be visible to nested procedures or dynamic SQL. Statistics and recompilation behavior depend on version and workload. I drop no-longer-needed objects and avoid assuming every temporary-table plan will automatically be optimal.

**Real-World Analogy or Example:** Each analyst gets a private tray named Work even though several analysts use the same label.

**Implementation Details:** `sp_executesql` can consume a temp table created in the outer scope. Conversely, a local temp table created only inside that dynamic batch normally does not survive for outer use.

```sql
CREATE TABLE #Work (ProductId int NOT NULL PRIMARY KEY, Qty int NOT NULL);
INSERT #Work SELECT ProductId, Qty FROM #Inventory WHERE Qty < 20;
EXEC sys.sp_executesql
    N'SELECT ProductId, Qty FROM #Work WHERE Qty < @Limit;',
    N'@Limit int', @Limit = 15;
DROP TABLE #Work;
```

<a id="s14-global"></a>
### Global Temporary Tables

**Simplest Definition:** A global temporary table uses a `##` name and can be accessed by other sessions within its supported platform scope.

**How to Explain in an Interview:** Global temporary tables can coordinate simple cross-session demonstrations, but they are rarely my first choice for application staging. Their shared names can collide, their contents can be visible beyond the creator, and their lifetime depends on the creating session and active references. Under default behavior, the object is removed after the creator ends and other active references finish. Platform and configuration can affect scope and cleanup. For durable or secure coordination I usually prefer explicitly permissioned permanent staging with operation identifiers and managed retention.

**Real-World Analogy or Example:** A shared noticeboard allows another session to read results, but needs an owner and a cleanup agreement.

**Implementation Details:** SQL Server instance-scoped lab example; some platforms scope globals differently. In a disposable environment, first ensure the unique lab name is free. The existence guard avoids deliberately deleting someone else's object, but does not itself solve concurrent creation races.

```sql
-- Creator session only; do not run concurrently with another creator.
IF OBJECT_ID('tempdb..##StudyNotes14Handoff') IS NOT NULL
    THROW 50200, 'Global lab name is already in use.', 1;
CREATE TABLE ##StudyNotes14Handoff (RunId int NOT NULL, ResultCount int NOT NULL);
INSERT ##StudyNotes14Handoff VALUES (1, 2);
-- Reader session, while creator remains connected:
SELECT RunId, ResultCount FROM ##StudyNotes14Handoff WHERE RunId = 1;
-- Creator, only after the reader finishes:
DROP TABLE ##StudyNotes14Handoff;
```

<a id="s14-variables"></a>
### Table Variables

**Simplest Definition:** A table variable is a scoped tabular variable, generally backed by TempDB rather than guaranteed to remain in memory.

**How to Explain in an Interview:** Table variables are convenient for small intermediate sets with a clear batch or procedure lifetime. They support declared keys and some indexing options, but ordinary column distribution statistics are absent. SQL Server 2019 with compatibility level 150 can defer compilation of eligible statements until the variable is populated, improving the initial row-count estimate. That does not provide histograms or remove later parameter sensitivity. Older behavior often estimates very few rows, so I test larger joins carefully instead of assuming table variables are always faster than temporary tables.

**Real-World Analogy or Example:** A short checklist of product IDs is suitable; a huge skewed staging set may need a temporary table's statistics.

**Implementation Details:** Batch-scoped variable cannot be referenced directly by a separate dynamic SQL batch. Standard table variables do not behave exactly like temp tables on user rollback; do not use them as interchangeable transactional staging. Memory-optimized table types are a separate feature.

```sql
DECLARE @Selected TABLE
(
    ProductId int NOT NULL PRIMARY KEY,
    Qty int NOT NULL
);
INSERT @Selected (ProductId, Qty)
SELECT ProductId, Qty FROM #Inventory WHERE Qty < 20;
SELECT p.ProductName, s.Qty
FROM @Selected AS s
JOIN #Inventory AS p ON p.ProductId = s.ProductId;
```

<a id="s14-cte"></a>
### CTE vs Temp Table

**Simplest Definition:** A CTE names a query expression for one statement; a temp table explicitly materializes rows for later statements.

**How to Explain in an Interview:** I use a CTE to make one query readable or express recursion, not to promise caching. The optimizer can inline or transform it, and multiple references can repeat work unless the chosen plan introduces reuse such as a spool. A temporary table establishes a real intermediate result, can have indexes and statistics, and can improve later estimates. That costs TempDB writes and extra statements and may prevent useful cross-boundary optimization. I compare actual plans and reuse needs rather than assuming either form is universally faster.

**Real-World Analogy or Example:** A CTE is a reusable description inside one instruction; a temp table is a tray of already assembled rows.

**Implementation Details:** First query consumes its CTE immediately. Second explicitly materializes a result for multiple consumers. There is no guarantee of CTE materialization or of an optimization win from staging.

```sql
;WITH LowStock AS
(
    SELECT ProductId, Qty FROM #Inventory WHERE Qty < 20
)
SELECT ProductId, Qty FROM LowStock ORDER BY ProductId;

SELECT ProductId, Qty INTO #LowStock
FROM #Inventory WHERE Qty < 20;
CREATE UNIQUE CLUSTERED INDEX CX_LowStock ON #LowStock(ProductId);
SELECT COUNT_BIG(*) AS ProductCount FROM #LowStock;
SELECT ProductId, Qty FROM #LowStock ORDER BY ProductId;
DROP TABLE #LowStock;
```

<a id="s14-tempdb"></a>
### TempDB

**Simplest Definition:** TempDB is SQL Server's shared workspace for temporary objects and many internal operations such as spills and traditional row-version storage.

**How to Explain in an Interview:** TempDB serves all sessions, so temporary tables are only one source of its workload. Sorts, hashes, spools, and row versions can consume space, and long-running transactions can delay version cleanup. Row-version location depends on engine version and ADR configuration, so I verify whether user-database persistent version storage is involved. I distinguish capacity growth, I/O latency, allocation contention, and query spills before recommending changes. Reducing unnecessary intermediate data or fixing a bad memory estimate can help more directly than blindly changing file counts or server settings.

**Real-World Analogy or Example:** A shared workshop can fill with both users' work trays and hidden machinery's overflow.

**Implementation Details:** Read-only SQL Server space inspection; no files, DBCC settings, or database options are altered. Values are page counts converted using 8-KB pages. Memory grants and spills should be correlated with plans.

```sql
SELECT
    SUM(user_object_reserved_page_count) * 8.0 / 1024 AS UserObjectMB,
    SUM(internal_object_reserved_page_count) * 8.0 / 1024 AS InternalObjectMB,
    SUM(version_store_reserved_page_count) * 8.0 / 1024 AS VersionStoreMB,
    SUM(unallocated_extent_page_count) * 8.0 / 1024 AS FreeMB
FROM tempdb.sys.dm_db_file_space_usage;
```

Permissions and available diagnostics vary by engine version. This reports traditional TempDB allocation, not every possible persistent version store.

---

<a id="s14-querying"></a>
## 14.2 Advanced Querying

**Simplest Definition:** Advanced querying combines richer T-SQL constructs to reconcile, capture, generate, or traverse data safely.

**How to Explain in an Interview:** I treat advanced query constructs as tools with precise semantics rather than shortcuts around design. Set-based reconciliation must define unique matching keys and concurrent-writer behavior. OUTPUT can capture changed rows but does not prove a later commit. Dynamic SQL must separate values from command structure. Recursive queries need termination, and JSON parsing requires validation and explicit typing. I choose the simplest construct that preserves correctness and remains diagnosable, then check engine-version support and the execution plan before adopting it for a large workload.

**Real-World Analogy or Example:** A stock reconciliation first previews changes, then applies them under a separately defined transaction contract.

**Implementation Details:** Read-only preview using the shared fixture. `FULL OUTER JOIN` keeps both new and missing products visible; absent input does not automatically mean a product should be deleted.

```sql
SELECT COALESCE(p.ProductId, i.ProductId) AS ProductId,
       p.Qty AS CurrentQty, i.Qty AS IncomingQty,
       CASE WHEN p.ProductId IS NULL THEN 'INSERT'
            WHEN i.ProductId IS NULL THEN 'NOT_IN_FEED'
            WHEN p.Qty <> i.Qty THEN 'UPDATE'
            ELSE 'UNCHANGED' END AS ProposedAction
FROM #Inventory AS p
FULL OUTER JOIN #Incoming AS i ON i.ProductId = p.ProductId;
```

<a id="s14-merge"></a>
### MERGE

**Simplest Definition:** MERGE matches a source with a target and can conditionally insert, update, or delete rows in one statement.

**How to Explain in an Interview:** MERGE is concise reconciliation syntax, not a guarantee of safe concurrent upserts. I require unique source matching keys, a constrained target key, and a deliberate isolation strategy because competing sessions can race around missing rows. Feature interactions and historical engine defects also make the deployed build important. Often I prefer separate UPDATE and INSERT statements in one short, properly locked transaction because they are easier to reason about. I never delete target rows merely because a partial feed omitted them without an explicit business rule.

**Real-World Analogy or Example:** An inventory feed updates known products and adds new products, while absent products remain untouched.

**Implementation Details:** Isolated local fixture, not a production endorsement. Source and target primary keys enforce one row per product. `HOLDLOCK` requests serializable target access for this statement; it can increase blocking/deadlocks and is not a universal fix for every MERGE issue. For permanent shared targets, validate the deployed SQL Server build, feature combinations, plans, triggers, and retry contract. An alternative is UPDATE then guarded INSERT using `UPDLOCK, HOLDLOCK` in an owned transaction with TRY/CATCH and full error handling.

```sql
MERGE #Inventory WITH (HOLDLOCK) AS target
USING #Incoming AS source
ON target.ProductId = source.ProductId
WHEN MATCHED AND
    (target.Qty <> source.Qty OR target.ProductName <> source.ProductName)
THEN UPDATE SET Qty = source.Qty, ProductName = source.ProductName
WHEN NOT MATCHED BY TARGET
THEN INSERT (ProductId, ProductName, Qty)
     VALUES (source.ProductId, source.ProductName, source.Qty)
OUTPUT $action AS ChangeType, inserted.ProductId, inserted.Qty;
```

Terminate MERGE with a semicolon. Keep matching keys in ON and business action filters in WHEN. Duplicate source matches for one target update can fail; deduplicate using a deterministic business rule rather than arbitrarily discarding rows.

<a id="s14-output"></a>
### OUTPUT Clause

**Simplest Definition:** OUTPUT exposes inserted and deleted row images from a modifying statement, optionally storing them in another object.

**How to Explain in an Interview:** OUTPUT avoids a separate reread when I need generated keys or before-and-after values from a change. For updates, deleted represents the old image and inserted the new image. The output has no guaranteed row order, and rows returned to a client are not proof that the encompassing transaction committed. Trigger timing and output-target restrictions also matter. I capture results internally and publish success only after commit, using a stable key to correlate rows rather than relying on positional order or assuming transactional delivery to an external system.

**Real-World Analogy or Example:** Record each product's old and new quantity while changing it, then report the batch only after it commits.

**Implementation Details:** Uses root fixture; start without an open transaction. `#CapturedChanges` is transactional staging. Values reflect the DML images before AFTER triggers; targets with enabled triggers impose restrictions on OUTPUT without INTO.

```sql
CREATE TABLE #CapturedChanges
(
    ProductId int NOT NULL,
    OldQty int NOT NULL,
    NewQty int NOT NULL
);
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #Inventory
    SET Qty = Qty + 1
    OUTPUT inserted.ProductId, deleted.Qty, inserted.Qty
      INTO #CapturedChanges (ProductId, OldQty, NewQty)
    WHERE ProductId = 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
SELECT ProductId, OldQty, NewQty FROM #CapturedChanges ORDER BY ProductId;
DROP TABLE #CapturedChanges;
```

<a id="s14-dynamic"></a>
### Dynamic SQL

**Simplest Definition:** Dynamic SQL builds statement text at runtime, while safely passing data values as typed parameters.

**How to Explain in an Interview:** I use dynamic SQL when query structure genuinely varies, such as a controlled sort choice or optional predicates. Values go through sp_executesql parameters, never string concatenation. Identifiers cannot be value parameters, so I allowlist supported names and quote validated identifiers with QUOTENAME. Parameterization improves safety and can support plan reuse, but it does not eliminate parameter sensitivity or permission considerations. Dynamic SQL has its own batch scope, so local variables are not magically visible, while an outer local temporary table can be accessed.

**Real-World Analogy or Example:** A stock screen allows sorting by product ID or quantity without allowing the user to inject arbitrary SQL.

**Implementation Details:** The identifier is checked before quoting and direction is fixed. Keep NVARCHAR command text and matching parameter types. Broader permission models may require explicit module signing or execution context, not elevated blanket access.

```sql
DECLARE @SortColumn sysname = N'Qty';
DECLARE @Minimum int = 5;
IF @SortColumn IS NULL OR @SortColumn NOT IN (N'ProductId', N'Qty')
    THROW 50201, 'Unsupported sort column.', 1;
DECLARE @Sql nvarchar(max) =
    N'SELECT ProductId, ProductName, Qty FROM #Inventory
      WHERE Qty >= @MinQty ORDER BY ' + QUOTENAME(@SortColumn) +
    N', ProductId;';
EXEC sys.sp_executesql @Sql, N'@MinQty int', @MinQty = @Minimum;
```

No GO is inserted inside the batch: its declared variables must remain in scope. Never assume quoting an arbitrary user-supplied SQL fragment makes it safe.

<a id="s14-recursive"></a>
### Recursive Queries

**Simplest Definition:** A recursive CTE repeatedly applies a recursive member to rows produced from an anchor.

**How to Explain in an Interview:** Recursive CTEs fit hierarchies such as reporting lines and bills of materials. I define an anchor, a relationship that advances toward descendants or ancestors, and an explicit termination strategy. Cycles, duplicate paths, and large branching factors can make traversal expensive or nonterminating. MAXRECURSION is a useful safety limit, but exceeding it is an error rather than a complete partial answer. I track a visited path when cycles are possible and consider iterative staging or a different hierarchy model when depth and workload justify it.

**Real-World Analogy or Example:** Starting at a department, list all subordinate departments with depth while avoiding a corrupt back-edge.

**Implementation Details:** Fully independent fixture. Slash delimiters prevent matching ID 1 inside ID 11. Both anchor and recursive path expressions explicitly share the same type. This is a bounded teaching traversal, not a scalable universal graph engine.

```sql
DECLARE @Nodes TABLE (Id int PRIMARY KEY, ParentId int NULL);
INSERT @Nodes VALUES (1, NULL), (2, 1), (3, 2), (4, 1);
;WITH Tree AS
(
    SELECT Id, ParentId, 0 AS Depth,
           CAST('/' + CONVERT(varchar(11), Id) + '/' AS varchar(max)) AS Path
    FROM @Nodes WHERE Id = 1
    UNION ALL
    SELECT n.Id, n.ParentId, t.Depth + 1,
           CAST(t.Path + CONVERT(varchar(11), n.Id) + '/' AS varchar(max))
    FROM @Nodes AS n
    JOIN Tree AS t ON n.ParentId = t.Id
    WHERE t.Depth < 20
      AND CHARINDEX('/' + CONVERT(varchar(11), n.Id) + '/', t.Path) = 0
)
SELECT Id, ParentId, Depth, Path FROM Tree ORDER BY Path
OPTION (MAXRECURSION 25);
```

The depth predicate intentionally caps exploration; applications must detect and report an exceeded business depth rather than presenting a truncated tree as complete. Default recursion limit is 100; `MAXRECURSION 0` removes protection and should not be a reflex.

<a id="s14-json"></a>
### JSON

**Simplest Definition:** SQL Server JSON functions validate, extract, modify, and generate JSON while relational constraints still govern stored data.

**How to Explain in an Interview:** SQL Server's widely available JSON support works with Unicode text and lets relational queries extract scalars or expand arrays. I validate syntax separately from schema and business rules: ISJSON does not prove required properties, unique keys, or valid numeric ranges. JSON_VALUE returns a scalar, JSON_QUERY returns an object or array, and OPENJSON can project rows. Missing properties and JSON null often map to SQL NULL, so I inspect type metadata when that distinction matters. I use typed conversion and FOR JSON escaping instead of constructing JSON by concatenation.

**Real-World Analogy or Example:** An incoming stock document may be valid JSON but still contain an invalid quantity or an explicitly unknown optional note.

**Implementation Details:** SQL Server 2016+ JSON functions; OPENJSON requires database compatibility level 130+. No setting is changed. Lax `JSON_VALUE` returns SQL NULL for missing/null values and oversized scalars beyond its traditional NVARCHAR(4000) limit; use OPENJSON with NVARCHAR(MAX) for long text. Strict paths can raise errors. Newer native JSON features are version-dependent and not assumed.

```sql
DECLARE @Doc nvarchar(max) =
    N'{"productId":1,"qty":"12","note":null,"tags":["sale","office"]}';
IF ISJSON(@Doc) <> 1 THROW 50202, 'Invalid JSON document.', 1;
DECLARE @ProductId int = TRY_CONVERT(int, JSON_VALUE(@Doc, '$.productId'));
DECLARE @Qty int = TRY_CONVERT(int, JSON_VALUE(@Doc, '$.qty'));
IF @ProductId IS NULL OR @Qty IS NULL OR @Qty < 0
    THROW 50203, 'Missing or invalid inventory fields.', 1;
SELECT [key], [value], [type]
FROM OPENJSON(@Doc)
WHERE [key] IN (N'note', N'missing'); -- note: type 0; missing: no row
SELECT JSON_QUERY(@Doc, '$.tags') AS Tags,
       JSON_VALUE(@Doc, '$.note') AS NoteValue;
SET @Doc = JSON_MODIFY(@Doc, '$.qty', @Qty); -- Writes a JSON number
SELECT @ProductId AS ProductId, @Qty AS Qty,
       JSON_QUERY(@Doc, '$.tags') AS Tags,
       CAST(NULL AS nvarchar(20)) AS Note
FOR JSON PATH, INCLUDE_NULL_VALUES;
```

Compare SQL NULL with `IS NULL`, never `= NULL`. `FOR JSON` normally omits SQL NULL properties unless `INCLUDE_NULL_VALUES` is supplied. In lax JSON_MODIFY, assigning SQL NULL deletes a property; it does not mean “write JSON null” in every mode. Syntax validation does not reject duplicate properties: validate required keys and their multiplicity/type via OPENJSON when accepting untrusted documents. Keep paths fixed or carefully validate them; `TRY_CONVERT` handles value conversion, not malformed JSON parsing.
