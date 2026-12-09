Notes are prepared by Harshal Dhake

<pre>
<a href="#practical-projects">14. PRACTICAL PROJECTS</a>
    │
    ├── <a href="#beginner">Beginner</a>
    │   ├── <a href="#calculator">Calculator</a>
    │   ├── <a href="#student-management-system">Student Management System</a>
    │   ├── <a href="#bank-account-application">Bank Account Application</a>
    │   └── <a href="#employee-management-system">Employee Management System</a>
    │
    ├── <a href="#intermediate">Intermediate</a>
    │   ├── <a href="#library-management-system">Library Management System</a>
    │   ├── <a href="#inventory-management-system">Inventory Management System</a>
    │   ├── <a href="#shopping-cart-application">Shopping Cart Application</a>
    │   └── <a href="#file-processing-application">File Processing Application</a>
    │
    └── <a href="#advanced">Advanced</a>
        ├── <a href="#employee-management-web-api">Employee Management Web API</a>
        ├── <a href="#e-commerce-rest-api">E-commerce REST API</a>
        ├── <a href="#authentication-and-authorization-api">Authentication and Authorization API</a>
        ├── <a href="#order-management-system">Order Management System</a>
        └── <a href="#microservices-based-application">Microservices-Based Application</a>
</pre>

<a id="practical-projects"></a>
# 14. PRACTICAL PROJECTS

Baseline: independent **C# 12 / .NET 8** snippets, not one concatenated program. Console examples require the .NET 8 SDK and BCL only unless stated otherwise; all necessary imports appear in each example. Web examples explicitly require `Microsoft.NET.Sdk.Web` and the ASP.NET Core 8 shared framework. No installations, generated projects, or live infrastructure are required by these notes.

These are teaching-sized domain cores, **not production-complete applications**. Unless specifically implemented, durable persistence, multi-process concurrency, authentication, authorization, auditing, and operational recovery remain gaps. Never expose an unauthenticated domain demonstration directly as a public service.

**Simplest Definition:** Practical projects turn language features into small applications with observable business rules.

**How to Explain in an Interview:** I start a project by writing down its invariants and a few failure cases before choosing a UI or database. Then I implement a small domain core that I can exercise without infrastructure. That makes it easier to explain why an operation succeeds or fails and which layer owns the rule. I add persistence, concurrency control, and authorization deliberately rather than claiming that a working demo is production ready. The trade-off is less visible functionality initially, but a much clearer foundation for change.

**Real-World Analogy or Example:** A bank demo should reject an overdraft even when called without its console menu.

**Implementation Details:** A shared concept worth practicing is a validated identifier. This independent example rejects invalid state at construction, not only at input prompts.

```csharp
using System;

public sealed record ProjectName
{
    public string Value { get; }
    public ProjectName(string value)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(value);
        value = value.Trim();
        if (value.Length > 80)
            throw new ArgumentOutOfRangeException(nameof(value));
        Value = value;
    }
}
```

Decide whether identifiers are case-sensitive before persisting them. Constructors cannot protect mutable collections exposed elsewhere; keep ownership explicit.

```mermaid
flowchart LR
    Input[Input boundary] --> Validation[Parse and validate]
    Validation --> Domain[Domain invariants]
    Domain --> Persistence[Persistence boundary]
    Domain --> Result[Explicit result]
    Result --> Output[UI or HTTP response]
```

| Level | Main interview evidence | Next real-system concern |
|---|---|---|
| Beginner | Validation, encapsulation, arithmetic | Durable storage |
| Intermediate | Collections, atomic operations, streaming | Concurrent writers and recovery |
| Advanced | State transitions and trust boundaries | Identity, distributed consistency, operations |

<a id="beginner"></a>
## Beginner

**Simplest Definition:** Beginner projects practice reliable input handling and encapsulated state before adding infrastructure.

**How to Explain in an Interview:** At the beginner level, I focus on whether invalid input can corrupt the model, not just whether the happy path prints the right answer. I keep parsing near the boundary and put business rules inside methods or constructors. That lets me test the same behavior independently of a console menu. I prefer a few explicit operations over a large inheritance hierarchy. The limitation is that an in-memory application loses its data on restart, so I would describe persistence as a separate next step.

**Real-World Analogy or Example:** A menu accepts an age as text, but a student model should receive an already validated number.

**Implementation Details:** BCL-only parsing core; failure does not silently become age zero.

```csharp
using System;
using System.Globalization;

public static class StudentInput
{
    public static bool TryAge(string? text, out int age)
    {
        age = 0;
        if (!int.TryParse(text, NumberStyles.None,
                CultureInfo.InvariantCulture, out int parsed)
            || parsed is < 5 or > 120)
            return false;
        age = parsed;
        return true;
    }
}
```

`out` values are meaningful only when the method returns `true`. Range rules are business choices; do not assume every age field has the same constraints.

<a id="calculator"></a>
### Calculator

**Simplest Definition:** A calculator performs explicitly supported arithmetic operations on validated operands.

**How to Explain in an Interview:** I would separate the calculation engine from reading and displaying values. The engine accepts numeric operands and an operation, then either returns the result or reports a defined error. I would discuss division by zero, unsupported operators, overflow, and whether the domain needs decimal or binary floating-point arithmetic. Decimal is useful for base-ten values but still has finite precision and range. This separation makes the project easy to test and avoids mixing business behavior with console retry loops or localized number formatting.

**Real-World Analogy or Example:** A cashier's calculator should reject division by zero rather than display a made-up total.

**Implementation Details:** BCL only; caller handles arithmetic and argument exceptions at its input boundary.

```csharp
using System;

public static class Calculator
{
    public static decimal Evaluate(decimal left, char op, decimal right) =>
        op switch
        {
            '+' => checked(left + right),
            '-' => checked(left - right),
            '*' => checked(left * right),
            '/' when right != 0m => left / right,
            '/' => throw new DivideByZeroException("Divisor must be nonzero."),
            _ => throw new ArgumentException("Unsupported operation.", nameof(op))
        };
}
```

`decimal` operations can overflow and division can round. This is a two-operand engine, not a parser supporting precedence or parentheses; do not use arbitrary code evaluation for expressions.

<a id="student-management-system"></a>
### Student Management System

**Simplest Definition:** A student management system stores student records and enforces rules such as unique enrollment identifiers.

**How to Explain in an Interview:** I would model the enrollment identifier separately from the student's display name, because names are not unique and can change. Registration validates required fields and rejects duplicate identifiers without replacing an existing student accidentally. A dictionary provides a simple in-memory lookup and demonstrates why key selection matters. I would test duplicate registration, whitespace input, and unknown identifiers. The trade-off is that this implementation is process-local; a real multi-user system also needs a database uniqueness constraint and authorization around who may read or update student information.

**Real-World Analogy or Example:** Two students named Sam can coexist, but the same enrollment number cannot identify both.

**Implementation Details:** BCL only; the registry owns insertion and exposes immutable records.

```csharp
using System;
using System.Collections.Generic;

public sealed record Student(string Id, string Name);

public sealed class StudentRegistry
{
    private readonly Dictionary<string, Student> students =
        new(StringComparer.OrdinalIgnoreCase);

    public bool Register(string id, string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return students.TryAdd(id.Trim(), new Student(id.Trim(), name.Trim()));
    }

    public Student? Find(string id)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        return students.GetValueOrDefault(id.Trim());
    }
}
```

The case-insensitive key policy is intentional. `Dictionary` is not safe for concurrent writes; add a consistent concurrency strategy before sharing the registry between requests.

<a id="bank-account-application"></a>
### Bank Account Application

**Simplest Definition:** A bank account application protects a balance through controlled credit and debit operations.

**How to Explain in an Interview:** I would make the balance privately mutable and expose operations that enforce positive amounts and prohibit overdrafts. I would use decimal for this single-currency example and define a policy for fractional cents. A lock makes the balance check and update atomic within one process, but it does not solve concurrent updates from different servers. For a real banking system I would discuss a durable ledger, transaction boundaries, idempotency, and reconciliation. The demonstration is useful for invariants, not a claim that a mutable balance alone constitutes banking infrastructure.

**Real-World Analogy or Example:** Two simultaneous withdrawals must not both spend the same remaining fifty dollars.

**Implementation Details:** BCL only; USD-like two-decimal currency is an explicit assumption.

```csharp
using System;

public sealed class BankAccount
{
    private readonly object gate = new();
    private decimal balance;
    public decimal Balance { get { lock (gate) return balance; } }

    private static void Validate(decimal amount)
    {
        if (amount <= 0m || decimal.Round(amount, 2) != amount)
            throw new ArgumentOutOfRangeException(nameof(amount));
    }

    public void Deposit(decimal amount)
    {
        Validate(amount);
        lock (gate) balance = checked(balance + amount);
    }

    public bool Withdraw(decimal amount)
    {
        Validate(amount);
        lock (gate)
        {
            if (amount > balance) return false;
            balance -= amount;
            return true;
        }
    }
}
```

A transfer between accounts needs a single durable transaction, not two independent method calls. Authentication, account ownership checks, and an append-only audit ledger are absent.

<a id="employee-management-system"></a>
### Employee Management System

**Simplest Definition:** An employee management system maintains employee information while protecting employment and compensation rules.

**How to Explain in an Interview:** I would distinguish immutable identity from editable employee attributes and require changes to pass through domain operations. For compensation, I would define whether zero is allowed, what currency applies, and how rounding works rather than accepting arbitrary numeric values. A small model is enough to demonstrate encapsulation and validation. I would avoid printing sensitive payroll information in routine logs. The trade-off is that this core does not provide employment history or approvals; those require explicit workflows, durable records, and authorization rather than additional public setters.

**Real-World Analogy or Example:** Changing an employee's salary is an approved business action, not an unrestricted spreadsheet-cell edit.

**Implementation Details:** BCL only; salary is monthly, single-currency, and rounded input is required rather than silently altered.

```csharp
using System;

public sealed class Employee
{
    public Guid Id { get; } = Guid.NewGuid();
    public string Name { get; }
    public decimal MonthlySalary { get; private set; }

    public Employee(string name, decimal monthlySalary)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Name = name.Trim();
        ChangeSalary(monthlySalary);
    }

    public void ChangeSalary(decimal amount)
    {
        if (amount <= 0m || decimal.Round(amount, 2) != amount)
            throw new ArgumentOutOfRangeException(nameof(amount));
        MonthlySalary = amount;
    }
}
```

This validates an amount, not the caller's authority. A real update also needs a version check, approval policy, effective date, and persistent change history.

<a id="intermediate"></a>
## Intermediate

**Simplest Definition:** Intermediate projects coordinate multiple values, resources, or records while handling partial failure.

**How to Explain in an Interview:** At this level, I look for operations that must succeed together, such as reserving all requested items or none of them. I define ownership of collections and avoid exposing mutable internals that let callers bypass validation. I also discuss resource lifetime, cancellation, and the difference between a process-local lock and a database transaction. These projects introduce realistic failure modes without requiring a distributed deployment. The trade-off is additional coordination code, but that code makes consistency guarantees and their limits visible during an interview.

**Real-World Analogy or Example:** A booking for five seats must not consume the first three seats and then silently fail.

**Implementation Details:** BCL-only capacity core. Validation precedes mutation, and the returned number is the new remaining capacity.

```csharp
using System;

public sealed class Capacity
{
    private readonly object gate = new();
    private int remaining;
    public Capacity(int total)
    {
        if (total < 0) throw new ArgumentOutOfRangeException(nameof(total));
        remaining = total;
    }
    public int Reserve(int count)
    {
        if (count <= 0) throw new ArgumentOutOfRangeException(nameof(count));
        lock (gate)
        {
            if (count > remaining)
                throw new InvalidOperationException("Insufficient capacity.");
            return remaining -= count;
        }
    }
}
```

The lock protects one object in one process. Persistence and distributed allocation require a transactional or conditional-write equivalent.

<a id="library-management-system"></a>
### Library Management System

**Simplest Definition:** A library system tracks physical copies and controls the transition between available and borrowed states.

**How to Explain in an Interview:** I would model a physical book copy separately from a title, because a library can own several copies of the same book. Borrowing requires an available copy and a valid borrower, while returning requires an existing loan. Due dates belong to the loan rather than to the catalog title. I would test double borrowing and returning a copy that was never borrowed. This small state machine is easy to understand, but a real library also needs persistent loans, concurrent reservation rules, borrower authorization, and a consistent clock policy.

**Real-World Analogy or Example:** Returning copy B cannot clear the loan on copy A even when both share an ISBN.

**Implementation Details:** BCL only; callers supply `DateOnly` from the library's agreed local calendar.

```csharp
using System;

public sealed record Loan(Guid BorrowerId, DateOnly Due);

public sealed class BookCopy
{
    public Guid Id { get; } = Guid.NewGuid();
    public Loan? CurrentLoan { get; private set; }

    public void Borrow(Guid borrowerId, DateOnly today)
    {
        if (borrowerId == Guid.Empty)
            throw new ArgumentException("Borrower required.", nameof(borrowerId));
        if (CurrentLoan is not null)
            throw new InvalidOperationException("Copy already borrowed.");
        CurrentLoan = new Loan(borrowerId, today.AddDays(14));
    }

    public void Return()
    {
        if (CurrentLoan is null)
            throw new InvalidOperationException("No active loan.");
        CurrentLoan = null;
    }
}
```

Concurrent borrowers need an atomic database transition or concurrency token. Returning must be authorized by the application; this model does not verify identities.

<a id="inventory-management-system"></a>
### Inventory Management System

**Simplest Definition:** Inventory management controls stock movements so quantities cannot become invalid.

**How to Explain in an Interview:** I would distinguish stock on hand from stock reserved for orders, because available stock is the difference rather than a separate unrelated number. Reservations check availability and update state atomically. I would reject negative quantities and make arithmetic overflow explicit. A process-local lock demonstrates the critical section, while a database implementation should use a transaction or conditional update. The trade-off is that maintaining only current quantities is simple, but investigating discrepancies later requires a durable stock movement ledger and identifiers for retry-safe business operations.

**Real-World Analogy or Example:** A warehouse can own ten units while only six remain available because four are reserved.

**Implementation Details:** BCL only; all state reads and writes use the same lock.

```csharp
using System;

public sealed class Stock
{
    private readonly object gate = new();
    private int onHand;
    private int reserved;
    public Stock(int quantity)
    {
        if (quantity < 0) throw new ArgumentOutOfRangeException(nameof(quantity));
        onHand = quantity;
    }
    public int Available { get { lock (gate) return onHand - reserved; } }
    public bool Reserve(int quantity)
    {
        if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity));
        lock (gate)
        {
            if (quantity > onHand - reserved) return false;
            reserved = checked(reserved + quantity);
            return true;
        }
    }
}
```

Reservation expiry, release, shipment, and reconciliation are intentionally separate missing workflows. Do not retry reservations blindly without an idempotency key.

<a id="shopping-cart-application"></a>
### Shopping Cart Application

**Simplest Definition:** A shopping cart collects selected products and quantities and calculates a provisional total.

**How to Explain in an Interview:** I would keep quantities positive, identify products with stable identifiers, and use decimal for prices. The cart total is provisional because availability, tax, shipping, and authoritative prices must be checked again during checkout. I would never trust a price submitted by a browser. A useful design snapshots a trusted catalog price when an item is added, then explicitly revalidates it before creating an order. This improves explainability, although it introduces a trade-off between showing a stable cart price and reflecting recent catalog changes.

**Real-World Analogy or Example:** A saved grocery basket does not guarantee yesterday's discount when checkout happens tomorrow.

**Implementation Details:** BCL only; `trustedUnitPrice` must come from the server-side catalog, not request JSON.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed class Cart
{
    private sealed record Line(decimal UnitPrice, int Quantity);
    private readonly Dictionary<Guid, Line> lines = new();

    public void Set(Guid productId, int quantity, decimal trustedUnitPrice)
    {
        if (productId == Guid.Empty || quantity is < 1 or > 100)
            throw new ArgumentException("Valid product and quantity required.");
        if (trustedUnitPrice < 0m ||
            decimal.Round(trustedUnitPrice, 2) != trustedUnitPrice)
            throw new ArgumentOutOfRangeException(nameof(trustedUnitPrice));
        lines[productId] = new Line(trustedUnitPrice, quantity);
    }

    public decimal Total => lines.Values.Aggregate(
        0m, (sum, line) => checked(sum + line.UnitPrice * line.Quantity));
}
```

This cart is not thread-safe and has no owner identity or persistence. It assumes one currency; never sum unlike currencies or charge the provisional total without checkout validation.

<a id="file-processing-application"></a>
### File Processing Application

**Simplest Definition:** A file processor reads structured input incrementally and produces validated results or explicit errors.

**How to Explain in an Interview:** I would stream a large input rather than load the entire file into memory, and I would define its format before choosing parsing code. Each record should have a clear failure policy, such as reject the file or collect bounded diagnostics. Cancellation and deterministic disposal matter because processing can be long-running. I would also distinguish retrying a read-only calculation from retrying a file import that writes records. Streaming reduces total memory use, but individual record sizes, duplicate handling, and partial imports still need explicit limits.

**Real-World Analogy or Example:** A nightly amount-file import should identify the failing line instead of silently treating malformed money as zero.

**Implementation Details:** .NET 8 BCL only. Input contract: UTF-8, one nonnegative invariant-culture decimal amount per line, no headers or grouping separators.

```csharp
using System;
using System.Globalization;
using System.IO;
using System.Threading;
using System.Threading.Tasks;

public static class AmountFile
{
    public static async Task<decimal> SumAsync(
        string trustedPath, CancellationToken cancellationToken)
    {
        using var reader = new StreamReader(trustedPath);
        decimal total = 0m;
        int lineNumber = 0;
        while (await reader.ReadLineAsync(cancellationToken) is { } line)
        {
            lineNumber++;
            if (line.Length > 64 ||
                !decimal.TryParse(line, NumberStyles.AllowDecimalPoint,
                    CultureInfo.InvariantCulture, out decimal amount) ||
                amount < 0m || decimal.Round(amount, 2) != amount)
                throw new FormatException($"Invalid amount at line {lineNumber}.");
            total = checked(total + amount);
        }
        return total;
    }
}
```

The length check happens after a line is allocated; hostile inputs need an upstream byte/record-size limit or bounded reader. Restrict paths to an approved directory, do not log record contents, and propagate cancellation instead of reporting it as corrupt input.

<a id="advanced"></a>
## Advanced

**Simplest Definition:** Advanced projects make state transitions, trust boundaries, and failure recovery explicit across application layers.

**How to Explain in an Interview:** For an advanced project, I explain the guarantees before the framework choices. I identify the transaction boundary, which identity may perform each operation, and what happens if a request is retried or a dependency fails. I use explicit state transitions and concurrency checks instead of assuming requests arrive in order. An HTTP endpoint is only an adapter around those rules. The trade-off is more design work and operational complexity, so I would not introduce distributed services unless independent ownership or scaling requirements justify that cost.

**Real-World Analogy or Example:** A duplicate checkout request should not create a second order or capture payment twice.

**Implementation Details:** BCL-only versioned workflow core; the caller must authorize before calling it.

```csharp
using System;

public sealed class Approval
{
    private readonly object gate = new();
    private int version;
    private bool approved;

    public bool TryApprove(int expectedVersion)
    {
        if (expectedVersion < 0)
            throw new ArgumentOutOfRangeException(nameof(expectedVersion));
        lock (gate)
        {
            if (version != expectedVersion || approved) return false;
            int next = checked(version + 1);
            approved = true;
            version = next;
            return true;
        }
    }
}
```

This illustrates optimistic-version comparison but stores no durable state. HTTP adapters can map failed version checks to `409 Conflict` or use conditional requests with `412 Precondition Failed`.

| Failure | Typical HTTP mapping | Client-visible content |
|---|---|---|
| Invalid input | 400 | Stable validation messages |
| Unauthenticated caller | 401 | Authentication challenge |
| Authenticated but forbidden | 403 | No sensitive policy details |
| Missing visible resource | 404 | Generic resource absence |
| Version/state conflict | 409 or conditional 412 | Safe conflict description |
| Unexpected exception | 500 | Generic Problem Details, trace identifier |

<a id="employee-management-web-api"></a>
### Employee Management Web API

**Simplest Definition:** An employee Web API exposes employee operations through HTTP while preserving domain rules and access boundaries.

**How to Explain in an Interview:** I would keep the HTTP request model separate from the employee entity so clients cannot overwrite identifiers, salary approvals, or concurrency fields accidentally. The domain validates the requested change, and the adapter maps expected failures to stable status codes rather than returning exception text. For competing edits, I would require a version or conditional request. This core demonstrates a rename operation without hiding infrastructure behind a fake repository. A deployed API still needs authenticated, resource-aware authorization and durable concurrency checks inside the database update.

**Real-World Analogy or Example:** HR editing a name must not overwrite a newer payroll change from another request.

**Implementation Details:** Independent BCL domain core for an HTTP adapter. No framework package is needed here; a real ASP.NET Core 8 adapter requires the Web SDK and must enforce its configured authentication scheme and HR policy.

```csharp
using System;

public enum RenameResult { Updated, InvalidName, Conflict }

public sealed class EmployeeRecord
{
    private readonly object gate = new();
    private string name;
    private int version;
    public EmployeeRecord(string initialName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(initialName);
        if (initialName.Trim().Length > 100)
            throw new ArgumentOutOfRangeException(nameof(initialName));
        name = initialName.Trim();
    }

    public RenameResult Rename(string? requestedName, int expectedVersion)
    {
        if (string.IsNullOrWhiteSpace(requestedName) ||
            requestedName.Trim().Length > 100) return RenameResult.InvalidName;
        lock (gate)
        {
            if (expectedVersion != version) return RenameResult.Conflict;
            int next = checked(version + 1);
            name = requestedName.Trim();
            version = next;
            return RenameResult.Updated;
        }
    }
}
```

Map `InvalidName` to 400, `Conflict` to 409, and success to 204 without exposing private state. This is intentionally a core, not a routed, persisted, authenticated API; the in-process lock cannot protect database rows across servers.

<a id="e-commerce-rest-api"></a>
### E-commerce REST API

**Simplest Definition:** An e-commerce REST API coordinates catalog, checkout, and order resources through explicit HTTP contracts.

**How to Explain in an Interview:** I would treat checkout as a business operation rather than a generic insert endpoint. Prices come from the server, quantities are bounded, and the accepted order captures an immutable price snapshot. I would discuss idempotency keys, inventory reservation, and payment authorization separately because they fail independently. A local transaction cannot make an external payment atomic with a database write. The trade-off is a more explicit workflow with compensating actions, but it avoids pretending that a successful HTTP response alone proves a reliable commerce system.

**Real-World Analogy or Example:** Clicking Pay twice must refer to the same checkout intent rather than create two charges.

**Implementation Details:** BCL-only checkout-total core; trusted catalog lookup and authorization belong to the application boundary.

```csharp
using System;
using System.Collections.Generic;

public sealed record CheckoutItem(Guid ProductId, int Quantity);

public static class Checkout
{
    public static decimal Quote(IReadOnlyList<CheckoutItem> items,
        IReadOnlyDictionary<Guid, decimal> trustedCatalog)
    {
        if (items.Count is < 1 or > 50)
            throw new ArgumentException("Cart must contain 1 to 50 lines.");
        var seen = new HashSet<Guid>();
        decimal total = 0m;
        foreach (var item in items)
        {
            if (item.ProductId == Guid.Empty || item.Quantity is < 1 or > 100 ||
                !seen.Add(item.ProductId))
                throw new ArgumentException("Invalid or duplicate cart line.");
            if (!trustedCatalog.TryGetValue(item.ProductId, out decimal price))
                throw new InvalidOperationException("Product unavailable.");
            if (price < 0m || decimal.Round(price, 2) != price)
                throw new InvalidOperationException("Invalid catalog price.");
            total = checked(total + price * item.Quantity);
        }
        return total;
    }
}
```

This quote excludes tax, shipping, payment, stock reservation, and persistence. A real endpoint maps safe domain errors to 400/409; unexpected failures return generic 500 Problem Details. Store idempotency keys with request fingerprints and outcomes transactionally.

<a id="authentication-and-authorization-api"></a>
### Authentication and Authorization API

**Simplest Definition:** Authentication establishes caller identity; authorization decides what that identity may do.

**How to Explain in an Interview:** I would use an established identity provider rather than invent a password or token service for a demonstration. The API validates the access token's signature, issuer, audience, and lifetime before evaluating permissions. Authentication failure normally produces a challenge, while a valid identity lacking permission receives a forbidden response. I would keep resource ownership checks separate from broad role checks. OAuth provides delegated access, whereas OpenID Connect adds identity sign-in. This choice reduces custom security code, but correct provider configuration, key rotation, and claim mapping remain essential responsibilities.

**Real-World Analogy or Example:** A valid employee badge proves identity, but only a payroll entitlement allows reading salary data.

**Implementation Details:** Independent ASP.NET Core 8 `Program.cs`; requires `Microsoft.NET.Sdk.Web`, ASP.NET Core 8, and NuGet `Microsoft.AspNetCore.Authentication.JwtBearer` **8.0.x**. Imports are explicit. Required configuration: `Identity:Authority` = `https://identity.example.invalid/tenant` and `Identity:Audience` = `employee-api` are placeholders; replace with the real trusted HTTPS issuer/metadata authority and registered API audience. The provider must issue a single `permission` claim equal to `employees.read`. No tokens are minted and no missing-config fallback grants access.

```csharp
using System;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
string authority = builder.Configuration["Identity:Authority"]
    ?? throw new InvalidOperationException("Identity authority required.");
string audience = builder.Configuration["Identity:Audience"]
    ?? throw new InvalidOperationException("Identity audience required.");
if (!Uri.TryCreate(authority, UriKind.Absolute, out var issuerUri) ||
    issuerUri.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(audience))
    throw new InvalidOperationException("Trusted HTTPS identity configuration required.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = authority;
        options.Audience = audience;
        options.RequireHttpsMetadata = true;
        options.IncludeErrorDetails = false;
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true, ValidIssuer = authority,
            ValidateAudience = true, ValidAudience = audience,
            ValidateIssuerSigningKey = true, RequireSignedTokens = true,
            ValidateLifetime = true, RequireExpirationTime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });
builder.Services.AddAuthorization(options =>
    options.AddPolicy("EmployeesRead",
        policy => policy.RequireAuthenticatedUser()
            .RequireClaim("permission", "employees.read")));
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/employees/me", (ClaimsPrincipal caller) =>
{
    string? subject = caller.FindFirst("sub")?.Value;
    return string.IsNullOrWhiteSpace(subject)
        ? Results.Forbid()
        : Results.Ok(new { Subject = subject });
}).RequireAuthorization("EmployeesRead");
app.Run();
```

Signing keys are obtained through trusted HTTPS discovery and rotation, not accepted from arbitrary token input. Match `ValidIssuer` exactly, including provider-specific path/trailing slash. The placeholder cannot authenticate anyone. Configure development/hosting HTTPS certificates; do not log bearer tokens. There is no employee database or tenant/row-level authorization here.

<a id="order-management-system"></a>
### Order Management System

**Simplest Definition:** An order system controls permitted transitions through an order's lifecycle.

**How to Explain in an Interview:** I would model an order as a state machine, because the rules depend on what has already happened. An unpaid order cannot be shipped, and a shipped order should not be cancelled through the ordinary cancellation path. Payment confirmation must come from a verified integration, not an arbitrary client flag. I would persist transitions with a concurrency token and record integration events reliably. The trade-off is more explicit transition code, but it makes retries, illegal operations, and compensation requirements much easier to explain and test.

**Real-World Analogy or Example:** A warehouse accepts a shipping instruction only after payment has been confirmed.

**Implementation Details:** BCL-only state core. `ConfirmPayment` assumes a separately authenticated and verified payment event.

```csharp
using System;

public enum OrderState { Pending, Paid, Shipped, Cancelled }

public sealed class Order
{
    public Guid Id { get; } = Guid.NewGuid();
    public OrderState State { get; private set; } = OrderState.Pending;
    public void ConfirmPayment() => Move(OrderState.Pending, OrderState.Paid);
    public void Ship() => Move(OrderState.Paid, OrderState.Shipped);
    public void Cancel() => Move(OrderState.Pending, OrderState.Cancelled);

    private void Move(OrderState expected, OrderState next)
    {
        if (State != expected)
            throw new InvalidOperationException("Order transition not permitted.");
        State = next;
    }
}
```

Duplicate payment events currently fail; a real integration persists event IDs and distinguishes safe duplicates from conflicting messages. Concurrent transitions need database atomicity. Paid cancellations require a separate refund workflow.

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Paid: verified payment
    Pending --> Cancelled: cancellation
    Paid --> Shipped: fulfillment
    Shipped --> [*]
    Cancelled --> [*]
```

<a id="microservices-based-application"></a>
### Microservices-Based Application

**Simplest Definition:** A microservices application separates independently owned capabilities into services that communicate over explicit contracts.

**How to Explain in an Interview:** I would split services around business ownership and independent deployment needs, not around every database table. Network calls introduce timeouts and partial failure, so a workflow cannot rely on ordinary in-process transaction assumptions. I would use durable events, idempotent consumers, and an outbox where changes and outgoing messages must agree. The trade-off includes operational cost, eventual consistency, and harder debugging. A modular monolith is often a better starting point; microservices are justified by concrete organizational or scaling constraints rather than being an automatic architectural upgrade.

**Real-World Analogy or Example:** Inventory can process an order event twice after redelivery, but it must reserve stock only once.

**Implementation Details:** BCL-only single-process idempotent consumer core. Validation and state changes share one lock; duplicate event IDs with different payloads are rejected.

```csharp
using System;
using System.Collections.Generic;

public sealed record ReserveStock(Guid EventId, int Quantity);

public sealed class InventoryConsumer
{
    private readonly object gate = new();
    private readonly Dictionary<Guid, int> processed = new();
    private int available;
    public InventoryConsumer(int stock)
    {
        if (stock < 0) throw new ArgumentOutOfRangeException(nameof(stock));
        available = stock;
    }

    public bool Handle(ReserveStock message)
    {
        if (message.EventId == Guid.Empty || message.Quantity <= 0)
            throw new ArgumentException("Invalid reservation event.");
        lock (gate)
        {
            if (processed.TryGetValue(message.EventId, out int prior))
            {
                if (prior != message.Quantity)
                    throw new InvalidOperationException("Event identity reused.");
                return true;
            }
            if (message.Quantity > available) return false;
            processed.Add(message.EventId, message.Quantity);
            available -= message.Quantity;
            return true;
        }
    }
}
```

This is not a durable inbox: restart forgets deduplication and stock. Persist inbox and stock changes in one local transaction, acknowledge only after commit, bound retention, authenticate producers, and use retry/dead-letter policies. Outbox/inbox patterns yield effectively-once business effects under defined constraints, not magical end-to-end exactly-once delivery.
