Notes are prepared by Harshal Dhake

<a id="web-development-fundamentals"></a>
# 1. WEB DEVELOPMENT FUNDAMENTALS

**Topic tree navigation:** Click any title to jump to its notes.

<pre>
<a href="#web-development-fundamentals">1. WEB DEVELOPMENT FUNDAMENTALS</a>
│   │
│   ├── <a href="#html">1.1 HTML</a>
│   │   ├── <a href="#html-structure">HTML Structure</a>
│   │   ├── <a href="#html-elements-and-attributes">HTML Elements and Attributes</a>
│   │   ├── <a href="#forms-and-input-fields">Forms and Input Fields</a>
│   │   ├── <a href="#tables-and-lists">Tables and Lists</a>
│   │   ├── <a href="#semantic-html">Semantic HTML</a>
│   │   └── <a href="#html5-features">HTML5 Features</a>
│   │
│   ├── <a href="#css">1.2 CSS</a>
│   │   ├── <a href="#selectors">Selectors</a>
│   │   ├── <a href="#box-model">Box Model</a>
│   │   ├── <a href="#display-and-position">Display and Position</a>
│   │   ├── <a href="#flexbox">Flexbox</a>
│   │   ├── <a href="#css-grid">CSS Grid</a>
│   │   ├── <a href="#responsive-design">Responsive Design</a>
│   │   ├── <a href="#media-queries">Media Queries</a>
│   │   └── <a href="#css-variables">CSS Variables</a>
│   │
│   ├── <a href="#javascript">1.3 JavaScript</a>
│   │   ├── <a href="#variables">Variables (var, let, const)</a>
│   │   ├── <a href="#data-types">Data Types</a>
│   │   ├── <a href="#functions">Functions</a>
│   │   ├── <a href="#arrow-functions">Arrow Functions</a>
│   │   ├── <a href="#arrays-and-objects">Arrays and Objects</a>
│   │   ├── <a href="#array-methods">Array Methods</a>
│   │   │   ├── <a href="#map">map()</a>
│   │   │   ├── <a href="#filter">filter()</a>
│   │   │   ├── <a href="#reduce">reduce()</a>
│   │   │   └── <a href="#find">find()</a>
│   │   ├── <a href="#destructuring">Destructuring</a>
│   │   ├── <a href="#spread-and-rest-operators">Spread and Rest Operators</a>
│   │   ├── <a href="#promises">Promises</a>
│   │   ├── <a href="#async-await">async / await</a>
│   │   ├── <a href="#modules">Modules (import/export)</a>
│   │   └── <a href="#dom-and-events">DOM and Events</a>
│   │
│   └── <a href="#typescript">1.4 TypeScript</a>
│       ├── <a href="#what-is-typescript">What is TypeScript?</a>
│       ├── <a href="#type-annotations">Type Annotations</a>
│       ├── <a href="#type-inference">Type Inference</a>
│       ├── <a href="#interfaces">Interfaces</a>
│       ├── <a href="#type-aliases">Type Aliases</a>
│       ├── <a href="#union-and-intersection-types">Union and Intersection Types</a>
│       ├── <a href="#classes-and-objects">Classes and Objects</a>
│       ├── <a href="#access-modifiers">Access Modifiers</a>
│       ├── <a href="#generics">Generics</a>
│       ├── <a href="#enums">Enums</a>
│       ├── <a href="#decorators">Decorators</a>
│       ├── <a href="#optional-properties">Optional Properties</a>
│       ├── <a href="#utility-types">Utility Types</a>
│       └── <a href="#typescript-vs-javascript">TypeScript vs JavaScript</a>
│
</pre>

> Examples are independent snippets, not a combined application. HTML/CSS examples
> run in a browser; TypeScript examples assume strict checking. Angular-specific
> examples use standalone components and signals. Never place secrets in browser code.

**Simplest Definition:** Web fundamentals are the browser languages and platform concepts used to structure, style, and run a web interface.

**How to Explain in an Interview:**
> I separate a web screen into meaning, presentation, and behavior. HTML describes the content, CSS arranges it, and JavaScript responds to user actions and network results. TypeScript adds checks while we develop. Angular coordinates these pieces rather than replacing the browser. Understanding the underlying platform helps me debug accessibility, layout, and asynchronous bugs instead of treating every problem as framework magic. I start with native capabilities before adding abstractions.

**Real-World Analogy or Example:** A checkout page needs labeled HTML inputs, responsive CSS, asynchronous payment handling, and typed order data.

**Implementation Details:** Independent browser example:

```html
<button id="save" type="button">Save draft</button>
<p id="status" role="status"></p>
<script type="module">
  document.querySelector('#save').addEventListener('click', () => {
    document.querySelector('#status').textContent = 'Draft saved locally';
  });
</script>
```

This only updates the page; persistence requires a storage or API operation.

```mermaid
flowchart LR
    HTML["HTML: structure"] --> Browser["Browser interface"]
    CSS["CSS: presentation"] --> Browser
    TS["TypeScript"] --> JS["JavaScript: behavior"]
    JS --> Browser
    Angular["Angular: application coordination"] --> HTML
    Angular --> TS
```

<a id="html"></a>
## 1.1 HTML

**Simplest Definition:** HTML is the markup language that gives web content structure and meaning.

**How to Explain in an Interview:**
> I use HTML to express what content is, not how it should look. A heading introduces a section, a link navigates, and a button performs an action. Browsers and assistive technologies understand those semantics without extra JavaScript. Angular templates still produce HTML, so native form behavior and accessibility matter. Semantic markup usually reduces code, although custom interactions may need additional keyboard handling and carefully chosen ARIA attributes.

**Real-World Analogy or Example:** A product page has a main heading, product description, price, and an actual button for adding to the cart.

**Implementation Details:** Independent HTML fragment:

```html
<main>
  <h1>Travel mug</h1>
  <p>Insulated stainless steel, 350 ml.</p>
  <button type="button">Add to cart</button>
</main>
```

HTML alone does not implement the cart operation.

<a id="html-structure"></a>
### HTML Structure

**Simplest Definition:** A document has a doctype, an HTML root, metadata in the head, and visible content in the body.

**How to Explain in an Interview:**
> I start with a standards-mode doctype, the document language, a character encoding, and viewport metadata. The head contains information about the document, while the body contains its content. In Angular, the host document normally contains the application root element and the framework renders inside it. Keeping the shell small is useful, but a meaningful title, language, and loading experience still belong in that shell rather than being forgotten.

**Real-World Analogy or Example:** An Angular store loads its application into `app-root`, while the browser tab gets its initial title from the document.

**Implementation Details:** Independent `index.html` skeleton:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Store</title>
    <base href="/">
  </head>
  <body><app-root></app-root></body>
</html>
```

The CLI adds build scripts; the host element must match the bootstrapped component selector.

<a id="html-elements-and-attributes"></a>
### HTML Elements and Attributes

**Simplest Definition:** Elements represent content or controls; attributes configure their initial behavior or provide extra information.

**How to Explain in an Interview:**
> An element is a building block such as an image or input, and attributes describe it, such as alternative text or an input type. I distinguish HTML attributes from live DOM properties: an input's value property changes as the user types, while its value attribute represents its initial value. That difference explains Angular property binding. I also remember that boolean attributes depend on presence, so writing disabled equals false still disables a plain HTML button.

**Real-World Analogy or Example:** A delivery form uses an email input to request a suitable keyboard and native format validation.

**Implementation Details:** Independent HTML fragment:

```html
<label for="contact">Contact email</label>
<input id="contact" name="email" type="email" required autocomplete="email">
<img src="mug.webp" alt="Blue travel mug" width="240" height="240">
```

In Angular use `[disabled]="isSaving()"`, not `disabled="false"`. Alternative text should describe the image's purpose.

<a id="forms-and-input-fields"></a>
### Forms and Input Fields

**Simplest Definition:** Forms collect named user input and submit it through a defined interaction.

**How to Explain in an Interview:**
> I build forms with associated labels, appropriate input types, and clear validation feedback. Native constraints improve usability, but they are not a security boundary because clients can bypass them. In Angular I choose template-driven forms for small cases and reactive forms when validation and dynamic structure become complex. I also make button types explicit, preserve keyboard submission, and send validated data to a server that repeats the important business checks.

**Real-World Analogy or Example:** A registration screen requests an email address and prevents accidental submission from a secondary help button.

**Implementation Details:** Independent HTML fragment:

```html
<form action="/subscribe" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required>
  <button type="submit">Subscribe</button>
  <button type="button">Help</button>
</form>
```

The endpoint must exist and apply server validation and appropriate CSRF protection.

<a id="tables-and-lists"></a>
### Tables and Lists

**Simplest Definition:** Tables express row-and-column relationships; lists express ordered or unordered collections.

**How to Explain in an Interview:**
> I choose a table when a value needs both its row and column context, such as an invoice line's quantity and price. I use lists for navigation, steps, or collections without a tabular relationship. Tables need headings and often a caption so assistive technology can explain the relationships. I avoid tables for page layout because CSS handles layout more flexibly, while preserving correct table semantics makes actual data easier to navigate.

**Real-World Analogy or Example:** An invoice uses a table for amounts and an ordered list for payment instructions.

**Implementation Details:** Independent HTML fragment:

```html
<table>
  <caption>Invoice items</caption>
  <thead><tr><th scope="col">Item</th><th scope="col">Quantity</th></tr></thead>
  <tbody><tr><th scope="row">Mug</th><td>2</td></tr></tbody>
</table>
<ol><li>Review invoice</li><li>Confirm payment</li></ol>
```

Wide tables may need a scrollable wrapper on small screens.

<a id="semantic-html"></a>
### Semantic HTML

**Simplest Definition:** Semantic HTML uses elements whose names describe their content's role.

**How to Explain in an Interview:**
> Semantic markup makes the page's structure available to people, browsers, and assistive technology. I prefer a native button to a clickable div because it already supports keyboard activation and focus. Landmarks such as nav and main help users move around large pages. Semantics do not automatically guarantee accessibility; I still check heading order, labels, contrast, and focus management. The benefit is starting from useful behavior instead of rebuilding it inconsistently.

**Real-World Analogy or Example:** A screen-reader user jumps directly to the primary navigation rather than listening to every header item.

**Implementation Details:** Independent HTML fragment:

```html
<header><a href="/">Bookshop</a></header>
<nav aria-label="Primary"><a href="/books">Books</a></nav>
<main>
  <article><h1>Choosing a reference book</h1><p>Start with your goals.</p></article>
</main>
<footer>Contact the shop</footer>
```

Use an article for self-contained content, not merely to obtain a visual box.

<a id="html5-features"></a>
### HTML5 Features

**Simplest Definition:** HTML5 commonly refers to modern semantic, form, and media capabilities of the web platform.

**How to Explain in an Interview:**
> I treat HTML5 as a historical umbrella for features that made richer applications possible without plugins, including audio, video, semantic sections, and improved inputs. Modern HTML evolves as a living standard rather than a fixed numbered release. I choose native features when they meet the requirement, because they often bring browser integration and accessibility. I still check support and fallbacks, and distinguish HTML elements from related JavaScript APIs such as local storage.

**Real-World Analogy or Example:** A training page embeds a lesson video with controls and captions instead of using a browser plugin.

**Implementation Details:** Independent HTML fragment:

```html
<video controls preload="metadata" width="640">
  <source src="lesson.mp4" type="video/mp4">
  <track kind="captions" src="lesson-en.vtt" srclang="en"
         label="English" default>
  Your browser cannot play this video.
</video>
```

Provide real caption files; autoplay may be blocked and should not be assumed.

<a id="css"></a>
## 1.2 CSS

**Simplest Definition:** CSS controls how documents are presented, including layout, typography, spacing, and responsive behavior.

**How to Explain in an Interview:**
> I use CSS to express presentation rules independently of content. The cascade decides which declarations win, inheritance passes some values down, and layout systems determine where boxes go. In Angular, component styles reduce accidental cross-component effects, but they do not remove the need to understand specificity or the box model. I favor simple selectors and reusable design tokens. Heavy overrides can solve an immediate problem while making later maintenance much harder.

**Real-World Analogy or Example:** A shared spacing and color system keeps a checkout, product grid, and account page visually consistent.

**Implementation Details:** Independent stylesheet:

```css
:root { --brand: #174ea6; }
body { margin: 0; font-family: system-ui, sans-serif; }
button { background: var(--brand); color: white; padding: .6rem 1rem; }
button:focus-visible { outline: 3px solid #111; outline-offset: 3px; }
```

Check contrast for all states; color alone should not communicate status.

<a id="selectors"></a>
### Selectors

**Simplest Definition:** Selectors identify the elements to which CSS rules apply.

**How to Explain in an Interview:**
> I normally style components with classes and use pseudo-classes for states such as hover or focus-visible. When rules compete, I investigate cascade origin, importance, layers, specificity, and source order rather than adding important everywhere. Very specific selectors couple styles to the DOM structure and make reuse difficult. Angular's default style scoping helps isolate rules, but inheritance and global styles still matter, so I keep selectors intentional and shallow.

**Real-World Analogy or Example:** A card's disabled purchase button needs a different style without changing every button in the application.

**Implementation Details:** Independent CSS:

```css
.product-card > h2 { margin-block-start: 0; }
.buy-button:disabled { opacity: .6; cursor: not-allowed; }
.buy-button:focus-visible { outline: 3px solid navy; }
:where(.product-card) a { text-underline-offset: .2em; }
```

`:where()` contributes zero specificity; selector matching and specificity are different concepts.

<a id="box-model"></a>
### Box Model

**Simplest Definition:** Each CSS box has content, padding, a border, and margins outside the border.

**How to Explain in an Interview:**
> When an element overflows unexpectedly, I check whether its declared width includes padding and borders. With content-box those are added outside the width; with border-box they are included. Margins remain outside either way. I generally set border-box consistently because it makes component sizing easier to reason about. I also remember that vertical block margins can collapse, while flex and grid gaps provide predictable spacing between items without that behavior.

**Real-World Analogy or Example:** A full-width search field should not become wider than its container after padding is added.

**Implementation Details:** Independent CSS:

```css
*, *::before, *::after { box-sizing: border-box; }
.search { width: 100%; padding: .75rem; border: 1px solid #666; }
.results { display: grid; gap: 1rem; }
```

`width: 100%` plus horizontal margins can still overflow.

<a id="display-and-position"></a>
### Display and Position

**Simplest Definition:** Display chooses an element's layout participation; position chooses how its offsets are resolved.

**How to Explain in an Interview:**
> I separate display from positioning: flex and grid arrange children, while relative, absolute, fixed, and sticky control positioning behavior. Absolute elements leave normal flow and usually position against a positioned ancestor. Sticky elements remain in flow and stick within their scrolling constraints. I prefer normal layout for ordinary content because it adapts better to text and screen changes. Positioned overlays are useful, but require careful containing-block, stacking, and overflow checks.

**Real-World Analogy or Example:** A product card has a sale badge anchored to its corner without moving the product description.

**Implementation Details:** Independent CSS:

```css
.card { position: relative; }
.badge { position: absolute; inset-block-start: .5rem; inset-inline-end: .5rem; }
.toolbar { position: sticky; top: 0; z-index: 10; background: white; }
.hidden { display: none; }
```

`display: none` removes content from layout and typically the accessibility tree.

<a id="flexbox"></a>
### Flexbox

**Simplest Definition:** Flexbox lays items out along a primary axis and distributes available space.

**How to Explain in an Interview:**
> I use flexbox for one-dimensional relationships such as toolbars, navigation, and aligned form actions. The main axis follows flex-direction; justify-content distributes along it and align-items works across it. Flex items can grow, shrink, and wrap. A frequent debugging issue is the automatic minimum size of a child, which can prevent text from shrinking. I choose grid instead when rows and columns need coordinated two-dimensional alignment.

**Real-World Analogy or Example:** A toolbar keeps its title on the left and action buttons on the right, wrapping when space runs out.

**Implementation Details:** Independent CSS:

```css
.toolbar { display: flex; align-items: center; gap: .75rem; flex-wrap: wrap; }
.toolbar__title { flex: 1 1 12rem; min-width: 0; overflow-wrap: anywhere; }
.toolbar__actions { display: flex; gap: .5rem; }
```

Do not use CSS visual reordering to create a misleading keyboard reading order.

<a id="css-grid"></a>
### CSS Grid

**Simplest Definition:** CSS Grid arranges elements into coordinated rows and columns.

**How to Explain in an Interview:**
> I choose grid when both dimensions matter, such as a dashboard or a card gallery with aligned columns. Tracks can use fixed, fractional, and content-based sizes. Auto-fit with minmax is useful for responsive layouts without many breakpoints. Grid can explicitly place items, but I avoid making visual order diverge from DOM order. Compared with flexbox, it gives stronger two-dimensional control, while flexbox is often simpler for a single row of controls.

**Real-World Analogy or Example:** A product catalog automatically shows as many readable cards per row as the viewport allows.

**Implementation Details:** Independent CSS:

```css
.catalog {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
}
```

The inner `min()` avoids forcing a 16rem track into a narrower container.

<a id="responsive-design"></a>
### Responsive Design

**Simplest Definition:** Responsive design adapts a page to different viewport sizes, content, and user settings.

**How to Explain in an Interview:**
> I design from content constraints rather than a list of device names. Flexible widths, responsive media, and sensible maximum line lengths do most of the work, with breakpoints added where the layout stops being usable. Mobile-first styles make the narrow layout the baseline. I test zoom, long translations, and keyboard use as well as common screen sizes. A responsive page is not just smaller; important controls and reading order must remain usable.

**Real-World Analogy or Example:** A checkout summary moves below the form on narrow screens while product images stay within their cards.

**Implementation Details:** Independent CSS:

```css
img { max-width: 100%; height: auto; }
.checkout { display: grid; gap: 1.5rem; width: min(100% - 2rem, 70rem); margin: auto; }
@media (min-width: 55rem) {
  .checkout { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
}
```

Avoid fixed heights for containers holding variable-length text.

<a id="media-queries"></a>
### Media Queries

**Simplest Definition:** Media queries apply CSS only when environmental conditions match.

**How to Explain in an Interview:**
> Media queries let me change presentation based on viewport size or user preferences without duplicating markup. I add layout breakpoints where content needs them, not because a particular phone exists. I also use preference queries, especially reduced motion, to respect accessibility needs. These queries are not reliable device identification. If a component must respond to its own available width rather than the whole viewport, a container query may be a better fit.

**Real-World Analogy or Example:** An animated notification uses a simple appearance for users who request reduced motion.

**Implementation Details:** Independent CSS:

```css
.notice { animation: enter 180ms ease-out; }
@keyframes enter { from { opacity: 0; transform: translateY(.5rem); } }
@media (prefers-reduced-motion: reduce) {
  .notice { animation: none; }
}
@media print { .screen-actions { display: none; } }
```

Motion preferences are independent of screen width.

<a id="css-variables"></a>
### CSS Variables

**Simplest Definition:** CSS custom properties store reusable values that participate in the cascade.

**How to Explain in an Interview:**
> I use custom properties for design tokens such as colors, spacing, and component-specific dimensions. Unlike preprocessor variables, they exist at runtime and inherit, so a theme can override values on a subtree without recompiling CSS. A fallback in var helps when a property is missing. I keep names meaningful and scopes deliberate because a global token change can affect many screens. They are excellent for theming, not a replacement for every ordinary declaration.

**Real-World Analogy or Example:** A high-contrast account panel overrides its accent color without changing all application buttons.

**Implementation Details:** Independent CSS:

```css
:root { --accent: #174ea6; --space: .75rem; }
.account-panel { --accent: #633; }
.action { color: white; background: var(--accent, navy); padding: var(--space); }
```

Unregistered custom properties are strings of tokens; an invalid substituted value can invalidate the consuming declaration.

<a id="javascript"></a>
## 1.3 JavaScript

**Simplest Definition:** JavaScript is the runtime language used for browser behavior and many server and tooling environments.

**How to Explain in an Interview:**
> JavaScript supplies the execution model behind Angular applications. I need to understand values, reference identity, closures, modules, and asynchronous work even when TypeScript checks my code. The browser runs application code on an event loop, so blocking computation can freeze interaction and promises do not automatically create worker threads. I prefer small functions and explicit state changes. Framework abstractions help organize behavior, but the underlying JavaScript rules still determine what actually happens.

**Real-World Analogy or Example:** Searching a product catalog combines synchronous filtering with asynchronous network requests.

**Implementation Details:** Independent JavaScript:

```javascript
const products = [{ name: 'Mug', available: true }, { name: 'Plate', available: false }];
const names = products.filter(p => p.available).map(p => p.name);
console.log(names); // ['Mug']
```

These transformations do not mutate the source array, but object references would still be shared.

<a id="variables"></a>
### Variables (var, let, const)

**Simplest Definition:** Variables name values; `let` and `const` are block-scoped, while `var` is function-scoped.

**How to Explain in an Interview:**
> I default to const when a binding should not be reassigned and use let when reassignment is part of the algorithm. Const does not make an object immutable; its properties can still change. Var has function scope and initialization behavior that can make loop closures surprising, so I normally avoid it in new code. Let and const also have a temporal dead zone, which helps expose access before initialization rather than silently returning undefined.

**Real-World Analogy or Example:** A shopping basket reference stays constant while its contents change; a running total may be reassigned.

**Implementation Details:** Independent JavaScript:

```javascript
const basket = [];
basket.push('Mug'); // Legal: the array changes, not the binding.
let total = 0;
for (const price of [12, 8]) total += price;
console.log(total); // 20
```

Use immutable updates when reference changes are part of state notification.

<a id="data-types"></a>
### Data Types

**Simplest Definition:** JavaScript values are primitives or objects, with their type determined at runtime.

**How to Explain in an Interview:**
> JavaScript has primitive values such as strings, numbers, booleans, bigint, symbol, undefined, and null, plus objects including arrays and functions. Primitives behave as values, while object assignment shares references. I avoid implicit coercion at boundaries and normally use strict equality. Typeof is useful but imperfect: null reports object and arrays need Array.isArray. TypeScript describes expected shapes statically, but network data still needs runtime checks before it can be trusted.

**Real-World Analogy or Example:** A price read from an input is a string until explicitly converted and checked.

**Implementation Details:** Independent JavaScript:

```javascript
const raw = '12.50';
const price = Number(raw);
if (raw.trim() === '' || !Number.isFinite(price)) throw new Error('Invalid price');
console.log(price === 12.5); // true
console.log(Array.isArray([])); // true
```

Binary floating-point needs deliberate rounding rules for financial calculations.

<a id="functions"></a>
### Functions

**Simplest Definition:** Functions package reusable behavior with inputs, a result, and optional side effects.

**How to Explain in an Interview:**
> I use functions to name an operation and give it a focused responsibility. A function can receive other functions, return them, and retain access to its lexical environment through a closure. Pure transformations are especially easy to test because their result depends only on their inputs. Side effects such as HTTP calls are still necessary, but I isolate them. Clear contracts and explicit error behavior matter more than making every function extremely short.

**Real-World Analogy or Example:** A checkout uses the same discount calculation in its preview and confirmation logic.

**Implementation Details:** Independent JavaScript:

```javascript
function discountedPrice(price, percent = 0) {
  if (percent < 0 || percent > 100) throw new RangeError('Invalid percentage');
  return price * (1 - percent / 100);
}
console.log(discountedPrice(80, 25)); // 60
```

The caller must define currency precision and whether negative prices are allowed.

<a id="arrow-functions"></a>
### Arrow Functions

**Simplest Definition:** Arrow functions are concise function expressions that capture `this` from their surrounding scope.

**How to Explain in an Interview:**
> Arrow functions work well for callbacks and small transformations because they are concise and do not create their own this binding. That helps when a callback needs its containing class instance. They are not interchangeable with all functions: they cannot be constructors and do not have their own arguments object. I avoid using them as object methods when I need dynamic receiver-based this. A block body also needs an explicit return, unlike a single expression.

**Real-World Analogy or Example:** A catalog converts each product into its display label with a short callback.

**Implementation Details:** Independent JavaScript:

```javascript
const products = [{ name: 'Mug', price: 12 }];
const labels = products.map(p => `${p.name}: $${p.price}`);
const makeStatus = () => ({ ready: true });
console.log(labels, makeStatus());
```

Parentheses around the object literal prevent it from being interpreted as a function block.

<a id="arrays-and-objects"></a>
### Arrays and Objects

**Simplest Definition:** Arrays hold ordered collections; objects group values under property names.

**How to Explain in an Interview:**
> I use objects to model entities and arrays to model ordered collections of those entities. Assigning an object does not copy it, so two variables may refer to the same mutable state. In UI state, I often create a new array and new changed objects to make updates explicit and compatible with reference-based change detection. This is a shallow-copy strategy, not deep immutability. For large collections I also consider lookup cost and stable identifiers.

**Real-World Analogy or Example:** Updating one cart quantity should not unexpectedly modify an old snapshot used by an undo feature.

**Implementation Details:** Independent JavaScript:

```javascript
const cart = [{ id: 1, quantity: 1 }, { id: 2, quantity: 3 }];
const updated = cart.map(item =>
  item.id === 1 ? { ...item, quantity: item.quantity + 1 } : item
);
console.log(cart[0].quantity, updated[0].quantity); // 1, 2
```

Unchanged items remain shared; nested mutable objects need their own update strategy.

<a id="array-methods"></a>
### Array Methods

**Simplest Definition:** Array methods provide standard operations for transformation, selection, aggregation, and lookup.

**How to Explain in an Interview:**
> I choose an array method by the shape of the result I need. Map transforms each element, filter selects a subset, reduce combines values, and find returns the first match. Naming the intent makes code easier to review than a complicated loop. These methods are not automatically faster, and chaining may allocate intermediate arrays. For very large data or early-exit requirements, a straightforward loop can be clearer and more efficient.

**Real-World Analogy or Example:** An order screen filters unpaid invoices, maps them to totals, and aggregates the outstanding amount.

**Implementation Details:** Independent JavaScript:

```javascript
const invoices = [{ paid: false, total: 40 }, { paid: true, total: 20 }];
const outstanding = invoices
  .filter(invoice => !invoice.paid)
  .map(invoice => invoice.total)
  .reduce((sum, total) => sum + total, 0);
```

Callbacks can still mutate objects even when the method itself creates a new array.

<a id="map"></a>
#### map()

**Simplest Definition:** `map()` creates an array by transforming each visited element of another array.

**How to Explain in an Interview:**
> I use map when every input should correspond to a transformed output, such as converting API records into display models. It preserves the collection's length rather than removing entries. The original array is not changed by map itself, but a callback can still mutate referenced objects, so I keep transformations pure. If I only need side effects I use a loop or forEach. Mapping an async callback produces promises, which need explicit coordination.

**Real-World Analogy or Example:** A user directory derives a display name for each person without changing the original records.

**Implementation Details:** Independent JavaScript:

```javascript
const users = [{ id: 1, first: 'Ada', last: 'Lovelace' }];
const options = users.map(user => ({
  value: user.id,
  label: `${user.first} ${user.last}`
}));
```

For asynchronous mapping, await `Promise.all(items.map(asyncMapper))` only when parallel execution is appropriate.

<a id="filter"></a>
#### filter()

**Simplest Definition:** `filter()` returns an array containing the elements whose predicate is truthy.

**How to Explain in an Interview:**
> I use filter when I want zero or more original elements that satisfy a condition, such as currently available products. It creates a new array but shares the selected object references. The predicate should return a clear boolean and avoid side effects, which makes the rule easy to test. Filter visits the collection even if I only need one item; in that case find communicates intent better and can stop at the first match.

**Real-World Analogy or Example:** A warehouse view shows only items that are in stock and belong to the selected category.

**Implementation Details:** Independent JavaScript:

```javascript
const products = [
  { name: 'Mug', stock: 4, category: 'kitchen' },
  { name: 'Lamp', stock: 0, category: 'lighting' }
];
const availableKitchen = products.filter(p => p.stock > 0 && p.category === 'kitchen');
```

Filtering client data is presentation logic, not server-side authorization.

<a id="reduce"></a>
#### reduce()

**Simplest Definition:** `reduce()` folds array elements into one accumulated result.

**How to Explain in an Interview:**
> I use reduce for a genuine accumulation, such as a total or an index, where each step updates an accumulator. I provide an initial value so empty arrays have defined behavior and the accumulator type is clear. It is powerful, but a dense reducer can hide intent, especially if it is really combining filtering, mapping, and mutation. I choose a named helper or loop when that makes the transformation easier to explain and maintain.

**Real-World Analogy or Example:** A checkout sums each line's price multiplied by its quantity.

**Implementation Details:** Independent JavaScript:

```javascript
const lines = [{ price: 12, quantity: 2 }, { price: 5, quantity: 3 }];
const total = lines.reduce(
  (sum, line) => sum + line.price * line.quantity,
  0
);
console.log(total); // 39
```

Without an initial value, reducing an empty array throws.

<a id="find"></a>
#### find()

**Simplest Definition:** `find()` returns the first matching element, or `undefined` if none matches.

**How to Explain in an Interview:**
> I use find when the business question is about one matching item, such as the selected product by ID. It stops after the first match, unlike filter, and returns the element rather than an array. I handle the undefined case explicitly instead of assuming data is always present. Lookup is still linear, so if a large collection is searched repeatedly by ID, building a Map may be a better data structure.

**Real-World Analogy or Example:** A details panel looks up the row selected in a product table and shows a missing-item message if it was removed.

**Implementation Details:** Independent JavaScript:

```javascript
const products = [{ id: 7, name: 'Mug' }];
const selected = products.find(product => product.id === 9);
console.log(selected?.name ?? 'Product not found');
```

The returned object is not a copy; changing it changes the original element.

<a id="destructuring"></a>
### Destructuring

**Simplest Definition:** Destructuring extracts named properties or positional array values into bindings.

**How to Explain in an Interview:**
> I use destructuring to make the values a function actually needs visible, especially for configuration objects and API responses. Object destructuring follows property names, while array destructuring follows positions. Defaults apply when a value is undefined, not when it is null. It improves readability when used selectively, but deep nested destructuring can make missing data difficult to diagnose. It also does not clone objects or validate the shape of external data.

**Real-World Analogy or Example:** A search function accepts pagination settings and supplies a default page size when the caller omits one.

**Implementation Details:** Independent JavaScript:

```javascript
function pageBounds({ page = 1, pageSize = 20 } = {}) {
  return { offset: (page - 1) * pageSize, limit: pageSize };
}
const { offset, limit } = pageBounds({ page: 3 });
```

Validate negative and non-integer pagination values at the application's boundary.

<a id="spread-and-rest-operators"></a>
### Spread and Rest Operators

**Simplest Definition:** Spread expands an iterable or object's properties; rest collects remaining arguments or properties.

**How to Explain in an Interview:**
> The same three-dot syntax has two roles. Spread expands values into a new array, call, or object, while rest gathers values into one binding. I use object spread for explicit state updates, remembering that later properties overwrite earlier ones. Copies are shallow, so nested objects remain shared unless separately copied. Rest parameters make variable-length arguments clearer than using arguments. For untrusted objects, spreading does not validate or sanitize any of their fields.

**Real-World Analogy or Example:** A settings screen keeps existing preferences but replaces only the selected theme.

**Implementation Details:** Independent JavaScript:

```javascript
const preferences = { theme: 'light', pageSize: 20 };
const next = { ...preferences, theme: 'dark' };
const { theme, ...otherPreferences } = next;
const sum = (...values) => values.reduce((total, value) => total + value, 0);
```

An object spread is not a deep clone and does not preserve a class instance's prototype.

<a id="promises"></a>
### Promises

**Simplest Definition:** A promise represents the eventual fulfillment or rejection of an asynchronous operation.

**How to Explain in an Interview:**
> A promise lets me compose an operation whose result is not available yet. It settles once, and then or catch returns another promise, which allows sequencing and error propagation. Creating a promise does not move expensive computation off the main thread. I return promises from callbacks so the chain waits correctly, and handle rejection at a meaningful boundary. Promise.all is useful for independent work, but one rejection does not cancel the other operations.

**Real-World Analogy or Example:** A profile screen loads account information and preferences concurrently before rendering its combined view.

**Implementation Details:** Independent browser JavaScript:

```javascript
function loadJson(url) {
  return fetch(url).then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  });
}
loadJson('/api/profile').then(console.log).catch(console.error);
```

Fetch does not reject solely because the server returns a 404 or 500 response.

<a id="async-await"></a>
### async / await

**Simplest Definition:** Async functions return promises, and `await` pauses that function until a promise settles.

**How to Explain in an Interview:**
> Async and await make promise-based control flow read more like ordinary sequential code, including try and catch for errors. Await pauses the async function, not the browser thread. I sequence dependent calls and use Promise.all for independent ones instead of accidentally serializing everything. I also consider cancellation and stale responses when user input changes quickly. Error handling belongs at the layer that can recover or present a meaningful message, rather than silently swallowing failures.

**Real-World Analogy or Example:** A dashboard can request its summary and alerts at the same time instead of waiting for one before starting the other.

**Implementation Details:** Independent browser JavaScript:

```javascript
async function loadDashboard() {
  const responses = await Promise.all([fetch('/api/summary'), fetch('/api/alerts')]);
  if (responses.some(response => !response.ok)) throw new Error('Dashboard load failed');
  return Promise.all(responses.map(response => response.json()));
}
loadDashboard().then(console.log).catch(console.error);
```

Use an `AbortController` when requests should be cancellable.

<a id="modules"></a>
### Modules (import/export)

**Simplest Definition:** Modules expose selected declarations and import dependencies with explicit file-level boundaries.

**How to Explain in an Interview:**
> I use ES modules to make dependencies explicit and keep implementation details out of the global scope. Named exports communicate which operations a module provides, and imports let tooling trace usage and optimize bundles. A module is not the same as an Angular NgModule; standalone Angular applications still use JavaScript modules everywhere. I avoid circular dependencies and excessive barrel files because they can obscure initialization order and make the dependency graph harder to understand.

**Real-World Analogy or Example:** Both a cart and an invoice screen import a shared tax calculation instead of duplicating its formula.

**Implementation Details:** Two related ES-module files:

```javascript
// tax.js
export function withTax(amount, rate) {
  return amount * (1 + rate);
}
// checkout.js
import { withTax } from './tax.js';
console.log(withTax(100, 0.1));
```

Load browser entry scripts with `type="module"`; TypeScript bundler resolution may use different source import conventions.

<a id="dom-and-events"></a>
### DOM and Events

**Simplest Definition:** The DOM represents a document as objects; events report interactions and other browser activity.

**How to Explain in an Interview:**
> Browser events travel through capture, target, and bubble phases, which lets a parent handle interactions from many children through delegation. I distinguish preventDefault, which cancels a default action, from stopPropagation, which changes event traversal. Listeners also need a lifetime so removed screens do not retain unnecessary work. In Angular I normally use template bindings instead of manually querying the DOM, keeping rendering compatible with framework lifecycle and server-side rendering constraints.

**Real-World Analogy or Example:** A dismissible banner registers one click listener and removes it when the banner is destroyed.

**Implementation Details:** Independent browser HTML and JavaScript:

```html
<button id="dismiss" type="button">Dismiss</button>
<script type="module">
  const controller = new AbortController();
  document.querySelector('#dismiss').addEventListener('click', event => {
    event.currentTarget.hidden = true;
    controller.abort();
  }, { signal: controller.signal });
</script>
```

Do not assume `document` exists during server-side rendering.

<a id="typescript"></a>
## 1.4 TypeScript

**Simplest Definition:** TypeScript adds a static type system and development tooling to JavaScript.

**How to Explain in an Interview:**
> TypeScript helps me describe the data and contracts my application expects before it runs. It catches many incorrect calls and unsafe assumptions during development, while producing JavaScript for execution. Angular also uses those types to check templates. I favor strict mode and narrow unknown values at boundaries. The trade-off is maintaining useful types without overcomplicating simple code, and remembering that compile-time safety does not validate server responses or prevent every runtime failure.

**Real-World Analogy or Example:** A checkout function rejects a missing order ID during compilation rather than after a customer clicks Pay.

**Implementation Details:** Independent TypeScript:

```typescript
interface Order { id: string; total: number; }
function receipt(order: Order): string {
  return `${order.id}: ${order.total.toFixed(2)}`;
}
receipt({ id: 'A17', total: 42 });
```

Enable `strict` in `tsconfig.json`; incoming JSON still requires validation.

<a id="what-is-typescript"></a>
### What is TypeScript?

**Simplest Definition:** TypeScript is a JavaScript superset that checks types and emits JavaScript.

**How to Explain in an Interview:**
> I describe TypeScript as a development-time safety layer, not a different browser runtime. Existing JavaScript concepts such as closures, promises, and reference identity still apply. Types help editors offer reliable completion and make refactoring safer across a large Angular application. Most type annotations disappear during compilation, so a type assertion cannot repair bad data. I use it to express invariants clearly, while keeping runtime validation for data outside the application's trust boundary.

**Real-World Analogy or Example:** An API client accepts an unknown response, checks its shape, and only then treats it as a product.

**Implementation Details:** Independent TypeScript:

```typescript
function readName(value: unknown): string {
  if (typeof value !== 'object' || value === null ||
      !('name' in value) || typeof value.name !== 'string') {
    throw new Error('Invalid product');
  }
  return value.name;
}
```

`as Product` alone performs no equivalent runtime check.

<a id="type-annotations"></a>
### Type Annotations

**Simplest Definition:** Type annotations explicitly state the expected type of a variable, parameter, or result.

**How to Explain in an Interview:**
> I annotate public contracts, function parameters, and places where inference would be too broad or unclear. Return annotations on important functions prevent an accidental implementation change from silently changing the API. I avoid annotating every obvious local variable because redundant types make code noisier without adding protection. A useful annotation describes the actual domain, including absence and invalid states, rather than hiding uncertainty behind any. Runtime input checking remains a separate responsibility.

**Real-World Analogy or Example:** A shipping estimator accepts a weight in kilograms and returns either a quote or an unavailable result.

**Implementation Details:** Independent TypeScript:

```typescript
function shippingCost(weightKg: number): number | undefined {
  if (weightKg <= 0 || weightKg > 25) return undefined;
  return 5 + weightKg * 2;
}
const quote: number | undefined = shippingCost(3);
```

The `number` type does not itself enforce units, positivity, or finiteness.

<a id="type-inference"></a>
### Type Inference

**Simplest Definition:** Type inference derives types from initializers, context, and control flow.

**How to Explain in an Interview:**
> I let TypeScript infer straightforward local types because the initializer already communicates the intent. Context can also type callback parameters, so I do not have to repeat an array element's shape in every map call. I pay attention to literal widening and empty collections, where inference may not match the domain I intend. For stable public contracts I still prefer explicit types. The goal is readable safety, not either maximum annotation or zero annotation.

**Real-World Analogy or Example:** A list of numeric prices gives a mapping callback a numeric parameter automatically.

**Implementation Details:** Independent TypeScript:

```typescript
const prices = [10, 20, 30];
const discounted = prices.map(price => price * 0.9);
const request = { method: 'GET' } as const;
const selectedIds: string[] = [];
```

`as const` narrows literals and marks properties readonly at the type level; it does not deeply freeze runtime objects.

<a id="interfaces"></a>
### Interfaces

**Simplest Definition:** An interface names an object-shaped contract that values can satisfy structurally.

**How to Explain in an Interview:**
> I use interfaces to communicate the shape of entities and service contracts. TypeScript checks compatibility by structure rather than requiring an explicit declaration on every object. Interfaces can extend other interfaces and support declaration merging, which is useful in some library APIs. They do not exist at runtime, so Angular cannot inject an interface by itself; I need a class token or InjectionToken. I keep interfaces focused on the consumer's needs rather than copying an entire backend model.

**Real-World Analogy or Example:** An order summary only needs an ID and total, not all the internal warehouse fields.

**Implementation Details:** Independent TypeScript:

```typescript
interface OrderSummary {
  readonly id: string;
  total: number;
}
function formatOrder(order: OrderSummary): string {
  return `${order.id}: ${order.total}`;
}
```

Readonly is a compile-time restriction, not a runtime security boundary.

<a id="type-aliases"></a>
### Type Aliases

**Simplest Definition:** A type alias gives a reusable name to a type expression.

**How to Explain in an Interview:**
> I use a type alias when I need to name unions, tuples, mapped types, or an object shape. Unlike an interface, an alias is not reopened through declaration merging. For domain states, discriminated unions are especially useful because each state carries only the fields that are valid for it. Aliases disappear at runtime, so they cannot perform validation. I choose the construct that makes the contract clearest rather than imposing a rigid interface-versus-type rule.

**Real-World Analogy or Example:** A payment can be pending, successful with a receipt, or failed with a message.

**Implementation Details:** Independent TypeScript:

```typescript
type PaymentState =
  | { kind: 'pending' }
  | { kind: 'success'; receiptId: string }
  | { kind: 'failure'; message: string };
function statusText(state: PaymentState): string {
  return state.kind === 'success' ? state.receiptId : state.kind;
}
```

The discriminant enables narrowing without unsafe assertions.

<a id="union-and-intersection-types"></a>
### Union and Intersection Types

**Simplest Definition:** A union allows one of several types; an intersection requires all constituent type requirements.

**How to Explain in an Interview:**
> I think of a union as alternatives and an intersection as combined requirements. With a union I narrow the value before using members that are not common to every alternative. An intersection is useful for composing capabilities, such as adding timestamps to an entity. It does not merge runtime objects, and conflicting property types can create an impossible type. I use these tools to model valid states rather than adding optional properties until everything becomes ambiguous.

**Real-World Analogy or Example:** An entity ID may be a string or number, while an audited product must include both product and audit fields.

**Implementation Details:** Independent TypeScript:

```typescript
type Id = string | number;
type AuditedProduct = { name: string } & { updatedAt: Date };
function normalizedId(id: Id): string {
  return typeof id === 'number' ? id.toString() : id.trim();
}
const product: AuditedProduct = { name: 'Mug', updatedAt: new Date() };
```

An intersection cannot resolve incompatible definitions such as `id: string` and `id: number`.

<a id="classes-and-objects"></a>
### Classes and Objects

**Simplest Definition:** A class defines instance construction and behavior; an object is a runtime value with properties.

**How to Explain in an Interview:**
> I use classes when behavior and controlled state belong together, which fits Angular components and many services. A class exists at runtime, unlike an interface, and its methods normally live on its prototype. Plain objects are often better for API data and immutable view models. I do not assume JSON parsing constructs class instances or invokes constructors. The choice depends on whether I need behavior and invariants, not whether a value has several fields.

**Real-World Analogy or Example:** A cart model enforces valid quantities, while a network cart response is just data.

**Implementation Details:** Independent TypeScript:

```typescript
class Cart {
  private quantity = 0;
  add(count: number): void {
    if (!Number.isInteger(count) || count <= 0) throw new Error('Invalid quantity');
    this.quantity += count;
  }
  get itemCount(): number { return this.quantity; }
}
```

Validate parsed data before using it to construct domain objects.

<a id="access-modifiers"></a>
### Access Modifiers

**Simplest Definition:** Access modifiers restrict which TypeScript code can use a class member.

**How to Explain in an Interview:**
> Public members form the external API, protected members are available to subclasses, and private members are restricted to the declaring class by TypeScript. I minimize exposed state so callers cannot bypass invariants. TypeScript private is mainly compile-time enforcement, whereas JavaScript hash-private fields provide runtime privacy. Readonly limits assignment but does not deeply freeze referenced values. In Angular, members used by templates must also be accessible to template checking, so I do not mark template state private.

**Real-World Analogy or Example:** A wallet exposes a deposit operation but does not allow arbitrary assignment to its balance.

**Implementation Details:** Independent TypeScript:

```typescript
class Wallet {
  #balance = 0;
  public deposit(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Invalid deposit');
    this.#balance += amount;
  }
  get balance(): number { return this.#balance; }
}
```

Hash-private syntax requires a compatible compilation target/toolchain.

<a id="generics"></a>
### Generics

**Simplest Definition:** Generics express reusable type relationships without discarding the specific types involved.

**How to Explain in an Interview:**
> I use generics when the input and output types are related but should not be fixed to one domain model. A generic function preserves the caller's type information, unlike any, which turns checking off. Constraints specify the minimum structure an operation needs. I avoid adding type parameters that do not connect meaningful positions because they add ceremony without value. Generic types also disappear at runtime, so a generic HTTP call does not validate its response.

**Real-World Analogy or Example:** A reusable helper finds an entity by ID and preserves whether the result is a product or customer.

**Implementation Details:** Independent TypeScript:

```typescript
function byId<T extends { id: string }>(
  items: readonly T[], id: string
): T | undefined {
  return items.find(item => item.id === id);
}
const product = byId([{ id: 'p1', price: 12 }], 'p1');
```

The result can still be undefined, even with a perfectly valid generic constraint.

<a id="enums"></a>
### Enums

**Simplest Definition:** Enums define named constants and, unlike most TypeScript types, usually create a runtime object.

**How to Explain in an Interview:**
> Enums provide a named set of values for concepts such as order status. String enums are easier to inspect in logs than implicit numeric values, while numeric enums also have reverse mappings. For many frontend contracts I prefer a string-literal union or an as-const object, which integrates naturally with JSON. I choose based on runtime needs and interoperability, not habit. An enum declaration still does not guarantee that a server sends only valid values.

**Real-World Analogy or Example:** A fulfillment screen distinguishes packed and shipped orders without scattered magic strings.

**Implementation Details:** Independent TypeScript:

```typescript
enum OrderStatus {
  Packed = 'packed',
  Shipped = 'shipped'
}
const status: OrderStatus = OrderStatus.Packed;
type ApiStatus = 'packed' | 'shipped'; // Alternative contract, not the same declaration.
```

Avoid publishing const-enum assumptions across incompatible library compilation pipelines.

<a id="decorators"></a>
### Decorators

**Simplest Definition:** Decorators attach declarative behavior or metadata to classes and supported class members.

**How to Explain in an Interview:**
> In Angular, decorators such as Component and Injectable describe how a class participates in the framework. The compiler uses component metadata to connect a class with its selector, template, and dependencies. I distinguish Angular's decorator toolchain from general JavaScript decorator proposals because supported signatures and semantics depend on configuration. A decorator is not simply a comment or a type annotation. I use Angular's documented APIs rather than introducing custom decorators where ordinary composition would be clearer.

**Real-World Analogy or Example:** Component metadata identifies a class as the view responsible for a reusable greeting.

**Implementation Details:** Independent Angular component:

```typescript
import { Component } from '@angular/core';
@Component({
  selector: 'app-greeting',
  standalone: true,
  template: '<h1>Hello</h1>'
})
export class Greeting {}
```

Use the Angular CLI's compatible TypeScript and compiler configuration; do not copy unrelated decorator settings blindly.

<a id="optional-properties"></a>
### Optional Properties

**Simplest Definition:** An optional property may be absent from an object and must be handled accordingly when read.

**How to Explain in an Interview:**
> I mark a property optional when absence is a real part of the domain, not merely to silence a compiler error. Reading it can produce undefined, so I narrow it or provide an appropriate fallback. Optional chaining protects a property access from nullish receivers, while nullish coalescing supplies a fallback without replacing valid zero or empty-string values. I also distinguish an omitted property from one explicitly set to undefined, especially when exactOptionalPropertyTypes or patch APIs make that difference meaningful.

**Real-World Analogy or Example:** A customer's apartment number is optional, but the street address is required.

**Implementation Details:** Independent TypeScript:

```typescript
interface Address { street: string; apartment?: string; }
function addressLine(address: Address): string {
  return address.apartment
    ? `${address.street}, Apt ${address.apartment}`
    : address.street;
}
```

Optional does not automatically include null; model null explicitly if the API can return it.

<a id="utility-types"></a>
### Utility Types

**Simplest Definition:** Utility types derive related compile-time types from existing ones.

**How to Explain in an Interview:**
> I use utility types to avoid repeating a model's fields when defining views or update contracts. Pick selects fields, Omit removes them, Partial makes properties optional, and Readonly prevents assignment through that type. These are shallow compile-time transformations, not runtime operations. Partial is convenient but can permit invalid business updates, so I often combine it with Pick or define a dedicated command. The type should match the operation rather than expose the entire entity by default.

**Real-World Analogy or Example:** A profile form may update a display name but must not accept a replacement user ID.

**Implementation Details:** Independent TypeScript:

```typescript
interface User { id: string; name: string; email: string; }
type ProfilePatch = Partial<Pick<User, 'name' | 'email'>>;
type UserSummary = Readonly<Pick<User, 'id' | 'name'>>;
const patch: ProfilePatch = { name: 'Ada' };
```

The server must independently enforce allowed fields and authorization.

<a id="typescript-vs-javascript"></a>
### TypeScript vs JavaScript

**Simplest Definition:** JavaScript executes application behavior; TypeScript checks an extended source language before JavaScript executes.

**How to Explain in an Interview:**
> Both ultimately follow JavaScript runtime semantics, so TypeScript does not make a slow algorithm faster or prevent a network failure. Its advantage is earlier feedback, stronger editor support, and safer changes across contracts and templates. JavaScript has less build setup and can be appropriate for small scripts. For an Angular team I prefer strict TypeScript because the application already has a build pipeline and shared models benefit from checking. External data still needs runtime validation in either language.

**Real-World Analogy or Example:** Renaming a product field can produce compiler errors across affected components instead of becoming scattered runtime bugs.

**Implementation Details:** Independent TypeScript compared with emitted JavaScript:

```typescript
// TypeScript source:
function double(value: number): number { return value * 2; }
```

```javascript
// Corresponding JavaScript behavior:
function double(value) { return value * 2; }
```

| Concern | JavaScript | TypeScript |
|---|---|---|
| Browser execution | Native language | Compile to JavaScript |
| Static contracts | Optional external checking/JSDoc | Built-in type syntax and checking |
| Runtime JSON validation | Explicit checks needed | Explicit checks still needed |
| Type-only declarations | Not native runtime constructs | Usually erased |
