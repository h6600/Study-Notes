Notes are prepared by Harshal Dhake

<pre>
<a href="#testing-tools">9. TESTING TOOLS</a>
│   ├── <a href="#xunit">xUnit</a>
│   ├── <a href="#nunit">NUnit</a>
│   ├── <a href="#mstest">MSTest</a>
│   ├── <a href="#moq">Moq</a>
│   ├── <a href="#nsubstitute">NSubstitute</a>
│   ├── <a href="#fluentassertions">FluentAssertions</a>
│   ├── <a href="#testcontainers">Testcontainers</a>
│   ├── <a href="#playwright">Playwright</a>
│   ├── <a href="#cypress">Cypress</a>
│   └── <a href="#k6">k6</a>
│
</pre>

<a id="testing-tools"></a>
# 9. TESTING TOOLS

**Simplest Definition:** Testing tools execute checks against application behavior and report failures. Different tools support isolated logic, real integrations, browser flows, or load scenarios.

**How to Explain in an Interview:** I choose the test boundary before choosing the tool. A calculation usually needs a fast unit test, persistence needs integration tests against realistic infrastructure, and a critical checkout journey needs a small number of browser tests. Mocks help isolate behavior but can hide integration mistakes when overused. Load tools answer capacity questions under a defined workload rather than ordinary functional correctness. I keep tests deterministic and diagnose failures using useful reports. Coverage identifies exercised code; it does not show that assertions are meaningful or requirements are complete.

**Real-World Analogy or Example:** A checkout suite separately checks discount math, transaction persistence, browser confirmation, and response time under concurrent shoppers.

**Implementation Details:** Each example below is independent, not one combined test project. Assume the SDK, selected packages, runners, and dependencies are already available; no installations or executions are performed by these notes. Use project-compatible package versions.

```powershell
# Existing VSTest-compatible .NET test project:
dotnet test .\Shop.Tests\Shop.Tests.csproj --no-restore --logger "trx;LogFileName=tests.trx"
```

Artifact: `TestResults\tests.trx` under the test project, containing discoverable pass/fail results.

| Boundary | Suitable tools | Main cost |
|---|---|---|
| Unit | xUnit, NUnit, MSTest | Isolated tests can miss integration |
| Test doubles/assertions | Moq, NSubstitute, FluentAssertions | Can overcouple tests to implementation |
| Real dependencies | Testcontainers | Container startup and infrastructure |
| Browser | Playwright, Cypress | Slower, environment-sensitive flows |
| Load | k6 | Requires representative workload and safe limits |

```mermaid
flowchart LR
    Logic[Fast logic checks] --> Integration[Real integration checks]
    Integration --> Journey[Critical browser journeys]
    Journey --> Load[Controlled load experiment]
```

<a id="xunit"></a>
## xUnit

**Simplest Definition:** xUnit is a .NET testing framework with attributes for individual examples and data-driven tests.

**How to Explain in an Interview:** I use xUnit to describe expected behavior with small, independent tests. A Fact represents one scenario, while a Theory runs the same behavior check against multiple inputs. I keep setup explicit and avoid depending on test execution order or shared mutable state, because parallel execution can expose those assumptions. Fixtures are useful for genuinely expensive shared resources, but need careful cleanup. The framework executes assertions; the quality comes from choosing meaningful boundaries, edge cases, and failure messages rather than merely increasing the number of tests.

**Real-World Analogy or Example:** A shipping rule is tested with a small parcel, a boundary-weight parcel, and an overweight parcel using the same theory.

**Implementation Details:** Independent VSTest-style example: packages `xunit` (v2 API), `xunit.runner.visualstudio`, and `Microsoft.NET.Test.Sdk`. If using another xUnit generation or runner, retain its matching project setup instead of mixing adapters.

```csharp
using Xunit;

public sealed class ShippingTests
{
    [Theory]
    [InlineData(0, 0)]
    [InlineData(2, 10)]
    [InlineData(3, 15)]
    public void CostIsFivePerItem(int quantity, int expected)
    {
        int actual = Shipping.Cost(quantity);
        Assert.Equal(expected, actual);
    }
}

public static class Shipping
{
    public static int Cost(int quantity) => quantity * 5;
}
```

Artifact: `ShippingTests.cs` and three separately reported cases. Real business tests should also cover the specified invalid-input policy.

<a id="nunit"></a>
## NUnit

**Simplest Definition:** NUnit is a .NET test framework supporting fixtures, parameterized tests, setup, and constraint-based assertions.

**How to Explain in an Interview:** I use NUnit when a project benefits from its fixture model and expressive constraint assertions. TestCase makes related input combinations easy to read, and setup and teardown hooks manage the resources each test owns. I prefer independent tests with narrow setup because large shared fixtures can conceal dependencies and make failures hard to reproduce. Parallel execution should be configured deliberately when resources are shared. NUnit discovers and runs the examples I define, but it cannot decide whether those examples represent the real business requirements.

**Real-World Analogy or Example:** A delivery estimate uses the same parameterized test for standard and express service rather than duplicated test methods.

**Implementation Details:** Packages: `NUnit`, `NUnit3TestAdapter`, and `Microsoft.NET.Test.Sdk` in an existing compatible test project. Constraint assertions avoid older convenience-assertion differences.

```csharp
using NUnit.Framework;

[TestFixture]
public sealed class DeliveryTests
{
    [TestCase(false, 5)]
    [TestCase(true, 2)]
    public void EstimateDependsOnService(bool express, int expectedDays)
    {
        int actualDays = Delivery.EstimateDays(express);
        Assert.That(actualDays, Is.EqualTo(expectedDays));
    }
}

public static class Delivery
{
    public static int EstimateDays(bool express) => express ? 2 : 5;
}
```

Artifact: `DeliveryTests.cs` and two discoverable test cases. Use teardown or `using` for disposable resources rather than relying on process exit.

<a id="mstest"></a>
## MSTest

**Simplest Definition:** MSTest is Microsoft's .NET test framework, using attributes to identify test classes, methods, and data-driven cases.

**How to Explain in an Interview:** I use MSTest for teams whose existing .NET workflow already standardizes on its tooling and lifecycle attributes. Test classes group related behavior, and data rows let one method exercise several input combinations. I keep the framework, adapter, and runner configuration compatible so a successful build does not hide undiscovered tests. Like other frameworks, it supports setup and cleanup, but I avoid broad shared state. Its integration is convenient; reliable results still depend on isolation, meaningful assertions, and representative scenarios rather than the framework's name.

**Real-World Analogy or Example:** A warehouse service tests that exactly enough inventory succeeds and insufficient inventory fails.

**Implementation Details:** For a VSTest-based project, packages are `MSTest.TestFramework`, `MSTest.TestAdapter`, and `Microsoft.NET.Test.Sdk`. Keep any existing newer runner configuration coherent rather than adding a second one.

```csharp
using Microsoft.VisualStudio.TestTools.UnitTesting;

[TestClass]
public sealed class StockTests
{
    [DataTestMethod]
    [DataRow(3, 3, true)]
    [DataRow(2, 3, false)]
    public void ReservationRequiresEnoughStock(
        int available, int requested, bool expected)
    {
        bool actual = Stock.CanReserve(available, requested);
        Assert.AreEqual(expected, actual);
    }
}

public static class Stock
{
    public static bool CanReserve(int available, int requested) =>
        requested > 0 && available >= requested;
}
```

Artifact: `StockTests.cs` with boundary-focused data rows and standard equality assertions.

<a id="moq"></a>
## Moq

**Simplest Definition:** Moq creates configurable test doubles for supported .NET interfaces and overridable members.

**How to Explain in an Interview:** I use Moq when a unit test needs control over a dependency without contacting a database or sending a message. Setup defines the response for an expected call, and verification checks an interaction when that interaction is part of the requirement. I avoid verifying every internal call because that makes refactoring unnecessarily painful. Moq can substitute interfaces and supported virtual members, not arbitrary static or nonvirtual behavior. The isolation makes tests fast, but separate integration tests must still establish that the real dependency is wired correctly.

**Real-World Analogy or Example:** An order-confirmation test uses a fake mail gateway to verify a receipt request without emailing a customer.

**Implementation Details:** Packages: `Moq` and the xUnit v2 test-project packages described above. This complete example verifies a meaningful side effect:

```csharp
using Moq;
using Xunit;

public interface IReceiptSender
{
    void Send(int orderId);
}

public sealed class Checkout
{
    private readonly IReceiptSender sender;
    public Checkout(IReceiptSender sender) => this.sender = sender;
    public void Confirm(int orderId) => sender.Send(orderId);
}

public sealed class CheckoutTests
{
    [Fact]
    public void ConfirmRequestsOneReceipt()
    {
        var sender = new Mock<IReceiptSender>();
        var checkout = new Checkout(sender.Object);
        checkout.Confirm(42);
        sender.Verify(x => x.Send(42), Times.Once());
    }
}
```

Artifact: an isolated receipt-interaction test; it deliberately does not claim that a real email was delivered.

<a id="nsubstitute"></a>
## NSubstitute

**Simplest Definition:** NSubstitute supplies .NET test doubles with fluent configuration and received-call checks.

**How to Explain in an Interview:** I use NSubstitute to give a dependency controlled behavior while keeping the test close to ordinary method calls. Returns configures a response, and Received checks an interaction when the behavior requires it. Interfaces are a natural boundary; concrete classes require care because nonvirtual members can execute real code rather than being intercepted. I avoid substituting the code under test or asserting incidental implementation details. The readable syntax helps maintain small tests, but realistic integration coverage is still needed for database behavior, serialization, and external-service contracts.

**Real-World Analogy or Example:** A pricing test asks a substitute rate provider for a known rate instead of depending on a changing external feed.

**Implementation Details:** Packages: `NSubstitute` and the xUnit v2 test-project packages. The substitute controls only the rate dependency.

```csharp
using NSubstitute;
using Xunit;

public interface IRateSource
{
    decimal GetRate(string currency);
}

public sealed class Converter
{
    private readonly IRateSource rates;
    public Converter(IRateSource rates) => this.rates = rates;
    public decimal Convert(decimal amount) => amount * rates.GetRate("EUR");
}

public sealed class ConverterTests
{
    [Fact]
    public void UsesTheProvidedRate()
    {
        var rates = Substitute.For<IRateSource>();
        rates.GetRate("EUR").Returns(0.9m);
        Assert.Equal(9m, new Converter(rates).Convert(10m));
    }
}
```

Artifact: `ConverterTests.cs` with a deterministic result independent of network availability.

<a id="fluentassertions"></a>
## FluentAssertions

**Simplest Definition:** FluentAssertions is a .NET assertion library that expresses expectations through readable chained methods.

**How to Explain in an Interview:** I use FluentAssertions when readable expectations and detailed object-comparison failures make tests easier to maintain. It works alongside a test framework rather than discovering or running tests itself. Structural equivalency is useful for response objects, but I choose exclusions deliberately so important fields are not accidentally ignored. Fluent syntax is not inherently a stronger test: the selected expectation must still represent the requirement. I also review the license and compatibility of the selected package version before adoption, since organizational approval matters independently of the library's syntax.

**Real-World Analogy or Example:** An API-response test reports which address field differs rather than only saying that two object references are unequal.

**Implementation Details:** Packages: an organization-approved compatible `FluentAssertions` version plus the xUnit v2 test-project packages. Independent example with explicit imports:

```csharp
using FluentAssertions;
using Xunit;

public sealed class CustomerView
{
    public string Name { get; set; } = "";
    public bool Active { get; set; }
}

public static class CustomerMapper
{
    public static CustomerView Map(string name, bool enabled) =>
        new CustomerView { Name = name.Trim(), Active = enabled };
}

public sealed class CustomerViewTests
{
    [Fact]
    public void MappingTrimsNameAndPreservesStatus()
    {
        CustomerView actual = CustomerMapper.Map(" Ada ", true);
        actual.Should().BeEquivalentTo(new { Name = "Ada", Active = true });
    }
}
```

Artifact: a structural mapping assertion in `CustomerViewTests.cs` that detects missing name normalization or an incorrect status mapping. In an application test, call the application's actual mapper rather than duplicating its implementation inside the test.

<a id="testcontainers"></a>
## Testcontainers

**Simplest Definition:** Testcontainers starts disposable containerized dependencies for integration tests and exposes their connection details.

**How to Explain in an Interview:** I use Testcontainers when a test needs real database behavior that an in-memory substitute cannot reproduce. The test owns a container, waits for readiness, runs its assertions, and disposes the resource afterward. This improves isolation and portability, but it requires a compatible container runtime, image availability, and more startup time than a unit test. I select approved images and keep test data synthetic. A containerized dependency is realistic infrastructure, yet it still does not reproduce every production network, storage, identity, or managed-service characteristic.

**Real-World Analogy or Example:** A persistence test uses an isolated PostgreSQL instance so one developer's local database cannot contaminate another test run.

**Implementation Details:** Prerequisites: compatible running container runtime, approved PostgreSQL image already available, packages `Testcontainers.PostgreSql`, `Npgsql`, and the xUnit v2 test-project packages. Image pulls are not performed here; use the team's approved immutable digest for stricter reproducibility.

```csharp
using System.Threading.Tasks;
using Npgsql;
using Testcontainers.PostgreSql;
using Xunit;

public sealed class DatabaseTests
{
    [Fact]
    public async Task DatabaseCanExecuteAQuery()
    {
        await using var database = new PostgreSqlBuilder()
            .WithImage("postgres:16-alpine")
            .Build();
        await database.StartAsync();
        await using var connection =
            new NpgsqlConnection(database.GetConnectionString());
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand("SELECT 1", connection);
        object? actual = await command.ExecuteScalarAsync();
        Assert.Equal(1, (int)actual!);
    }
}
```

Artifact: a database-readiness integration test with scoped cleanup. Extend application tests to execute real migrations and repository operations; `SELECT 1` alone verifies only connectivity.

<a id="playwright"></a>
## Playwright

**Simplest Definition:** Playwright automates real browser interactions and provides assertions that wait for expected UI conditions.

**How to Explain in an Interview:** I use Playwright for important user journeys that cross routing, rendering, and backend boundaries. Accessible locators make tests resemble user actions and avoid coupling them to fragile CSS structure. I rely on locator waiting and condition-based assertions instead of arbitrary sleeps. Isolated browser contexts reduce state leakage, while traces and screenshots help explain failures. Browser tests are slower and more environment-sensitive than unit tests, so I keep the suite focused. A passing journey demonstrates that scenario in that environment, not every possible browser or business condition.

**Real-World Analogy or Example:** A test user opens the checkout page, submits an order, and sees a confirmation instead of merely checking that a controller returned success.

**Implementation Details:** C# example packages: `Microsoft.Playwright.NUnit`, compatible `NUnit`, `NUnit3TestAdapter`, and `Microsoft.NET.Test.Sdk`. Prerequisites: Playwright-matching browsers already provisioned and a local test app at `http://localhost:3000` exposing the stated UI.

```csharp
using System.Threading.Tasks;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;

public sealed class CheckoutBrowserTests : PageTest
{
    [Test]
    public async Task UserCanSubmitAnOrder()
    {
        await Page.GotoAsync("http://localhost:3000/checkout");
        await Page.GetByLabel("Customer name").FillAsync("Ada Test");
        await Page.GetByRole(AriaRole.Button, new() { Name = "Place order" })
            .ClickAsync();
        await Expect(Page.GetByRole(AriaRole.Status))
            .ToContainTextAsync("Order confirmed");
    }
}
```

Artifact: `CheckoutBrowserTests.cs` and its runner result. Use synthetic orders and reset local test data; the framework's browser installation step is a separate prerequisite, not executed here.

<a id="cypress"></a>
## Cypress

**Simplest Definition:** Cypress is a JavaScript-based testing tool for browser end-to-end flows and supported component-testing workflows.

**How to Explain in an Interview:** I use Cypress when a frontend team wants browser tests close to its JavaScript workflow with interactive debugging. Commands are queued rather than behaving like ordinary synchronous browser calls, and queries with assertions retry until they pass or time out. I use stable selectors and controlled test data to reduce brittleness. Network interception can isolate the UI, but a stubbed test does not verify the real backend. Full-stack journeys are still needed for critical integrations, and execution boundaries should guide the choice between Cypress and other browser tools.

**Real-World Analogy or Example:** A product-list test controls the response data to verify rendering, while a separate end-to-end test verifies the actual catalog service.

**Implementation Details:** Prerequisites: an existing project with compatible `cypress`, its browser prerequisites, and the local app already running. Example `cypress.config.js` for a CommonJS configuration:

```javascript
const { defineConfig } = require("cypress");
module.exports = defineConfig({
  e2e: { baseUrl: "http://localhost:3000" }
});
```

Save `cypress\e2e\catalog.cy.js`:

```javascript
describe("catalog", () => {
  it("renders a controlled product response", () => {
    cy.intercept("GET", "/api/products", [
      { id: 1, name: "Notebook" }
    ]).as("products");
    cy.visit("/products");
    cy.wait("@products");
    cy.get('[data-testid="product-list"]').should("contain.text", "Notebook");
  });
});
```

Artifact: a browser UI test with an explicit stub boundary. Match the application's real response shape and selector contract; do not describe this as backend integration coverage.

<a id="k6"></a>
## k6

**Simplest Definition:** k6 executes scripted load scenarios and evaluates performance thresholds. Its JavaScript runtime is not Node.js or a full browser by default.

**How to Explain in an Interview:** I use k6 to ask a specific workload question, such as whether an endpoint meets a latency target at a defined concurrency. I choose realistic requests, think time, test data, and thresholds, then observe both client results and server telemetry. Failed requests and percentiles matter more than an isolated average. A passing check alone does not necessarily fail the run, so I set thresholds explicitly. Load generation can harm shared systems, and an unrealistic workload can produce misleading confidence, so authorization and bounded execution are essential.

**Real-World Analogy or Example:** A small local rehearsal sends several concurrent catalog requests while measuring whether most complete within the team's agreed target.

**Implementation Details:** Prerequisites: k6 already installed and an authorized local service exposing `/health`. Save `health-load.js`; the `k6` imports are built into k6 and require no npm package.

```javascript
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 2,
  duration: "10s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
    checks: ["rate>0.99"]
  }
};

export default function () {
  const response = http.get("http://localhost:3000/health");
  check(response, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}
```

```powershell
k6 run --summary-export .\health-summary.json .\health-load.js
```

Artifact: a bounded local-load summary, not a production capacity claim. Two virtual users do not imply a fixed requests-per-second rate.
