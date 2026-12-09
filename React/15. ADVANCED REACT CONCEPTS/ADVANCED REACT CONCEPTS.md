Notes are prepared by Harshal Dhake

<pre>
<a href="#advanced-react">15. ADVANCED REACT CONCEPTS</a>
│   │
│   ├── <a href="#react-internals">15.1 React Internals</a>
│   │   ├── <a href="#fiber">Fiber Architecture</a>
│   │   ├── <a href="#reconciliation">Reconciliation</a>
│   │   ├── <a href="#render-commit">Render and Commit Phases</a>
│   │   ├── <a href="#batching">State Batching</a>
│   │   └── <a href="#scheduling">Scheduling</a>
│   │
│   ├── <a href="#component-patterns">15.2 Advanced Component Patterns</a>
│   │   ├── <a href="#hoc">Higher-Order Components</a>
│   │   ├── <a href="#render-props">Render Props</a>
│   │   ├── <a href="#compound">Compound Components</a>
│   │   ├── <a href="#controlled">Controlled Components</a>
│   │   ├── <a href="#headless">Headless Components</a>
│   │   └── <a href="#custom-hooks">Custom Hooks Pattern</a>
│   │
│   ├── <a href="#advanced-rendering">15.3 Advanced Rendering</a>
│
</pre>

> Examples target React 19 with a JSX-capable build and the automatic JSX runtime. Each code block is independent unless it names another file. These are teaching examples, not a complete application.
>
> The original roadmap stops at **15.3 Advanced Rendering**. Its existing topics are preserved here; no missing branches have been invented. Fiber and scheduling details describe a mental model, not stable public APIs.

<a id="advanced-react"></a>
# 15. ADVANCED REACT CONCEPTS

**Simplest Definition:** Advanced React combines an understanding of how React updates a screen with patterns that make complex components easier to reuse.

**How to Explain in an Interview:** I think about advanced React in two layers: how React schedules and commits updates, and how I design component APIs around that behavior. I keep rendering pure, give state a clear owner, and choose composition before complicated abstractions. When an interaction feels slow, I measure it before adding memoization or transitions. Understanding internals helps explain behavior, but I avoid depending on private implementation details because React can change those without preserving an application-facing contract.

**Real-World Analogy or Example:** A restaurant can reorganize its kitchen work without changing how customers order. React internals are the kitchen; component props are the public menu.

**Implementation Details:** A reusable component can leave ownership of data with its caller while owning a small interaction detail.

```jsx
import { useState } from "react";

function Disclosure({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{title}</summary>
      {open && children}
    </details>
  );
}

export default function App() {
  return (
    <Disclosure title="Shipping">
      <p>Standard shipping takes three working days.</p>
    </Disclosure>
  );
}
```

- The native disclosure supplies keyboard behavior; do not replace it with an unlabelled clickable `div`.
- Hiding by unmounting removes the child subtree's state. Keeping it mounted with CSS would have different state and effect behavior.

| Need | Starting point | Important nuance |
|---|---|---|
| Share markup | Composition | Prefer a small explicit prop API |
| Share stateful behavior | Custom Hook | Calls do not automatically share state |
| Keep typing responsive | Transition/deferred rendering | Does not move JavaScript to another thread |
| Find expensive rendering | React Profiler | Measure representative interactions |

---

<a id="react-internals"></a>
## 15.1 React Internals

**Simplest Definition:** React internals are the mechanisms that match components to stored state and turn requested updates into changes on the screen.

**How to Explain in an Interview:** React stores information about the mounted component tree and uses it to process updates. During rendering, it calculates what the interface should look like; during commit, it applies the accepted changes. Component type, position, and keys influence whether state is preserved. These ideas explain practical bugs such as an input unexpectedly resetting. I use that mental model when designing components, but I rely on documented behavior rather than inspecting internal fields or assuming a particular scheduling implementation.

**Real-World Analogy or Example:** A seating chart tracks which guest owns each seat. Changing the identity assigned to a seat can replace the guest's belongings rather than merely repaint the chair.

**Implementation Details:** Changing a component's key intentionally starts a new state lifetime.

```jsx
import { useState } from "react";

function Draft({ recipient }) {
  const [text, setText] = useState("");
  return (
    <label>
      Message to {recipient}
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </label>
  );
}

export default function Mail() {
  const [recipient, setRecipient] = useState("Ada");
  return (
    <>
      <button onClick={() => setRecipient("Ada")}>Ada</button>
      <button onClick={() => setRecipient("Lin")}>Lin</button>
      <Draft key={recipient} recipient={recipient} />
    </>
  );
}
```

- A different key resets the draft, preventing a message for one recipient from appearing for another.
- Preserve drafts in parent state keyed by recipient if the product instead requires switching back without losing work.

```mermaid
flowchart LR
  A[State update] --> B[Render: calculate candidate UI]
  B --> C{Accepted?}
  C -->|Yes| D[Commit DOM changes]
  C -->|Restart or abandon| B
  D --> E[Effects synchronize external systems]
```

---

<a id="fiber"></a>
### Fiber Architecture

**Simplest Definition:** Fiber is React's internal representation of component work. It helps React track state and organize rendering into units it can schedule.

**How to Explain in an Interview:** Fiber lets React represent rendering work as a tree of units instead of treating every update as one indivisible recursive operation. React can prioritize, pause, or restart some rendering work before committing a result. That does not mean my component function runs on a background thread, or that arbitrary synchronous code becomes interruptible. The application-level consequence is that rendering must stay pure: a render attempt may be repeated or abandoned, so it cannot safely perform purchases, subscriptions, or other external mutations.

**Real-World Analogy or Example:** An editor can rearrange draft paragraphs before publishing an article. Readers only see the accepted edition, not every abandoned draft.

**Implementation Details:** Use public APIs to observe completed work; never read undocumented Fiber fields from DOM nodes.

```jsx
import { Profiler, useState } from "react";

function reportRender(id, phase, actualDuration) {
  console.info({ id, phase, actualDuration });
}

export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Profiler id="counter" onRender={reportRender}>
      <button onClick={() => setCount((value) => value + 1)}>
        Count: {count}
      </button>
    </Profiler>
  );
}
```

- Profiler reports committed render measurements, not a supported view into Fiber internals.
- Profiling adds overhead. Production profiling requires a suitable profiling build; development timings are not production benchmarks.
- Do not infer the number of Fiber units or scheduling decisions from one callback.

---

<a id="reconciliation"></a>
### Reconciliation

**Simplest Definition:** Reconciliation is React's process of matching the next component tree to the previous one so it can preserve the right state and update the right elements.

**How to Explain in an Interview:** React compares the new element description with the previous tree and decides what can be reused. Type and position matter, and keys identify siblings when items move. Stable domain identifiers help a list item keep its own state during sorting or insertion. An array index can attach state to the wrong item when positions change. Keys are local to a sibling list, not global database identities, and changing a key deliberately tells React to replace that component rather than preserve it.

**Real-World Analogy or Example:** A teacher tracks students by student number rather than row position, so moving desks does not transfer one student's unfinished assignment to another.

**Implementation Details:** The editable input remains associated with the same task after reordering.

```jsx
import { useState } from "react";

const initialTasks = [
  { id: "task-a", title: "Write tests" },
  { id: "task-b", title: "Review changes" },
];

export default function TaskList() {
  const [tasks, setTasks] = useState(initialTasks);
  return (
    <>
      <button onClick={() => setTasks((items) => [...items].reverse())}>
        Reverse
      </button>
      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <label>
              Draft for {task.title}
              <input defaultValue={task.title} />
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}
```

- `key` is consumed by React; pass `id` separately if a child needs it.
- Random keys generated during render force remounts. Stable keys do not, by themselves, prevent re-renders.

---

<a id="render-commit"></a>
### Render and Commit Phases

**Simplest Definition:** Render calculates the next interface. Commit applies the chosen changes to the DOM and connects the result to the outside world.

**How to Explain in an Interview:** In the render phase React calls components to calculate an element tree, and this work must be pure because it may run more than once. The commit phase applies the accepted DOM changes and attaches refs. Layout effects run after DOM updates and before repaint; passive effects synchronize external systems after commit, with timing that can vary around interactions. I do not equate render with a visible update, and I avoid using an effect to calculate data that can be derived directly while rendering.

**Real-World Analogy or Example:** An architect draws multiple plans before construction. Measuring a completed doorway belongs after the doorway exists, not while drawing a speculative plan.

**Implementation Details:** DOM measurements require a committed element.

```jsx
import { useLayoutEffect, useRef, useState } from "react";

export default function MeasuredLabel({ text }) {
  const labelRef = useRef(null);
  const [width, setWidth] = useState(null);

  useLayoutEffect(() => {
    const node = labelRef.current;
    if (node !== null) {
      setWidth(Math.round(node.getBoundingClientRect().width));
    }
  }, [text]);

  return (
    <>
      <span ref={labelRef}>{text}</span>
      <output>{width === null ? "Not measured" : `${width}px`}</output>
    </>
  );
}
```

- This measures text changes, not all later font or container-size changes; use `ResizeObserver` with cleanup for that requirement.
- Layout effects block paint. Prefer CSS layout or `useEffect` when pre-paint measurement is unnecessary.
- Layout effects do not run during server rendering.

---

<a id="batching"></a>
### State Batching

**Simplest Definition:** Batching lets React process several state updates together instead of committing a separate screen update for every setter call.

**How to Explain in an Interview:** React batches many updates to avoid unnecessary intermediate commits. With a modern React root, automatic batching also covers common asynchronous callbacks such as timers and promises. A setter still queues an update; it does not mutate the value captured by the current render. When multiple updates depend on the previous value, I use updater functions so React can apply the queue correctly. I avoid relying on an exact render count because development checks, priorities, and other updates can change how rendering is scheduled.

**Real-World Analogy or Example:** A cashier totals several items before printing one receipt. Three instructions to add one item differ from three instructions to replace the total with the same number.

**Implementation Details:** Each updater receives the result of the preceding queued update.

```jsx
import { useState } from "react";

export default function Score() {
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState("Ready");

  function awardBonus() {
    setScore((previous) => previous + 1);
    setScore((previous) => previous + 1);
    setScore((previous) => previous + 1);
    setMessage("Three points awarded");
  }

  return (
    <>
      <button onClick={awardBonus}>Award bonus</button>
      <p>{score}: {message}</p>
    </>
  );
}
```

- Calling `setScore(score + 1)` three times queues the same replacement value, not three increments.
- Updaters must be pure; React may invoke them again in development checks.
- Separate intentional clicks remain separate events. Batching is not a transaction across unrelated requests.

---

<a id="scheduling"></a>
### Scheduling

**Simplest Definition:** Scheduling is how React decides which pending UI work to handle first so urgent interactions can stay responsive.

**How to Explain in an Interview:** React can assign different priorities to updates. Typing into an input should feel immediate, while recalculating a large results area can often wait. A transition marks the nonurgent state update, allowing React to interrupt its rendering when urgent work arrives. It does not postpone the callback itself or move a costly synchronous loop to a worker. I first reduce unnecessary computation, then use scheduling APIs where delayed visual results are acceptable and the interface clearly communicates that older results are still displayed.

**Real-World Analogy or Example:** A support desk can pause a long report to answer a ringing phone. It still needs smaller tasks or another worker if one calculation monopolizes the whole desk.

**Implementation Details:** Keep the input's controlled state outside the transition.

```jsx
import { memo, useState, useTransition } from "react";

const Results = memo(function Results({ query, names }) {
  const matches = names.filter((name) =>
    name.toLowerCase().includes(query.toLowerCase())
  );
  return <ul>{matches.map((name) => <li key={name}>{name}</li>)}</ul>;
});

const defaultNames = ["Ada", "Grace", "Linus"];

export default function Search({ names = defaultNames }) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <>
      <label>
        Search names
        <input value={input} onChange={(event) => {
          const value = event.target.value;
          setInput(value);
          startTransition(() => setQuery(value));
        }} />
      </label>
      <p role="status">{isPending ? "Updating results" : "Results ready"}</p>
      <Results query={query} names={names} />
    </>
  );
}
```

- Example names must be unique for these keys. Production records should use stable IDs.
- `memo` can skip the results subtree during the urgent update when its props are unchanged; stable caller-supplied arrays help.
- Filtering inside one component call still executes synchronously. For genuinely large datasets, consider indexing, virtualization, or a worker.

---

<a id="component-patterns"></a>
## 15.2 Advanced Component Patterns

**Simplest Definition:** Component patterns are repeatable ways to divide responsibilities between reusable behavior, appearance, and state ownership.

**How to Explain in an Interview:** I choose a component pattern based on what needs to vary. Ordinary composition works for most layouts; a render prop lets the caller choose markup, a custom Hook shares stateful behavior, and compound components coordinate a related family of controls. Higher-order components remain useful in some integrations but can hide dependencies and add wrapper layers. The goal is not to use the most sophisticated pattern. It is to make ownership, accessibility, and the extension points obvious without adding unnecessary coupling.

**Real-World Analogy or Example:** A reusable picture frame defines structure while callers provide the picture and caption; it does not need to understand every kind of artwork.

**Implementation Details:** Begin with explicit composition before introducing context or wrapper factories.

```jsx
function Panel({ title, actions, children }) {
  return (
    <section>
      <header>
        <h2>{title}</h2>
        {actions}
      </header>
      <div>{children}</div>
    </section>
  );
}

export default function AccountSummary() {
  return (
    <Panel title="Account" actions={<a href="/settings">Edit settings</a>}>
      <p>Your account is active.</p>
    </Panel>
  );
}
```

| Pattern | Caller controls | Watch for |
|---|---|---|
| Composition | Children and named slots | Too many loosely related props |
| Render prop | Output markup | Function identity and nesting |
| Compound components | Arrangement of coordinated parts | Hidden context requirements |
| Controlled component | Current value | Missing or inconsistent owner updates |
| Custom Hook | Behavior integration | Accidentally expecting shared state |
| HOC | Wrapped component | Prop collisions and component identity |

---

<a id="hoc"></a>
### Higher-Order Components

**Simplest Definition:** A higher-order component is a function that accepts a component and returns another component that adds behavior or presentation.

**How to Explain in an Interview:** A higher-order component wraps an existing component behind a new component API. It is useful when an integration needs to decorate many components consistently, especially in older libraries or cross-cutting presentation. I create the wrapper outside rendering so its identity stays stable, pass unrelated props through, and document any props it consumes. The trade-off is indirection: wrappers can hide dependencies, collide with prop names, and complicate refs or static properties, so composition or a Hook is often clearer for new code.

**Real-World Analogy or Example:** A gift-wrapping service adds packaging without changing the product inside. Its own instructions must not overwrite the product's actual features.

**Implementation Details:** The wrapper consumes `loading` and forwards the remaining props.

```jsx
function withLoading(Component) {
  function WithLoading({ loading, ...props }) {
    if (loading) return <p role="status">Loading profile</p>;
    return <Component {...props} />;
  }
  WithLoading.displayName =
    `WithLoading(${Component.displayName || Component.name || "Component"})`;
  return WithLoading;
}

function Profile({ name }) {
  return <p>Profile: {name}</p>;
}

const LoadableProfile = withLoading(Profile);

export default function App() {
  return <LoadableProfile loading={false} name="Ada" />;
}
```

- Do not call `withLoading(Profile)` inside `App`; recreating the component type can reset descendant state.
- The example replaces the wrapped subtree while loading, so it unmounts that subtree. Use an overlay if state must remain mounted.
- Static properties are not automatically copied. Ref behavior must be designed explicitly for the supported React version.

---

<a id="render-props"></a>
### Render Props

**Simplest Definition:** A render prop is a function passed to a component so the caller can decide what to display using that component's data or behavior.

**How to Explain in an Interview:** With a render prop, a component owns behavior and calls a caller-provided function to produce the UI. For example, a toggle controller can expose its value and an action without deciding whether the result is a button, a status indicator, or another layout. This provides flexible composition without inheritance. The cost is extra nesting and function props that may defeat shallow memoization. I prefer a custom Hook when the behavior does not need a component boundary or a specialized rendering contract.

**Real-World Analogy or Example:** A weather service supplies temperature data while each customer decides whether to draw a chart, show a number, or display a warning.

**Implementation Details:** A function-valued child is a common render-prop form.

```jsx
import { useState } from "react";

function Toggle({ children }) {
  const [on, setOn] = useState(false);
  return children({
    on,
    toggle: () => setOn((previous) => !previous),
  });
}

export default function Notifications() {
  return (
    <Toggle>
      {({ on, toggle }) => (
        <button type="button" aria-pressed={on} onClick={toggle}>
          Notifications {on ? "on" : "off"}
        </button>
      )}
    </Toggle>
  );
}
```

- The render function executes during `Toggle` rendering; keep it pure.
- Do not call Hooks inside this callback. Extract a real component if its UI needs its own Hooks.
- A new callback each render is normally fine; optimize only after measuring.

---

<a id="compound"></a>
### Compound Components

**Simplest Definition:** Compound components are related components that cooperate through shared state while letting callers arrange their parts.

**How to Explain in an Interview:** Compound components expose a coordinated family, such as a root, a toggle, and a panel. The root owns state and provides it through context; the parts consume only the information they need. This keeps the caller's markup expressive without threading coordination props through every level. The trade-off is an implicit provider dependency and potentially broader re-rendering when context changes. I add clear misuse errors, preserve accessible relationships, and avoid using this pattern where a single small component would be simpler.

**Real-World Analogy or Example:** A lamp's switch and bulb are separate parts connected to the same circuit. Moving them in the room does not require each part to own its own power state.

**Implementation Details:** The public parts share one disclosure state and connect the button to the panel.

```jsx
import { createContext, useContext, useId, useState } from "react";

const DisclosureContext = createContext(null);

function useDisclosureContext() {
  const value = useContext(DisclosureContext);
  if (value === null) {
    throw new Error("Disclosure parts require a Disclosure parent.");
  }
  return value;
}

function Disclosure({ children }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <DisclosureContext.Provider value={{ open, setOpen, panelId }}>
      {children}
    </DisclosureContext.Provider>
  );
}

function DisclosureButton({ children }) {
  const { open, setOpen, panelId } = useDisclosureContext();
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      onClick={() => setOpen((value) => !value)}
    >
      {children}
    </button>
  );
}

function DisclosurePanel({ children }) {
  const { open, panelId } = useDisclosureContext();
  return <div id={panelId} hidden={!open}>{children}</div>;
}

export default function Help() {
  return (
    <Disclosure>
      <DisclosureButton>Delivery details</DisclosureButton>
      <DisclosurePanel>Delivery takes three working days.</DisclosurePanel>
    </Disclosure>
  );
}
```

- This contract supports one button/panel pair per root; nested roots get independent state and IDs.
- A newly created provider object can notify consumers on parent renders. Memoization may help measured cases, but is not a correctness requirement.
- A disclosure is not a modal or a full accordion; those require additional interaction rules.

---

<a id="controlled"></a>
### Controlled Components

**Simplest Definition:** A controlled component receives its current value from its parent and reports requested changes back to that parent.

**How to Explain in an Interview:** A controlled component has an explicit state owner. It displays the value received through props and calls a callback when the user requests a change; the parent decides whether and how to update the value. This makes synchronization, validation, and resetting predictable because there is one source of truth. The trade-off is wiring and potentially frequent owner updates. I avoid duplicating a prop into local state without a clear draft model, and I do not switch an input between controlled and uncontrolled modes.

**Real-World Analogy or Example:** A thermostat display shows the building controller's setting. Pressing a button requests a new temperature rather than creating a separate hidden temperature setting.

**Implementation Details:** The checkbox always receives a boolean and reports the next checked state.

```jsx
import { useState } from "react";

function ConsentCheckbox({ checked, onCheckedChange }) {
  return (
    <label>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onCheckedChange(event.target.checked)}
      />
      Send product updates
    </label>
  );
}

export default function Preferences() {
  const [consent, setConsent] = useState(false);
  return (
    <>
      <ConsentCheckbox checked={consent} onCheckedChange={setConsent} />
      <button type="button" onClick={() => setConsent(false)}>
        Reset
      </button>
    </>
  );
}
```

- For text inputs, initialize controlled state to `""`, not `undefined`.
- `defaultValue` and `defaultChecked` supply uncontrolled initial values; they are not replacements for controlled props.
- Browser UI state is not proof of consent recorded by a server; persistence needs an authenticated, validated request.

---

<a id="headless"></a>
### Headless Components

**Simplest Definition:** A headless component provides behavior and interaction state while leaving the visual presentation to its caller.

**How to Explain in an Interview:** Headless design separates the behavior contract from styling. A disclosure can provide whether it is open and the attributes needed to connect its trigger and panel, while the caller chooses classes and layout. This is useful in design systems where several products need consistent interactions with different appearances. The nuance is that headless does not mean accessibility is automatic. Callers must preserve the provided semantics and keyboard behavior, and complex widgets such as comboboxes usually deserve a carefully tested accessibility library.

**Real-World Analogy or Example:** A car chassis supplies steering and brakes while different body designs change its appearance. Removing the brake linkage while restyling it still breaks the contract.

**Implementation Details:** The behavior component returns state and semantic props rather than imposing markup.

```jsx
import { useId, useState } from "react";

function HeadlessDisclosure({ children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return children({
    buttonProps: {
      type: "button",
      "aria-expanded": open,
      "aria-controls": id,
      onClick: () => setOpen((value) => !value),
    },
    panelProps: { id, hidden: !open },
  });
}

export default function ShippingInfo() {
  return (
    <HeadlessDisclosure>
      {({ buttonProps, panelProps }) => (
        <section className="shipping-card">
          <button {...buttonProps}>Shipping information</button>
          <div {...panelProps}>Tracked delivery is available.</div>
        </section>
      )}
    </HeadlessDisclosure>
  );
}
```

- Keep the trigger a native button. Applying these props to a `div` loses native keyboard support.
- Overriding `onClick`, `id`, or ARIA attributes after spreading the props can break the interaction contract.
- Headless is a design approach; render props, compound components, and Hooks can all implement it.

---

<a id="custom-hooks"></a>
### Custom Hooks Pattern

**Simplest Definition:** A custom Hook packages reusable React behavior into a function whose name starts with `use`.

**How to Explain in an Interview:** A custom Hook shares stateful logic without prescribing markup. It can combine built-in Hooks to manage a subscription, a timer, or a domain interaction and expose a small, meaningful API. Each call normally owns independent state; extracting a Hook does not make that state global. I keep dependencies honest, clean up external resources, and return values that match the caller's needs. I avoid vague lifecycle wrappers because they often hide dependency bugs rather than expressing the actual synchronization problem.

**Real-World Analogy or Example:** Two kitchens can use the same recipe without sharing the same bowl. Two Hook calls reuse instructions, not automatically the same state instance.

**Implementation Details:** This Hook subscribes to a browser media query and releases the subscription.

```jsx
import { useEffect, useState } from "react";

function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    function update() {
      setMatches(media.matches);
    }
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

export default function MotionPreference() {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  return <p>Reduced motion: {reducedMotion ? "requested" : "not requested"}</p>;
}
```

- Assumes a modern browser with `MediaQueryList.addEventListener`.
- `false` is an explicit initial snapshot, not an error fallback; the actual preference is read after mount. Server and initial client markup agree, but a post-mount update can occur.
- Use CSS media queries for purely visual behavior. A reusable external-store integration can use `useSyncExternalStore` when snapshot consistency matters.

---

<a id="advanced-rendering"></a>
## 15.3 Advanced Rendering

**Simplest Definition:** Advanced rendering uses React's loading and scheduling tools to show useful content while some UI work is delayed or unavailable.

**How to Explain in an Interview:** I treat rendering features as tools for a specific user experience. Suspense can show a fallback while a supported resource, such as a lazy component, is pending. Transitions can keep an already useful screen responsive while React prepares an update. Error boundaries handle rendering failures rather than treating every failure as loading. These tools do not make arbitrary fetch calls suspend or turn synchronous work into parallel execution. I choose boundaries around meaningful interface regions and test loading, failure, and recovery separately.

**Real-World Analogy or Example:** A museum keeps its lobby open while preparing one exhibit. A temporary sign explains the wait without closing the entire building.

**Implementation Details:** These two files demonstrate a supported Suspense source: a dynamic component import.

```jsx
// App.jsx
import { lazy, Suspense, useState } from "react";

const Details = lazy(() => import("./Details.jsx"));

export default function App() {
  const [showDetails, setShowDetails] = useState(false);
  return (
    <>
      <h1>Order summary</h1>
      <button type="button" onClick={() => setShowDetails(true)}>
        Show delivery details
      </button>
      {showDetails && (
        <Suspense fallback={<p role="status">Loading delivery details</p>}>
          <Details />
        </Suspense>
      )}
    </>
  );
}
```

```jsx
// Details.jsx
export default function Details() {
  return <p>Your delivery includes tracking updates.</p>;
}
```

- Declare `lazy` outside the component so the component identity and loader are stable.
- A rejected dynamic import is an error, not a pending state. Place an application error boundary above this region to provide recovery UI.
- An ordinary `fetch` inside `useEffect` does not activate Suspense. Use explicit loading state or a framework/library with documented Suspense integration.
- Only the existing category is expanded here because the source contains no child topics after it.
