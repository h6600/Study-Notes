Notes are prepared by Harshal Dhake

<pre>
<a href="#s7">7. DATABASE CONSTRAINTS AND KEYS</a>
│   │
│   ├── <a href="#s7-1">7.1 Constraints</a>
│   │   ├── <a href="#s7-1-1">NOT NULL</a>
│   │   ├── <a href="#s7-1-2">UNIQUE</a>
│   │   ├── <a href="#s7-1-3">PRIMARY KEY</a>
│   │   ├── <a href="#s7-1-4">FOREIGN KEY</a>
│   │   ├── <a href="#s7-1-5">CHECK</a>
│   │   └── <a href="#s7-1-6">DEFAULT</a>
│   │
│   ├── <a href="#s7-2">7.2 Keys</a>
│   │   ├── <a href="#s7-2-1">Primary Key</a>
│   │   ├── <a href="#s7-2-2">Foreign Key</a>
│   │   ├── <a href="#s7-2-3">Candidate Key</a>
│   │   ├── <a href="#s7-2-4">Alternate Key</a>
│   │   ├── <a href="#s7-2-5">Composite Key</a>
│   │   ├── <a href="#s7-2-6">Natural Key</a>
│   │   └── <a href="#s7-2-7">Surrogate Key</a>
│   │
│   └── <a href="#s7-3">7.3 Table Relationships</a>
│       ├── <a href="#s7-3-1">One-to-One</a>
│       ├── <a href="#s7-3-2">One-to-Many</a>
│       ├── <a href="#s7-3-3">Many-to-Many</a>
│       └── <a href="#s7-3-4">Referential Integrity</a>
│
</pre>

<a id="s7"></a>
# 7. DATABASE CONSTRAINTS AND KEYS

**Simplest Definition:** Constraints enforce valid stored data; keys identify rows and connect related tables.

**How to Explain in an Interview:** I treat database constraints as the last line of defense for invariants, not as optional duplicates of application validation. Keys identify entities, foreign keys enforce references, and row constraints restrict required or valid values. A surrogate identifier alone does not prevent duplicate business entities, so candidate keys still matter. The schema also tells readers and the optimizer about uniqueness and relationships. I distinguish logical rules from physical index choices and consider concurrency, NULL semantics, and migration effects before choosing how to enforce each invariant.

**Real-World Analogy or Example:** A sales schema prevents duplicate customer numbers, orphan orders, duplicate order-line positions, and invalid quantities.

**Implementation Details:** SQL Server/T-SQL baseline. The following is a design-only fixture for an **empty disposable database**, not a migration or a command to run on an existing system. It creates only clearly prefixed demo objects; nothing is dropped, disabled, or deleted. Subsequent queries reference this fixture; table-variable examples are independent and batch-local. No SQL is executed by these notes.

```sql
CREATE TABLE dbo.StudyNotesCustomer (
    CustomerId int NOT NULL PRIMARY KEY,
    CustomerNumber varchar(20) NOT NULL UNIQUE,
    CustomerName nvarchar(60) NOT NULL
);
CREATE TABLE dbo.StudyNotesProfile (
    CustomerId int NOT NULL PRIMARY KEY
        REFERENCES dbo.StudyNotesCustomer(CustomerId),
    Biography nvarchar(200) NULL
);
CREATE TABLE dbo.StudyNotesOrders (
    OrderId int NOT NULL PRIMARY KEY,
    CustomerId int NOT NULL
        REFERENCES dbo.StudyNotesCustomer(CustomerId),
    Status varchar(10) NOT NULL DEFAULT ('Open')
        CHECK (Status IN ('Open','Paid')),
    Amount decimal(12,2) NULL CHECK (Amount>=0)
);
CREATE TABLE dbo.StudyNotesLine (
    OrderId int NOT NULL REFERENCES dbo.StudyNotesOrders(OrderId),
    LineNo int NOT NULL CHECK (LineNo>0),
    ProductCode varchar(20) NOT NULL,
    Quantity int NOT NULL CHECK (Quantity>0),
    PRIMARY KEY (OrderId,LineNo)
);
CREATE TABLE dbo.StudyNotesTag (
    TagId int NOT NULL PRIMARY KEY,
    TagName nvarchar(40) NOT NULL UNIQUE
);
CREATE TABLE dbo.StudyNotesCustomerTag (
    CustomerId int NOT NULL
        REFERENCES dbo.StudyNotesCustomer(CustomerId),
    TagId int NOT NULL REFERENCES dbo.StudyNotesTag(TagId),
    PRIMARY KEY (CustomerId,TagId)
);
INSERT dbo.StudyNotesCustomer VALUES
 (1,'C-001',N'Ada'),(2,'C-002',N'Ben'),(3,'C-003',N'Cy');
INSERT dbo.StudyNotesProfile VALUES (1,N'Wholesale customer');
INSERT dbo.StudyNotesOrders (OrderId,CustomerId,Amount) VALUES
 (10,1,100),(11,1,NULL),(12,2,50);
INSERT dbo.StudyNotesLine VALUES (10,1,'P-A',2),(10,2,'P-B',1);
INSERT dbo.StudyNotesTag VALUES (1,N'Wholesale'),(2,N'Newsletter');
INSERT dbo.StudyNotesCustomerTag VALUES (1,1),(1,2),(2,2);
SELECT CustomerId,CustomerNumber FROM dbo.StudyNotesCustomer;
```

In permanent schemas, name constraints explicitly for maintainable migrations. Short teaching DDL uses generated names where naming would obscure the rule.

```mermaid
erDiagram
    CUSTOMER ||--o| PROFILE : has
    CUSTOMER ||--o{ ORDERS : places
    ORDERS ||--o{ LINE : contains
    CUSTOMER ||--o{ CUSTOMER_TAG : assigned
    TAG ||--o{ CUSTOMER_TAG : classifies
```

---

<a id="s7-1"></a>
## 7.1 Constraints

**Simplest Definition:** Constraints are declarative database rules restricting allowed values and relationships.

**How to Explain in an Interview:** I prefer declarative constraints for rules the database can express because every writer must obey them, including imports and concurrent application instances. NOT NULL handles required values, CHECK handles row conditions, UNIQUE and PRIMARY KEY enforce identities, and FOREIGN KEY protects relationships. DEFAULT supplies a value when omitted rather than validating a supplied value. Constraints have write-time costs, but read-time checks in application code are vulnerable to races. More complex cross-row rules may need a different design or carefully coordinated transactions rather than an invalid CHECK workaround.

**Real-World Analogy or Example:** A stock reservation needs a required product code, positive quantity, and an automatically assigned initial state.

**Implementation Details:**

```sql
DECLARE @Reservation TABLE (
    ReservationId int NOT NULL PRIMARY KEY,
    ProductCode varchar(20) NOT NULL,
    Quantity int NOT NULL CHECK (Quantity>0),
    State varchar(10) NOT NULL DEFAULT ('Pending')
        CHECK (State IN ('Pending','Held'))
);
INSERT @Reservation (ReservationId,ProductCode,Quantity)
VALUES (1,'P-A',2);
SELECT * FROM @Reservation;
```

| Rule | Purpose | Important distinction |
|---|---|---|
| NOT NULL | Required value | Does not reject blank text |
| UNIQUE | No duplicate key values | Nullable behavior is SQL Server-specific |
| CHECK | Reject FALSE row condition | UNKNOWN is accepted |
| DEFAULT | Supply omitted value | Explicit NULL is not replaced |

<a id="s7-1-1"></a>
### NOT NULL

**Simplest Definition:** NOT NULL prohibits the SQL NULL marker in a column.

**How to Explain in an Interview:** NOT NULL means a value must be supplied or generated for the column; it does not mean that value is meaningful. An empty string, zero, or a sentinel date can still satisfy it unless other rules prohibit them. I use NULL for genuinely missing or inapplicable data when the model allows that state, rather than inventing misleading placeholders. Required columns often need a CHECK as well, and adding NOT NULL to an existing populated table requires a deliberate data-cleanup and migration plan.

**Real-World Analogy or Example:** A customer display name must be present and contain something besides ordinary spaces.

**Implementation Details:**

```sql
DECLARE @NamedCustomer TABLE (
    CustomerId int NOT NULL PRIMARY KEY,
    DisplayName nvarchar(60) NOT NULL
        CHECK (LEN(LTRIM(RTRIM(DisplayName)))>0)
);
INSERT @NamedCustomer VALUES (1,N'Ada');
SELECT CustomerId,DisplayName FROM @NamedCustomer;
```

The CHECK rejects ordinary blank names; it is not comprehensive Unicode whitespace validation. Explicit NULL is rejected by NOT NULL, independently of CHECK's UNKNOWN behavior.

<a id="s7-1-2"></a>
### UNIQUE

**Simplest Definition:** UNIQUE prevents duplicate values, or duplicate combinations, in its constrained key columns.

**How to Explain in an Interview:** A UNIQUE constraint protects an alternate business identifier independently of the primary key. SQL Server enforces it with a unique index and permits only one NULL for an ordinary single-column unique key. For a composite unique key, uniqueness applies to the complete combination, including NULL placements. If many rows may lack an optional identifier but populated identifiers must be unique, I use a filtered unique index. Collation also matters: case-insensitive comparison may treat differently cased strings as duplicates, so application assumptions must match database comparison rules.

**Real-World Analogy or Example:** Employee numbers must be unique even though an internal numeric ID is the primary key.

**Implementation Details:**

```sql
DECLARE @Staff TABLE (
    StaffId int NOT NULL PRIMARY KEY,
    EmployeeNumber varchar(20) NOT NULL UNIQUE
);
INSERT @Staff VALUES (1,'E-100'),(2,'E-101');
SELECT StaffId,EmployeeNumber FROM @Staff;
```

For optional codes, this separate **demo-only temporary object** permits multiple missing values:

```sql
CREATE TABLE #OptionalCode (Id int NOT NULL PRIMARY KEY,Code varchar(20) NULL);
CREATE UNIQUE INDEX UX_OptionalCode ON #OptionalCode(Code)
WHERE Code IS NOT NULL;
INSERT #OptionalCode VALUES (1,NULL),(2,NULL),(3,'X');
SELECT * FROM #OptionalCode;
```

A filtered unique index is not interchangeable with an eligible referenced UNIQUE constraint for foreign-key design.

<a id="s7-1-3"></a>
### PRIMARY KEY

**Simplest Definition:** PRIMARY KEY designates one nonnullable unique key as the table's principal identifier.

**How to Explain in an Interview:** A table has at most one primary-key constraint, but that constraint can include several columns. Every key component must be nonnullable, and the complete combination must be unique. SQL Server creates a unique index to enforce it, commonly clustered by default when no clustered index already exists, but primary key and clustered index are separate concepts. I choose explicit physical options when designing important tables. A stable narrow primary key can reduce referencing and indexing costs, but it does not replace alternate business uniqueness rules.

**Real-World Analogy or Example:** A ticket has a stable numeric identity even if its display label changes.

**Implementation Details:**

```sql
DECLARE @Ticket TABLE (
    TicketId int NOT NULL PRIMARY KEY NONCLUSTERED,
    Subject nvarchar(100) NOT NULL
);
INSERT @Ticket VALUES (101,N'Cannot sign in'),(102,N'Billing query');
SELECT Subject FROM @Ticket WHERE TicketId=101;
```

Explicit NONCLUSTERED demonstrates that logical identity need not determine clustered storage. A primary key does not make `SELECT` output ordered; request `ORDER BY` when order matters.

<a id="s7-1-4"></a>
### FOREIGN KEY

**Simplest Definition:** FOREIGN KEY enforces that populated child key values reference an eligible unique parent key.

**How to Explain in an Interview:** A foreign key prevents orphan references but does not automatically make the relationship one-to-one or require every parent to have children. A nullable child key can represent an optional relationship; NOT NULL makes the reference required. SQL Server does not automatically index the child foreign-key columns, so I evaluate an index for joins and parent-change checks. Parent deletion is rejected by default when references exist. Cascades are an explicit lifecycle decision, not a shortcut, and SQL Server checks foreign keys immediately rather than deferring them until commit.

**Real-World Analogy or Example:** Each demo order must belong to a real customer, while a customer may have no orders.

**Implementation Details:**

```sql
SELECT o.OrderId,c.CustomerNumber
FROM dbo.StudyNotesOrders AS o
JOIN dbo.StudyNotesCustomer AS c ON c.CustomerId=o.CustomerId;

SELECT fk.name,fk.is_disabled,fk.is_not_trusted
FROM sys.foreign_keys AS fk
WHERE fk.parent_object_id=OBJECT_ID(N'dbo.StudyNotesOrders');
```

The root fixture declares the actual enforced reference. Disabled or untrusted constraints need investigation; a join query does not enforce integrity. SQL Server temporary tables cannot provide enforced foreign keys.

<a id="s7-1-5"></a>
### CHECK

**Simplest Definition:** CHECK rejects a row when its declared Boolean condition evaluates to FALSE.

**How to Explain in an Interview:** I use CHECK for row-local invariants such as positive quantities or an end date that is not before a start date. SQL's three-valued logic matters: CHECK accepts UNKNOWN, so a condition like amount greater than zero does not reject NULL. I add NOT NULL when the value is required, or explicitly model optional states. CHECK is not a general cross-table validation mechanism and does not directly allow subqueries. I avoid function-based cross-row shortcuts because they can miss changes and introduce surprising correctness or performance problems.

**Real-World Analogy or Example:** A booking can be open-ended, but a supplied end date cannot precede its start.

**Implementation Details:**

```sql
DECLARE @Booking TABLE (
    BookingId int NOT NULL PRIMARY KEY,
    StartsAt datetime2(0) NOT NULL,
    EndsAt datetime2(0) NULL,
    CHECK (EndsAt IS NULL OR EndsAt>=StartsAt)
);
INSERT @Booking VALUES
 (1,'2026-01-01T09:00:00','2026-01-01T10:00:00'),
 (2,'2026-01-02T09:00:00',NULL);
SELECT * FROM @Booking;
```

This enforces date order within each row, not absence of overlapping bookings across rows.

<a id="s7-1-6"></a>
### DEFAULT

**Simplest Definition:** DEFAULT supplies a column value when an INSERT omits the column or explicitly requests DEFAULT.

**How to Explain in an Interview:** A default reduces repeated insertion logic but is not a validation rule for values the caller supplies. Explicit NULL remains NULL if permitted, and is rejected if the column is NOT NULL; the default does not rescue it. I combine defaults with CHECK and NOT NULL when the business rule requires a valid initial state. Defaults also do not continually update a timestamp or backfill existing rows automatically in every migration scenario. For audit times, I prefer an explicit UTC convention and suitable datetime precision.

**Real-World Analogy or Example:** A new work item starts pending with a UTC creation time unless the caller deliberately supplies other valid values.

**Implementation Details:**

```sql
DECLARE @WorkItem TABLE (
    WorkItemId int NOT NULL PRIMARY KEY,
    State varchar(10) NOT NULL DEFAULT ('Pending')
        CHECK (State IN ('Pending','Ready')),
    CreatedUtc datetime2(3) NOT NULL DEFAULT (SYSUTCDATETIME())
);
INSERT @WorkItem (WorkItemId) VALUES (1);
INSERT @WorkItem (WorkItemId,State) VALUES (2,'Ready');
SELECT * FROM @WorkItem;
```

`SYSUTCDATETIME()` is evaluated during insertion, not every time the row is read. An update does not automatically refresh `CreatedUtc`.

---

<a id="s7-2"></a>
## 7.2 Keys

**Simplest Definition:** Keys are attribute sets that identify rows or reference identities in other tables.

**How to Explain in an Interview:** I separate identification from implementation. A candidate key is a minimal set of attributes that uniquely identifies a row; one is selected as primary and the others are alternate keys. Composite describes the number of attributes, while natural versus surrogate describes their origin. A foreign key references an eligible parent identity but need not uniquely identify the child. These distinctions guide functional dependencies and normalization: attributes should describe the entity identified by the whole key, not unrelated facts or only part of a composite key.

**Real-World Analogy or Example:** A customer has a technical ID and a unique business customer number; both identify the same customer.

**Implementation Details:**

```sql
SELECT c.CustomerId,c.CustomerNumber,c.CustomerName,
       COUNT(o.OrderId) AS OrderCount
FROM dbo.StudyNotesCustomer AS c
LEFT JOIN dbo.StudyNotesOrders AS o ON o.CustomerId=c.CustomerId
GROUP BY c.CustomerId,c.CustomerNumber,c.CustomerName;
```

| Term | Demo meaning |
|---|---|
| Primary | CustomerId |
| Alternate candidate | CustomerNumber |
| Composite | `(OrderId,LineNo)` |
| Foreign | Orders.CustomerId |

`CustomerId → CustomerNumber,CustomerName`; the arrow denotes a functional dependency, not SQL syntax. SQL Server still requires selected nonaggregated columns in GROUP BY here.

<a id="s7-2-1"></a>
### Primary Key

**Simplest Definition:** The primary key is the selected candidate key used as the main row identity.

**How to Explain in an Interview:** When choosing a primary key, I prioritize stable identity and clear ownership rather than merely selecting the first unique-looking column. A customer's display name is unsuitable because it can change and need not be unique. A technical ID often keeps foreign keys narrow and stable, while a separate unique business key preserves the domain rule. The primary key functionally determines all attributes in the row, but it does not eliminate poor dependencies among those attributes. Index clustering and public API exposure remain separate design decisions.

**Real-World Analogy or Example:** Renaming Ada's company should not require changing every order's customer reference.

**Implementation Details:**

```sql
SELECT c.CustomerId,c.CustomerName,o.OrderId
FROM dbo.StudyNotesCustomer AS c
LEFT JOIN dbo.StudyNotesOrders AS o ON o.CustomerId=c.CustomerId
WHERE c.CustomerId=1
ORDER BY o.OrderId;
```

Customer ID is the stable link; name is descriptive data. Do not join by name or use name changes as identity changes. Uniqueness alone is not evidence that an identifier will remain stable over time.

<a id="s7-2-2"></a>
### Foreign Key

**Simplest Definition:** A foreign key is a child attribute set constrained to reference an eligible unique parent identity.

**How to Explain in an Interview:** I think of a foreign key as the child's reference to an independently identified entity. It may reference the parent's primary key or another eligible unique key, and a composite reference must include corresponding columns in the correct order. The reference does not determine the child row unless it is also unique there. For optional composite relationships, SQL Server allows partially NULL references to bypass the full match check, so I add an all-or-none CHECK when that mixed state would be invalid.

**Real-World Analogy or Example:** Order lines reference an order, but the order reference alone cannot identify which line is intended.

**Implementation Details:**

```sql
SELECT l.OrderId,l.LineNo,o.CustomerId
FROM dbo.StudyNotesLine AS l
JOIN dbo.StudyNotesOrders AS o ON o.OrderId=l.OrderId;
```

For an optional two-column reference `(TenantId,ParentId)`, combine the composite FOREIGN KEY with this row rule when partial references are forbidden:

```sql
DECLARE @OptionalReference TABLE (
    TenantId int NULL,
    ParentId int NULL,
    CHECK ((TenantId IS NULL AND ParentId IS NULL)
        OR (TenantId IS NOT NULL AND ParentId IS NOT NULL))
);
INSERT @OptionalReference VALUES (NULL,NULL),(1,10);
SELECT * FROM @OptionalReference;
```

The table-variable snippet demonstrates only all-or-none nullability, not parent enforcement.

<a id="s7-2-3"></a>
### Candidate Key

**Simplest Definition:** A candidate key is a minimal attribute set that uniquely identifies each row.

**How to Explain in an Interview:** Minimal means no attribute can be removed while preserving uniqueness; it does not mean the shortest text value or the smallest index. A table can have several candidate keys, and the primary key is simply the chosen one. I distinguish domain guarantees from accidental uniqueness in current sample data. Relational candidate keys should be nonnullable; SQL Server's nullable UNIQUE behavior is not the same concept. Identifying candidate keys also reveals dependencies and helps prevent duplicate business entities that a surrogate primary key would otherwise allow.

**Real-World Analogy or Example:** A seat reservation is uniquely identified by its generated ID or by the combination of event and seat.

**Implementation Details:**

```sql
DECLARE @SeatReservation TABLE (
    ReservationId int NOT NULL PRIMARY KEY,
    EventId int NOT NULL,
    SeatCode varchar(10) NOT NULL,
    Attendee nvarchar(60) NOT NULL,
    UNIQUE (EventId,SeatCode)
);
INSERT @SeatReservation VALUES
 (1,100,'A1',N'Ada'),(2,101,'A1',N'Ben');
SELECT EventId,SeatCode,Attendee FROM @SeatReservation;
```

Neither event nor seat alone identifies a reservation across all events. `(EventId,SeatCode,Attendee)` is a superkey but not minimal because attendee adds nothing to identification.

<a id="s7-2-4"></a>
### Alternate Key

**Simplest Definition:** An alternate key is a candidate key not selected as the primary key.

**How to Explain in an Interview:** An alternate key preserves another legitimate way to identify an entity, such as a customer number alongside a numeric primary key. I enforce it with NOT NULL and UNIQUE rather than trusting an application precheck. That precheck can race when two writers both see no existing row. Alternate business identifiers may be convenient for imports or APIs, but I consider whether they can change and how references would be affected. A merely indexed nonunique column is not an alternate key, even if current data happens to be distinct.

**Real-World Analogy or Example:** External systems submit a customer number, and the database resolves it to the internal customer ID.

**Implementation Details:**

```sql
DECLARE @CustomerNumber varchar(20)='C-001';
SELECT c.CustomerId,c.CustomerName
FROM dbo.StudyNotesCustomer AS c
WHERE c.CustomerNumber=@CustomerNumber;
```

The fixture's nonnullable UNIQUE customer number guarantees at most one match. No match is still possible; a lookup result must not be treated as proof that an external identifier always exists.

<a id="s7-2-5"></a>
### Composite Key

**Simplest Definition:** A composite key identifies a row using two or more columns together.

**How to Explain in an Interview:** Composite keys are natural when identity belongs to a scope, such as line number within an order or employee number within a tenant. The full combination is unique, but individual components can repeat. Every referencing relationship and identity join must preserve all required components. Column order affects supporting index access patterns even when the uniqueness rule concerns the same attribute set. I also look for partial dependencies: an order's date depends on order ID alone and should not be repeated as a line-specific attribute in a normalized line table.

**Real-World Analogy or Example:** Line 1 on order 10 and line 1 on order 12 are different identities.

**Implementation Details:**

```sql
DECLARE @SelectedLine TABLE (
    OrderId int NOT NULL,
    LineNo int NOT NULL,
    PRIMARY KEY (OrderId,LineNo)
);
INSERT @SelectedLine VALUES (10,2);
SELECT l.OrderId,l.LineNo,l.ProductCode,l.Quantity
FROM dbo.StudyNotesLine AS l
JOIN @SelectedLine AS s
  ON s.OrderId=l.OrderId AND s.LineNo=l.LineNo;
```

Omitting `LineNo` returns every line of selected orders, changing grain. An `(OrderId,LineNo)` index typically supports order-prefix searches better than searches only by line number.

<a id="s7-2-6"></a>
### Natural Key

**Simplest Definition:** A natural key is an identifier with meaning in the business domain.

**How to Explain in an Interview:** A natural key can make records recognizable and prevent duplicate domain identities without an extra lookup. Its risks are mutability, width, collation rules, and scope: a product code may be unique only within one supplier, and an email address may change or be shared. I verify the business guarantee before treating an attribute as a key. Even when I choose a surrogate primary key, I keep a suitable natural candidate key unique so the technical identifier does not permit duplicate real-world entities.

**Real-World Analogy or Example:** A supplier's catalog number identifies a product only together with that supplier.

**Implementation Details:**

```sql
DECLARE @Catalog TABLE (
    SupplierId int NOT NULL,
    CatalogNumber varchar(30) NOT NULL,
    ProductName nvarchar(60) NOT NULL,
    PRIMARY KEY (SupplierId,CatalogNumber)
);
INSERT @Catalog VALUES
 (1,'A-10',N'Blue pen'),(2,'A-10',N'Red notebook');
SELECT ProductName FROM @Catalog
WHERE SupplierId=1 AND CatalogNumber='A-10';
```

The catalog number is scoped, so it is not globally unique. Code comparison follows the chosen SQL Server collation; normalize and document case/spacing policy deliberately.

<a id="s7-2-7"></a>
### Surrogate Key

**Simplest Definition:** A surrogate key is a generated technical identifier without intrinsic business meaning.

**How to Explain in an Interview:** A surrogate key separates database identity from changeable business attributes and often keeps references compact. SQL Server IDENTITY can generate numeric values, but identity generation is not itself a uniqueness constraint and values can have gaps. I still declare a primary key and preserve any business candidate keys with UNIQUE rules. Generated IDs also do not prove creation order or authorization. Sequential numeric and random GUID choices have different storage, distribution, and indexing trade-offs, so I choose them for workload needs rather than assuming one strategy is universally best.

**Real-World Analogy or Example:** A subscription keeps the same internal ID even when its external account code changes.

**Implementation Details:**

```sql
DECLARE @Subscription TABLE (
    SubscriptionId bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    AccountCode varchar(30) NOT NULL UNIQUE
);
INSERT @Subscription (AccountCode)
OUTPUT inserted.SubscriptionId,inserted.AccountCode
VALUES ('AC-100'),('AC-101');
```

OUTPUT returns generated IDs with their business values; do not assume returned row order. Gaps after failed or rolled-back inserts are normal, so IDENTITY is unsuitable for legally gapless numbering by itself.

---

<a id="s7-3"></a>
## 7.3 Table Relationships

**Simplest Definition:** Table relationships specify the permitted references and cardinalities between entity rows.

**How to Explain in an Interview:** I model relationships using foreign keys plus the uniqueness and nullability rules that define cardinality. A required child foreign key gives each child one parent but does not require each parent to have a child. Adding uniqueness to that foreign key limits the parent to at most one child. Many-to-many relationships need a junction entity whose pair is usually unique. Those schema guarantees influence join multiplicity and aggregation, so I use them to predict report row counts rather than assuming a join preserves one row per entity.

**Real-World Analogy or Example:** Customers have optional profiles, multiple orders, and multiple tags through an assignment table.

**Implementation Details:**

```sql
SELECT c.CustomerId,COUNT(o.OrderId) AS Orders
FROM dbo.StudyNotesCustomer AS c
LEFT JOIN dbo.StudyNotesOrders AS o ON o.CustomerId=c.CustomerId
GROUP BY c.CustomerId;
```

Cy has zero orders. `COUNT(*)` would count the left-join placeholder and report one. Joining tags into this same aggregate without preaggregation would multiply order rows for customers with several tags.

| Relationship | Enforcement pattern |
|---|---|
| One-to-zero-or-one | Child FK also UNIQUE or PK |
| One-to-many | Nonunique child FK |
| Many-to-many | Junction with two FKs and unique pair |

<a id="s7-3-1"></a>
### One-to-One

**Simplest Definition:** A one-to-one relationship allows at most one matching row on each side.

**How to Explain in an Interview:** A common implementation uses a dependent table whose primary key is also a foreign key to the principal table. That guarantees each profile belongs to one customer and each customer has at most one profile. It does not force every customer to have a profile, so the precise relationship is often one-to-zero-or-one. Requiring both rows at all times needs additional lifecycle design; sometimes a single table is simpler. I split tables when optionality, access control, or independent storage concerns justify the extra relationship.

**Real-World Analogy or Example:** A customer may have one extended biography record, while basic customers need no profile row.

**Implementation Details:**

```sql
SELECT c.CustomerId,c.CustomerName,p.Biography,
       CASE WHEN p.CustomerId IS NULL THEN 'Absent'
            ELSE 'Present' END AS ProfileState
FROM dbo.StudyNotesCustomer AS c
LEFT JOIN dbo.StudyNotesProfile AS p ON p.CustomerId=c.CustomerId;
```

The profile's shared PK/FK enforces the maximum cardinality. Check its nonnullable key, not nullable biography, to detect absence. A profile can exist with an unknown biography.

<a id="s7-3-2"></a>
### One-to-Many

**Simplest Definition:** One parent row can be referenced by multiple child rows, while each populated child reference identifies one parent.

**How to Explain in an Interview:** One-to-many is usually implemented by a foreign key on the many side without a unique constraint on that reference. Making the child reference NOT NULL means every child needs a parent, but parents can still have zero children. Joining at child grain legitimately repeats parent data. For parent summaries, I group at the parent key and count a nonnullable child key after a left join. I keep row filters in WHERE or ON according to preservation needs and aggregate thresholds in HAVING.

**Real-World Analogy or Example:** Ada has two orders, Ben has one, and Cy has none; all remain valid customers.

**Implementation Details:**

```sql
SELECT c.CustomerId,COUNT(o.OrderId) AS Orders,SUM(o.Amount) AS Total
FROM dbo.StudyNotesCustomer AS c
LEFT JOIN dbo.StudyNotesOrders AS o
  ON o.CustomerId=c.CustomerId AND o.Status='Open'
GROUP BY c.CustomerId
HAVING COUNT(o.OrderId)>=2;
```

Only Ada qualifies. SUM ignores the unknown amount and yields 100. A group with no known amount yields NULL; replace it with zero only if that is the intended reporting policy.

<a id="s7-3-3"></a>
### Many-to-Many

**Simplest Definition:** Many-to-many relationships allow several rows on each side to relate through a junction table.

**How to Explain in an Interview:** I implement many-to-many with a junction table containing foreign keys to both entities and a unique pair, often a composite primary key. This prevents duplicate assignments while allowing either entity to participate in many relationships. Attributes that describe the association, such as enrollment date, belong on the junction. Queries across several many-valued relationships can multiply rows, so I use EXISTS for simple membership and preaggregate independent collections before combining totals. An additional surrogate junction ID does not remove the need for pair uniqueness.

**Real-World Analogy or Example:** Ada has Wholesale and Newsletter tags; Newsletter also belongs to Ben.

**Implementation Details:**

```sql
SELECT c.CustomerName,t.TagName
FROM dbo.StudyNotesCustomer AS c
JOIN dbo.StudyNotesCustomerTag AS ct ON ct.CustomerId=c.CustomerId
JOIN dbo.StudyNotesTag AS t ON t.TagId=ct.TagId
ORDER BY c.CustomerId,t.TagId;
```

The pair PK prevents assigning the same tag twice to a customer. If reverse tag-to-customer lookups dominate, evaluate an additional `(TagId,CustomerId)` index; the primary key starts with customer.

<a id="s7-3-4"></a>
### Referential Integrity

**Simplest Definition:** Referential integrity ensures child references remain consistent with existing parent identities during data changes.

**How to Explain in an Interview:** Referential integrity is an ongoing write-time guarantee, not just a query that currently finds no orphans. Foreign keys reject invalid references and, by default, block parent changes that would leave children orphaned. I choose cascade, set-null, or explicit lifecycle operations according to ownership and retention requirements, not convenience. SQL Server constraints must remain enabled and trusted for their full role, and creation against existing data requires validation. Application checks still improve error messages, but they cannot replace database enforcement under concurrent writes.

**Real-World Analogy or Example:** An order cannot outlive its required customer reference unless the model explicitly supports a different retention strategy.

**Implementation Details:**

```sql
SELECT o.OrderId,o.CustomerId
FROM dbo.StudyNotesOrders AS o
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.StudyNotesCustomer AS c
    WHERE c.CustomerId=o.CustomerId
);
SELECT fk.name,fk.delete_referential_action_desc,
       fk.update_referential_action_desc,
       fk.is_disabled,fk.is_not_trusted
FROM sys.foreign_keys AS fk
WHERE fk.parent_object_id=OBJECT_ID(N'dbo.StudyNotesOrders');
```

The diagnostic should find no orphans; it is not a race-safe enforcement substitute. The fixture uses default NO ACTION behavior and nonnullable references. No destructive cascade operation is demonstrated.
