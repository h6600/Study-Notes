Notes are prepared by Harshal Dhake

<pre>
<a href="#s8">8. DATABASE DESIGN AND NORMALIZATION</a>
│   │
│   ├── <a href="#s8-design">8.1 Database Design</a>
│   │   ├── <a href="#s8-erd">Entity Relationship Diagram</a>
│   │   ├── <a href="#s8-entities">Entities and Attributes</a>
│   │   ├── <a href="#s8-relationships">Relationships</a>
│   │   ├── <a href="#s8-cardinality">Cardinality</a>
│   │   └── <a href="#s8-schema">Schema Design</a>
│   │
│   ├── <a href="#s8-normalization">8.2 Normalization</a>
│   │   ├── <a href="#s8-1nf">First Normal Form (1NF)</a>
│   │   ├── <a href="#s8-2nf">Second Normal Form (2NF)</a>
│   │   ├── <a href="#s8-3nf">Third Normal Form (3NF)</a>
│   │   ├── <a href="#s8-bcnf">Boyce-Codd Normal Form (BCNF)</a>
│   │   └── <a href="#s8-denormalization">Denormalization</a>
│   │
│   └── <a href="#s8-practices">8.3 Design Best Practices</a>
│       ├── <a href="#s8-naming">Naming Conventions</a>
│       ├── <a href="#s8-integrity">Data Integrity</a>
│       ├── <a href="#s8-types">Choosing Data Types</a>
│       ├── <a href="#s8-duplicates">Avoiding Duplicate Data</a>
│       └── <a href="#s8-versioning">Database Schema Versioning</a>
│
</pre>

<a id="s8"></a>
# 8. DATABASE DESIGN AND NORMALIZATION

**Simplest Definition:** Database design organizes facts and relationships. Normalization prevents one fact from being maintained inconsistently in several places.

**How to Explain in an Interview:** I start database design with business facts, identifiers, and the rules that must always hold. I then model relationships and normalize attributes around their real dependencies, rather than designing one large table around a screen. Keys and constraints make those rules enforceable under concurrent writes. After that, I test representative queries and add appropriate indexes. Normalization improves correctness, but it does not remove the need to measure join costs or deliberately design separate reporting structures.

**Real-World Analogy or Example:** A shop stores a customer's name once, while each purchase references that customer instead of copying the name into every order.

**Implementation Details:** T-SQL baseline: SQL Server 2016 SP1 or later. Run examples only in a disposable study database. All persistent objects use the isolated `Notes8` schema; run this one-time shared fixture first. Later examples add differently named demo objects. `GO` is an SSMS/sqlcmd batch separator, not SQL; API clients must split batches and keep transaction-related batches on one connection. No SQL execution is implied by these notes.

```sql
IF SCHEMA_ID(N'Notes8') IS NULL EXEC(N'CREATE SCHEMA Notes8');
GO
CREATE TABLE Notes8.Customer (
    CustomerId int NOT NULL CONSTRAINT PK_Notes8_Customer PRIMARY KEY,
    CustomerName nvarchar(100) NOT NULL
);
CREATE TABLE Notes8.SalesOrder (
    OrderId int NOT NULL CONSTRAINT PK_Notes8_SalesOrder PRIMARY KEY,
    CustomerId int NOT NULL,
    OrderedAt datetime2(0) NOT NULL,
    CONSTRAINT FK_Notes8_Order_Customer FOREIGN KEY (CustomerId)
        REFERENCES Notes8.Customer(CustomerId)
);
INSERT Notes8.Customer VALUES (1, N'Ada'), (2, N'Lin');
INSERT Notes8.SalesOrder VALUES (101, 1, '20260101'), (102, 1, '20260102');
```

Use the fixture once, not as an idempotent deployment script. Validate business rules before choosing physical optimizations.

---

<a id="s8-design"></a>
## 8.1 Database Design

**Simplest Definition:** Database design translates business requirements into a logical model and then an implementable database structure.

**How to Explain in an Interview:** I separate conceptual, logical, and physical design. The conceptual model identifies business concepts, the logical model defines keys and dependencies, and the physical model chooses SQL Server types, indexes, and storage options. I validate each stage against real operations, including corrections and deletes, not just reads. A useful design must represent valid states and reject invalid ones. I also discuss expected growth and transaction boundaries because those can change indexing and access patterns without changing the business model.

**Real-World Analogy or Example:** An order-entry system needs to support a customer with no purchases, not just reproduce the currently populated order screen.

**Implementation Details:** The shared fixture represents optional orders without inventing a placeholder order row.

```sql
SELECT c.CustomerId, c.CustomerName, COUNT(o.OrderId) AS OrderCount
FROM Notes8.Customer AS c
LEFT JOIN Notes8.SalesOrder AS o ON o.CustomerId = c.CustomerId
GROUP BY c.CustomerId, c.CustomerName;
```

Count the nullable joined key, not `COUNT(*)`, to return zero for Lin. A reporting requirement should test the model rather than silently redefine its relationships.

<a id="s8-erd"></a>
### Entity Relationship Diagram

**Simplest Definition:** An ER diagram visualizes entities, identifiers, and relationships, including whether participation is optional or mandatory.

**How to Explain in an Interview:** I use an ER diagram to agree on the meaning of the data before writing tables. It shows entities, their keys, and relationship cardinalities, such as a customer having zero or many orders while every order belongs to one customer. The diagram is a communication tool, not enforcement by itself. I translate its rules into primary keys, foreign keys, nullability, and uniqueness constraints, then identify any rules that still need transactional application logic or additional database enforcement.

**Real-World Analogy or Example:** A building plan shows which rooms connect; an ER diagram shows how customer records connect to order records.

**Implementation Details:** The fixture's relationship is `Customer 1 ← 0..many SalesOrder`. Inspect its physical implementation rather than assuming a diagram stayed synchronized.

```sql
SELECT fk.name, OBJECT_NAME(fk.parent_object_id) AS ChildTable,
       OBJECT_NAME(fk.referenced_object_id) AS ParentTable
FROM sys.foreign_keys AS fk
WHERE fk.parent_object_id = OBJECT_ID(N'Notes8.SalesOrder');
```

`SalesOrder.CustomerId NOT NULL` means each order requires a customer; nothing requires every customer to have an order. Metadata visibility depends on permissions.

<a id="s8-entities"></a>
### Entities and Attributes

**Simplest Definition:** An entity is an identifiable business thing. Attributes are facts describing that thing.

**How to Explain in an Interview:** I identify entities by asking what the system must distinguish and track independently over time. Attributes should describe one occurrence of that entity, with a clear meaning and domain. A customer identifier distinguishes customers even when their names match, while a name is a mutable attribute rather than a reliable key. I avoid mixing facts about different entities in one row. I also distinguish an unknown attribute from an empty string or a fabricated default, because those states mean different things.

**Real-World Analogy or Example:** Two customers named Ada remain separate people, just as two books with the same title can have different inventory identifiers.

**Implementation Details:** This entity uses a stable surrogate identifier and separately models an optional business identifier.

```sql
CREATE TABLE Notes8.Supplier (
    SupplierId int IDENTITY(1,1) NOT NULL
        CONSTRAINT PK_Notes8_Supplier PRIMARY KEY,
    SupplierName nvarchar(120) NOT NULL,
    TaxReference nvarchar(30) NULL
);
CREATE UNIQUE INDEX UX_Notes8_Supplier_TaxReference
ON Notes8.Supplier(TaxReference) WHERE TaxReference IS NOT NULL;
```

An identity is not gapless and does not establish business uniqueness. The filtered unique index permits multiple unknown references while preventing repeated known references.

<a id="s8-relationships"></a>
### Relationships

**Simplest Definition:** A relationship associates rows from entities through keys. Many-to-many relationships normally require a junction table.

**How to Explain in an Interview:** I implement relationships with foreign keys instead of relying on matching names or application conventions. A one-to-many relationship places the parent's key on the child, while a many-to-many relationship introduces a junction whose key prevents repeated associations. Relationship attributes belong on that junction when they describe the association itself. I choose delete behavior deliberately, because cascading deletion can be convenient but unexpectedly broad. I also index foreign-key columns when joins and parent-side modifications justify that cost.

**Real-World Analogy or Example:** An order contains many products, and a product appears on many orders; quantity describes an order line rather than the product alone.

**Implementation Details:** Run after the shared fixture; product and line tables are isolated teaching objects.

```sql
CREATE TABLE Notes8.Product (
    ProductId int NOT NULL PRIMARY KEY,
    ProductName nvarchar(100) NOT NULL
);
CREATE TABLE Notes8.OrderLine (
    OrderId int NOT NULL REFERENCES Notes8.SalesOrder(OrderId),
    ProductId int NOT NULL REFERENCES Notes8.Product(ProductId),
    Quantity int NOT NULL CHECK (Quantity > 0),
    PRIMARY KEY (OrderId, ProductId)
);
```

This key allows one line per product per order; use a line identifier if repeated product lines are meaningful. SQL Server does not automatically index every foreign key.

<a id="s8-cardinality"></a>
### Cardinality

**Simplest Definition:** Relationship cardinality specifies how many entity instances can be associated, including minimum participation.

**How to Explain in an Interview:** I distinguish relationship cardinality from the optimizer's estimated row counts, although both use the same word. In modeling, I ask whether each side is optional and whether it permits one or many related rows. A foreign key alone permits many children; adding a unique constraint can limit that relationship to at most one child per parent. Nullability expresses whether a child must reference a parent. Enforcing a parent's minimum number of children usually needs more than an ordinary foreign key.

**Real-World Analogy or Example:** A customer may have no loyalty profile or one profile, whereas that same customer can have many sales orders.

**Implementation Details:** A shared primary key enforces the optional one-to-one profile extension.

```sql
CREATE TABLE Notes8.CustomerProfile (
    CustomerId int NOT NULL PRIMARY KEY
        REFERENCES Notes8.Customer(CustomerId),
    PreferredLanguage char(2) NOT NULL
);
INSERT Notes8.CustomerProfile VALUES (1, 'en');
SELECT c.CustomerId, p.PreferredLanguage
FROM Notes8.Customer AS c
LEFT JOIN Notes8.CustomerProfile AS p ON p.CustomerId = c.CustomerId;
```

The database prevents two profiles for one customer but allows customers without profiles. A nullable foreign key would instead allow an unassociated profile, changing the intended rule.

<a id="s8-schema"></a>
### Schema Design

**Simplest Definition:** Logical schema design defines tables and constraints; a SQL Server schema is also a named container and permission boundary for objects.

**How to Explain in an Interview:** I treat schema design as both data modeling and organizing database objects. Tables should have clear ownership, keys, nullability, and relationships, while SQL Server schemas group related objects and support permission management. I normally qualify object names with their schema to avoid ambiguous resolution. Separating schemas does not automatically create security isolation, because permissions and ownership chains still matter. Physical choices such as clustering should follow access patterns rather than assuming that a primary key must always be the clustered index.

**Real-World Analogy or Example:** `Notes8.Customer` is like a document in a named department: its full address distinguishes it from another department's customer table.

**Implementation Details:** This demonstrates a deliberate logical key and a distinct physical access path.

```sql
CREATE TABLE Notes8.EventRecord (
    EventId bigint NOT NULL PRIMARY KEY NONCLUSTERED,
    OccurredAt datetime2(3) NOT NULL,
    EventType nvarchar(40) NOT NULL
);
CREATE CLUSTERED INDEX CX_Notes8_EventRecord_Time
ON Notes8.EventRecord(OccurredAt, EventId);
```

The clustering key propagates into nonclustered indexes. Time-based clustering can support range reads but may create insert contention; measure the workload rather than prescribing it universally.

---

<a id="s8-normalization"></a>
## 8.2 Normalization

**Simplest Definition:** Normalization structures relations according to functional dependencies to reduce insertion, update, and deletion anomalies.

**How to Explain in an Interview:** I normalize by identifying candidate keys and determining which attributes depend on which determinants. The goal is to represent each independent fact in an appropriate relation, not simply to maximize the number of tables. This reduces anomalies, such as changing a department name in some employee rows but not others. A useful decomposition must reconstruct the original facts through a lossless join. I also check dependency preservation, because rules that require cross-table validation are harder to enforce with ordinary constraints.

**Real-World Analogy or Example:** Keeping department names in a department register avoids editing every employee record when a department is renamed.

**Implementation Details:** Department name depends on department identity, not independently on each employee.

```sql
CREATE TABLE Notes8.Department (
    DepartmentId int NOT NULL PRIMARY KEY,
    DepartmentName nvarchar(80) NOT NULL UNIQUE
);
CREATE TABLE Notes8.Employee (
    EmployeeId int NOT NULL PRIMARY KEY,
    EmployeeName nvarchar(100) NOT NULL,
    DepartmentId int NOT NULL REFERENCES Notes8.Department(DepartmentId)
);
```

Constraints encode assumptions; normalization cannot determine whether two similarly named departments are actually the same department.

<a id="s8-1nf"></a>
### First Normal Form (1NF)

**Simplest Definition:** First normal form represents each attribute as one value from its domain and avoids repeating groups of columns.

**How to Explain in an Interview:** I explain first normal form as giving each row a consistent structure without lists or repeating groups standing in for separate facts. A customer with several phone numbers should normally have related phone rows, not PhoneOne, PhoneTwo, and a comma-separated fallback column. Atomicity depends on the chosen domain; a date can be one value even though it contains components. First normal form does not eliminate all redundancy, and storing JSON is not automatically wrong when the application genuinely treats it as one document.

**Real-World Analogy or Example:** A contact list gives each phone number its own entry instead of cramming several numbers into one address-book field.

**Implementation Details:** This allows an arbitrary number of phone numbers without changing table structure.

```sql
CREATE TABLE Notes8.CustomerPhone (
    CustomerId int NOT NULL REFERENCES Notes8.Customer(CustomerId),
    PhoneNumber nvarchar(25) NOT NULL,
    PhoneKind varchar(10) NOT NULL CHECK (PhoneKind IN ('home', 'mobile')),
    PRIMARY KEY (CustomerId, PhoneNumber)
);
INSERT Notes8.CustomerPhone VALUES
    (1, N'+1-555-0101', 'mobile'), (1, N'+1-555-0102', 'home');
```

Phone numbers are identifiers, not numeric quantities. Formatting and uniqueness policies still require explicit business decisions.

<a id="s8-2nf"></a>
### Second Normal Form (2NF)

**Simplest Definition:** Second normal form requires 1NF and removes non-prime attributes that depend on only part of a candidate key.

**How to Explain in an Interview:** I check second normal form when a relation has composite candidate keys. Every non-prime attribute must depend on the whole candidate key rather than only one component. For an order line identified by order and product, product description depends only on product and should move to a product relation. Quantity depends on the complete association and stays on the line. Adding a surrogate identity does not magically remove the original functional dependency, so I still evaluate the underlying business candidate keys.

**Real-World Analogy or Example:** Product names belong in the catalog, while the number of units purchased belongs on the particular order line.

**Implementation Details:** Uses `Product` and `OrderLine` from Relationships; product names are retrieved rather than copied.

```sql
SELECT ol.OrderId, ol.ProductId, p.ProductName, ol.Quantity
FROM Notes8.OrderLine AS ol
JOIN Notes8.Product AS p ON p.ProductId = ol.ProductId
WHERE ol.OrderId = 101;
```

The empty fixture result is intentional until products and lines are inserted. A sale-time negotiated price can legitimately depend on the line and remain there; it is not necessarily a redundant copy of today's catalog price.

<a id="s8-3nf"></a>
### Third Normal Form (3NF)

**Simplest Definition:** In 3NF, every nontrivial functional dependency has a superkey determinant or a prime attribute on its right side.

**How to Explain in an Interview:** I usually introduce third normal form by removing transitive dependencies between non-key attributes. If an employee determines a department and the department determines its name, the department name should not be repeated on every employee. The precise rule allows a dependency when its determinant is a superkey or its dependent attribute is prime, meaning part of a candidate key. That exception distinguishes third normal form from BCNF. In practical designs, I validate dependencies from business rules rather than from accidental uniqueness in sample data.

**Real-World Analogy or Example:** An employee badge references a department directory instead of becoming another authoritative place to maintain the department's name.

**Implementation Details:** Uses the two tables introduced under Normalization.

```sql
INSERT Notes8.Department VALUES (10, N'Engineering');
INSERT Notes8.Employee VALUES (7, N'Mira', 10), (8, N'Noah', 10);
SELECT e.EmployeeName, d.DepartmentName
FROM Notes8.Employee AS e
JOIN Notes8.Department AS d ON d.DepartmentId = e.DepartmentId;
```

A department can exist without employees, avoiding an insertion anomaly. Distinguish current department names from intentionally retained historical names in audit or temporal models.

<a id="s8-bcnf"></a>
### Boyce-Codd Normal Form (BCNF)

**Simplest Definition:** BCNF requires every determinant of a nontrivial functional dependency to be a superkey.

**How to Explain in an Interview:** I describe BCNF as a stricter dependency rule than third normal form. Every nontrivial determinant must identify the entire row, without the prime-attribute exception. For example, suppose a tutor teaches one course and a student can choose one tutor per course. A student-course-tutor relation has overlapping candidate keys but still repeats the tutor-to-course fact. Splitting tutor assignments can remove that redundancy. The trade-off is that a lossless BCNF decomposition may not preserve every original dependency as a simple local constraint.

**Real-World Analogy or Example:** Store a tutor's assigned course once, rather than repeating it in every student booking.

**Implementation Details:** Here `TutorId → CourseCode` is enforced directly.

```sql
CREATE TABLE Notes8.Tutor (
    TutorId int NOT NULL PRIMARY KEY,
    CourseCode varchar(12) NOT NULL
);
CREATE TABLE Notes8.StudentTutor (
    StudentId int NOT NULL,
    TutorId int NOT NULL REFERENCES Notes8.Tutor(TutorId),
    PRIMARY KEY (StudentId, TutorId)
);
SELECT st.StudentId, t.CourseCode, st.TutorId
FROM Notes8.StudentTutor AS st
JOIN Notes8.Tutor AS t ON t.TutorId = st.TutorId;
```

This decomposition alone does **not** prevent a student selecting two tutors for the same course. Enforcing that remaining dependency requires additional design or serialized transactional validation.

<a id="s8-denormalization"></a>
### Denormalization

**Simplest Definition:** Denormalization deliberately stores derived or repeated facts to improve a measured access pattern.

**How to Explain in an Interview:** I consider denormalization only after identifying a specific read bottleneck and checking indexing and query design. A summary table can avoid repeatedly aggregating millions of detail rows, but it introduces another representation that must remain consistent or explicitly tolerate staleness. I define its owner, refresh strategy, reconciliation checks, and recovery procedure before adopting it. It is not a substitute for understanding dependencies. Operational tables can remain normalized while a reporting projection uses a different, deliberately redundant structure.

**Real-World Analogy or Example:** A daily dashboard stores customer order counts like a cached scoreboard, while individual orders remain the authoritative events.

**Implementation Details:** One-time creation of a disposable reporting projection from the fixture:

```sql
SELECT CustomerId, COUNT_BIG(*) AS OrderCount
INTO Notes8.CustomerOrderSummary
FROM Notes8.SalesOrder
GROUP BY CustomerId;
CREATE UNIQUE CLUSTERED INDEX CX_Notes8_CustomerOrderSummary
ON Notes8.CustomerOrderSummary(CustomerId);
```

This snapshot becomes stale after subsequent order changes. It omits customers with no orders; join against Customer when the report requires explicit zeros. Production refreshes need consistent snapshot semantics.

---

<a id="s8-practices"></a>
## 8.3 Design Best Practices

**Simplest Definition:** Good design practices make the database understandable, enforceable, measurable, and safe to evolve.

**How to Explain in an Interview:** I judge a database design by whether another developer can understand its facts and whether the database rejects invalid states. I use consistent names, explicit types, keys, constraints, and version-controlled migrations. I then validate common queries and write patterns with representative data rather than assuming that a neat diagram guarantees performance. I avoid speculative indexes and duplicated facts because both create maintenance costs. Changes should be tested for compatibility, locking, rollback strategy, and the behavior of older application versions during deployment.

**Real-World Analogy or Example:** Before adding an order lookup index, check that its leading key matches the customer-and-date query the checkout team actually runs.

**Implementation Details:** A targeted index supports a concrete access pattern.

```sql
CREATE INDEX IX_Notes8_SalesOrder_Customer_OrderedAt
ON Notes8.SalesOrder(CustomerId, OrderedAt)
INCLUDE (OrderId);
SELECT OrderId, OrderedAt
FROM Notes8.SalesOrder
WHERE CustomerId = 1 AND OrderedAt >= '20260101'
ORDER BY OrderedAt, OrderId;
```

Every index adds write and storage costs. Inspect actual plans and workload evidence before retaining one; avoid assuming an index guarantees output ordering without `ORDER BY`.

<a id="s8-naming"></a>
### Naming Conventions

**Simplest Definition:** Naming conventions assign consistent, descriptive names to database objects and attributes.

**How to Explain in an Interview:** I choose names that communicate the business meaning and apply them consistently across tables, columns, keys, and indexes. Schema-qualified names reduce resolution ambiguity, and named constraints make deployment errors easier to diagnose. I avoid encoding unstable implementation details into business column names or using reserved words that require constant quoting. Whether a team chooses singular or plural table names matters less than consistency. Naming does not enforce correctness, but it lowers the cost of reviewing queries and understanding production failures.

**Real-World Analogy or Example:** `FK_Notes8_Order_Customer` identifies both ends of a broken relationship more clearly than an automatically generated constraint name.

**Implementation Details:** Inspect the named foreign key introduced in the shared fixture.

```sql
SELECT s.name AS SchemaName, t.name AS TableName, fk.name AS ConstraintName
FROM sys.foreign_keys AS fk
JOIN sys.tables AS t ON t.object_id = fk.parent_object_id
JOIN sys.schemas AS s ON s.schema_id = t.schema_id
WHERE s.name = N'Notes8'
ORDER BY t.name, fk.name;
```

SQL Server identifier limits are generally 128 characters. Do not rely on case-only distinctions because database identifier comparison depends on collation.

<a id="s8-integrity"></a>
### Data Integrity

**Simplest Definition:** Data integrity means stored facts satisfy entity, relationship, and domain rules.

**How to Explain in an Interview:** I enforce durable invariants as close to the data as practical. Primary keys establish row identity, foreign keys prevent orphans, unique constraints prevent repeated business keys, and check constraints restrict allowed values. Application validation still improves error messages, but it can be bypassed and is vulnerable to races when used alone. I pay particular attention to null semantics because a check constraint accepts unknown as well as true. Cross-row rules may need unique indexes or carefully designed transactions instead of a simple check.

**Real-World Analogy or Example:** An invoice line must have a positive quantity even when a batch importer bypasses the website's validation.

**Implementation Details:** The nullability declarations are essential companions to these checks.

```sql
CREATE TABLE Notes8.InvoiceLineDemo (
    InvoiceLineId int NOT NULL PRIMARY KEY,
    Quantity int NOT NULL CONSTRAINT CK_Notes8_Invoice_Quantity CHECK (Quantity > 0),
    UnitPrice decimal(12,2) NOT NULL
        CONSTRAINT CK_Notes8_Invoice_Price CHECK (UnitPrice >= 0),
    Discount decimal(5,4) NOT NULL
        CONSTRAINT CK_Notes8_Invoice_Discount CHECK (Discount BETWEEN 0 AND 1)
);
```

Keep constraints enabled and trusted. A `CHECK` cannot directly query other tables; an untrusted constraint also limits optimizer assumptions.

<a id="s8-types"></a>
### Choosing Data Types

**Simplest Definition:** Choose a data type that accurately represents a value's domain, range, precision, and comparison behavior.

**How to Explain in an Interview:** I choose types from business meaning rather than from whatever is easiest for an application to serialize. Currency calculations usually need an explicit decimal precision and scale, timestamps need a stated time-zone policy, and identifiers such as phone numbers remain strings. Narrow, appropriate types can reduce index size and memory requirements, but undersizing causes overflow or truncation failures. I also align parameter and join-column types to avoid implicit conversions that change comparison behavior or prevent efficient index seeks.

**Real-World Analogy or Example:** A bank amount needs exact decimal arithmetic, while a sensor's approximate measurement may legitimately use floating point.

**Implementation Details:** This local example records an instant with an explicit UTC offset and computes an exact decimal amount.

```sql
DECLARE @Payment TABLE (
    PaymentId bigint NOT NULL,
    Amount decimal(12,2) NOT NULL,
    ReceivedAt datetimeoffset(3) NOT NULL,
    Reference nvarchar(40) NOT NULL
);
INSERT @Payment VALUES
    (1, 19.95, '2026-01-02T10:15:00.000+00:00', N'PAY-001');
SELECT Amount, CAST(Amount * 0.075 AS decimal(12,2)) AS Tax
FROM @Payment;
```

State rounding requirements explicitly. `datetime2` stores no offset; neither `timestamp` nor `rowversion` is a date/time value in SQL Server.

<a id="s8-duplicates"></a>
### Avoiding Duplicate Data

**Simplest Definition:** Avoid unintended duplicate facts by defining identity and enforcing the correct business uniqueness rules.

**How to Explain in an Interview:** I first define what duplicate means for the business. Two rows with different surrogate identifiers can still represent the same subscription or external event, so an identity column is not sufficient protection. I use a unique constraint or index over the real business key and define how nulls, casing, and whitespace should behave. A preliminary existence check can improve messaging, but concurrent sessions can both pass it. The unique database constraint remains the final arbiter, and callers should handle duplicate-key errors deliberately.

**Real-World Analogy or Example:** An event consumer must reject a repeated message identifier even if the second delivery receives a new database identity value.

**Implementation Details:** Scope external identifiers by source when different producers can reuse the same value.

```sql
CREATE TABLE Notes8.ProcessedEvent (
    ProcessedEventId bigint IDENTITY NOT NULL PRIMARY KEY,
    SourceName nvarchar(50) NOT NULL,
    ExternalEventId nvarchar(100) NOT NULL,
    ReceivedAt datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Notes8_ProcessedEvent_Source_Event
        UNIQUE (SourceName, ExternalEventId)
);
```

Avoid silently discarding conflicts that carry different payloads. Normalization addresses redundant dependencies, while uniqueness addresses repeated rows or associations; they solve related but distinct problems.

<a id="s8-versioning"></a>
### Database Schema Versioning

**Simplest Definition:** Schema versioning applies reviewed, ordered migrations so database structures evolve reproducibly with applications.

**How to Explain in an Interview:** I keep schema changes in source control and apply them through a migration process that records which versions succeeded. I prefer expand-and-contract changes when old and new application versions overlap: add compatible structures, migrate data, switch consumers, and only later remove obsolete structures. I test locks, execution time, and recovery paths on realistic data. A down script is not always safe because removed data cannot be recreated automatically. Deployment serialization and backup strategy matter as much as the DDL syntax.

**Real-World Analogy or Example:** Add an optional order reference first, release code that populates it, and enforce mandatory values only after a validated backfill.

**Implementation Details:** Illustrative one-time migration against the isolated fixture; deployment tooling must serialize migration execution and record completion.

```sql
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    ALTER TABLE Notes8.SalesOrder ADD ExternalReference nvarchar(40) NULL;
    CREATE UNIQUE INDEX UX_Notes8_Order_ExternalReference
        ON Notes8.SalesOrder(ExternalReference)
        WHERE ExternalReference IS NOT NULL;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

This batch assumes no ambient transaction and is not rerunnable. `XACT_STATE() = -1` means uncommittable; rollback is necessary. Even additive DDL can acquire schema-modification locks.
