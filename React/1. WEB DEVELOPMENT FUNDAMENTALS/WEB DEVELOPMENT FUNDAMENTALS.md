Notes are prepared by Harshal Dhake

<pre>
<a href="#web-fundamentals">1. WEB DEVELOPMENT FUNDAMENTALS</a>
│   │
│   ├── <a href="#html">1.1 HTML</a>
│   │   ├── <a href="#html-structure">HTML Structure</a>
│   │   ├── <a href="#html-elements">HTML Elements</a>
│   │   ├── <a href="#attributes">Attributes</a>
│   │   ├── <a href="#forms-inputs">Forms and Inputs</a>
│   │   ├── <a href="#tables-lists">Tables and Lists</a>
│   │   ├── <a href="#semantic-html">Semantic HTML</a>
│   │   └── <a href="#html5">HTML5 Features</a>
│   │
│   ├── <a href="#css">1.2 CSS</a>
│   │   ├── <a href="#selectors">Selectors</a>
│   │   ├── <a href="#box-model">Box Model</a>
│   │   ├── <a href="#display-position">Display and Position</a>
│   │   ├── <a href="#flexbox">Flexbox</a>
│   │   ├── <a href="#grid">CSS Grid</a>
│   │   ├── <a href="#responsive">Responsive Design</a>
│   │   ├── <a href="#media-queries">Media Queries</a>
│   │   ├── <a href="#css-variables">CSS Variables</a>
│   │   └── <a href="#animations">Animations and Transitions</a>
│   │
│   ├── <a href="#javascript">1.3 JavaScript</a>
│   │   ├── <a href="#variables">Variables (var, let, const)</a>
│   │   ├── <a href="#data-types">Data Types</a>
│   │   ├── <a href="#operators">Operators</a>
│   │   ├── <a href="#conditions">Conditional Statements</a>
│   │   ├── <a href="#loops">Loops</a>
│   │   ├── <a href="#functions">Functions</a>
│   │   ├── <a href="#arrows">Arrow Functions</a>
│   │   ├── <a href="#arrays-objects">Arrays and Objects</a>
│   │   ├── <a href="#array-methods">Array Methods</a>
│   │   │   ├── <a href="#map">map()</a>
│   │   │   ├── <a href="#filter">filter()</a>
│   │   │   ├── <a href="#reduce">reduce()</a>
│   │   │   ├── <a href="#find">find()</a>
│   │   │   └── <a href="#foreach">forEach()</a>
│   │   ├── <a href="#destructuring">Destructuring</a>
│   │   ├── <a href="#spread-rest">Spread and Rest Operators</a>
│   │   ├── <a href="#templates">Template Literals</a>
│   │   ├── <a href="#promises">Promises</a>
│   │   ├── <a href="#async-await">async / await</a>
│   │   ├── <a href="#fetch">Fetch API</a>
│   │   ├── <a href="#modules">ES Modules</a>
│   │   ├── <a href="#closures">Closures</a>
│   │   ├── <a href="#event-loop">Event Loop</a>
│   │   └── <a href="#dom">DOM Manipulation</a>
│   │
│   └── <a href="#typescript">1.4 TypeScript</a>
│       ├── <a href="#ts-fundamentals">TypeScript Fundamentals</a>
│       ├── <a href="#basic-types">Basic Types</a>
│       ├── <a href="#interfaces">Interfaces</a>
│       ├── <a href="#aliases">Type Aliases</a>
│       ├── <a href="#unions">Union Types</a>
│       ├── <a href="#intersections">Intersection Types</a>
│       ├── <a href="#generics">Generics</a>
│       ├── <a href="#guards">Type Guards</a>
│       ├── <a href="#utilities">Utility Types</a>
│       ├── <a href="#optional">Optional Properties</a>
│       └── <a href="#ts-react">TypeScript with React</a>
│
</pre>

Examples are teaching-sized. JavaScript runs in modern browsers or Node.js unless browser APIs are used; TypeScript assumes strict checking. React examples assume React 19+, matching React DOM/types, and the automatic JSX transform.

<a id="web-fundamentals"></a>
# 1. WEB DEVELOPMENT FUNDAMENTALS

**Simplest Definition:** Web fundamentals are the structure, styling, and programming skills used to build browser interfaces.

**How to Explain in an Interview:** I describe a web page as three cooperating layers: HTML expresses meaning, CSS controls presentation, and JavaScript coordinates behavior. React builds on those layers rather than replacing them. Understanding the browser helps me diagnose problems such as inaccessible controls, overflowing layouts, or expensive event handlers. I start with semantic markup and progressive enhancement, then add component abstractions where they improve maintainability. A framework cannot automatically correct a poor document structure or unnecessary client work.

**Real-World Analogy or Example:** A shop needs a floor plan, decoration, and staff procedures; a website similarly needs markup, styles, and behavior.

**Implementation Details:** Browser example: a native disclosure works without JavaScript.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Delivery information</title>
<style>details { max-width: 40rem; padding: 1rem; }</style>
<main><h1>Delivery</h1>
  <details><summary>When will my order arrive?</summary>
    <p>Standard delivery takes three business days.</p>
  </details>
</main>
</html>
```

Prefer native interactions before recreating keyboard behavior yourself.

---

<a id="html"></a>
## 1.1 HTML

**Simplest Definition:** HTML is the markup language that gives web content structure and meaning.

**How to Explain in an Interview:** HTML describes what content is, not merely how it looks. Browsers parse elements into the DOM, while assistive technologies use semantics to expose landmarks, headings, and controls. I choose native elements such as buttons and forms because they provide established keyboard and interaction behavior. CSS can change presentation without changing meaning. Valid markup matters, but validation alone does not guarantee accessibility; labels, meaningful ordering, and understandable content still require deliberate design.

**Real-World Analogy or Example:** HTML is a newspaper's editorial structure: headlines, articles, and navigation remain recognizable without decorative printing.

**Implementation Details:** Semantic article example:

```html
<main>
  <h1>Engineering journal</h1>
  <article aria-labelledby="release-title">
    <h2 id="release-title">Release checklist</h2>
    <p>Review accessibility before shipping.</p>
    <a href="/checklist">Read the checklist</a>
  </article>
</main>
```

Use an anchor for navigation and a button for actions.

<a id="html-structure"></a>
### HTML Structure

**Simplest Definition:** HTML structure is the document skeleton containing metadata and visible page content.

**How to Explain in an Interview:** A standard document starts with a doctype so the browser uses standards mode. The html element declares the document language, the head contains metadata, and the body contains visible content. I include a useful title, an early character encoding declaration, and a viewport setting for mobile layouts. Browsers can repair malformed markup, but their repaired DOM may differ from the source. That difference is particularly important when React hydrates server-rendered HTML.

**Real-World Analogy or Example:** The head is a book's catalog information; the body is the material readers actually read.

**Implementation Details:** Complete document skeleton:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Account settings</title>
  </head>
  <body><main><h1>Account settings</h1></main></body>
</html>
```

Avoid invalid nesting, such as a paragraph containing another paragraph.

<a id="html-elements"></a>
### HTML Elements

**Simplest Definition:** An HTML element represents a piece of content or a browser control.

**How to Explain in an Interview:** Elements give a document its semantic vocabulary. Some wrap content with opening and closing tags, while void elements such as input and img do not have closing tags. I select elements by purpose instead of default appearance: an anchor navigates, a button performs an action, and a heading introduces a section. Choosing correctly reduces custom JavaScript and accessibility work. Elements must also respect content rules because invalid nesting can produce unexpected DOM structures.

**Real-World Analogy or Example:** Selecting a button rather than a clickable div is like installing a proper door instead of cutting a hole in a wall.

**Implementation Details:** Native control and void element:

```html
<section aria-labelledby="profile-heading">
  <h2 id="profile-heading">Profile photo</h2>
  <img src="/avatar.png" alt="Your current profile photo" width="80" height="80">
  <button type="button" onclick="window.print()">Print profile</button>
</section>
```

Explicit image dimensions reduce layout shifts; decorative images should have empty alternative text.

<a id="attributes"></a>
### Attributes

**Simplest Definition:** Attributes configure elements or provide additional information about them.

**How to Explain in an Interview:** Attributes add information such as an input's type, a link's destination, or an element's accessible name. Global attributes work across many elements, while others belong to specific elements. Boolean HTML attributes depend on presence, so disabled set to the text false still disables a control. DOM properties represent live object state and do not always match the original attributes. In React I use JSX conventions, including htmlFor, and pass actual booleans to boolean props.

**Real-World Analogy or Example:** An element is a delivery parcel; attributes are its address, handling instructions, and identifying label.

**Implementation Details:** Accessible field configuration:

```html
<label for="work-email">Work email</label>
<input id="work-email" name="email" type="email"
       autocomplete="email" required aria-describedby="email-help">
<p id="email-help">Use the address associated with your account.</p>
```

Keep IDs unique. `data-*` stores custom metadata; it is not private storage.

<a id="forms-inputs"></a>
### Forms and Inputs

**Simplest Definition:** Forms collect named user values and submit them for processing.

**How to Explain in an Interview:** A form groups related controls and provides a standard submission mechanism, including keyboard submission. Inputs need names for form data and labels for understandable interaction. I select suitable input types and use built-in validation to improve feedback, but the server must validate everything again. In React I choose controlled inputs when state drives behavior and uncontrolled inputs when native form data is sufficient. Passwords and other sensitive values must not be sent in URL query strings.

**Real-World Analogy or Example:** A form is an application sheet: labels explain each box and the submit action delivers the completed sheet.

**Implementation Details:** Native form example; `/profile` must implement validation and CSRF protection as appropriate:

```html
<form action="/profile" method="post">
  <label for="display-name">Display name</label>
  <input id="display-name" name="displayName" required maxlength="60"
         autocomplete="nickname">
  <button type="submit">Save profile</button>
</form>
```

Disabled fields are excluded from submission. A placeholder is not a label.

<a id="tables-lists"></a>
### Tables and Lists

**Simplest Definition:** Tables represent related data in rows and columns; lists represent grouped items.

**How to Explain in an Interview:** I use tables when relationships depend on both row and column headings, not to position a page. A caption identifies the dataset and header cells make the relationships understandable to screen readers. Lists communicate collections: ordered lists imply sequence, unordered lists do not, and description lists pair terms with details. In React, generated items additionally need stable keys for identity. Semantics remain important even when CSS changes how a table or list looks.

**Real-World Analogy or Example:** A price comparison belongs in a table; the steps for placing an order belong in an ordered list.

**Implementation Details:** Small comparison table and instruction list:

```html
<table>
  <caption>Delivery options</caption>
  <thead><tr><th scope="col">Service</th><th scope="col">Days</th></tr></thead>
  <tbody><tr><th scope="row">Standard</th><td>3</td></tr></tbody>
</table>
<ol><li>Confirm your address.</li><li>Select a delivery option.</li></ol>
```

Large tables may need a labeled horizontal scrolling container on small screens.

<a id="semantic-html"></a>
### Semantic HTML

**Simplest Definition:** Semantic HTML uses elements whose names explain the role of their content.

**How to Explain in an Interview:** Semantic HTML makes the page's organization explicit to browsers, developers, and assistive technologies. I use landmarks such as main and nav, arrange headings logically, and choose native interactive controls. This improves navigation and reduces the need for ARIA and custom event handling. Semantics are not determined by visual size, so a bold paragraph is not a substitute for a heading. ARIA can supplement missing meaning, but it does not automatically implement keyboard behavior.

**Real-World Analogy or Example:** Landmarks are a building's signs: visitors can find the entrance and information desk without inspecting every room.

**Implementation Details:** Landmark navigation with a skip link:

```html
<a href="#content">Skip to content</a>
<header><p>Learning portal</p></header>
<nav aria-label="Primary"><a href="/courses">Courses</a></nav>
<main id="content">
  <h1>Your courses</h1>
  <section aria-labelledby="current"><h2 id="current">In progress</h2></section>
</main>
<footer><p>Support: help@example.test</p></footer>
```

Use one main landmark for the currently visible primary content.

<a id="html5"></a>
### HTML5 Features

**Simplest Definition:** HTML5 introduced richer semantic elements, media, and form capabilities; HTML now evolves as a living standard.

**How to Explain in an Interview:** HTML5 is commonly used as shorthand for modern browser markup capabilities, including semantic sections, native audio and video, and richer input types. I distinguish HTML features from related web APIs such as geolocation or local storage, which have their own permissions and behavior. Native features can reduce dependencies, but browser support and accessibility still need checking. For media I provide controls and captions, and I avoid assuming that autoplay will be allowed.

**Real-World Analogy or Example:** A video element is a built-in classroom projector; captions supply the spoken material in readable form.

**Implementation Details:** Captioned video; provide the referenced media and WebVTT caption file:

```html
<video controls preload="metadata" width="640">
  <source src="/orientation.mp4" type="video/mp4">
  <track kind="captions" src="/orientation.en.vtt"
         srclang="en" label="English" default>
  <p><a href="/orientation.mp4">Download the orientation video</a></p>
</video>
```

Native support does not remove the need for transcripts and keyboard testing.

---

<a id="css"></a>
## 1.2 CSS

**Simplest Definition:** CSS describes how HTML content is presented and laid out.

**How to Explain in an Interview:** CSS applies declarations through selectors and resolves competing rules using the cascade. Specificity matters, but origin, importance, cascade layers, and source order also participate. I build predictable styles using modest specificity, reusable tokens, and layout systems such as Flexbox and Grid. Browser rendering includes style calculation, layout, and paint, so changing certain properties can be more expensive than others. Good CSS supports zoom, responsive content, visible focus, and user preferences rather than only matching one screenshot.

**Real-World Analogy or Example:** CSS is a store's presentation guide: common colors and spacing apply consistently while individual departments can specialize.

**Implementation Details:** Reusable readable panel:

```css
:root { --surface: #f1f5f9; --ink: #172033; }
.panel {
  color: var(--ink);
  background: var(--surface);
  padding: clamp(1rem, 3vw, 2rem);
  max-inline-size: 65ch;
}
.panel a:focus-visible { outline: 3px solid #185abc; outline-offset: 3px; }
```

Apply `.panel` to a semantic container; check actual color contrast.

<a id="selectors"></a>
### Selectors

**Simplest Definition:** Selectors identify the elements to which CSS declarations apply.

**How to Explain in an Interview:** Selectors can target element names, classes, attributes, relationships, and states. I usually prefer classes because they express styling intent without tightly coupling rules to a document's nesting. Pseudo-classes such as focus-visible target interaction states, while pseudo-elements style generated portions of an element. When rules compete, I investigate the cascade rather than adding important everywhere. Excessively specific selectors make overrides difficult, and a selector that matches visually similar elements may still express the wrong semantic relationship.

**Real-World Analogy or Example:** A selector is a mailing filter: it chooses which recipients receive a particular set of instructions.

**Implementation Details:** State and direct-child selection:

```css
.settings > label { display: block; margin-block-start: 1rem; }
.settings input[aria-invalid="true"] { border: 2px solid #a00000; }
.settings button:hover { background: #dce8ff; }
.settings :focus-visible { outline: 3px solid #164ca0; }
```

The invalid style requires code to set `aria-invalid` and display a textual error; color alone is insufficient.

<a id="box-model"></a>
### Box Model

**Simplest Definition:** Every CSS box consists of content, padding, a border, and surrounding margin.

**How to Explain in an Interview:** The box model explains how an element occupies layout space. With content-box, declared width excludes padding and borders; with border-box, those are included. Margins remain outside either sizing model, and vertical margins can collapse in normal block layout. I commonly use border-box globally to make sizing more predictable. When debugging overflow, I inspect intrinsic content sizes and minimum sizes as well as declared widths, because long text or flex items can still exceed their containers.

**Real-World Analogy or Example:** A framed photograph has an image, a surrounding mat, a frame, and space between neighboring frames.

**Implementation Details:** Predictable card sizing:

```css
*, *::before, *::after { box-sizing: border-box; }
.card {
  inline-size: min(100%, 24rem);
  padding: 1rem;
  border: 2px solid #64748b;
  margin-block: 1rem;
  overflow-wrap: anywhere;
}
```

The card's declared inline size includes its padding and border, not its margin.

<a id="display-position"></a>
### Display and Position

**Simplest Definition:** Display controls layout participation; position controls how an element is placed relative to a reference.

**How to Explain in an Interview:** Display determines whether an element behaves as a block, inline box, flex container, grid container, or something else. Position changes its placement rules. Relative positioning preserves the original flow space, absolute positioning removes the box from normal flow, and sticky positioning depends on scrolling and an inset. I use normal layout first because absolute positioning is fragile for unknown content. Stacking contexts also matter: a large z-index cannot escape an ancestor's stacking context.

**Real-World Analogy or Example:** Normal flow is a queue; an absolutely positioned badge is a sign attached to one person rather than another person in line.

**Implementation Details:** Badge anchored to a card:

```html
<article class="product"><h2>Notebook</h2><span class="badge">New</span></article>
<style>
  .product { position: relative; padding: 3rem 1rem 1rem; }
  .badge { position: absolute; inset-block-start: .5rem; inset-inline-end: .5rem; }
</style>
```

The positioned parent establishes the badge's containing block. Reserve space so content does not overlap.

<a id="flexbox"></a>
### Flexbox

**Simplest Definition:** Flexbox lays out items along one primary axis and distributes available space.

**How to Explain in an Interview:** Flexbox is useful for one-dimensional relationships such as toolbars, navigation, and aligned form controls. The main axis follows flex-direction, while the cross axis is perpendicular. Grow, shrink, and basis control how items share space, and alignment properties position them. I pay attention to intrinsic minimum sizes because text can prevent shrinking unless min-width is adjusted. Wrapping can form multiple lines, but each line distributes space independently, so Grid is often better for aligned rows and columns.

**Real-World Analogy or Example:** A toolbar resembles books on a shelf: they share one row, with selected items allowed to expand.

**Implementation Details:** Wrapping search toolbar:

```html
<form class="toolbar" role="search">
  <label for="query">Search courses</label>
  <input id="query" name="q" type="search">
  <button>Search</button>
</form>
<style>
  .toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; }
  .toolbar input { flex: 1 1 12rem; min-inline-size: 0; }
</style>
```

Do not visually reorder controls in a way that contradicts keyboard focus order.

<a id="grid"></a>
### CSS Grid

**Simplest Definition:** CSS Grid arranges content using coordinated rows and columns.

**How to Explain in an Interview:** Grid is a two-dimensional layout system for relationships across both rows and columns. I define tracks on a container and let items occupy cells or explicit areas. Fractional units share available space, while minmax and auto-fit can create responsive layouts without many breakpoints. Grid does not replace semantic document order, and visual placement should not make keyboard navigation confusing. I also handle minimum content sizing explicitly when long text would otherwise force a track wider than its container.

**Real-World Analogy or Example:** Grid is a city block plan: streets establish rows and columns, and buildings occupy one or more plots.

**Implementation Details:** Responsive card tracks:

```css
.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
}
.course-grid > article {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
```

Use this class on a container of labeled articles. The nested minimum avoids overflowing viewports narrower than 16rem.

<a id="responsive"></a>
### Responsive Design

**Simplest Definition:** Responsive design adapts a page to different viewport sizes, content, and user needs.

**How to Explain in an Interview:** Responsive design is more than adding a mobile breakpoint. I combine flexible layouts, fluid media, readable typography, and content-driven breakpoints so the interface works across widths and zoom levels. Starting with a narrow layout often exposes essential content and avoids desktop assumptions. I test long labels, keyboard navigation, and enlarged text rather than only device presets. Images also need suitable sizing so a small screen does not download unnecessarily large files or suffer layout shifts.

**Real-World Analogy or Example:** A responsive menu is like a folding table: the arrangement changes while every place setting remains usable.

**Implementation Details:** Fluid content and image:

```html
<main class="reading">
  <h1>Mountain walks</h1>
  <img src="/mountain-800.jpg" srcset="/mountain-400.jpg 400w, /mountain-800.jpg 800w"
       sizes="(max-width: 50rem) 100vw, 50rem"
       width="800" height="450" alt="A marked trail beside a mountain lake">
</main>
<style>
  .reading { max-inline-size: 50rem; margin-inline: auto; padding: 1rem; }
  .reading img { max-inline-size: 100%; block-size: auto; }
</style>
```

Provide the referenced assets; test actual layouts at 200% zoom.

<a id="media-queries"></a>
### Media Queries

**Simplest Definition:** Media queries apply CSS only when environmental conditions match.

**How to Explain in an Interview:** Media queries let styles respond to conditions such as viewport width, print output, or reduced-motion preferences. I choose breakpoints when content stops working rather than targeting particular phone models. A mobile-first stylesheet places the simplest layout outside queries and progressively enhances it with minimum-width conditions. Queries describe the environment, not the identity of the user or device. For reusable components whose available width differs from the viewport, container queries may be a more appropriate tool.

**Real-World Analogy or Example:** A media query is a venue rule: use the wide seating arrangement only when the room has enough space.

**Implementation Details:** Content-driven layout and print adjustment:

```css
.dashboard { display: grid; gap: 1rem; }
@media (min-width: 48rem) {
  .dashboard { grid-template-columns: minmax(12rem, 1fr) minmax(0, 3fr); }
}
@media print {
  nav, .print-action { display: none; }
  a { color: black; }
}
```

Hidden print controls must not contain essential content needed on the printed page.

<a id="css-variables"></a>
### CSS Variables

**Simplest Definition:** CSS custom properties are reusable values that participate in the cascade.

**How to Explain in an Interview:** CSS custom properties let me define design tokens and override them through normal inheritance and the cascade. Unlike many preprocessor variables, they remain available at runtime, so themes and component-level variations can change without rebuilding CSS. I reference them with var and usually provide fallbacks where a value may be absent. Custom properties do not automatically validate every possible value at declaration time, so an incompatible substitution can invalidate the consuming declaration.

**Real-World Analogy or Example:** A color token is a shared paint specification: changing the specification updates every wall that refers to it.

**Implementation Details:** Scoped theme tokens:

```css
:root { --surface: #ffffff; --text: #152034; --space: 1rem; }
[data-theme="dark"] { --surface: #152034; --text: #ffffff; }
.theme-panel {
  background: var(--surface, white);
  color: var(--text, black);
  padding: var(--space, 1rem);
}
```

Apply `data-theme="dark"` to an ancestor to change descendants. Theme choices still need contrast verification.

<a id="animations"></a>
### Animations and Transitions

**Simplest Definition:** Transitions interpolate property changes; animations define timed sequences with keyframes.

**How to Explain in an Interview:** I use transitions for changes between states, such as a button's background, and keyframe animations for sequences that need explicit stages or repetition. Motion should clarify feedback rather than delay access to content. Transform and opacity often avoid layout work, but compositor behavior is not guaranteed and excessive layers consume memory. I respect reduced-motion preferences, avoid flashing effects, and never rely on animation alone to communicate an important status or required action.

**Real-World Analogy or Example:** A gently appearing confirmation is like a clerk acknowledging a request, not a performance that blocks the queue.

**Implementation Details:** Optional entrance animation:

```css
.notice { animation: arrive 180ms ease-out; }
@keyframes arrive {
  from { opacity: 0; transform: translateY(.25rem); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .notice { animation: none; }
}
```

Use the class on ordinary visible content; animation must not be required for visibility.

---

<a id="javascript"></a>
## 1.3 JavaScript

**Simplest Definition:** JavaScript is the programming language used for browser behavior and many server-side applications.

**How to Explain in an Interview:** JavaScript provides values, functions, objects, and asynchronous coordination that React applications depend on. It is dynamically typed, uses lexical scope, and executes ordinary code on a call stack while the host schedules callbacks. I separate language features from browser APIs because Node and browsers expose different environments. In UI work I favor clear transformations, explicit error handling, and immutable updates where identity matters. Understanding JavaScript directly makes React behavior easier to explain than memorizing framework patterns alone.

**Real-World Analogy or Example:** JavaScript is the set of procedures that turns a static booking form into a responsive booking experience.

**Implementation Details:** Pure cart calculation:

```javascript
function totalCents(lines) {
  return lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
}
const lines = [{ priceCents: 1250, quantity: 2 }];
const formatted = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD"
}).format(totalCents(lines) / 100);
console.log(formatted);
```

Integer cents avoid common binary decimal rounding surprises for this bounded example.

<a id="variables"></a>
### Variables (var, let, const)

**Simplest Definition:** Variables bind names to values; var is function-scoped, while let and const are block-scoped.

**How to Explain in an Interview:** I default to const when a binding should not be reassigned and use let when reassignment is part of the algorithm. Const does not make an object immutable; its properties can still change. Var has function scope and permits patterns that are easier to misunderstand, so I avoid it in new code. Let and const have a temporal dead zone before initialization. Block-scoped loop bindings also prevent the classic closure problem where callbacks all observe the same final counter.

**Real-World Analogy or Example:** Const fixes the label on a storage box, not the contents inside that box.

**Implementation Details:** Binding versus object mutation:

```javascript
const account = { points: 10 };
account.points += 5; // Allowed: the binding still refers to the same object.
let remaining = 3;
while (remaining > 0) {
  remaining -= 1;
}
console.log(account.points, remaining);
```

Avoid mutating React state objects even when JavaScript permits the mutation.

<a id="data-types"></a>
### Data Types

**Simplest Definition:** JavaScript values are primitives or objects, with their types determined at runtime.

**How to Explain in an Interview:** JavaScript has primitive values such as strings, numbers, booleans, undefined, null, bigint, and symbols, plus objects including arrays and functions. Primitives behave as values, while object equality compares references. Type coercion can be useful but also surprising, so I make conversions explicit at input boundaries. Typeof has historical quirks, including reporting null as object. I use Array.isArray for arrays and validate parsed external data rather than assuming that a successful JSON parse proves its shape.

**Real-World Analogy or Example:** Two identical printed addresses compare like values; two houses with identical paint are still different physical objects.

**Implementation Details:** Explicit numeric input conversion:

```javascript
function parseQuantity(text) {
  if (text.trim() === "") throw new Error("Quantity is required");
  const quantity = Number(text);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new Error("Quantity must be an integer from 1 to 99");
  }
  return quantity;
}
console.log(parseQuantity("3"));
```

Number's type includes NaN and infinities; a typeof check alone does not reject them.

<a id="operators"></a>
### Operators

**Simplest Definition:** Operators combine, compare, assign, or select values.

**How to Explain in an Interview:** Operators express calculations and decisions, but their conversion and precedence rules matter. I normally use strict equality to avoid implicit conversion during comparisons. Logical operators return operand values rather than guaranteed booleans, which explains many conditional rendering mistakes. Nullish coalescing supplies a fallback only for null or undefined, preserving meaningful values such as zero or an empty string. Optional chaining handles a missing intermediate value, but it should not hide a genuinely invalid application state.

**Real-World Analogy or Example:** Nullish coalescing is a receptionist using a default only when no answer was supplied, not when the answer was zero.

**Implementation Details:** Preserve an intentionally configured zero:

```javascript
const settings = { retryLimit: 0, contact: null };
const retryLimit = settings.retryLimit ?? 3;
const contactName = settings.contact?.name ?? "Not provided";
console.log(retryLimit === 0, contactName);
```

`settings.retryLimit || 3` would incorrectly replace zero. Parenthesize mixed expressions for readability.

<a id="conditions"></a>
### Conditional Statements

**Simplest Definition:** Conditional statements choose which code executes based on a condition.

**How to Explain in an Interview:** I use if statements for branching logic, switch for several discrete cases, and ternaries for short expressions that produce a value. Conditions use truthiness, so empty arrays and objects are truthy while zero and empty strings are falsy. Explicit comparisons make business rules clearer when those distinctions matter. Guard clauses can handle invalid or exceptional cases early and keep the main path readable. Deeply nested ternaries usually reduce clarity, especially inside JSX where markup already adds structure.

**Real-World Analogy or Example:** A shipping desk chooses a service based on package weight and destination rather than applying every shipping rule.

**Implementation Details:** Ordered business conditions:

```javascript
function shippingCents(subtotalCents, pickup) {
  if (pickup) return 0;
  if (subtotalCents >= 5000) return 0;
  return 499;
}
console.log(shippingCents(2500, false));
```

Validate monetary inputs at the application boundary; branch order should reflect intended precedence.

<a id="loops"></a>
### Loops

**Simplest Definition:** Loops repeat work over a collection or while a condition remains true.

**How to Explain in an Interview:** I choose loops according to the work: for-of reads iterable values, a counted for loop exposes indexes, and while repeats until a condition changes. For-in enumerates property keys and is generally not my choice for arrays. Loops are useful when I need early exit or sequential asynchronous operations. Every loop needs a termination argument, and large synchronous loops can block the browser's main thread. Array transformations are often clearer when the goal is producing a new collection.

**Real-World Analogy or Example:** A stock clerk checks boxes one at a time and stops when the requested item is found.

**Implementation Details:** Early exit without scanning the remaining entries:

```javascript
const stock = [{ sku: "A1", available: false }, { sku: "B2", available: true }];
let firstAvailable = null;
for (const item of stock) {
  if (item.available) {
    firstAvailable = item;
    break;
  }
}
console.log(firstAvailable?.sku ?? "Out of stock");
```

This scan is O(n) worst case and uses O(1) additional space.

<a id="functions"></a>
### Functions

**Simplest Definition:** A function is a callable unit of behavior with inputs and an optional result.

**How to Explain in an Interview:** Functions let me name behavior, isolate decisions, and reuse logic. They are first-class values, so I can pass them as callbacks or return them from other functions. I prefer small functions with explicit inputs and outputs because they are easier to test than code depending on hidden mutable state. A pure function does not change external state, which is especially useful during React rendering. Side effects are sometimes necessary, but keeping their boundaries visible improves predictability.

**Real-World Analogy or Example:** A function is a recipe: ingredients enter, a result comes out, and hidden changes to another kitchen would be surprising.

**Implementation Details:** Pure formatting function:

```javascript
function formatPerson({ firstName, lastName }) {
  return [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
}
const person = { firstName: "  Mira", lastName: "Shah " };
console.log(formatPerson(person)); // Mira Shah
```

The input is not modified. Return values explicitly when callers need a result.

<a id="arrows"></a>
### Arrow Functions

**Simplest Definition:** Arrow functions are concise function expressions with lexical this binding.

**How to Explain in an Interview:** Arrow functions are useful for short callbacks and for preserving the surrounding this value. Unlike ordinary functions, they do not have their own this or arguments and cannot be called as constructors. Expression bodies return implicitly, while block bodies need an explicit return. I do not choose arrows just because they are shorter: an object method that needs a dynamic receiver should use method syntax. In React, inline arrows are normal; memoization is a measured optimization, not a universal requirement.

**Real-World Analogy or Example:** An arrow callback keeps its team's existing context rather than receiving a new identity for every assignment.

**Implementation Details:** Transform values and return object literals correctly:

```javascript
const pricesCents = [1000, 2500];
const discounted = pricesCents.map(price => Math.round(price * 0.9));
const rows = discounted.map((priceCents, index) => ({
  id: `price-${index}`,
  priceCents
}));
console.log(rows);
```

Parentheses distinguish an object expression from a block. Index IDs here are generated records, not advice for dynamic React keys.

<a id="arrays-objects"></a>
### Arrays and Objects

**Simplest Definition:** Arrays hold ordered collections; objects group values under property names.

**How to Explain in an Interview:** I use arrays for ordered collections and objects for records with named fields. Both are reference values, so assigning one variable to another does not clone their contents. This matters in React because mutating an existing state object may preserve the reference that update logic compares. I create new containers for changed data and copy every modified nesting level. Shallow copies intentionally share unchanged descendants; deeply cloning everything is usually unnecessary and can be costly or semantically incorrect.

**Real-World Analogy or Example:** An array is an ordered queue of customer records; each customer object is a labeled information card.

**Implementation Details:** Immutable nested update:

```javascript
const orders = [{ id: "o1", delivery: { city: "Pune" } }];
const updated = orders.map(order =>
  order.id === "o1"
    ? { ...order, delivery: { ...order.delivery, city: "Mumbai" } }
    : order
);
console.log(orders[0].delivery.city, updated[0].delivery.city);
```

The new array and changed record are new references; unchanged records can retain identity.

<a id="array-methods"></a>
### Array Methods

**Simplest Definition:** Array methods provide common collection operations such as transforming, selecting, and aggregating.

**How to Explain in an Interview:** I choose an array method by its intended result rather than treating every operation as a loop with a different spelling. Map transforms, filter selects, find searches, reduce accumulates, and forEach performs side effects. These methods do not automatically make callbacks pure; a callback can still mutate shared objects. Chaining can improve readability but creates intermediate arrays, so I consider workload size before combining many passes. Early-exit searches should use methods designed to stop once their result is known.

**Real-World Analogy or Example:** A warehouse pipeline selects available goods, transforms them into labels, and totals their quantities using different stations.

**Implementation Details:** Deliberate collection pipeline:

```javascript
const courses = [
  { title: "React", active: true, minutes: 45 },
  { title: "Legacy setup", active: false, minutes: 20 }
];
const activeTitles = courses.filter(course => course.active).map(course => course.title);
const totalMinutes = courses.reduce((sum, course) => sum + course.minutes, 0);
console.log(activeTitles, totalMinutes);
```

Each pass is O(n); intermediate result arrays also consume memory.

<a id="map"></a>
#### map()

**Simplest Definition:** map returns a new array containing the callback's result for each visited element.

**How to Explain in an Interview:** I use map when each input item should produce one output item, such as converting records into display models or React elements. It returns a new array rather than changing the original container, although mutating objects inside the callback would still affect shared data. A common mistake is using a block callback without returning anything. In React lists I also assign stable data keys, because mapping alone does not establish component identity across insertions or reordering.

**Real-World Analogy or Example:** A printing station turns each order into one shipping label without removing orders from the input tray.

**Implementation Details:** Derive display rows without mutating records:

```javascript
const products = [{ id: "p1", name: "Pen", priceCents: 250 }];
const rows = products.map(product => ({
  id: product.id,
  label: `${product.name}: $${(product.priceCents / 100).toFixed(2)}`
}));
console.log(rows);
```

Map is O(n) with O(n) result storage; sparse array holes remain holes.

<a id="filter"></a>
#### filter()

**Simplest Definition:** filter returns a new array containing elements that satisfy a predicate.

**How to Explain in an Interview:** Filter is appropriate when the output should contain a subset of the input records. The callback decides inclusion through truthiness, and the retained elements preserve their original order. The new array is a shallow container, so its objects are still shared with the source. I keep predicates explicit and avoid side effects, especially when filtering data used by React. If I only need to know whether any item matches, some avoids creating an unnecessary result array.

**Real-World Analogy or Example:** A security checkpoint admits qualifying tickets while preserving the order of the admitted visitors.

**Implementation Details:** Case-insensitive text search:

```javascript
const courses = [{ id: "r", title: "React Basics" }, { id: "s", title: "SQL" }];
const query = "react".trim().toLocaleLowerCase("en");
const visible = courses.filter(course =>
  course.title.toLocaleLowerCase("en").includes(query)
);
console.log(visible);
```

Filtering scans O(n) records; normalization and substring search also depend on text length.

<a id="reduce"></a>
#### reduce()

**Simplest Definition:** reduce combines array elements into one accumulated result.

**How to Explain in an Interview:** Reduce carries an accumulator through the collection and returns its final value. It is useful for totals, grouping, or building a lookup when that accumulator makes the intent clear. I provide an initial value so empty arrays behave predictably and the accumulator's type is explicit. Without one, reducing an empty array throws. I avoid clever nested reducers when a loop is easier to read, and I watch for repeated copying that turns a linear operation into quadratic work.

**Real-World Analogy or Example:** A cashier adds each line to a running receipt total, starting from zero even when the basket is empty.

**Implementation Details:** Total quantities by product:

```javascript
const lines = [{ sku: "A", quantity: 2 }, { sku: "B", quantity: 1 }];
const totalQuantity = lines.reduce(
  (total, line) => total + line.quantity,
  0
);
console.log(totalQuantity);
```

This numeric reduction is O(n) time and O(1) additional space.

<a id="find"></a>
#### find()

**Simplest Definition:** find returns the first matching element, or undefined if none matches.

**How to Explain in an Interview:** I use find when I need one matching record rather than a collection of matches. It stops after the first successful predicate, which avoids unnecessary work compared with filtering the whole array and taking its first element. The result is the original element, not a clone, so mutating it can still mutate shared state. I handle the undefined result explicitly. For repeated lookups over large datasets, a Map indexed by ID may be more appropriate than repeated linear scans.

**Real-World Analogy or Example:** Looking for one named guest stops once their registration card is found.

**Implementation Details:** Handle a missing record:

```javascript
const products = [{ id: "pen", stock: 5 }, { id: "book", stock: 0 }];
function stockMessage(id) {
  const product = products.find(item => item.id === id);
  return product === undefined ? "Unknown product" : `${product.stock} remaining`;
}
console.log(stockMessage("pencil"));
```

Worst-case lookup is O(n); do not assume the search succeeds.

<a id="foreach"></a>
#### forEach()

**Simplest Definition:** forEach runs a callback for each visited element and returns undefined.

**How to Explain in an Interview:** ForEach expresses synchronous side effects, such as recording a metric for each item. It does not create a transformed array, and returning from its callback does not break the iteration or return from the enclosing function. A particularly important limitation is that it does not await asynchronous callbacks. I use for-of for sequential awaits and Promise.all with map for deliberately concurrent operations. When early termination matters, I choose a loop or a short-circuiting array method instead.

**Real-World Analogy or Example:** An announcer reads every name on a list but does not produce a new list or stop when one callback returns.

**Implementation Details:** Synchronous per-item logging:

```javascript
const validationErrors = [
  { field: "email", message: "Email is required" },
  { field: "name", message: "Name is required" }
];
validationErrors.forEach(error => {
  console.warn(`${error.field}: ${error.message}`);
});
```

Avoid logging sensitive field values. Use map, not forEach, when producing JSX.

<a id="destructuring"></a>
### Destructuring

**Simplest Definition:** Destructuring extracts object properties or iterable positions into bindings.

**How to Explain in an Interview:** Destructuring gives concise names to the parts of an object or array that a function needs. Object patterns select by property name, while array patterns select by position. I can rename bindings and supply defaults, which is common for React props and hook results. Defaults apply to undefined, not null, and destructuring a missing object can still throw. Destructuring is not cloning or validation; extracted nested objects continue to refer to the same underlying values.

**Real-World Analogy or Example:** Opening a toolkit and placing only the needed tools on a workbench is destructuring, not manufacturing new tools.

**Implementation Details:** Rename and default optional options:

```javascript
function describePage({ title: heading, pageSize = 20 } = {}) {
  return `${heading ?? "Untitled"} (${pageSize} items per page)`;
}
console.log(describePage({ title: "Orders", pageSize: 0 }));
console.log(describePage());
```

The parameter default handles undefined, not an explicit null argument.

<a id="spread-rest"></a>
### Spread and Rest Operators

**Simplest Definition:** Spread expands values into a container or call; rest collects remaining values into a binding.

**How to Explain in an Interview:** Spread and rest share three-dot syntax but serve opposite roles. Spread copies iterable elements into an array or arguments into a call, and object spread copies own enumerable properties into a new object. Rest collects remaining arguments or properties. These copies are shallow, so nested objects remain shared unless I copy the changed path. In React I use spread for immutable updates, but I avoid forwarding unknown props blindly to DOM elements or letting later spreads override protected values.

**Real-World Analogy or Example:** Spread unpacks items onto a table; rest gathers the items not already assigned into another basket.

**Implementation Details:** Separate private data and update a record:

```javascript
const user = { id: "u1", name: "Mira", internalNote: "review", city: "Pune" };
const { internalNote, ...publicProfile } = user;
const movedProfile = { ...publicProfile, city: "Mumbai" };
function sum(...values) {
  return values.reduce((total, value) => total + value, 0);
}
console.log(movedProfile, sum(2, 3));
```

Client-side omission is not authorization; never send secret fields to the browser in the first place.

<a id="templates"></a>
### Template Literals

**Simplest Definition:** Template literals create strings with interpolation and optional multiline content.

**How to Explain in an Interview:** Template literals use backticks and interpolate expressions with dollar-brace syntax. They make readable messages and multiline text easier than repeated string concatenation. The result is still an ordinary string, not automatically escaped HTML, SQL, or a safe URL. I use context-appropriate APIs such as URLSearchParams for query strings and React text interpolation for displayed content. Tagged templates can implement specialized behavior, but the tag determines safety; the template syntax itself provides no security boundary.

**Real-World Analogy or Example:** A template literal fills blanks in a letter; it does not check whether the filled text is safe for every destination.

**Implementation Details:** Readable message and correctly encoded query:

```javascript
const customer = "Asha & Co";
const count = 3;
const message = `${customer} has ${count} pending orders.`;
const query = new URLSearchParams({ customer });
const path = `/orders?${query.toString()}`;
console.log(message, path);
```

Do not insert interpolated untrusted strings with innerHTML.

<a id="promises"></a>
### Promises

**Simplest Definition:** A Promise represents the eventual fulfillment or rejection of an asynchronous operation.

**How to Explain in an Interview:** A Promise starts pending and settles once with a fulfillment value or rejection reason. Then creates another Promise, so returning values or Promises from callbacks forms a chain. Errors propagate as rejections until handled. I distinguish starting work from waiting for it: Promise.all coordinates operations already started and rejects if one rejects, but it does not cancel the others. Promises also do not make CPU-heavy JavaScript run on another thread; the host operation determines where the work happens.

**Real-World Analogy or Example:** A restaurant order ticket represents a future meal; receiving the ticket is not the same as receiving the food.

**Implementation Details:** Promise coordination with visible failure reporting; browser console example:

```javascript
const wait = milliseconds =>
  new Promise(resolve => setTimeout(resolve, milliseconds));
const first = wait(20).then(() => "Catalog ready");
const second = wait(10).then(() => "Prices ready");
Promise.all([first, second])
  .then(messages => console.log(messages))
  .catch(error => console.error("Preparation failed", error));
```

Production cancellation and timeout policies belong to the underlying operation, not Promise.all alone.

<a id="async-await"></a>
### async / await

**Simplest Definition:** async functions return Promises; await pauses that function until a value settles.

**How to Explain in an Interview:** Async and await make Promise-based control flow look sequential without blocking the main JavaScript thread while waiting. An async function always returns a Promise, and a rejected awaited Promise behaves like a thrown error at that point. I use try-finally for cleanup and handle failures at a boundary that can report or recover from them. Independent operations can run together instead of being accidentally serialized. Await does not make expensive synchronous calculations nonblocking or automatically cancel abandoned work.

**Real-World Analogy or Example:** A waiter can attend other tables while the kitchen prepares one order; that customer's workflow pauses, not the whole restaurant.

**Implementation Details:** Concurrent independent Web Crypto digests in a secure browser context:

```javascript
async function digestBoth(left, right) {
  const encoder = new TextEncoder();
  return Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(left)),
    crypto.subtle.digest("SHA-256", encoder.encode(right))
  ]);
}
digestBoth("first", "second")
  .then(([a, b]) => console.log(a.byteLength, b.byteLength))
  .catch(error => console.error("Digest failed", error));
```

This illustrates coordination, not password storage; passwords need a suitable server-side password hashing scheme.

<a id="fetch"></a>
### Fetch API

**Simplest Definition:** Fetch is a web API for making HTTP requests and reading response bodies.

**How to Explain in an Interview:** Fetch returns a Promise for a Response, but HTTP errors such as 404 do not automatically reject it. I check the status before consuming the body and validate external data after parsing. Network errors, cancellation, and body parsing can fail separately. AbortController helps stop obsolete requests and enforce a bounded wait, though cancellation does not guarantee the server stopped processing. In React I also guard against stale results and prefer framework or query-library data facilities when caching and coordination become substantial.

**Real-World Analogy or Example:** Fetch is a courier: a delivered envelope may still contain an error notice, so delivery alone is not success.

**Implementation Details:** Same-origin GET with timeout and basic shape validation:

```javascript
async function loadTitle() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch("/api/course", { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (typeof data?.title !== "string") throw new Error("Invalid course response");
    return data.title;
  } finally {
    clearTimeout(timer);
  }
}
```

The caller must display or handle rejection. The endpoint must exist; CORS and authentication are separate concerns.

<a id="modules"></a>
### ES Modules

**Simplest Definition:** ES modules divide JavaScript into files with explicit imports and exports.

**How to Explain in an Interview:** ES modules give each file its own scope and declare dependencies statically through imports and exports. Named exports communicate specific bindings, while a default export supplies one main value. Imports are live read-only bindings, not copied snapshots. Bundlers can analyze static dependencies for optimizations such as tree shaking, but side effects and package structure affect what can be removed. I avoid circular dependencies when they obscure initialization order, and I use dynamic imports when a feature should load on demand.

**Real-World Analogy or Example:** Modules are departments publishing named services instead of leaving every tool in a shared hallway.

**Implementation Details:** Two browser module files:

```javascript
// money.js
export function dollars(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD"
  }).format(cents / 100);
}
// receipt.js (separate file, loaded with <script type="module">)
import { dollars } from "./money.js";
console.log(dollars(1250));
```

Serve files over HTTP for browser module loading; Node module configuration differs.

<a id="closures"></a>
### Closures

**Simplest Definition:** A closure lets a function access bindings from the lexical scope where it was created.

**How to Explain in an Interview:** A closure combines a function with access to its surrounding lexical environment. The environment can remain reachable after the outer function returns, which enables private state and configured callbacks. Closures capture bindings, not frozen copies of every value. In React, however, each render creates a new set of bindings, so an old callback can observe an earlier render's state. I manage dependencies and cleanup deliberately, and remember that retained closures can keep large objects or subscriptions alive.

**Real-World Analogy or Example:** A configured ticket dispenser remembers its own counter even after the setup technician has left.

**Implementation Details:** Independent private counters:

```javascript
function createTicketIssuer(prefix) {
  let next = 1;
  return () => `${prefix}-${next++}`;
}
const supportTicket = createTicketIssuer("SUP");
const billingTicket = createTicketIssuer("BILL");
console.log(supportTicket(), supportTicket(), billingTicket());
```

Each call to the factory creates a separate lexical environment.

<a id="event-loop"></a>
### Event Loop

**Simplest Definition:** The event loop coordinates queued work around JavaScript execution and browser rendering opportunities.

**How to Explain in an Interview:** Synchronous JavaScript runs until the current stack finishes. The host queues later work, and Promise reactions use the microtask queue, which is drained at checkpoints before the next task. A timer callback becomes eligible after its delay, not at an exact guaranteed time. Long tasks and endlessly queued microtasks can both delay user interaction and painting. I split substantial work or move suitable computations to workers rather than assuming that adding async or a zero-delay timer solves responsiveness.

**Real-World Analogy or Example:** A clerk finishes the current customer, handles urgent follow-ups, then calls the next ticket; a long customer interaction delays everyone.

**Implementation Details:** Observe task ordering in a browser console:

```javascript
console.log("1: synchronous start");
setTimeout(() => console.log("4: timer task"), 0);
Promise.resolve().then(() => console.log("3: microtask"));
console.log("2: synchronous end");
```

The visible order is 1, 2, 3, 4. A rendering opportunity is not guaranteed after every individual callback.

<a id="dom"></a>
### DOM Manipulation

**Simplest Definition:** DOM manipulation reads or changes the browser's document object tree.

**How to Explain in an Interview:** The DOM represents elements as objects that JavaScript can query, create, update, and listen to. I prefer textContent for untrusted text because it does not interpret HTML. Repeated layout reads interleaved with writes can force expensive layout work, so I batch operations when performance matters. In React I normally let rendering own the component's DOM and use refs for focused imperative tasks. Directly changing React-managed children can conflict with later reconciliation and make the interface inconsistent.

**Real-World Analogy or Example:** DOM manipulation changes the actual shop display; React state is the display plan that should remain its source of truth.

**Implementation Details:** Native browser example, outside a React-managed subtree:

```html
<button id="add" type="button">Add reminder</button>
<ul id="reminders" aria-label="Reminders"></ul>
<script type="module">
  const button = document.querySelector("#add");
  const list = document.querySelector("#reminders");
  button.addEventListener("click", () => {
    const item = document.createElement("li");
    item.textContent = "Review tomorrow's schedule";
    list.append(item);
  });
</script>
```

Listeners attached to long-lived external objects require cleanup when their owner is removed.

---

<a id="typescript"></a>
## 1.4 TypeScript

**Simplest Definition:** TypeScript adds static type checking to JavaScript and emits JavaScript for execution.

**How to Explain in an Interview:** TypeScript helps catch incompatible values and missing cases before runtime, and its types improve editor navigation and refactoring. It uses structural typing, so compatibility depends mainly on a value's shape rather than an explicitly declared class relationship. Type annotations are normally erased, which means they do not validate API responses or protect runtime boundaries. I enable strict checking, favor inference for obvious local values, and add explicit contracts at important boundaries. Types support tests and runtime validation rather than replacing them.

**Real-World Analogy or Example:** TypeScript is a design reviewer checking blueprints before construction; it does not inspect every material delivered later.

**Implementation Details:** Typed boundary and inferred result:

```typescript
type Line = { priceCents: number; quantity: number };
function subtotal(lines: readonly Line[]): number {
  return lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
}
const total = subtotal([{ priceCents: 250, quantity: 2 }]);
console.log(total);
```

`readonly` prevents mutation through this type, not every possible alias at runtime.

<a id="ts-fundamentals"></a>
### TypeScript Fundamentals

**Simplest Definition:** TypeScript fundamentals include inference, annotations, strict checking, and compile-time compatibility rules.

**How to Explain in an Interview:** I think of TypeScript as a checker over JavaScript's actual behavior rather than a different runtime. It infers many local types and lets me state contracts where the intent needs to be explicit. Strict null checking forces me to consider missing values, while unknown requires narrowing before use. I avoid any because it bypasses useful checks and can spread unsafety through callers. Type assertions are sometimes necessary, but they are promises to the compiler, not conversions or runtime validation.

**Real-World Analogy or Example:** A type annotation is a specification on a container; runtime validation checks what was actually placed inside.

**Implementation Details:** Narrow unknown instead of asserting:

```typescript
function readPageSize(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 100) {
    throw new Error("Page size must be an integer from 1 to 100");
  }
  return value;
}
console.log(readPageSize(25));
```

Use `"strict": true` in the project's TypeScript configuration.

<a id="basic-types"></a>
### Basic Types

**Simplest Definition:** Basic types describe primitive values, arrays, tuples, missing values, and function results.

**How to Explain in an Interview:** I use lowercase primitive types such as string, number, and boolean, and array or tuple types to describe collections. A tuple is useful when positions have distinct meanings, while an array represents a variable-length collection of similar values. Undefined and null are separate possibilities under strict checking. Void describes a result callers should not use, and never describes a path that cannot complete normally. A number type still permits NaN and infinity, so domain constraints need runtime checks.

**Real-World Analogy or Example:** An array is a tray of similar cups; a tuple is a labeled place setting with fixed roles for each position.

**Implementation Details:** Tuple result with optional lookup:

```typescript
const coordinates: readonly [latitude: number, longitude: number] = [18.52, 73.86];
const names: string[] = ["Asha", "Mira"];
function firstName(values: readonly string[]): string | undefined {
  return values.at(0);
}
const greeting: string = `Hello, ${firstName(names) ?? "guest"}`;
console.log(greeting, coordinates);
```

`at` requires an ES2022-compatible library/runtime or a suitable polyfill.

<a id="interfaces"></a>
### Interfaces

**Simplest Definition:** An interface names an object-shaped contract that compatible values must satisfy.

**How to Explain in an Interview:** Interfaces describe the public shape of objects, including required properties, optional properties, and methods. TypeScript checks them structurally, so a class does not need to explicitly implement an interface for its instances to be compatible. I use interfaces for object contracts that benefit from extension or declaration merging. They disappear at runtime, so an interface cannot validate JSON or be used with instanceof. Readonly members document intended access but do not freeze the actual object.

**Real-World Analogy or Example:** An interface is a power socket specification: different manufacturers can provide compatible plugs without sharing an implementation.

**Implementation Details:** Object contract with a concrete consumer:

```typescript
interface Course {
  readonly id: string;
  title: string;
  minutes?: number;
}
function courseLabel(course: Course): string {
  return `${course.title} (${course.minutes ?? 0} minutes)`;
}
console.log(courseLabel({ id: "r1", title: "React", minutes: 45 }));
```

Choose optional properties only when absence has a legitimate meaning.

<a id="aliases"></a>
### Type Aliases

**Simplest Definition:** A type alias gives a reusable name to any type expression.

**How to Explain in an Interview:** Type aliases can name object shapes, unions, tuples, function signatures, and more complex compositions. I use them when the concept is not simply an extensible object contract, especially for discriminated unions. Unlike interfaces, aliases do not support declaration merging. Neither construct creates runtime code or nominal identity by itself. I prefer a meaningful domain name over repeatedly exposing a complicated type expression, but excessive layers of aliases can make editor messages and code navigation harder to understand.

**Real-World Analogy or Example:** A type alias is a named recipe card that can describe one ingredient shape or a choice among several complete recipes.

**Implementation Details:** Function type and domain alias:

```typescript
type Currency = "USD" | "EUR";
type Money = { cents: number; currency: Currency };
type FormatMoney = (value: Money) => string;
const formatMoney: FormatMoney = value =>
  new Intl.NumberFormat("en", {
    style: "currency", currency: value.currency
  }).format(value.cents / 100);
console.log(formatMoney({ cents: 1250, currency: "USD" }));
```

These currencies use two decimal places; a universal money implementation needs currency-specific rules.

<a id="unions"></a>
### Union Types

**Simplest Definition:** A union allows a value to belong to one of several types.

**How to Explain in an Interview:** A union models alternatives, such as a request being loading, successful, or failed. Before using a member-specific property, I narrow the value through a discriminant or another runtime check. Discriminated unions are especially useful for UI state because they can prevent impossible combinations, such as successful data and an unrelated loading flag. I make cases exhaustive when practical so adding a new alternative exposes missing handling. Optional properties alone often provide a weaker model of mutually exclusive states.

**Real-World Analogy or Example:** A parcel is either in transit, delivered, or returned; each status has its own relevant information.

**Implementation Details:** Exhaustive request-state formatting:

```typescript
type Result =
  | { status: "loading" }
  | { status: "success"; title: string }
  | { status: "error"; message: string };
function describe(result: Result): string {
  switch (result.status) {
    case "loading": return "Loading";
    case "success": return result.title;
    case "error": return result.message;
    default: { const impossible: never = result; return impossible; }
  }
}
```

The literal status narrows the available properties in each branch.

<a id="intersections"></a>
### Intersection Types

**Simplest Definition:** An intersection requires a value to satisfy multiple type contracts simultaneously.

**How to Explain in an Interview:** Intersections combine requirements rather than selecting alternatives. I use them to compose independent capabilities, such as an entity with identity and audit metadata. If both sides define incompatible versions of the same property, the resulting requirement may be impossible to satisfy, often producing never for that property. This is different from merging runtime objects, where a later property can overwrite an earlier one. I use intersections when the combined contract genuinely makes sense, not merely to silence a type error.

**Real-World Analogy or Example:** A staff member can need both building access and laboratory clearance; satisfying one does not replace the other.

**Implementation Details:** Compose nonconflicting capabilities:

```typescript
type Identified = { id: string };
type Timestamped = { updatedAt: string };
type Note = Identified & Timestamped & { text: string };
const note: Note = {
  id: "n1", updatedAt: "2026-12-01T10:00:00Z", text: "Review props"
};
console.log(`${note.id}: ${note.text}`);
```

The string timestamp contract does not prove that the value is a valid date.

<a id="generics"></a>
### Generics

**Simplest Definition:** Generics express reusable type relationships without discarding the specific types involved.

**How to Explain in an Interview:** Generics let a function or type work across several value types while preserving relationships between inputs and outputs. A generic identity function returns the caller's type rather than widening everything to unknown or bypassing checks with any. Constraints state the minimum capabilities an algorithm requires. I introduce a type parameter when it connects meaningful positions, not just to make a function look flexible. Generics are erased at runtime, so they cannot inspect or instantiate a type without an actual runtime value.

**Real-World Analogy or Example:** A coat-check ticket preserves the relationship between each customer's ticket and their own coat, regardless of coat style.

**Implementation Details:** Constrained lookup preserving record details:

```typescript
function byId<T extends { id: string }>(
  values: readonly T[], id: string
): T | undefined {
  return values.find(value => value.id === id);
}
const course = byId([{ id: "r1", title: "React", minutes: 45 }], "r1");
console.log(course?.minutes);
```

The constraint permits ID access while inference retains the minutes property.

<a id="guards"></a>
### Type Guards

**Simplest Definition:** Type guards are runtime checks that narrow a value's static type.

**How to Explain in an Interview:** Type guards connect runtime evidence to compile-time narrowing. Built-in checks such as typeof, instanceof, and discriminant comparisons often suffice. For external data I can write a predicate returning value is SomeType, but TypeScript trusts that predicate, so its implementation must check every required property. A type assertion does not provide equivalent safety. I keep guards focused and consider a schema validator for complex nested payloads, especially when error reporting and schema evolution become significant concerns.

**Real-World Analogy or Example:** A guard is an inspector checking the actual ticket details before allowing someone into a reserved seating section.

**Implementation Details:** Validate a small unknown payload:

```typescript
type Course = { id: string; title: string };
function isCourse(value: unknown): value is Course {
  return typeof value === "object" && value !== null
    && "id" in value && typeof value.id === "string"
    && "title" in value && typeof value.title === "string";
}
const payload: unknown = { id: "r1", title: "React" };
if (isCourse(payload)) console.log(payload.title);
```

This accepts additional properties intentionally; stricter domain constraints require further checks.

<a id="utilities"></a>
### Utility Types

**Simplest Definition:** Utility types derive new compile-time contracts from existing types.

**How to Explain in an Interview:** Utility types reduce duplicated contracts when a view or operation needs a deliberate variation of a model. Pick selects fields, Omit removes them from the type, Partial makes them optional, and Readonly prevents writes through that typed reference. These operations do not transform or sanitize runtime objects. I avoid using Partial as a universal update model when business rules require particular fields together. Derived types are valuable when they preserve domain meaning, but they should not accidentally expose private server data to clients.

**Real-World Analogy or Example:** A utility type is a custom form template derived from a master record, not a machine that removes fields from existing papers.

**Implementation Details:** Explicitly construct the public projection:

```typescript
type Account = { id: string; displayName: string; internalCode: string };
type PublicAccount = Readonly<Pick<Account, "id" | "displayName">>;
function projectAccount(account: Account): PublicAccount {
  return { id: account.id, displayName: account.displayName };
}
console.log(projectAccount({ id: "u1", displayName: "Mira", internalCode: "staff" }));
```

The function actually removes the extra field; a type annotation alone would not.

<a id="optional"></a>
### Optional Properties

**Simplest Definition:** An optional property may be absent from an object.

**How to Explain in an Interview:** A question mark marks a property that callers may omit. Under strict null checking, reading it usually produces a value that may be undefined, so the consumer needs a fallback or a guard. Missing and explicitly undefined can differ at runtime and under exactOptionalPropertyTypes. I distinguish both from null when the API gives null a separate meaning. Optional should represent a valid absence, not hide an incomplete model; related alternatives may be better expressed as a discriminated union.

**Real-World Analogy or Example:** A delivery instruction is optional on an address form, but a missing street address is usually an invalid address.

**Implementation Details:** Preserve an intentional empty string:

```typescript
type Profile = { name: string; biography?: string };
function biographyText(profile: Profile): string {
  return profile.biography ?? "No biography provided";
}
console.log(biographyText({ name: "Asha" }));
console.log(biographyText({ name: "Mira", biography: "" }));
```

Use `??`, not `||`, when empty text is a meaningful supplied value.

<a id="ts-react"></a>
### TypeScript with React

**Simplest Definition:** TypeScript checks React props, state, events, and component contracts before execution.

**How to Explain in an Interview:** TypeScript makes component contracts visible to both callers and editors. I describe props explicitly, let hooks infer straightforward state, and add a union when the initial value does not represent every future state. JSX belongs in tsx files, and React's types describe event objects and renderable children. These checks do not validate data fetched at runtime or guarantee accessible markup. I keep the types close to the component and avoid broad assertions that suppress useful errors at integration boundaries.

**Real-World Analogy or Example:** Typed props are a component's order form: consumers can see which inputs are required before placing an order.

**Implementation Details:** React 19+ TSX controlled field:

```tsx
import { useState } from "react";
type NameFieldProps = { initialName?: string };
export function NameField({ initialName = "" }: NameFieldProps) {
  const [name, setName] = useState(initialName);
  return <label>
    Display name
    <input value={name} onChange={event => setName(event.currentTarget.value)} />
    <span>{name.length} characters</span>
  </label>;
}
```

The initial prop seeds state only on mount; later prop changes do not automatically reset it.
