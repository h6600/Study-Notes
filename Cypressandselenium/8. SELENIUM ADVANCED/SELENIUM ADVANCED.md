Notes are prepared by Harshal Dhake

```text
8. SELENIUM ADVANCED
│   │
│   ├── 8.1 Test Framework Integration
│   │   ├── NUnit
│   │   ├── xUnit
│   │   ├── MSTest
│   │   ├── Test Fixtures
│   │   ├── Setup / Teardown
│   │   ├── Assertions
│   │   └── Parameterized Tests
│   │
│   ├── 8.2 Page Object Model
│   │   ├── What is POM?
│   │   ├── Page Classes
│   │   ├── Reusable Locators
│   │   ├── Reusable Methods
│   │   ├── Base Page
│   │   ├── Base Test
│   │   └── Page Component Objects
│   │
│   ├── 8.3 Automation Framework Design
│   │   ├── Data-Driven Framework
│   │   ├── Keyword-Driven Framework
│   │   ├── Hybrid Framework
│   │   ├── BDD Framework
│   │   ├── Configuration Management
│   │   ├── Logging
│   │   └── Reporting
│   │
│   ├── 8.4 Selenium Grid
│   │   ├── Selenium Grid Architecture
│   │   ├── RemoteWebDriver
│   │   ├── Parallel Execution
│   │   ├── Cross-Browser Testing
│   │   ├── Docker Selenium Grid
│   │   └── Distributed Test Execution
│   │
│   └── 8.5 Advanced Selenium
│       ├── Shadow DOM
│       ├── WebDriver BiDi
│       ├── Headless Browser Testing
│       ├── Browser Options
│       ├── Test Isolation
│       ├── Flaky Test Handling
│       └── Performance Considerations
│
```

## Advanced Selenium Practices

Organize tests around observable behavior, not implementation details. A Page Object can centralize stable locators and actions, while assertions remain in the test so the expected behavior is clear. Prefer accessible roles or stable test IDs where possible; avoid brittle selectors tied to layout or generated class names.

Use condition-based waits instead of fixed sleeps. Selenium 4's `WebDriverWait` repeatedly checks a condition until it succeeds or times out:

```csharp
var wait = new WebDriverWait(driver, TimeSpan.FromSeconds(10));
var status = wait.Until(d =>
    d.FindElement(By.Id("status")).Text == "Ready");
Assert.That(status, Is.True);
```

Keep test data isolated, make setup and cleanup reliable, and capture screenshots, browser logs, and page state when a test fails. Retries can help identify transient infrastructure issues, but do not hide deterministic product defects.

Selenium Grid runs sessions on remote browser nodes and supports parallel or cross-browser testing. Keep browser and driver versions compatible, allocate enough capacity, and avoid shared mutable test data across workers. Frameworks should separate configuration, page objects, fixtures, and reporting without creating unnecessary layers. In CI, publish results and diagnostics even on failure, protect credentials, and use a small smoke suite before broader regression runs.
