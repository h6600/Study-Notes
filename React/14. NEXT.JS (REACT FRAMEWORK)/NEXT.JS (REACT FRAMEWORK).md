Notes are prepared by Harshal Dhake

<pre>
<a href="#r14">14. NEXT.JS (REACT FRAMEWORK)</a>
│   │
│   ├── <a href="#r14-fundamentals">14.1 Next.js Fundamentals</a>
│   │   ├── <a href="#r14-what">What is Next.js?</a>
│   │   ├── <a href="#r14-react-vs">React vs Next.js</a>
│   │   ├── <a href="#r14-structure">Next.js Project Structure</a>
│   │   ├── <a href="#r14-router">App Router</a>
│   │   ├── <a href="#r14-files">File-Based Routing</a>
│   │   ├── <a href="#r14-layouts">Layouts</a>
│   │   └── <a href="#r14-pages">Pages</a>
│   │
│   ├── <a href="#r14-rendering">14.2 Rendering Strategies</a>
│   │   ├── <a href="#r14-csr">Client-Side Rendering (CSR)</a>
│   │   ├── <a href="#r14-ssr">Server-Side Rendering (SSR)</a>
│   │   ├── <a href="#r14-ssg">Static Site Generation (SSG)</a>
│   │   ├── <a href="#r14-isr">Incremental Static Regeneration</a>
│   │   └── <a href="#r14-streaming">Streaming</a>
│   │
│   ├── <a href="#r14-server">14.3 Server Components</a>
│   │   ├── <a href="#r14-rsc">React Server Components</a>
│   │   ├── <a href="#r14-client">Client Components</a>
│   │   ├── <a href="#r14-functions">Server Functions</a>
│   │   ├── <a href="#r14-actions">Server Actions</a>
│   │   └── <a href="#r14-fetching">Data Fetching</a>
│   │
│   └── <a href="#r14-advanced">14.4 Advanced Next.js</a>
│       ├── <a href="#r14-handlers">Route Handlers</a>
│       ├── <a href="#r14-auth">Authentication</a>
│       ├── <a href="#r14-cache">Caching</a>
│       ├── <a href="#r14-images">Image Optimization</a>
│       ├── <a href="#r14-seo">SEO</a>
│       ├── <a href="#r14-metadata">Metadata</a>
│       └── <a href="#r14-deploy">Deployment</a>
│
</pre>

**Version baseline:** Next.js **15.5 App Router**, React 19, TypeScript 5 strict mode, Node.js 22. These intentionally version-pinned examples do not describe Next.js 16's Cache Components / `use cache` model. In this baseline, `params`, `searchParams`, `cookies()`, and `headers()` are asynchronous; `fetch` and GET Route Handlers are not cached by default. Choose a currently supported, security-patched release before deployment; this is a teaching baseline, not a claim that an old minor is safe to deploy. Dependencies are prerequisites; no commands or network requests were run.

<a id="r14"></a>
# 14. NEXT.JS (REACT FRAMEWORK)

**Simplest Definition:** Next.js combines React with routing, server rendering, data delivery, and deployment conventions.

**How to Explain in an Interview:** Next.js gives React applications an integrated framework for routing and server-aware rendering. With the App Router, most components run on the server by default, while interactive boundaries opt into the client. I choose rendering and caching based on data freshness and privacy rather than treating every page identically. The framework removes substantial setup work, but introduces server-client boundaries, deployment requirements, and version-sensitive behavior. I state the version when discussing caching because defaults changed across recent releases and outdated assumptions can expose stale or private data.

**Real-World Analogy or Example:** React supplies the building materials; Next.js adds the floor plan, utilities, and construction conventions.

**Implementation Details:** A minimal App Router root:

```tsx
// app/layout.tsx
import type { ReactNode } from "react";
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
```

```tsx
// app/page.tsx — Server Component by default
export default function Home() {
  return <main><h1>Study portal</h1><p>Choose a topic to begin.</p></main>;
}
```

Server Component does not mean every request necessarily re-renders it; static rendering and cache policies also matter.

---

<a id="r14-fundamentals"></a>
## 14.1 Next.js Fundamentals

**Simplest Definition:** Next.js fundamentals are the routing, file conventions, and component boundaries used to organize an application.

**How to Explain in an Interview:** I start with the app directory, a root layout, and page files that expose routes. Nested folders represent route segments, while layouts share interface structure across related pages. Components are server-side by default, and I add client boundaries only where interaction or browser APIs require them. I keep data access near the server components that need it and avoid unnecessary calls to our own HTTP endpoints from the server. Understanding these conventions makes error boundaries, loading states, and navigation behavior easier to reason about.

**Real-World Analogy or Example:** Learning a building's corridor and room numbering system makes finding every service easier.

**Implementation Details:** Framework navigation preserves application routing behavior:

```tsx
// app/page.tsx
import Link from "next/link";
export default function Home() {
  return <main>
    <h1>Learning dashboard</h1>
    <nav aria-label="Learning">
      <Link href="/courses">Browse courses</Link>
    </nav>
  </main>;
}
```

```tsx
// app/courses/page.tsx
export default function Courses() {
  return <main><h1>Courses</h1><p>No courses published yet.</p></main>;
}
```

Use actual links for navigation, not buttons with click-only redirects.

<a id="r14-what"></a>
### What is Next.js?

**Simplest Definition:** Next.js is a React framework that supplies application-level features beyond component rendering.

**How to Explain in an Interview:** React itself focuses on describing and updating interfaces. Next.js builds on it with file-based routes, server rendering, server components, route handlers, asset optimization, and production build conventions. It can support static sites and applications that need a runtime server, depending on features used. I choose it when those integrated capabilities match the product rather than assuming every React project needs it. A small embedded widget or fully offline tool may be simpler with a lighter setup and no server framework.

**Real-World Analogy or Example:** A complete kitchen includes plumbing and ventilation, not just the cooking utensils.

**Implementation Details:** A page and a JSON endpoint coexist in the same project:

```tsx
// app/about/page.tsx
export default function About() {
  return <main><h1>About the study portal</h1><p>Practice one topic at a time.</p></main>;
}
```

```ts
// app/api/health/route.ts
export function GET() {
  return Response.json({ status: "ok" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
```

The health endpoint verifies handler responsiveness only, not database or identity-provider health.

<a id="r14-react-vs"></a>
### React vs Next.js

**Simplest Definition:** React is a UI library; Next.js is an application framework that uses React.

**How to Explain in an Interview:** React and Next.js are not competing layers in the same sense as two UI libraries. A Next application still uses React components, hooks, and composition. The difference is that Next supplies routing, rendering infrastructure, and server integration that I would otherwise choose and assemble separately. That reduces integration work but also constrains architecture and hosting. I compare actual requirements such as SEO, runtime data, static delivery, and backend boundaries before choosing, rather than claiming Next is always faster or that React can only render in browsers.

**Real-World Analogy or Example:** An engine is not an alternative to a car; the car packages the engine with other systems.

**Implementation Details:** One React component can remain framework-independent:

```tsx
// components/CourseTitle.tsx
export function CourseTitle({ title }: { title: string }) {
  return <h1>{title}</h1>;
}
```

```tsx
// app/courses/page.tsx — Next owns routing; the component owns presentation.
import { CourseTitle } from "@/components/CourseTitle";
export default function CoursesPage() {
  return <main><CourseTitle title="Available courses" /></main>;
}
```

The `@/*` alias must map to the project root or matching source directory in `tsconfig.json`.

<a id="r14-structure"></a>
### Next.js Project Structure

**Simplest Definition:** Next.js project structure separates routable files, reusable components, server utilities, and static assets.

**How to Explain in an Interview:** I organize by responsibility while respecting Next's reserved filenames. The app directory contains route segments and their page, layout, loading, and error files. Shared components and library modules can live outside it, and public serves static assets by URL. A folder does not become a visible page merely because it exists; it needs the appropriate routable file. I isolate server-only utilities to prevent accidental client imports, and keep environment secrets on the server rather than relying on directory naming alone.

**Real-World Analogy or Example:** Public reception rooms and locked service rooms need both clear signage and actual access boundaries.

**Implementation Details:** One possible source-root organization:

```text
src/
  app/
    layout.tsx
    page.tsx
    courses/
      page.tsx
      loading.tsx
  components/
    CourseTitle.tsx
  lib/
    server-settings.ts
public/
  logo.svg
```

```ts
// src/lib/server-settings.ts
import "server-only";
export function readDatabaseUrl(): string {
  const value = process.env.DATABASE_URL;
  if (!value) throw new Error("DATABASE_URL is required.");
  return value;
}
```

This utility must not be imported by a client component. Never serialize its returned value into props or logs.

<a id="r14-router"></a>
### App Router

**Simplest Definition:** The App Router maps nested route segments to React layouts, pages, and server-aware loading boundaries.

**How to Explain in an Interview:** The App Router is Next's routing model built around nested layouts and React Server Components. It supports segment-level loading and error states, client navigation, and server data fetching without the older getServerSideProps or getStaticProps page APIs. Layouts preserve shared interface state during navigation, while pages supply the leaf content. I avoid mixing Pages Router examples into App Router code because the conventions differ. I also distinguish server-side rendering decisions from client navigation caches, since a navigation does not always mean a full document reload.

**Real-World Analogy or Example:** A shopping center keeps the shared corridors while each store changes its own display.

**Implementation Details:** A shared segment layout and loading fallback:

```tsx
// app/dashboard/layout.tsx
import type { ReactNode } from "react";
import Link from "next/link";
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <div>
    <nav aria-label="Dashboard"><Link href="/dashboard/reports">Reports</Link></nav>
    {children}
  </div>;
}
```

```tsx
// app/dashboard/loading.tsx
export default function Loading() {
  return <p role="status">Loading dashboard…</p>;
}
```

A layout is not a sufficient authorization boundary; data access and mutations must enforce their own policies.

<a id="r14-files"></a>
### File-Based Routing

**Simplest Definition:** File-based routing derives URL paths from folders and special filenames.

**How to Explain in an Interview:** In the App Router, folders represent path segments and page files expose user-facing routes. Square brackets define dynamic segments, catch-all syntax captures multiple segments, and route groups organize code without adding a URL segment. I validate dynamic values rather than trusting their TypeScript annotation, because users control URLs. Next fifteen supplies params asynchronously, so I await it in server pages. Reserved route files carry special behavior, and two files that resolve to the same URL can still conflict even if their folder grouping differs.

**Real-World Analogy or Example:** A directory's folder labels become street addresses, while brackets mark variable house numbers.

**Implementation Details:** Next 15 asynchronous dynamic params with allowlisted content:

```tsx
// app/topics/[slug]/page.tsx
import { notFound } from "next/navigation";
const topics = new Map([
  ["react", { title: "React fundamentals" }],
  ["typescript", { title: "TypeScript fundamentals" }],
]);
export default async function TopicPage({ params }: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const topic = topics.get(slug);
  if (!topic) notFound();
  return <main><h1>{topic.title}</h1></main>;
}
```

Route groups such as `(marketing)` do not appear in URLs. This example does not interpolate unchecked slugs into filesystem paths.

<a id="r14-layouts"></a>
### Layouts

**Simplest Definition:** Layouts wrap related pages in persistent shared interface structure.

**How to Explain in an Interview:** A layout is appropriate for navigation, sidebars, and shared chrome that should remain while child routes change. The root layout supplies html and body, while nested layouts wrap only their segment subtree. Shared client state can persist through navigation, so I do not expect a layout to reset every time a page changes. Layouts also do not receive fresh search parameters like pages do. I keep request-sensitive authorization near protected data access instead of assuming a previously rendered layout guarantees every subsequent operation is authorized.

**Real-World Analogy or Example:** A theater keeps its lobby and seating while changing the performance on stage.

**Implementation Details:** A nested semantic shell:

```tsx
// app/settings/layout.tsx
import Link from "next/link";
import type { ReactNode } from "react";
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return <>
    <a href="#settings-content">Skip to settings</a>
    <nav aria-label="Settings">
      <Link href="/settings/profile">Profile</Link>
      <Link href="/settings/notifications">Notifications</Link>
    </nav>
    <main id="settings-content">{children}</main>
  </>;
}
```

Child pages should not add another nested `main` inside this layout. A `template.tsx` can provide remount semantics when intentionally required.

<a id="r14-pages"></a>
### Pages

**Simplest Definition:** A page is the leaf UI rendered for an application route.

**How to Explain in an Interview:** In the App Router, a default export from page.tsx defines the UI for its segment's URL. It can be an async Server Component that awaits route inputs and data before returning JSX. Next fifteen passes params and searchParams as promises, and search values can be absent, repeated, or malformed. I validate those values before using them to build queries. A page chooses presentation and composition, while reusable data-access code enforces authorization and validates external results rather than trusting route-level checks alone.

**Real-World Analogy or Example:** A page is the specific room reached after following the shared building corridors.

**Implementation Details:** Bounded query-string parsing:

```tsx
// app/search/page.tsx
type SearchValues = { q?: string | string[]; page?: string | string[] };
export default async function SearchPage({ searchParams }: {
  searchParams: Promise<SearchValues>;
}) {
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const rawPage = typeof query.page === "string" ? query.page : "1";
  const parsed = /^[1-9][0-9]{0,3}$/.test(rawPage) ? Number(rawPage) : 1;
  return <main><h1>Search</h1><p>Query: {q || "(none)"}, page: {parsed}</p></main>;
}
```

Using `searchParams` opts this route into request-time rendering in the stated baseline.

---

<a id="r14-rendering"></a>
## 14.2 Rendering Strategies

**Simplest Definition:** Rendering strategies decide when UI is generated and how its result reaches the browser.

**How to Explain in an Interview:** I choose rendering based on freshness, personalization, and interaction needs. Static rendering suits shared content that changes infrequently; request-time rendering suits personalized or immediately current data; client fetching suits browser-driven updates. Streaming can reveal independent sections progressively. These are not mutually exclusive across an application, and client components can still be initially prerendered on the server. I also separate rendering from caching: generating a page on the server does not automatically mean it is regenerated for every request or safe to share between users.

**Real-World Analogy or Example:** A restaurant combines prepared pastries, cooked-to-order meals, and dishes served as each course finishes.

**Implementation Details:** An explicitly static public page:

```tsx
// app/policies/page.tsx — public, build-time content
export const dynamic = "force-static";
export default function PoliciesPage() {
  return <main>
    <h1>Study portal policies</h1>
    <p>Practice materials are available without signing in.</p>
  </main>;
}
```

Do not force static behavior onto pages that need cookies or per-user data. Route config and cache semantics here are for Next 15.5 without Cache Components.

<a id="r14-csr"></a>
### Client-Side Rendering (CSR)

**Simplest Definition:** CSR builds or updates UI in the browser, often after fetching data following mount.

**How to Explain in an Interview:** Client-side fetching is useful for browser-specific state, dashboards that refresh frequently, and interactions that begin after the page loads. I handle loading, failure, cancellation, and stale responses explicitly rather than assuming useEffect runs only once. A use client directive marks a client module boundary, but does not mean its initial HTML can never be server-rendered. Effect-fetched content is absent from the initial server response, which can create waterfalls and weaker initial discoverability. I prefer server fetching when that provides useful content sooner.

**Real-World Analogy or Example:** A noticeboard loads its latest numbers after the display has been switched on at the venue.

**Implementation Details:** Client fetch with cancellation and runtime validation:

```tsx
// app/visitors/VisitorCount.tsx
"use client";
import { useEffect, useState } from "react";
type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; count: number };
export default function VisitorCount() {
  const [state, setState] = useState<State>({ kind: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/visitors", { signal: controller.signal });
        if (!response.ok) throw new Error("Request failed.");
        const data: unknown = await response.json();
        if (typeof data !== "object" || data === null || !("count" in data)
          || typeof data.count !== "number" || !Number.isSafeInteger(data.count)
          || data.count < 0) throw new Error("Invalid visitor count.");
        if (!controller.signal.aborted) setState({ kind: "ready", count: data.count });
      } catch {
        if (!controller.signal.aborted) setState({ kind: "error" });
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  if (state.kind === "loading") return <p role="status">Loading visitors…</p>;
  if (state.kind === "error") return <p role="alert">Visitor count unavailable.</p>;
  return <p>{state.count} visitors</p>;
}
```

Requires a real same-origin `/api/visitors` endpoint. The catch surfaces failure rather than substituting a fake zero.

<a id="r14-ssr"></a>
### Server-Side Rendering (SSR)

**Simplest Definition:** SSR generates the route's initial output on the server for an incoming request.

**How to Explain in an Interview:** Request-time rendering is useful when a response depends on the current user or data that must be fresh. It can deliver meaningful HTML without waiting for browser JavaScript to fetch everything, but server response time now includes required backend work. I parallelize independent operations and stream slower sections where appropriate. In the App Router, I use request APIs or explicit dynamic behavior instead of getServerSideProps. I keep private responses out of shared caches and remember that SSR alone does not provide authorization or guarantee fast rendering.

**Real-World Analogy or Example:** A chef prepares a dish after receiving the specific customer's order.

**Implementation Details:** Request-time output without a cacheable upstream dependency:

```tsx
// app/server-time/page.tsx
export const dynamic = "force-dynamic";
export default function ServerTimePage() {
  const generatedAt = new Date().toISOString();
  return <main>
    <h1>Current server response</h1>
    <p>Generated at <time dateTime={generatedAt}>{generatedAt}</time></p>
  </main>;
}
```

This demonstrates request-time generation only. For personalized data, authenticate each access and use explicit `cache: "no-store"` on sensitive fetches; do not cache users together.

<a id="r14-ssg"></a>
### Static Site Generation (SSG)

**Simplest Definition:** SSG creates route output ahead of requests so the same public content can be served efficiently.

**How to Explain in an Interview:** Static generation is a good fit for documentation, marketing pages, and other shared content whose freshness can follow a build or revalidation cycle. It reduces request-time work and is easy to cache near users. Dynamic route parameters can be enumerated with generateStaticParams in the App Router. I decide what should happen for unknown slugs and avoid embedding user-specific data. The trade-offs are build cost, content staleness, and limited request-dependent behavior; a static page still needs client code for browser-only interaction.

**Real-World Analogy or Example:** Printing a catalog in advance makes distribution fast but does not include today's unprinted changes.

**Implementation Details:** A bounded static route set:

```tsx
// app/guides/[slug]/page.tsx
import { notFound } from "next/navigation";
const guides = new Map([
  ["react", "React interview guide"],
  ["typescript", "TypeScript interview guide"],
]);
export const dynamicParams = false;
export function generateStaticParams() {
  return [...guides.keys()].map(slug => ({ slug }));
}
export default async function GuidePage({ params }: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const title = guides.get(slug);
  if (!title) notFound();
  return <main><h1>{title}</h1></main>;
}
```

Unknown slugs return 404. Static export has further feature restrictions and cannot support arbitrary runtime server behavior.

<a id="r14-isr"></a>
### Incremental Static Regeneration

**Simplest Definition:** ISR updates cached static content after deployment without rebuilding the entire application.

**How to Explain in an Interview:** ISR balances static delivery with a controlled level of staleness. A revalidation interval makes cached content eligible for refresh; it is not a promise that a background timer runs at that exact second. A later request can trigger regeneration while an older result remains available. I choose intervals based on acceptable freshness and use authenticated on-demand invalidation when business events need it. Private user content should not enter a shared static cache, and the hosting platform must support the required runtime and cache behavior.

**Real-World Analogy or Example:** A timetable board keeps the last printed schedule until staff replace it with a refreshed copy.

**Implementation Details:** Next 15 time-based cached fetch for public data:

```tsx
// app/announcements/page.tsx
export const revalidate = 300;
export default async function AnnouncementsPage() {
  const origin = process.env.CONTENT_ORIGIN;
  if (!origin) throw new Error("CONTENT_ORIGIN is required.");
  const response = await fetch(new URL("/announcement", origin), {
    next: { revalidate: 300, tags: ["public-announcement"] },
  });
  if (!response.ok) throw new Error("Announcement unavailable.");
  const value: unknown = await response.json();
  if (typeof value !== "object" || value === null || !("message" in value)
    || typeof value.message !== "string" || value.message.length > 2000) {
    throw new Error("Invalid announcement.");
  }
  return <main><h1>Announcement</h1><p>{value.message}</p></main>;
}
```

Use a trusted HTTPS content origin. Do not combine `cache: "no-store"` with positive revalidation on the same fetch.

<a id="r14-streaming"></a>
### Streaming

**Simplest Definition:** Streaming sends available parts of a response before all asynchronous sections have finished.

**How to Explain in an Interview:** Streaming improves perceived responsiveness by showing the shell and independent content while slower work continues. Suspense defines a boundary with a useful fallback, and loading.tsx supplies a route-segment fallback. I place boundaries around meaningful sections rather than every tiny component. Streaming does not make the underlying database query faster, and infrastructure can buffer output if configured poorly. I authenticate before exposing sensitive content and avoid starting an HTTP error decision too late, because response status and headers may already be committed.

**Real-World Analogy or Example:** A restaurant serves ready courses instead of keeping every diner waiting for the slowest dessert.

**Implementation Details:** A real async server section under Suspense:

```tsx
// app/daily/page.tsx
import { Suspense } from "react";
async function DailyTip() {
  const origin = process.env.CONTENT_ORIGIN;
  if (!origin) throw new Error("CONTENT_ORIGIN is required.");
  const response = await fetch(new URL("/daily-tip", origin), { cache: "no-store" });
  if (!response.ok) throw new Error("Tip service failed.");
  const value: unknown = await response.json();
  if (typeof value !== "object" || value === null || !("text" in value)
    || typeof value.text !== "string" || value.text.length > 1000) {
    throw new Error("Invalid tip.");
  }
  return <p>{value.text}</p>;
}
export default function DailyPage() {
  return <main><h1>Daily practice</h1>
    <Suspense fallback={<p role="status">Loading today's tip…</p>}>
      <DailyTip />
    </Suspense>
  </main>;
}
```

Add a segment `error.tsx` to recover from failed loading. Verify streaming through the actual proxy/CDN rather than assuming local behavior.

---

<a id="r14-server"></a>
## 14.3 Server Components

**Simplest Definition:** Server Components render on the server and can compose client-side interactive components without shipping their own component code.

**How to Explain in an Interview:** Server Components let me keep server data access and noninteractive presentation outside the browser bundle. They can await data and pass serializable results to client components where interactivity is needed. This is different from SSR alone, which concerns producing initial HTML; client components can also participate in SSR. I place client boundaries narrowly and never assume server execution makes returned data secret. Anything rendered or passed to the client can be inspected, so I project database records to only the fields the user is authorized to receive.

**Real-World Analogy or Example:** A kitchen prepares the meal privately, but everything placed on the customer's plate is visible.

**Implementation Details:** A server-owned value crosses a narrow client boundary:

```tsx
// app/welcome/page.tsx
import CopyText from "./CopyText";
export default function WelcomePage() {
  return <main><h1>Welcome</h1><CopyText text="Practice a little every day." /></main>;
}
```

```tsx
// app/welcome/CopyText.tsx
"use client";
import { useState } from "react";
export default function CopyText({ text }: { text: string }) {
  const [status, setStatus] = useState("");
  return <><button type="button" onClick={async () => {
    try { await navigator.clipboard.writeText(text); setStatus("Copied."); }
    catch { setStatus("Copy failed. Select and copy the text manually."); }
  }}>Copy tip</button><p>{text}</p><p role="status">{status}</p></>;
}
```

Clipboard access generally requires a secure context and may be denied. Do not send secrets as props.

<a id="r14-rsc"></a>
### React Server Components

**Simplest Definition:** React Server Components execute outside the browser and produce renderable output for composition with client components.

**How to Explain in an Interview:** In the App Router, components are server components unless a client boundary changes their module graph. They can use server resources directly but cannot use browser-only APIs, event handlers, or interactive state hooks. Their output participates in the React server payload and initial HTML where applicable. I use server-only modules to guard privileged code from accidental client imports. Server components are not automatically request-time or uncached; their data access and route policies still determine static generation, freshness, and whether output can be shared.

**Real-World Analogy or Example:** A print shop runs heavy equipment centrally and sends customers finished pages, not the machinery.

**Implementation Details:** Server-only content loader and async component:

```ts
// lib/public-message.ts
import "server-only";
export async function readPublicMessage(): Promise<string> {
  const origin = process.env.CONTENT_ORIGIN;
  if (!origin) throw new Error("CONTENT_ORIGIN is required.");
  const response = await fetch(new URL("/message", origin), { cache: "no-store" });
  if (!response.ok) throw new Error("Message unavailable.");
  const text = await response.text();
  if (text.length > 2000) throw new Error("Message too long.");
  return text;
}
```

```tsx
// app/message/page.tsx
import { readPublicMessage } from "@/lib/public-message";
export default async function MessagePage() {
  return <main><h1>Public message</h1><p>{await readPublicMessage()}</p></main>;
}
```

The output is escaped text, not trusted HTML. Enforce upstream response-size limits before buffering large bodies.

<a id="r14-client"></a>
### Client Components

**Simplest Definition:** Client Components provide browser interactivity and are declared through a `use client` module boundary.

**How to Explain in an Interview:** I use client components when I need state, effects, event handlers, or browser APIs. The use client directive marks an entry point and brings its imported client-side dependency graph into the browser bundle. It does not mean every descendant must be independently marked, nor does it mean the first render occurs only in the browser. I avoid reading window during rendering because initial prerendering can happen on the server. I keep the boundary small and pass serializable data instead of importing server-only services into it.

**Real-World Analogy or Example:** A remote control needs electronics in the user's hand, while the power station can remain elsewhere.

**Implementation Details:** Interactive component with deterministic initial markup:

```tsx
// app/practice/Counter.tsx
"use client";
import { useState } from "react";
export default function Counter({ initialCount = 0 }: { initialCount?: number }) {
  const [count, setCount] = useState(initialCount);
  return <section aria-label="Practice progress">
    <p role="status">{count} topics practiced</p>
    <button type="button" onClick={() => setCount(previous => previous + 1)}>
      Mark another topic practiced
    </button>
  </section>;
}
```

Validate `initialCount` if it originates outside the application. This state is local and is not durable progress storage.

<a id="r14-functions"></a>
### Server Functions

**Simplest Definition:** Server Functions are async functions marked to execute on the server and callable through React's server integration.

**How to Explain in an Interview:** A use server function creates a server-executed entry point that React can call through the framework. Its arguments are untrusted, even if TypeScript describes them, because callers can construct requests outside our UI. I validate inputs, authenticate protected operations, and return a small serializable result. This is not a general replacement for public REST endpoints or high-volume query APIs. I also avoid leaking internal errors or secrets through return values. Functions used for mutations need the same authorization and concurrency safeguards as any backend endpoint.

**Real-World Analogy or Example:** A remote service desk receives a request form, verifies it, and returns a limited result.

**Implementation Details:** A public, side-effect-free server function demonstrates boundary validation:

```ts
// app/shipping/functions.ts
"use server";
export async function quoteShipping(input: unknown): Promise<
  { ok: true; cents: number } | { ok: false; error: string }
> {
  if (typeof input !== "object" || input === null || !("weightGrams" in input)
    || typeof input.weightGrams !== "number" || !Number.isInteger(input.weightGrams)
    || input.weightGrams < 1 || input.weightGrams > 20_000) {
    return { ok: false, error: "Weight must be 1–20000 whole grams." };
  }
  return { ok: true, cents: 400 + Math.ceil(input.weightGrams / 1000) * 100 };
}
```

No identity is needed for this intentionally public quote. Recalculate authoritative shipping during checkout; never trust a returned quote copied back by the client.

<a id="r14-actions"></a>
### Server Actions

**Simplest Definition:** Server Actions are Server Functions used in action contexts such as form submissions and transitions.

**How to Explain in an Interview:** I use Server Actions for mutations closely coupled to the application UI. A form can submit FormData to an action, and React supports pending and result handling through action hooks. The action must authenticate the caller, validate every field, and scope the database update to authorized records. A hidden input is not proof of ownership. After a successful commit, I invalidate relevant cached views. Expected validation failures can be returned as typed results, while infrastructure failures should reach logging and error handling rather than pretending the write succeeded.

**Real-World Analogy or Example:** A submitted change-of-address form triggers a verified records update, not merely a visual edit.

**Implementation Details:** Next 15 action with parameterized PostgreSQL write. Requires existing `pg` / `server-only` packages and the `getSession` helper from the Authentication topic:

```ts
// lib/db.ts
import "server-only";
import { Pool } from "pg";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
export const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
```

```ts
// app/profile/actions.ts
"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
type Result = { ok: boolean; message: string };
export async function renameProfile(data: FormData): Promise<Result> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Please sign in again." };
  const name = data.get("name");
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
    return { ok: false, message: "Name must be 1–80 characters." };
  }
  const result = await db.query(
    "UPDATE profiles SET display_name = $1 WHERE user_id = $2",
    [name.trim(), session.userId],
  );
  if (result.rowCount !== 1) return { ok: false, message: "Profile cannot be updated." };
  revalidatePath("/profile");
  return { ok: true, message: "Profile updated." };
}
```

Prerequisite schema: `profiles(user_id text primary key, display_name text)` with trusted user provisioning. Add rate limiting, revocation checks, and pool sizing for deployment; do not create a fresh pool per action.

<a id="r14-fetching"></a>
### Data Fetching

**Simplest Definition:** Data fetching retrieves and validates the data a route needs, using deliberate freshness and error policies.

**How to Explain in an Interview:** I fetch on the server when that avoids exposing credentials or creating a browser waterfall, and use client fetching for interactive updates that need it. In Next fifteen, fetch is not persistently cached by default, so I specify caching when shared data should be reused. I check response status and validate JSON before rendering. Independent requests can run in parallel, but dependent requests cannot. I avoid a server component calling its own route handler unnecessarily; both can share a server-only data-access function with authorization close to the data.

**Real-World Analogy or Example:** A coordinator orders independent supplies together instead of waiting for each truck before ordering the next.

**Implementation Details:** Parallel, validated fetches for bounded public counters:

```ts
// lib/study-counts.ts
import "server-only";
async function readCount(path: string): Promise<number> {
  const origin = process.env.CONTENT_ORIGIN;
  if (!origin) throw new Error("CONTENT_ORIGIN is required.");
  const response = await fetch(new URL(path, origin), { cache: "no-store" });
  if (!response.ok) throw new Error(`Count service failed (${response.status}).`);
  const value: unknown = await response.json();
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("Invalid count.");
  }
  return value;
}
export async function readStudyCounts() {
  const [courses, topics] = await Promise.all([
    readCount("/counts/courses"), readCount("/counts/topics"),
  ]);
  return { courses, topics };
}
```

Promise.all fails when either request fails; use separate Suspense/error boundaries if partial success is a product requirement.

---

<a id="r14-advanced"></a>
## 14.4 Advanced Next.js

**Simplest Definition:** Advanced Next.js connects server endpoints, identity, caching, assets, metadata, and operational deployment.

**How to Explain in an Interview:** Once basic routing works, I focus on correctness across boundaries: who may read data, which responses can be shared, where secrets live, and how the application behaves after deployment. Route handlers expose HTTP endpoints, server actions support UI mutations, and image and metadata APIs influence delivery and discoverability. These features depend on runtime and hosting capabilities, so I verify production behavior rather than relying only on development mode. I also keep version-specific configuration explicit because framework upgrades can change caching and asynchronous request APIs.

**Real-World Analogy or Example:** Running a hotel requires utilities, security, signage, and maintenance in addition to guest rooms.

**Implementation Details:** A server health endpoint with a narrow, non-sensitive contract:

```ts
// app/api/readiness/route.ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const configured = Boolean(process.env.DATABASE_URL);
  return Response.json({ ready: configured }, {
    status: configured ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
```

This checks configuration presence, not database connectivity. A real readiness probe should perform bounded dependency checks without exposing connection strings.

<a id="r14-handlers"></a>
### Route Handlers

**Simplest Definition:** Route Handlers implement HTTP methods in App Router `route.ts` files.

**How to Explain in an Interview:** I use route handlers when an HTTP contract is needed for browser fetches, integrations, or non-React clients. They use standard Request and Response APIs, with Next helpers available when useful. I validate path, query, and body inputs; authenticate protected handlers; and return intentional status and cache headers. In Next fifteen, GET handlers are not cached by default, and dynamic route params are asynchronous. A route handler is independently reachable, so putting it behind a protected page does not authorize requests to the handler itself.

**Real-World Analogy or Example:** A public service counter needs its own request checks even if the main office has a receptionist.

**Implementation Details:** Validated dynamic route context, Next 15:

```ts
// app/api/public-topics/[id]/route.ts
const topics = new Map([["react", { title: "React fundamentals" }]]);
export async function GET(_request: Request, context: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await context.params;
  if (!/^[a-z-]{1,40}$/.test(id)) {
    return Response.json({ error: "Invalid topic ID." }, { status: 400 });
  }
  const topic = topics.get(id);
  if (!topic) return Response.json({ error: "Not found." }, { status: 404 });
  return Response.json(topic, { headers: { "Cache-Control": "no-store" } });
}
```

This endpoint intentionally serves public data. A `route.ts` cannot occupy the same route URL as a `page.tsx`.

<a id="r14-auth"></a>
### Authentication

**Simplest Definition:** Next.js authentication establishes trusted server identity before protected data or mutations are exposed.

**How to Explain in an Interview:** I prefer a maintained authentication library or identity provider rather than inventing a login protocol. In Next, server components can read cookies, but that alone does not make a cookie trustworthy. I validate the session and perform authorization in the data-access layer, every protected route handler, and every server action. Layout redirects improve navigation but cannot protect independently reachable endpoints. Private data must not enter shared caches. I also account for session expiry, logout invalidation, CSRF, and the distinction between browser-visible public identifiers and server-held secrets.

**Real-World Analogy or Example:** The office verifies a badge before retrieving a file, not just before showing the visitor a hallway.

**Implementation Details:** A teaching-sized signed first-party session verifier, `jose` 6 prerequisite. A trusted login service must issue matching short-lived tokens after real authentication:

```ts
// lib/session.ts
import "server-only";
import { cookies } from "next/headers";
import { errors, jwtVerify } from "jose";
const issuer = "study-portal";
const audience = "study-portal-session";
export async function getSession(): Promise<{ userId: string } | null> {
  const rawKey = process.env.SESSION_SIGNING_KEY;
  if (!rawKey) throw new Error("SESSION_SIGNING_KEY is required.");
  const key = new TextEncoder().encode(rawKey);
  if (key.byteLength < 32) throw new Error("Session signing key is too short.");
  const token = (await cookies()).get("__Host-session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, {
      issuer, audience, algorithms: ["HS256"], requiredClaims: ["sub", "exp", "iat"],
      maxTokenAge: "30m",
    });
    if (!payload.sub || payload.sub.length > 200) return null;
    return { userId: payload.sub };
  } catch (error: unknown) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
}
```

```tsx
// app/profile/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <main><h1>Your profile</h1><p>Account: {session.userId}</p></main>;
}
```

Cookie issuance requires Secure, HttpOnly, SameSite, path `/`, and no Domain. This verifier alone does not implement login, account disablement, revocation, key rotation, or permissions; prefer a complete maintained session system. It is not an Entra access-token verifier.

<a id="r14-cache"></a>
### Caching

**Simplest Definition:** Caching reuses prior computation or data under explicit freshness and sharing rules.

**How to Explain in an Interview:** I separate request memoization, persistent data caching, full route output caching, and the browser-side router cache because they have different lifetimes and invalidation behavior. In Next fifteen, I opt into persistent fetch caching explicitly and keep private responses uncached unless a carefully isolated design proves sharing safe. A cached fetch does not mean every surrounding route behaves identically. Time-based revalidation allows staleness, while path or tag invalidation responds to application changes. I verify production behavior because development mode and hard refreshes can behave differently from normal navigation.

**Real-World Analogy or Example:** A kitchen has a cook's short-term notes, a shared pantry, prepared meals, and diners' leftovers—four different reuse layers.

**Implementation Details:** Explicit public data caching, Next 15.5:

```ts
// lib/catalog.ts
import "server-only";
export async function readCatalogVersion(): Promise<string> {
  const origin = process.env.CONTENT_ORIGIN;
  if (!origin) throw new Error("CONTENT_ORIGIN is required.");
  const response = await fetch(new URL("/catalog/version", origin), {
    cache: "force-cache",
    next: { revalidate: 600, tags: ["public-catalog"] },
  });
  if (!response.ok) throw new Error("Catalog version unavailable.");
  const version = await response.text();
  if (!/^[A-Za-z0-9.-]{1,60}$/.test(version)) throw new Error("Invalid catalog version.");
  return version;
}
```

| Layer | Typical scope in this baseline |
|---|---|
| React/request memoization | Reuse during a render/request, not durable storage |
| Data Cache | Explicitly cached server fetch results |
| Full Route Cache | Static HTML and RSC output |
| Router Cache | Client-side segment/navigation reuse |

Use `revalidateTag`/`revalidatePath` only from authorized mutation or webhook code. Next 16 changes these APIs and cache models; do not transplant this policy without checking migration guidance.

<a id="r14-images"></a>
### Image Optimization

**Simplest Definition:** Image optimization delivers appropriately sized images while reducing layout shifts and unnecessary transfer.

**How to Explain in an Interview:** Next Image helps generate responsive image requests and reserves space when dimensions or a suitable fill container are provided. I supply an accurate sizes value so the browser does not download a desktop-sized image for a small card. Meaningful images need useful alt text, while decorative images use an empty alternative. Remote sources require a restrictive allowlist. Optimization depends on the deployment's image support, and it does not fix a huge source asset or poor loading priorities automatically; I measure the actual largest contentful paint.

**Real-World Analogy or Example:** A print shop supplies the right photo size instead of mailing a billboard for a wallet frame.

**Implementation Details:** Next 15 responsive local image:

```tsx
// components/CourseCover.tsx
import Image from "next/image";
export function CourseCover() {
  return <figure>
    <Image src="/react-course.jpg" alt="A component tree diagram used in the React course"
      width={1200} height={800}
      sizes="(max-width: 48rem) 100vw, 40rem"
      style={{ width: "100%", height: "auto", maxWidth: "40rem" }} />
    <figcaption>Explore component composition.</figcaption>
  </figure>;
}
```

Requires `public/react-course.jpg`. Use Next 15's `priority` only for justified above-the-fold critical images; Next 16 introduces different loading guidance. Static export needs a supported external loader or unoptimized strategy.

<a id="r14-seo"></a>
### SEO

**Simplest Definition:** SEO helps search engines discover, understand, and present useful public content.

**How to Explain in an Interview:** I start SEO with meaningful content, crawlable links, semantic headings, and correct status codes rather than only adding keywords. Server-rendered public content can improve initial discoverability, but it does not guarantee ranking or indexing. I provide canonical URLs, descriptive metadata, and sitemaps for appropriate public pages. Private data should be protected by authentication, not merely excluded from robots files. I also avoid accidental duplicate routes and test rendered output because client-only fetched content, misleading canonicals, or incorrect not-found handling can undermine otherwise good metadata.

**Real-World Analogy or Example:** A library needs useful books, a clear catalog, and correct shelf labels—not just a flashy sign outside.

**Implementation Details:** App Router sitemap for known public pages:

```ts
// app/sitemap.ts
import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = "https://study.example.com";
  return [
    { url: `${origin}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/guides/react`, changeFrequency: "monthly", priority: 0.8 },
  ];
}
```

Replace the reserved example origin with the canonical deployed origin. List only real public canonical URLs; robots and sitemap files do not enforce access control.

<a id="r14-metadata"></a>
### Metadata

**Simplest Definition:** Metadata describes a route's title, description, canonical identity, and sharing information.

**How to Explain in an Interview:** In the App Router, I use a static metadata export for fixed values and generateMetadata for values derived from route inputs or server data. These exports belong to server components, not use client files. I await asynchronous params in Next fifteen and validate the route before constructing descriptive content. Parent and child metadata compose according to framework rules, so nested objects need intentional handling. Good metadata should accurately describe visible content, avoid private information, and use a stable canonical origin rather than trusting an arbitrary incoming Host header.

**Real-World Analogy or Example:** A book's title page and catalog entry describe the actual book, not unrelated promotional claims.

**Implementation Details:** Version-correct dynamic metadata with an allowlisted guide:

```tsx
// app/interview/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
const titles = new Map([["react", "React interview practice"]]);
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const title = titles.get(slug);
  if (!title) notFound();
  return {
    title,
    description: "Practice component, state, and rendering interview questions.",
    alternates: { canonical: `https://study.example.com/interview/${slug}` },
  };
}
export default async function InterviewPage({ params }: Props) {
  const { slug } = await params;
  const title = titles.get(slug);
  if (!title) notFound();
  return <main><h1>{title}</h1></main>;
}
```

Use a trusted deployment origin. Avoid returning a successful generic page for nonexistent content.

<a id="r14-deploy"></a>
### Deployment

**Simplest Definition:** Deployment runs a built Next.js application on infrastructure that supports its chosen runtime features.

**How to Explain in an Interview:** I match hosting to the features used. A static export can be served as files but cannot provide arbitrary server actions, request-time rendering, or runtime route handlers. A Node deployment supports those features when configured correctly, while edge runtimes have different API constraints. I validate environment variables, cache persistence, image handling, logging, and health checks in production-like conditions. Browser-prefixed environment variables are public and often build-time frozen. I also plan rollback and compatible database changes rather than assuming a successful build proves the application is operational.

**Real-World Analogy or Example:** A mobile food stall and a full restaurant need different utilities even if they serve similar menus.

**Implementation Details:** Next 15 standalone Node output:

```ts
// next.config.ts
import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
};
export default config;
```

```text
Runtime package layout after a successful build:
  server.js              <- .next/standalone/server.js
  node_modules/          <- traced standalone dependencies
  .next/                 <- standalone runtime files
    static/              <- additionally copy .next/static
  public/                <- additionally copy public assets
```

The standalone output does not automatically include `public` or `.next/static`; preserve the shown relative paths. Provide secrets only at the server runtime, verify startup/readiness and real endpoints, and use a security-patched framework release. No build, deployment, or cloud command was executed for these notes.
