Notes are prepared by Harshal Dhake

<pre>
<a href="#m-root">2. METHODS AND PARAMETERS</a>
│   │
│   ├── <a href="#m-methods">2.1 Methods</a>
│   │   ├── <a href="#m-declaration">Method Declaration</a>
│   │   ├── <a href="#m-calling">Method Calling</a>
│   │   ├── <a href="#m-returns">Return Types</a>
│   │   ├── <a href="#m-void">void Methods</a>
│   │   ├── <a href="#m-static">Static Methods</a>
│   │   └── <a href="#m-instance">Instance Methods</a>
│   │
│   ├── <a href="#m-parameters">2.2 Parameters</a>
│   │   ├── <a href="#m-value">Value Parameters</a>
│   │   ├── <a href="#m-ref">ref Keyword</a>
│   │   ├── <a href="#m-out">out Keyword</a>
│   │   ├── <a href="#m-in">in Keyword</a>
│   │   ├── <a href="#m-params">params Keyword</a>
│   │   ├── <a href="#m-optional">Optional Parameters</a>
│   │   └── <a href="#m-named">Named Parameters</a>
│   │
│   └── <a href="#m-advanced">2.3 Advanced Methods</a>
│       ├── <a href="#m-overloading">Method Overloading</a>
│       ├── <a href="#m-recursion">Recursive Methods</a>
│       ├── <a href="#m-local">Local Functions</a>
│       ├── <a href="#m-expression">Expression-Bodied Methods</a>
│       └── <a href="#m-extension">Extension Methods</a>
│
</pre>

Examples are independent console programs targeting **C# 12 / .NET 8**; do not concatenate them. Each C# fence includes its necessary imports and entry point (top-level statements where appropriate). Only the BCL is required. Invalid statements appear only in comments. Small examples teach language behavior, not production-scale validation, concurrency, or performance guarantees.

<a id="m-root"></a>
# 2. METHODS AND PARAMETERS

**Simplest Definition:** Methods package behavior, and parameters carry inputs or references into that behavior.

**How to Explain in an Interview:** I describe a method as an explicit contract between a caller and an implementation. Its name communicates intent, parameters describe what it needs, and its return type describes what it produces. I normally prefer ordinary value parameters and a returned result because that makes dependencies and effects easy to follow. I introduce reference parameters or specialized syntax only when the contract needs them. A short signature is helpful, but correctness and clear ownership matter more than minimizing characters.

**Real-World Analogy or Example:** A shipping quote accepts weight and rate, then returns a price without changing the order.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(ShippingCost(2.5m, 4m)); // 10.0
static decimal ShippingCost(decimal kilograms, decimal rate)
{
    if (kilograms < 0 || rate < 0)
        throw new ArgumentOutOfRangeException();
    return kilograms * rate;
}
```

Arguments are evaluated before the method body runs. Exceptions are another observable outcome; documenting valid inputs is part of the contract.

```mermaid
flowchart LR
    B[Compile time: bind method] --> A[Runtime: caller evaluates arguments]
    A --> C[Parameters receive values or aliases]
    C --> D[Body executes]
    D --> E[Return value or normal void completion]
    D --> F[Exception propagates]
```

<a id="m-methods"></a>
## 2.1 Methods

**Simplest Definition:** A method is a named member or local operation that executes a block of behavior when called.

**How to Explain in an Interview:** I use methods to separate a business operation from the mechanics of performing it. A useful method has a cohesive purpose, a predictable contract, and a name that helps its caller understand the result. It may read instance state, perform a side effect, or simply transform inputs. Extracting everything into tiny methods can make navigation harder, so I split code around meaningful responsibilities rather than arbitrary line counts. Accessibility and exception behavior also belong in the design discussion.

**Real-World Analogy or Example:** A price calculator separates discount policy from the screen displaying the total.

**Implementation Details:**

```csharp
using System;

var pricing = new Pricing();
Console.WriteLine(pricing.DiscountedTotal(100m, 0.10m)); // 90
public sealed class Pricing
{
    public decimal DiscountedTotal(decimal total, decimal discount)
    {
        if (total < 0 || discount < 0 || discount > 1)
            throw new ArgumentOutOfRangeException();
        return total * (1 - discount);
    }
}
```

Access modifiers control callers; they do not validate inputs. Keep calculation and presentation separate when their reasons to change differ.

<a id="m-declaration"></a>
### Method Declaration

**Simplest Definition:** A declaration specifies a method's modifiers, return type, name, parameters, and implementation.

**How to Explain in an Interview:** I read a method declaration from the caller's perspective: who can access it, whether it belongs to an instance, what arguments it requires, and what it returns. Parameter names should communicate meaning even though they are not generally what distinguishes overloads. A return type alone cannot distinguish two overloads. I keep declarations narrow enough to communicate intent and avoid unnecessary modifiers. For public APIs, changing parameter names can still break callers that use named arguments, despite preserving the underlying parameter types.

**Real-World Analogy or Example:** A service counter sign lists the operation, required documents, and result before anyone approaches.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Temperature.CelsiusToFahrenheit(0)); // 32
public static class Temperature
{
    public static double CelsiusToFahrenheit(double celsius)
    {
        return celsius * 9.0 / 5.0 + 32;
    }
    // public static int CelsiusToFahrenheit(double celsius) => 0;
    // Invalid: return type alone cannot create another overload.
}
```

The signature used for overloading includes name, generic arity, and parameter type/passing information, not return type or parameter names. Some by-reference distinctions have additional restrictions.

<a id="m-calling"></a>
### Method Calling

**Simplest Definition:** Calling a method evaluates its arguments and transfers execution to the selected implementation.

**How to Explain in an Interview:** I distinguish selecting a method from executing it. For normal statically typed calls, the compiler resolves the applicable signature using argument types and conversions. At runtime, arguments are evaluated from left to right, then the selected operation executes; virtual calls can dispatch to an override. I avoid relying on argument side effects because evaluation order can be legal yet difficult to read. A call may return normally or propagate an exception, so callers should handle failures at a useful boundary.

**Real-World Analogy or Example:** Filling two order fields happens before submitting the order to the fulfillment process.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Add(Read("first", 2), Read("second", 3)));
static int Read(string label, int value)
{
    Console.WriteLine(label);
    return value;
}
static int Add(int left, int right) => left + right;
// Output: first, second, 5 (on separate lines).
```

If evaluating the first argument throws, the second is not evaluated and the method body is not entered. Prefer separate statements for important side effects.

<a id="m-returns"></a>
### Return Types

**Simplest Definition:** A return type defines the kind of value a method gives back to its caller.

**How to Explain in an Interview:** I choose a return type that expresses the result rather than exposing internal storage. A value type returns a value copy, while a reference type normally returns a reference copy to the same object. Tuples can represent a small group of related results, but a named domain type is clearer when meaning or validation grows. Every normally completing path of a non-void method must return a compatible value. Exceptions do not count as a normal result and should represent appropriate failures.

**Real-World Analogy or Example:** A measurement operation returns both minimum and maximum readings instead of changing two caller variables.

**Implementation Details:**

```csharp
using System;

var range = Bounds(new[] { 8, 3, 5 });
Console.WriteLine($"{range.Min}..{range.Max}");
static (int Min, int Max) Bounds(int[] values)
{
    ArgumentNullException.ThrowIfNull(values);
    if (values.Length == 0) throw new ArgumentException("Empty input.");
    int min = values[0], max = values[0];
    foreach (int value in values)
    {
        min = Math.Min(min, value);
        max = Math.Max(max, value);
    }
    return (min, max);
}
```

This tuple is a value type; returning a collection instead would not automatically copy its elements. Nullable annotations describe intent, not automatic runtime null checks.

<a id="m-void"></a>
### void Methods

**Simplest Definition:** A void method performs an operation without returning a result value.

**How to Explain in an Interview:** I use void when the operation is a command whose useful outcome is an intentional side effect, such as printing a receipt or updating an object. Void does not mean the operation cannot fail or that it has no observable behavior. I still describe validation, exceptions, and what state changes. When callers need a result, returning it is usually clearer than requiring them to inspect shared state. For asynchronous commands, I normally return Task rather than use async void outside event handlers.

**Real-World Analogy or Example:** Asking a printer to print a receipt changes the outside world instead of yielding a new receipt value.

**Implementation Details:**

```csharp
using System;

PrintReceipt(42m);
static void PrintReceipt(decimal total)
{
    if (total < 0) throw new ArgumentOutOfRangeException(nameof(total));
    if (total == 0)
    {
        Console.WriteLine("No charge.");
        return;
    }
    Console.WriteLine($"Total: {total:F2}");
}
```

Bare `return;` exits a void method; `return total;` would be invalid. A synchronous exception propagates normally to the caller.

<a id="m-static"></a>
### Static Methods

**Simplest Definition:** A static method belongs to a type and does not receive an instance as `this`.

**How to Explain in an Interview:** I choose static for behavior that does not require the identity or state of an instance, such as a conversion or pure calculation. Static does not imply pure, thread safe, or automatically faster: a static method can still mutate shared fields or perform I/O. It cannot directly access instance members without an object reference. Pure static helpers are easy to call and test, whereas stateful static services can hide dependencies and complicate isolation. I decide based on state ownership, not convenience alone.

**Real-World Analogy or Example:** Converting minutes to seconds follows one rule regardless of which stopwatch is used.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Duration.SecondsFromMinutes(3)); // 180
public static class Duration
{
    public static int SecondsFromMinutes(int minutes)
    {
        if (minutes < 0) throw new ArgumentOutOfRangeException(nameof(minutes));
        return checked(minutes * 60);
    }
}
```

Call through the type name. `checked` makes overflow explicit; static by itself supplies neither validation nor synchronization.

<a id="m-instance"></a>
### Instance Methods

**Simplest Definition:** An instance method operates through an object and can access that object's state.

**How to Explain in an Interview:** An instance method receives an implicit receiver, this, which identifies the object whose behavior is being requested. I use it when the operation depends on an object's invariants or lifecycle, for example withdrawing from a particular account. Different instances can produce different results for the same explicit arguments because their state differs. That makes encapsulation valuable but also makes hidden mutation a risk. I keep state changes intentional and consider synchronization separately if multiple threads can access the same instance.

**Real-World Analogy or Example:** Two counters use the same increment operation but maintain independent totals.

**Implementation Details:**

```csharp
using System;

var first = new Counter();
var second = new Counter();
first.Increment();
Console.WriteLine($"{first.Value}, {second.Value}"); // 1, 0
public sealed class Counter
{
    public int Value { get; private set; }
    public void Increment() => Value = checked(Value + 1);
}
```

This example is not thread safe. Ordinary calls through null references throw; an instance method does not automatically make updates atomic.

<a id="m-parameters"></a>
## 2.2 Parameters

**Simplest Definition:** Parameters are variables declared by a method; arguments are the values or variables supplied at a call site.

**How to Explain in an Interview:** My default is value passing because it limits how much a method can change the caller's variables. For reference types, that still allows mutation of the referenced object, which is an important distinction. Ref allows a method to replace a caller's variable, out communicates an assigned output, and in provides readonly by-reference access. I use these modifiers deliberately because they increase coupling to storage locations. Optional, named, and params arguments improve call ergonomics but have separate binding and versioning rules.

**Real-World Analogy or Example:** Sending a shared shopping list lets someone add items; giving access to your list variable also lets them replace the entire list.

**Implementation Details:**

```csharp
using System;
using System.Collections.Generic;

var items = new List<string>();
AddAndRebind(items);
Console.WriteLine(items.Count); // 1
static void AddAndRebind(List<string> values)
{
    values.Add("shared mutation");
    values = new List<string>(); // Only the local parameter is replaced.
}
```

| Form | Caller initialized first? | Callee obligation/capability | Main caution |
|---|---|---|---|
| Value | Yes | Can reassign local copy | Object mutations may remain visible |
| `ref` | Yes | Read/write caller storage | Hidden mutation and aliasing |
| `out` | No | Assign before normal return | Not an optional output |
| `in` | Yes | Readonly access through parameter | Mutable structs may be defensively copied |
| `params T[]` | Arguments as required | Receives an array | Expanded calls normally allocate |

<a id="m-value"></a>
### Value Parameters

**Simplest Definition:** A value parameter receives a copy of the argument's value, including a copied reference when the type is a class.

**How to Explain in an Interview:** Passing by value means the parameter is a different variable from the caller's variable. For an integer, changing the parameter does not change the original integer variable. For a class, the copied value is a reference, so both variables initially point to the same object. Mutating that object is visible, but assigning a different object to the parameter is not. I explain this before discussing ref because confusing a reference type with reference passing leads to incorrect expectations about API side effects.

**Real-World Analogy or Example:** A copied house address still leads to the same house; replacing your paper address does not move anyone else's house.

**Implementation Details:**

```csharp
using System;

var box = new Box { Value = 1 };
Change(box);
Console.WriteLine(box.Value); // 2, not 99
static void Change(Box value)
{
    value.Value = 2;
    value = new Box { Value = 99 };
}
public sealed class Box
{
    public int Value { get; set; }
}
```

No automatic deep copy occurs. Struct copies can also contain references to shared objects; value passing alone does not guarantee isolation.

<a id="m-ref"></a>
### ref Keyword

**Simplest Definition:** A ref parameter aliases an already initialized caller variable, allowing the method to read or replace its value.

**How to Explain in an Interview:** Ref is useful when the contract genuinely needs to operate on the caller's storage, not merely on an object reached through a reference. Both declaration and call site usually say ref, which makes the effect visible. The caller must definitely assign the variable before the call. I often prefer a returned value because it makes data flow easier to compose, but ref can be appropriate for low-level operations or updating an existing slot. Aliasing requires care when multiple parameters refer to the same storage.

**Real-World Analogy or Example:** A service desk edits the address entry in your account, rather than editing its own photocopy.

**Implementation Details:**

```csharp
using System;

var box = new Box { Value = 1 };
Replace(ref box);
Console.WriteLine(box.Value); // 99
static void Replace(ref Box target)
{
    target = new Box { Value = 99 };
}
public sealed class Box
{
    public int Value { get; set; }
}
```

Unlike the value-parameter example, the caller's reference changes. Ordinary properties cannot be passed as ref variables; ref-returning members are a distinct advanced feature.

<a id="m-out"></a>
### out Keyword

**Simplest Definition:** An out parameter supplies caller storage that the method must assign before every normal return.

**How to Explain in an Interview:** I use out to discuss the Try pattern: a method returns a success flag while providing a parsed value through an output parameter. The caller does not need to initialize that variable first, and the callee cannot read it before assigning it. The assignment requirement applies even when the method returns false; only a path that throws avoids normal-return assignment. This pattern avoids exceptions for expected unsuccessful input. For several outputs, a returned tuple or result type can communicate intent more clearly.

**Real-World Analogy or Example:** A clerk returns whether a lookup succeeded and fills the result box either way.

**Implementation Details:**

```csharp
using System;

if (TryPositive("12", out int number))
    Console.WriteLine(number);
static bool TryPositive(string text, out int value)
{
    value = 0;
    if (!int.TryParse(text, out int parsed) || parsed <= 0)
        return false;
    value = parsed;
    return true;
}
```

Assigning a placeholder before validation satisfies definite assignment and defines failure behavior. `out _` discards an unwanted result. Async methods cannot declare ref, in, or out parameters.

<a id="m-in"></a>
### in Keyword

**Simplest Definition:** An in parameter provides readonly by-reference access to an input value.

**How to Explain in an Interview:** In is mainly worth considering for larger structs when avoiding copies can matter. It prevents assigning the parameter or directly modifying its fields through that alias, but it does not freeze objects reachable through references. A mutable struct's non-readonly instance members may run on defensive copies, so using in can fail to deliver the expected performance benefit. I prefer readonly structs for this pattern and measure before claiming an improvement. The call-site in keyword is often optional, and some arguments require compiler-created temporaries.

**Real-World Analogy or Example:** Reading a shared measurement sheet without permission to rewrite its entries does not lock every referenced document.

**Implementation Details:**

```csharp
using System;

var point = new Point(3, 4);
Console.WriteLine(Length(in point)); // 5
static double Length(in Point p) => Math.Sqrt(p.X * p.X + p.Y * p.Y);
public readonly struct Point
{
    public Point(double x, double y) => (X, Y) = (x, y);
    public double X { get; }
    public double Y { get; }
}
```

For this tiny struct, in is pedagogical, not a performance recommendation. Readonly accessors avoid the mutable-struct defensive-copy caveat; object graphs are not made immutable.

<a id="m-params"></a>
### params Keyword

**Simplest Definition:** A params array parameter accepts either an array or a variable number of arguments of its element type.

**How to Explain in an Interview:** Params makes a method convenient when callers naturally supply zero, one, or several values, such as a set of scores. In the C# 12 baseline, the parameter must be a one-dimensional array and must be last. Expanded calls normally create an array, so I avoid assuming the convenience is allocation free. Passing an existing array passes that array reference, not a protective copy. I handle explicitly supplied null if the API allows it and keep overloads simple enough to avoid surprising resolution.

**Real-World Analogy or Example:** A checkout accepts an existing basket or several individually listed products.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Sum());             // 0
Console.WriteLine(Sum(2, 3, 4));      // 9
Console.WriteLine(Sum(new[] { 5, 6 })); // 11
static int Sum(params int[] values)
{
    ArgumentNullException.ThrowIfNull(values);
    int total = 0;
    foreach (int value in values) total = checked(total + value);
    return total;
}
```

`Sum(null)` binds to the array form and throws here. Non-array params collections belong to newer language versions and are not used in these C# 12 examples.

<a id="m-optional"></a>
### Optional Parameters

**Simplest Definition:** An optional parameter has a declared default used when the caller omits its argument.

**How to Explain in an Interview:** Optional parameters make stable, genuinely optional settings convenient without requiring many overloads. Their important versioning property is that ordinary compiled C# calls embed the chosen default at the call site. Changing a library's default does not update already compiled callers; those callers must be rebuilt. I use an overload or a sentinel interpreted inside the method when the policy should change centrally. Defaults must satisfy language restrictions, and required parameters generally precede optional ones. Too many optional switches often signal an unclear API.

**Real-World Analogy or Example:** A printed order form carries yesterday's default shipping choice until the form itself is reprinted.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(RetryDelay());    // 3 seconds
Console.WriteLine(RetryDelay(10)); // 10 seconds
static TimeSpan RetryDelay(int seconds = 3)
{
    if (seconds < 0) throw new ArgumentOutOfRangeException(nameof(seconds));
    return TimeSpan.FromSeconds(seconds);
}
```

Default expressions cannot generally call arbitrary methods such as `DateTime.Now`. For an evolving runtime policy, use a nullable sentinel or a forwarding overload whose body chooses the default.

<a id="m-named"></a>
### Named Parameters

**Simplest Definition:** Named arguments identify parameters by name at the call site instead of relying only on position.

**How to Explain in an Interview:** Named arguments improve readability when several arguments share a type or when a boolean value would otherwise be mysterious. They also let callers skip selected optional parameters. They do not change the method's signature or make parameter values dynamically bound. Renaming a public parameter can break source callers that use its name, so names become part of the source-level contract. I avoid unnecessarily reordering arguments because evaluation follows their written order, and I normally put positional arguments first for clarity.

**Real-World Analogy or Example:** Labeling a parcel's width and height prevents mixing up two otherwise identical numeric fields.

**Implementation Details:**

```csharp
using System;

PrintLabel(destination: "Pune", express: true);
static void PrintLabel(string destination, int copies = 1, bool express = false)
{
    ArgumentException.ThrowIfNullOrWhiteSpace(destination);
    if (copies < 1) throw new ArgumentOutOfRangeException(nameof(copies));
    for (int i = 0; i < copies; i++)
        Console.WriteLine($"{destination}: {(express ? "Express" : "Standard")}");
}
```

The omitted copies argument is still supplied using its default. C# permits some positional arguments after correctly positioned named arguments, but arbitrary mixing is not valid.

<a id="m-advanced"></a>
## 2.3 Advanced Methods

**Simplest Definition:** Advanced method techniques provide alternative ways to select, structure, express, or extend operations.

**How to Explain in an Interview:** I treat advanced syntax as a tool for expressing a specific design, not as a goal in itself. Overloading offers related entry points, recursion follows recursive data, local functions hide implementation helpers, and expression bodies make simple operations concise. Extension methods can improve fluent usage without modifying the receiver type. Each technique has a cost: overload ambiguity, stack consumption, captured state, compressed readability, or surprising static dispatch. I choose the simplest form that keeps behavior and data flow obvious to the next maintainer.

**Real-World Analogy or Example:** A report generator hides a formatting helper inside the operation that alone needs it.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Report("  backlog  ", 12));
static string Report(string title, int count)
{
    if (count < 0) throw new ArgumentOutOfRangeException(nameof(count));
    return $"{Normalize(title)}: {count}";
    static string Normalize(string value)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(value);
        return value.Trim();
    }
}
```

| Technique | Main decision | Important limit |
|---|---|---|
| Overload | Which parameter list fits? | Static argument types normally decide |
| Recursion | Does the input contain smaller versions? | Stack depth is finite |
| Local function | Is the helper meaningful only here? | Captures can hide dependencies |
| Expression body | Is one expression clearer? | No special execution benefit |
| Extension | Is non-owning helper syntax useful? | Static binding; not an override |

<a id="m-overloading"></a>
### Method Overloading

**Simplest Definition:** Overloading declares methods with the same name but different permitted parameter signatures.

**How to Explain in an Interview:** Overload resolution normally happens at compile time using the declared types of arguments, available conversions, and applicable parameter lists. It is not the same as virtual dispatch, which chooses an override at runtime after a signature has been bound. I use overloads when several input forms represent the same conceptual operation. Too many optional parameters, conversions, or loosely related overloads can make calls ambiguous. Return type alone is insufficient, and ref, out, and in cannot be the only distinctions between otherwise identical overloads.

**Real-World Analogy or Example:** A display desk has separate intake forms for a number and for a general object.

**Implementation Details:**

```csharp
using System;

object boxed = 7;
Console.WriteLine(Display.Format(7));     // integer
Console.WriteLine(Display.Format(boxed)); // object
public static class Display
{
    public static string Format(int value) => $"integer: {value}";
    public static string Format(object value) => $"object: {value}";
}
```

The runtime type inside boxed does not make the second call select the int overload. Dynamic binding is a separate feature; overload selection is not runtime polymorphism.

<a id="m-recursion"></a>
### Recursive Methods

**Simplest Definition:** A recursive method solves a problem by calling itself on a smaller or simpler case.

**How to Explain in an Interview:** I explain recursion through two obligations: a reachable base case and progress toward that base case on every recursive path. It is natural for trees, nested structures, and divide-and-conquer algorithms. Each active call usually consumes stack space, so deep input can overflow even when the algorithm is logically correct. C# does not guarantee tail-call optimization. I compare recursion with an iterative loop or explicit stack when input depth is untrusted, and I analyze time complexity separately from call-stack depth.

**Real-World Analogy or Example:** Calculating factorial reduces the request to multiplying by the factorial of one smaller number.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Factorial(5)); // 120
static long Factorial(int n)
{
    if (n < 0 || n > 20) throw new ArgumentOutOfRangeException(nameof(n));
    return n <= 1 ? 1 : checked(n * Factorial(n - 1));
}
```

The explicit bound prevents both large depth and long overflow for this example. Time and stack space are O(n). Do not rely on catching StackOverflowException as ordinary recovery.

```mermaid
flowchart LR
    A["Factorial(3)"] --> B["3 * Factorial(2)"]
    B --> C["2 * Factorial(1)"]
    C --> D["Base result: 1"]
    D --> E["Unwind: 2, then 6"]
```

<a id="m-local"></a>
### Local Functions

**Simplest Definition:** A local function is a named function declared inside another member or function.

**How to Explain in an Interview:** I use a local function when a helper belongs to one operation and should not become part of the containing type's general surface. It can capture surrounding variables, which is convenient but creates implicit dependencies. Marking it static prevents those captures and makes required inputs explicit. Local functions support recursion and can be called within their scope before their textual declaration. They are not automatically delegates, though conversion to a delegate is possible. I avoid claiming they are always allocation free because usage affects generated code.

**Real-World Analogy or Example:** A checkout's rounding helper stays inside checkout rather than becoming a public store service.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Total(10m, 0.075m)); // 10.75
static decimal Total(decimal subtotal, decimal taxRate)
{
    if (subtotal < 0 || taxRate < 0) throw new ArgumentOutOfRangeException();
    return RoundMoney(subtotal * (1 + taxRate));
    static decimal RoundMoney(decimal value) =>
        Math.Round(value, 2, MidpointRounding.AwayFromZero);
}
```

Static local functions cannot capture subtotal or taxRate. This example's rounding rule is an explicit teaching choice; financial rounding requirements vary.

<a id="m-expression"></a>
### Expression-Bodied Methods

**Simplest Definition:** An expression-bodied method uses `=>` to express its implementation as one expression.

**How to Explain in an Interview:** An expression body is a concise syntax choice, not a different kind of method or a promise of better performance. It is useful for short calculations, forwarding calls, and simple transformations where a block would add visual noise. Return behavior still follows the declared type, and exceptions can still be thrown. I switch to a block when validation, branching, or intermediate names improve understanding. Dense nested conditionals are usually less maintainable than a few clear statements, even if they technically fit one expression.

**Real-World Analogy or Example:** A square calculation can fit on a single clear instruction card.

**Implementation Details:**

```csharp
using System;

Console.WriteLine(Geometry.Square(12)); // 144
Geometry.PrintSquare(3);               // 9
public static class Geometry
{
    public static int Square(int value) => checked(value * value);
    public static void PrintSquare(int value) => Console.WriteLine(Square(value));
}
```

A non-void method returns the expression's value. A void expression body must be valid as a statement expression; the arrow is not a lambda here.

<a id="m-extension"></a>
### Extension Methods

**Simplest Definition:** An extension method is a static method callable with instance-like syntax through its first `this` parameter.

**How to Explain in an Interview:** Extension methods add convenient syntax to a type I do not own without changing its inheritance or runtime method table. In C# 12, I declare them in a non-generic top-level static class and mark the first parameter with this. Binding uses the receiver's compile-time type and methods in scope; an applicable real instance member takes precedence. Extensions cannot override members or access private internals. I use them for focused helpers, not to disguise large services or make a null receiver's behavior surprising.

**Real-World Analogy or Example:** Attaching a measuring guide to a tool does not redesign the tool's internal mechanism.

**Implementation Details:**

```csharp
using System;

Animal animal = new Dog();
Console.WriteLine(animal.Label()); // animal
Console.WriteLine(new Dog().Label()); // dog
public class Animal { }
public sealed class Dog : Animal { }
public static class Labels
{
    public static string Label(this Animal value) => "animal";
    public static string Label(this Dog value) => "dog";
}
```

Both calls are static calls after binding, not virtual dispatch. A null reference can reach an extension body, so extensions that dereference their receiver should validate it.
