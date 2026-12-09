Notes are prepared by Harshal Dhake

<pre>
<a href="#frontend-development">7. FRONTEND DEVELOPMENT</a>
│   ├── <a href="#node-js">Node.js</a>
│   ├── <a href="#npm">npm</a>
│   ├── <a href="#pnpm">pnpm</a>
│   ├── <a href="#angular-cli">Angular CLI</a>
│   ├── <a href="#vite">Vite</a>
│   ├── <a href="#typescript-compiler">TypeScript Compiler</a>
│   ├── <a href="#chrome-devtools">Chrome DevTools</a>
│   ├── <a href="#react-developer-tools">React Developer Tools</a>
│   └── <a href="#angular-devtools">Angular DevTools</a>
│
</pre>

<a id="frontend-development"></a>
# 7. FRONTEND DEVELOPMENT

**Simplest Definition:** Frontend development builds the browser interface and the tooling that turns source files into usable web assets.

**How to Explain in an Interview:** I separate frontend tools by responsibility: the runtime executes tooling, the package manager restores dependencies, the build system transforms assets, and browser tools explain runtime behavior. That separation helps me diagnose whether a failure comes from installation, compilation, rendering, or network activity. I use repeatable scripts and committed lockfiles so local work and CI follow the same process. Fast development feedback is valuable, but I still validate a production build because development servers can hide deployment and optimization differences.

**Real-World Analogy or Example:** A checkout screen needs a workshop to assemble its JavaScript and a test drive in the browser to discover slow interactions.

**Implementation Details:** Examples are independent and illustrative; commands are not executed by these notes. Use an existing supported Node.js installation and the package manager declared by the project. Run scripts from the directory containing `package.json`.

```powershell
node --version
npm --version
npm run
npm run build
```

Artifact: the project's production output directory, commonly `dist`, plus its committed manifest and lockfile.

| Responsibility | Typical tool | Important boundary |
|---|---|---|
| Execute JavaScript tooling | Node.js | Not the browser DOM |
| Resolve dependencies | npm or pnpm | Pick one project lockfile |
| Build an Angular workspace | Angular CLI | Angular-specific workflow |
| Serve/build web assets | Vite | Not a type checker by itself |
| Diagnose runtime behavior | Browser/framework DevTools | Development behavior can differ |

```mermaid
flowchart LR
    Source[Source and manifest] --> Restore[Locked dependency restore]
    Restore --> Checks[Type checks and tests]
    Checks --> Build[Production build]
    Build --> Browser[Browser inspection]
```

<a id="node-js"></a>
## Node.js

**Simplest Definition:** Node.js runs JavaScript outside the browser. Frontend projects commonly use it to execute development servers, build tools, and scripts.

**How to Explain in an Interview:** I describe Node.js as the execution environment for our frontend toolchain, not as the frontend framework itself. Tools such as Vite and Angular CLI run on Node even though their output runs in a browser. Its event-driven model works well for file and network operations, but CPU-heavy JavaScript can block the main event loop. I check the runtime compatibility declared by the project before troubleshooting dependencies, and I avoid assuming browser globals such as document exist in a Node script.

**Real-World Analogy or Example:** Node is the workshop's engine: it powers the tools that build a storefront, but it is not the storefront customers see.

**Implementation Details:** Prerequisite: Node.js installed. Save the following independent script as `scripts\check-assets.mjs`; it uses a built-in module, so no package is required.

```javascript
import { access } from "node:fs/promises";

try {
  await access(new URL("../dist/index.html", import.meta.url));
  console.log("Built entry page exists.");
} catch {
  console.error("Build first: dist/index.html is missing.");
  process.exitCode = 1;
}
```

```powershell
node .\scripts\check-assets.mjs
```

Artifact: a repeatable build-output check with a failing exit code when the expected file is absent.

<a id="npm"></a>
## npm

**Simplest Definition:** npm manages JavaScript packages and runs project scripts. Its lockfile records the resolved dependency graph.

**How to Explain in an Interview:** I use npm to declare dependencies, run shared scripts, and reproduce installations. The manifest describes acceptable dependency ranges, while package-lock.json captures a specific resolution. In CI I prefer npm ci because it requires a compatible lockfile and replaces the installed dependency tree rather than silently updating the lock. I commit both files when dependency changes are intentional. A lockfile improves repeatability but does not prove packages are trustworthy, and lifecycle scripts still deserve review before installing code from unfamiliar sources.

**Real-World Analogy or Example:** `package.json` is the ingredient specification; `package-lock.json` records the exact ingredient batches used for a particular build.

**Implementation Details:** Prerequisite: an existing npm-managed project with a reviewed `package.json` and `package-lock.json`. These are reference commands, not instructions to install dependencies while reading.

```powershell
# Developer intentionally updates dependencies:
npm install --save-dev typescript
# CI restores the reviewed lockfile without rewriting it:
npm ci
npm run build
```

A project may expose this script fragment in `package.json`:

```json
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "build": "vite build"
  }
}
```

Artifact: reviewed changes to `package.json` and `package-lock.json`; the example scripts assume TypeScript and Vite are already declared.

<a id="pnpm"></a>
## pnpm

**Simplest Definition:** pnpm is a JavaScript package manager that uses a shared content-addressable store and linked project dependencies.

**How to Explain in an Interview:** I choose pnpm when a team benefits from efficient disk use and workspace support, especially across many packages. It still uses package.json, but records resolutions in pnpm-lock.yaml rather than npm's lockfile. Its dependency layout can expose undeclared dependency assumptions that happened to work with flatter installations. I treat that as a reason to fix the declaration, not copy files manually. The tradeoff is that some older tooling needs compatibility adjustments, so I validate the project's scripts and keep the package-manager choice consistent.

**Real-World Analogy or Example:** Several projects borrow identical books from one library store instead of each keeping a separate full copy.

**Implementation Details:** Prerequisites: pnpm already available and an existing pnpm-managed repository. Retain the repository's selected pnpm version and commit `pnpm-lock.yaml`; do not maintain a competing npm lockfile for the same installation.

```powershell
pnpm --version
pnpm install --frozen-lockfile
pnpm run build
# In a workspace, run the named package's tests:
pnpm --filter storefront test
```

Example `pnpm-workspace.yaml` for a workspace that already contains these directories:

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

Artifact: a workspace definition and reproducible locked installation. Frozen installation fails when the manifest and lockfile disagree.

<a id="angular-cli"></a>
## Angular CLI

**Simplest Definition:** Angular CLI is Angular's command-line workflow for creating, building, serving, and maintaining Angular workspaces.

**How to Explain in an Interview:** I use Angular CLI because it understands Angular's workspace structure, compilation, component generation, and build configuration. It is not interchangeable with a generic dev server: the CLI coordinates Angular-specific builders and conventions. Some Angular development workflows use Vite internally, but that does not make an Angular workspace a plain Vite project. The conventions improve consistency and onboarding, while custom build requirements can require deeper configuration. I prefer the workspace's local CLI so generated code and build behavior match its Angular dependencies.

**Real-World Analogy or Example:** It is a factory jig designed for Angular parts, helping different developers create compatible components.

**Implementation Details:** Prerequisite: an existing Angular workspace with local `@angular/cli`, Angular packages, and installed locked dependencies. These commands do not scaffold a new application.

```powershell
# npm exec resolves the existing local CLI; do not approve downloads.
npm exec --no -- ng generate component order-summary
npm exec --no -- ng serve
npm exec --no -- ng build --configuration production
```

Review the generated component files and `angular.json` build configuration. Artifact: the generated order-summary component and the production files under the configured output path, commonly within `dist`; exact subdirectories depend on the workspace builder.

<a id="vite"></a>
## Vite

**Simplest Definition:** Vite provides a development server and a production build workflow for modern web applications.

**How to Explain in an Interview:** I use Vite for fast feedback while editing browser code and for producing deployable production assets. Its development workflow serves transformed modules on demand and supports hot updates, while production builds optimize the application for distribution. Framework plugins adapt it to tools such as React or Vue. Vite does not replace framework architecture, automated tests, or TypeScript type checking. I run those checks explicitly and inspect the production output, because a responsive development server alone does not establish that the deployed application will work.

**Real-World Analogy or Example:** Vite is a quick rehearsal stage during development and a packaging line when the release is built.

**Implementation Details:** Prerequisites: an existing Vite project with `vite` in dev dependencies, a `src\main.js` entry, and the project's chosen package manager. Minimal `index.html`:

```html
<!doctype html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Orders</title></head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

```powershell
npm exec --no -- vite build
npm exec --no -- vite preview
```

Artifact: `dist` containing the built entry page and assets. Preview checks that output locally; it is not a production hosting service.

<a id="typescript-compiler"></a>
## TypeScript Compiler

**Simplest Definition:** The TypeScript compiler checks types and can translate TypeScript into JavaScript. Types do not validate incoming data at runtime.

**How to Explain in an Interview:** I use the compiler to catch incompatible values and unsafe assumptions before running the application. In projects where a bundler emits JavaScript, I run tsc with noEmit as a separate quality gate. Strict settings make contracts clearer, but introducing them into a large existing codebase may require incremental cleanup. TypeScript's annotations disappear from the emitted program, so API responses and user input still need runtime validation. A successful type check reduces certain mistakes without proving the application's business logic or security is correct.

**Real-World Analogy or Example:** A shipping form checks that a parcel has a declared weight field; someone still needs to verify the actual contents.

**Implementation Details:** Prerequisite: local `typescript` package already declared. Save `tsconfig.json` and `src\price.ts`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "strict": true,
    "noEmit": true
  },
  "include": ["src/**/*.ts"]
}
```

```typescript
export function total(price: number, quantity: number): number {
  return price * quantity;
}
const invoiceTotal: number = total(12.5, 2);
console.log(invoiceTotal);
```

```powershell
npm exec --no -- tsc --project tsconfig.json
```

Artifact: an explicit compiler configuration and a CI-friendly pass/fail type-check command.

<a id="chrome-devtools"></a>
## Chrome DevTools

**Simplest Definition:** Chrome DevTools inspects and debugs a page's DOM, JavaScript, network requests, memory, and rendering behavior.

**How to Explain in an Interview:** I start with a reproducible browser interaction, then choose the panel that answers the question. Network explains request timing and payloads, Sources supports breakpoints, Performance connects long tasks to slow interactions, and Memory helps investigate retained objects. For a suspected leak, I compare snapshots after repeating the same action and inspect retaining paths rather than treating one large heap as proof. Profiling adds overhead, and extensions or development builds can distort results, so I confirm findings under controlled conditions close to the user's environment.

**Real-World Analogy or Example:** A search panel becomes slower each time it opens because abandoned event listeners retain detached DOM nodes.

**Implementation Details:** Prerequisite: a locally running page in Chrome; no extra package. GUI workflow:

1. Open DevTools, select **Network**, and reproduce one request; inspect **Timing**, status, and initiator.
2. In **Performance**, record a short slow interaction, stop, and inspect its main-thread tasks and call stacks.
3. In **Memory**, take a heap snapshot, repeat open/close several times, collect garbage when appropriate, and take another.
4. Compare snapshots; inspect detached elements and their retaining paths, then repeat after fixing listener cleanup.
5. Save a performance recording and paired heap snapshots to a protected location; they may contain application data.

Artifact: a bounded performance trace plus before/after heap evidence tied to a specific reproduction, not an unqualified “memory leak” screenshot.

For a local synthetic page, this browser-console example demonstrates explicit listener cleanup. Compare listener retention around `abort()` using the Memory workflow above; console references themselves can affect retention.

```javascript
const resizeController = new AbortController();
window.addEventListener("resize", () => console.count("resize callback"), {
  signal: resizeController.signal
});
// Run when the screen owning this listener closes:
resizeController.abort();
```

<a id="react-developer-tools"></a>
## React Developer Tools

**Simplest Definition:** React Developer Tools inspects a React component tree and profiles component render commits.

**How to Explain in an Interview:** I use React Developer Tools to connect a visible UI problem to the component that owns its props and state. The Profiler helps identify expensive commits and repeated renders during a specific interaction. A render is not automatically a DOM change or a performance bug, so I measure user-visible cost before adding memoization. Development checks can deliberately repeat work, which I distinguish from production behavior. The tradeoff is that inspecting framework state is convenient but does not replace browser network, layout, and JavaScript profiling.

**Real-World Analogy or Example:** Typing into a filter rerenders an entire product grid; profiling shows whether the grid actually dominates the interaction.

**Implementation Details:** Prerequisites: a React application and an already-installed browser extension. For an independent component file, import the hooks explicitly:

```javascript
import { useState } from "react";

export default function ProductFilter() {
  const [query, setQuery] = useState("");
  return (
    <label>
      Filter
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
    </label>
  );
}
```

In **Components**, select `ProductFilter` and observe its state while typing. In **Profiler**, record the interaction, select a commit, and inspect component durations before optimizing.

Artifact: a saved profiler recording associated with the filter reproduction; do not expose sensitive props/state in shared screenshots.

<a id="angular-devtools"></a>
## Angular DevTools

**Simplest Definition:** Angular DevTools inspects Angular component structures and profiles Angular change-detection activity in supported development applications.

**How to Explain in an Interview:** I use Angular DevTools to find the component behind a UI element and inspect the data driving it. Its profiler helps connect a slow interaction to change-detection cycles and costly component work. I first establish a repeatable interaction and then examine the busiest components instead of changing strategies blindly. Development-mode diagnostics are useful, but they are not identical to production timings. I combine the Angular view with browser profiling because network requests, layout, and third-party scripts can be responsible even when Angular itself is behaving normally.

**Real-World Analogy or Example:** An order list recalculates totals during repeated change detection; the profiler identifies which component needs closer investigation.

**Implementation Details:** Prerequisites: an Angular application running a supported development build and the already-installed Angular DevTools extension.

1. Open the application's local page, then the **Angular** panel in browser DevTools.
2. Use **Components** to select the order-list component and inspect its inputs and state.
3. In **Profiler**, record one filter or selection interaction and stop immediately afterward.
4. Inspect the change-detection timeline and component contributions; correlate expensive work with a browser Performance recording.
5. Make one targeted change and repeat the same interaction and data size.

Artifact: paired profiler captures and a reproduction describing the component, action, and data volume. If the panel cannot inspect a production build, use a development build rather than weakening production settings.

Save this user-authored reproduction record alongside the captures; it is not an Angular DevTools configuration or exported schema.

```json
{
  "component": "OrderListComponent",
  "buildMode": "development",
  "syntheticOrderCount": 500,
  "interaction": "Type one character into the order filter",
  "baselineCapture": "order-filter-before",
  "comparisonCapture": "order-filter-after",
  "compare": ["change-detection cycles", "component duration", "browser long tasks"]
}
```
