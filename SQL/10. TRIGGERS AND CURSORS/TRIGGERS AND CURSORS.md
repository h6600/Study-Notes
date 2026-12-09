Notes are prepared by Harshal Dhake

<pre>
<a href="#s10">10. TRIGGERS AND CURSORS</a>
│   │
│   ├── <a href="#s10-triggers">10.1 Triggers</a>
│   │   ├── <a href="#s10-what-trigger">What is a Trigger?</a>
│   │   ├── <a href="#s10-after">AFTER Trigger</a>
│   │   ├── <a href="#s10-instead">INSTEAD OF Trigger</a>
│   │   ├── <a href="#s10-insert">INSERT Trigger</a>
│   │   ├── <a href="#s10-update">UPDATE Trigger</a>
│   │   ├── <a href="#s10-delete">DELETE Trigger</a>
│   │   ├── <a href="#s10-transition">inserted / deleted Tables</a>
│   │   └── <a href="#s10-trigger-practices">Trigger Best Practices</a>
│   │
│   └── <a href="#s10-cursors">10.2 Cursors</a>
│       ├── <a href="#s10-what-cursor">What is a Cursor?</a>
│       ├── <a href="#s10-declare">DECLARE CURSOR</a>
│       ├── <a href="#s10-open">OPEN</a>
│       ├── <a href="#s10-fetch">FETCH</a>
│       ├── <a href="#s10-close">CLOSE</a>
│       ├── <a href="#s10-deallocate">DEALLOCATE</a>
│       └── <a href="#s10-set">Cursor vs Set-Based Queries</a>
│
</pre>

<a id="s10"></a>
# 10. TRIGGERS AND CURSORS

**Simplest Definition:** Triggers react automatically to database events. Cursors let procedural code consume query rows individually.

**How to Explain in an Interview:** I distinguish triggers from cursors by purpose. A trigger attaches behavior to a database event and runs within the modifying transaction, while a cursor explicitly iterates a result set. Both can hide substantial cost if used carelessly. I prefer declarative constraints for integrity and set-based statements for data transformations, then use these mechanisms for requirements that genuinely need them. Trigger logic must handle every affected row, and cursor code must manage resources and errors rather than assuming a single happy-path execution.

**Real-World Analogy or Example:** A trigger resembles an automatic ledger entry after a change; a cursor resembles a clerk inspecting a worklist one item at a time.

**Implementation Details:** SQL Server 2016 SP1+ baseline for `CREATE OR ALTER TRIGGER`. Run the one-time fixture only in a disposable study database. All persistent objects are isolated in `Notes10`. `GO` separates batches in SSMS/sqlcmd; API clients must split batches. Module definitions need their own batch. The repeated `OrderLineChange` definitions below are **alternative implementations**, each replacing the previous one, not a cumulative audit design.

```sql
IF SCHEMA_ID(N'Notes10') IS NULL EXEC(N'CREATE SCHEMA Notes10');
GO
CREATE TABLE Notes10.OrderLine (
    LineId int NOT NULL PRIMARY KEY,
    OrderId int NOT NULL,
    Quantity int NOT NULL CHECK (Quantity > 0),
    UnitPrice decimal(10,2) NOT NULL CHECK (UnitPrice >= 0)
);
CREATE TABLE Notes10.OrderLineAudit (
    AuditId bigint IDENTITY NOT NULL PRIMARY KEY,
    LineId int NOT NULL,
    ActionName char(1) NOT NULL,
    OldQuantity int NULL,
    NewQuantity int NULL,
    ChangedAt datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
INSERT Notes10.OrderLine VALUES (1, 101, 2, 10.00), (2, 101, 3, 5.00);
SELECT OrderId, SUM(Quantity * UnitPrice) AS OrderTotal
FROM Notes10.OrderLine GROUP BY OrderId;
GO
```

Audit rows intentionally have no foreign key to deleted detail rows. These snippets are teaching examples, not a tamper-resistant compliance audit system.

---

<a id="s10-triggers"></a>
## 10.1 Triggers

**Simplest Definition:** A DML trigger is a module automatically invoked for a configured data-modification statement on a table or view.

**How to Explain in an Interview:** SQL Server DML triggers execute once per statement, not once per affected row. I therefore write them as set-based operations over inserted and deleted, which may contain zero, one, or many rows. They share the caller's transaction, so audit writes roll back with the original operation and trigger failures can reject the operation. I keep triggers short because their work extends locks and latency. They are useful for certain cross-cutting requirements, but constraints and explicit application workflows are usually easier to understand.

**Real-World Analogy or Example:** A bulk price-list update needs one audit entry per affected order line, even though only one UPDATE statement was submitted.

**Implementation Details:** Initial alternative: record inserts and deletes, and represent updates as old/new pairs. `LineId` must remain immutable for this pairing; later sections explain that assumption.

```sql
GO
CREATE OR ALTER TRIGGER Notes10.OrderLineChange
ON Notes10.OrderLine
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    INSERT Notes10.OrderLineAudit(LineId, ActionName, OldQuantity, NewQuantity)
    SELECT COALESCE(i.LineId, d.LineId),
           CASE WHEN d.LineId IS NULL THEN 'I'
                WHEN i.LineId IS NULL THEN 'D' ELSE 'U' END,
           d.Quantity, i.Quantity
    FROM inserted AS i
    FULL JOIN deleted AS d ON d.LineId = i.LineId;
END;
GO
```

For general immutable identity enforcement, restrict key updates through permissions and controlled write paths or add explicit validation.

<a id="s10-what-trigger"></a>
### What is a Trigger?

**Simplest Definition:** A trigger is event-driven database code, not a routine the application normally calls with EXEC.

**How to Explain in an Interview:** I explain a trigger as behavior attached to an event rather than called directly by business code. DML triggers react to INSERT, UPDATE, or DELETE, while SQL Server also has separate DDL and logon trigger categories. For DML, AFTER executes after successful statement processing and INSTEAD OF replaces the requested action. The database can invoke triggers for multirow statements, including statements affecting no rows. I always inspect existing triggers during troubleshooting because an apparently simple write can invoke additional work or fail through hidden dependencies.

**Real-World Analogy or Example:** An order update can cause an audit insert even though the application's submitted SQL contains only the order UPDATE.

**Implementation Details:** Inspect the installed DML trigger and event subscriptions from the previous example.

```sql
SELECT tr.name AS TriggerName, tr.is_disabled, tr.is_instead_of_trigger,
       ev.type_desc AS TriggerEvent
FROM sys.triggers AS tr
JOIN sys.trigger_events AS ev ON ev.object_id = tr.object_id
WHERE tr.parent_id = OBJECT_ID(N'Notes10.OrderLine')
ORDER BY tr.name, ev.type_desc;
```

Metadata visibility depends on permissions. A trigger that appears enabled can still have behavior controlled by session context or other code; inspect its actual definition when diagnosing production behavior.

<a id="s10-after"></a>
### AFTER Trigger

**Simplest Definition:** An AFTER trigger runs after a DML statement has passed applicable constraint checks, but before its transaction commits.

**How to Explain in an Interview:** I use an AFTER trigger when the requested table modification should occur normally and additional transactional validation or recording follows. AFTER does not mean after commit; its work remains part of the same transaction. If a constraint rejects the statement, the AFTER trigger does not repair it afterward. If the trigger throws an error, the caller must handle the failed transaction correctly. I prefer a CHECK constraint for a simple row rule and reserve triggers for cases that cannot be expressed declaratively.

**Real-World Analogy or Example:** A teaching rule rejects unusually large order-line quantities after the write reaches trigger processing, illustrating that acceptance is still provisional.

**Implementation Details:** Alternative trigger for the isolated demo table. A real single-row quantity cap should ordinarily be a `CHECK`.

```sql
GO
CREATE OR ALTER TRIGGER Notes10.OrderLineChange
ON Notes10.OrderLine
AFTER INSERT, UPDATE
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted WHERE Quantity > 1000)
        THROW 51010, 'Demo quantity limit exceeded.', 1;
END;
GO
```

One invalid row rejects the statement; do not assume other rows partially succeed. Triggers default to `XACT_ABORT ON`; callers should use TRY/CATCH and inspect `XACT_STATE()` before any commit attempt.

<a id="s10-instead"></a>
### INSTEAD OF Trigger

**Simplest Definition:** An INSTEAD OF trigger replaces a requested DML action and must explicitly perform any desired underlying modification.

**How to Explain in an Interview:** I use an INSTEAD OF trigger when the requested operation needs controlled translation, commonly for writes through a view. The original action is not automatically applied after the trigger returns; the trigger must issue appropriate base-table statements. inserted and deleted describe the proposed action, not an already committed result. I preserve set semantics and validate all proposed rows. Underlying constraints still apply to the real statements performed by the trigger, and routing writes this way adds complexity that callers must understand.

**Real-World Analogy or Example:** A simplified order-line intake view accepts quantities and lets the database supply a fixed demo price.

**Implementation Details:** This view trigger is separate from the alternative table trigger. Base inserts can also fire the installed table AFTER trigger.

```sql
GO
CREATE OR ALTER VIEW Notes10.LineIntake
AS
SELECT LineId, OrderId, Quantity FROM Notes10.OrderLine;
GO
CREATE OR ALTER TRIGGER Notes10.LineIntakeInsert
ON Notes10.LineIntake
INSTEAD OF INSERT
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted WHERE Quantity IS NULL OR Quantity <= 0)
        THROW 51011, 'Positive quantity required.', 1;
    INSERT Notes10.OrderLine(LineId, OrderId, Quantity, UnitPrice)
    SELECT LineId, OrderId, Quantity, 1.00 FROM inserted;
END;
GO
```

Duplicate keys and missing required identifiers still fail. The fixed price is an explicit isolated demonstration policy, not production pricing logic.

<a id="s10-insert"></a>
### INSERT Trigger

**Simplest Definition:** An INSERT trigger reacts to an insert statement; `inserted` contains the proposed or newly inserted rows.

**How to Explain in an Interview:** For an INSERT trigger, I treat inserted as a relation containing every row from the statement. A single INSERT SELECT can add thousands of rows, so selecting one scalar from inserted loses data and creates nondeterministic behavior. An AFTER INSERT trigger can copy relevant columns into an audit table with one INSERT SELECT. The audit participates in the same transaction and disappears if that transaction rolls back. I avoid external notifications inside the trigger because database rollback cannot undo an already delivered email or network action.

**Real-World Analogy or Example:** Importing two order lines should produce two audit entries, not one arbitrarily selected entry.

**Implementation Details:** Replaces the table trigger with insert-only auditing. This bounded test writes only isolated fixtures and rolls back all its changes.

```sql
GO
CREATE OR ALTER TRIGGER Notes10.OrderLineChange
ON Notes10.OrderLine
AFTER INSERT
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    INSERT Notes10.OrderLineAudit(LineId, ActionName, NewQuantity)
    SELECT LineId, 'I', Quantity FROM inserted;
END;
GO
IF @@TRANCOUNT <> 0 THROW 51015, 'Run this demo without an ambient transaction.', 1;
BEGIN TRY
    BEGIN TRANSACTION;
    INSERT Notes10.OrderLine VALUES (11, 102, 1, 3.00), (12, 102, 4, 3.00);
    SELECT LineId, NewQuantity FROM Notes10.OrderLineAudit WHERE LineId IN (11, 12);
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

The test rejects an ambient transaction and rolls back its own work even on an error. Rolled-back identity allocations can leave harmless audit identifier gaps.

<a id="s10-update"></a>
### UPDATE Trigger

**Simplest Definition:** An UPDATE trigger can compare old rows in `deleted` with new rows in `inserted`.

**How to Explain in an Interview:** I compare inserted and deleted using a stable key when an UPDATE trigger needs actual before-and-after values. UPDATE of a column only indicates that the statement targeted the column; it does not prove that the value changed. I therefore compare values explicitly and handle nulls if the schema permits them. The comparison must work for all rows in a bulk update. If key updates are allowed, joining old and new rows by that mutable key is unreliable, so I require an immutable identifier or a different design.

**Real-World Analogy or Example:** Updating an order's price should not create a quantity-change audit row unless quantity really changed.

**Implementation Details:** The fixture quantity is non-nullable; this alternative explicitly rejects attempts to target its stable key, including no-op key assignments.

```sql
GO
CREATE OR ALTER TRIGGER Notes10.OrderLineChange
ON Notes10.OrderLine
AFTER UPDATE
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    IF UPDATE(LineId) THROW 51012, 'Demo LineId is immutable.', 1;
    INSERT Notes10.OrderLineAudit(LineId, ActionName, OldQuantity, NewQuantity)
    SELECT i.LineId, 'U', d.Quantity, i.Quantity
    FROM inserted AS i
    JOIN deleted AS d ON d.LineId = i.LineId
    WHERE i.Quantity <> d.Quantity;
END;
GO
```

For nullable values, add explicit null-transition checks; `NULL <> value` alone evaluates to unknown.

<a id="s10-delete"></a>
### DELETE Trigger

**Simplest Definition:** A DELETE trigger reacts to deleted rows, whose previous values are available in `deleted`.

**How to Explain in an Interview:** I use deleted to retain the old values needed for delete auditing or validation. An AFTER DELETE trigger runs after normal constraint processing but before commit, so its audit writes still roll back with the deletion. It cannot rescue a delete that a foreign key has already rejected. I also distinguish DELETE from TRUNCATE TABLE, because truncate does not fire DML DELETE triggers. If auditing every removal is mandatory, permissions and operational procedures must prevent bypasses rather than assuming one trigger covers all administrative actions.

**Real-World Analogy or Example:** A canceled demo line records its previous quantity even though the line no longer exists in the detail table.

**Implementation Details:** Replaces the previous alternative. This removal test is limited to disposable `Notes10` fixture rows and rolls back.

```sql
GO
CREATE OR ALTER TRIGGER Notes10.OrderLineChange
ON Notes10.OrderLine
AFTER DELETE
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    INSERT Notes10.OrderLineAudit(LineId, ActionName, OldQuantity)
    SELECT LineId, 'D', Quantity FROM deleted;
END;
GO
IF @@TRANCOUNT <> 0 THROW 51016, 'Run this demo without an ambient transaction.', 1;
BEGIN TRY
    BEGIN TRANSACTION;
    DELETE FROM Notes10.OrderLine WHERE LineId IN (1, 2);
    SELECT LineId, OldQuantity FROM Notes10.OrderLineAudit WHERE ActionName = 'D';
    ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

The test rejects an ambient transaction and cleans up on errors. Never substitute a live table into the example. Administrative privilege can disable or alter trigger-based auditing.

<a id="s10-transition"></a>
### inserted / deleted Tables

**Simplest Definition:** These trigger-scoped logical rowsets expose new and old versions of rows affected by a DML statement.

**How to Explain in an Interview:** I remember the transition tables by operation: INSERT supplies inserted, DELETE supplies deleted, and UPDATE supplies both. They are statement-scoped rowsets, not ordinary tables I can query later or modify directly. They may be empty, and their row order is undefined. For updates, I pair versions with an immutable key and compare only business-relevant attributes. I also avoid repeatedly scanning large transition sets because trigger work lengthens the original transaction and can make bulk operations much more expensive.

**Real-World Analogy or Example:** A quantity update has a before photograph and an after photograph for every changed line, not just one photograph for the statement.

**Implementation Details:** This update-only alternative demonstrates explicit pairing and a difference calculation.

```sql
GO
CREATE OR ALTER TRIGGER Notes10.OrderLineChange
ON Notes10.OrderLine
AFTER UPDATE
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    IF UPDATE(LineId) THROW 51013, 'Stable key required for pairing.', 1;
    INSERT Notes10.OrderLineAudit(LineId, ActionName, OldQuantity, NewQuantity)
    SELECT i.LineId, 'U', d.Quantity, i.Quantity
    FROM inserted AS i
    JOIN deleted AS d ON i.LineId = d.LineId
    WHERE CONVERT(bigint, i.Quantity) - d.Quantity <> 0;
END;
GO
```

Widening before subtraction avoids integer overflow in the comparison. Do not select transition rows into a single scalar variable.

<a id="s10-trigger-practices"></a>
### Trigger Best Practices

**Simplest Definition:** Keep triggers set-based, bounded, observable, and compatible with the caller's transaction and bulk statements.

**How to Explain in an Interview:** I keep triggers small and document their side effects because they execute implicitly. I handle multiple and zero affected rows, suppress row-count chatter, avoid result sets and network work, and prefer constraints where possible. I do not depend on unspecified trigger order or assume recursion settings will protect a poorly designed chain. Error handling must preserve failure visibility and leave rollback decisions clear to callers. Testing includes bulk statements, unchanged values, concurrency, and rollback behavior, since a one-row happy path proves very little.

**Real-World Analogy or Example:** An audit trigger records quantity changes in one set operation and lets the caller observe the original error if anything fails.

**Implementation Details:** Final table-trigger alternative handles all three events and forbids key updates. No catch block is necessary because it does not intend to recover.

```sql
GO
CREATE OR ALTER TRIGGER Notes10.OrderLineChange
ON Notes10.OrderLine
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    IF ROWCOUNT_BIG() = 0 RETURN;
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted) AND EXISTS (SELECT 1 FROM inserted)
       AND UPDATE(LineId)
        THROW 51014, 'LineId updates are unsupported in this demo.', 1;
    INSERT Notes10.OrderLineAudit(LineId, ActionName, OldQuantity, NewQuantity)
    SELECT COALESCE(i.LineId, d.LineId),
           CASE WHEN d.LineId IS NULL THEN 'I'
                WHEN i.LineId IS NULL THEN 'D' ELSE 'U' END,
           d.Quantity, i.Quantity
    FROM inserted AS i
    FULL JOIN deleted AS d ON i.LineId = d.LineId
    WHERE i.LineId IS NULL OR d.LineId IS NULL OR i.Quantity <> d.Quantity;
END;
GO
```

Check `ROWCOUNT_BIG()` before `SET` statements can reset the affected-row count. This teaching contract covers ordinary INSERT/UPDATE/DELETE, not arbitrary `MERGE` key-changing workflows. Callers using TRY/CATCH must roll back when `XACT_STATE()` is nonzero before rethrowing if they own the transaction; `-1` is uncommittable. Audit retention and sensitive-data controls remain separate requirements.

---

<a id="s10-cursors"></a>
## 10.2 Cursors

**Simplest Definition:** A cursor maintains a position over query rows so procedural code can fetch them individually.

**How to Explain in an Interview:** I reach for a cursor only when the task is genuinely sequential or requires per-row operations that cannot reasonably be represented as a set. Declaring a cursor defines its query and behavior; opening it establishes the result, fetching advances through rows, closing releases the active result, and deallocating releases the cursor reference. Cursor options affect scrolling, visibility, locking, and storage. I normally prefer a local, forward-only, read-only shape and include error-path cleanup because resource lifetime should not depend on every operation succeeding.

**Real-World Analogy or Example:** A clerk walks a short worklist in order, while a set-based query would process the whole list as one operation.

**Implementation Details:** Bounded, read-only example over the shared two-line fixture. It collects rows instead of emitting one result set per iteration.

```sql
DECLARE @LineId int;
DECLARE @Visited TABLE (LineId int PRIMARY KEY);
DECLARE line_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT LineId FROM Notes10.OrderLine ORDER BY LineId;
BEGIN TRY
    OPEN line_cursor;
    FETCH NEXT FROM line_cursor INTO @LineId;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        INSERT @Visited VALUES (@LineId);
        FETCH NEXT FROM line_cursor INTO @LineId;
    END;
    CLOSE line_cursor;
    DEALLOCATE line_cursor;
END TRY
BEGIN CATCH
    IF CURSOR_STATUS('local', 'line_cursor') >= 0 CLOSE line_cursor;
    IF CURSOR_STATUS('local', 'line_cursor') >= -1 DEALLOCATE line_cursor;
    THROW;
END CATCH;
SELECT LineId FROM @Visited ORDER BY LineId;
```

Each later cursor snippet is an independent batch. `@@FETCH_STATUS` is connection-wide, so inspect it immediately before another cursor fetch can overwrite it.

<a id="s10-what-cursor"></a>
### What is a Cursor?

**Simplest Definition:** A cursor is a server-side iterator with explicit state and configurable navigation and visibility behavior.

**How to Explain in an Interview:** I describe a cursor as an iterator over a SQL result, not as the only way to process rows. It introduces procedural state and repeated fetch overhead, and some cursor types also materialize rows or retain locks. Static, keyset, and dynamic cursors differ in how they expose changes made after opening. Those choices matter for correctness as well as performance. For a small unavoidable sequential task, a carefully scoped cursor can be acceptable, but I first look for joins, aggregates, or window functions that express the requirement directly.

**Real-World Analogy or Example:** Reading one queued line at a time resembles moving a bookmark through a list rather than sorting and totaling the list all at once.

**Implementation Details:** This local iterator needs no schema objects.

```sql
DECLARE @Id int, @Sum int = 0;
DECLARE demo_iterator CURSOR LOCAL FAST_FORWARD FOR
    SELECT v.Id FROM (VALUES (1), (2), (3)) AS v(Id) ORDER BY v.Id;
OPEN demo_iterator;
FETCH NEXT FROM demo_iterator INTO @Id;
WHILE @@FETCH_STATUS = 0
BEGIN
    SET @Sum += @Id;
    FETCH NEXT FROM demo_iterator INTO @Id;
END;
CLOSE demo_iterator;
DEALLOCATE demo_iterator;
SELECT @Sum AS SumOfIds;
```

The bounded arithmetic has no expected failure path; use the TRY/CATCH cleanup pattern from Cursors when row processing can fail. A simple `SUM` is preferable for this actual calculation.

<a id="s10-declare"></a>
### DECLARE CURSOR

**Simplest Definition:** `DECLARE CURSOR` names the cursor, selects its options, and associates a query without opening it.

**How to Explain in an Interview:** I specify cursor options deliberately instead of relying on connection defaults. LOCAL limits scope, while FAST_FORWARD requests an optimized forward-only, read-only cursor suitable for one pass. If I need backward navigation or a fixed snapshot-like membership, I choose an appropriate different type and accept the additional cost. Declaration alone does not fetch the data. I also keep the projection narrow because unnecessary columns increase movement or worktable storage, and I use ORDER BY only when processing order actually matters.

**Real-World Analogy or Example:** Declaring a cursor is writing the worklist specification; opening it is obtaining the actual list to traverse.

**Implementation Details:** This demonstrates the declared-but-closed state, then releases the unused definition.

```sql
DECLARE demo_declared CURSOR LOCAL FAST_FORWARD FOR
    SELECT LineId, Quantity
    FROM Notes10.OrderLine
    WHERE OrderId = 101
    ORDER BY LineId;
SELECT CURSOR_STATUS('local', 'demo_declared') AS BeforeOpen;
DEALLOCATE demo_declared;
```

A declared closed cursor normally reports `-1`. FAST_FORWARD cannot also be scrollable or updatable; the optimizer may choose different internal strategies while preserving its requested semantics.

<a id="s10-open"></a>
### OPEN

**Simplest Definition:** `OPEN` initializes a declared cursor's result and positions it before the first row.

**How to Explain in an Interview:** Opening a cursor starts its active lifetime and may perform substantial work before the first fetch. A static cursor materializes its result in a tempdb worktable, while other cursor types have different visibility and storage behavior. OPEN does not assign the first row to application variables; a FETCH is still required. I consider opening cost, memory, tempdb usage, and transaction isolation when choosing a cursor type. Long-lived cursors can retain resources and interfere with other work even when the loop itself looks simple.

**Real-World Analogy or Example:** A static cursor prints a worklist at opening time, so later navigation reads that captured list rather than reconstructing it each time.

**Implementation Details:** STATIC illustrates materialization; this is not a general transaction snapshot isolation guarantee.

```sql
DECLARE @LineId int, @Quantity int;
DECLARE demo_open CURSOR LOCAL STATIC READ_ONLY FOR
    SELECT LineId, Quantity FROM Notes10.OrderLine ORDER BY LineId;
OPEN demo_open;
SELECT CURSOR_STATUS('local', 'demo_open') AS AfterOpen;
FETCH NEXT FROM demo_open INTO @LineId, @Quantity;
IF @@FETCH_STATUS = 0
    SELECT @LineId AS FirstLineId, @Quantity AS Quantity;
CLOSE demo_open;
DEALLOCATE demo_open;
```

Cursor state can be open even for an empty result. Materialization cost grows with the rows and projected width; monitor tempdb for realistic workloads.

<a id="s10-fetch"></a>
### FETCH

**Simplest Definition:** `FETCH` moves to a cursor row and optionally assigns its column values to variables.

**How to Explain in an Interview:** I fetch into variables whose count, order, and types match the cursor projection, then immediately test @@FETCH_STATUS before using them. A zero status indicates success; end-of-result and missing-row statuses must not be treated as valid data. For a forward-only cursor, FETCH NEXT is the relevant navigation operation. I put the next fetch on every loop path so a continue statement cannot accidentally create an infinite loop. Nested cursor operations require extra care because they overwrite the same connection-level fetch status.

**Real-World Analogy or Example:** A clerk reads the next line, checks whether a line was actually obtained, and only then adds its quantity to a tally.

**Implementation Details:** The empty-input result is zero, and no stale variable is processed after the final failed fetch.

```sql
DECLARE @Quantity int, @Total bigint = 0;
DECLARE demo_fetch CURSOR LOCAL FAST_FORWARD FOR
    SELECT Quantity FROM Notes10.OrderLine WHERE OrderId = 101 ORDER BY LineId;
OPEN demo_fetch;
FETCH NEXT FROM demo_fetch INTO @Quantity;
WHILE @@FETCH_STATUS = 0
BEGIN
    SET @Total += CONVERT(bigint, @Quantity);
    FETCH NEXT FROM demo_fetch INTO @Quantity;
END;
CLOSE demo_fetch;
DEALLOCATE demo_fetch;
SELECT @Total AS TotalQuantity;
```

The fixture keeps this arithmetic bounded. For real arithmetic or writes that can fail, add the cleanup TRY/CATCH pattern; a set-based `SUM` remains better here.

<a id="s10-close"></a>
### CLOSE

**Simplest Definition:** `CLOSE` releases the active cursor result while leaving its declaration available for reopening.

**How to Explain in an Interview:** I distinguish closing a cursor from deallocating it. CLOSE ends the active result and releases cursor-specific resources, but the cursor name and definition still exist and can be reopened. It does not necessarily release every transaction lock, because transaction lifetime is a separate concern. I close explicitly when processing ends rather than waiting for scope cleanup. In an error handler, I check cursor status before closing, since attempting to close an already closed or nonexistent cursor can hide the original error.

**Real-World Analogy or Example:** Closing a worklist puts away the current printed copy while keeping the saved report definition for another run.

**Implementation Details:** Observe that the definition survives closing.

```sql
DECLARE demo_close CURSOR LOCAL FAST_FORWARD FOR
    SELECT LineId FROM Notes10.OrderLine ORDER BY LineId;
OPEN demo_close;
CLOSE demo_close;
SELECT CURSOR_STATUS('local', 'demo_close') AS ClosedState;
OPEN demo_close;
CLOSE demo_close;
DEALLOCATE demo_close;
```

Reopening can obtain a different result if data changed. Closing is not `COMMIT` or `ROLLBACK`; any explicit transaction must be completed by its owner independently.

<a id="s10-deallocate"></a>
### DEALLOCATE

**Simplest Definition:** `DEALLOCATE` removes a cursor reference; resources are finally released when its last reference is removed.

**How to Explain in an Interview:** I deallocate cursors after closing them so their names and associated resources do not outlive the work. SQL Server can have more than one reference to a cursor, so deallocation removes a reference rather than necessarily destroying the underlying cursor immediately. For the common local named cursor, closing and then deallocating is clear and predictable. I include this cleanup on error paths as well. Resource cleanup does not imply transaction completion, and I avoid using global cursors that accidentally couple otherwise unrelated batches.

**Real-World Analogy or Example:** Deallocation removes the saved worklist handle, rather than merely putting the current list away.

**Implementation Details:** Final status is `-3`, meaning that this local named cursor does not exist.

```sql
DECLARE demo_deallocate CURSOR LOCAL FAST_FORWARD FOR
    SELECT LineId FROM Notes10.OrderLine WHERE OrderId = 101;
BEGIN TRY
    OPEN demo_deallocate;
    CLOSE demo_deallocate;
    DEALLOCATE demo_deallocate;
END TRY
BEGIN CATCH
    IF CURSOR_STATUS('local', 'demo_deallocate') >= 0 CLOSE demo_deallocate;
    IF CURSOR_STATUS('local', 'demo_deallocate') >= -1 DEALLOCATE demo_deallocate;
    THROW;
END CATCH;
SELECT CURSOR_STATUS('local', 'demo_deallocate') AS ReleasedState;
```

Cursor variables have additional reference/status nuances; the guards here are for a local named cursor. Do not swallow the original error after cleaning up.

<a id="s10-set"></a>
### Cursor vs Set-Based Queries

**Simplest Definition:** A cursor expresses row-by-row control flow; set-based SQL describes a transformation over a relation.

**How to Explain in an Interview:** I prefer set-based SQL because it gives the optimizer a complete relational operation and usually avoids repeated fetches, statement execution, and logging overhead. That is not a claim that every set statement is cheap; large joins can spill, and large updates can hold many locks. Some sequential algorithms or per-item administrative operations genuinely require iteration. I compare semantics first, then measure realistic workloads. When batching is necessary, I use explicit stable progress keys and transaction boundaries rather than introducing an unbounded cursor by habit.

**Real-World Analogy or Example:** Raising all demo line prices by a percentage is one transformation, not a clerk opening and editing every line separately.

**Implementation Details:** A local table variable keeps this write isolated and demonstrates the preferred set-based form.

```sql
DECLARE @Prices TABLE (
    LineId int PRIMARY KEY,
    UnitPrice decimal(10,2) NOT NULL
);
INSERT @Prices VALUES (1, 10.00), (2, 5.00);
UPDATE @Prices
SET UnitPrice = CAST(UnitPrice * 1.05 AS decimal(10,2));
SELECT LineId, UnitPrice FROM @Prices ORDER BY LineId;
```

One statement can still overflow or escalate locks on real tables. Define rounding and concurrency requirements before equating a procedural loop with a set rewrite.
