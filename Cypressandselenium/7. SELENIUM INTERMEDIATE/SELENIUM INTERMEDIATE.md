Notes are prepared by Harshal Dhake

<pre>
<a href="#t7">7. SELENIUM INTERMEDIATE</a>
│   │
│   ├── <a href="#t7-1">7.1 Web Element Operations</a>
│   │   ├── <a href="#t7-1-1">Click()</a>
│   │   ├── <a href="#t7-1-2">SendKeys()</a>
│   │   ├── <a href="#t7-1-3">Clear()</a>
│   │   ├── <a href="#t7-1-4">Text</a>
│   │   ├── <a href="#t7-1-5">GetAttribute()</a>
│   │   ├── <a href="#t7-1-6">Displayed</a>
│   │   ├── <a href="#t7-1-7">Enabled</a>
│   │   └── <a href="#t7-1-8">Selected</a>
│   │
│   ├── <a href="#t7-2">7.2 Wait Mechanisms</a>
│   │   ├── <a href="#t7-2-1">Implicit Wait</a>
│   │   ├── <a href="#t7-2-2">Explicit Wait</a>
│   │   ├── <a href="#t7-2-3">WebDriverWait</a>
│   │   ├── <a href="#t7-2-4">Fluent Wait Concepts</a>
│   │   └── <a href="#t7-2-5">Synchronization</a>
│   │
│   ├── <a href="#t7-3">7.3 Browser Handling</a>
│   │   ├── <a href="#t7-3-1">Multiple Windows</a>
│   │   ├── <a href="#t7-3-2">Multiple Tabs</a>
│   │   ├── <a href="#t7-3-3">Alerts</a>
│   │   ├── <a href="#t7-3-4">Frames / Iframes</a>
│   │   ├── <a href="#t7-3-5">Cookies</a>
│   │   └── <a href="#t7-3-6">Browser Navigation</a>
│   │
│   ├── <a href="#t7-4">7.4 Advanced Interactions</a>
│   │   ├── <a href="#t7-4-1">Actions Class</a>
│   │   ├── <a href="#t7-4-2">Mouse Hover</a>
│   │   ├── <a href="#t7-4-3">Drag and Drop</a>
│   │   ├── <a href="#t7-4-4">Keyboard Actions</a>
│   │   ├── <a href="#t7-4-5">JavaScriptExecutor</a>
│   │   ├── <a href="#t7-4-6">Screenshots</a>
│   │   └── <a href="#t7-4-7">File Upload</a>
│   │
│   └── <a href="#t7-5">7.5 Handling Dynamic Elements</a>
│       ├── <a href="#t7-5-1">Dynamic XPath</a>
│       ├── <a href="#t7-5-2">Dynamic CSS Selectors</a>
│       ├── <a href="#t7-5-3">Stale Element Exceptions</a>
│       ├── <a href="#t7-5-4">Element Not Found</a>
│       ├── <a href="#t7-5-5">Element Not Interactable</a>
│       └── <a href="#t7-5-6">Retry Strategies</a>
│
</pre>

> **Scope:** Independent C#/.NET 10 examples using matching supported `Selenium.WebDriver` and `Selenium.Support` 4.x packages and NUnit 4. Conventional NUnit execution also needs compatible `Microsoft.NET.Test.Sdk` and `NUnit3TestAdapter`. No browser, application, package install, screenshot, or file operation was executed.
>
> Ordinary fragments replace the root test's operation/assertion body **after initial navigation**; keep its local driver, wait, imports, and disposal. Alternatives that create a browser replace the whole startup. Do not combine examples sequentially or share a static driver. Selenium .NET WebDriver commands here are synchronous.
>
> **Synthetic fake-app contract:** `http://localhost:5000/lab` has heading `#lab-title` = `Automation Lab`, `#email` initially empty, `#display-name` initially `Demo`, `#save` enabled, and persistent `output#status` initially `Ready`, then `Saved` after a fake asynchronous save. `#terms` is an unchecked native checkbox; `select#country` has empty, `IN`, and `GB` values. No real account data is used.
>
> `#open-help` opens exactly one new top-level context at `/help` with heading `Help`; browser policy may display a tab rather than a window. `#confirm` opens native confirm text `Delete draft?`; dismissal sets `#dialog-result` to `Cancelled`. Same-origin `iframe#help-frame` contains `#frame-title` = `Embedded help`. Hovering `#menu` reveals `#settings`. The pointer-based demo `#drag-source`/`#drop-target` sets `#drop-status` = `Dropped`. `#upload` is a visible native file input whose selected name appears in `#upload-status`.
>
> `#refresh-row` replaces `#live-row` with a new node retaining `data-id="row-42"` and changing `data-version` from `1` to `2`. `#load-details` asynchronously creates `#details` = `Ready`. `#show-editor` reveals initially hidden `#editor`. One input has `name="reference"` and a generated `field-...` ID. Navigation between `/lab` and `/help` is stable. These behaviors are assumed lab fixtures, not a supplied runnable website.

<a id="t7"></a>
# 7. SELENIUM INTERMEDIATE

**Simplest Definition:** Reliable Selenium tests synchronize meaningful browser actions with observable application state.

**How to Explain in an Interview:** I locate current elements through stable contracts, use explicit waits for the required state, and verify an outcome after actions. WebDriver does not automatically retry every operation or infer application readiness. The trade-off is flexible real-browser control versus needing careful context, lifetime, and synchronization. I avoid sleeps and blind action retries, because an interrupted click may already have caused a side effect. Each test owns a fresh session and disposes it even when assertions fail.

**Real-World Analogy or Example:** A robot verifies the form was saved rather than assuming a button press completed the business operation.

**Implementation Details:** Shared fixture and read-only wait helper:

```csharp
using System;
using System.IO;
using System.Linq;
using NUnit.Framework;
using OpenQA.Selenium;
using OpenQA.Selenium.Chrome;
using OpenQA.Selenium.Interactions;
using OpenQA.Selenium.Support.UI;

[TestFixture]
public sealed class IntermediateExample
{
    [Test]
    public void ProfileCanBeSaved()
    {
        using IWebDriver driver = new ChromeDriver();
        driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
        driver.Manage().Timeouts().PageLoad = TimeSpan.FromSeconds(15);
        var wait = new WebDriverWait(driver, TimeSpan.FromSeconds(5));
        driver.Navigate().GoToUrl(LabWaits.BaseUrl + "/lab");

        LabWaits.Ready(wait, By.Id("email")).SendKeys("learner@example.test");
        LabWaits.Ready(wait, By.Id("save")).Click();
        wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
        Assert.That(driver.FindElement(By.Id("status")).Text, Is.EqualTo("Saved"));
    }
}

public static class LabWaits
{
    public const string BaseUrl = "http://localhost:5000";

    public static IWebElement Ready(WebDriverWait wait, By locator) =>
        wait.Until(d =>
        {
            try
            {
                var element = d.FindElement(locator);
                return element.Displayed && element.Enabled ? element : null;
            }
            catch (StaleElementReferenceException)
            {
                return null;
            }
        }) ?? throw new WebDriverTimeoutException("Element was not ready.");
}
```

The helper retries expected transient observations only. Displayed plus Enabled is useful but does not prove a target is uncovered or every native action will succeed. `WebDriverWait` handles missing-element polling; unrelated failures are not swallowed.

```mermaid
flowchart LR
    C[Correct window and frame] --> L[Locate current node]
    L --> W[Poll read-only readiness condition]
    W --> A[Perform intended action once]
    A --> O[Wait for observable result]
    O --> V[Assert business-visible outcome]
```

---

<a id="t7-1"></a>
## 7.1 Web Element Operations

**Simplest Definition:** Web element operations read or manipulate a located browser element.

**How to Explain in an Interview:** I distinguish observations such as Text and Selected from actions such as Click and SendKeys. Most property reads are remote WebDriver commands, not free in-memory field access. The trade-off is direct browser control versus round trips and stale references. I choose an operation appropriate to the native element and re-locate after rerenders. A successful command is not sufficient proof of application behavior, so I assert the resulting value, message, or persisted state according to the test's scope.

**Real-World Analogy or Example:** Reading a switch position differs from operating it and observing the machine.

**Implementation Details:**

```csharp
var name = LabWaits.Ready(wait, By.Id("display-name"));
name.Clear();
name.SendKeys("Demo Learner");
Assert.That(driver.FindElement(By.Id("display-name")).GetDomProperty("value"),
    Is.EqualTo("Demo Learner"));
```

<a id="t7-1-1"></a>
### Click()

**Simplest Definition:** Click performs WebDriver's click interaction on the addressed element.

**How to Explain in an Interview:** I wait for a meaningful target state and then click once. Displayed and Enabled are useful observations but cannot rule out every overlay or layout race. The trade-off is realistic interaction versus handling actual application timing defects. I do not replace a failed native click with JavaScript automatically, because that can bypass the behavior users experience. After the action I wait for its result. Blindly retrying a submission can create duplicate side effects if the first click already succeeded.

**Real-World Analogy or Example:** Press Save and check its confirmation instead of repeatedly pressing during a slow response.

**Implementation Details:**

```csharp
LabWaits.Ready(wait, By.Id("save")).Click();
Assert.That(wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved"),
    Is.True);
```

<a id="t7-1-2"></a>
### SendKeys()

**Simplest Definition:** SendKeys enters text or supported key sequences into an appropriate element.

**How to Explain in an Interview:** I use SendKeys for normal input behavior and assert the resulting live value. It usually appends rather than replacing existing text, so I clear or select existing content deliberately. The trade-off is user-like event flow versus control-specific restrictions and keyboard behavior. I do not use it to drive an arbitrary desktop dialog. File inputs have a special supported path-upload flow. Sensitive values should not appear in test logs or artifacts, and an entered value is not proof it was saved.

**Real-World Analogy or Example:** Typing an answer differs from submitting and filing the form.

**Implementation Details:**

```csharp
LabWaits.Ready(wait, By.Id("email")).SendKeys("learner@example.test");
Assert.That(driver.FindElement(By.Id("email")).GetDomProperty("value"),
    Is.EqualTo("learner@example.test"));
```

The email is synthetic and uses the reserved test domain.

<a id="t7-1-3"></a>
### Clear()

**Simplest Definition:** Clear removes editable text from a supported input control.

**How to Explain in an Interview:** I use Clear before replacement when appending would be incorrect. Custom editors and JavaScript-controlled widgets may need their actual supported interaction, so I verify the result instead of assuming every control behaves identically. The trade-off is concise intent versus framework-specific event and validation behavior. A rerender can invalidate the element, so I re-query before later actions when needed. Clearing a required input should also be tested through the application's validation path rather than silently restoring a value.

**Real-World Analogy or Example:** Erase the previous answer before entering the replacement.

**Implementation Details:**

```csharp
LabWaits.Ready(wait, By.Id("display-name")).Clear();
Assert.That(driver.FindElement(By.Id("display-name")).GetDomProperty("value"),
    Is.EqualTo(""));
```

<a id="t7-1-4"></a>
### Text

**Simplest Definition:** Text retrieves the element's rendered text under WebDriver's text rules.

**How to Explain in an Interview:** I use Text for visible labels and messages, not as the default way to read an input's current value. Whitespace and hidden descendants can affect the result, so the assertion should reflect the actual UI contract. The trade-off is user-oriented observation versus differences from raw textContent or innerHTML. A Text read is a remote call and is not automatically repeated until it matches. I place it inside an explicit wait when the message changes asynchronously.

**Real-World Analogy or Example:** Read the displayed confirmation, not the form field's underlying storage.

**Implementation Details:**

```csharp
string heading = wait.Until(d => d.FindElement(By.Id("lab-title")).Text);
Assert.That(heading, Is.EqualTo("Automation Lab"));
```

This fixture's heading is stable. For changing text, wait on the expected text condition rather than only element presence.

<a id="t7-1-5"></a>
### GetAttribute()

**Simplest Definition:** GetAttribute is a convenience getter with historical attribute/property behavior; dedicated getters make the distinction explicit.

**How to Explain in an Interview:** I distinguish an HTML attribute from a live DOM property. A typed input's current value is usually best read with GetDomProperty, while a data attribute is naturally read with GetDomAttribute. The trade-off is convenience versus ambiguity in tests that assume both are identical. GetAttribute can use property-oriented behavior and special cases, so I choose the precise API when the distinction matters. I also avoid asserting incidental generated attributes instead of a stable behavior contract.

**Real-World Analogy or Example:** The printed default on a form differs from the answer currently entered.

**Implementation Details:**

```csharp
var row = driver.FindElement(By.Id("live-row"));
Assert.That(row.GetAttribute("data-id"), Is.EqualTo("row-42"));
Assert.That(row.GetDomAttribute("data-id"), Is.EqualTo("row-42"));
Assert.That(driver.FindElement(By.Id("display-name")).GetDomProperty("value"),
    Is.EqualTo("Demo"));
```

<a id="t7-1-6"></a>
### Displayed

**Simplest Definition:** Displayed reports WebDriver's current visibility observation for an element.

**How to Explain in an Interview:** I use Displayed as part of a specific state check rather than a complete clickability guarantee. An element can be displayed yet covered, outside the intended interaction area, or in the wrong context. The trade-off is useful visibility evidence versus overclaiming usability. The property read does not wait for visibility by itself, and an old reference can be stale. I poll a fresh lookup for dynamic pages and keep actual user-action assertions to verify the workflow.

**Real-World Analogy or Example:** Seeing a counter does not prove the path to it is clear.

**Implementation Details:**

```csharp
LabWaits.Ready(wait, By.Id("show-editor")).Click();
bool visible = wait.Until(d => d.FindElement(By.Id("editor")).Displayed);
Assert.That(visible, Is.True);
```

The fake editor exists before being revealed, so hidden and absent are different states.

<a id="t7-1-7"></a>
### Enabled

**Simplest Definition:** Enabled reports whether the element is enabled under the relevant native control semantics.

**How to Explain in an Interview:** I use Enabled for controls whose native enabled state matters and verify the actual action result separately. It does not interpret every custom CSS class or business permission, and aria-disabled may need an additional semantic assertion. The trade-off is a simple browser observation versus an incomplete usability model. A disabled button in the UI is also not backend authorization. I test that the API rejects forbidden operations independently rather than inferring security from this property.

**Real-World Analogy or Example:** A counter's Open sign does not grant permission for every transaction.

**Implementation Details:**

```csharp
var save = LabWaits.Ready(wait, By.Id("save"));
Assert.That(save.Enabled, Is.True);
save.Click();
wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
```

<a id="t7-1-8"></a>
### Selected

**Simplest Definition:** Selected reports selected state for applicable native checkboxes, radios, and options.

**How to Explain in an Interview:** I use Selected to verify a control's state and change it only when the desired state differs. This is clearer than blind toggling. The trade-off is native-state precision versus custom widgets that expose selection differently. A selected option is not necessarily a saved preference, so persistence needs a separate assertion. The observation can also become stale after a rerender. I query current controls and use the application's actual accessible behavior for non-native toggles.

**Real-World Analogy or Example:** Check the box's current mark before deciding whether to toggle it.

**Implementation Details:**

```csharp
var terms = LabWaits.Ready(wait, By.Id("terms"));
if (!terms.Selected) terms.Click();
Assert.That(driver.FindElement(By.Id("terms")).Selected, Is.True);
```

This conditional is for a known checkbox state, not generic branching that hides unexpected product behavior.

---

<a id="t7-2"></a>
## 7.2 Wait Mechanisms

**Simplest Definition:** Waits synchronize the test with a required condition instead of an assumed amount of elapsed time.

**How to Explain in an Interview:** I distinguish page-load completion, element location, visibility, and business completion. They are not interchangeable. I usually keep implicit wait at zero and use bounded explicit waits for the specific state. The trade-off is a little condition code versus fast reliable synchronization. Mixing implicit and explicit waits can create surprising duration, and broad exception ignoring can hide actual failures. A wait should observe state without repeatedly submitting a form or creating another business effect.

**Real-World Analogy or Example:** Wait until the approved signal appears, not five seconds after pressing the button.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("load-details")).Click();
wait.Until(d => d.FindElement(By.Id("details")).Text == "Ready");
Assert.That(driver.FindElement(By.Id("details")).Text, Is.EqualTo("Ready"));
```

<a id="t7-2-1"></a>
### Implicit Wait

**Simplest Definition:** Implicit wait changes how long element-location commands poll for missing elements across the session.

**How to Explain in an Interview:** It is a session-wide location setting, not a wait for text, enabled state, or an API's completion. The trade-off is convenient missing-element polling versus hidden delays and interactions with explicit waits. I do not mix the two strategies casually because nested waiting can make total time difficult to predict. A located but hidden element returns without becoming usable. I prefer explicit conditions for dynamic state and restore zero after demonstrating implicit behavior so later examples do not inherit an unexpected global setting.

**Real-World Analogy or Example:** Give the clerk extra time to find the folder, not to complete every action involving it.

**Implementation Details:** Independent alternative with no explicit wait inside the block:

```csharp
driver.Manage().Timeouts().ImplicitWait = TimeSpan.FromSeconds(2);
try
{
    driver.FindElement(By.Id("load-details")).Click();
    Assert.That(driver.FindElement(By.Id("details")).Text, Is.EqualTo("Ready"));
}
finally
{
    driver.Manage().Timeouts().ImplicitWait = TimeSpan.Zero;
}
```

The fixture creates `#details` with its final text atomically; this is not a general text-wait strategy.

<a id="t7-2-2"></a>
### Explicit Wait

**Simplest Definition:** An explicit wait polls a stated condition until it succeeds or reaches its bound.

**How to Explain in an Interview:** I wait for the state needed by the next step, such as a visible editor or saved confirmation, rather than only DOM presence. The trade-off is explicit intent versus writing predicates that can still be wrong or side-effecting. I re-locate dynamic elements during polling and ignore only expected transient exceptions. I keep mutations outside the predicate so retries do not duplicate them. A timeout remains a useful failure with context, not an exception to catch and convert into a passing assertion.

**Real-World Analogy or Example:** Poll the approval indicator without resubmitting the application every time.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("save")).Click();
wait.Message = "The fake profile did not reach Saved state.";
wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
```

The predicate reads only; it does not click Save again.

<a id="t7-2-3"></a>
### WebDriverWait

**Simplest Definition:** WebDriverWait is Selenium.Support's explicit wait for conditions evaluated against a driver.

**How to Explain in an Interview:** I give it a useful timeout and a read-only condition that returns true or a meaningful non-null object when satisfied. The trade-off is flexible polling versus understanding that a returned string or element is not automatically checked against the desired business state. Modern .NET examples can use lambdas without an abandoned ExpectedConditions dependency. I preserve timeout evidence and scope expected exception handling. I also remember that one remote poll can itself take time, so the overall deadline is not infinitely precise.

**Real-World Analogy or Example:** A bounded inspection loop checks the actual criterion, not merely that any answer exists.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("show-editor")).Click();
var editor = LabWaits.Ready(wait, By.Id("editor"));
editor.SendKeys("Ready for editing");
Assert.That(driver.FindElement(By.Id("editor")).GetDomProperty("value"),
    Is.EqualTo("Ready for editing"));
```

<a id="t7-2-4"></a>
### Fluent Wait Concepts

**Simplest Definition:** Fluent wait concepts configure timeout, polling interval, and narrowly ignored transient exceptions.

**How to Explain in an Interview:** In C# I use WebDriverWait or DefaultWait rather than copying Java's FluentWait syntax. I tune polling for the environment and make the condition's meaning explicit. The trade-off is responsive checks versus remote-call cost and exception noise. Ignoring every WebDriverException can hide a lost session or a real interaction defect. I restrict ignored failures to states expected while waiting, and I do not increase every timeout just because a flaky test occasionally passes later.

**Real-World Analogy or Example:** Set how often and how long an inspector checks, and which temporary observations are expected.

**Implementation Details:**

```csharp
var observed = new WebDriverWait(driver, TimeSpan.FromSeconds(5))
{
    PollingInterval = TimeSpan.FromMilliseconds(200),
    Message = "Details did not become ready.",
};
observed.IgnoreExceptionTypes(typeof(StaleElementReferenceException));
driver.FindElement(By.Id("load-details")).Click();
observed.Until(d => d.FindElement(By.Id("details")).Text == "Ready");
```

No action is repeated by the polling callback.

<a id="t7-2-5"></a>
### Synchronization

**Simplest Definition:** Synchronization aligns test steps with the application's actual asynchronous state changes.

**How to Explain in an Interview:** Navigation returning does not guarantee that a SPA finished fetching and rendering data. I choose a visible state or supported application signal tied to the requirement. The trade-off is reliable intent versus coupling to implementation-only internals. I avoid sleeps and do not assume framework-specific mechanisms such as Angular zone stability apply to every app. I test one action followed by a bounded observable result and account for rerenders, context changes, and independent backend work.

**Real-World Analogy or Example:** Wait for the completed document, not simply for the office door to open.

**Implementation Details:**

```csharp
LabWaits.Ready(wait, By.Id("save")).Click();
wait.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
Assert.That(driver.FindElement(By.Id("status")).Text, Is.EqualTo("Saved"));
```

For a real persistence claim, add a fresh authorized read or reload behavior defined by that application.

---

<a id="t7-3"></a>
## 7.3 Browser Handling

**Simplest Definition:** Browser handling manages the current window, frame, dialog, cookies, and navigation context.

**How to Explain in an Interview:** Element queries operate in the currently selected browsing context. I store handles, switch explicitly, and restore the intended context before continuing. The trade-off is flexible workflows versus mistakes that look like missing elements because the test is in the wrong tab or frame. Window-handle order is not a stable contract. I keep one owned driver per test and dispose the entire session on failure, rather than leaving popups or authentication state for the next test.

**Real-World Analogy or Example:** The same file number can exist in different rooms, so the inspector must be in the right room.

**Implementation Details:**

```csharp
string original = driver.CurrentWindowHandle;
Assert.That(driver.WindowHandles, Has.Count.EqualTo(1));
Assert.That(original, Is.Not.Empty);
```

The fixture begins with exactly one top-level context.

<a id="t7-3-1"></a>
### Multiple Windows

**Simplest Definition:** Window handling identifies and switches among top-level browser contexts using opaque handles.

**How to Explain in an Interview:** I record existing handles, trigger the new context, wait for the expected addition, and select it by difference rather than list position. The trade-off is explicit control versus browser popup and tab/window presentation behavior. A requested new window may appear as a tab, but the handle remains the automation identity. I close only the owned child and restore the parent when continuing. The test's driver disposal still terminates every remaining owned context if an assertion fails.

**Real-World Analogy or Example:** Identify the newly opened office by its key, not its position in a list.

**Implementation Details:**

```csharp
string original = driver.CurrentWindowHandle;
driver.FindElement(By.Id("open-help")).Click();
wait.Until(d => d.WindowHandles.Count == 2);
string child = driver.WindowHandles.Single(handle => handle != original);
driver.SwitchTo().Window(child);
Assert.That(wait.Until(d => d.FindElement(By.TagName("h1")).Text),
    Is.EqualTo("Help"));
driver.Close();
driver.SwitchTo().Window(original);
Assert.That(driver.FindElement(By.Id("lab-title")).Text, Is.EqualTo("Automation Lab"));
```

<a id="t7-3-2"></a>
### Multiple Tabs

**Simplest Definition:** Tabs are top-level browsing contexts and are controlled through the same handle model as windows.

**How to Explain in an Interview:** I can ask WebDriver to create and switch to a new tab, then navigate and verify it explicitly. The trade-off is convenient context setup versus not proving the application itself opened that tab. If that user behavior is the requirement, I click the application's link and inspect the new handle instead. Tabs in one session can share cookies, so they are not independent test users. A separate identity or isolated parallel test needs a separate browser session.

**Real-World Analogy or Example:** Two desks in one office share some facilities; they are not separate companies.

**Implementation Details:**

```csharp
string original = driver.CurrentWindowHandle;
driver.SwitchTo().NewWindow(WindowType.Tab);
driver.Navigate().GoToUrl(LabWaits.BaseUrl + "/help");
Assert.That(wait.Until(d => d.FindElement(By.TagName("h1")).Text),
    Is.EqualTo("Help"));
driver.Close();
driver.SwitchTo().Window(original);
```

<a id="t7-3-3"></a>
### Alerts

**Simplest Definition:** WebDriver's alert interface handles native JavaScript alert, confirm, and prompt dialogs.

**How to Explain in an Interview:** I distinguish native browser dialogs from HTML modals, which are ordinary DOM elements. I wait for the dialog, verify its text, and accept, dismiss, or enter prompt text as the scenario requires. The trade-off is protocol-level control versus needing correct context and timing. A present alert can block unrelated commands. I ignore only the expected not-yet-present dialog condition while polling and verify the resulting application state after dismissal rather than assuming the dialog action completed the whole workflow.

**Real-World Analogy or Example:** A native confirmation needs a deliberate answer before work can continue.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("confirm")).Click();
IAlert alert = wait.Until(d =>
{
    try { return d.SwitchTo().Alert(); }
    catch (NoAlertPresentException) { return null; }
}) ?? throw new WebDriverTimeoutException("Confirmation did not appear.");
Assert.That(alert.Text, Is.EqualTo("Delete draft?"));
alert.Dismiss();
wait.Until(d => d.FindElement(By.Id("dialog-result")).Text == "Cancelled");
```

<a id="t7-3-4"></a>
### Frames / Iframes

**Simplest Definition:** Frame switching selects the embedded document in which subsequent WebDriver commands operate.

**How to Explain in an Interview:** I locate the intended frame, switch into it, wait for its content, and return to default content in a finally block. The trade-off is real embedded-document control versus context and lifecycle management. Frames can reload and invalidate references, and a selector in the parent does not search every child document. WebDriver frame switching is different from page JavaScript's same-origin access rules, but browser and provider support still require testing. I avoid operating on real payment or identity frames without an approved sandbox.

**Real-World Analogy or Example:** Enter one room to inspect its contents, then return to the main corridor.

**Implementation Details:**

```csharp
driver.SwitchTo().Frame(driver.FindElement(By.Id("help-frame")));
try
{
    Assert.That(wait.Until(d => d.FindElement(By.Id("frame-title")).Text),
        Is.EqualTo("Embedded help"));
}
finally
{
    driver.SwitchTo().DefaultContent();
}
Assert.That(driver.FindElement(By.Id("lab-title")).Text, Is.EqualTo("Automation Lab"));
```

<a id="t7-3-5"></a>
### Cookies

**Simplest Definition:** Cookie APIs inspect or change cookies within the browser's current domain rules.

**How to Explain in an Interview:** I navigate to the correct origin before adding a cookie and use synthetic nonsecret values for a basic example. Authentication cookies need server validation and lifecycle tests, not only a browser-side existence check. The trade-off is useful session setup versus domain, Secure, SameSite, and expiry semantics. Automation access does not imply ordinary page JavaScript can read HttpOnly values. Deleting a cookie may not revoke the server session, so logout tests must verify the authority's behavior separately.

**Real-World Analogy or Example:** A badge stored in a pocket can differ from its current validity at the issuing office.

**Implementation Details:** The root has already navigated to localhost.

```csharp
driver.Manage().Cookies.AddCookie(new Cookie("study-theme", "dark"));
var cookie = driver.Manage().Cookies.GetCookieNamed("study-theme")
    ?? throw new InvalidOperationException("Expected the synthetic theme cookie.");
Assert.That(cookie.Value, Is.EqualTo("dark"));
driver.Manage().Cookies.DeleteCookieNamed("study-theme");
```

Never print a real session cookie in assertion or log output.

<a id="t7-3-6"></a>
### Browser Navigation

**Simplest Definition:** Navigation commands load URLs or move through browser history.

**How to Explain in an Interview:** I verify the resulting route and a meaningful page marker because a successful navigation command does not establish SPA readiness. The trade-off is realistic lifecycle testing versus history and state assumptions. Back and refresh can restore cached or newly loaded content differently, so the app contract matters. I avoid hard-coded production targets and keep one test independent of another's history. Page-load timeouts and explicit application-state waits address different stages of the navigation.

**Real-World Analogy or Example:** Reaching an address and finding the correct office ready are separate checks.

**Implementation Details:**

```csharp
driver.Navigate().GoToUrl(LabWaits.BaseUrl + "/help");
wait.Until(d => d.FindElement(By.TagName("h1")).Text == "Help");
driver.Navigate().Back();
wait.Until(d => d.FindElement(By.Id("lab-title")).Text == "Automation Lab");
Assert.That(new Uri(driver.Url).AbsolutePath, Is.EqualTo("/lab"));
```

---

<a id="t7-4"></a>
## 7.4 Advanced Interactions

**Simplest Definition:** Advanced interactions cover pointer sequences, keyboard combinations, scripts, files, and diagnostic artifacts.

**How to Explain in an Interview:** I prefer the highest-level supported interaction that matches the actual user behavior and verify its observable effect. The trade-off is realistic browser control versus browser-specific and widget-specific support. A JavaScript click or synthetic drag event is not equivalent to a native pointer action. I keep scripts narrow and label diagnostic shortcuts honestly. Screenshots support investigation but are not assertions by themselves, and operating-system dialogs remain outside ordinary WebDriver element interaction.

**Real-World Analogy or Example:** Test the real handle before replacing it with a hidden service switch.

**Implementation Details:** Native select support is separate from custom dropdowns:

```csharp
var countries = new SelectElement(LabWaits.Ready(wait, By.Id("country")));
countries.SelectByValue("IN");
Assert.That(countries.SelectedOption.GetDomAttribute("value"), Is.EqualTo("IN"));
```

<a id="t7-4-1"></a>
### Actions Class

**Simplest Definition:** Actions builds and performs supported composite pointer and keyboard input sequences.

**How to Explain in an Interview:** I use Actions when a basic element method does not express a required sequence such as hover or a held modifier. Building the sequence is not execution; Perform sends it. The trade-off is precise input control versus timing and browser/widget differences. I start from a known focused target and release held keys or buttons. I do not assume Actions automatically waits for a dynamic control, so I locate and synchronize before building the interaction and assert its result afterward.

**Real-World Analogy or Example:** A choreographed sequence needs both a plan and an actual performance.

**Implementation Details:**

```csharp
var email = LabWaits.Ready(wait, By.Id("email"));
new Actions(driver).MoveToElement(email).Click()
    .SendKeys("learner@example.test").Perform();
Assert.That(driver.FindElement(By.Id("email")).GetDomProperty("value"),
    Is.EqualTo("learner@example.test"));
```

<a id="t7-4-2"></a>
### Mouse Hover

**Simplest Definition:** Hover moves the pointer over an element so its hover-dependent behavior can be observed.

**How to Explain in an Interview:** I wait for the menu target, move to it, and then wait for the revealed option. The trade-off is useful desktop interaction coverage versus hover not existing the same way on touch devices. I avoid fixed pauses and do not use JavaScript to display a hidden submenu while claiming the user hover worked. Overlays, animations, and responsive layout can change the target, so failures should be diagnosed rather than hidden by repeated forced actions.

**Real-World Analogy or Example:** Move to the actual menu and verify its options appear.

**Implementation Details:**

```csharp
new Actions(driver).MoveToElement(
    LabWaits.Ready(wait, By.Id("menu"))).Perform();
var settings = LabWaits.Ready(wait, By.Id("settings"));
Assert.That(settings.Displayed, Is.True);
```

Add a click and resulting-page assertion when navigation is the requirement.

<a id="t7-4-3"></a>
### Drag and Drop

**Simplest Definition:** Drag-and-drop testing performs a supported pointer movement and verifies the application's drop result.

**How to Explain in an Interview:** I first identify whether the widget uses pointer events, HTML drag-and-drop data transfer, or a framework-specific mechanism. The trade-off is realistic input versus implementation and browser differences. Actions DragAndDrop is useful for suitable controls but is not a universal solution for every HTML5 widget. I verify the actual moved state rather than only that Perform returned. If a synthetic-event helper is necessary for a focused test, I label its reduced scope rather than calling it native end-to-end coverage.

**Real-World Analogy or Example:** Moving a physical card differs from sending its handler a fabricated drop notification.

**Implementation Details:** The root explicitly declares a pointer-driven fake widget.

```csharp
var source = LabWaits.Ready(wait, By.Id("drag-source"));
var target = LabWaits.Ready(wait, By.Id("drop-target"));
new Actions(driver).DragAndDrop(source, target).Perform();
wait.Until(d => d.FindElement(By.Id("drop-status")).Text == "Dropped");
Assert.That(driver.FindElement(By.Id("drop-status")).Text, Is.EqualTo("Dropped"));
```

<a id="t7-4-4"></a>
### Keyboard Actions

**Simplest Definition:** Keyboard actions send text and modifier-key sequences to the focused browser control.

**How to Explain in an Interview:** I deliberately focus the target and use the correct platform modifier. Control on Windows is not universally Command on macOS. The trade-off is realistic keyboard coverage versus operating-system and application shortcut differences. I release modifiers and verify focus or value after the action. Keyboard accessibility tests also need meaningful navigation and activation assertions, not only typing. I avoid assuming that a sequence sent to the active element necessarily reached the intended input if focus changed during a rerender.

**Real-World Analogy or Example:** A shortcut works only at the intended desk with the correct keyboard convention.

**Implementation Details:** Windows modifier sequence for the stated lab:

```csharp
var name = LabWaits.Ready(wait, By.Id("display-name"));
new Actions(driver).Click(name)
    .KeyDown(Keys.Control).SendKeys("a").KeyUp(Keys.Control)
    .SendKeys("Keyboard Demo").Perform();
Assert.That(driver.FindElement(By.Id("display-name")).GetDomProperty("value"),
    Is.EqualTo("Keyboard Demo"));
```

<a id="t7-4-5"></a>
### JavaScriptExecutor

**Simplest Definition:** IJavaScriptExecutor runs supported JavaScript in the current selected page context.

**How to Explain in an Interview:** I use script execution for focused inspection or an explicitly justified capability that WebDriver does not expose conveniently. The trade-off is flexibility versus bypassing real user behavior and coupling to application internals. A JavaScript click can ignore the overlay that correctly blocked a native click, so it is not my default repair. I pass values as arguments rather than concatenating untrusted script text and verify normal user actions independently. Cross-origin and frame context still matter.

**Real-World Analogy or Example:** A service port helps diagnose a machine but does not prove its public controls work.

**Implementation Details:** Native input action followed by read-only diagnostic script:

```csharp
driver.FindElement(By.Id("email")).SendKeys("learner@example.test");
var script = (IJavaScriptExecutor)driver;
var value = script.ExecuteScript("return arguments[0].value;",
    driver.FindElement(By.Id("email")));
Assert.That(value, Is.EqualTo("learner@example.test"));
```

Do not use script assignment as evidence that typing or validation events worked.

<a id="t7-4-6"></a>
### Screenshots

**Simplest Definition:** Screenshots capture visual evidence of the current browsing state.

**How to Explain in an Interview:** I save screenshots with unique test/run identity and attach them through the chosen test runner. The trade-off is useful failure context versus filesystem access, storage, and sensitive information. A screenshot does not perform an expected-image comparison or prove persistence. I take it at a meaningful state and preserve the original failure if diagnostic capture itself fails. Browser and remote execution support can differ, and a screenshot should complement logs and assertions rather than replace them.

**Real-World Analogy or Example:** A photograph supports the inspection report but is not its pass criterion.

**Implementation Details:** Uses the current Selenium screenshot API, not an obsolete image-format parameter.

```csharp
string path = Path.Combine(TestContext.CurrentContext.WorkDirectory,
    $"study-profile-{Guid.NewGuid():N}.png");
((ITakesScreenshot)driver).GetScreenshot().SaveAsFile(path);
TestContext.AddTestAttachment(path, "Synthetic lab state");
```

No screenshot is produced by these notes. Protect real artifacts and keep output paths run-owned.

<a id="t7-4-7"></a>
### File Upload

**Simplest Definition:** WebDriver uploads through a native file input by supplying an accessible absolute file path.

**How to Explain in an Interview:** I locate the actual file input and send a controlled path instead of automating the operating-system picker. The trade-off is supported browser-level selection versus needing to verify server acceptance and storage separately. Remote sessions require supported file transfer/detection because the browser may run on another machine. I use synthetic files and validate existence before the command. A filename shown on the page proves selection under this fixture, not secure upload validation or authorized retrieval.

**Real-World Analogy or Example:** Put a known document in the input tray before checking whether the archive accepts it.

**Implementation Details:** Assume `Fixtures\study-note.txt` is copied into test output with synthetic contents.

```csharp
string file = Path.GetFullPath(Path.Combine(
    TestContext.CurrentContext.TestDirectory, "Fixtures", "study-note.txt"));
if (!File.Exists(file)) throw new FileNotFoundException("Missing synthetic upload fixture.", file);
driver.FindElement(By.Id("upload")).SendKeys(file);
wait.Until(d => d.FindElement(By.Id("upload-status")).Text == "study-note.txt");
```

For RemoteWebDriver, configure a supported LocalFileDetector and verify the remote provider's upload path.

---

<a id="t7-5"></a>
## 7.5 Handling Dynamic Elements

**Simplest Definition:** Dynamic-element handling queries current identity and state as the application changes its DOM.

**How to Explain in an Interview:** I prefer stable test attributes and scope over generated IDs, index assumptions, and stored element references. A rerender can detach an old node while a visually identical replacement appears. The trade-off is precise synchronization versus accidentally retrying side effects. I re-locate during read-only polling and handle only expected transient exceptions. I also inspect window and frame context before blaming a selector. A missing element can be a real product defect, not always something to solve with a longer timeout.

**Real-World Analogy or Example:** A replaced drawer can carry the same label while the old key reference is no longer valid.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("refresh-row")).Click();
wait.Until(d => d.FindElement(By.Id("live-row"))
    .GetDomAttribute("data-version") == "2");
Assert.That(driver.FindElement(By.Id("live-row")).GetDomAttribute("data-id"),
    Is.EqualTo("row-42"));
```

<a id="t7-5-1"></a>
### Dynamic XPath

**Simplest Definition:** Dynamic XPath uses stable relationships or constrained attribute patterns instead of an unstable full generated path.

**How to Explain in an Interview:** I use XPath when a meaningful relationship cannot be expressed as clearly with a stable attribute or CSS selector. The trade-off is expressive traversal versus brittle layout assumptions and quoting errors. I avoid absolute paths through many div indexes and assert uniqueness. Partial matching can overmatch, so I combine it with stable context. If values come from untrusted input they need proper literal handling; interpolating arbitrary text into an XPath expression is not safe or reliable.

**Real-World Analogy or Example:** Find the reference field by its purpose and stable label, not a temporary shelf number.

**Implementation Details:** Controlled lab prefix and name:

```csharp
var locator = By.XPath("//input[starts-with(@id,'field-') and @name='reference']");
Assert.That(driver.FindElements(locator), Has.Count.EqualTo(1));
LabWaits.Ready(wait, locator).SendKeys("DEMO-42");
Assert.That(driver.FindElement(locator).GetDomProperty("value"),
    Is.EqualTo("DEMO-42"));
```

Prefer a dedicated stable test attribute when the application can expose one.

<a id="t7-5-2"></a>
### Dynamic CSS Selectors

**Simplest Definition:** CSS selectors can combine stable attributes and controlled prefix or suffix matches.

**How to Explain in an Interview:** I use selectors that express semantic identity rather than generated class names or incidental nesting. Prefix matches are useful only when their scope is deliberate and unique. The trade-off is robustness to generated suffixes versus overmatching unrelated controls. I validate any interpolated key or use a proper escaping strategy and assert expected count. For known row identities, a data attribute is usually better than relying on whichever element happens to be first after a sort or rerender.

**Real-World Analogy or Example:** Use the drawer's stable category and label instead of its changing inventory suffix.

**Implementation Details:**

```csharp
var locator = By.CssSelector("input[name='reference'][id^='field-']");
Assert.That(driver.FindElements(locator), Has.Count.EqualTo(1));
LabWaits.Ready(wait, locator).SendKeys("DEMO-42");
Assert.That(driver.FindElement(locator).GetDomProperty("value"),
    Is.EqualTo("DEMO-42"));
```

<a id="t7-5-3"></a>
### Stale Element Exceptions

**Simplest Definition:** A stale-element exception means a stored element reference no longer addresses a valid current node in its context.

**How to Explain in an Interview:** A rerender or navigation can replace a node without changing what the page looks like. I re-locate using stable identity rather than caching elements across that boundary. The trade-off is extra lookup work versus correct current-state observation. I can retry read-only stale conditions within a bounded wait, but I do not blindly repeat a submission because its first side effect may have happened. Catching all WebDriverException values hides unrelated session or interaction failures.

**Real-World Analogy or Example:** The old filing drawer was replaced; its label survives but its old reference does not.

**Implementation Details:** Wait for the old reference to become stale, then inspect the replacement.

```csharp
var oldRow = driver.FindElement(By.Id("live-row"));
driver.FindElement(By.Id("refresh-row")).Click();
wait.Until(_ =>
{
    try { _ = oldRow.TagName; return false; }
    catch (StaleElementReferenceException) { return true; }
});
Assert.That(driver.FindElement(By.Id("live-row")).GetDomAttribute("data-version"),
    Is.EqualTo("2"));
```

Do not reuse `oldRow` after this transition.

<a id="t7-5-4"></a>
### Element Not Found

**Simplest Definition:** A missing-element outcome means the current lookup did not find a matching node in the selected context.

**How to Explain in an Interview:** I check the intended page, frame, window, selector, and asynchronous state. FindElement throws when missing after its configured location wait; FindElements returns an empty collection. The trade-off is choosing an explicit required target versus an optional-presence query. I do not catch every missing element and continue, because that can hide a broken workflow. For an asynchronously created required element I poll a fresh lookup with an explicit timeout and fail with useful context if it never appears.

**Real-World Analogy or Example:** A missing file may mean the wrong room, a wrong label, or a genuinely missing record.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("load-details")).Click();
wait.Message = "Expected details after requesting them.";
var details = LabWaits.Ready(wait, By.Id("details"));
Assert.That(details.Text, Is.EqualTo("Ready"));
```

<a id="t7-5-5"></a>
### Element Not Interactable

**Simplest Definition:** The browser cannot perform the requested interaction on the addressed element in its current state.

**How to Explain in an Interview:** I inspect visibility, native control type, enabled state, overlays, focus, and whether the reference is current. The trade-off is realistic user behavior versus shortcuts that bypass the defect. A hidden input or inactive tab may be the wrong target rather than a slow one. I wait for the required state and operate once. JavaScript click and force-style workarounds are not my default, and displayed plus enabled still cannot guarantee every hit-testing or widget condition.

**Real-World Analogy or Example:** A visible service counter may still be blocked or not ready to accept the form.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("show-editor")).Click();
LabWaits.Ready(wait, By.Id("editor")).SendKeys("Visible input");
Assert.That(driver.FindElement(By.Id("editor")).GetDomProperty("value"),
    Is.EqualTo("Visible input"));
```

<a id="t7-5-6"></a>
### Retry Strategies

**Simplest Definition:** Retry strategies repeat only eligible observations or operations within an explicit safety and timing contract.

**How to Explain in an Interview:** I distinguish polling a read-only condition from repeating a mutation and rerunning a whole test. The trade-off is transient recovery versus duplicate effects and hidden flakiness. I re-locate stale elements during observation and limit ignored exceptions. A click that timed out may already have submitted the order, so I verify the outcome or use the application's idempotency contract before repeating it. Test retries retain diagnostic evidence and do not excuse an unstable selector, race, or broken data isolation.

**Real-World Analogy or Example:** Check for the receipt again before submitting another payment.

**Implementation Details:**

```csharp
driver.FindElement(By.Id("save")).Click();
var completion = new WebDriverWait(driver, TimeSpan.FromSeconds(5));
completion.IgnoreExceptionTypes(typeof(StaleElementReferenceException));
completion.Until(d => d.FindElement(By.Id("status")).Text == "Saved");
Assert.That(driver.FindElement(By.Id("status")).Text, Is.EqualTo("Saved"));
```

Only the observation retries; Save is not inside the predicate.

**References:** [Waiting strategies](https://www.selenium.dev/documentation/webdriver/waits/), [element interactions](https://www.selenium.dev/documentation/webdriver/elements/interactions/), [element information](https://www.selenium.dev/documentation/webdriver/elements/information/), [windows](https://www.selenium.dev/documentation/webdriver/interactions/windows/), [frames](https://www.selenium.dev/documentation/webdriver/interactions/frames/), [Actions API](https://www.selenium.dev/documentation/webdriver/actions_api/), [file upload](https://www.selenium.dev/documentation/webdriver/elements/file_upload/).
