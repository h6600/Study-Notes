Notes are prepared by Harshal Dhake

<pre>
<a href="#s3-root">3. SQL OPERATORS AND FUNCTIONS</a>
│   │
│   ├── <a href="#s3-operators">3.1 Operators</a>
│   │   ├── <a href="#s3-arithmetic">Arithmetic Operators</a>
│   │   ├── <a href="#s3-comparison">Comparison Operators</a>
│   │   ├── <a href="#s3-logical">Logical Operators</a>
│   │   ├── <a href="#s3-assignment">Assignment Operators</a>
│   │   └── <a href="#s3-sets">Set Operators</a>
│   │
│   ├── <a href="#s3-strings">3.2 String Functions</a>
│   │   ├── <a href="#s3-len">LEN()</a>
│   │   ├── <a href="#s3-upper">UPPER()</a>
│   │   ├── <a href="#s3-lower">LOWER()</a>
│   │   ├── <a href="#s3-trim">TRIM()</a>
│   │   ├── <a href="#s3-substring">SUBSTRING()</a>
│   │   ├── <a href="#s3-replace">REPLACE()</a>
│   │   ├── <a href="#s3-concat">CONCAT()</a>
│   │   ├── <a href="#s3-left">LEFT()</a>
│   │   ├── <a href="#s3-right">RIGHT()</a>
│   │   └── <a href="#s3-charindex">CHARINDEX()</a>
│   │
│   ├── <a href="#s3-numeric">3.3 Numeric Functions</a>
│   │   ├── <a href="#s3-round">ROUND()</a>
│   │   ├── <a href="#s3-ceiling">CEILING()</a>
│   │   ├── <a href="#s3-floor">FLOOR()</a>
│   │   ├── <a href="#s3-abs">ABS()</a>
│   │   └── <a href="#s3-power">POWER()</a>
│   │
│   ├── <a href="#s3-dates">3.4 Date and Time Functions</a>
│   │   ├── <a href="#s3-getdate">GETDATE()</a>
│   │   ├── <a href="#s3-sysdatetime">SYSDATETIME()</a>
│   │   ├── <a href="#s3-dateadd">DATEADD()</a>
│   │   ├── <a href="#s3-datediff">DATEDIFF()</a>
│   │   ├── <a href="#s3-datepart">DATEPART()</a>
│   │   ├── <a href="#s3-year">YEAR()</a>
│   │   ├── <a href="#s3-month">MONTH()</a>
│   │   └── <a href="#s3-day">DAY()</a>
│   │
│   ├── <a href="#s3-nulls">3.5 NULL Handling</a>
│   │   ├── <a href="#s3-isnull">ISNULL()</a>
│   │   ├── <a href="#s3-coalesce">COALESCE()</a>
│   │   ├── <a href="#s3-nullif">NULLIF()</a>
│   │   └── <a href="#s3-three-valued">Three-Valued Logic</a>
│   │
│   └── <a href="#s3-conditional">3.6 Conditional Expressions</a>
│       ├── <a href="#s3-case">CASE WHEN</a>
│       ├── <a href="#s3-iif">IIF()</a>
│       ├── <a href="#s3-cast">CAST()</a>
│       ├── <a href="#s3-convert">CONVERT()</a>
│       ├── <a href="#s3-try-cast">TRY_CAST()</a>
│       └── <a href="#s3-try-convert">TRY_CONVERT()</a>
│
</pre>

<a id="s3-root"></a>
# 3. SQL OPERATORS AND FUNCTIONS

**Simplest Definition:** Operators combine or compare values; functions transform values or compute results.

**How to Explain in an Interview:** I think about SQL expressions in terms of input types, output types, nullability, and business meaning. A compact expression can still introduce integer division, implicit conversion, collation differences, or timezone assumptions. I choose explicit types where the contract matters and make exceptional inputs safe inside the expression itself. For performance, I avoid unnecessarily wrapping indexed filter columns in functions. SQL is declarative, so expression order in the text is not a general guarantee of physical evaluation order or short-circuit behavior.

**Real-World Analogy or Example:** A sales report cleans a label, computes a per-unit amount, and presents missing information without changing the source record.

**Implementation Details:** SQL Server 2017+ T-SQL baseline; examples are independent batches with local variables or inline `VALUES` row sources. There are **no undeclared persistent tables**, installations, or database-execution requirements. Local variables model typed driver parameters; never build SQL by concatenating user values.

```sql
DECLARE @Name nvarchar(80) = N'  Béla  ';
DECLARE @Total decimal(12,2) = 125.50, @Units int = 2;
SELECT TRIM(@Name) AS DisplayName,
       CAST(@Total / NULLIF(@Units, 0) AS decimal(12,2)) AS UnitAmount,
       COALESCE(CAST(NULL AS nvarchar(30)), N'Not provided') AS Note;
```

`decimal(p,s)` has `p` total digits and `s` fractional digits, not `p` integer digits plus `s` fractional digits; maximum precision is 38. `nvarchar(n)` measures UTF-16 code units, not necessarily visible characters. `varchar(n)` measures bytes, uses the collation's code page, and is Unicode-capable only with suitable UTF-8 collations on newer SQL Server versions; do not assume that here. Use `N'...'` for Unicode literals. `datetime2` stores date/time without offset; `datetimeoffset` preserves an offset, not a timezone rule identity. Simple SELECT expressions do not modify data; reads still follow transaction isolation rules.

---

<a id="s3-operators"></a>
## 3.1 Operators

**Simplest Definition:** Operators perform arithmetic, comparisons, boolean combinations, assignments, and set combinations.

**How to Explain in an Interview:** I choose operators based on both their logical meaning and SQL Server's type rules. The same plus symbol can add numbers or concatenate strings, and implicit conversion may choose an unexpected interpretation when types are mixed. Parentheses make precedence explicit, while typed parameters make the inputs predictable. Comparisons involving NULL often produce unknown, not false. I also distinguish value-level operators from set operators, which combine complete query results and have their own duplicate, compatibility, and ordering rules.

**Real-World Analogy or Example:** A pricing calculation combines arithmetic with an explicit business predicate to identify a qualifying basket.

**Implementation Details:** All inputs are declared and no table is needed.

```sql
DECLARE @Price decimal(10,2) = 12.50, @Count int = 3;
DECLARE @Limit decimal(12,2) = 30.00;
SELECT @Price * @Count AS Total,
       CASE WHEN (@Price * @Count) >= @Limit AND @Count > 0
            THEN 'Qualifies' ELSE 'Does not qualify' END AS Decision;
```

SQL Server predicates are not a general selectable boolean data type; CASE can project their result as a label or bit.

<a id="s3-arithmetic"></a>
### Arithmetic Operators

**Simplest Definition:** Arithmetic operators include `+`, `-`, `*`, `/`, and `%` for numeric calculations.

**How to Explain in an Interview:** I verify operand types before trusting an arithmetic result. Dividing two integers truncates the fractional part, so I convert before division rather than after information has already been lost. Decimal precision and scale are derived for each operation and may be reduced when the calculated precision exceeds thirty-eight. Overflow and rounding are different concerns. I use NULLIF for a possibly zero divisor and decide whether an undefined result should remain NULL or be handled explicitly by the business workflow.

**Real-World Analogy or Example:** Splitting seven billed hours across two jobs should produce three and a half, not three.

**Implementation Details:** This contrasts integer arithmetic with a deliberate fixed-point result.

```sql
DECLARE @Hours int = 7, @Jobs int = 2;
SELECT @Hours / @Jobs AS IntegerQuotient,
       CAST(CAST(@Hours AS decimal(12,2)) / NULLIF(@Jobs, 0)
            AS decimal(12,2)) AS HoursPerJob,
       @Hours % @Jobs AS Remainder;
```

Integer division returns 3; decimal output is 3.50. Cast operands to a wider type **before** arithmetic when intermediate overflow is possible.

<a id="s3-comparison"></a>
### Comparison Operators

**Simplest Definition:** Comparisons such as `=`, `<>`, `<`, `<=`, `>`, and `>=` evaluate relationships between values.

**How to Explain in an Interview:** I compare compatible types and remember that a SQL predicate can be true, false, or unknown. Equality to NULL does not test absence; IS NULL does. String equality also depends on collation and trailing-space comparison behavior, so it is not automatically a byte-for-byte identity check. Comparing a numeric column to a text parameter may trigger conversions and failures or affect index use. I align parameter types with the schema and express boundary rules deliberately, especially for amounts and timestamps.

**Real-World Analogy or Example:** A review threshold includes an amount exactly equal to the limit, while unknown amounts need their own policy.

**Implementation Details:** The inline source explicitly defines an identifier and nullable amount.

```sql
DECLARE @Threshold decimal(10,2) = 100.00;
SELECT v.ItemId, v.Amount
FROM (VALUES (1, CAST(100.00 AS decimal(10,2))),
             (2, CAST(NULL AS decimal(10,2)))) AS v(ItemId, Amount)
WHERE v.Amount >= @Threshold;
```

Only item 1 passes; item 2 produces UNKNOWN rather than FALSE.

<a id="s3-logical"></a>
### Logical Operators

**Simplest Definition:** `AND`, `OR`, and `NOT` combine or negate predicates using SQL's three-valued logic.

**How to Explain in an Interview:** I use logical operators to express business rules and add parentheses where a reader might otherwise need to remember precedence. NOT binds before AND, and AND before OR. UNKNOWN propagates differently depending on the other operand: true OR unknown is true, while true AND unknown is unknown. A WHERE clause retains only true. I do not depend on textual predicate order to guard unsafe conversions or division, because the optimizer may reorder work; safe expressions must handle their own problematic inputs.

**Real-World Analogy or Example:** A pending request qualifies if it has enough value or has not yet been valued.

**Implementation Details:** Nullable amounts are explicitly admitted as a separate branch.

```sql
DECLARE @Minimum decimal(10,2) = 100.00;
SELECT v.RequestId
FROM (VALUES (1, 'Pending', CAST(NULL AS decimal(10,2))),
             (2, 'Paid', CAST(150.00 AS decimal(10,2))))
     AS v(RequestId, Status, Amount)
WHERE v.Status = 'Pending'
  AND (v.Amount >= @Minimum OR v.Amount IS NULL);
```

Removing the parentheses would allow missing amounts regardless of status.

<a id="s3-assignment"></a>
### Assignment Operators

**Simplest Definition:** Assignment stores an expression's result in a variable or a target column.

**How to Explain in an Interview:** I distinguish assignment from equality testing by context. SET assigns a scalar variable, while a WHERE comparison uses equals as a predicate. Compound assignment can update a variable using its previous value, but it does not change arithmetic type or overflow rules. I prefer SET for a single scalar assignment because SELECT assignment has surprising behavior with zero or multiple source rows. When assigning from a query, I make the cardinality expectation explicit instead of relying on whichever row happens to be processed last.

**Real-World Analogy or Example:** A local running allowance increases by a known adjustment before being shown to the caller.

**Implementation Details:** These assignments change only session-local variables, not stored data.

```sql
DECLARE @Allowance decimal(10,2) = 50.00;
DECLARE @Adjustment decimal(10,2) = 12.50;
SET @Allowance += @Adjustment;
SET @Allowance = @Allowance - 5.00;
SELECT @Allowance AS RemainingAllowance;
```

`SELECT @x = Column FROM ...` retains the previous value for zero rows and can assign repeatedly for multiple rows. Do not use it as an ordered accumulation mechanism.

<a id="s3-sets"></a>
### Set Operators

**Simplest Definition:** `UNION`, `UNION ALL`, `INTERSECT`, and `EXCEPT` combine compatible query results.

**How to Explain in an Interview:** I use UNION ALL when every input row should remain, including duplicates. UNION removes duplicate result rows, INTERSECT returns distinct rows common to both inputs, and EXCEPT returns distinct left-side rows absent from the right. Columns align by position and need compatible types and collations. NULL values compare as equal for set deduplication, unlike ordinary equality predicates. Deduplicating operators may need sorting or hashing, so UNION ALL is often cheaper when its duplicate-preserving behavior is actually correct for the requirement.

**Real-World Analogy or Example:** Comparing two invitation lists can reveal shared invitees, combined invitees, or people appearing only on the first list.

**Implementation Details:** Every inline source column is defined locally.

```sql
SELECT a.PersonId
FROM (VALUES (1), (2), (2), (3)) AS a(PersonId)
EXCEPT
SELECT b.PersonId
FROM (VALUES (2), (4)) AS b(PersonId)
ORDER BY PersonId;
-- Returns 1 and 3, once each.
```

Use one final ORDER BY. INTERSECT has higher precedence than UNION/EXCEPT; use query layers or parentheses to make mixed operations unambiguous. Set operators do not imply joins.

---

<a id="s3-strings"></a>
## 3.2 String Functions

**Simplest Definition:** String functions inspect, extract, normalize, combine, or replace text.

**How to Explain in an Interview:** I choose a string function only after clarifying whether I am measuring characters, storage bytes, or a business identifier. SQL Server text behavior depends on data type and collation, including case, accents, and supplementary characters. Unicode literals need the N prefix when targeting nvarchar. Normalizing output is useful, but applying functions to every row in an indexed predicate can make searches less efficient. I also size intermediate results deliberately, because implicit string lengths and nonmax return limits can truncate meaningful data.

**Real-World Analogy or Example:** A display label may be trimmed and standardized while preserving the original customer entry elsewhere.

**Implementation Details:** All examples in this branch are self-contained. Explicit collation is used when the comparison/casing policy matters.

```sql
DECLARE @Label nvarchar(80) = N'  Béla West  ';
SELECT TRIM(@Label) AS CleanLabel,
       UPPER(TRIM(@Label) COLLATE Latin1_General_100_CI_AS) AS DisplayKey,
       LEN(@Label) AS LengthWithoutTrailingSpaces,
       DATALENGTH(@Label) AS StorageBytes;
```

`CI_AS` is case-insensitive, accent-sensitive. Non-SC collations do not count surrogate pairs as one character; SC collations can, but neither counts user-perceived grapheme clusters generally.

<a id="s3-len"></a>
### LEN()

**Simplest Definition:** `LEN` returns text length excluding trailing ordinary spaces.

**How to Explain in an Interview:** I use LEN for SQL's character-counting semantics, not for estimating storage or validating exact trailing whitespace. It excludes trailing spaces, so it can report the same length for differently stored strings. DATALENGTH returns bytes instead and includes trailing spaces, but bytes are not generally characters. Supplementary-character collations also change how surrogate pairs are counted. For user-facing limits involving emoji or combined accents, I clarify whether the rule means UTF units, code points, or visible graphemes rather than assuming these measurements are interchangeable.

**Real-World Analogy or Example:** A fixed-format code may contain significant padding that a normal name-length check would ignore.

**Implementation Details:** The Unicode sample contains two letters followed by two ordinary spaces.

```sql
DECLARE @Code nvarchar(10) = N'AB  ';
SELECT LEN(@Code) AS LengthIgnoringTrailingSpaces,
       DATALENGTH(@Code) AS BytesIncludingSpaces,
       LEN(@Code + N'#') - 1 AS LengthIncludingSpaces;
```

Results are 2, 8, and 4 for this BMP-only sample. The sentinel technique needs room to avoid truncating at a type's length limit.

<a id="s3-upper"></a>
### UPPER()

**Simplest Definition:** `UPPER` converts letters to uppercase according to the expression's collation.

**How to Explain in an Interview:** I use UPPER for deliberate display or normalization rules, but uppercase conversion is not language-independent identity matching. Collation governs casing behavior, and a case-insensitive collation may already make an equality search insensitive to letter case. Wrapping an indexed column in UPPER can add work and prevent a straightforward seek, so I do not add it reflexively to every filter. If a normalized key is a real requirement, I define its linguistic policy and consider a properly designed persisted or indexed representation.

**Real-World Analogy or Example:** A shipping label prints a name in uppercase without claiming that the transformed name is a globally unique identifier.

**Implementation Details:** The Unicode literal preserves accented characters before conversion.

```sql
DECLARE @Name nvarchar(80) = N'Béla';
SELECT UPPER(@Name COLLATE Latin1_General_100_CI_AS) AS LabelName;
```

This produces `BÉLA` under the selected collation. NULL input returns NULL. Casing is not sanitization, authorization, or SQL-injection prevention.

<a id="s3-lower"></a>
### LOWER()

**Simplest Definition:** `LOWER` converts letters to lowercase using the expression's collation rules.

**How to Explain in an Interview:** I use LOWER when a product explicitly needs a lowercase representation, not as an automatic fix for all text comparisons. Language-specific casing rules and collation mean the result is not a universal canonical identifier. Email handling is a useful example: lowercasing the domain is usually appropriate, but changing every possible local part requires a product policy. Applying LOWER in an indexed search can also add cost, so I prefer compatible collation semantics or a deliberately maintained normalized value when justified.

**Real-World Analogy or Example:** A demonstration host label is normalized for display while its original input remains available separately.

**Implementation Details:** The example is a host label, not a blanket rule for full email addresses.

```sql
DECLARE @Host nvarchar(100) = N'EXAMPLE.ORG';
SELECT @Host AS OriginalHost,
       LOWER(@Host COLLATE Latin1_General_100_CI_AS) AS DisplayHost;
```

The function changes case, not punctuation, whitespace, encoding validity, or internationalized-domain representation.

<a id="s3-trim"></a>
### TRIM()

**Simplest Definition:** `TRIM` removes specified characters from both ends of a string; by default it removes ordinary spaces.

**How to Explain in an Interview:** I use TRIM to remove boundary padding, not to clean every kind of whitespace throughout a value. The default removes the ordinary space character, so tabs and line breaks remain unless they are explicitly included in the trim character set. It does not collapse internal spaces. Basic TRIM is available from SQL Server twenty-seventeen, while newer positional keywords require newer versions and compatibility settings. I keep normalization policy explicit because trimming can destroy meaningful spaces in some identifiers or imported fixed-width data.

**Real-World Analogy or Example:** A pasted customer name may have surrounding spaces and tabs but meaningful spacing between words.

**Implementation Details:** Basic `TRIM(characters FROM string)` is supported by the 2017 baseline.

```sql
DECLARE @Name nvarchar(80) = NCHAR(9) + N'  Ada  Lovelace  ' + NCHAR(9);
DECLARE @BoundaryCharacters nvarchar(2) = N' ' + NCHAR(9);
SELECT TRIM(@BoundaryCharacters FROM @Name) AS CleanName;
```

The double internal space remains. The character list is a set of removable boundary characters, not a substring to match as a unit.

<a id="s3-substring"></a>
### SUBSTRING()

**Simplest Definition:** `SUBSTRING` extracts a requested-length segment beginning at a one-based position.

**How to Explain in an Interview:** I use SUBSTRING when a format defines a field at a known position or after a validated delimiter. Positions are one-based, not zero-based like many programming languages. A missing delimiter should be handled deliberately before deriving a start or length, and negative lengths are errors. Unicode counting depends on collation, so a positional format should define its encoding and character assumptions. I prefer structured columns over repeatedly parsing a packed string when the schema is under our control.

**Real-World Analogy or Example:** A demonstration reference `ORD-2026-0042` contains a four-digit year after its prefix.

**Implementation Details:** This input format and fixed positions are explicitly defined.

```sql
DECLARE @Reference varchar(20) = 'ORD-2026-0042';
SELECT SUBSTRING(@Reference, 5, 4) AS YearText,
       TRY_CONVERT(int, SUBSTRING(@Reference, 10, 4)) AS SequenceNumber;
```

Results are `2026` and 42. A start beyond the end produces empty text; use validation rather than assuming malformed references will necessarily fail.

<a id="s3-replace"></a>
### REPLACE()

**Simplest Definition:** `REPLACE` substitutes every matching occurrence of a substring.

**How to Explain in an Interview:** I use REPLACE for a clearly defined literal substitution, not as a regular-expression engine or a generic security filter. Matching follows collation, so a case-insensitive expression can replace differently cased occurrences too. NULL inputs propagate, and ordinary nonmax inputs can limit the output to eight thousand bytes. If expansion can be large, I cast the source to a max type before replacement. I also consider replacement order when several transformations overlap, because later replacements see earlier results.

**Real-World Analogy or Example:** A display-only telephone number removes hyphens while keeping its original stored text available.

**Implementation Details:** This example normalizes one known separator, not arbitrary international phone formats.

```sql
DECLARE @Phone nvarchar(40) = N'020-7946-0018';
SELECT REPLACE(@Phone, N'-', N'') AS DigitsWithoutHyphens,
       REPLACE(CAST(N'a-a' AS nvarchar(max)), N'a', N'alpha') AS Expanded;
```

An empty search pattern leaves the input unchanged. Do not use quote replacement instead of binding query parameters.

<a id="s3-concat"></a>
### CONCAT()

**Simplest Definition:** `CONCAT` joins values as text, converting NULL inputs to empty strings.

**How to Explain in an Interview:** I use CONCAT when I want straightforward textual composition with its documented NULL-to-empty behavior. That behavior differs from ordinary null-propagating expressions and can hide missing data if a label needs an explicit fallback. Inputs are implicitly converted, so I specify date and numeric formatting when the representation is contractual. Output length depends on the argument types, and a max-type argument may be needed for large results. Concatenating values for display is fine; concatenating user input into executable SQL is not parameterization.

**Real-World Analogy or Example:** A shipping label adds an optional apartment suffix only when the apartment exists.

**Implementation Details:** CASE controls the separator as well as the optional value.

```sql
DECLARE @Street nvarchar(100) = N'12 Demo Lane';
DECLARE @Apartment nvarchar(20) = NULL;
SELECT CONCAT(@Street,
              CASE WHEN @Apartment IS NOT NULL
                   THEN CONCAT(N', Apt ', @Apartment) ELSE N'' END) AS AddressLabel;
```

CONCAT requires at least two arguments. All-NULL arguments yield an empty string, not an unknown value.

<a id="s3-left"></a>
### LEFT()

**Simplest Definition:** `LEFT` returns a specified number of characters from the beginning of a string.

**How to Explain in an Interview:** I use LEFT for known prefixes or bounded display previews, while keeping the full source available. A negative requested length is an error, and a length larger than the input simply returns the available text. For searches, writing LEFT around an indexed column can be less efficient than a suitable prefix LIKE predicate. Character boundaries also depend on collation and do not necessarily correspond to visible graphemes, so cutting user-facing Unicode text needs a policy beyond arbitrary storage-unit counts.

**Real-World Analogy or Example:** A demonstration stock code begins with a three-character category prefix.

**Implementation Details:** The ASCII code format makes the prefix boundary unambiguous.

```sql
DECLARE @StockCode varchar(20) = 'ELC-0042';
DECLARE @PrefixLength int = 3;
IF @PrefixLength < 0
    THROW 50101, 'Prefix length cannot be negative.', 1;
SELECT LEFT(@StockCode, @PrefixLength) AS CategoryCode;
```

The result is `ELC`. This is extraction, not proof that the original code satisfies the required format.

<a id="s3-right"></a>
### RIGHT()

**Simplest Definition:** `RIGHT` returns a specified number of characters from the end of a string.

**How to Explain in an Interview:** I use RIGHT when the business format defines a meaningful suffix, such as a short reference code. It is not a substitute for validating the complete value, and showing only a suffix is not automatically safe anonymization. Negative lengths fail, while overlong lengths return the whole string. Extracting a suffix from every row can be expensive in a search because a normal leading-key index does not naturally support that access pattern. I consider a dedicated modeled attribute for frequent suffix queries.

**Real-World Analogy or Example:** A demonstration support reference displays its four-digit suffix as a short convenience label.

**Implementation Details:** This identifier is fictional and carries no confidential account information.

```sql
DECLARE @Reference varchar(20) = 'DEMO-2026-0042';
SELECT RIGHT(@Reference, 4) AS ShortReference,
       CONCAT('Demo ref ending ', RIGHT(@Reference, 4)) AS DisplayLabel;
```

Different full references can share the same suffix; never treat it as a guaranteed unique lookup key.

<a id="s3-charindex"></a>
### CHARINDEX()

**Simplest Definition:** `CHARINDEX` finds a substring and returns its one-based starting position, or zero when absent.

**How to Explain in an Interview:** I use CHARINDEX to locate a literal delimiter before extracting part of a string. Its zero result for not found must be handled separately from valid one-based positions, otherwise subtracting one can create an invalid negative length. NULL inputs produce NULL, which is another case rather than a not-found zero. Matching follows collation, and the optional starting position enables later searches. For structured formats, finding a delimiter is only one validation step and does not establish that the overall input is valid.

**Real-World Analogy or Example:** A demonstration email-like label is split at its first at-sign only after checking that the delimiter exists.

**Implementation Details:** The arithmetic stays safe even if SQL evaluates the extraction expression early.

```sql
DECLARE @Label nvarchar(100) = N'ada@example.org';
DECLARE @At int = CHARINDEX(N'@', @Label);
SELECT @At AS DelimiterPosition,
       CASE WHEN @At > 1
            THEN LEFT(@Label, CASE WHEN @At > 1 THEN @At - 1 ELSE 0 END)
            ELSE NULL END AS LocalLabel;
```

This is not an email-address validator. A collation-specific comparison is needed when case-sensitive searching is required.

---

<a id="s3-numeric"></a>
## 3.3 Numeric Functions

**Simplest Definition:** Numeric functions transform numbers through rounding, bounding, magnitude, and exponentiation.

**How to Explain in an Interview:** I select numeric functions according to the business rule rather than treating rounding methods as interchangeable. ROUND finds a specified decimal place, CEILING moves toward positive infinity, and FLOOR moves toward negative infinity. Exact decimal types are usually appropriate for defined financial precision, while floating-point values are approximate. Return types and intermediate arithmetic still matter: a mathematically valid result can overflow its SQL type. I specify precision and scale explicitly and test negative inputs as well as positive examples.

**Real-World Analogy or Example:** Shipping needs whole cartons rounded upward, while reporting may round a monetary average to two decimal places.

**Implementation Details:** Values and capacities are local parameters; division uses decimal arithmetic.

```sql
DECLARE @Units int = 25, @Capacity int = 12;
DECLARE @Cost decimal(12,4) = 19.9950;
SELECT CEILING(CAST(@Units AS decimal(12,2)) / NULLIF(@Capacity, 0)) AS Cartons,
       CAST(ROUND(@Cost, 2) AS decimal(12,2)) AS RoundedCost;
```

Cartons is 3; cost is 20.00. A NULL carton result signals an invalid zero capacity, not a completed shipment.

<a id="s3-round"></a>
### ROUND()

**Simplest Definition:** `ROUND` rounds to a specified decimal position; a nonzero third argument truncates instead.

**How to Explain in an Interview:** I use ROUND when a rule specifies a decimal place and confirm the required tie-breaking convention. SQL Server rounds midpoint ties away from zero, which is not the same as banker's rounding. Negative length values round to positions left of the decimal point. The function generally preserves a decimal input's declared precision and scale, so rounding can still overflow if the new leading digit does not fit. For contractual output scale, I explicitly cast the rounded result after ensuring the chosen type has enough range.

**Real-World Analogy or Example:** A financial display rounds a midpoint amount differently from a process that simply discards extra fractional digits.

**Implementation Details:** Wider precision leaves room for left-of-decimal rounding.

```sql
DECLARE @Amount decimal(10,3) = 12.345;
SELECT ROUND(@Amount, 2) AS Rounded,
       ROUND(@Amount, 2, 1) AS Truncated,
       ROUND(CAST(748.58 AS decimal(6,2)), -3) AS RoundedThousands;
```

Results are 12.350, 12.340, and 1000.00. The same final rounding with insufficient decimal precision can overflow.

<a id="s3-ceiling"></a>
### CEILING()

**Simplest Definition:** `CEILING` returns the smallest integer-valued result greater than or equal to its input.

**How to Explain in an Interview:** I use CEILING when partial units require a complete next unit, such as carton allocation for positive quantities. It moves toward positive infinity, so a negative input behaves differently from simply increasing its magnitude. The return type depends on the input type and may still retain a decimal scale even though the value has no fractional component. I make the division decimal before applying CEILING, because integer division would discard the fraction before the function could see that an additional unit is needed.

**Real-World Analogy or Example:** Thirteen items in twelve-item cartons require two cartons, not one.

**Implementation Details:** The denominator is validated as a positive business capacity.

```sql
DECLARE @Items int = 13, @PerCarton int = 12;
IF @PerCarton <= 0
    THROW 50102, 'Carton capacity must be positive.', 1;
SELECT CAST(CEILING(CAST(@Items AS decimal(12,2)) / @PerCarton) AS int) AS Cartons,
       CEILING(CAST(-1.2 AS decimal(4,1))) AS NegativeExample;
```

Results are 2 and -1.0. Validate nonnegative item counts separately when adapting the example.

<a id="s3-floor"></a>
### FLOOR()

**Simplest Definition:** `FLOOR` returns the greatest integer-valued result less than or equal to its input.

**How to Explain in an Interview:** I use FLOOR for lower-bound bucketing or counting complete positive units. It moves toward negative infinity, which differs from truncating toward zero for negative values. That distinction matters for signed measurements, time buckets, and balances. As with other numeric functions, the result type follows SQL Server's documented input-type rules rather than always becoming int. I keep the fractional information until after division and choose a final cast only when the integer range and business meaning are both well defined.

**Real-World Analogy or Example:** Twenty-five items contain two complete twelve-item cartons, with one item remaining.

**Implementation Details:** Decimal conversion occurs before division; the separate remainder uses integer modulo.

```sql
DECLARE @Items int = 25, @PerCarton int = 12;
SELECT CAST(FLOOR(CAST(@Items AS decimal(12,2)) / @PerCarton) AS int) AS FullCartons,
       @Items % @PerCarton AS LooseItems,
       FLOOR(CAST(-1.2 AS decimal(4,1))) AS NegativeExample;
```

The negative example is -2.0, unlike integer truncation to -1. Guard variable denominators with validation or NULLIF.

<a id="s3-abs"></a>
### ABS()

**Simplest Definition:** `ABS` returns a number's nonnegative magnitude.

**How to Explain in an Interview:** I use ABS when the magnitude matters independently of direction, such as an absolute forecast error. I preserve the signed value separately if overestimation and underestimation have different business meanings. A subtle overflow exists for the most negative signed integer because its positive counterpart does not fit in the same integer type. The safe approach is to widen before applying ABS, not afterward. Approximate floating-point inputs also remain approximate, so magnitude calculations do not remove representation error.

**Real-World Analogy or Example:** A forecast misses by five units whether actual demand is five above or five below the prediction.

**Implementation Details:** Conversion to bigint precedes ABS to handle the full int range.

```sql
DECLARE @MinimumInt int = -2147483648;
DECLARE @Forecast decimal(10,2) = 100.00, @Actual decimal(10,2) = 95.00;
SELECT ABS(CAST(@MinimumInt AS bigint)) AS SafeMagnitude,
       @Actual - @Forecast AS SignedError,
       ABS(@Actual - @Forecast) AS AbsoluteError;
```

`CAST(ABS(@MinimumInt) AS bigint)` is too late: the inner int operation would already overflow.

<a id="s3-power"></a>
### POWER()

**Simplest Definition:** `POWER` raises a numeric expression to an exponent.

**How to Explain in an Interview:** I use POWER for growth factors and mathematical transformations, but I check its return type instead of assuming it always returns a high-precision decimal. An integer base can yield an integer result even for a negative exponent, losing the fractional value. A decimal base gives a decimal result with type-derived precision, while float is approximate. Large exponents can overflow, and some base-exponent combinations are outside the real-number domain. Financial calculations need an explicit precision and rounding policy beyond a compact growth formula.

**Real-World Analogy or Example:** A teaching projection compounds a five-percent annual growth factor over three periods.

**Implementation Details:** These are illustrative arithmetic projections, not a financial product model.

```sql
DECLARE @Factor decimal(12,6) = 1.050000, @Periods int = 3;
SELECT CAST(POWER(@Factor, @Periods) AS decimal(18,6)) AS GrowthFactor,
       POWER(CAST(2.0 AS decimal(12,6)), -1) AS Reciprocal;
```

Decimal POWER returns `decimal(38,s)` for decimal input; rounding still occurs at its retained scale. Widening after POWER cannot repair overflow inside it.

---

<a id="s3-dates"></a>
## 3.4 Date and Time Functions

**Simplest Definition:** Date/time functions read clocks, shift temporal values, measure boundaries, and extract calendar parts.

**How to Explain in an Interview:** I first distinguish a calendar date, a local wall-clock reading, and a globally identifiable instant. Datetime2 stores a date and time but no offset or timezone, while datetimeoffset preserves an offset without preserving a timezone's future daylight-saving rules. A UTC storage convention is useful but must be enforced by application design. I capture the current time once when a calculation needs one consistent reference. For searches I use typed half-open intervals rather than converting every stored timestamp to a formatted string.

**Real-World Analogy or Example:** An event belongs to a UTC interval, while its display date may depend on the viewer's timezone.

**Implementation Details:** `date` stores a date, `time` a clock time without date/offset, `datetime2(7)` supports 100-nanosecond increments, and legacy `datetime` has coarser approximately 3.33-ms increments. Clock accuracy is not guaranteed by storage precision.

```sql
DECLARE @UtcNow datetime2(7) = SYSUTCDATETIME();
DECLARE @UtcWithOffset datetimeoffset(7) = TODATETIMEOFFSET(@UtcNow, '+00:00');
SELECT @UtcNow AS UtcByConvention,
       @UtcWithOffset AS ExplicitUtcOffset,
       DATEADD(day, 1, CAST(@UtcNow AS date)) AS NextUtcDate;
```

Attaching an offset labels a known wall time; it does not convert an arbitrary local time to UTC. Named-zone conversions need explicit DST policies.

<a id="s3-getdate"></a>
### GETDATE()

**Simplest Definition:** `GETDATE` returns the system's current timestamp as legacy `datetime`, without an offset.

**How to Explain in an Interview:** I explain GETDATE as the database environment's current wall-clock reading, not automatically a UTC instant. A conventional SQL Server instance follows its host clock configuration, while some hosted SQL services use UTC. The return type is legacy datetime, with coarser precision than datetime2. For new UTC-oriented schemas I normally choose SYSUTCDATETIME and document the convention. Capturing a value once avoids tiny timing differences between separate clock calls and makes a multi-expression calculation easier to reason about.

**Real-World Analogy or Example:** A legacy report captures the server's current date and time once for its heading.

**Implementation Details:** This reads the clock only; it creates no objects and changes no data.

```sql
DECLARE @Captured datetime = GETDATE();
SELECT @Captured AS ServerWallClock,
       CAST(@Captured AS date) AS ServerCalendarDate,
       DATEADD(hour, 1, @Captured) AS OneHourLater;
```

Converting this datetime to datetime2 cannot recreate lost precision or add timezone information. GETUTCDATE is the legacy UTC alternative.

<a id="s3-sysdatetime"></a>
### SYSDATETIME()

**Simplest Definition:** `SYSDATETIME` returns the system's current wall-clock reading as `datetime2(7)`, without an offset.

**How to Explain in an Interview:** I use SYSDATETIME when I need a high-precision local server clock value and the lack of an offset is intentional. Its seven fractional digits describe representable precision, not a promise that the operating-system clock is accurate to a hundred nanoseconds. SYSUTCDATETIME is the corresponding UTC-oriented choice, and SYSDATETIMEOFFSET includes the current offset. None of these clock readings is a guaranteed unique or strictly increasing identifier. For ordering events, I retain a separate key and clarify the clock and concurrency assumptions.

**Real-World Analogy or Example:** A diagnostics display compares the captured server-local reading with its explicit-offset and UTC alternatives.

**Implementation Details:** The three calls are independent samples, not a single atomic simultaneous measurement.

```sql
DECLARE @Local datetime2(7) = SYSDATETIME();
DECLARE @WithOffset datetimeoffset(7) = SYSDATETIMEOFFSET();
DECLARE @Utc datetime2(7) = SYSUTCDATETIME();
SELECT @Local AS LocalClock, @WithOffset AS ClockWithOffset, @Utc AS UtcClock;
```

The environment may use UTC as its local clock. Do not derive a durable timezone identity from an offset alone.

<a id="s3-dateadd"></a>
### DATEADD()

**Simplest Definition:** `DATEADD` shifts a temporal value by a specified number of calendar or clock units.

**How to Explain in an Interview:** I use DATEADD to calculate interval boundaries instead of doing arithmetic on formatted strings. The unit is a T-SQL datepart token, not an ordinary value parameter, while the numeric increment can be parameterized. Month addition is calendar-based: if the target month lacks the original day, SQL Server uses the target month's last day. That differs from adding a fixed number of days. I also distinguish local calendar arithmetic from elapsed-time arithmetic around daylight-saving transitions and check for type-range overflow.

**Real-World Analogy or Example:** A subscription starting on January thirty-first needs a defined rule when its next monthly date falls in February.

**Implementation Details:** Baseline SQL Server uses an int increment; fractional increments are truncated rather than rounded.

```sql
DECLARE @Start date = DATEFROMPARTS(2026, 1, 31);
DECLARE @Months int = 1;
SELECT DATEADD(month, @Months, @Start) AS NextMonthlyDate,
       DATEADD(day, 30, @Start) AS ThirtyDaysLater;
```

Results are February 28 and March 2. Iteratively adding months from a clamped result can drift from an intended end-of-month schedule.

<a id="s3-datediff"></a>
### DATEDIFF()

**Simplest Definition:** `DATEDIFF` counts specified datepart boundaries crossed, not fractional elapsed units.

**How to Explain in an Interview:** I explain DATEDIFF as a boundary counter because calling it an elapsed-duration function causes subtle bugs. Crossing midnight by a tiny interval counts as one day, while almost a full day within the same calendar date counts as zero day boundaries. The normal return type is int and can overflow for fine units over long spans; DATEDIFF_BIG offers a bigint alternative. For durations I select an appropriate fine unit and numeric scale, while age and anniversary calculations need additional calendar logic.

**Real-World Analogy or Example:** A one-tenth-second interval spanning New Year's midnight crosses day, month, and year boundaries.

**Implementation Details:** Typed datetime2 inputs avoid legacy datetime rounding in this boundary example.

```sql
DECLARE @Start datetime2(3) = '20251231T23:59:59.950';
DECLARE @End datetime2(3) = '20260101T00:00:00.050';
SELECT DATEDIFF(day, @Start, @End) AS DayBoundaries,
       DATEDIFF(year, @Start, @End) AS YearBoundaries,
       DATEDIFF_BIG(millisecond, @Start, @End) AS MillisecondBoundaries;
```

Results are 1, 1, and 100. Use a consistent UTC timeline when elapsed duration must not be distorted by local clock transitions.

<a id="s3-datepart"></a>
### DATEPART()

**Simplest Definition:** `DATEPART` returns an integer component of a date/time expression.

**How to Explain in an Interview:** I use DATEPART for reporting attributes such as hour, quarter, or ISO week, while checking the chosen calendar convention. Weekday and ordinary week numbering can depend on session settings, so they are not universal business calendar labels. ISO week follows a different rule and may belong to a different ISO week-year than the ordinary calendar year. Extracting a part in a filter also commonly wraps every stored value in a function; I prefer range predicates when searching indexed timestamps for a bounded period.

**Real-World Analogy or Example:** A report extracts the event's quarter and clock hour without claiming that its week number is a complete reporting key.

**Implementation Details:** All selected parts are explicit; no session settings are changed.

```sql
DECLARE @Event datetime2(3) = '20260102T14:35:12.250';
SELECT DATEPART(quarter, @Event) AS CalendarQuarter,
       DATEPART(hour, @Event) AS ClockHour,
       DATEPART(iso_week, @Event) AS IsoWeek;
```

`DATEPART(weekday, ...)` depends on `SET DATEFIRST`. The datepart token cannot be supplied as a normal scalar variable.

<a id="s3-year"></a>
### YEAR()

**Simplest Definition:** `YEAR` extracts the calendar year as an integer.

**How to Explain in an Interview:** I use YEAR for a displayed or grouped calendar attribute, but I avoid assuming it is the best way to filter a timestamp column. A direct start-and-end range often gives an index a more useful search condition than applying YEAR to every stored value. The extracted year belongs to the represented date, so converting an instant into a user's timezone can change it near New Year. Fiscal years and ISO week-years are separate business definitions and should not be inferred from this function alone.

**Real-World Analogy or Example:** An annual UTC report includes an event only when its timestamp falls within that year's defined UTC boundaries.

**Implementation Details:** The inline source explicitly defines its event identifier and timestamp.

```sql
DECLARE @Start datetime2(3) = '20260101T00:00:00';
DECLARE @End datetime2(3) = '20270101T00:00:00';
SELECT v.EventId, YEAR(v.OccurredAt) AS CalendarYear
FROM (VALUES (1, CAST('20260615T12:00:00' AS datetime2(3))))
     AS v(EventId, OccurredAt)
WHERE v.OccurredAt >= @Start AND v.OccurredAt < @End;
```

The timestamp is UTC by stated convention; datetime2 itself does not enforce that convention.

<a id="s3-month"></a>
### MONTH()

**Simplest Definition:** `MONTH` extracts a calendar month number from 1 through 12.

**How to Explain in an Interview:** I use MONTH when a report needs a month component, but month number alone is not a complete period key. Grouping only by month merges January from every year, which is often an accidental reporting error. For period identities I include the year or use a first-of-month date. For searching a specific month, I prefer a half-open date interval. The result is a number rather than a localized month name, so presentation labels can remain the responsibility of the consuming application.

**Real-World Analogy or Example:** January 2026 and January 2027 should be separate rows in a monthly business report.

**Implementation Details:** `DATEFROMPARTS` constructs a typed period key rather than a locale-dependent string.

```sql
DECLARE @EventDate date = DATEFROMPARTS(2026, 1, 15);
SELECT MONTH(@EventDate) AS MonthNumber,
       YEAR(@EventDate) AS CalendarYear,
       DATEFROMPARTS(YEAR(@EventDate), MONTH(@EventDate), 1) AS MonthStart;
```

January is 1. Extracting MONTH from a typed nullable date returns NULL when the input is NULL.

<a id="s3-day"></a>
### DAY()

**Simplest Definition:** `DAY` extracts the day-of-month number, from 1 through 31.

**How to Explain in an Interview:** I use DAY for the calendar day within a month, not the day of the week or the day number within a year. Those are different attributes with different functions or DATEPART tokens. A day number by itself is not a complete date, and recurring schedules need a policy for months that do not contain the requested day. I also avoid comparing day numbers to calculate durations, because crossing a month boundary makes that arithmetic meaningless; date-aware operations preserve the calendar context.

**Real-World Analogy or Example:** A month-end billing schedule needs to know whether February has twenty-eight or twenty-nine days that year.

**Implementation Details:** EOMONTH provides a complete last-day date before DAY extracts its number.

```sql
DECLARE @BillingDate date = DATEFROMPARTS(2026, 2, 10);
SELECT DAY(@BillingDate) AS DayOfMonth,
       EOMONTH(@BillingDate) AS MonthEnd,
       DAY(EOMONTH(@BillingDate)) AS DaysInMonth;
```

Results include 10 and 28. Do not confuse `DAY` with `DATEPART(weekday, ...)`, whose numbering depends on session settings.

---

<a id="s3-nulls"></a>
## 3.5 NULL Handling

**Simplest Definition:** NULL handling distinguishes absent information from ordinary values and defines deliberate fallback or comparison behavior.

**How to Explain in an Interview:** I treat NULL as missing or unknown information, not an automatic zero or empty string. That affects comparisons, arithmetic, aggregation, and constraints in different ways. A WHERE predicate keeps only true, while a CHECK constraint rejects false and permits unknown unless NOT NULL separately forbids absence. Replacement functions are useful for presentation but can erase meaning if applied too early. I decide what missing data means in the domain, then choose a fallback or explicit missing-data path with compatible types.

**Real-World Analogy or Example:** An unrated product is not the same as a product that received a score of zero.

**Implementation Details:** The inline source defines two products and their nullable scores.

```sql
SELECT v.ProductId, v.Score,
       COALESCE(CAST(v.Score AS varchar(12)), 'Not rated') AS DisplayScore
FROM (VALUES (1, CAST(NULL AS int)), (2, 0)) AS v(ProductId, Score)
ORDER BY v.ProductId;
```

The cast prevents type precedence from attempting to convert `'Not rated'` to int. Most aggregates ignore NULL inputs; `COUNT(*)` counts rows regardless of nullable fields.

<a id="s3-isnull"></a>
### ISNULL()

**Simplest Definition:** `ISNULL(expression, replacement)` supplies a replacement when its first argument is NULL.

**How to Explain in an Interview:** I use ISNULL for a two-value fallback when its SQL Server-specific type behavior is intentional. Its result normally has the first argument's type, so a longer replacement string can be truncated to that type's length. This differs from COALESCE, which follows CASE-style type-precedence rules. I explicitly cast the first expression when I need a wider output contract. Replacing NULL in a filter can also hide the original distinction and affect index access, so I separate presentation fallback from business selection rules.

**Real-World Analogy or Example:** A missing short status code is displayed as a longer human-readable label.

**Implementation Details:** Widen the typed first argument before replacement.

```sql
DECLARE @Code varchar(3) = NULL;
SELECT ISNULL(@Code, 'Unknown') AS TruncatedFallback,
       ISNULL(CAST(@Code AS varchar(20)), 'Unknown') AS FullFallback;
```

Results are `Unk` and `Unknown`. A literal NULL first argument has special type-inference behavior; do not generalize this typed-variable example to every literal expression.

<a id="s3-coalesce"></a>
### COALESCE()

**Simplest Definition:** `COALESCE` returns the first non-NULL expression from its argument list.

**How to Explain in an Interview:** I use COALESCE for an ordered fallback chain, such as preferred contact information followed by a default label. Its result type is chosen by SQL Server's type precedence, not by whichever value happens to be nonnull at runtime. It is translated similarly to CASE, so expressions such as subqueries may be evaluated more than once. I compute volatile or expensive values separately when that matters. All candidates still need compatible types, and the fallback order should represent an explicit business preference rather than an arbitrary coding convenience.

**Real-World Analogy or Example:** A profile shows a display name, otherwise a legal name, otherwise a clear missing-name label.

**Implementation Details:** All candidates are deliberately Unicode with compatible lengths.

```sql
DECLARE @DisplayName nvarchar(80) = NULL;
DECLARE @LegalName nvarchar(80) = N'Ada Lovelace';
SELECT COALESCE(@DisplayName, @LegalName, CAST(N'Name unavailable' AS nvarchar(80)))
       AS ChosenName;
```

An empty string is not NULL and would win. Use `NULLIF(TRIM(@DisplayName), N'')` first only if blank names are defined as missing.

<a id="s3-nullif"></a>
### NULLIF()

**Simplest Definition:** `NULLIF(a, b)` returns NULL when the expressions are equal; otherwise it returns the first expression.

**How to Explain in an Interview:** I use NULLIF to turn a specific sentinel into missing information when that matches the domain. A common arithmetic example converts a zero divisor to NULL, preventing division by zero while making the undefined result visible. It does not mean zero is always bad, and it does not catch unrelated conversion or overflow errors. The result type follows the first expression, while the comparison follows compatible type and collation rules. I avoid immediately replacing the resulting NULL with zero unless that fallback has a justified business meaning.

**Real-World Analogy or Example:** Revenue per visit is undefined when there were no visits, not automatically zero revenue per visit.

**Implementation Details:** The decimal numerator avoids integer division; zero visits yield a NULL result.

```sql
DECLARE @Revenue decimal(12,2) = 100.00, @Visits int = 0;
SELECT CAST(@Revenue / NULLIF(@Visits, 0) AS decimal(12,2)) AS RevenuePerVisit;
```

With text, equality can ignore trailing spaces under ordinary SQL Server comparison semantics. Avoid volatile expressions inside NULLIF when repeated evaluation could matter.

<a id="s3-three-valued"></a>
### Three-Valued Logic

**Simplest Definition:** SQL predicates can evaluate to TRUE, FALSE, or UNKNOWN, commonly because an operand is NULL.

**How to Explain in an Interview:** I explain unknown as insufficient information to decide a predicate, rather than a third ordinary stored value. Negating unknown leaves it unknown. True OR unknown is true, while false AND unknown is false; other combinations may remain unknown. WHERE keeps only true, but CHECK constraints reject false and allow unknown. These rules explain common surprises with NOT IN and nullable comparisons. I test missing values explicitly and make the intended inclusion policy visible instead of assuming that NOT automatically includes everything excluded by a nullable equality.

**Real-World Analogy or Example:** If an age is unknown, both “at least eighteen” and “not at least eighteen” remain undecidable.

**Implementation Details:** The inline row source and CASE distinguish all three results without relying on a boolean column type.

```sql
SELECT v.PersonId,
       CASE WHEN v.Age >= 18 THEN 'TRUE'
            WHEN NOT (v.Age >= 18) THEN 'FALSE'
            ELSE 'UNKNOWN' END AS AdultPredicate
FROM (VALUES (1, 20), (2, 15), (3, CAST(NULL AS int))) AS v(PersonId, Age)
ORDER BY v.PersonId;
```

| Expression | Result |
|---|---|
| TRUE AND UNKNOWN | UNKNOWN |
| FALSE AND UNKNOWN | FALSE |
| TRUE OR UNKNOWN | TRUE |
| FALSE OR UNKNOWN | UNKNOWN |
| NOT UNKNOWN | UNKNOWN |

Use `IS NULL`, not `= NULL`. A nullable UNIQUE constraint in SQL Server has different rules again; do not infer every constraint's behavior from WHERE or CHECK.

---

<a id="s3-conditional"></a>
## 3.6 Conditional Expressions

**Simplest Definition:** Conditional and conversion expressions choose result values and control how data is represented by SQL types.

**How to Explain in an Interview:** I use conditional expressions to derive one value from business rules, not to control statement execution like procedural IF. All possible branches contribute to result-type resolution, so an unreachable-looking branch can still create an incompatible conversion. I make outputs type-compatible and give missing or invalid values an explicit policy. For ingestion, tolerant conversions can identify bad input without aborting every row, but returning NULL alone is not sufficient auditing. I distinguish missing input, invalid input, and valid values before downstream processing.

**Real-World Analogy or Example:** A teaching import preview labels each raw amount as missing, invalid, or ready rather than silently accepting failed conversions.

**Implementation Details:** CROSS APPLY names a conversion result for readability; it is not a guarantee of physical single evaluation.

```sql
SELECT v.RowId, v.RawAmount, p.Amount,
       CASE WHEN v.RawAmount IS NULL THEN 'Missing'
            WHEN p.Amount IS NULL THEN 'Invalid'
            ELSE 'Ready' END AS ImportState
FROM (VALUES (1, CAST('12.50' AS varchar(20))),
             (2, 'bad'), (3, NULL)) AS v(RowId, RawAmount)
CROSS APPLY (VALUES (TRY_CONVERT(decimal(12,2), v.RawAmount))) AS p(Amount)
ORDER BY v.RowId;
```

This is a nonmutating preview, not a production ingestion workflow; whitespace/empty-input policies require additional validation.

<a id="s3-case"></a>
### CASE WHEN

**Simplest Definition:** Searched `CASE` returns the result of the first matching WHEN condition, or ELSE if none matches.

**How to Explain in an Interview:** I use searched CASE to express ordered business classifications. Conditions are checked for a true match, so an unknown condition does not select its branch. The first true branch wins, making the order important for overlapping ranges. CASE is an expression that returns one value, not a mechanism for running arbitrary statements or changing the number of columns. I also do not treat it as a universal error shield: some inputs, especially aggregates, can be evaluated before branch selection, so unsafe arithmetic should be guarded directly.

**Real-World Analogy or Example:** A sale is classified as unpriced, premium, or standard with missing amounts handled before numeric thresholds.

**Implementation Details:** Each result branch uses compatible text, and the ordering expresses priority.

```sql
DECLARE @Premium decimal(12,2) = 200.00;
SELECT v.SaleId,
       CASE WHEN v.Amount IS NULL THEN 'Unpriced'
            WHEN v.Amount >= @Premium THEN 'Premium'
            ELSE 'Standard' END AS PriceBand
FROM (VALUES (1, CAST(NULL AS decimal(12,2))), (2, 250.00), (3, 50.00))
     AS v(SaleId, Amount)
ORDER BY v.SaleId;
```

Without ELSE, unmatched rows return NULL. A simple `CASE expression WHEN value` uses equality and cannot match NULL with `WHEN NULL`.

<a id="s3-iif"></a>
### IIF()

**Simplest Definition:** `IIF(predicate, true_value, false_value)` is a compact SQL Server conditional expression.

**How to Explain in an Interview:** I use IIF for a small two-way expression when it improves readability, and CASE for more involved classifications. IIF follows CASE semantics, so an unknown predicate chooses the false alternative rather than producing a special third branch. The return type still follows type precedence across both alternatives, and it is not a procedural short-circuit guarantee. Deeply nested IIF calls are hard to maintain and inherit CASE nesting limits. For missing data that needs its own outcome, I make that branch explicit instead of disguising it as false.

**Real-World Analogy or Example:** A known stock quantity either meets a threshold or needs replenishment; unknown stock is handled as a separate state.

**Implementation Details:** The outer CASE prevents missing stock from being mislabeled as an ordinary low quantity.

```sql
DECLARE @Stock int = NULL, @Minimum int = 5;
SELECT CASE WHEN @Stock IS NULL THEN 'Stock unknown'
            ELSE IIF(@Stock >= @Minimum, 'Sufficient', 'Replenish')
       END AS StockDecision;
```

`IIF(@Stock >= @Minimum, 'Sufficient', 'Replenish')` alone returns `Replenish` here. Prefer CASE when portability beyond SQL Server matters.

<a id="s3-cast"></a>
### CAST()

**Simplest Definition:** `CAST` converts an expression to a specified SQL data type using standard conversion syntax.

**How to Explain in an Interview:** I use CAST to make a type contract explicit or to change arithmetic behavior before an operation occurs. Converting after integer division cannot restore a discarded fraction, and widening after overflow cannot recover the failed calculation. Decimal precision counts all digits, with scale reserving the fractional portion, so conversions can round or overflow. String targets need an explicit length to avoid context-dependent defaults. I distinguish converting the stored type from formatting a value for presentation, which often belongs at the application boundary.

**Real-World Analogy or Example:** A ratio calculation needs decimal operands before division, then a clearly sized two-decimal output.

**Implementation Details:** Both arithmetic and text output contracts are explicit.

```sql
DECLARE @Completed int = 7, @Total int = 8;
SELECT CAST(CAST(@Completed AS decimal(12,4)) / NULLIF(@Total, 0)
            AS decimal(8,4)) AS CompletionRatio,
       CAST(CAST(12.345 AS decimal(6,3)) AS decimal(5,2)) AS RoundedAmount,
       CAST(@Completed AS varchar(12)) AS CompletedText;
```

Outputs include 0.8750 and 12.35. CAST can truncate text to the requested length; successful conversion does not necessarily mean lossless conversion.

<a id="s3-convert"></a>
### CONVERT()

**Simplest Definition:** `CONVERT` converts a value to a specified type and optionally accepts a style code.

**How to Explain in an Interview:** I use CONVERT when SQL Server's style parameter is useful, especially for a deliberate date serialization format. It is T-SQL-specific and otherwise overlaps with CAST. A style controls representation or parsing conventions; it does not add a timezone to a datetime2 value. I specify target string lengths and prefer typed parameters over parsing application-formatted dates whenever possible. Locale-dependent numeric date strings are risky because session language and dateformat settings can interpret them differently, so explicit unambiguous formats are part of the interface contract.

**Real-World Analogy or Example:** A nonmutating export preview serializes a timestamp with an ISO-style date/time separator.

**Implementation Details:** Style 126 produces an ISO 8601-style timestamp without inventing an offset.

```sql
DECLARE @Event datetime2(3) = '20260102T14:35:12.250';
SELECT CONVERT(varchar(23), @Event, 126) AS IsoLocalOrUtcByConvention,
       CONVERT(char(8), CAST(@Event AS date), 112) AS CompactDate;
```

Do not append `Z` unless the value is actually UTC by contract. Keep filtering on typed timestamps instead of converting stored timestamps to text.

<a id="s3-try-cast"></a>
### TRY_CAST()

**Simplest Definition:** `TRY_CAST` returns NULL for many failed conversions instead of raising an ordinary conversion error.

**How to Explain in an Interview:** I use TRY_CAST for controlled validation of external text when one malformed value should not abort a preview of the entire batch. NULL is ambiguous because it can mean either missing input or conversion failure, so I keep the raw input and produce a separate validation status. The function does not make every conversion legal; explicitly prohibited conversions can still raise errors. It also does not guarantee losslessness, since valid conversions may round or truncate. Validation therefore includes domain checks and an explicit policy for blanks and whitespace.

**Real-World Analogy or Example:** An import preview shows a bad numeric token alongside its error classification instead of pretending it is zero.

**Implementation Details:** The source declares a raw text column, and the parsed result remains available for inspection.

```sql
SELECT v.RawValue, p.ParsedValue,
       CASE WHEN v.RawValue IS NULL THEN 'Missing'
            WHEN NULLIF(TRIM(v.RawValue), '') IS NULL THEN 'Blank'
            WHEN p.ParsedValue IS NULL THEN 'Invalid or out of range'
            ELSE 'Parsed' END AS ValidationState
FROM (VALUES (CAST('42' AS varchar(30))), ('bad'), (' '), (NULL)) AS v(RawValue)
CROSS APPLY
 (VALUES (TRY_CAST(NULLIF(TRIM(v.RawValue), '') AS int))) AS p(ParsedValue);
```

Explicitly forbidden conversions, such as int to xml, are not swallowed. SQL Server also documents max-string length limitations for TRY_CAST.

<a id="s3-try-convert"></a>
### TRY_CONVERT()

**Simplest Definition:** `TRY_CONVERT` combines style-aware conversion with NULL results for many invalid inputs.

**How to Explain in an Interview:** I use TRY_CONVERT when incoming text needs an explicit parsing style and invalid values should be classified rather than immediately aborting the query. A compact year-month-day style avoids ambiguous day and month ordering, but it is still important to validate the input's expected shape when a strict external format is required. NULL results do not distinguish missing text from malformed text, and forbidden conversions can still throw. I retain the original value and validation state, then apply business-range checks separately from syntactic conversion.

**Real-World Analogy or Example:** A date import identifies an impossible February date while retaining a valid compact date and a missing input as distinct cases.

**Implementation Details:** Style 112 describes compact `yyyymmdd` dates; this is a preview, with no writes.

```sql
SELECT v.RowId, v.RawDate, p.ParsedDate,
       CASE WHEN v.RawDate IS NULL THEN 'Missing'
            WHEN DATALENGTH(v.RawDate) <> 8
              OR v.RawDate COLLATE Latin1_General_100_BIN2 LIKE '%[^0-9]%'
                 THEN 'Wrong shape'
            WHEN p.ParsedDate IS NULL THEN 'Invalid date'
            ELSE 'Valid' END AS DateState
FROM (VALUES (1, CAST('20260228' AS varchar(20))),
             (2, '20260230'), (3, NULL)) AS v(RowId, RawDate)
CROSS APPLY (VALUES (TRY_CONVERT(date, v.RawDate, 112))) AS p(ParsedDate)
ORDER BY v.RowId;
```

Binary collation makes the ASCII-digit shape check deliberate. A parsed date still needs any applicable allowed-year or business-calendar validation.
