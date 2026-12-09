Notes are prepared by Harshal Dhake

<pre>
<a href="#sql-database-tools">5. SQL DATABASE TOOLS</a>
│   ├── <a href="#ssms">SQL Server Management Studio (SSMS)</a>
│   ├── <a href="#visual-studio-sql-server-tools">Visual Studio SQL Server Tools</a>
│   ├── <a href="#azure-data-studio-legacy">Azure Data Studio (Legacy)</a>
│   ├── <a href="#sql-server-profiler">SQL Server Profiler</a>
│   ├── <a href="#dbeaver">DBeaver</a>
│   └── <a href="#sql-server-execution-plans">SQL Server Execution Plans</a>
│
</pre>

<a id="sql-database-tools"></a>
# 5. SQL DATABASE TOOLS

**Simplest Definition:** SQL database tools are clients and utilities for working with relational database engines; they are not the engines themselves.

**How to Explain in an Interview:** I distinguish a SQL client from the database engine that stores data, enforces constraints, and executes queries. SSMS focuses on SQL Server, Visual Studio tooling supports database development, and DBeaver works with multiple engines through drivers. I use clients to inspect schemas, run controlled queries, and investigate performance, but the selected connection and database determine what actually happens. A GUI action may generate SQL, execute it immediately, or only prepare a script. These tools improve visibility, while permissions, transaction handling, and accidental execution remain important operational risks.

**Real-World Analogy or Example:** A dashboard controls a vehicle but is not its engine. Installing a SQL editor does not create a running SQL Server instance.

**Implementation Details:**

Prerequisites: an already-running local SQL Server instance, an authorized connection, and a query window. This T-SQL example uses only a session-local table variable:

```sql
SELECT @@SERVERNAME AS ServerName, DB_NAME() AS DatabaseName;

DECLARE @Orders TABLE
(
    Id int PRIMARY KEY,
    Amount decimal(10, 2) NOT NULL
);
INSERT INTO @Orders (Id, Amount) VALUES (1, 25.00), (2, 75.00);
SELECT Id, Amount
FROM @Orders
WHERE Amount >= 50.00;
```

Verify the server/database result first; the expected filtered row is order 2. Selecting an object in a tree does not necessarily change an existing query window's database. Review generated scripts before running them, and do not assume closing a data-grid tab cancels an already-committed edit.

| Tool or concept | Main role | Boundary |
|---|---|---|
| SSMS | SQL Server query/admin client | Requires a server connection |
| Visual Studio SQL tooling | Schema projects and comparisons | Build is not database deployment |
| DBeaver | Multi-engine client | Driver and SQL dialect depend on engine |
| Execution plan | Engine's physical execution strategy | Not a database client or timing guarantee |

<a id="ssms"></a>
## SQL Server Management Studio (SSMS)

**Simplest Definition:** SSMS is Microsoft's graphical administration and query client for SQL Server and related supported services.

**How to Explain in an Interview:** I use SSMS to connect to SQL Server, inspect database objects, execute T-SQL, and analyze query behavior. Object Explorer is useful for discovery, while a query window gives an explicit script I can review and repeat. SSMS itself does not store application tables or make SQL portable to other engines. Before running anything, I verify the connection, current database, permissions, and whether a GUI action will execute immediately. Its broad administrative capabilities are convenient, but the same convenience can make an unintended production change easy.

**Real-World Analogy or Example:** A developer uses SSMS to check a local order query and its messages, without granting the application itself database-administrator privileges.

**Implementation Details:**

Prerequisites: SSMS and an existing local SQL Server, with an authorized account. In **Connect → Database Engine**, choose the local instance and approved authentication. Open **New Query**, verify the database dropdown, and run:

```sql
SELECT @@SERVERNAME AS ConnectedServer, DB_NAME() AS CurrentDatabase;

DECLARE @Customers TABLE (Id int PRIMARY KEY, Name nvarchar(50));
INSERT INTO @Customers VALUES (1, N'Ada'), (2, N'Grace');
SELECT Id, Name
FROM @Customers
WHERE Id = 2;
```

Expect one customer named Grace. Compare **Results** with **Messages**; row-count messages are not returned data. Highlight only the intended statement when executing a selection, and remember that unselected text runs when no selection exists. **Script … as → New Query Editor Window** prepares text; choosing a destructive dialog's confirmation can execute changes. Do not treat either behavior as interchangeable.

<a id="visual-studio-sql-server-tools"></a>
## Visual Studio SQL Server Tools

**Simplest Definition:** Visual Studio SQL Server tooling supports database connections and schema development, including SQL Server database projects when the relevant workload is installed.

**How to Explain in an Interview:** I use Visual Studio SQL tooling when a database schema belongs in source control alongside the application. A database project models the desired schema, checks references against a target platform, and can build a DACPAC deployment artifact. Schema comparison helps review differences before preparing a deployment script. Building the project does not update a database, and a successful comparison does not prove a change is safe for existing data. The benefit is reviewable database development, while deployment ordering, data movement, and platform-specific features still need deliberate planning.

**Real-World Analogy or Example:** Adding a customer table becomes a reviewed schema-file change, rather than a developer clicking Create Table on a shared database without history.

**Implementation Details:**

Prerequisites: Visual Studio with SQL Server Data Tools/database-project support already installed. Create a **SQL Server Database Project**, set its target platform to match an intended test server, and add `dbo\Tables\Customer.sql`:

```sql
CREATE TABLE [dbo].[Customer]
(
    [CustomerId] int NOT NULL,
    [DisplayName] nvarchar(100) NOT NULL,
    CONSTRAINT [PK_Customer] PRIMARY KEY ([CustomerId])
);
```

Build the project and inspect errors and the generated DACPAC under its output folder. Do not paste project object definitions blindly into an existing database; they describe desired objects, not a migration history. With an authorized local test database, **Schema Compare** can compare source project to target database; inspect differences and generate a script without choosing **Update**. **Publish** and **Update** can alter the target and require separate review, backups, and permissions. Database-project dialect and supported project formats vary with installed tooling.

<a id="azure-data-studio-legacy"></a>
## Azure Data Studio (Legacy)

**Simplest Definition:** Azure Data Studio is a legacy, retired database editor that appears in older SQL development workflows.

**How to Explain in an Interview:** I recognize Azure Data Studio when maintaining older documentation, query files, and notebook-based SQL workflows, but I would not choose it as the default for new work. It was a client for connecting to database engines, not an engine or an Azure subscription requirement. For a maintained workflow I would evaluate supported alternatives such as SSMS or appropriate VS Code database extensions. Familiarity helps migrate existing work, but retirement means support and extension compatibility cannot be assumed. I preserve useful SQL while revalidating connections, behavior, and security settings in the replacement.

**Real-World Analogy or Example:** A team has saved investigation queries in an old editor. The useful asset is the reviewed SQL and its context, not a requirement to keep using the retired application.

**Implementation Details:**

Prerequisites for inspecting an existing legacy setup: an already-installed copy and an authorized local SQL Server connection. Do not install the legacy tool as a new default. This portable-to-other-SQL-Server-clients artifact can be saved as `check-context.sql`:

```sql
SELECT
    DB_NAME() AS CurrentDatabase,
    SUSER_SNAME() AS CurrentLogin,
    CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(128))
        AS EngineVersion;
```

In the existing editor, select the intended connection, open a new query, and execute only this inspection statement. To migrate, open the same `.sql` file in a supported SQL Server client, reconnect using approved authentication, and compare the results. Recreate needed functionality rather than assuming old extensions or notebooks are drop-in compatible. The SQL reports the server version, not the editor version; saved connection profiles and notebook outputs may contain sensitive details.

<a id="sql-server-profiler"></a>
## SQL Server Profiler

**Simplest Definition:** SQL Server Profiler is a legacy GUI for SQL Trace events, used to observe selected SQL Server activity.

**How to Explain in an Interview:** I can use Profiler to understand older traces showing batches, calls, durations, and related connection details, but I prefer Extended Events for new SQL Server tracing work. Profiler observes events rather than optimizing queries or providing an execution plan by itself. A narrowly filtered trace can help identify what an application submitted, while a broad trace can impose overhead and collect sensitive statement text. I use it only in an authorized test scope, stop capture promptly, and interpret durations alongside server load and other evidence rather than treating a trace as a full diagnosis.

**Real-World Analogy or Example:** An old application sends a query twice per button click; a short filtered local trace reveals the duplicate batches before anyone rewrites the query.

**Implementation Details:**

Prerequisites: Profiler already available, a local SQL Server edition/version supporting the selected trace events, and approved trace permissions. In SSMS, open the local query window and note its session ID:

```sql
SELECT @@SPID AS SessionId;
SELECT N'ProfilerDemo' AS Marker, DB_NAME() AS CurrentDatabase;
```

In Profiler use **File → New Trace**, connect to that same local instance, choose only **SQL:BatchCompleted** (and **RPC:Completed** if examining RPC calls), and filter **SPID** to the noted query session. Start capture, rerun the marker SELECT in SSMS, inspect TextData and timing columns, then stop the trace. An application using RPCs may not appear in a batch-only capture. Event columns and duration units need checking for the specific viewer/export. Do not capture production workload or save sensitive trace text for this exercise; use Extended Events for a new maintained investigation.

<a id="dbeaver"></a>
## DBeaver

**Simplest Definition:** DBeaver is a multi-database graphical client that connects to different database engines using appropriate drivers.

**How to Explain in an Interview:** I use DBeaver when I need a consistent client for several relational engines, such as PostgreSQL and SQL Server. Its navigator, SQL editor, result grid, and metadata views reduce tool switching, but they do not erase differences in SQL dialect, permissions, transactions, or execution plans. The selected driver and connection determine how a query runs. This flexibility is useful for mixed environments, while driver setup, auto-commit settings, and editable grids deserve careful review. I prefer explicit SQL and a confirmed connection before making changes.

**Real-World Analogy or Example:** A support engineer can inspect two different database products in one client, but still writes PostgreSQL syntax for PostgreSQL and T-SQL for SQL Server.

**Implementation Details:**

Prerequisites: DBeaver, an already-available PostgreSQL driver, and an authorized local PostgreSQL instance. Through **Database → New Database Connection**, choose PostgreSQL and the local host/port supplied by the test environment; use approved local authentication without saving a password in exported files. Open an SQL editor attached to that connection:

```sql
SELECT current_database() AS database_name, current_user AS login_name;

WITH orders(id, amount) AS
(
    VALUES (1, 25.00::numeric), (2, 75.00::numeric)
)
SELECT id, amount
FROM orders
WHERE amount >= 50;
```

Execute the selected query or script intentionally and expect order 2 from the second statement. The `::numeric` cast is PostgreSQL syntax, not portable T-SQL. Inspect the active connection and transaction mode in the editor. Editing a data grid may queue changes or persist them when saved, depending on settings; browsing rows is not the same operation as executing this read-only query.

<a id="sql-server-execution-plans"></a>
## SQL Server Execution Plans

**Simplest Definition:** A SQL Server execution plan describes the physical operators chosen to run a query; an actual plan also includes runtime execution information.

**How to Explain in an Interview:** I use execution plans to understand how SQL Server accesses and joins data, not merely to look for an index icon. An estimated plan is compiled without executing the query, so it has estimates but no observed row counts. An actual plan requires execution and adds runtime information that helps compare estimates with reality. I inspect row discrepancies, predicates, warnings, and measured reads before proposing changes. Plans are valuable evidence, but cost percentages are optimizer estimates, not measured elapsed-time shares, and a scan can be the right choice.

**Real-World Analogy or Example:** An estimated plan is a planned delivery route; an actual plan adds evidence about the journey. Neither means the route with the fewest stops is always fastest.

**Implementation Details:**

Prerequisites: SSMS connected to a local SQL Server, with permission to view plans and create session-local temporary tables. Run setup first in one query window:

```sql
CREATE TABLE #PlanOrders
(
    Id int NOT NULL PRIMARY KEY,
    Amount decimal(10, 2) NOT NULL
);
INSERT INTO #PlanOrders VALUES (1, 10.00), (2, 75.00), (3, 90.00);
```

Select only the query below and choose **Query → Display Estimated Execution Plan**. Then enable **Include Actual Execution Plan**, and execute that same selected query:

```sql
SET STATISTICS IO ON;
SELECT Id, Amount
FROM #PlanOrders
WHERE Id = 2;
SET STATISTICS IO OFF;
```

Compare estimated and actual rows in operator properties and read **Messages** for logical reads. Small data will not produce realistic tuning conclusions, and operator choices are not guaranteed. Keep the same session so the temporary table exists. An actual plan executes the statement: never use it casually on modifying or expensive production SQL. Missing-index suggestions are hypotheses, not automatic prescriptions.
