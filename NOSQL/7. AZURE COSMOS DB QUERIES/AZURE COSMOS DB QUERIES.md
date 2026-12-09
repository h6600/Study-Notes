Notes are prepared by Harshal Dhake

<pre>
<a href="#n7">7. AZURE COSMOS DB QUERIES</a>
│   │
│   ├── <a href="#n7-1">7.1 Cosmos DB for NoSQL Query Language</a>
│   │   ├── <a href="#n7-1-1">SELECT</a>
│   │   ├── <a href="#n7-1-2">SELECT *</a>
│   │   ├── <a href="#n7-1-3">SELECT VALUE</a>
│   │   ├── <a href="#n7-1-4">FROM</a>
│   │   ├── <a href="#n7-1-5">WHERE</a>
│   │   ├── <a href="#n7-1-6">DISTINCT</a>
│   │   ├── <a href="#n7-1-7">ORDER BY</a>
│   │   ├── <a href="#n7-1-8">TOP</a>
│   │   └── <a href="#n7-1-9">OFFSET LIMIT</a>
│   │
│   ├── <a href="#n7-2">7.2 Filtering and Operators</a>
│   │   ├── <a href="#n7-2-1">AND</a>
│   │   ├── <a href="#n7-2-2">OR</a>
│   │   ├── <a href="#n7-2-3">NOT</a>
│   │   ├── <a href="#n7-2-4">IN</a>
│   │   ├── <a href="#n7-2-5">BETWEEN</a>
│   │   ├── <a href="#n7-2-6">IS_DEFINED()</a>
│   │   ├── <a href="#n7-2-7">IS_NULL()</a>
│   │   ├── <a href="#n7-2-8">ARRAY_CONTAINS()</a>
│   │   └── <a href="#n7-2-9">CONTAINS()</a>
│   │
│   ├── <a href="#n7-3">7.3 JSON and Array Queries</a>
│   │   ├── <a href="#n7-3-1">Nested Object Queries</a>
│   │   ├── <a href="#n7-3-2">Array Access</a>
│   │   ├── <a href="#n7-3-3">JOIN within Documents</a>
│   │   ├── <a href="#n7-3-4">EXISTS</a>
│   │   ├── <a href="#n7-3-5">ARRAY_CONTAINS()</a>
│   │   ├── <a href="#n7-3-6">ARRAY_LENGTH()</a>
│   │   └── <a href="#n7-3-7">Subqueries</a>
│   │
│   ├── <a href="#n7-4">7.4 Aggregation</a>
│   │   ├── <a href="#n7-4-1">COUNT()</a>
│   │   ├── <a href="#n7-4-2">SUM()</a>
│   │   ├── <a href="#n7-4-3">AVG()</a>
│   │   ├── <a href="#n7-4-4">MIN()</a>
│   │   ├── <a href="#n7-4-5">MAX()</a>
│   │   ├── <a href="#n7-4-6">GROUP BY</a>
│   │   └── <a href="#n7-4-7">Aggregate Subqueries</a>
│   │
│   └── <a href="#n7-5">7.5 Advanced Queries</a>
│       ├── <a href="#n7-5-1">Correlated Subqueries</a>
│       ├── <a href="#n7-5-2">EXISTS Subqueries</a>
│       ├── <a href="#n7-5-3">ARRAY Expressions</a>
│       ├── <a href="#n7-5-4">JOIN with Arrays</a>
│       ├── <a href="#n7-5-5">User-Defined Functions</a>
│       ├── <a href="#n7-5-6">Query Parameters</a>
│       └── <a href="#n7-5-7">Query Performance</a>
│
</pre>

> **Scope:** Read-only Cosmos DB **for NoSQL** examples, not MongoDB queries or T-SQL. No live data was inspected or queried. This chapter declares a synthetic teaching schema; adapt to an inspected real schema before running against another container.
>
> Examples are independent. Parameterized queries require the named values to be supplied by an SDK or query tool. `tenantId` is an exact, case-sensitive routing identifier; human-facing name searches explicitly choose case-insensitive comparison. The selected container is `orders`, partitioned on `/tenantId`.

<a id="n7"></a>
# 7. AZURE COSMOS DB QUERIES

**Simplest Definition:** Cosmos NoSQL queries read and reshape JSON items using a SQL-like SELECT language.

**How to Explain in an Interview:** I begin with the actual document shape, then choose the smallest query that answers the question. I distinguish item projections, scalar VALUE results, array expansion, and aggregates because they return different shapes. Tenant routing, indexes, and pagination determine cost and scalability as much as syntax does. The language is not a relational SQL engine: JOIN expands arrays inside an item and writes use item APIs. The trade-off is flexible JSON querying versus service-specific semantics that need explicit testing.

**Real-World Analogy or Example:** A document search desk can return full folders, selected fields, or summaries, but each request has a different result format and cost.

**Implementation Details:** Shared synthetic document; `discount` is nullable and optional across documents. `contactPhone` is another declared optional string and is absent in this example.

```json
{
  "id": "order-42",
  "tenantId": "demo",
  "name": "Office starter pack",
  "category": "office",
  "status": "open",
  "total": 100,
  "isActive": true,
  "discount": null,
  "createdAt": "2026-12-08T10:00:00Z",
  "shipping": { "city": "Pune" },
  "tags": ["priority", "gift"],
  "items": [
    { "sku": "pen", "quantity": 2, "price": 10 },
    { "sku": "book", "quantity": 1, "price": 80 }
  ]
}
```

```mermaid
flowchart LR
    I[Items in selected container] --> F[Filter by tenant and predicates]
    F --> A[Optional array expansion]
    A --> P[Project fields or aggregate]
    P --> O[Order and page where supported]
    O --> R[Inspect shape, RU, and continuation]
```

---

<a id="n7-1"></a>
## 7.1 Cosmos DB for NoSQL Query Language

**Simplest Definition:** This language filters and projects JSON values from one selected NoSQL container.

**How to Explain in an Interview:** I describe it as SQL-like rather than SQL-compatible. SELECT, WHERE, ORDER BY, and aggregate functions are familiar, but the data model includes missing properties and nested arrays. There are no general cross-container relational joins or SQL write statements. A valid query must also return the shape that the SDK model expects. The trade-off is expressive document access versus the need to learn its actual semantics, parameter binding, and indexing requirements instead of copying a SQL Server query unchanged.

**Real-World Analogy or Example:** Two languages may share familiar words while using different grammar.

**Implementation Details:** Supply `@tenant = "demo"` through the query caller.

```sql
SELECT c.id, c.status
FROM c
WHERE c.tenantId = @tenant
```

The alias `c` refers to items in the already selected container.

<a id="n7-1-1"></a>
### SELECT

**Simplest Definition:** SELECT chooses the values returned for each matching input.

**How to Explain in an Interview:** I use an explicit projection when the caller needs only a few fields. It clarifies the API contract and reduces response payload, although it does not guarantee a fixed RU saving. Expressions can create output aliases, but their names and shape must match the deserialization target. The trade-off is a deliberately maintained result contract versus returning every property accidentally. I also remember that projecting an undefined property can omit it rather than turning it into an explicit null value.

**Real-World Analogy or Example:** Request only order number and status from a filing clerk rather than photocopying the entire folder.

**Implementation Details:**

```sql
SELECT c.id AS orderId, c.status AS orderStatus
FROM c
WHERE c.tenantId = "demo"
```

Rows are objects with `orderId` and `orderStatus`, not full order documents.

<a id="n7-1-2"></a>
### SELECT *

**Simplest Definition:** SELECT * returns the full item for each match.

**How to Explain in an Interview:** I use full-document queries for inspection or when a bounded operation genuinely needs the complete item. They can expose unnecessary fields and increase payload size, so they are not my default for list screens. SELECT star is valid with a single input alias, not an array JOIN that introduces multiple aliases. The trade-off is convenience versus contract control and response size. Even a query returning one known ID remains a query; the point-read API is preferable when the full key is known.

**Real-World Analogy or Example:** Taking the whole folder is useful for an audit, but excessive for checking one status.

**Implementation Details:**

```sql
SELECT TOP 5 *
FROM c
WHERE c.tenantId = "demo"
```

TOP bounds results, not necessarily every unit of work required to find them.

<a id="n7-1-3"></a>
### SELECT VALUE

**Simplest Definition:** SELECT VALUE returns an expression directly instead of wrapping it as an ordinary projected property.

**How to Explain in an Interview:** I use VALUE for scalar streams, arrays, object expressions, and scalar aggregates when the caller wants that exact value shape. SELECT c.status returns objects with a status field, whereas SELECT VALUE c.status returns strings. This matters when choosing an SDK result type. The trade-off is a cleaner result versus a different contract that must be understood explicitly. I do not combine VALUE with an AS alias, because the whole expression is already the returned value.

**Real-World Analogy or Example:** Ask for a list of names rather than a list of forms each containing a name box.

**Implementation Details:**

```sql
SELECT VALUE c.status
FROM c
WHERE c.tenantId = "demo"
```

An SDK caller should read strings rather than deserialize these results into an order model.

<a id="n7-1-4"></a>
### FROM

**Simplest Definition:** FROM defines the item or array sources and aliases used by a query.

**How to Explain in an Interview:** In a normal container query, FROM introduces the alias for items in the selected container. Array iteration introduces a new alias for each element. I qualify properties so their source is clear and do not assume naming another source performs a relational cross-container lookup. The trade-off is flexible JSON traversal versus explicit scope rules. Understanding which alias represents the outer item and which represents an array element prevents both wrong projections and accidental row multiplication.

**Real-World Analogy or Example:** Label the folder and the line item separately before asking questions about either.

**Implementation Details:**

```sql
SELECT o.id, o.total
FROM orders o
WHERE o.tenantId = "demo"
```

The container is selected by the request; this is not a database-wide SQL table resolver.

<a id="n7-1-5"></a>
### WHERE

**Simplest Definition:** WHERE keeps inputs whose condition evaluates to true.

**How to Explain in an Interview:** I use WHERE to express the business selection and include the tenant boundary where appropriate. JSON values can be missing or have unexpected types, so I avoid assuming SQL null behavior. Conditions that are false, null, or undefined do not qualify as true matches. The trade-off is expressive filtering versus the cost of evaluating it across too much data. I use parameters for untrusted values and inspect indexing and partition routing rather than just rearranging predicate text.

**Real-World Analogy or Example:** A clerk keeps only forms that meet the stated rules, not forms whose answer is unknown.

**Implementation Details:**

```sql
SELECT c.id, c.total
FROM c
WHERE c.tenantId = "demo" AND c.total >= 100
```

Validate expected number types when ingesting documents instead of normalizing a mixed schema in every query.

<a id="n7-1-6"></a>
### DISTINCT

**Simplest Definition:** DISTINCT removes duplicate projected values or rows.

**How to Explain in an Interview:** I use DISTINCT when uniqueness belongs in the database result rather than fetching all duplicates and removing them in application memory. The projection determines uniqueness: distinct categories differ from distinct category-and-status objects. For a scalar list, DISTINCT VALUE is the natural shape. The trade-off is extra query work and pagination constraints compared with a simple stream. I do not assume COUNT DISTINCT syntax from relational SQL is supported, and I check continuation support for the exact query shape.

**Real-World Analogy or Example:** Produce one entry per category, not one repeated category label per order.

**Implementation Details:**

```sql
SELECT DISTINCT VALUE c.category
FROM c
WHERE c.tenantId = "demo"
```

Adding another projected field changes what counts as a duplicate.

<a id="n7-1-7"></a>
### ORDER BY

**Simplest Definition:** ORDER BY requests a defined sort order for query results.

**How to Explain in an Interview:** Without ORDER BY I do not rely on returned order, even if a small test appears stable. A single-property sort uses an appropriate range index, while multiple sort properties require a matching composite index. Ties need deliberate handling if the consumer expects deterministic ordering. The trade-off is predictable presentation versus indexing and execution work. I sort by actual document paths, not a projected alias or aggregate result, and I verify that pagination preserves the intended query definition.

**Real-World Analogy or Example:** A clerk must be asked to sort invoices by date; shelf retrieval order is not a contract.

**Implementation Details:**

```sql
SELECT c.id, c.createdAt
FROM c
WHERE c.tenantId = "demo"
ORDER BY c.createdAt DESC
```

Dates use a consistent UTC ISO representation. Equal timestamps remain tied unless another supported sort key is added.

<a id="n7-1-8"></a>
### TOP

**Simplest Definition:** TOP limits the number of results a query returns.

**How to Explain in an Interview:** I combine TOP with ORDER BY when the requirement is the newest, cheapest, or highest-ranked few items. TOP without ordering means an arbitrary qualifying subset, not the latest records. It limits output but does not make an expensive filter or cross-partition operation free. The trade-off is bounded results versus possibly incomplete information by design. I keep limit values small and validated and avoid assuming that returning five rows means the database examined only five items.

**Real-World Analogy or Example:** Asking for five receipts is different from asking for the five newest receipts.

**Implementation Details:**

```sql
SELECT TOP 5 c.id, c.total, c.createdAt
FROM c
WHERE c.tenantId = "demo"
ORDER BY c.createdAt DESC
```

These notes use literal TOP limits for transparent teaching examples.

<a id="n7-1-9"></a>
### OFFSET LIMIT

**Simplest Definition:** OFFSET skips a number of results and LIMIT bounds how many following results are returned.

**How to Explain in an Interview:** OFFSET LIMIT can support shallow, numbered pages when random page access is truly required. Both clauses belong together, and an explicit sort is needed for meaningful ordering. Large offsets repeatedly process skipped results, so I prefer continuation tokens for deep sequential paging. The trade-off is familiar page numbers versus increasing cost and sensitivity to changing data. It is not a snapshot of a mutable container, and a small limit does not remove the work implied by a large offset.

**Real-World Analogy or Example:** Recounting the first thousand tickets every time you want the next twenty is wasteful.

**Implementation Details:**

```sql
SELECT c.id, c.createdAt
FROM c
WHERE c.tenantId = "demo"
ORDER BY c.createdAt DESC
OFFSET 0 LIMIT 20
```

Use the SDK's opaque continuation token for subsequent sequential pages where supported.

---

<a id="n7-2"></a>
## 7.2 Filtering and Operators

**Simplest Definition:** Operators combine conditions and test document values.

**How to Explain in an Interview:** I reason about both truth and type when filtering JSON. Logical operators combine conditions, membership operators test sets or arrays, and definition/null checks distinguish optional fields. I use parentheses whenever mixed operators might be misread. The trade-off is concise expressions versus accidental semantic differences from relational SQL, especially for missing values. Predicate order in the text does not force execution order, so I optimize the access pattern and indexes rather than putting the supposedly cheapest condition first and hoping.

**Real-World Analogy or Example:** Eligibility rules must specify whether every condition is required, any one condition is enough, or a missing answer needs special treatment.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo"
  AND (c.status = "open" OR c.status = "pending")
```

<a id="n7-2-1"></a>
### AND

**Simplest Definition:** AND requires both conditions to be true.

**How to Explain in an Interview:** I use AND to narrow a result to items satisfying all required conditions, such as a tenant and an order state. This is especially important when a tenant condition must apply to the entire business filter. JSON values still follow the language's truth and type rules, so an undefined property is not automatically a valid match. The trade-off is selectivity versus writing an expression whose grouping remains obvious. The optimizer, not the written order of conditions, chooses execution details.

**Real-World Analogy or Example:** A visitor must have both a valid ticket and the correct event date.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo" AND c.isActive = true
```

Tenant filtering complements, but does not replace, server-side authorization.

<a id="n7-2-2"></a>
### OR

**Simplest Definition:** OR accepts inputs when at least one alternative condition is true.

**How to Explain in an Interview:** OR expresses alternatives such as open or pending status. I group those alternatives before combining them with tenant restrictions so one branch cannot accidentally bypass the intended scope. The trade-off is concise selection versus potentially broader work and subtle precedence mistakes. I test each branch and the missing-field cases, and I consider an IN list for equality alternatives on one property. An OR expression is not an excuse to omit the partitioning strategy or authorization boundary.

**Real-World Analogy or Example:** A shop accepts either a voucher or cash, but the purchase must still belong to that customer.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo"
  AND (c.total > 200 OR c.status = "open")
```

Parentheses make the intended scope explicit.

<a id="n7-2-3"></a>
### NOT

**Simplest Definition:** NOT negates a boolean condition.

**How to Explain in an Interview:** I use NOT for a deliberate exclusion, but I distinguish false from missing or undefined data. Negating a condition on an absent property does not necessarily mean the document becomes a match. If missing values should be included, I state that explicitly with IS_DEFINED. The trade-off is short syntax versus a filter that silently excludes documents whose schema differs. I also check whether a positive, indexed condition better expresses the requirement and gives a more selective access pattern.

**Real-World Analogy or Example:** Not being marked approved is different from having been explicitly rejected.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo" AND NOT (c.status = "closed")
```

An item without `status` needs an explicit missing-property policy.

<a id="n7-2-4"></a>
### IN

**Simplest Definition:** IN tests whether a value equals one of a specified set of alternatives.

**How to Explain in an Interview:** I use IN for a short set of equality conditions on the same property. It is not the same as searching elements inside an array property, where ARRAY_CONTAINS or array iteration is appropriate. Comparison still respects value types and case, so strings and numbers are not interchangeable. The trade-off is readable membership filtering versus the need to bind or construct the set safely. I avoid interpolating unchecked input into a query or emitting an empty IN list.

**Real-World Analogy or Example:** Check whether a destination is one of the approved cities.

**Implementation Details:**

```sql
SELECT c.id, c.status
FROM c
WHERE c.tenantId = "demo" AND c.status IN ("open", "pending")
```

Validate bounded lists and parameterize their values in application code.

<a id="n7-2-5"></a>
### BETWEEN

**Simplest Definition:** BETWEEN tests an inclusive lower and upper range.

**How to Explain in an Interview:** I use BETWEEN when both endpoints should be included, such as a total between one hundred and two hundred. For time windows I often prefer a half-open range so adjacent windows do not double-count the boundary. I keep types consistent and group the range expression when adding other logical conditions. The trade-off is compact syntax versus ambiguity about inclusive boundaries. A range query still needs appropriate indexing and partition routing; changing the spelling does not automatically make it efficient.

**Real-World Analogy or Example:** A height range including both marked endpoints differs from one that excludes the upper mark.

**Implementation Details:**

```sql
SELECT c.id, c.total
FROM c
WHERE (c.total BETWEEN 100 AND 200)
  AND c.tenantId = "demo"
```

The parentheses make the range's AND distinct from the surrounding boolean AND.

<a id="n7-2-6"></a>
### IS_DEFINED()

**Simplest Definition:** IS_DEFINED tests whether a property or expression exists rather than being undefined.

**How to Explain in an Interview:** I use IS_DEFINED when schema evolution makes a field optional. An explicit null value is still defined, so this check answers a different question from IS_NULL. That distinction matters for migrations, validation, and reports on incomplete documents. The trade-off is supporting flexible schemas versus having to define what missing means to the application. I do not replace missing data with an arbitrary success value unless that default is a deliberate and documented business rule.

**Real-World Analogy or Example:** A form can contain an empty answer box or omit the box entirely.

**Implementation Details:** `contactPhone` is declared optional in the teaching schema.

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo" AND NOT IS_DEFINED(c.contactPhone)
```

An explicit `contactPhone: null` does not match this missing-property condition.

<a id="n7-2-7"></a>
### IS_NULL()

**Simplest Definition:** IS_NULL identifies an explicitly stored JSON null value.

**How to Explain in an Interview:** I use IS_NULL when null has a specific meaning, such as a known absence of a discount. It is different from a property that has never been written. When the requirement includes both, I combine IS_NULL with NOT IS_DEFINED explicitly. The trade-off is an expressive flexible document model versus more careful predicates. I do not assume relational IS NULL syntax or three-valued logic maps exactly to every JSON case in Cosmos queries.

**Real-World Analogy or Example:** A checked box saying no discount is different from a form that never asked about discounts.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo"
  AND (IS_NULL(c.discount) OR NOT IS_DEFINED(c.discount))
```

The fixture's explicit `discount: null` matches.

<a id="n7-2-8"></a>
### ARRAY_CONTAINS()

**Simplest Definition:** ARRAY_CONTAINS checks whether an array includes a matching value.

**How to Explain in an Interview:** For a scalar tag list, ARRAY_CONTAINS expresses membership directly without multiplying rows through a JOIN. I distinguish that from string CONTAINS, which searches text. Matching values still have types and string case, so I normalize identifiers deliberately rather than assuming fuzzy search. The trade-off is a simple boolean predicate versus less expressiveness for complex conditions across element properties. For those conditions I use EXISTS over the array and compare the required properties explicitly.

**Real-World Analogy or Example:** Check whether the gift label is among a parcel's labels.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo" AND ARRAY_CONTAINS(c.tags, "gift")
```

This returns an outer item once regardless of how many elements might match.

<a id="n7-2-9"></a>
### CONTAINS()

**Simplest Definition:** CONTAINS tests whether one string includes a substring.

**How to Explain in an Interview:** I use CONTAINS for substring matching, with an explicit case-insensitive argument when that matches the user-facing search requirement. It is not array membership or a full-text relevance engine. Broad substring searches can be expensive even when valid, so I scope them by tenant and inspect query metrics. The trade-off is convenient text matching versus selectivity and cost. I avoid wrapping every stored value in LOWER as a substitute for understanding the function's case behavior and indexing implications.

**Real-World Analogy or Example:** Find labels whose text contains office, rather than labels equal to the whole word.

**Implementation Details:**

```sql
SELECT c.id, c.name
FROM c
WHERE c.tenantId = "demo" AND CONTAINS(c.name, "office", true)
```

Use supported full-text features with their prerequisites when relevance-ranked search is actually required.

---

<a id="n7-3"></a>
## 7.3 JSON and Array Queries

**Simplest Definition:** JSON queries navigate objects and inspect or expand arrays inside documents.

**How to Explain in an Interview:** I separate object navigation from array traversal. An address has one city property, but a list of order lines needs iteration, membership checks, or an array expression. A JOIN can multiply one document into several rows, while EXISTS keeps a boolean condition on the outer item. The trade-off is expressiveness versus result cardinality and processing cost. I choose the operator from the required output shape rather than writing a JOIN whenever a nested value appears.

**Real-World Analogy or Example:** Reading the address on an invoice differs from examining every line item on that invoice.

**Implementation Details:**

```sql
SELECT c.id, c.shipping.city,
       ARRAY_LENGTH(c.items) AS lineCount
FROM c
WHERE c.tenantId = "demo"
```

<a id="n7-3-1"></a>
### Nested Object Queries

**Simplest Definition:** Nested object queries address properties inside another JSON object.

**How to Explain in an Interview:** I use a full property path such as shipping.city to filter an embedded object. Property names and casing are part of the stored schema, and an absent parent or child requires deliberate missing-value handling. Bracket notation is available for special property names. The trade-off is convenient locality versus coupling to document shape. I do not use the same dotted path to pretend an array has one shared child property; array elements require their own traversal semantics.

**Real-World Analogy or Example:** Read the city box inside an invoice's shipping-address section.

**Implementation Details:**

```sql
SELECT c.id, c.shipping.city
FROM c
WHERE c.tenantId = "demo"
  AND StringEquals(c.shipping.city, "pune", true)
```

Case-insensitive human city matching does not imply case-insensitive tenant identifiers.

<a id="n7-3-2"></a>
### Array Access

**Simplest Definition:** Array access retrieves a value at a zero-based array position.

**How to Explain in an Interview:** Indexed access is useful when position itself has meaning, such as the first entry in a deliberately ordered list. It does not search the array for an arbitrary matching element, and an empty array has no element at zero. The trade-off is direct access versus assumptions about length and ordering. I use ARRAY_LENGTH or appropriate type checks where the schema permits empty or missing arrays, and I avoid using one sample document's array length as a permanent contract.

**Real-World Analogy or Example:** The first line on a receipt is a position, not necessarily the most expensive product.

**Implementation Details:**

```sql
SELECT c.id, c.items[0].sku AS firstSku
FROM c
WHERE c.tenantId = "demo" AND ARRAY_LENGTH(c.items) > 0
```

For any matching line, use EXISTS or array iteration instead.

<a id="n7-3-3"></a>
### JOIN within Documents

**Simplest Definition:** A Cosmos NoSQL JOIN expands an array from the current item into rows.

**How to Explain in an Interview:** This JOIN is a self-join within the JSON item, not a relational join between arbitrary containers. Each matching array element can produce an output row alongside outer fields. With several arrays, combinations can multiply rapidly. The trade-off is useful line-level output versus increased cardinality and cost. I project explicit aliases because SELECT star is not valid across multiple inputs, and I use EXISTS instead when I only need to know whether any element qualifies.

**Real-World Analogy or Example:** Turn one invoice with two lines into two report rows carrying the same invoice number.

**Implementation Details:**

```sql
SELECT c.id, line.sku, line.quantity
FROM c
JOIN line IN c.items
WHERE c.tenantId = "demo"
```

The fixture produces two rows, not two stored order items.

<a id="n7-3-4"></a>
### EXISTS

**Simplest Definition:** EXISTS tests whether a subquery produces at least one result.

**How to Explain in an Interview:** I use EXISTS to filter outer documents based on matching array elements without returning one row per element. It is useful when several predicates must apply to the same line item. The result depends on whether the subquery emits a value, so SELECT VALUE 1 is a clear choice for existence checks. The trade-off is a slightly longer expression versus avoiding accidental duplicate outer rows and making the intended membership condition more expressive.

**Real-World Analogy or Example:** Keep an invoice if it contains at least one qualifying product, regardless of how many qualify.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo"
  AND EXISTS (
    SELECT VALUE 1 FROM line IN c.items WHERE line.quantity >= 2
  )
```

All line predicates inside this subquery refer to the same element.

<a id="n7-3-5"></a>
### ARRAY_CONTAINS()

**Simplest Definition:** For arrays of objects, ARRAY_CONTAINS can test a complete object or an explicitly requested partial object match.

**How to Explain in an Interview:** I distinguish scalar membership from object matching. The optional third argument enables partial object matching, so an object containing a requested SKU can match even when it also contains quantity and price. Without that choice, expecting a partial object to match can produce surprising results. The trade-off is compact membership syntax versus limited compound logic. When the condition includes ranges or several relationships, EXISTS is often clearer and makes element-level predicates explicit.

**Real-World Analogy or Example:** Find a line containing a SKU without requiring every other field on that line to equal a smaller template.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo"
  AND ARRAY_CONTAINS(c.items, { "sku": "pen" }, true)
```

The `true` selects partial object matching; it is not a case-insensitivity flag.

<a id="n7-3-6"></a>
### ARRAY_LENGTH()

**Simplest Definition:** ARRAY_LENGTH returns the number of elements in an array.

**How to Explain in an Interview:** I use ARRAY_LENGTH for a document's array size, such as the number of order lines. That is different from COUNT, which aggregates query input rows. A line count is also different from summing the quantities inside those lines. The trade-off is simple derived information versus possible scan work when using a computed length as a broad filter. I validate array types and consider a maintained count only when a measured access pattern justifies the extra consistency work.

**Real-World Analogy or Example:** Two receipt lines can represent three physical products if one line has quantity two.

**Implementation Details:**

```sql
SELECT c.id, ARRAY_LENGTH(c.items) AS lineCount
FROM c
WHERE c.tenantId = "demo"
```

The fixture's line count is two, while its total item quantity is three.

<a id="n7-3-7"></a>
### Subqueries

**Simplest Definition:** A subquery computes a nested result within a larger query.

**How to Explain in an Interview:** I use subqueries for related JSON computations such as selecting matching lines or counting an item's elements. Correlated subqueries refer to the current outer document, so their scope is not a global relational join. I verify whether the nested expression returns a scalar, a stream, or an array. The trade-off is expressing work near the data versus added query complexity and execution cost. A nested query is not automatically an optimization; I compare metrics and keep the result shape explicit.

**Real-World Analogy or Example:** For each invoice, run a small check over that invoice's own lines.

**Implementation Details:**

```sql
SELECT c.id,
       (SELECT VALUE COUNT(1) FROM line IN c.items
        WHERE line.quantity >= 2) AS bulkLineCount
FROM c
WHERE c.tenantId = "demo"
```

The scalar aggregate is per outer item.

---

<a id="n7-4"></a>
## 7.4 Aggregation

**Simplest Definition:** Aggregation summarizes several values into counts, totals, averages, or groups.

**How to Explain in an Interview:** I compute summaries in the database when that avoids transferring large raw datasets. I choose the correct input scope: counting documents differs from counting expanded array elements. I also keep property types consistent so missing or invalid values do not produce misleading totals. The trade-off is less network transfer versus database work, especially across many partitions. For recurring analytical reports, a maintained projection or analytical system may be better than repeatedly scanning an operational container.

**Real-World Analogy or Example:** Ask an accountant for the total, rather than shipping every invoice to calculate it on a phone.

**Implementation Details:** Related measures share one filtered query.

```sql
SELECT COUNT(1) AS orderCount, SUM(c.total) AS totalValue,
       AVG(c.total) AS averageValue
FROM c
WHERE c.tenantId = "demo" AND IS_NUMBER(c.total)
```

<a id="n7-4-1"></a>
### COUNT()

**Simplest Definition:** COUNT counts qualifying inputs to an aggregate.

**How to Explain in an Interview:** For a document count I use SELECT VALUE COUNT with a constant expression, which returns a scalar. After an array JOIN, the same aggregate counts expanded rows, not distinct original documents. The trade-off is a concise server-side count versus the RU cost of evaluating all matching inputs. I do not assume the count is free metadata or use unsupported COUNT DISTINCT syntax. I also distinguish an exact operational count from a cached approximation maintained for a high-traffic dashboard.

**Real-World Analogy or Example:** Counting invoices differs from counting every product line printed on them.

**Implementation Details:**

```sql
SELECT VALUE COUNT(1)
FROM c
WHERE c.tenantId = "demo" AND c.status = "open"
```

Use a scalar numeric SDK result type, not an order document.

<a id="n7-4-2"></a>
### SUM()

**Simplest Definition:** SUM adds numeric values across qualifying inputs.

**How to Explain in an Interview:** I use SUM for numeric totals over a defined set, and I ensure the stored type and business units are consistent. Missing, null, or nonnumeric values need deliberate handling rather than relying on an aggregate to repair bad data. Joining arrays can multiply outer amounts, so I check cardinality before summing. The trade-off is efficient server-side aggregation versus accuracy and scan cost. For financial data, representation, rounding, and currency boundaries must be designed outside the mere choice of SUM.

**Real-World Analogy or Example:** Add invoice totals once per invoice, not once for every line joined to that invoice.

**Implementation Details:**

```sql
SELECT VALUE SUM(c.total)
FROM c
WHERE c.tenantId = "demo" AND IS_NUMBER(c.total)
```

The type guard makes exclusion of invalid values explicit; monitor bad documents instead of silently treating them as zero.

<a id="n7-4-3"></a>
### AVG()

**Simplest Definition:** AVG computes an arithmetic mean over numeric inputs.

**How to Explain in an Interview:** I use AVG when the average is actually the required statistic and the input population is clear. A mean can hide outliers and is not the same as a median or p95. I also avoid averaging subgroup averages without weighting their sample counts. The trade-off is a simple summary versus potentially misleading interpretation. For document data I define how missing or nonnumeric values are treated and return the count alongside the average when users need context.

**Real-World Analogy or Example:** The average basket value is meaningful only if we know which baskets and how many were included.

**Implementation Details:**

```sql
SELECT COUNT(1) AS sampleCount, AVG(c.total) AS averageTotal
FROM c
WHERE c.tenantId = "demo" AND IS_NUMBER(c.total)
```

Use a projection model for the object result, not a scalar average model.

<a id="n7-4-4"></a>
### MIN()

**Simplest Definition:** MIN finds the smallest value in a defined set.

**How to Explain in an Interview:** I use MIN for a minimum value, not automatically for the entire document that owns that value. Returning the corresponding item usually needs a separate ordered query or another deliberate strategy. Mixed JSON types can complicate comparisons, so I restrict the input to the expected type. The trade-off is a compact scalar answer versus losing the identity of the source row. I also avoid confusing minimum order value with the oldest order unless the property being compared is actually the timestamp.

**Real-World Analogy or Example:** Knowing the lowest price does not identify which supplier offered it.

**Implementation Details:**

```sql
SELECT VALUE MIN(c.total)
FROM c
WHERE c.tenantId = "demo" AND IS_NUMBER(c.total)
```

For a document, use a bounded ORDER BY on the direct property and handle ties explicitly.

<a id="n7-4-5"></a>
### MAX()

**Simplest Definition:** MAX finds the largest value in a defined set.

**How to Explain in an Interview:** I use MAX for a scalar maximum and avoid assuming that unrelated projected fields automatically come from the same item. If I need the latest document, I order the actual timestamp path and limit the result. The trade-off is simple aggregation versus losing row context and potentially processing a broad set. I restrict types and partition scope and consider whether a maintained maximum is justified only after measuring the repeated query workload and its update-consistency requirements.

**Real-World Analogy or Example:** The highest exam score is one fact; the identity of every student tied for it is another.

**Implementation Details:**

```sql
SELECT VALUE MAX(c.total)
FROM c
WHERE c.tenantId = "demo" AND IS_NUMBER(c.total)
```

Do not order by a SELECT aggregate alias to imitate unsupported relational ranking behavior.

<a id="n7-4-6"></a>
### GROUP BY

**Simplest Definition:** GROUP BY produces a summary for each distinct grouping value or combination.

**How to Explain in an Interview:** I use GROUP BY for reports such as order counts and totals by status. Every nonaggregate projected expression must agree with the grouping. Cosmos NoSQL does not provide the full relational HAVING and aggregate-ordering toolbox, and grouped queries have continuation limitations. The trade-off is useful server-side summaries versus work and state across many groups. I keep cardinality bounded and move recurring large-scale reporting to a projection or analytical path rather than expecting an operational query to solve every dashboard.

**Real-World Analogy or Example:** Sort receipts into status trays, then count and total each tray.

**Implementation Details:**

```sql
SELECT c.status, COUNT(1) AS orderCount, SUM(c.total) AS totalValue
FROM c
WHERE c.tenantId = "demo" AND IS_NUMBER(c.total)
GROUP BY c.status
```

This does not promise groups arrive sorted by `totalValue`.

<a id="n7-4-7"></a>
### Aggregate Subqueries

**Simplest Definition:** Aggregate subqueries summarize a related nested input, such as one document's array.

**How to Explain in an Interview:** I use an aggregate subquery when I need a per-document summary without expanding the outer result into one row per element. For example, summing line quantities differs from summing order totals across the container. I check the result type and behavior for empty or malformed arrays. The trade-off is a concise local calculation versus repeated work when the same derived value is requested constantly. If I persist the summary, I also take responsibility for keeping it correct during concurrent updates.

**Real-World Analogy or Example:** Each invoice gets its own quantity subtotal before the report lists the invoices.

**Implementation Details:**

```sql
SELECT c.id,
       (SELECT VALUE SUM(line.quantity) FROM line IN c.items
        WHERE IS_NUMBER(line.quantity)) AS totalQuantity
FROM c
WHERE c.tenantId = "demo"
```

The fixture produces total quantity three.

---

<a id="n7-5"></a>
## 7.5 Advanced Queries

**Simplest Definition:** Advanced queries combine nested computation, parameters, and measured execution choices for more complex requirements.

**How to Explain in an Interview:** I add query complexity only when it expresses a real access pattern more clearly than a simpler alternative. Correlation, arrays, UDFs, and parameters each solve different problems. I verify output shape, selectivity, partition routing, and index support before calling a query production-ready. The trade-off is expressive server-side work versus maintainability and cost. A more sophisticated query is not inherently faster, and analytical or cross-aggregate requirements may justify a different read model rather than ever-deeper nesting.

**Real-World Analogy or Example:** A complex filing request should still specify which folders, what answer, and how much work is acceptable.

**Implementation Details:**

```sql
SELECT c.id,
       ARRAY(SELECT VALUE line.sku FROM line IN c.items
             WHERE line.quantity >= @minimumQuantity) AS matchingSkus
FROM c
WHERE c.tenantId = @tenant
```

Bind a numeric `@minimumQuantity` and authorized `@tenant`.

<a id="n7-5-1"></a>
### Correlated Subqueries

**Simplest Definition:** A correlated subquery refers to the current outer item while computing its nested result.

**How to Explain in an Interview:** Correlation lets each document supply data to an inner calculation, such as filtering its own order lines. The inner expression is not an independent container scan just because it has SELECT syntax; its source and outer references define its scope. The trade-off is expressive per-item logic versus the cost of repeated nested work and the possibility of misunderstanding cardinality. I keep the relationship explicit and compare the query with a simpler predicate or precomputed field when performance matters.

**Real-World Analogy or Example:** Evaluate each student's own answers against that student's record, not another student's paper.

**Implementation Details:**

```sql
SELECT c.id,
       ARRAY(SELECT VALUE line.sku FROM line IN c.items
             WHERE line.price <= c.total) AS affordableLines
FROM c
WHERE c.tenantId = "demo"
```

The inner query references both `line` and the outer `c`.

<a id="n7-5-2"></a>
### EXISTS Subqueries

**Simplest Definition:** An EXISTS subquery expresses a boolean condition over related nested values.

**How to Explain in an Interview:** I prefer EXISTS when the output needs each outer item at most once and the condition concerns one or more matching array elements. All predicates inside the element scope apply to the same element, avoiding mistakes where one line satisfies the SKU condition and a different line satisfies the quantity condition. The trade-off is more explicit syntax versus correct correlation and cardinality. I select a defined constant in the inner projection so an undefined selected value does not distort the existence test.

**Real-World Analogy or Example:** An order qualifies only if the same line contains both the requested product and sufficient quantity.

**Implementation Details:**

```sql
SELECT c.id
FROM c
WHERE c.tenantId = "demo"
  AND EXISTS (
    SELECT VALUE 1 FROM line IN c.items
    WHERE line.sku = "pen" AND line.quantity >= 2
  )
```

<a id="n7-5-3"></a>
### ARRAY Expressions

**Simplest Definition:** ARRAY expressions collect a nested query's results into an array value.

**How to Explain in an Interview:** I use ARRAY to return a document with a filtered or transformed list, rather than returning multiple outer rows. The inner VALUE projection determines each output element's shape. This is useful for a compact response but does not modify the stored array. The trade-off is a convenient derived representation versus the work and payload of constructing it. I bound source arrays in the data model and avoid using query-time array construction to hide an unbounded-document design.

**Real-World Analogy or Example:** Prepare a packing list containing only the fragile items from each order.

**Implementation Details:**

```sql
SELECT c.id,
       ARRAY(SELECT VALUE { "sku": line.sku, "qty": line.quantity }
             FROM line IN c.items WHERE line.quantity > 1) AS bulkLines
FROM c
WHERE c.tenantId = "demo"
```

The projection does not persist `bulkLines`.

<a id="n7-5-4"></a>
### JOIN with Arrays

**Simplest Definition:** Joining arrays produces combinations of array elements within the same item.

**How to Explain in an Interview:** One array JOIN expands line items, while two independent array JOINs can create a cross-product of their elements. That is sometimes intentional, but it can also multiply counts and RU cost unexpectedly. The trade-off is line-level expressiveness versus cardinality explosion. I filter element scopes deliberately and use EXISTS if the requirement is merely that an item contains a tag and a line. I never describe this as a general relational join between two containers.

**Real-World Analogy or Example:** Pairing every product with every gift label creates more rows than either list alone.

**Implementation Details:**

```sql
SELECT c.id, line.sku, tag
FROM c
JOIN line IN c.items
JOIN tag IN c.tags
WHERE c.tenantId = "demo" AND tag = "gift"
```

The fixture returns two line/tag pairs; removing the tag filter returns four combinations.

<a id="n7-5-5"></a>
### User-Defined Functions

**Simplest Definition:** A UDF is registered JavaScript logic callable from a NoSQL query through the `udf` namespace.

**How to Explain in an Interview:** I use a UDF only when supported built-in expressions cannot express the required reusable calculation clearly. It is read-only query computation, not a place to issue arbitrary database writes or network calls. UDF execution has cost and does not make arbitrary predicates index-friendly. The trade-off is custom expressiveness versus performance, deployment, and testing complexity. I prefer built-ins or precomputed properties when they satisfy the requirement and register/version any UDF before queries depend on it.

**Real-World Analogy or Example:** A specialist calculator can help the filing clerk, but it does not create an index for its computed answers.

**Implementation Details:** Register this synthetic function as `quantityBand` in the selected container; it has not been registered here.

```javascript
function quantityBand(quantity) {
  return quantity >= 10 ? "bulk" : "standard";
}
```

```sql
SELECT c.id, udf.quantityBand(ARRAY_LENGTH(c.items)) AS lineCountBand
FROM c
WHERE c.tenantId = "demo"
```

The example bands line count, not the sum of quantities.

<a id="n7-5-6"></a>
### Query Parameters

**Simplest Definition:** Parameters pass values separately from query text.

**How to Explain in an Interview:** I bind request values through SDK parameters so input is data rather than executable query syntax. This also makes type handling and query reuse clearer. Parameters do not replace identifiers, choose arbitrary property paths safely, or enforce authorization. The trade-off is a slightly more explicit query-building step versus injection safety and a stable query contract. I validate bounded limits and choose any dynamic field names from a trusted allowlist rather than interpolating whatever a caller supplies.

**Real-World Analogy or Example:** Fill labeled blanks in an approved form instead of letting a visitor rewrite the instructions.

**Implementation Details:** Supply `@tenant` as a string, `@minimum` as a number, and `@state` as a permitted status.

```sql
SELECT c.id, c.total
FROM c
WHERE c.tenantId = @tenant AND c.total >= @minimum
  AND c.status = @state
```

SDK binding examples appear in section 10; the parameter values never come from string concatenation.

<a id="n7-5-7"></a>
### Query Performance

**Simplest Definition:** Query performance is the measured work, latency, and resource use needed to return the required result.

**How to Explain in an Interview:** I start with routing and query shape, then inspect request charge, returned versus retrieved documents, index use, and latency across all pages. I prefer a point read for a known full key, avoid broad fan-out for routine requests, and use matching indexes for supported sorts. The trade-off is maintaining read-oriented models and indexes versus repeatedly paying for inefficient operations. A small result or a fast single test is not proof of scalability; I measure representative data volume, concurrency, and skew.

**Real-World Analogy or Example:** Returning one file is not efficient if the clerk searched every cabinet to find it.

**Implementation Details:** A bounded, tenant-filtered list has a clear access contract.

```sql
SELECT TOP 20 c.id, c.status, c.createdAt
FROM c
WHERE c.tenantId = @tenant AND c.status = @state
ORDER BY c.createdAt DESC
```

Specify the partition in SDK request options, inspect indexing needs, and measure. Textual predicate order is not an optimizer hint.

**References:** [NoSQL query overview](https://learn.microsoft.com/azure/cosmos-db/nosql/query/), [SELECT](https://learn.microsoft.com/azure/cosmos-db/nosql/query/select), [array joins](https://learn.microsoft.com/azure/cosmos-db/nosql/query/join), [subqueries](https://learn.microsoft.com/azure/cosmos-db/nosql/query/subquery), [pagination](https://learn.microsoft.com/azure/cosmos-db/nosql/query/pagination), [query performance](https://learn.microsoft.com/azure/cosmos-db/nosql/query-metrics).
