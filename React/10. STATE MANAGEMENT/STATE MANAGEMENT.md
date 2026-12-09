Notes are prepared by Harshal Dhake

<pre>
<a href="#r10-01">10. STATE MANAGEMENT</a>
│   │
│   ├── <a href="#r10-02">10.1 State Management Basics</a>
│   │   ├── <a href="#r10-03">Local State</a>
│   │   ├── <a href="#r10-04">Global State</a>
│   │   ├── <a href="#r10-05">Server State</a>
│   │   ├── <a href="#r10-06">Props Drilling</a>
│   │   ├── <a href="#r10-07">Lifting State Up</a>
│   │   └── <a href="#r10-08">Context API</a>
│   │
│   ├── <a href="#r10-09">10.2 Redux</a>
│   │   ├── <a href="#r10-10">Redux Fundamentals</a>
│   │   ├── <a href="#r10-11">Store</a>
│   │   ├── <a href="#r10-12">Actions</a>
│   │   ├── <a href="#r10-13">Reducers</a>
│   │   ├── <a href="#r10-14">Dispatch</a>
│   │   ├── <a href="#r10-15">Selectors</a>
│   │   └── <a href="#r10-16">Middleware</a>
│   │
│   ├── <a href="#r10-17">10.3 Redux Toolkit</a>
│   │   ├── <a href="#r10-18">configureStore()</a>
│   │   ├── <a href="#r10-19">createSlice()</a>
│   │   ├── <a href="#r10-20">createAsyncThunk()</a>
│   │   ├── <a href="#r10-21">useSelector()</a>
│   │   ├── <a href="#r10-22">useDispatch()</a>
│   │   ├── <a href="#r10-23">RTK Query</a>
│   │   └── <a href="#r10-24">Redux DevTools</a>
│   │
│   ├── <a href="#r10-25">10.4 Other State Libraries</a>
│   │   ├── <a href="#r10-26">Zustand</a>
│   │   ├── <a href="#r10-27">Jotai</a>
│   │   ├── <a href="#r10-28">MobX</a>
│   │   └── <a href="#r10-29">XState</a>
│   │
│   └── <a href="#r10-30">10.5 Advanced State Management</a>
│       ├── <a href="#r10-31">State Normalization</a>
│       ├── <a href="#r10-32">Immutable Updates</a>
│       ├── <a href="#r10-33">Derived State</a>
│       ├── <a href="#r10-34">State Persistence</a>
│       ├── <a href="#r10-35">Optimistic UI</a>
│       └── <a href="#r10-36">State Architecture</a>
│
</pre>

<a id="r10-01"></a>
# 10. STATE MANAGEMENT

**Simplest Definition:** State management defines where changing application data lives, how it changes, and which interfaces react to those changes.

**How to Explain in an Interview:** I start with ownership and lifetime rather than choosing a library immediately. Temporary input usually belongs near a component, shared client preferences may need context or a store, and remote records belong in a server-state cache. I keep a single source of truth for each fact and derive values when possible. A good state model prevents contradictory combinations and makes updates predictable. Libraries help with subscriptions and tooling, but they cannot fix unclear ownership or unnecessary duplication.

**Real-World Analogy or Example:** A company distinguishes an employee's private draft, a shared office notice, and the authoritative payroll database instead of treating all three as one notebook.

**Implementation Details:** React examples target React 18+. Redux examples use Redux Toolkit **2.x**, Redux **5**, and React Redux **9**. The baseline below is `store.jsx`; snippets importing `./store` refer to it. Mount `StateProvider` above Redux consumers. Each alternative store example is independent unless explicitly linked.

Example — minimal shared client-state baseline:

```jsx
import { configureStore, createSlice } from "@reduxjs/toolkit";
import { Provider } from "react-redux";

const counter = createSlice({
  name: "counter",
  initialState: { value: 0, step: 1 },
  reducers: {
    increment(state) { state.value += state.step; },
    add(state, action) { state.value += action.payload; },
    setStep(state, action) { state.step = action.payload; },
    reset() { return { value: 0, step: 1 }; }
  }
});
export const { increment, add, setStep, reset } = counter.actions;
export const counterReducer = counter.reducer;
export const store = configureStore({ reducer: { counter: counter.reducer } });
export function StateProvider({ children }) {
  return <Provider store={store}>{children}</Provider>;
}
```

Payloads in this teaching counter are trusted internal numbers; validate untrusted boundaries. Create request-scoped stores for SSR rather than sharing user state across requests.

---

<a id="r10-02"></a>
## 10.1 State Management Basics

**Simplest Definition:** The basics are choosing a source of truth, placing state at the right owner, and propagating updates predictably.

**How to Explain in an Interview:** My default is to keep state as local as the requirements allow. When siblings need the same changing value, I move it to their closest common owner and pass explicit values and callbacks. I introduce a broader store only when many distant consumers or complex update workflows justify it. I also distinguish state from values calculated during rendering. Storing both a source and its derived result creates synchronization work and opportunities for the two copies to disagree.

**Real-World Analogy or Example:** A room's light switch belongs in that room; the building's emergency alarm needs a shared control system.

**Implementation Details:** Example — source state with a derived count:

```jsx
import { useState } from "react";

export default function SelectionSummary() {
  const [selected, setSelected] = useState([]);
  const count = selected.length;
  return <section>
    <button onClick={() => setSelected(ids =>
      ids.includes("a") ? ids.filter(id => id !== "a") : [...ids, "a"]
    )}>Toggle item A</button>
    <output>{count} selected</output>
  </section>;
}
```

No separate `count` state or synchronization effect is needed. Array updates are O(n), acceptable for this small local collection.

<a id="r10-03"></a>
### Local State

**Simplest Definition:** Local state belongs to one component instance and usually lasts only while that instance remains mounted.

**How to Explain in an Interview:** I use local state for concerns such as disclosure panels, unsaved input, and the active tab when no distant consumer needs it. Each mounted component instance has its own state, and React preserves it according to position and key. A functional updater is important when the next value depends on the previous value. I do not move local state into Redux merely for consistency because that increases coupling and can retain transient data longer than the feature actually needs.

**Real-World Analogy or Example:** Each hotel room has its own thermostat setting; changing one room should not change every room in the building.

**Implementation Details:** Example — independently controlled disclosure:

```jsx
import { useId, useState } from "react";

export default function DetailsPanel() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return <section>
    <button aria-expanded={open} aria-controls={panelId}
      onClick={() => setOpen(value => !value)}>Delivery details</button>
    <div id={panelId} hidden={!open}>Delivery takes three business days.</div>
  </section>;
}
```

Changing the component key resets its state. Hidden content remains mounted here; conditionally removing children would reset their local state.

<a id="r10-04"></a>
### Global State

**Simplest Definition:** Global state is shared client-owned data accessible across a broad application scope.

**How to Explain in an Interview:** I reserve global client state for facts whose ownership really spans distant features, such as a selected workspace or an application preference. Global does not mean every component should subscribe to every change. I use narrow selectors and explicit actions to avoid widespread coupling. Remote records are still server state even when many components use them, so a query cache may be a better owner. I also define reset boundaries, especially when users sign out or switch accounts.

**Real-World Analogy or Example:** A company-wide working language is shared context; an employee's unfinished email does not belong in the same public settings board.

**Implementation Details:** Example — Zustand 5 global client preference with a narrow subscription:

```jsx
import { create } from "zustand";

const useWorkspace = create(set => ({
  workspaceId: null,
  choose: workspaceId => set({ workspaceId }),
  clear: () => set({ workspaceId: null })
}));
export function WorkspaceChoice() {
  const workspaceId = useWorkspace(state => state.workspaceId);
  const choose = useWorkspace(state => state.choose);
  return <button onClick={() => choose("engineering")}>
    Workspace: {workspaceId ?? "none"}
  </button>;
}
```

Server authorization must validate the chosen workspace. Reset user-specific client state on sign-out; never infer permission from a stored selection.

<a id="r10-05"></a>
### Server State

**Simplest Definition:** Server state is remotely owned data whose local copy can become stale, fail to load, or conflict with another writer.

**How to Explain in an Interview:** Server state differs from local state because I do not fully control its lifecycle. Other users can change it, requests can fail, and cached copies need freshness and invalidation rules. I use RTK Query or TanStack Query for fetching, deduplication, and mutation coordination rather than mirroring responses into arbitrary component state. An edit form can hold a local draft, but I distinguish that draft from the last confirmed server value. This separation makes refreshes and conflict handling much clearer.

**Real-World Analogy or Example:** A printed train timetable is a local copy of a remote authority; writing a new departure time on the paper does not change the train.

**Implementation Details:** Example — TanStack Query v5 server-state hook. Requires a parent `QueryClientProvider` with a stable `QueryClient`.

```jsx
import { useQuery } from "@tanstack/react-query";

export function useInventory() {
  return useQuery({
    queryKey: ["inventory"],
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/inventory", { signal });
      if (!response.ok) throw new Error(`Inventory failed (${response.status})`);
      return response.json();
    },
    retry: false, staleTime: 30_000
  });
}
```

The caller renders pending, error, and success states. This endpoint contract returns JSON; production code should validate the response shape.

<a id="r10-06"></a>
### Props Drilling

**Simplest Definition:** Props drilling passes data or callbacks through intermediate components that do not directly use them.

**How to Explain in an Interview:** Passing props is explicit and often the simplest design, so I do not call every multi-level prop chain a problem. It becomes awkward when many intermediate components repeatedly forward unrelated values or change whenever distant requirements change. Before adding a global store, I consider composition, such as passing a rendered control through a layout slot. Context can help genuinely shared dependencies. The goal is reducing accidental coupling while keeping ownership understandable, not hiding every dependency behind an implicit global lookup.

**Real-World Analogy or Example:** Instead of asking every office receptionist to rewrite a message, the sender can provide a sealed envelope that passes through unchanged.

**Implementation Details:** Example — composition avoids forwarding a specific count through layout internals:

```jsx
import { useState } from "react";

function PageFrame({ toolbar, children }) {
  return <main><header>{toolbar}</header>{children}</main>;
}
export default function ComposedPage() {
  const [count, setCount] = useState(0);
  return <PageFrame toolbar={
    <button onClick={() => setCount(value => value + 1)}>Selected: {count}</button>
  }>
    <p>The frame does not know how selection works.</p>
  </PageFrame>;
}
```

Composition is not a replacement for all shared state, but it can remove unnecessary intermediaries without adding a store.

<a id="r10-07"></a>
### Lifting State Up

**Simplest Definition:** Lifting state up moves a shared value to the closest common ancestor of its consumers.

**How to Explain in an Interview:** When two components need synchronized views of the same fact, I avoid keeping independent copies and trying to synchronize them with effects. I move the source value to their nearest common parent and pass values and update callbacks downward. That parent becomes the owner of the invariant. I lift only as far as necessary because higher placement can broaden rendering and coupling. Controlled child components remain reusable because they describe interactions without deciding the application's storage strategy.

**Real-World Analogy or Example:** Two display boards showing the same score should read one referee's scorebook instead of updating each other.

**Implementation Details:** Example — synchronized editor and preview:

```jsx
import { useState } from "react";

function NameEditor({ value, onChange }) {
  return <label>Name <input value={value}
    onChange={event => onChange(event.target.value)} /></label>;
}
function Greeting({ name }) {
  return <p>Hello, {name || "guest"}.</p>;
}
export default function SharedName() {
  const [name, setName] = useState("");
  return <><NameEditor value={name} onChange={setName} /><Greeting name={name} /></>;
}
```

The editor and preview cannot drift because only the parent stores the name. No effect is needed to synchronize duplicates.

<a id="r10-08"></a>
### Context API

**Simplest Definition:** Context passes a value through a component subtree without explicitly forwarding it at every level.

**How to Explain in an Interview:** Context is a dependency-delivery mechanism, not a complete state-management strategy by itself. A provider can expose state and actions from hooks, but consumers rerender when the provided value changes by identity. I split unrelated contexts and stabilize object values when that prevents unnecessary propagation. Context works well for broadly shared dependencies such as locale or theme. For frequent updates with many independently selected fields, a store with selector subscriptions may scale better than one large context object.

**Real-World Analogy or Example:** A building's public-address channel reaches all subscribed rooms; broadcasting every desk movement over that channel would be noisy.

**Implementation Details:** Example — stable value and a fail-fast consumer hook:

```jsx
import { createContext, useContext, useMemo, useState } from "react";

const ThemeContext = createContext(null);
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme requires ThemeProvider");
  return value;
}
```

Memoizing the object avoids identity changes from unrelated provider renders; it does not prevent consumers rerendering when `theme` actually changes.

---

<a id="r10-09"></a>
## 10.2 Redux

**Simplest Definition:** Redux manages shared state through a store, dispatched actions, and pure reducer-based transitions.

**How to Explain in an Interview:** Redux gives an application a predictable update pipeline. Components dispatch descriptions of events, reducers calculate the next state, and subscriptions expose the result. The important constraints are explicit updates, immutable state, and reducers without side effects. Modern Redux code normally uses Redux Toolkit rather than manually writing every action constant and switch statement. I choose it when shared workflows and debugging benefits justify a central model, not as a requirement for every React application or every local form field.

**Real-World Analogy or Example:** An accounting ledger changes through recorded transactions rather than people directly erasing balances wherever they are displayed.

**Implementation Details:** Example — dispatch a domain event through the baseline store:

```js
import { store, add } from "./store";

export function recordCompletedBatch(size) {
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new TypeError("Batch size must be a positive safe integer.");
  }
  store.dispatch(add(size));
  return store.getState().counter.value;
}
```

State inspection here is imperative; React rendering should subscribe with React Redux rather than reading `getState()` once.

<a id="r10-10"></a>
### Redux Fundamentals

**Simplest Definition:** Redux's core flow is dispatch an action, run reducers, store the next state, and notify subscribers.

**How to Explain in an Interview:** I explain Redux with one-way data flow. An interaction creates an action, dispatch sends it through middleware and reducers, and the store publishes the resulting state. Reducers must be deterministic and must not mutate previous state. Network calls and timers therefore run outside reducers. Predictability makes action history and replay useful, provided state and actions stay serializable. Redux Toolkit keeps these principles while reducing boilerplate through generated actions, Immer-powered reducers, and sensible store defaults for common development mistakes.

**Real-World Analogy or Example:** A scoreboard accepts a recorded scoring event, recalculates the total, and then updates every display.

**Implementation Details:** Example — observe changes and release the subscription:

```js
import { store, increment } from "./store";

export function observeNextIncrement(onValue) {
  const unsubscribe = store.subscribe(() => {
    onValue(store.getState().counter.value);
  });
  try {
    store.dispatch(increment());
  } finally {
    unsubscribe();
  }
}
```

`onValue` is a supplied callback. Subscribers observe state, not a guarantee of one callback per React render; React Redux handles UI subscription integration.

<a id="r10-11"></a>
### Store

**Simplest Definition:** The Redux store holds current state and exposes dispatch, getState, and subscribe.

**How to Explain in an Interview:** A Redux store is the container coordinating state transitions and subscriptions. I usually create one per client application and provide it above the components that need it. Creating a store during every render would reset state and break stable subscriptions. In server rendering I instead create one per request to avoid leaking data between users. The store is not a database or persistence mechanism: refreshing the page resets it unless I deliberately restore selected data through a separate persistence policy.

**Real-World Analogy or Example:** The store is a live control-room board, not the permanent archive where every historical record is automatically saved.

**Implementation Details:** Example — store factory for tests or request-scoped usage:

```js
import { configureStore } from "@reduxjs/toolkit";
import { counterReducer } from "./store";

export function makeStore(preloadedState) {
  return configureStore({
    reducer: { counter: counterReducer },
    preloadedState
  });
}
```

Do not pass unvalidated persisted or request-supplied state straight into this factory. The baseline `./store` is browser-only; an SSR application should keep reducers in a module without a shared store instance.

<a id="r10-12"></a>
### Actions

**Simplest Definition:** Actions are plain objects describing an event, normally with a string type and optional payload.

**How to Explain in an Interview:** I name actions to explain what happened rather than exposing arbitrary assignments everywhere. The type identifies the event and the payload carries the information reducers need. Redux Toolkit generates action creators so callers do not repeat string literals. I keep actions serializable because tooling, replay, and logging become less reliable with functions, DOM nodes, or class instances in payloads. An action can be handled by several reducers, which is useful when one domain event affects several related parts of the application.

**Real-World Analogy or Example:** “Item added to cart” is a business event that can update both cart contents and a badge count.

**Implementation Details:** Example — prepared event with normalized payload:

```js
import { createAction } from "@reduxjs/toolkit";

export const itemAdded = createAction("cart/itemAdded", (sku, quantity) => {
  if (typeof sku !== "string" || !sku ||
      !Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new TypeError("A SKU and positive integer quantity are required.");
  }
  return { payload: { sku, quantity } };
});

export const exampleAction = itemAdded("BOOK-REACT", 2);
```

The resulting value is `{ type, payload }`. Time or random IDs can be prepared before reduction, rather than generated inside a reducer.

<a id="r10-13"></a>
### Reducers

**Simplest Definition:** Reducers compute the next state from the previous state and an action without performing side effects.

**How to Explain in an Interview:** A reducer is a pure transition function. Given the same inputs it should return the same result without network calls, timers, or changes to objects owned by the previous state. In handwritten reducers I copy the changed path and preserve references for unchanged branches. In Redux Toolkit's slice reducers, Immer allows mutation-like syntax against a draft while producing immutable output. I do not apply that syntax to ordinary objects outside Immer or combine a draft mutation with returning a separate replacement.

**Real-World Analogy or Example:** A calculator computes the next balance from a transaction; it should not also call the bank or rewrite the old receipt.

**Implementation Details:** Example — plain reducer with structural sharing:

```js
const initialState = { byId: {}, selectedId: null };
export function tasksReducer(state = initialState, action) {
  if (action.type !== "tasks/renamed") return state;
  const { id, title } = action.payload;
  const existing = state.byId[id];
  if (!existing || existing.title === title) return state;
  return {
    ...state,
    byId: { ...state.byId, [id]: { ...existing, title } }
  };
}
```

Only the modified path receives new references. Object spreading the dictionary is O(n) in its number of entries, not a constant-time whole-state update.

<a id="r10-14"></a>
### Dispatch

**Simplest Definition:** Dispatch sends an action into the store's update pipeline.

**How to Explain in an Interview:** Dispatch is the supported way to request a Redux state transition. Plain actions normally reach reducers synchronously, while middleware can interpret other inputs such as thunk functions. I do not mutate getState results directly or dispatch while rendering a component. An event handler is usually the right place for a user-triggered update. For async thunks, the dispatch return value has special lifecycle behavior, so I use unwrap when a caller needs a rejected operation to behave like a rejected promise.

**Real-World Analogy or Example:** Dispatch is submitting a signed change request to the control room, rather than reaching into the display and changing its numbers.

**Implementation Details:** Example — one interaction dispatches a validated update:

```jsx
import { useDispatch } from "react-redux";
import { setStep } from "./store";

export default function StepChoice() {
  const dispatch = useDispatch();
  return <label>Increment size
    <select defaultValue="1" onChange={event => {
      const step = Number(event.target.value);
      if ([1, 5, 10].includes(step)) dispatch(setStep(step));
    }}>
      <option value="1">1</option><option value="5">5</option><option value="10">10</option>
    </select>
  </label>;
}
```

Requires the baseline provider. If other controls can change this setting, make the select controlled from `useSelector` to avoid a stale displayed choice.

<a id="r10-15"></a>
### Selectors

**Simplest Definition:** Selectors read or derive a specific view of state for consumers.

**How to Explain in an Interview:** I use selectors to keep components from depending on every detail of the store shape. A simple selector can return a field directly; expensive transformations or new arrays may benefit from memoization. Reference stability matters because React Redux normally compares selector results with strict equality. Returning a new object for every call can trigger avoidable rerenders. I store source facts and derive totals or filtered lists through selectors rather than keeping several manually synchronized versions of the same information.

**Real-World Analogy or Example:** A dashboard asks the accounting system for “outstanding total,” not for instructions on how every internal ledger table is arranged.

**Implementation Details:** Example — memoized derived result with stable references:

```js
import { createSelector } from "@reduxjs/toolkit";

const selectItems = state => state.cart.items;
export const selectCartSummary = createSelector(
  [selectItems],
  items => ({
    quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    totalCents: items.reduce(
      (sum, item) => sum + item.quantity * item.priceCents, 0
    )
  })
);
```

Standalone contract: `state.cart.items` is an immutable array of validated integer quantities and cents. Recalculation is O(n); unchanged input references reuse the previous summary.

<a id="r10-16"></a>
### Middleware

**Simplest Definition:** Middleware wraps dispatch to inspect, transform, delay, or react to actions before and after reduction.

**How to Explain in an Interview:** Middleware provides a place for cross-cutting behavior outside pure reducers. A middleware receives the store API, the next dispatch function, and an action, then normally forwards that action and returns the result. Forgetting next can block updates, while dispatching the same action from the middleware without a guard can create a loop. Redux Toolkit already includes useful defaults such as thunk support and development checks. I add narrowly scoped middleware and avoid logging entire actions when they might contain personal or sensitive data.

**Real-World Analogy or Example:** A mailroom can record a package's tracking category before forwarding it, but must not keep recirculating the same package forever.

**Implementation Details:** Example — dependency-injected action-type instrumentation, preserving defaults:

```js
import { configureStore } from "@reduxjs/toolkit";
import { counterReducer } from "./store";

export function makeInstrumentedStore(recordType) {
  const metrics = () => next => action => {
    const result = next(action);
    if (typeof action === "object" && action !== null &&
        typeof action.type === "string") {
      recordType(action.type);
    }
    return result;
  };
  return configureStore({
    reducer: { counter: counterReducer },
    middleware: getDefaultMiddleware => getDefaultMiddleware().concat(metrics)
  });
}
```

`recordType` is an explicit trusted, non-throwing instrumentation callback. Payloads are intentionally not recorded.

---

<a id="r10-17"></a>
## 10.3 Redux Toolkit

**Simplest Definition:** Redux Toolkit is the recommended set of APIs for writing modern Redux applications with less boilerplate and safer defaults.

**How to Explain in an Interview:** Redux Toolkit preserves Redux's architecture while reducing repetitive setup and common mistakes. configureStore wires reducers, middleware, and development tooling; createSlice generates actions and Immer-powered reducers; async thunks describe request lifecycles; and RTK Query manages server-state caching. React Redux supplies the component hooks separately. I do not assume every remote request needs a handwritten thunk because a query endpoint may already solve the caching problem. The choice depends on whether I am modeling a workflow or synchronizing remote data.

**Real-World Analogy or Example:** Toolkit is a standardized construction kit: the building principles remain the same, but common joints and safety checks come preassembled.

**Implementation Details:** Example — independent small client-state slice:

```js
import { createSlice } from "@reduxjs/toolkit";

const notifications = createSlice({
  name: "notifications",
  initialState: { unread: 0 },
  reducers: {
    received(state) { state.unread += 1; },
    allRead(state) { state.unread = 0; }
  }
});
export const { received, allRead } = notifications.actions;
export default notifications.reducer;
```

Register this reducer under a chosen key in `configureStore`. Mutation-like writes are valid here because the slice executes them against Immer drafts.

<a id="r10-18"></a>
### configureStore()

**Simplest Definition:** `configureStore()` creates a Redux store with reducer composition, middleware defaults, and development-tool integration.

**How to Explain in an Interview:** configureStore is my default store factory in modern Redux. I pass a reducer or a reducer map, optionally preload validated state, and extend middleware through the callback so default checks and thunk support remain intact. Development checks help detect mutation and nonserializable values, though I still design state to avoid those problems. I can control DevTools exposure and keep environment-specific setup outside feature reducers. For tests and server rendering, a factory provides isolated stores instead of sharing one mutable singleton.

**Real-World Analogy or Example:** It is the control-room installation procedure that connects the panels and safety alarms without requiring every team to wire them manually.

**Implementation Details:** Example — explicit preloaded state and DevTools policy:

```js
import { configureStore } from "@reduxjs/toolkit";
import { counterReducer } from "./store";

export function createAppStore({ development = false, initialCount = 0 } = {}) {
  if (!Number.isSafeInteger(initialCount)) {
    throw new TypeError("initialCount must be a safe integer");
  }
  return configureStore({
    reducer: { counter: counterReducer },
    preloadedState: { counter: { value: initialCount, step: 1 } },
    devTools: development,
    middleware: getDefaultMiddleware => getDefaultMiddleware()
  });
}
```

Pass the environment flag from the application's build/runtime configuration. Do not copy bundler-specific `process.env` assumptions into browser code without setup.

<a id="r10-19"></a>
### createSlice()

**Simplest Definition:** `createSlice()` combines a slice name, initial state, and case reducers to generate actions and a reducer.

**How to Explain in an Interview:** createSlice lets me define related state transitions together. The slice name prefixes generated action types, and reducers receive an Immer draft so focused assignments produce immutable results. I can either modify the draft or return a replacement, but not both in one case reducer. For cross-feature events or async thunk actions I use extraReducers. I keep side effects outside these functions and model meaningful events rather than making an enormous generic setter that lets any caller change arbitrary internal fields.

**Real-World Analogy or Example:** A vending machine exposes named operations such as selecting or canceling instead of allowing callers to rewrite its internal wiring.

**Implementation Details:** Example — preserve a selection invariant:

```js
import { createSlice } from "@reduxjs/toolkit";

const selection = createSlice({
  name: "selection",
  initialState: { ids: [], activeId: null },
  reducers: {
    selected(state, action) {
      if (!state.ids.includes(action.payload)) state.ids.push(action.payload);
      state.activeId = action.payload;
    },
    cleared() { return { ids: [], activeId: null }; }
  }
});
export const { selected, cleared } = selection.actions;
export const selectionReducer = selection.reducer;
```

`includes` is O(n). For very large ID sets, choose a serializable lookup structure rather than placing a mutable Set into ordinary Redux state.

<a id="r10-20"></a>
### createAsyncThunk()

**Simplest Definition:** `createAsyncThunk()` generates pending, fulfilled, and rejected actions around an asynchronous payload function.

**How to Explain in an Interview:** I use createAsyncThunk for async workflows that need explicit Redux lifecycle transitions but do not necessarily fit a query cache. The thunk receives a cancellation signal, and reducers decide how pending, success, and failure affect state. I check fetch statuses myself and use rejectWithValue for documented domain errors. A request identifier can prevent an older completion from replacing newer data. Dispatching a thunk returns an action-oriented promise, so a component uses unwrap when it wants success data or a catchable failure.

**Real-World Analogy or Example:** A job ticket records queued, completed, or rejected states, while its ticket number prevents an old result being attached to a newer job.

**Implementation Details:** Example — standalone `userRequest.js`, Redux Toolkit 2.x; latest request wins, canceled work does not become an ordinary error. Endpoint returns user JSON or 422 `{ errors: { email: string } }`.

```js
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export const fetchUser = createAsyncThunk("user/fetch", async (id, api) => {
  const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
    signal: api.signal
  });
  if (response.status === 422) {
    const body = await response.json();
    return api.rejectWithValue({
      message: "Invalid user request",
      email: typeof body.errors?.email === "string" ? body.errors.email : null
    });
  }
  if (!response.ok) throw new Error(`User request failed (${response.status})`);
  return response.json();
});
const userSlice = createSlice({
  name: "userRequest",
  initialState: { data: null, status: "idle", requestId: null, error: null },
  reducers: {},
  extraReducers: builder => builder
    .addCase(fetchUser.pending, (state, action) => {
      state.status = "loading";
      state.data = null;
      state.error = null;
      state.requestId = action.meta.requestId;
    })
    .addCase(fetchUser.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.data = action.payload;
      state.status = "success";
      state.requestId = null;
    })
    .addCase(fetchUser.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.status = action.meta.aborted ? "idle" : "error";
      state.error = action.meta.aborted ? null :
        (action.payload ?? { message: action.error.message });
      state.requestId = null;
    })
});
export const userRequestReducer = userSlice.reducer;
```

Register `userRequestReducer` in a store. An effect can dispatch the thunk and return `() => task.abort()`; event callers using `.unwrap()` must catch rejection. No retry is implemented, and request-ID guards do not cancel older server work automatically.

<a id="r10-21"></a>
### useSelector()

**Simplest Definition:** React Redux's `useSelector()` subscribes a component to a selected result from the store.

**How to Explain in an Interview:** useSelector reads state during rendering and subscribes the component to relevant store updates. By default it compares the new selected result with the previous one using strict equality. Returning a fresh object or array each time can therefore cause extra rerenders even if its contents are unchanged. I select individual primitives, use a memoized selector, or deliberately use shallowEqual for small result objects. Selectors must be pure because React and development checks may evaluate them more than once.

**Real-World Analogy or Example:** A temperature display should subscribe to temperature changes, not repaint whenever the building's inventory database updates.

**Implementation Details:** Example — compare a small selected object shallowly:

```jsx
import { shallowEqual, useSelector } from "react-redux";

export default function CounterStatus() {
  const { value, step } = useSelector(state => ({
    value: state.counter.value,
    step: state.counter.step
  }), shallowEqual);
  return <p>Current value: {value}; next increment: {step}</p>;
}
```

Requires the baseline provider. `shallowEqual` compares immediate fields, not deeply nested values; immutable updates are still essential for reliable change detection.

<a id="r10-22"></a>
### useDispatch()

**Simplest Definition:** React Redux's `useDispatch()` returns the dispatch function from the nearest Redux provider's store.

**How to Explain in an Interview:** useDispatch connects an interaction to the store without manually passing dispatch through every component. I call the hook at the top level and dispatch from event handlers or appropriately scoped effects, not during rendering. The dispatch reference is stable while the provider uses the same store. In TypeScript I use an application-typed dispatch hook so thunks are understood correctly. For async thunk callers, I distinguish dispatching the lifecycle action from awaiting and unwrapping its operation result.

**Real-World Analogy or Example:** A wall-mounted request button gives a room access to the building's control desk without moving the whole desk into the room.

**Implementation Details:** Example — strongly typed hook pattern, React Redux 9.1+ and TypeScript. This standalone module creates its own typed store.

```ts
import { configureStore, createSlice } from "@reduxjs/toolkit";
import { useDispatch } from "react-redux";

const counter = createSlice({
  name: "typedCounter", initialState: 0,
  reducers: { increment: state => state + 1 }
});
export const typedStore = configureStore({
  reducer: { counter: counter.reducer }
});
export type AppDispatch = typeof typedStore.dispatch;
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const increment = counter.actions.increment;
```

Mount `<Provider store={typedStore}>` for consumers of this module; do not combine this alternative store accidentally with the baseline provider.

<a id="r10-23"></a>
### RTK Query

**Simplest Definition:** RTK Query is Redux Toolkit's server-state fetching and caching system with generated React hooks.

**How to Explain in an Interview:** RTK Query reduces the need to handwrite request reducers and effects for ordinary remote data. I define an API slice with a base query and endpoints, register its reducer and middleware, and consume generated hooks. Tags connect successful mutations to affected cached queries. Query arguments identify cache entries, while local form drafts remain separate. fetchBaseQuery reports HTTP failures through its error result, and I expose those states in the UI. I still need runtime contracts, authorization, and deliberate optimistic-update handling where required.

**Real-World Analogy or Example:** It is a central library desk that checks out shared data copies and marks affected shelves for refresh after a record changes.

**Implementation Details:** Example — self-contained `tasksApi.jsx`, Redux Toolkit 2.x and React Redux 9. No retry wrapper is added.

```jsx
import { configureStore } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { Provider } from "react-redux";

export const tasksApi = createApi({
  reducerPath: "tasksApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api/" }),
  tagTypes: ["Task"],
  endpoints: build => ({
    tasks: build.query({
      query: () => "tasks?limit=50",
      providesTags: ["Task"]
    }),
    addTask: build.mutation({
      query: title => ({ url: "tasks", method: "POST", body: { title } }),
      invalidatesTags: (_result, error) => error ? [] : ["Task"]
    })
  })
});
const apiStore = configureStore({
  reducer: { [tasksApi.reducerPath]: tasksApi.reducer },
  middleware: getDefault => getDefault().concat(tasksApi.middleware)
});
export function TasksProvider({ children }) {
  return <Provider store={apiStore}>{children}</Provider>;
}
export const { useTasksQuery, useAddTaskMutation } = tasksApi;
export function TaskCount() {
  const { data, isLoading, isError } = useTasksQuery();
  if (isLoading) return <p role="status">Loading tasks…</p>;
  if (isError && !data) return <p role="alert">Tasks unavailable.</p>;
  return <div><p>{data.length} tasks</p>
    {isError && <p role="alert">Refresh failed; showing cached tasks.</p>}
  </div>;
}
```

Mount `TasksProvider` above `TaskCount`; GET contract is a bounded JSON array. Mutation `.unwrap()` rejects on failure and must be caught. This alternate provider is independent of the baseline counter store.

<a id="r10-24"></a>
### Redux DevTools

**Simplest Definition:** Redux DevTools displays action history and state changes to help inspect and reproduce state transitions.

**How to Explain in an Interview:** DevTools is valuable because Redux transitions are explicit and state is intended to be serializable. I inspect the action payload, the resulting diff, and whether an unexpected transition came from a component or middleware. Time travel recomputes or displays state history; it does not undo external effects such as a completed payment or network write. I also consider privacy and memory: large payloads and sensitive data should not be casually retained in action history, and production exposure needs an explicit policy.

**Real-World Analogy or Example:** A flight recorder helps explain how the controls changed, but replaying the recording does not physically reverse the aircraft's journey.

**Implementation Details:** Example — bounded development history with explicit enablement:

```js
import { configureStore } from "@reduxjs/toolkit";
import { counterReducer } from "./store";

export function createDebugStore(development) {
  return configureStore({
    reducer: { counter: counterReducer },
    devTools: development ? {
      name: "Counter interview demo",
      maxAge: 50,
      trace: false
    } : false
  });
}
```

Use the browser extension only when available; the store still runs without it. Avoid putting passwords or tokens into Redux at all rather than relying solely on display sanitizers.

---

<a id="r10-25"></a>
## 10.4 Other State Libraries

**Simplest Definition:** Other state libraries offer alternative models such as stores, atoms, observables, and state machines.

**How to Explain in an Interview:** I compare libraries by the mental model and subscription behavior they introduce. Zustand offers a small store with selectors, Jotai composes atoms, MobX tracks observable reads, and XState models explicit transitions and actors. A smaller API does not automatically mean a simpler application, and a state machine is not a universal replacement for a query cache. I consider team familiarity, debugging, SSR isolation, and ownership boundaries. Mixing several tools is reasonable only when each has a clear responsibility.

**Real-World Analogy or Example:** A workshop uses shelves, drawers, and labeled process boards for different needs rather than assuming one container organizes everything equally well.

**Implementation Details:** Example — plain architecture policy represented as a decision function, not a performance benchmark:

```ts
type Need = "isolated-ui" | "shared-client" | "remote-records" | "workflow";
export function chooseStartingModel(need: Need): string {
  switch (need) {
    case "isolated-ui": return "React useState/useReducer";
    case "shared-client": return "Context or one chosen client store";
    case "remote-records": return "RTK Query or TanStack Query";
    case "workflow": return "Reducer or explicit state machine";
  }
}
```

Versions used below: Zustand 5, Jotai 2, MobX 6 with `mobx-react-lite` 4, XState 5 with `@xstate/react` 5. They are alternatives, not requirements to install together.

<a id="r10-26"></a>
### Zustand

**Simplest Definition:** Zustand provides small external stores that React components read through selector-based hooks.

**How to Explain in an Interview:** Zustand puts state and update functions in a lightweight store without requiring a Redux-style action pipeline. Components subscribe to selected values, so I choose narrow selectors and maintain immutable updates. In version five I am careful about selectors that create fresh objects or arrays and use a stable selection strategy where needed. A module-level store is convenient for a browser SPA, but SSR or per-instance requirements need explicit store scoping. Remote-data freshness and mutation coordination still require a separate deliberate design.

**Real-World Analogy or Example:** A small shared noticeboard lets each employee watch only the section relevant to them.

**Implementation Details:** Example — Zustand 5 immutable nested update:

```jsx
import { create } from "zustand";

const useSettings = create(set => ({
  preferences: { compact: false, locale: "en" },
  toggleCompact: () => set(state => ({
    preferences: { ...state.preferences, compact: !state.preferences.compact }
  }))
}));
export default function CompactToggle() {
  const compact = useSettings(state => state.preferences.compact);
  const toggle = useSettings(state => state.toggleCompact);
  return <button aria-pressed={compact} onClick={toggle}>Compact layout</button>;
}
```

Zustand's default merge is shallow; replacing a nested object without copying preserved fields would lose `locale`.

<a id="r10-27"></a>
### Jotai

**Simplest Definition:** Jotai models state as small atoms that can depend on and update other atoms.

**How to Explain in an Interview:** Jotai makes state composition explicit through atoms rather than one large store shape. Primitive atoms hold source values, and derived atoms calculate values from other atoms. Components can subscribe to only the atoms they need and use a write-only hook when they only trigger updates. I define atoms with stable identities rather than recreating them carelessly during render. A Provider scopes atom values, which is useful for independent application regions and server rendering. Async atoms also need an appropriate loading and error strategy.

**Real-World Analogy or Example:** Spreadsheet cells hold values or formulas, and changing one cell updates only the dependent calculations.

**Implementation Details:** Example — Jotai 2 source and derived atoms with scoped values:

```jsx
import { atom, Provider, useAtomValue, useSetAtom } from "jotai";

const quantityAtom = atom(1);
const totalAtom = atom(get => get(quantityAtom) * 1250);
function PriceEditor() {
  const total = useAtomValue(totalAtom);
  const setQuantity = useSetAtom(quantityAtom);
  return <div>
    <button onClick={() => setQuantity(value => Math.min(value + 1, 10))}>
      Add one (maximum 10)
    </button>
    <output>Total: {total} cents</output>
  </div>;
}
export default function ScopedPriceEditor() {
  return <Provider><PriceEditor /></Provider>;
}
```

The total is derived rather than stored separately. Atoms live at module scope; each mounted Provider supplies an independent value scope.

<a id="r10-28"></a>
### MobX

**Simplest Definition:** MobX tracks observable state reads and updates reactive consumers when their dependencies change.

**How to Explain in an Interview:** MobX uses observable objects and dependency tracking rather than requiring every update to become a Redux action object. An observer component records which observable values it reads during rendering and reacts when those values change. Computed getters express derived state, while actions group modifications. This can feel natural for domain models, but implicit tracking requires discipline about where reads occur. I create stable model instances and avoid assuming that destructuring values outside the tracked render preserves reactivity. Async updates also need explicit action boundaries.

**Real-World Analogy or Example:** A spreadsheet automatically tracks which formulas depend on which cells instead of requiring a manual subscription for each dependency.

**Implementation Details:** Example — MobX 6 and `mobx-react-lite` 4, with per-component ownership:

```jsx
import { useState } from "react";
import { makeAutoObservable } from "mobx";
import { observer } from "mobx-react-lite";

class Cart {
  quantity = 1;
  priceCents = 1500;
  constructor() { makeAutoObservable(this); }
  get totalCents() { return this.quantity * this.priceCents; }
  addOne() { this.quantity += 1; }
}
export default observer(function CartView() {
  const [cart] = useState(() => new Cart());
  return <button onClick={() => cart.addOne()}>
    {cart.quantity} items: {cart.totalCents} cents
  </button>;
});
```

The getter is computed and the method is auto-annotated as an action. This instance is local; share it deliberately through context if several components need the same cart.

<a id="r10-29"></a>
### XState

**Simplest Definition:** XState models explicit states, events, transitions, and actors for application workflows.

**How to Explain in an Interview:** I use a state machine when the allowed transitions matter more than a collection of unrelated flags. A checkout can be editing, reviewing, or complete, and events determine which moves are legal. This prevents impossible combinations such as being both completed and awaiting review. XState version five also provides actors and lifecycle-aware invoked work. It adds modeling effort, so I reserve it for workflows that benefit from explicit coordination rather than using it for every boolean or treating it as automatic server caching.

**Real-World Analogy or Example:** A traffic signal changes through permitted phases; independent red, yellow, and green booleans could accidentally turn every light on.

**Implementation Details:** Example — XState 5 and `@xstate/react` 5, local review workflow:

```jsx
import { createMachine } from "xstate";
import { useMachine } from "@xstate/react";

const reviewMachine = createMachine({
  id: "review", initial: "editing",
  states: {
    editing: { on: { REVIEW: "reviewing" } },
    reviewing: { on: { BACK: "editing", CONFIRM: "complete" } },
    complete: { type: "final" }
  }
});
export default function ReviewFlow() {
  const [state, send] = useMachine(reviewMachine);
  return <div>
    <p>Stage: {state.value}</p>
    {state.matches("editing") && <button onClick={() => send({ type: "REVIEW" })}>Review</button>}
    {state.matches("reviewing") && <>
      <button onClick={() => send({ type: "BACK" })}>Back</button>
      <button onClick={() => send({ type: "CONFIRM" })}>Confirm local review</button>
    </>}
  </div>;
}
```

Completion here means local review only, not a server save. A network workflow needs invoked actors, explicit failure transitions, cancellation, and backend validation.

---

<a id="r10-30"></a>
## 10.5 Advanced State Management

**Simplest Definition:** Advanced state management addresses identity, consistency, persistence, asynchronous reconciliation, and scalable ownership boundaries.

**How to Explain in an Interview:** At larger scale I focus on invariants and update ownership. Related records benefit from stable IDs and normalization, derived values should not drift from their sources, and persisted data must be treated as untrusted versioned input. Optimistic changes need rollback and concurrency rules, while server data needs cache reconciliation. I also think about scope: browser tabs, signed-in users, and server-rendered requests must not accidentally share inappropriate state. These are architectural constraints that remain important regardless of which library implements subscriptions.

**Real-World Analogy or Example:** A warehouse needs item identifiers, inventory rules, and reconciliation procedures before faster barcode scanners can make it reliable.

**Implementation Details:** Example — explicit state ownership shape, TypeScript:

```ts
export type WorkspaceState = {
  session: { userId: string | null };
  navigation: { workspaceId: string | null; selectedTaskId: string | null };
  editor: { taskId: string; draftTitle: string; baseVersion: string } | null;
};
export const initialWorkspace: WorkspaceState = {
  session: { userId: null },
  navigation: { workspaceId: null, selectedTaskId: null },
  editor: null
};
```

The editor stores a draft and version, not a second authoritative task database. Clear user-specific drafts and caches when the authenticated identity changes.

<a id="r10-31"></a>
### State Normalization

**Simplest Definition:** Normalization stores records once by ID and represents relationships using those IDs.

**How to Explain in an Interview:** I normalize relational client state when the same entities appear in many views and need consistent updates. A lookup table stores each record once, and arrays of IDs describe ordering or membership. Updating one record then changes every view that selects it, instead of requiring edits to several nested copies. Redux Toolkit's entity adapter provides common operations and selectors. Normalization is not always necessary for a small response, and it does not replace query-cache invalidation or solve conflicts between server versions automatically.

**Real-World Analogy or Example:** A library stores one catalog record per book and references its ID from reading lists rather than copying the whole record into every list.

**Implementation Details:** Example — Redux Toolkit 2 entity adapter:

```js
import { createEntityAdapter, createSlice } from "@reduxjs/toolkit";

const tasks = createEntityAdapter({ sortComparer: (a, b) => a.title.localeCompare(b.title) });
const slice = createSlice({
  name: "tasks",
  initialState: tasks.getInitialState({ selectedId: null }),
  reducers: {
    tasksReceived: tasks.setAll,
    taskChanged: tasks.updateOne
  }
});
export const { tasksReceived, taskChanged } = slice.actions;
export const taskSelectors = tasks.getSelectors(state => state.tasks);
export const tasksReducer = slice.reducer;
```

Register under `tasks`; records require unique `id` and `title`. `updateOne` receives `{ id, changes }`. Lookup reads are typically O(1); immutable copying and sorted updates can still cost O(n) or more.

<a id="r10-32"></a>
### Immutable Updates

**Simplest Definition:** Immutable updates create new references for changed data while preserving the previous version and unchanged branches.

**How to Explain in an Interview:** Immutability helps React and selector subscriptions detect change through reference comparison and keeps earlier snapshots meaningful. I copy every changed level in handwritten updates, not just the root object. Unchanged branches can retain their references, so deep-cloning everything is usually wasteful. Redux Toolkit uses Immer to produce this structural sharing from draft mutations. Mutating a nested object in place can leave the UI stale, while unnecessary cloning can cause excessive rerenders and make memoization ineffective even when the displayed data did not change.

**Real-World Analogy or Example:** Revising one page of a document creates a new revision with that page replaced, rather than altering the archived original or photocopying the entire library.

**Implementation Details:** Example — copy a changed nested path:

```js
export function renameMember(state, memberId, name) {
  const member = state.members.byId[memberId];
  if (!member || member.name === name) return state;
  return {
    ...state,
    members: {
      ...state.members,
      byId: {
        ...state.members.byId,
        [memberId]: { ...member, name }
      }
    }
  };
}
```

Contract: normalized plain-object state with a `members.byId` dictionary. Unchanged member records keep identity; spreading the dictionary still takes time proportional to its entry count.

<a id="r10-33"></a>
### Derived State

**Simplest Definition:** Derived state is a value computed from existing source data rather than maintained as an independent fact.

**How to Explain in an Interview:** If a value can be calculated from current props or state, I usually calculate it during rendering or in a selector. Keeping a separate total, filtered list, or validity flag introduces synchronization paths that can be missed. Memoization is an optimization for expensive calculations or reference stability, not a correctness requirement. I also distinguish a deliberate snapshot, such as a user's editable draft, from an accidentally duplicated value. A snapshot has its own lifecycle and should not be silently overwritten by background changes.

**Real-World Analogy or Example:** An invoice total is the sum of its lines; manually editing a second total field invites disagreement with the actual items.

**Implementation Details:** Example — calculate filtering from source state:

```jsx
import { useMemo, useState } from "react";

export default function TaskFilter({ tasks }) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return tasks.filter(task => task.title.toLocaleLowerCase().includes(term));
  }, [tasks, query]);
  return <section>
    <label>Filter <input value={query} onChange={event => setQuery(event.target.value)} /></label>
    <p>{visible.length} matches</p>
    <ul>{visible.map(task => <li key={task.id}>{task.title}</li>)}</ul>
  </section>;
}
```

Filtering is O(n) per recomputation. `tasks` must update immutably; for a small list, omit `useMemo` unless profiling or reference stability justifies it.

<a id="r10-34"></a>
### State Persistence

**Simplest Definition:** Persistence restores selected state across reloads using storage with an explicit schema and lifetime.

**How to Explain in an Interview:** I persist only data that should survive, such as a non-sensitive preference, rather than serializing an entire store indiscriminately. Stored values are untrusted and may be malformed, outdated, or written by another tab. I validate a versioned schema and define migration or reset behavior. Browser storage can fail and is synchronous, so large frequent writes can hurt responsiveness. I never treat persisted permissions as authoritative or store passwords there. Server-rendered apps also need a deliberate hydration policy to avoid mismatched initial output.

**Real-World Analogy or Example:** A saved settings card can remind a hotel of your preferred room temperature, but it cannot prove that you currently have access to the room.

**Implementation Details:** Example — versioned, validated localStorage boundary returning explicit failures:

```js
const key = "study-preferences";
export function readPreferences() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { value: { theme: "light" }, problem: null };
    const data = JSON.parse(raw);
    if (data?.version !== 1 || !["light", "dark"].includes(data.theme)) {
      return { value: { theme: "light" }, problem: "Unsupported saved preferences." };
    }
    return { value: { theme: data.theme }, problem: null };
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof DOMException)) throw error;
    return { value: { theme: "light" }, problem: "Saved preferences could not be read." };
  }
}
export function writePreferences(theme) {
  if (!["light", "dark"].includes(theme)) throw new TypeError("Invalid theme");
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, theme }));
    return { ok: true };
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    return { ok: false, problem: "Preferences could not be saved." };
  }
}
```

Browser-only functions; callers surface `problem` appropriately instead of silently claiming persistence. Cross-tab changes require a `storage` listener, and SSR should not access localStorage during server rendering.

<a id="r10-35"></a>
### Optimistic UI

**Simplest Definition:** Optimistic UI shows an intended change immediately, before the server confirms it.

**How to Explain in an Interview:** Optimistic UI trades simpler timing for faster perceived interaction. I retain a confirmed snapshot or inverse patch, apply the tentative change, and restore it if the server rejects the operation. I then reconcile with authoritative data because the server may normalize or concurrently change the record. Overlapping optimistic edits are the hard case: rolling one back must not erase a later success. I either serialize conflicting operations or use versioned operations with a conflict policy. Critical irreversible actions may be better served by explicit pending feedback.

**Real-World Analogy or Example:** A café provisionally reserves a table while confirming availability, but must release that reservation if confirmation fails.

**Implementation Details:** Example — RTK Query inverse-patch rollback extending the `tasksApi` from the RTK Query topic. Contract: tasks list items contain `id` and `done`. All toggles for one item must be serialized by the owning UI; do not overlap this snapshot-based pattern.

```js
import { tasksApi } from "./tasksApi";

export const optimisticTasksApi = tasksApi.injectEndpoints({
  endpoints: build => ({
    toggleTask: build.mutation({
      query: ({ id, done }) => ({
        url: `tasks/${encodeURIComponent(id)}`,
        method: "PATCH",
        headers: { "Content-Type": "application/merge-patch+json" },
        body: { done }
      }),
      async onQueryStarted({ id, done }, { dispatch, queryFulfilled }) {
        const patch = dispatch(tasksApi.util.updateQueryData("tasks", undefined, draft => {
          const task = draft.find(item => item.id === id);
          if (task) task.done = done;
        }));
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        } finally {
          dispatch(tasksApi.util.invalidateTags(["Task"]));
        }
      }
    })
  })
});
export const { useToggleTaskMutation } = optimisticTasksApi;
```

The catch handles the known request-lifecycle rejection by rolling back, not by manufacturing success. The hook's error state remains available to display. Invalidate after either outcome to reconcile; enforce single-flight per item and use server versions for multi-client conflicts.

<a id="r10-36"></a>
### State Architecture

**Simplest Definition:** State architecture assigns ownership, scope, representation, and synchronization rules to each category of application data.

**How to Explain in an Interview:** I design state architecture by asking who owns each fact, who needs it, how long it lives, and what can invalidate it. URL state describes navigable choices, component state holds transient editing details, a client store coordinates shared local workflows, and a query cache owns remote snapshots. I avoid several stores claiming authority over the same record. I also define logout resets, cache invalidation, and conflict boundaries early. This makes later library choices smaller decisions instead of letting the library accidentally dictate the whole application.

**Real-World Analogy or Example:** A city's map, traffic-control system, and residents' travel plans describe related information but have different owners and update rules.

**Implementation Details:** Example — URL-owned filter parsing with validation and a bounded page size:

```js
export function readTaskRoute(search) {
  const params = new URLSearchParams(search);
  const status = params.get("status");
  const rawPage = Number(params.get("page") ?? "1");
  return {
    status: ["open", "closed"].includes(status) ? status : "open",
    page: Number.isSafeInteger(rawPage) && rawPage >= 1 && rawPage <= 10_000
      ? rawPage : 1,
    size: 20
  };
}
export function taskQueryKey(route, workspaceId) {
  return ["tasks", { workspaceId, status: route.status, page: route.page, size: route.size }];
}
```

Read location reactively through the application's router; changing history alone does not subscribe React. Include tenant/workspace identity in cache boundaries, enforce authorization on the server, and clear private caches and drafts when identity changes.
