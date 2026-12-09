Notes are prepared by Harshal Dhake

<a id="angular-introduction"></a>
# 2. ANGULAR INTRODUCTION

**Topic tree navigation:** Click any title to jump to its notes.

<pre>
<a href="#angular-introduction">2. ANGULAR INTRODUCTION</a>
│   │
│   ├── <a href="#angular-basics">2.1 Angular Basics</a>
│   │   ├── <a href="#what-is-angular">What is Angular?</a>
│   │   ├── <a href="#angular-vs-angularjs">Angular vs AngularJS</a>
│   │   ├── <a href="#angular-vs-react-vs-vue">Angular vs React vs Vue</a>
│   │   ├── <a href="#spa">Single Page Application (SPA)</a>
│   │   ├── <a href="#angular-architecture">Angular Architecture</a>
│   │   └── <a href="#angular-application-lifecycle">Angular Application Lifecycle</a>
│   │
│   ├── <a href="#development-environment">2.2 Development Environment</a>
│   │   ├── <a href="#nodejs-and-npm">Node.js and npm</a>
│   │   ├── <a href="#angular-cli">Angular CLI</a>
│   │   ├── <a href="#visual-studio-code">Visual Studio Code</a>
│   │   ├── <a href="#install-angular-cli">Install Angular CLI</a>
│   │   ├── <a href="#create-angular-application">Create Angular Application</a>
│   │   ├── <a href="#run-angular-application">Run Angular Application</a>
│   │   └── <a href="#angular-cli-commands">Angular CLI Commands</a>
│   │
│   └── <a href="#angular-project-structure">2.3 Angular Project Structure</a>
│       ├── <a href="#src-folder">src Folder</a>
│       ├── <a href="#main-ts">main.ts</a>
│       ├── <a href="#app-config-ts">app.config.ts</a>
│       ├── <a href="#app-routes-ts">app.routes.ts</a>
│       ├── <a href="#angular-json">angular.json</a>
│       ├── <a href="#package-json">package.json</a>
│       ├── <a href="#tsconfig-json">tsconfig.json</a>
│       ├── <a href="#assets-and-public-files">Assets and Public Files</a>
│       ├── <a href="#environment-configuration">Environment Configuration</a>
│       └── <a href="#standalone-vs-ngmodule">Standalone vs NgModule Architecture</a>
│
</pre>

> Snippets are independent unless explicitly presented as related files.
> TypeScript uses modern standalone Angular; filenames follow the examples and
> may differ from generated CLI naming conventions. CLI commands are examples,
> not commands executed for these notes. Check Node.js/TypeScript compatibility
> for your chosen Angular release rather than assuming any installed version works.

**Simplest Definition:** Angular is a framework for building structured web applications from components and services.

**How to Explain in an Interview:**
> I describe Angular as an integrated application framework rather than only a rendering library. Components own views, dependency injection supplies services, and optional platform packages cover routing, forms, and HTTP. Modern applications can bootstrap a standalone root and use signals for local reactive state. This consistency helps teams maintain large applications, but it introduces conventions and concepts to learn. I choose Angular when that shared structure is valuable, not simply because an application has many screens.

**Real-World Analogy or Example:** A support portal shares authentication and API services while separate route components handle tickets, reports, and account settings.

**Implementation Details:** Related minimal root component and entry point:

```typescript
// app.ts
import { Component, signal } from '@angular/core';
@Component({
  selector: 'app-root', standalone: true,
  template: '<button (click)="tickets.update(increment)">Tickets: {{ tickets() }}</button>'
})
export class App {
  readonly tickets = signal(0);
  readonly increment = (value: number) => value + 1;
}
```

```typescript
// main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
bootstrapApplication(App).catch(console.error);
```

The host document must contain `<app-root></app-root>`. This demonstration counts clicks, not persistent tickets.

```mermaid
flowchart TD
    Entry["main.ts"] --> Bootstrap["bootstrapApplication"]
    Config["app.config.ts: providers"] --> Bootstrap
    Bootstrap --> Root["Root component"]
    Root --> Router["Router outlet"]
    Routes["app.routes.ts"] --> Router
    Router --> Feature["Feature components"]
    Feature --> Services["Injected services"]
    Feature --> State["Signals and templates"]
```

<a id="angular-basics"></a>
## 2.1 Angular Basics

**Simplest Definition:** Angular basics describe how components, templates, dependency injection, and application startup fit together.

**How to Explain in an Interview:**
> I start with a component tree that renders a view and reacts to user actions. Templates bind to component state, services hold reusable behavior, and dependency injection controls how those services are supplied. Routing maps URLs to views when the application needs navigation. These boundaries separate presentation from cross-cutting concerns. I keep simple local state in the owning component and introduce shared services or other state tools only when ownership and coordination actually require them.

**Real-World Analogy or Example:** A ticket counter is local UI state, while a ticket API client is shared behavior used by several screens.

**Implementation Details:** Independent injectable service and component:

```typescript
import { Component, Injectable, inject, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class TicketCounter {
  readonly count = signal(0);
}
@Component({ selector: 'app-count', standalone: true, template: '{{ counter.count() }}' })
export class Count {
  protected readonly counter = inject(TicketCounter);
}
```

A root service is shared in its application injector; that is not persistence across reloads.

<a id="what-is-angular"></a>
### What is Angular?

**Simplest Definition:** Angular is a component-based web framework with compilation, dependency injection, and application tooling.

**How to Explain in an Interview:**
> Angular provides an opinionated way to build and maintain a web application. I write TypeScript classes with templates, and the compiler turns those templates into rendering instructions with type checking. Services separate reusable behavior from the view. Standalone components declare their own template dependencies, which makes the component boundary easier to inspect. The framework offers a lot out of the box, but I still need good state ownership and browser knowledge; choosing Angular does not automatically produce a maintainable architecture.

**Real-World Analogy or Example:** A reusable status badge appears in a dashboard, ticket list, and details page.

**Implementation Details:** Independent standalone component:

```typescript
import { Component, input } from '@angular/core';
@Component({
  selector: 'app-status', standalone: true,
  template: '<span role="status">{{ text() }}</span>'
})
export class Status {
  readonly text = input('Ready');
}
```

An importing parent uses `<app-status text="Saved" />`; do not overuse live regions for static decorative content.

<a id="angular-vs-angularjs"></a>
### Angular vs AngularJS

**Simplest Definition:** AngularJS is the older 1.x framework; Angular is its separately designed, component-oriented successor.

**How to Explain in an Interview:**
> AngularJS and Angular share a history but are not interchangeable versions of the same architecture. AngularJS commonly uses controllers, scope, and digest-based change detection. Angular uses compiled component templates, TypeScript-oriented tooling, dependency injection, and modern reactive APIs. AngularJS support officially ended in January 2022. A migration is therefore usually architectural work, not a package version bump. I map routes, services, and business behavior first, and choose incremental coexistence or replacement based on the application's risk and size.

**Real-World Analogy or Example:** A team replaces an AngularJS ticket page with an Angular route while preserving the backend contract.

**Implementation Details:** Independent modern replacement fragment:

```typescript
import { Component, signal } from '@angular/core';
@Component({
  selector: 'app-ticket', standalone: true,
  template: '<h1>{{ title() }}</h1>'
})
export class Ticket {
  readonly title = signal('Support ticket');
}
```

| Area | AngularJS | Angular |
|---|---|---|
| Typical view owner | Controller and scope | Component class and template |
| Change coordination | Digest/watchers | Angular change detection with reactive APIs |
| Application organization | AngularJS modules | Standalone composition or NgModules |
| Upgrade approach | Not a direct runtime swap | Plan migration and compatibility boundaries |

Do not confuse Angular NgModules with AngularJS modules or ES modules.

<a id="angular-vs-react-vs-vue"></a>
### Angular vs React vs Vue

**Simplest Definition:** Angular, React, and Vue are different approaches to building reactive component-based interfaces.

**How to Explain in an Interview:**
> I compare these tools by team needs rather than claiming one is universally fastest or best. Angular offers integrated conventions for application structure and first-party packages. React focuses on UI composition with a broad ecosystem of surrounding choices. Vue combines a progressive framework approach with templates and its own ecosystem. All can support sophisticated applications and server rendering through appropriate tooling. The meaningful trade-offs include hiring, existing expertise, required integrations, conventions, and the cost of maintaining architectural choices over time.

**Real-World Analogy or Example:** An enterprise team may value Angular's consistency, while an existing React organization may prioritize its established component library.

**Implementation Details:** Angular's independent reactive-state fragment:

```typescript
import { computed, signal } from '@angular/core';
const quantity = signal(2);
const total = computed(() => quantity() * 12);
quantity.update(value => value + 1);
console.log(total()); // 36
```

| Tool | Common UI authoring style | Typical architectural choice |
|---|---|---|
| Angular | TypeScript class and Angular template | Integrated framework packages |
| React | Functions and JSX | Compose ecosystem choices/framework |
| Vue | Single-file components and templates | Incremental adoption or full application |

This is a qualitative comparison, not a performance benchmark.

<a id="spa"></a>
### Single Page Application (SPA)

**Simplest Definition:** An SPA updates views through client-side navigation rather than downloading a new document for every route.

**How to Explain in an Interview:**
> In an SPA, the browser loads an application shell and client-side routing updates the displayed view as the URL changes. That enables persistent UI and smooth interactions, but I must handle initial loading cost, deep-link server configuration, accessibility announcements, and failure states. SPA does not mean only one screen, and it does not rule out server rendering or prerendering. I choose rendering and loading strategies per route rather than assuming every page must be entirely client rendered.

**Real-World Analogy or Example:** Switching between a support inbox and ticket details keeps the sidebar mounted without a full document reload.

**Implementation Details:** Parent component fragment; import `RouterLink` and `RouterOutlet`:

```html
<nav aria-label="Support">
  <a routerLink="/tickets">Tickets</a>
  <a routerLink="/reports">Reports</a>
</nav>
<main><router-outlet /></main>
```

The server must return the appropriate application entry for client routes, without swallowing API or asset 404s.

<a id="angular-architecture"></a>
### Angular Architecture

**Simplest Definition:** Angular architecture combines component trees, providers, routing, and reactive data flow into an application.

**How to Explain in an Interview:**
> I separate view composition from data access and business rules. A route component coordinates a feature, smaller components present data and emit intent, and injected services handle reusable operations. Provider scope determines whether state is application-wide or limited to a subtree. Standalone imports specify template dependencies, not service lifetime. I avoid placing everything in a root service because global mutable state creates hidden coupling. The architecture should make ownership, dependencies, and teardown predictable as the application grows.

**Real-World Analogy or Example:** Each ticket editor gets an isolated draft store while all editors share a stateless API client.

**Implementation Details:** Independent scoped-provider example:

```typescript
import { Component, Injectable, inject, signal } from '@angular/core';
@Injectable()
class DraftStore { readonly text = signal(''); }
@Component({
  selector: 'app-editor', standalone: true, providers: [DraftStore],
  template: '<p>Draft length: {{ draft.text().length }}</p>'
})
export class Editor {
  protected readonly draft = inject(DraftStore);
}
```

Every `Editor` instance provides its own store; descendants resolve that instance unless overridden.

<a id="angular-application-lifecycle"></a>
### Angular Application Lifecycle

**Simplest Definition:** The application lifecycle covers bootstrapping, rendering, updates, navigation, and eventual teardown.

**How to Explain in an Interview:**
> Startup begins at the entry point, where Angular creates the application environment and bootstraps the root component. It then builds the view tree and checks bindings as application state changes. Routing creates and destroys feature views as navigation requires. Component lifecycle hooks describe individual instances, not a single global application sequence. I also distinguish server rendering from browser hydration, where existing HTML is reused. Resource cleanup matters at both component and application boundaries to prevent retained subscriptions or listeners.

**Real-World Analogy or Example:** A route starts a live ticket feed and releases it when the user leaves, while root services remain available.

**Implementation Details:** Independent entry-point fragment with application teardown:

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
async function mount() {
  const application = await bootstrapApplication(App);
  return () => application.destroy();
}
mount().catch(console.error);
```

Ordinary CLI applications normally remain mounted; explicit destruction is useful for embedded hosts and tests.

<a id="development-environment"></a>
## 2.2 Development Environment

**Simplest Definition:** The development environment is the compatible toolchain used to create, edit, build, and test Angular code.

**How to Explain in an Interview:**
> I make the environment reproducible before debugging application code. That means choosing a Node version supported by the Angular release, using the project's package manager and lockfile, and running the local CLI through scripts or npx. Editor extensions improve feedback but are not build requirements. I document required versions and use the same commands in CI. Uncontrolled global upgrades may appear to fix one machine while making the actual dependency mismatch harder to identify.

**Real-World Analogy or Example:** A new developer and the CI agent should resolve the same dependency tree and run the same production build command.

**Implementation Details:** Diagnostic commands, not executed here:

```powershell
node --version
npm --version
npx ng version
npm run
```

Use `npx ng` in an existing workspace with its local dependencies; review installation prompts instead of accepting unexpected packages.

<a id="nodejs-and-npm"></a>
### Node.js and npm

**Simplest Definition:** Node.js runs JavaScript outside the browser; npm manages packages and scripts.

**How to Explain in an Interview:**
> Angular's tooling uses Node to run the CLI, build pipeline, and development server. The browser does not need Node installed to run a client-rendered production application, though a server-rendered deployment may use a Node server. Npm reads package.json and uses the lockfile to resolve dependencies reproducibly. I distinguish dependency installation from application execution and use npm ci in automation with a committed lockfile. Compatibility between Angular, Node, TypeScript, and RxJS must be checked together.

**Real-World Analogy or Example:** CI installs an exact locked dependency tree and builds static browser assets for deployment.

**Implementation Details:** Commands for an existing npm workspace:

```powershell
node --version
npm ci
npm run build
```

`npm ci` requires a matching lockfile and replaces `node_modules`; do not run it casually over another person's active dependency work.

<a id="angular-cli"></a>
### Angular CLI

**Simplest Definition:** Angular CLI is the command-line tool that generates and manages Angular workspaces and development tasks.

**How to Explain in an Interview:**
> The CLI standardizes common operations such as generating components, serving locally, building production bundles, and applying supported update migrations. I treat it as a tool around the framework, not the runtime itself. In a workspace I use the local version so commands match its builders and configuration. Generated code is a starting point, not an architecture decision. I review changes from generators and migrations, especially around public APIs, tests, and build configuration.

**Real-World Analogy or Example:** A team generates a standalone ticket list with consistent metadata rather than copying and renaming an unrelated component.

**Implementation Details:** Independent CLI command examples:

```powershell
npx ng generate component features/tickets/ticket-list --standalone --dry-run
npx ng build --configuration production
npx ng update
```

The slash in the generator's logical artifact name is CLI syntax, not a Windows filesystem command. A dry run previews generated changes.

<a id="visual-studio-code"></a>
### Visual Studio Code

**Simplest Definition:** Visual Studio Code is an editor that can integrate Angular template analysis, TypeScript tooling, and debugging.

**How to Explain in an Interview:**
> I use the Angular Language Service with VS Code so template errors and navigation appear near the code I am editing. TypeScript tooling helps with symbol renames and references, while the integrated terminal runs the same scripts used elsewhere. The editor is not the source of truth for correctness; CI and the compiler still are. I keep shared editor recommendations lightweight and avoid requiring personal extensions or settings that change the project's actual runtime behavior.

**Real-World Analogy or Example:** Renaming a component property should reveal affected template bindings before the developer opens the page.

**Implementation Details:** Optional `.vscode\extensions.json` content:

```json
{
  "recommendations": ["Angular.ng-template"]
}
```

Recommendations do not install dependencies or replace Angular compiler checks; use the workspace's compatible TypeScript tooling.

<a id="install-angular-cli"></a>
### Install Angular CLI

**Simplest Definition:** Installing the CLI makes Angular workspace commands available globally or through a selected package invocation.

**How to Explain in an Interview:**
> I first choose an Angular release and verify its supported Node version. A global CLI is convenient, but a package invocation can avoid depending on whichever global version happens to be installed. Inside an existing project, the local CLI and lockfile should control the toolchain. I do not install latest packages into an established application just to obtain a command. Version changes are deliberate updates that may require migrations, compatibility checks, and review.

**Real-World Analogy or Example:** A developer creates a new application without changing the global CLI used by a different project.

**Implementation Details:** Alternative commands; select one strategy:

```powershell
# Global convenience installation for a new/current toolchain:
npm install --global @angular/cli
ng version
# Alternatively invoke the package without a permanent global CLI:
npm exec --package=@angular/cli -- ng version
```

Pin `@angular/cli@<chosen-version>` when reproducibility matters; the placeholder is not literal executable version text.

<a id="create-angular-application"></a>
### Create Angular Application

**Simplest Definition:** Application creation scaffolds a workspace, dependencies, build configuration, and a bootstrappable root.

**How to Explain in an Interview:**
> I use the CLI to establish a compatible workspace rather than assembling package versions manually. I choose routing when the product has navigable views, select styling deliberately, and make the standalone architecture explicit. Creation is separate from application design: generated folders do not tell me where feature boundaries should be. I review defaults, decide whether server rendering is needed, and keep the lockfile so teammates and CI reproduce the generated dependency graph.

**Real-World Analogy or Example:** A ticket portal starts with standalone components and routing, then adds a feature area for ticket workflows.

**Implementation Details:** New-workspace command example:

```powershell
npm exec --package=@angular/cli -- ng new support-portal --standalone --routing --style=scss --ssr=false --defaults
Set-Location support-portal
npm start
```

This creates files and installs dependencies if actually executed. These notes do not execute it; enable SSR deliberately when required.

<a id="run-angular-application"></a>
### Run Angular Application

**Simplest Definition:** Running locally starts a development server that rebuilds the application as source files change.

**How to Explain in an Interview:**
> For local development I use the project's start script, which normally delegates to ng serve. The server provides fast rebuilds and diagnostics; it is not the production hosting strategy. I check the reported URL and port rather than assuming a browser opened correctly. Backend access may use a development proxy, but production routing and API origins need separate configuration. I avoid exposing the development server publicly because its convenience features are not a hardened production boundary.

**Real-World Analogy or Example:** Two applications on the same laptop use different ports while both access a local backend.

**Implementation Details:** Existing-workspace command:

```powershell
npm start -- --port 4300
```

An npm script must exist and accept forwarded options. A working development server does not prove a production build or deep-link deployment is correct.

<a id="angular-cli-commands"></a>
### Angular CLI Commands

**Simplest Definition:** CLI commands cover workspace generation, local serving, builds, tests, and dependency migrations.

**How to Explain in an Interview:**
> I choose commands by lifecycle stage: generate for code scaffolding, serve for local feedback, build for deployable artifacts, and test for the configured test target. Update is different from a normal package bump because it can apply Angular's migrations. Not every workspace includes lint or end-to-end targets, so I inspect available scripts and builders instead of assuming they exist. In automation I prefer explicit configurations and noninteractive commands with failures treated as real failures.

**Real-World Analogy or Example:** A pull-request pipeline runs the production build and the project's configured test target before merging a route change.

**Implementation Details:** Independent examples, not a mandatory sequence:

```powershell
npx ng generate service features/tickets/ticket-api
npx ng build --configuration production
npx ng test --watch=false
npx ng update @angular/core @angular/cli
```

`ng update` changes dependencies and source; review migration guidance and commit state before executing it.

<a id="angular-project-structure"></a>
## 2.3 Angular Project Structure

**Simplest Definition:** Project structure separates application source, startup, configuration, dependencies, and public resources.

**How to Explain in an Interview:**
> I read a workspace from its entry points and configuration rather than memorizing generated filenames. Main bootstraps the root, application config supplies providers, routes describe navigation, and feature folders contain related components and services. Angular.json describes build targets, while package.json describes package dependencies and scripts. Generated names can vary across CLI releases. I group code by feature once it grows, keeping related tests nearby and avoiding giant global folders organized only by technical file type.

**Real-World Analogy or Example:** Ticket components, routes, and API orchestration live together so a workflow change has a clear home.

**Implementation Details:** Illustrative Windows-oriented source layout:

```text
src\main.ts
src\app\app.ts
src\app\app.config.ts
src\app\app.routes.ts
src\app\features\tickets\ticket-list.ts
public\logo.svg
angular.json
package.json
```

This is an explanatory layout, not a complete required manifest or generated file list.

<a id="src-folder"></a>
### src Folder

**Simplest Definition:** The src folder normally contains application code and entry documents processed by the build.

**How to Explain in an Interview:**
> I treat src as build input rather than a folder copied unchanged to the web server. Components, TypeScript modules, global styles, and entry files are compiled or transformed according to the workspace configuration. Public static resources may live outside src in newer layouts. I organize application code by feature to keep changes cohesive. I also keep secrets out of source intended for the browser because compilation and minification do not make those values confidential.

**Real-World Analogy or Example:** A ticket list imports a formatter from its feature folder, while a shared date utility serves several features.

**Implementation Details:** Related source modules:

```typescript
// src\app\features\tickets\ticket-label.ts
export function ticketLabel(id: number): string { return `T-${id}`; }
// Another module in that feature:
import { ticketLabel } from './ticket-label';
const label = ticketLabel(42);
```

Relative imports are module specifiers, not shell paths; match actual files and project resolution settings.

<a id="main-ts"></a>
### main.ts

**Simplest Definition:** main.ts is the browser entry point that starts the Angular application.

**How to Explain in an Interview:**
> In a standalone application, main calls bootstrapApplication with the root component and application configuration. This creates the application environment and renders into the matching host element. I keep business logic out of this file so startup stays obvious and testable. Bootstrap returns a promise, so I handle failures rather than losing startup errors. Server-rendered projects can have separate server entry files; the browser entry is not the entire rendering story.

**Real-World Analogy or Example:** The support portal creates its root view and registers shared providers before route components are instantiated.

**Implementation Details:** Entry-point fragment using related existing files:

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
bootstrapApplication(App, appConfig).catch(error => console.error('Bootstrap failed', error));
```

The root must be standalone and its selector must exist in the host document.

<a id="app-config-ts"></a>
### app.config.ts

**Simplest Definition:** app.config.ts conventionally exports application-level dependency injection configuration.

**How to Explain in an Interview:**
> I use application configuration to register cross-cutting providers such as routing and HTTP. It is not a bucket for all application state, and it is separate from a standalone component's imports. Providers control dependency resolution and lifetime; imports control template dependencies. Keeping the configuration declarative makes startup easier to audit. I avoid registering a stateful service globally when it should be scoped to a route or component, because an overly broad lifetime can cause data leakage between views.

**Real-World Analogy or Example:** Every screen can inject HttpClient, while each ticket editor still gets an isolated draft store.

**Implementation Details:** Independent configuration fragment; `routes` is exported by the routes file:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), provideHttpClient()]
};
```

Importing `RouterOutlet` in the root remains necessary to render routed content.

<a id="app-routes-ts"></a>
### app.routes.ts

**Simplest Definition:** app.routes.ts conventionally defines URL matching and the components or route trees to load.

**How to Explain in an Interview:**
> Routes translate navigation intent into views. I order specific paths before broad matches, use full matching for an empty-path redirect, and put the wildcard last. Lazy loading can defer feature code until navigation requires it. Route guards improve user experience but cannot replace server authorization. I also plan route parameters, not-found behavior, and deep links as part of the feature contract instead of treating routing as just a menu configuration file.

**Real-World Analogy or Example:** The `/tickets` URL lazy-loads the ticket list, while `/` redirects there and unknown URLs show a not-found page.

**Implementation Details:** Related-route fragment; referenced modules must export the named standalone components:

```typescript
import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tickets' },
  { path: 'tickets', loadComponent: () => import('./ticket-list').then(m => m.TicketList) },
  { path: '**', loadComponent: () => import('./not-found').then(m => m.NotFound) }
];
```

Redirect and lazy-loading behavior still depend on router provider and outlet setup.

<a id="angular-json"></a>
### angular.json

**Simplest Definition:** angular.json configures workspace projects, builder targets, and named build or serve configurations.

**How to Explain in an Interview:**
> Angular.json tells the CLI how to run workspace targets, including their builders and options. I inspect the existing builder before changing configuration because option names vary between build systems and Angular generations. Named configurations can override settings such as optimization, budgets, or file replacements. Package scripts may simply invoke these targets. I avoid copying a complete configuration from an old tutorial because it can silently conflict with the current builder's schema and output layout.

**Real-World Analogy or Example:** A team adds an initial-bundle budget so an unexpectedly large dependency becomes visible during production builds.

**Implementation Details:** JSON fragment inside an existing build target's production configuration:

```json
{
  "budgets": [
    { "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" }
  ]
}
```

This is not a complete angular.json. Budget thresholds should reflect the product's measured performance goals.

<a id="package-json"></a>
### package.json

**Simplest Definition:** package.json declares package metadata, dependency ranges, and named commands.

**How to Explain in an Interview:**
> I read package.json to identify the framework versions, available scripts, and supporting tooling. Dependencies are declared there, but the lockfile records the resolved graph used for repeatable installation. Development dependencies can still affect the shipped bundle through the build, so the category alone does not determine deployment contents. I prefer project scripts as the shared interface for developers and CI, and avoid arbitrary install-time scripts or version changes without reviewing their impact.

**Real-World Analogy or Example:** The team uses npm run build everywhere instead of each developer remembering a different CLI configuration.

**Implementation Details:** Partial package.json script block:

```json
{
  "scripts": {
    "start": "ng serve",
    "build": "ng build --configuration production",
    "test": "ng test"
  }
}
```

Merge into the existing manifest; this fragment omits dependencies and is not a complete Angular package.

<a id="tsconfig-json"></a>
### tsconfig.json

**Simplest Definition:** tsconfig.json controls TypeScript compilation and can include Angular compiler settings.

**How to Explain in an Interview:**
> TypeScript configuration defines how source is checked and emitted, while Angular compiler options add template-related checking. I favor strict TypeScript and strictTemplates because errors caught during development are cheaper than incorrect screens in production. A workspace often extends a base config for applications and tests, so I inspect inheritance before changing a setting. Disabling checks may remove a symptom but usually loses a useful contract; I prefer modeling nullability and boundary validation accurately.

**Real-World Analogy or Example:** A misspelled property in a template should fail compilation rather than render an empty value for customers.

**Implementation Details:** Partial configuration to merge with generated settings:

```json
{
  "compilerOptions": { "strict": true },
  "angularCompilerOptions": { "strictTemplates": true }
}
```

Do not replace CLI-generated module, target, or resolution settings with this minimal fragment.

<a id="assets-and-public-files"></a>
### Assets and Public Files

**Simplest Definition:** Static assets are files such as images and fonts copied or processed for delivery to the browser.

**How to Explain in an Interview:**
> I distinguish imported resources that the bundler processes from public files copied according to asset configuration. Recent CLI layouts commonly use public, while older projects often use src/assets; angular.json is the authority for a particular workspace. A copied public file may not receive a content hash, so caching needs deliberate design. I check base paths for subdirectory deployment and never put credentials in static files because anything served to the browser is public to its users.

**Real-World Analogy or Example:** A support portal serves its logo from the configured public directory and references it from templates.

**Implementation Details:** Related file location and template:

```text
public\logo.svg
```

```html
<img src="logo.svg" alt="Support portal" width="160" height="48">
```

The URL is relative to the document base. Verify asset mapping and deployment prefixes; source filesystem paths are not browser URLs.

<a id="environment-configuration"></a>
### Environment Configuration

**Simplest Definition:** Environment configuration supplies deployment-specific values such as API locations or feature settings.

**How to Explain in an Interview:**
> I separate public configuration from secrets and distinguish build-time choices from runtime choices. Angular file replacements can build different bundles for different environments, while a runtime config endpoint can let one artifact serve several deployments. Neither approach can keep browser-delivered credentials secret. I prefer relative API URLs when an infrastructure proxy can route them consistently. Configuration also needs validation and an explicit failure mode so a missing API origin does not silently send requests to the wrong server.

**Real-World Analogy or Example:** Staging and production use different API hosts, while privileged API keys remain on the backend.

**Implementation Details:** Optional environment scaffolding command and resulting-module example:

```powershell
npx ng generate environments
```

```typescript
// Illustrative environment module, not a secret store:
export const environment = { apiBaseUrl: '/api' } as const;
// Consumer in another module imports environment from the project's actual path.
```

Review generated configuration names and file replacements. The public production flag is not an authorization control.

<a id="standalone-vs-ngmodule"></a>
### Standalone vs NgModule Architecture

**Simplest Definition:** Standalone architecture declares template dependencies on components; NgModules organize declarations and imports through module classes.

**How to Explain in an Interview:**
> For new code I prefer standalone composition because a component's template dependencies are visible in its own imports and startup can use bootstrapApplication. Existing applications may organize declarations through NgModules, and the two approaches can interoperate with documented constraints. NgModule architecture is not AngularJS, nor should it be labeled unavailable merely because standalone is preferred. I migrate incrementally where it improves clarity, separating component dependency changes from provider-scope changes to avoid accidentally changing service lifetime.

**Real-World Analogy or Example:** A standalone feature imports a library NgModule while the team gradually converts older application declarations.

**Implementation Details:** Standalone component using an NgModule-exported forms directive:

```typescript
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-search', standalone: true, imports: [FormsModule],
  template: '<input aria-label="Search" [ngModel]="query()" (ngModelChange)="query.set($event)">'
})
export class Search {
  readonly query = signal('');
}
```

| Concern | Standalone | NgModule-based |
|---|---|---|
| Template dependencies | Component `imports` | NgModule `imports`/`exports` |
| Non-standalone declarations | Not declared by standalone components | Listed in NgModule `declarations` |
| Typical bootstrap | `bootstrapApplication` | Module bootstrap |
| Shared services | Provider scopes still matter | Provider scopes still matter |
