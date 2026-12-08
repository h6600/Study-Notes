SQL COMPLETE ROADMAP
│
├── 1. SQL FUNDAMENTALS (BASIC)
│   │
│   ├── 1.1 Introduction to SQL
│   │   ├── What is SQL?
│   │   ├── What is a Database?
│   │   ├── DBMS vs RDBMS
│   │   ├── SQL vs NoSQL
│   │   ├── SQL Server vs MySQL vs PostgreSQL
│   │   ├── Relational Database Concepts
│   │   ├── Tables, Rows and Columns
│   │   ├── Schema
│   │   └── SQL Server Management Studio (SSMS)
│   │
│   ├── 1.2 SQL Data Types
│   │   ├── INT
│   │   ├── BIGINT
│   │   ├── DECIMAL / NUMERIC
│   │   ├── FLOAT
│   │   ├── CHAR / VARCHAR
│   │   ├── NCHAR / NVARCHAR
│   │   ├── DATE
│   │   ├── TIME
│   │   ├── DATETIME2
│   │   ├── BIT
│   │   └── UNIQUEIDENTIFIER
│   │
│   ├── 1.3 SQL Command Categories
│   │   ├── DDL
│   │   │   ├── CREATE
│   │   │   ├── ALTER
│   │   │   ├── DROP
│   │   │   └── TRUNCATE
│   │   │
│   │   ├── DML
│   │   │   ├── INSERT
│   │   │   ├── UPDATE
│   │   │   └── DELETE
│   │   │
│   │   ├── DQL
│   │   │   └── SELECT
│   │   │
│   │   ├── DCL
│   │   │   ├── GRANT
│   │   │   └── REVOKE
│   │   │
│   │   └── TCL
│   │       ├── BEGIN TRANSACTION
│   │       ├── COMMIT
│   │       └── ROLLBACK
│   │
│   └── 1.4 Database and Table Creation
│       ├── CREATE DATABASE
│       ├── CREATE TABLE
│       ├── ALTER TABLE
│       ├── DROP TABLE
│       ├── TRUNCATE TABLE
│       ├── IDENTITY
│       └── DEFAULT Values
│
├── 2. BASIC SQL QUERIES
│   │
│   ├── 2.1 SELECT Statement
│   │   ├── SELECT *
│   │   ├── SELECT Specific Columns
│   │   ├── Column Aliases (AS)
│   │   ├── DISTINCT
│   │   └── TOP
│   │
│   ├── 2.2 Filtering Data
│   │   ├── WHERE
│   │   ├── AND
│   │   ├── OR
│   │   ├── NOT
│   │   ├── IN
│   │   ├── NOT IN
│   │   ├── BETWEEN
│   │   ├── LIKE
│   │   ├── IS NULL
│   │   └── IS NOT NULL
│   │
│   ├── 2.3 Sorting Data
│   │   ├── ORDER BY
│   │   ├── ASC
│   │   ├── DESC
│   │   └── Multiple Column Sorting
│   │
│   ├── 2.4 Pagination
│   │   ├── TOP
│   │   ├── OFFSET
│   │   ├── FETCH NEXT
│   │   └── Server-Side Pagination
│   │
│   └── 2.5 Data Modification
│       ├── INSERT INTO
│       ├── INSERT Multiple Rows
│       ├── UPDATE
│       ├── DELETE
│       ├── SELECT INTO
│       └── INSERT INTO SELECT
│
├── 3. SQL OPERATORS AND FUNCTIONS
│   │
│   ├── 3.1 Operators
│   │   ├── Arithmetic Operators
│   │   ├── Comparison Operators
│   │   ├── Logical Operators
│   │   ├── Assignment Operators
│   │   └── Set Operators
│   │
│   ├── 3.2 String Functions
│   │   ├── LEN()
│   │   ├── UPPER()
│   │   ├── LOWER()
│   │   ├── TRIM()
│   │   ├── SUBSTRING()
│   │   ├── REPLACE()
│   │   ├── CONCAT()
│   │   ├── LEFT()
│   │   ├── RIGHT()
│   │   └── CHARINDEX()
│   │
│   ├── 3.3 Numeric Functions
│   │   ├── ROUND()
│   │   ├── CEILING()
│   │   ├── FLOOR()
│   │   ├── ABS()
│   │   └── POWER()
│   │
│   ├── 3.4 Date and Time Functions
│   │   ├── GETDATE()
│   │   ├── SYSDATETIME()
│   │   ├── DATEADD()
│   │   ├── DATEDIFF()
│   │   ├── DATEPART()
│   │   ├── YEAR()
│   │   ├── MONTH()
│   │   └── DAY()
│   │
│   ├── 3.5 NULL Handling
│   │   ├── ISNULL()
│   │   ├── COALESCE()
│   │   ├── NULLIF()
│   │   └── Three-Valued Logic
│   │
│   └── 3.6 Conditional Expressions
│       ├── CASE WHEN
│       ├── IIF()
│       ├── CAST()
│       ├── CONVERT()
│       ├── TRY_CAST()
│       └── TRY_CONVERT()
│
├── 4. AGGREGATION AND GROUPING
│   │
│   ├── 4.1 Aggregate Functions
│   │   ├── COUNT()
│   │   ├── SUM()
│   │   ├── AVG()
│   │   ├── MIN()
│   │   └── MAX()
│   │
│   ├── 4.2 Grouping
│   │   ├── GROUP BY
│   │   ├── HAVING
│   │   ├── WHERE vs HAVING
│   │   ├── Multiple Column Grouping
│   │   └── Conditional Aggregation
│   │
│   └── 4.3 Advanced Grouping
│       ├── ROLLUP
│       ├── CUBE
│       └── GROUPING SETS
│
├── 5. SQL JOINS (VERY IMPORTANT)
│   │
│   ├── 5.1 Join Fundamentals
│   │   ├── What is a JOIN?
│   │   ├── Primary Key
│   │   ├── Foreign Key
│   │   └── Table Relationships
│   │
│   ├── 5.2 Types of Joins
│   │   ├── INNER JOIN
│   │   ├── LEFT JOIN
│   │   ├── RIGHT JOIN
│   │   ├── FULL OUTER JOIN
│   │   ├── CROSS JOIN
│   │   └── SELF JOIN
│   │
│   ├── 5.3 Advanced Joins
│   │   ├── Multiple Table Joins
│   │   ├── Non-Equi Joins
│   │   ├── Joining on Multiple Conditions
│   │   ├── CROSS APPLY
│   │   └── OUTER APPLY
│   │
│   └── 5.4 Join Optimization
│       ├── Join Performance
│       ├── Join Order
│       ├── Nested Loop Join
│       ├── Hash Join
│       └── Merge Join
│
├── 6. SUBQUERIES AND CTE
│   │
│   ├── 6.1 Subqueries
│   │   ├── What is a Subquery?
│   │   ├── Single-Row Subquery
│   │   ├── Multiple-Row Subquery
│   │   ├── Correlated Subquery
│   │   ├── Nested Subquery
│   │   ├── EXISTS
│   │   ├── NOT EXISTS
│   │   ├── IN vs EXISTS
│   │   └── Scalar Subquery
│   │
│   ├── 6.2 Common Table Expressions
│   │   ├── WITH Clause
│   │   ├── Simple CTE
│   │   ├── Multiple CTEs
│   │   ├── Recursive CTE
│   │   └── CTE vs Subquery
│   │
│   └── 6.3 Set Operators
│       ├── UNION
│       ├── UNION ALL
│       ├── INTERSECT
│       └── EXCEPT
│
├── 7. DATABASE CONSTRAINTS AND KEYS
│   │
│   ├── 7.1 Constraints
│   │   ├── NOT NULL
│   │   ├── UNIQUE
│   │   ├── PRIMARY KEY
│   │   ├── FOREIGN KEY
│   │   ├── CHECK
│   │   └── DEFAULT
│   │
│   ├── 7.2 Keys
│   │   ├── Primary Key
│   │   ├── Foreign Key
│   │   ├── Candidate Key
│   │   ├── Alternate Key
│   │   ├── Composite Key
│   │   ├── Natural Key
│   │   └── Surrogate Key
│   │
│   └── 7.3 Table Relationships
│       ├── One-to-One
│       ├── One-to-Many
│       ├── Many-to-Many
│       └── Referential Integrity
│
├── 8. DATABASE DESIGN AND NORMALIZATION
│   │
│   ├── 8.1 Database Design
│   │   ├── Entity Relationship Diagram
│   │   ├── Entities and Attributes
│   │   ├── Relationships
│   │   ├── Cardinality
│   │   └── Schema Design
│   │
│   ├── 8.2 Normalization
│   │   ├── First Normal Form (1NF)
│   │   ├── Second Normal Form (2NF)
│   │   ├── Third Normal Form (3NF)
│   │   ├── Boyce-Codd Normal Form (BCNF)
│   │   └── Denormalization
│   │
│   └── 8.3 Design Best Practices
│       ├── Naming Conventions
│       ├── Data Integrity
│       ├── Choosing Data Types
│       ├── Avoiding Duplicate Data
│       └── Database Schema Versioning
│
├── 9. VIEWS AND STORED PROCEDURES
│   │
│   ├── 9.1 Views
│   │   ├── CREATE VIEW
│   │   ├── ALTER VIEW
│   │   ├── DROP VIEW
│   │   ├── Simple Views
│   │   ├── Complex Views
│   │   ├── Indexed Views
│   │   └── Views vs Tables
│   │
│   ├── 9.2 Stored Procedures
│   │   ├── What is a Stored Procedure?
│   │   ├── CREATE PROCEDURE
│   │   ├── ALTER PROCEDURE
│   │   ├── EXEC
│   │   ├── Input Parameters
│   │   ├── Output Parameters
│   │   ├── Return Values
│   │   ├── Dynamic SQL
│   │   └── sp_executesql
│   │
│   └── 9.3 User-Defined Functions
│       ├── Scalar Functions
│       ├── Inline Table-Valued Functions
│       ├── Multi-Statement Table-Valued Functions
│       ├── Functions vs Stored Procedures
│       └── Function Performance
│
├── 10. TRIGGERS AND CURSORS
│   │
│   ├── 10.1 Triggers
│   │   ├── What is a Trigger?
│   │   ├── AFTER Trigger
│   │   ├── INSTEAD OF Trigger
│   │   ├── INSERT Trigger
│   │   ├── UPDATE Trigger
│   │   ├── DELETE Trigger
│   │   ├── inserted / deleted Tables
│   │   └── Trigger Best Practices
│   │
│   └── 10.2 Cursors
│       ├── What is a Cursor?
│       ├── DECLARE CURSOR
│       ├── OPEN
│       ├── FETCH
│       ├── CLOSE
│       ├── DEALLOCATE
│       └── Cursor vs Set-Based Queries
│
├── 11. WINDOW FUNCTIONS (ADVANCED)
│   │
│   ├── 11.1 Ranking Functions
│   │   ├── ROW_NUMBER()
│   │   ├── RANK()
│   │   ├── DENSE_RANK()
│   │   └── NTILE()
│   │
│   ├── 11.2 Analytical Functions
│   │   ├── LAG()
│   │   ├── LEAD()
│   │   ├── FIRST_VALUE()
│   │   └── LAST_VALUE()
│   │
│   ├── 11.3 Window Aggregation
│   │   ├── OVER()
│   │   ├── PARTITION BY
│   │   ├── ORDER BY
│   │   ├── ROWS BETWEEN
│   │   ├── Running Totals
│   │   └── Moving Averages
│   │
│   └── 11.4 Advanced Query Operations
│       ├── PIVOT
│       ├── UNPIVOT
│       ├── Dynamic PIVOT
│       └── Advanced Reporting Queries
│
├── 12. TRANSACTIONS AND CONCURRENCY
│   │
│   ├── 12.1 Transactions
│   │   ├── BEGIN TRANSACTION
│   │   ├── COMMIT
│   │   ├── ROLLBACK
│   │   ├── SAVE TRANSACTION
│   │   └── Nested Transactions
│   │
│   ├── 12.2 ACID Properties
│   │   ├── Atomicity
│   │   ├── Consistency
│   │   ├── Isolation
│   │   └── Durability
│   │
│   ├── 12.3 Isolation Levels
│   │   ├── READ UNCOMMITTED
│   │   ├── READ COMMITTED
│   │   ├── REPEATABLE READ
│   │   ├── SNAPSHOT
│   │   └── SERIALIZABLE
│   │
│   └── 12.4 Concurrency Problems
│       ├── Dirty Reads
│       ├── Non-Repeatable Reads
│       ├── Phantom Reads
│       ├── Blocking
│       ├── Deadlocks
│       ├── Lock Escalation
│       └── Optimistic vs Pessimistic Concurrency
│
├── 13. INDEXES AND PERFORMANCE OPTIMIZATION
│   │
│   ├── 13.1 Index Fundamentals
│   │   ├── What is an Index?
│   │   ├── Clustered Index
│   │   ├── Nonclustered Index
│   │   ├── Unique Index
│   │   ├── Composite Index
│   │   ├── Filtered Index
│   │   ├── Covering Index
│   │   └── Columnstore Index
│   │
│   ├── 13.2 Query Execution
│   │   ├── SQL Query Processing
│   │   ├── Query Optimizer
│   │   ├── Execution Plans
│   │   ├── Index Seek
│   │   ├── Index Scan
│   │   ├── Table Scan
│   │   ├── Key Lookup
│   │   └── Cardinality Estimation
│   │
│   ├── 13.3 Query Optimization
│   │   ├── Avoid SELECT *
│   │   ├── SARGable Queries
│   │   ├── Optimize WHERE Conditions
│   │   ├── Optimize JOINs
│   │   ├── Optimize Subqueries
│   │   ├── Index Selection
│   │   ├── Statistics
│   │   ├── Parameter Sniffing
│   │   └── Query Rewriting
│   │
│   └── 13.4 Performance Tools
│       ├── SET STATISTICS IO
│       ├── SET STATISTICS TIME
│       ├── Query Store
│       ├── Dynamic Management Views
│       ├── Extended Events
│       └── SQL Server Profiler (Legacy)
│
├── 14. ADVANCED SQL SERVER
│   │
│   ├── 14.1 Temporary Data
│   │   ├── Local Temporary Tables
│   │   ├── Global Temporary Tables
│   │   ├── Table Variables
│   │   ├── CTE vs Temp Table
│   │   └── TempDB
│   │
│   ├── 14.2 Advanced Querying
│   │   ├── MERGE
│   │   ├── OUTPUT Clause
│   │   ├── Dynamic SQL
│   │   ├── Recursive Queries
│   │   ├── JSON