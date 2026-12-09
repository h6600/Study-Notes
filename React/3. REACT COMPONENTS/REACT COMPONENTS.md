Notes are prepared by Harshal Dhake

<pre>
<a href="#react-components">3. REACT COMPONENTS</a>
│   │
│   ├── <a href="#basics">3.1 Component Basics</a>
│   │   ├── <a href="#what-component">What is a Component?</a>
│   │   ├── <a href="#functional">Functional Components</a>
│   │   ├── <a href="#jsx">JSX</a>
│   │   ├── <a href="#tsx">TSX</a>
│   │   ├── <a href="#naming">Component Naming</a>
│   │   ├── <a href="#composition">Component Composition</a>
│   │   └── <a href="#reusable">Reusable Components</a>
│   │
│   ├── <a href="#jsx-fundamentals">3.2 JSX Fundamentals</a>
│   │   ├── <a href="#jsx-syntax">JSX Syntax</a>
│   │   ├── <a href="#expressions">JavaScript Expressions in JSX</a>
│   │   ├── <a href="#jsx-attributes">JSX Attributes</a>
│   │   ├── <a href="#classname">className</a>
│   │   ├── <a href="#fragments">Fragments</a>
│   │   ├── <a href="#conditional">Conditional Rendering</a>
│   │   └── <a href="#lists">Rendering Lists</a>
│   │
│   ├── <a href="#props">3.3 Props</a>
│   │   ├── <a href="#what-props">What are Props?</a>
│   │   ├── <a href="#passing">Passing Props</a>
│   │   ├── <a href="#destructuring">Props Destructuring</a>
│   │   ├── <a href="#defaults">Default Values</a>
│   │   ├── <a href="#children">Children Props</a>
│   │   ├── <a href="#props-state">Props vs State</a>
│   │   └── <a href="#typed-props">TypeScript Props</a>
│   │
│   └── <a href="#communication">3.4 Component Communication</a>
│       ├── <a href="#parent-child">Parent to Child</a>
│       ├── <a href="#child-parent">Child to Parent</a>
│       ├── <a href="#callbacks">Callback Functions</a>
│       ├── <a href="#lifting">Lifting State Up</a>
│       ├── <a href="#context">Context API</a>
│       └── <a href="#shared">Shared State</a>
│
</pre>

Examples assume React 19+, matching React DOM and React TypeScript types, and the automatic JSX transform. Each code block is independent unless it explicitly names separate files. JSX goes in `.jsx`; TypeScript JSX goes in `.tsx`.

<a id="react-components"></a>
# 3. REACT COMPONENTS

**Simplest Definition:** React components are composable units that describe parts of an interface from their inputs.

**How to Explain in an Interview:** I treat a component as a small interface contract: it receives props, may own state, and returns renderable output. Components compose into a tree, so ownership and communication should remain clear. Rendering must be pure because React can evaluate a component again before committing the result. User actions belong in event handlers, and external synchronization belongs in appropriate effects or framework facilities. Good boundaries follow responsibility and behavior rather than arbitrary line counts or one component per HTML element.

**Real-World Analogy or Example:** A flight dashboard combines independent instruments, but each instrument still needs a defined reading and a clear owner for updates.

**Implementation Details:** A bounded interactive component:

```jsx
import { useState } from "react";
export default function TicketPicker() {
  const [quantity, setQuantity] = useState(1);
  return <section aria-label="Ticket quantity">
    <p>{quantity} tickets selected</p>
    <button type="button" disabled={quantity <= 1}
      onClick={() => setQuantity(q => Math.max(1, q - 1))}>Remove ticket</button>
    <button type="button" disabled={quantity >= 6}
      onClick={() => setQuantity(q => Math.min(6, q + 1))}>Add ticket</button>
  </section>;
}
```

Server inventory and purchase limits still require authoritative validation.

---

<a id="basics"></a>
## 3.1 Component Basics

**Simplest Definition:** Component basics cover declaring components, rendering them, and organizing their responsibilities.

**How to Explain in an Interview:** A modern React component is usually a function declared at module scope and rendered through JSX. Capitalization tells JSX that a name refers to a component rather than a built-in element. Props configure the component, and composition assembles larger interfaces without inheritance. I keep render calculations free of side effects and avoid defining component functions inside another render, because changing the component type can reset state. Reuse is valuable when the contract stays understandable rather than accumulating unrelated switches.

**Real-World Analogy or Example:** A reusable address card has a stable format and accepts different addresses without changing into a completely different machine.

**Implementation Details:** Module-scoped child component:

```jsx
function AddressCard({ recipient, city }) {
  return <article>
    <h2>{recipient}</h2>
    <p>Delivery city: {city}</p>
  </article>;
}
export default function DeliveryPage() {
  return <main><h1>Delivery addresses</h1>
    <AddressCard recipient="Asha Patel" city="Pune" />
  </main>;
}
```

Call components with JSX rather than invoking their functions directly.

<a id="what-component"></a>
### What is a Component?

**Simplest Definition:** A component is a reusable description of UI with a defined set of inputs.

**How to Explain in an Interview:** A component is not the same thing as a DOM element. One component can return several elements, another component, text, or no visible output. Its identity in the React tree determines whether local state is preserved across updates. I give it a focused responsibility and a clear prop contract so callers do not need to understand its internal markup. Components can be composed and tested independently, but excessive fragmentation makes a simple feature harder to follow rather than easier.

**Real-World Analogy or Example:** A receipt printer is one functional unit even though its output contains many lines and totals.

**Implementation Details:** Domain information represented as one component:

```jsx
export function DeliveryStatus({ deliveredAt }) {
  if (!deliveredAt) return <p>Your order is still in transit.</p>;
  return <p>
    Delivered on <time dateTime={deliveredAt}>
      {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" })
        .format(new Date(deliveredAt))}
    </time>.
  </p>;
}
```

The caller must supply a valid timestamp when present. Explicit timezone formatting avoids environment-dependent display here.

<a id="functional"></a>
### Functional Components

**Simplest Definition:** Functional components are JavaScript functions used by React to calculate UI.

**How to Explain in an Interview:** Function components receive props and return renderable output. Hooks let them use state, context, and synchronization features without class lifecycle methods. I call hooks unconditionally at the component's top level or inside a custom hook, not from arbitrary event handlers or branches. The function can run more than once for an update, so render should not perform network requests or mutate external values. Class components still exist in older code, but function components are the normal choice for new application code.

**Real-World Analogy or Example:** A function component is a display formula that can remember selected settings through hooks, rather than a one-time HTML template.

**Implementation Details:** Function component using a hook:

```jsx
import { useState } from "react";
export function DetailsToggle() {
  const [open, setOpen] = useState(false);
  return <section>
    <button type="button" aria-expanded={open} aria-controls="delivery-details"
      onClick={() => setOpen(value => !value)}>Delivery details</button>
    <p id="delivery-details" hidden={!open}>Standard delivery takes three days.</p>
  </section>;
}
```

This fixed ID assumes a single instance. Use `useId` for a reusable multi-instance version.

<a id="jsx"></a>
### JSX

**Simplest Definition:** JSX is a JavaScript syntax extension for describing React element trees.

**How to Explain in an Interview:** JSX looks similar to HTML but is part of JavaScript and is transformed by build tooling into element creation calls. Curly braces embed expressions, component names refer to JavaScript values, and props can contain functions or objects rather than only strings. JSX is not required for React, but it usually makes composed markup easier to read. It does not create DOM nodes immediately. Ordinary text interpolation is escaped, while raw HTML insertion requires a separate dangerous API and careful sanitization.

**Real-World Analogy or Example:** JSX is a readable blueprint notation; the browser receives the constructed interface, not the blueprint syntax directly.

**Implementation Details:** Expressions and nested elements:

```jsx
const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export function Price({ cents, discounted = false }) {
  return <p>
    <span>{formatter.format(cents / 100)}</span>
    {discounted && <strong> Discount applied</strong>}
  </p>;
}
```

The build must transform JSX. Use a boolean condition rather than a number when relying on `&&`.

<a id="tsx"></a>
### TSX

**Simplest Definition:** TSX combines TypeScript type checking with JSX syntax in `.tsx` files.

**How to Explain in an Interview:** TSX lets TypeScript check component props, event values, and render expressions while keeping JSX's compositional syntax. The type checker can catch a missing required prop before the app runs, but it cannot prove that fetched JSON matches a declared type. I use the automatic JSX transform with suitable compiler configuration and compatible React type packages. Because angle brackets have JSX meaning, generic arrow functions sometimes need a trailing comma or a different declaration style to avoid parsing ambiguity.

**Real-World Analogy or Example:** TSX is a blueprint with dimension checks attached; those checks still do not inspect materials arriving from outside the site.

**Implementation Details:** Typed component with a constrained value:

```tsx
type ProgressProps = {
  label: string;
  completed: number;
  total: number;
};
export function CourseProgress({ label, completed, total }: ProgressProps) {
  const safeTotal = Math.max(1, total);
  const safeValue = Math.min(safeTotal, Math.max(0, completed));
  return <label>{label} <progress value={safeValue} max={safeTotal} /></label>;
}
```

Numbers should be finite at the input boundary; TypeScript's number type alone does not enforce that.

<a id="naming"></a>
### Component Naming

**Simplest Definition:** React component names conventionally use PascalCase so JSX can distinguish them from host elements.

**How to Explain in an Interview:** JSX treats lowercase names as host element names and capitalized names as JavaScript component references. I use descriptive PascalCase names that reveal a component's role, such as DeliveryAddress rather than Box2. File naming should be consistent with the repository, but filename capitalization alone does not change JSX behavior. I also avoid shadowing component imports and keep component definitions at module scope. Clear names improve stack traces and React DevTools, making them part of practical debugging rather than just style.

**Real-World Analogy or Example:** A clearly labeled department door helps both visitors and maintenance staff find the responsible team quickly.

**Implementation Details:** Built-in versus custom element naming:

```jsx
function OrderSummary({ count }) {
  return <section aria-label="Order summary"><p>{count} items in your basket</p></section>;
}
export default function CheckoutPage() {
  return <main><h1>Checkout</h1><OrderSummary count={3} /></main>;
}
```

`<orderSummary />` would be interpreted as a host tag, not a call to `OrderSummary`.

<a id="composition"></a>
### Component Composition

**Simplest Definition:** Composition builds larger components by placing smaller components inside them.

**How to Explain in an Interview:** Composition lets a component accept other UI as children or named element props instead of knowing every possible variation itself. A layout can arrange content while a feature decides what that content means. This keeps responsibilities separate and is usually more flexible than component inheritance. I avoid passing huge bags of configuration when a small composed child is clearer. Composition does not remove data ownership decisions; shared state still belongs at an appropriate common owner or external source.

**Real-World Analogy or Example:** A picture frame controls the border and placement, while the artist independently chooses the picture placed inside it.

**Implementation Details:** Named action slot and ordinary children:

```jsx
function Section({ title, action, children }) {
  return <section><header><h2>{title}</h2>{action}</header>{children}</section>;
}
export default function OrdersPage() {
  return <main><h1>Orders</h1>
    <Section title="Recent orders" action={<a href="/orders">View all orders</a>}>
      <p>Your latest order is being prepared.</p>
    </Section>
  </main>;
}
```

The layout does not need an `isOrders` flag or knowledge of order fetching.

<a id="reusable"></a>
### Reusable Components

**Simplest Definition:** Reusable components expose a stable contract for UI behavior needed in several places.

**How to Explain in an Interview:** I design reusable components around a repeated responsibility, not merely duplicated lines. Their props should express meaningful variations while preserving native semantics and accessibility. A reusable input should connect its label and help text correctly even when several instances appear together. I prefer composition and a small contract over many mutually dependent booleans. Reuse has costs: an abstraction shared across unrelated features can become difficult to change, so I keep specialized behavior near its feature until a genuine common pattern emerges.

**Real-World Analogy or Example:** A standard electrical fitting works in many rooms because its connection contract is precise, not because it tries to be every household appliance.

**Implementation Details:** Multi-instance-safe field, using React's generated ID:

```tsx
import { useId } from "react";
import type { ComponentProps } from "react";
type Props = Omit<ComponentProps<"input">, "id"> & { label: string; hint: string };
export function TextField({ label, hint, ...inputProps }: Props) {
  const id = useId();
  return <div>
    <label htmlFor={id}>{label}</label>
    <input {...inputProps} id={id} aria-describedby={`${id}-hint`} />
    <p id={`${id}-hint`}>{hint}</p>
  </div>;
}
```

This contract owns the description relationship; extend it deliberately if callers need multiple descriptions.

---

<a id="jsx-fundamentals"></a>
## 3.2 JSX Fundamentals

**Simplest Definition:** JSX fundamentals are the rules for embedding element descriptions and JavaScript expressions together.

**How to Explain in an Interview:** JSX is stricter than ordinary HTML source: tags close explicitly, adjacent output needs a shared wrapper, and JavaScript expressions go inside braces. Attribute names mostly follow DOM property conventions, while aria and data attributes remain hyphenated. I write control flow in JavaScript before returning markup or use clear conditional expressions inside it. React escapes ordinary text children, but I still validate URLs and avoid raw HTML injection. The browser's HTML nesting rules continue to matter after JSX has been transformed.

**Real-World Analogy or Example:** JSX is a structured sentence format: embedded values can vary, but the grammar and relationships still need to remain valid.

**Implementation Details:** Valid grouped JSX with expression and native attributes:

```jsx
export function ReadingCard({ title, minutes }) {
  return <article>
    <h2>{title}</h2>
    <p>Reading time: {minutes} minutes</p>
    <input type="checkbox" id="reading-complete" />
    <label htmlFor="reading-complete">Mark as complete</label>
  </article>;
}
```

Use a unique ID per instance in reusable versions; this single-instance example focuses on syntax.

<a id="jsx-syntax"></a>
### JSX Syntax

**Simplest Definition:** JSX syntax describes nested elements, attributes, and JavaScript expression positions.

**How to Explain in an Interview:** I write JSX with explicit closing tags, including self-closing void elements such as input. A returned group needs one enclosing expression, often a fragment when no real wrapper is required. Braces evaluate JavaScript expressions; statements such as if or for do not belong directly in that position. Parentheses help format multiline returns and prevent automatic semicolon insertion after return. JSX also allows comments through expression syntax, while the resulting HTML must still follow valid nesting rules.

**Real-World Analogy or Example:** Matching JSX tags are paired brackets on a packing diagram: every container must close in the correct order.

**Implementation Details:** Correct multiline return:

```jsx
export function Profile({ name, avatarUrl }) {
  return (
    <article>
      <h2>{name}</h2>
      {/* The visible heading already names the person. */}
      <img src={avatarUrl} alt="" width={80} height={80} />
    </article>
  );
}
```

The caller should provide an approved image URL. `return` followed by a newline before `(` can accidentally return undefined.

<a id="expressions"></a>
### JavaScript Expressions in JSX

**Simplest Definition:** Curly braces in JSX evaluate JavaScript expressions and insert their results into props or children.

**How to Explain in an Interview:** Expressions produce values, so JSX braces can contain calculations, function calls, ternaries, and mapped arrays. Statements such as variable declarations or loops belong outside the returned markup. React renders strings and numbers, ignores boolean and missing children, and rejects ordinary objects as direct children. I derive simple display values during render rather than storing duplicated state. Expensive calculations may need measurement and optimization, but moving every expression into an effect creates extra state coordination and unnecessary rendering.

**Real-World Analogy or Example:** A bill template can display a calculated total in a blank, but the blank is not the place to write an entire accounting procedure.

**Implementation Details:** Derived total and formatted output:

```jsx
export function InvoiceTotal({ lines }) {
  const cents = lines.reduce((sum, line) => sum + line.quantity * line.priceCents, 0);
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD"
  }).format(cents / 100);
  return <p>Total: <strong>{amount}</strong></p>;
}
```

The caller supplies validated line records. Render a selected field, not a raw object such as `{line}`.

<a id="jsx-attributes"></a>
### JSX Attributes

**Simplest Definition:** JSX attributes pass configuration values to host elements or props to components.

**How to Explain in an Interview:** JSX attributes can contain quoted strings or expressions with booleans, numbers, objects, and functions. Most DOM names use camelCase, such as tabIndex, while data and aria names keep hyphens. I pass event handlers as functions rather than calling them during render. Boolean DOM attributes need actual boolean values, and aria attributes often use their defined string values. Spreading props is convenient, but I control spread order and avoid leaking internal component-only props or untrusted URL values to host elements.

**Real-World Analogy or Example:** Attributes are configuration switches on a control panel; different switches expect different kinds of values.

**Implementation Details:** Native button semantics with boolean and ARIA attributes:

```jsx
export function SaveButton({ saving, onSave }) {
  return <button
    type="button"
    disabled={saving}
    aria-busy={saving}
    data-action="save-profile"
    onClick={onSave}>
    {saving ? "Saving…" : "Save profile"}
  </button>;
}
```

The parent supplies a callable `onSave`. `onClick={onSave()}` would execute during render instead.

<a id="classname"></a>
### className

**Simplest Definition:** className assigns CSS classes to a DOM element in React JSX.

**How to Explain in an Interview:** ClassName connects JSX output to CSS classes and can be either a fixed string or a value derived from component data. I use classes for reusable styling and keep semantic state visible through actual attributes such as disabled or aria-pressed when appropriate. A visual selected class alone does not communicate selection to assistive technology. CSS Modules can scope class names through imported mappings, while ordinary stylesheets use global names. Conditional class construction should stay readable rather than embedding several nested ternaries in markup.

**Real-World Analogy or Example:** A class name applies a shared uniform, but the uniform does not replace the person's official job permissions.

**Implementation Details:** Stateful class paired with accessible state:

```jsx
import "./FilterButton.css";
export function FilterButton({ active, onToggle }) {
  const classes = ["filter-button", active && "filter-button--active"].filter(Boolean).join(" ");
  return <button type="button" className={classes} aria-pressed={active} onClick={onToggle}>
    Available courses
  </button>;
}
```

```css
/* FilterButton.css */
.filter-button { border: 2px solid #475569; padding: .5rem; }
.filter-button--active { background: #173d79; color: white; }
.filter-button:focus-visible { outline: 3px solid #b45309; outline-offset: 3px; }
```

Classes control appearance; the parent still owns active state.

<a id="fragments"></a>
### Fragments

**Simplest Definition:** A Fragment groups React children without adding a wrapper DOM element.

**How to Explain in an Interview:** Fragments let a component return several siblings without introducing an unnecessary div. They are useful where an extra wrapper would break HTML structure, such as grouped table cells or description-list entries. The short empty-tag syntax handles ordinary groups, while an explicit Fragment import is needed when the group itself requires a key. A fragment does not provide a CSS box or semantic landmark, so it cannot replace a real container when layout or document meaning requires one.

**Real-World Analogy or Example:** A fragment is a temporary packing band that groups items during assembly but is absent from the finished display.

**Implementation Details:** Keyed description-list groups:

```jsx
import { Fragment } from "react";
export function Specifications({ specs }) {
  return <dl>{specs.map(spec =>
    <Fragment key={spec.id}>
      <dt>{spec.name}</dt>
      <dd>{spec.value}</dd>
    </Fragment>
  )}</dl>;
}
```

The caller supplies stable IDs. Short fragments cannot receive a key attribute.

<a id="conditional"></a>
### Conditional Rendering

**Simplest Definition:** Conditional rendering selects which React output to return based on current data.

**How to Explain in an Interview:** I use ordinary JavaScript to express loading, empty, error, and success states. Early returns keep larger branches clear, while ternaries and boolean conditions work for small variations. A numeric zero used with logical and can render a visible zero, so I compare counts explicitly. Returning null hides output but does not automatically erase the component's own state. Conditional UI is also not authorization: a hidden admin button does not protect the underlying server operation from an unauthorized request.

**Real-World Analogy or Example:** A reception board shows open or closed based on business state, but hiding the entrance sign is not a security lock.

**Implementation Details:** Explicit branches:

```jsx
export function CourseResults({ loading, error, courses }) {
  if (loading) return <p role="status">Loading courses…</p>;
  if (error) return <p role="alert">Courses could not be loaded. Please try again.</p>;
  if (courses.length === 0) return <p>No courses available.</p>;
  return <ul>{courses.map(course => <li key={course.id}>{course.title}</li>)}</ul>;
}
```

A discriminated union can prevent contradictory prop combinations in TypeScript. Never show raw internal error details to users.

<a id="lists"></a>
### Rendering Lists

**Simplest Definition:** Rendering lists converts a collection of records into keyed React children.

**How to Explain in an Interview:** I usually map records into JSX and give each repeated sibling a stable key from the data. Keys help React preserve the correct component identity when items are inserted, removed, or reordered. They need to be unique among siblings, not globally across the application, and they are not passed as normal props. Random keys remount items repeatedly, while index keys can associate state with the wrong record. Large collections may also need pagination or virtualization instead of rendering every record at once.

**Real-World Analogy or Example:** A reservation ID follows the guest when the queue changes; a queue position does not identify the guest.

**Implementation Details:** Stable keys and explicit record IDs:

```jsx
function CourseRow({ course, onOpen }) {
  return <li><button type="button" onClick={() => onOpen(course.id)}>
    Open {course.title}
  </button></li>;
}
export function CourseList({ courses, onOpen }) {
  return <ul>{courses.map(course =>
    <CourseRow key={course.id} course={course} onOpen={onOpen} />
  )}</ul>;
}
```

The key belongs on `CourseRow`, the element produced directly by map.

---

<a id="props"></a>
## 3.3 Props

**Simplest Definition:** Props are the read-only inputs a parent supplies to a component.

**How to Explain in an Interview:** Props define the contract between a component and its caller. They can contain data, callbacks, or renderable children, and the child should treat them as immutable snapshots for that render. A parent updates its data and renders again to supply new props; a child communicates requested changes through a callback rather than mutating its input. I keep derived values as calculations when possible and avoid copying props into state unless the component intentionally needs a separate editable draft with clear reset behavior.

**Real-World Analogy or Example:** A restaurant order is passed to the kitchen; the kitchen can request clarification, but it should not secretly rewrite the customer's original order.

**Implementation Details:** Data down and intent up:

```jsx
import { useState } from "react";
function Selection({ selected, onSelect }) {
  return <button type="button" aria-pressed={selected} onClick={onSelect}>
    {selected ? "Selected" : "Select course"}
  </button>;
}
export default function CoursePage() {
  const [selected, setSelected] = useState(false);
  return <Selection selected={selected} onSelect={() => setSelected(value => !value)} />;
}
```

The child does not mutate `selected`; only its owner schedules the update.

<a id="what-props"></a>
### What are Props?

**Simplest Definition:** Props are named values React passes into a component from its JSX usage.

**How to Explain in an Interview:** A function component receives its props as one object. Unlike HTML attributes, component props can be arbitrary JavaScript values, including arrays, objects, and functions. They describe the current render's inputs and should not be mutated, including nested data owned by a parent. React elements also use special identity information such as key, which is not an ordinary prop. I choose prop names that express the domain and keep required inputs obvious so callers can use a component without studying its internals.

**Real-World Analogy or Example:** Props are the labeled ingredients supplied to a recipe, not hidden global pantry contents.

**Implementation Details:** Named inputs with different value types:

```jsx
function CourseSummary(props) {
  return <article>
    <h2>{props.title}</h2>
    <p>{props.lessons} lessons</p>
    {props.featured && <p>Featured course</p>}
  </article>;
}
export default function Catalog() {
  return <CourseSummary title="React essentials" lessons={12} featured={true} />;
}
```

JSX quoted text is a string; braces evaluate values such as numbers and booleans.

<a id="passing"></a>
### Passing Props

**Simplest Definition:** Passing props supplies a child's inputs through attributes on its JSX element.

**How to Explain in an Interview:** I pass static strings with quotes and computed values through braces. The parent can supply a domain object or explicit fields, depending on how much knowledge the child should have. Explicit props make important dependencies easy to see; spreading a large object can unintentionally expose fields or override earlier values. Passing a function gives the child an action to call later, while calling that function in the prop expression runs it immediately. New object identities matter mainly when they affect subscriptions or measured memoization boundaries.

**Real-World Analogy or Example:** A service request includes only the documents that the receiving department actually needs.

**Implementation Details:** Forward a deliberate subset:

```jsx
function CustomerBadge({ displayName, city }) {
  return <p>{displayName} — {city}</p>;
}
export function OrderHeader({ order }) {
  return <header>
    <h1>Order {order.number}</h1>
    <CustomerBadge displayName={order.customer.displayName} city={order.customer.city} />
  </header>;
}
```

The caller provides the displayed order shape. Do not send sensitive server fields to the browser merely because the child omits them.

<a id="destructuring"></a>
### Props Destructuring

**Simplest Definition:** Props destructuring extracts named component inputs into local bindings.

**How to Explain in an Interview:** Destructuring makes a component's immediate dependencies visible in its parameter list or function body. I can rename a prop locally, provide an undefined fallback, and collect remaining attributes for deliberate forwarding. It does not clone values, so nested objects still refer to the caller's data and must not be mutated. Defaults do not replace null, and deep patterns can make missing intermediate objects throw. I keep patterns readable and avoid hiding too many important inputs inside a broad rest object.

**Real-World Analogy or Example:** A technician lays out the named tools needed for a job while leaving the remaining approved supplies in a separate tray.

**Implementation Details:** Alias a domain input and forward safe native attributes:

```tsx
import type { ComponentProps } from "react";
type Props = Omit<ComponentProps<"button">, "children"> & { label: string };
export function Action({ label: text, type = "button", ...buttonProps }: Props) {
  return <button {...buttonProps} type={type}>{text}</button>;
}
export function PrintAction() {
  return <Action label="Print receipt" onClick={() => window.print()} />;
}
```

`label` is consumed instead of leaking as a meaningless button attribute.

<a id="defaults"></a>
### Default Values

**Simplest Definition:** Default values supply intended fallback inputs when a prop is missing or undefined.

**How to Explain in an Interview:** For modern function components I use JavaScript parameter defaults or destructuring defaults rather than the old defaultProps pattern. A default is applied when a value is undefined, including an omitted prop, but not when it is null or another falsy value. Nullish coalescing intentionally handles both null and undefined when that matches the contract. Defaults should represent valid domain behavior and remain visible to callers. They do not validate malformed values, and an object default is recreated whenever that expression is evaluated.

**Real-World Analogy or Example:** A restaurant may choose standard delivery when no option is given, but an explicitly requested pickup must not be replaced.

**Implementation Details:** Default optional prop in React 19+:

```tsx
type NoticeProps = {
  message: string;
  tone?: "info" | "warning";
};
export function Notice({ message, tone = "info" }: NoticeProps) {
  return <p className={`notice notice--${tone}`}>{message}</p>;
}
export function Welcome() {
  return <Notice message="Your course is ready." />;
}
```

Provide corresponding styles when needed. React 19 removed function-component `defaultProps` support; classes are a separate legacy case.

<a id="children"></a>
### Children Props

**Simplest Definition:** children contains the content nested between a component's opening and closing JSX tags.

**How to Explain in an Interview:** Children lets a wrapper component accept caller-chosen content without knowing every feature it might contain. I use ReactNode when the contract accepts ordinary renderable content, including text, elements, arrays, or nothing. ReactElement is narrower and appropriate only when the component genuinely requires an element. I avoid assuming that children is always an array or inspecting a child's private implementation. Composition through children keeps layout reusable while the caller remains responsible for the meaning and behavior of the supplied content.

**Real-World Analogy or Example:** A reusable noticeboard supplies the frame and heading while each department chooses the message pinned inside.

**Implementation Details:** Typed content container:

```tsx
import type { ReactNode } from "react";
type PanelProps = { title: string; children: ReactNode };
function Panel({ title, children }: PanelProps) {
  return <section><h2>{title}</h2><div>{children}</div></section>;
}
export function DeliveryHelp() {
  return <Panel title="Delivery help">
    <p>Check your address before confirming.</p>
    <a href="/delivery-policy">Read the delivery policy</a>
  </Panel>;
}
```

Children need not be cloned or manually invoked. Add named slots when one undifferentiated content area becomes unclear.

<a id="props-state"></a>
### Props vs State

**Simplest Definition:** Props come from a caller; state is component-owned memory that React preserves between renders.

**How to Explain in an Interview:** Props and state both influence output, but their ownership differs. A child reads props while its parent decides their values; local state belongs to the component using the state hook. Neither should be mutated directly. I derive values from existing inputs when possible instead of maintaining duplicate state that can drift. Copying an initial prop into state is valid for an intentionally separate draft, but later prop updates will not automatically reset it. Shared mutable facts need one authoritative owner.

**Real-World Analogy or Example:** A form receives the saved address as a prop while its draft text is local state until the user submits it.

**Implementation Details:** Intentional draft with explicit reset identity:

```jsx
import { useState } from "react";
function NameDraft({ initialName, onSave }) {
  const [draft, setDraft] = useState(initialName);
  return <form onSubmit={event => { event.preventDefault(); onSave(draft); }}>
    <label>Name <input value={draft} onChange={event => setDraft(event.currentTarget.value)} /></label>
    <button type="submit">Save name</button>
  </form>;
}
export function ProfileEditor({ profile, onSave }) {
  return <NameDraft key={profile.id} initialName={profile.name} onSave={onSave} />;
}
```

Switching IDs resets the draft. Same-record remote updates require an explicit conflict/reset policy.

<a id="typed-props"></a>
### TypeScript Props

**Simplest Definition:** TypeScript props describe the compile-time contract of a component's inputs.

**How to Explain in an Interview:** I type props to make required fields, callback payloads, and allowed variations visible to callers. Type inference handles many details, but a named contract is useful at a component boundary. Discriminated unions can prevent impossible combinations more effectively than several optional booleans. For native wrappers I reuse React's intrinsic prop types instead of retyping every HTML attribute. These types disappear at runtime, so external data still needs validation. I avoid any and assertions that turn an apparently safe contract into an unchecked promise.

**Real-World Analogy or Example:** A typed component contract is an order form that permits either pickup details or delivery details, not a contradictory mixture of both.

**Implementation Details:** Mutually exclusive variants:

```tsx
type DeliveryProps =
  | { mode: "pickup"; storeName: string }
  | { mode: "shipping"; city: string; estimatedDays: number };
export function DeliverySummary(props: DeliveryProps) {
  if (props.mode === "pickup") return <p>Collect from {props.storeName}.</p>;
  return <p>Shipping to {props.city} in {props.estimatedDays} business days.</p>;
}
```

The discriminant narrows fields. This is static correctness, not a replacement for server-side delivery validation.

---

<a id="communication"></a>
## 3.4 Component Communication

**Simplest Definition:** Component communication coordinates data and user intent across the React component tree.

**How to Explain in an Interview:** I start with props flowing downward and callbacks carrying user intent to the state owner. When siblings need the same changing fact, I move its ownership to their closest suitable common ancestor. Context can distribute a value across a deeper subtree without manually forwarding it through every layer. Larger external stores or server-state tools may help different kinds of shared data, but they are not the first answer to every prop chain. The main goal is one clear source of truth.

**Real-World Analogy or Example:** A traffic controller owns the signal state, sends instructions to displays, and receives requests from pedestrian buttons.

**Implementation Details:** One owner coordinates two children:

```jsx
import { useState } from "react";
function Summary({ count }) { return <p>{count} seats selected</p>; }
function AddSeat({ disabled, onAdd }) {
  return <button type="button" disabled={disabled} onClick={onAdd}>Add seat</button>;
}
export default function Booking() {
  const [count, setCount] = useState(1);
  return <section aria-label="Seat selection">
    <Summary count={count} />
    <AddSeat disabled={count >= 6} onAdd={() => setCount(c => Math.min(6, c + 1))} />
  </section>;
}
```

The sibling display never reads another sibling's internal state.

<a id="parent-child"></a>
### Parent to Child

**Simplest Definition:** Parents communicate data to children through props.

**How to Explain in an Interview:** A parent calculates or owns a value and supplies it to a child as a prop. The child renders from the received snapshot instead of reaching into the parent's internals. When the parent updates, React can render the child with new inputs; mutation is not the communication mechanism. I prefer passing only what a child needs so it stays independent of the larger model. Context can reduce repetitive forwarding, but explicit props often remain the clearest contract for nearby components.

**Real-World Analogy or Example:** A manager gives a display operator the current timetable rather than allowing the operator to browse every internal planning document.

**Implementation Details:** Parent derives a concise child input:

```jsx
function StockNotice({ available }) {
  return <p>{available ? "Available to order" : "Currently unavailable"}</p>;
}
export function ProductDetails({ product }) {
  const available = product.stock > 0 && product.published;
  return <article>
    <h2>{product.name}</h2>
    <StockNotice available={available} />
  </article>;
}
```

The child does not need warehouse records or publication rules; the parent supplies the relevant fact.

<a id="child-parent"></a>
### Child to Parent

**Simplest Definition:** A child requests a parent-owned change by calling a callback supplied through props.

**How to Explain in an Interview:** React data still flows downward when a child communicates upward: the parent passes a function, and the child calls it with a meaningful payload after an interaction. The parent then decides how to update its state or invoke a service. I favor intent-based names such as onRemove over exposing a parent's entire state setter. This keeps the child reusable and preserves ownership. The callback does not automatically persist anything, and asynchronous failures need visible handling at the responsible boundary.

**Real-World Analogy or Example:** A customer presses a service bell; the bell requests help but does not decide the staff schedule itself.

**Implementation Details:** Child emits an ID; parent owns removal:

```jsx
import { useState } from "react";
function SelectedCourse({ course, onRemove }) {
  return <li>{course.title} <button type="button" onClick={() => onRemove(course.id)}>
    Remove {course.title}
  </button></li>;
}
export default function Selection() {
  const [courses, setCourses] = useState([{ id: "r1", title: "React" }]);
  function remove(id) { setCourses(current => current.filter(course => course.id !== id)); }
  return <ul>{courses.map(course =>
    <SelectedCourse key={course.id} course={course} onRemove={remove} />
  )}</ul>;
}
```

This only changes local selection. A destructive server action requires separate authorization and error handling.

<a id="callbacks"></a>
### Callback Functions

**Simplest Definition:** A callback is a function given to another piece of code to call at the appropriate time.

**How to Explain in an Interview:** In React, callbacks commonly represent events or requested actions. I pass the function itself when no extra arguments are needed and use a wrapper when translating a DOM event into a domain payload. Calling the function in JSX executes it during rendering, which is usually a bug. Closures capture the render's values, so callbacks used by long-lived subscriptions need correct dependency management. I use functional state updates when calculating from previous state and add useCallback only when a concrete identity requirement justifies it.

**Real-World Analogy or Example:** A callback is a return phone number with an agreed message format, not a demand to call immediately while writing the number down.

**Implementation Details:** Translate a DOM string into a typed domain choice:

```tsx
type SortOrder = "title" | "duration";
type Props = { value: SortOrder; onChange: (value: SortOrder) => void };
export function SortPicker({ value, onChange }: Props) {
  return <label>Sort courses
    <select value={value} onChange={event => {
      const next = event.currentTarget.value;
      if (next === "title" || next === "duration") onChange(next);
    }}>
      <option value="title">Title</option>
      <option value="duration">Duration</option>
    </select>
  </label>;
}
```

The guard narrows an actual runtime value instead of asserting every string is valid.

<a id="lifting"></a>
### Lifting State Up

**Simplest Definition:** Lifting state up moves shared state into the nearest appropriate common ancestor.

**How to Explain in an Interview:** When two children need to reflect the same changing value, I move that value to their common parent and make both children controlled through props. Their callbacks report intent, and the parent updates the single source of truth. This avoids separate copies drifting out of sync. I do not lift every temporary field to the application root, because that expands coupling and update scope. The best owner is the lowest component that can coordinate all legitimate consumers and apply the relevant rules.

**Real-World Analogy or Example:** Two thermostats showing one room's target temperature should read one shared setting rather than maintaining conflicting targets.

**Implementation Details:** Input and preview coordinated by their parent:

```jsx
import { useState } from "react";
function NameInput({ name, onNameChange }) {
  return <label>Name <input value={name} onChange={e => onNameChange(e.currentTarget.value)} /></label>;
}
function GreetingPreview({ name }) {
  return <p>Preview: Hello, {name || "guest"}.</p>;
}
export default function GreetingEditor() {
  const [name, setName] = useState("");
  return <section aria-label="Greeting editor">
    <NameInput name={name} onNameChange={setName} />
    <GreetingPreview name={name} />
  </section>;
}
```

The preview is derived output, not a second state variable synchronized with an effect.

<a id="context"></a>
### Context API

**Simplest Definition:** Context supplies a value to descendants without manually passing it through every intermediate component.

**How to Explain in an Interview:** Context is useful for cross-cutting values such as a theme or a scoped application service. A consumer reads the nearest provider's value, and without a provider it receives the static default. When the provided value changes identity, subscribing consumers can render again, so I keep context scope and value design deliberate. Context distributes data but does not manage updates or persist state by itself. I prefer ordinary props for local relationships and split unrelated contexts when one broad value causes unnecessary coupling.

**Real-World Analogy or Example:** Context is a building-wide notice channel with local overrides, not a database that decides and stores every business fact.

**Implementation Details:** React 19 provider shorthand and a guarded consumer:

```tsx
import { createContext, useContext, useState } from "react";
type Theme = "light" | "dark";
const ThemeContext = createContext<Theme | null>(null);
function ThemeLabel() {
  const theme = useContext(ThemeContext);
  if (theme === null) throw new Error("ThemeLabel requires ThemeContext");
  return <p>Current theme: {theme}</p>;
}
export default function ThemeDemo() {
  const [theme, setTheme] = useState<Theme>("light");
  return <ThemeContext value={theme}>
    <button type="button" onClick={() => setTheme(t => t === "light" ? "dark" : "light")}>
      Change theme
    </button>
    <ThemeLabel />
  </ThemeContext>;
}
```

`<ThemeContext.Provider>` remains familiar older syntax. This example reports the theme; applying a visual theme is separate.

<a id="shared"></a>
### Shared State

**Simplest Definition:** Shared state is changing information read or updated by multiple parts of an application.

**How to Explain in an Interview:** I classify shared state before choosing a storage tool. Nearby component state can live in a common parent, cross-tree client state may use context or a store, URL state belongs in navigation, and server state needs fetching, caching, and invalidation rules. Multiple copies of the same fact create synchronization bugs, so I keep one authority and derive secondary values. A global store is not automatically more scalable; it can widen coupling, subscription costs, and the surface area of updates.

**Real-World Analogy or Example:** A shopping basket has one authoritative item list, while the header count and checkout total are different views of that list.

**Implementation Details:** One shared selection with a derived count:

```jsx
import { useState } from "react";
function CourseChoice({ id, title, checked, onToggle }) {
  return <label><input type="checkbox" checked={checked} onChange={() => onToggle(id)} />
    {title}
  </label>;
}
export default function Enrollment() {
  const [selectedIds, setSelectedIds] = useState([]);
  function toggle(id) {
    setSelectedIds(current => current.includes(id)
      ? current.filter(value => value !== id) : [...current, id]);
  }
  return <section aria-label="Enrollment selection">
    <CourseChoice id="react" title="React" checked={selectedIds.includes("react")} onToggle={toggle} />
    <CourseChoice id="css" title="CSS" checked={selectedIds.includes("css")} onToggle={toggle} />
    <p>{selectedIds.length} courses selected</p>
  </section>;
}
```

Do not store a separate count. For large selections, choose data structures and subscription granularity based on measured needs.
