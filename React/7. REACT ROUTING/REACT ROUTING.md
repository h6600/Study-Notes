Notes are prepared by Harshal Dhake

<pre>
<a href="#r7">7. REACT ROUTING</a>
│   │
│   ├── <a href="#r7-1">7.1 Routing Fundamentals</a>
│   │   ├── <a href="#r7-2">Client-Side Routing</a>
│   │   ├── <a href="#r7-3">React Router</a>
│   │   ├── <a href="#r7-4">Route Configuration</a>
│   │   ├── <a href="#r7-5">BrowserRouter</a>
│   │   ├── <a href="#r7-6">Routes and Route</a>
│   │   ├── <a href="#r7-7">Link</a>
│   │   └── <a href="#r7-8">NavLink</a>
│   │
│   ├── <a href="#r7-9">7.2 Navigation</a>
│   │   ├── <a href="#r7-10">useNavigate()</a>
│   │   ├── <a href="#r7-11">useParams()</a>
│   │   ├── <a href="#r7-12">useLocation()</a>
│   │   ├── <a href="#r7-13">Query Parameters</a>
│   │   ├── <a href="#r7-14">Dynamic Routes</a>
│   │   └── <a href="#r7-15">Nested Routes</a>
│   │
│   └── <a href="#r7-16">7.3 Advanced Routing</a>
│       ├── <a href="#r7-17">Protected Routes</a>
│       ├── <a href="#r7-18">Lazy Loaded Routes</a>
│       ├── <a href="#r7-19">Layout Routes</a>
│       ├── <a href="#r7-20">Route Loaders</a>
│       ├── <a href="#r7-21">Route Actions</a>
│       ├── <a href="#r7-22">Error Routes</a>
│       └── <a href="#r7-23">Navigation States</a>
│
</pre>

<a id="r7"></a>
# 7. REACT ROUTING

**Simplest Definition:** Routing maps URLs to interface views and coordinates navigation between them.

**How to Explain in an Interview:** A route makes application state addressable through a URL, which supports deep links, browser history, and sharing. I distinguish React itself from React Router, which supplies matching and navigation APIs. I also distinguish React Router's modes: Declarative mode handles route rendering, Data mode adds loaders and actions, and Framework mode adds build and server conventions. Choosing the mode explicitly prevents mixing incompatible examples. Client routing improves navigation experience but does not replace server authorization, deployment URL handling, or accessible navigation design.

**Real-World Analogy or Example:** A building directory maps an address to a room, while history records which rooms a visitor has entered.

**Implementation Details:** All examples target **React 19+ and React Router v7**. Declarative examples import from `react-router`; Data examples use `createBrowserRouter` plus `RouterProvider` from `react-router/dom`. Older v6 tutorials commonly import browser APIs from `react-router-dom`. Each fence is independent unless it names companion files.

```jsx
import { BrowserRouter, Routes, Route, Link } from "react-router";

export default function App() {
  return <BrowserRouter>
    <nav><Link to="/">Home</Link> <Link to="/notes">Notes</Link></nav>
    <Routes>
      <Route path="/" element={<h1>Study home</h1>} />
      <Route path="/notes" element={<h1>Interview notes</h1>} />
      <Route path="*" element={<h1>Page not found</h1>} />
    </Routes>
  </BrowserRouter>;
}
```

---

<a id="r7-1"></a>
## 7.1 Routing Fundamentals

**Simplest Definition:** Routing fundamentals cover route matching, URL history, and link-driven navigation.

**How to Explain in an Interview:** I model pages as a route tree instead of a collection of unrelated click handlers. Paths determine the matching page, nested routes express shared structure, and links provide semantic navigation. Browser history makes Back and Forward meaningful. A client-side router usually needs the deployment server to return the application shell for valid client routes, while real static assets and API failures must still behave correctly. I include a not-found route and test direct visits, not just clicks from the home page.

**Real-World Analogy or Example:** A campus map must work for someone arriving directly at a department, not only for visitors who entered through reception.

**Implementation Details:** v7 Declarative mode; `basename` assumes hosting under `/study` and server fallback configuration for that prefix.

```jsx
import { BrowserRouter, Routes, Route, Link } from "react-router";

export default function StudySite() {
  return <BrowserRouter basename="/study">
    <Link to="/react">React notes</Link>
    <Routes>
      <Route index element={<h1>Choose a subject</h1>} />
      <Route path="react" element={<h1>React</h1>} />
      <Route path="*" element={<p>Unknown study page.</p>} />
    </Routes>
  </BrowserRouter>;
}
```

<a id="r7-2"></a>
### Client-Side Routing

**Simplest Definition:** Client-side routing changes views and browser history without requesting a whole new HTML document for each internal navigation.

**How to Explain in an Interview:** A client router intercepts eligible internal navigations, updates browser history, and renders the matching UI. This preserves application state above the changed route and can avoid full document reloads. It does not mean navigation is free: code and data may still need loading. Direct visits to nested URLs must be supported by the host, and search engines or initial rendering requirements may justify server rendering. I also preserve ordinary link behavior so users can open routes in new tabs or copy their addresses.

**Real-World Analogy or Example:** A museum guide changes the displayed gallery map without requiring visitors to leave and reenter the building.

**Implementation Details:** v7 Declarative mode; the outer draft survives route changes because its owner stays mounted.

```jsx
import { useState } from "react";
import { BrowserRouter, Link, Routes, Route } from "react-router";

export default function Notebook() {
  const [draft, setDraft] = useState("");
  return <BrowserRouter>
    <input aria-label="Persistent draft" value={draft}
      onChange={e => setDraft(e.currentTarget.value)} />
    <Link to="/a">A</Link> <Link to="/b">B</Link>
    <Routes>
      <Route path="/a" element={<h1>Chapter A</h1>} />
      <Route path="/b" element={<h1>Chapter B</h1>} />
    </Routes>
  </BrowserRouter>;
}
```

<a id="r7-3"></a>
### React Router

**Simplest Definition:** React Router is a routing library with Declarative, Data, and Framework modes in v7.

**How to Explain in an Interview:** I specify the React Router version and mode before discussing its APIs. Declarative mode uses BrowserRouter and Routes to match elements. Data mode creates a router with route objects and supports loaders, actions, navigation state, and route error boundaries. Framework mode adds tooling and conventions such as route modules, rendering strategies, and generated types. These modes build on related concepts but are not interchangeable snippets. For example, putting a loader prop under an ordinary BrowserRouter route does not enable the Data router lifecycle.

**Real-World Analogy or Example:** Choosing between a street map, a guided itinerary, and a complete travel service changes which facilities are available.

**Implementation Details:** v7 Data mode; define the router once outside component rendering. This index loader uses a local fixture.

```jsx
import { createBrowserRouter, useLoaderData } from "react-router";
import { RouterProvider } from "react-router/dom";

function Home() {
  const data = useLoaderData();
  return <h1>{data.greeting}</h1>;
}
const router = createBrowserRouter([{
  path: "/",
  loader: () => ({ greeting: "Welcome to study notes" }),
  Component: Home
}]);
export default function App() {
  return <RouterProvider router={router} />;
}
```

<a id="r7-4"></a>
### Route Configuration

**Simplest Definition:** Route configuration declares URL patterns, rendered views, and optional nested or data-handling behavior.

**How to Explain in an Interview:** I organize configuration around the application's URL and layout hierarchy. A parent path can own child segments, while its element renders an Outlet for the selected child. An index route is the default child at the parent's exact URL and does not have its own path. Dynamic segments capture identifiers, and a wildcard covers unmatched locations. In Data mode configuration also declares loaders, actions, and error handling. I keep router creation stable so normal component updates do not reset the navigation system.

**Real-World Analogy or Example:** A filing cabinet has a projects drawer, a default overview, and individual project folders inside it.

**Implementation Details:** v7 Data mode route objects; the index route renders at `/projects`.

```jsx
import { createBrowserRouter, Outlet, useParams } from "react-router";
import { RouterProvider } from "react-router/dom";

function ProjectLayout() { return <main><h1>Projects</h1><Outlet /></main>; }
function Project() { return <p>Project: {useParams().projectId}</p>; }
const router = createBrowserRouter([{
  path: "/projects", Component: ProjectLayout, children: [
    { index: true, element: <p>Select a project.</p> },
    { path: ":projectId", Component: Project },
    { path: "*", element: <p>Project page not found.</p> }
  ]
}]);
export default function App() { return <RouterProvider router={router} />; }
```

<a id="r7-5"></a>
### BrowserRouter

**Simplest Definition:** `BrowserRouter` provides Declarative routing using the browser's History API and ordinary URL paths.

**How to Explain in an Interview:** BrowserRouter is a convenient root for a Declarative React Router application. It observes history changes and provides routing context to links, Routes, and navigation hooks. I place it once around the relevant application tree instead of nesting routers arbitrarily. Its clean URLs require host fallback handling for direct requests to client routes. BrowserRouter itself does not execute route loaders or actions; those require a Data router. For isolated tests I often use MemoryRouter so routing does not depend on the real browser location.

**Real-World Analogy or Example:** BrowserRouter is the building's address system, making each room reachable through the same public entrance.

**Implementation Details:** v7 Declarative mode. Deployment fallback is a host concern; do not rewrite API errors into successful HTML responses.

```jsx
import { BrowserRouter, Link, Routes, Route } from "react-router";

export default function Documentation() {
  return <BrowserRouter>
    <header><Link to="/docs">Documentation</Link></header>
    <Routes>
      <Route path="/docs" element={<h1>Documentation overview</h1>} />
      <Route path="/docs/hooks" element={<h1>Hooks guide</h1>} />
      <Route path="*" element={<h1>Not found</h1>} />
    </Routes>
  </BrowserRouter>;
}
```

<a id="r7-6"></a>
### Routes and Route

**Simplest Definition:** `Routes` selects a matching route branch, and `Route` describes a path and its associated UI.

**How to Explain in an Interview:** In Declarative mode I place Route definitions under Routes so React Router can choose the best matching branch. Modern routing ranks patterns, so a specific static path such as new takes precedence over a dynamic identifier in the same position. Nested definitions represent a route hierarchy, not automatic visual nesting; the parent must render an Outlet. I do not treat Route as a general component to render anywhere, and I avoid relying on old Switch or exact examples from React Router v5.

**Real-World Analogy or Example:** A directory distinguishes the special New Project desk from project folders whose names happen to occupy the same URL level.

**Implementation Details:** v7 Declarative mode, with an explicit wildcard and a static route next to a dynamic route.

```jsx
import { BrowserRouter, Routes, Route, useParams } from "react-router";

function Project() {
  const { projectId } = useParams();
  return <h1>Project {projectId}</h1>;
}
export default function ProjectRoutes() {
  return <BrowserRouter><Routes>
    <Route path="/projects/new" element={<h1>Create project</h1>} />
    <Route path="/projects/:projectId" element={<Project />} />
    <Route path="*" element={<h1>Not found</h1>} />
  </Routes></BrowserRouter>;
}
```

<a id="r7-7"></a>
### Link

**Simplest Definition:** `Link` renders an anchor that performs eligible internal navigation through the router.

**How to Explain in an Interview:** I use Link for navigation and a button for actions. A Link exposes a real href, preserving accessibility, copy-link behavior, and opening in another tab. React Router intercepts appropriate same-tab internal clicks instead of reloading the document. External destinations usually use ordinary anchors. Relative links can be convenient within a route hierarchy, but I check whether route-relative or path-relative behavior matches the requirement. I avoid replacing every link with an onClick and useNavigate, because that discards useful browser semantics.

**Real-World Analogy or Example:** A chapter reference is an address readers can copy, bookmark, or open separately rather than an anonymous command.

**Implementation Details:** v7 Declarative component; mount under a router. Encode untrusted path-segment data.

```jsx
import { Link } from "react-router";

export default function BookLinks({ book }) {
  return <nav aria-label="Book links">
    <Link to={`/books/${encodeURIComponent(book.id)}`}>Read {book.title}</Link>
    {" "}
    <a href="https://react.dev" target="_blank" rel="noreferrer">React documentation</a>
  </nav>;
}
```

<a id="r7-8"></a>
### NavLink

**Simplest Definition:** `NavLink` is a Link that exposes route-active state for navigation styling and semantics.

**How to Explain in an Interview:** NavLink is useful for menus where users need to know their current section. It can calculate class names or content from isActive and automatically marks the active link with aria-current. The end option controls whether descendant paths also count as a match, which matters for section links. Data and Framework modes can additionally expose pending navigation state; Declarative mode does not provide that pending lifecycle. I keep active styling distinguishable without relying only on color so navigation remains understandable to more users.

**Real-World Analogy or Example:** A shopping mall directory highlights the current floor while still showing paths to other floors.

**Implementation Details:** v7; this active-only example works in Declarative mode. Mount beneath a router.

```jsx
import { NavLink } from "react-router";

export default function Menu() {
  return <nav aria-label="Main">
    {[
      { to: "/notes", title: "Notes", end: true },
      { to: "/practice", title: "Practice", end: false }
    ].map(item => <NavLink key={item.to} to={item.to} end={item.end}
      style={({ isActive }) => ({
        fontWeight: isActive ? "bold" : "normal",
        textDecoration: isActive ? "underline" : "none",
        marginRight: 12
      })}>{item.title}</NavLink>)}
  </nav>;
}
```

---

<a id="r7-9"></a>
## 7.2 Navigation

**Simplest Definition:** Navigation APIs read and update the current path, history entry, route parameters, and query string.

**How to Explain in an Interview:** I distinguish navigation destinations from the state encoded in them. Path parameters usually identify a resource, query parameters express shareable filters, and location state can hold temporary per-navigation context. Links are the default for user-directed navigation, while useNavigate handles imperative flows. Reading a parameter does not validate it or authorize access to the resource. I preserve unrelated query values when changing one filter and deliberately choose whether an update should push a history entry or replace the current one.

**Real-World Analogy or Example:** A library address identifies the shelf, query parameters describe the selected catalog filters, and history remembers the route taken there.

**Implementation Details:** v7, both modes; this filter preserves other query parameters and replaces transient edits.

```jsx
import { useSearchParams } from "react-router";

export default function SortControl() {
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort") === "rating" ? "rating" : "name";
  return <select aria-label="Sort" value={sort} onChange={e => {
    const next = new URLSearchParams(params);
    next.set("sort", e.currentTarget.value);
    setParams(next, { replace: true });
  }}>
    <option value="name">Name</option><option value="rating">Rating</option>
  </select>;
}
```

<a id="r7-10"></a>
### useNavigate()

**Simplest Definition:** `useNavigate` returns a function for programmatic location changes or movement through history.

**How to Explain in an Interview:** I use useNavigate when navigation follows application logic rather than an ordinary link click. For example, closing a dismissed onboarding screen may replace the current entry so Back does not immediately reopen it. I prefer redirect from a Data router loader or action when navigation is part of data handling. navigate with a negative delta assumes a useful prior history entry, which may not exist on a direct visit. In v7 its return type and function stability differ between Declarative and Data or Framework modes.

**Real-World Analogy or Example:** After dismissing a welcome checkpoint, the application sends the visitor to the desk without leaving the checkpoint as the next Back destination.

**Implementation Details:** v7 both modes; Data/Framework navigate can return a completion promise, whereas Declarative navigation returns void.

```jsx
import { useNavigate } from "react-router";

export default function Welcome() {
  const navigate = useNavigate();
  return <section>
    <h1>Welcome</h1>
    <button onClick={() => navigate("/dashboard", { replace: true })}>
      Continue to dashboard
    </button>
  </section>;
}
```

<a id="r7-11"></a>
### useParams()

**Simplest Definition:** `useParams` reads the matched dynamic segments from the current route branch.

**How to Explain in an Interview:** A path such as projects slash projectId captures part of the URL as a string parameter. useParams gives the component access to that matched value, including inherited parameters from parent routes. I validate the format before using it as a numeric ID or other constrained identifier, and I handle missing values when the component can be mounted in another route. A valid-looking identifier is still untrusted input. The backend must enforce access to the requested resource independently of the client route.

**Real-World Analogy or Example:** A room number on a visitor's directions identifies the requested room but does not prove the visitor has permission to enter.

**Implementation Details:** v7 both modes; mount at `/projects/:projectId`. Format checks are not authorization.

```jsx
import { useParams } from "react-router";

export default function ProjectHeading() {
  const { projectId } = useParams();
  if (!projectId || !/^[1-9]\d{0,8}$/.test(projectId)) {
    return <p role="alert">Invalid project identifier.</p>;
  }
  const id = Number(projectId);
  return <h1>Project {id}</h1>;
}
```

<a id="r7-12"></a>
### useLocation()

**Simplest Definition:** `useLocation` returns the router's current location, including pathname, search, hash, and navigation state.

**How to Explain in an Interview:** I use useLocation when behavior depends on the complete current location rather than one route parameter. Its pathname identifies the path, search contains the query string, and hash identifies a fragment. Navigation state can carry temporary UI context but is not encoded in a shareable URL and must not be required for direct visits. It is also not a secure channel for secrets. For page analytics I use a real effect tied to the intended location fields instead of reporting during rendering.

**Real-World Analogy or Example:** A map coordinate describes the current destination, while a sticky note can remember which list brought the visitor there.

**Implementation Details:** v7 both modes; allowlist return destinations rather than blindly trusting location state.

```jsx
import { Link, useLocation } from "react-router";

export default function DetailNavigation() {
  const location = useLocation();
  const from = location.state?.from;
  const backTo = from === "/favorites" ? "/favorites" : "/books";
  return <aside>
    <p>Current page: {location.pathname}</p>
    <Link to={backTo}>Back to list</Link>
  </aside>;
}
```

<a id="r7-13"></a>
### Query Parameters

**Simplest Definition:** Query parameters encode URL-based options such as filters, sorting, and pagination after `?`.

**How to Explain in an Interview:** I put shareable browsing state in the query string so refresh, bookmarks, and browser history reproduce the same view. useSearchParams provides URLSearchParams and a setter that performs navigation. Values are strings and can repeat, so I validate and normalize them before use. When editing one value, I copy and preserve unrelated parameters rather than replacing the entire query unintentionally. Replacing the current history entry can suit rapid typing, while explicit pagination often deserves a new entry so Back restores the previous page.

**Real-World Analogy or Example:** A catalog bookmark includes both the subject and the page number, not merely the catalog's home address.

**Implementation Details:** v7 both modes; clamp and validate before rendering or requesting a page.

```jsx
import { useSearchParams } from "react-router";

export default function Pager() {
  const [params, setParams] = useSearchParams();
  const raw = Number(params.get("page") ?? "1");
  const page = Number.isSafeInteger(raw) && raw >= 1 && raw <= 100 ? raw : 1;
  function nextPage() {
    const next = new URLSearchParams(params);
    next.set("page", String(Math.min(page + 1, 100)));
    setParams(next);
  }
  return <button disabled={page === 100} onClick={nextPage}>Page {page}: next</button>;
}
```

<a id="r7-14"></a>
### Dynamic Routes

**Simplest Definition:** Dynamic routes match variable path segments and expose their values as parameters.

**How to Explain in an Interview:** A dynamic segment lets one route describe many resource pages rather than generating a separate route definition for every record. I choose meaningful segment names and encode values when building links. Matching a segment only identifies the requested view; loaders or components still need to handle malformed IDs, missing resources, and authorization failures. Static sibling routes can coexist with dynamic routes and are ranked by specificity in modern React Router. If a parameter changes without changing component identity, local state may persist unless I deliberately reset it.

**Real-World Analogy or Example:** One hotel-floor plan serves every room number, but each requested room still needs its own lookup and access check.

**Implementation Details:** v7 Declarative mode; changing product IDs reuses the matched component identity unless a deliberate key changes it.

```jsx
import { BrowserRouter, Routes, Route, Link, useParams } from "react-router";

const products = { tea: "Green tea", coffee: "Filter coffee" };
function Product() {
  const { productId } = useParams();
  const name = Object.hasOwn(products, productId) ? products[productId] : null;
  return name ? <h1>{name}</h1> : <h1>Product not found</h1>;
}
export default function Shop() {
  return <BrowserRouter>
    <Link to="/products/tea">Tea</Link>
    <Routes><Route path="/products/:productId" element={<Product />} /></Routes>
  </BrowserRouter>;
}
```

<a id="r7-15"></a>
### Nested Routes

**Simplest Definition:** Nested routes express parent-child route relationships and render children through the parent's `Outlet`.

**How to Explain in an Interview:** Nested routing lets URL structure and persistent UI structure align. A project page can keep its header and tabs while its overview or settings child changes. Child paths are usually relative to the parent, and an index child handles the parent's exact URL. The parent's Outlet is the insertion point for the matched child; configuration alone does not display it. I use nesting for genuine layout or data ownership, not merely to make a route file appear organized without a corresponding application relationship.

**Real-World Analogy or Example:** A project workspace keeps the same room and noticeboard while visitors switch between its overview and settings desks.

**Implementation Details:** v7 Declarative mode; the index child's URL is `/projects/:projectId`.

```jsx
import { BrowserRouter, Routes, Route, Outlet, Link, useParams } from "react-router";

function ProjectLayout() {
  const { projectId } = useParams();
  return <section><h1>Project {projectId}</h1>
    <Link to=".">Overview</Link> <Link to="settings">Settings</Link>
    <Outlet />
  </section>;
}
export default function Projects() {
  return <BrowserRouter><Routes>
    <Route path="/projects/:projectId" element={<ProjectLayout />}>
      <Route index element={<p>Project overview</p>} />
      <Route path="settings" element={<p>Project settings</p>} />
    </Route>
  </Routes></BrowserRouter>;
}
```

---

<a id="r7-16"></a>
## 7.3 Advanced Routing

**Simplest Definition:** Advanced routing coordinates route data, mutations, loading boundaries, recovery, and access-aware presentation.

**How to Explain in an Interview:** In Data mode I treat navigation as a coordinated workflow rather than rendering a component that starts all its requests afterward. Loaders read route data, actions process mutations, and navigation state describes pending work. Error routes handle failed route work at meaningful boundaries. Lazy route modules reduce initial code cost, while layout routes preserve shared structure. Authentication can influence redirects and presentation, but it never becomes a client-only security boundary. Server endpoints must authenticate and authorize every sensitive read or mutation regardless of route configuration.

**Real-World Analogy or Example:** A travel itinerary coordinates transport, entry checks, and contingency plans instead of merely printing destination names.

**Implementation Details:** v7 Data mode; the route boundary handles thrown loader failures. The fixture keeps this example offline.

```jsx
import { createBrowserRouter, Outlet, useLoaderData } from "react-router";
import { RouterProvider } from "react-router/dom";

function Layout() { return <main><h1>Study center</h1><Outlet /></main>; }
function Schedule() {
  const { next } = useLoaderData();
  return <p>Next session: {next}</p>;
}
const router = createBrowserRouter([{
  path: "/", Component: Layout, errorElement: <p role="alert">Unable to open this page.</p>,
  children: [{ index: true, loader: () => ({ next: "Hooks review" }), Component: Schedule }]
}]);
export default function App() { return <RouterProvider router={router} />; }
```

<a id="r7-17"></a>
### Protected Routes

**Simplest Definition:** A protected route gate changes client presentation or redirects according to session status.

**How to Explain in an Interview:** A route guard is a user-experience feature, not an authorization boundary. Anyone can modify client code or call the API directly, so the server must check identity and permissions on every protected operation. I represent session loading separately from unauthenticated status to avoid redirect flicker. A guarded layout can render an Outlet for authenticated users and redirect others. Nested Data loaders may run in parallel, so a parent's check does not automatically prevent a child's request; each sensitive server endpoint must enforce access itself.

**Real-World Analogy or Example:** A sign directs visitors toward reception, but the actual locked door and identity check are enforced by the building.

**Implementation Details:** v7 Declarative mode; `session` is an injected `{status}` object from real session logic. UI-only fixture: no authentication mechanism is claimed.

```jsx
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router";

function SessionGate({ session }) {
  if (session.status === "loading") return <p role="status">Checking session…</p>;
  if (session.status !== "authenticated") return <Navigate to="/login" replace />;
  return <Outlet />;
}
export default function AccountRoutes({ session }) {
  return <BrowserRouter><Routes>
    <Route path="/login" element={<h1>Sign in</h1>} />
    <Route element={<SessionGate session={session} />}>
      <Route path="/account" element={<h1>Your account</h1>} />
    </Route>
  </Routes></BrowserRouter>;
}
```

<a id="r7-18"></a>
### Lazy Loaded Routes

**Simplest Definition:** Lazy routes defer downloading route-specific JavaScript until that route is needed.

**How to Explain in an Interview:** Code splitting reduces the initial bundle but introduces a loading and potential failure point on navigation. In Data mode route.lazy loads route implementation details such as Component, loader, or ErrorBoundary, while matching properties like path and children must be known up front. Declarative mode commonly uses React.lazy and Suspense instead. I avoid recreating lazy component definitions during rendering and consider prefetching for likely destinations. A lazy module's loader may start only after its code loads, so splitting strategy can create or avoid request waterfalls.

**Real-World Analogy or Example:** A reference library retrieves a specialist volume only when someone enters that subject area.

**Implementation Details:** v7 Data mode, two companion modules. A bundler must support dynamic imports; the module exports named route properties, not just a default component.

```jsx
// app.jsx
import { createBrowserRouter, Link, Outlet } from "react-router";
import { RouterProvider } from "react-router/dom";
function Shell() {
  return <><Link to="/reports">Reports</Link><Outlet /></>;
}
const router = createBrowserRouter([{
  Component: Shell,
  errorElement: <p role="alert">Route could not load.</p>,
  children: [
    { path: "/", element: <h1>Home</h1> },
    { path: "/reports", lazy: () => import("./reports-route") }
  ]
}]);
export default function App() { return <RouterProvider router={router} />; }

// reports-route.jsx
export function Component() {
  return <h1>Reports workspace</h1>;
}
```

<a id="r7-19"></a>
### Layout Routes

**Simplest Definition:** A layout route wraps child routes in shared UI, optionally without adding a URL segment.

**How to Explain in an Interview:** A layout route gives several pages a common shell such as navigation, a sidebar, or session-aware presentation. A pathless route adds nesting without changing the address. Its Outlet displays the currently matched child, and the shared layout can remain mounted while children change. That persistence is useful for local sidebar state but also means I should not assume the layout resets on every navigation. I distinguish layout routes from path-prefix routes that organize URLs without rendering their own component.

**Real-World Analogy or Example:** Several offices share one lobby even though the lobby does not add another part to each office's postal address.

**Implementation Details:** v7 Declarative mode; the pathless parent adds UI, not `/layout` to the URL.

```jsx
import { BrowserRouter, Routes, Route, Outlet, NavLink } from "react-router";

function WorkspaceLayout() {
  return <div>
    <aside><NavLink to="/notes">Notes</NavLink> <NavLink to="/tests">Tests</NavLink></aside>
    <main><Outlet /></main>
  </div>;
}
export default function Workspace() {
  return <BrowserRouter><Routes>
    <Route element={<WorkspaceLayout />}>
      <Route path="/notes" element={<h1>Notes</h1>} />
      <Route path="/tests" element={<h1>Practice tests</h1>} />
    </Route>
  </Routes></BrowserRouter>;
}
```

<a id="r7-20"></a>
### Route Loaders

**Simplest Definition:** A Data router loader reads the data needed by a matched route before that navigation completes.

**How to Explain in an Interview:** Loaders move route data requirements out of component effects and into the navigation lifecycle. They receive parameters and a Request, whose signal I forward to fetch so obsolete navigation work can be canceled. I check HTTP status, validate identifiers, and throw appropriate route errors rather than pretending every response is successful. Client Data mode loaders run in the browser; Framework mode can provide server loader behavior, so I never put secrets in a browser loader. Backend authorization remains mandatory even when a loader redirects unauthenticated users.

**Real-World Analogy or Example:** A meeting coordinator retrieves the right project folder before admitting visitors to that project's screen.

**Implementation Details:** v7 Data mode; assumes same-origin `/api/projects/:id` returns `{name}` and enforces authorization. API schema validation should be added for untrusted payloads.

```jsx
import { createBrowserRouter, useLoaderData } from "react-router";
import { RouterProvider } from "react-router/dom";

async function projectLoader({ params, request }) {
  if (!/^[1-9]\d{0,8}$/.test(params.projectId ?? "")) {
    throw new Response("Invalid identifier", { status: 400 });
  }
  const response = await fetch(`/api/projects/${params.projectId}`, { signal: request.signal });
  if (!response.ok) throw new Response("Project unavailable", { status: response.status });
  return response.json();
}
function Project() {
  const project = useLoaderData();
  return <h1>{project.name}</h1>;
}
const router = createBrowserRouter([{
  path: "/projects/:projectId", loader: projectLoader, Component: Project,
  errorElement: <p role="alert">Could not load this project.</p>
}]);
export default function App() { return <RouterProvider router={router} />; }
```

<a id="r7-21"></a>
### Route Actions

**Simplest Definition:** A Data router action handles a route mutation submitted through router forms or submission APIs.

**How to Explain in an Interview:** Route actions coordinate mutations with navigation, pending UI, validation feedback, and subsequent loader revalidation. A router Form with a non-GET method submits to an action instead of relying on an ordinary component effect. Expected validation failures can return structured data, while success can redirect to a canonical page. A client action is still browser code and must call a real protected backend. It cannot safely contain secrets or replace server-side validation, authorization, duplicate-request protection, or CSRF defenses appropriate to the authentication model.

**Real-World Analogy or Example:** A records desk validates a submitted change, updates the actual registry, and then directs the visitor to the updated record.

**Implementation Details:** v7 Data mode. Same-origin API must validate, authorize, and apply CSRF protections. Illustrates `data()` for validation status and `redirect()` after a checked response.

```jsx
import {
  createBrowserRouter, Form, useActionData, data, redirect
} from "react-router";
import { RouterProvider } from "react-router/dom";

async function createNote({ request }) {
  const fields = await request.formData();
  const title = String(fields.get("title") ?? "").trim();
  if (title.length < 3) return data({ error: "Use at least three characters." }, { status: 400 });
  const response = await fetch("/api/notes", {
    method: "POST", body: JSON.stringify({ title }),
    headers: { "Content-Type": "application/json" }, signal: request.signal
  });
  if (!response.ok) throw new Response("Save failed", { status: response.status });
  return redirect("/notes");
}
function NewNote() {
  const result = useActionData();
  return <Form method="post">
    <input name="title" aria-label="Title" required minLength={3} />
    {result?.error && <p role="alert">{result.error}</p>}
    <button>Create note</button>
  </Form>;
}
const router = createBrowserRouter([
  { path: "/notes/new", Component: NewNote, action: createNote,
    errorElement: <p role="alert">Unable to save the note.</p> },
  { path: "/notes", element: <h1>Notes</h1> }
]);
export default function App() { return <RouterProvider router={router} />; }
```

<a id="r7-22"></a>
### Error Routes

**Simplest Definition:** Data route error boundaries render recovery UI when route rendering, loaders, or actions fail.

**How to Explain in an Interview:** A route error boundary catches failures associated with a matching route branch and prevents unrelated layout regions from disappearing unnecessarily. useRouteError reads the failure, and isRouteErrorResponse distinguishes expected response-style errors such as a missing record from unexpected exceptions. Errors bubble to the nearest configured boundary, so placement defines the recovery area. I show safe user-facing messages rather than raw stacks or backend details. A wildcard not-found route and an error boundary solve different problems: unmatched paths versus failed work on a matched path.

**Real-World Analogy or Example:** One unavailable department posts a local closure notice without closing the entire public building.

**Implementation Details:** v7 Data mode; this offline example deliberately throws a 404 and leaves the parent header mounted.

```jsx
import {
  createBrowserRouter, Outlet, useRouteError, isRouteErrorResponse
} from "react-router";
import { RouterProvider } from "react-router/dom";

function Shell() { return <main><h1>Library</h1><Outlet /></main>; }
function BookError() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return <p role="alert">{missing ? "Book not found." : "Unable to open this book."}</p>;
}
const router = createBrowserRouter([{
  Component: Shell, children: [{
    path: "/books/:bookId",
    loader() { throw new Response("Not found", { status: 404 }); },
    element: <p>Book details</p>, ErrorBoundary: BookError
  }]
}]);
export default function App() { return <RouterProvider router={router} />; }
```

<a id="r7-23"></a>
### Navigation States

**Simplest Definition:** Data router navigation state reports whether route navigation is idle, submitting, or loading.

**How to Explain in an Interview:** useNavigation exposes the router's pending navigation so I can communicate work without inventing a separate boolean for every page change. A mutation can progress from submitting to loading while loaders revalidate, then return to idle. I distinguish that global navigation from independent useFetcher operations, which have their own states. Declarative BrowserRouter does not provide this Data lifecycle. I disable only the relevant controls where possible, keep existing content useful, and make progress indicators accessible instead of replacing the entire interface unnecessarily.

**Real-World Analogy or Example:** A service desk first accepts a form, then retrieves the updated record, with a different status for each stage.

**Implementation Details:** v7 Data mode; mount this layout in `createBrowserRouter` with child routes. The state applies to router navigation, not arbitrary fetch calls or React form actions.

```jsx
import { Form, Outlet, useNavigation } from "react-router";

export default function SearchLayout() {
  const navigation = useNavigation();
  const pending = navigation.state !== "idle";
  const message = navigation.state === "submitting" ? "Submitting…" :
    navigation.state === "loading" ? "Loading page…" : "";
  return <>
    <Form method="get" action="/search">
      <input name="q" aria-label="Search notes" />
      <button>Search</button>
    </Form>
    <p role="status">{message}</p>
    <main aria-busy={pending}><Outlet /></main>
  </>;
}
```
