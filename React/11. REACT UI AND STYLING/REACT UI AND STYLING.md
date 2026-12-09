Notes are prepared by Harshal Dhake

<pre>
<a href="#r11">11. REACT UI AND STYLING</a>
│   │
│   ├── <a href="#r11-css">11.1 CSS Approaches</a>
│   │   ├── <a href="#r11-plain">Plain CSS</a>
│   │   ├── <a href="#r11-modules">CSS Modules</a>
│   │   ├── <a href="#r11-scss">SCSS</a>
│   │   ├── <a href="#r11-cssjs">CSS-in-JS</a>
│   │   └── <a href="#r11-styled">Styled Components</a>
│   │
│   ├── <a href="#r11-libraries">11.2 UI Libraries</a>
│   │   ├── <a href="#r11-mui">Material UI (MUI)</a>
│   │   ├── <a href="#r11-ant">Ant Design</a>
│   │   ├── <a href="#r11-chakra">Chakra UI</a>
│   │   ├── <a href="#r11-mantine">Mantine</a>
│   │   └── <a href="#r11-shadcn">shadcn/ui</a>
│   │
│   ├── <a href="#r11-tailwind">11.3 Tailwind CSS</a>
│   │   ├── <a href="#r11-utilities">Utility Classes</a>
│   │   ├── <a href="#r11-responsive">Responsive Design</a>
│   │   ├── <a href="#r11-theme">Theme Configuration</a>
│   │   ├── <a href="#r11-dark">Dark Mode</a>
│   │   └── <a href="#r11-patterns">Reusable UI Patterns</a>
│   │
│   └── <a href="#r11-advanced">11.4 Advanced UI</a>
│       ├── <a href="#r11-responsive-components">Responsive Components</a>
│       ├── <a href="#r11-a11y">Accessibility (a11y)</a>
│       ├── <a href="#r11-dialogs">Modals and Dialogs</a>
│       ├── <a href="#r11-tables">Tables and Pagination</a>
│       ├── <a href="#r11-drag">Drag and Drop</a>
│       ├── <a href="#r11-animation">Animations</a>
│       └── <a href="#r11-design">Design Systems</a>
│
</pre>

Examples target React 19, TypeScript 5 with strict checking, and evergreen browsers. Library-specific versions are stated below. Each example is independent; snippets illustrate a technique, not a complete application.

<a id="r11"></a>
# 11. REACT UI AND STYLING

**Simplest Definition:** React UI combines semantic components, visual styles, and interactive behavior into usable screens.

**How to Explain in an Interview:** I treat UI work as more than making a component look correct in a screenshot. React describes the structure and state, CSS handles presentation, and native HTML provides many interaction and accessibility guarantees. I choose styling tools based on team conventions, delivery constraints, and theming needs. I also test keyboard use, responsive layouts, loading states, and error states. A polished interface should remain understandable when content grows, the network fails, or the user cannot use a mouse.

**Real-World Analogy or Example:** A station needs clear signs, accessible entrances, and working doors, not just attractive paint.

**Implementation Details:** A semantic, resilient status panel:

```tsx
type PanelProps = { loading: boolean; error?: string };
export function ResultsPanel({ loading, error }: PanelProps) {
  return (
    <section aria-labelledby="results-title" aria-busy={loading}>
      <h2 id="results-title">Search results</h2>
      <p role="status">{loading ? "Searching…" : "Search complete."}</p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
```

Give repeated panel instances unique IDs, for example with `useId`. Do not communicate errors through color alone.

---

<a id="r11-css"></a>
## 11.1 CSS Approaches

**Simplest Definition:** CSS approaches organize how styles are authored, scoped, reused, and delivered.

**How to Explain in an Interview:** I distinguish the CSS language from the tooling used to produce it. Plain CSS is native and cheap to deliver, modules isolate names at build time, preprocessors add authoring conveniences, and CSS-in-JS can connect styles to component props. None automatically solves specificity, accessibility, or design consistency. I generally start with the simplest option that supports the project, share tokens across approaches, and evaluate runtime styling overhead and server rendering compatibility before adding another styling dependency.

**Real-World Analogy or Example:** Different storage systems organize the same clothes; the right choice depends on the household.

**Implementation Details:** Shared native tokens work across styling tools:

```css
/* tokens.css: import once at the application entry. */
:root {
  --surface: #ffffff;
  --ink: #172033;
  --space-control: 0.75rem;
}
.control {
  padding: var(--space-control);
  color: var(--ink);
  background: var(--surface);
}
.control:focus-visible { outline: 3px solid #005fcc; }
```

Decide global reset ownership and cascade order explicitly; mixing tools without that agreement causes overrides.

<a id="r11-plain"></a>
### Plain CSS

**Simplest Definition:** Plain CSS styles HTML using browser-native selectors, declarations, and cascade rules.

**How to Explain in an Interview:** Plain CSS is often sufficient for a React application because React ultimately renders ordinary DOM elements. I import a stylesheet through the build tool and assign class names with className. The important considerations are global scope, selector specificity, and source order. I use predictable naming or cascade layers to avoid accidental collisions, keep selectors shallow, and prefer CSS variables for themes. It avoids a styling runtime, although maintaining consistent conventions becomes more important as the team grows.

**Real-World Analogy or Example:** Global CSS resembles shared street signs: naming must prevent one neighborhood confusing another.

**Implementation Details:** Namespaced component styling:

```tsx
import "./Notice.css";
export function Notice() {
  return <aside className="notice" aria-label="Delivery information">
    Delivery takes three working days.
  </aside>;
}
```

```css
/* Notice.css */
.notice {
  border-inline-start: 0.25rem solid #005fcc;
  padding: 1rem;
  max-inline-size: 65ch;
}
```

Stylesheet imports are supported by the bundler, not TypeScript alone. Avoid broad selectors such as `aside *`.

<a id="r11-modules"></a>
### CSS Modules

**Simplest Definition:** CSS Modules transform local class names into unique generated names during the build.

**How to Explain in an Interview:** CSS Modules let me colocate styles with a component while retaining ordinary CSS syntax. Importing the module returns a mapping from source names to generated class names, so two components can both define a title class without colliding. They do not create a shadow DOM, and inherited styles or global rules can still affect descendants. I use modules for component boundaries and shared variables for design tokens. This gives predictable scoping without generating styles during every browser render.

**Real-World Analogy or Example:** Two offices can each have a room called Reception because their addresses differ.

**Implementation Details:** Build-time local class mapping:

```tsx
import styles from "./Card.module.css";
export function Card({ title }: { title: string }) {
  return <article className={styles.card}><h2>{title}</h2></article>;
}
```

```css
/* Card.module.css */
.card {
  padding: 1rem;
  border: 1px solid #667085;
  border-radius: 0.5rem;
}
```

The bundler needs module support and TypeScript CSS-module declarations; Vite templates commonly supply them.

<a id="r11-scss"></a>
### SCSS

**Simplest Definition:** SCSS extends CSS authoring with features such as variables, mixins, and module imports, then compiles to CSS.

**How to Explain in an Interview:** SCSS is a build-time authoring tool rather than a React feature or browser runtime. I use its module system and mixins when repeated style logic is genuinely useful. Sass variables are resolved during compilation, whereas CSS custom properties remain available for runtime theming. Deep nesting can generate overly specific selectors, so I keep nesting shallow and inspect the output when styles grow. Modern CSS overlaps with some Sass features, so adding Sass should solve a concrete maintainability problem.

**Real-World Analogy or Example:** A sewing pattern generates finished clothes; the browser receives the clothes, not the pattern.

**Implementation Details:** Dart Sass module syntax, requiring an existing Sass-enabled build:

```scss
/* _focus.scss */
@mixin ring {
  &:focus-visible {
    outline: 3px solid #005fcc;
    outline-offset: 3px;
  }
}
```

```scss
/* Toolbar.scss */
@use "./focus";
.toolbar-button {
  @include focus.ring;
  padding: 0.75rem;
}
```

Prefer `@use` over deprecated Sass `@import`. A `.module.scss` file can combine SCSS with CSS Module scoping.

<a id="r11-cssjs"></a>
### CSS-in-JS

**Simplest Definition:** CSS-in-JS authors styles through JavaScript or TypeScript, often alongside components.

**How to Explain in an Interview:** CSS-in-JS is a family of techniques rather than one implementation. Some libraries generate styles at runtime, while others extract CSS during the build. It can express themes and prop-driven variants naturally, but runtime versions add bundle and style-generation costs and need deliberate server-rendering integration. I avoid creating styled definitions inside render and prefer finite variants over unbounded style values. For continuously changing values, a CSS custom property or inline style can prevent generating thousands of unique rules.

**Real-World Analogy or Example:** A tailor can make a new outfit for every measurement, but adjustable straps are cheaper for continuous changes.

**Implementation Details:** Emotion 11 example; style definition remains outside rendering:

```tsx
import styled from "@emotion/styled";
const Badge = styled.span<{ tone: "info" | "warning" }>`
  padding: 0.25rem 0.5rem;
  color: #172033;
  background: ${({ tone }) => tone === "info" ? "#dbeafe" : "#fef3c7"};
`;
export function ShippingBadge() {
  return <Badge tone="warning">Delayed shipment</Badge>;
}
```

Use the framework's Emotion SSR integration where applicable; color is supplemented by meaningful text.

<a id="r11-styled"></a>
### Styled Components

**Simplest Definition:** Styled-components creates React components with attached, scoped CSS using tagged template literals.

**How to Explain in an Interview:** Styled-components connects a component's appearance to its props and theme while generating class names automatically. I define styled components at module scope so their identity stays stable between renders. Transient props prefixed with a dollar sign let me control styling without forwarding invalid attributes to the DOM. I still preserve native button semantics and visible focus. Runtime styling and server style collection require attention, especially in frameworks with streaming, so I use the integration recommended for the exact library version.

**Real-World Analogy or Example:** A reusable uniform changes its trim for each role without changing the person wearing it.

**Implementation Details:** Styled-components 6 with transient styling props:

```tsx
import styled from "styled-components";
const Action = styled.button<{ $danger?: boolean }>`
  color: white;
  background: ${({ $danger }) => $danger ? "#991b1b" : "#174ea6"};
  padding: 0.75rem 1rem;
  &:focus-visible { outline: 3px solid #111; outline-offset: 3px; }
`;
export function DeleteAction({ onDelete }: { onDelete: () => void }) {
  return <Action type="button" $danger onClick={onDelete}>Delete draft</Action>;
}
```

Do not use a clickable styled `div` in place of a button. Confirm before irreversible actions.

---

<a id="r11-libraries"></a>
## 11.2 UI Libraries

**Simplest Definition:** UI libraries provide reusable controls, styling conventions, and sometimes complex interaction behavior.

**How to Explain in an Interview:** I evaluate a UI library by the problems it removes, not just its demo appearance. Important criteria include keyboard behavior, accessibility documentation, localization, theming, bundle impact, licensing, and server-rendering support. A component library speeds delivery but does not make the entire application accessible automatically. I prefer a small application wrapper around common controls so product conventions remain consistent and future migrations have a boundary. I also test our actual composed screens because labels and state management remain our responsibility.

**Real-World Analogy or Example:** Prefabricated doors save construction time, but the building still needs correctly placed exits.

**Implementation Details:** A native wrapper establishes a replaceable application contract:

```tsx
import type { ComponentPropsWithoutRef } from "react";
type AppButtonProps = ComponentPropsWithoutRef<"button"> & { busy?: boolean };
export function AppButton({ busy = false, children, disabled, ...props }: AppButtonProps) {
  return <button {...props} type={props.type ?? "button"}
    disabled={disabled || busy} aria-busy={busy}>
    {busy ? "Working…" : children}
  </button>;
}
```

Disabling a submit button is not a substitute for server-side duplicate-submission protection.

<a id="r11-mui"></a>
### Material UI (MUI)

**Simplest Definition:** MUI supplies React components implementing Material Design and a configurable theme system.

**How to Explain in an Interview:** MUI is useful when a team wants a comprehensive component set with consistent interactions and a strong theme API. I configure shared typography, spacing, and palette choices centrally, then use component props or the sx prop for local adjustments. I avoid depending on generated internal class names because they are not stable styling contracts. Its default Emotion styling needs framework-specific SSR configuration. Components provide useful accessibility foundations, but I still supply labels, error descriptions, and appropriate application behavior.

**Real-World Analogy or Example:** MUI is a coordinated furniture catalog whose colors and sizes can be customized centrally.

**Implementation Details:** MUI 7; Emotion peer dependencies assumed:

```tsx
import { createTheme, ThemeProvider, Button, CssBaseline } from "@mui/material";
const theme = createTheme({ palette: { primary: { main: "#174ea6" } } });
export function MuiExample() {
  return <ThemeProvider theme={theme}>
    <CssBaseline />
    <Button variant="contained" type="button" onClick={() => window.print()}>
      Print receipt
    </Button>
  </ThemeProvider>;
}
```

For Next.js, use the matching MUI App Router cache provider rather than copying an older Pages Router setup.

<a id="r11-ant"></a>
### Ant Design

**Simplest Definition:** Ant Design is a React UI library commonly used for data-heavy business applications.

**How to Explain in an Interview:** Ant Design gives enterprise applications coordinated forms, navigation, tables, and feedback controls. I use its token-based theme configuration instead of scattering overrides across generated selectors. Its Form component can manage field validation and values, so I avoid simultaneously creating a second competing form state model. Complex widgets still need usability testing with keyboard and assistive technology. I also check localization, date-library conventions, and server-rendered style handling because those integration details often matter more than rendering a basic button.

**Real-World Analogy or Example:** An office suite supplies coordinated desks and filing cabinets for administrative workflows.

**Implementation Details:** Ant Design 5 form validation:

```tsx
import { ConfigProvider, Form, Input, Button } from "antd";
export function ContactForm({ onSave }: { onSave: (v: { email: string }) => void }) {
  return <ConfigProvider theme={{ token: { colorPrimary: "#174ea6" } }}>
    <Form<{ email: string }> layout="vertical" onFinish={onSave}>
      <Form.Item name="email" label="Email"
        rules={[{ required: true }, { type: "email" }]}>
        <Input autoComplete="email" />
      </Form.Item>
      <Button htmlType="submit" type="primary">Save contact</Button>
    </Form>
  </ConfigProvider>;
}
```

Client rules improve feedback; validate the same data at the server trust boundary.

<a id="r11-chakra"></a>
### Chakra UI

**Simplest Definition:** Chakra UI provides composable React components with a theme-aware styling system.

**How to Explain in an Interview:** Chakra makes it convenient to assemble interfaces with semantic components and token-driven style props. I separate layout decisions from business logic and use shared recipes when a visual pattern repeats. Version matters: Chakra three changed provider setup and several component APIs compared with Chakra two. Copying an older example can therefore fail even when the JSX looks plausible. I rely on native semantics, meaningful labels, and focus testing rather than assuming a library completely handles application accessibility.

**Real-World Analogy or Example:** Modular building blocks share standard connectors but require the correct generation of connectors.

**Implementation Details:** Chakra UI 3 provider API:

```tsx
import { ChakraProvider, defaultSystem, Button, Stack } from "@chakra-ui/react";
export function ChakraExample() {
  return <ChakraProvider value={defaultSystem}>
    <Stack gap="4">
      <p>Download your transaction history.</p>
      <Button type="button" onClick={() => window.print()}>Print history</Button>
    </Stack>
  </ChakraProvider>;
}
```

Do not substitute Chakra 2's `theme` provider prop into this example. Follow Chakra 3's documented color-mode integration for themed applications.

<a id="r11-mantine"></a>
### Mantine

**Simplest Definition:** Mantine offers React components, hooks, and theme utilities for building application interfaces.

**How to Explain in an Interview:** Mantine combines a broad component collection with useful interaction hooks, making it attractive for product interfaces that need consistent controls quickly. I place its provider at a deliberate application boundary and load its required styles once. I use documented Styles API hooks or theme overrides rather than unstable DOM assumptions. Accessibility still depends on composition: an input needs a label, a dialog needs a title, and errors need understandable text. I check the installed major version before borrowing examples.

**Real-World Analogy or Example:** A well-equipped workshop provides tools and jigs, but the builder still follows safe assembly practices.

**Implementation Details:** Mantine 7 API and required core stylesheet:

```tsx
import "@mantine/core/styles.css";
import { MantineProvider, TextInput } from "@mantine/core";
export function MantineExample() {
  return <MantineProvider>
    <TextInput label="Work email" type="email" autoComplete="email"
      description="Used only for account notifications." required />
  </MantineProvider>;
}
```

This uncontrolled input still needs form submission and server validation in a complete application; `required` is not authorization.

<a id="r11-shadcn"></a>
### shadcn/ui

**Simplest Definition:** shadcn/ui distributes editable component source that becomes part of your application.

**How to Explain in an Interview:** shadcn/ui differs from a conventional opaque component package because I own the generated component files. That makes customization straightforward, but it also means upstream improvements do not automatically update my copied code. Many components build on accessible primitives, while Tailwind handles their appearance. I review changes before integrating updates and retain focus and keyboard behavior when customizing. I also inspect which registry and primitive implementation a project uses, because generated APIs and dependencies can differ between templates and versions.

**Real-World Analogy or Example:** Buying a house plan gives renovation freedom but makes maintenance your responsibility.

**Implementation Details:** Assumes the Radix-based Dialog and Button sources are already generated at these aliases:

```tsx
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, DialogContent, DialogTitle,
  DialogDescription } from "@/components/ui/dialog";
export function HelpDialog() {
  return <Dialog>
    <DialogTrigger asChild><Button>Shipping help</Button></DialogTrigger>
    <DialogContent>
      <DialogTitle>Shipping policy</DialogTitle>
      <DialogDescription>Standard delivery takes three working days.</DialogDescription>
    </DialogContent>
  </Dialog>;
}
```

Keep the generated accessible close control. Do not mix Radix `asChild` examples with a different primitive's API.

---

<a id="r11-tailwind"></a>
## 11.3 Tailwind CSS

**Simplest Definition:** Tailwind generates CSS utilities that are composed directly in markup.

**How to Explain in an Interview:** Tailwind lets me style components using a constrained vocabulary of utilities instead of inventing a class for every small rule. It works best when design tokens and reusable component boundaries prevent uncontrolled repetition. Its scanner needs recognizable class names, so dynamically constructing fragments can omit required CSS. Version four uses a CSS-first configuration model, while version three commonly uses a JavaScript configuration file and explicit content paths. I choose examples for the installed version rather than combining incompatible setup instructions.

**Real-World Analogy or Example:** A standardized set of building bricks replaces individually carving each piece.

**Implementation Details:** Tailwind 4 CSS entry; existing framework integration assumed:

```css
/* app.css — Tailwind 4 */
@import "tailwindcss";
@theme {
  --color-brand-700: #174ea6;
}
```

```tsx
export function DownloadLink() {
  return <a href="/guide.pdf" className="rounded bg-brand-700 px-4 py-3 text-white
    focus-visible:outline-2 focus-visible:outline-offset-4">
    Download guide (PDF)
  </a>;
}
```

Tailwind 3 instead uses its three `@tailwind` directives and `tailwind.config` content/theme configuration.

<a id="r11-utilities"></a>
### Utility Classes

**Simplest Definition:** A utility class applies a small, focused styling rule such as padding or text color.

**How to Explain in an Interview:** Utility classes make styling decisions visible next to the element they affect. I compose layout, spacing, typography, and interaction variants while keeping actual semantics in HTML. The main pitfall is generating class names from arbitrary runtime fragments because Tailwind scans source text rather than executing the application. I map finite variants to complete literal strings instead. I also avoid conflicting utilities in the same component API, because class attribute order does not reliably decide which generated CSS rule wins.

**Real-World Analogy or Example:** Labeled switches each control one light; a clear switch panel is better than hidden wiring.

**Implementation Details:** Scanner-safe finite variants:

```tsx
const tones = {
  success: "bg-green-100 text-green-950",
  error: "bg-red-100 text-red-950",
} as const;
export function Status({ tone, text }: {
  tone: keyof typeof tones; text: string;
}) {
  return <span className={`rounded px-2 py-1 font-medium ${tones[tone]}`}>
    {text}
  </span>;
}
```

Do not replace the mapping with `` `bg-${color}-100` ``. Text describes status independently of its color.

<a id="r11-responsive"></a>
### Responsive Design

**Simplest Definition:** Responsive design adapts presentation to available space and user capabilities.

**How to Explain in an Interview:** Tailwind responsive variants apply styles at configured minimum widths, so unprefixed utilities define the mobile baseline. I start with content order that works on a narrow screen, then add columns and spacing when space allows. Breakpoints should reflect layout pressure rather than particular phone models. I also account for zoom, long translations, and reduced motion. Hiding content on mobile is not always an acceptable solution, especially when it removes functionality or creates confusing differences for keyboard and screen-reader users.

**Real-World Analogy or Example:** A shop rearranges shelves for a smaller room without removing the checkout counter.

**Implementation Details:** Mobile-first layout, valid for Tailwind 3 and 4:

```tsx
export function AccountLayout() {
  return <div className="grid gap-6 p-4 md:grid-cols-[16rem_minmax(0,1fr)]">
    <nav aria-label="Account">
      <a className="underline" href="/account/orders">Orders</a>
    </nav>
    <main className="min-w-0">
      <h1 className="text-2xl md:text-3xl">Account overview</h1>
    </main>
  </div>;
}
```

`minmax(0,1fr)` and `min-w-0` prevent wide descendants from forcing the grid beyond its container.

<a id="r11-theme"></a>
### Theme Configuration

**Simplest Definition:** Theme configuration defines reusable visual tokens such as colors, spacing, and breakpoints.

**How to Explain in an Interview:** A theme turns repeated raw values into a shared design vocabulary. I define tokens with product meaning and use those tokens consistently across components rather than scattering arbitrary colors. In Tailwind four, the theme directive exposes CSS variables that generate corresponding utilities. Tailwind three typically extends theme values in a JavaScript config file. I distinguish build-time theme configuration from runtime CSS-variable changes, and I check contrast for actual foreground and background pairs rather than assuming a named brand color is accessible.

**Real-World Analogy or Example:** A paint specification ensures every contractor uses the same approved shade.

**Implementation Details:** Tailwind 4 token namespace:

```css
@import "tailwindcss";
@theme {
  --color-action-700: #174ea6;
  --font-display: "Inter", system-ui, sans-serif;
  --breakpoint-wide: 80rem;
}
```

```tsx
export function ThemeHeading() {
  return <h1 className="font-display text-action-700 wide:text-4xl">
    Billing settings
  </h1>;
}
```

Tailwind 3 equivalents belong under `theme.extend.colors`, `fontFamily`, and `screens`; do not assume `@theme` works there.

<a id="r11-dark"></a>
### Dark Mode

**Simplest Definition:** Dark mode supplies an alternative color scheme suited to darker backgrounds.

**How to Explain in an Interview:** Dark mode requires coordinated surface, text, border, focus, and illustration choices rather than simply inverting colors. I decide whether the application follows system preference, a saved user preference, or both. Tailwind's dark variant can use media queries or an explicit selector, depending on configuration. A selector-based preference should be applied before first paint when possible to avoid flashing. I test contrast and native form controls in both modes and never rely on theme preference as a security-sensitive setting.

**Real-World Analogy or Example:** Night lighting changes the whole room's lighting plan, not just the wall paint.

**Implementation Details:** Tailwind 4 selector-based configuration and a client control:

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));
:root { color-scheme: light; }
:root.dark { color-scheme: dark; }
```

```tsx
export function DarkToggle() {
  return <button type="button"
    className="bg-white p-3 text-slate-950 dark:bg-slate-950 dark:text-white"
    onClick={() => document.documentElement.classList.toggle("dark")}>
    Toggle dark appearance
  </button>;
}
```

This demo does not persist preference. Tailwind 3 uses `darkMode: "class"` in configuration.

<a id="r11-patterns"></a>
### Reusable UI Patterns

**Simplest Definition:** Reusable UI patterns package repeated appearance and behavior behind a clear component interface.

**How to Explain in an Interview:** I extract a UI pattern when repeated markup represents the same concept, not merely because two elements share a few utilities. A useful component exposes semantic choices such as destructive or secondary rather than every possible CSS value. I preserve native element props and make loading, disabled, focus, and error behavior explicit. Too many boolean props create impossible combinations, so finite variants are usually clearer. Shared components also become an efficient place to improve accessibility and consistency across the application.

**Real-World Analogy or Example:** A standard order form reuses a complete workflow rather than just the same paper color.

**Implementation Details:** Typed button variants without a class-merging dependency:

```tsx
import type { ComponentPropsWithoutRef } from "react";
const variants = {
  primary: "bg-blue-800 text-white",
  secondary: "border border-slate-600 bg-white text-slate-950",
};
type Props = Omit<ComponentPropsWithoutRef<"button">, "className"> & {
  variant?: keyof typeof variants;
};
export function Button({ variant = "primary", type = "button", ...props }: Props) {
  return <button {...props} type={type}
    className={`rounded px-4 py-3 focus-visible:outline-2 disabled:opacity-60 ${variants[variant]}`} />;
}
```

Consumers must supply an accessible name, normally through visible children.

---

<a id="r11-advanced"></a>
## 11.4 Advanced UI

**Simplest Definition:** Advanced UI coordinates complex interactions while preserving accessibility, responsiveness, and predictable state.

**How to Explain in an Interview:** Complex UI becomes manageable when I model user-visible states explicitly and choose the right semantic primitives. A dialog, paginated table, or drag interaction needs more than visual polish: it must handle focus, keyboard alternatives, empty data, cancellation, and errors. I avoid accumulating unrelated booleans that permit contradictory states. I test state transitions with realistic content and assistive technology, then profile actual bottlenecks before optimizing. Good abstractions reduce the number of cases each individual component has to understand.

**Real-World Analogy or Example:** An elevator controller tracks valid states rather than independently toggling doors and movement.

**Implementation Details:** A state model disallows simultaneous loading and ready data:

```tsx
type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; count: number };
export function Summary({ view }: { view: View }) {
  switch (view.kind) {
    case "loading": return <p role="status">Loading orders…</p>;
    case "error": return <p role="alert">{view.message}</p>;
    case "ready": return <p>{view.count} orders found.</p>;
  }
}
```

Validate network data before constructing the ready state.

<a id="r11-responsive-components"></a>
### Responsive Components

**Simplest Definition:** Responsive components adapt to the space their parent gives them, not only the viewport.

**How to Explain in an Interview:** A reusable card can appear in a full-width page or a narrow sidebar, so viewport breakpoints alone may not describe its actual space. I use intrinsic sizing, wrapping, and container queries when component-local adaptation is needed. CSS is preferable to JavaScript width listeners for presentation because it avoids extra state and hydration disagreements. If behavior genuinely depends on size, I use an observer with cleanup. I preserve reading order and test long content, zoom, and small embedding containers.

**Real-World Analogy or Example:** A folding table adapts to its own room, not the total size of the building.

**Implementation Details:** Native container queries:

```tsx
export function ProfileCard() {
  return <div className="profile-container">
    <article className="profile-card">
      <img src="/avatar.png" alt="" width={64} height={64} />
      <h2>Sam Rivera</h2>
    </article>
  </div>;
}
```

```css
.profile-container { container-type: inline-size; }
.profile-card { display: grid; gap: 1rem; }
@container (min-width: 24rem) {
  .profile-card { grid-template-columns: auto 1fr; align-items: center; }
}
```

The image is decorative because the adjacent heading identifies the person.

<a id="r11-a11y"></a>
### Accessibility (a11y)

**Simplest Definition:** Accessibility makes interfaces usable by people with different sensory, motor, and cognitive abilities.

**How to Explain in an Interview:** I build accessibility into component structure rather than adding ARIA at the end. Native buttons, links, labels, and headings provide useful semantics and keyboard behavior with less code. ARIA can describe relationships but does not implement interaction automatically. I check accessible names, visible focus, contrast, error messages, and meaningful reading order. Automated checks catch some mistakes, but keyboard testing and screen-reader checks remain necessary. A good accessible design also helps users on small screens, slow networks, or temporary injuries.

**Real-World Analogy or Example:** A labeled elevator button is usable without interpreting its color or guessing its position.

**Implementation Details:** Unique IDs and associated validation messages:

```tsx
import { useId } from "react";
export function EmailField({ error }: { error?: string }) {
  const id = useId();
  return <div>
    <label htmlFor={id}>Email address</label>
    <input id={id} name="email" type="email" autoComplete="email"
      aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
    {error && <p id={`${id}-error`}>{error}</p>}
  </div>;
}
```

A placeholder is not a label. On failed submission, focus the error summary or first invalid input appropriately.

<a id="r11-dialogs"></a>
### Modals and Dialogs

**Simplest Definition:** A modal dialog temporarily makes the rest of the page unavailable while the user completes a focused task.

**How to Explain in an Interview:** A modal must manage interaction, not merely draw a backdrop. I need an accessible title, initial focus, keyboard dismissal, containment of focus, and restoration to the opener. The native dialog element provides useful modal behavior through showModal, unlike simply setting its open attribute. I avoid closing on arbitrary inner clicks and make destructive choices explicit. For complex dialogs, a tested primitive reduces edge cases, but I still test content overflow, nested workflows, and what happens when the original trigger disappears.

**Real-World Analogy or Example:** A service counter pauses the general queue while one customer confirms an important request.

**Implementation Details:** Native dialog with browser-managed Escape handling:

```tsx
import { useId, useRef } from "react";
export function ConfirmDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  return <>
    <button type="button" onClick={() => {
      if (!ref.current?.open) ref.current?.showModal();
    }}>Review cancellation</button>
    <dialog ref={ref} aria-labelledby={title}>
      <h2 id={title}>Cancel this draft?</h2>
      <p>No published data will change.</p>
      <form method="dialog"><button autoFocus>Keep editing</button></form>
    </dialog>
  </>;
}
```

Check focus restoration in target browsers; handle it explicitly when the opener unmounts.

<a id="r11-tables"></a>
### Tables and Pagination

**Simplest Definition:** Tables express row-column relationships; pagination limits the amount of data displayed at once.

**How to Explain in an Interview:** I use a real HTML table when users need relationships between columns and rows, including a caption and header scopes. Pagination can be client-side for small bounded datasets or server-side for large collections. Client pagination does not reduce downloaded data. Server pagination needs stable ordering, loading feedback, and a strategy for records changing between requests; cursors often handle that better than offsets. I also reset or clamp the current page when filtering changes so users do not land on an unexplained empty page.

**Real-World Analogy or Example:** A ledger has labeled columns, while numbered volumes keep each physical book manageable.

**Implementation Details:** Bounded client pagination with page clamping:

```tsx
import { useState } from "react";
type Order = { id: string; total: string };
export function Orders({ rows }: { rows: Order[] }) {
  const [page, setPage] = useState(0);
  const last = Math.max(0, Math.ceil(rows.length / 10) - 1);
  const current = Math.min(page, last);
  return <>
    <table><caption>Orders</caption>
      <thead><tr><th scope="col">Order</th><th scope="col">Total</th></tr></thead>
      <tbody>{rows.slice(current * 10, current * 10 + 10).map(row =>
        <tr key={row.id}><th scope="row">{row.id}</th><td>{row.total}</td></tr>
      )}</tbody>
    </table>
    <nav aria-label="Orders pagination">
      <button disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
      <span role="status">Page {current + 1} of {last + 1}</span>
      <button disabled={current === last} onClick={() => setPage(current + 1)}>Next</button>
    </nav>
    {rows.length === 0 && <p>No orders found.</p>}
  </>;
}
```

Slicing costs up to the page size per render, but the full `rows` array still occupies memory.

<a id="r11-drag"></a>
### Drag and Drop

**Simplest Definition:** Drag and drop lets users move items through a pointer gesture, with equivalent non-drag controls.

**How to Explain in an Interview:** I treat dragging as an enhancement over a well-defined move operation. Native drag events work for some desktop use cases, but touch, keyboard sensors, drop announcements, and focus retention usually justify a specialist library. Regardless of implementation, users need a non-drag alternative such as move-up and move-down buttons. I update arrays immutably, use stable item IDs, and validate drop destinations. A visual reorder is not persistence, so saving and conflict handling belong to a separate, authorized application operation.

**Real-World Analogy or Example:** Moving index cards by hand should have an equivalent numbered move instruction for someone who cannot grab them.

**Implementation Details:** Native desktop dragging and keyboard-operable buttons share the same validated reorder operation:

```tsx
import { useState } from "react";
export function SortableTasks() {
  const [items, setItems] = useState(["Review", "Test", "Publish"]);
  const [message, setMessage] = useState("");
  function move(from: number, to: number) {
    if (!Number.isInteger(from) || !Number.isInteger(to)
      || from < 0 || from >= items.length || to < 0 || to >= items.length
      || from === to) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setItems(next);
    setMessage(`${item} moved to position ${to + 1}.`);
  }
  return <><p>Drag a task, or use its move buttons.</p>
    <ol>{items.map((item, i) => <li key={item}
      onDragOver={event => {
        if (event.dataTransfer.types.includes("application/x-study-task")) event.preventDefault();
      }}
      onDrop={event => {
        event.preventDefault();
        const source = event.dataTransfer.getData("application/x-study-task");
        move(items.indexOf(source), i);
      }}>
    <span draggable onDragStart={event => {
      event.dataTransfer.setData("application/x-study-task", item);
      event.dataTransfer.effectAllowed = "move";
    }}>{item}</span>
    <button type="button" disabled={i === 0}
      onClick={() => move(i, i - 1)} aria-label={`Move ${item} up`}>Move up</button>
    <button type="button" disabled={i === items.length - 1}
      onClick={() => move(i, i + 1)} aria-label={`Move ${item} down`}>Move down</button>
  </li>)}</ol><p role="status">{message}</p></>;
}
```

The move buttons are the non-drag alternative, including for touch devices where native dragging is inconsistent. For richer pointer/touch sensors use a tested library with focus retention and announcements. Reordering costs O(n); production items need unique stable IDs rather than labels.

<a id="r11-animation"></a>
### Animations

**Simplest Definition:** Animations interpolate visual changes over time to communicate transitions or feedback.

**How to Explain in an Interview:** I use animation to explain a change, such as a panel opening or an action completing, rather than to decorate every interaction. Transform and opacity often animate more efficiently than properties that repeatedly trigger layout, but I profile real behavior instead of assuming compositor promotion. Reduced-motion preferences must have a meaningful alternative. I also ensure content remains usable if animation is disabled and avoid tying application correctness to an animation-end event that might not fire in every execution path.

**Real-World Analogy or Example:** A sliding drawer shows where content came from, but it should still open without a theatrical delay.

**Implementation Details:** CSS transition with reduced-motion support:

```tsx
export function ExpandableHelp() {
  return <details className="help">
    <summary>Delivery details</summary>
    <p>Orders dispatch within two working days.</p>
  </details>;
}
```

```css
.help { transition: background-color 160ms ease; }
.help[open] { background-color: #e8f0fe; }
@media (prefers-reduced-motion: reduce) {
  .help { transition: none; }
}
```

This changes background only; it does not pretend `height: auto` is universally animatable. Native disclosure remains keyboard operable.

<a id="r11-design"></a>
### Design Systems

**Simplest Definition:** A design system combines tokens, components, usage rules, and governance for consistent product experiences.

**How to Explain in an Interview:** A design system is broader than a component package. It documents when patterns should be used, defines shared tokens, and provides tested implementations of common interactions. I establish ownership, versioning, contribution rules, and deprecation paths so teams can adopt improvements without surprise breakage. Components need examples for error, loading, narrow-screen, and keyboard states, not only the ideal case. The trade-off is upfront coordination, but it pays off when multiple teams need to ship a coherent and accessible product.

**Real-World Analogy or Example:** A city's building code defines materials, construction patterns, inspection rules, and how standards evolve.

**Implementation Details:** A semantic token contract separates meaning from raw palette values:

```css
:root {
  --color-surface: #fff;
  --color-text: #172033;
  --color-focus: #005fcc;
  --radius-control: 0.375rem;
}
.ds-input {
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid currentColor;
  border-radius: var(--radius-control);
  padding: 0.75rem;
}
.ds-input:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}
```

Document token ownership and test contrast per theme. Renaming a public token or changing interaction semantics can be a breaking change.
