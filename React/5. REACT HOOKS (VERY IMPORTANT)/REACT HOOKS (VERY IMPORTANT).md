Notes are prepared by Harshal Dhake

<pre>
<a href="#r5">5. REACT HOOKS (VERY IMPORTANT)</a>
│   │
│   ├── <a href="#r5-1">5.1 Basic Hooks</a>
│   │   ├── <a href="#r5-2">useState()</a>
│   │   ├── <a href="#r5-3">useEffect()</a>
│   │   ├── <a href="#r5-4">useContext()</a>
│   │   ├── <a href="#r5-5">useRef()</a>
│   │   └── <a href="#r5-6">useId()</a>
│   │
│   ├── <a href="#r5-7">5.2 Intermediate Hooks</a>
│   │   ├── <a href="#r5-8">useReducer()</a>
│   │   ├── <a href="#r5-9">useMemo()</a>
│   │   ├── <a href="#r5-10">useCallback()</a>
│   │   ├── <a href="#r5-11">useLayoutEffect()</a>
│   │   ├── <a href="#r5-12">useImperativeHandle()</a>
│   │   └── <a href="#r5-13">useDebugValue()</a>
│   │
│   ├── <a href="#r5-14">5.3 Advanced Hooks</a>
│   │   ├── <a href="#r5-15">useTransition()</a>
│   │   ├── <a href="#r5-16">useDeferredValue()</a>
│   │   ├── <a href="#r5-17">useSyncExternalStore()</a>
│   │   ├── <a href="#r5-18">useInsertionEffect()</a>
│   │   ├── <a href="#r5-19">useOptimistic()</a>
│   │   ├── <a href="#r5-20">useActionState()</a>
│   │   └── <a href="#r5-21">use()</a>
│   │
│   ├── <a href="#r5-22">5.4 Custom Hooks</a>
│   │   ├── <a href="#r5-23">What are Custom Hooks?</a>
│   │   ├── <a href="#r5-24">Creating Custom Hooks</a>
│   │   ├── <a href="#r5-25">Reusing Stateful Logic</a>
│   │   ├── <a href="#r5-26">useFetch()</a>
│   │   ├── <a href="#r5-27">useDebounce()</a>
│   │   ├── <a href="#r5-28">useLocalStorage()</a>
│   │   └── <a href="#r5-29">Custom Hook Testing</a>
│   │
│   └── <a href="#r5-30">5.5 Hooks Best Practices</a>
│       ├── <a href="#r5-31">Rules of Hooks</a>
│       ├── <a href="#r5-32">Dependency Arrays</a>
│       ├── <a href="#r5-33">Effect Cleanup</a>
│       ├── <a href="#r5-34">Avoiding Infinite Loops</a>
│       ├── <a href="#r5-35">Avoiding Stale Closures</a>
│       └── <a href="#r5-36">When Not to Use useEffect()</a>
│
</pre>

<a id="r5"></a>
# 5. REACT HOOKS (VERY IMPORTANT)

**Simplest Definition:** Hooks let function components use React capabilities such as state, context, and synchronization.

**How to Explain in an Interview:** Hooks compose behavior inside function components without requiring classes. I choose a hook by the problem it solves rather than treating effects as a general lifecycle toolbox. State drives rendering, refs retain mutable nonvisual information, and effects synchronize external systems after a commit. Ordinary hooks depend on consistent call order, although React 19's use API has specific exceptions. Custom hooks share logic, not automatically shared state, and their names should reveal their purpose and reactive inputs.

**Real-World Analogy or Example:** A dashboard combines a stateful filter, a context-provided unit system, and an external browser subscription.

**Implementation Details:** Examples target React 19+ with JSX transform support; browser-only APIs belong in client code. Each example is independent unless explicitly linked.

```jsx
import { useState, useRef } from "react";

export default function Filter() {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  return <>
    <input ref={inputRef} value={query} aria-label="Filter"
      onChange={e => setQuery(e.currentTarget.value)} />
    <button onClick={() => inputRef.current?.focus()}>Focus filter</button>
    <output>{query}</output>
  </>;
}
```

---

<a id="r5-1"></a>
## 5.1 Basic Hooks

**Simplest Definition:** Basic hooks cover component memory, external synchronization, context, refs, and accessible IDs.

**How to Explain in an Interview:** I distinguish basic hooks by whether their values affect rendering and whether they communicate outside React. useState provides reactive memory, while useRef stores a mutable value without scheduling a render. useContext reads a shared provider value, and useId creates consistent accessibility identifiers. useEffect is specifically for synchronizing an external system, not for deriving ordinary values from state. Making those distinctions keeps data flow explicit and avoids unnecessary effects, duplicate state, and confusing updates that never reach the screen.

**Real-World Analogy or Example:** A labeled input needs a stable accessibility connection, reactive text, and optionally an imperative focus handle.

**Implementation Details:** The ID links label and control; it is not a list key.

```jsx
import { useId, useState } from "react";

export default function EmailField() {
  const id = useId();
  const [email, setEmail] = useState("");
  return <>
    <label htmlFor={id}>Email</label>
    <input id={id} type="email" value={email}
      onChange={e => setEmail(e.currentTarget.value)} />
  </>;
}
```

<a id="r5-2"></a>
### useState()

**Simplest Definition:** `useState` returns a render snapshot and a setter that queues its next value.

**How to Explain in an Interview:** I use useState for independent component data such as a selected tab or an editable draft. Calling its setter schedules an update but does not mutate the variable in the current handler. When the next value depends on previous state, I provide a pure functional updater. Objects are replaced rather than shallowly merged, unlike class setState. A lazy initializer can avoid recalculating expensive initial data on every render, but it must remain pure because development Strict Mode may invoke it twice.

**Real-World Analogy or Example:** A task list is a versioned notebook; adding a task creates a new list rather than changing the photographed page.

**Implementation Details:** The initializer and updater contain no side effects.

```jsx
import { useState } from "react";

export default function Counters() {
  const [counts, setCounts] = useState(() => ({ accepted: 0, rejected: 0 }));
  return <button onClick={() =>
    setCounts(previous => ({ ...previous, accepted: previous.accepted + 1 }))}>
    Accepted: {counts.accepted}
  </button>;
}
```

<a id="r5-3"></a>
### useEffect()

**Simplest Definition:** `useEffect` synchronizes a committed component with an external system.

**How to Explain in an Interview:** I use an effect for subscriptions, browser integrations, or other work that must stay synchronized with current props and state. Every reactive value read by its setup belongs in the dependency list. React runs cleanup before setup with changed dependencies and when the component unmounts. Effects run only on the client and are not guaranteed to run after paint in every interaction scenario. In development Strict Mode an extra setup and cleanup cycle checks that synchronization can safely restart.

**Real-World Analogy or Example:** Joining a radio channel requires leaving the old channel when its name changes.

**Implementation Details:** The browser listener is removed with the exact subscribed function.

```jsx
import { useEffect, useState } from "react";

export default function WindowWidth() {
  const [width, setWidth] = useState(null);
  useEffect(() => {
    const measure = () => setWidth(window.innerWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return <output>{width ?? "Measuring…"}</output>;
}
```

<a id="r5-4"></a>
### useContext()

**Simplest Definition:** `useContext` reads and subscribes to the nearest matching context provider above a component.

**How to Explain in an Interview:** Context carries values through a subtree without manually forwarding props at every level. The consumer reads the closest provider, and changes to that provider's value can rerender consumers even if they are memoized. I keep provider scope narrow and separate unrelated frequently changing concerns when necessary. The context default is a static fallback used only when no provider exists. Context transports a value; it is not automatically a complete state-management solution with selectors, caching, or independent persistence.

**Real-World Analogy or Example:** Every price label in a regional storefront reads the currency selected by that storefront's provider.

**Implementation Details:** React 19 permits `<Currency value="EUR">`; `.Provider` remains usable for older code.

```jsx
import { createContext, useContext } from "react";

const Currency = createContext("USD");
function Price({ amount }) {
  const currency = useContext(Currency);
  return <output>{new Intl.NumberFormat("en", {
    style: "currency", currency
  }).format(amount)}</output>;
}
export default function Store() {
  return <Currency value="EUR"><Price amount={19} /></Currency>;
}
```

<a id="r5-5"></a>
### useRef()

**Simplest Definition:** `useRef` returns a stable object whose mutable `current` property does not trigger rendering.

**How to Explain in an Interview:** I use a ref for a DOM node or a mutable handle such as a timer ID that does not itself determine the UI. The ref object stays stable across renders, but changing current will not update the screen. If a value must appear in rendered output, it usually belongs in state instead. I avoid reading or writing refs during rendering except predictable initialization patterns, because renders must remain pure and can be restarted. DOM refs become available during commit, not initial render.

**Real-World Analogy or Example:** A ref is a stored remote control for focusing an input, not the input's visible text.

**Implementation Details:** Access the DOM only in the user interaction.

```jsx
import { useRef } from "react";

export default function SearchBox() {
  const input = useRef(null);
  return <>
    <input ref={input} aria-label="Search products" />
    <button onClick={() => input.current?.focus()}>Start searching</button>
  </>;
}
```

<a id="r5-6"></a>
### useId()

**Simplest Definition:** `useId` generates an ID suitable for accessibility relationships and consistent server hydration.

**How to Explain in an Interview:** I use useId to connect labels, descriptions, and inputs when a component may appear multiple times. Hardcoded IDs would collide across those instances, while randomly generated render-time IDs can disagree between server and client. A single generated prefix can identify several related elements through suffixes. useId is not for list keys because list identity must come from the data. Server and client component trees must still match for hydration; the hook cannot repair a structurally different initial tree.

**Real-World Analogy or Example:** Every field group receives its own wiring label so its help text connects to the correct input.

**Implementation Details:** Independent copies of this field do not duplicate IDs.

```jsx
import { useId } from "react";

export default function PasswordField() {
  const id = useId();
  return <>
    <label htmlFor={`${id}-input`}>Password</label>
    <input id={`${id}-input`} type="password" aria-describedby={`${id}-help`} />
    <p id={`${id}-help`}>Use a long, unique passphrase.</p>
  </>;
}
```

---

<a id="r5-7"></a>
## 5.2 Intermediate Hooks

**Simplest Definition:** Intermediate hooks support complex transitions, measured optimizations, layout integration, and imperative boundaries.

**How to Explain in an Interview:** I reach for these hooks when a simpler state-and-props design no longer expresses the requirement clearly. Reducers centralize related state transitions, memoization can reduce measured repeated work, and layout effects handle pre-paint measurements. Imperative handles expose a deliberately small escape hatch to a parent. Each tool has costs: caches retain values, layout work blocks painting, and imperative APIs introduce coupling. I explain the specific problem first rather than adding these hooks as automatic signs of advanced React code.

**Real-World Analogy or Example:** A multi-step wizard benefits from a reducer that prevents impossible navigation states.

**Implementation Details:** A bounded reducer is more explicit than unrelated step setters.

```jsx
import { useReducer } from "react";

function stepReducer(step, action) {
  switch (action.type) {
    case "next": return Math.min(step + 1, 3);
    case "back": return Math.max(step - 1, 1);
    default: throw new Error(`Unknown action: ${action.type}`);
  }
}
export default function Wizard() {
  const [step, dispatch] = useReducer(stepReducer, 1);
  return <><output>Step {step}</output>
    <button onClick={() => dispatch({ type: "back" })}>Back</button>
    <button onClick={() => dispatch({ type: "next" })}>Next</button></>;
}
```

<a id="r5-8"></a>
### useReducer()

**Simplest Definition:** `useReducer` updates state through a pure function of the current state and a dispatched action.

**How to Explain in an Interview:** I choose a reducer when several events update related fields or transitions need to preserve invariants. Dispatch describes what happened, while the reducer defines how state changes. Reducers must be pure, so requests, analytics, and random ID creation happen outside them. They return new objects for changes and may return the same state when nothing changes. This makes transition logic independently testable, although a reducer is unnecessary overhead for a single straightforward boolean or input value.

**Real-World Analogy or Example:** A checkout clerk processes named events such as adding quantity or clearing the cart according to one rulebook.

**Implementation Details:** Unknown actions fail explicitly rather than hiding a caller error.

```jsx
import { useReducer } from "react";

function reducer(state, action) {
  switch (action.type) {
    case "add": return { quantity: state.quantity + action.amount };
    case "clear": return { quantity: 0 };
    default: throw new Error(`Unknown action: ${action.type}`);
  }
}
export default function Cart() {
  const [cart, dispatch] = useReducer(reducer, { quantity: 0 });
  return <button onClick={() => dispatch({ type: "add", amount: 2 })}>
    Add pair ({cart.quantity})
  </button>;
}
```

<a id="r5-9"></a>
### useMemo()

**Simplest Definition:** `useMemo` caches a calculation result between renders while its dependencies remain equal.

**How to Explain in an Interview:** I use useMemo when profiling shows a costly pure calculation is repeated with unchanged inputs, or when a relevant memoized consumer needs stable object identity. React compares dependencies with Object.is. The calculation still runs on the initial render and whenever dependencies change, and caching retains the result in memory. It is an optimization, not a semantic guarantee: React can discard the cache. Code must remain correct without it, and cheap calculations may cost less than the bookkeeping and complexity of memoization.

**Real-World Analogy or Example:** A spreadsheet reuses an expensive summary until one of its actual source cells changes.

**Implementation Details:** Sorting a filtered copy leaves the input prop untouched.

```jsx
import { useMemo } from "react";

export default function RankedProducts({ products, minimumRating }) {
  const ranked = useMemo(() =>
    products.filter(p => p.rating >= minimumRating)
      .sort((a, b) => b.rating - a.rating),
  [products, minimumRating]);
  return <ol>{ranked.map(p => <li key={p.id}>{p.name}: {p.rating}</li>)}</ol>;
}
```

<a id="r5-10"></a>
### useCallback()

**Simplest Definition:** `useCallback` caches a function identity between renders until its dependencies change.

**How to Explain in an Interview:** useCallback does not execute a callback or make its body faster. It can stabilize a function passed to a memoized child or used as a dependency when that stability has a measured benefit. The callback still closes over a render snapshot, so missing dependencies create stale behavior. Functional state updaters can remove a dependency when only the previous state is needed. Like other memoization, this is a performance optimization rather than a correctness contract, and blanket use can obscure otherwise simple code.

**Real-World Analogy or Example:** A support desk keeps the same published contact function until the account it operates on changes.

**Implementation Details:** This callback uses only the setter and functional previous state.

```jsx
import { memo, useCallback, useState } from "react";

const AddButton = memo(function AddButton({ onAdd }) {
  return <button onClick={onAdd}>Add sample</button>;
});
export default function Samples() {
  const [count, setCount] = useState(0);
  const add = useCallback(() => setCount(c => c + 1), []);
  return <><AddButton onAdd={add} /><output>{count}</output></>;
}
```

<a id="r5-11"></a>
### useLayoutEffect()

**Simplest Definition:** `useLayoutEffect` runs after DOM updates but before the browser repaints.

**How to Explain in an Interview:** I use a layout effect only when I must read layout and adjust the screen before the user sees the intermediate result. A tooltip measurement is a common example. Its work and any immediate state updates block painting, so ordinary external synchronization belongs in useEffect instead. Layout effects do not run during server rendering; a server-rendered component cannot depend on a measurement already existing. I minimize synchronous DOM reads and writes to avoid forced layout and keep responsive rendering possible.

**Real-World Analogy or Example:** A stagehand positions a label after measuring the prop but before the curtain rises.

**Implementation Details:** This client-side measurement reruns when text changes; responsive production overlays also need resize handling.

```jsx
import { useLayoutEffect, useRef, useState } from "react";

export default function MeasuredLabel({ text }) {
  const label = useRef(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    setHeight(label.current.getBoundingClientRect().height);
  }, [text]);
  return <div>
    <span ref={label} style={{ display: "inline-block" }}>{text}</span>
    <output>Measured height: {height}px</output>
  </div>;
}
```

<a id="r5-12"></a>
### useImperativeHandle()

**Simplest Definition:** `useImperativeHandle` customizes the value a component exposes through a ref.

**How to Explain in an Interview:** I prefer props for declarative behavior, but a small imperative API can be appropriate for focus, scrolling, or integration with a non-React widget. useImperativeHandle lets a child expose only those operations rather than its entire DOM node. In React 19 a function component can receive ref as a prop, so new examples do not require forwardRef. React 18 code does require that wrapper. The handle's dependencies must include reactive values it reads, just like other closure-producing hooks.

**Real-World Analogy or Example:** A kiosk exposes a focus button to its controller without giving the controller access to its internal wiring.

**Implementation Details:** React 19+ ref-prop example; the empty dependencies are valid because the handle reads only a stable ref.

```jsx
import { useImperativeHandle, useRef } from "react";

function SearchField({ ref }) {
  const input = useRef(null);
  useImperativeHandle(ref, () => ({
    focus() { input.current?.focus(); }
  }), []);
  return <input ref={input} aria-label="Search" />;
}
export default function SearchPage() {
  const search = useRef(null);
  return <><SearchField ref={search} />
    <button onClick={() => search.current?.focus()}>Focus search</button></>;
}
```

<a id="r5-13"></a>
### useDebugValue()

**Simplest Definition:** `useDebugValue` adds a descriptive value for a custom hook in React DevTools.

**How to Explain in an Interview:** useDebugValue is a development aid for inspecting reusable hooks, especially hooks distributed in a library. It does not render a label in the page and should not be used as application state or logging. I choose a compact summary that helps explain the hook's current status. An optional formatting function defers expensive formatting until DevTools needs it. Most small application hooks do not require this annotation, so I add it where debugging value outweighs the extra maintenance.

**Real-World Analogy or Example:** A diagnostic label on a machine says Online or Offline without becoming part of its user-facing display.

**Implementation Details:** Stable subscription functions also make this external-store hook appropriate for concurrent rendering.

```jsx
import { useDebugValue, useSyncExternalStore } from "react";

const subscribe = notify => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};
export function useOnlineStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  useDebugValue(online ? "Online" : "Offline");
  return online;
}
```

---

<a id="r5-14"></a>
## 5.3 Advanced Hooks

**Simplest Definition:** Advanced hooks address scheduling, external consistency, asynchronous actions, and specialized library integrations.

**How to Explain in an Interview:** Advanced hooks solve different problems rather than forming one universal performance layer. Transitions and deferred values distinguish urgent work from background rendering. External-store subscriptions prevent inconsistent snapshots. React 19 action hooks coordinate pending and optimistic UI around asynchronous work. The use API reads resources with Suspense and has special call-order rules. I first identify the consistency or user-experience requirement, then choose the narrowest API. None of these hooks makes synchronous JavaScript computation run on a separate thread automatically.

**Real-World Analogy or Example:** Typing stays urgent while a results panel is allowed to display an older query during background rendering.

**Implementation Details:** The memoized list can skip urgent renders when its deferred prop is unchanged.

```jsx
import { memo, useDeferredValue, useState } from "react";

const Results = memo(function Results({ query, items }) {
  return <ul>{items.filter(i => i.name.includes(query))
    .map(i => <li key={i.id}>{i.name}</li>)}</ul>;
});
export default function Search({ items }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  return <><input aria-label="Search" value={query}
    onChange={e => setQuery(e.currentTarget.value)} />
    <Results query={deferred} items={items} /></>;
}
```

<a id="r5-15"></a>
### useTransition()

**Simplest Definition:** `useTransition` marks state updates as nonurgent and reports whether a transition is pending.

**How to Explain in an Interview:** I use a transition when one interaction should update something urgent immediately while a larger screen update can be interrupted. The startTransition callback runs immediately; it marks updates rather than moving its JavaScript body to a worker. Transition updates cannot control a text input's value. React 19 supports asynchronous transition actions, but state updates after an await currently need another startTransition to be marked correctly. Transitions also do not independently solve out-of-order network responses, so request ordering remains an explicit concern.

**Real-World Analogy or Example:** A tab button remains responsive while React prepares an expensive newly selected report.

**Implementation Details:** Report components should be pure; transitions cannot preempt one long synchronous function call.

```jsx
import { useState, useTransition } from "react";

export default function Reports({ renderReport }) {
  const [tab, setTab] = useState("sales");
  const [pending, startTransition] = useTransition();
  return <section aria-busy={pending}>
    {["sales", "costs"].map(name => <button key={name}
      onClick={() => startTransition(() => setTab(name))}>{name}</button>)}
    {pending && <p role="status">Preparing report…</p>}
    {renderReport(tab)}
  </section>;
}
```

<a id="r5-16"></a>
### useDeferredValue()

**Simplest Definition:** `useDeferredValue` lets a nonurgent part of the UI lag behind a rapidly changing value.

**How to Explain in an Interview:** I use a deferred value when I receive a value that changes urgently but cannot directly control the update that produced it. React first renders with the previous deferred value and attempts a background render with the new one. There is no fixed millisecond delay, unlike debouncing, and interrupted work can restart. It does not reduce network requests by itself. To keep an expensive subtree out of the urgent render, that subtree usually needs a memoization boundary with otherwise stable props.

**Real-World Analogy or Example:** A search field shows current typing while the displayed report briefly represents the previous query.

**Implementation Details:** Dim stale results explicitly; `rows` should retain identity when its data is unchanged.

```jsx
import { memo, useDeferredValue } from "react";

const Rows = memo(function Rows({ query, rows }) {
  return <ul>{rows.filter(r => r.name.includes(query))
    .map(r => <li key={r.id}>{r.name}</li>)}</ul>;
});
export default function DeferredResults({ query, rows }) {
  const deferredQuery = useDeferredValue(query);
  return <div style={{ opacity: query !== deferredQuery ? 0.6 : 1 }}>
    <Rows query={deferredQuery} rows={rows} />
  </div>;
}
```

<a id="r5-17"></a>
### useSyncExternalStore()

**Simplest Definition:** `useSyncExternalStore` subscribes to an external source using consistent render snapshots.

**How to Explain in an Interview:** This hook is intended for data stored outside React, such as a browser API or a state library's store. I provide subscribe, getSnapshot, and, for server rendering, getServerSnapshot. The snapshot must remain referentially equal while the underlying data is unchanged; creating a fresh object on every read can cause repeated updates. The subscription returns cleanup. Keeping subscribe stable avoids unnecessary resubscription, and the server snapshot must agree with the initial client hydration value to prevent mismatches.

**Real-World Analogy or Example:** Multiple departure boards read the same station clock rather than independently guessing its current value.

**Implementation Details:** A primitive snapshot is naturally stable. `false` is the documented server assumption.

```jsx
import { useSyncExternalStore } from "react";

const subscribe = notify => {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const snapshot = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export default function MotionPreference() {
  const reduced = useSyncExternalStore(subscribe, snapshot, () => false);
  return <p>Animations: {reduced ? "reduced" : "standard"}</p>;
}
```

<a id="r5-18"></a>
### useInsertionEffect()

**Simplest Definition:** `useInsertionEffect` is a specialized hook for inserting styles before layout effects read layout.

**How to Explain in an Interview:** I would rarely use useInsertionEffect directly in application code. It exists mainly for CSS-in-JS library authors who must insert generated rules before components measure layout. It cannot update state, refs are not yet attached, and it should not be used to measure DOM geometry. React does not promise whether the DOM has already been updated at that exact point. Static CSS or a mature styling solution is usually simpler, safer, and better suited to server rendering than hand-written runtime rule injection.

**Real-World Analogy or Example:** Stage lighting instructions are installed before performers measure their final positions.

**Implementation Details:** A fixed trusted rule demonstrates lifecycle only; production libraries require SSR extraction, deduplication, and CSP handling.

```jsx
import { useInsertionEffect } from "react";

function useBadgeRule() {
  useInsertionEffect(() => {
    const style = document.createElement("style");
    style.textContent = ".demo-badge { border: 1px solid currentColor; padding: 4px; }";
    document.head.append(style);
    return () => style.remove();
  }, []);
}
export default function Badge() {
  useBadgeRule();
  return <span className="demo-badge">Verified</span>;
}
```

<a id="r5-19"></a>
### useOptimistic()

**Simplest Definition:** React 19's `useOptimistic` derives a temporary optimistic view while an action is pending.

**How to Explain in an Interview:** I use useOptimistic when immediate feedback is valuable before a server mutation finishes. It overlays pending updates on an authoritative base value using a pure update function. The optimistic setter must run inside an action or transition, not as an unrelated render-time mutation. Success must update the authoritative data; optimism alone does not save anything. Failure should produce explicit feedback and allow the pending overlay to disappear. I also consider duplicate requests and ordering because optimistic UI cannot enforce server consistency or authorization.

**Real-World Analogy or Example:** A message appears as Sending immediately, then becomes confirmed only after the delivery service accepts it.

**Implementation Details:** React 19+. `saveMessage(text)` is an injected async API returning `{id,text}` and rejecting on failure; the demo serializes submissions.

```jsx
import { useOptimistic, useState, useTransition } from "react";

export default function Messages({ saveMessage }) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [visible, addOptimistic] = useOptimistic(messages,
    (current, message) => [...current, message]);
  function submit(event) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("text") ?? "").trim();
    if (!text || pending) return;
    const temporary = { id: crypto.randomUUID(), text, sending: true };
    setError("");
    startTransition(async () => {
      addOptimistic(temporary);
      try {
        const saved = await saveMessage(text);
        startTransition(() => setMessages(current => [...current, saved]));
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "Message failed.");
      }
    });
  }
  return <><form onSubmit={submit}>
    <input name="text" aria-label="Message" required disabled={pending} />
    <button disabled={pending}>Send</button>
  </form>
    {error && <p role="alert">{error}</p>}
    <ul>{visible.map(m => <li key={m.id}>{m.text}{m.sending ? " (Sending…)" : ""}</li>)}</ul>
  </>;
}
```

<a id="r5-20"></a>
### useActionState()

**Simplest Definition:** React 19's `useActionState` tracks the latest action result and whether its action is pending.

**How to Explain in an Interview:** useActionState wraps an action with state representing its most recent result. Its function receives the previous state before its normal payload, such as FormData, and returns the next state. I pass the wrapped action to a form action so React establishes the action context and pending tracking. Manual dispatch instead needs a transition. Expected validation failures can be represented as state, while unexpected failures should follow the application's error policy. It works with client actions and is not limited to Server Functions.

**Real-World Analogy or Example:** A service counter displays the latest submission outcome while temporarily indicating that the next request is processing.

**Implementation Details:** React 19+. `saveName(name)` is an injected server client; the server must independently validate and authorize.

```jsx
import { useActionState } from "react";

export default function ProfileForm({ saveName }) {
  const [state, action, pending] = useActionState(async (_previous, data) => {
    const name = String(data.get("name") ?? "").trim();
    if (name.length < 2) return { message: "Use at least two characters." };
    try {
      await saveName(name);
      return { message: "Name saved." };
    } catch (failure) {
      return { message: failure instanceof Error ? failure.message : "Save failed." };
    }
  }, { message: "" });
  return <form action={action}>
    <input name="name" aria-label="Name" required minLength={2} />
    <button disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    <p role="status">{state.message}</p>
  </form>;
}
```

<a id="r5-21"></a>
### use()

**Simplest Definition:** React 19's `use` reads a resource such as a promise or context during rendering.

**How to Explain in an Interview:** With a promise, use returns its fulfilled value, suspends while it is pending, and sends rejection to the nearest error boundary. The promise must be stable, usually supplied by a framework or cache, rather than newly created by every client render. Unlike ordinary hooks, use can appear inside conditions and loops, but only within a component or hook. It cannot be wrapped in try and catch; Suspense and error boundaries handle those outcomes. Reading context with use also permits conditional consumption.

**Real-World Analogy or Example:** A report waits at a loading checkpoint until its already-requested data is ready.

**Implementation Details:** React 19+. `reportPromise` is supplied by the caller and retained across retries; an outer error boundary should handle rejection.

```jsx
import { Suspense, use } from "react";

function Report({ reportPromise, visible }) {
  if (!visible) return null;
  const report = use(reportPromise);
  return <article><h2>{report.title}</h2><p>{report.summary}</p></article>;
}
export default function ReportPanel({ reportPromise, visible }) {
  return <Suspense fallback={<p role="status">Loading report…</p>}>
    <Report reportPromise={reportPromise} visible={visible} />
  </Suspense>;
}
```

---

<a id="r5-22"></a>
## 5.4 Custom Hooks

**Simplest Definition:** Custom hooks package reusable React logic behind a function whose name starts with `use`.

**How to Explain in an Interview:** A custom hook is a composition boundary for stateful behavior, not a new way to share one state instance automatically. Each invocation gets its own hook state unless it explicitly reads a shared store or context. I design its parameters as reactive inputs and return a small, meaningful API. Extracting a hook should make the behavior clearer than repeating effects in many components. I avoid generic lifecycle wrappers that conceal dependencies because they weaken linting and make synchronization harder to inspect.

**Real-World Analogy or Example:** A timer blueprint can produce several independent timers rather than connecting every display to one hidden stopwatch.

**Implementation Details:** This hook exposes behavior rather than its internal setter.

```jsx
import { useState } from "react";

export function useDisclosure(initialOpen = false) {
  const [open, setOpen] = useState(initialOpen);
  return {
    open,
    show: () => setOpen(true),
    hide: () => setOpen(false),
    toggle: () => setOpen(value => !value)
  };
}
export default function Help() {
  const help = useDisclosure();
  return <><button onClick={help.toggle}>Help</button>
    {help.open && <p>Contact the support desk.</p>}</>;
}
```

<a id="r5-23"></a>
### What are Custom Hooks?

**Simplest Definition:** A custom hook is an ordinary function that calls hooks to expose reusable stateful behavior.

**How to Explain in an Interview:** I create a custom hook when multiple components need the same meaningful behavior, such as tracking whether a browser media query matches. The use prefix signals that React's hook rules apply to the caller. A helper that only formats a string is not a hook and does not need that prefix. Extracting logic does not change React's state ownership: two calls remain independent. Shared data requires a common owner, context, or an external store rather than simply importing the same hook function.

**Real-World Analogy or Example:** Two counters built from the same recipe can count different things without affecting each other.

**Implementation Details:** Both counters use the same implementation but different state slots.

```jsx
import { useState } from "react";

function useCounter() {
  const [value, setValue] = useState(0);
  return [value, () => setValue(v => v + 1)];
}
export default function Votes() {
  const [yes, voteYes] = useCounter();
  const [no, voteNo] = useCounter();
  return <><button onClick={voteYes}>Yes: {yes}</button>
    <button onClick={voteNo}>No: {no}</button></>;
}
```

<a id="r5-24"></a>
### Creating Custom Hooks

**Simplest Definition:** Creating a custom hook means extracting coherent hook-based behavior into a reusable named function.

**How to Explain in an Interview:** I start with working component logic and extract a hook when its responsibility and inputs are clear. I make changing configuration explicit parameters, include those parameters in effect dependencies, and return domain-level values or actions. Cleanup stays with setup so callers cannot accidentally forget it. I avoid accepting an arbitrary dependency array that callers must maintain separately from a callback. A good hook behaves correctly when inputs change, when it unmounts, and when development Strict Mode restarts its synchronization.

**Real-World Analogy or Example:** A reusable page-title controller restores the previous title when its temporary screen leaves.

**Implementation Details:** This simple hook assumes one active title owner; nested competing owners need a coordinated title manager.

```jsx
import { useEffect } from "react";

export function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => { document.title = previous; };
  }, [title]);
}
export default function Invoice({ number }) {
  useDocumentTitle(`Invoice ${number}`);
  return <h1>Invoice {number}</h1>;
}
```

<a id="r5-25"></a>
### Reusing Stateful Logic

**Simplest Definition:** Reusing stateful logic shares behavior while preserving each caller's state ownership.

**How to Explain in an Interview:** A custom hook can remove repeated state transitions without forcing components to share values. Each caller gets a distinct instance of the hook's internal state, exactly as if the hook calls were written inline. If two components must coordinate, I move one invocation into their common parent and pass its results down, or introduce context when prop forwarding becomes excessive. This separates reusing the algorithm from sharing the data, which prevents surprising coupling between otherwise independent pieces of UI.

**Real-World Analogy or Example:** Several bank accounts follow the same deposit rules but do not share one balance.

**Implementation Details:** Bounds are stable configuration for each mounted invocation; changes do not automatically reset existing state.

```jsx
import { useState } from "react";

function useBoundedCount(initial, maximum) {
  const [count, setCount] = useState(initial);
  return { count, increment: () => setCount(c => Math.min(c + 1, maximum)) };
}
export default function Supplies() {
  const pens = useBoundedCount(0, 10);
  const books = useBoundedCount(0, 3);
  return <><button onClick={pens.increment}>Pens {pens.count}</button>
    <button onClick={books.increment}>Books {books.count}</button></>;
}
```

<a id="r5-26"></a>
### useFetch()

**Simplest Definition:** `useFetch` is a user-defined convention for fetching data and exposing request state.

**How to Explain in an Interview:** React does not ship a built-in useFetch hook. A basic implementation must represent loading, success, and failure, reject unsuccessful HTTP responses, and prevent older responses from overwriting newer results. I use AbortController plus a request-lifetime flag because cancellation and completion can race. Such an effect-based hook does not automatically provide caching, deduplication, retries, or server rendering. For substantial applications I prefer a router loader or a data library rather than repeatedly rebuilding those capabilities in every component.

**Real-World Analogy or Example:** Changing a delivery tracking number cancels the previous inquiry and prevents its late reply from appearing under the new number.

**Implementation Details:** Client-side JSON GET only; same-origin trusted URLs are assumed. No requests are run by reading these notes.

```jsx
import { useEffect, useState } from "react";

export function useFetch(url) {
  const [result, setResult] = useState({ url: null, status: "loading", data: null, error: null });
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setResult({ url, status: "loading", data: null, error: null });
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (active) setResult({ url, status: "success", data, error: null });
      } catch (error) {
        if (active) setResult({ url, status: "error", data: null, error });
      }
    }
    load();
    return () => { active = false; controller.abort(); };
  }, [url]);
  return result.url === url ? result :
    { url, status: "loading", data: null, error: null };
}
```

<a id="r5-27"></a>
### useDebounce()

**Simplest Definition:** A debounced-value hook delays publishing a value until it has stayed unchanged for a specified duration.

**How to Explain in an Interview:** I debounce input-driven work when I want to reduce how often an operation occurs, for example waiting until typing pauses before initiating a search. The controlled input still uses immediate state; only the expensive downstream value is delayed. Each change clears the previous timer, and unmounting clears the last one. Debouncing has a real time threshold, unlike deferred rendering. It also does not cancel requests that already started, so request cancellation and stale-response protection remain separate responsibilities.

**Real-World Analogy or Example:** An elevator waits briefly for more passengers before closing its doors; a new arrival restarts the waiting period.

**Implementation Details:** The hook debounces a value, not arbitrary event objects or callbacks.

```jsx
import { useEffect, useState } from "react";

export function useDebounce(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
export default function SearchDraft() {
  const [query, setQuery] = useState("");
  const settled = useDebounce(query);
  return <><input aria-label="Query" value={query}
    onChange={e => setQuery(e.currentTarget.value)} /><output>{settled}</output></>;
}
```

<a id="r5-28"></a>
### useLocalStorage()

**Simplest Definition:** A local-storage hook keeps client state associated with a browser-persisted value.

**How to Explain in an Interview:** localStorage is synchronous, browser-only, and can fail because storage is blocked, full, or contains malformed data. I define serialization and error behavior instead of silently assuming persistence succeeded. A simple hook also needs a policy for key changes, hydration, and updates from other tabs. I never store secrets there because scripts on the origin can read it. For a teaching implementation I often restrict the contract to a stable key and string values, while surfacing failures to the caller.

**Real-World Analogy or Example:** A browser remembers a display preference in a small local notebook, but it is not a secure vault or shared database.

**Implementation Details:** Client-rendered only; key is fixed for the mounted instance. Errors are exposed, not swallowed. No cross-tab synchronization is provided.

```jsx
import { useCallback, useState } from "react";

export function useLocalStorage(key, initialValue) {
  const [storageKey] = useState(key);
  const [state, setState] = useState(() => {
    try {
      return { value: localStorage.getItem(storageKey) ?? initialValue, error: null };
    } catch (error) {
      return { value: initialValue, error };
    }
  });
  const save = useCallback(value => {
    try {
      localStorage.setItem(storageKey, value);
      setState({ value, error: null });
    } catch (error) {
      setState({ value, error });
    }
  }, [storageKey]);
  return [state.value, save, state.error];
}
```

<a id="r5-29"></a>
### Custom Hook Testing

**Simplest Definition:** Custom hook tests verify observable behavior through a React test component or hook-rendering utility.

**How to Explain in an Interview:** I test a hook's contract rather than its internal number of renders. Important cases include initial values, changing inputs, asynchronous completion, failure, and cleanup when those behaviors exist. Hooks must execute inside React, so I use a small harness or renderHook rather than calling them as ordinary functions. For timers I use fake clocks inside act and restore the clock after each test. Strict Mode tests are useful for synchronization bugs, but they should not assert one exact setup count.

**Real-World Analogy or Example:** Testing a debouncer means checking when a result becomes visible, not inspecting the brand of timer inside it.

**Implementation Details:** Illustrative Vitest + `@testing-library/react` test in a DOM environment; `useDebounce` is the implementation above in `useDebounce.js`. No tooling is installed here.

```jsx
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useDebounce } from "./useDebounce";

afterEach(() => vi.useRealTimers());
it("restarts its delay when the input changes", () => {
  vi.useFakeTimers();
  const { result, rerender, unmount } = renderHook(
    ({ value }) => useDebounce(value, 200), { initialProps: { value: "a" } });
  rerender({ value: "ab" });
  act(() => vi.advanceTimersByTime(150));
  rerender({ value: "abc" });
  act(() => vi.advanceTimersByTime(100));
  expect(result.current).toBe("a");
  act(() => vi.advanceTimersByTime(100));
  expect(result.current).toBe("abc");
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
```

---

<a id="r5-30"></a>
## 5.5 Hooks Best Practices

**Simplest Definition:** Hook best practices keep rendering pure, dependencies honest, and external work restartable.

**How to Explain in an Interview:** I prioritize correct data flow over clever hook combinations. Ordinary hooks run unconditionally at the top level, effects list every reactive input, and setup has matching cleanup. I derive display values during render and perform user-triggered operations in event handlers. Refs and memoization are escape hatches for specific needs, not ways to hide missing dependencies. I also use the hooks linter because stale closures often look harmless in a small example and become timing-sensitive bugs after a later refactor.

**Real-World Analogy or Example:** A subscription behaves like a signed lease: changing its address ends the old lease before establishing the new one.

**Implementation Details:** `source.subscribe(topic, callback)` is an injected API returning an unsubscribe function.

```jsx
import { useEffect, useState } from "react";

export default function TopicFeed({ source, topic }) {
  const [latest, setLatest] = useState(null);
  useEffect(() => {
    setLatest(null);
    return source.subscribe(topic, message => setLatest(message));
  }, [source, topic]);
  return <p>{latest ?? "Waiting for a message…"}</p>;
}
```

<a id="r5-31"></a>
### Rules of Hooks

**Simplest Definition:** Ordinary hooks must run at the top level of React components or custom hooks in consistent order.

**How to Explain in an Interview:** React associates ordinary hook state with call order, so I do not call hooks inside loops, conditions, event handlers, or after a conditional early return. If behavior is conditional, I put the condition inside the effect or extract a component. Hook functions also cannot be called from arbitrary utilities. React 19's use API is the explicit exception that permits conditional and looped calls, but still requires a component or hook context and cannot be placed inside try and catch.

**Real-World Analogy or Example:** React uses numbered storage slots; skipping the first slot shifts every later value into the wrong drawer.

**Implementation Details:** The hook is unconditional even though its subscription is optional.

```jsx
import { useEffect } from "react";

export function useEscape(enabled, onEscape) {
  useEffect(() => {
    if (!enabled) return;
    const handler = event => {
      if (event.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [enabled, onEscape]);
}
```

<a id="r5-32"></a>
### Dependency Arrays

**Simplest Definition:** Dependency arrays declare reactive values whose changes require a hook's synchronization or calculation to update.

**How to Explain in an Interview:** Dependencies are determined by the code a hook reads, not by how often I would like it to run. React compares entries with Object.is, so a newly created object or function changes identity even if its contents look equal. I move effect-only objects inside the effect or move constant values outside the component rather than suppressing lint warnings. An empty array means the setup reads no changing reactive values. It does not promise exactly one execution across remounts or development checks.

**Real-World Analogy or Example:** A reservation must be renewed when either its venue or its date changes; ignoring one input leaves the wrong booking active.

**Implementation Details:** Build configuration inside the effect; `connect` returns an object with `disconnect()`.

```jsx
import { useEffect } from "react";

export function useRoom(connect, serverUrl, roomId) {
  useEffect(() => {
    const connection = connect({ serverUrl, roomId });
    return () => connection.disconnect();
  }, [connect, serverUrl, roomId]);
}
```

<a id="r5-33"></a>
### Effect Cleanup

**Simplest Definition:** Cleanup reverses an effect's setup before resynchronization and when its component unmounts.

**How to Explain in an Interview:** Cleanup belongs to a particular setup invocation and closes over that invocation's inputs. React calls it before replacing the effect after dependency changes, not only at unmount. I cancel timers, unsubscribe listeners, disconnect resources, or mark a request obsolete as appropriate. Cleanup should mirror setup rather than perform unrelated business actions. A development setup-cleanup-setup sequence must leave the external system in the same useful state as one setup, which exposes missing teardown and nonrestartable integrations early.

**Real-World Analogy or Example:** Renting a new phone line requires disconnecting the old line so calls are not delivered twice.

**Implementation Details:** Capture the element inside setup so cleanup removes the listener from that same element.

```jsx
import { useEffect, useRef, useState } from "react";

export default function ScrollPosition() {
  const box = useRef(null);
  const [top, setTop] = useState(0);
  useEffect(() => {
    const element = box.current;
    const update = () => setTop(element.scrollTop);
    element.addEventListener("scroll", update, { passive: true });
    return () => element.removeEventListener("scroll", update);
  }, []);
  return <><div ref={box} style={{ height: 80, overflow: "auto" }}>
    <p style={{ height: 300 }}>Scrollable content</p>
  </div><output>{top}px</output></>;
}
```

<a id="r5-34"></a>
### Avoiding Infinite Loops

**Simplest Definition:** Avoid effect cycles where updating state repeatedly changes the same effect's dependencies.

**How to Explain in an Interview:** An effect loop usually requires an effect to update state and that update to change a dependency again. A freshly created object or array is a common trigger because its identity changes on every render. My first question is whether the effect is needed at all; filtering props into state is usually better expressed as a render calculation. For real synchronization I stabilize the actual inputs structurally or move object creation inside setup, rather than deleting dependencies and leaving the effect stale.

**Real-World Analogy or Example:** A thermostat should not repeatedly adjust a copied temperature reading when it can simply display the actual measurement.

**Implementation Details:** No effect means no extra render or synchronization cycle for derived values.

```jsx
import { useState } from "react";

export default function Inventory({ products }) {
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const visible = onlyAvailable ? products.filter(p => p.stock > 0) : products;
  return <>
    <label><input type="checkbox" checked={onlyAvailable}
      onChange={e => setOnlyAvailable(e.currentTarget.checked)} />Available only</label>
    <ul>{visible.map(p => <li key={p.id}>{p.name}</li>)}</ul>
  </>;
}
```

<a id="r5-35"></a>
### Avoiding Stale Closures

**Simplest Definition:** A stale closure reads values captured by an older render when newer values were intended.

**How to Explain in an Interview:** A closure is not inherently wrong; React handlers intentionally see a render snapshot. The bug appears when a long-lived callback is expected to use current state but captured an older value. I include reactive dependencies when the external subscription should restart, or use a functional updater when the next state depends only on previous state. I do not silence the linter or copy everything into refs automatically. The correct fix depends on whether I need a historical snapshot, resynchronization, or the latest transition input.

**Real-World Analogy or Example:** A repeating counter should add to the current total, not repeatedly add one to its initial photograph.

**Implementation Details:** The interval callback needs no captured count because React supplies the latest queued state.

```jsx
import { useEffect, useState } from "react";

export default function Stopwatch({ running }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return <output>{seconds}s</output>;
}
```

<a id="r5-36"></a>
### When Not to Use useEffect()

**Simplest Definition:** Do not use effects for ordinary render calculations or work caused by a specific user event.

**How to Explain in an Interview:** I ask whether there is an external system that must remain synchronized. If not, an effect is often the wrong tool. Full names, totals, and filtered lists can be calculated during rendering. Submitting a purchase belongs in the submit handler because it is caused by that interaction, not merely by a boolean becoming true. Resetting an entire form for a different record can use a key. Removing unnecessary effects reduces extra commits, stale intermediate values, and complicated chains of dependent state updates.

**Real-World Analogy or Example:** A calculator computes its displayed total directly rather than mailing itself a message whenever a digit changes.

**Implementation Details:** The total is derived and submission is explicitly event-driven.

```jsx
import { useState } from "react";

export default function Quote({ onRequestQuote }) {
  const [quantity, setQuantity] = useState(1);
  const total = quantity * 15;
  return <form onSubmit={event => {
    event.preventDefault();
    onRequestQuote({ quantity });
  }}>
    <input aria-label="Quantity" type="number" min={1} max={100}
      value={quantity} onChange={e => setQuantity(e.currentTarget.valueAsNumber || 1)} />
    <output>${total}</output><button>Request quote</button>
  </form>;
}
```
