Notes are prepared by Harshal Dhake

<pre>
<a href="#r13">13. REACT WITH TYPESCRIPT</a>
│   │
│   ├── <a href="#r13-components">13.1 TypeScript Components</a>
│   │   ├── <a href="#r13-fc">React.FC</a>
│   │   ├── <a href="#r13-props">Props Interfaces</a>
│   │   ├── <a href="#r13-state">Typed State</a>
│   │   ├── <a href="#r13-events">Typed Events</a>
│   │   └── <a href="#r13-children">Children Types</a>
│   │
│   ├── <a href="#r13-hooks">13.2 Typed Hooks</a>
│   │   ├── <a href="#r13-usestate">useState&lt;T&gt;()</a>
│   │   ├── <a href="#r13-useref">useRef&lt;T&gt;()</a>
│   │   ├── <a href="#r13-reducer">useReducer()</a>
│   │   ├── <a href="#r13-custom">Custom Hooks</a>
│   │   └── <a href="#r13-generic-hooks">Generic Hooks</a>
│   │
│   └── <a href="#r13-advanced">13.3 Advanced TypeScript</a>
│       ├── <a href="#r13-generic-components">Generic Components</a>
│       ├── <a href="#r13-unions">Discriminated Unions</a>
│       ├── <a href="#r13-utilities">Utility Types</a>
│       ├── <a href="#r13-api">API Response Types</a>
│       ├── <a href="#r13-guards">Type Guards</a>
│       └── <a href="#r13-forms">Type-Safe Forms</a>
│
</pre>

Targets: React 19, matching `@types/react` 19, TypeScript 5.5+ with `strict: true`, DOM library types, and `jsx: "react-jsx"`. Each fenced example is independent. Types disappear at runtime: examples explicitly validate external values where relevant.

<a id="r13"></a>
# 13. REACT WITH TYPESCRIPT

**Simplest Definition:** TypeScript describes the shapes and relationships of React data before the application runs.

**How to Explain in an Interview:** TypeScript helps me catch incompatible props, missing cases, and incorrect state updates while editing and building a React application. I model component contracts explicitly and let inference handle straightforward local expressions. The strongest benefit comes from representing valid relationships, not annotating every variable. Types are erased, so a response from an API or a value from storage still needs runtime validation. I avoid any because it bypasses useful checks, and use unknown until untrusted data has been narrowed safely.

**Real-World Analogy or Example:** A blueprint checks whether parts fit together, but delivered materials still need inspection.

**Implementation Details:** A discriminated prop contract prevents meaningless combinations:

```tsx
type AccountSummaryProps =
  | { kind: "guest"; onSignIn: () => void }
  | { kind: "member"; name: string };
export function AccountSummary(props: AccountSummaryProps) {
  if (props.kind === "guest") {
    return <button type="button" onClick={props.onSignIn}>Sign in</button>;
  }
  return <p>Welcome, {props.name}.</p>;
}
```

Types do not authenticate the member. Derive account state from a trusted identity service.

---

<a id="r13-components"></a>
## 13.1 TypeScript Components

**Simplest Definition:** A typed React component declares which props it accepts and how those props can be combined.

**How to Explain in an Interview:** I normally write a function with a typed props parameter and let TypeScript infer the JSX return type. Props represent the component's public API, so I choose names and optionality carefully. I reuse native element prop types when wrapping HTML controls, but remove props that conflict with the abstraction. Types improve developer feedback without changing runtime rendering or automatically validating JSON. I also distinguish required values from defaults instead of marking everything optional just to silence errors at call sites.

**Real-World Analogy or Example:** A correctly labeled appliance socket tells callers which connector is supported.

**Implementation Details:** A textarea wrapper retains native accessibility and event props:

```tsx
import { useId, type ComponentPropsWithoutRef } from "react";
type NotesInputProps = Omit<ComponentPropsWithoutRef<"textarea">, "id"> & {
  label: string;
};
export function NotesInput({ label, ...props }: NotesInputProps) {
  const id = useId();
  return <div>
    <label htmlFor={id}>{label}</label>
    <textarea {...props} id={id} />
  </div>;
}
```

Callers cannot accidentally detach the label by overriding `id`. A reusable wrapper should not discard native `aria-*`, `name`, or event props.

<a id="r13-fc"></a>
### React.FC

**Simplest Definition:** `React.FC<Props>` is a type alias for a React function-component contract.

**How to Explain in an Interview:** React.FC is optional; it is not required to make a function a valid React component. With modern React types, it does not automatically add children, so I include children explicitly when the API accepts them. Plain typed functions are often simpler, especially for generic components, while FC can be useful when a team prefers an explicit component annotation. I follow a consistent local style and do not confuse type annotations with memoization, lifecycle behavior, or any special runtime performance characteristic.

**Real-World Analogy or Example:** Writing a job title on a badge describes the role but does not change how the person works.

**Implementation Details:** React 19 types require explicit children:

```tsx
import type { FC, ReactNode } from "react";
type BannerProps = { title: string; children?: ReactNode };
export const Banner: FC<BannerProps> = ({ title, children }) => (
  <aside aria-label={title}>
    <strong>{title}</strong>
    {children}
  </aside>
);
export function Example() {
  return <Banner title="Maintenance"><p>Service resumes at 18:00.</p></Banner>;
}
```

Default values belong in parameter destructuring when needed. Do not copy older explanations claiming FC always supplies children.

<a id="r13-props"></a>
### Props Interfaces

**Simplest Definition:** A props interface names the fields a component expects from its caller.

**How to Explain in an Interview:** I use interfaces or type aliases to make component contracts readable and reusable. Interfaces are convenient for object shapes and extension, while aliases also describe unions and other compositions. I make callbacks describe domain events rather than exposing unnecessary implementation details. Readonly props document that the component must not mutate caller-owned values, although readonly is a compile-time guarantee and not a deep runtime freeze. Optional props need a deliberate absent-value behavior, and required props should stay required when the component cannot function without them.

**Real-World Analogy or Example:** A purchase-order form lists required fields and the callback address for confirmation.

**Implementation Details:** Domain-oriented callback and readonly input:

```tsx
interface Product {
  readonly id: string;
  readonly title: string;
}
interface ProductCardProps {
  readonly product: Product;
  readonly onSelect: (id: string) => void;
  readonly featured?: boolean;
}
export function ProductCard({ product, onSelect, featured = false }: ProductCardProps) {
  return <article>
    <h2>{product.title}{featured && " — Featured"}</h2>
    <button type="button" onClick={() => onSelect(product.id)}>View product</button>
  </article>;
}
```

Avoid mutating `product` or nesting a click-only article around the real button.

<a id="r13-state"></a>
### Typed State

**Simplest Definition:** Typed state constrains which values a component can store and which updates are valid.

**How to Explain in an Interview:** React infers many state types from their initial values, but null, empty arrays, and multi-stage workflows often need explicit modeling. I use unions to express mutually exclusive states instead of several booleans that can contradict each other. Functional updates are important when a new value depends on previous state, because event handlers capture a render's values. TypeScript catches shape errors but cannot ensure business invariants by itself, so transitions still need runtime checks for limits and external inputs.

**Real-World Analogy or Example:** A parcel is pending, dispatched, or delivered rather than independently toggling three status lamps.

**Implementation Details:** A meaningful nullable selection type:

```tsx
import { useState } from "react";
type Person = { id: string; name: string };
export function Selection({ people }: { people: readonly Person[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = people.find(person => person.id === selectedId);
  return <section aria-label="Person selection">
    {people.map(person => <button key={person.id} type="button"
      aria-pressed={selectedId === person.id}
      onClick={() => setSelectedId(person.id)}>{person.name}</button>)}
    <p role="status">{selected ? `${selected.name} selected` : "No selection"}</p>
  </section>;
}
```

Storing an ID avoids duplicating an entire object that could become stale when `people` changes.

<a id="r13-events"></a>
### Typed Events

**Simplest Definition:** Typed events describe React's event object and the HTML element handling it.

**How to Explain in an Interview:** I type extracted handlers with React event types, while inline handlers usually infer their types from JSX. The element generic is important because an input exposes properties that a form or button does not. I normally read currentTarget because it identifies the element whose handler is executing; target may be a descendant. I copy needed values before asynchronous work instead of depending on event dispatch lifetime. Even when an input is typed correctly, its textual value still needs parsing and domain validation.

**Real-World Analogy or Example:** A correctly addressed envelope identifies the receiving desk, not necessarily the person who first touched it.

**Implementation Details:** Input and submit handlers with explicit element types:

```tsx
import { useState, type ChangeEvent, type FormEvent } from "react";
export function QuantityForm({ onSubmit }: { onSubmit: (quantity: number) => void }) {
  const [value, setValue] = useState("1");
  const [error, setError] = useState("");
  function change(event: ChangeEvent<HTMLInputElement>) { setValue(event.currentTarget.value); }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(value);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      setError("Enter a whole quantity from 1 to 99."); return;
    }
    setError(""); onSubmit(quantity);
  }
  return <form onSubmit={submit}>
    <label>Quantity <input type="number" min={1} max={99} value={value}
      onChange={change} aria-invalid={Boolean(error)} /></label>
    <button type="submit">Update quantity</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
```

HTML constraints improve feedback; repeat authoritative validation on the server.

<a id="r13-children"></a>
### Children Types

**Simplest Definition:** Children types describe the renderable content a component accepts between its tags.

**How to Explain in an Interview:** I use ReactNode for general renderable children, including text, elements, fragments, and empty values. ReactElement is narrower when the API specifically needs an element, although it does not reliably enforce a particular JSX child component at the call site. A render prop is a function and needs its own callable type rather than ReactNode. I avoid inspecting or cloning arbitrary children when an explicit prop would be clearer, because children can have many valid shapes and are best treated as opaque content.

**Real-World Analogy or Example:** A frame can accept many pictures, while a slideshow controller needs a specific function to produce the next one.

**Implementation Details:** General content and a typed render prop:

```tsx
import type { ReactNode } from "react";
type EmptyStateProps = { title: string; children: ReactNode; action: () => ReactNode };
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return <section>
    <h2>{title}</h2>
    <div>{children}</div>
    <div>{action()}</div>
  </section>;
}
export function Example() {
  return <EmptyState title="No projects" action={() => <a href="/new">Create project</a>}>
    <p>Start by creating your first project.</p>
  </EmptyState>;
}
```

Functions are not ordinary renderable children; call the explicitly typed render function.

---

<a id="r13-hooks"></a>
## 13.2 Typed Hooks

**Simplest Definition:** Typed hooks preserve the relationships between hook inputs, stored values, and returned operations.

**How to Explain in an Interview:** Hook types make state transitions and reusable behavior easier to use correctly. I usually let built-in hooks infer obvious primitive types, then add generics when nullability or collections make inference too narrow. Custom hooks should expose a small stable contract rather than leak every internal setter. The Rules of Hooks still apply regardless of types: calls belong at the top level of React components or hooks. Type safety also does not replace effect cleanup, dependency correctness, or protection against stale asynchronous responses.

**Real-World Analogy or Example:** A labeled control panel explains its inputs and outputs, but the machinery still needs safe operation.

**Implementation Details:** Typed return object with an invariant-preserving operation:

```tsx
import { useState } from "react";
function useBoundedCount(max: number) {
  if (!Number.isInteger(max) || max < 0) throw new Error("max must be a nonnegative integer.");
  const [count, setCount] = useState(0);
  return {
    count: Math.min(count, max),
    increment: () => setCount(previous => Math.min(previous + 1, max)),
    reset: () => setCount(0),
  };
}
export function Counter() {
  const counter = useBoundedCount(5);
  return <button type="button" onClick={counter.increment}>
    Added {counter.count} of 5
  </button>;
}
```

This hook is intended for a stable maximum; define explicit reset semantics if changing the limit is a product requirement.

<a id="r13-usestate"></a>
### useState&lt;T&gt;()

**Simplest Definition:** `useState<T>` specifies the allowed type of a state value and its setter.

**How to Explain in an Interview:** I supply a useState generic when the initializer does not convey all valid future values. An empty array may infer too narrowly, and null alone does not describe the object that will arrive later. The setter accepts either a value or a function of the previous value, so I use functional updates for dependent changes. I keep state immutable and avoid storing easily derived values twice. A generic does not validate network input, and asserting a response as T merely suppresses the warning.

**Real-World Analogy or Example:** Labeling an empty filing drawer tells future users which documents belong there.

**Implementation Details:** Explicit collection type and immutable functional updates:

```tsx
import { useState } from "react";
type Task = { id: string; title: string; done: boolean };
export function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: "review", title: "Review notes", done: false },
  ]);
  function toggle(id: string) {
    setTasks(previous => previous.map(task =>
      task.id === id ? { ...task, done: !task.done } : task));
  }
  return <ul>{tasks.map(task => <li key={task.id}>
    <label><input type="checkbox" checked={task.done}
      onChange={() => toggle(task.id)} />{task.title}</label>
  </li>)}</ul>;
}
```

Mapping costs O(n) per toggle and creates a new array; unchanged task objects retain identity.

<a id="r13-useref"></a>
### useRef&lt;T&gt;()

**Simplest Definition:** A typed ref stores a persistent mutable value without scheduling a render when it changes.

**How to Explain in an Interview:** I use refs for DOM handles and mutable values that should survive renders without driving the screen. A DOM ref starts as null because the element has not mounted yet and can become null again when removed. I narrow it before calling element methods. For rendered information, I use state instead because changing current does not rerender the component. React nineteen types expect an initial argument to useRef, and effects should clean up external resources stored in refs when the component unmounts.

**Real-World Analogy or Example:** A backstage clipboard persists between scenes, but changing it does not automatically change the audience's display.

**Implementation Details:** Nullable DOM ref and safe focus:

```tsx
import { useId, useRef } from "react";
export function SearchFocus() {
  const id = useId();
  const input = useRef<HTMLInputElement | null>(null);
  return <div>
    <label htmlFor={id}>Search products</label>
    <input id={id} ref={input} type="search" />
    <button type="button" onClick={() => input.current?.focus()}>Focus search</button>
  </div>;
}
```

Do not use a non-null assertion merely to bypass mounting concerns. For timers use `ReturnType<typeof setTimeout> | null` to match the configured environment.

<a id="r13-reducer"></a>
### useReducer()

**Simplest Definition:** `useReducer` updates state through a pure function that handles a typed set of actions.

**How to Explain in an Interview:** I use a reducer when state transitions have several related rules or when actions describe the domain better than scattered setters. A discriminated action union ensures each action carries the right payload, and an exhaustive switch highlights missing cases during maintenance. The reducer must remain pure: no fetch calls, random IDs, or mutations of existing state. Effects and event handlers perform external work and dispatch outcomes. Reducers do not inherently improve performance, but they make complex update rules easier to inspect and test.

**Real-World Analogy or Example:** A ticket clerk applies documented changes to a booking instead of letting every customer edit the ledger.

**Implementation Details:** Exhaustive typed reducer:

```tsx
import { useReducer } from "react";
type State = { quantity: number };
type Action = { type: "increment" } | { type: "set"; quantity: number };
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "increment": return { quantity: Math.min(state.quantity + 1, 99) };
    case "set":
      return Number.isInteger(action.quantity) && action.quantity >= 1 && action.quantity <= 99
        ? { quantity: action.quantity } : state;
    default: {
      const unreachable: never = action;
      return unreachable;
    }
  }
}
export function Quantity() {
  const [state, dispatch] = useReducer(reducer, { quantity: 1 });
  return <button type="button" onClick={() => dispatch({ type: "increment" })}>
    Quantity: {state.quantity}
  </button>;
}
```

Invalid runtime numeric payloads preserve state rather than introducing NaN or out-of-range values.

<a id="r13-custom"></a>
### Custom Hooks

**Simplest Definition:** A custom hook packages reusable stateful React behavior behind a function whose name starts with `use`.

**How to Explain in an Interview:** A custom hook shares logic, not automatically shared state: each call normally gets its own state and effects. I expose domain-level values and operations, type the public contract, and hide implementation details that callers should not manipulate. Effects must subscribe and unsubscribe correctly, especially under development Strict Mode's extra checks. I also consider server rendering because browser APIs may not exist during render. If multiple callers need the same data source, I use context or an external store rather than assuming a custom hook creates a singleton.

**Real-World Analogy or Example:** Two kitchens can follow the same recipe without sharing the same pot of soup.

**Implementation Details:** Typed browser event subscription with cleanup:

```tsx
import { useEffect, useState } from "react";
function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}
export function NetworkStatus() {
  const online = useOnlineStatus();
  return <p role="status">{online ? "Browser reports online" : "Browser reports offline"}</p>;
}
```

`navigator.onLine` is only a network hint, not proof your backend is reachable. The deterministic initial value avoids server/client first-render disagreement.

<a id="r13-generic-hooks"></a>
### Generic Hooks

**Simplest Definition:** Generic hooks preserve a caller's value type while reusing behavior across different data types.

**How to Explain in an Interview:** A generic hook is useful when the behavior is independent of the value's particular shape, such as storing a previous value or debouncing input. The generic relates the input and output types so callers do not lose information to unknown or any. I add constraints only when the implementation truly needs a property. Over-generalized hooks can become harder to use than two focused hooks, so I look for stable shared behavior. Timers, subscriptions, and asynchronous work still need cleanup regardless of their type parameters.

**Real-World Analogy or Example:** A reusable padded envelope protects many object shapes without changing what is inside.

**Implementation Details:** Generic debouncing with bounded delay validation:

```tsx
import { useEffect, useState } from "react";
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  if (!Number.isFinite(delayMs) || delayMs < 0 || delayMs > 60_000) {
    throw new Error("Delay must be between 0 and 60000 milliseconds.");
  }
  const [debounced, setDebounced] = useState<T>(() => value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(() => value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
```

Object inputs need stable identities if repeated rescheduling is undesirable. Wrapping the value preserves function-valued `T` instead of treating it as an initializer or updater. Debouncing reduces calls; it does not cancel requests that have already started.

---

<a id="r13-advanced"></a>
## 13.3 Advanced TypeScript

**Simplest Definition:** Advanced TypeScript models relationships and valid alternatives that simple field annotations cannot express.

**How to Explain in an Interview:** I use advanced types when they make an API easier to use correctly, not to demonstrate clever syntax. Generics preserve relationships, discriminated unions model alternatives, and utility types derive related contracts without copying fields. The cost is complexity and sometimes harder compiler errors, so I keep public signatures understandable. I also respect the boundary between static and runtime guarantees: no conditional type can validate a JSON payload by itself. A small runtime parser plus a clear domain type often provides more value than elaborate assertions.

**Real-World Analogy or Example:** A well-designed railway switch allows only valid track combinations instead of labeling every possible crash.

**Implementation Details:** A reusable result union ties success and failure payloads to their states:

```ts
export type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };
export function parseQuantity(raw: string): Result<number> {
  if (!/^[0-9]{1,2}$/.test(raw)) return { ok: false, error: "Use 1–99." };
  const value = Number(raw);
  return value >= 1 && value <= 99
    ? { ok: true, value }
    : { ok: false, error: "Use 1–99." };
}
```

Callers must narrow `ok` before reading `value` or `error`.

<a id="r13-generic-components"></a>
### Generic Components

**Simplest Definition:** A generic component reuses rendering behavior while preserving the type of the items it receives.

**How to Explain in an Interview:** I use generic components for patterns such as lists or selectors where the component does not need to know the full domain shape. A render callback gives the caller strongly typed access to each item, and a key extractor avoids assuming every object has a particular identifier. Type inference normally discovers the item type from the array. In TSX, generic arrow functions can need a trailing comma to avoid JSX ambiguity, so a named generic function is often the clearest declaration.

**Real-World Analogy or Example:** A display shelf accepts many products while letting each department supply its own labels.

**Implementation Details:** A generic list preserves item and key types:

```tsx
import type { Key, ReactNode } from "react";
type ListProps<T> = {
  items: readonly T[];
  getKey: (item: T) => Key;
  renderItem: (item: T) => ReactNode;
};
function ItemList<T>({ items, getKey, renderItem }: ListProps<T>) {
  return <ul>{items.map(item => <li key={getKey(item)}>{renderItem(item)}</li>)}</ul>;
}
export function Users() {
  return <ItemList items={[{ id: "u1", name: "Asha" }]}
    getKey={user => user.id} renderItem={user => <strong>{user.name}</strong>} />;
}
```

Stable keys identify items across reorderings. Generic type safety does not ensure key uniqueness; the data contract must.

<a id="r13-unions"></a>
### Discriminated Unions

**Simplest Definition:** A discriminated union uses a shared literal field to distinguish several valid object shapes.

**How to Explain in an Interview:** Discriminated unions make invalid combinations harder to construct. Instead of storing loading, error, and data independently, I describe each allowed screen state with its own fields. Checking the discriminant narrows the available properties, so a success branch has data and an error branch has a message. An exhaustive switch can expose missing states when the model evolves. This improves maintenance, but I still validate external discriminants and transition rules at runtime because a remote response is not guaranteed to match a TypeScript declaration.

**Real-World Analogy or Example:** A traffic signal is red, amber, or green, not three unrelated on/off switches.

**Implementation Details:** State-specific fields and exhaustive rendering:

```tsx
type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; names: readonly string[] };
export function Names({ state }: { state: LoadState }) {
  switch (state.status) {
    case "loading": return <p role="status">Loading names…</p>;
    case "error": return <p role="alert">{state.message}</p>;
    case "success":
      return state.names.length ? <p>{state.names.join(", ")}</p> : <p>No names found.</p>;
    default: {
      const impossible: never = state;
      return impossible;
    }
  }
}
```

The empty-success state is distinct from loading or failure. Avoid forced assertions that bypass exhaustiveness.

<a id="r13-utilities"></a>
### Utility Types

**Simplest Definition:** Utility types transform existing types into related contracts without duplicating all their fields.

**How to Explain in an Interview:** I use Pick and Omit to express deliberate projections, Partial for optional field sets, Readonly for compile-time mutation restrictions, and Record for keyed mappings. They reduce drift when a source type changes, but deriving every API contract mechanically can expose fields that should remain private. Partial is shallow and does not mean a patch is authorized or valid at runtime. I prefer allowlisted editable fields and explicit validation before applying updates, especially when server-owned identifiers or privilege fields exist.

**Real-World Analogy or Example:** A photocopy can include only approved sections of a document instead of copying confidential pages too.

**Implementation Details:** Allowlist editable fields before making them optional:

```ts
interface User {
  id: string;
  displayName: string;
  timezone: string;
  isAdministrator: boolean;
}
export type ProfilePatch = Partial<Pick<User, "displayName" | "timezone">>;
export type ProfileSummary = Readonly<Pick<User, "id" | "displayName">>;
export function applyProfilePatch(user: User, patch: ProfilePatch): User {
  return {
    ...user,
    displayName: patch.displayName ?? user.displayName,
    timezone: patch.timezone ?? user.timezone,
  };
}
```

Validate patch contents and authorization before calling this function. Do not spread an untrusted request body into the stored user object.

<a id="r13-api"></a>
### API Response Types

**Simplest Definition:** API response types describe validated network data, but do not validate it automatically.

**How to Explain in an Interview:** I treat response.json as an unknown value until it passes a runtime schema or parser. A TypeScript interface documents expected fields, while a parser establishes that the current payload actually follows the contract. I validate numbers, bounds, and collection sizes where they matter, not just whether a property exists. I also check HTTP status before parsing success data and support cancellation for obsolete requests. Generated API types reduce contract drift, but they still need a plan for incompatible servers and malformed runtime responses.

**Real-World Analogy or Example:** An order specification describes the delivery, while receiving staff inspect the actual boxes.

**Implementation Details:** Bounded list parser and abortable fetch:

```ts
type Product = { id: string; title: string; price: number };
function parseProducts(value: unknown): Product[] {
  if (!Array.isArray(value) || value.length > 100) throw new Error("Invalid product list.");
  return value.map((item: unknown) => {
    if (typeof item !== "object" || item === null
      || !("id" in item) || typeof item.id !== "string"
      || !("title" in item) || typeof item.title !== "string"
      || !("price" in item) || typeof item.price !== "number"
      || !Number.isFinite(item.price) || item.price < 0) {
      throw new Error("Invalid product.");
    }
    return { id: item.id, title: item.title, price: item.price };
  });
}
export async function fetchProducts(signal: AbortSignal): Promise<Product[]> {
  const response = await fetch("/api/products?limit=100", { signal });
  if (!response.ok) throw new Error(`Products failed (${response.status}).`);
  const value: unknown = await response.json();
  return parseProducts(value);
}
```

Also limit response/body size at the service or proxy; checking the array after JSON parsing does not prevent an oversized download.

<a id="r13-guards"></a>
### Type Guards

**Simplest Definition:** A type guard checks a runtime value and tells TypeScript which narrower type is justified.

**How to Explain in an Interview:** Built-in checks such as typeof, instanceof, and discriminant comparisons narrow types automatically. A custom type predicate is useful when the same structural check is repeated across boundaries. Its implementation must verify everything promised by the predicate, because TypeScript trusts that promise and does not prove it correct. I start with unknown, check null and object shape safely, and validate domain constraints separately when needed. A guard for a numeric field should also consider NaN and infinity if the application requires ordinary finite numbers.

**Real-World Analogy or Example:** A ticket inspector's approval is meaningful only if the inspector actually checks every required feature.

**Implementation Details:** A complete guard for a bounded value object:

```ts
type Rating = { productId: string; score: number };
export function isRating(value: unknown): value is Rating {
  return typeof value === "object" && value !== null
    && "productId" in value && typeof value.productId === "string"
    && value.productId.length > 0 && value.productId.length <= 100
    && "score" in value && typeof value.score === "number"
    && Number.isInteger(value.score) && value.score >= 1 && value.score <= 5;
}
export function ratingText(value: unknown): string {
  if (!isRating(value)) return "Rating unavailable.";
  return `${value.score} out of 5`;
}
```

This structural guard permits extra fields. Use an explicit projection when crossing into a smaller trusted domain object.

<a id="r13-forms"></a>
### Type-Safe Forms

**Simplest Definition:** Type-safe forms connect input names, parsed values, validation errors, and submission data with explicit contracts.

**How to Explain in an Interview:** Form controls usually produce strings even when the domain needs numbers, dates, or discriminated choices. I distinguish raw form values from validated submission values and avoid coercions that accidentally accept empty or malformed data. Types can connect field names to error messages, but runtime validation provides the actual guarantee. I associate errors with inputs, preserve entered values after failure, and prevent stale submissions from overwriting newer state. Server validation and authorization remain necessary because users can bypass every browser-side rule.

**Real-World Analogy or Example:** A clerk converts handwritten application fields into verified records rather than filing the handwriting as official data.

**Implementation Details:** FormData parsing with an explicit result and accessible error association:

```tsx
import { useId, useState, type FormEvent } from "react";
type Registration = { name: string; age: number };
type Parsed = { ok: true; value: Registration } | { ok: false; error: string };
function parseRegistration(data: FormData): Parsed {
  const rawName = data.get("name");
  const rawAge = data.get("age");
  if (typeof rawName !== "string" || !rawName.trim() || rawName.trim().length > 80) {
    return { ok: false, error: "Enter a name of 1–80 characters and a valid age." };
  }
  if (typeof rawAge !== "string" || !/^[0-9]{1,3}$/.test(rawAge)) {
    return { ok: false, error: "Enter a name and a whole age from 18 to 120." };
  }
  const age = Number(rawAge);
  return age >= 18 && age <= 120
    ? { ok: true, value: { name: rawName.trim(), age } }
    : { ok: false, error: "Age must be from 18 to 120." };
}
export function RegistrationForm({ onValid }: { onValid: (value: Registration) => void }) {
  const errorId = useId();
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseRegistration(new FormData(event.currentTarget));
    if (!result.ok) { setError(result.error); return; }
    setError(""); onValid(result.value);
  }
  return <form onSubmit={submit} aria-describedby={error ? errorId : undefined}>
    <label>Name <input name="name" autoComplete="name" required maxLength={80} /></label>
    <label>Age <input name="age" inputMode="numeric" required /></label>
    <button type="submit">Register</button>
    {error && <p id={errorId} role="alert">{error}</p>}
  </form>;
}
```

For field-specific messages, use a keyed error map and per-input `aria-describedby`. No data is sent until the parser succeeds; the backend must repeat validation.
