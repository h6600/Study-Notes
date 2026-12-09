Notes are prepared by Harshal Dhake

<pre>
<a href="#s12">12. TRANSACTIONS AND CONCURRENCY</a>
│   │
│   ├── <a href="#s12-transactions">12.1 Transactions</a>
│   │   ├── <a href="#s12-begin">BEGIN TRANSACTION</a>
│   │   ├── <a href="#s12-commit">COMMIT</a>
│   │   ├── <a href="#s12-rollback">ROLLBACK</a>
│   │   ├── <a href="#s12-save">SAVE TRANSACTION</a>
│   │   └── <a href="#s12-nested">Nested Transactions</a>
│   │
│   ├── <a href="#s12-acid">12.2 ACID Properties</a>
│   │   ├── <a href="#s12-atomicity">Atomicity</a>
│   │   ├── <a href="#s12-consistency">Consistency</a>
│   │   ├── <a href="#s12-isolation">Isolation</a>
│   │   └── <a href="#s12-durability">Durability</a>
│   │
│   ├── <a href="#s12-levels">12.3 Isolation Levels</a>
│   │   ├── <a href="#s12-uncommitted">READ UNCOMMITTED</a>
│   │   ├── <a href="#s12-committed">READ COMMITTED</a>
│   │   ├── <a href="#s12-repeatable">REPEATABLE READ</a>
│   │   ├── <a href="#s12-snapshot">SNAPSHOT</a>
│   │   └── <a href="#s12-serializable">SERIALIZABLE</a>
│   │
│   └── <a href="#s12-problems">12.4 Concurrency Problems</a>
│       ├── <a href="#s12-dirty">Dirty Reads</a>
│       ├── <a href="#s12-nonrepeatable">Non-Repeatable Reads</a>
│       ├── <a href="#s12-phantom">Phantom Reads</a>
│       ├── <a href="#s12-blocking">Blocking</a>
│       ├── <a href="#s12-deadlocks">Deadlocks</a>
│       ├── <a href="#s12-escalation">Lock Escalation</a>
│       └── <a href="#s12-optimistic">Optimistic vs Pessimistic Concurrency</a>
│
</pre>

<a id="s12"></a>
# 12. TRANSACTIONS AND CONCURRENCY

**Simplest Definition:** Transactions group changes into one logical outcome; concurrency rules control how overlapping work observes and changes data.

**How to Explain in an Interview:** I treat a transaction as a business boundary rather than a wrapper around every statement. A transfer must debit and credit together, while concurrent requests must not spend the same balance twice. SQL Server combines logging, locking, and optionally row versioning to provide those guarantees. I choose isolation from the anomalies the business can tolerate, keep transactions short, and handle failures explicitly. Stronger isolation can increase contention, while versioning consumes storage and does not eliminate writer conflicts.

**Real-World Analogy or Example:** A bank transfer changes two accounts but must look like one accepted or rejected operation.

**Implementation Details:** T-SQL throughout. Examples are isolated teaching scripts, **not executed**. Use only a disposable SQL Server database, never production. This shared fixture is created once in each participating session; leaf snippets assume it exists and start with no open transaction unless stated. Local tables cannot demonstrate cross-session contention: two-session walkthroughs below use explicitly defined permanent lab objects instead.

```sql
CREATE TABLE #Accounts
(
    AccountId int NOT NULL PRIMARY KEY,
    Balance decimal(12,2) NOT NULL CHECK (Balance >= 0),
    Version rowversion NOT NULL
);
INSERT #Accounts (AccountId, Balance) VALUES (1, 100.00), (2, 50.00);
SELECT AccountId, Balance, Version FROM #Accounts ORDER BY AccountId;
```

`rowversion` is an automatically changing binary token, not a time. Reset changed sample balances between demonstrations as needed. No example changes database configuration.

---

<a id="s12-transactions"></a>
## 12.1 Transactions

**Simplest Definition:** An explicit transaction starts with `BEGIN TRANSACTION` and ends with the outermost commit or a full rollback.

**How to Explain in an Interview:** My transaction pattern defines ownership, performs the smallest necessary work, and guarantees cleanup on errors. I normally enable XACT_ABORT for data modification and use TRY CATCH with THROW to preserve the original error. In the catch block, XACT_STATE tells me whether a transaction exists and whether it is still committable. A nested procedure cannot blindly commit or roll back its caller's work, so reusable code needs an ownership or savepoint contract rather than assuming it always owns the transaction.

**Real-World Analogy or Example:** Transfer funds only if the debit succeeds, otherwise restore the starting balances.

**Implementation Details:** This example owns the entire transaction. `XACT_STATE() = -1` permits only full rollback, not commit or savepoint rollback. `THROW` preserves the caught error; `@@TRANCOUNT` measures nesting, not committability.

```sql
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #Accounts SET Balance = Balance - 10 WHERE AccountId = 1;
    IF @@ROWCOUNT <> 1 THROW 50001, 'Source account not found.', 1;
    UPDATE #Accounts SET Balance = Balance + 10 WHERE AccountId = 2;
    IF @@ROWCOUNT <> 1 THROW 50002, 'Target account not found.', 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

<a id="s12-begin"></a>
### BEGIN TRANSACTION

**Simplest Definition:** `BEGIN TRANSACTION` establishes an explicit transaction and increments the session's transaction count.

**How to Explain in an Interview:** Beginning a transaction establishes a boundary, but does not immediately mean every row or table is locked. Locks arise as statements access resources, and the engine generally records the transaction in the log when loggable work occurs. The important operational risk is leaving that boundary open while waiting for a user or a remote service. That can retain locks and log records much longer than expected. I therefore begin immediately before the dependent database work and ensure every exit closes it.

**Real-World Analogy or Example:** Open the checkout reservation only when payment and stock changes are ready, not while the customer browses.

**Implementation Details:** Inspect the count and state inside a deliberately rolled-back transaction. Named transactions do not create independent nested units. Avoid mixing this pattern with implicit transactions without understanding the resulting count.

```sql
BEGIN TRANSACTION;
SELECT @@TRANCOUNT AS NestingCount, XACT_STATE() AS TransactionState;
UPDATE #Accounts SET Balance = Balance + 1 WHERE AccountId = 1;
ROLLBACK TRANSACTION;
SELECT @@TRANCOUNT AS FinalCount; -- 0 when entered without a transaction
```

<a id="s12-commit"></a>
### COMMIT

**Simplest Definition:** `COMMIT` completes the outermost transaction or merely decrements the count of an inner transaction.

**How to Explain in an Interview:** A commit is meaningful for durability only at the outermost transaction boundary. If a procedure begins and commits inside an existing transaction, its commit just reduces TRANCOUNT; the caller can still roll everything back. Under normal fully durable settings, successful outer commit waits for the required log flush, not for every changed data page to reach disk. I also distinguish database commit from notifying external systems, because an email or HTTP call is not automatically enlisted in that same atomic boundary.

**Real-World Analogy or Example:** An inner department approves a purchase, but the company's final approval still determines whether it happens.

**Implementation Details:** The inner change remains reversible. This snippet is an observation, not an instruction to commit transactions owned by callers.

```sql
BEGIN TRANSACTION;
BEGIN TRANSACTION;
UPDATE #Accounts SET Balance = Balance + 3 WHERE AccountId = 2;
COMMIT TRANSACTION;
SELECT @@TRANCOUNT AS StillOpen; -- 1
ROLLBACK TRANSACTION; -- Also reverses the inner update
```

<a id="s12-rollback"></a>
### ROLLBACK

**Simplest Definition:** A full rollback undoes a transaction's changes and resets its nesting count to zero.

**How to Explain in an Interview:** Rollback restores transactional database changes, not every effect an application may have caused. Identity values can remain consumed, and an external message already sent cannot be unsent by SQL Server. A full rollback also cancels all nested transaction scopes in the session, which is why blindly rolling back in shared procedures is dangerous. Undo itself can take time and continue holding resources, so cancellation is not always instant. I use explicit error handling and keep irreversible side effects outside the transaction.

**Real-World Analogy or Example:** Cancel a failed transfer before sending a receipt; restoring balances cannot retract a receipt already delivered.

**Implementation Details:** Constraint failure under `XACT_ABORT ON` is handled by checking state. The negative balance is deliberately invalid and must never be treated as success.

```sql
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #Accounts SET Balance = -1 WHERE AccountId = 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    SELECT ERROR_NUMBER() AS Failure, XACT_STATE() AS StateBeforeCleanup;
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

<a id="s12-save"></a>
### SAVE TRANSACTION

**Simplest Definition:** A savepoint marks a position that a committable transaction can partially roll back to.

**How to Explain in an Interview:** A savepoint lets a reusable operation undo its own changes without necessarily discarding its caller's earlier work. It is not a nested commit and it does not reduce TRANCOUNT when rolled back. The critical limitation is an uncommittable transaction: XACT_STATE minus one requires the owner to perform a full rollback, because partial rollback needs log writes. Savepoints are also unsupported in distributed transactions. I use them only with a documented ownership contract and propagate errors so the caller can choose the final outcome.

**Real-World Analogy or Example:** Keep the accepted invoice header but undo an optional adjustment before deciding whether to save the invoice.

**Implementation Details:** No error is raised here, so rollback to the savepoint remains legal. Some escalated or converted locks may remain after savepoint rollback.

```sql
BEGIN TRANSACTION;
UPDATE #Accounts SET Balance = Balance + 1 WHERE AccountId = 1;
SAVE TRANSACTION OptionalAdjustment;
UPDATE #Accounts SET Balance = Balance + 8 WHERE AccountId = 2;
ROLLBACK TRANSACTION OptionalAdjustment;
SELECT @@TRANCOUNT AS StillOne, AccountId, Balance FROM #Accounts;
ROLLBACK TRANSACTION; -- Teaching example leaves no committed change
```

<a id="s12-nested"></a>
### Nested Transactions

**Simplest Definition:** SQL Server counts nested transaction statements but normally has only one actual local transaction per session.

**How to Explain in an Interview:** Nested BEGIN statements are a counting mechanism, not independently durable transactions. An inner COMMIT cannot protect its changes from an outer rollback, and a full inner rollback resets the entire count. For composable procedures, I capture the entry count, begin only when I own the transaction, otherwise create a savepoint. On failure I roll back my own transaction, or my savepoint if the shared transaction remains committable. If it is doomed, I rethrow and require the owning caller to roll everything back.

**Real-World Analogy or Example:** A transfer helper participates in checkout's transaction rather than independently finalizing the customer's order.

**Implementation Details:** This block illustrates the procedure-body pattern on the fixture. The caller must handle a rethrown doomed transaction. It assumes a local transaction and no colliding savepoint name.

```sql
DECLARE @EntryCount int = @@TRANCOUNT;
IF @EntryCount = 0 BEGIN TRANSACTION;
ELSE SAVE TRANSACTION AccountHelper;
BEGIN TRY
    UPDATE #Accounts SET Balance = Balance + 1 WHERE AccountId = 2;
    IF @EntryCount = 0 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @EntryCount = 0 AND XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    ELSE IF @EntryCount > 0 AND XACT_STATE() = 1
        ROLLBACK TRANSACTION AccountHelper;
    THROW;
END CATCH;
```

---

<a id="s12-acid"></a>
## 12.2 ACID Properties

**Simplest Definition:** ACID describes atomicity, consistency, isolation, and durability: four complementary guarantees for reliable transactions.

**How to Explain in an Interview:** I explain ACID through a transfer: both balance changes happen together, constraints remain valid, concurrent requests see an allowed view, and acknowledged commits survive the failures covered by the durability configuration. Those guarantees are related but not interchangeable. A transaction can be atomic yet implement the wrong business rule, and a low isolation level can expose anomalies despite correct rollback behavior. SQL Server provides mechanisms, while the application still chooses boundaries, isolation, constraints, and retry behavior appropriate to the business.

**Real-World Analogy or Example:** A transfer of five units should preserve the total balance as well as obey each account's nonnegative constraint.

**Implementation Details:** The total check is a teaching invariant, not a scalable cross-account auditing strategy. Concurrent permanent-table implementations must define appropriate access and isolation.

```sql
BEGIN TRANSACTION;
DECLARE @Before decimal(13,2) = (SELECT SUM(Balance) FROM #Accounts);
UPDATE #Accounts SET Balance = Balance - 5 WHERE AccountId = 1;
UPDATE #Accounts SET Balance = Balance + 5 WHERE AccountId = 2;
SELECT @Before AS BeforeTotal, SUM(Balance) AS AfterTotal FROM #Accounts;
ROLLBACK TRANSACTION;
```

<a id="s12-atomicity"></a>
### Atomicity

**Simplest Definition:** Atomicity means all intended transactional changes succeed together or are undone together.

**How to Explain in an Interview:** Atomicity prevents a partially completed business operation from becoming the final database state. Two separate autocommit updates are not an atomic transfer, even if they usually run milliseconds apart. I place the related changes in one explicit transaction, verify expected row counts, and roll back on failure. Statement failure alone does not always roll back the entire transaction, so I do not rely on that assumption. TRY CATCH, XACT_ABORT, state-aware cleanup, and rethrowing make the failure boundary clear to callers.

**Real-World Analogy or Example:** If the destination account does not exist, the source must not lose money.

**Implementation Details:** The missing destination deliberately triggers a full rollback. Code owns its transaction and uses the root fixture.

```sql
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #Accounts SET Balance = Balance - 5 WHERE AccountId = 1;
    UPDATE #Accounts SET Balance = Balance + 5 WHERE AccountId = 999;
    IF @@ROWCOUNT <> 1 THROW 50003, 'Missing destination.', 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

<a id="s12-consistency"></a>
### Consistency

**Simplest Definition:** Consistency means a transaction preserves the database's declared constraints and required business invariants.

**How to Explain in an Interview:** Consistency is not a promise that SQL Server understands every business rule. The engine can enforce primary keys, foreign keys, checks, and uniqueness, while application logic must correctly preserve rules such as a balanced transfer. I push stable row and relationship invariants into declarative constraints because every writer then encounters them. Cross-row rules may require carefully designed transactional access. A perfectly atomic transaction can still commit an incorrect amount if the code never expresses the relevant rule or checks its inputs.

**Real-World Analogy or Example:** The account check constraint rejects overdrafts even if an application forgets its own validation.

**Implementation Details:** Use an atomic predicate rather than a separate balance read followed by an unconditional update. The affected-row check distinguishes acceptance from rejection.

```sql
DECLARE @Amount decimal(12,2) = 20.00;
IF @Amount <= 0 THROW 50004, 'Amount must be positive.', 1;
BEGIN TRANSACTION;
UPDATE #Accounts
SET Balance = Balance - @Amount
WHERE AccountId = 1 AND Balance >= @Amount;
SELECT @@ROWCOUNT AS AcceptedDebit; -- 0 means missing account or insufficient funds
ROLLBACK TRANSACTION;
```

<a id="s12-isolation"></a>
### Isolation

**Simplest Definition:** Isolation defines which effects of concurrent transactions a transaction may observe.

**How to Explain in an Interview:** Isolation is a choice about permitted anomalies and coordination costs, not simply a switch for locking. Locking READ COMMITTED prevents dirty reads but can return different committed values on repeated statements. RCSI provides committed statement snapshots, whereas SNAPSHOT provides a transaction snapshot and can reject conflicting updates. SERIALIZABLE protects qualifying ranges but can increase blocking and deadlocks. I start with the actual invariant, then select isolation and access patterns that preserve it instead of applying NOLOCK whenever a query waits.

**Real-World Analogy or Example:** A reconciliation task may need one stable view, whereas a dashboard might accept each statement's latest committed view.

**Implementation Details:** This session-only setting illustrates repeatable existing rows. It does not configure row versioning; always restore connection settings before pooling or reuse.

```sql
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
BEGIN TRANSACTION;
SELECT Balance FROM #Accounts WHERE AccountId = 1;
SELECT Balance FROM #Accounts WHERE AccountId = 1;
ROLLBACK TRANSACTION;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

<a id="s12-durability"></a>
### Durability

**Simplest Definition:** Durability means a committed transaction survives failures covered by the database's logging and storage guarantees.

**How to Explain in an Interview:** SQL Server normally acknowledges a fully durable commit after its log records reach stable storage; changed data pages can be written later. Crash recovery redoes durable committed work and undoes incomplete work. This is different from backups, which protect against broader loss and support point in time recovery. Delayed durability changes the acknowledgement guarantee and can lose recently acknowledged work after a crash. I therefore verify the actual configuration and recovery requirements rather than assuming every successful response proves the same level of persistence.

**Real-World Analogy or Example:** A durable journal receipt can reconstruct a ledger page after a crash; backups protect against losing the journal itself.

**Implementation Details:** Read-only metadata inspection; no durability setting is changed. HA commit modes and storage reliability further define failure guarantees.

```sql
SELECT name, recovery_model_desc, delayed_durability_desc
FROM sys.databases
WHERE database_id = DB_ID();
SELECT @@TRANCOUNT AS OpenTransactionCount, XACT_STATE() AS CurrentState;
```

---

<a id="s12-levels"></a>
## 12.3 Isolation Levels

**Simplest Definition:** Isolation levels select the visibility and protection rules used by a transaction's reads and writes.

**How to Explain in an Interview:** I compare isolation levels by dirty reads, repeatability, phantoms, and write conflicts. READ UNCOMMITTED tolerates uncommitted observations. Locking READ COMMITTED protects each read but not a whole transaction's repeated view. REPEATABLE READ retains existing row protection, and SERIALIZABLE adds range protection. SNAPSHOT instead uses transaction-level versions and detects update conflicts. READ COMMITTED can also use statement-level versions when RCSI is enabled. Versioning still requires writer locks and version storage, so it reduces certain blocking rather than eliminating all contention.

**Real-World Analogy or Example:** Choose between reading the latest approved page, freezing one edition, or reserving the relevant shelf against changes.

**Implementation Details:** Inspect prerequisites without changing them. `ALLOW_SNAPSHOT_ISOLATION` must be ON for SNAPSHOT; RCSI requires `READ_COMMITTED_SNAPSHOT` ON, configured separately by an administrator.

```sql
SELECT name, is_read_committed_snapshot_on, snapshot_isolation_state_desc
FROM sys.databases
WHERE database_id = DB_ID();
SELECT transaction_isolation_level
FROM sys.dm_exec_sessions
WHERE session_id = @@SPID;
```

<a id="s12-uncommitted"></a>
### READ UNCOMMITTED

**Simplest Definition:** READ UNCOMMITTED allows reads of uncommitted modifications and other inconsistent observations.

**How to Explain in an Interview:** READ UNCOMMITTED trades correctness for avoiding many data-lock waits. It can expose changes that are later rolled back, and allocation or row movement can cause missing or duplicated observations. NOLOCK usually requests the same read behavior for a table; it is not a safe cure for slow queries. These reads still acquire schema stability locks and can block behind schema modification. For consistent reporting with less reader writer contention, I evaluate indexing, transaction duration, and committed row versioning instead.

**Real-World Analogy or Example:** Counting boxes while workers move and relabel them can count one twice or include a shipment later cancelled.

**Implementation Details:** Observation only: this local fixture cannot exhibit another session's dirty writes. Use the permanent two-session fixture under concurrency problems to reproduce them. Restore the setting.

```sql
SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;
SELECT SUM(Balance) AS PotentiallyInconsistentTotal FROM #Accounts;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

<a id="s12-committed"></a>
### READ COMMITTED

**Simplest Definition:** READ COMMITTED prevents dirty reads, using locks or statement-level row versions depending on database configuration.

**How to Explain in an Interview:** READ COMMITTED is SQL Server's common default, but its implementation depends on RCSI. With RCSI off, readers generally take shared data locks that are released as the statement progresses, and can wait for writers. With RCSI on, each statement reads a committed snapshot without ordinary shared data locks. Neither mode guarantees that two statements in one transaction see the same value. Writers still coordinate through locks, and read then write business logic still needs protection against stale decisions.

**Real-World Analogy or Example:** Two dashboard queries can legitimately show different approved balances if another transaction commits between them.

**Implementation Details:** This does not enable RCSI. SQL Server row-version storage location depends on version and ADR configuration; long readers can retain substantial versions.

```sql
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
SELECT is_read_committed_snapshot_on AS UsesStatementVersions
FROM sys.databases WHERE database_id = DB_ID();
BEGIN TRANSACTION;
SELECT Balance FROM #Accounts WHERE AccountId = 1;
SELECT Balance FROM #Accounts WHERE AccountId = 1;
COMMIT TRANSACTION;
```

<a id="s12-repeatable"></a>
### REPEATABLE READ

**Simplest Definition:** REPEATABLE READ holds read locks until transaction end so already-read rows cannot be changed by competing transactions.

**How to Explain in an Interview:** REPEATABLE READ protects the values of rows I have read for the rest of the transaction. That is stronger than locking READ COMMITTED, but it does not generally protect gaps where new qualifying rows could be inserted. Repeating a range query can therefore return extra rows, which are phantoms. Holding shared locks longer also increases contention and can cause conversion deadlocks when several readers later update. I use it for the guarantee it provides, not as a substitute for serializable range protection.

**Real-World Analogy or Example:** Existing qualifying accounts cannot change during a review, but a newly created qualifying account can still appear.

**Implementation Details:** On a shared permanent table, inserts into unprotected gaps may appear between these queries. The local fixture demonstrates syntax only.

```sql
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
BEGIN TRANSACTION;
SELECT AccountId, Balance FROM #Accounts WHERE Balance >= 50;
-- Another session could insert a new qualifying row in a shared table.
SELECT AccountId, Balance FROM #Accounts WHERE Balance >= 50;
ROLLBACK TRANSACTION;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

<a id="s12-snapshot"></a>
### SNAPSHOT

**Simplest Definition:** SNAPSHOT reads committed versions from a transaction-consistent snapshot and rejects certain concurrent update conflicts.

**How to Explain in an Interview:** SNAPSHOT is an opt-in transaction isolation level requiring ALLOW_SNAPSHOT_ISOLATION to be enabled beforehand. Its view is established by the transaction's first data access, not simply by the BEGIN statement. Readers usually avoid ordinary data-lock waits, but writers still lock, and updating a row changed since the snapshot can fail with error 3960. I roll back and reevaluate the whole business operation on conflict. Snapshot isolation is not serializable: separate writes based on a shared predicate can still permit write skew.

**Real-World Analogy or Example:** A reviewer sees one ledger edition, but cannot overwrite an account that another cashier changed after that edition.

**Implementation Details:** Requires an already provisioned disposable database with snapshot isolation ON; otherwise the snippet throws before entering a transaction. No configuration is changed. Version retention can pressure TempDB or ADR's persistent version store.

```sql
IF NOT EXISTS
(
    SELECT 1 FROM sys.databases
    WHERE database_id = DB_ID() AND snapshot_isolation_state = 1
)
    THROW 50005, 'Snapshot isolation prerequisite not met.', 1;
SET TRANSACTION ISOLATION LEVEL SNAPSHOT;
BEGIN TRY
    BEGIN TRANSACTION;
    SELECT Balance FROM #Accounts WHERE AccountId = 1;
    UPDATE #Accounts SET Balance = Balance + 1 WHERE AccountId = 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
    THROW;
END CATCH;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

<a id="s12-serializable"></a>
### SERIALIZABLE

**Simplest Definition:** SERIALIZABLE protects reads and qualifying key ranges until transaction completion, preventing phantoms.

**How to Explain in an Interview:** SERIALIZABLE gives the strongest lock-based isolation level by protecting both rows already read and relevant ranges where matching rows could appear. SQL Server can use key range locks with suitable indexes, or broader protection when access paths require it. That makes it useful for invariants involving absence, such as inserting only when a key is missing. The trade-off is longer and potentially wider blocking plus deadlock risk. I combine it with supporting indexes, short transactions, uniqueness constraints, and a defined retry strategy.

**Real-World Analogy or Example:** Reserving account number three includes protecting its empty slot until the insert decision completes.

**Implementation Details:** The primary key supports an equality-range probe. `UPDLOCK` reduces competing shared-to-exclusive conversion races; it does not guarantee freedom from every deadlock.

```sql
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM #Accounts WITH (UPDLOCK) WHERE AccountId = 3)
    INSERT #Accounts (AccountId, Balance) VALUES (3, 0);
ROLLBACK TRANSACTION;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

---

<a id="s12-problems"></a>
## 12.4 Concurrency Problems

**Simplest Definition:** Concurrency problems are incorrect observations, conflicting modifications, or waits caused by overlapping transactions.

**How to Explain in an Interview:** I separate correctness anomalies from coordination symptoms. Dirty, nonrepeatable, and phantom reads describe what a transaction can observe, while blocking is a normal wait and a deadlock is a cycle that cannot resolve without a victim. Lost updates require an explicit write protection strategy as well. My diagnosis starts with the business invariant and a reproducible session schedule, then examines locks, plans, and transaction duration. Changing isolation blindly may hide a symptom while introducing incorrect results or more expensive contention elsewhere.

**Real-World Analogy or Example:** Two cashiers updating the same ledger can read drafts, overwrite each other, wait in line, or each hold something the other needs.

**Implementation Details:** **Optional isolated two-session lab setup, not run:** create once in a disposable database before the dirty/nonrepeatable/phantom/blocking/deadlock examples. Both sessions use this same database. Do not execute schedules unattended; cancel or roll back open sessions promptly.

```sql
CREATE TABLE dbo.ConcurrencyLab
(
    Id int NOT NULL PRIMARY KEY,
    Amount int NOT NULL CHECK (Amount >= 0)
);
INSERT dbo.ConcurrencyLab (Id, Amount) VALUES (1, 100), (2, 50);
SELECT Id, Amount FROM dbo.ConcurrencyLab ORDER BY Id;
```

Each schedule assumes setup state, no other users, and no open transaction. Restore setup amounts between schedules. Lab-only cleanup after both sessions finish: `DROP TABLE dbo.ConcurrencyLab;`.

<a id="s12-dirty"></a>
### Dirty Reads

**Simplest Definition:** A dirty read observes a value written by another transaction before that transaction commits.

**How to Explain in an Interview:** A dirty read can make an application act on a state that never actually becomes committed history. For example, a report may include a large provisional deposit that the writer later rolls back. READ UNCOMMITTED and NOLOCK permit this behavior, so neither is appropriate when accuracy is required. Locking READ COMMITTED waits for the writer, while RCSI can read an earlier committed version. The right solution depends on latency and consistency needs, but presenting uncommitted values as confirmed balances is not a performance optimization.

**Real-World Analogy or Example:** A dashboard advertises an unapproved deposit as spendable money.

**Implementation Details:** Use the shared permanent lab. Run A's first block, then B, then A's cleanup. In a real system other dirty-read anomalies can include missed or duplicated rows.

```sql
-- Session A: leave open only for this controlled schedule.
BEGIN TRANSACTION;
UPDATE dbo.ConcurrencyLab SET Amount = 999 WHERE Id = 1;

-- Session B, while A is open:
SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;
SELECT Amount FROM dbo.ConcurrencyLab WHERE Id = 1; -- Can read 999
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- Session A, after B's read:
ROLLBACK TRANSACTION; -- 999 was never committed
```

<a id="s12-nonrepeatable"></a>
### Non-Repeatable Reads

**Simplest Definition:** A non-repeatable read occurs when the same row returns different committed values within one transaction.

**How to Explain in an Interview:** Preventing dirty reads does not imply a stable transaction-wide view. Under READ COMMITTED, another transaction may update and commit after my first statement finishes, so my next statement legitimately reads a new value. That can break calculations assembled across multiple reads even though every value was individually committed. I use one suitable query, stronger locking isolation, or a transaction-level snapshot when the operation needs stability. RCSI alone does not fix this because its snapshot boundary is each statement, not the transaction.

**Real-World Analogy or Example:** A checkout first reads a price of one hundred, then reads a newly committed price of one hundred ten before finishing.

**Implementation Details:** Interleave the labeled steps on the permanent lab. The repeat is allowed under both locking and RCSI READ COMMITTED.

```sql
-- A1:
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN TRANSACTION;
SELECT Amount FROM dbo.ConcurrencyLab WHERE Id = 1;
-- B1, after A1's SELECT finishes:
UPDATE dbo.ConcurrencyLab SET Amount = Amount + 10 WHERE Id = 1;
-- A2:
SELECT Amount FROM dbo.ConcurrencyLab WHERE Id = 1;
ROLLBACK TRANSACTION; -- Does not undo B's independently committed update
```

<a id="s12-phantom"></a>
### Phantom Reads

**Simplest Definition:** A phantom occurs when a repeated predicate query sees qualifying rows appear or disappear because of another transaction.

**How to Explain in an Interview:** Phantoms concern the membership of a result set rather than just the values in an existing row. REPEATABLE READ may protect accounts I already inspected but still allow insertion of another qualifying account. SERIALIZABLE protects the relevant ranges, and SNAPSHOT gives a stable versioned membership view without enforcing every serializable invariant. I also check indexes because range protection through a broad scan can lock much more than expected. Choosing the mechanism depends on whether I need a stable report or a protected write decision.

**Real-World Analogy or Example:** Counting eligible accounts twice returns two then three because another cashier opens a new one.

**Implementation Details:** The equality range is empty initially, making the insertion schedule clear even under REPEATABLE READ. Run B after A's first read.

```sql
-- A1:
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
BEGIN TRANSACTION;
SELECT Id FROM dbo.ConcurrencyLab WHERE Id BETWEEN 10 AND 20;
-- B1:
INSERT dbo.ConcurrencyLab (Id, Amount) VALUES (15, 75);
-- A2:
SELECT Id FROM dbo.ConcurrencyLab WHERE Id BETWEEN 10 AND 20;
ROLLBACK TRANSACTION;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
-- B cleanup, after A2:
DELETE dbo.ConcurrencyLab WHERE Id = 15;
```

<a id="s12-blocking"></a>
### Blocking

**Simplest Definition:** Blocking is a session waiting for an incompatible lock held by another session.

**How to Explain in an Interview:** Blocking is often the correct way to protect data, so I first identify the head blocker rather than treating every waiter as the cause. Long transactions, poor access paths, and unnecessary work inside a transaction can make normal waits harmful. I inspect the blocking chain, current statements, and open transaction age before changing code. RCSI can reduce reader writer data-lock blocking but not writer writer contention or schema locks. NOLOCK is not a correctness-preserving fix, and killing sessions can trigger substantial rollback work.

**Real-World Analogy or Example:** A cashier holding an account update open prevents a second cashier from changing that same account.

**Implementation Details:** B uses a bounded wait and restores its setting on both outcomes. A must be rolled back separately after the demonstration. DMVs require version-dependent permissions.

```sql
-- A1:
BEGIN TRANSACTION;
UPDATE dbo.ConcurrencyLab SET Amount = Amount + 1 WHERE Id = 1;
-- B1:
SET LOCK_TIMEOUT 1000;
BEGIN TRY
    UPDATE dbo.ConcurrencyLab SET Amount = Amount + 1 WHERE Id = 1;
    SET LOCK_TIMEOUT -1;
END TRY
BEGIN CATCH
    SET LOCK_TIMEOUT -1;
    THROW; -- Normally error 1222 while A holds the lock
END CATCH;
-- A2, after observing B:
ROLLBACK TRANSACTION;
```

<a id="s12-deadlocks"></a>
### Deadlocks

**Simplest Definition:** A deadlock is a dependency cycle where transactions each wait for resources held by the others.

**How to Explain in an Interview:** SQL Server detects a deadlock and chooses a victim, normally rolling back that transaction with error 1205. I use the deadlock graph to identify resource order and access paths, then reduce transaction length, improve indexes, and standardize acquisition order where possible. Retrying only the failed statement is unsafe because the victim's earlier work was undone. Retry belongs at a bounded, idempotent application operation boundary, with backoff and jitter, and must not duplicate payments, emails, or other side effects already performed outside the database.

**Real-World Analogy or Example:** Cashier A holds account one and wants two; cashier B holds two and wants one.

**Implementation Details:** Controlled lab schedule only. Execute A1, B1, A2, B2 in order using separate sessions; A2 waits. The survivor must roll back. Deadlock graphs are available through appropriately scoped Extended Events, often `system_health`. No retry loop is hidden inside this SQL.

```sql
-- A1:
BEGIN TRANSACTION;
UPDATE dbo.ConcurrencyLab SET Amount = Amount + 1 WHERE Id = 1;
-- B1:
BEGIN TRANSACTION;
UPDATE dbo.ConcurrencyLab SET Amount = Amount + 1 WHERE Id = 2;
-- A2 (waits):
UPDATE dbo.ConcurrencyLab SET Amount = Amount + 1 WHERE Id = 2;
-- B2 (cycle; one request receives 1205):
UPDATE dbo.ConcurrencyLab SET Amount = Amount + 1 WHERE Id = 1;
-- Each session, after its request returns or errors:
IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
```

The application retries the **entire** unit with a stable request ID, a unique database constraint enforcing deduplication, and a bounded retry budget. External delivery requires an outbox or equivalent durable coordination; retry only known transient failures.

<a id="s12-escalation"></a>
### Lock Escalation

**Simplest Definition:** Lock escalation replaces many fine-grained locks with a coarser table or eligible partition-level lock.

**How to Explain in an Interview:** Lock escalation reduces lock-manager memory overhead but can broaden the set of blocked requests. It is not simply row locks becoming page locks, and it is not guaranteed at one exact row count. The engine considers lock counts, memory pressure, and whether a conflicting coarse lock can be obtained. I investigate the actual lock footprint and access path first. Smaller independently committed batches may help suitable workloads, but they change atomicity and cannot be substituted casually for one indivisible business transaction.

**Real-World Analogy or Example:** Reserving an entire warehouse aisle is cheaper to track than thousands of individual bins, but blocks more workers.

**Implementation Details:** Read-only observation, not an escalation trigger or configuration change. `ROWLOCK` is not a guarantee against escalation; disabling escalation broadly risks memory pressure.

```sql
SELECT resource_type, request_mode, request_status,
       COUNT_BIG(*) AS LockCount
FROM sys.dm_tran_locks
WHERE request_session_id = @@SPID
GROUP BY resource_type, request_mode, request_status
ORDER BY LockCount DESC;
```

<a id="s12-optimistic"></a>
### Optimistic vs Pessimistic Concurrency

**Simplest Definition:** Optimistic concurrency detects stale writes at update time; pessimistic concurrency reserves access before a competing write can proceed.

**How to Explain in an Interview:** Optimistic concurrency is useful when conflicts are uncommon and users may think for seconds between reading and saving. I attach a rowversion token to the read and update only if it still matches, treating zero affected rows as a conflict rather than silently overwriting. Pessimistic concurrency uses locks within a short transaction when a read must reserve a later change. Neither strategy justifies holding database locks across user interaction. Snapshot isolation is related versioning technology, but it is not the same as an application's explicit rowversion check.

**Real-World Analogy or Example:** An edit form rejects saving an outdated account instead of erasing a cashier's newer adjustment.

**Implementation Details:** Shared fixture defines `Version`. In a real form the client returns the original binary token; it is not regenerated before saving. Keep the token and amount parameterized.

```sql
DECLARE @Original binary(8) =
    (SELECT Version FROM #Accounts WHERE AccountId = 1);
DECLARE @NewBalance decimal(12,2) = 95.00;
UPDATE #Accounts
SET Balance = @NewBalance
WHERE AccountId = 1 AND Version = @Original;
IF @@ROWCOUNT = 0 THROW 50006, 'Stale version or missing account.', 1;
SELECT AccountId, Balance, Version FROM #Accounts WHERE AccountId = 1;
```

For pessimistic read-modify-write use an owned, short transaction with an appropriately indexed `UPDLOCK` probe, then update and commit; range-dependent rules may also need `HOLDLOCK`/SERIALIZABLE.
