Notes are prepared by Harshal Dhake

<pre>
<a href="#t6">6. SELENIUM FUNDAMENTALS</a>
│   │
│   ├── <a href="#t6-1">6.1 Selenium Introduction</a>
│   │   ├── <a href="#t6-1-1">What is Selenium?</a>
│   │   ├── <a href="#t6-1-2">Selenium Architecture</a>
│   │   ├── <a href="#t6-1-3">Selenium WebDriver</a>
│   │   ├── <a href="#t6-1-4">Selenium IDE</a>
│   │   ├── <a href="#t6-1-5">Selenium Grid</a>
│   │   ├── <a href="#t6-1-6">WebDriver Protocol</a>
│   │   └── <a href="#t6-1-7">Selenium vs Cypress</a>
│   │
│   ├── <a href="#t6-2">6.2 Selenium Setup with C#</a>
│   │   ├── <a href="#t6-2-1">Visual Studio</a>
│   │   ├── <a href="#t6-2-2">.NET SDK</a>
│   │   ├── <a href="#t6-2-3">Selenium.WebDriver</a>
│   │   ├── <a href="#t6-2-4">Selenium.Support</a>
│   │   ├── <a href="#t6-2-5">Selenium Manager</a>
│   │   ├── <a href="#t6-2-6">ChromeDriver</a>
│   │   ├── <a href="#t6-2-7">EdgeDriver</a>
│   │   └── <a href="#t6-2-8">FirefoxDriver</a>
│   │
│   ├── <a href="#t6-3">6.3 WebDriver Basics</a>
│   │   ├── <a href="#t6-3-1">IWebDriver</a>
│   │   ├── <a href="#t6-3-2">ChromeDriver</a>
│   │   ├── <a href="#t6-3-3">EdgeDriver</a>
│   │   ├── <a href="#t6-3-4">Navigate().GoToUrl()</a>
│   │   ├── <a href="#t6-3-5">FindElement()</a>
│   │   ├── <a href="#t6-3-6">FindElements()</a>
│   │   ├── <a href="#t6-3-7">Close()</a>
│   │   └── <a href="#t6-3-8">Quit()</a>
│   │
│   └── <a href="#t6-4">6.4 Locators</a>
│       ├── <a href="#t6-4-1">By.Id</a>
│       ├── <a href="#t6-4-2">By.Name</a>
│       ├── <a href="#t6-4-3">By.ClassName</a>
│       ├── <a href="#t6-4-4">By.TagName</a>
│       ├── <a href="#t6-4-5">By.CssSelector</a>
│       ├── <a href="#t6-4-6">By.XPath</a>
│       ├── <a href="#t6-4-7">By.LinkText</a>
│       └── <a href="#t6-4-8">By.PartialLinkText</a>
│
</pre>

<a id="t6"></a>
# 6. SELENIUM FUNDAMENTALS

**Simplest Definition:** Selenium automates real web browsers through standardized interfaces. Reliable tests combine browser commands with explicit synchronization and meaningful assertions.

**How to Explain in an Interview:** I use Selenium when I need to exercise a web application in real browser sessions, particularly across browser vendors or from a C# test suite. WebDriver drives the browser, while NUnit owns test discovery, assertions, and lifecycle. I keep each test independent, use stable selectors, and wait for application state rather than elapsed time. The trade-off is that browser tests are slower and more environment-sensitive than unit tests, so I reserve them for important user journeys.

**Real-World Analogy or Example:** A fake profile editor verifies that a user can enter an email and see a saved confirmation, not merely that a controller method returns successfully.

**Implementation Details:** Documentation baseline: C# on .NET 10, matching pinned `Selenium.WebDriver` and `Selenium.Support` 4.x packages, and NUnit 4. A compatible `Microsoft.NET.Test.Sdk` and `NUnit3TestAdapter` are needed for the conventional NUnit VSTest runner; despite its name, that adapter supports NUnit 4. No packages, applications, or browsers were installed or executed for these notes.

Every ordinary C# fragment below is an **independent replacement for the assertion portion** of this test. Retain the imports, local `driver`, local `wait`, initial navigation, and `using` declaration. Startup alternatives replace the entire startup, never add a second driver to the same test. Examples are not one concatenated program. Selenium driver disposal ends the session through `Quit()`, even when an assertion fails.

```csharp
using System;
using System.Linq;
using NUnit.Framework;
using OpenQA.Selenium;
using OpenQA.Selenium.Chrome;
using OpenQA.Selenium.Edge;
using OpenQA.Selenium.Firefox;
using OpenQA.Selenium.Remote;
using OpenQA.Selenium.Support.UI;

[TestFixture]
public sealed class FundamentalsExample
{
    private const string BaseUrl = "http://localhost:5000";

    [Test]
    public void LabLoads()
    {
        using IWebDriver driver = new ChromeDriver();
        driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
        var wait = new WebDriverWait(driver, TimeSpan.FromSeconds(5));
        driver.Navigate().GoToUrl(BaseUrl + "/lab");
        Assert.That(wait.Until(d => d.FindElement(By.TagName("h1")).Text),
            Is.EqualTo("Automation Lab"));
    }
}
```

The **synthetic test-app contract**, not an existing deployed service:

| Route / selector | Required fake behavior |
|---|---|
| `/lab` | Title `Automation Lab`; one visible `h1` with that text; stable DOM unless a scenario explicitly changes it |
| `form#profile-form` | Contains the two inputs and Save button below |
| `input#email` | `name="email"`, classes `field required`, initially empty |
| `input#display-name` | `name="displayName"`, class `field`, initially `Demo` |
| `button#save` | `data-testid="save"`, text `Save`, enabled; saves the fake profile |
| `output#status` | Initially `Ready`; becomes `Saved` after Save completes |
| `#catalog li.product` | Exactly two items, `data-sku="sku-101"` / `sku-102`, texts `Notebook` / `Pencil` |
| `a[href='/help']` | Visible exact text `Help center`; navigates to `/help` |
| `a[href='/help/billing']` | Visible exact text `Billing help`; navigates to `/help/billing` |
| `/help`, `/help/billing` | Stable pages with headings `Help` / `Billing help` |

Use only this disposable fake app. Local browser/driver compatibility and permissions remain prerequisites; constructing a local driver can invoke Selenium Manager and download assets in a real run. Do not run these examples against real accounts.

<a id="t6-1"></a>
## 6.1 Selenium Introduction

**Simplest Definition:** Selenium is a family of browser-automation tools rather than a complete testing framework.

**How to Explain in an Interview:** I separate Selenium into WebDriver for programmatic browser control, IDE for recording browser workflows, and Grid for placing sessions on other machines. The language bindings expose browser operations, but they do not supply test data strategy, business assertions, or reporting policy. In a .NET project I combine those bindings with NUnit and a small set of page objects. This separation lets the same business test run locally or remotely, but the team still owns synchronization and environment reliability.

**Real-World Analogy or Example:** A vehicle, a driving recorder, and a fleet dispatcher solve different problems; none decides whether an order was correctly fulfilled.

**Implementation Details:** Uses the root test. The browser command retrieves an observation; the NUnit constraint evaluates its meaning.

```csharp
string pageTitle = driver.Title;
Assert.That(pageTitle, Is.EqualTo("Automation Lab"));
Assert.That(driver.WindowHandles, Has.Count.EqualTo(1));
```

```mermaid
flowchart LR
    N["NUnit test / C# bindings"] -->|"WebDriver commands"| D["Browser driver"]
    D --> B["Real browser"]
    B --> A["Fake localhost app"]
    N -. "remote alternative" .-> G["Grid router"]
    G --> R["Node: driver + browser"]
```

<a id="t6-1-1"></a>
### What is Selenium?

**Simplest Definition:** Selenium is an open-source project that provides tools for automating browsers.

**How to Explain in an Interview:** Selenium lets me locate elements and perform browser interactions using a supported programming language. It is useful for checking the behavior users actually see, including navigation, form submission, and browser-specific rendering behavior. It does not automatically make a scenario a good test: I must supply a clear expected result and controlled test data. I would not use it as my main load-testing tool or to automate arbitrary desktop dialogs, because browser automation has a narrower scope and higher execution cost.

**Real-World Analogy or Example:** A robot operates the fake profile page; an assertion, not the robot's successful click, determines whether saving worked.

**Implementation Details:** A completed click is not proof of persistence. This fake contract exposes a visible completion marker.

```csharp
driver.FindElement(By.Id("email")).SendKeys("learner@example.test");
driver.FindElement(By.Id("save")).Click();
wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
Assert.That(driver.FindElement(By.Id("status")).Text, Is.EqualTo("Saved"));
```

<a id="t6-1-2"></a>
### Selenium Architecture

**Simplest Definition:** Language bindings send commands to a browser-specific driver, which controls a browser session.

**How to Explain in an Interview:** In C#, my test calls the Selenium client library, which translates operations into WebDriver commands. A browser-specific driver receives those commands and controls its browser. With Grid, a router forwards requests to the node that owns the session; the test does not directly manipulate that node's DOM. This explains why many element property reads are remote calls and why chatty tests become expensive. The architecture provides portability, but browser versions and supported capabilities still affect execution.

**Real-World Analogy or Example:** A dispatcher sends instructions to a local operator; asking for ten individual facts requires ten round trips.

**Implementation Details:** `ICapabilities` describes the negotiated browser session, not the target application's version. Do not dump all capabilities when they might contain vendor credentials.

```csharp
var capabilities = ((IHasCapabilities)driver).Capabilities;
Assert.That(capabilities.GetCapability("browserName")?.ToString(),
    Is.Not.Null.And.Not.Empty);
string browserVersion =
    capabilities.GetCapability("browserVersion")?.ToString() ?? "unknown";
TestContext.WriteLine($"Browser version: {browserVersion}");
```

<a id="t6-1-3"></a>
### Selenium WebDriver

**Simplest Definition:** WebDriver is Selenium's API and protocol-based mechanism for controlling a browser session.

**How to Explain in an Interview:** I use WebDriver to navigate, locate elements, interact with controls, and inspect browser-visible state. An element reference identifies a particular DOM node in a particular session and browsing context; it is not a permanent selector. Commands in the classic C# API are synchronous, so I do not wrap them in Task.Run or invent asynchronous click methods. The benefit is realistic browser interaction; the cost is that I must explicitly handle readiness, window or frame context, and session cleanup.

**Real-World Analogy or Example:** A locator is an address; an element reference is the specific resident found there at that moment.

**Implementation Details:** Re-find by locator when checking changing state; `WebDriverWait` supplies bounded polling, not implicit command retries.

```csharp
By status = By.Id("status");
driver.FindElement(By.Id("save")).Click();
bool saved = wait.Until(d => d.FindElement(status).Text == "Saved");
Assert.That(saved, Is.True);
```

<a id="t6-1-4"></a>
### Selenium IDE

**Simplest Definition:** Selenium IDE is a browser extension for recording, editing, and playing back browser workflows.

**How to Explain in an Interview:** I treat IDE recordings as a quick way to explore a workflow or demonstrate automation to a teammate. A recording captures concrete actions and locators, but it does not understand business intent, robust data setup, or every asynchronous dependency. For a maintained C# suite I review the scenario and translate it into readable NUnit tests with deliberate waits and assertions. IDE has its own command vocabulary and runner ecosystem, so its project files are not directly executable C# fixtures.

**Real-World Analogy or Example:** Recording a cooking demonstration helps reproduce the steps, but a maintainable recipe must state quantities and doneness.

**Implementation Details:** IDE is an optional browser extension, not a NuGet dependency. Its `type` command replaces text; the C# translation must explicitly clear before `SendKeys()`.

```csharp
// C# translation of an IDE "type id=email ..." step.
var email = driver.FindElement(By.Id("email"));
email.Clear();
email.SendKeys("recording@example.test");
Assert.That(email.GetDomProperty("value"), Is.EqualTo("recording@example.test"));
```

<a id="t6-1-5"></a>
### Selenium Grid

**Simplest Definition:** Grid routes WebDriver sessions to machines with matching browser capabilities.

**How to Explain in an Interview:** Grid lets my test process run independently of the machines hosting browsers. I request capabilities such as browser name, and Grid assigns a compatible free slot. It increases suite throughput when the runner starts independent tests concurrently, but it does not make commands within one session safely parallel. Queue time, node capacity, network latency, and test-data collisions become operational concerns. I still create one session per test and always release it so abandoned sessions do not exhaust the grid.

**Real-World Analogy or Example:** A fake browser lab assigns each exam candidate an available workstation; the lab does not write or schedule the exam questions.

**Implementation Details:** Standalone startup alternative; requires an already provisioned local Grid. Nothing here starts Grid. `/lab` must be reachable from the node: for this loopback example the browser and app share the same host/network context.

```csharp
using IWebDriver driver = new RemoteWebDriver(
    new Uri("http://localhost:4444"), new ChromeOptions());
driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
driver.Navigate().GoToUrl("http://localhost:5000/lab");
Assert.That(driver.Title, Is.EqualTo("Automation Lab"));
```

<a id="t6-1-6"></a>
### WebDriver Protocol

**Simplest Definition:** The W3C WebDriver protocol standardizes browser sessions, commands, element references, and errors.

**How to Explain in an Interview:** Classic WebDriver uses request and response messages to create a session and issue commands such as navigation or element lookup. Session IDs identify browser sessions, and opaque element IDs identify nodes within those sessions. Standardized error responses become exceptions such as NoSuchElementException in C#. The protocol improves interoperability across vendors, but a successful command only confirms that command's result, not a whole business transaction. BiDi adds event-driven communication over WebSockets; it is distinct from classic command polling.

**Real-World Analogy or Example:** A common shipping label format works across couriers, but a delivery receipt does not prove the contents were correct.

**Implementation Details:** This normal C# call corresponds conceptually to `GET /session/{sessionId}/title`; use the binding rather than handcrafting HTTP or element IDs.

```csharp
Assert.That(driver, Is.InstanceOf<IWebDriver>());
string titleFromProtocol = driver.Title;
Assert.That(titleFromProtocol, Is.EqualTo("Automation Lab"));
```

<a id="t6-1-7"></a>
### Selenium vs Cypress

**Simplest Definition:** Selenium uses external browser automation APIs; Cypress uses its JavaScript-based runner and command queue with different execution constraints.

**How to Explain in an Interview:** I choose based on the product and team rather than saying one tool always wins. Selenium supports C# and several other languages, remote browser infrastructure, and explicit window switching. Cypress offers tightly integrated debugging, automatic command retry behavior, and network-testing tools, but its command model is not synchronous C# and its browser or multi-window support must be evaluated against the current release. Selenium gives infrastructure flexibility while requiring more deliberate waits, test architecture, and diagnostic integration.

**Real-World Analogy or Example:** A .NET team testing an external checkout tab may value Selenium's session/window APIs more than a JavaScript-first interactive runner.

**Implementation Details:** In Selenium the assertion below is immediate; only the lambda is polled. Do not assume Cypress-style automatic assertion retries.

```csharp
driver.FindElement(By.Id("save")).Click();
wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
Assert.That(driver.FindElement(By.Id("status")).Text, Is.EqualTo("Saved"));
```

| Concern | Selenium C# | Cypress |
|---|---|---|
| Test language | C# plus other language bindings | JavaScript / TypeScript |
| Synchronization | Explicit conditions chosen by the author | Retriable queries/assertions within its command model |
| Remote execution | WebDriver/Grid sessions | Cypress-specific runner/CI infrastructure |
| Windows | Window handles and explicit switching | Different constraints; verify current documented support |

<a id="t6-2"></a>
## 6.2 Selenium Setup with C#

**Simplest Definition:** A C# Selenium setup combines a .NET test project, browser bindings, a test runner, and compatible browser infrastructure.

**How to Explain in an Interview:** I keep the .NET SDK, Selenium packages, test framework, adapter, browser, and driver as separate dependencies. The WebDriver and Support packages should use the same pinned Selenium release. A local driver can use Selenium Manager for resolution, while remote execution relies on the node's browser environment. I first establish a minimal isolated test with guaranteed cleanup before adding framework abstractions. Reproducible versions improve diagnosis, but they require planned updates instead of relying blindly on whatever is latest.

**Real-World Analogy or Example:** A workshop needs both an instruction manual and working tools; referencing a package does not install every browser prerequisite.

**Implementation Details:** Illustrative project properties only, not a command to create or build a project. Add the package/runner dependencies described at the root using versions compatible with your approved .NET 10 toolchain.

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <IsTestProject>true</IsTestProject>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
</Project>
```

<a id="t6-2-1"></a>
### Visual Studio

**Simplest Definition:** Visual Studio provides editing, debugging, and test discovery for a .NET Selenium test project.

**How to Explain in an Interview:** I use an IDE release that supports the target .NET SDK and verify that the test adapter can discover a minimal NUnit test. The IDE is not Selenium's execution engine: the same test should work through the chosen command-line runner in CI. Breakpoints help inspect selectors and context, but pausing can hide timing defects by letting the application catch up. I reproduce failures without debugging and inspect the underlying wait conditions before deciding that a slow machine is the cause.

**Real-World Analogy or Example:** A microscope helps inspect a faulty part, but the production assembly line must work without the microscope attached.

**Implementation Details:** Replace the root assertion with a discovery/debugging smoke check. These diagnostics identify the test process without logging page content, cookies, or credentials.

```csharp
TestContext.WriteLine($"Runtime: {Environment.Version}");
TestContext.WriteLine($"Test: {TestContext.CurrentContext.Test.Name}");
Assert.That(driver.FindElements(By.Id("profile-form")), Has.Count.EqualTo(1));
```

<a id="t6-2-2"></a>
### .NET SDK

**Simplest Definition:** The .NET SDK supplies the compiler, build tooling, and test-host integration for the C# project.

**How to Explain in an Interview:** Targeting net10.0 expresses the application's framework target, while the installed SDK determines what can build it. I distinguish the SDK from the runtime and from a test adapter, because a machine can have a runtime yet still be unable to compile or discover tests. For reproducible CI I select an approved installed SDK and compatible runner packages. A newer SDK can support older targets, but compatibility should be explicit rather than inferred from the IDE launching successfully.

**Real-World Analogy or Example:** Owning a machine that runs a compiled program is not the same as owning the compiler that produces it.

**Implementation Details:** The root imports suffice. This runtime diagnostic is not proof that the SDK is installed; SDK selection belongs in build configuration.

```csharp
string framework = System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription;
TestContext.WriteLine(framework);
Assert.That(Environment.Version.Major, Is.GreaterThanOrEqualTo(10));
```

<a id="t6-2-3"></a>
### Selenium.WebDriver

**Simplest Definition:** `Selenium.WebDriver` is the NuGet package containing the .NET browser-automation bindings and driver APIs.

**How to Explain in an Interview:** This package gives me interfaces such as IWebDriver and IWebElement, locator factories, browser options, and local or remote driver implementations. It does not include NUnit or a business assertion library. I pin a compatible Selenium release and inspect negotiated browser capabilities when diagnosing a mismatch. A successful package restore only proves the library is available; session creation also requires a usable browser, driver resolution, and appropriate permissions on the machine that actually hosts the browser.

**Real-World Analogy or Example:** A remote-control library supplies the controls, not the television or the test's pass criteria.

**Implementation Details:** Package identity and runtime browser identity are separate. Assembly version metadata may not equal the full NuGet package version.

```csharp
var assembly = typeof(IWebDriver).Assembly.GetName();
TestContext.WriteLine($"{assembly.Name}: {assembly.Version}");
Assert.That(driver.FindElement(By.Id("email")).TagName, Is.EqualTo("input"));
```

<a id="t6-2-4"></a>
### Selenium.Support

**Simplest Definition:** `Selenium.Support` supplies helpers such as `WebDriverWait` and `SelectElement`.

**How to Explain in an Interview:** I add Support for focused helpers rather than assuming it supplies a complete automation framework. WebDriverWait repeatedly evaluates a condition with a bounded timeout, and SelectElement models native HTML select controls rather than arbitrary custom dropdowns. Current .NET Selenium uses lambda conditions; SeleniumExtras ExpectedConditions is a separate optional package, not built into Support. I keep implicit waits at zero when using explicit waits, so a failed element lookup does not silently stretch every poll's duration.

**Real-World Analogy or Example:** A toolbox adds a timer and a specialized wrench; neither replaces knowing what successful assembly looks like.

**Implementation Details:** Uses the root `wait`; no SeleniumExtras dependency. Look up the output on each poll so a replaced node is not deliberately cached.

```csharp
driver.FindElement(By.Id("save")).Click();
wait.Message = "The fake profile did not reach Saved.";
wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
```

<a id="t6-2-5"></a>
### Selenium Manager

**Simplest Definition:** Selenium Manager is the bundled tool that helps resolve compatible local browser drivers and, in supported configurations, browsers.

**How to Explain in an Interview:** When I construct a local driver without supplying a driver executable, the Selenium binding can invoke Manager to discover the browser and resolve a compatible driver. It may download and cache assets, which makes development easier but introduces network, proxy, cache, and permission dependencies. Manager is not Grid and does not provision remote node capacity. In restricted CI I pre-provision approved assets or configure the documented cache and offline behavior, rather than assuming the first test can access the internet.

**Real-World Analogy or Example:** A tool librarian finds the wrench that fits the installed machine; an air-gapped workshop must stock it in advance.

**Implementation Details:** Standalone local startup alternative. This would trigger driver resolution if executed; it was not run. Manager is bundled from Selenium 4.6 onward, while browser-management features vary by release and OS.

```csharp
var options = new ChromeOptions();
using IWebDriver driver = new ChromeDriver(options);
driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
driver.Navigate().GoToUrl("http://localhost:5000/lab");
Assert.That(driver.Title, Is.EqualTo("Automation Lab"));
```

<a id="t6-2-6"></a>
### ChromeDriver

**Simplest Definition:** ChromeDriver is the browser-specific WebDriver implementation used to automate Google Chrome.

**How to Explain in an Interview:** I distinguish the ChromeDriver executable from the C# ChromeDriver class that starts and communicates with it. ChromeOptions describes the requested browser configuration, while the returned capabilities describe what actually started. Driver and Chrome compatibility matters, especially when an evergreen browser updates independently of CI images. I prefer a clean profile per test and avoid flags that disable security merely to make a test pass. Chrome-only success does not establish that the same workflow works in Firefox or Edge.

**Real-World Analogy or Example:** The C# class is the control panel; the matching driver executable is the adapter connected to Chrome.

**Implementation Details:** Standalone startup alternative for a machine with compatible Chrome infrastructure. Browser arguments are vendor-specific; this sets an initial desktop window size, not guaranteed CSS viewport dimensions.

```csharp
var options = new ChromeOptions();
options.AddArgument("--window-size=1280,900");
using IWebDriver driver = new ChromeDriver(options);
driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
driver.Navigate().GoToUrl("http://localhost:5000/lab");
Assert.That(driver.FindElement(By.TagName("h1")).Text, Is.EqualTo("Automation Lab"));
```

<a id="t6-2-7"></a>
### EdgeDriver

**Simplest Definition:** EdgeDriver controls Microsoft Edge through its browser-specific WebDriver implementation.

**How to Explain in an Interview:** Modern Edge uses Chromium, but I still use EdgeOptions and EdgeDriver rather than pretending Chrome and Edge are identical products. Enterprise policies, browser channels, certificate settings, and profile configuration can cause meaningful differences. I run the same behavior-focused tests against both browsers where the supported-user matrix requires it. Matching the Edge driver to the installed browser is an environment concern; changing locators to conceal an unsupported configuration would only make failures harder to diagnose.

**Real-World Analogy or Example:** Two cars may share an engine family while still having different dashboard controls and fleet policies.

**Implementation Details:** Standalone Edge startup alternative using the root imports. No obsolete Selenium Tools for Microsoft Edge package is required for Selenium 4.

```csharp
var options = new EdgeOptions();
using IWebDriver driver = new EdgeDriver(options);
driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
driver.Navigate().GoToUrl("http://localhost:5000/lab");
Assert.That(driver.Title, Is.EqualTo("Automation Lab"));
```

<a id="t6-2-8"></a>
### FirefoxDriver

**Simplest Definition:** FirefoxDriver automates Firefox through Mozilla's geckodriver and WebDriver support.

**How to Explain in an Interview:** Firefox adds browser-engine diversity to a cross-browser suite instead of simply testing another Chromium distribution. I use FirefoxOptions for Firefox-specific configuration and verify the supported Firefox, geckodriver, and Selenium combination. Most tests should keep the same locators and business assertions across browsers, while genuine feature differences belong in an explicit support matrix. Headless rendering, downloads, and newer protocol features may behave differently, so I avoid assuming a Chrome capability or command-line flag transfers directly to Firefox.

**Real-World Analogy or Example:** Testing a bridge with a different vehicle type reveals issues that repeating the same vehicle model may miss.

**Implementation Details:** Standalone Firefox startup alternative; Firefox and compatible geckodriver must be available or resolvable. Do not copy Chromium arguments into FirefoxOptions.

```csharp
var options = new FirefoxOptions();
using IWebDriver driver = new FirefoxDriver(options);
driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
driver.Navigate().GoToUrl("http://localhost:5000/lab");
Assert.That(driver.FindElement(By.TagName("h1")).Displayed, Is.True);
```

<a id="t6-3"></a>
## 6.3 WebDriver Basics

**Simplest Definition:** WebDriver basics are session ownership, navigation, element lookup, and correct browser cleanup.

**How to Explain in an Interview:** I treat a driver as the owner of one browser session and its current window and frame context. Navigation changes the active document; element lookups operate in that current context. FindElement is appropriate for a required single element, whereas FindElements supports collection checks and immediate absence checks when implicit wait is zero. Close affects the current window, while Quit ends the whole session. Understanding these boundaries prevents leaked browsers, invalid element references, and tests accidentally controlling the wrong page.

**Real-World Analogy or Example:** A session is a building pass; the current window and frame identify the room where the next instruction applies.

**Implementation Details:** Use the root test scope; all commands here are synchronous. A page-load completion is not a guarantee that subsequent client-side updates have completed.

```csharp
Assert.That(new Uri(driver.Url).AbsolutePath, Is.EqualTo("/lab"));
var inputs = driver.FindElements(By.CssSelector("#profile-form input"));
Assert.That(inputs, Has.Count.EqualTo(2));
```

<a id="t6-3-1"></a>
### IWebDriver

**Simplest Definition:** `IWebDriver` is the C# interface for controlling a browser session independently of its concrete implementation.

**How to Explain in an Interview:** I depend on IWebDriver in page objects so their behavior is not tied to ChromeDriver or RemoteWebDriver construction. The test's composition layer chooses the concrete driver and owns disposal; a page object borrows it and should not quit the shared session. Some capabilities, such as JavaScript execution or screenshots, use additional role interfaces that must be supported. Using an interface improves structure, but it does not make the underlying mutable browser session thread-safe or suitable for simultaneous tests.

**Real-World Analogy or Example:** A rental contract offers the same driving controls across different cars, but two people cannot safely steer one car at once.

**Implementation Details:** A local helper accepts a borrowed session and must not dispose it. The root test retains sole ownership.

```csharp
static string Heading(IWebDriver browser) =>
    browser.FindElement(By.TagName("h1")).Text;

Assert.That(Heading(driver), Is.EqualTo("Automation Lab"));
```

<a id="t6-3-2"></a>
### ChromeDriver

**Simplest Definition:** A ChromeDriver instance is a concrete local browser session that implements `IWebDriver`.

**How to Explain in an Interview:** After Chrome starts, I interact through IWebDriver wherever possible and reserve Chrome-specific APIs for truly vendor-specific needs. The instance owns mutable context such as its current tab and frame, so I keep all commands within a test sequential. A fresh driver normally provides a clean temporary profile, but externally reused user-data directories can defeat isolation. Browser startup belongs outside page objects, and the same scope that creates the session must release it even when a test fails.

**Real-World Analogy or Example:** Once a workstation is assigned, a candidate uses its standard keyboard; another candidate should not share that live workstation.

**Implementation Details:** The root test already created ChromeDriver. This reads only selected nonsecret capabilities rather than creating another session.

```csharp
Assert.That(driver, Is.InstanceOf<ChromeDriver>());
string? name = ((IHasCapabilities)driver).Capabilities
    .GetCapability("browserName")?.ToString();
Assert.That(name, Is.EqualTo("chrome"));
```

<a id="t6-3-3"></a>
### EdgeDriver

**Simplest Definition:** An EdgeDriver instance exposes the same core browser-session operations for Microsoft Edge.

**How to Explain in an Interview:** I want a browser switch to change session construction, not the business test. EdgeDriver therefore stays behind IWebDriver, and the same assertions verify the fake application's behavior. If a browser-specific failure occurs, I record browser and driver versions and check policies before adding conditional test logic. Sharing the Chromium engine with Chrome reduces some differences but does not remove the need for Edge coverage when customers use it, particularly in managed enterprise environments.

**Real-World Analogy or Example:** The same acceptance checklist applies at two branches even when their workstations have different approved software.

**Implementation Details:** Standalone Edge version of the root test body; replaces root startup rather than adding a second driver. The behavior assertion remains browser-independent.

```csharp
using IWebDriver driver = new EdgeDriver();
driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
var wait = new WebDriverWait(driver, TimeSpan.FromSeconds(5));
driver.Navigate().GoToUrl("http://localhost:5000/lab");
wait.Until(d => d.FindElement(By.Id("status")).Displayed);
Assert.That(driver.FindElement(By.Id("status")).Text, Is.EqualTo("Ready"));
```

<a id="t6-3-4"></a>
### Navigate().GoToUrl()

**Simplest Definition:** `Navigate().GoToUrl()` loads a URL in the currently selected browser window or tab.

**How to Explain in an Interview:** Navigation asks the active browsing context to load a document and waits according to the configured page-load strategy. With the normal strategy, document readiness does not mean every fetch request, hydration step, or business operation has finished. I therefore wait for a route-specific marker before interacting with an asynchronous page. I use explicit absolute URLs built from an approved base address, and I do not assume navigation changes tabs or restores a previous frame context on my behalf.

**Real-World Analogy or Example:** Arriving at a store's address does not guarantee its checkout counter is ready to serve a customer.

**Implementation Details:** Uses the root driver and wait. The fake `/help` route provides its own ready marker.

```csharp
driver.Navigate().GoToUrl(BaseUrl + "/help");
wait.Until(d => d.FindElement(By.TagName("h1")).Text == "Help");
Assert.That(new Uri(driver.Url).AbsolutePath, Is.EqualTo("/help"));
```

<a id="t6-3-5"></a>
### FindElement()

**Simplest Definition:** `FindElement()` returns the first matching element or throws if none is found.

**How to Explain in an Interview:** I use FindElement when the page contract requires a target, but I remember that finding the first match does not establish uniqueness. Its search is scoped to the current document, an element, or another supported search context. Presence alone does not guarantee visibility, enabled state, or an unobstructed click target. For asynchronous content I locate inside a bounded wait, and for important unique controls I check that the locator matches exactly one element rather than trusting document order.

**Real-World Analogy or Example:** Asking for the first person named Alex does not prove there is only one Alex in the room.

**Implementation Details:** Validate the unique locator contract, then use the required element. Modern C# uses `FindElement(By...)`, not removed `FindElementBy...` convenience methods.

```csharp
By email = By.Id("email");
Assert.That(driver.FindElements(email), Has.Count.EqualTo(1));
driver.FindElement(email).SendKeys("unique@example.test");
Assert.That(driver.FindElement(email).GetDomProperty("value"),
    Is.EqualTo("unique@example.test"));
```

<a id="t6-3-6"></a>
### FindElements()

**Simplest Definition:** `FindElements()` returns a collection of all matching elements, including an empty collection when there are no matches.

**How to Explain in an Interview:** I use FindElements for counts, lists, and deliberate absence checks instead of catching NoSuchElementException as normal control flow. With zero implicit wait, the collection is an observation at that instant; it does not automatically wait for the desired number of results. An empty collection may mean the page is still loading or the wrong context is selected, not that an absence requirement passed. The returned collection is not live, so I re-query after changes instead of treating it as a subscription.

**Real-World Analogy or Example:** A photograph of the queue records its current length; it does not update when another customer arrives.

**Implementation Details:** The fake catalog has exactly two stable rows. For asynchronously populated rows, put the collection-count condition inside the root wait first.

```csharp
var rows = driver.FindElements(By.CssSelector("#catalog li.product"));
Assert.That(rows.Select(row => row.Text),
    Is.EqualTo(new[] { "Notebook", "Pencil" }));
Assert.That(driver.FindElements(By.Id("nonexistent-banner")), Is.Empty);
```

<a id="t6-3-7"></a>
### Close()

**Simplest Definition:** `Close()` closes the currently selected browser window or tab, not every window in the session.

**How to Explain in an Interview:** I use Close when a test deliberately opens a temporary tab and still needs the original page. I store the original handle, switch explicitly to the new context, close only that context, and switch back. I do not rely on the order of WindowHandles or on the browser's visual focus. Closing the final window can end the session, so Close is not a reliable general teardown substitute for Quit. Context restoration belongs in a finally block when later assertions might fail.

**Real-World Analogy or Example:** Closing a meeting room does not sign everyone out of the building, provided another room remains available.

**Implementation Details:** Uses the root session; `NewWindow` opens and selects the new tab. If a window unexpectedly disappears, let the resulting error remain visible.

```csharp
string original = driver.CurrentWindowHandle;
driver.SwitchTo().NewWindow(WindowType.Tab);
try
{
    driver.Navigate().GoToUrl(BaseUrl + "/help");
    Assert.That(driver.Title, Is.Not.Empty);
}
finally
{
    driver.Close();
    driver.SwitchTo().Window(original);
}
```

<a id="t6-3-8"></a>
### Quit()

**Simplest Definition:** `Quit()` ends the entire WebDriver session and closes all its browser windows.

**How to Explain in an Interview:** I make session cleanup unconditional because failed assertions and timeouts must not leak browsers or remote Grid slots. Quit is the session-level operation, while Close only targets the current window. In C# a using declaration provides disposal that ends the Selenium session; an explicit try and finally is another clear ownership pattern. I choose one lifecycle owner and never let page objects terminate a borrowed driver. After quitting, I do not issue commands or retain element references from that session.

**Real-World Analogy or Example:** Checking out of a hotel releases all rooms on the booking, even if a meeting ended unexpectedly.

**Implementation Details:** Standalone alternative showing explicit cleanup instead of the root `using` declaration. No command follows `Quit()`; cleanup errors are not swallowed.

```csharp
IWebDriver driver = new ChromeDriver();
try
{
    driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
    driver.Navigate().GoToUrl("http://localhost:5000/lab");
    Assert.That(driver.Title, Is.EqualTo("Automation Lab"));
}
finally
{
    driver.Quit();
}
```

<a id="t6-4"></a>
## 6.4 Locators

**Simplest Definition:** Locators describe how Selenium should find elements within a search context.

**How to Explain in an Interview:** I prefer a unique, stable ID or an explicit test attribute because it communicates intent without coupling tests to layout. CSS is concise for attributes and descendants; XPath is useful for text and structural relationships that CSS cannot express as directly. I check selector uniqueness and scope rather than ranking strategies by assumed microsecond differences. A good locator still cannot cross a frame or shadow boundary automatically, and it does not make a missing or hidden element ready for interaction.

**Real-World Analogy or Example:** A product's permanent SKU is more reliable than saying it is the third item on the second shelf.

**Implementation Details:** The fake app deliberately exposes `data-testid` as a stable testing contract; it is an ordinary HTML attribute, not a special Selenium feature.

```csharp
By save = By.CssSelector("[data-testid='save']");
Assert.That(driver.FindElements(save), Has.Count.EqualTo(1));
Assert.That(driver.FindElement(save).Text, Is.EqualTo("Save"));
```

<a id="t6-4-1"></a>
### By.Id

**Simplest Definition:** `By.Id` locates an element by its HTML `id` value.

**How to Explain in an Interview:** I choose By.Id when an application provides a stable unique identifier for a control. The value is supplied without a CSS hash prefix. Although HTML intends IDs to be unique, malformed pages can duplicate them, so critical contracts may warrant a count check. Generated IDs tied to sessions or render order are poor choices unless their stable portion is explicitly guaranteed. An ID makes lookup readable and maintainable, but it does not imply the element is visible, enabled, or in the correct frame.

**Real-World Analogy or Example:** An employee number is useful only if it remains stable and is not accidentally assigned to two employees.

**Implementation Details:** Uses the root `/lab` contract. Do not pass `"#email"` to `By.Id`; that would search for a different literal ID.

```csharp
By locator = By.Id("email");
Assert.That(driver.FindElements(locator), Has.Count.EqualTo(1));
Assert.That(driver.FindElement(locator).GetDomAttribute("name"),
    Is.EqualTo("email"));
```

<a id="t6-4-2"></a>
### By.Name

**Simplest Definition:** `By.Name` locates elements whose HTML `name` attribute matches the supplied value.

**How to Explain in an Interview:** Name often reflects a form field's submitted key, so it can be a meaningful selector when the application keeps that contract stable. Unlike an ID, a name is commonly shared, especially by radio groups or repeated forms. I scope the search to the intended form and use FindElements when multiple matches are expected. The trade-off is readability versus uniqueness: a short name selector is convenient, but assuming uniqueness can make the test silently select the wrong control.

**Real-World Analogy or Example:** A department name identifies a group, while a form plus field name identifies a specific desk within it.

**Implementation Details:** Element-scoped lookup searches within the fake profile form. The `name` value is not the same thing as its visible label.

```csharp
var form = driver.FindElement(By.Id("profile-form"));
var displayName = form.FindElement(By.Name("displayName"));
Assert.That(displayName.GetDomProperty("value"), Is.EqualTo("Demo"));
```

<a id="t6-4-3"></a>
### By.ClassName

**Simplest Definition:** `By.ClassName` matches one HTML class token, not a space-separated list of classes.

**How to Explain in an Interview:** Classes are useful for groups of elements but are often styling details rather than durable test contracts. By.ClassName accepts a single token such as field; passing field required as one value is invalid. If I need a combination I use a CSS selector with both class selectors and appropriate scope. Styling refactors can rename classes without changing behavior, so I favor test attributes for critical controls and reserve class-based lookup for genuine semantic groups.

**Real-World Analogy or Example:** Finding every item tagged fragile is different from searching for one tag literally named fragile urgent.

**Implementation Details:** The fake form has two `field` inputs, but only email has both `field` and `required`.

```csharp
var form = driver.FindElement(By.Id("profile-form"));
Assert.That(form.FindElements(By.ClassName("field")), Has.Count.EqualTo(2));
Assert.That(form.FindElement(By.CssSelector(".field.required")).GetDomAttribute("id"),
    Is.EqualTo("email"));
```

<a id="t6-4-4"></a>
### By.TagName

**Simplest Definition:** `By.TagName` finds elements by HTML tag, such as `h1`, `input`, or `button`.

**How to Explain in an Interview:** Tag selectors are readable for structural assertions, like checking that a page exposes a main heading or that a form contains two inputs. They are usually too broad for choosing a specific action target on a complex page. I combine tag lookup with a narrower parent context or use a more precise selector when uniqueness matters. A tag describes an element type, not its accessible role or business purpose, so it should not substitute for a meaningful control identifier.

**Real-World Analogy or Example:** Asking for every chair in one meeting room is useful; asking for the first chair in an entire office is ambiguous.

**Implementation Details:** The fake contract guarantees one `h1`; inputs are counted within the form, not across unrelated widgets.

```csharp
Assert.That(driver.FindElement(By.TagName("h1")).Text, Is.EqualTo("Automation Lab"));
var form = driver.FindElement(By.Id("profile-form"));
Assert.That(form.FindElements(By.TagName("input")), Has.Count.EqualTo(2));
```

<a id="t6-4-5"></a>
### By.CssSelector

**Simplest Definition:** `By.CssSelector` locates elements using CSS selector syntax.

**How to Explain in an Interview:** CSS selectors express IDs, classes, attributes, and parent-child relationships concisely. I normally select a stable data attribute or business key and scope it to a component rather than encoding the whole DOM path. CSS is not a general visible-text query language, and XPath syntax cannot be pasted into it. If a value comes from test data, I avoid unsafe string interpolation or validate its allowed format. A compact selector is useful only when its matching behavior is intentional and stable.

**Real-World Analogy or Example:** A shelf label plus SKU finds an item without depending on which decorative box is placed before it.

**Implementation Details:** The fixed synthetic SKU needs no dynamic escaping. Attribute quotes are part of the selector syntax.

```csharp
By notebook = By.CssSelector("#catalog li.product[data-sku='sku-101']");
Assert.That(driver.FindElements(notebook), Has.Count.EqualTo(1));
Assert.That(driver.FindElement(notebook).Text, Is.EqualTo("Notebook"));
```

<a id="t6-4-6"></a>
### By.XPath

**Simplest Definition:** `By.XPath` locates elements using XPath expressions over the document structure.

**How to Explain in an Interview:** I use XPath when a stable relationship or normalized text is the clearest way to express a target, especially when a dedicated test attribute is unavailable. I avoid absolute paths with positional indexes because unrelated layout changes can break them. An element-scoped relative search should start with a dot; a leading double slash can unexpectedly search the document instead. Text localization, whitespace, and quoting also matter. XPath is a useful tool, not a reason to ignore a simpler stable ID.

**Real-World Analogy or Example:** Find the Save button inside this form, rather than the fourth button reached by walking every hallway.

**Implementation Details:** Relative `.//` keeps the lookup under the selected form. Dynamic values containing apostrophes would require proper XPath literal construction.

```csharp
var form = driver.FindElement(By.Id("profile-form"));
var save = form.FindElement(By.XPath(".//button[normalize-space(.)='Save']"));
Assert.That(save.GetDomAttribute("id"), Is.EqualTo("save"));
```

<a id="t6-4-7"></a>
### By.LinkText

**Simplest Definition:** `By.LinkText` finds anchor elements by their exact rendered link text.

**How to Explain in an Interview:** LinkText is useful when the wording itself is part of the requirement, such as a Help center link customers must recognize. It targets anchors rather than every element containing that text, and exact matching makes localization or editorial changes visible. Duplicate labels still require scoping or another stable attribute. If the test only needs navigation behavior and text is intentionally changeable, a test ID can be less brittle. I assert the resulting route because finding the link alone proves little.

**Real-World Analogy or Example:** Choosing a door labeled Help center is meaningful, but the destination behind that door still needs verification.

**Implementation Details:** The root fake app has exactly one `Help center` anchor. Wait for the destination marker rather than assuming click completion proves application readiness.

```csharp
driver.FindElement(By.LinkText("Help center")).Click();
wait.Until(d => d.FindElement(By.TagName("h1")).Text == "Help");
Assert.That(new Uri(driver.Url).AbsolutePath, Is.EqualTo("/help"));
```

<a id="t6-4-8"></a>
### By.PartialLinkText

**Simplest Definition:** `By.PartialLinkText` matches anchors whose rendered text contains the supplied substring.

**How to Explain in an Interview:** PartialLinkText is convenient when a link includes variable descriptive text, but it can easily become ambiguous as a page grows. I use a distinctive substring and check the number of matches before relying on the first result. It remains an anchor-text strategy, not a general substring search over the DOM. Localization and capitalization should be treated as part of the test contract. If multiple links legitimately share the text, a scoped CSS selector with a stable attribute is often clearer.

**Real-World Analogy or Example:** Asking for the Billing desk is safer than asking for any desk containing the word help.

**Implementation Details:** In the declared contract `Billing` uniquely identifies `Billing help`; a broad `help` substring would be a poor selector.

```csharp
By billing = By.PartialLinkText("Billing");
Assert.That(driver.FindElements(billing), Has.Count.EqualTo(1));
driver.FindElement(billing).Click();
wait.Until(d => d.FindElement(By.TagName("h1")).Text == "Billing help");
Assert.That(new Uri(driver.Url).AbsolutePath, Is.EqualTo("/help/billing"));
```

Official references: [Selenium overview](https://www.selenium.dev/documentation/overview/), [first WebDriver script](https://www.selenium.dev/documentation/webdriver/getting_started/first_script/), [Selenium Manager](https://www.selenium.dev/documentation/selenium_manager/), [element finders](https://www.selenium.dev/documentation/webdriver/elements/finders/), [waiting strategies](https://www.selenium.dev/documentation/webdriver/waits/), [Grid architecture](https://www.selenium.dev/documentation/grid/architecture/), [.NET IWebDriver API](https://www.selenium.dev/selenium/docs/api/dotnet/webdriver/OpenQA.Selenium.IWebDriver.html), and [NUnit constraint model](https://docs.nunit.org/articles/nunit/writing-tests/assertions/assertion-models/constraint.html).
