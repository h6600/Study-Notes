Notes are prepared by Harshal Dhake

<pre>
<a href="#practical-projects">7. PRACTICAL PROJECTS</a>
    │
    ├── <a href="#beginner">Beginner</a>
    │   ├── <a href="#student-management">Student Management System</a>
    │   ├── <a href="#bank-account">Bank Account System</a>
    │   └── <a href="#employee-management">Employee Management System</a>
    │
    ├── <a href="#intermediate">Intermediate</a>
    │   ├── <a href="#library-management">Library Management System</a>
    │   ├── <a href="#shopping-cart">Shopping Cart System</a>
    │   └── <a href="#inventory-management">Inventory Management System</a>
    │
    └── <a href="#advanced">Advanced</a>
        ├── <a href="#atm-design">ATM System Design</a>
        ├── <a href="#parking-lot">Parking Lot System Design</a>
        ├── <a href="#ecommerce">E-commerce Application</a>
        └── <a href="#aspnet-api">ASP.NET Core Web API</a>
</pre>

Snippet setup: use **.NET 10 SDK / C# 14**, targeting `net10.0`, with nullable reference types enabled. Every C# fence is an independent example with its own supporting types and usings; do not combine duplicate names. Most are BCL-only domain cores that can be called from a console app or test. The final API uses **Microsoft.NET.Sdk.Web** and the built-in ASP.NET Core shared framework, without EF Core or third-party packages. No projects or dependencies are created here.

These are compact, working **core behaviors**, not production-complete applications. In-memory state disappears at restart and locks protect only one process. Real deployments need persistent storage, transactional/concurrency policies, authentication, authorization, observability, and tests at infrastructure boundaries.

<a id="practical-projects"></a>
# 7. PRACTICAL PROJECTS

**Simplest Definition:** A practical OOP project turns requirements into objects that protect rules and collaborate to complete useful operations.

**How to Explain in an Interview:** “I present a project by stating the use case, the invariants, and one important failure path before discussing classes. For an appointment system, a valid appointment has a positive duration and cannot overlap another appointment for the same resource. I put those checks behind one operation instead of allowing callers to mutate a list directly. Then I explain where the demonstration stops: an in-process lock is not database concurrency control. This shows both object-oriented design and awareness of the extra work needed to run it reliably.”

**Real-World Analogy or Example:** A meeting-room booking desk accepts reservations only if the room is free; changing the UI must not bypass that rule.

**Implementation Details:** BCL-only booking aggregate; intervals are half-open, so back-to-back bookings are valid.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed record Booking(Guid Id, DateTimeOffset Start, DateTimeOffset End);
public sealed class RoomCalendar
{
    private readonly object gate = new();
    private readonly List<Booking> bookings = new();

    public Booking Reserve(DateTimeOffset start, DateTimeOffset end)
    {
        if (end <= start) throw new ArgumentException("End must follow start.");
        lock (gate)
        {
            if (bookings.Any(x => start < x.End && x.Start < end))
                throw new InvalidOperationException("Room is occupied.");
            var booking = new Booking(Guid.NewGuid(), start, end);
            bookings.Add(booking);
            return booking;
        }
    }
}
```

The overlap scan is O(n); persistent scheduling may need indexed range queries plus database-enforced serialization/constraints. `DateTimeOffset` represents instants with offsets, not full recurring time-zone rules. Validate ambiguous local times before converting them. The lock prevents check-then-add races only for this calendar instance.

```mermaid
flowchart LR
    Requirement[Use case and invariant] --> Core[Encapsulated domain core]
    Core --> Tests[Happy path and failure tests]
    Tests --> Adapters[UI and persistence adapters]
    Adapters --> Operations[Auth, concurrency, observability]
```

---

<a id="beginner"></a>
## Beginner

**Simplest Definition:** Beginner projects practice encapsulation, identity, validation, and small collections without requiring distributed infrastructure.

**How to Explain in an Interview:** “At beginner level, I want to demonstrate that invalid state cannot easily enter the system. I start with a small domain type, give it meaningful operations, and validate both construction and later changes. For example, a grade cannot be below zero or above one hundred, so I represent it with a validated value object rather than passing unlabelled integers everywhere. This adds a little code, but it centralizes the rule. I keep the interface simple and explicitly separate parsing user input from enforcing business validity.”

**Real-World Analogy or Example:** A grading form may accept text, but the official grade register accepts only validated grades.

**Implementation Details:** BCL-only reference value object; a class avoids the unvalidated default value that a struct would allow.

```csharp
using System;

public sealed record Grade
{
    public int Value { get; }
    public bool Passed => Value >= 50;

    public Grade(int value)
    {
        if (value is < 0 or > 100)
            throw new ArgumentOutOfRangeException(nameof(value));
        Value = value;
    }
    public static bool TryParse(string? text, out Grade? grade)
    {
        grade = null;
        if (!int.TryParse(text, out int value) || value is < 0 or > 100)
            return false;
        grade = new Grade(value);
        return true;
    }
}
```

`TryParse` treats bad input as expected, while direct invalid construction throws. A record gives value-based equality. Reference types can still be `null`; consumers must validate nullable inputs at boundaries. The grade range and pass mark are explicit demonstration policies, not universal academic rules.

---

<a id="student-management"></a>
### Student Management System

**Simplest Definition:** A student management system keeps student identities, course enrollments, and academic information consistent.

**How to Explain in an Interview:** “I model a student with a stable identifier and controlled enrollment operations. A course code identifies the course, while enrollment is a relationship rather than a public list anyone can modify. My first invariants are that a student has a valid name, duplicate course enrollment is rejected, and an enrollment limit cannot be exceeded. A hash set makes duplicate checks efficient. For a real college, course capacity, prerequisites, and concurrent registration require a separate enrollment workflow and durable constraints, rather than stuffing every rule into the student class.”

**Real-World Analogy or Example:** A student's registration card can list a course once, but the registrar still controls whether the course has seats.

**Implementation Details:** BCL-only student aggregate with case-insensitive course identifiers and a defensive enrollment snapshot.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed class Student
{
    private readonly HashSet<string> courses =
        new(StringComparer.OrdinalIgnoreCase);
    public Guid Id { get; } = Guid.NewGuid();
    public string Name { get; }
    public string[] Courses => courses.OrderBy(x => x).ToArray();

    public Student(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name required.", nameof(name));
        Name = name.Trim();
    }
    public bool Enroll(string courseCode)
    {
        if (string.IsNullOrWhiteSpace(courseCode))
            throw new ArgumentException("Course required.", nameof(courseCode));
        string normalized = courseCode.Trim();
        if (courses.Contains(normalized)) return false;
        if (courses.Count >= 6)
            throw new InvalidOperationException("Semester limit reached.");
        return courses.Add(normalized);
    }
    public bool Drop(string courseCode)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(courseCode);
        return courses.Remove(courseCode.Trim());
    }
}
```

Average enrollment lookup is O(1); the sorted snapshot costs O(n log n) and allocates an array. This aggregate is not thread-safe. A database should enforce uniqueness of `(StudentId, CourseId)` across requests. Name updates, semester identity, authorization, and shared course capacity are intentionally outside this core.

---

<a id="bank-account"></a>
### Bank Account System

**Simplest Definition:** A bank account system records deposits and withdrawals while preventing invalid balances.

**How to Explain in an Interview:** “I model the balance as private state and expose deposit and withdrawal operations instead of a public setter. Every amount must be positive, and a withdrawal must not create an unauthorized overdraft. I use decimal for monetary arithmetic and make the insufficient-funds outcome explicit. A lock can protect this in-memory account from simultaneous threads, but it does not create a durable banking ledger. Production transfers need atomic updates across accounts, transaction identifiers, currency rules, authentication, and a reconciliation strategy for uncertain external outcomes.”

**Real-World Analogy or Example:** A cashier cannot erase a passbook balance and write any number; deposits and withdrawals are controlled operations with recorded reasons.

**Implementation Details:** BCL-only single-currency, two-decimal-place account. Balance checks and mutations use the same lock.

```csharp
using System;

public sealed class BankAccount
{
    private readonly object gate = new();
    private decimal balance;
    public Guid Id { get; } = Guid.NewGuid();
    public decimal Balance { get { lock (gate) return balance; } }

    private static void Validate(decimal amount)
    {
        if (amount <= 0 || decimal.Round(amount, 2) != amount)
            throw new ArgumentOutOfRangeException(nameof(amount));
    }
    public void Deposit(decimal amount)
    {
        Validate(amount);
        lock (gate) balance = checked(balance + amount);
    }
    public bool TryWithdraw(decimal amount)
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

Insufficient funds is `false`, not an unexpected infrastructure exception. This design rejects fractional minor units rather than silently rounding. Real currencies have different scales. A decimal overflow leaves the deposit unchanged. No durable ledger, account ownership checks, cross-account transaction, or request deduplication is provided; retrying a successful withdrawal can debit twice.

---

<a id="employee-management"></a>
### Employee Management System

**Simplest Definition:** An employee management system maintains employee records and applies employment rules such as leave eligibility.

**How to Explain in an Interview:** “For an employee project, I choose behavior that is more meaningful than storing names and salaries. A leave account should reject invalid requests and prevent an employee from consuming more leave than is available. I inject the current date into an operation instead of reading the system clock deep inside it, making boundary tests deterministic. Encapsulation keeps the remaining balance consistent. A complete HR system would additionally distinguish working days, holidays, approvals, and legal policies, so I would not claim a simple calendar-day example solves payroll compliance.”

**Real-World Analogy or Example:** An HR leave ledger deducts days only after checking both the requested period and the employee's remaining entitlement.

**Implementation Details:** BCL-only calendar-day leave example; overlapping periods are rejected.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed record LeavePeriod(DateOnly Start, DateOnly End);
public sealed class EmployeeLeave
{
    private readonly List<LeavePeriod> approved = new();
    public string EmployeeId { get; }
    public int RemainingDays { get; private set; }

    public EmployeeLeave(string employeeId, int entitlement)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(employeeId);
        if (entitlement < 0) throw new ArgumentOutOfRangeException(nameof(entitlement));
        EmployeeId = employeeId;
        RemainingDays = entitlement;
    }
    public bool TryBook(DateOnly start, DateOnly end, DateOnly today)
    {
        if (start < today || end < start)
            throw new ArgumentException("Invalid leave period.");
        int days = end.DayNumber - start.DayNumber + 1;
        if (days > RemainingDays
            || approved.Any(x => start <= x.End && x.Start <= end))
            return false;
        approved.Add(new LeavePeriod(start, end));
        RemainingDays -= days;
        return true;
    }
}
```

Inclusive date ranges make a one-day request cost one day. The overlap scan is O(n); this class is not thread-safe or persistent. Never accept `today` directly from an untrusted client: the application supplies it from a trusted clock and business time zone. Leave year rollover, cancellations/refunds, manager approval, and employee-data authorization need additional policies.

---

<a id="intermediate"></a>
## Intermediate

**Simplest Definition:** Intermediate projects coordinate several domain concepts and protect invariants across operations and changing state.

**How to Explain in an Interview:** “At intermediate level, I focus on rules that span more than one field or object. A reservation consumes limited capacity, and cancelling it must release exactly the reserved amount without increasing capacity twice. I make reservation identity explicit, so cancellation can be idempotent. I also discuss the check-then-act race: checking availability and reducing it must be one atomic operation. A local lock demonstrates the principle, while a multi-instance deployment needs transactions or conditional writes. The trade-off is stronger coordination and more state than a simple CRUD list.”

**Real-World Analogy or Example:** A theatre puts a hold on seats and uses a unique booking receipt to release that hold once.

**Implementation Details:** BCL-only capacity reservation core with atomic reserve/release and duplicate-release protection.

```csharp
using System;
using System.Collections.Generic;

public sealed class CapacityPool
{
    private readonly object gate = new();
    private readonly Dictionary<Guid, int> holds = new();
    private int available;
    public CapacityPool(int capacity)
    {
        if (capacity < 0) throw new ArgumentOutOfRangeException(nameof(capacity));
        available = capacity;
    }
    public Guid? Reserve(int count)
    {
        if (count <= 0) throw new ArgumentOutOfRangeException(nameof(count));
        lock (gate)
        {
            if (count > available) return null;
            var id = Guid.NewGuid();
            holds.Add(id, count);
            available -= count;
            return id;
        }
    }
    public bool Release(Guid reservationId)
    {
        lock (gate)
        {
            if (!holds.Remove(reservationId, out int count)) return false;
            available += count;
            return true;
        }
    }
}
```

`null` means insufficient capacity; `false` means no active hold. Retained holds consume O(active reservations) memory. This example has no expiry or purchase finalization; production reservations need explicit lifecycle rules and durable cleanup. Never use a separate availability read as authorization to reserve later.

---

<a id="library-management"></a>
### Library Management System

**Simplest Definition:** A library system tracks physical copies, members, loans, and returns, ensuring one copy has at most one active loan.

**How to Explain in an Interview:** “I separate a book title from its physical copies because two copies of the same title can be borrowed independently. The lending operation validates member identity and atomically checks whether the selected copy is already on loan. Returns should be safe to repeat and must not remove somebody else's newer loan by using only a copy identifier. I therefore issue a loan identifier as well. This design handles the core circulation rule, while real libraries still need member eligibility, reservations, fines, and database uniqueness for active loans.”

**Real-World Analogy or Example:** Two identical novels have different barcode stickers. The checkout receipt identifies one borrowing event, not just the title.

**Implementation Details:** BCL-only catalog with copy IDs and loan IDs. The caller supplies a trusted business date.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed record Loan(Guid Id, string CopyId, string MemberId, DateOnly Due);
public sealed class Library
{
    private readonly object gate = new();
    private readonly HashSet<string> copies;
    private readonly Dictionary<string, Loan> active = new(StringComparer.Ordinal);
    public Library(IEnumerable<string> copyIds)
    {
        ArgumentNullException.ThrowIfNull(copyIds);
        var ids = copyIds.ToArray();
        if (ids.Any(string.IsNullOrWhiteSpace))
            throw new ArgumentException("Copy IDs required.", nameof(copyIds));
        copies = new HashSet<string>(ids, StringComparer.Ordinal);
    }
    public Loan Borrow(string copyId, string memberId, DateOnly today)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(copyId);
        ArgumentException.ThrowIfNullOrWhiteSpace(memberId);
        var due = today.AddDays(14);
        lock (gate)
        {
            if (!copies.Contains(copyId)) throw new KeyNotFoundException("Copy missing.");
            if (active.ContainsKey(copyId))
                throw new InvalidOperationException("Copy already borrowed.");
            var loan = new Loan(Guid.NewGuid(), copyId, memberId, due);
            active.Add(copyId, loan);
            return loan;
        }
    }
    public bool Return(string copyId, Guid loanId)
    {
        lock (gate)
        {
            if (!active.TryGetValue(copyId, out var loan) || loan.Id != loanId)
                return false;
            return active.Remove(copyId);
        }
    }
}
```

Lookup is expected O(1); data and loans are in memory. An invalid extreme date can make `AddDays` throw before state changes. The loan ID prevents an old return request from closing a later borrowing of the same copy. Production APIs should translate missing-copy and already-borrowed outcomes deliberately, not leak exceptions, and authenticate staff or the borrowing member.

---

<a id="shopping-cart"></a>
### Shopping Cart System

**Simplest Definition:** A shopping cart groups product quantities and calculates a provisional total before checkout.

**How to Explain in an Interview:** “I make a cart own its quantities and prevent zero, negative, or excessive quantities. Product identity is distinct from the current product price, so I do not trust a price posted by the browser. At display time I calculate a quote from a server-side price source, and at checkout I revalidate prices and stock. A cart is not an order and does not automatically reserve inventory. Keeping those concepts separate avoids promising availability too early, although the user experience must explain when a quoted price or available quantity changes.”

**Real-World Analogy or Example:** Placing items in a physical basket does not lock the supermarket's price labels or guarantee a card payment will succeed.

**Implementation Details:** BCL-only cart. A quote dictionary represents an authoritative, single-currency price snapshot, not client input.

```csharp
using System;
using System.Collections.Generic;

public sealed class Cart
{
    private readonly Dictionary<string, int> quantities =
        new(StringComparer.Ordinal);
    public void SetQuantity(string productId, int quantity)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(productId);
        if (quantity is < 0 or > 99)
            throw new ArgumentOutOfRangeException(nameof(quantity));
        if (quantity == 0) quantities.Remove(productId);
        else quantities[productId] = quantity;
    }
    public decimal Quote(IReadOnlyDictionary<string, decimal> prices)
    {
        ArgumentNullException.ThrowIfNull(prices);
        decimal total = 0;
        foreach (var line in quantities)
        {
            if (!prices.TryGetValue(line.Key, out decimal price))
                throw new InvalidOperationException("Product unavailable.");
            if (price < 0) throw new InvalidOperationException("Invalid catalog price.");
            total = checked(total + price * line.Value);
        }
        return total;
    }
}
```

Quote calculation is O(distinct products). The cart is mutable and not thread-safe; concurrent browser tabs need a version check or merge policy. Discounts, taxes, shipping, currencies, and rounding are intentionally excluded. Do not hold a database transaction open while a customer browses. At checkout, persist immutable order lines and a quote/version policy rather than relying on this changing cart.

---

<a id="inventory-management"></a>
### Inventory Management System

**Simplest Definition:** Inventory management records stock receipts and issues while preventing unauthorized negative quantities.

**How to Explain in an Interview:** “I treat stock changes as operations with a reason or movement identifier, not arbitrary assignments to quantity. When a scanner retries a stock receipt after a timeout, the same movement identifier should not add the stock twice. I store the operation payload alongside the identifier so reuse with different data is detected. Quantity checks and deduplication must be atomic. An in-memory implementation demonstrates those invariants, but production needs a durable movement ledger and transaction or conditional-update policy shared across all warehouse processes.”

**Real-World Analogy or Example:** A delivery note is stamped once; scanning the same note again should not create a second pallet in the stock ledger.

**Implementation Details:** BCL-only stock item; signed deltas represent receipts and issues.

```csharp
using System;
using System.Collections.Generic;

public sealed class StockItem
{
    private readonly object gate = new();
    private readonly Dictionary<Guid, int> movements = new();
    private int quantity;
    public int Quantity { get { lock (gate) return quantity; } }

    public bool Apply(Guid movementId, int delta)
    {
        if (movementId == Guid.Empty || delta == 0)
            throw new ArgumentException("Movement ID and nonzero delta required.");
        lock (gate)
        {
            if (movements.TryGetValue(movementId, out int priorDelta))
            {
                if (priorDelta != delta)
                    throw new InvalidOperationException("Movement ID reused.");
                return false;
            }
            int next = checked(quantity + delta);
            if (next < 0) throw new InvalidOperationException("Insufficient stock.");
            movements.Add(movementId, delta);
            quantity = next;
            return true;
        }
    }
}
```

`false` means the same movement was already applied; rejected movements are not recorded. Retry a rejection only after revalidating intent. The movement map grows without bound, so a real ledger needs retention and reconciliation policies without losing required deduplication history. A database transaction provides atomicity; a concurrency token/conditional update prevents stale quantity writes. Neither is supplied by a process-local lock across multiple servers.

---

<a id="advanced"></a>
## Advanced

**Simplest Definition:** Advanced projects handle partial failure, concurrency, security boundaries, and operations that may be retried.

**How to Explain in an Interview:** “For advanced designs, the happy path is not enough. A client may retry after the server committed but before the response arrived, so I need idempotency as well as validation. I scope an idempotency key to the caller and operation, bind it to the request payload, and return the original result for the same request. A local dictionary is a useful teaching implementation, but it fails across restarts or replicas. Durable processing needs unique constraints, atomic state transitions, and recovery for work that was started but not completed.”

**Real-World Analogy or Example:** A numbered parcel receipt identifies one shipment. Reprinting the same receipt does not ship another parcel, and changing the destination requires a different operation.

**Implementation Details:** BCL-only, synchronized receipt allocation. Key reuse with different payloads is rejected.

```csharp
using System;
using System.Collections.Generic;

public sealed record ShipmentRequest(string Address, int Parcels);
public sealed record ShipmentReceipt(Guid Id, ShipmentRequest Request);
public sealed class ShipmentDesk
{
    private readonly object gate = new();
    private readonly Dictionary<(string Caller, string Key), ShipmentReceipt> issued = new();
    public ShipmentReceipt Create(
        string caller, string key, ShipmentRequest request)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(caller);
        ArgumentException.ThrowIfNullOrWhiteSpace(key);
        ArgumentNullException.ThrowIfNull(request);
        if (request.Parcels <= 0 || string.IsNullOrWhiteSpace(request.Address))
            throw new ArgumentException("Valid shipment required.");
        lock (gate)
        {
            var identity = (caller, key);
            if (issued.TryGetValue(identity, out var prior))
            {
                if (prior.Request != request)
                    throw new InvalidOperationException("Key payload mismatch.");
                return prior;
            }
            var receipt = new ShipmentReceipt(Guid.NewGuid(), request);
            issued.Add(identity, receipt);
            return receipt;
        }
    }
}
```

`caller` must come from authenticated server context, not a spoofable body field. Receipt creation is not actual dispatch. A real dispatch worker needs durable work storage/outbox, retry policy, and downstream deduplication. Retaining keys costs memory; expiring them changes the guarantee. Do not execute arbitrary slow network calls under this lock.

| Challenge | Useful mechanism | Important limit |
|---|---|---|
| Repeated command | Idempotency key plus payload match | Must survive required retry window |
| Simultaneous edits | Version/conditional update | Conflicts still need a business policy |
| Database plus external service | Outbox/saga and reconciliation | Not one local ACID transaction |
| Access control | Authentication plus resource authorization | DTO validation is not authorization |

---

<a id="atm-design"></a>
### ATM System Design

**Simplest Definition:** An ATM coordinates authenticated banking requests and physical cash dispensing, including recovery when those actions disagree.

**How to Explain in an Interview:** “I separate the ATM session, bank authorization, and dispenser hardware because they fail independently. A withdrawal needs amount and denomination validation, a bank authorization or hold, and a durable identifier before cash movement. The difficult case is an uncertain dispense result: I must reconcile the device journal rather than blindly retry or immediately refund. My core example models an authenticated session's state transitions. Production design additionally needs encrypted PIN handling, device security, durable journaling, bank settlement, cash inventory, and explicit handling of partial or unknown dispensing outcomes.”

**Real-World Analogy or Example:** A vending machine can charge a card but jam before delivering the item. Whether the item actually dropped determines whether to complete or reverse the charge.

**Implementation Details:** BCL-only state machine. External orchestration calls these transitions after bank/device responses; this is not a real PIN or bank integration.

```csharp
using System;

public enum WithdrawalState
{
    Authenticated, Authorized, Dispensing, Completed, ReversalRequired, Uncertain
}
public sealed class WithdrawalSession
{
    public Guid OperationId { get; } = Guid.NewGuid();
    public WithdrawalState State { get; private set; } = WithdrawalState.Authenticated;
    public decimal Amount { get; private set; }
    public void Authorize(decimal amount, decimal availableBalance, decimal cashAvailable)
    {
        Require(WithdrawalState.Authenticated);
        if (amount <= 0 || amount % 20m != 0
            || amount > availableBalance || amount > cashAvailable)
            throw new InvalidOperationException("Withdrawal not permitted.");
        Amount = amount;
        State = WithdrawalState.Authorized;
    }
    public void BeginDispense()
    {
        Require(WithdrawalState.Authorized);
        State = WithdrawalState.Dispensing;
    }
    public void RecordDispense(bool? fullAmountDispensed)
    {
        Require(WithdrawalState.Dispensing);
        State = fullAmountDispensed switch
        {
            true => WithdrawalState.Completed,
            false => WithdrawalState.ReversalRequired,
            null => WithdrawalState.Uncertain
        };
    }
    private void Require(WithdrawalState expected)
    {
        if (State != expected)
            throw new InvalidOperationException($"Expected {expected}, found {State}.");
    }
}
```

`false` here specifically means **confirmed zero cash dispensed**; partial dispense must be treated as uncertain and reconciled with actual note counts. The example assumes only 20-unit notes and a prior authenticated session. Supplied balances are illustrative snapshots, not authorization guarantees. Persist authorization before dispensing and journal hardware results; serialize operations per session. Never store or log plaintext PINs or implement real PIN verification in domain code.

```mermaid
stateDiagram-v2
    [*] --> Authenticated
    Authenticated --> Authorized: bank hold confirmed
    Authorized --> Dispensing: durable command recorded
    Dispensing --> Completed: full cash confirmed
    Dispensing --> ReversalRequired: zero cash confirmed
    Dispensing --> Uncertain: timeout or partial cash
    Uncertain --> Reconciliation
    ReversalRequired --> Reconciliation
```

The diagram labels describe the production orchestration requirements surrounding the simplified state machine.

---

<a id="parking-lot"></a>
### Parking Lot System Design

**Simplest Definition:** A parking system assigns compatible free spaces, issues tickets, and releases spaces when vehicles leave.

**How to Explain in an Interview:** “I distinguish a vehicle, a physical spot, and a parking session identified by a ticket. Assignment must atomically choose a compatible free spot and mark it occupied; otherwise two entry lanes could receive the same space. For a small design, I prefer the smallest suitable spot so cars do not consume scarce truck spaces unnecessarily. Exit uses the ticket identity and is safe to repeat. A real system also needs payment, lost-ticket policy, occupancy sensors, durable concurrency, and recovery when the barrier opens but recording the exit fails.”

**Real-World Analogy or Example:** A parking attendant gives each driver a claim ticket tied to one bay, and collects it before making that bay available again.

**Implementation Details:** BCL-only allocator; enum order defines size compatibility, not accessible/EV suitability.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public enum VehicleSize { Motorcycle, Car, Truck }
public sealed record Spot(int Id, VehicleSize Size);
public sealed record Ticket(Guid Id, int SpotId, string Plate);
public sealed class ParkingLot
{
    private readonly object gate = new();
    private readonly List<Spot> spots;
    private readonly Dictionary<Guid, Ticket> active = new();
    public ParkingLot(IEnumerable<Spot> spots)
    {
        ArgumentNullException.ThrowIfNull(spots);
        this.spots = spots.ToList();
        if (this.spots.Any(x => x is null || !Enum.IsDefined(x.Size))
            || this.spots.Select(x => x.Id).Distinct().Count() != this.spots.Count)
            throw new ArgumentException("Valid, unique spots required.");
    }
    public Ticket? Enter(string plate, VehicleSize size)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(plate);
        if (!Enum.IsDefined(size)) throw new ArgumentOutOfRangeException(nameof(size));
        plate = plate.Trim().ToUpperInvariant();
        lock (gate)
        {
            if (active.Values.Any(x => x.Plate == plate))
                throw new InvalidOperationException("Vehicle already parked.");
            var occupied = active.Values.Select(x => x.SpotId).ToHashSet();
            var spot = spots.Where(x => x.Size >= size && !occupied.Contains(x.Id))
                .OrderBy(x => x.Size).ThenBy(x => x.Id).FirstOrDefault();
            if (spot is null) return null;
            var ticket = new Ticket(Guid.NewGuid(), spot.Id, plate);
            active.Add(ticket.Id, ticket);
            return ticket;
        }
    }
    public bool Exit(Guid ticketId)
    {
        lock (gate) return active.Remove(ticketId);
    }
}
```

Assignment builds O(occupied) temporary storage and sorts compatible spots; for large lots maintain availability indexes by class. The lock is local, and tickets are bearer-like identifiers, not authorization. Real plate normalization varies by jurisdiction. Never free a spot merely because a payment callback was duplicated; couple exit policy to a durable parking-session state machine.

---

<a id="ecommerce"></a>
### E-commerce Application

**Simplest Definition:** An e-commerce application turns a priced basket into a durable order and coordinates payment, inventory, and fulfillment.

**How to Explain in an Interview:** “I separate catalog, cart, order, payment, and fulfillment because their lifecycles differ. An order captures a price snapshot and follows explicit transitions, rather than changing status through arbitrary setters. Payment webhooks may arrive repeatedly or out of order, so I validate the amount and payment identity and reject impossible transitions. The example focuses on that order boundary. In production, payment and inventory are not one database transaction: I use idempotent commands, an outbox or saga, and reconciliation. This improves recovery but introduces eventual consistency and operational complexity.”

**Real-World Analogy or Example:** A mail-order shop keeps the agreed invoice even if its catalog price changes tomorrow, and ships only after matching the payment to that invoice.

**Implementation Details:** BCL-only order aggregate; constructor line prices must originate from a trusted server-side quote.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public sealed record OrderLine(string Sku, int Quantity, decimal UnitPrice);
public enum OrderState { AwaitingPayment, Paid, Shipped }
public sealed class ShopOrder
{
    private readonly object gate = new();
    private readonly OrderLine[] lines;
    private string? paymentId;
    private OrderState state;
    public Guid Id { get; } = Guid.NewGuid();
    public decimal Total { get; }
    public OrderState State { get { lock (gate) return state; } }
    public IReadOnlyList<OrderLine> Lines => Array.AsReadOnly(lines);

    public ShopOrder(IEnumerable<OrderLine> source)
    {
        ArgumentNullException.ThrowIfNull(source);
        lines = source.ToArray();
        if (lines.Length == 0 || lines.Any(x => x is null
            || string.IsNullOrWhiteSpace(x.Sku) || x.Quantity <= 0 || x.UnitPrice <= 0))
            throw new ArgumentException("Valid order lines required.");
        Total = lines.Aggregate(0m,
            (sum, line) => checked(sum + line.Quantity * line.UnitPrice));
    }
    public bool ConfirmPayment(string externalPaymentId, decimal paidAmount)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(externalPaymentId);
        lock (gate)
        {
            if (paidAmount != Total) throw new InvalidOperationException("Amount mismatch.");
            if (paymentId == externalPaymentId) return false;
            if (state != OrderState.AwaitingPayment)
                throw new InvalidOperationException("Order already paid.");
            paymentId = externalPaymentId;
            state = OrderState.Paid;
            return true;
        }
    }
    public void Ship()
    {
        lock (gate)
        {
            if (state != OrderState.Paid)
                throw new InvalidOperationException("Payment required; ship once.");
            state = OrderState.Shipped;
        }
    }
}
```

The defensive array copy and immutable lines preserve the price snapshot. The example assumes one currency and excludes tax/shipping/discount rules. A payment ID must also be globally unique in durable storage, or one payment could pay two different orders. Verify webhook signatures, merchant, currency, and order association before calling this method. A state change is not proof that a parcel physically shipped. Persist changes with concurrency checks and publish fulfillment commands through a durable outbox.

---

<a id="aspnet-api"></a>
### ASP.NET Core Web API

**Simplest Definition:** An ASP.NET Core Web API exposes application operations over HTTP using explicit request contracts, status codes, and dependency lifetimes.

**How to Explain in an Interview:** “I keep an API endpoint focused on HTTP concerns: validating a request DTO, calling the appropriate operation, and translating its outcome. I distinguish a missing resource from a concurrency conflict and from a server failure. A version in an update request lets the server detect stale writes, while request cancellation flows into actual database or network work. The example uses a synchronized in-memory store to make the behavior concrete. Before production I would add authentication and ownership checks, durable persistence, centralized safe exception responses, integration tests, and an intentional API versioning policy.”

**Real-World Analogy or Example:** A repair desk gives a job number on creation; a clerk updating an old copy of the job sheet must reconcile changes instead of silently overwriting a colleague's update.

**Implementation Details:** Independent, complete teaching `Program.cs` for **Microsoft.NET.Sdk.Web / net10.0**. Built-in framework only; no EF or extra NuGet packages. It creates and reads repair jobs and closes them with an optimistic version check.

```csharp
using System;
using System.Collections.Generic;
using System.Threading;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
builder.Services.AddSingleton<RepairStore>();
var app = builder.Build();
app.UseExceptionHandler(); // Safe generic problem details; never expose exception messages.

app.MapPost("/repairs", (CreateRepair input, RepairStore store, CancellationToken ct) =>
{
    ct.ThrowIfCancellationRequested();
    if (string.IsNullOrWhiteSpace(input.Description)
        || input.Description.Trim().Length > 200)
        return Results.BadRequest(new { error = "Description must contain 1–200 characters." });
    var repair = store.Create(input.Description.Trim());
    return Results.Created($"/repairs/{repair.Id}", repair);
});
app.MapGet("/repairs/{id:guid}", (Guid id, RepairStore store, CancellationToken ct) =>
{
    ct.ThrowIfCancellationRequested();
    var repair = store.Find(id);
    return repair is null ? Results.NotFound() : Results.Ok(repair);
});
app.MapPut("/repairs/{id:guid}/close",
    (Guid id, CloseRepair input, RepairStore store, CancellationToken ct) =>
{
    ct.ThrowIfCancellationRequested();
    if (input.ExpectedVersion < 1) return Results.BadRequest();
    var outcome = store.Close(id, input.ExpectedVersion);
    return outcome switch
    {
        CloseOutcome.NotFound => Results.NotFound(),
        CloseOutcome.Conflict => Results.Conflict(new { error = "Reload the repair." }),
        _ => Results.NoContent()
    };
});
app.Run();

public sealed record CreateRepair(string? Description);
public sealed record CloseRepair(long ExpectedVersion);
public sealed record RepairResponse(
    Guid Id, string Description, bool Closed, long Version);
public enum CloseOutcome { Closed, NotFound, Conflict }
public sealed class RepairStore
{
    private readonly object gate = new();
    private readonly Dictionary<Guid, RepairResponse> repairs = new();
    public RepairResponse Create(string description)
    {
        var repair = new RepairResponse(Guid.NewGuid(), description, false, 1);
        lock (gate) repairs.Add(repair.Id, repair);
        return repair;
    }
    public RepairResponse? Find(Guid id)
    {
        lock (gate) return repairs.GetValueOrDefault(id);
    }
    public CloseOutcome Close(Guid id, long expectedVersion)
    {
        lock (gate)
        {
            if (!repairs.TryGetValue(id, out var repair)) return CloseOutcome.NotFound;
            if (repair.Version != expectedVersion) return CloseOutcome.Conflict;
            if (!repair.Closed)
                repairs[id] = repair with
                {
                    Closed = true, Version = checked(repair.Version + 1)
                };
            return CloseOutcome.Closed;
        }
    }
}
```

The singleton is intentional **only because** the store is synchronized, contains immutable snapshots, and has no scoped dependencies. It is not durable and cannot coordinate replicas. A singleton must never capture a scoped EF DbContext; replace it with scoped application services and a scoped context when adding EF Core. DbContext already provides tracking/unit-of-work semantics; add repositories only for useful boundaries.

Input DTOs cannot set `Closed`, `Id`, or `Version` arbitrarily, preventing that form of overposting. They do not prove the caller owns the job: **this demo has no authentication and must not be exposed as a real repair service**. A stale version returns 409, missing IDs return 404, malformed/invalid input returns 400, and unexpected failures become safe 500 problem details. Never convert database timeouts into 404.

The synchronous dictionary operations have nothing to await; cancellation is checked before work. With EF, use `FindAsync`/`SaveChangesAsync` with the request token and do not share one context across concurrent operations. Cancellation does not undo a commit that already succeeded; POST retries need idempotency keys if duplicate creation is unacceptable. Central handlers should avoid writing to aborted requests and must not leak stack traces or credentials.

| Request | Successful result | Important alternative |
|---|---|---|
| `POST /repairs` | 201 plus `Location` and version 1 | 400 invalid description |
| `GET /repairs/{id}` | 200 immutable response snapshot | 404 absent ID |
| `PUT /repairs/{id}/close` | 204, version increments once | 409 stale version; 404 absent ID |

Closing an already-closed repair with its current version returns 204 without another increment. Repeating the original version after a successful close returns 409: this sample uses strict optimistic preconditions, not transparent command deduplication.
