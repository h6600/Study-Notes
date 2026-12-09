Notes are prepared by Harshal Dhake

<pre>
<a href="#react-introduction">2. REACT INTRODUCTION</a>
│   │
│   ├── <a href="#fundamentals">2.1 React Fundamentals</a>
│   │   ├── <a href="#what-react">What is React?</a>
│   │   ├── <a href="#why-react">Why Use React?</a>
│   │   ├── <a href="#framework-comparison">React vs Angular vs Vue</a>
│   │   ├── <a href="#spa">SPA (Single Page Application)</a>
│   │   ├── <a href="#component-architecture">Component-Based Architecture</a>
│   │   ├── <a href="#declarative-ui">Declarative UI</a>
│   │   ├── <a href="#virtual-dom">Virtual DOM</a>
│   │   ├── <a href="#reconciliation">Reconciliation</a>
│   │   └── <a href="#rendering">React Rendering Process</a>
│   │
│   ├── <a href="#environment">2.2 Development Environment</a>
│   │   ├── <a href="#node">Node.js</a>
│   │   ├── <a href="#package-managers">npm / pnpm / yarn</a>
│   │   ├── <a href="#vscode">Visual Studio Code</a>
│   │   ├── <a href="#devtools">React Developer Tools</a>
│   │   ├── <a href="#vite">Vite</a>
│   │   ├── <a href="#create-react-application">Create React Application</a>
│   │   ├── <a href="#dev-server">Run Development Server</a>
│   │   └── <a href="#production-build">Production Build</a>
│   │
│   └── <a href="#project-structure">2.3 React Project Structure</a>
│       ├── <a href="#src">src Folder</a>
│       ├── <a href="#public">public Folder</a>
│       ├── <a href="#main-entry">main.jsx / main.tsx</a>
│       ├── <a href="#app-entry">App.jsx / App.tsx</a>
│       ├── <a href="#index-html">index.html</a>
│       ├── <a href="#package-json">package.json</a>
│       ├── <a href="#vite-config">vite.config.ts</a>
│       ├── <a href="#components-folder">Components Folder</a>
│       ├── <a href="#assets-folder">Assets Folder</a>
│       └── <a href="#env-vars">Environment Variables</a>
│
</pre>

Baseline: React 19+, matching React DOM, automatic JSX transform, and modern JavaScript. Vite examples describe a client-rendered project; a React framework may own entry points, routing, server rendering, and builds instead. Commands are illustrative, not executed.

<a id="react-introduction"></a>
# 2. REACT INTRODUCTION

**Simplest Definition:** React is a library for building interfaces from components driven by data.

**How to Explain in an Interview:** React lets me describe an interface as components whose output depends on props, state, and context. It coordinates updates to the rendered interface while I focus on data flow and composition. React itself is not a complete application framework: routing, data loading, and deployment need additional choices or a framework. I select those choices based on the product's rendering and operational requirements. Learning React includes understanding JavaScript, browser semantics, and accessibility rather than treating JSX as the whole subject.

**Real-World Analogy or Example:** A dashboard is assembled from reusable instruments, each receiving current readings instead of manually repainting its own screen.

**Implementation Details:** A complete small component, exported from `src/App.jsx`:

```jsx
import { useState } from "react";
export default function App() {
  const [subscribed, setSubscribed] = useState(false);
  return <main>
    <h1>Course updates</h1>
    <button type="button" aria-pressed={subscribed}
      onClick={() => setSubscribed(value => !value)}>
      {subscribed ? "Subscribed" : "Subscribe"}
    </button>
  </main>;
}
```

This is local UI state, not a persisted subscription or server-side permission.

---

<a id="fundamentals"></a>
## 2.1 React Fundamentals

**Simplest Definition:** React fundamentals are components, data flow, state, and the rendering model that connects them.

**How to Explain in an Interview:** I start with components as functions that receive props and describe UI. Props flow down, state belongs to an owning component, and callbacks communicate user intent back upward. Rendering should be pure because React may run it more than once or discard work before committing. Keys preserve the identity of repeated siblings, and effects synchronize with external systems rather than calculating ordinary display values. These principles explain most beginner bugs more reliably than memorizing isolated lifecycle rules.

**Real-World Analogy or Example:** A control room owns readings, sends them to displays, and receives operator requests through clearly defined controls.

**Implementation Details:** Derive visible content during render:

```jsx
import { useState } from "react";
export function CourseSearch() {
  const [query, setQuery] = useState("");
  const courses = ["React", "TypeScript", "CSS"];
  const visible = courses.filter(title => title.toLowerCase().includes(query.toLowerCase()));
  return <section aria-label="Course search">
    <label>Search <input value={query} onChange={e => setQuery(e.currentTarget.value)} /></label>
    <ul>{visible.map(title => <li key={title}>{title}</li>)}</ul>
  </section>;
}
```

No effect is needed to keep `visible` synchronized with `query`.

<a id="what-react"></a>
### What is React?

**Simplest Definition:** React is a JavaScript library for composing and updating user interfaces.

**How to Explain in an Interview:** React provides a component model and a rendering system rather than a complete set of application decisions. A component receives inputs and returns a description of what should appear. React DOM connects that description to browser elements, while other renderers target other environments. React supports client rendering and, through appropriate server tools or frameworks, server rendering and Server Components. I distinguish the core library from its surrounding ecosystem so that routing, persistence, and security responsibilities are not mistakenly attributed to React itself.

**Real-World Analogy or Example:** React is an interface assembly system, not the entire factory including shipping, accounting, and inventory.

**Implementation Details:** Presentational function component:

```jsx
export function Greeting({ name }) {
  return <p>Welcome, {name}.</p>;
}
export default function App() {
  return <main><h1>Learning portal</h1><Greeting name="Asha" /></main>;
}
```

JSX expressions produce React elements, not immediate DOM mutations. Text interpolation is escaped by React.

<a id="why-react"></a>
### Why Use React?

**Simplest Definition:** React helps teams manage interactive interfaces through reusable components and explicit data flow.

**How to Explain in an Interview:** I choose React when an interface benefits from reusable behavior, many state-driven views, and a broad ecosystem of tools and integration options. Composition lets teams develop and test features behind understandable contracts. The trade-off is architectural choice: React alone does not choose routing, fetching, or state libraries, and unnecessary dependencies can increase complexity. A static content page may need little or no React. I evaluate team experience, accessibility requirements, bundle costs, and rendering needs instead of assuming React is automatically the fastest solution.

**Real-World Analogy or Example:** Reusable booking cards save work across a travel product, while a single printed brochure does not need a booking system.

**Implementation Details:** One component used for different data:

```jsx
function Metric({ label, value }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}
export default function Dashboard() {
  return <main><h1>Service health</h1><dl>
    <Metric label="Open tickets" value={12} />
    <Metric label="Agents online" value={4} />
  </dl></main>;
}
```

Reuse is useful when semantics and behavior genuinely match, not only when markup looks similar.

<a id="framework-comparison"></a>
### React vs Angular vs Vue

**Simplest Definition:** React, Angular, and Vue offer different approaches to building component-based web interfaces.

**How to Explain in an Interview:** React emphasizes JavaScript and JSX composition and leaves many application decisions to libraries or frameworks. Angular supplies a more integrated framework with conventions such as dependency injection and first-party application facilities. Vue combines a component model with templates, reactivity, and a progressively adoptable ecosystem. All can build serious applications, and none is universally faster or more maintainable. I compare team skills, organizational conventions, rendering requirements, and existing investments instead of deciding from syntax preferences or simplistic performance slogans.

**Real-World Analogy or Example:** The choice resembles selecting modular furniture, a coordinated fitted kitchen, or a flexible furnishing system based on the building and team.

**Implementation Details:** Equivalent labeled counters in separate projects with their respective framework packages:

```jsx
// React: Counter.jsx
import { useState } from "react";
export function Counter() {
  const [count, setCount] = useState(0);
  return <button type="button" onClick={() => setCount(value => value + 1)}>
    Count: {count}
  </button>;
}
```

```typescript
// Angular: counter.component.ts, rendered by an Angular application.
import { Component } from "@angular/core";
@Component({
  selector: "app-counter",
  standalone: true,
  template: `<button type="button" (click)="count = count + 1">Count: {{ count }}</button>`
})
export class CounterComponent {
  count = 0;
}
```

```vue
<!-- Vue: Counter.vue, compiled as a Vue single-file component. -->
<script setup>
import { ref } from "vue";
const count = ref(0);
</script>
<template>
  <button type="button" @click="count++">Count: {{ count }}</button>
</template>
```

These are component modules, not complete application bootstraps. Routing and server rendering depend on each selected application stack.

| Choice | Typical emphasis | Decision to examine |
|---|---|---|
| React | JSX and composition | Which framework or supporting libraries? |
| Angular | Integrated application conventions | Does the team benefit from its structure? |
| Vue | Templates and reactive component state | Which application framework and conventions? |

<a id="spa"></a>
### SPA (Single Page Application)

**Simplest Definition:** An SPA updates the current document for navigation instead of requesting a complete new page each time.

**How to Explain in an Interview:** In a typical client-rendered SPA, the browser loads an application shell and JavaScript then changes views as navigation occurs. This can provide fluid interactions, but the application must handle routing, loading states, focus, history, and errors deliberately. Initial JavaScript cost and search visibility depend on the implementation; React does not require an SPA and can also support server-rendered applications. Deep links need server fallback configuration, while API and static asset requests should not accidentally receive the HTML shell.

**Real-World Analogy or Example:** An SPA changes exhibits inside one building rather than asking visitors to leave and enter a different building for every section.

**Implementation Details:** React Router declarative example; assumes a compatible `react-router` package and server fallback:

```jsx
import { BrowserRouter, Link, Routes, Route } from "react-router";
export default function App() {
  return <BrowserRouter>
    <nav aria-label="Primary"><Link to="/">Home</Link> <Link to="/help">Help</Link></nav>
    <main><Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/help" element={<h1>Help</h1>} />
      <Route path="*" element={<h1>Page not found</h1>} />
    </Routes></main>
  </BrowserRouter>;
}
```

This introductory routing example omits route-change focus management and document-title updates; add them for a complete application.

<a id="component-architecture"></a>
### Component-Based Architecture

**Simplest Definition:** Component-based architecture divides an interface into units with explicit inputs and responsibilities.

**How to Explain in an Interview:** I split an interface along meaningful responsibilities rather than creating a component for every HTML tag. A component should have a clear contract, own appropriate state, and compose with others without knowing their internals. Shared behavior can move into hooks, while reusable visual structure can use children or named slots. Excessive abstraction creates indirect code and too many configuration props. I start with understandable feature boundaries, then extract reuse after the common behavior and variations are actually clear.

**Real-World Analogy or Example:** A checkout page combines address entry, order summary, and payment controls, each responsible for its own understandable part of the workflow.

**Implementation Details:** Structure and domain detail composed separately:

```jsx
function Panel({ title, children }) {
  return <section><h2>{title}</h2>{children}</section>;
}
function DeliveryEstimate({ days }) {
  return <p>Estimated delivery: {days} business days.</p>;
}
export default function Checkout() {
  return <main><h1>Checkout</h1>
    <Panel title="Delivery"><DeliveryEstimate days={3} /></Panel>
  </main>;
}
```

Avoid moving all feature decisions into a generic component with dozens of boolean props.

<a id="declarative-ui"></a>
### Declarative UI

**Simplest Definition:** Declarative UI describes what the interface should look like for the current data.

**How to Explain in an Interview:** With declarative UI, I express the relationship between state and output rather than writing a sequence of DOM edits for every event. When data changes, React calls components to compute the next description and commits necessary host updates. This makes states such as loading, empty, and error explicit and easier to reason about. It does not eliminate imperative work: focusing an input or integrating a chart may still need a ref and carefully scoped synchronization with an external system.

**Real-World Analogy or Example:** A departure board displays the current schedule; staff update the schedule data instead of manually rewriting every affected letter.

**Implementation Details:** Explicit empty and populated states:

```jsx
export function Results({ items }) {
  return <section aria-label="Search results">
    {items.length === 0
      ? <p>No courses match your search.</p>
      : <ul>{items.map(item => <li key={item.id}>{item.title}</li>)}</ul>}
  </section>;
}
```

The caller supplies an array of `{ id, title }` records. Do not separately mutate this list with DOM APIs.

<a id="virtual-dom"></a>
### Virtual DOM

**Simplest Definition:** Virtual DOM is an informal name for in-memory UI descriptions used to calculate host interface updates.

**How to Explain in an Interview:** React elements describe the intended UI in memory rather than immediately changing browser nodes. React reconciles successive descriptions and commits the necessary updates to the actual DOM. This abstraction improves programming consistency and enables scheduling, but a Virtual DOM is not inherently faster than direct DOM code. Creating descriptions and comparing work have their own CPU and memory costs. I optimize measured bottlenecks such as excessive rendering, large lists, or expensive calculations rather than assuming this architecture guarantees performance.

**Real-World Analogy or Example:** A store manager compares two display plans before moving shelves; making and comparing plans also costs time.

**Implementation Details:** React element description without JSX:

```javascript
import { createElement } from "react";
const greeting = createElement(
  "p",
  { className: "greeting" },
  "Welcome to the course"
);
export default function App() {
  return createElement("main", null, greeting);
}
```

The element is a description, not a DOM node. Do not modify React element objects.

<a id="reconciliation"></a>
### Reconciliation

**Simplest Definition:** Reconciliation determines how an updated React tree relates to the previously rendered tree.

**How to Explain in an Interview:** React uses element type, position, and keys to associate new descriptions with existing component identities. Matching identities can preserve state; changing a type or key can reset a subtree. Keys identify siblings and should come from stable data, not random values generated during render. They are not passed as ordinary props. I avoid index keys when items can reorder or be inserted because state can follow positions instead of records, producing subtle input and selection bugs.

**Real-World Analogy or Example:** A teacher tracks pupils by stable student IDs, not by their current seat number after the room is rearranged.

**Implementation Details:** Stable identity and intentional reset:

```jsx
import { useState } from "react";
function Draft({ initialText }) {
  const [text, setText] = useState(initialText);
  return <label>Draft <input value={text} onChange={e => setText(e.currentTarget.value)} /></label>;
}
export function Editor({ document }) {
  return <Draft key={document.id} initialText={document.text} />;
}
```

Changing the document ID remounts Draft and resets local text. A text change with the same ID does not reinitialize state.

<a id="rendering"></a>
### React Rendering Process

**Simplest Definition:** React processes an update by rendering descriptions and then committing the chosen result to the host interface.

**How to Explain in an Interview:** An update can be triggered by an initial root render, a state update, a parent render, or a relevant subscription change. During render React calls components to calculate output, and this work must stay pure because it may be restarted or discarded. During commit React applies host changes and updates refs. Effects synchronize after commits, with layout effects having different timing from passive effects. A component rendering does not mean every DOM node changes, and development Strict Mode adds diagnostic re-execution.

**Real-World Analogy or Example:** Rendering drafts a revised seating plan; committing actually moves the chairs, so abandoned drafts must not move anything.

**Implementation Details:** Derivation in render, side effect in an event:

```jsx
import { useState } from "react";
export function Quantity() {
  const [count, setCount] = useState(1);
  const totalCents = count * 500;
  return <section aria-label="Order quantity">
    <button type="button" disabled={count >= 10}
      onClick={() => setCount(value => Math.min(10, value + 1))}>Add item</button>
    <p>{count} items: ${(totalCents / 100).toFixed(2)}</p>
  </section>;
}
```

Never send requests or mutate external state while computing the render output.

---

<a id="environment"></a>
## 2.2 Development Environment

**Simplest Definition:** A development environment combines the runtime, dependency manager, editor, and tools used to build and inspect an application.

**How to Explain in an Interview:** I make the development environment reproducible rather than relying on one developer's machine. That includes a supported Node version, one package manager and lockfile, documented scripts, and consistent type and lint checks. A development server optimizes feedback speed, while a production build optimizes deployable output; they are not interchangeable. I keep secrets outside client bundles and bind local services conservatively. Editor extensions and browser tools help debugging, but the command-line checks should also work in automation.

**Real-World Analogy or Example:** A workshop needs calibrated tools and a shared assembly procedure so another technician can reproduce the same result.

**Implementation Details:** Example `package.json` script fragment for an existing Vite TypeScript project:

```json
{
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "typecheck": "tsc -b",
    "build": "tsc -b && vite build",
    "preview": "vite preview --host 127.0.0.1"
  }
}
```

Assumes Vite and TypeScript already declared in the manifest and a compatible tsconfig. Preview is not a production hosting service.

<a id="node"></a>
### Node.js

**Simplest Definition:** Node.js runs JavaScript outside the browser and powers many frontend development tools.

**How to Explain in an Interview:** In a React project, Node commonly runs package management, the development server, tests, and build tools. A client-rendered React application still executes its interface code in the browser after the build, so production static hosting does not necessarily need Node. A server-rendered framework may require a compatible server runtime. I choose a maintained Node version supported by the actual tooling and keep it consistent across local development and CI. Browser globals such as document are not automatically available in Node.

**Real-World Analogy or Example:** Node is the workshop machinery producing the storefront materials; it need not remain inside a static storefront after delivery.

**Implementation Details:** Node ES module build-output size check, saved as `scripts\check-entry.mjs`:

```javascript
import { stat } from "node:fs/promises";
const entry = new URL("../dist/index.html", import.meta.url);
const information = await stat(entry);
if (information.size === 0) {
  throw new Error("Built HTML entry is empty");
}
console.log(`HTML entry: ${information.size} bytes`);
```

Run only after building an existing Vite app. Missing files intentionally fail; this is not a full deployment health check.

<a id="package-managers"></a>
### npm / pnpm / yarn

**Simplest Definition:** Package managers resolve dependencies, maintain lockfiles, and execute project scripts.

**How to Explain in an Interview:** Npm, pnpm, and Yarn all manage JavaScript packages, but their installation layouts, workspace features, and resolution behavior differ. I use the manager selected by the repository and keep its lockfile committed so automated builds resolve the intended dependency graph. A manifest's version range is not the same as a lockfile's exact resolution. Frozen or clean installs help detect inconsistencies in CI. I avoid mixing managers and review dependency changes because installation can execute package scripts and introduces supply-chain risk.

**Real-World Analogy or Example:** The manifest is a parts request, while the lockfile records the exact suppliers and part versions used in a reproducible assembly.

**Implementation Details:** Choose only the existing repository's manager; illustrative commands:

```powershell
# npm repository with a valid package-lock.json:
npm ci
if ($LASTEXITCODE -eq 0) { npm run build }

# Equivalent frozen-install commands for other repository choices:
# pnpm install --frozen-lockfile
# yarn install --immutable    # Modern Yarn, not Yarn Classic.
```

Do not run all alternatives or regenerate a lockfile just to switch tooling casually.

<a id="vscode"></a>
### Visual Studio Code

**Simplest Definition:** Visual Studio Code is an editor with language services, debugging, and extension support.

**How to Explain in an Interview:** VS Code helps React development through JavaScript and TypeScript navigation, refactoring, diagnostics, and browser debugging. I use the workspace TypeScript version when available so editor errors align with command-line checks. Shared settings should support the repository's existing formatter and lint rules rather than inventing a second style system. Extensions are optional tooling, not project dependencies, and workspace trust matters because tasks and extensions may execute code. A clean editor does not replace a successful type check, test run, or production build.

**Real-World Analogy or Example:** The editor is a technician's instrument panel: helpful readings still need to agree with the actual inspection equipment.

**Implementation Details:** `.vscode\launch.json` for an already running local Vite server:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug local React",
      "type": "msedge",
      "request": "launch",
      "url": "http://127.0.0.1:5173",
      "webRoot": "${workspaceFolder}"
    }
  ]
}
```

Assumes Edge and VS Code's JavaScript debugger; use the actual server port and source-map settings.

<a id="devtools"></a>
### React Developer Tools

**Simplest Definition:** React Developer Tools inspects component trees, props, state, and render performance.

**How to Explain in an Interview:** Browser DOM tools show host elements, while React Developer Tools shows the component relationships that produced them. I inspect props and state to trace ownership problems, then record a focused interaction in the Profiler when investigating rendering cost. A render count alone is not proof of a performance issue, and development Strict Mode can add diagnostic renders. I combine the React view with the browser performance and network panels because expensive layout, requests, and JavaScript outside React can dominate the user experience.

**Real-World Analogy or Example:** DOM tools inspect the finished building; React tools reveal the component assembly plan and which teams changed it.

**Implementation Details:** Optional programmatic profiling in a development entry:

```jsx
import { Profiler } from "react";
function reportRender(id, phase, actualDuration) {
  console.log({ id, phase, actualDuration });
}
export default function App() {
  return <Profiler id="course-list" onRender={reportRender}>
    <ul><li>React fundamentals</li><li>Component composition</li></ul>
  </Profiler>;
}
```

This measures React render work, not total page responsiveness. Profiling adds overhead and needs an appropriate build.

<a id="vite"></a>
### Vite

**Simplest Definition:** Vite provides a development server and production build tooling for frontend projects.

**How to Explain in an Interview:** Vite gives a React project fast development feedback through module-based serving and hot updates, plus a separate optimized production build. It is build tooling, not React itself and not a complete application framework. I use a React plugin for JSX and refresh integration and choose compatible Node and package versions. Vite's fast transformation does not automatically replace TypeScript checking, so that remains a separate build step. Applications needing integrated routing, server rendering, or server data loading may benefit from a React framework instead.

**Real-World Analogy or Example:** Vite is a fast editing and packaging workbench, not the application's routing map or database.

**Implementation Details:** `vite.config.ts` for an existing React project:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  build: { outDir: "dist" }
});
```

Assumes compatible Vite/plugin packages are already declared. Internal build engines vary by Vite release; avoid depending on an outdated implementation detail.

<a id="create-react-application"></a>
### Create React Application

**Simplest Definition:** Creating a React application means selecting a suitable application framework or build setup; Create React App is legacy deprecated tooling.

**How to Explain in an Interview:** I first distinguish the general act of creating a React application from the tool named Create React App. Create React App is deprecated for new applications and should not be the default recommendation. For a new product I evaluate a recommended React framework when routing, rendering, and data requirements call for one. For a learning project or a deliberate client-only setup, Vite is a common option. Existing CRA projects need a planned migration that checks environment variables, assets, tests, and deployment behavior.

**Real-World Analogy or Example:** Choosing a modern workshop does not mean demolishing every product made in an older workshop; migration needs an inventory and tests.

**Implementation Details:** Vite project creation example, for a new empty project only; not executed:

```powershell
# Prerequisites: supported Node release, npm, approved package access.
npm create vite@latest learning-portal -- --template react-ts
if ($LASTEXITCODE -eq 0) {
  Set-Location .\learning-portal
  # Review package.json before installing or running package scripts.
}
```

For framework projects, use that framework's supported scaffolder instead. CRA's `REACT_APP_*` names do not automatically become Vite's `VITE_*` names.

<a id="dev-server"></a>
### Run Development Server

**Simplest Definition:** A development server serves local source modules and provides rapid update feedback.

**How to Explain in an Interview:** I start the development server through the repository's documented script and check the reported URL rather than assuming a port. Hot updates preserve useful editing feedback, but some changes need a reload or restart, especially environment configuration. A development server is not hardened production hosting and should not be exposed publicly by default. I bind to loopback unless remote-device testing is intentional, and I distinguish an application error from a server startup or dependency-resolution failure.

**Real-World Analogy or Example:** A rehearsal stage permits rapid changes and extra diagnostics; it is not the public venue's final operating setup.

**Implementation Details:** Local-only Vite invocation in an already installed project:

```powershell
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
# In a separate terminal, after startup:
# Invoke-WebRequest http://127.0.0.1:5173 -UseBasicParsing |
#   Select-Object -ExpandProperty StatusCode
```

Use the existing script. A successful HTML response does not prove that the browser app hydrated or that backend requests work.

<a id="production-build"></a>
### Production Build

**Simplest Definition:** A production build generates deployable application output with production-oriented transformations and optimization.

**How to Explain in an Interview:** A production build transforms source code and assets into output suitable for the chosen hosting model. In a basic Vite client app, that usually means static files in dist, while a framework may also produce server artifacts. I run type checks and tests independently because bundling success does not prove correctness. I inspect routing fallback, asset base paths, public configuration, cache headers, and source-map policy before deployment. Local preview helps check the artifact but is not a production web server.

**Real-World Analogy or Example:** Building packages the finished product; testing the package and arranging safe distribution are still separate responsibilities.

**Implementation Details:** Existing Vite project workflow; commands are not executed:

```powershell
npm run build
if ($LASTEXITCODE -ne 0) { throw "Production build failed" }
if (-not (Test-Path .\dist\index.html)) { throw "Missing built HTML entry" }
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Keep the preview process local and stop it after testing. Framework builds may not use `dist\index.html`.

---

<a id="project-structure"></a>
## 2.3 React Project Structure

**Simplest Definition:** Project structure organizes application entry points, feature code, shared components, assets, and configuration.

**How to Explain in an Interview:** React does not mandate a folder layout, so I choose a structure that makes ownership and dependencies easy to understand. Small applications can start with a simple src directory; larger applications often group code by feature and keep genuinely shared components separate. Tooling defines entry and output conventions, while frameworks may impose route and server boundaries. I avoid deep barrel exports and circular imports that hide relationships. Folder organization should follow actual responsibilities, not create architectural ceremony before the application needs it.

**Real-World Analogy or Example:** A library groups related books so readers can find a subject without visiting a separate building for every format.

**Implementation Details:** Example Vite TypeScript layout:

```text
learning-portal
├── index.html
├── public
│   └── robots.txt
├── src
│   ├── main.tsx
│   ├── App.tsx
│   ├── components
│   │   └── Button.tsx
│   ├── features
│   │   └── courses
│   │       └── CourseList.tsx
│   └── assets
│       └── logo.svg
├── package.json
└── vite.config.ts
```

Folder names are conventions; imports and build configuration establish actual dependency boundaries.

Import-based feature boundary example, in the layout above:

```tsx
// src/features/courses/CourseList.tsx
export function CourseList() {
  return <ul><li>React fundamentals</li><li>Component composition</li></ul>;
}
// src/App.tsx (separate file)
import { CourseList } from "./features/courses/CourseList";
export default function App() {
  return <main><h1>Courses</h1><CourseList /></main>;
}
```

<a id="src"></a>
### src Folder

**Simplest Definition:** The src folder conventionally contains application source code processed by the build tool.

**How to Explain in an Interview:** Src usually holds components, hooks, application styles, feature logic, and imported assets. Files become part of the client build when they are reachable from its dependency graph; simply placing a file there does not make it private or necessarily include it. I group related behavior so feature changes remain local and extract shared code only when appropriate. Server credentials never belong in client source. Frameworks may use additional server-specific conventions, which must be respected rather than inferred from a folder's friendly name.

**Real-World Analogy or Example:** Src is the workshop's design area: only designs connected to the selected product are packaged, but packaged designs become visible to customers.

**Implementation Details:** Separate domain calculation from its component:

```tsx
// src/features/courses/duration.ts
export function durationLabel(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
// src/features/courses/CourseDuration.tsx (separate file)
import { durationLabel } from "./duration";
export function CourseDuration({ minutes }: { minutes: number }) {
  return <p>Duration: {durationLabel(minutes)}</p>;
}
```

Validate that durations are nonnegative integers at their data boundary.

<a id="public"></a>
### public Folder

**Simplest Definition:** In Vite, public contains files copied to the build output without normal import-based processing.

**How to Explain in an Interview:** I use Vite's public directory for files that need stable names or are not imported from source, such as robots.txt. They are served from the configured public base, not from a URL containing public. Imported source assets are usually preferable when hashing and dependency tracking are useful. Public files are publicly downloadable and are never a place for secrets or private documents. Deployments under a subpath also need care because a root-relative URL may point outside the application's configured base.

**Real-World Analogy or Example:** Public is a leaflet rack accessible to every visitor, not a locked staff filing cabinet.

**Implementation Details:** Link to `public\guide.pdf` while respecting Vite's base URL:

```jsx
export function GuideDownload() {
  const guideUrl = `${import.meta.env.BASE_URL}guide.pdf`;
  return <a href={guideUrl} download>Download the course guide (PDF)</a>;
}
```

Supply the real PDF. Changes to stable-name files may need explicit cache invalidation; imports can provide hashed alternatives.

<a id="main-entry"></a>
### main.jsx / main.tsx

**Simplest Definition:** main is a conventional client entry module that mounts the root React component.

**How to Explain in an Interview:** In a basic Vite client app, the HTML loads main and main creates the React root inside a known DOM element. I keep this file focused on bootstrap concerns such as global styles, root-level providers, and Strict Mode. CreateRoot is for client rendering; existing server-rendered React markup needs hydration instead. Strict Mode helps identify unsafe behavior in development and is not a reason to remove cleanup logic. A framework may own this bootstrap process, so adding a second root entry would be incorrect.

**Real-World Analogy or Example:** Main is the opening procedure that connects the building's controls before the business starts serving visitors.

**Implementation Details:** `src\main.tsx` with explicit root validation:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
const container = document.getElementById("root");
if (!container) throw new Error("Missing #root mount element");
createRoot(container).render(<StrictMode><App /></StrictMode>);
```

Requires a matching `index.html` root and real imported files. Use `hydrateRoot` only with matching server-generated React HTML.

<a id="app-entry"></a>
### App.jsx / App.tsx

**Simplest Definition:** App conventionally defines the application's top-level component composition.

**How to Explain in an Interview:** App often assembles the application shell, top-level navigation, route outlet, and shared providers. It is a convention, not a React requirement, and a framework may instead use layouts or route modules. I avoid turning App into a large file containing every feature's state and event handler. State belongs near the components that need it, while cross-cutting providers should have deliberate scope. Keeping the top-level composition readable helps explain the product structure without requiring knowledge of each feature's implementation.

**Real-World Analogy or Example:** App is the building directory and shared entrance, not the desk where every department performs all its work.

**Implementation Details:** Simple top-level composition:

```jsx
function CourseOverview() {
  return <section><h2>Continue learning</h2><p>Your next topic is props.</p></section>;
}
export default function App() {
  return <>
    <header><p>Learning portal</p></header>
    <main><h1>Dashboard</h1><CourseOverview /></main>
    <footer><a href="/help">Help</a></footer>
  </>;
}
```

Introduce routing when links need client-side route behavior; App's filename does not create routes automatically.

<a id="index-html"></a>
### index.html

**Simplest Definition:** In a Vite client application, index.html is the HTML entry that loads the application module.

**How to Explain in an Interview:** Vite treats index.html as part of the build graph rather than merely copying it unchanged. It contains document metadata, a mount element, and a module script pointing at the source entry. I set language, title, character encoding, and viewport deliberately and ensure the mount ID matches the bootstrap code. This shell is not the same as server-rendered application content. A framework may generate HTML through document or layout conventions, so editing a standalone index.html would not apply to every React stack.

**Real-World Analogy or Example:** Index.html is the venue entrance: it identifies the place and provides the doorway through which the application is loaded.

**Implementation Details:** Vite HTML entry:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Learning portal</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

HTML URL paths intentionally use URL slashes. The build tool rewrites the module reference for production.

<a id="package-json"></a>
### package.json

**Simplest Definition:** package.json declares package metadata, dependency requirements, and project scripts.

**How to Explain in an Interview:** Package.json is the project's JavaScript tooling contract. Runtime dependencies support shipped application behavior, while development dependencies usually support building, checking, and testing. Scripts expose repeatable commands that local development and CI can share. Version ranges describe permitted versions, not the exact resolved graph, which is why the lockfile also matters. I keep React and React DOM compatible, mark private applications private, and review scripts before executing unfamiliar projects because a friendly script name can still run arbitrary code.

**Real-World Analogy or Example:** The manifest is an assembly specification listing required parts and named workshop procedures; the lockfile records the actual resolved parts.

**Implementation Details:** Illustrative manifest excerpt, not a complete dependency manifest:

```json
{
  "name": "learning-portal",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "typecheck": "tsc -b",
    "build": "tsc -b && vite build"
  }
}
```

Existing compatible dependencies and tsconfig are required. JSON does not support comments; dependency versions should follow the repository's tested lockfile.

<a id="vite-config"></a>
### vite.config.ts

**Simplest Definition:** vite.config.ts configures Vite's plugins, server behavior, and build settings.

**How to Explain in an Interview:** The Vite configuration describes build-time and development-server behavior, not a runtime application settings service. I use defineConfig for editor support and add only the plugins and overrides the project needs. A development proxy can simplify local same-origin API calls, but it does not deploy a backend or configure production routing. Configuration code executes in the tooling environment, while values deliberately embedded into the client become public. I keep environment-specific behavior explicit and avoid rewriting defaults without a concrete requirement.

**Real-World Analogy or Example:** Vite configuration is the workshop machine setup; it does not become the store's live customer-service department.

**Implementation Details:** Local backend proxy and subpath deployment:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  base: "/learning/",
  server: {
    host: "127.0.0.1",
    proxy: { "/api": "http://127.0.0.1:3000" }
  }
});
```

The backend must already exist. Production hosting needs its own `/api` routing and matching asset base configuration.

<a id="components-folder"></a>
### Components Folder

**Simplest Definition:** A components folder conventionally groups reusable interface building blocks.

**How to Explain in an Interview:** I put truly shared UI components in a common components directory and keep feature-specific components near their feature. The goal is discoverability and controlled dependencies, not moving every JSX file into one giant folder. Shared components should expose small, meaningful contracts and avoid importing feature-specific state or services. Tests and styles can live alongside them according to team convention. I extract a component when reuse or responsibility becomes clear, because premature generalization often produces complicated configuration APIs that nobody enjoys using.

**Real-World Analogy or Example:** Shared components are standard fittings used by several rooms, while a specialized laboratory instrument belongs with the laboratory.

**Implementation Details:** `src\components\ActionButton.tsx`:

```tsx
import type { ComponentProps } from "react";
type Props = ComponentProps<"button"> & { busy?: boolean };
export function ActionButton({ busy = false, disabled, children, type = "button", ...rest }: Props) {
  return <button {...rest} type={type} disabled={disabled || busy} aria-busy={busy}>
    {busy ? "Working…" : children}
  </button>;
}
```

Use descriptive visible children. Preserve native button attributes instead of replacing its behavior with a div.

<a id="assets-folder"></a>
### Assets Folder

**Simplest Definition:** An assets folder commonly stores images, fonts, and other resources imported by source code.

**How to Explain in an Interview:** Imported assets participate in Vite's module graph, so the build can track references and typically generate cache-friendly output names. This differs from public files, which keep stable paths and bypass normal import processing. I import a URL rather than hardcoding a source-directory path in rendered markup. Asset handling can vary with file type, size, plugins, and deployment base. I also consider dimensions, alternative text, and loading priority because correct bundling does not guarantee a fast or accessible experience.

**Real-World Analogy or Example:** Imported assets are labeled parts tracked in the product's assembly list, rather than loose brochures copied to a public shelf.

**Implementation Details:** Imported image in `src\components\CourseBanner.tsx`:

```tsx
import bannerUrl from "../assets/course-banner.webp";
export function CourseBanner() {
  return <img src={bannerUrl}
    width={960} height={320}
    alt="Course modules progressing from HTML to React"
    loading="lazy" />;
}
```

Supply the asset and Vite client typings. Do not lazy-load an above-the-fold hero when it would delay the primary visual content.

<a id="env-vars"></a>
### Environment Variables

**Simplest Definition:** Environment variables supply configuration; Vite's client-exposed values are public build-time inputs, not secrets.

**How to Explain in an Interview:** In Vite, variables exposed through the VITE prefix can be substituted into client code and inspected by anyone receiving the bundle. They are suitable for public API base URLs or feature labels, never database passwords or private API keys. Most custom values arrive as strings and should be validated or parsed explicitly. Changing the deployment environment after a static build does not automatically rewrite those bundled values. I keep secrets on a trusted server and distinguish build-time substitution from a deliberately designed runtime configuration endpoint.

**Real-World Analogy or Example:** A VITE variable is a notice printed on every distributed brochure; a local env file does not make the printed notice confidential.

**Implementation Details:** Vite public configuration with same-origin URL validation:

```typescript
// .env.production: VITE_API_BASE=/api/
const configured = import.meta.env.VITE_API_BASE ?? "/api/";
const base = new URL(configured, window.location.origin);
if (base.origin !== window.location.origin || !base.pathname.endsWith("/")) {
  throw new Error("API base must be a same-origin URL ending with /");
}
export const coursesUrl = new URL("courses", base).toString();
```

Assumes Vite client types. Keep credentialed requests on approved origins; `.env.local` being ignored by Git does not prevent client exposure.
