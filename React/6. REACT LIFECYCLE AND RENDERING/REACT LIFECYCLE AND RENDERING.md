Notes are prepared by Harshal Dhake

<pre>
<a href="#r6">6. REACT LIFECYCLE AND RENDERING</a>
│   │
│   ├── <a href="#r6-1">6.1 Component Lifecycle</a>
│   │   ├── <a href="#r6-2">Mounting</a>
│   │   ├── <a href="#r6-3">Updating</a>
│   │   ├── <a href="#r6-4">Unmounting</a>
│   │   └── <a href="#r6-5">Effect Cleanup</a>
│   │
│   ├── <a href="#r6-6">6.2 Rendering</a>
│   │   ├── <a href="#r6-7">Initial Render</a>
│   │   ├── <a href="#r6-8">Re-rendering</a>
│   │   ├── <a href="#r6-9">Render vs Commit</a>
│   │   ├── <a href="#r6-10">Reconciliation</a>
│   │   ├── <a href="#r6-11">State Batching</a>
│   │   └── <a href="#r6-12">Strict Mode</a>
│   │
│   └── <a href="#r6-13">6.3 Advanced Rendering</a>
│       ├── <a href="#r6-14">Concurrent Rendering Concepts</a>
│       ├── <a href="#r6-15">Suspense</a>
│       ├── <a href="#r6-16">Error Boundaries</a>
│       ├── <a href="#r6-17">Portals</a>
│       └── <a href="#r6-18">React Compiler Concepts</a>
│
</pre>

<a id="r6"></a>
# 6. REACT LIFECYCLE AND RENDERING

**Simplest Definition:** Rendering calculates a UI description; lifecycle and commit behavior govern when components appear, change, and disappear.

**How to Explain in an Interview:** React rendering is not the same as writing to the DOM. A render computes a possible next tree, and a commit applies the chosen result. React can repeat or abandon render work, so rendering must stay pure. State is tied to component identity in the tree rather than to a function invocation. Effects synchronize committed UI with external systems and need cleanup. These distinctions explain why render-time requests, mutated props, and assumptions that every render becomes visible lead to fragile applications.

**Real-World Analogy or Example:** An architect can revise a plan many times; only an approved construction change alters the building.

**Implementation Details:** Examples target React 19+ with a JSX transform. They illustrate behavior rather than claiming an exact render count.

```jsx
import { useState } from "react";

export default function Temperature() {
  const [celsius, setCelsius] = useState(20);
  const fahrenheit = celsius * 9 / 5 + 32;
  return <section>
    <button onClick={() => setCelsius(c => c + 1)}>Warmer</button>
    <output>{celsius}°C / {fahrenheit}°F</output>
  </section>;
}
```

---

<a id="r6-1"></a>
## 6.1 Component Lifecycle

**Simplest Definition:** A component mounts, updates while its identity remains present, and unmounts when that identity is removed.

**How to Explain in an Interview:** Lifecycle describes a component's presence in the React tree, but I avoid mapping every class lifecycle method directly onto one effect. An effect has its own synchronization lifecycle: setup for current inputs, cleanup when those inputs change, and setup again. The component may remain mounted through many such cycles. When its type or key changes, React can replace its identity and reset state. Thinking in terms of synchronization and identity is clearer than assuming an empty-dependency effect means a globally one-time operation.

**Real-World Analogy or Example:** A visitor badge remains active during a visit, while its assigned meeting room can change several times.

**Implementation Details:** `subscribe(id, callback)` is a supplied function returning unsubscribe; changing the ID replaces only the subscription.

```jsx
import { useEffect, useState } from "react";

export default function Presence({ userId, subscribe }) {
  const [online, setOnline] = useState(false);
  useEffect(() => {
    setOnline(false);
    return subscribe(userId, setOnline);
  }, [userId, subscribe]);
  return <p>{userId}: {online ? "Online" : "Offline"}</p>;
}
```

<a id="r6-2"></a>
### Mounting

**Simplest Definition:** Mounting introduces a new component identity and commits its initial output.

**How to Explain in an Interview:** On mounting, React initializes hook state, computes the component tree, and commits the resulting DOM. DOM refs become available during commit, and effects synchronize afterward according to their effect type. I do not perform subscriptions or requests directly in the component body because an attempted render may never mount. Development Strict Mode intentionally repeats some initialization and effect work, so initializers must be pure and setup must be restartable. A component can mount again later after its old instance was removed.

**Real-World Analogy or Example:** Opening a temporary service desk creates its workspace and then connects its communication equipment.

**Implementation Details:** Focusing is commit-dependent and the effect performs no subscription requiring cleanup.

```jsx
import { useEffect, useRef } from "react";

export default function NewTask({ focusOnMount = false }) {
  const input = useRef(null);
  useEffect(() => {
    if (focusOnMount) input.current?.focus();
  }, [focusOnMount]);
  return <label>New task <input ref={input} /></label>;
}
```

<a id="r6-3"></a>
### Updating

**Simplest Definition:** Updating recalculates a mounted component's output in response to changed state, props, or consumed context.

**How to Explain in an Interview:** An update does not normally destroy the component's state. React renders the same identity with new inputs and commits only necessary changes. Effects whose dependencies changed first clean up their previous synchronization and then establish the new one. A parent rerender can also rerender a child even when its visible output stays equal. I keep calculations pure and avoid copying props into state just to react to updates, because that creates a second source of truth and often an unnecessary additional render.

**Real-World Analogy or Example:** Updating a train's destination display changes the displayed route without replacing the entire train.

**Implementation Details:** This title synchronization follows the new prop and restores the previous external value during cleanup.

```jsx
import { useEffect } from "react";

export default function ProductPage({ product }) {
  useEffect(() => {
    const previous = document.title;
    document.title = product.name;
    return () => { document.title = previous; };
  }, [product.name]);
  return <h1>{product.name}</h1>;
}
```

<a id="r6-4"></a>
### Unmounting

**Simplest Definition:** Unmounting removes a component identity, discards its local state, and runs its effect cleanup.

**How to Explain in an Interview:** A component unmounts when its parent removes it or React replaces its identity through a different type or key. React clears its DOM refs and runs effect cleanup, so resources created by that instance should be released there. Returning null from the component itself is different: the component remains mounted and can retain state and active effects. I distinguish hiding from removal when designing expensive panels, because a visually absent component may still keep subscriptions, timers, or large in-memory data alive.

**Real-World Analogy or Example:** Closing a temporary store ends its utility contracts; merely switching off its sign does not.

**Implementation Details:** Hiding this child actually removes it, so the interval stops and a later mount starts from zero.

```jsx
import { useEffect, useState } from "react";

function Clock() {
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTicks(n => n + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return <output>{ticks}</output>;
}
export default function ClockPanel() {
  const [visible, setVisible] = useState(true);
  return <><button onClick={() => setVisible(v => !v)}>Toggle clock</button>
    {visible && <Clock />}</>;
}
```

<a id="r6-5"></a>
### Effect Cleanup

**Simplest Definition:** Cleanup releases or invalidates work created by a specific effect setup.

**How to Explain in an Interview:** Cleanup is not just an unmount callback. React also runs it before an effect resynchronizes after a dependency changes. Each cleanup closes over the old setup's inputs, which makes it the right place to disconnect the old resource. For asynchronous work I may both abort the operation and prevent obsolete completion from updating current UI. Cleanup should be symmetric with setup and safe under development restarts. I do not use it to submit business transactions because cleanup can occur for reasons unrelated to user intent.

**Real-World Analogy or Example:** Switching radio stations disconnects the old channel before listening to the new one.

**Implementation Details:** Each setup closes its own browser channel; the browser must support `BroadcastChannel`.

```jsx
import { useEffect, useState } from "react";

export default function ChannelMessages({ channelName }) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    const channel = new BroadcastChannel(channelName);
    channel.onmessage = event => {
      if (typeof event.data === "string") setMessage(event.data);
    };
    return () => channel.close();
  }, [channelName]);
  return <output>{message}</output>;
}
```

---

<a id="r6-6"></a>
## 6.2 Rendering

**Simplest Definition:** Rendering calls components to compute the React element tree for current inputs.

**How to Explain in an Interview:** A render is a calculation, not proof that the screen changed. React may call a component because its state, parent, or consumed context changed, then discover that little or no DOM work is needed. Render code should not mutate props, subscribe to services, or make externally visible changes. I distinguish the cost of calculating elements from the cost of committing DOM updates and painting. Profiling helps identify which phase is expensive before I add memoization or restructure state ownership.

**Real-World Analogy or Example:** Recalculating a spreadsheet can produce the same displayed cell values even though formulas were evaluated again.

**Implementation Details:** A local copy can be sorted during rendering without mutating the prop.

```jsx
export default function Leaderboard({ players }) {
  const ordered = [...players].sort((a, b) => b.score - a.score);
  return <ol>{ordered.map(player =>
    <li key={player.id}>{player.name}: {player.score}</li>)}</ol>;
}
```

<a id="r6-7"></a>
### Initial Render

**Simplest Definition:** The initial render computes the first UI tree for a root or newly mounted subtree.

**How to Explain in an Interview:** For a client-only application I create a root in an existing DOM container and ask it to render the application. React initializes state and eventually commits the first visible result. If the container contains server-rendered React markup, I use hydrateRoot instead so React attaches behavior to that matching HTML. Hydration is not an excuse for different server and client output. I avoid reading browser-only changing values during a server render and provide deterministic initial content for fields that depend on the client.

**Real-World Analogy or Example:** A client root constructs a new display, while hydration activates an already printed but matching display.

**Implementation Details:** Client entry point; HTML must contain `<div id="root"></div>`. Use one root for this application.

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function App() {
  return <main><h1>Study dashboard</h1></main>;
}
const container = document.getElementById("root");
if (!container) throw new Error("Missing root container");
createRoot(container).render(<StrictMode><App /></StrictMode>);
```

<a id="r6-8"></a>
### Re-rendering

**Simplest Definition:** Re-rendering recomputes an existing component's output without necessarily remounting it or changing its DOM.

**How to Explain in an Interview:** A component can rerender because its state changed, its parent rendered, or a context it consumes changed. That is normal React behavior, not automatically a performance defect. State remains attached to a matching identity across those renders. React.memo can sometimes skip a parent-driven render when props compare equal, but it does not block the component's own state or context updates and is not a semantic guarantee. I first localize frequently changing state and measure expensive subtrees before adding caching.

**Real-World Analogy or Example:** A meeting agenda can be reviewed again without resetting every participant's handwritten notes.

**Implementation Details:** The expensive report receives stable props; typing remains local to the sibling input component.

```jsx
import { useState } from "react";

function Notes() {
  const [text, setText] = useState("");
  return <input aria-label="Notes" value={text}
    onChange={e => setText(e.currentTarget.value)} />;
}
function Report({ title }) {
  return <article><h2>{title}</h2><p>Quarterly figures</p></article>;
}
export default function Dashboard() {
  return <><Notes /><Report title="Sales" /></>;
}
```

<a id="r6-9"></a>
### Render vs Commit

**Simplest Definition:** Render calculates a possible tree; commit applies the selected tree's changes to the host environment.

**How to Explain in an Interview:** During render, React calls components and compares element descriptions. That phase must remain pure because React may interrupt, repeat, or discard the work. During commit, React applies DOM updates and attaches refs; layout effects can then measure the updated DOM before paint. Passive effects synchronize afterward, though their timing relative to paint depends on circumstances. I never use render-time console counts as exact proof of committed user-visible updates. The React Profiler is better suited to investigating committed rendering performance.

**Real-World Analogy or Example:** Editing a draft invoice is different from publishing the approved invoice to the customer.

**Implementation Details:** The DOM mutation is external synchronization, not part of the render calculation.

```jsx
import { useEffect, useState } from "react";

export default function CartTitle() {
  const [count, setCount] = useState(0);
  const title = `Cart (${count})`;
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => { document.title = previous; };
  }, [title]);
  return <button onClick={() => setCount(c => c + 1)}>{title}</button>;
}
```

<a id="r6-10"></a>
### Reconciliation

**Simplest Definition:** Reconciliation determines which previous element identities can be reused for a newly rendered tree.

**How to Explain in an Interview:** React compares the new element tree with the previous one using component type, position, and keys. Matching identities preserve state; changing a type or key can replace the subtree and reset it. Keys are scoped to siblings and should come from stable domain data. Reconciliation is a practical heuristic, not a promise of the mathematically smallest possible DOM edit sequence. I use identity deliberately for editable rows and record-specific forms rather than trying to preserve or reset state through incidental markup changes.

**Real-World Analogy or Example:** A separate customer folder prevents one customer's unfinished application from becoming another customer's draft.

**Implementation Details:** Changing `customer.id` intentionally remounts the form and resets its input state.

```jsx
import { useState } from "react";

function CustomerForm({ customer }) {
  const [name, setName] = useState(customer.name);
  return <label>Name <input value={name}
    onChange={e => setName(e.currentTarget.value)} /></label>;
}
export default function CustomerEditor({ customer }) {
  return <CustomerForm key={customer.id} customer={customer} />;
}
```

<a id="r6-11"></a>
### State Batching

**Simplest Definition:** Batching groups multiple queued updates so React can process them together instead of committing each separately.

**How to Explain in an Interview:** React batches state updates to avoid unnecessary intermediate rendering. Modern roots support automatic batching in common asynchronous contexts as well as React event handlers. Batching does not change the snapshot a handler captured, so repeated replacements based on the same variable can overwrite each other. Functional updaters compose queued changes correctly. I do not depend on an exact render count or expect await on a setter to wait for the DOM. Separate intentional user events are still handled as distinct interactions.

**Real-World Analogy or Example:** A cashier applies several line-item edits before printing one revised receipt rather than printing after each edit.

**Implementation Details:** Functional updaters yield three increments even when processed in one batch.

```jsx
import { useState } from "react";

export default function BatchCounter() {
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState("");
  function addThree() {
    setCount(c => c + 1);
    setCount(c => c + 1);
    setCount(c => c + 1);
    setMessage("Added three");
  }
  return <><button onClick={addThree}>{count}</button><p>{message}</p></>;
}
```

<a id="r6-12"></a>
### Strict Mode

**Simplest Definition:** Strict Mode enables development checks that reveal impure rendering and missing cleanup.

**How to Explain in an Interview:** Strict Mode is a development aid, not a production feature that deliberately duplicates user actions. It can call render-related functions again, rerun effect setup and cleanup, and repeat ref callbacks to expose assumptions that break under restarts. I fix the underlying mutation or missing cleanup instead of removing Strict Mode or adding a ref that hides the second setup. Checks depend on where Strict Mode is placed; root-level checks model additional effect cycles. Correct code should leave the same useful external state after these probes.

**Real-World Analogy or Example:** An emergency drill reconnects equipment to verify that unplugging and reconnecting does not duplicate its subscriptions.

**Implementation Details:** The listener is safely removable during a development restart.

```jsx
import { StrictMode, useEffect, useState } from "react";

function PointerPosition() {
  const [x, setX] = useState(0);
  useEffect(() => {
    const move = event => setX(event.clientX);
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return <output>X: {x}</output>;
}
export default function App() {
  return <StrictMode><PointerPosition /></StrictMode>;
}
```

---

<a id="r6-13"></a>
## 6.3 Advanced Rendering

**Simplest Definition:** Advanced rendering tools coordinate interrupted work, asynchronous content, errors, alternate DOM placement, and compile-time optimizations.

**How to Explain in an Interview:** I separate responsiveness, loading, failure recovery, and computation cost because each has a different React tool. Concurrent scheduling can interrupt nonurgent rendering, Suspense coordinates supported pending resources, and error boundaries contain rendering failures. Portals change DOM placement without changing React ancestry. The React Compiler can reduce repeated work when explicitly integrated into the build. None of these features removes the need for pure components, stable data identity, or explicit error handling at network and server boundaries.

**Real-World Analogy or Example:** A dashboard can keep its navigation usable while one independently protected report is loading or has failed.

**Implementation Details:** `loadReport` must resolve to a module with a default React component; define lazy components outside rendering.

```jsx
import { lazy, Suspense } from "react";

export function createReportDashboard(loadReport) {
  const Report = lazy(loadReport);
  return function Dashboard() {
    return <main>
      <nav><a href="/">Home</a></nav>
      <Suspense fallback={<p role="status">Loading report code…</p>}>
        <Report />
      </Suspense>
    </main>;
  };
}
```

<a id="r6-14"></a>
### Concurrent Rendering Concepts

**Simplest Definition:** Concurrent rendering lets React prepare and interrupt nonurgent rendering without immediately replacing the visible UI.

**How to Explain in an Interview:** Concurrent rendering is scheduling, not automatic parallel execution of component JavaScript. React can pause or abandon work between units and prioritize urgent interactions before committing a complete result. Transitions and deferred values expose that distinction to application code. Because a render may never commit, side effects during rendering are unsafe. A single long synchronous calculation still blocks the main thread, so expensive computation may require algorithmic improvements, chunking, or a worker rather than assuming a transition can preempt any JavaScript instruction.

**Real-World Analogy or Example:** A receptionist pauses preparation of a long report to answer a visitor, then resumes without displaying half a report.

**Implementation Details:** `renderView` is a supplied pure renderer; input state itself is never transitioned.

```jsx
import { useState, useTransition } from "react";

export default function Workspace({ renderView }) {
  const [view, setView] = useState("summary");
  const [pending, startTransition] = useTransition();
  return <>
    <button onClick={() => startTransition(() => setView("details"))}>
      Show details
    </button>
    <section aria-busy={pending}>{renderView(view)}</section>
  </>;
}
```

<a id="r6-15"></a>
### Suspense

**Simplest Definition:** Suspense displays a fallback while a descendant reads a supported resource that is not ready.

**How to Explain in an Interview:** Suspense coordinates waiting for lazy component code or compatible data resources, including promises read with React 19's use API. It does not automatically detect an ordinary fetch started in an effect. Boundary placement controls whether an entire screen or just one region is replaced by a loading fallback. Promise rejection requires an error boundary, not a different Suspense fallback. I rely on a framework or stable resource cache because creating a new promise on every client render can repeatedly suspend instead of completing.

**Real-World Analogy or Example:** A reserved report panel displays a loading card without replacing the rest of the office dashboard.

**Implementation Details:** Caller supplies one stable promise resolving to `{total}`; wrap this region in an error boundary for rejection.

```jsx
import { Suspense, use } from "react";

function Revenue({ reportPromise }) {
  const report = use(reportPromise);
  return <output>Revenue: ${report.total}</output>;
}
export default function RevenuePanel({ reportPromise }) {
  return <section>
    <h2>Revenue</h2>
    <Suspense fallback={<p role="status">Loading revenue…</p>}>
      <Revenue reportPromise={reportPromise} />
    </Suspense>
  </section>;
}
```

<a id="r6-16"></a>
### Error Boundaries

**Simplest Definition:** An error boundary catches rendering-related errors in its descendant React tree and renders a fallback.

**How to Explain in an Interview:** Error boundaries prevent a failed subtree from taking down the entire interface. A class boundary uses getDerivedStateFromError for fallback state and componentDidCatch for reporting. It does not catch its own errors, ordinary event-handler failures, arbitrary asynchronous callbacks, or server rendering failures in the same way. Promise rejections read through use do reach a boundary during rendering. I place boundaries at meaningful recovery regions and make reset behavior explicit, because simply rerendering a boundary does not automatically clear its stored error.

**Real-World Analogy or Example:** A circuit breaker isolates one faulty appliance while keeping the rest of the building powered.

**Implementation Details:** `onError(error, info)` is an injected reporting callback; the boundary key can reset it for a different record.

```jsx
import { Component } from "react";

export class ReportBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error, info) {
    this.props.onError(error, info);
  }
  render() {
    if (this.state.failed) return <p role="alert">This report could not be displayed.</p>;
    return this.props.children;
  }
}
export function SafeReport({ reportId, onError, children }) {
  return <ReportBoundary key={reportId} onError={onError}>{children}</ReportBoundary>;
}
```

<a id="r6-17"></a>
### Portals

**Simplest Definition:** A portal renders children into another DOM container while preserving their React parent relationships.

**How to Explain in an Interview:** I use portals when DOM placement must escape a container's clipping or stacking context, such as a tooltip or overlay. Context and React event propagation still follow the React component tree, not the portal's physical DOM ancestry. A portal alone does not implement a modal: focus trapping, initial focus, focus restoration, dismissal, and background interaction need a deliberate accessible solution. The target must exist on the client, and replacing that target can recreate its portal content, so container identity should remain stable.

**Real-World Analogy or Example:** A shop's status sign is mounted in a shared lobby but remains controlled by that shop.

**Implementation Details:** Nonmodal status example; HTML provides a stable `<div id="status-root"></div>`. No dialog behavior is implied.

```jsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export default function GlobalStatus({ message }) {
  const [target, setTarget] = useState(null);
  useEffect(() => {
    const element = document.getElementById("status-root");
    if (!element) throw new Error("Missing status-root");
    setTarget(element);
  }, []);
  if (!target) return null;
  return createPortal(<p role="status">{message}</p>, target);
}
```

<a id="r6-18"></a>
### React Compiler Concepts

**Simplest Definition:** The React Compiler is build-time tooling that can automatically memoize eligible React code.

**How to Explain in an Interview:** The compiler analyzes components and hooks to reduce repeated calculations and unnecessary rendering while preserving React semantics. It must be integrated into the build; merely upgrading the React runtime does not mean every component is compiled. Code still needs pure rendering, immutable inputs, and correct hook usage. I keep existing manual memoization unless testing supports a change and avoid depending on caches for correctness. Compilation also does not fix a slow algorithm, large DOM, or network waterfall, so I still profile real user interactions.

**Real-World Analogy or Example:** A careful assistant reuses unchanged worksheet results but cannot rescue incorrect formulas or reduce an unnecessarily enormous dataset.

**Implementation Details:** A pure component is eligible input, not proof of compiler activation. This works correctly with or without compiler caching; confirm activation in the project's build integration and DevTools.

```jsx
export default function CartSummary({ items, currency = "USD" }) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const formatted = new Intl.NumberFormat("en", {
    style: "currency", currency
  }).format(total);
  return <section>
    <h2>Cart total</h2>
    <output>{formatted}</output>
  </section>;
}
```
