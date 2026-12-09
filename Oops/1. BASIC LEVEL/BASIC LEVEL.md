Notes are prepared by Harshal Dhake

# 1. BASIC LEVEL

**Topic tree navigation:** Click any topic below in the Markdown preview to jump to its notes.

<pre>
<a href="#1-basic-level">1. BASIC LEVEL</a>
│   │
│   ├── <a href="#11-introduction-to-oops">1.1 Introduction to OOPs</a>
│   │   ├── <a href="#what-is-oops">What is OOPs?</a>
│   │   ├── <a href="#why-use-oops">Why use OOPs?</a>
│   │   └── <a href="#procedural-vs-object-oriented-programming">Procedural vs Object-Oriented Programming</a>
│   │
│   ├── <a href="#12-class-and-object">1.2 Class and Object</a>
│   │   ├── <a href="#class">Class</a>
│   │   ├── <a href="#object">Object</a>
│   │   ├── <a href="#fields">Fields</a>
│   │   ├── <a href="#methods">Methods</a>
│   │   └── <a href="#properties">Properties</a>
│   │
│   ├── <a href="#13-constructors">1.3 Constructors</a>
│   │   ├── <a href="#default-constructor">Default Constructor</a>
│   │   ├── <a href="#parameterized-constructor">Parameterized Constructor</a>
│   │   ├── <a href="#copy-constructor">Copy Constructor</a>
│   │   ├── <a href="#static-constructor">Static Constructor</a>
│   │   └── <a href="#private-constructor">Private Constructor</a>
│   │
│   ├── <a href="#14-keywords">1.4 Keywords</a>
│   │   ├── <a href="#this">this</a>
│   │   ├── <a href="#static">static</a>
│   │   ├── <a href="#const">const</a>
│   │   └── <a href="#readonly">readonly</a>
│   │
│   └── <a href="#15-access-modifiers">1.5 Access Modifiers</a>
│       ├── <a href="#public">public</a>
│       ├── <a href="#private">private</a>
│       ├── <a href="#protected">protected</a>
│       ├── <a href="#internal">internal</a>
│       ├── <a href="#protected-internal">protected internal</a>
│       └── <a href="#private-protected">private protected</a>
│
</pre>

> **Language: C#.** Examples are independent snippets, not one combined program.
> Use a modern C# console project with `System` and `System.Collections.Generic`
> imported (or implicit usings enabled). Statements before type declarations are
> top-level demo code; comments marked "Does not compile" are intentional pitfalls.
> Interview answers are scripts to explain naturally, not definitions to memorize.

**Simplest Definition:** Object-oriented programming groups related information and actions into objects. These basics explain how to create those objects, keep them valid, and control who can use them.

**How to Explain in an Interview:**
> I think of the OOP basics as three questions: what does an object know, what can it do, and who is allowed to change it? A class defines the shape, a constructor establishes a valid starting state, and methods and properties expose controlled operations. Keywords and access modifiers refine those rules. The goal is maintainable code with clear responsibilities, not turning every function into a complicated class hierarchy.

**Real-World Analogy or Example:** A bank account holds a balance, accepts deposits, and prevents callers from setting an arbitrary balance.

**Implementation Details:**

```csharp
var account = new BankAccount(100m);
account.Deposit(25m);
Console.WriteLine(account.Balance); // 125

public sealed class BankAccount
{
    public decimal Balance { get; private set; }

    public BankAccount(decimal openingBalance)
    {
        if (openingBalance < 0)
            throw new ArgumentOutOfRangeException(nameof(openingBalance));

        Balance = openingBalance;
    }

    public void Deposit(decimal amount)
    {
        if (amount <= 0)
            throw new ArgumentOutOfRangeException(nameof(amount));

        Balance += amount;
    }
}
```

- `decimal` is suitable for many financial calculations; rounding rules still need explicit design.
- This mutable example is not thread-safe. Encapsulation does not automatically provide concurrency control.

```mermaid
flowchart LR
    Class["Class: contract and behavior"] --> Constructor["Constructor: establish valid state"]
    Constructor --> Object["Object: a particular instance"]
    Caller["Caller"] --> API["Accessible methods and properties"]
    API --> Object
    Object --> State["Private state"]
```

---

## 1.1 Introduction to OOPs

**Simplest Definition:** OOP is a way to organize software around objects that combine data with the operations that use it.

**How to Explain in an Interview:**
> OOP helps model responsibilities rather than scattering data and the rules that manipulate it across a program. I define objects around meaningful behavior, such as an order that can accept an item or be confirmed. Encapsulation protects its rules, while abstraction exposes only what callers need. Inheritance and polymorphism can support variation, but they are tools, not requirements for every design. For simple transformations, a plain function may be clearer.

**Real-World Analogy or Example:** A shopping basket manages its own items instead of asking every screen to maintain its total correctly.

**Implementation Details:**

```csharp
public sealed class Basket
{
    public decimal Total { get; private set; }

    public void AddItem(decimal price)
    {
        if (price < 0)
            throw new ArgumentOutOfRangeException(nameof(price));

        Total += price;
    }
}
```

The class owns the update rule. A production basket would also model quantity, currency, removal, and pricing rules.

### What is OOPs?

**Simplest Definition:** OOP stands for object-oriented programming. An object brings related data and behavior together behind a defined interface.

**How to Explain in an Interview:**
> OOP is a programming style where objects represent state and the behavior that operates on that state. Its main ideas are encapsulation, abstraction, inheritance, and polymorphism. In C#, classes are reference types, and interfaces let different implementations share a contract. I use OOP to put rules next to the data they protect. A useful nuance is that OOP does not require deep inheritance; small objects working together are often easier to change.

**Real-World Analogy or Example:** A thermostat exposes a temperature-setting operation rather than letting users directly modify its electrical controls.

**Implementation Details:**

```csharp
public sealed class Thermostat
{
    public int TargetTemperature { get; private set; } = 22;

    public void SetTemperature(int temperature)
    {
        if (temperature < 16 || temperature > 30)
            throw new ArgumentOutOfRangeException(nameof(temperature));

        TargetTemperature = temperature;
    }
}
```

The private setter protects ordinary callers from bypassing validation. `sealed` prevents inheritance; it does not make instances immutable.

### Why use OOPs?

**Simplest Definition:** OOP helps keep rules in one place and makes large programs easier to change without breaking unrelated code.

**How to Explain in an Interview:**
> I use OOP when a domain has state, rules, and responsibilities that belong together. For example, an inventory item can reject an invalid reservation instead of every controller repeating that check. This improves consistency and gives tests a focused unit of behavior. Interfaces and composition also let me replace dependencies when needed. The trade-off is extra structure: unnecessary classes, inheritance, or abstractions can make a small problem harder rather than easier.

**Real-World Analogy or Example:** A warehouse clerk handles stock reservations through one controlled process instead of letting everyone edit the stock ledger.

**Implementation Details:**

```csharp
public sealed class StockItem
{
    public int Available { get; private set; }

    public StockItem(int initialQuantity)
    {
        if (initialQuantity < 0)
            throw new ArgumentOutOfRangeException(nameof(initialQuantity));

        Available = initialQuantity;
    }

    public void Reserve(int quantity)
    {
        if (quantity <= 0)
            throw new ArgumentOutOfRangeException(nameof(quantity));
        if (quantity > Available)
            throw new InvalidOperationException("Insufficient stock.");

        Available -= quantity;
    }
}
```

Validation before mutation prevents a failed reservation from changing stock. Concurrent reservations still require synchronization or database-level protection.

### Procedural vs Object-Oriented Programming

**Simplest Definition:** Procedural programming organizes work around functions operating on data. OOP organizes work around objects that own data and related behavior.

**How to Explain in an Interview:**
> Procedural code emphasizes a sequence of operations and functions that receive data. OOP emphasizes objects with responsibilities and controlled state changes. Both can be modular, testable, and efficient; neither automatically produces good design. I prefer simple functions for stateless calculations and objects when state and invariants need a clear owner. C# supports mixing these styles, so I would choose based on the problem instead of treating them as competing rules.

**Real-World Analogy or Example:** A recipe describes steps applied to ingredients; a coffee machine hides its internal state behind operations such as brew.

| Aspect | Procedural style | Object-oriented style |
|---|---|---|
| Main organization | Functions and workflows | Objects and responsibilities |
| State | Passed to functions or held separately | Often owned by objects |
| Rule enforcement | Functions and module boundaries | Methods and access boundaries |
| Good fit | Calculations, transformations, scripts | Stateful workflows and domain models |
| Common failure | Shared mutable data with scattered rules | Excessive indirection or inheritance |

**Implementation Details:**

```csharp
// Procedural style: an operation receives its input explicitly.
public static class PriceMath
{
    public static decimal AddTax(decimal price, decimal rate)
    {
        if (price < 0 || rate < 0)
            throw new ArgumentOutOfRangeException();

        return price * (1 + rate);
    }
}

// Object style: an instance owns a reusable pricing policy.
public sealed class TaxPolicy
{
    private readonly decimal _rate;

    public TaxPolicy(decimal rate)
    {
        if (rate < 0)
            throw new ArgumentOutOfRangeException(nameof(rate));

        _rate = rate;
    }

    public decimal Apply(decimal price) => PriceMath.AddTax(price, _rate);
}
```

Wrapping the function is worthwhile only when the policy object has a useful responsibility. Neither style implies a particular memory or performance advantage.

---

## 1.2 Class and Object

**Simplest Definition:** A class defines what an entity contains and can do. An object is one actual instance of that class.

**How to Explain in an Interview:**
> A class is a type definition, while an object is a runtime instance of that type. Each object has its own instance state, although static members belong to the type. In C#, a class variable holds a reference rather than the entire object value. Assigning that variable to another variable normally shares the same object. That distinction matters when reasoning about mutation, identity, lifetime, and whether a real copy is needed.

**Real-World Analogy or Example:** A hotel-room design is the class; rooms 101 and 102 are separate objects with independent occupancy.

**Implementation Details:**

```csharp
var first = new Room();
var second = new Room();
first.IsOccupied = true;

Console.WriteLine(second.IsOccupied); // False

public sealed class Room
{
    public bool IsOccupied { get; set; }
}
```

```mermaid
flowchart TD
    Type["Room class"] --> A["Object A: occupied"]
    Type --> B["Object B: vacant"]
    R1["first reference"] --> A
    R2["alias reference"] --> A
    R3["second reference"] --> B
```

### Class

**Simplest Definition:** A class is a named definition of data and behavior used to create objects.

**How to Explain in an Interview:**
> In C#, a class defines members such as fields, properties, methods, and constructors. It is a reference type, supports one direct base class, and can implement multiple interfaces. I try to give a class one coherent responsibility and hide details callers should not depend on. A class declaration does not itself create an instance. Also, making a class public only exposes the type; each member still has its own accessibility.

**Real-World Analogy or Example:** A product specification describes the attributes every product object must expose.

**Implementation Details:**

```csharp
public sealed class Product
{
    public string Name { get; }

    public Product(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("A name is required.", nameof(name));

        Name = name;
    }

    public string Describe() => $"Product: {Name}";
}
```

This class has read-only public state after construction. In general, a get-only property does not imply deep immutability if its value is a mutable reference type.

### Object

**Simplest Definition:** An object is a particular instance of a type, with its own identity and state.

**How to Explain in an Interview:**
> An object is the runtime entity created from a class, usually using new. With class types, variables store references, so two variables can point to the same instance and observe each other's changes. Reference assignment is not cloning. Managed objects are normally allocated on the managed heap, and the garbage collector reclaims unreachable memory on its own schedule. I still dispose resources such as files explicitly because garbage collection is not deterministic cleanup.

**Real-World Analogy or Example:** Two people holding the same house key can access the same house; duplicating the key does not duplicate the house.

**Implementation Details:**

```csharp
var original = new Counter();
var alias = original;
alias.Value++;

Console.WriteLine(original.Value);                  // 1
Console.WriteLine(ReferenceEquals(original, alias)); // True

Counter? missing = null;
Console.WriteLine(missing?.Value); // No member access on null

public sealed class Counter
{
    public int Value { get; set; }
}
```

- Reference variables may live in registers, stack frames, or other objects; "references always live on the stack" is incorrect.
- `object` is also C#'s alias for `System.Object`; converting a value type to `object` normally boxes it.

### Fields

**Simplest Definition:** A field is a variable declared inside a type that stores data for an instance or for the type itself.

**How to Explain in an Interview:**
> Fields are the storage behind an object's state. Instance fields belong to each object, while static fields belong to the type. I normally keep fields private and expose intentional behavior through methods or properties so callers cannot bypass invariants. Fields receive default values before initialization code runs, unlike local variables that require definite assignment. A readonly field limits reassignment, but a readonly reference can still point to a mutable object.

**Real-World Analogy or Example:** A car's private odometer stores mileage; drivers read it but cannot freely set it backward.

**Implementation Details:**

```csharp
public sealed class Odometer
{
    private int _kilometers; // Instance fields start with their default value: 0.
    public int Kilometers => _kilometers;

    public void RecordTrip(int distance)
    {
        if (distance < 0)
            throw new ArgumentOutOfRangeException(nameof(distance));

        _kilometers = checked(_kilometers + distance);
    }
}
```

`checked` prevents integer overflow from silently wrapping the stored mileage. Fields of reference types default to `null` at runtime; nullable analysis helps catch unsafe usage.

### Methods

**Simplest Definition:** A method is a named operation that runs code, optionally taking inputs and returning a result.

**How to Explain in an Interview:**
> A method represents behavior, such as reserving stock or calculating a total. Instance methods can use a particular object's state, while static methods have no implicit instance. C# passes arguments by value unless a parameter explicitly uses ref, out, or in. For a class argument, that means copying the reference, not cloning the object. I keep methods focused, validate inputs, and make mutation or expensive work clear to their callers.

**Real-World Analogy or Example:** A mechanic can change a car handed over for service, but replacing the mechanic's copy of its key does not replace your car.

**Implementation Details:**

```csharp
var counter = new Counter();
CounterOperations.IncrementThenReplace(counter);
Console.WriteLine(counter.Value); // 1, not 100

public sealed class Counter
{
    public int Value { get; set; }
}

public static class CounterOperations
{
    public static void IncrementThenReplace(Counter counter)
    {
        if (counter is null)
            throw new ArgumentNullException(nameof(counter));

        counter.Value++;                       // Mutates the shared object.
        counter = new Counter { Value = 100 }; // Replaces only the local reference.
    }
}
```

Overloads must differ in their parameter signatures; changing only the return type is insufficient.

### Properties

**Simplest Definition:** A property exposes a value through controlled reading or writing, using field-like syntax.

**How to Explain in an Interview:**
> Properties define accessors rather than exposing storage directly. An auto-property lets the compiler generate a backing field, while an explicit property can validate or compute a value. I use accessor visibility, such as a private setter, to expose reads without allowing arbitrary writes. Properties should generally be quick and unsurprising; I prefer methods for expensive work or actions. A get-only property can still expose a mutable object, so it is not automatically immutable.

**Real-World Analogy or Example:** A volume knob allows setting a value but rejects values outside the device's supported range.

**Implementation Details:**

```csharp
public sealed class Speaker
{
    private int _volume;

    public int Volume
    {
        get => _volume;
        set
        {
            if (value < 0 || value > 100)
                throw new ArgumentOutOfRangeException(nameof(value));

            _volume = value;
        }
    }

    public bool IsMuted => _volume == 0; // Computed; no separate backing field.
}
```

| Member form | Storage / behavior | Typical use |
|---|---|---|
| Private field | Direct storage | Internal state |
| Auto-property | Compiler-generated storage and accessors | Simple public values |
| Explicit property | Custom accessor logic | Validation or inexpensive computation |
| Method | Explicit operation | Actions, parameters, expensive work |

---

## 1.3 Constructors

**Simplest Definition:** A constructor is initialization code that runs when an instance is created. It helps ensure the object starts in a usable state.

**How to Explain in an Interview:**
> Constructors establish the initial state and required dependencies of an object. They have the same name as the type and no return type, and they can be overloaded or chained. For a class, construction includes base-class initialization before the derived constructor body runs. I validate required inputs and avoid slow external work or calling overridable members. Constructors are not inherited, and object initializer assignments happen after the selected constructor has completed.

**Real-World Analogy or Example:** A building must have its required supports installed before residents can use it.

**Implementation Details:**

```csharp
var user = new User("Mira") { DisplayName = "M" };

public sealed class User
{
    public string Name { get; }
    public string DisplayName { get; set; }

    public User(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("A name is required.", nameof(name));

        Name = name;
        DisplayName = name;
    }
}
```

The object initializer changes `DisplayName` after the constructor sets it. If construction throws, the caller does not receive a successfully constructed result; do not leak `this` during construction.

```mermaid
flowchart LR
    New["new User(...)"] --> Init["Instance initialization and constructor chain"]
    Init --> Validate["Constructor validates and initializes"]
    Validate --> Initializer["Object initializer, if present"]
    Initializer --> Ready["Usable reference returned"]
```

> This is a conceptual lifecycle, not an exact field-initializer execution trace across an inheritance hierarchy.

### Default Constructor

**Simplest Definition:** For a class with no declared instance constructors, C# supplies a parameterless constructor. A parameterless constructor can also be written explicitly.

**How to Explain in an Interview:**
> Default constructor usually refers to the parameterless constructor the compiler supplies when a class declares no instance constructors. It allows creating the object without arguments and implicitly invokes the parameterless base constructor. Once I declare any instance constructor, the compiler no longer supplies that one. I distinguish this from an explicitly written parameterless constructor, which may set useful defaults. Also, default of a class type is null; it does not call a constructor.

**Real-World Analogy or Example:** A basic form opens with standard settings unless its designer requires particular information upfront.

**Implementation Details:**

```csharp
var automatic = new AutomaticSettings();
var explicitDefaults = new ExplicitSettings();
AutomaticSettings? absent = default; // null; no instance is created.

public sealed class AutomaticSettings
{
    public int RetryCount { get; set; } // 0
}

public sealed class ExplicitSettings
{
    public int RetryCount { get; }

    public ExplicitSettings()
    {
        RetryCount = 3;
    }
}
```

- If the base class has no accessible parameterless constructor, an implicit base call cannot compile.
- A nonabstract class's supplied default constructor is public; an abstract class's is protected. The type's own accessibility still limits use.
- Struct initialization has different rules; do not generalize this class rule to all value types.

### Parameterized Constructor

**Simplest Definition:** A parameterized constructor accepts inputs needed to initialize an object.

**How to Explain in an Interview:**
> A parameterized constructor makes required information explicit at creation time. I use it to receive dependencies or values that the object cannot function without, and I validate them before accepting the instance as usable. Overloads can delegate to one main constructor with this to avoid duplicated rules. Declaring this constructor removes the class's automatically supplied parameterless one. Too many constructor parameters can also signal that the class has too many responsibilities.

**Real-World Analogy or Example:** A shipping label cannot be created meaningfully without a destination.

**Implementation Details:**

```csharp
public sealed class ShippingLabel
{
    public string Destination { get; }
    public bool IsExpress { get; }

    public ShippingLabel(string destination) : this(destination, false) { }

    public ShippingLabel(string destination, bool isExpress)
    {
        if (string.IsNullOrWhiteSpace(destination))
            throw new ArgumentException("A destination is required.", nameof(destination));

        Destination = destination;
        IsExpress = isExpress;
    }
}
```

Both entry points use the same validation. Avoid accepting missing required values merely to satisfy a parameterless-constructor preference.

### Copy Constructor

**Simplest Definition:** A copy constructor creates a new object using values from an existing object.

**How to Explain in an Interview:**
> A copy constructor is a constructor that accepts another instance of the same type and defines what copying means. Ordinary C# classes do not automatically get one. The key question is whether referenced objects should be shared or independently copied. A shallow copy shares nested references, while a deep copy duplicates the mutable state that needs independence. I document that boundary because deep copying arbitrary object graphs can be expensive and difficult.

**Real-World Analogy or Example:** Copying a notebook should duplicate the pages you intend to edit independently, not just give a second person access to the original.

**Implementation Details:**

```csharp
var original = new ShoppingList();
original.Add("Milk");
var copy = new ShoppingList(original);
copy.Add("Bread");

Console.WriteLine(original.Count); // 1
Console.WriteLine(copy.Count);     // 2

public sealed class ShoppingList
{
    private readonly List<string> _items;
    public int Count => _items.Count;

    public ShoppingList() => _items = new List<string>();

    public ShoppingList(ShoppingList source)
    {
        if (source is null)
            throw new ArgumentNullException(nameof(source));

        _items = new List<string>(source._items);
    }

    public void Add(string item)
    {
        if (string.IsNullOrWhiteSpace(item))
            throw new ArgumentException("An item is required.", nameof(item));

        _items.Add(item);
    }
}
```

The list is independent, while its string elements are shared safely because strings are immutable. If elements were mutable objects, copying the list alone would not deep-copy those objects.

### Static Constructor

**Simplest Definition:** A static constructor initializes a type's static state once, rather than initializing each object.

**How to Explain in an Interview:**
> A static constructor has no parameters or access modifier and cannot be called directly. The runtime runs it at most once for a particular runtime type, before the relevant first instance creation or static member access. It coordinates execution across threads, but later access to mutable static state is not automatically synchronized. I keep it small and nonblocking. If it throws, initialization fails, and later uses typically fail with TypeInitializationException instead of retrying.

**Real-World Analogy or Example:** A store sets up its shared price table once before staff begin using it.

**Implementation Details:**

```csharp
Console.WriteLine(StatusLabels.Get(200));

public static class StatusLabels
{
    private static readonly Dictionary<int, string> Labels;

    static StatusLabels()
    {
        Labels = new Dictionary<int, string>
        {
            [200] = "OK",
            [404] = "Not Found"
        };
    }

    public static string Get(int code) => Labels[code];
}
```

- A missing code throws `KeyNotFoundException`; callers must decide how to handle unknown codes.
- The dictionary is safe for concurrent reads here because nothing modifies it after initialization.
- Static field initializers run before the static constructor body. An explicit static constructor restricts the runtime's relaxed `beforefieldinit` initialization semantics.
- Accessing a `const` does not trigger a static constructor. Closed generic types such as `Cache<int>` and `Cache<string>` have separate static state.

### Private Constructor

**Simplest Definition:** A private constructor prevents ordinary callers outside the containing type from using that constructor.

**How to Explain in an Interview:**
> A private constructor lets a type control how instances are created, commonly through named factory methods. That can make validation or creation intent clearer and can restrict the set of supported instances. It does not by itself make a singleton; a factory can still return a new object every time. For a utility-only type, I prefer a static class. If construction must be customizable through inheritance, a private base constructor is usually the wrong boundary.

**Real-World Analogy or Example:** A ticket office is the approved entry point for issuing tickets, even though it can issue many of them.

**Implementation Details:**

```csharp
var email = EmailAddress.Create("dev@example.com");
// var invalid = new EmailAddress("anything"); // Does not compile.

public sealed class EmailAddress
{
    public string Value { get; }

    private EmailAddress(string value) => Value = value;

    public static EmailAddress Create(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException("An address is required.", nameof(value));

        return new EmailAddress(value);
    }
}
```

This example checks only that a value exists, not full email validity. Each successful call creates a new instance; reflection and specialized tooling are outside the ordinary source-level access boundary.

---

## 1.4 Keywords

**Simplest Definition:** Keywords are reserved language words that give code a specific meaning. These four control instance access, shared members, and assignment rules.

**How to Explain in an Interview:**
> These keywords answer different questions. This identifies the current instance; static makes a member belong to the type; const declares a compile-time value; and readonly limits when a field can be assigned. I separate assignment restrictions from immutability and thread safety. For example, a static readonly list is one shared reference that cannot be replaced after initialization, but callers that can reach it may still modify its contents unless the design prevents that.

**Real-World Analogy or Example:** An employee has a personal badge, the company has a shared policy, and some values are fixed either before publication or during setup.

**Implementation Details:**

```csharp
public sealed class Employee
{
    public const int MinimumNameLength = 1;
    private static readonly string Organization = "Example Co";
    private readonly string _name;

    public Employee(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("A name is required.", nameof(name));

        this._name = name;
    }

    public string Describe() => $"{_name} at {Organization}";
}
```

| Keyword | Main purpose | Important nuance |
|---|---|---|
| `this` | Refer to the current instance | Not available in static members |
| `static` | Associate a member with the type | Shared mutable state needs concurrency design |
| `const` | Compile-time constant | Consumers can embed its value |
| `readonly` | Restrict field assignment | Does not freeze a referenced object |

### this

**Simplest Definition:** `this` refers to the current instance inside an instance member. In a constructor initializer, `this(...)` calls another constructor of the same class.

**How to Explain in an Interview:**
> This gives an instance member access to its current object. It is useful for distinguishing a field from a parameter with the same name or passing the current instance to another method. In constructors, this with arguments chains to another constructor so initialization rules stay in one place. It cannot be used from a static member because there is no current instance. I also avoid publishing this before construction has established valid state.

**Real-World Analogy or Example:** Saying "my address" identifies this person's address, not every person's address.

**Implementation Details:**

```csharp
public sealed class Customer
{
    private readonly string name;

    public Customer() : this("Guest") { }

    public Customer(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("A name is required.", nameof(name));

        this.name = name;
    }

    public string GetName() => this.name;
}
```

A constructor can chain with `this(...)` or `base(...)`, not both directly. A constructor chain cannot form a cycle.

### static

**Simplest Definition:** `static` means a member belongs to the type rather than to a particular object.

**How to Explain in an Interview:**
> Static members are accessed through the type and do not require creating an instance. A static method has no this reference, although it can work with an object passed as an argument. Static fields represent shared type-level state, so their lifetime can be long and mutable access can create race conditions or test coupling. I use static methods for stateless helpers and avoid treating static as an automatic performance optimization or a replacement for dependency design.

**Real-World Analogy or Example:** A shared unit-conversion rule belongs to the measuring system, not to one particular thermometer.

**Implementation Details:**

```csharp
Console.WriteLine(Temperature.CelsiusToFahrenheit(20)); // 68

public static class Temperature
{
    public static double CelsiusToFahrenheit(double celsius)
    {
        if (double.IsNaN(celsius) || double.IsInfinity(celsius))
            throw new ArgumentOutOfRangeException(nameof(celsius));

        return celsius * 9.0 / 5.0 + 32;
    }
}
```

- A static class cannot be instantiated or used as a base class.
- A static member cannot directly access instance members without an instance reference.
- Prefer no shared mutation when possible; a mutable static counter would need synchronization such as `Interlocked`.

### const

**Simplest Definition:** `const` declares a value that the compiler can determine and that cannot change.

**How to Explain in an Interview:**
> A const value must be known at compile time, so it cannot come from configuration, the current time, or a method call. Constant fields are implicitly static and are accessed through the type. I use them for genuinely fixed values, not settings that may change between library releases. A public constant's value can be embedded into consuming assemblies, so changing the library alone may leave already-built consumers using the old value until they are rebuilt.

**Real-World Analogy or Example:** A value printed in a handbook stays in existing copies even after the publisher edits a newer edition.

**Implementation Details:**

```csharp
Console.WriteLine(TimeUnits.SecondsPerMinute);

public static class TimeUnits
{
    public const int SecondsPerMinute = 60;
    public const string TimestampPattern = "yyyy-MM-dd";

    // public const DateTime StartedAt = DateTime.UtcNow; // Does not compile.
}
```

Supported constant types include numeric primitives, `bool`, `char`, `string`, and enums; other reference-type constants can only be `null`. Use `static readonly` when initialization must happen at runtime.

### readonly

**Simplest Definition:** A `readonly` field can be assigned during initialization or in the appropriate constructor, but cannot normally be reassigned afterward.

**How to Explain in an Interview:**
> Readonly is an assignment rule for fields, not a deep immutability guarantee. An instance readonly field can be assigned in its declaration or the containing type's instance constructor. A static readonly field can be assigned in its declaration or static constructor. Unlike const, its value can be computed at runtime. If the field holds a list, I cannot replace the list later, but I can still mutate its contents through that reference.

**Real-World Analogy or Example:** A fixed bookshelf stays in place, but the books on it can still change.

**Implementation Details:**

```csharp
public sealed class AuditBuffer
{
    private readonly List<string> _entries = new List<string>();
    public static readonly DateTime StartedAt = DateTime.UtcNow;

    public int Count => _entries.Count;

    public void Add(string entry)
    {
        if (string.IsNullOrWhiteSpace(entry))
            throw new ArgumentException("An entry is required.", nameof(entry));

        _entries.Add(entry); // Allowed: the referenced list is mutable.
        // _entries = new List<string>(); // Does not compile here.
    }
}
```

| Question | `const` field | `readonly` field |
|---|---|---|
| Value determined | Compile time | Runtime is allowed |
| Instance-specific? | No; implicitly static | Yes, unless declared static |
| Assignment | Declaration | Declaration or appropriate constructor |
| Arbitrary object instance? | No | Yes |
| Deeply immutable? | Not a general object-freezing mechanism | No |
| Public API versioning | Consumers may embed the value | Read at runtime; initialization lifetime still matters |

---

## 1.5 Access Modifiers

**Simplest Definition:** Access modifiers decide which parts of a program may use a type or member.

**How to Explain in an Interview:**
> Access modifiers express the supported surface of a type and hide details that callers should not depend on. I start with the narrowest access that supports the design, usually private fields and a small public API. In C#, internal means the same assembly, not the same namespace. The protected combinations distinguish inheritance from assembly membership. These are language access boundaries, not authorization or encryption, and a member cannot be more usable than its containing type permits.

**Real-World Analogy or Example:** A building has public reception areas, staff-only spaces, and rooms reserved for specific teams.

**Implementation Details:**

```csharp
public class Report
{
    private string _title = "Draft";

    public string Title => _title;
    internal void Rename(string title)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("A title is required.", nameof(title));

        _title = title;
    }

    protected string BuildHeading() => $"Report: {_title}";
}
```

For ordinary class members, the following table assumes the containing type is accessible and excludes friend-assembly grants:

| Modifier | Declaring type | Nonderived code, same assembly | Derived type, same assembly | Derived type, other assembly | Nonderived code, other assembly |
|---|---|---|---|---|---|
| `public` | Yes | Yes | Yes | Yes | Yes |
| `private` | Yes | No | No | No | No |
| `protected` | Yes | No | Yes | Yes | No |
| `internal` | Yes | Yes | Yes | No | No |
| `protected internal` | Yes | Yes | Yes | Yes | No |
| `private protected` | Yes | No | Yes | No | No |

> Protected instance access also has a receiver restriction: derived code cannot generally use an arbitrary base-class object to access the protected member. Nested types have additional access to their containing type's private members.

- A top-level class defaults to `internal`; ordinary class members and nested classes default to `private`.
- Top-level classes cannot use `private`, `protected`, `protected internal`, or `private protected`.
- An assembly is typically a compiled `.dll` or `.exe`, not a namespace or solution.
- `InternalsVisibleTo` can grant a designated friend assembly internal access; it does not make members public.

### public

**Simplest Definition:** A `public` member can be accessed by any code that can access its containing type.

**How to Explain in an Interview:**
> Public marks a supported entry point for callers, potentially across assembly boundaries. I expose behavior that consumers genuinely need and avoid public mutable fields because they bypass validation and create long-term coupling. Public does not make an otherwise internal containing class externally visible. Also, types used in public method signatures must have sufficient accessibility. Once other code depends on a public API, changing it can break source or binary compatibility, so I keep that surface deliberate.

**Real-World Analogy or Example:** A service counter is open to customers, but the building containing it must also be accessible.

**Implementation Details:**

```csharp
public sealed class GreetingService
{
    public string Greet(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("A name is required.", nameof(name));

        return $"Hello, {name}.";
    }
}
```

A public method returning a private nested result type would produce an inconsistent-accessibility error. Public access says nothing about whether an operation requires application-level authorization.

### private

**Simplest Definition:** A `private` member is an implementation detail accessible within its declaring type, including applicable nested-type access.

**How to Explain in an Interview:**
> Private limits access to the implementation of the containing type, which helps keep invariants under control and reduces coupling. A different instance of the same class can still access that class's private members; privacy is based on the type, not on object identity. Derived classes cannot directly access a base class's private members. I normally test private behavior through public outcomes instead of widening access only to call an implementation detail from a test.

**Real-World Analogy or Example:** Two authorized tellers follow the same internal banking rules, while a customer cannot directly edit the bank's ledger.

**Implementation Details:**

```csharp
public sealed class Score
{
    private readonly int _value;

    public Score(int value)
    {
        if (value < 0)
            throw new ArgumentOutOfRangeException(nameof(value));

        _value = value;
    }

    public bool HasSameValue(Score other)
    {
        if (other is null)
            throw new ArgumentNullException(nameof(other));

        return _value == other._value; // Same type can read another instance.
    }
}
```

Private data is not secret storage: access modifiers do not encrypt memory or prevent all reflective inspection.

### protected

**Simplest Definition:** A `protected` member is available inside its declaring class and derived classes, including derived classes in other assemblies.

**How to Explain in an Interview:**
> Protected exposes an inheritance-facing API rather than a general caller-facing one. It is useful when a base class intentionally gives derived classes a reusable helper or extension point. The nuance is that protected instance access from derived code is restricted by the receiver's type; I cannot simply inspect any base-class instance. Protected members also create coupling with subclasses, so I prefer private members unless supporting inheritance is an intentional part of the design.

**Real-World Analogy or Example:** Trained branches of a service organization can use specialized maintenance tools, but ordinary customers cannot.

**Implementation Details:**

```csharp
public class Document
{
    protected string Title { get; } = "Untitled";
}

public sealed class Invoice : Document
{
    public string Describe() => Title;
    public string DescribeOther(Invoice other) => other.Title;

    // Does not compile: Document could refer to a different derived type.
    // public string ReadAny(Document other) => other.Title;
}
```

The permitted receiver in `Invoice` is an `Invoice` or a type derived from it, not just any `Document`. This is a compile-time access rule, not a runtime subtype test.

### internal

**Simplest Definition:** `internal` makes a type or member available within the same compiled assembly.

**How to Explain in an Interview:**
> Internal is useful for implementation components that multiple types in a library need but external consumers should not depend on. The boundary is the assembly, not the namespace, folder, or solution. Two namespaces in one assembly can share internal members, while two assemblies with the same namespace cannot by default. A friend assembly can receive internal access through InternalsVisibleTo, often for tests, but I still avoid exposing more internals than the design needs.

**Real-World Analogy or Example:** Employees in different departments can use a company's internal service, but another company does not gain access by using the same department names.

**Implementation Details:**

```csharp
namespace StudyNotes
{
    internal static class TitleFormatter
    {
        internal static string Format(string value)
        {
            if (value is null)
                throw new ArgumentNullException(nameof(value));

            return value.Trim();
        }
    }

    public sealed class Note
    {
        public string Title { get; }

        public Note(string title) => Title = TitleFormatter.Format(title);
    }
}
```

`Note` can use the internal helper without exposing it in its public signature. Putting a caller in the `StudyNotes` namespace in another assembly does not grant access.

### protected internal

**Simplest Definition:** `protected internal` permits access from the same assembly **or** from a derived class in another assembly.

**How to Explain in an Interview:**
> Protected internal is a union of two permissions: same-assembly code can use the member, and derived code outside the assembly can use it through protected access. It does not mean both conditions must be satisfied. This can support a library where internal collaborators and external subclasses share a helper. I use it carefully because it is broader than either permission alone, and external derived callers still have the normal protected receiver restrictions.

**Real-World Analogy or Example:** A resource is available either to anyone employed at headquarters or to authorized affiliate specialists.

**Implementation Details:**

```csharp
// Assembly A
public class Workflow
{
    protected internal void Validate() { }
}

public static class WorkflowRunner
{
    public static void Run(Workflow workflow)
    {
        if (workflow is null)
            throw new ArgumentNullException(nameof(workflow));

        workflow.Validate(); // Allowed by same-assembly access.
    }
}

// Assembly B, referencing Assembly A
public sealed class CustomWorkflow : Workflow
{
    public void Check() => Validate(); // Allowed by inheritance.
}
```

The empty method isolates the access rule; real validation would enforce workflow-specific rules. Split the assembly-labeled blocks into separate projects to test the external boundary.

### private protected

**Simplest Definition:** `private protected` permits access inside the declaring class and from derived classes in the same assembly.

**How to Explain in an Interview:**
> Private protected combines inheritance and the internal boundary: normally a caller must be in a derived class within the same assembly, unless it is the declaring class itself. I use it when the library's own subclasses need a helper that external subclasses should not rely on. Unlike protected internal, it is an intersection rather than a union. Friend-assembly grants can extend the internal boundary, but they do not remove the inheritance requirement.

**Real-World Analogy or Example:** A specialist room requires both membership in the organization and membership in the relevant specialist team.

**Implementation Details:**

```csharp
// Assembly A
public class Workflow
{
    private protected void ResetCore() { }
}

public sealed class BuiltInWorkflow : Workflow
{
    public void Restart() => ResetCore(); // Same assembly AND derived.
}

public static class UnrelatedHelper
{
    public static void TryReset(Workflow workflow)
    {
        // workflow.ResetCore(); // Does not compile: not a derived class.
    }
}

// Assembly B, referencing Assembly A, with no friend-assembly grant
public sealed class ExternalWorkflow : Workflow
{
    public void TryRestart()
    {
        // ResetCore(); // Does not compile: different assembly.
    }
}
```

`private protected` requires C# 7.2 or later. These empty methods demonstrate accessibility only; they do not implement a reset operation.

| Quick decision | Choice |
|---|---|
| Only my type needs this implementation detail | `private` |
| Other code in my assembly needs it | `internal` |
| Subclasses, including external ones, need it | `protected` |
| My assembly **or** external subclasses need it | `protected internal` |
| Only subclasses within my assembly need it | `private protected` |
| All consumers of the accessible type need it | `public` |

---

> **Next step:** Would you like to expand a specific topic with edge cases, tricky interview questions, or C# code exercises?
