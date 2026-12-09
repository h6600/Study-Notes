Notes are prepared by Harshal Dhake

<pre>
<a href="#r4">4. REACT STATE AND EVENT HANDLING</a>
│   │
│   ├── <a href="#r4-1">4.1 State Fundamentals</a>
│   │   ├── <a href="#r4-2">What is State?</a>
│   │   ├── <a href="#r4-3">Local State</a>
│   │   ├── <a href="#r4-4">State Updates</a>
│   │   ├── <a href="#r4-5">Immutable Updates</a>
│   │   ├── <a href="#r4-6">State vs Props</a>
│   │   └── <a href="#r4-7">Derived State</a>
│   │
│   ├── <a href="#r4-8">4.2 Event Handling</a>
│   │   ├── <a href="#r4-9">onClick</a>
│   │   ├── <a href="#r4-10">onChange</a>
│   │   ├── <a href="#r4-11">onSubmit</a>
│   │   ├── <a href="#r4-12">onKeyDown</a>
│   │   ├── <a href="#r4-13">Event Objects</a>
│   │   ├── <a href="#r4-14">Event Propagation</a>
│   │   └── <a href="#r4-15">Passing Arguments</a>
│   │
│   ├── <a href="#r4-16">4.3 Conditional Rendering</a>
│   │   ├── <a href="#r4-17">if / else</a>
│   │   ├── <a href="#r4-18">Ternary Operator</a>
│   │   ├── <a href="#r4-19">Logical AND (&amp;&amp;)</a>
│   │   ├── <a href="#r4-20">Null Rendering</a>
│   │   └── <a href="#r4-21">Conditional Components</a>
│   │
│   └── <a href="#r4-22">4.4 Lists and Keys</a>
│       ├── <a href="#r4-23">map()</a>
│       ├── <a href="#r4-24">Rendering Arrays</a>
│       ├── <a href="#r4-25">Unique Keys</a>
│       ├── <a href="#r4-26">Stable Keys</a>
│       └── <a href="#r4-27">List Reconciliation</a>
│
</pre>

<a id="r4"></a>
# 4. REACT STATE AND EVENT HANDLING

**Simplest Definition:** State remembers information between renders; events describe user interactions that can change it.

**How to Explain in an Interview:** I think of a React interface as a view of current inputs and state. A user event requests a state update, React renders a new description, and the commit phase applies necessary DOM changes. I keep render logic pure and put interaction-specific work in handlers. State is a snapshot, not a mutable variable I can immediately overwrite. Choosing minimal state and stable list identities prevents many bugs before performance tuning becomes necessary.

**Real-World Analogy or Example:** A shopping basket remembers quantity; clicking plus requests a new basket display rather than editing the price label manually.

**Implementation Details:** Examples use React 19+ JSX with a configured JSX transform. Each fence is an independent teaching example unless its text says otherwise.

```jsx
import { useState } from "react";

export default function Basket() {
  const [quantity, setQuantity] = useState(1);
  return <button onClick={() => setQuantity(q => q + 1)}>
    {quantity} items — ${quantity * 12}
  </button>;
}
```

---

<a id="r4-1"></a>
## 4.1 State Fundamentals

**Simplest Definition:** State fundamentals explain ownership, updates, and how to avoid storing redundant information.

**How to Explain in an Interview:** I start by identifying which information genuinely changes and which component owns it. State belongs at the closest common owner of the components that need to coordinate. Props carry values downward, while callbacks communicate requested changes upward. Updates should preserve old snapshots through immutability. I calculate values such as totals from existing inputs instead of maintaining another synchronized state variable. This makes transitions easier to reason about and reduces inconsistent intermediate screens during updates.

**Real-World Analogy or Example:** One thermostat owns the target temperature; displays read it rather than each maintaining a competing setting.

**Implementation Details:** This owner coordinates two children without duplicating quantity or total.

```jsx
import { useState } from "react";

function Quantity({ value, onIncrement }) {
  return <button onClick={onIncrement}>Quantity: {value}</button>;
}
function Total({ quantity }) {
  return <output>Total: ${quantity * 8}</output>;
}
export default function Order() {
  const [quantity, setQuantity] = useState(1);
  return <>
    <Quantity value={quantity} onIncrement={() => setQuantity(q => q + 1)} />
    <Total quantity={quantity} />
  </>;
}
```

<a id="r4-2"></a>
### What is State?

**Simplest Definition:** State is component-associated memory that React retains and uses to trigger new renders.

**How to Explain in an Interview:** A normal local variable is recreated when a component function runs, so changing it does not tell React to update the screen. State persists for a component identity and its setter schedules another render. Each render sees a fixed snapshot, including the handlers created during that render. I therefore avoid expecting the current variable to change after calling its setter. State also disappears when that component identity is removed, which matters for forms and conditional screens.

**Real-World Analogy or Example:** State is a scoreboard's stored score, while a render is a photograph of the scoreboard at one instant.

**Implementation Details:** Initializers should be pure; development Strict Mode can call them twice.

```jsx
import { useState } from "react";

export default function Scoreboard() {
  const [score, setScore] = useState(0);
  function awardPoint() {
    setScore(previous => previous + 1);
    // score still refers to this render's snapshot here.
  }
  return <button onClick={awardPoint}>Score: {score}</button>;
}
```

<a id="r4-3"></a>
### Local State

**Simplest Definition:** Local state is owned by a particular mounted component instance.

**How to Explain in an Interview:** I use local state for information that only one component or a small subtree needs, such as whether a details panel is open. Two instances of the same component get independent state because React associates memory with their positions and keys. I lift state only when multiple consumers must agree on one value. Putting everything into global state creates unnecessary coupling, while leaving shared state duplicated locally creates synchronization bugs. Ownership should follow actual coordination needs rather than component size.

**Real-World Analogy or Example:** Each hotel room has its own light switch; opening one room's details should not open every room.

**Implementation Details:** Rendering two panels creates two independent `open` values.

```jsx
import { useState } from "react";

function Details({ title, children }) {
  const [open, setOpen] = useState(false);
  return <section>
    <button aria-expanded={open} onClick={() => setOpen(v => !v)}>{title}</button>
    {open && <div>{children}</div>}
  </section>;
}
export default function Rooms() {
  return <>
    <Details title="Room A">Double bed</Details>
    <Details title="Room B">Twin beds</Details>
  </>;
}
```

<a id="r4-4"></a>
### State Updates

**Simplest Definition:** A state setter queues a replacement value or a function that computes the next value.

**How to Explain in an Interview:** When the next state depends on the previous state, I pass a functional updater. React processes those functions in order, so several increments compose correctly even when updates are batched. Passing a value calculated from the current snapshot repeatedly can instead request the same replacement multiple times. Setters do not return a promise to await for rendering. Updaters must be pure because React may run them more than once in development to detect accidental side effects.

**Real-World Analogy or Example:** Three instructions to add one dollar compose; three instructions to set the balance to the photographed balance plus one do not.

**Implementation Details:** Side effects such as analytics belong outside the updater.

```jsx
import { useState } from "react";

export default function Counter() {
  const [count, setCount] = useState(0);
  function addThree() {
    setCount(c => c + 1);
    setCount(c => c + 1);
    setCount(c => c + 1);
  }
  return <button onClick={addThree}>{count}</button>;
}
```

<a id="r4-5"></a>
### Immutable Updates

**Simplest Definition:** Immutable updates create new objects along changed paths instead of modifying previous state.

**How to Explain in an Interview:** React state should be treated as read-only. Mutating an existing array or nested object changes a previous snapshot and may prevent React or memoized consumers from recognizing the update. I copy every level along the modified path and retain unchanged references. For arrays I commonly use map, filter, or spread rather than push or splice on state. These operations have allocation costs, usually linear for an array, so very large collections may need different data structures or pagination.

**Real-World Analogy or Example:** Revising a contract means issuing a new version while retaining the old record, not rewriting the archived copy.

**Implementation Details:** The update copies the array and only the changed task object.

```jsx
import { useState } from "react";

export default function Tasks() {
  const [tasks, setTasks] = useState([{ id: "a", done: false, title: "Review" }]);
  function toggle(id) {
    setTasks(items => items.map(item =>
      item.id === id ? { ...item, done: !item.done } : item));
  }
  return tasks.map(task => <label key={task.id}>
    <input type="checkbox" checked={task.done} onChange={() => toggle(task.id)} />
    {task.title}
  </label>);
}
```

<a id="r4-6"></a>
### State vs Props

**Simplest Definition:** Props are inputs from a parent; state is memory owned by a component.

**How to Explain in an Interview:** Props and state both influence rendering and should be treated as immutable snapshots. The difference is ownership: a component receives props but controls its own state through setters. A controlled child receives a value and reports intent through a callback, leaving the parent as the source of truth. I avoid copying a prop into state unless I deliberately want an independent initial draft. Otherwise future parent updates and the child's copy can diverge unexpectedly and require unnecessary synchronization logic.

**Real-World Analogy or Example:** A radio receives a station setting from its controller; the controller owns the selected station.

**Implementation Details:** The child does not mutate `value` and remains synchronized with its owner.

```jsx
import { useState } from "react";

function Rating({ value, onChange }) {
  return <select value={value} onChange={e => onChange(Number(e.currentTarget.value))}>
    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
  </select>;
}
export default function Review() {
  const [rating, setRating] = useState(3);
  return <Rating value={rating} onChange={setRating} />;
}
```

<a id="r4-7"></a>
### Derived State

**Simplest Definition:** Derived values are calculated from current props or state rather than stored separately.

**How to Explain in an Interview:** If a value can be calculated during rendering, I generally do not give it its own state. A filtered list or cart total should reflect the current source data immediately, without an effect scheduling another update. Storing both the source and result introduces extra synchronization paths and potentially stale displays. Expensive calculations may justify useMemo after measurement, but correctness must not depend on that cache. I store genuinely independent user input, such as the filter query, and derive the visible result.

**Real-World Analogy or Example:** A receipt total is calculated from line items; maintaining an independently editable total risks disagreement.

**Implementation Details:** Filtering is O(n); no effect or duplicated list state is required.

```jsx
import { useState } from "react";

const products = [{ id: "tea", name: "Tea" }, { id: "coffee", name: "Coffee" }];
export default function Catalog() {
  const [query, setQuery] = useState("");
  const visible = products.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
  return <>
    <input aria-label="Search products" value={query} onChange={e => setQuery(e.currentTarget.value)} />
    <ul>{visible.map(p => <li key={p.id}>{p.name}</li>)}</ul>
  </>;
}
```

---

<a id="r4-8"></a>
## 4.2 Event Handling

**Simplest Definition:** Event handling connects user interactions to application behavior through callback props.

**How to Explain in an Interview:** React handlers are functions passed to JSX event props, not functions invoked while rendering. I choose semantic elements so keyboard and assistive-technology behavior works naturally. Handlers can read the current render's props and state and queue updates, but asynchronous callbacks still capture that snapshot. I distinguish canceling a browser default from stopping event propagation. Interaction-specific work belongs in the handler rather than an effect that tries to infer which interaction happened from changed state.

**Real-World Analogy or Example:** Wiring a doorbell installs a callback for a future press; it does not ring the bell during installation.

**Implementation Details:** `type="button"` avoids accidental submission when embedded in a form.

```jsx
import { useState } from "react";

export default function NotificationToggle() {
  const [enabled, setEnabled] = useState(false);
  function toggle() {
    setEnabled(current => !current);
  }
  return <button type="button" aria-pressed={enabled} onClick={toggle}>
    Notifications {enabled ? "on" : "off"}
  </button>;
}
```

<a id="r4-9"></a>
### onClick

**Simplest Definition:** `onClick` handles activation such as a mouse click or a native button's keyboard activation.

**How to Explain in an Interview:** I attach onClick to a native button for actions because it already supports keyboard activation and focus behavior. The value is a function reference or an inline callback, not the result of calling the function during render. An inline callback is not automatically a performance problem; identity matters mainly when a measured memoized boundary depends on it. For toggles I use functional state updates and an accessible pressed state so the UI communicates both action and current status.

**Real-World Analogy or Example:** A mute button toggles audio state and visibly reports whether muting is enabled.

**Implementation Details:** Do not replace the button with an inaccessible clickable `div`.

```jsx
import { useState } from "react";

export default function MuteButton() {
  const [muted, setMuted] = useState(false);
  return <button type="button" aria-pressed={muted}
    onClick={() => setMuted(value => !value)}>
    {muted ? "Unmute" : "Mute"}
  </button>;
}
```

<a id="r4-10"></a>
### onChange

**Simplest Definition:** React's `onChange` reports input changes so controlled form state can track the displayed value.

**How to Explain in an Interview:** For a controlled text input I provide both value and an onChange handler that immediately updates its backing state. React's text-input onChange responds as the user edits, unlike the native change event's usual blur-oriented behavior. Checkboxes use checked rather than value for their boolean state. I keep text input state as a string, including empty input, and parse numbers at a deliberate boundary. Delaying the actual controlled value update can cause typing and caret problems.

**Real-World Analogy or Example:** An address form mirrors each keystroke into a draft while preserving incomplete input until submission.

**Implementation Details:** Read the input value synchronously; do not switch between undefined and string values.

```jsx
import { useState } from "react";

export default function NameField() {
  const [name, setName] = useState("");
  return <label>Name
    <input value={name} onChange={event => setName(event.currentTarget.value)} />
    <output>{name.length} characters</output>
  </label>;
}
```

<a id="r4-11"></a>
### onSubmit

**Simplest Definition:** `onSubmit` handles a form submission, including Enter-key submission from its controls.

**How to Explain in an Interview:** I handle submission on the form rather than only on a submit button, so keyboard submission follows the same path. In a client-managed form I prevent the default navigation, read or validate input, and then perform the intended operation. Native constraints such as required improve feedback but never replace server validation. React 19 also supports function-valued form actions, which have different pending and reset behavior; I choose that model deliberately rather than mixing it accidentally with an unrelated submit handler.

**Real-World Analogy or Example:** A librarian accepts the completed request form regardless of whether it was handed over by mouse click or Enter.

**Implementation Details:** This local search example does not need a server or a form action.

```jsx
import { useState } from "react";

export default function SearchForm() {
  const [query, setQuery] = useState("");
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setQuery(String(data.get("query") ?? "").trim());
  }
  return <form onSubmit={submit}>
    <input name="query" aria-label="Query" required />
    <button type="submit">Search</button>
    <output>Searching for: {query}</output>
  </form>;
}
```

<a id="r4-12"></a>
### onKeyDown

**Simplest Definition:** `onKeyDown` handles key presses while an element has keyboard focus.

**How to Explain in an Interview:** I use onKeyDown for genuine keyboard interactions such as Escape dismissing a popup, not to recreate behavior a native button already provides. event.key describes the logical key, while code describes a physical keyboard position. I consider modifier keys, repeated presses, and input-method composition before intercepting shortcuts. Preventing the default should be limited to keys the widget actually owns. A complete custom widget also needs appropriate focus management and accessibility semantics, not just a keyboard callback.

**Real-World Analogy or Example:** Escape clears a search field without stealing ordinary typing or an input method's composition sequence.

**Implementation Details:** This field-local shortcut does not implement a global hotkey manager.

```jsx
import { useState } from "react";

export default function SearchInput() {
  const [query, setQuery] = useState("");
  return <input aria-label="Search" value={query}
    onChange={e => setQuery(e.currentTarget.value)}
    onKeyDown={e => {
      if (e.key === "Escape" && !e.nativeEvent.isComposing) {
        e.preventDefault();
        setQuery("");
      }
    }} />;
}
```

<a id="r4-13"></a>
### Event Objects

**Simplest Definition:** React event objects expose interaction data and methods such as `preventDefault` and `stopPropagation`.

**How to Explain in an Interview:** React provides an event wrapper with a consistent interface and access to the underlying nativeEvent. target is the element where the event originated, while currentTarget is the element whose handler is executing. I normally read currentTarget for form controls because it matches the handler's element type. Modern React DOM does not pool these events, so persist is unnecessary. However currentTarget is meaningful during dispatch; I capture needed values before asynchronous work instead of depending on the event object later.

**Real-World Analogy or Example:** A delivery record distinguishes the original sender from the desk currently processing the message.

**Implementation Details:** TypeScript types the attached input precisely; the saved string is safe for later work.

```tsx
import { useState, type ChangeEvent } from "react";

export default function CharacterCount() {
  const [length, setLength] = useState(0);
  function changed(event: ChangeEvent<HTMLInputElement>) {
    const text = event.currentTarget.value;
    setLength(text.length);
  }
  return <label>Message <input onChange={changed} /><output>{length}</output></label>;
}
```

<a id="r4-14"></a>
### Event Propagation

**Simplest Definition:** Propagation describes how an event travels through capture and bubble handlers in an element hierarchy.

**How to Explain in an Interview:** A click can first reach ancestor capture handlers and then bubble from the target toward its ancestors. I use stopPropagation only when a nested action should not trigger a parent's behavior. preventDefault is different: it cancels a browser action such as following a link but does not stop bubbling. React events generally propagate, although onScroll is a notable exception. Portal events follow the React component tree, which can surprise code that assumes the DOM hierarchy alone controls React handler delivery.

**Real-World Analogy or Example:** Clicking a remove control should not also activate the surrounding selectable card.

**Implementation Details:** Avoid nesting interactive buttons; this example uses a non-button container.

```jsx
import { useState } from "react";

export default function Card() {
  const [message, setMessage] = useState("No action");
  return <>
    <div onClick={() => setMessage("Card area clicked")}>
      Saved search
      <button onClick={e => {
        e.stopPropagation();
        setMessage("Remove requested");
      }}>Remove</button>
    </div>
    <output>{message}</output>
  </>;
}
```

<a id="r4-15"></a>
### Passing Arguments

**Simplest Definition:** A wrapper callback supplies domain arguments to an event handler when the event occurs.

**How to Explain in an Interview:** If a row action needs an item identifier, I usually wrap the call in an arrow function that captures that identifier. Writing the call directly as the JSX prop would execute it during rendering. When I also need the event, I accept it in the wrapper and forward it explicitly. I prefer passing stable domain IDs over array positions because sorting changes positions. Callback allocation is normally inexpensive; I optimize identity only when profiling identifies a relevant memoized consumer.

**Real-World Analogy or Example:** Each restaurant order's cancel button carries that order's ticket number, not its current position on the screen.

**Implementation Details:** The list fixture and removal behavior are complete within this snippet.

```jsx
import { useState } from "react";

export default function Orders() {
  const [orders, setOrders] = useState([{ id: "o17", title: "Lunch" }]);
  function cancel(orderId) {
    setOrders(current => current.filter(order => order.id !== orderId));
  }
  return orders.map(order => <button key={order.id}
    onClick={() => cancel(order.id)}>Cancel {order.title}</button>);
}
```

---

<a id="r4-16"></a>
## 4.3 Conditional Rendering

**Simplest Definition:** Conditional rendering selects which React elements appear based on current inputs.

**How to Explain in an Interview:** React uses JavaScript conditions rather than a separate template control language. I choose early returns for whole-screen states, ternaries for two short alternatives, and boolean conjunction for an optional element. Returning null renders no DOM but does not itself unmount the component returning it. Replacing a child with a different type or key can reset its state. I therefore treat conditional rendering as both a presentation decision and an identity decision, especially for forms with unsaved drafts.

**Real-World Analogy or Example:** A parcel tracker shows one of loading, failure, empty, or delivery information rather than contradictory states simultaneously.

**Implementation Details:** Ordering the branches makes precedence explicit.

```jsx
export default function Delivery({ loading, error, parcel }) {
  if (loading) return <p role="status">Loading delivery…</p>;
  if (error) return <p role="alert">{error.message}</p>;
  if (!parcel) return <p>No delivery selected.</p>;
  return <article>
    <h2>{parcel.id}</h2>
    <p>{parcel.delivered ? "Delivered" : "In transit"}</p>
  </article>;
}
```

<a id="r4-17"></a>
### if / else

**Simplest Definition:** `if / else` chooses an ordinary JavaScript execution branch before returning JSX.

**How to Explain in an Interview:** I use if statements when a rendering decision is substantial enough to deserve a separate branch, such as loading, error, and success screens. Early returns keep the successful view less indented and make precedence easy to review. Hooks must still run in the same order, so I call ordinary hooks before conditional returns or extract branches into separate components. An if statement cannot appear directly as a JSX expression, although a previously calculated variable can hold the chosen element.

**Real-World Analogy or Example:** A receptionist first checks whether an appointment exists before showing the visitor detailed directions.

**Implementation Details:** Every hook executes before either return.

```jsx
import { useState } from "react";

export default function Appointment({ appointment }) {
  const [expanded, setExpanded] = useState(false);
  if (!appointment) {
    return <p>No appointment booked.</p>;
  } else {
    return <section>
      <button onClick={() => setExpanded(v => !v)}>{appointment.time}</button>
      {expanded && <p>{appointment.location}</p>}
    </section>;
  }
}
```

<a id="r4-18"></a>
### Ternary Operator

**Simplest Definition:** A ternary expression chooses one of two values and can be embedded inside JSX.

**How to Explain in an Interview:** The ternary operator is useful when a small part of a view has exactly two alternatives, such as a button label or a status badge. Unlike an if statement it is an expression, so it fits naturally inside JSX braces. I avoid deeply nested ternaries because they make precedence and missing states hard to inspect. If the alternatives grow complicated, I extract a named component or calculate the result before the return without changing the underlying rendering behavior.

**Real-World Analogy or Example:** A subscription button reads either Subscribe or Unsubscribe depending on the current subscription state.

**Implementation Details:** Keep action labels consistent with the action that will happen next.

```jsx
import { useState } from "react";

export default function Subscription() {
  const [subscribed, setSubscribed] = useState(false);
  return <section>
    <p>{subscribed ? "You receive updates." : "Updates are disabled."}</p>
    <button onClick={() => setSubscribed(v => !v)}>
      {subscribed ? "Unsubscribe" : "Subscribe"}
    </button>
  </section>;
}
```

<a id="r4-19"></a>
### Logical AND (&amp;&amp;)

**Simplest Definition:** `condition && element` renders an optional element when the left operand is truthy.

**How to Explain in an Interview:** I use logical AND when the alternative should be nothing, but I make the left side explicitly boolean when it could be numeric. JavaScript returns an operand rather than a boolean, so a zero length followed by AND can produce a visible zero in React. False, null, and undefined do not produce visible children, while numbers do. If both alternatives matter, a ternary communicates that intention better and avoids hiding important empty-state behavior behind truthiness.

**Real-World Analogy or Example:** An unread badge appears only when there are unread messages; an empty inbox should not display a stray zero.

**Implementation Details:** The comparison prevents the numeric-zero rendering trap.

```jsx
export default function InboxBadge({ unread = 0 }) {
  return <a href="/inbox">
    Inbox
    {unread > 0 && <span aria-label={`${unread} unread messages`}> ({unread})</span>}
  </a>;
}
```

<a id="r4-20"></a>
### Null Rendering

**Simplest Definition:** Returning `null` makes a component produce no visible React children.

**How to Explain in an Interview:** Returning null is useful for a component that is temporarily invisible but still participates in the React tree. Its state remains associated with the same identity, and its effects can still run. That differs from a parent removing the component entirely, which unmounts it and runs cleanup. I do not use invisibility as a resource-management strategy; subscriptions must explicitly reflect whether they should be active. Ordinary hooks still belong before the conditional return so their call order remains consistent.

**Real-World Analogy or Example:** A silent alarm monitor can remain active without displaying a warning until a threshold is reached.

**Implementation Details:** This purely presentational component has no hidden background work.

```jsx
export default function LowStockWarning({ remaining }) {
  if (remaining > 5) return null;
  return <p role="status">
    {remaining === 0 ? "Out of stock" : `Only ${remaining} left`}
  </p>;
}
```

<a id="r4-21"></a>
### Conditional Components

**Simplest Definition:** Conditional components split alternative views into independently identifiable component subtrees.

**How to Explain in an Interview:** Extracting conditional branches into components improves readability and lets each branch own its hooks without conditional hook calls in the parent. React preserves state when the same component type occupies the same position with the same key. Switching types or keys resets that branch's state, even if the visual markup looks similar. I define component functions at module scope rather than inside the parent, because recreating a component type during every render can unintentionally reset its entire subtree.

**Real-World Analogy or Example:** Switching between a guest form and a member dashboard replaces one workspace; changing users should reset the member's private draft.

**Implementation Details:** The account key deliberately resets local input when the account changes.

```jsx
import { useState } from "react";

function MemberPanel({ user }) {
  const [draft, setDraft] = useState("");
  return <label>{user.name}'s note
    <input value={draft} onChange={e => setDraft(e.currentTarget.value)} />
  </label>;
}
export default function Account({ user }) {
  return user ? <MemberPanel key={user.id} user={user} /> : <p>Please sign in.</p>;
}
```

---

<a id="r4-22"></a>
## 4.4 Lists and Keys

**Simplest Definition:** Lists render collections; keys identify sibling elements across updates.

**How to Explain in an Interview:** I render collections with array operations and choose keys from stable domain identifiers. Keys tell React which sibling represents the same item after insertion, deletion, or sorting. They are not DOM IDs and are not passed to the child as an ordinary prop. A key must be unique among siblings, not throughout the application. Index or random keys can attach local input state to the wrong item or force remounts, so choosing identity is a correctness concern before it is a performance concern.

**Real-World Analogy or Example:** Library books retain accession numbers even when their shelf order changes.

**Implementation Details:** Pass the ID separately if the child needs it.

```jsx
function BookRow({ bookId, title }) {
  return <li><a href={`/books/${encodeURIComponent(bookId)}`}>{title}</a></li>;
}
export default function Books() {
  const books = [{ id: "b-1", title: "React Patterns" }, { id: "b-2", title: "Web APIs" }];
  return <ul>{books.map(book =>
    <BookRow key={book.id} bookId={book.id} title={book.title} />)}</ul>;
}
```

<a id="r4-23"></a>
### map()

**Simplest Definition:** `map()` transforms each array entry into a corresponding value, commonly a React element.

**How to Explain in an Interview:** map produces a new array without changing the original, which fits React's declarative rendering model. Inside JSX I return an element for every item and put the key on the outermost returned element. A common mistake is using a brace-bodied arrow callback without an explicit return, producing undefined entries instead of rows. Mapping is linear in the collection size and still constructs every row description, so a very large dataset may need pagination or virtualization rather than cosmetic memoization.

**Real-World Analogy or Example:** A mail-merge operation turns each customer record into one addressed label without modifying the customer records.

**Implementation Details:** Parentheses provide an implicit return; filtering can precede mapping.

```jsx
const customers = [
  { id: "c1", name: "Ada", active: true },
  { id: "c2", name: "Lin", active: false }
];
export default function ActiveCustomers() {
  return <ul>{customers.filter(c => c.active).map(customer => (
    <li key={customer.id}>{customer.name}</li>
  ))}</ul>;
}
```

<a id="r4-24"></a>
### Rendering Arrays

**Simplest Definition:** React can render arrays of elements and other valid children directly.

**How to Explain in an Interview:** React accepts arrays as children, so I do not need to join element descriptions into strings. When one item needs several sibling nodes without an extra DOM wrapper, I use an explicit Fragment with a key. The short fragment syntax cannot receive a key. I also distinguish data objects from renderable values: a raw object is not a valid child, so I select or format its fields. Empty arrays render nothing, which makes an intentional empty-state branch important for usable collection screens.

**Real-World Analogy or Example:** A glossary entry produces a term and its description as one identified pair.

**Implementation Details:** `Fragment` preserves valid `dl` markup while grouping each pair for React.

```jsx
import { Fragment } from "react";

const glossary = [
  { id: "dom", term: "DOM", definition: "Browser document object model" },
  { id: "jsx", term: "JSX", definition: "Syntax for describing React elements" }
];
export default function Glossary() {
  return <dl>{glossary.map(entry => <Fragment key={entry.id}>
    <dt>{entry.term}</dt>
    <dd>{entry.definition}</dd>
  </Fragment>)}</dl>;
}
```

<a id="r4-25"></a>
### Unique Keys

**Simplest Definition:** A key must distinguish one rendered sibling from every other sibling in that collection.

**How to Explain in an Interview:** Key uniqueness is scoped to siblings, so the same product ID can safely appear in separate lists. Duplicate IDs within a single rendered list are ambiguous and can produce unsupported reconciliation behavior. If the domain identity is composite, I encode the complete identity rather than relying on a display label that users can duplicate. The key belongs on the outermost element returned by map, not on a nested child. React strips key from normal props, so children needing the identifier receive another prop.

**Real-World Analogy or Example:** Seat numbers repeat across train carriages, but carriage plus seat uniquely identifies one booking.

**Implementation Details:** JSON encoding avoids ambiguous delimiter combinations in composite keys.

```jsx
const seats = [
  { carriage: "A", seat: 1, passenger: "Mira" },
  { carriage: "B", seat: 1, passenger: "Noah" }
];
export default function Manifest() {
  return <ul>{seats.map(ticket =>
    <li key={JSON.stringify([ticket.carriage, ticket.seat])}>
      {ticket.carriage}-{ticket.seat}: {ticket.passenger}
    </li>)}</ul>;
}
```

<a id="r4-26"></a>
### Stable Keys

**Simplest Definition:** Stable keys remain attached to the same logical item across renders and reorderings.

**How to Explain in an Interview:** A stable key describes identity rather than current position. I use an ID supplied by the backend or generate one when a new local item is created, never during rendering. Random render-time keys force remounts and discard input state; array indexes can move state to a different item after insertion or sorting. Index keys are acceptable only when identity truly is the fixed position and the list cannot reorder. useId is for accessibility relationships, not for generating collection identity.

**Real-World Analogy or Example:** An employee keeps the same personnel number when promoted or moved to another desk.

**Implementation Details:** `crypto.randomUUID()` requires a supported secure browser context and runs only on insertion.

```jsx
import { useState } from "react";

export default function DraftTasks() {
  const [tasks, setTasks] = useState([]);
  function add() {
    const task = { id: crypto.randomUUID(), title: "New task" };
    setTasks(current => [...current, task]);
  }
  return <>
    <button onClick={add}>Add task</button>
    {tasks.map(task => <input key={task.id} defaultValue={task.title} aria-label="Task" />)}
  </>;
}
```

<a id="r4-27"></a>
### List Reconciliation

**Simplest Definition:** Reconciliation matches old and new list elements using their sibling position, type, and keys.

**How to Explain in an Interview:** When a list changes, React uses keys to match elements within the same parent and then considers their component types. Matching identity preserves component state even when rows move; removing an identity unmounts it. A changed key deliberately requests a fresh instance, which is useful for resetting a form but harmful if accidental. Keys do not guarantee that a row skips rendering, and they do not eliminate the cost of processing a large collection. Rendering optimization and identity preservation solve different problems.

**Real-World Analogy or Example:** Reordering folders should move each folder's contents with it, not exchange the contents between shelf positions.

**Implementation Details:** Reverse the order after editing either input; its draft follows its stable key.

```jsx
import { useState } from "react";

function Row({ title }) {
  const [draft, setDraft] = useState(title);
  return <input aria-label={title} value={draft}
    onChange={e => setDraft(e.currentTarget.value)} />;
}
export default function ReorderDemo() {
  const [rows, setRows] = useState([{ id: "a", title: "Alpha" }, { id: "b", title: "Beta" }]);
  return <>
    <button onClick={() => setRows(current => [...current].reverse())}>Reverse</button>
    {rows.map(row => <Row key={row.id} title={row.title} />)}
  </>;
}
```
