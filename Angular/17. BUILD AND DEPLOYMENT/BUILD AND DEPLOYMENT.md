Notes are prepared by Harshal Dhake

<a id="17-build-and-deployment"></a>
# 17. BUILD AND DEPLOYMENT

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#17-build-and-deployment">17. BUILD AND DEPLOYMENT</a>
│   │
│   ├── <a href="#171-build-process">17.1 Build Process</a>
│   │   ├── <a href="#17-development">Development Build</a>
│   │   ├── <a href="#17-production">Production Build</a>
│   │   ├── <a href="#17-configuration">Build Configuration</a>
│   │   ├── <a href="#17-environments">Environment-Specific Settings</a>
│   │   ├── <a href="#17-cli">Angular CLI Build</a>
│   │   └── <a href="#17-analysis">Bundle Analysis</a>
│   │
│   ├── <a href="#172-deployment">17.2 Deployment</a>
│   │   ├── <a href="#17-iis">IIS Hosting</a>
│   │   ├── <a href="#17-app-service">Azure App Service</a>
│   │   ├── <a href="#17-static-web-apps">Azure Static Web Apps</a>
│   │   ├── <a href="#17-docker">Docker</a>
│   │   ├── <a href="#17-nginx">Nginx</a>
│   │   └── <a href="#17-cdn">CDN Hosting</a>
│   │
│   └── <a href="#173-cicd">17.3 CI/CD</a>
│       ├── <a href="#17-git">Git and GitHub</a>
│       ├── <a href="#17-devops">Azure DevOps Pipelines</a>
│       ├── <a href="#17-actions">GitHub Actions</a>
│       ├── <a href="#17-automated-tests">Automated Testing</a>
│       ├── <a href="#17-build-pipelines">Build Pipelines</a>
│       └── <a href="#17-release-pipelines">Release Pipelines</a>
│
</pre>

> **Study documentation only:** No deployment, resource creation, installation, or Azure workflow is performed. Commands and pipeline files are examples for an existing application. Standalone Angular is assumed; inspect the installed CLI's builder schema and Node compatibility rather than assuming a newest version. Examples target a **client-rendered static SPA**, not Angular SSR. `dist/study-app/browser` is an illustrative browser output directory: confirm the actual path and project name. Unit-test commands explicitly assume the existing Karma/Jasmine setup described in section 16. Container images, actions, and dependency versions need a team-approved pinned version/digest for real use.

**Simplest Definition:** Building converts Angular source into deployable artifacts; deployment makes the appropriate artifact available in a hosting environment.

**How to Explain in an Interview:**
> I separate producing an artifact from releasing it. The build uses a controlled dependency set, compiles templates, optimizes assets, and runs quality gates. Deployment publishes the verified output with correct routing, caching, HTTPS, and environment configuration. A static Angular SPA needs fallback handling for client routes, but API failures and missing assets should not be disguised as index.html. Browser-delivered settings are public, so credentials belong on a server. I also plan rollback and validate deep links after release, not just the home page.

**Real-World Analogy or Example:** A successful build can still produce a broken release if refreshing `/orders/7` returns a web-server 404.

**Implementation Details:** Independent CLI study sequence for an existing project. Run only with its locked dependencies and compatible Node version; these commands are not executed here.

```shell
npm ci
ng test --watch=false --browsers=ChromeHeadless
ng build study-app --configuration production
```

```mermaid
flowchart LR
    Commit["Reviewed commit + lockfile"] --> Test["Lint / tests / build budgets"]
    Test --> Artifact["Immutable browser artifact"]
    Artifact --> Stage["Staging: routes, API, cache checks"]
    Stage --> Approve["Approval / release policy"]
    Approve --> Host["Static host or web server"]
    Host --> Observe["Smoke tests + monitoring"]
    Observe --> Rollback["Restore previous artifact if needed"]
```

<a id="171-build-process"></a>
## 17.1 Build Process

**Simplest Definition:** The build process compiles Angular and TypeScript, processes styles and assets, and emits files for the intended runtime.

**How to Explain in an Interview:**
> I first identify the application builder and target because output layout and supported options depend on the installed toolchain. Development builds favor iteration and diagnostics, while production builds favor optimized delivery. The build should be reproducible from the commit, lockfile, toolchain, and configuration. It is not a substitute for tests or deployment checks, and compiling browser assets is different from producing an SSR server bundle. I inspect the actual emitted files before deciding what a static host should receive.

**Real-World Analogy or Example:** A build can contain both browser and server output; copying the entire directory to a static website is not a valid SSR deployment.

**Implementation Details:** Independent `angular.json` fragment under an existing application's `architect.build`. Options shown fit the application builder; older builders may use `main` instead of `browser`.

```json
{
  "builder": "@angular-devkit/build-angular:application",
  "options": {
    "browser": "src/main.ts",
    "index": "src/index.html",
    "tsConfig": "tsconfig.app.json",
    "outputPath": "dist/study-app"
  }
}
```

Retain the application's existing styles, assets, polyfills, and other required options rather than replacing its full configuration with this partial sketch.

<a id="17-development"></a>
### Development Build

**Simplest Definition:** A development build prioritizes fast rebuilds and readable diagnostics for local work.

**How to Explain in an Interview:**
> I use development configuration for iteration because source maps and less aggressive optimization make debugging easier. The development server also provides conveniences such as reload behavior, but it is not the production hosting strategy. Development timings include framework checks and tooling overhead, so I do not use them as final performance evidence. I keep API proxy rules local and explicit, and I avoid relying on a development proxy to solve production CORS or reverse-proxy requirements.

**Real-World Analogy or Example:** A local `/api` proxy can simplify development, but the deployed SPA still needs a real API URL or server-side proxy.

**Implementation Details:** Independent development configuration fragment and CLI examples; merge under existing build configurations. Never expose a development server publicly as the release host.

```json
{
  "development": {
    "optimization": false,
    "sourceMap": true,
    "extractLicenses": false
  }
}
```

```shell
ng serve study-app --configuration development
ng build study-app --configuration development
```

`serve` runs the configured dev-server target; `build` only emits files.

<a id="17-production"></a>
### Production Build

**Simplest Definition:** A production build emits optimized assets intended for release under the project's production configuration.

**How to Explain in an Interview:**
> I explicitly select the production configuration in automation so the release does not depend on an implicit default. Optimization and output hashing help delivery, while budgets catch size regressions. I still need to verify routing, caching, and environment values after publishing because a build cannot inspect the real web server. Production mode also does not encrypt frontend configuration or make client-side guards secure. I treat the output as a public artifact and deploy only the files required for its chosen rendering model.

**Real-World Analogy or Example:** Hashed JavaScript can be cached for a long time, while index.html should revalidate so users discover new hashes.

**Implementation Details:** Independent production configuration fragment, under existing build `configurations`.

```json
{
  "production": {
    "optimization": true,
    "outputHashing": "all",
    "sourceMap": false,
    "budgets": [
      { "type": "initial", "maximumWarning": "500kB", "maximumError": "700kB" }
    ]
  }
}
```

Thresholds are examples. Disabling maps limits source-map publication, not access to compiled code or embedded settings.

<a id="17-configuration"></a>
### Build Configuration

**Simplest Definition:** A named build configuration applies environment- or purpose-specific option overrides to a build target.

**How to Explain in an Interview:**
> I use named configurations to keep intentional differences visible, such as optimization, budgets, and public endpoint selection. The base target holds shared settings and each configuration supplies only its overrides. I avoid copying an entire target for every environment because those copies drift. Configuration names are conventions, not special security modes; calling one production does not itself enforce every desired option. I review the resolved builder schema and the actual artifact, especially when combining configurations where later settings can override earlier ones.

**Real-World Analogy or Example:** A staging build can retain production optimization while selecting a staging API endpoint for validation.

**Implementation Details:** Independent `configurations` fragment. The existing base target supplies browser entry, assets, styles, and other common settings.

```json
{
  "production": { "optimization": true, "outputHashing": "all" },
  "staging": {
    "fileReplacements": [
      {
        "replace": "src/environments/environment.ts",
        "with": "src/environments/environment.staging.ts"
      }
    ]
  }
}
```

```shell
ng build study-app --configuration production,staging
```

Order matters for overlapping options. Use environment replacement only for public build-time values, not secrets.

<a id="17-environments"></a>
### Environment-Specific Settings

**Simplest Definition:** Environment settings select public behavior such as API locations; private credentials must remain outside browser code.

**How to Explain in an Interview:**
> I distinguish build-time replacement from runtime configuration. File replacement produces a different artifact for each environment, while a public runtime JSON file can let the same browser build move through environments. Neither is secret storage because users can inspect downloaded files and requests. Server environment variables do not automatically become available to an already-built static SPA. If an API needs a private key, the browser calls an authenticated backend that owns it. Runtime configuration also needs validation and a clear failure mode before application startup.

**Real-World Analogy or Example:** `/api` is a safe public base path; a payment provider's private signing key must stay in the backend.

**Implementation Details:** Independent standalone bootstrap sketch. `AppComponent` and `appConfig` are existing application exports; provide `API_BASE` to services that inject it. Serve `/app-config.json` with revalidation.

```typescript
import { InjectionToken } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

export const API_BASE = new InjectionToken<string>('API_BASE');
async function start() {
  const response = await fetch('/app-config.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Public configuration unavailable');
  const config: unknown = await response.json();
  if (typeof config !== 'object' || config === null ||
      !('apiBase' in config) || config.apiBase !== '/api') {
    throw new Error('Invalid public configuration');
  }
  await bootstrapApplication(AppComponent, {
    ...appConfig,
    providers: [...appConfig.providers, { provide: API_BASE, useValue: config.apiBase }]
  });
}
void start().catch(() => {
  document.body.textContent = 'Application could not start. Please retry.';
});
```

The strict `/api` check is intentional for a same-origin application; validate an explicit allowed origin list if cross-origin APIs are required.

<a id="17-cli"></a>
### Angular CLI Build

**Simplest Definition:** The Angular CLI build command runs a named workspace project's build target with selected options.

**How to Explain in an Interview:**
> I use the workspace-local CLI so the command matches the project's installed Angular tooling rather than a random global version. In a workspace with several projects, I name the project and configuration explicitly. The command delegates to the configured builder, so output paths and analysis options must be checked against that builder. I treat a nonzero exit status as a failed pipeline step and publish only a completed build. A successful command means compilation passed, not that tests, API connectivity, or hosting rules have been validated.

**Real-World Analogy or Example:** Building a shared library successfully does not mean the storefront application was built or that its browser files are ready.

**Implementation Details:** Independent `package.json` scripts fragment for an existing project and lockfile. `npm run` resolves the local CLI from dependencies.

```json
{
  "scripts": {
    "build": "ng build study-app",
    "build:release": "ng build study-app --configuration production",
    "build:stats": "ng build study-app --configuration production --stats-json"
  }
}
```

```shell
npm run build:release
```

Do not invoke a package-download fallback in restricted CI when local tools are missing; fix the declared toolchain and restore step instead.

<a id="17-analysis"></a>
### Bundle Analysis

**Simplest Definition:** Bundle analysis identifies which modules and dependencies contribute to emitted JavaScript and initial loading cost.

**How to Explain in an Interview:**
> I analyze an optimized build because development output can give a misleading picture. I distinguish initial chunks from lazy chunks and transferred compressed size from the amount of JavaScript that must be parsed. The analysis format depends on the builder; a webpack-specific analyzer is not automatically suitable for an application builder using another bundler. I compare reports across a change and confirm the network result. I also keep source and statistics files internal when they reveal repository structure or proprietary module names.

**Real-World Analogy or Example:** A chart library intended for one lazy report appears in the initial graph because the home page imports a shared barrel that eagerly references it.

**Implementation Details:** Independent build-study command; inspect the generated stats path in CLI output.

```shell
ng build study-app --configuration production --stats-json
```

Use an **already-approved local analyzer compatible with the emitted format**. Do not upload workspace statistics or source maps to a public analyzer. Inspect duplicate dependencies, eager imports across lazy boundaries, and unnecessary locale/data payloads; do not assume every warning justifies a package replacement.

<a id="172-deployment"></a>
## 17.2 Deployment

**Simplest Definition:** Deployment publishes a verified artifact with the server, routing, security, and cache behavior needed by its users.

**How to Explain in an Interview:**
> For a static SPA, I publish the browser output and configure navigation fallback for client routes. I keep APIs and missing assets outside that fallback so failures remain visible. I use HTTPS, appropriate content types, deliberate cache headers, and a base href that matches the hosting path. I test a direct deep link and refresh, not only clicks from the root. SSR requires a server runtime instead of this static recipe. Rollback must preserve asset compatibility for users who already loaded an older index page.

**Real-World Analogy or Example:** A deployment is incomplete if the landing page works but `/customers/42` fails when bookmarked.

**Implementation Details:** Independent manual acceptance checklist expressed as HTTP requests; replace the example origin in a real test environment. These are inspection commands, not deployment commands.

```shell
curl -I https://example.test/
curl -I https://example.test/customers/42
curl -I https://example.test/api/does-not-exist
curl -I https://example.test/missing.js
```

Expect HTML for valid SPA navigation, a real API response/404 for `/api`, and 404 for missing scripts. Check MIME types, cache headers, and response bodies as well as status.

<a id="17-iis"></a>
### IIS Hosting

**Simplest Definition:** IIS can serve Angular's browser files as static content with rewrite rules for SPA navigation.

**How to Explain in an Interview:**
> On IIS I deploy the browser artifact to a site with static content support and configure the separately installed URL Rewrite module when using rewrite-based fallback. Existing files should be served directly, while valid client routes reach index.html. API paths and missing asset requests must not fall through to the SPA. I verify HTTPS bindings, MIME types, permissions, and any subdirectory base href. IIS serving a static frontend does not execute Angular routing on the server or provide backend authorization by itself.

**Real-World Analogy or Example:** `/orders/7` loads the SPA, while `/api/orders/7` is handled by the backend or returns a real 404.

**Implementation Details:** Independent `web.config` sketch in the browser artifact; requires IIS URL Rewrite. Assumes root hosting and an application whose client routes do not contain file extensions.

```xml
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="SPA navigation" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_METHOD}" pattern="^GET$" />
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
            <add input="{URL}" pattern="^/api(/|$)" negate="true" />
            <add input="{URL}" pattern="\.[^/]+$" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

This is not a reverse-proxy rule. Configure backend ownership and cache headers separately; adapt paths and rewrite scope for virtual directories.

<a id="17-app-service"></a>
### Azure App Service

**Simplest Definition:** Azure App Service hosts web applications or containers; a static Angular SPA still needs a configured server to serve its files.

**How to Explain in an Interview:**
> I choose a supported hosting runtime or container and publish the correct browser artifact rather than assuming App Service understands Angular client routes automatically. The serving layer must handle SPA fallback, cache headers, and API routing just as it would on another provider. Application settings are available to the server process, not magically injected into prebuilt browser JavaScript. I keep secrets server-side and use staging and health checks where the selected service configuration supports them. An SSR build requires its server entry point and runtime, not static-only hosting.

**Real-World Analogy or Example:** The same static artifact can run behind an Nginx container on a managed app platform without embedding a database connection string.

**Implementation Details:** Independent Node static-server sketch for a Node-hosted deployment with **Express already declared as a production dependency** and ESM enabled. Place browser output in `public` beside the server's working directory; configure the existing host to start `node server.mjs`. No resource or startup setting is changed here.

```javascript
// server.mjs
import express from 'express';
import path from 'node:path';

const app = express();
const root = path.resolve('public');
app.disable('x-powered-by');
app.use('/api', (_request, response) => response.sendStatus(404));
app.use(express.static(root, { index: false, maxAge: 0 }));
app.use((request, response) => {
  if (request.method !== 'GET' || path.extname(request.path)) {
    response.sendStatus(404);
    return;
  }
  response.setHeader('Cache-Control', 'no-cache');
  response.sendFile(path.join(root, 'index.html'));
});
app.listen(process.env.PORT || 8080);
```

This root-hosted, extensionless-route example deliberately reserves `/api`; add a real backend/proxy separately. Use the platform-provided port for Node hosting; container hosting instead requires its configured port to match the image. Verify health probes and HTTPS ingress. Do not run `ng serve` as the production process.

<a id="17-static-web-apps"></a>
### Azure Static Web Apps

**Simplest Definition:** Azure Static Web Apps serves static frontend assets and supports platform routing configuration and optional integrated backend capabilities.

**How to Explain in an Interview:**
> I treat Static Web Apps as a static hosting option and give it the browser output, not TypeScript source or an SSR server bundle. I configure navigation fallback so direct client routes work and exclude API and asset requests from that fallback. Platform identity integration can help with access flow, but the API must still enforce authorization. Configuration delivered to the browser remains public. I verify the configuration file is actually in the published output, because a correct file left only in the source tree has no effect.

**Real-World Analogy or Example:** A documentation portal supports refreshing `/guides/install` without turning a missing `/api/profile` response into an HTML page.

**Implementation Details:** Independent `staticwebapp.config.json` to be copied into the browser output by the existing build's asset rules. Extensionless client-route assumption applies.

```json
{
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api", "/api/*", "/assets/*", "/images/*", "/*.*"]
  },
  "routes": [
    {
      "route": "/index.html",
      "headers": { "Cache-Control": "no-cache" }
    }
  ]
}
```

Verify effective headers for fallback responses as well as direct index requests; platform route/fallback processing may differ. Official schema reference: [Static Web Apps configuration](https://learn.microsoft.com/azure/static-web-apps/configuration). No deployment workflow is invoked here.

<a id="17-docker"></a>
### Docker

**Simplest Definition:** Docker packages an application's runtime and files into a repeatable container image.

**How to Explain in an Interview:**
> For a static Angular application, I can build in one stage and copy only browser files into a small web-server stage, or package an already-tested artifact. The final image does not need the Angular CLI or development dependencies. I configure the server explicitly for SPA routing and caching, and I do not put secrets in build arguments that end up in the bundle or image history. Containers improve packaging consistency, but they still need patching, health checks, resource limits, and a suitable production host.

**Real-World Analogy or Example:** CI builds the SPA once; a packaging stage wraps that exact output with Nginx for several compatible hosting platforms.

**Implementation Details:** Independent artifact-packaging Dockerfile; depends on an already-built `dist/study-app/browser` directory and the `nginx.conf` in the next topic. Supply an approved pinned Nginx image via `STATIC_SERVER_IMAGE`.

```dockerfile
ARG STATIC_SERVER_IMAGE
FROM ${STATIC_SERVER_IMAGE}
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/study-app/browser/ /usr/share/nginx/html/
EXPOSE 80
```

Use an official Nginx-compatible image with its default foreground command; a hardened nonroot image may need port/path changes. Limit the build context with `.dockerignore`, excluding credentials, `.git`, and `node_modules` without excluding the required artifact.

<a id="17-nginx"></a>
### Nginx

**Simplest Definition:** Nginx is a web server and reverse proxy that can serve Angular static assets and route navigation requests to the SPA entry point.

**How to Explain in an Interview:**
> I configure Nginx to serve real files first and use index.html only for client navigation. I reserve API paths so a missing backend route is not disguised as successful HTML. Hashed assets can be cached aggressively, while the entry page and runtime configuration should revalidate. I also verify that asset errors remain 404s and that subpath hosting uses a matching base href. If I add a reverse proxy, authentication, forwarded headers, and backend timeouts need deliberate settings beyond a minimal static configuration.

**Real-World Analogy or Example:** Opening `/inventory/low-stock` works, but requesting `/missing.js` reports a genuine missing file instead of causing a JavaScript parse error.

**Implementation Details:** Independent `nginx.conf` for root-hosted, extensionless SPA routes. No API backend is configured here; API requests deliberately return 404.

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location = /api { return 404; }
    location ^~ /api/ { return 404; }
    location = /index.html {
        add_header Cache-Control "no-cache" always;
    }
    location = /app-config.json {
        add_header Cache-Control "no-cache" always;
        try_files $uri =404;
    }
    location ~* \.(js|css|map|json|png|jpg|jpeg|webp|svg|ico|woff2?)$ {
        try_files $uri =404;
        add_header Cache-Control "no-cache" always;
    }
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

This conservative example revalidates assets. Add immutable caching only for a verified content-hashed namespace; unhashed copied assets can change at the same URL. Terminate HTTPS at a trusted ingress or configure TLS here.

<a id="17-cdn"></a>
### CDN Hosting

**Simplest Definition:** A CDN caches and serves static assets near users while an origin remains the source of the application files.

**How to Explain in an Interview:**
> I use a CDN to reduce latency and origin traffic, but the cache policy must match asset identity. Content-hashed JavaScript can be immutable, while index.html and public runtime configuration need short freshness or revalidation. I upload new assets before switching the entry page and retain previous assets so open sessions can still load old lazy chunks. SPA fallback must preserve API and asset errors, and cache keys must handle query parameters and authorization correctly. A CDN cannot safely turn private API responses into public static content.

**Real-World Analogy or Example:** A user keeps a tab open during release; its later lazy import still succeeds because the previous version's chunk remains available.

**Implementation Details:** Independent provider-neutral header policy, not one server's configuration syntax.

```http
# index.html and app-config.json
Cache-Control: no-cache

# only assets whose URL contains their content hash
Cache-Control: public, max-age=31536000, immutable

# sensitive authenticated API response (set by the backend)
Cache-Control: no-store
```

Do not apply the hashed-asset rule to every `.json` or image file. Verify origin headers, CDN overrides, compression, and the behavior of direct deep links.

<a id="173-cicd"></a>
## 17.3 CI/CD

**Simplest Definition:** Continuous integration checks changes automatically; delivery or deployment promotes verified artifacts toward users under an explicit release policy.

**How to Explain in an Interview:**
> I design CI to produce evidence that a specific commit is safe to release: deterministic dependency restoration, focused tests, a production build, and any required quality checks. Delivery then promotes that immutable artifact through environments with approvals and smoke tests where appropriate. Rebuilding separately in production can introduce differences, so I prefer runtime public configuration when the architecture allows it. Deployment credentials should be short-lived and scoped. A green pipeline is useful evidence, but monitoring and rollback are still required because real environments introduce risks tests cannot fully eliminate.

**Real-World Analogy or Example:** The exact artifact accepted in staging is promoted to production rather than rebuilt from a moving branch name.

**Implementation Details:** Independent provider-neutral pipeline contract.

```yaml
# Conceptual stages, not executable vendor syntax
stages:
  - verify: "restore lockfile; run tests; build production"
  - package: "record commit, checksum, public configuration contract"
  - stage: "publish immutable artifact to a test environment"
  - release: "approval; promote same artifact; smoke-test; monitor"
  - recover: "restore previous entry point and compatible assets on failure"
```

Do not run release jobs with secrets for untrusted pull requests.

<a id="17-git"></a>
### Git and GitHub

**Simplest Definition:** Git versions source changes; GitHub hosts repositories and supports review, automation, and release collaboration.

**How to Explain in an Interview:**
> I use small focused commits and pull requests so reviewers can understand both the behavior change and its tests. The repository should contain source, configuration, and the lockfile, not credentials or reproducible dependency folders. Branch protection and required checks make review policy enforceable rather than optional. Git history is not a secret store: deleting a credential in a later commit does not revoke it. I associate releases with immutable commit identifiers and artifacts so an incident can be traced to exactly what was shipped.

**Real-World Analogy or Example:** An order validation change includes its failing-then-passing test in the same reviewed pull request.

**Implementation Details:** Independent `.gitignore` fragment for an Angular/Node repository; adapt to intentional documentation or fixture exceptions.

```gitignore
node_modules/
dist/
coverage/
.env
.env.*
!.env.example
playwright/.auth/
test-results/
```

Keep `package-lock.json` tracked. Ignore rules do not remove already-tracked secrets; revoke exposed credentials and follow the organization's history-remediation procedure.

<a id="17-devops"></a>
### Azure DevOps Pipelines

**Simplest Definition:** Azure DevOps Pipelines runs versioned automation jobs for building, testing, and optionally releasing software.

**How to Explain in an Interview:**
> I keep the pipeline definition in the repository so changes to the build process are reviewed with the code. A verification job checks out the commit, selects a Node version compatible with Angular, restores from the lockfile, runs the configured tests, and publishes only the browser artifact. Release stages should consume that artifact and use scoped service connections and environment policies. Pull-request validation behavior depends on the repository integration, so I configure the appropriate branch policy rather than assuming a YAML trigger covers every repository type.

**Real-World Analogy or Example:** An Azure Repos pull request must pass a build-validation branch policy before merging, while a main-branch job publishes a candidate artifact.

**Implementation Details:** Independent verification-only YAML sketch; no deployment stages or Azure resource operations. The selected agent must have a compatible Node runtime and Chrome for this existing Karma setup.

```yaml
trigger:
  - main
pool:
  vmImage: ubuntu-latest
steps:
  - checkout: self
  - script: |
      node --version
      npm ci
      npm run test:ci
      npm run build:release
    displayName: Verify Angular artifact
  - publish: dist/study-app/browser
    artifact: angular-browser
```

Define `test:ci` and `build:release` as in adjacent topics. `ubuntu-latest` is illustrative, not reproducible pinning; real teams select an approved agent/toolchain and configure PR policies separately.

<a id="17-actions"></a>
### GitHub Actions

**Simplest Definition:** GitHub Actions executes repository-defined workflows in response to events such as pushes and pull requests.

**How to Explain in an Interview:**
> I use a workflow with minimal permissions and a reproducible Node dependency restore to validate a change. Pull-request jobs should not receive production credentials or deploy untrusted code. Tests and builds can run before an artifact is uploaded, while release jobs consume that artifact through protected environments. I avoid checking out untrusted pull-request code in a privileged pull_request_target workflow. Action versions and runners also form part of the supply chain, so a real production workflow pins approved action revisions and defines who may modify it.

**Real-World Analogy or Example:** A contributor can run unit tests on a pull request without obtaining the credential used by a separate protected release process.

**Implementation Details:** Independent verification-only `.github/workflows/verify.yml` sketch. Assumes a tracked `.nvmrc` selecting a compatible approved Node version, existing scripts, and a runner with Chrome for Karma. Version tags below are illustrative stable APIs, not “latest” claims.

```yaml
name: Verify
on: [push, pull_request]
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run test:ci
      - run: npm run build:release
      - uses: actions/upload-artifact@v4
        with:
          name: angular-browser
          path: dist/study-app/browser
          if-no-files-found: error
```

Pin actions to reviewed commit SHAs in hardened repositories. This example never publishes a site or contacts a cloud deployment API.

<a id="17-automated-tests"></a>
### Automated Testing

**Simplest Definition:** Automated testing runs repeatable behavior checks without relying on manual verification for every change.

**How to Explain in an Interview:**
> I arrange tests by speed and risk: quick unit checks on most changes, component and API-boundary tests for integration contracts, and a smaller E2E suite for critical journeys. In CI I disable watch mode, make failures fail the job, and retain useful reports with safe retention limits. I do not treat a coverage percentage as proof of correctness; boundary and failure cases matter more than executing trivial getters. Browser installation and environment assumptions must be explicit, especially when the unit runner differs from the E2E runner.

**Real-World Analogy or Example:** A fast price-calculation test catches a rounding regression before a slower checkout journey reaches the payment step.

**Implementation Details:** Independent `package.json` scripts for the existing tools. Karma/Jasmine unit tests need Chrome; Playwright E2E needs its configured browsers and an already-started test server or a configured `webServer` fixture.

```json
{
  "scripts": {
    "test:ci": "ng test --watch=false --browsers=ChromeHeadless",
    "e2e:ci": "playwright test",
    "build:release": "ng build study-app --configuration production"
  }
}
```

Do not apply Karma flags to Vitest or Cypress targets. Never point destructive E2E data creation at production.

<a id="17-build-pipelines"></a>
### Build Pipelines

**Simplest Definition:** A build pipeline converts a known source revision into a verified, traceable artifact.

**How to Explain in an Interview:**
> I want the pipeline to answer exactly which commit, lockfile, toolchain, and configuration produced an artifact. Dependency caches can improve speed, but they should not replace a lockfile-based restore or become the released output. I build once after tests and publish only intended browser assets, with checksums and metadata for traceability. If environment-specific values are compiled in, that limits artifact promotion, so I make the trade-off explicit. A build job should not need production deployment credentials just to compile frontend code.

**Real-World Analogy or Example:** An incident responder can compare the deployed asset checksum with the immutable artifact associated with a reviewed commit.

**Implementation Details:** Independent PowerShell artifact-integrity sketch for an existing completed output directory. In CI, store the manifest beside the artifact, not inside the public web root unless intentionally public.

```powershell
$root = 'dist\study-app\browser'
if (-not (Test-Path "$root\index.html")) { throw 'Browser entry point missing' }
Get-ChildItem -LiteralPath $root -File -Recurse |
    Sort-Object FullName |
    Get-FileHash -Algorithm SHA256 |
    Select-Object Path, Hash
```

Pair these hashes with the immutable commit ID and artifact ID. Absolute local paths may reveal build layout; normalize them before publishing metadata externally.

<a id="17-release-pipelines"></a>
### Release Pipelines

**Simplest Definition:** A release pipeline promotes a verified artifact to an environment and checks whether the released application is healthy.

**How to Explain in an Interview:**
> I separate release from compilation so the deployed bytes are the ones that passed verification. The release identifies the target environment, applies only approved public runtime configuration, publishes assets in a safe order, and runs smoke tests for the root, a deep link, and API connectivity. Production access is narrowly scoped and protected by approvals where needed. Rollback restores a known-compatible artifact and configuration, while retaining old hashed chunks for open sessions. Monitoring then tells us whether the release is healthy for real users.

**Real-World Analogy or Example:** If the new catalog fails its API smoke test, restore the previous entry page rather than improvising edits on the production server.

**Implementation Details:** Independent provider-neutral release manifest sketch; it is documentation, not executable pipeline syntax or a deployment command.

```yaml
artifact: angular-browser
sourceCommit: "<immutable-commit-id>"
configuration:
  publicApiBase: "/api"
smokeChecks:
  - "GET / returns the application entry page"
  - "GET /orders/known-test-id supports a direct navigation"
  - "GET /api/health returns the API contract, not index.html"
rollback:
  artifact: "<previous-verified-artifact-id>"
  preserveOldHashedAssets: true
```

Health checks must not reveal secrets or sensitive record data. Backend/schema changes may require backward compatibility or a separate coordinated rollback plan; restoring static files alone cannot undo a database migration.
