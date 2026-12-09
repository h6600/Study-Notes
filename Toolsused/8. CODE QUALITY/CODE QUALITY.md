Notes are prepared by Harshal Dhake

<pre>
<a href="#code-quality">8. CODE QUALITY</a>
│   ├── <a href="#sonarqube">SonarQube</a>
│   ├── <a href="#sonarcloud">SonarCloud</a>
│   ├── <a href="#sonarlint-sonarqube-for-ide">SonarLint / SonarQube for IDE</a>
│   ├── <a href="#eslint">ESLint</a>
│   ├── <a href="#prettier">Prettier</a>
│   ├── <a href="#editorconfig">EditorConfig</a>
│   ├── <a href="#dotnet-format">dotnet format</a>
│   └── <a href="#roslyn-analyzers">Roslyn Analyzers</a>
│
</pre>

<a id="code-quality"></a>
# 8. CODE QUALITY

**Simplest Definition:** Code-quality tools automate repeatable checks for maintainability, suspicious code, and consistent formatting. They complement tests and review rather than replace them.

**How to Explain in an Interview:** I distinguish formatting, linting, compilation, testing, and broader static analysis because they answer different questions. Formatting makes code consistent, linters and analyzers flag configured patterns, and compilation checks language rules. Centralized analysis adds shared reporting and quality gates across a team. I keep rules in version control and introduce strictness gradually to avoid overwhelming developers with legacy findings. Every tool can miss defects or produce false positives, so I combine automated feedback with review, runtime tests, and explicit security assessment where the application requires it.

**Real-World Analogy or Example:** An invoice change can be neatly formatted and compile successfully while still applying the wrong tax rate.

**Implementation Details:** Prerequisite: an existing .NET solution and installed SDK. A local, non-mutating check:

```powershell
dotnet build .\Shop.sln --no-restore
dotnet format .\Shop.sln --verify-no-changes --no-restore
```

Artifact: build diagnostics and a formatting exit status; `--no-restore` assumes dependencies have already been restored.

| Layer | Example | Does not establish |
|---|---|---|
| Formatting | Prettier, dotnet format | Business correctness |
| Style conventions | EditorConfig | That every editor enforces all rules |
| Language-aware analysis | ESLint, Roslyn | Absence of vulnerabilities |
| Central reporting | SonarQube, SonarCloud | Complete security assurance |

```mermaid
flowchart LR
    Edit[Editor feedback] --> Check[Build and local checks]
    Check --> Test[Behavior tests]
    Test --> Gate[Shared analysis gate]
    Gate --> Review[Human review]
```

<a id="sonarqube"></a>
## SonarQube

**Simplest Definition:** SonarQube centrally analyzes code and presents findings, metrics, and configurable quality gates through a server.

**How to Explain in an Interview:** I use SonarQube to make static-analysis findings visible and enforce an agreed quality policy across a repository. The scanner runs alongside the build and sends analysis to the server, where quality profiles and gates define the team's expectations. Focusing on new code helps prevent new problems without blocking every change on old debt. It can import coverage reports, but neither a green gate nor high coverage proves correctness or security. Server operation, rule tuning, and reviewing false positives are part of the maintenance cost.

**Real-World Analogy or Example:** A pull request adding a duplicate validation routine receives a shared maintainability finding before the duplication spreads.

**Implementation Details:** Offline workflow description only; do not run a scanner or contact a server for these notes. Prerequisites for actual use: an approved existing SonarQube server/project, compatible scanner, .NET build environment, and a least-privilege token injected by CI's secret store.

1. Configure the scanner's project key and server URL in the approved CI job.
2. Begin .NET analysis, build the solution, run tests and produce a supported coverage report, then end analysis.
3. Configure the CI integration to observe the server's quality-gate result; scanner completion alone is not a passing gate.
4. Triage findings, documenting narrowly justified exceptions rather than disabling whole rule categories.

Artifact: the existing project's analysis dashboard and quality-gate result. Never put scanner tokens in committed configuration or command examples.

Example user-authored review record, not scanner configuration or a Sonar API response:

```json
{
  "scope": "new code in the reviewed change",
  "pipelineEvidence": ["build result", "test result", "coverage import result"],
  "serverEvidence": ["analysis completed", "quality gate evaluated"],
  "findingReview": {
    "location": "src/Orders/OrderValidator.cs",
    "action": "Check whether validation duplicates an existing rule",
    "exceptionRequires": "Reviewer rationale and narrow scope"
  }
}
```

<a id="sonarcloud"></a>
## SonarCloud

**Simplest Definition:** SonarCloud is a hosted Sonar analysis service for shared code-quality and security-related findings.

**How to Explain in an Interview:** I describe SonarCloud as the hosted alternative for teams that want centralized Sonar analysis without operating their own analysis server. CI still supplies the build context and runs the appropriate scanner; the service evaluates the uploaded analysis using configured policies. That reduces infrastructure work but introduces an external service dependency and source-analysis data-governance considerations. I confirm organizational approval before connecting repositories or uploading reports. Its findings support review and risk reduction, but a passing gate is not proof that the application is secure or behaviorally correct.

**Real-World Analogy or Example:** A distributed team receives the same analysis findings on an approved repository without maintaining an internal Sonar server.

**Implementation Details:** This is a reference-only GUI/CI procedure; no service access, repository connection, or upload is performed.

1. In an already-approved organization, identify the existing project key, organization identifier, and quality profile.
2. Review which repository content and analysis artifacts the integration will transmit.
3. Configure the existing CI scanner using secret-store credentials, not literal tokens in YAML.
4. Import supported test-coverage output explicitly; do not assume the service runs application tests.
5. Compare the analysis result with the configured quality gate and review any new-code findings.

Artifact: an analysis result and documented gate policy in the existing project. Availability and branding may evolve; these notes make no plan, price, or current-version claims.

Example offline approval checklist saved as a user-authored JSON record; this is not service configuration and initiates no upload:

```json
{
  "integrationApproved": false,
  "reviewBeforeConnection": [
    "Repository and organization ownership",
    "Source-analysis data allowed by organizational policy",
    "CI token supplied by the approved secret store",
    "Coverage report path and supported format",
    "Quality-gate result checked separately from scanner completion"
  ]
}
```

<a id="sonarlint-sonarqube-for-ide"></a>
## SonarLint / SonarQube for IDE

**Simplest Definition:** SonarLint / SonarQube for IDE provides Sonar static-analysis feedback while editing code. Connected configuration can align supported local rules with a shared Sonar project.

**How to Explain in an Interview:** I use IDE analysis to shorten the feedback loop: it is cheaper to discuss a suspicious pattern while editing than after CI finishes. In connected setups, supported rules and settings can align with the server project, but local analysis is not a full replacement for centralized analysis. Available rules depend on the language, IDE, and configuration. I review each finding in context and avoid blind quick fixes. The benefit is early guidance; the tradeoff is editor noise if the team's rules and exclusions are poorly chosen.

**Real-World Analogy or Example:** An editor highlights a potentially null dereference while the developer is still implementing the affected method.

**Implementation Details:** Prerequisite: the extension already installed in a supported IDE. No connected-mode or external request is needed for this exercise.

1. Open a supported source file in the existing project and inspect the extension's local findings panel.
2. Open one finding's explanation and identify the triggering expression.
3. Apply a focused fix only after checking the intended behavior.
4. Rebuild and run the relevant existing tests; verify the finding disappears.
5. If organizational policy permits connected mode elsewhere, use its documented binding workflow rather than assuming all server rules run locally.

Artifact: a reviewed source change and resolved local finding. A quiet IDE is not a security certification or assurance that centralized CI will pass.

Concrete C# cleanup example for a nullable-input finding: preserve the application's chosen empty-code policy while removing an unsafe dereference. The specific diagnostics shown depend on the enabled analyzer rules.

```csharp
public static class ProductCodes
{
    public static string Normalize(string? code)
    {
        return code?.Trim() ?? string.Empty;
    }
}
```

In the existing .NET project, inspect this file's local findings and verify that `null` produces an empty string while `" A1 "` produces `"A1"`. No additional package is needed for this source example.

<a id="eslint"></a>
## ESLint

**Simplest Definition:** ESLint analyzes JavaScript and, with suitable configuration, TypeScript for rule violations. It is primarily a linting tool, not a compiler or formatter replacement.

**How to Explain in an Interview:** I use ESLint to enforce agreed code patterns and catch likely JavaScript mistakes during development and CI. The configuration chooses which files, language options, plugins, and rules apply. Some TypeScript rules require parser support and type information, so I do not assume a JavaScript configuration covers TypeScript. Autofix is helpful for mechanical issues but deserves review because not every finding has a safe fix. I keep formatting with Prettier and type checking with the compiler to avoid duplicated responsibilities and conflicting rules.

**Real-World Analogy or Example:** A forgotten `console.log` or accidentally unused variable can fail linting before it reaches the main branch.

**Implementation Details:** Prerequisite: an existing project with a compatible local ESLint supporting flat configuration. Save `eslint.config.mjs` for JavaScript files:

```javascript
export default [
  {
    files: ["src/**/*.js"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module" },
    rules: {
      "no-unused-vars": "error",
      "no-debugger": "error"
    }
  }
];
```

```powershell
npm exec --no -- eslint .\src --max-warnings 0
```

Artifact: a versioned lint policy and deterministic failure on violations. TypeScript files need the project's compatible TypeScript ESLint integration, not merely a renamed file glob.

<a id="prettier"></a>
## Prettier

**Simplest Definition:** Prettier automatically formats supported source files into a consistent layout. It does not check business logic or replace linting and compilation.

**How to Explain in an Interview:** I use Prettier to remove style arguments about indentation, wrapping, and punctuation from code review. Developers can format on save, while CI checks that committed files already match the agreed output. I pin the formatter through the project's dependencies and lockfile because formatting can change between releases. Prettier does not detect most programming errors, validate types, or prove security. I keep ESLint rules focused on code-quality concerns and avoid conflicting formatting rules so the tools cooperate instead of rewriting one another's output.

**Real-World Analogy or Example:** Prettier is the typesetter for an article: it aligns the presentation but cannot verify that the article's facts are true.

**Implementation Details:** Prerequisite: `prettier` already declared locally. Save `.prettierrc.json`:

```json
{
  "singleQuote": false,
  "semi": true,
  "tabWidth": 2
}
```

Example `.prettierignore`:

```text
dist
coverage
node_modules
```

```powershell
npm exec --no -- prettier . --check
# Intentional developer formatting, followed by diff review:
npm exec --no -- prettier .\src --write
```

Artifact: formatter configuration and a formatting-only diff. Keep generated output excluded to avoid noisy changes.

<a id="editorconfig"></a>
## EditorConfig

**Simplest Definition:** EditorConfig stores basic text conventions such as indentation, encoding, and line endings in a shared configuration file.

**How to Explain in an Interview:** I use EditorConfig to make basic editing conventions portable across IDEs instead of relying on each developer's personal settings. Matching sections apply settings to particular file types, and some ecosystems extend the format with analyzer-specific options. It is configuration rather than a universal enforcement engine: an editor or tool must support the relevant properties. I verify CI enforcement separately when a rule is important. Its lightweight setup reduces whitespace churn, but overlapping formatter and analyzer settings still need a clear source of truth.

**Real-World Analogy or Example:** A team using multiple editors stops changing every line's indentation whenever someone else opens the same file.

**Implementation Details:** No package is required for editors with built-in support; others need an already-installed integration. Save `.editorconfig` at the repository root:

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2

[*.cs]
indent_size = 4

[*.md]
trim_trailing_whitespace = false
```

Open a C# and a JavaScript file and verify their respective indentation settings. Artifact: a shared convention file; preserving Markdown trailing spaces avoids accidentally removing intentional hard line breaks.

<a id="dotnet-format"></a>
## dotnet format

**Simplest Definition:** `dotnet format` applies supported whitespace, style, and analyzer fixes in a .NET project or solution.

**How to Explain in an Interview:** I use dotnet format to apply the repository's supported C# conventions consistently and to detect formatting drift in CI. It reads workspace configuration, including EditorConfig, and can operate on whitespace, style, or supported analyzer diagnostics. The verification option checks without rewriting files, which is appropriate for a pipeline. Not every analyzer diagnostic has a code fix, and a successful run does not replace compilation or tests. I review generated changes, especially when broad formatting would obscure the functional change I am trying to deliver.

**Real-World Analogy or Example:** Before reviewing a payment fix, CI catches indentation drift without rewriting files in the build agent's checkout.

**Implementation Details:** Prerequisites: an installed SDK containing `dotnet format`, an existing `Shop.sln`, and restored dependencies.

```powershell
# Check only; suitable for CI:
dotnet format .\Shop.sln --verify-no-changes --no-restore
# Limit an intentional whitespace fix to one file:
dotnet format whitespace .\Shop.sln --include .\src\Shop\Order.cs --no-restore
```

Example `.editorconfig` rule:

```ini
[*.cs]
csharp_style_var_for_built_in_types = false:suggestion
```

Artifact: a verified formatting result or narrowly scoped source diff. Explicitly select style/analyzer severity options when enforcing those categories; whitespace checks alone do not enforce every analyzer rule.

<a id="roslyn-analyzers"></a>
## Roslyn Analyzers

**Simplest Definition:** Roslyn analyzers inspect C# or Visual Basic syntax and semantic information and report diagnostics during editing or builds.

**How to Explain in an Interview:** I use Roslyn analyzers for language-aware feedback that goes beyond basic compiler errors, such as API misuse or maintainability concerns. SDK-provided .NET analyzers and additional packages can contribute diagnostics, while EditorConfig controls individual severities. Unlike centralized Sonar reporting, these diagnostics can participate directly in the compiler workflow. The capabilities overlap in places, but the tools are not interchangeable. I introduce rules deliberately and keep narrow suppressions justified. Analyzer success is useful evidence, not proof that an application has no bugs or exploitable vulnerabilities.

**Real-World Analogy or Example:** An analyzer warns that a comparison ignores an intended string-comparison policy before the defect becomes inconsistent search behavior.

**Implementation Details:** Prerequisite: an SDK-style .NET project using an SDK with .NET analyzers. Add this property group to its existing `.csproj`:

```xml
<PropertyGroup>
  <EnableNETAnalyzers>true</EnableNETAnalyzers>
  <AnalysisLevel>latest</AnalysisLevel>
</PropertyGroup>
```

Configure selected diagnostics in `.editorconfig`:

```ini
[*.cs]
dotnet_diagnostic.CA1822.severity = warning
```

```powershell
dotnet build .\Shop.sln --no-restore -warnaserror:CA1822
```

Artifact: an explicit analyzer policy and build diagnostic for eligible instance members that could be static. `latest` follows the installed SDK; pin the SDK through the repository's normal policy for stable results.
