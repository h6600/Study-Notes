Notes are prepared by Harshal Dhake

<pre>
<a href="#s9">9. VIEWS AND STORED PROCEDURES</a>
│   │
│   ├── <a href="#s9-views">9.1 Views</a>
│   │   ├── <a href="#s9-create-view">CREATE VIEW</a>
│   │   ├── <a href="#s9-alter-view">ALTER VIEW</a>
│   │   ├── <a href="#s9-drop-view">DROP VIEW</a>
│   │   ├── <a href="#s9-simple">Simple Views</a>
│   │   ├── <a href="#s9-complex">Complex Views</a>
│   │   ├── <a href="#s9-indexed">Indexed Views</a>
│   │   └── <a href="#s9-views-tables">Views vs Tables</a>
│   │
│   ├── <a href="#s9-procedures">9.2 Stored Procedures</a>
│   │   ├── <a href="#s9-what-procedure">What is a Stored Procedure?</a>
│   │   ├── <a href="#s9-create-procedure">CREATE PROCEDURE</a>
│   │   ├── <a href="#s9-alter-procedure">ALTER PROCEDURE</a>
│   │   ├── <a href="#s9-exec">EXEC</a>
│   │   ├── <a href="#s9-input">Input Parameters</a>
│   │   ├── <a href="#s9-output">Output Parameters</a>
│   │   ├── <a href="#s9-return">Return Values</a>
│   │   ├── <a href="#s9-dynamic">Dynamic SQL</a>
│   │   └── <a href="#s9-sp-executesql">sp_executesql</a>
│   │
│   └── <a href="#s9-functions">9.3 User-Defined Functions</a>
│       ├── <a href="#s9-scalar">Scalar Functions</a>
│       ├── <a href="#s9-inline">Inline Table-Valued Functions</a>
│       ├── <a href="#s9-multistatement">Multi-Statement Table-Valued Functions</a>
│       ├── <a href="#s9-functions-procedures">Functions vs Stored Procedures</a>
│       └── <a href="#s9-function-performance">Function Performance</a>
│
</pre>

<a id="s9"></a>
# 9. VIEWS AND STORED PROCEDURES

**Simplest Definition:** Views expose reusable queries, procedures execute operations, and functions return composable scalar or tabular values.

**How to Explain in an Interview:** I choose a database module according to its contract. A view exposes a named relational expression, a stored procedure coordinates an operation with parameters and possible writes, and a function supplies a value or relation inside another query. None is automatically a performance optimization or a complete security boundary. I consider permissions, plan behavior, transaction ownership, and deployment compatibility. Keeping those roles distinct helps avoid using procedural code for simple relational logic or forcing side effects into a function.

**Real-World Analogy or Example:** A sales application reads a view, calls a procedure to place an order, and uses an inline function to retrieve a parameterized order subset.

**Implementation Details:** Shared fixture for this file, in a disposable study database only. Baseline SQL Server 2016 SP1+ supports `CREATE OR ALTER` for these modules. `CREATE VIEW/PROCEDURE/FUNCTION` and their alter forms need separate definition batches; `GO` is a client separator, not T-SQL. API clients must split batches. Run fixture once, then examples in order; illustrative modules are intentionally small.

```sql
IF SCHEMA_ID(N'Notes9') IS NULL EXEC(N'CREATE SCHEMA Notes9');
GO
CREATE TABLE Notes9.Customer (
    CustomerId int NOT NULL PRIMARY KEY,
    CustomerName nvarchar(100) NOT NULL
);
CREATE TABLE Notes9.SalesOrder (
    OrderId int NOT NULL PRIMARY KEY,
    CustomerId int NOT NULL REFERENCES Notes9.Customer(CustomerId),
    Amount decimal(12,2) NOT NULL CHECK (Amount >= 0),
    OrderedAt date NOT NULL,
    Status varchar(12) NOT NULL CHECK (Status IN ('Open', 'Paid'))
);
INSERT Notes9.Customer VALUES (1, N'Ada'), (2, N'Lin');
INSERT Notes9.SalesOrder VALUES
    (101, 1, 120.00, '20260101', 'Open'),
    (102, 1, 80.00, '20260102', 'Paid'),
    (103, 2, 60.00, '20260103', 'Open');
GO
```

All writes and removal examples target clearly isolated `Notes9` demo objects. Later snippets do not imply that SQL was executed or benchmarked.

---

<a id="s9-views"></a>
## 9.1 Views

**Simplest Definition:** A view is a stored query definition that can be referenced like a table in another query.

**How to Explain in an Interview:** I use views to expose a stable projection, centralize reusable relational logic, and sometimes restrict the columns users can access. An ordinary SQL Server view stores its definition rather than a separate copy of the result, so reads normally reflect the underlying data under the caller's isolation rules. The optimizer incorporates the view into the larger query. A view does not guarantee row ordering or faster execution, and granting view access requires careful consideration of ownership chaining and underlying permissions.

**Real-World Analogy or Example:** A support dashboard sees order identifiers and status through a view without being coupled to every base-table column.

**Implementation Details:** A narrow, explicit projection avoids accidental exposure when columns are later added.

```sql
GO
CREATE OR ALTER VIEW Notes9.OrderStatus
AS
SELECT OrderId, CustomerId, Status
FROM Notes9.SalesOrder;
GO
SELECT OrderId, Status
FROM Notes9.OrderStatus
WHERE CustomerId = 1
ORDER BY OrderId;
```

An outer `ORDER BY` is necessary for presentation. Do not use `TOP (100) PERCENT` inside a view as an ordering guarantee.

<a id="s9-create-view"></a>
### CREATE VIEW

**Simplest Definition:** `CREATE VIEW` registers a new named query in a schema.

**How to Explain in an Interview:** I create a view with an explicit column list and a query whose output has stable names. The definition belongs in its own batch, and it cannot accept parameters like a procedure or inline table-valued function. If callers need filtering, they can apply predicates to the view or use a parameterized function. For an updatable filtered view, WITH CHECK OPTION can prevent writes through that view from moving rows outside its predicate. That does not prevent direct changes to the underlying table.

**Real-World Analogy or Example:** An open-orders work queue should not silently accept an update that makes an order disappear from the queue.

**Implementation Details:** Run this creation only once.

```sql
GO
CREATE VIEW Notes9.OpenOrders
AS
SELECT OrderId, CustomerId, Amount, OrderedAt, Status
FROM Notes9.SalesOrder
WHERE Status = 'Open'
WITH CHECK OPTION;
GO
SELECT OrderId, Amount FROM Notes9.OpenOrders;
```

The view is a single-table projection eligible for ordinary updates subject to base constraints. It contains no procedure parameters, temporary tables, or final presentation ordering.

<a id="s9-alter-view"></a>
### ALTER VIEW

**Simplest Definition:** `ALTER VIEW` changes an existing view's query without dropping the view object.

**How to Explain in an Interview:** I use ALTER VIEW when changing a view contract while retaining its object identity and permissions. I still treat the change as an API change because removing or renaming columns can break consumers. I avoid SELECT star and test dependent modules and client expectations. An important SQL Server nuance is that altering an indexed view drops its indexes, so its physical design must be recreated deliberately. After underlying schema changes, non-schema-bound view metadata may also need refreshing.

**Real-World Analogy or Example:** Add an order date to a support-facing view without revoking and rebuilding the support role's permissions.

**Implementation Details:** Depends on `OrderStatus` from Views.

```sql
GO
ALTER VIEW Notes9.OrderStatus
AS
SELECT OrderId, CustomerId, OrderedAt, Status
FROM Notes9.SalesOrder;
GO
SELECT OrderId, OrderedAt, Status
FROM Notes9.OrderStatus
WHERE Status = 'Open';
```

Retaining permissions does not guarantee consumer compatibility. Use `sp_refreshview` for affected non-schema-bound metadata when appropriate; schema binding instead blocks incompatible base-object changes.

<a id="s9-drop-view"></a>
### DROP VIEW

**Simplest Definition:** `DROP VIEW` removes a view definition, not the rows of its underlying tables.

**How to Explain in an Interview:** I explain dropping a view as removing a database interface rather than deleting the base data. Consumers that reference it will fail, and any indexes on an indexed view disappear with that view. Before removal, I check dependencies and application usage, recognizing that dynamic SQL and external clients may not appear in dependency metadata. I prefer a staged retirement for shared interfaces. Recreating the same name later does not automatically restore the original permissions or physical indexes.

**Real-World Analogy or Example:** Retiring an old reporting window leaves the sales ledger intact but breaks reports that still use that window.

**Implementation Details:** Destructive action is limited to this explicitly isolated throwaway demo view.

```sql
GO
CREATE VIEW Notes9.DemoDropView
AS
SELECT OrderId FROM Notes9.SalesOrder;
GO
DROP VIEW Notes9.DemoDropView;
SELECT COUNT_BIG(*) AS BaseOrdersStillPresent
FROM Notes9.SalesOrder;
```

Do not substitute a production name. Schema-bound dependents can block removal; metadata checks alone cannot discover every externally assembled query.

<a id="s9-simple"></a>
### Simple Views

**Simplest Definition:** A simple view usually selects or filters columns from one table without aggregation.

**How to Explain in an Interview:** I call a view simple when it is essentially a projection or filter over a single table. Such views are often updatable because each output row maps clearly to one base row. That still depends on the selected columns, expressions, and base-table constraints; omitted required columns can make inserts fail. I use simple views for focused access contracts rather than claiming they create a cached result. WITH CHECK OPTION is useful when updates through a filtered view must preserve membership.

**Real-World Analogy or Example:** A finance clerk updates an amount through a narrow order view while unrelated customer attributes remain outside that interface.

**Implementation Details:** The update targets only isolated fixture data and changes no value in this example.

```sql
GO
CREATE OR ALTER VIEW Notes9.OrderAmounts
AS
SELECT OrderId, Amount
FROM Notes9.SalesOrder;
GO
UPDATE Notes9.OrderAmounts
SET Amount = 120.00
WHERE OrderId = 101;
SELECT OrderId, Amount FROM Notes9.OrderAmounts WHERE OrderId = 101;
```

Computed expressions generally cannot be updated as if stored columns. View permissions and base constraints still determine what operations succeed.

<a id="s9-complex"></a>
### Complex Views

**Simplest Definition:** Complex views combine joins, grouping, calculations, or set operations to expose derived relational results.

**How to Explain in an Interview:** I use complex views to encapsulate reporting logic such as customer totals or multi-table projections. The important distinction is that derived rows may not map to a single base row, so aggregate results are not directly updatable. Some join views permit limited updates to one base table, but I never assume arbitrary writes will work. I inspect the final execution plan because nested views can hide expensive joins or duplicate rows. Encapsulation improves readability only when the underlying grain stays clear.

**Real-World Analogy or Example:** A customer spending report rolls several order rows into one row per customer rather than pretending that a total is one stored order.

**Implementation Details:** Explicit grain: one row per customer with at least one order.

```sql
GO
CREATE OR ALTER VIEW Notes9.CustomerSpend
AS
SELECT CustomerId, COUNT_BIG(*) AS OrderCount, SUM(Amount) AS TotalAmount
FROM Notes9.SalesOrder
GROUP BY CustomerId;
GO
SELECT c.CustomerName, s.TotalAmount
FROM Notes9.Customer AS c
JOIN Notes9.CustomerSpend AS s ON s.CustomerId = c.CustomerId;
```

Do not update `TotalAmount` directly. Join fan-out before aggregation can inflate totals; establish the intended grain before combining details.

<a id="s9-indexed"></a>
### Indexed Views

**Simplest Definition:** An indexed view materializes its result through a required unique clustered index and maintains it as base data changes.

**How to Explain in an Interview:** I consider indexed views for repeatedly expensive, predictable aggregations when the read benefit justifies extra write work and storage. SQL Server requires schema binding, deterministic supported expressions, specific session options, and a unique clustered index as the first index. Aggregate indexed views require COUNT_BIG and have additional syntax restrictions. They are maintained synchronously rather than refreshed on a schedule. Automatic optimizer matching varies by edition and version, so I verify actual plans instead of assuming every query will use the materialization.

**Real-World Analogy or Example:** A maintained customer total is like a scoreboard updated with every order, making reads cheaper but adding work to each scoring event.

**Implementation Details:** Same owner for view and base table is required. These options also apply to sessions modifying participating tables.

```sql
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;
GO
CREATE VIEW Notes9.IndexedCustomerSpend
WITH SCHEMABINDING
AS
SELECT CustomerId, COUNT_BIG(*) AS OrderCount, SUM(Amount) AS TotalAmount
FROM Notes9.SalesOrder
GROUP BY CustomerId;
GO
CREATE UNIQUE CLUSTERED INDEX CX_Notes9_IndexedCustomerSpend
ON Notes9.IndexedCustomerSpend(CustomerId);
SELECT CustomerId, TotalAmount
FROM Notes9.IndexedCustomerSpend WITH (NOEXPAND);
```

`Amount` is non-nullable in the fixture. `NOEXPAND` explicitly requests indexed-view access; inspect maintenance overhead and edition behavior before production use.

<a id="s9-views-tables"></a>
### Views vs Tables

**Simplest Definition:** A table stores base rows; an ordinary view stores a query over rows. An indexed view additionally stores maintained results.

**How to Explain in an Interview:** I distinguish storage from interface. Tables define stored facts, keys, and constraints, whereas ordinary views expose selected or derived facts without owning a separate result copy. A view can simplify permissions and shield consumers from some schema changes, but it does not replace base-table integrity rules. Updating an eligible view changes the base rows. Indexed views are the important storage exception and bring maintenance restrictions. I choose tables for authoritative state and views for intentional query contracts, not merely to rename every table.

**Real-World Analogy or Example:** The sales ledger is the table; an open-order display is a live lens on that ledger rather than a second ledger.

**Implementation Details:** Catalog metadata distinguishes base tables, views, and indexed views.

```sql
SELECT s.name AS SchemaName, o.name, o.type_desc,
       CASE WHEN EXISTS (
           SELECT 1 FROM sys.indexes AS i
           WHERE i.object_id = o.object_id AND i.index_id = 1
       ) THEN 1 ELSE 0 END AS HasClusteredIndex
FROM sys.objects AS o
JOIN sys.schemas AS s ON s.schema_id = o.schema_id
WHERE s.name = N'Notes9' AND o.type IN ('U', 'V');
```

A table need not have a clustered index. Catalog visibility is permission-dependent.

---

<a id="s9-procedures"></a>
## 9.2 Stored Procedures

**Simplest Definition:** A stored procedure is a named executable database routine that can accept parameters, query data, and perform operations.

**How to Explain in an Interview:** I use stored procedures to define explicit database operations rather than expose arbitrary statements to every caller. They can accept input and output parameters, return result sets, and coordinate writes in transactions. They are not automatically faster or immune to SQL injection; those properties depend on query shape, plan behavior, and safe parameter handling. I keep transaction ownership clear and propagate errors instead of returning misleading success values. Procedures are invoked as operations and cannot generally be composed in a SELECT like table-valued functions.

**Real-World Analogy or Example:** A service asks the database for a customer's order list using one documented operation instead of constructing ad hoc query text.

**Implementation Details:** `SET NOCOUNT ON` suppresses row-count messages, not the actual result set.

```sql
GO
CREATE OR ALTER PROCEDURE Notes9.ListOrders
    @CustomerId int
AS
BEGIN
    SET NOCOUNT ON;
    SELECT OrderId, Amount, Status
    FROM Notes9.SalesOrder
    WHERE CustomerId = @CustomerId
    ORDER BY OrderId;
END;
GO
EXEC Notes9.ListOrders @CustomerId = 1;
```

Use schema-qualified procedure names. Plan caching can help but parameter skew may still require investigation.

<a id="s9-what-procedure"></a>
### What is a Stored Procedure?

**Simplest Definition:** It is a persisted executable module that packages a database task behind a named call.

**How to Explain in an Interview:** I describe a stored procedure as an operation with a database-side interface. Its contract includes parameter types, result-set shape, error behavior, permissions, and any transaction effects. The procedure definition persists, but execution plans can be compiled, reused, invalidated, or recompiled as conditions change. Procedures can reduce network round trips when they coordinate several statements, although excessive procedural work can still be slow. I prefer focused business operations and avoid treating a procedure as a guarantee of encapsulation when callers still have unrestricted table access.

**Real-World Analogy or Example:** `ListOrders` is a service counter with a fixed request form, rather than unrestricted access to the warehouse.

**Implementation Details:** Inspect the existing operation and its typed interface.

```sql
SELECT p.name AS ParameterName, TYPE_NAME(p.user_type_id) AS ParameterType,
       p.is_output
FROM sys.parameters AS p
WHERE p.object_id = OBJECT_ID(N'Notes9.ListOrders')
ORDER BY p.parameter_id;
EXEC Notes9.ListOrders @CustomerId = 2;
```

Metadata visibility requires suitable permissions. A procedure's stable name alone does not make changing its result columns safe for existing clients.

<a id="s9-create-procedure"></a>
### CREATE PROCEDURE

**Simplest Definition:** `CREATE PROCEDURE` defines a new executable module, including parameters and its statement body.

**How to Explain in an Interview:** I create a procedure by specifying a narrow parameter contract and validating business prerequisites before making changes. For a procedure that owns its transaction, I commonly combine SET XACT_ABORT ON with TRY and CATCH, roll back any active transaction on failure, and rethrow with THROW. This prevents a caller from mistaking a partial operation for success. I explicitly document whether ambient transactions are supported, because blindly rolling back can undo a caller's entire transaction rather than only the procedure's work.

**Real-World Analogy or Example:** Paying an order must either complete successfully or report an error; an unknown order must not quietly appear paid.

**Implementation Details:** Standalone teaching operation: rejects an ambient transaction. Writes only the isolated `Notes9.SalesOrder` fixture.

```sql
GO
CREATE PROCEDURE Notes9.PayOrder
    @OrderId int
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @@TRANCOUNT <> 0 THROW 51000, 'Call without an ambient transaction.', 1;
    BEGIN TRY
        BEGIN TRANSACTION;
        UPDATE Notes9.SalesOrder SET Status = 'Paid'
        WHERE OrderId = @OrderId AND Status = 'Open';
        IF @@ROWCOUNT <> 1 THROW 51001, 'Open order not found.', 1;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
```

`THROW` requires the preceding statement to be terminated. An uncommittable transaction (`XACT_STATE() = -1`) cannot be committed.

<a id="s9-alter-procedure"></a>
### ALTER PROCEDURE

**Simplest Definition:** `ALTER PROCEDURE` replaces the definition of an existing procedure without dropping its object identity.

**How to Explain in an Interview:** I alter procedures through reviewed migrations and preserve compatibility for existing callers whenever possible. Adding an optional parameter can be less disruptive than changing parameter order or renaming result columns, although client behavior still needs testing. ALTER normally retains permissions, unlike drop-and-create, but module signatures must be reapplied when a signed module changes. I also test execution plans after deployment because a small predicate or parameter change can alter cardinality estimates and performance. Definition changes are operational changes, not just text edits.

**Real-World Analogy or Example:** Add an optional minimum amount to an order-list operation while keeping previous named calls valid.

**Implementation Details:** Replaces `ListOrders` created in Stored Procedures.

```sql
GO
ALTER PROCEDURE Notes9.ListOrders
    @CustomerId int,
    @MinimumAmount decimal(12,2) = 0
AS
BEGIN
    SET NOCOUNT ON;
    SELECT OrderId, Amount, Status
    FROM Notes9.SalesOrder
    WHERE CustomerId = @CustomerId AND Amount >= @MinimumAmount
    ORDER BY OrderId;
END;
GO
EXEC Notes9.ListOrders @CustomerId = 1, @MinimumAmount = 100;
```

SQL Server 2016 SP1+ also offers `CREATE OR ALTER`. Retaining permissions does not automatically retain a cryptographic module signature.

<a id="s9-exec"></a>
### EXEC

**Simplest Definition:** `EXEC` or `EXECUTE` invokes a procedure or executes a dynamic batch.

**How to Explain in an Interview:** I use EXEC with schema-qualified procedure names and named parameters so calls stay readable and less sensitive to parameter ordering. A call can receive a procedure's integer return status, output parameters, and result sets, which are separate channels with different purposes. EXEC can also execute a string, but concatenating user values into that string is unsafe. For dynamic statements with values, I prefer sp_executesql and a typed parameter declaration. I never assume EXEC alone provides transaction handling or error recovery.

**Real-World Analogy or Example:** Calling `ListOrders` is submitting a typed request; reading its rows is separate from checking whether an operation reported a status.

**Implementation Details:** Uses the procedure after its optional parameter was added.

```sql
DECLARE @Status int;
EXEC @Status = Notes9.ListOrders
    @CustomerId = 1,
    @MinimumAmount = 50.00;
SELECT @Status AS ProcedureReturnStatus;
```

This procedure normally returns the default zero status; that is not its row count. Real failures should surface as errors, not be inferred solely from an integer return convention.

<a id="s9-input"></a>
### Input Parameters

**Simplest Definition:** Input parameters supply typed values to a procedure without changing its SQL text.

**How to Explain in an Interview:** I design input parameters to match the business domain and the underlying columns, including length, precision, and scale. Parameters separate values from SQL syntax, which supports safe execution and potential plan reuse. I still validate ranges and required values because a valid SQL type can contain an invalid business value. Defaults should have documented semantics, especially when null means something different from omitted. I also watch for parameter-sensitive plans when the same query serves customers with dramatically different data distributions.

**Real-World Analogy or Example:** A report accepts a start date and exclusive end date rather than asking callers to construct a date predicate string.

**Implementation Details:** A half-open interval remains suitable if `OrderedAt` later becomes a time-bearing type.

```sql
GO
CREATE OR ALTER PROCEDURE Notes9.OrdersInRange
    @StartDate date,
    @EndDateExclusive date
AS
BEGIN
    SET NOCOUNT ON;
    IF @StartDate IS NULL OR @EndDateExclusive IS NULL
       OR @StartDate >= @EndDateExclusive
        THROW 51002, 'Provide a nonempty date interval.', 1;
    SELECT OrderId, OrderedAt, Amount FROM Notes9.SalesOrder
    WHERE OrderedAt >= @StartDate AND OrderedAt < @EndDateExclusive;
END;
GO
EXEC Notes9.OrdersInRange '20260101', '20260201';
```

Avoid converting the indexed column to text or a date merely to compare it.

<a id="s9-output"></a>
### Output Parameters

**Simplest Definition:** An output parameter returns a typed scalar value through a procedure parameter.

**How to Explain in an Interview:** I use output parameters when an operation needs to return a small number of named scalar values, such as a generated identifier or total count. The parameter must be declared OUTPUT in the procedure and marked OUTPUT at the call site for the caller's variable to receive the value. Output parameters are distinct from result sets and the integer return status. I assign them deliberately on all successful paths and use errors for failed operations rather than leaving ambiguous old values in caller variables.

**Real-World Analogy or Example:** A customer summary operation fills a named total field on the request form instead of returning an entire order list.

**Implementation Details:** A customer with no orders receives zero because `SUM` of an empty input is null.

```sql
GO
CREATE OR ALTER PROCEDURE Notes9.GetCustomerTotal
    @CustomerId int,
    @Total decimal(19,2) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT @Total = COALESCE(SUM(Amount), 0)
    FROM Notes9.SalesOrder WHERE CustomerId = @CustomerId;
END;
GO
DECLARE @Total decimal(19,2);
EXEC Notes9.GetCustomerTotal @CustomerId = 1, @Total = @Total OUTPUT;
SELECT @Total AS CustomerTotal;
```

The aggregate is computed as a wider decimal before assignment; choose the output domain to avoid overflow at real data volumes.

<a id="s9-return"></a>
### Return Values

**Simplest Definition:** A procedure's `RETURN` value is an integer status channel, not a general-purpose data result.

**How to Explain in an Interview:** I reserve procedure return values for a documented integer status convention, such as whether an optional entity exists. Business data belongs in result sets or typed output parameters. The caller captures the return value by assigning EXEC to a variable; simply selecting a value inside the procedure creates a result set instead. I avoid using return codes to hide unexpected failures, because callers often forget to inspect them. THROW and normal error propagation are better suited to failures that should interrupt processing.

**Real-World Analogy or Example:** An existence probe returns a yes-or-no status, while an order total is returned through a decimal output parameter.

**Implementation Details:** This procedure deliberately documents `1 = exists`, `0 = absent`; it is not claiming that every procedure uses this convention.

```sql
GO
CREATE OR ALTER PROCEDURE Notes9.CustomerExists
    @CustomerId int
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM Notes9.Customer WHERE CustomerId = @CustomerId)
        RETURN 1;
    RETURN 0;
END;
GO
DECLARE @Exists int;
EXEC @Exists = Notes9.CustomerExists @CustomerId = 1;
SELECT @Exists AS ExistsFlag;
```

Functions' scalar return expressions are a different mechanism and are not restricted to integer status values.

<a id="s9-dynamic"></a>
### Dynamic SQL

**Simplest Definition:** Dynamic SQL builds a statement at runtime when its structure cannot be fully fixed in advance.

**How to Explain in an Interview:** I use dynamic SQL when query structure genuinely varies, such as choosing an approved sort column, rather than as the default way to pass values. Values belong in typed sp_executesql parameters, while identifiers must be validated against an allowlist and quoted with QUOTENAME. Parameters cannot stand in for table or column names. Quoting identifiers does not make arbitrary SQL fragments safe. I also consider plan-cache fragmentation, permissions, and debugging, because dynamically generated text can behave differently from a static module.

**Real-World Analogy or Example:** A report lets users sort by order amount or date, but never accepts a raw SQL expression as its sort option.

**Implementation Details:** Only allowlisted identifiers enter text; the customer value remains a parameter.

```sql
DECLARE @SortColumn sysname = N'Amount', @CustomerId int = 1;
IF @SortColumn IS NULL OR @SortColumn NOT IN (N'Amount', N'OrderedAt', N'OrderId')
    THROW 51003, 'Unsupported sort column.', 1;
DECLARE @Sql nvarchar(max) =
    N'SELECT OrderId, Amount, OrderedAt FROM Notes9.SalesOrder
      WHERE CustomerId = @CustomerId ORDER BY ' + QUOTENAME(@SortColumn)
      + N', OrderId;';
EXEC sys.sp_executesql @Sql, N'@CustomerId int', @CustomerId = @CustomerId;
```

Dynamic batches have their own variable scope. Ownership chaining for dynamic SQL differs from static references; do not casually solve permission failures with broad privileges.

<a id="s9-sp-executesql"></a>
### sp_executesql

**Simplest Definition:** `sys.sp_executesql` executes a Unicode SQL batch with explicitly declared input and output parameters.

**How to Explain in an Interview:** I prefer sp_executesql for dynamic batches containing runtime values because it keeps statement text separate from typed data. The parameter definition string must match every parameter used in the batch, and caller variables must be explicitly bound. Output parameters work here as well. Stable text and compatible parameter definitions can encourage plan reuse, but do not guarantee a good plan for every value. Concatenating user input into the statement before calling sp_executesql still creates injection risk; the procedure name alone does not make text safe.

**Real-World Analogy or Example:** A reporting engine submits one fixed count query with different date values instead of generating a new literal-filled query for each request.

**Implementation Details:** The dynamic batch cannot see `@FromDate` unless it is bound explicitly.

```sql
DECLARE @FromDate date = '20260102', @Count bigint;
DECLARE @Sql nvarchar(max) =
    N'SELECT @Result = COUNT_BIG(*)
      FROM Notes9.SalesOrder WHERE OrderedAt >= @FromDate;';
EXEC sys.sp_executesql
    @Sql,
    N'@FromDate date, @Result bigint OUTPUT',
    @FromDate = @FromDate,
    @Result = @Count OUTPUT;
SELECT @Count AS MatchingOrders;
```

Use `nvarchar` and `N` string literals. Temporary tables created outside a dynamic batch may be visible inside it, but local variables are not implicitly shared.

---

<a id="s9-functions"></a>
## 9.3 User-Defined Functions

**Simplest Definition:** A user-defined function returns a scalar or table and can participate in SQL expressions.

**How to Explain in an Interview:** I use functions for reusable calculations or parameterized relational expressions that must compose inside a query. SQL Server functions have stricter capabilities than procedures: they cannot modify persistent database state, execute dynamic SQL, call ordinary stored procedures, or use TRY and CATCH for procedural error handling. Inline table-valued functions are often attractive because the optimizer sees the underlying relational expression. I choose the function shape carefully and test performance, since scalar invocation and multi-statement table results can obscure work or weaken cardinality estimates.

**Real-World Analogy or Example:** A reusable customer-order filter behaves like a parameterized relation that a larger report can join.

**Implementation Details:** This inline TVF uses the shared fixture and performs no writes.

```sql
GO
CREATE OR ALTER FUNCTION Notes9.OrdersForCustomer(@CustomerId int)
RETURNS TABLE
AS
RETURN (
    SELECT OrderId, Amount, OrderedAt, Status
    FROM Notes9.SalesOrder WHERE CustomerId = @CustomerId
);
GO
SELECT c.CustomerName, o.OrderId, o.Amount
FROM Notes9.Customer AS c
CROSS APPLY Notes9.OrdersForCustomer(c.CustomerId) AS o;
```

`CROSS APPLY` omits customers with no returned rows; `OUTER APPLY` retains them. UDF bodies cannot use `THROW`; callers should validate operation-level inputs.

<a id="s9-scalar"></a>
### Scalar Functions

**Simplest Definition:** A scalar function returns one value for its arguments.

**How to Explain in an Interview:** I use scalar functions for genuinely reusable scalar logic, but I am cautious when a query invokes them for many rows. Historically, SQL Server often evaluated T-SQL scalar functions iteratively with limited optimizer visibility and parallelism. SQL Server 2019 with compatibility level 150 can inline eligible functions, but eligibility and configuration matter, so I inspect the actual plan. I also define null behavior and numeric precision explicitly. A short arithmetic expression does not automatically justify hiding that expression behind a function.

**Real-World Analogy or Example:** A shared discount rule calculates a net amount, while the report still controls which orders are processed.

**Implementation Details:** This function returns null for null inputs through normal arithmetic propagation. Callers must constrain discount to the intended business range.

```sql
GO
CREATE OR ALTER FUNCTION Notes9.NetAmount(
    @Gross decimal(12,2), @Discount decimal(5,4)
)
RETURNS decimal(12,2)
AS
BEGIN
    RETURN CAST(@Gross * (1 - @Discount) AS decimal(12,2));
END;
GO
SELECT OrderId, Notes9.NetAmount(Amount, 0.1000) AS NetAmount
FROM Notes9.SalesOrder;
```

This explicit cast establishes rounding and may overflow outside its output domain. Scalar UDF inlining is a later-version optimization, not assumed by the file's minimum baseline.

<a id="s9-inline"></a>
### Inline Table-Valued Functions

**Simplest Definition:** An inline TVF returns the rows of one SELECT expression with parameters.

**How to Explain in an Interview:** I think of an inline table-valued function as a parameterized relational expression rather than a mini stored procedure. Its single SELECT is expanded into the calling query, giving the optimizer opportunities to reorder joins and push predicates. It can return several columns and rows, and callers can join or apply it. That makes it useful for shared filters or calculations, but it does not guarantee efficient plans. Indexing, data distribution, and the final composed query still determine actual performance.

**Real-World Analogy or Example:** A finance report requests only a customer's orders above a threshold and then joins that subset to customer details.

**Implementation Details:** The function has no return table variable or procedural accumulation.

```sql
GO
CREATE OR ALTER FUNCTION Notes9.LargeOrders(
    @CustomerId int, @Minimum decimal(12,2)
)
RETURNS TABLE
AS
RETURN (
    SELECT OrderId, CustomerId, Amount
    FROM Notes9.SalesOrder
    WHERE CustomerId = @CustomerId AND Amount >= @Minimum
);
GO
SELECT OrderId, Amount
FROM Notes9.LargeOrders(1, 100.00)
ORDER BY OrderId;
```

Ordering belongs in the consuming query. A null threshold filters out every row through three-valued logic unless a different policy is implemented.

<a id="s9-multistatement"></a>
### Multi-Statement Table-Valued Functions

**Simplest Definition:** A multi-statement TVF fills a declared return table variable using several statements.

**How to Explain in an Interview:** I use a multi-statement table-valued function only when the logic genuinely needs procedural construction and cannot reasonably be expressed inline. It can insert into its own return table variable, but it still cannot modify persistent tables or execute dynamic SQL. The returned table has no ordinary column statistics, which can lead to poor estimates and join choices. Eligible queries on newer versions may benefit from interleaved execution, but that is not universal. I compare an inline rewrite or a procedure with temporary tables before accepting the trade-off.

**Real-World Analogy or Example:** A function assembles a small status summary in stages, like filling a local worksheet before handing it to a report.

**Implementation Details:** Pedagogical multi-statement shape; this particular logic could be expressed inline and usually should be.

```sql
GO
CREATE OR ALTER FUNCTION Notes9.CustomerStatusTotals(@CustomerId int)
RETURNS @Totals TABLE (
    Status varchar(12) NOT NULL,
    TotalAmount decimal(19,2) NOT NULL
)
AS
BEGIN
    INSERT @Totals(Status, TotalAmount)
    SELECT Status, SUM(Amount) FROM Notes9.SalesOrder
    WHERE CustomerId = @CustomerId GROUP BY Status;
    RETURN;
END;
GO
SELECT Status, TotalAmount FROM Notes9.CustomerStatusTotals(1);
```

Interleaved execution requires eligible workloads on SQL Server 2017+ with compatibility level 140+. It improves some cardinality decisions, not all function internals.

<a id="s9-functions-procedures"></a>
### Functions vs Stored Procedures

**Simplest Definition:** Functions compose into expressions and queries; procedures execute operations with broader side-effect and transaction capabilities.

**How to Explain in an Interview:** I choose a function when callers need a scalar or relation inside another SQL expression, and a procedure when they need an operation such as changing order status. Procedures can manage transactions, use temporary tables and dynamic SQL, and return multiple result sets or output parameters. Functions are more restricted and cannot perform persistent writes or use TRY and CATCH. A procedure cannot simply appear in a FROM clause. These are contract differences, so I avoid deciding solely from assumptions about which one is faster.

**Real-World Analogy or Example:** A function is a reusable calculation in a worksheet; a procedure is the workflow that approves and records a payment.

**Implementation Details:** Uses existing read-only modules and shows their distinct call forms.

```sql
-- Function participates in relational filtering and composition.
SELECT o.OrderId, o.Amount
FROM Notes9.OrdersForCustomer(1) AS o
WHERE o.Amount >= 100;

-- Procedure is an executable operation returning its own result set.
EXEC Notes9.ListOrders @CustomerId = 1, @MinimumAmount = 100;
```

`INSERT ... EXEC` can capture suitable procedure output but has restrictions and is not equivalent to a composable table expression. Both module types require deliberate permissions.

<a id="s9-function-performance"></a>
### Function Performance

**Simplest Definition:** Function performance depends on optimizer visibility, invocation frequency, data estimates, and the surrounding query.

**How to Explain in an Interview:** I investigate function cost in the final query rather than judging the function in isolation. Scalar functions may multiply work per row, multi-statement table-valued functions may hide cardinality, and even inline functions can expand into expensive queries. I inspect actual execution plans, estimated versus actual rows, logical reads, CPU, and elapsed time on representative data. Version features such as scalar inlining and interleaved execution can help eligible cases, but they are not blanket guarantees. I prefer set-based expressions when they preserve clarity and semantics.

**Real-World Analogy or Example:** A cheap tax calculation can become expensive when called repeatedly across millions of report rows, especially if its body performs additional lookups.

**Implementation Details:** Two equivalent projections provide a focused comparison; neither is benchmarked here.

```sql
SELECT OrderId, Notes9.NetAmount(Amount, 0.1000) AS NetAmount
FROM Notes9.SalesOrder;

SELECT OrderId,
       CAST(Amount * (1 - CAST(0.1000 AS decimal(5,4)))
            AS decimal(12,2)) AS NetAmount
FROM Notes9.SalesOrder;
```

Compare actual plans in a study environment with realistic volume. Do not clear shared server caches for a benchmark. Sorts, joins, and spills in callers may dominate any function-level change.
