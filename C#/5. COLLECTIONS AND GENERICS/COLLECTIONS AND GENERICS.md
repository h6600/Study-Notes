Notes are prepared by Harshal Dhake

<pre>
<a href="#n5">5. COLLECTIONS AND GENERICS</a>
│   │
│   ├── <a href="#n5-1">5.1 Non-Generic Collections</a>
│   │   ├── <a href="#arraylist">ArrayList</a>
│   │   ├── <a href="#hashtable">Hashtable</a>
│   │   ├── <a href="#queue">Queue</a>
│   │   └── <a href="#stack">Stack</a>
│   │
│   ├── <a href="#n5-2">5.2 Generic Collections</a>
│   │   ├── <a href="#list-t">List&lt;T&gt;</a>
│   │   ├── <a href="#dictionary">Dictionary&lt;TKey, TValue&gt;</a>
│   │   ├── <a href="#hashset">HashSet&lt;T&gt;</a>
│   │   ├── <a href="#queue-t">Queue&lt;T&gt;</a>
│   │   ├── <a href="#stack-t">Stack&lt;T&gt;</a>
│   │   ├── <a href="#sortedlist">SortedList&lt;TKey, TValue&gt;</a>
│   │   └── <a href="#sorteddictionary">SortedDictionary&lt;TKey, TValue&gt;</a>
│   │
│   ├── <a href="#n5-3">5.3 Collection Interfaces</a>
│   │   ├── <a href="#ienumerable">IEnumerable&lt;T&gt;</a>
│   │   ├── <a href="#ienumerator">IEnumerator&lt;T&gt;</a>
│   │   ├── <a href="#icollection">ICollection&lt;T&gt;</a>
│   │   ├── <a href="#ilist">IList&lt;T&gt;</a>
│   │   ├── <a href="#ireadonlylist">IReadOnlyList&lt;T&gt;</a>
│   │   └── <a href="#idictionary">IDictionary&lt;TKey, TValue&gt;</a>
│   │
│   └── <a href="#n5-4">5.4 Generics</a>
│       ├── <a href="#generic-classes">Generic Classes</a>
│       ├── <a href="#generic-methods">Generic Methods</a>
│       ├── <a href="#generic-interfaces">Generic Interfaces</a>
│       ├── <a href="#generic-constraints">Generic Constraints</a>
│       ├── <a href="#covariance">Covariance</a>
│       └── <a href="#contravariance">Contravariance</a>
│
</pre>

Examples are independent C# 12/.NET 8 console snippets using the SDK's standard implicit usings (`System`, `System.Collections.Generic`, `System.Linq`, etc.); extra namespaces appear explicitly. No packages are required. Run one snippet at a time; type declarations follow top-level statements. Complexity assumes the indicated concrete implementation, not merely its interface.

<a id="n5"></a>
# 5. COLLECTIONS AND GENERICS

**Simplest Definition:** Collections organize multiple values. Generics let collections and algorithms retain their element types without duplicating code.

**How to Explain in an Interview:** I choose a collection from the operations my workload actually needs, not just from familiarity with List. Ordered access, uniqueness, lookup, and insertion patterns lead to different structures. Generic collections give compile-time type checking and usually avoid boxing value types. I also discuss memory, ordering guarantees, equality rules, and whether callers can mutate shared state. Complexity claims need qualifications: hash lookup is expected constant time under suitable hashing, while growing an array occasionally requires copying all existing elements.

**Real-World Analogy or Example:** A warehouse uses different storage systems for numbered shelves, unique product codes, and first-in-first-out dispatch.

**Implementation Details:**
```csharp
var pending = new Queue<string>();
var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
foreach (string order in new[] { "A17", "a17", "B20" })
    if (seen.Add(order))
        pending.Enqueue(order);
while (pending.TryDequeue(out string? order))
    Console.WriteLine(order);
```
The set deduplicates while the queue preserves arrival order. These mutable collections are not safe for concurrent writers without synchronization.

```mermaid
flowchart TD
    A[Required operation] --> B{Keyed access?}
    B -->|Yes, unordered| C[Dictionary: expected fast lookup]
    B -->|Yes, sorted| D[SortedList or SortedDictionary]
    B -->|No| E{Sequence policy?}
    E -->|Indexed| F[List]
    E -->|FIFO| G[Queue]
    E -->|LIFO| H[Stack]
    E -->|Unique membership| I[HashSet]
```

| Structure | Lookup/access | Add/remove qualification | Ordering |
|---|---|---|---|
| `List<T>` | Index O(1), search O(n) | Append amortized O(1); middle shift O(n) | Positional |
| `Dictionary<K,V>` | Expected O(1), worst O(n) | Expected amortized O(1); resize O(n) | No contractual sorted order |
| `HashSet<T>` | Expected O(1), worst O(n) | Expected amortized O(1) | No ordering guarantee |
| `Queue<T>` / `Stack<T>` | Peek O(1), search O(n) | Enqueue/push amortized O(1); dequeue/pop O(1) | FIFO / LIFO |
| `SortedList<K,V>` | Key O(log n), indexed O(1) | Typically O(n) shifts | Key comparer |
| `SortedDictionary<K,V>` | Key O(log n) | O(log n) tree updates | Key comparer |

<a id="n5-1"></a>
## 5.1 Non-Generic Collections

**Simplest Definition:** Non-generic collections store elements through `object`. They accept mixed runtime types rather than enforcing one element type at compile time.

**How to Explain in an Interview:** Non-generic collections are mainly relevant when maintaining older APIs or interoperating with code written before generics. Because they accept object, inserting a value type boxes it and reading a specific type generally requires a cast. The compiler cannot prevent mixing unrelated values, so errors move into runtime paths. I would normally migrate toward generic alternatives, but not change a public legacy contract casually. At an integration boundary, I validate or convert the contents once rather than scatter casts throughout application code.

**Real-World Analogy or Example:** An unlabelled storage bin accepts anything, so workers must inspect each item before using it.

**Implementation Details:**
```csharp
using System.Collections;
IList legacy = new ArrayList { 10, "unexpected", 20 };
var numbers = new List<int>();
foreach (object? item in legacy)
{
    if (item is not int value)
    {
        Console.WriteLine("Rejected non-integer");
        continue;
    }
    numbers.Add(value);
}
Console.WriteLine(numbers.Sum());
```
`Cast<int>()` would throw on the string; `OfType<int>()` silently filters it. Choose rejection versus filtering deliberately.

<a id="arraylist"></a>
### ArrayList

**Simplest Definition:** `ArrayList` is a resizable indexed collection of objects. It is the legacy counterpart of `List<T>`.

**How to Explain in an Interview:** ArrayList provides a growable array with indexed access, but its elements are exposed as object. This makes mixed values possible and forces runtime checks when recovering domain types. Indexing is constant time, appending is amortized constant time, and insertion in the middle shifts elements. I would use List of a known type in new code for safety and to avoid boxing integers or structs. ArrayList still matters when reading legacy signatures, where conversion should happen at a clearly validated boundary.

**Real-World Analogy or Example:** A numbered tray can expand, but its slots do not specify which kinds of objects belong there.

**Implementation Details:**
```csharp
using System.Collections;
var values = new ArrayList(capacity: 4) { 12, 24 };
values.Insert(1, 18);
if (values[1] is int count)
    Console.WriteLine(count + 1);
values.RemoveAt(0);
Console.WriteLine(values.Count);
```
Integers are boxed on insertion. Invalid indices throw, and structural modification during enumeration generally invalidates its enumerator.

<a id="hashtable"></a>
### Hashtable

**Simplest Definition:** `Hashtable` maps object keys to object values using hashing. Its keys must be unique under its equality rules.

**How to Explain in an Interview:** Hashtable is the older object-based hash map. A key's hash code selects candidate storage, and equality determines whether a matching entry exists. Good distribution gives expected constant-time lookup, but collisions and resizing make blanket constant-time claims inaccurate. I prefer Dictionary for typed keys and values, while recognizing Hashtable in older infrastructure. Comparers must treat equal keys as having equal hash codes, and keys must not change in ways that affect hashing after insertion. Enumeration order should never become business logic.

**Real-World Analogy or Example:** A legacy employee directory accepts arbitrary badge objects and returns untyped employee records.

**Implementation Details:**
```csharp
using System.Collections;
var employees = new Hashtable(StringComparer.OrdinalIgnoreCase)
{
    ["E7"] = "Mina"
};
if (employees.ContainsKey("e7"))
    Console.WriteLine((string?)employees["e7"]);
employees["E7"] = "Mina Patel";
```
Null keys are rejected; null values are allowed. The indexer returns null for a missing key too, so use `ContainsKey` when that distinction matters.

<a id="queue"></a>
### Queue

**Simplest Definition:** Non-generic `Queue` stores objects in first-in-first-out order. Enqueue adds at the back and dequeue removes from the front.

**How to Explain in an Interview:** Queue models work that should be processed in arrival order. Its non-generic form accepts object, which introduces boxing and runtime type checks for typed workloads. Enqueue is amortized constant time because storage sometimes grows, while dequeue and peek are constant time. I would normally select Queue of a specific type instead. I also distinguish an in-memory queue from a durable message broker: this collection provides neither persistence nor delivery guarantees, and concurrent access requires a separate synchronization strategy.

**Real-World Analogy or Example:** Customers take tickets and are served in the order they joined the line.

**Implementation Details:**
```csharp
using System.Collections;
var work = new Queue();
work.Enqueue("invoice-42");
work.Enqueue("invoice-43");
while (work.Count > 0)
{
    if (work.Dequeue() is string id)
        Console.WriteLine($"Processing {id}");
}
```
`Dequeue` and `Peek` throw on an empty queue. A count check is not sufficient synchronization if another thread can remove an item.

<a id="stack"></a>
### Stack

**Simplest Definition:** Non-generic `Stack` stores objects in last-in-first-out order. Push adds to the top and pop removes the most recent item.

**How to Explain in an Interview:** Stack is appropriate when the newest outstanding item should be handled first, such as undo history or iterative depth-first traversal. The legacy version stores object, so it sacrifices generic type checking and can box value types. Push is amortized constant time, while pop and peek are constant time. I would choose Stack of a domain type for new code. A stack only supplies ordering; limits on history size, persistence, synchronization, and reversal of side effects remain application responsibilities.

**Real-World Analogy or Example:** The last plate placed on a pile is the first plate removed.

**Implementation Details:**
```csharp
using System.Collections;
var history = new Stack();
history.Push("Insert heading");
history.Push("Change font");
if (history.Count != 0 && history.Pop() is string action)
    Console.WriteLine($"Undo: {action}");
Console.WriteLine(history.Peek());
```
Empty `Pop` or `Peek` throws `InvalidOperationException`. Enumeration proceeds from the top, not insertion order.

<a id="n5-2"></a>
## 5.2 Generic Collections

**Simplest Definition:** Generic collections constrain their stored values to declared types. They provide specialized data structures without object casts at every use.

**How to Explain in an Interview:** Generic collections combine reusable implementations with compile-time contracts for elements, keys, and values. I choose among sequences, sets, queues, stacks, and maps based on access patterns rather than assume generics imply one performance profile. They usually avoid boxing when storing value types, but can still allocate backing storage or box through non-generic interfaces. I specify comparison rules for domain identifiers, size storage when practical, and avoid exposing a mutable collection when callers only need enumeration or indexed reading.

**Real-World Analogy or Example:** Labelled warehouse containers accept only the product category for which they were designed.

**Implementation Details:**
```csharp
var inventory = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
foreach (string sku in new[] { "pen", "PEN", "book" })
{
    inventory.TryGetValue(sku, out int quantity);
    inventory[sku] = quantity + 1;
}
foreach (var entry in inventory.OrderBy(e => e.Key, StringComparer.Ordinal))
    Console.WriteLine($"{entry.Key}: {entry.Value}");
```
Sorting here is explicit and costs O(n log n); dictionary enumeration itself does not promise sorted keys.

<a id="list-t"></a>
### List&lt;T&gt;

**Simplest Definition:** `List<T>` is a strongly typed resizable array. It supports fast indexed access and preserves positional order.

**How to Explain in an Interview:** List is my default for a sequence that needs iteration, append operations, and occasional indexed access. The backing array gives constant-time indexing and good locality, but inserting or removing near the beginning shifts later elements. Append is amortized constant time because occasional capacity growth copies existing data. Searching an unsorted list remains linear. I can reserve capacity when a useful estimate exists, but over-allocation wastes memory. I also distinguish Count from Capacity and avoid changing structure during an active enumeration.

**Real-World Analogy or Example:** A shopping list keeps items in positions and expands when more purchases are planned.

**Implementation Details:**
```csharp
var prices = new List<decimal>(capacity: 8) { 10m, 25m, 15m };
prices.Add(30m);
prices.RemoveAll(price => price < 15m);
prices.Sort();
int position = prices.BinarySearch(25m);
Console.WriteLine(position >= 0 ? $"{prices[position]}" : "Not found");
```
Binary search requires the list to be sorted with the same comparer. A negative result encodes the insertion position through bitwise complement.

<a id="dictionary"></a>
### Dictionary&lt;TKey, TValue&gt;

**Simplest Definition:** `Dictionary<TKey, TValue>` associates unique typed keys with typed values. Hashing and equality determine key identity.

**How to Explain in an Interview:** Dictionary is useful when I need direct access by a stable identifier rather than repeated linear scans. Lookup and updates are expected constant time with a suitable comparer and good hash distribution, but collisions and resizing affect worst-case behavior. TryGetValue represents missing keys without exceptions and avoids a separate lookup. I decide whether duplicate keys should reject, overwrite, or accumulate values. Equality and hashing must agree, mutable keys are dangerous, and dictionary iteration must not be treated as a sorted-order guarantee.

**Real-World Analogy or Example:** A product catalogue retrieves a product directly from its SKU.

**Implementation Details:**
```csharp
var stock = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
stock.Add("SKU-1", 5);
bool inserted = stock.TryAdd("sku-1", 99);
if (stock.TryGetValue("SkU-1", out int quantity))
    Console.WriteLine($"{quantity}, inserted={inserted}");
stock["SKU-1"] = 6;
```
`Add` throws for a duplicate; the indexer replaces or inserts. Null keys are disallowed. Hash codes are not persistent identifiers and need not be stable across processes.

<a id="hashset"></a>
### HashSet&lt;T&gt;

**Simplest Definition:** `HashSet<T>` stores unique values according to an equality comparer. It supports efficient membership tests and mathematical set operations.

**How to Explain in an Interview:** HashSet expresses uniqueness directly, so it is preferable to repeatedly searching a list before insertion. Add returns whether an element was newly inserted, which is convenient for deduplication. Membership and updates are expected constant time under suitable hashing, not unconditional constant time. Union, intersection, and difference support permission or audience calculations. I choose equality rules deliberately, avoid mutating fields involved in equality while elements are stored, and remember that a set neither preserves a contractual sequence nor reports duplicate counts.

**Real-World Analogy or Example:** A guest list records whether somebody is invited, not how many times their name was submitted.

**Implementation Details:**
```csharp
var allowed = new HashSet<string>(
    new[] { "read", "write" }, StringComparer.OrdinalIgnoreCase);
var requested = new HashSet<string>(
    new[] { "READ", "delete" }, StringComparer.OrdinalIgnoreCase);
requested.IntersectWith(allowed);
Console.WriteLine(string.Join(", ", requested));
```
Set operations can mutate the receiver. Comparer choices should align across cooperating sets; equal elements must produce equal hash codes.

<a id="queue-t"></a>
### Queue&lt;T&gt;

**Simplest Definition:** `Queue<T>` is a typed first-in-first-out collection. It processes the oldest pending element first.

**How to Explain in an Interview:** Queue is useful for breadth-first search, buffering, and simple single-threaded work scheduling. Enqueue adds at the tail while dequeue removes the head, normally using circular array storage instead of shifting every item. Enqueue is amortized constant time and dequeue is constant time. TryDequeue handles an empty queue without throwing. I would not use this mutable collection as a concurrent producer-consumer channel without coordination; ConcurrentQueue or Channel may be better, with bounded channels additionally providing backpressure and asynchronous waiting.

**Real-World Analogy or Example:** A printer processes submitted documents in arrival order.

**Implementation Details:**
```csharp
var jobs = new Queue<(int Id, string Name)>();
jobs.Enqueue((1, "Invoice"));
jobs.Enqueue((2, "Receipt"));
while (jobs.TryDequeue(out var job))
    Console.WriteLine($"{job.Id}: {job.Name}");
Console.WriteLine(jobs.TryPeek(out _)); // False after draining.
```
Check the Boolean result: a failed `TryDequeue` sets the output to its default, which may also be a valid stored value.

<a id="stack-t"></a>
### Stack&lt;T&gt;

**Simplest Definition:** `Stack<T>` is a typed last-in-first-out collection. It removes the most recently pushed value first.

**How to Explain in an Interview:** Stack is a good match for undo records, expression evaluation, and explicit traversal state when recursive calls would be undesirable. Push is amortized constant time because storage can grow, while pop and peek are constant time. TryPop and TryPeek make empty-state handling explicit. It is not the same thing as the runtime call stack, even though both follow similar ordering. I also consider retention: keeping large objects in an undo stack keeps those objects alive until records are removed or cleared.

**Real-World Analogy or Example:** Browser back history returns to the most recently visited previous page.

**Implementation Details:**
```csharp
var back = new Stack<string>();
back.Push("/home");
back.Push("/catalog");
if (back.TryPop(out string? page))
    Console.WriteLine($"Back to {page}");
if (back.TryPeek(out string? next))
    Console.WriteLine($"Next back destination: {next}");
```
Pushing the same reference repeatedly does not clone its object. Implement undo with immutable snapshots or explicit inverse commands when later mutations would corrupt history.

<a id="sortedlist"></a>
### SortedList&lt;TKey, TValue&gt;

**Simplest Definition:** `SortedList<TKey, TValue>` maintains unique keys in sorted parallel arrays. It combines key lookup with indexed access to sorted keys and values.

**How to Explain in an Interview:** SortedList is attractive for a relatively stable sorted map where compact storage and indexed access matter more than frequent insertion. Binary search finds keys in logarithmic time, but inserting or removing usually shifts array elements and costs linear time. Appending a suitably ordered key can avoid shifting, although growth can still copy storage. I contrast it with SortedDictionary, which pays for tree nodes but handles arbitrary updates better. Key uniqueness is determined by the ordering comparer returning zero, not a separate hash comparer.

**Real-World Analogy or Example:** A small published price sheet is kept alphabetically sorted and read far more often than it changes.

**Implementation Details:**
```csharp
var rates = new SortedList<string, decimal>(StringComparer.Ordinal)
{
    ["GBP"] = 0.79m,
    ["EUR"] = 0.92m
};
rates.Add("USD", 1m);
Console.WriteLine($"{rates.Keys[0]}: {rates.Values[0]}");
Console.WriteLine(rates.IndexOfKey("USD"));
```
The .NET 8 indexed route is `Keys[index]` and `Values[index]`. Comparer-equivalent duplicate keys throw on `Add`; do not mutate key ordering properties after insertion.

<a id="sorteddictionary"></a>
### SortedDictionary&lt;TKey, TValue&gt;

**Simplest Definition:** `SortedDictionary<TKey, TValue>` stores unique keys in a balanced search tree. Enumeration follows the configured key ordering.

**How to Explain in an Interview:** SortedDictionary is useful when a map must remain ordered while keys are inserted and removed frequently. Tree lookup, insertion, and removal are logarithmic, unlike the usual linear shifting required by SortedList updates. The trade-off is per-node memory and weaker locality, and it does not offer direct positional indexing. I supply a comparer that reflects the required ordering and stays consistent over time. Two keys comparing as zero represent the same map entry, even if another equality implementation would distinguish them.

**Real-World Analogy or Example:** A live leaderboard indexed by unique sortable identifiers keeps rearranging as entries arrive.

**Implementation Details:**
```csharp
var appointments = new SortedDictionary<DateTime, string>();
appointments.Add(new DateTime(2026, 12, 8, 9, 0, 0), "Stand-up");
appointments.Add(new DateTime(2026, 12, 8, 8, 30, 0), "Preparation");
foreach (var slot in appointments)
    Console.WriteLine($"{slot.Key:HH:mm}: {slot.Value}");
```
Identical timestamps collide as keys. Model multiple appointments per time with a list value or a suitable composite key; do not overwrite accidentally.

<a id="n5-3"></a>
## 5.3 Collection Interfaces

**Simplest Definition:** Collection interfaces describe supported operations without choosing a concrete data structure. They let APIs request only the capabilities they need.

**How to Explain in an Interview:** I design an API around the weakest useful contract: IEnumerable for traversal, IReadOnlyList for count and indexing, or a mutable interface when modification is genuinely required. This reduces coupling but does not make all implementations equally fast. An interface does not guarantee thread safety, immutability, repeatable enumeration, or a particular complexity. Some mutation methods can even throw NotSupportedException. I document those requirements explicitly and materialize data only when snapshot semantics or repeated traversal justify the memory and execution cost.

**Real-World Analogy or Example:** A power socket specifies what a device can request without revealing the power station's machinery.

**Implementation Details:**
```csharp
static decimal Total(IEnumerable<decimal> prices)
{
    ArgumentNullException.ThrowIfNull(prices);
    decimal result = 0;
    foreach (decimal price in prices)
        result += price;
    return result;
}
Console.WriteLine(Total(new List<decimal> { 2m, 3m }));
Console.WriteLine(Total(new decimal[] { 4m, 5m }));
```
This implementation enumerates once and supports streaming sources. Decimal overflow still throws; the interface does not define business validation or numeric overflow policy.

| Interface | Core capability | Important limitation |
|---|---|---|
| `IEnumerable<T>` | Obtain an enumerator | May be deferred, expensive, or single-use |
| `IEnumerator<T>` | Advance and read current item | Stateful; dispose it |
| `ICollection<T>` | Count, membership, mutation contract | Check `IsReadOnly`; methods may reject mutation |
| `IList<T>` | Positional access and insertion | Indexing need not be O(1) |
| `IReadOnlyList<T>` | Read count and positions | Underlying state and elements may still mutate |
| `IDictionary<K,V>` | Key-value operations | No universal order or complexity guarantee |

<a id="ienumerable"></a>
### IEnumerable&lt;T&gt;

**Simplest Definition:** `IEnumerable<T>` represents something that can supply an enumerator of typed values. It is the usual contract for `foreach`.

**How to Explain in an Interview:** IEnumerable describes traversal rather than storage. A source may be an array, a list, a generated sequence, or deferred work that executes when enumeration starts. That flexibility makes it a good parameter type when a method needs only one pass. I avoid assuming Count is cheap or that a second traversal gives identical data. Calling ToList creates a snapshot of the sequence's references, at a memory cost. Covariance allows reference-type widening, but does not turn value-type sequences into object sequences automatically.

**Real-World Analogy or Example:** A conveyor belt produces items as requested without first filling an entire warehouse.

**Implementation Details:**
```csharp
static IEnumerable<int> Countdown(int start)
{
    if (start < 0)
        throw new ArgumentOutOfRangeException(nameof(start));
    for (int value = start; value >= 0; value--)
        yield return value;
}
foreach (int number in Countdown(3))
    Console.WriteLine(number);
```
Iterator-body validation runs during enumeration, not when `Countdown` returns its enumerable. Place eager validation in a non-iterator wrapper if the API requires immediate failure.

<a id="ienumerator"></a>
### IEnumerator&lt;T&gt;

**Simplest Definition:** `IEnumerator<T>` is a disposable cursor over a sequence. `MoveNext` advances it and `Current` exposes the positioned value.

**How to Explain in an Interview:** IEnumerator holds traversal state for one pass, while IEnumerable is the object that supplies such cursors. The cursor starts before the first element, so I call MoveNext before reading Current and stop when it returns false. Foreach normally handles this protocol and disposal automatically. Manual enumeration is useful for coordinated reads or special parsing, but increases responsibility for resource cleanup. Reset is not generally supported, and mutating the underlying collection often invalidates the cursor rather than producing a reliable live view.

**Real-World Analogy or Example:** A bookmark marks one reader's current page; the book itself can supply many independent reading sessions.

**Implementation Details:**
```csharp
IEnumerable<string> names = new List<string> { "Ada", "Grace" };
using IEnumerator<string> cursor = names.GetEnumerator();
while (cursor.MoveNext())
{
    string name = cursor.Current;
    Console.WriteLine(name.ToUpperInvariant());
}
```
Do not depend on `Current` before the first successful move or after completion. Disposal matters even when this particular in-memory implementation has no external resource.

<a id="icollection"></a>
### ICollection&lt;T&gt;

**Simplest Definition:** `ICollection<T>` adds count, membership, copying, and a mutation contract to enumeration. It does not require positional access.

**How to Explain in an Interview:** ICollection is useful when an operation needs collection-sized capabilities such as Count, Add, or Remove without depending on list indexing. Both lists and sets implement it, but their semantics and performance differ: adding a duplicate to a set does not increase its count. IsReadOnly indicates whether mutation through this interface is supported, not whether all underlying state is immutable. I check the intended contract and document ownership rather than assume that any ICollection is a freely editable, ordered, constant-time data structure.

**Real-World Analogy or Example:** A container has a capacity to count and accept items without promising numbered slots.

**Implementation Details:**
```csharp
static void AddIfMissing(ICollection<string> target, string value)
{
    ArgumentNullException.ThrowIfNull(target);
    if (target.IsReadOnly)
        throw new NotSupportedException("A writable collection is required.");
    if (!target.Contains(value))
        target.Add(value);
}
var tags = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
AddIfMissing(tags, "urgent");
Console.WriteLine(tags.Count);
```
Contains-then-add is not atomic. For concurrent deduplication, use a structure with appropriate atomic operations rather than this generic helper.

<a id="ilist"></a>
### IList&lt;T&gt;

**Simplest Definition:** `IList<T>` adds indexing and positional operations to `ICollection<T>`. It describes an ordered sequence with a list-shaped mutation contract.

**How to Explain in an Interview:** IList is appropriate when an algorithm depends on positions, replacement, or insertion at a particular index. It does not guarantee that indexing is constant time, and not every implementation supports every mutation. Arrays implement IList but have fixed size, so adding or removing elements fails even though replacing an element works. I avoid treating IsReadOnly as a complete description of every capability. When consumers only read positions, IReadOnlyList usually communicates intent better and avoids advertising unnecessary mutation methods to callers.

**Real-World Analogy or Example:** A playlist has numbered tracks that can be inspected or rearranged according to the particular player.

**Implementation Details:**
```csharp
static void SwapEnds(IList<int> values)
{
    ArgumentNullException.ThrowIfNull(values);
    if (values.Count < 2)
        return;
    int last = values.Count - 1;
    (values[0], values[last]) = (values[last], values[0]);
}
int[] numbers = { 1, 2, 3 };
SwapEnds(numbers);
Console.WriteLine(string.Join(", ", numbers));
```
The algorithm requires writable indexers and can throw for a read-only wrapper. Array resizing methods are unsupported even though this element swap works.

<a id="ireadonlylist"></a>
### IReadOnlyList&lt;T&gt;

**Simplest Definition:** `IReadOnlyList<T>` exposes a count and readable indexer. It prevents mutation through that interface, not mutation everywhere.

**How to Explain in an Interview:** IReadOnlyList is a useful return type when consumers need indexed reading but should not receive mutation methods. I emphasize that read-only is an access restriction, not a snapshot or an immutability guarantee. The owner may still change the backing list, and referenced elements may themselves be mutable. A caller might also recover a mutable concrete type if I return it directly. For stronger boundaries I use a read-only wrapper, defensive copies, or immutable structures according to ownership and allocation requirements.

**Real-World Analogy or Example:** A viewing window prevents visitors from moving exhibits, but museum staff can still rearrange them.

**Implementation Details:**
```csharp
var source = new List<string> { "draft" };
IReadOnlyList<string> view = source.AsReadOnly();
IReadOnlyList<string> snapshot = Array.AsReadOnly(source.ToArray());
source[0] = "published";
Console.WriteLine(view[0]);     // published
Console.WriteLine(snapshot[0]); // draft
```
The array copy is shallow. If elements were mutable objects, both snapshots would still share those objects unless explicitly copied.

<a id="idictionary"></a>
### IDictionary&lt;TKey, TValue&gt;

**Simplest Definition:** `IDictionary<TKey, TValue>` defines mutable key-value operations. Concrete implementations determine ordering, comparison, and performance.

**How to Explain in an Interview:** IDictionary lets code work with a map without requiring a hash table or sorted tree. I use TryGetValue when absence is expected and distinguish adding a new key from replacing an existing value. The interface itself promises neither sorted enumeration nor expected constant-time lookup; those depend on the implementation. Read-only wrappers may reject mutation despite exposing this interface. Comparer selection belongs to map creation, so a reusable helper must respect the supplied map's key identity rules rather than introduce incompatible comparisons.

**Real-World Analogy or Example:** A directory service offers lookup and updates whether the underlying index is alphabetical or hash-based.

**Implementation Details:**
```csharp
static void Increment(IDictionary<string, int> counts, string key)
{
    ArgumentNullException.ThrowIfNull(counts);
    counts.TryGetValue(key, out int old);
    counts[key] = checked(old + 1);
}
IDictionary<string, int> counts =
    new SortedDictionary<string, int>(StringComparer.OrdinalIgnoreCase);
Increment(counts, "SUCCESS");
Increment(counts, "success");
Console.WriteLine(counts["Success"]);
```
This read-modify-write is not atomic. A read-only implementation can throw on assignment, and checked arithmetic deliberately exposes count overflow.

<a id="n5-4"></a>
## 5.4 Generics

**Simplest Definition:** Generics parameterize types and methods with type arguments. They let one implementation preserve type information across many uses.

**How to Explain in an Interview:** Generics let me express relationships such as a container returning the same element type it accepts. This removes many casts and makes invalid combinations compiler errors instead of delayed failures. Constraints describe required capabilities, while variance controls a limited set of safe conversions on interfaces and delegates. Generic code is not simply textual substitution: the runtime represents constructed types and may share generated code for reference-type arguments. I balance reuse against clarity, avoiding generic abstractions whose parameters add complexity without expressing a useful relationship.

**Real-World Analogy or Example:** A reusable blueprint produces labelled storage boxes for books or tools without mixing their contracts.

**Implementation Details:**
```csharp
static T FirstRequired<T>(IEnumerable<T> source)
{
    ArgumentNullException.ThrowIfNull(source);
    using IEnumerator<T> iterator = source.GetEnumerator();
    if (!iterator.MoveNext())
        throw new InvalidOperationException("The sequence is empty.");
    return iterator.Current;
}
Console.WriteLine(FirstRequired(new[] { "ready", "waiting" }));
Console.WriteLine(FirstRequired(new[] { 42, 99 }));
```
The same method preserves `string` and `int` results. A generic parameter alone does not promise arithmetic, ordering, non-null values, or a parameterless constructor.

<a id="generic-classes"></a>
### Generic Classes

**Simplest Definition:** A generic class defines a reusable type with one or more type parameters. Each constructed type retains its chosen type arguments.

**How to Explain in an Interview:** A generic class is useful when an object's state and operations should consistently use the same caller-selected type. Examples include caches, result wrappers, and repositories with meaningful contracts. The compiler checks inserted and returned values without object casts. Each closed constructed type is distinct, and static fields belong separately to each closed type. I do not assume generics automatically create thread safety or deep copies. I also avoid constraints that exist only to accommodate implementation details rather than genuine requirements of the abstraction.

**Real-World Analogy or Example:** A parcel locker is manufactured for a specific package shape and keeps that shape consistent throughout its operations.

**Implementation Details:**
```csharp
var history = new BoundedHistory<string>(2);
history.Add("draft");
history.Add("review");
history.Add("approved");
Console.WriteLine(string.Join(", ", history.Items));

sealed class BoundedHistory<T>(int capacity)
{
    private readonly Queue<T> items = new();
    public IEnumerable<T> Items => items;
    public void Add(T value)
    {
        if (capacity <= 0)
            throw new InvalidOperationException("Capacity must be positive.");
        if (items.Count == capacity)
            items.Dequeue();
        items.Enqueue(value);
    }
}
```
Enumeration is a live view, not a snapshot. Mutating while enumerating can fail; this bounded container is deliberately single-threaded.

<a id="generic-methods"></a>
### Generic Methods

**Simplest Definition:** A generic method declares its own type parameters. It can be generic even when its containing class is not.

**How to Explain in an Interview:** Generic methods are valuable for algorithms whose input and output types are related independently of any object's stored state. Type inference often supplies the arguments from method parameters, making calls concise without losing safety. Constraints allow the method to use specific capabilities rather than runtime casts or reflection. Inference does not generally infer a type solely from the desired return type. I keep signatures understandable and avoid using one type parameter for values that do not actually need to share a type relationship.

**Real-World Analogy or Example:** The same packing procedure works for any item type while preserving the type printed on the returned box.

**Implementation Details:**
```csharp
static T MaxByComparer<T>(T left, T right, IComparer<T> comparer)
{
    ArgumentNullException.ThrowIfNull(comparer);
    return comparer.Compare(left, right) >= 0 ? left : right;
}
Console.WriteLine(MaxByComparer(4, 9, Comparer<int>.Default));
Console.WriteLine(MaxByComparer("alpha", "BETA", StringComparer.OrdinalIgnoreCase));
```
The comparer defines both ordering and null behavior. Equal comparisons return the left value here; tie-breaking is a deliberate part of the method's contract.

<a id="generic-interfaces"></a>
### Generic Interfaces

**Simplest Definition:** A generic interface describes behavior involving one or more type parameters. Implementations supply those parameters while sharing the same contract shape.

**How to Explain in an Interview:** Generic interfaces describe strongly typed roles such as comparing values, reading records, or transforming messages. They allow multiple implementations without reducing every input and output to object. I design the contract around the role callers need rather than expose all implementation details. An interface can be invariant, covariant, or contravariant where language safety rules permit, but most mutable contracts remain invariant. Constraints and nullability should communicate real obligations, while cancellation, ownership, and failure semantics still require deliberate API design beyond the type parameter itself.

**Real-World Analogy or Example:** Different barcode scanners follow the same scanning contract but return different typed record formats.

**Implementation Details:**
```csharp
IParser<int> parser = new IntegerParser();
if (parser.TryParse("42", out int value))
    Console.WriteLine(value * 2);

interface IParser<T>
{
    bool TryParse(string text, out T value);
}
sealed class IntegerParser : IParser<int>
{
    public bool TryParse(string text, out int value) =>
        int.TryParse(text, System.Globalization.NumberStyles.Integer,
            System.Globalization.CultureInfo.InvariantCulture, out value);
}
```
The method's `out` parameter is not a variance declaration. A false result means the output must not be interpreted as a successfully parsed domain value.

<a id="generic-constraints"></a>
### Generic Constraints

**Simplest Definition:** Generic constraints limit permitted type arguments and expose supported capabilities to the compiler. They follow a `where` clause.

**How to Explain in an Interview:** Constraints let generic code call operations it can prove are available, such as comparison or construction. Common examples include interface constraints, a base class, class, struct, notnull, unmanaged, and new. They have ordering and compatibility rules, so I use the narrowest meaningful combination instead of accumulating restrictions. Nullable annotations influence compiler analysis rather than magically validating runtime inputs. A constraint is also not a complete domain validator: a comparable value can still be outside a business range, and construction can still fail inside user code.

**Real-World Analogy or Example:** A tool rental contract accepts only equipment that implements the required safety connector.

**Implementation Details:**
```csharp
static T Clamp<T>(T value, T minimum, T maximum) where T : IComparable<T>
{
    ArgumentNullException.ThrowIfNull(value);
    ArgumentNullException.ThrowIfNull(minimum);
    ArgumentNullException.ThrowIfNull(maximum);
    if (minimum.CompareTo(maximum) > 0)
        throw new ArgumentException("Minimum exceeds maximum.");
    return value.CompareTo(minimum) < 0 ? minimum :
        value.CompareTo(maximum) > 0 ? maximum : value;
}
Console.WriteLine(Clamp(120, 0, 100));
```
The interface grants comparison, not arithmetic. For numeric operators, .NET generic math interfaces are available, but are a different and more specific capability.

<a id="covariance"></a>
### Covariance

**Simplest Definition:** Covariance allows an eligible generic producer of a derived reference type to be used as a producer of a base reference type. C# declares it with `out`.

**How to Explain in an Interview:** Covariance is safe when a contract produces values without allowing callers to insert incompatible ones. IEnumerable of string can be viewed as IEnumerable of object because every returned string is an object. The conversion applies to eligible reference-type arguments on variant interfaces or delegates, not arbitrary generic classes or value-type boxing. List remains invariant because it can consume elements as well as produce them. I also distinguish generic covariance from array covariance, where a seemingly valid assignment can cause a runtime store exception.

**Real-World Analogy or Example:** A dispenser that produces only cats can satisfy a request for a dispenser of animals.

**Implementation Details:**
```csharp
IEnumerable<string> names = new List<string> { "Ada", "Grace" };
IEnumerable<object> objects = names;
foreach (object item in objects)
    Console.WriteLine(item);

IEnumerable<int> numbers = new[] { 1, 2 };
IEnumerable<object> boxed = numbers.Select(number => (object)number);
Console.WriteLine(boxed.Count());
```
The second conversion needs projection and boxing; it is not variance. `List<string>` cannot become `List<object>` because adding an arbitrary object would violate the original list's type.

<a id="contravariance"></a>
### Contravariance

**Simplest Definition:** Contravariance lets an eligible generic consumer of a base reference type serve as a consumer of a derived reference type. C# declares it with `in`.

**How to Explain in an Interview:** Contravariance reverses the intuitive assignment direction because consuming a broad type is sufficient for consuming a narrower one. An Action of object can handle strings, so it can be used where Action of string is required. This applies only to eligible reference conversions on declared variant interfaces and delegates, not to value-type boxing or every generic container. I use the producer-out and consumer-in rule as a starting point, then check all parameter positions and avoid combining differently constructed delegate types without considering runtime restrictions.

**Real-World Analogy or Example:** A veterinarian who can examine any animal can accept an appointment restricted to dogs.

**Implementation Details:**
```csharp
Action<object> logAnything = value => Console.WriteLine($"Received: {value}");
Action<string> logName = logAnything;
logName("Ada");

IComparer<object> byDisplayLength = Comparer<object>.Create(
    (left, right) => (left?.ToString()?.Length ?? 0)
        .CompareTo(right?.ToString()?.Length ?? 0));
IComparer<string> byStringLength = byDisplayLength;
Console.WriteLine(byStringLength.Compare("a", "long"));
```
Length comparison groups different strings as ordering-equivalent. It is suitable for some sorting tasks, but using it as a sorted-map key comparer would collapse same-length keys.
