Notes are prepared by Harshal Dhake

<pre>
<a href="#s1">1. SQL FUNDAMENTALS (BASIC)</a>
│   │
│   ├── <a href="#s1-1">1.1 Introduction to SQL</a>
│   │   ├── <a href="#s1-1-1">What is SQL?</a>
│   │   ├── <a href="#s1-1-2">What is a Database?</a>
│   │   ├── <a href="#s1-1-3">DBMS vs RDBMS</a>
│   │   ├── <a href="#s1-1-4">SQL vs NoSQL</a>
│   │   ├── <a href="#s1-1-5">SQL Server vs MySQL vs PostgreSQL</a>
│   │   ├── <a href="#s1-1-6">Relational Database Concepts</a>
│   │   ├── <a href="#s1-1-7">Tables, Rows and Columns</a>
│   │   ├── <a href="#s1-1-8">Schema</a>
│   │   └── <a href="#s1-1-9">SQL Server Management Studio (SSMS)</a>
│   │
│   ├── <a href="#s1-2">1.2 SQL Data Types</a>
│   │   ├── <a href="#s1-2-1">INT</a>
│   │   ├── <a href="#s1-2-2">BIGINT</a>
│   │   ├── <a href="#s1-2-3">DECIMAL / NUMERIC</a>
│   │   ├── <a href="#s1-2-4">FLOAT</a>
│   │   ├── <a href="#s1-2-5">CHAR / VARCHAR</a>
│   │   ├── <a href="#s1-2-6">NCHAR / NVARCHAR</a>
│   │   ├── <a href="#s1-2-7">DATE</a>
│   │   ├── <a href="#s1-2-8">TIME</a>
│   │   ├── <a href="#s1-2-9">DATETIME2</a>
│   │   ├── <a href="#s1-2-10">BIT</a>
│   │   └── <a href="#s1-2-11">UNIQUEIDENTIFIER</a>
│   │
│   ├── <a href="#s1-3">1.3 SQL Command Categories</a>
│   │   ├── <a href="#s1-3-1">DDL</a>
│   │   │   ├── <a href="#s1-3-1-1">CREATE</a>
│   │   │   ├── <a href="#s1-3-1-2">ALTER</a>
│   │   │   ├── <a href="#s1-3-1-3">DROP</a>
│   │   │   └── <a href="#s1-3-1-4">TRUNCATE</a>
│   │   │
│   │   ├── <a href="#s1-3-2">DML</a>
│   │   │   ├── <a href="#s1-3-2-1">INSERT</a>
│   │   │   ├── <a href="#s1-3-2-2">UPDATE</a>
│   │   │   └── <a href="#s1-3-2-3">DELETE</a>
│   │   │
│   │   ├── <a href="#s1-3-3">DQL</a>
│   │   │   └── <a href="#s1-3-3-1">SELECT</a>
│   │   │
│   │   ├── <a href="#s1-3-4">DCL</a>
│   │   │   ├── <a href="#s1-3-4-1">GRANT</a>
│   │   │   └── <a href="#s1-3-4-2">REVOKE</a>
│   │   │
│   │   └── <a href="#s1-3-5">TCL</a>
│   │       ├── <a href="#s1-3-5-1">BEGIN TRANSACTION</a>
│   │       ├── <a href="#s1-3-5-2">COMMIT</a>
│   │       └── <a href="#s1-3-5-3">ROLLBACK</a>
│   │
│   └── <a href="#s1-4">1.4 Database and Table Creation</a>
│       ├── <a href="#s1-4-1">CREATE DATABASE</a>
│       ├── <a href="#s1-4-2">CREATE TABLE</a>
│       ├── <a href="#s1-4-3">ALTER TABLE</a>
│       ├── <a href="#s1-4-4">DROP TABLE</a>
│       ├── <a href="#s1-4-5">TRUNCATE TABLE</a>
│       ├── <a href="#s1-4-6">IDENTITY</a>
│       └── <a href="#s1-4-7">DEFAULT Values</a>
│
</pre>

<a id="s1"></a>
# 1. SQL FUNDAMENTALS (BASIC)

**Simplest Definition:** SQL describes operations on relational data; SQL Server implements SQL with its T-SQL extensions.

**How to Explain in an Interview:** I start SQL design with the facts being stored, their keys, and the rules that keep them valid. Then I choose types and write set-based queries rather than walking through individual rows. Standard SQL gives me a portable foundation, but SQL Server adds features such as table variables and identity columns. I separate a query's logical meaning from its physical execution plan, because the optimizer can change access methods without changing the intended result.

**Real-World Analogy or Example:** A bank ledger needs identified accounts, exact balances, and rules before it needs a convenient screen.

**Implementation Details:** Baseline throughout: SQL Server/T-SQL. Examples are study scripts only; no connections or execution are performed. The following **shared People fixture** is explicitly required by examples referencing `@People`: prepend it to each such example in the **same batch**, without `GO`. All other snippets provide their own setup. Table variables and `N'...'` are SQL Server-specific; relational concepts generally transfer.

```sql
DECLARE @People TABLE (
    PersonId int PRIMARY KEY,
    DisplayName nvarchar(50) NOT NULL,
    City nvarchar(30) NULL,
    Balance decimal(12,2) NOT NULL,
    CreatedAt datetime2(0) NOT NULL,
    Active bit NOT NULL
);
INSERT INTO @People
    (PersonId, DisplayName, City, Balance, CreatedAt, Active)
VALUES
    (1, N'Ana', N'Pune', 120.50, '2026-01-01T09:00:00', 1),
    (2, N'李', NULL, 0.00, '2026-01-02T10:00:00', 0),
    (3, N'Ben', N'Pune', 80.00, '2026-02-01T11:00:00', 1);
SELECT PersonId, DisplayName FROM @People ORDER BY PersonId;
```

No result order exists without `ORDER BY`; include a unique tie-breaker for repeatable ordering. `NULL` comparisons produce UNKNOWN, not FALSE: `WHERE` retains only TRUE. Collation governs text comparisons, grouping, and sorting. Predicate shape and matching types affect index usability; an index seek is never guaranteed. Temp-table destructive examples below are **isolated demos only, never instructions for live tables**. Use disposable databases for permission or database-creation examples; do not run study scripts against production.

---

<a id="s1-1"></a>
## 1.1 Introduction to SQL

**Simplest Definition:** SQL is a declarative language for defining, querying, and changing relational data.

**How to Explain in an Interview:** I describe SQL as asking the database for a result rather than specifying every processing step. A query names columns, sources, and conditions; the optimizer chooses a physical strategy using statistics and available indexes. Understanding tables and constraints is just as important as learning SELECT syntax. I also distinguish the SQL standard from a product's dialect, because syntax, types, permissions, and transaction details differ even when the underlying relational ideas remain the same.

**Real-World Analogy or Example:** Ordering a filtered customer report specifies the information wanted, not which filing cabinet to open first.

**Implementation Details:** Uses the shared People fixture. Basic projection and filtering are portable concepts; the fixture syntax is T-SQL.

```sql
SELECT PersonId, DisplayName, Balance
FROM @People
WHERE Active = 1 AND Balance >= 100.00
ORDER BY Balance DESC, PersonId;
```

The logical filter precedes projection; actual scans, seeks, and sorts belong to the physical plan. More returned rows mean more transfer work.

<a id="s1-1-1"></a>
### What is SQL?

**Simplest Definition:** Structured Query Language expresses operations over sets of related data.

**How to Explain in an Interview:** SQL is the language I use to define relational structures, retrieve rows, modify data, and control access. Its main advantage is declarative, set-based expression: I describe which rows qualify and what result I need. The engine is free to reorder safe operations and choose execution algorithms. SQL is standardized, but portability is not automatic, so I check dialect features such as pagination and generated keys instead of assuming every database accepts identical statements.

**Real-World Analogy or Example:** “List active members” is a request over the membership set, not a loop over membership cards.

**Implementation Details:** Uses the shared People fixture. An explicit column list prevents accidental exposure when a table gains columns.

```sql
SELECT PersonId, DisplayName
FROM @People
WHERE Active = 1
ORDER BY PersonId;
```

`SELECT` does not imply sorted output. Parameterize application input rather than concatenating it into SQL.

<a id="s1-1-2"></a>
### What is a Database?

**Simplest Definition:** A database is an organized collection of data managed with rules for storage and access.

**How to Explain in an Interview:** A database is more than a folder of tables. It contains structured information and metadata, while the database management system supplies querying, concurrency control, recovery, and permissions. In SQL Server, a database is also an important administrative boundary with schemas and transaction logging. I choose a database model around access patterns and integrity needs. Persistence still requires operational work such as backups and restore testing; having data in a database does not make it automatically safe.

**Real-World Analogy or Example:** A library includes books, its catalog, borrowing rules, and access controls, not just shelves.

**Implementation Details:** This read-only SQL Server metadata query needs no user-table setup and describes the current database context.

```sql
SELECT DB_NAME() AS CurrentDatabase;
SELECT name AS SchemaName
FROM sys.schemas
WHERE name = N'dbo';
```

Metadata visibility depends on permissions. A database is not the same object as the SQL Server instance hosting it.

<a id="s1-1-3"></a>
### DBMS vs RDBMS

**Simplest Definition:** A DBMS manages databases; an RDBMS is a DBMS built around the relational model.

**How to Explain in an Interview:** DBMS is the broad category of software that stores and manages data. An RDBMS specializes in relations represented as tables, with keys and constraints expressing integrity. Therefore every RDBMS is a DBMS, but the reverse is not true. I would not claim that nonrelational systems cannot support transactions or relationships. The useful distinction is the data model and guarantees the selected product provides, not a simplistic claim that one category is always faster or safer.

**Real-World Analogy or Example:** “Vehicle” includes many designs; “bus” identifies one design with particular organization and capabilities.

**Implementation Details:** Independent relational integrity example: a primary key identifies each item and a check restricts its quantity.

```sql
DECLARE @Inventory TABLE (
    ItemId int PRIMARY KEY,
    Quantity int NOT NULL CHECK (Quantity >= 0)
);
INSERT INTO @Inventory VALUES (1, 5);
SELECT ItemId, Quantity FROM @Inventory;
```

Duplicate item identifiers or negative quantities would be rejected. For enforced foreign keys use ordinary tables in an isolated sandbox: SQL Server does not enforce foreign keys on temporary tables, and table variables cannot declare them. Joins alone do not enforce relationships.

<a id="s1-1-4"></a>
### SQL vs NoSQL

**Simplest Definition:** SQL usually refers to relational querying; NoSQL groups nonrelational models such as document, key-value, and graph stores.

**How to Explain in an Interview:** I compare relational and nonrelational systems through the application's access patterns rather than slogans. Relational databases suit connected records, joins, and centralized constraints. A document or key-value model may suit aggregate-oriented retrieval or flexible payloads, but can move validation and duplication management into application design. SQL and NoSQL are not opposites for every feature: some nonrelational products support transactions and SQL-like queries. I evaluate consistency, query flexibility, operational complexity, and measured workload behavior before choosing.

**Real-World Analogy or Example:** A normalized address book separates customers and addresses; a document may package an entire customer's profile together.

**Implementation Details:** SQL Server can read JSON without becoming a document database. This independent example requires SQL Server 2016+.

```sql
DECLARE @profile nvarchar(200) =
    N'{"customerId":1,"city":"Pune"}';
SELECT JSON_VALUE(@profile, '$.city') AS City;
```

JSON text alone does not enforce relational keys or a complete document schema. Avoid treating “NoSQL” as a single consistency model.

<a id="s1-1-5"></a>
### SQL Server vs MySQL vs PostgreSQL

**Simplest Definition:** These are different relational database products with overlapping SQL support and distinct dialects and tooling.

**How to Explain in an Interview:** All three systems support relational tables, joins, indexes, and transactions, but product details affect application behavior. SQL Server uses T-SQL, PostgreSQL has its own extensions, and MySQL behavior also depends on version and storage engine. I compare platform requirements, operations, ecosystem, and workload rather than declaring a universal winner. During migration I test generated keys, collations, date functions, isolation defaults, and pagination, because apparently similar SQL can have different semantics or performance across these engines.

**Real-World Analogy or Example:** Three spreadsheet products share formulas but differ in functions, automation, and file behavior.

**Implementation Details:** These independent scalar queries show different row-limiting syntax; only the first is T-SQL.

```sql
-- SQL Server / T-SQL:
SELECT TOP (1) n
FROM (VALUES (2), (1)) AS v(n)
ORDER BY n;
-- PostgreSQL:
-- SELECT n FROM (VALUES (2), (1)) AS v(n) ORDER BY n LIMIT 1;
-- MySQL 8:
-- SELECT 1 AS n UNION ALL SELECT 2 ORDER BY n LIMIT 1;
```

Always order row-limited queries when “first” must mean something. Vendor comments are comparison examples, not executable T-SQL.

<a id="s1-1-6"></a>
### Relational Database Concepts

**Simplest Definition:** Relations represent facts, keys identify rows, and constraints express valid relationships and values.

**How to Explain in an Interview:** I model an entity as a table, identify it with a candidate key, and use foreign keys for relationships. Normalization reduces update anomalies by storing each fact in the appropriate place. SQL tables are not perfect mathematical sets because duplicates and NULL values are possible unless constrained. Joins combine related records at query time; they do not themselves guarantee integrity. Good design balances those integrity rules with real access patterns and deliberately justified denormalization when measurement supports it.

**Real-World Analogy or Example:** An order stores a customer's identifier instead of copying the customer's address book into every line.

**Implementation Details:** Self-contained table variables show key-based joining; the relationship here is illustrative, not foreign-key-enforced.

```sql
DECLARE @Customer TABLE (Id int PRIMARY KEY, Name nvarchar(30));
DECLARE @Order TABLE (Id int PRIMARY KEY, CustomerId int NOT NULL);
INSERT INTO @Customer VALUES (1, N'Ana');
INSERT INTO @Order VALUES (101, 1);
SELECT o.Id, c.Name
FROM @Order AS o
JOIN @Customer AS c ON c.Id = o.CustomerId;
```

Use an ordinary-table foreign key in real schemas. Joining nonunique keys can multiply rows unexpectedly.

<a id="s1-1-7"></a>
### Tables, Rows and Columns

**Simplest Definition:** A table contains rows of facts, with typed columns describing each fact's attributes.

**How to Explain in an Interview:** A row represents one occurrence at the table's chosen grain, while columns describe its attributes using declared types. I define that grain first, because mixing order headers and order lines causes duplicated totals and confusing updates. A primary key identifies a row but does not promise a presentation order. SQL permits duplicate rows unless constraints prevent them, and nullable columns need explicit missing-value handling. I request named columns to make query contracts clearer and avoid unnecessary data transfer.

**Real-World Analogy or Example:** One attendance sheet row represents one student on one date, not a mixture of student and class totals.

**Implementation Details:** Uses the shared People fixture, whose grain is one person per `PersonId`.

```sql
SELECT PersonId, DisplayName, City
FROM @People
WHERE City IS NULL
ORDER BY PersonId;
```

`City = NULL` evaluates UNKNOWN and finds no qualifying rows. A nullable attribute is not an empty string, zero, or automatically a default.

<a id="s1-1-8"></a>
### Schema

**Simplest Definition:** In SQL Server, a schema is a named namespace and permission boundary for database objects.

**How to Explain in an Interview:** The word schema can mean a database's structural design, but in SQL Server it also means a concrete namespace such as dbo or sales. I qualify permanent objects with schema names so resolution is clear and permissions can be organized coherently. A schema is separate from the user who accesses it, although it has an owner. It does not create a separate database, and granting rights at schema scope can affect both current and future objects.

**Real-World Analogy or Example:** Departments separate similarly named files within one company, while department-wide access can expose newly added files too.

**Implementation Details:** Read-only discovery of existing namespaces and their tables requires no setup.

```sql
SELECT s.name AS SchemaName, t.name AS TableName
FROM sys.tables AS t
JOIN sys.schemas AS s ON s.schema_id = t.schema_id
WHERE s.name = N'dbo'
ORDER BY s.name, t.name;
```

An empty result can mean no visible tables. MySQL's use of “schema” as effectively synonymous with database differs.

<a id="s1-1-9"></a>
### SQL Server Management Studio (SSMS)

**Simplest Definition:** SSMS is Microsoft's graphical administration and query client for SQL Server.

**How to Explain in an Interview:** SSMS is a client tool, not the database engine itself. I use it to inspect object definitions, write T-SQL, and examine estimated or actual execution plans. Before executing anything I verify the server, database context, and selected text, because a convenient editor can still target the wrong environment. An actual plan requires executing the query, whereas an estimated plan does not run it. Client display order is not a substitute for an explicit SQL ORDER BY.

**Real-World Analogy or Example:** SSMS is the cockpit; SQL Server is the engine being controlled.

**Implementation Details:** Example inspection text only; no connection is opened and nothing is executed for these notes.

```sql
SELECT
    SERVERPROPERTY('ProductVersion') AS ProductVersion,
    DB_NAME() AS DatabaseName,
    @@SPID AS SessionId;
```

Plans may require `SHOWPLAN` permission. Avoid running actual plans for writes merely to inspect them: actual means executed.

---

<a id="s1-2"></a>
## 1.2 SQL Data Types

**Simplest Definition:** A data type defines a column's value domain, representation, and supported operations.

**How to Explain in an Interview:** I choose types from business meaning, range, precision, and character requirements, not just sample values. Exact money-like quantities usually need decimal, while timestamps need a deliberate precision and timezone policy. Matching parameter and column types avoids surprising conversions and can help preserve useful access paths. Wider types also increase row and index size. SQL Server's precedence rules decide implicit conversions, so a query that compiles may still round, overflow, or prevent an efficient indexed search.

**Real-World Analogy or Example:** Choosing containers means considering capacity and contents: a measuring flask and a coin box solve different problems.

**Implementation Details:** Independent explicit conversion example; `TRY_CONVERT` is T-SQL and returns NULL on permitted conversions that fail.

```sql
DECLARE @input nvarchar(30) = N'120.50';
SELECT TRY_CONVERT(decimal(12,2), @input) AS ParsedAmount,
       CAST('20260101' AS date) AS CalendarDate;
```

Validate failed conversions rather than silently treating them as zero. SQL Server types such as `BIT` and `UNIQUEIDENTIFIER` are not universally portable.

<a id="s1-2-1"></a>
### INT

**Simplest Definition:** SQL Server `INT` stores exact signed whole numbers in four bytes.

**How to Explain in an Interview:** INT is my usual choice for bounded whole-number values and many surrogate keys. In SQL Server it ranges from minus 2,147,483,648 to 2,147,483,647 and occupies four bytes. I estimate lifetime growth rather than just current volume, especially for identity keys. Arithmetic can overflow before assignment to a wider destination, so I cast operands before the calculation when needed. I also avoid using an integer for identifiers that must preserve leading zeroes, such as postal codes.

**Real-World Analogy or Example:** A warehouse quantity is a whole-number count; a postal code is a label even when all characters are digits.

**Implementation Details:** This independent calculation widens before addition.

```sql
DECLARE @count int = 2147483647;
SELECT CAST(@count AS bigint) + 1 AS SafeNextCount;
```

`CAST(@count + 1 AS bigint)` is too late: the addition can already have overflowed. `INT` is exact, unlike approximate floating-point types.

<a id="s1-2-2"></a>
### BIGINT

**Simplest Definition:** SQL Server `BIGINT` is an eight-byte signed integer for very large exact counts.

**How to Explain in an Interview:** I use BIGINT when an integer's lifetime range is insufficient, for example high-volume event identifiers or large accumulated counts. SQL Server stores it in eight bytes and supports values up to roughly nine quintillion. That extra range costs space in rows and every index carrying the key. It is not automatically used for every integer expression or aggregate, so I still cast deliberately. COUNT_BIG is the SQL Server aggregate for counts that might exceed the INT range.

**Real-World Analogy or Example:** An odometer with more digits lasts longer before rollover, but every printed record needs more room.

**Implementation Details:** Independent count example with `COUNT_BIG`, a T-SQL extension.

```sql
DECLARE @Events TABLE (EventId bigint PRIMARY KEY);
INSERT INTO @Events VALUES (3000000000), (3000000001);
SELECT COUNT_BIG(*) AS EventCount FROM @Events;
```

The type range is −9,223,372,036,854,775,808 through 9,223,372,036,854,775,807. Ensure application drivers map it without losing integer precision.

<a id="s1-2-3"></a>
### DECIMAL / NUMERIC

**Simplest Definition:** `DECIMAL(p,s)` and `NUMERIC(p,s)` store exact fixed-precision decimal values; they are synonyms in SQL Server.

**How to Explain in an Interview:** Decimal is appropriate when decimal fractions must be represented exactly, such as prices or account balances. Precision is the total number of digits and scale is the number after the decimal point, so decimal twelve comma two leaves ten integer digits. SQL Server supports precision up to thirty-eight. Exact storage does not eliminate rounding: assignment and arithmetic derive result precision and scale, which may round or overflow. I choose the rounding point explicitly and avoid floating-point intermediates.

**Real-World Analogy or Example:** A printed invoice reserves fixed spaces for whole currency units and cents.

**Implementation Details:** Independent price calculation with explicit final rounding and conversion.

```sql
DECLARE @price decimal(12,2) = 19.95;
DECLARE @quantity int = 3;
DECLARE @rate decimal(5,4) = 0.0750;
SELECT CAST(ROUND(@price * @quantity * (1 + @rate), 2)
            AS decimal(12,2)) AS InvoiceTotal;
```

Decimal precision affects storage: SQL Server uses 5–17 bytes. Integer division before conversion still truncates; cast before dividing.

<a id="s1-2-4"></a>
### FLOAT

**Simplest Definition:** `FLOAT` stores approximate binary floating-point numbers over a wide range.

**How to Explain in an Interview:** FLOAT is useful for scientific measurements where wide range and approximate values are acceptable. It is not my default for currency because many decimal fractions lack an exact binary representation. In SQL Server, float without a precision argument normally uses fifty-three bits of precision and eight bytes. Equality comparisons and repeated arithmetic can reveal representation error, so I compare within an appropriate tolerance when the domain allows it. Converting an already approximate result to decimal cannot recover lost accuracy.

**Real-World Analogy or Example:** A weather sensor reports an estimate, whereas a billing ledger needs an agreed exact decimal amount.

**Implementation Details:** Independent approximate comparison; the tolerance is illustrative and must fit the measurement domain.

```sql
DECLARE @measured float = 0.1 + CAST(0.2 AS float);
DECLARE @expected float = 0.3;
SELECT CASE WHEN ABS(@measured - @expected) < 1E-12
            THEN N'Within tolerance' ELSE N'Outside tolerance' END AS Result;
```

`FLOAT(1..24)` uses four-byte precision, while `FLOAT(25..53)` uses eight bytes in SQL Server. Do not group financial values by approximate equality.

<a id="s1-2-5"></a>
### CHAR / VARCHAR

**Simplest Definition:** `CHAR` is fixed-length character data; `VARCHAR` is variable-length character data using the column's encoding and collation.

**How to Explain in an Interview:** I use CHAR for genuinely fixed-width codes and VARCHAR for variable-length text when its encoding supports the required characters. In SQL Server, their declared length is measured in bytes, not necessarily characters. They are often associated with legacy code pages, but UTF-eight collations on newer SQL Server versions let VARCHAR store Unicode too. Collation also controls comparisons and sorting. I specify lengths explicitly and consider trailing-space behavior, because storage width and comparison semantics are different concerns.

**Real-World Analogy or Example:** A fixed three-character airport code fits a fixed slot; a street address needs flexible space.

**Implementation Details:** Independent example; `DATALENGTH` includes stored trailing spaces, while `LEN` excludes trailing spaces.

```sql
DECLARE @code char(3) = 'US';
DECLARE @label varchar(20) = 'Pune';
SELECT DATALENGTH(@code) AS CodeBytes, LEN(@code) AS CodeCharacters,
       DATALENGTH(@label) AS LabelBytes;
```

SQL Server 2019+ supports `_UTF8` collations. Equality often pads strings for comparison, so do not assume trailing spaces make values distinct.

<a id="s1-2-6"></a>
### NCHAR / NVARCHAR

**Simplest Definition:** `NCHAR` and `NVARCHAR` store fixed- and variable-length Unicode character data in SQL Server.

**How to Explain in an Interview:** I normally use NVARCHAR for multilingual text in SQL Server unless there is a measured reason to choose another supported encoding. The N prefix makes a string literal Unicode before conversion, preventing loss through an incompatible code page. The declared length counts UTF-sixteen byte pairs rather than arbitrary user-visible characters, so supplementary characters can consume two units. Collation still affects equality and ordering. Unicode storage solves character representation, not language-aware validation, normalization policy, or every sorting requirement.

**Real-World Analogy or Example:** A multilingual registration form needs a character system that can represent customers' names before sorting them.

**Implementation Details:** Independent Unicode literal and explicit collation comparison.

```sql
DECLARE @name nvarchar(50) = N'李';
SELECT @name AS DisplayName, DATALENGTH(@name) AS Bytes;
SELECT CASE WHEN N'A' COLLATE Latin1_General_100_CS_AS = N'a'
            THEN 1 ELSE 0 END AS CaseSensitiveEqual;
```

`CS_AS` means case-sensitive, accent-sensitive here. Avoid applying conversion or collation functions to an indexed search column unnecessarily.

<a id="s1-2-7"></a>
### DATE

**Simplest Definition:** `DATE` stores a calendar date without a time or timezone.

**How to Explain in an Interview:** DATE is appropriate for birthdays, accounting days, and other values whose meaning is a calendar date rather than an instant. SQL Server stores it in three bytes with a range from year one through year nine thousand nine hundred ninety-nine. I avoid culture-dependent input such as slash-separated dates and prefer typed parameters or explicit constructors. When filtering timestamps for a day, I use a half-open range rather than converting every stored timestamp to DATE, which can complicate index access.

**Real-World Analogy or Example:** A birthday marks a square on the calendar, not a specific moment on a clock.

**Implementation Details:** Uses the shared People fixture; `DATEFROMPARTS` and `DATEADD` are T-SQL.

```sql
DECLARE @day date = DATEFROMPARTS(2026, 1, 1);
SELECT PersonId, CreatedAt
FROM @People
WHERE CreatedAt >= @day AND CreatedAt < DATEADD(day, 1, @day)
ORDER BY CreatedAt, PersonId;
```

The range includes every representable time that day. This shape is sargable on an appropriately indexed permanent timestamp column; fixture performance is not representative.

<a id="s1-2-8"></a>
### TIME

**Simplest Definition:** `TIME(p)` stores a time of day with fractional-second precision, not an elapsed duration.

**How to Explain in an Interview:** TIME represents a clock reading independent of a particular date or timezone. SQL Server supports fractional-second precision from zero through seven, with storage varying by precision. It suits recurring business opening times, but it does not represent a duration of twenty-seven hours. For elapsed time I prefer a numeric unit or a start and end timestamp. Overnight schedules also need explicit logic because an end time earlier than a start time can mean tomorrow rather than invalid data.

**Real-World Analogy or Example:** “Doors open at nine” is a clock rule; “delivery took thirty hours” is a duration.

**Implementation Details:** Independent opening-hours comparison with a documented same-day interval.

```sql
DECLARE @opens time(0) = '09:00:00';
DECLARE @closes time(0) = '17:00:00';
DECLARE @arrival time(0) = '16:30:00';
SELECT CASE WHEN @arrival >= @opens AND @arrival < @closes
            THEN N'Open' ELSE N'Closed' END AS DoorStatus;
```

Storage is 3–5 bytes. This predicate intentionally does not handle overnight intervals; split those intervals or use explicit dates.

<a id="s1-2-9"></a>
### DATETIME2

**Simplest Definition:** `DATETIME2(p)` stores a date and time with configurable fractional-second precision and no timezone offset.

**How to Explain in an Interview:** I prefer DATETIME2 over the older DATETIME type for new SQL Server designs because it offers a wider date range and explicit precision. Precision can reach seven fractional digits, but storage precision is not a promise that the system clock is accurate to that level. The value carries no timezone, so I document whether it represents UTC or local civil time. If an offset must be retained, DATETIMEOFFSET is a different option, and neither type stores a timezone's full rules.

**Real-World Analogy or Example:** A timestamp without its timezone policy resembles a meeting invitation that omits which city's clock to use.

**Implementation Details:** Independent UTC example; `SYSUTCDATETIME` is T-SQL.

```sql
DECLARE @recordedUtc datetime2(3) = SYSUTCDATETIME();
DECLARE @cutoffUtc datetime2(3) = '2026-01-01T00:00:00.000';
SELECT @recordedUtc AS RecordedUtc,
       CASE WHEN @recordedUtc >= @cutoffUtc THEN 1 ELSE 0 END AS AfterCutoff;
```

Use ISO 8601 literals with `T` or typed parameters. Rowstore storage is generally 6–8 bytes depending on precision; fractional reduction can round.

<a id="s1-2-10"></a>
### BIT

**Simplest Definition:** SQL Server `BIT` represents 0, 1, or NULL when nullable.

**How to Explain in an Interview:** BIT is SQL Server's compact type for a binary flag, but it is not a general Boolean expression type that I can freely use everywhere. I still write predicates such as IsActive equals one. If the column is nullable, it has an additional unknown state that needs a business meaning. SQL Server packs multiple bit columns into bytes, but a flag alone is often not selective enough to justify an index. Defaults and NOT NULL constraints make intended states clearer.

**Real-World Analogy or Example:** A switch is on or off; a missing inspection report adds an unknown state rather than automatically meaning off.

**Implementation Details:** Independent three-state flag example.

```sql
DECLARE @Flags TABLE (Id int PRIMARY KEY, Approved bit NULL);
INSERT INTO @Flags VALUES (1, 1), (2, 0), (3, NULL);
SELECT Id FROM @Flags WHERE Approved = 0 ORDER BY Id;
SELECT Id FROM @Flags WHERE Approved IS NULL ORDER BY Id;
```

`NOT (Approved = 1)` does not include NULL. Casting a nonzero numeric value to BIT yields 1, not a validation error.

<a id="s1-2-11"></a>
### UNIQUEIDENTIFIER

**Simplest Definition:** `UNIQUEIDENTIFIER` stores a sixteen-byte GUID in SQL Server.

**How to Explain in an Interview:** A GUID is useful when identifiers must be generated independently across systems without coordinating a single numeric sequence. SQL Server stores it as UNIQUEIDENTIFIER, and NEWID generates a value. The trade-off is a wider key and potentially scattered inserts when random GUIDs form the clustered index. Uniqueness still belongs in a constraint rather than relying only on probability. NEWSEQUENTIALID can reduce insertion randomness in suitable defaults, but GUIDs are not timestamps, authorization tokens, or a guarantee of unpredictability.

**Real-World Analogy or Example:** Distributed branches can label packages independently, but the longer labels occupy more space on every related record.

**Implementation Details:** Independent generated-key example.

```sql
DECLARE @Requests TABLE (
    RequestId uniqueidentifier PRIMARY KEY,
    Description nvarchar(50) NOT NULL
);
INSERT INTO @Requests VALUES (NEWID(), N'Study request');
SELECT RequestId, Description FROM @Requests;
```

`NEWSEQUENTIALID()` is restricted to column defaults. SQL Server GUID ordering is not a chronological contract; do not use GUID order as creation order.

---

<a id="s1-3"></a>
## 1.3 SQL Command Categories

**Simplest Definition:** Command categories group statements by whether they define structures, change or read data, control access, or control transactions.

**How to Explain in an Interview:** I use DDL, DML, DQL, DCL, and TCL as teaching categories rather than strict boundaries built into every engine. CREATE defines structure, INSERT changes rows, SELECT reads results, GRANT controls permissions, and COMMIT finishes a transaction. Some references classify SELECT under DML instead of a separate DQL category. The label is less important than understanding side effects, permissions, locks, and rollback behavior, because statements with similar-looking syntax can have very different operational consequences.

**Real-World Analogy or Example:** Building shelves, adding books, reading the catalog, issuing keys, and finalizing a shipment are different operations.

**Implementation Details:** Independent example combines temporary DDL, DML, and a query without touching permanent tables.

```sql
CREATE TABLE #Categories (Id int PRIMARY KEY, Label nvarchar(30));
INSERT INTO #Categories VALUES (1, N'DDL then DML');
SELECT Id, Label FROM #Categories ORDER BY Id;
```

Temporary tables survive batches within a session but normally disappear when that session ends. Run standalone demo snippets independently to avoid name collisions.

<a id="s1-3-1"></a>
### DDL

**Simplest Definition:** Data Definition Language defines or changes database objects and their structure.

**How to Explain in an Interview:** DDL includes CREATE, ALTER, and DROP, with TRUNCATE commonly included because it changes allocation and table contents at a structural level. I treat schema changes as planned deployments, not harmless metadata edits. They can require schema locks, validate existing data, and block concurrent work. SQL Server allows many ordinary DDL changes inside transactions, unlike simplistic claims that all DDL always commits automatically. The precise statement and product matter, and database creation is an important exception to ordinary transactional examples.

**Real-World Analogy or Example:** Renovating a store's shelves can interrupt customers even when no product is being sold.

**Implementation Details:** Independent temporary-object definition and alteration.

```sql
CREATE TABLE #DdlDemo (Id int NOT NULL PRIMARY KEY);
ALTER TABLE #DdlDemo ADD Note nvarchar(50) NULL;
INSERT INTO #DdlDemo (Id, Note) VALUES (1, N'Added column');
SELECT Id, Note FROM #DdlDemo;
```

Adding nullable columns and backfilling required columns need different deployment plans. Do not assume every `ALTER` is metadata-only.

<a id="s1-3-1-1"></a>
#### CREATE

**Simplest Definition:** `CREATE` introduces a new database object with a declared definition.

**How to Explain in an Interview:** CREATE is the starting point for objects such as tables, schemas, views, and procedures, although each object has its own syntax and permissions. For a table, I declare columns, nullability, and constraints together so invalid states are rejected from the beginning. I do not assume CREATE is repeatable: an existing object usually causes an error. Deployment tooling should track schema state, and a convenient existence check is not a substitute for handling concurrent deployments and incompatible definitions.

**Real-World Analogy or Example:** Creating a form establishes its fields and validation rules before anyone submits a response.

**Implementation Details:** Independent temporary-table example with a useful constraint.

```sql
CREATE TABLE #CreateDemo (
    ItemId int PRIMARY KEY,
    Quantity int NOT NULL CHECK (Quantity >= 0)
);
INSERT INTO #CreateDemo VALUES (1, 4);
SELECT ItemId, Quantity FROM #CreateDemo;
```

The temporary table is session-local and does not create a permanent application table. Schema-qualified names are recommended for permanent objects.

<a id="s1-3-1-2"></a>
#### ALTER

**Simplest Definition:** `ALTER` changes the definition of an existing database object.

**How to Explain in an Interview:** ALTER lets me evolve an object while keeping its identity, but the consequences depend on the change. Adding a nullable column is different from narrowing a type or adding a required constraint over existing data. I check compatibility, existing values, lock duration, and application rollout order. A safer migration often adds a compatible field, backfills it in controlled batches, then enforces the final rule. I avoid assuming that an ALTER statement is instantaneous simply because its text is short.

**Real-World Analogy or Example:** Adding an optional line to a form is easier than declaring all historical submissions invalid without that line.

**Implementation Details:** Independent expansion followed by explicit population.

```sql
CREATE TABLE #AlterDemo (Id int PRIMARY KEY);
INSERT INTO #AlterDemo VALUES (1);
ALTER TABLE #AlterDemo ADD StatusCode char(1) NULL;
UPDATE #AlterDemo SET StatusCode = 'N' WHERE Id = 1;
ALTER TABLE #AlterDemo ALTER COLUMN StatusCode char(1) NOT NULL;
SELECT Id, StatusCode FROM #AlterDemo;
```

The update is limited to this isolated demo. On large permanent tables, data movement and validation can dominate runtime.

<a id="s1-3-1-3"></a>
#### DROP

**Simplest Definition:** `DROP` removes an object's definition and, for a table, its stored data.

**How to Explain in an Interview:** DROP removes an object rather than just its rows, so queries and permissions depending on that object can break afterward. For tables I examine dependencies and recovery requirements before considering it. SQL Server supports transactional rollback for many ordinary table drops, but I never use that as a substitute for backups and a reviewed migration. IF EXISTS avoids an absent-object error; it does not make deletion safe, verify the target environment, or preserve the previous object's definition.

**Real-World Analogy or Example:** Removing a filing cabinet is different from emptying a drawer: its labels and structure disappear too.

**Implementation Details:** **Destructive isolated demo only.** This creates and drops only its own local temporary table; `IF EXISTS` requires SQL Server 2016+.

```sql
CREATE TABLE #DropCommandDemo (Id int PRIMARY KEY);
INSERT INTO #DropCommandDemo VALUES (1);
DROP TABLE IF EXISTS #DropCommandDemo;
SELECT OBJECT_ID(N'tempdb..#DropCommandDemo') AS RemovedObject;
```

Never substitute a live table name into this example. Dropping a table does not mean previously allocated pages are instantly overwritten securely.

<a id="s1-3-1-4"></a>
#### TRUNCATE

**Simplest Definition:** `TRUNCATE TABLE` removes all table rows using page deallocation rather than individual row deletion.

**How to Explain in an Interview:** TRUNCATE is useful when an eligible table must be emptied completely and its definition retained. In SQL Server it logs allocation changes rather than logging each row deletion, so calling it unlogged is incorrect. It has no WHERE clause, normally resets an identity counter, and does not fire DELETE triggers. Foreign-key references and some specialized table features restrict it. It can be rolled back inside an explicit transaction, but it still takes strong locks and must be treated as destructive.

**Real-World Analogy or Example:** Clearing an entire reusable tray differs from selecting individual documents to remove.

**Implementation Details:** **Destructive isolated demo only; never use a live table.** Transaction rollback restores this temporary table's row.

```sql
CREATE TABLE #TruncateCommandDemo (Id int PRIMARY KEY);
INSERT INTO #TruncateCommandDemo VALUES (1);
BEGIN TRANSACTION;
TRUNCATE TABLE #TruncateCommandDemo;
SELECT COUNT(*) AS EmptyCount FROM #TruncateCommandDemo;
ROLLBACK TRANSACTION;
SELECT COUNT(*) AS RestoredCount FROM #TruncateCommandDemo;
```

Run independently without an ambient transaction. Reduced logging does not mean zero logging or zero locking.

<a id="s1-3-2"></a>
### DML

**Simplest Definition:** Data Manipulation Language changes stored rows through operations such as `INSERT`, `UPDATE`, and `DELETE`.

**How to Explain in an Interview:** DML is how I create, change, and remove rows while constraints enforce the table's rules. I write set-based statements with explicit target columns and carefully scoped predicates. A statement can affect many rows, so I think about logging, locking, triggers, and transaction boundaries rather than treating it like a single object assignment. Parameterization prevents injection from values, but does not prevent an incorrect predicate. I validate affected-row expectations and use transactions when multiple changes form one business operation.

**Real-World Analogy or Example:** Updating all overdue invoices is one business operation over a set, not necessarily a separate call per invoice.

**Implementation Details:** Independent bounded change on an isolated table variable.

```sql
DECLARE @Stock TABLE (ItemId int PRIMARY KEY, Quantity int CHECK (Quantity >= 0));
INSERT INTO @Stock VALUES (1, 5);
UPDATE @Stock SET Quantity = Quantity - 2
WHERE ItemId = 1 AND Quantity >= 2;
SELECT @@ROWCOUNT AS ChangedRows;
SELECT ItemId, Quantity FROM @Stock;
```

Capture `@@ROWCOUNT` immediately; later statements replace it. The predicate combines eligibility with the update instead of relying on a stale prior read.

<a id="s1-3-2-1"></a>
#### INSERT

**Simplest Definition:** `INSERT` adds rows to a table, subject to its types and constraints.

**How to Explain in an Interview:** INSERT can add literal rows or the result of a query. I specify target columns explicitly so later schema changes do not silently change the intended mapping. Missing columns receive a default or NULL when allowed, otherwise the statement fails. Keys, checks, and foreign keys still apply. For generated identities in SQL Server I prefer OUTPUT for capturing the inserted keys, particularly for multiple rows, rather than assuming I can derive the new identifiers from row order or a maximum value.

**Real-World Analogy or Example:** Filing a new registration requires placing each answer into the correct named field and satisfying mandatory rules.

**Implementation Details:** Independent T-SQL example with generated-key capture.

```sql
DECLARE @Tickets TABLE (
    TicketId int IDENTITY(1,1) PRIMARY KEY,
    Title nvarchar(60) NOT NULL
);
INSERT INTO @Tickets (Title)
OUTPUT inserted.TicketId, inserted.Title
VALUES (N'Learn INSERT'), (N'Review constraints');
```

`OUTPUT` row order is not guaranteed. Identity generation does not remove the need for a uniqueness constraint.

<a id="s1-3-2-2"></a>
#### UPDATE

**Simplest Definition:** `UPDATE` changes column values for rows matching its predicate.

**How to Explain in an Interview:** UPDATE is a set operation, so a missing or incorrect WHERE clause can change every row. I identify the intended key or eligibility condition, check the expected row count, and keep the transaction short. With concurrent writers, an update should encode the condition that still needs to be true rather than trust an earlier read. Joined updates also require care: multiple source matches can make the chosen source value nondeterministic. OUTPUT can expose before and after values for inspection.

**Real-World Analogy or Example:** Changing one order's delivery state requires its identifier, not just a customer name shared by many orders.

**Implementation Details:** Isolated table-variable demo; the expected state is part of the predicate.

```sql
DECLARE @Jobs TABLE (JobId int PRIMARY KEY, Status varchar(12));
INSERT INTO @Jobs VALUES (1, 'Pending');
UPDATE @Jobs
SET Status = 'Running'
OUTPUT deleted.Status AS BeforeStatus, inserted.Status AS AfterStatus
WHERE JobId = 1 AND Status = 'Pending';
```

For applications, treat zero affected rows as a meaningful outcome. Indexes and constraints can add work beyond the visible column assignment.

<a id="s1-3-2-3"></a>
#### DELETE

**Simplest Definition:** `DELETE` removes qualifying rows while keeping the table definition.

**How to Explain in an Interview:** DELETE removes a selected set of rows and can use a WHERE clause, unlike TRUNCATE. In SQL Server, row deletions are logged and DELETE triggers can run. Foreign keys may reject the operation or cascade it if explicitly configured, so I inspect relationships before deleting. For a large purge I consider bounded batches and concurrency rather than one enormous transaction. A successful delete does not automatically reset an identity counter, securely erase underlying storage, or remove the table itself.

**Real-World Analogy or Example:** Removing one canceled booking leaves the booking register and all other bookings intact.

**Implementation Details:** **Destructive isolated demo only.** The target is a table variable created entirely in this snippet.

```sql
DECLARE @Bookings TABLE (BookingId int PRIMARY KEY, Status varchar(12));
INSERT INTO @Bookings VALUES (1, 'Canceled'), (2, 'Confirmed');
DELETE FROM @Bookings
OUTPUT deleted.BookingId
WHERE BookingId = 1 AND Status = 'Canceled';
SELECT BookingId, Status FROM @Bookings ORDER BY BookingId;
```

Never repoint the statement to live data as a trial. `DELETE TOP` without a deterministic selection strategy does not mean “oldest rows.”

<a id="s1-3-3"></a>
### DQL

**Simplest Definition:** Data Query Language is a common teaching name for statements that retrieve data, primarily `SELECT`.

**How to Explain in an Interview:** DQL is a convenient label for querying, although some references include SELECT within DML. What matters operationally is that I understand the query's relational result, isolation behavior, and resource cost. Reading data is not automatically cheap or nonblocking, and a query can expose information the caller should not receive. I select only needed columns, express filters clearly, and request ordering explicitly. A physical plan explains execution choices, while logical processing explains why aliases and filters are visible in particular clauses.

**Real-World Analogy or Example:** Looking up a catalog does not alter its entries, but an enormous report can still occupy shared resources.

**Implementation Details:** Uses the shared People fixture.

```sql
SELECT City, COUNT(*) AS PeopleCount
FROM @People
WHERE Active = 1
GROUP BY City
HAVING COUNT(*) >= 1
ORDER BY PeopleCount DESC, City;
```

Logical phases include FROM, WHERE, GROUP BY, HAVING, SELECT, then ORDER BY. The optimizer need not physically execute them in that textual or logical sequence.

<a id="s1-3-3-1"></a>
#### SELECT

**Simplest Definition:** `SELECT` constructs a result from expressions and optionally one or more data sources.

**How to Explain in an Interview:** SELECT projects expressions from qualifying data and can combine joins, grouping, and ordering. I reason about logical processing: FROM establishes rows, WHERE filters them, grouping and HAVING handle groups, then projection and ordering produce the requested output. This explains why a SELECT alias generally cannot be used in WHERE. The optimizer may physically reorder safe operations, so logical order is not a timeline. NULL uses three-valued logic, and neither a primary key nor a repeated execution guarantees display order.

**Real-World Analogy or Example:** A report first identifies eligible records, then calculates its displayed columns and sorts the final presentation.

**Implementation Details:** Uses the shared People fixture. The second branch deliberately includes missing cities.

```sql
SELECT PersonId, DisplayName, Balance * 1.05 AS ProjectedBalance
FROM @People
WHERE City = N'Pune' OR City IS NULL
ORDER BY ProjectedBalance DESC, PersonId;
```

`WHERE City <> N'Pune'` alone excludes NULL cities. Put a unique tie-breaker in pagination order; ordering a subquery does not automatically order an outer query.

<a id="s1-3-4"></a>
### DCL

**Simplest Definition:** Data Control Language manages permissions, principally through `GRANT` and `REVOKE`.

**How to Explain in an Interview:** DCL governs which principals may perform which operations on database resources. In SQL Server I distinguish login authentication from database users, role membership, and permissions on securables. I prefer granting the narrow rights a role needs instead of broad administrative ownership. Effective permissions are combined across direct grants, roles, and other rules, so a single catalog row is not a complete authorization analysis. DENY is another SQL Server permission statement, and REVOKE is not simply its equivalent.

**Real-World Analogy or Example:** A building pass may permit reading one room's files without allowing changes throughout the building.

**Implementation Details:** Safe read-only inspection needs no setup and changes no permissions.

```sql
SELECT permission_name
FROM fn_my_permissions(NULL, 'DATABASE')
ORDER BY permission_name;
```

The following GRANT/REVOKE nodes use a **permission demo fixture**: prepend this setup and append `ROLLBACK TRANSACTION;` in the same standalone batch in a disposable sandbox only. Requires permission to create users and tables; uses a user without login. No schema or server rights are granted. A name collision is a reason to stop, not drop existing objects.

```sql
-- Sandbox prerequisite only. No ambient transaction.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
CREATE USER NoteReaderStudyDemo WITHOUT LOGIN;
CREATE TABLE dbo.NotePermissionStudyDemo (Id int NOT NULL PRIMARY KEY);
```

If an example errors, ensure its open transaction is rolled back; the demos are teaching-sized, not deployment scripts.

<a id="s1-3-4-1"></a>
#### GRANT

**Simplest Definition:** `GRANT` adds a permission to a database principal on a specified securable.

**How to Explain in an Interview:** GRANT authorizes an operation such as SELECT at a chosen scope. I normally grant to an application role rather than maintain repeated rights for individual users, and I choose object scope when broader schema or database scope is unnecessary. A grant does not create a login or bypass every other permission rule. Granting with grant option additionally allows delegation, which is a separate risk. I test effective access under the intended principal rather than assuming an administrator's successful query proves the design.

**Real-World Analogy or Example:** Giving a reader access to one report is narrower than handing over the keys to every filing room.

**Implementation Details:** Uses the permission demo fixture above; **sandbox only**. Append its rollback immediately after this block.

```sql
GRANT SELECT ON OBJECT::dbo.NotePermissionStudyDemo TO NoteReaderStudyDemo;
SELECT dp.permission_name, dp.state_desc
FROM sys.database_permissions AS dp
WHERE dp.grantee_principal_id = USER_ID(N'NoteReaderStudyDemo')
  AND dp.major_id = OBJECT_ID(N'dbo.NotePermissionStudyDemo');
```

This grants only SELECT on the isolated empty demo table. Do not add `WITH GRANT OPTION` unless delegation is intentionally required.

<a id="s1-3-4-2"></a>
#### REVOKE

**Simplest Definition:** `REVOKE` removes an explicitly assigned permission state without necessarily denying the operation.

**How to Explain in an Interview:** REVOKE removes a grant or deny at the specified scope; it is not an explicit prohibition. A user may still inherit the same ability through a role, a broader grant, ownership, or another applicable path. That is why I review effective permissions after a change instead of checking only the direct entry I removed. DENY generally blocks a permission but has SQL Server-specific exceptions, including certain column-level interactions. Permission changes deserve testing and change control just like data changes.

**Real-World Analogy or Example:** Taking away one spare key does not prevent entry if the person still has a department-wide pass.

**Implementation Details:** Uses the permission demo fixture; **sandbox only**, with its required rollback appended.

```sql
GRANT SELECT ON OBJECT::dbo.NotePermissionStudyDemo TO NoteReaderStudyDemo;
REVOKE SELECT ON OBJECT::dbo.NotePermissionStudyDemo FROM NoteReaderStudyDemo;
SELECT dp.permission_name, dp.state_desc
FROM sys.database_permissions AS dp
WHERE dp.grantee_principal_id = USER_ID(N'NoteReaderStudyDemo')
  AND dp.major_id = OBJECT_ID(N'dbo.NotePermissionStudyDemo');
```

The removed object-level entry is not proof of total denial. Role membership and scope inheritance must also be considered.

<a id="s1-3-5"></a>
### TCL

**Simplest Definition:** Transaction Control Language groups changes into units that can be committed or rolled back.

**How to Explain in an Interview:** I use transactions when several changes must succeed as one business operation. BEGIN establishes the boundary, COMMIT accepts the work, and ROLLBACK reverses uncommitted changes. Atomicity does not replace isolation choices, constraints, or error handling. In SQL Server I inspect transaction state after errors, because some failures leave a transaction uncommittable. Long transactions retain locks and log resources, so I keep boundaries short and avoid waiting for external user input. Nested transactions are not independent durable units.

**Real-World Analogy or Example:** Moving inventory between bins should subtract and add together, not leave stock lost halfway through.

**Implementation Details:** Independent temporary-table transaction; standalone batch with no ambient transaction.

```sql
CREATE TABLE #TclDemo (Id int PRIMARY KEY, Quantity int NOT NULL);
INSERT INTO #TclDemo VALUES (1, 5);
BEGIN TRANSACTION;
UPDATE #TclDemo SET Quantity = 6 WHERE Id = 1;
ROLLBACK TRANSACTION;
SELECT Quantity FROM #TclDemo WHERE Id = 1;
```

The result remains 5. Use temporary tables rather than table variables to teach rollback: table-variable changes do not behave like ordinary user-table changes under rollback.

<a id="s1-3-5-1"></a>
#### BEGIN TRANSACTION

**Simplest Definition:** `BEGIN TRANSACTION` starts an explicit transaction or increases SQL Server's transaction nesting count.

**How to Explain in an Interview:** BEGIN TRANSACTION marks a unit of work whose changes should be accepted or rejected together. Locks are acquired as operations require them, not because BEGIN instantly locks every table. I pair the boundary with clear success and failure handling and avoid leaving it open across network calls. SQL Server's nesting count can increase, but an inner BEGIN does not create an independently committable transaction. Error handling must account for the actual transaction state, especially when XACT_ABORT changes how runtime errors affect the unit.

**Real-World Analogy or Example:** Starting a warehouse transfer opens a work ticket; it does not reserve every shelf in the building.

**Implementation Details:** Standalone isolated demo; `THROW` preserves the error rather than swallowing it.

```sql
SET XACT_ABORT ON;
CREATE TABLE #BeginDemo (Id int PRIMARY KEY, Quantity int NOT NULL);
INSERT INTO #BeginDemo VALUES (1, 2);
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #BeginDemo SET Quantity = 3 WHERE Id = 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

This is not a composable nested-transaction library pattern. Production procedures need an explicit policy for caller-owned transactions.

<a id="s1-3-5-2"></a>
#### COMMIT

**Simplest Definition:** `COMMIT` accepts transaction work; the outermost commit completes a SQL Server explicit transaction.

**How to Explain in an Interview:** COMMIT signals successful completion of a transaction. With normal full durability, SQL Server hardens the required log records before acknowledging the outermost commit, rather than flushing every changed data page immediately. Delayed durability changes that guarantee, so configuration matters. Inner commits only decrease the nesting count and do not make work independently permanent. I commit only after required operations and checks succeed, and I recognize that an error or broken connection around commit can leave a client uncertain about the outcome.

**Real-World Analogy or Example:** Finalizing an order records the commitment in the journal even if warehouse paperwork is filed later.

**Implementation Details:** Isolated temporary-table example, with error handling and no ambient transaction.

```sql
SET XACT_ABORT ON;
CREATE TABLE #CommitDemo (Id int PRIMARY KEY, Status varchar(10));
INSERT INTO #CommitDemo VALUES (1, 'Pending');
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #CommitDemo SET Status = 'Done' WHERE Id = 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
SELECT Status FROM #CommitDemo WHERE Id = 1;
```

Committing a temp-table change does not make the temp table permanent; session lifetime still applies.

<a id="s1-3-5-3"></a>
#### ROLLBACK

**Simplest Definition:** `ROLLBACK` undoes a transaction's uncommitted database changes, or eligible work back to a savepoint.

**How to Explain in an Interview:** ROLLBACK is the failure path when a transaction must not be accepted. A full rollback in SQL Server cancels the transaction rather than merely decreasing one nested level, unless I deliberately roll back to a valid savepoint. Undo can take time and continue holding resources, so cancellation is not always immediate. Database rollback cannot reverse external effects such as an email already sent. It also does not promise gapless identity allocation, and table variables have different rollback behavior from ordinary tables.

**Real-World Analogy or Example:** Canceling an unposted stock transfer restores inventory records, but cannot unsend a notification already delivered.

**Implementation Details:** **Isolated destructive demo only** on a local temporary table; run without an ambient transaction.

```sql
CREATE TABLE #RollbackDemo (Id int PRIMARY KEY);
INSERT INTO #RollbackDemo VALUES (1), (2);
BEGIN TRANSACTION;
DELETE FROM #RollbackDemo WHERE Id = 1;
ROLLBACK TRANSACTION;
SELECT Id FROM #RollbackDemo ORDER BY Id;
```

Both original rows remain. `XACT_STATE() = -1` means an uncommittable transaction; a full rollback is required rather than attempting to commit it.

---

<a id="s1-4"></a>
## 1.4 Database and Table Creation

**Simplest Definition:** Database and table creation establish storage boundaries and the typed structures that hold application facts.

**How to Explain in an Interview:** I create a database as an administrative container, then define tables around clear row meanings, keys, and constraints. Creation is not just choosing names: collation, ownership, file placement, recovery, and permissions affect operations, while types and defaults affect data correctness. I keep schema changes versioned and separate from casual query experiments. Temporary tables are useful for safe demonstrations, but they do not reproduce every permanent-table feature or deployment concern. Generated values also need explicit uniqueness and business validation rules.

**Real-World Analogy or Example:** Opening a records office establishes the building; designing its forms determines whether records can remain consistent.

**Implementation Details:** Independent temporary-table design combining key, nullability, and a check.

```sql
CREATE TABLE #CreationDemo (
    ItemId int IDENTITY(1,1) PRIMARY KEY,
    Name nvarchar(80) NOT NULL,
    Price decimal(12,2) NOT NULL CHECK (Price >= 0)
);
INSERT INTO #CreationDemo (Name, Price) VALUES (N'Notebook', 4.50);
SELECT ItemId, Name, Price FROM #CreationDemo ORDER BY ItemId;
```

Use separately reviewed provisioning for actual databases. These scripts do not choose production backup, encryption, or capacity settings.

<a id="s1-4-1"></a>
### CREATE DATABASE

**Simplest Definition:** `CREATE DATABASE` creates a new database container on a SQL Server instance.

**How to Explain in an Interview:** CREATE DATABASE provisions a database, not just a table or a new connection. In SQL Server it requires suitable server-level permission and cannot run inside an explicit transaction. Defaults inherited from the instance and model database influence the result, so production provisioning needs deliberate decisions about collation, files, growth, recovery, and ownership. I avoid embedding environment-specific paths in portable study examples. A newly created database also needs an access model and backup strategy before it is treated as an application environment.

**Real-World Analogy or Example:** Registering a new records office requires administrative approval and policies beyond simply naming its first cabinet.

**Implementation Details:** **Provisioning example only, disposable sandbox instance, never production.** Submit as its own batch. No database is connected to, created, or dropped by this documentation task.

```sql
CREATE DATABASE NoteSandbox_Study
COLLATE Latin1_General_100_CI_AS;
```

Requires a new unused name and permission such as `CREATE ANY DATABASE`. No cleanup `DROP DATABASE` command is supplied. `CI_AS` is case-insensitive, accent-sensitive; collation affects identifiers and text defaults, not merely display.

<a id="s1-4-2"></a>
### CREATE TABLE

**Simplest Definition:** `CREATE TABLE` defines columns and constraints for a new table.

**How to Explain in an Interview:** When creating a table I decide its grain, choose a primary key, specify types and nullability, and enforce rules that belong close to the data. A default helps populate a value but does not validate every supplied value, so checks and foreign keys have separate jobs. I avoid overly wide columns and arbitrary nullable fields because they affect storage and semantics. For permanent tables I also review indexes and schema ownership, rather than assuming the primary key handles every access pattern.

**Real-World Analogy or Example:** A purchase-order form needs an identifier, required fields, and valid ranges before orders can be entered reliably.

**Implementation Details:** Independent isolated table definition.

```sql
CREATE TABLE #TableDemo (
    OrderId int PRIMARY KEY,
    OrderedOn date NOT NULL,
    Amount decimal(12,2) NOT NULL CHECK (Amount >= 0),
    Note nvarchar(100) NULL
);
INSERT INTO #TableDemo (OrderId, OrderedOn, Amount)
VALUES (1, DATEFROMPARTS(2026, 1, 1), 25.00);
SELECT OrderId, OrderedOn, Amount FROM #TableDemo;
```

Explicit `NOT NULL` is important: a check such as `Amount >= 0` alone permits UNKNOWN from NULL.

<a id="s1-4-3"></a>
### ALTER TABLE

**Simplest Definition:** `ALTER TABLE` changes a table's columns or constraints while retaining the table object.

**How to Explain in an Interview:** ALTER TABLE lets a schema evolve as requirements change, but existing data and running applications constrain what is safe. I verify whether values fit a new type and whether old rows satisfy a new rule. Adding a default is not the same as fixing every historical NULL, and untrusted constraints can affect optimization. Large changes can hold schema locks or rewrite data. I prefer staged, backward-compatible migrations with measured validation work instead of assuming a single short statement is a risk-free deployment.

**Real-World Analogy or Example:** Making a phone number mandatory requires deciding what to do with old customer forms that lack one.

**Implementation Details:** Independent example adds and validates a constraint over existing demo rows.

```sql
CREATE TABLE #AlterTableDemo (Id int PRIMARY KEY, Quantity int NOT NULL);
INSERT INTO #AlterTableDemo VALUES (1, 2);
ALTER TABLE #AlterTableDemo WITH CHECK
ADD CHECK (Quantity >= 0);
SELECT Id, Quantity FROM #AlterTableDemo;
```

`WITH CHECK` validates existing data. Do not disable or leave constraints untrusted merely to force a migration through.

<a id="s1-4-4"></a>
### DROP TABLE

**Simplest Definition:** `DROP TABLE` removes a table's definition and associated stored rows.

**How to Explain in an Interview:** I use DROP TABLE only when the table itself is no longer needed, unlike DELETE or TRUNCATE, which retain its structure. Dropping can invalidate dependent queries and removes indexes, constraints, and object-specific permissions with the object. Foreign-key dependencies can prevent it, and recreating a table with the same name does not magically restore every previous setting. In SQL Server a normal table drop can participate in a transaction, but recovery planning and explicit target verification are still essential safeguards.

**Real-World Analogy or Example:** Demolishing a labeled cabinet loses its compartments and access rules, not merely the papers inside.

**Implementation Details:** **Destructive isolated demo only; no live tables.**

```sql
CREATE TABLE #DropTableDemo (Id int PRIMARY KEY, Note nvarchar(20));
INSERT INTO #DropTableDemo VALUES (1, N'Demo only');
DROP TABLE #DropTableDemo;
SELECT CASE WHEN OBJECT_ID(N'tempdb..#DropTableDemo') IS NULL
            THEN N'Removed' ELSE N'Present' END AS TableState;
```

Do not treat existence checks as authorization or environment checks. Local temporary tables are used specifically to prevent accidental permanent-table deletion.

<a id="s1-4-5"></a>
### TRUNCATE TABLE

**Simplest Definition:** `TRUNCATE TABLE` empties an eligible table while preserving its columns, indexes, and constraints.

**How to Explain in an Interview:** TRUNCATE TABLE is an all-rows operation with no WHERE clause. SQL Server deallocates pages and logs those changes rather than individual row deletions, usually making it efficient for clearing a staging table. It retains the definition, resets an identity to its seed, and does not fire DELETE triggers. Restrictions include tables referenced by foreign keys and several specialized features. It requires stronger permission than ordinary DELETE and still acquires locks. Transaction rollback is supported, so it is not an inherently irreversible command.

**Real-World Analogy or Example:** Emptying a reusable numbered ticket box keeps the box but restarts its numbering process.

**Implementation Details:** **Destructive isolated demo only; never a live table.**

```sql
CREATE TABLE #TruncateTableDemo (
    Id int IDENTITY(10,1) PRIMARY KEY,
    Label nvarchar(20)
);
INSERT INTO #TruncateTableDemo (Label) VALUES (N'Before');
TRUNCATE TABLE #TruncateTableDemo;
INSERT INTO #TruncateTableDemo (Label)
OUTPUT inserted.Id VALUES (N'After');
```

The new identity starts again at 10. Transaction rollback demonstrations appear above; this snippet intentionally shows retained structure and reset identity.

<a id="s1-4-6"></a>
### IDENTITY

**Simplest Definition:** SQL Server `IDENTITY(seed, increment)` generates numeric column values during insertion.

**How to Explain in an Interview:** IDENTITY is a convenient surrogate-key generator, not a business numbering guarantee. Seed and increment control generated values, but failed inserts, rollbacks, caching, and restarts can leave gaps. It does not itself enforce uniqueness, so I still declare a primary key or unique constraint. For newly inserted values I prefer OUTPUT, or SCOPE_IDENTITY for a suitable single-row case, rather than MAX or the broader session-wide identity function. If requirements demand gapless invoice numbers, I design that as a separate concurrency-sensitive business process.

**Real-World Analogy or Example:** An automatic queue dispenser may skip damaged tickets; skipped numbers do not invalidate the remaining queue.

**Implementation Details:** Independent multirow key capture.

```sql
DECLARE @NewIds TABLE (Id int PRIMARY KEY);
DECLARE @IdentityDemo TABLE (Id int IDENTITY(100,5) PRIMARY KEY, Name nvarchar(30));
INSERT INTO @IdentityDemo (Name)
OUTPUT inserted.Id INTO @NewIds (Id)
VALUES (N'First'), (N'Second');
SELECT Id FROM @NewIds ORDER BY Id;
```

`OUTPUT` has no inherent row-order guarantee. Identity values do not prove creation-time order under concurrent transactions.

<a id="s1-4-7"></a>
### DEFAULT Values

**Simplest Definition:** A default supplies a column value when an insert omits that column or explicitly requests `DEFAULT`.

**How to Explain in an Interview:** A default makes ordinary insertion convenient while documenting a normal starting value. It is not validation and it normally does not replace an explicitly supplied NULL. I use NOT NULL and CHECK constraints for those separate rules. In SQL Server a default may be an expression such as SYSUTCDATETIME, so I also document the time policy and resulting type precision. Adding a default to an existing column does not automatically repair historical data, and changing it does not rewrite previously stored values.

**Real-World Analogy or Example:** A form can preselect “Pending,” but a mandatory-field rule still has to reject an erased answer.

**Implementation Details:** Independent defaults, with both omitted-column and explicit-DEFAULT usage.

```sql
CREATE TABLE #DefaultDemo (
    Id int PRIMARY KEY,
    Status varchar(12) NOT NULL DEFAULT ('Pending'),
    CreatedUtc datetime2(3) NOT NULL DEFAULT (SYSUTCDATETIME())
);
INSERT INTO #DefaultDemo (Id) VALUES (1);
INSERT INTO #DefaultDemo (Id, Status) VALUES (2, DEFAULT);
SELECT Id, Status, CreatedUtc FROM #DefaultDemo ORDER BY Id;
```

Named default constraints ease permanent-schema migrations. An explicit NULL for `Status` would fail here rather than invoke its default.
