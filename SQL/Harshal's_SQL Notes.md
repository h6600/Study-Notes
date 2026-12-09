Notes are prepared by Harshal Dhake

# SQL Notes

## Table of Contents

* [Basic Level (Beginner) (Q1–Q25)](#basic-level-beginner)

* [Intermediate Level (Q26–Q50)](#intermediate-level)

* [Advanced Level (Q51–Q75)](#advanced-level)

* [Real-Time Scenarios (Q76–Q90)](#real-time-scenarios)

* [Optimization Techniques (Q91–Q100)](#optimization-techniques)

## Basic Level (Beginner)

### 1. What is SQL?

**SQL (Structured Query Language)** is a standard programming language used to interact with relational databases. It is used to store, retrieve, update, and delete data. SQL is also used to create and modify database structures such as tables, views, and indexes.

**Example:**

```
SELECT * FROM Employees;

```

*(This query retrieves all the records from the `Employees` table.)*

### 2. What is a Database?

A **database** is an organized collection of data that is stored and managed electronically. It allows users to efficiently store, retrieve, update, and manage data. Databases are used to handle large amounts of information in various applications such as websites, business systems, and mobile/desktop apps.

**Example:**
A customer database in an e-commerce website may store customer details like name, email, contact number, and purchase history.

### 3. What are the types of SQL commands?

SQL commands are categorized into five types based on their functionality:

1. **DDL (Data Definition Language)** – Defines the structure of the database:

   * `CREATE`, `ALTER`, `DROP`, `TRUNCATE`

2. **DML (Data Manipulation Language)** – Manages data stored in the database:

   * `SELECT`, `INSERT`, `UPDATE`, `DELETE`

3. **DCL (Data Control Language)** – Controls access to the data:

   * `GRANT`, `REVOKE`

4. **TCL (Transaction Control Language)** – Manages transactions in the database:

   * `COMMIT`, `ROLLBACK`, `SAVEPOINT`

5. **DQL (Data Query Language)** – Retrieves data from the database:

   * `SELECT`

### 4. What is Primary Key?

A **Primary Key** is a column or a combination of columns in a table that uniquely identifies each row in that table. It does not allow `NULL` values and must always contain unique values.

**Key Features:**

* Uniquely identifies each record

* Cannot have duplicate values

* Cannot contain `NULL` values

* Only one primary key is allowed per table

**Example:**

```
CREATE TABLE Employees (
  EmployeeID INT PRIMARY KEY,
  Name VARCHAR(50),
  Age INT
);

```

*(Here, `EmployeeID` is the primary key that uniquely identifies each employee.)*

### 5. What is Foreign Key?

A **Foreign Key** is a column or combination of columns in one table that refers to the Primary Key in another table. It is used to create a relationship between two tables and enforce referential integrity.

**Key Features:**

* Establishes a relationship between two tables

* Can contain duplicate values

* Can accept `NULL` values

* Helps maintain data consistency

**Example:**

```
CREATE TABLE Departments (
  DepartmentID INT PRIMARY KEY,
  DepartmentName VARCHAR(50)
);

CREATE TABLE Employees (
  EmployeeID INT PRIMARY KEY,
  Name VARCHAR(50),
  DepartmentID INT,
  FOREIGN KEY (DepartmentID) REFERENCES Departments(DepartmentID)
);

```

*(Here, `DepartmentID` in the `Employees` table is a foreign key referencing `DepartmentID` in the `Departments` table.)*

### 6. What is UNIQUE Key?

A **UNIQUE Key** is a constraint that ensures all values in a column or combination of columns are distinct across all rows in the table. It prevents duplicate values but allows `NULL` values (only one `NULL` value in most databases).

**Key Features:**

* Ensures uniqueness of each record in the column

* Allows one `NULL` value (depending on the database)

* Multiple `UNIQUE` keys can be defined in a table

* Helps maintain data integrity

**Example:**

```
CREATE TABLE Employees (
  EmployeeID INT PRIMARY KEY,
  Email VARCHAR(100) UNIQUE,
  Name VARCHAR(50)
);

```

### 7. What is the Difference Between Primary Key and UNIQUE Key?

| Primary Key | UNIQUE Key | 
| ----- | ----- | 
| Uniquely identifies each row in a table | Ensures all values in the column are unique | 
| Does not allow `NULL` values | Allows one `NULL` value (in most databases) | 
| Only one primary key is allowed per table | Multiple `UNIQUE` keys can be defined in a table | 
| Automatically creates a unique clustered index | Creates a unique non-clustered index | 
| Used to uniquely identify a record | Used to enforce uniqueness without being a primary identifier | 

### 8. What is NOT NULL Constraint?

The **NOT NULL** constraint ensures that a column cannot have `NULL` values. It is used to enforce that every row must have a value in that column.

**Key Features:**

* Prevents insertion of `NULL` values

* Ensures mandatory fields have data

* Can be applied to one or more columns

**Example:**

```
CREATE TABLE Employees (
  EmployeeID INT PRIMARY KEY,
  Name VARCHAR(50) NOT NULL,
  Email VARCHAR(100)
);

```

### 9. What is Default Constraint?

The **Default Constraint** provides a default value for a column when no value is specified during the insertion of a new record.

**Key Features:**

* Automatically assigns a default value if no value is provided

* Helps avoid `NULL` values in specific columns

* Can be applied to any data type

**Example:**

```
CREATE TABLE Employees (
  EmployeeID INT PRIMARY KEY,
  Name VARCHAR(50),
  Salary DECIMAL(10, 2) DEFAULT 5000
);

```

### 10. What is the Difference Between DELETE, TRUNCATE, and DROP?

| Command | Function | Can Rollback | Affects Structure | Speed | 
| ----- | ----- | ----- | ----- | ----- | 
| **DELETE** | Removes specific rows based on a condition using the `WHERE` clause | Yes (with `COMMIT`/`ROLLBACK`) | No | Slow (Row-by-row deletion) | 
| **TRUNCATE** | Removes all rows from the table without a condition | No | No | Faster than `DELETE` | 
| **DROP** | Deletes the entire table including data and structure | No | Yes (Removes table structure) | Fastest | 

**Example:**

```
DELETE FROM Employees WHERE EmployeeID = 101; -- Deletes specific row
TRUNCATE TABLE Employees;                     -- Deletes all rows
DROP TABLE Employees;                         -- Deletes table completely

```

### 11. What is the Difference Between WHERE and HAVING?

| Clause | Purpose | Used With | Filter Type | Execution Order | 
| ----- | ----- | ----- | ----- | ----- | 
| **WHERE** | Filters rows before grouping | `SELECT`, `UPDATE`, `DELETE` | Row-level filter | Applied before `GROUP BY` | 
| **HAVING** | Filters groups after grouping | `SELECT` with `GROUP BY` | Group-level filter | Applied after `GROUP BY` | 

**Example (`WHERE`):**

```
SELECT Name, Salary
FROM Employees
WHERE Salary > 5000;

```

**Example (`HAVING`):**

```
SELECT Department, AVG(Salary) AS AvgSalary
FROM Employees
GROUP BY Department
HAVING AVG(Salary) > 5000;

```

### 12. What are Joins in SQL?

**Joins** in SQL are used to combine data from two or more tables based on a related column between them.

**Types of Joins:**

1. **INNER JOIN** – Returns only matching rows from both tables.

2. **LEFT JOIN** – Returns all rows from the left table and matching rows from the right table.

3. **RIGHT JOIN** – Returns all rows from the right table and matching rows from the left table.

4. **FULL JOIN** – Returns all rows from both tables (matching and non-matching).

5. **SELF JOIN** – Joins a table with itself.

6. **CROSS JOIN** – Returns the Cartesian product of both tables (all possible combinations).

### 13. What is INNER JOIN?

**INNER JOIN** is used to combine rows from two or more tables based on a matching condition between them. It returns only those records where the specified condition is true in both tables.

**Key Features:**

* Returns matching rows from both tables

* Ignores unmatched rows

* Most commonly used type of join

**Syntax:**

```
SELECT table1.column1, table2.column2
FROM table1
INNER JOIN table2 ON table1.common_column = table2.common_column;

```

**Example:**

```
SELECT Employees.Name, Departments.DepartmentName
FROM Employees
INNER JOIN Departments ON Employees.DepartmentID = Departments.DepartmentID;

```

### 14. What is LEFT JOIN?

**LEFT JOIN** is used to return all records from the left table and the matching records from the right table. If no match is found, the result will contain `NULL` values from the right table.

**Key Features:**

* Returns all rows from the left table

* Returns matching rows from the right table

* Displays `NULL` for non-matching rows from the right table

**Syntax:**

```
SELECT table1.column1, table2.column2
FROM table1
LEFT JOIN table2 ON table1.common_column = table2.common_column;

```

**Example:**

```
SELECT Employees.Name, Departments.DepartmentName
FROM Employees
LEFT JOIN Departments ON Employees.DepartmentID = Departments.DepartmentID;

```

### 15. What is RIGHT JOIN?

**RIGHT JOIN** is used to return all records from the right table and the matching records from the left table. If no match is found, the result will contain `NULL` values from the left table.

**Key Features:**

* Returns all rows from the right table

* Returns matching rows from the left table

* Displays `NULL` for non-matching rows from the left table

**Syntax:**

```
SELECT table1.column1, table2.column2
FROM table1
RIGHT JOIN table2 ON table1.common_column = table2.common_column;

```

**Example:**

```
SELECT Employees.Name, Departments.DepartmentName
FROM Employees
RIGHT JOIN Departments ON Employees.DepartmentID = Departments.DepartmentID;

```

### 16. What is FULL JOIN?

**FULL JOIN** combines the results of both `LEFT JOIN` and `RIGHT JOIN`. It returns all records from both tables, with matching rows from both sides where available. If there is no match, the result will contain `NULL` values on the side where no match was found.

**Key Features:**

* Returns all rows from both tables

* Displays `NULL` where there is no match

* Useful to find unmatched records in both tables

**Syntax:**

```
SELECT table1.column1, table2.column2
FROM table1
FULL JOIN table2 ON table1.common_column = table2.common_column;

```

**Example:**

```
SELECT Employees.Name, Departments.DepartmentName
FROM Employees
FULL JOIN Departments ON Employees.DepartmentID = Departments.DepartmentID;

```

### 17. What is Self Join?

**Self Join** is a type of join where a table is joined with itself to compare rows within the same table. It is used when a table contains a hierarchical relationship or when comparing values in the same table.

**Key Features:**

* Joins a table with itself

* Requires table aliases to differentiate table instances

* Used to compare rows within the same table

**Syntax:**

```
SELECT A.column1, B.column2
FROM table_name A
JOIN table_name B ON A.common_column = B.common_column;

```

**Example:**

```
SELECT E1.EmployeeName AS Employee, E2.EmployeeName AS Manager
FROM Employees E1
JOIN Employees E2 ON E1.ManagerID = E2.EmployeeID;

```

### 18. What is Cross Join?

**Cross Join** returns the Cartesian product of two tables, meaning it combines every row from the first table with every row from the second table. It does not require any condition.

**Key Features:**

* Combines all rows from both tables

* Number of rows in result = $(\text{Rows in Table 1}) \times (\text{Rows in Table 2})$

* Can produce large result sets if tables have many rows

**Syntax:**

```
SELECT table1.column1, table2.column2
FROM table1
CROSS JOIN table2;

```

**Example:**

```
SELECT Employees.Name, Departments.DepartmentName
FROM Employees
CROSS JOIN Departments;

```

### 19. What is Union and Union All?

`UNION` and `UNION ALL` are used to combine the result sets of two or more `SELECT` statements.

| UNION | UNION ALL | 
| ----- | ----- | 
| Removes duplicate rows | Includes duplicate rows | 
| Slower due to duplicate removal | Faster as no duplicate removal | 
| Automatically sorts the result set | Does not sort the result set | 
| Syntax: `UNION` | Syntax: `UNION ALL` | 

**Example (`UNION`):**

```
SELECT Name FROM Employees
UNION
SELECT Name FROM Managers;

```

**Example (`UNION ALL`):**

```
SELECT Name FROM Employees
UNION ALL
SELECT Name FROM Managers;

```

### 20. What is the difference between UNION and UNION ALL?

| Criteria | UNION | UNION ALL | 
| ----- | ----- | ----- | 
| **Duplicates** | Removes duplicate rows | Includes all duplicate rows | 
| **Performance** | Slower (due to duplicate removal) | Faster (no duplicate removal) | 
| **Sorting** | Automatically sorts the result set | Does not sort the result set | 
| **Usage** | Used when duplicate data is not required | Used when duplicate data needs to be preserved | 
| **Syntax** | `SELECT col FROM t1 UNION SELECT col FROM t2;` | `SELECT col FROM t1 UNION ALL SELECT col FROM t2;` | 

### 21. What is Normalization?

**Normalization** is the process of organizing data in a database to reduce redundancy and improve data integrity. It involves dividing large tables into smaller related tables and defining relationships between them.

**Key Features:**

* Reduces data redundancy

* Improves data consistency

* Simplifies data maintenance

* Increases data integrity

**Types of Normalization:**

1. **1NF (First Normal Form)** – Eliminates duplicate columns and ensures each column contains atomic values.

2. **2NF (Second Normal Form)** – Ensures no partial dependency by making all non-key attributes fully dependent on the primary key.

3. **3NF (Third Normal Form)** – Removes transitive dependencies where non-key columns depend on other non-key columns.

4. **BCNF (Boyce-Codd Normal Form)** – Ensures that every determinant is a candidate key.

**Example:**

*Unnormalized Table:*

| EmployeeID | EmployeeName | Department | DepartmentLocation | 
| ----- | ----- | ----- | ----- | 
| 101 | Vinay | IT | Bangalore | 
| 102 | Awadhesh | IT | Bangalore | 

*Normalized Tables (1NF & 2NF):*

**Employee Table:**

| EmployeeID | EmployeeName | DepartmentID | 
| ----- | ----- | ----- | 
| 101 | Vinay | 1 | 
| 102 | Awadhesh | 1 | 

**Department Table:**

| DepartmentID | DepartmentName | Location | 
| ----- | ----- | ----- | 
| 1 | IT | Bangalore | 

### 22. What is Denormalization?

**Denormalization** is the process of combining tables or adding redundant data into a database to improve read performance at the cost of data redundancy. It is the opposite of Normalization, used when fast data retrieval is more important than maintaining strict storage efficiency.

**Key Features:**

* Improves data retrieval speed

* Increases data redundancy

* Reduces the number of joins required

* Used in data warehouses and reporting systems

**Example:**

*Denormalized Table (combining Employee & Department):*

| EmployeeID | EmployeeName | DepartmentName | 
| ----- | ----- | ----- | 
| 101 | Vinay | IT | 
| 102 | Awadhesh | HR | 

### 23. What is the Difference Between CHAR and VARCHAR?

| Criteria | CHAR | VARCHAR | 
| ----- | ----- | ----- | 
| **Full Form** | Character | Variable Character | 
| **Storage** | Fixed-length | Variable-length | 
| **Memory Usage** | Always uses the specified length, even if fewer characters are stored | Uses only the space required for actual data plus 1–2 bytes for length | 
| **Performance** | Faster for fixed-size data | Slower for varying data sizes | 
| **Padding** | Pads extra spaces to match the fixed length | Does not pad spaces | 
| **Use Case** | When data length is consistent (e.g., PIN codes, gender) | When data length varies (e.g., names, addresses) | 

**Example:**

```
CREATE TABLE Employees (
  EmpID INT,
  Name CHAR(10),
  Address VARCHAR(50)
);

```

### 24. What is the difference between SQL and MySQL?

| Criteria | SQL | MySQL | 
| ----- | ----- | ----- | 
| **Definition** | Structured Query Language used to manage and manipulate databases | Relational Database Management System (RDBMS) that uses SQL | 
| **Type** | Language | Software | 
| **Usage** | Used to write queries to interact with databases | Used to store, manage, and retrieve data | 
| **Developer** | Standard language developed by ANSI | Developed by Oracle Corporation | 
| **Platform** | Universal (used by MySQL, Oracle, SQL Server, etc.) | Specific to MySQL | 
| **Purpose** | Query language to communicate with databases | Database system to store and manage data | 

### 25. What is Auto Increment in SQL?

**Auto Increment** is a property in SQL that automatically generates a unique sequential number whenever a new row is inserted into a table. It is typically used to create unique identifiers like primary keys.

**Key Features:**

* Automatically generates unique numbers

* Commonly used with Primary Key columns

* Starts from a defined value (default is `1`) and increments by `1` for each new row

**Syntax (MySQL):**

```
CREATE TABLE Employees (
  EmployeeID INT AUTO_INCREMENT PRIMARY KEY,
  Name VARCHAR(50),
  Salary DECIMAL(10, 2)
);

INSERT INTO Employees (Name, Salary) VALUES ('Vinay', 50000);
INSERT INTO Employees (Name, Salary) VALUES ('Awadhesh', 40000);

```

## Intermediate Level

### 26. What is Subquery?

A **Subquery** is a query nested inside another query in SQL. It is used to fetch data that will be used by the main query as a condition to filter or manipulate the result.

**Key Points:**

* Also called Inner Query or Nested Query.

* Always executes before the main query (except correlated subqueries).

* Can be used with `SELECT`, `INSERT`, `UPDATE`, or `DELETE` statements.

**Types of Subqueries:**

1. **Single Row Subquery:** Returns only one value.

   ```
   SELECT name, salary
   FROM employees
   WHERE salary = (SELECT MAX(salary) FROM employees);
   
   ```

2. **Multiple Row Subquery:** Returns multiple rows of data.

   ```
   SELECT name
   FROM employees
   WHERE department_id IN (SELECT department_id FROM departments WHERE location = 'Bangalore');
   
   ```

3. **Correlated Subquery:** Uses each row of the outer query to execute the subquery.

   ```
   SELECT e.name, e.salary
   FROM employees e
   WHERE e.salary > (SELECT AVG(salary) FROM employees WHERE department_id = e.department_id);
   
   ```

### 27. What is Nested Query?

A **Nested Query** is a query written inside another query to retrieve data based on the result of the inner query. It helps break down complex queries into smaller, manageable parts.

**Example:**

```
SELECT name
FROM employees
WHERE department_id = (
  SELECT department_id
  FROM departments
  WHERE department_name = 'Sales'
);

```

### 28. What is Correlated Subquery?

A **Correlated Subquery** is a subquery that depends on the values from the outer query to execute. It is executed repeatedly for each row of the outer query, making it slower compared to regular subqueries.

**Key Points:**

* The inner query uses columns from the outer query.

* Executes row by row for each result of the outer query.

* Cannot be executed independently without the outer query.

**Example:**

```
SELECT e.name, e.salary
FROM employees e
WHERE e.salary > (
  SELECT AVG(salary)
  FROM employees
  WHERE department_id = e.department_id
);

```

### 29. What is GROUP BY in SQL?

The **`GROUP BY`** clause in SQL is used to group rows that have the same values into summary rows. It is typically used with aggregate functions (`COUNT()`, `SUM()`, `AVG()`, `MAX()`, `MIN()`) to perform calculations on each group of data.

**Syntax:**

```
SELECT category, SUM(sales_amount) AS Total_Sales
FROM sales
GROUP BY category;

```

### 30. What is the Difference Between GROUP BY and ORDER BY in SQL?

| GROUP BY | ORDER BY | 
| ----- | ----- | 
| Groups rows based on the same values in one or more columns | Sorts the result set in ascending (`ASC`) or descending (`DESC`) order | 
| Always works with aggregate functions like `COUNT()`, `SUM()`, `AVG()` | Does not require aggregate functions | 
| Comes **before** `ORDER BY` in query syntax | Always comes **after** `GROUP BY` | 
| Groups the result into summary rows | Sorts the entire result set | 

### 31. What is the Use of LIMIT in SQL?

`LIMIT` is used to restrict the number of rows returned by a query, commonly used for Top-$N$ records or pagination.

**Example:**

```
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 3;

```

### 32. How to Find the Second Highest Salary in SQL?

**Using Subquery:**

```
SELECT MAX(salary)
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

```

*(The inner query gets the highest salary, and the outer query finds the maximum salary below that top salary.)*

### 33. How to find Duplicate Records in a table?

```
SELECT column_name, COUNT(*)
FROM table_name
GROUP BY column_name
HAVING COUNT(*) > 1;

```

### 34. What is CTE (Common Table Expression)?

**CTE (Common Table Expression)** is a temporary named result set defined within the execution scope of a single SQL statement using the `WITH` keyword.

**Example:**

```
WITH IT_Employees AS (
  SELECT name, department, salary
  FROM employees
  WHERE department = 'IT'
)
SELECT name, salary
FROM IT_Employees
WHERE salary > 50000;

```

### 35. What is Temporary Table in SQL?

A **Temporary Table** in SQL is used to store temporary intermediate data during a database session. It is automatically deleted when the session ends.

**Syntax (MySQL):**

```
CREATE TEMPORARY TABLE temp_emp AS
SELECT name, salary
FROM employees
WHERE salary > 50000;

SELECT * FROM temp_emp;

```

**Syntax (SQL Server):**

```
CREATE TABLE #temp_table (
  id INT,
  name VARCHAR(50)
);

```

### 36. What is Window Function in SQL?

A **Window Function** performs calculations across a set of table rows related to the current row using the `OVER()` clause without collapsing the rows into a single summary output.

**Syntax:**

```
SELECT column_name,
       window_function() OVER (PARTITION BY column_name ORDER BY column_name)
FROM table_name;

```

**Common Window Functions:**

| Function | Purpose | Duplicates | Skips Numbers | Example Usage | 
| ----- | ----- | ----- | ----- | ----- | 
| `ROW_NUMBER()` | Unique sequential number | No | No | Employee ranking | 
| `RANK()` | Rank with gaps for ties | Yes | Yes | Competition rank | 
| `DENSE_RANK()` | Rank without gaps for ties | Yes | No | Class rank | 
| `NTILE(n)` | Divides rows into $n$ equal buckets | No | No | Quartiles | 
| `SUM()` | Running/cumulative total | No | No | Salary analysis | 
| `AVG()` | Running/moving average | No | No | Salary average | 
| `MAX()` / `MIN()` | Partition max/min | No | No | Group extremes | 
| `LEAD()` | Next row's value | No | No | Price trends | 
| `LAG()` | Previous row's value | No | No | Sales trends | 

### 37. What is the Difference Between ROW_NUMBER(), RANK(), and DENSE_RANK()?

| Function | Purpose | Duplicates | Skips Numbers | Example Output | 
| ----- | ----- | ----- | ----- | ----- | 
| **`ROW_NUMBER()`** | Assigns unique sequential numbers to each row | No | No | `1, 2, 3, 4` | 
| **`RANK()`** | Assigns the same rank to duplicate values and skips next rank(s) | Yes | Yes | `1, 2, 2, 4` | 
| **`DENSE_RANK()`** | Assigns the same rank to duplicate values without skipping numbers | Yes | No | `1, 2, 2, 3` | 

### 38. What is CASE Statement in SQL?

The **`CASE`** statement applies conditional `IF-THEN-ELSE` logic inside SQL queries.

**Example:**

```
SELECT name, salary,
  CASE
    WHEN salary > 6000 THEN 'High Salary'
    WHEN salary BETWEEN 4000 AND 6000 THEN 'Medium Salary'
    ELSE 'Low Salary'
  END AS Salary_Category
FROM employees;

```

### 39. What is COALESCE in SQL?

`COALESCE()` returns the first non-null value from a list of expressions.

**Example:**

```
SELECT name, COALESCE(email, phone, 'No Contact') AS Contact_Info
FROM students;

```

### 40. What is NVL Function in SQL?

`NVL()` (commonly used in Oracle) replaces a `NULL` value with a specified replacement value.

**Example:**

```
SELECT name, NVL(email, 'No Email') AS Email
FROM students;

```

### 41. What is Indexing in SQL?

**Indexing** improves the speed of data retrieval (`SELECT` queries) from a table by creating a lookup structure, at the cost of slightly slower write operations (`INSERT`, `UPDATE`, `DELETE`).

**Example:**

```
CREATE INDEX idx_name ON students(name);

```

### 42. What is Clustered Index in SQL?

A **Clustered Index** sorts and stores the actual data rows physically in the table based on the indexed column. Only one clustered index is allowed per table (automatically created on the Primary Key by default).

**Example:**

```
CREATE CLUSTERED INDEX idx_id ON students(id);

```

### 43. What is Non-Clustered Index in SQL?

A **Non-Clustered Index** creates a separate structure from the table data, storing indexed column values along with pointers to the actual table rows. Multiple non-clustered indexes can exist on a table.

**Example:**

```
CREATE INDEX idx_name ON students(name);

```

### 44. Difference between Clustered and Non-Clustered Index

| Clustered Index | Non-Clustered Index | 
| ----- | ----- | 
| Stores data physically sorted | Stores pointers to data | 
| Only one per table | Multiple indexes allowed | 
| Faster for data retrieval | Slower than Clustered Index | 
| Automatically created on Primary Key | Manually created on any column | 
| Affects physical order of table | Does not affect physical order | 

### 45. What is View in SQL?

A **View** is a virtual table based on the result of a SQL query. It does not store data physically, simplifies complex queries, and enhances security by restricting access to specific columns.

**Example:**

```
CREATE VIEW high_salary AS
SELECT name, salary
FROM employees
WHERE salary > 50000;

```

### 46. Difference between View and Table

| View | Table | 
| ----- | ----- | 
| Virtual table | Physical table | 
| Does not store data physically | Stores data physically | 
| Based on SQL queries | Contains raw data | 
| Provides data security by restricting columns | No data restriction unless applied | 
| Automatically reflects changes in base tables | Needs manual updates | 

### 47. What is Stored Procedure?

A **Stored Procedure** is a group of predefined SQL statements stored in the database that can be executed repeatedly. It improves reusability, performance, and security, and supports input and output parameters.

**Example:**

```
CREATE PROCEDURE GetEmployees
AS
BEGIN
  SELECT * FROM employees;
END;

```

### 48. What is the difference between Function and Stored Procedure?

| Function | Stored Procedure | 
| ----- | ----- | 
| Always returns a single value or table | May or may not return a value | 
| Can be used inside `SELECT` statements | Cannot be used inside `SELECT` statements | 
| Allows only input parameters | Allows input and output parameters | 
| Cannot modify database state | Can modify database state (`INSERT`, `UPDATE`, `DELETE`) | 

### 49. What is Trigger in SQL?

A **Trigger** is a procedural block of SQL code that automatically executes in response to a specified event (`INSERT`, `UPDATE`, or `DELETE`) on a table. It cannot be called manually.

**Example:**

```
CREATE TRIGGER after_insert
AFTER INSERT ON employees
FOR EACH ROW
BEGIN
  INSERT INTO logs (message) VALUES ('New employee added');
END;

```

### 50. What is Cursor in SQL?

A **Cursor** is a database object used to retrieve, manipulate, and navigate row-by-row through a query result set. It is slower than set-based operations and not recommended for large datasets.

**Example:**

```
DECLARE emp_cursor CURSOR FOR
SELECT name FROM employees;

OPEN emp_cursor;
FETCH NEXT FROM emp_cursor INTO @emp_name;

WHILE @@FETCH_STATUS = 0
BEGIN
  PRINT @emp_name;
  FETCH NEXT FROM emp_cursor INTO @emp_name;
END;

CLOSE emp_cursor;
DEALLOCATE emp_cursor;

```

## Advanced Level

### 51. What is the ACID Property in SQL?

The **ACID** properties define the four key principles that ensure database transactions are processed reliably without compromising data integrity:

| Property | Description | 
| ----- | ----- | 
| **A – Atomicity** | All-or-nothing execution. If one part of the transaction fails, the entire transaction is rolled back. | 
| **C – Consistency** | The database transitions from one valid state to another, maintaining all rules and constraints. | 
| **I – Isolation** | Concurrent transactions execute independently without interfering with one another. | 
| **D – Durability** | Once a transaction is committed, its changes remain permanent even in the event of a system crash or power failure. | 

**Example:**

```
BEGIN TRANSACTION;
UPDATE Accounts SET Balance = Balance - 1000 WHERE AccountNo = 101;
UPDATE Accounts SET Balance = Balance + 1000 WHERE AccountNo = 102;
COMMIT;

```

### 52. What is a Transaction in SQL?

A **Transaction** is a logical unit of work consisting of one or more SQL operations executed together following ACID principles.

**Transaction Commands:**

* `BEGIN TRANSACTION` – Starts a new transaction.

* `COMMIT` – Saves changes permanently.

* `ROLLBACK` – Undoes changes if an error occurs.

* `SAVEPOINT` – Sets an intermediate point for partial rollback.

**Example:**

```
BEGIN TRANSACTION;
UPDATE Employees SET Salary = Salary + 5000 WHERE ID = 101;
DELETE FROM Employees WHERE ID = 102;
COMMIT;   -- Or ROLLBACK; if an error occurs

```

### 53. What is the difference between COMMIT and ROLLBACK?

| COMMIT | ROLLBACK | 
| ----- | ----- | 
| Saves transaction changes permanently in the database | Undoes all uncommitted changes made in the transaction | 
| Once executed, changes cannot be undone | Restores the database to its previous consistent state | 
| Syntax: `COMMIT;` | Syntax: `ROLLBACK;` | 
| Used when all operations succeed | Used when an error occurs during the transaction | 

### 54. What is Savepoint in SQL?

A **Savepoint** marks a specific point within a transaction so you can roll back only part of the transaction without undoing earlier work.

**Example:**

```
BEGIN TRANSACTION;
UPDATE Employees SET Salary = 5000 WHERE ID = 101;
SAVEPOINT SP1;
UPDATE Employees SET Salary = 7000 WHERE ID = 102;
ROLLBACK TO SP1; -- Rolls back only the second update
COMMIT;          -- Commits the first update

```

### 55. What is the difference between IN and EXISTS?

| IN | EXISTS | 
| ----- | ----- | 
| Compares values from the outer query against a list of values | Checks whether a subquery returns at least one row | 
| Works with static value lists or subqueries | Only works with subqueries | 
| Slower with large subquery datasets | Faster for large datasets (short-circuits on first match) | 

### 56. What is the difference between DELETE and TRUNCATE?

| DELETE | TRUNCATE | 
| ----- | ----- | 
| Removes specific rows based on a `WHERE` condition | Removes all rows from the table without any condition | 
| Can be rolled back if inside a transaction | Cannot be rolled back once executed | 
| Slower because it logs each row deletion | Faster because it deallocates data pages without row-by-row logging | 
| Preserves identity column counter values | Resets identity column values to the initial seed | 

### 57. What is Index Fragmentation?

**Index Fragmentation** occurs when the logical order of index pages does not match the physical order of data pages on disk, degrading query performance:

1. **Internal Fragmentation:** Unused free space inside index pages caused by deletions/updates.

2. **External Fragmentation:** Index pages stored out of sequential order on disk.

**Check & Fix in MySQL:**

```
SHOW INDEX FROM Employees;
OPTIMIZE TABLE Employees;

```

### 58. What is the difference between RANK() and DENSE_RANK()?

| RANK() | DENSE_RANK() | 
| ----- | ----- | 
| Assigns identical ranks to ties and skips subsequent rank numbers | Assigns identical ranks to ties without skipping numbers | 
| Creates gaps in the ranking sequence (e.g., `1, 2, 2, 4`) | No gaps in the ranking sequence (e.g., `1, 2, 2, 3`) | 

### 59. How to fetch common records from two tables?

```
SELECT table1.column, table2.column
FROM table1
INNER JOIN table2 ON table1.common_column = table2.common_column;

```

### 60. What is the difference between UNION and JOIN?

| UNION | JOIN | 
| ----- | ----- | 
| Combines result sets **vertically** (stacks rows) | Combines result sets **horizontally** (appends columns) | 
| Removes duplicates by default (`UNION`) or keeps them (`UNION ALL`) | Does not remove duplicates | 
| Queries must have the same number of columns and compatible data types | Tables can have different numbers of columns | 
| Used to combine similar datasets | Used to link related tables via a common column | 

### 61. What is Pivot Table in SQL?

A **Pivot Table** transforms row-level values into distinct columns to generate summarized cross-tab reports.

**Example:**

```
SELECT Product,
  SUM(CASE WHEN Month = 'Jan' THEN Sales ELSE 0 END) AS Jan_Sales,
  SUM(CASE WHEN Month = 'Feb' THEN Sales ELSE 0 END) AS Feb_Sales
FROM Sales
GROUP BY Product;

```

### 62. What is Case Sensitivity in SQL?

Case sensitivity determines whether uppercase and lowercase characters are treated as distinct:

* **SQL Keywords & Column Names:** Generally case-insensitive across major RDBMSs.

* **String Comparisons:** Case-insensitive by default in MySQL (`'Vinay' = 'vinay'` is true). Use the `BINARY` keyword in MySQL for case-sensitive matching:

  ```
  SELECT * FROM Employees WHERE BINARY Name = 'vinay';
  
  ```

### 63. How to find the Nth Highest Salary?

**Method 1: Using `LIMIT` with `OFFSET` (MySQL)**

```
SELECT DISTINCT Salary
FROM Employees
ORDER BY Salary DESC
LIMIT 1 OFFSET N-1; -- For 3rd highest, use OFFSET 2

```

**Method 2: Using Subquery**

```
SELECT Name, Salary
FROM Employees
WHERE Salary = (
  SELECT DISTINCT Salary
  FROM Employees
  ORDER BY Salary DESC
  LIMIT 1 OFFSET 2
);

```

### 64. How to get First 3 Maximum Salaries?

```
SELECT DISTINCT Salary
FROM Employees
ORDER BY Salary DESC
LIMIT 3;

```

### 65. What is the difference between Drop, Delete, and Truncate?

| Command | Purpose | Can Rollback | Speed | Structure Affected | Condition-Based | 
| ----- | ----- | ----- | ----- | ----- | ----- | 
| **DROP** | Deletes the entire table with its structure | No | Fastest | Yes | No | 
| **DELETE** | Removes specific rows based on condition | Yes (in transaction) | Slow | No | Yes (`WHERE`) | 
| **TRUNCATE** | Removes all rows from the table | No | Fast | No | No | 

### 66. How to calculate Age from Date of Birth in SQL?

**Method 1: Using `DATEDIFF()` (MySQL)**

```
SELECT Name, FLOOR(DATEDIFF(CURDATE(), DOB) / 365) AS Age
FROM Employees;

```

**Method 2: Using `YEAR()` (MySQL)**

```
SELECT Name, YEAR(CURDATE()) - YEAR(DOB) AS Age
FROM Employees;

```

### 67. What is Recursive Query in SQL?

A **Recursive Query** is a CTE that references itself to process hierarchical data (such as org charts or employee-manager trees) until a termination condition is reached.

**Example:**

```
WITH RECURSIVE EmployeeCTE AS (
  -- Anchor Query
  SELECT EmpID, Name, ManagerID
  FROM Employees
  WHERE ManagerID IS NULL

  UNION ALL

  -- Recursive Query
  SELECT E.EmpID, E.Name, E.ManagerID
  FROM Employees E
  JOIN EmployeeCTE C ON E.ManagerID = C.EmpID
)
SELECT * FROM EmployeeCTE;

```

### 68. What is the difference between Temporary Table and CTE?

| Temporary Table | CTE (Common Table Expression) | 
| ----- | ----- | 
| Stores data physically in temporary storage (`tempdb`) | Virtual/logical result set without physical storage | 
| Exists for the duration of the session until dropped | Exists only for the execution of a single query | 
| Can be referenced multiple times across queries in a session | Can only be referenced within the single defining statement | 
| Supports indexes, constraints, and DDL operations | Does not support indexing or DDL operations | 

### 69. How to find Odd and Even records in SQL?

**Method 1: Using `MOD()` (MySQL)**

```
SELECT * FROM Employees WHERE MOD(EmpID, 2) = 0; -- Even Records
SELECT * FROM Employees WHERE MOD(EmpID, 2) = 1; -- Odd Records

```

**Method 2: Using `ROW_NUMBER()` (SQL Server, PostgreSQL)**

```
WITH RowCTE AS (
  SELECT Name, ROW_NUMBER() OVER (ORDER BY EmpID) AS RowNum
  FROM Employees
)
SELECT Name FROM RowCTE WHERE RowNum % 2 = 0; -- Even (use = 1 for Odd)

```

### 70. What is JSON in SQL?

**JSON (JavaScript Object Notation)** data types allow relational databases (MySQL, PostgreSQL, SQL Server) to store, index, and query semi-structured key-value data natively.

**MySQL Example:**

```
CREATE TABLE Employees (
  EmpID INT,
  Name VARCHAR(50),
  Details JSON
);

INSERT INTO Employees VALUES (101, 'Vinay', '{"City": "Bangalore", "Age": 25}');

SELECT Name, Details->>'$.City' AS City FROM Employees;

```

### 71. What is XML in SQL?

**XML (Extensible Markup Language)** in SQL is used to store, query, and exchange hierarchical tag-based structured data within relational databases.

**Example:**

```
CREATE TABLE Employees (
  EmpID INT,
  Name VARCHAR(50),
  Details TEXT
);

INSERT INTO Employees VALUES (101, 'Vinay', '<Employee><City>Bangalore</City><Age>25</Age></Employee>');

SELECT Name, Details FROM Employees WHERE EmpID = 101;

```

### 72. How to handle NULL values in SQL?

1. **`IS NULL`:** `SELECT * FROM Employees WHERE Salary IS NULL;`

2. **`IS NOT NULL`:** `SELECT * FROM Employees WHERE Salary IS NOT NULL;`

3. **`COALESCE()`:** `SELECT Name, COALESCE(Salary, 0) AS Salary FROM Employees;`

4. **`IFNULL()` (MySQL):** `SELECT Name, IFNULL(Salary, 0) AS Salary FROM Employees;`

5. **`NULLIF()`:** `SELECT NULLIF(Salary, 5000) AS Result FROM Employees;` *(Returns `NULL` if both arguments are equal.)*

### 73. What is Dynamic SQL?

**Dynamic SQL** constructs and executes SQL query strings dynamically at runtime. Always use parameterized queries with dynamic SQL to prevent SQL injection vulnerabilities.

**Example (MySQL):**

```
SET @query = 'SELECT * FROM Employees WHERE Department = "IT"';
PREPARE stmt FROM @query;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

```

### 74. How to calculate Percentage in SQL?

```
SELECT Department,
       (Employees * 100.0) / (SELECT SUM(Employees) FROM Employee) AS Percentage
FROM Employee;

```

### 75. How to find the Employees who earn more than their Manager?

```
SELECT E1.Name AS Employee,
       E1.Salary AS EmployeeSalary,
       E2.Name AS Manager,
       E2.Salary AS ManagerSalary
FROM Employees E1
JOIN Employees E2 ON E1.ManagerID = E2.EmpID
WHERE E1.Salary > E2.Salary;

```

## Real-Time Scenarios

### 76. How to find Duplicate Emails in the Employee Table?

```
SELECT Email, COUNT(Email) AS DuplicateCount
FROM Employees
GROUP BY Email
HAVING COUNT(Email) > 1;

```

### 77. How to get the Highest Salary in each Department?

```
SELECT Department, MAX(Salary) AS HighestSalary
FROM Employees
GROUP BY Department;

```

### 78. How to find Employees joined in the last 3 months?

**Method 1: Using `DATEDIFF()` (MySQL)**

```
SELECT Name, JoiningDate
FROM Employees
WHERE DATEDIFF(CURDATE(), JoiningDate) <= 90;

```

**Method 2: Using `DATE_ADD()` (MySQL)**

```
SELECT Name, JoiningDate
FROM Employees
WHERE JoiningDate >= DATE_ADD(CURDATE(), INTERVAL -3 MONTH);

```

### 79. How to Display the First 5 Records in SQL?

**MySQL / PostgreSQL:**

```
SELECT * FROM Employees LIMIT 5;

```

**SQL Server:**

```
SELECT TOP 5 * FROM Employees;

```

### 80. How to find the Number of Employees in each Department?

```
SELECT Department, COUNT(EmpID) AS EmployeeCount
FROM Employees
GROUP BY Department;

```

### 81. How to find the Last 3 Records in SQL?

**Method 1: Using `ORDER BY` with `LIMIT` (MySQL)**

```
SELECT * FROM Employees
ORDER BY EmpID DESC
LIMIT 3;

```

**Method 2: Using `ROW_NUMBER()` (SQL Server, PostgreSQL)**

```
WITH CTE AS (
  SELECT *, ROW_NUMBER() OVER (ORDER BY EmpID DESC) AS RowNum
  FROM Employees
)
SELECT * FROM CTE WHERE RowNum <= 3;

```

### 82. How to find Employees without Managers?

**Method 1: Using `IS NULL`**

```
SELECT Name, EmpID
FROM Employees
WHERE ManagerID IS NULL;

```

**Method 2: Using `LEFT JOIN`**

```
SELECT E1.Name AS Employee
FROM Employees E1
LEFT JOIN Employees E2 ON E1.ManagerID = E2.EmpID
WHERE E1.ManagerID IS NULL OR E2.EmpID IS NULL;

```

### 83. How to find the First Name starting with 'A'?

```
SELECT Name
FROM Employees
WHERE Name LIKE 'A%';

```

### 84. How to fetch Alternate Rows from a table?

**Method 1: Using `MOD()` (MySQL)**

```
SELECT * FROM Employees WHERE MOD(EmpID, 2) = 0; -- Even Rows
SELECT * FROM Employees WHERE MOD(EmpID, 2) = 1; -- Odd Rows

```

**Method 2: Using `ROW_NUMBER()` (SQL Server, PostgreSQL)**

```
WITH RowCTE AS (
  SELECT *, ROW_NUMBER() OVER (ORDER BY EmpID) AS RowNum
  FROM Employees
)
SELECT * FROM RowCTE WHERE RowNum % 2 = 1; -- Odd Rows (use = 0 for Even)

```

### 85. How to swap two columns in SQL?

**Standard SQL (Simultaneous Assignment):**

```
UPDATE TableName
SET Column1 = Column2,
    Column2 = Column1;

```

**MySQL (Using Session Variable, since MySQL evaluates `SET` left-to-right):**

```
UPDATE Employees
SET FirstName = (@temp := FirstName),
    FirstName = LastName,
    LastName = @temp;

```

### 86. How to display the Duplicate Records with their Count?

```
SELECT ColumnName, COUNT(ColumnName) AS Count
FROM TableName
GROUP BY ColumnName
HAVING COUNT(ColumnName) > 1;

```

### 87. How to find the Highest Salary without using MAX()?

**Method 1: Using `ORDER BY` with `LIMIT`**

```
SELECT Salary
FROM Employees
ORDER BY Salary DESC
LIMIT 1;

```

**Method 2: Using `ALL` Subquery**

```
SELECT Salary
FROM Employees E1
WHERE Salary >= ALL (SELECT Salary FROM Employees E2);

```

### 88. How to fetch common records from two tables without JOIN?

**Method 1: Using `IN`**

```
SELECT Name
FROM Employees
WHERE Name IN (SELECT Name FROM Managers);

```

**Method 2: Using `INTERSECT` (SQL Server, PostgreSQL, Oracle)**

```
SELECT Name FROM Employees
INTERSECT
SELECT Name FROM Managers;

```

### 89. How to delete Duplicate Records from a table?

**Method 1: Using `ROW_NUMBER()` (SQL Server, PostgreSQL)**

```
WITH CTE AS (
  SELECT EmpID, Name,
         ROW_NUMBER() OVER (PARTITION BY Name ORDER BY EmpID) AS RowNum
  FROM Employees
)
DELETE FROM Employees
WHERE EmpID IN (SELECT EmpID FROM CTE WHERE RowNum > 1);

```

**Method 2: Self-Join `DELETE` (MySQL)**

```
DELETE E1 FROM Employees E1
JOIN Employees E2
  ON E1.Name = E2.Name AND E1.EmpID > E2.EmpID;

```

**Method 3: Using Temporary Table**

```
CREATE TEMPORARY TABLE Temp AS
SELECT DISTINCT * FROM Employees;

TRUNCATE TABLE Employees;
INSERT INTO Employees SELECT * FROM Temp;
DROP TEMPORARY TABLE Temp;

```

### 90. How to find the Department with the highest Employee Count?

```
SELECT Department, COUNT(EmpID) AS EmployeeCount
FROM Employees
GROUP BY Department
ORDER BY EmployeeCount DESC
LIMIT 1;

```

## Optimization Techniques

### 91. How to Optimize SQL Queries?

 1. **Use Indexes:** Create indexes on columns frequently used in `WHERE`, `JOIN`, and `ORDER BY` clauses.

 2. **Avoid `SELECT *`:** Fetch only the required columns (`SELECT Name, Salary FROM Employees;`).

 3. **Use Joins Efficiently:** Prefer `INNER JOIN` over `OUTER JOIN` when possible.

 4. **Use `EXISTS` Instead of `IN`:** `EXISTS` performs better on large subquery datasets.

 5. **Use `LIMIT` or `TOP`:** Restrict returned rows when only a subset is needed.

 6. **Avoid Functions on Indexed Columns in `WHERE`:**

    * Avoid: `WHERE UPPER(Name) = 'VINAY'`

    * Prefer: `WHERE Name = 'Vinay'`

 7. **Optimize Subqueries:** Rewrite correlated subqueries as `JOIN`s where possible.

 8. **Partition Large Tables:** Split massive tables into smaller physical partitions.

 9. **Use CTEs and Temp Tables:** Materialize complex intermediate results when reused.

10. **Analyze Execution Plans:** Inspect query plans using `EXPLAIN`.

### 92. What is Query Execution Plan?

A **Query Execution Plan** is a detailed roadmap generated by the database optimizer showing how a query will be executed (index usage, table scans, join algorithms, sorting, and filtering costs).

**MySQL:**

```
EXPLAIN SELECT Name, Salary FROM Employees WHERE Department = 'IT';

```

**SQL Server:**

```
SET SHOWPLAN_ALL ON;
SELECT Name, Salary FROM Employees WHERE Department = 'IT';
SET SHOWPLAN_ALL OFF;

```

### 93. How to Improve Query Performance?

 1. Create indexes on filter and join columns.

 2. Select explicit columns instead of `SELECT *`.

 3. Prefer `INNER JOIN` over outer joins when appropriate.

 4. Filter early with `WHERE` instead of `HAVING`.

 5. Limit result sets with `LIMIT` / `TOP`.

 6. Use `EXISTS` instead of `IN` for large subqueries.

 7. Avoid wrapping indexed columns inside functions in `WHERE` predicates.

 8. Partition large tables.

 9. Use temporary tables or CTEs for complex multi-step aggregations.

10. Review execution plans with `EXPLAIN` / `SHOWPLAN`.

### 94. What is Indexing?

**Indexing** is a data structure technique (commonly B-Trees) used to accelerate data retrieval from database tables without scanning every row.

**Types of Indexes:**

1. **Primary Index** – Automatically created on Primary Key columns.

2. **Unique Index** – Enforces column uniqueness while speeding up lookups.

3. **Clustered Index** – Physically sorts table rows by key value (max 1 per table).

4. **Non-Clustered Index** – Separate lookup structure holding pointers to data rows (multiple allowed).

### 95. What is Table Partitioning?

**Table Partitioning** divides a large table into smaller, independently managed physical segments while keeping it logically a single table.

**Types of Partitioning:**

1. **Range Partitioning** – Divides data by value ranges (e.g., dates or years).

2. **List Partitioning** – Divides data based on discrete column values (e.g., regions).

3. **Hash Partitioning** – Distributes rows evenly across partitions using a hash function.

4. **Composite Partitioning** – Combines two methods (e.g., Range + Hash).

**Example (MySQL Range Partitioning):**

```
CREATE TABLE Employees (
  EmpID INT,
  Name VARCHAR(50),
  JoiningDate DATE
)
PARTITION BY RANGE (YEAR(JoiningDate)) (
  PARTITION p1 VALUES LESS THAN (2022),
  PARTITION p2 VALUES LESS THAN (2023),
  PARTITION p3 VALUES LESS THAN (2024)
);

SELECT * FROM Employees PARTITION (p2);

```

### 96. How to Avoid Deadlocks in SQL?

A **Deadlock** occurs when two or more transactions permanently block each other by holding locks on resources the other transaction needs.

**Prevention Strategies:**

1. **Access Tables in the Same Order:** Ensure all transactions acquire locks on tables/rows in a consistent sequence.

2. **Minimize Lock Time:** Keep transactions short and fast.

3. **Use Lower Isolation Levels:** Use `READ COMMITTED` instead of `SERIALIZABLE` when appropriate.

4. **Avoid User Interaction Inside Transactions:** Never wait for user input while holding locks.

5. **Use Non-Blocking Reads:** Use `WITH (NOLOCK)` or `READ UNCOMMITTED` for dirty-read-tolerant reporting queries.

6. **Proper Indexing:** Reduces the number of rows scanned and locked.

7. **Break Large Transactions:** Split bulk updates into smaller batches.

### 97. What is the use of EXISTS in SQL?

`EXISTS` tests for the existence of rows returned by a subquery, returning `TRUE` as soon as at least one matching row is found and `FALSE` otherwise.

**Syntax:**

```
SELECT column_name
FROM table1
WHERE EXISTS (SELECT 1 FROM table2 WHERE table1.id = table2.id);

```

### 98. What is Query Optimization?

**Query Optimization** is the process of selecting the most efficient execution strategy for a SQL query to minimize execution time, CPU usage, memory consumption, and disk I/O. It is performed automatically by the RDBMS Query Optimizer and assisted by proper indexing, join structure, and predicate design.

### 99. What is the Difference Between Stored Procedure and Function in SQL?

| Stored Procedure | Function | 
| ----- | ----- | 
| Can return zero, one, or multiple values | Must return a single value (scalar or table) | 
| Can perform DML operations (`INSERT`, `UPDATE`, `DELETE`) | Cannot perform DML operations on permanent tables | 
| Supports input (`IN`) and output (`OUT` / `INOUT`) parameters | Supports only input parameters | 
| Can call Functions inside it | Cannot call Stored Procedures inside it | 
| Used for business logic and multi-step workflows | Used for reusable calculations and expressions | 

### 100. What is the difference between OLTP and OLAP in SQL?

| OLTP (Online Transaction Processing) | OLAP (Online Analytical Processing) | 
| ----- | ----- | 
| Used for day-to-day transactional operations | Used for complex data analysis and business reporting | 
| Focuses on data integrity, concurrency, and write speed | Focuses on fast read aggregation and analytical queries | 
| Stores current, detailed, normalized transactional data | Stores historical, summarized, denormalized data | 
| Frequent `INSERT`, `UPDATE`, `DELETE` operations | Predominantly complex `SELECT` queries | 
| Processes small amounts of data per transaction | Processes massive volumes of data at once | 
| **Examples:** Banking systems, e-commerce websites | **Examples:** Data warehouses, BI dashboards | 
