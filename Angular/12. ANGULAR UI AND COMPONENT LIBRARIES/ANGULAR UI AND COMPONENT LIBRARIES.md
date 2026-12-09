Notes are prepared by Harshal Dhake

**Topic tree navigation:** Click any topic to jump to its notes.

<pre>
<a href="#ui-libraries">12. ANGULAR UI AND COMPONENT LIBRARIES</a>
│   │
│   ├── <a href="#material">12.1 Angular Material</a>
│   │   ├── <a href="#buttons">Buttons</a>
│   │   ├── <a href="#inputs">Input Fields</a>
│   │   ├── <a href="#dialogs">Dialogs</a>
│   │   ├── <a href="#tables">Tables</a>
│   │   ├── <a href="#pagination">Pagination</a>
│   │   ├── <a href="#sorting">Sorting</a>
│   │   ├── <a href="#datepicker">Datepicker</a>
│   │   ├── <a href="#snackbar">Snackbar</a>
│   │   └── <a href="#navigation">Navigation Components</a>
│   │
│   ├── <a href="#cdk">12.2 Angular CDK</a>
│   │   ├── <a href="#drag-drop">Drag and Drop</a>
│   │   ├── <a href="#overlay">Overlay</a>
│   │   ├── <a href="#virtual-scroll">Virtual Scrolling</a>
│   │   ├── <a href="#a11y-utilities">Accessibility Utilities</a>
│   │   └── <a href="#portals">Component Portals</a>
│   │
│   └── <a href="#development">12.3 UI Development</a>
│       ├── <a href="#responsive">Responsive Layouts</a>
│       ├── <a href="#reusable">Reusable Components</a>
│       ├── <a href="#css-architecture">CSS/SCSS Architecture</a>
│       ├── <a href="#themes">Theme Management</a>
│       ├── <a href="#dark-mode">Dark Mode</a>
│       └── <a href="#accessibility">Accessibility (a11y)</a>
│
</pre>

> Independent TS, HTML, and SCSS fragments, not a complete app. Template fragments belong to standalone components with the indicated imports. Material/CDK are optional libraries whose major versions should match the application's supported Angular versions. Include a compatible global Material theme and the overlay structural styles when using CDK alone. Theme APIs differ across Material generations; the theme example explicitly assumes the Material 3 `mat.theme` API. No package installation is required to read these notes.

<a id="ui-libraries"></a>
# 12. ANGULAR UI AND COMPONENT LIBRARIES

**Simplest Definition:** UI libraries provide reusable controls and interaction primitives so teams do not rebuild common interface behavior.

**How to Explain in an Interview:** I distinguish a styled component library from a behavior toolkit. Angular Material supplies ready-made controls with a consistent design language, while CDK provides lower-level building blocks such as overlays and focus management. I choose based on design requirements, accessibility needs, bundle cost, and maintenance capacity. A library reduces repeated implementation work, but it does not automatically make the whole application accessible or responsive. I still own labels, workflows, theme contrast, keyboard testing, and correct data integration.

**Real-World Analogy or Example:** A bank dashboard uses Material forms but builds a custom branded command palette with CDK.

**Implementation Details:** A standalone Material component:

```ts
import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
@Component({
  selector: 'app-save', standalone: true, imports: [MatButtonModule],
  template: `<button mat-flat-button type="button"
    [disabled]="saving()" (click)="save()">Save</button>`
})
export class SaveComponent {
  readonly saving = signal(false);
  save() { this.saving.set(true); /* A real request must reset this on completion. */ }
}
```

| Layer | Provides | Application still owns |
|---|---|---|
| Material | Styled controls | Business behavior, labels, theme |
| CDK | Interaction primitives | Visual design and full UX |
| App components | Domain-specific composition | Contracts, tests, consistency |

<a id="material"></a>
## 12.1 Angular Material

**Simplest Definition:** Angular Material is an optional collection of Angular components implementing Material design patterns.

**How to Explain in an Interview:** I use Angular Material when its interaction patterns and visual system fit the product. Standalone components import only the modules or standalone declarations they need, while the application supplies a global theme. Material handles many low-level details, but I still configure accessible names, error messages, data behavior, and responsive layout. I avoid targeting private DOM classes to force custom styling because library upgrades can break those overrides. Public theming and component APIs are a more maintainable extension point.

**Real-World Analogy or Example:** An internal administration system gains consistent buttons, dialogs, tables, and form controls without building a design system from scratch.

**Implementation Details:** Standalone component metadata fragment:

```ts
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
const materialImports = [MatButtonModule, MatFormFieldModule, MatInputModule];
// @Component({ standalone: true, imports: materialImports, ... })
```

Importing components is not the same as including the global theme.

<a id="buttons"></a>
### Buttons

**Simplest Definition:** Buttons trigger actions; links navigate to destinations.

**How to Explain in an Interview:** I begin with the correct native element and then apply Material styling. A button is appropriate for saving or opening a dialog, while an anchor with a real destination is appropriate for navigation. I specify the button type inside forms to avoid accidental submission and provide accessible names for icon-only actions. Disabled states prevent duplicate interaction but should not be the only feedback. Clear labels, visible focus, and progress communication matter more than choosing a particular visual button variant.

**Real-World Analogy or Example:** “Save changes” is a button; “View invoice” is a link to another route.

**Implementation Details:** Imports: `MatButtonModule`; add `RouterLink` from `@angular/router`:

```html
<button mat-flat-button type="submit" [disabled]="saving()">Save changes</button>
<button mat-button type="button" (click)="cancel()">Cancel</button>
<a mat-button [routerLink]="['/invoices', invoiceId()]">View invoice</a>
```

`saving` and `invoiceId` are parent signals; keep focus and error feedback usable when saving fails.

<a id="inputs"></a>
### Input Fields

**Simplest Definition:** Input fields capture user data with labels, constraints, and validation feedback.

**How to Explain in an Interview:** I combine Material form fields with Angular forms rather than treating an input as a styled text box. The form control owns the value and validation state, while labels, hints, and errors communicate expectations. I show errors at an appropriate interaction point instead of alarming users before they type. Browser validation and client validators improve usability but are not server validation. I also choose meaningful input types and autocomplete tokens so keyboards and assistive technologies can support the task.

**Real-World Analogy or Example:** A signup email field explains why the address is invalid after the user interacts with it.

**Implementation Details:** Component field; imports include `ReactiveFormsModule`, `MatFormFieldModule`, `MatInputModule`:

```ts
import { FormControl, Validators } from '@angular/forms';
readonly email = new FormControl('', {
  nonNullable: true, validators: [Validators.required, Validators.email]
});
```

```html
<mat-form-field>
  <mat-label>Email address</mat-label>
  <input matInput type="email" autocomplete="email" [formControl]="email">
  @if (email.touched && email.invalid) {
    <mat-error>Enter a valid email address.</mat-error>
  }
</mat-form-field>
```

Never use a placeholder as the only label.

<a id="dialogs"></a>
### Dialogs

**Simplest Definition:** A dialog temporarily focuses interaction on a task or decision above the current page.

**How to Explain in an Interview:** I use a dialog for a short, focused interaction that genuinely benefits from interrupting the page workflow. I supply a clear heading, sensible initial focus, keyboard dismissal behavior, and a return path to the trigger. Data enters through a typed contract and the result returns when the dialog closes. I avoid deeply nested dialogs and putting essential long workflows in small popups. Dialog dismissal is not confirmation, and subscriptions should respect the component's lifetime even when a dialog remains open.

**Real-World Analogy or Example:** Deleting a saved report asks for explicit confirmation and returns focus to the report action.

**Implementation Details:** Caller fields/method; `ConfirmDialog` is an independently declared standalone dialog component:

```ts
import { inject, DestroyRef } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
private readonly dialog = inject(MatDialog);
private readonly destroyRef = inject(DestroyRef);
confirmDelete() {
  this.dialog.open<ConfirmDialog, { name: string }, boolean>(
    ConfirmDialog, { data: { name: 'Quarterly report' } }
  ).afterClosed().pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(confirmed => { if (confirmed) this.deleteReport(); });
}
```

The dialog imports `MatDialogModule` and uses `mat-dialog-title`, `mat-dialog-content`, and `[mat-dialog-close]="true"` on its confirm button.

<a id="tables"></a>
### Tables

**Simplest Definition:** Material tables render structured row data using explicitly declared columns.

**How to Explain in an Interview:** A Material table handles rendering and column structure; it does not automatically decide how data is fetched, filtered, or authorized. I define stable row identifiers and clear headers, then choose either a small client-side data source or a server-driven query model. Very large datasets should not be loaded simply to sort them in the browser. I also avoid using a table for layout and make sure narrow screens still expose important columns or provide a deliberate alternative representation.

**Real-World Analogy or Example:** An invoice table shows invoice number and total, while server pagination controls which rows are loaded.

**Implementation Details:** Import `MatTableModule`; component has `rows` and `columns = ['number']`:

```html
<table mat-table [dataSource]="rows" aria-label="Invoices">
  <ng-container matColumnDef="number">
    <th mat-header-cell *matHeaderCellDef>Invoice number</th>
    <td mat-cell *matCellDef="let row">{{ row.number }}</td>
  </ng-container>
  <tr mat-header-row *matHeaderRowDef="columns"></tr>
  <tr mat-row *matRowDef="let row; columns: columns"></tr>
</table>
```

The structural directives here are Material table APIs, not replacements for ordinary `@for`.

<a id="pagination"></a>
### Pagination

**Simplest Definition:** Pagination divides a result set into pages and lets users request another slice.

**How to Explain in an Interview:** I distinguish client-side pagination of an already loaded collection from server-side pagination of a potentially large dataset. A paginator emits page choices; the application must use those choices to update the visible data or fetch the correct server slice. I reset the page when filters change and keep the total count consistent with the server query. Page indices are often zero-based in the UI but not in every API, so I explicitly translate that boundary to avoid off-by-one errors.

**Real-World Analogy or Example:** An audit log requests 25 matching events at a time instead of downloading millions.

**Implementation Details:** Import `MatPaginatorModule`; fields/method:

```ts
import { signal } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
readonly page = signal({ index: 0, size: 25 });
onPage(event: PageEvent) {
  this.page.set({ index: event.pageIndex, size: event.pageSize });
}
```

```html
<mat-paginator [length]="total()" [pageIndex]="page().index"
  [pageSize]="page().size" [pageSizeOptions]="[10, 25, 50]"
  aria-label="Audit log pages" (page)="onPage($event)" />
```

Connect `page` to a cancellation-aware fetch; do not silently paginate twice.

<a id="sorting"></a>
### Sorting

**Simplest Definition:** Sorting orders displayed records by a chosen field and direction.

**How to Explain in an Interview:** Material sort headers provide interaction and emit sort state, but they do not automatically sort arbitrary arrays or server datasets. For a small client collection I can connect MatTableDataSource to MatSort. For server results I send a validated column and direction to the API and usually reset pagination. I define handling for empty values, dates, and localized strings. The main pitfall is sorting only the current server page while making the interface appear to sort all results.

**Real-World Analogy or Example:** Clicking “Created date” on an orders table asks the server for the newest orders across the full query.

**Implementation Details:** Import `MatSortModule`; table template and handler:

```html
<table mat-table [dataSource]="rows" matSort (matSortChange)="onSort($event)">
  <!-- Inside a matching column definition: -->
  <th mat-header-cell *matHeaderCellDef mat-sort-header="createdAt">Created date</th>
</table>
```

```ts
import { Sort } from '@angular/material/sort';
onSort(sort: Sort) {
  const field = sort.active === 'createdAt' ? 'createdAt' : 'number';
  this.sortState.set({ field, direction: sort.direction || 'asc' });
}
```

This is a table fragment; complete it with row and column definitions. The server must also allowlist sortable fields.

<a id="datepicker"></a>
### Datepicker

**Simplest Definition:** A datepicker combines a date input with calendar-based selection.

**How to Explain in an Interview:** I treat date picking as a domain-modeling problem as well as a visual control. A birthday or booking date may be a calendar date, while a meeting is an instant with a time zone. The Material date adapter determines the representation and parsing behavior. I configure limits, locale, and validation, and avoid assuming that converting a local date to ISO preserves its calendar day. Client restrictions guide users, but the backend must independently reject dates that violate business rules.

**Real-World Analogy or Example:** A hotel check-in date is a local calendar date, not necessarily midnight UTC.

**Implementation Details:** Standalone imports: `MatDatepickerModule`, `MatFormFieldModule`, `MatInputModule`; provider:

```ts
import { provideNativeDateAdapter } from '@angular/material/core';
// @Component({ providers: [provideNativeDateAdapter()], ... })
```

```html
<mat-form-field>
  <mat-label>Check-in date</mat-label>
  <input matInput [matDatepicker]="picker">
  <mat-datepicker-toggle matIconSuffix [for]="picker" />
  <mat-datepicker #picker />
</mat-form-field>
```

Define an explicit calendar-date serialization contract; native parsing is not suitable for every required format.

<a id="snackbar"></a>
### Snackbar

**Simplest Definition:** A snackbar presents brief, non-blocking feedback and optionally a single action.

**How to Explain in an Interview:** I use snackbars for lightweight outcomes such as confirming a save, not for information users must read before continuing. Critical validation belongs near the relevant field or in persistent page feedback. If an action such as Undo is offered, the user must have enough time to discover and activate it. I avoid flooding the live region with repeated messages. An undo action must reflect a real reversible domain operation; hiding a notification does not reverse a completed server transaction.

**Real-World Analogy or Example:** Archiving a draft shows an Undo action that restores the draft if supported.

**Implementation Details:** Caller fields; provide/import `MatSnackBarModule` in the relevant standalone scope:

```ts
import { inject, DestroyRef } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
private readonly snack = inject(MatSnackBar);
private readonly destroyRef = inject(DestroyRef);
offerUndo() {
  this.snack.open('Draft archived', 'Undo')
    .onAction().pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(() => this.restoreDraft());
}
```

This action-bearing message has no short timeout; the restore request still needs error handling.

<a id="navigation"></a>
### Navigation Components

**Simplest Definition:** Navigation components organize links and help users understand their location and available destinations.

**How to Explain in an Interview:** I choose navigation patterns according to information structure and screen size. A sidenav works for persistent application sections, a toolbar groups common actions, and tabs represent related views rather than arbitrary commands. Router links preserve navigation semantics, browser history, and direct linking. I expose the active location accessibly and test keyboard behavior. Hiding an unauthorized destination improves usability but does not secure its API. On small screens, overlay navigation needs deliberate focus and dismissal behavior rather than only CSS resizing.

**Real-World Analogy or Example:** An admin portal has persistent desktop navigation and a dismissible mobile drawer.

**Implementation Details:** Import `MatListModule`, `RouterLink`, `RouterLinkActive`:

```html
<nav aria-label="Main navigation">
  <mat-nav-list>
    <a mat-list-item routerLink="/orders" routerLinkActive="active"
       ariaCurrentWhenActive="page">Orders</a>
    <a mat-list-item routerLink="/reports" routerLinkActive="active"
       ariaCurrentWhenActive="page">Reports</a>
  </mat-nav-list>
</nav>
```

Do not use a clickable `<div>` in place of a navigable link.

<a id="cdk"></a>
## 12.2 Angular CDK

**Simplest Definition:** The Component Dev Kit provides reusable interaction behavior without imposing Material's complete visual design.

**How to Explain in an Interview:** I use CDK when a product needs custom styling but should not reinvent difficult interaction mechanics. Overlay positioning, focus trapping, virtual scrolling, and drag/drop each solve a specific infrastructure problem. These primitives are intentionally lower level than a complete component library, so I still design labels, keyboard alternatives, visual states, and disposal. That flexibility is valuable for a branded design system, but it also means a CDK directive alone does not guarantee a finished accessible component.

**Real-World Analogy or Example:** A custom command palette uses CDK overlay positioning and focus utilities while keeping the product's own visual design.

**Implementation Details:** Global stylesheet for CDK-only overlays:

```scss
@import '@angular/cdk/overlay-prebuilt.css';
```

```ts
import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
// Standalone component imports: [OverlayModule, A11yModule]
```

If a theme already includes the necessary structural styles, avoid redundant inclusion.

<a id="drag-drop"></a>
### Drag and Drop

**Simplest Definition:** CDK drag/drop manages dragging interactions and reports drops so the application can update its data.

**How to Explain in an Interview:** A drag/drop directive changes interaction behavior, but the data model still needs an explicit update on drop. I keep displayed order and stored order synchronized and handle cross-list transfers as domain operations. For signal arrays I create a new array reference before using helpers that mutate arrays. I also provide a keyboard-accessible move action because pointer dragging alone is insufficient. If order is persisted remotely, I handle server rejection and concurrent changes rather than assuming a visual drop is a confirmed save.

**Real-World Analogy or Example:** A kanban board moves a task between columns and then persists its new position.

**Implementation Details:** Import `CdkDropList`, `CdkDrag`; component fields:

```ts
import { signal } from '@angular/core';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
readonly tasks = signal(['Review', 'Test', 'Ship']);
drop(event: CdkDragDrop<string[]>) {
  this.tasks.update(current => {
    const next = [...current];
    moveItemInArray(next, event.previousIndex, event.currentIndex);
    return next;
  });
}
```

```html
<div cdkDropList (cdkDropListDropped)="drop($event)">
  @for (task of tasks(); track task) { <div cdkDrag>{{ task }}</div> }
</div>
```

Use stable unique IDs instead of labels when duplicates are possible.

<a id="overlay"></a>
### Overlay

**Simplest Definition:** CDK Overlay positions floating content outside normal layout flow.

**How to Explain in an Interview:** Overlay is useful for menus, popovers, and autocomplete panels that must escape clipping containers. I choose a position strategy and scroll strategy, then decide when the content opens, closes, and releases resources. Declarative connected overlays reduce manual lifecycle work; low-level OverlayRef instances must be disposed. Positioning alone does not supply dialog semantics or focus management, so I add the correct keyboard behavior and accessible relationships. I avoid implementing an arbitrary popup as a modal unless the interaction truly is modal.

**Real-World Analogy or Example:** An account popover stays anchored to an avatar even inside a scrolling header.

**Implementation Details:** Import `OverlayModule`; `open` is a writable boolean signal:

```html
<button cdkOverlayOrigin #origin="cdkOverlayOrigin"
  type="button" (click)="open.update(toggle)"
  [attr.aria-expanded]="open()">Account details</button>
<ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin"
  [cdkConnectedOverlayOpen]="open()" [cdkConnectedOverlayHasBackdrop]="true"
  (backdropClick)="open.set(false)" (detach)="open.set(false)"
  (overlayKeydown)="$event.key === 'Escape' && open.set(false)">
  <section class="account-popover" aria-label="Account details">Signed in as Alex</section>
</ng-template>
```

Define `toggle = (value: boolean) => !value` in the component; Angular templates do not support inline arrow functions. Add focus management if interactive controls are introduced.

<a id="virtual-scroll"></a>
### Virtual Scrolling

**Simplest Definition:** Virtual scrolling renders only a viewport-sized subset of a large list.

**How to Explain in an Interview:** Virtual scrolling reduces DOM size by recycling views as the user moves through a list. Fixed-size strategies require item geometry that matches the configured size; variable heights can break positioning. It is not the same as server pagination, because the data may still all be loaded unless I design incremental fetching. I use stable identities and test keyboard and screen-reader behavior because offscreen items are absent from the DOM. Ordinary pagination is sometimes a simpler and more accessible choice.

**Real-World Analogy or Example:** A log viewer shows a few dozen DOM rows while the user scrolls through thousands of loaded entries.

**Implementation Details:** Import `ScrollingModule`; viewport must have a bounded height:

```html
<cdk-virtual-scroll-viewport itemSize="48" class="viewport">
  <div *cdkVirtualFor="let item of items; trackBy: trackId" class="log-row">
    {{ item.message }}
  </div>
</cdk-virtual-scroll-viewport>
```

```scss
.viewport { height: 24rem; }
.log-row { height: 48px; box-sizing: border-box; overflow: hidden; }
```

`trackId = (_: number, item: { id: string }) => item.id`; `items` is the loaded collection.

<a id="a11y-utilities"></a>
### Accessibility Utilities

**Simplest Definition:** CDK accessibility utilities assist with focus management, focus origin, and live announcements.

**How to Explain in an Interview:** I use accessibility utilities to implement a specific interaction contract, not to apply a blanket accessibility fix. A focus trap is appropriate for modal content, while a live announcer can describe a meaningful asynchronous result without moving focus. I avoid trapping focus in ordinary page sections or announcing every keystroke. Utilities still need semantic HTML, labels, dismissal behavior, and manual keyboard testing. I also clean up monitoring or subscriptions when using lower-level focus APIs rather than assuming all imperative work is automatic.

**Real-World Analogy or Example:** After filtering a list, a polite announcement tells a screen-reader user how many results remain.

**Implementation Details:** Component field and method:

```ts
import { inject } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
private readonly announcer = inject(LiveAnnouncer);
announceResults(count: number) {
  void this.announcer.announce(`${count} results available`, 'polite');
}
```

Call after a meaningful completed filter change, not continuously during rapid intermediate updates.

<a id="portals"></a>
### Component Portals

**Simplest Definition:** A component portal describes dynamically attached component content for a portal outlet.

**How to Explain in an Interview:** Portals separate the identity of content from the place where it renders. I can define a toolbar widget in one feature and attach it to a shared outlet or overlay. A component portal creates a component instance; a template portal renders a template with its context. I choose the correct injector so dependencies have the intended scope. Portals do not automatically create routing, authorization, or isolation, and lower-level manual attachment still needs detachment and disposal when the owner goes away.

**Real-World Analogy or Example:** A report editor contributes a context-specific toolbar to a common application shell.

**Implementation Details:** Component fields; import `PortalModule` in the host:

```ts
import { Component, signal } from '@angular/core';
import { ComponentPortal } from '@angular/cdk/portal';
@Component({ standalone: true, selector: 'app-help', template: `Contextual help` })
export class HelpComponent {}
// Inside the host:
readonly portal = signal(new ComponentPortal(HelpComponent));
```

```html
<ng-template [cdkPortalOutlet]="portal()" />
```

The final field is a host-class fragment, not a top-level declaration to paste after the class.

<a id="development"></a>
## 12.3 UI Development

**Simplest Definition:** UI development combines reusable contracts, layout, styling, themes, and accessible interactions into a coherent experience.

**How to Explain in an Interview:** I treat UI work as product behavior rather than just assembling controls. I define component responsibilities, responsive states, error feedback, and keyboard flows before fine-tuning appearance. Design tokens and shared primitives help consistency, but domain components should not become huge configurable frameworks. I test with realistic text lengths, zoom, empty states, and loading failures. The trade-off is investing beyond the happy-path screenshot, but that prevents layouts that look polished in one viewport and fail during everyday use.

**Real-World Analogy or Example:** An order summary must remain readable with long product names, translated labels, and a failed payment message.

**Implementation Details:** A reusable layout shell:

```html
<main class="page">
  <h1>Orders</h1>
  <section class="results" aria-labelledby="results-heading">
    <h2 id="results-heading">Recent orders</h2>
    <ng-content />
  </section>
</main>
```

```scss
.page { max-width: 80rem; margin-inline: auto; padding: 1rem; }
.results { min-width: 0; overflow-wrap: anywhere; }
```

Keep heading levels appropriate to the consuming page.

<a id="responsive"></a>
### Responsive Layouts

**Simplest Definition:** Responsive layouts adapt content and interaction to available space and user settings.

**How to Explain in an Interview:** I start with content-driven CSS using Grid, Flexbox, and media or container queries. JavaScript breakpoint observation is useful when behavior changes, but unnecessary for simple visual wrapping. I test zoom, orientation, long labels, and touch targets rather than only a few device names. Hiding content on mobile should not remove essential functionality. A responsive layout also needs sensible reading order: rearranging visuals must not create a keyboard sequence that no longer matches what users see.

**Real-World Analogy or Example:** Product cards naturally change from one column to several without a component subscribing to window resize.

**Implementation Details:**

```scss
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
}
.card { min-width: 0; overflow-wrap: anywhere; }
```

If behavior genuinely needs CDK `BreakpointObserver`, bridge it with `toSignal` once in an injection context and define a server-rendering fallback.

<a id="reusable"></a>
### Reusable Components

**Simplest Definition:** A reusable component exposes a small, clear contract while hiding a cohesive implementation.

**How to Explain in an Interview:** I design reusable components around a stable responsibility, such as selecting a quantity or displaying an empty state. Inputs describe data and configuration, outputs report intent, and content projection allows controlled customization. I avoid passing an entire feature service into a presentational component because that couples it to one workflow. Reuse has a cost: excessive options make components harder to understand than duplication. I extract a shared component when multiple real uses reveal a common contract, not simply because two templates look similar.

**Real-World Analogy or Example:** Several pages share an empty-state panel but supply their own recovery action.

**Implementation Details:**

```ts
import { Component, input } from '@angular/core';
@Component({
  selector: 'app-empty-state', standalone: true,
  template: `<section><h2>{{ title() }}</h2>
    <p>{{ description() }}</p><ng-content select="[actions]" /></section>`
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input('');
}
```

Prefer a focused API over dozens of booleans that allow contradictory states.

<a id="css-architecture"></a>
### CSS/SCSS Architecture

**Simplest Definition:** CSS architecture organizes style ownership and shared tokens so changes remain predictable.

**How to Explain in an Interview:** I keep component-specific layout close to the component and place true design tokens or resets in global styles. CSS custom properties work well for runtime theme values, while SCSS helps organize build-time composition. Angular's default emulated encapsulation limits selector reach but is not a security boundary or full Shadow DOM isolation. I avoid broad global element selectors and private library internals. Clear ownership reduces specificity battles, while a small documented token layer allows consistent changes across independently developed features.

**Real-World Analogy or Example:** Changing the standard spacing token updates cards and dialogs without searching for dozens of unrelated pixel values.

**Implementation Details:**

```scss
/* Global tokens */
:root { --space-section: 1.5rem; --surface-radius: .75rem; }
/* Component stylesheet */
:host { display: block; }
.summary {
  padding: var(--space-section);
  border-radius: var(--surface-radius);
}
```

Avoid introducing `::ng-deep` for new styling; use public library overrides or theme APIs.

<a id="themes"></a>
### Theme Management

**Simplest Definition:** Theme management defines consistent colors, typography, and density across components.

**How to Explain in an Interview:** I centralize theme choices instead of overriding each control separately. Material's theming APIs generate component styles from supported design tokens, and custom application components can consume compatible CSS variables. I check the installed Material major because Material 2 and Material 3 APIs differ. A theme is more than a brand color: contrast, typography scale, focus visibility, and density affect usability. I keep global theme generation intentional to avoid duplicate CSS and test error, disabled, hover, and high-contrast states.

**Real-World Analogy or Example:** A company rebrand changes shared theme tokens rather than patching every button and input.

**Implementation Details:** Global SCSS; assumes Material 3 with `mat.theme` support:

```scss
@use '@angular/material' as mat;
html {
  color-scheme: light;
  @include mat.theme((
    color: mat.$violet-palette,
    typography: Roboto,
    density: 0
  ));
}
```

Load the chosen font or provide a suitable fallback. Older `define-light-theme` examples use a different API generation; do not mix them blindly.

<a id="dark-mode"></a>
### Dark Mode

**Simplest Definition:** Dark mode applies a coordinated dark color scheme, often with a user override of the system preference.

**How to Explain in an Interview:** I model theme preference as light, dark, or system rather than just a boolean when users should follow their operating system. The resolved theme must reach overlay content as well as ordinary component trees, so document-level classes or attributes are often simpler. I persist only the preference, handle browser-only APIs safely with SSR, and avoid a flash of the wrong theme where possible. Dark mode requires contrast testing and semantic colors; inverting arbitrary colors usually damages charts, error states, and images.

**Real-World Analogy or Example:** A dashboard follows system dark mode until the user explicitly selects light mode.

**Implementation Details:** Global CSS for the preceding Material 3 theme; a browser settings handler updates `data-theme` on `document.documentElement`:

```scss
html { color-scheme: light dark; }
html[data-theme='light'] { color-scheme: light; }
html[data-theme='dark'] { color-scheme: dark; }
```

```ts
type ThemePreference = 'light' | 'dark' | 'system';
function applyTheme(root: HTMLElement, preference: ThemePreference) {
  if (preference === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', preference);
}
```

Pass the browser root from an appropriate browser-only lifecycle boundary; do not access global `document` during SSR.

<a id="accessibility"></a>
### Accessibility (a11y)

**Simplest Definition:** Accessibility makes interfaces usable by people with different sensory, motor, and cognitive needs.

**How to Explain in an Interview:** I start with semantic HTML, accessible names, visible focus, and complete keyboard operation. Then I check meaningful reading order, error feedback, contrast, zoom, and reduced-motion behavior. ARIA fills semantic gaps but cannot repair an inappropriate interaction model by itself. Component libraries help with mechanics, while application authors still own context and workflows. I combine automated checks with keyboard and assistive-technology testing, because a page can pass a scanner while remaining confusing or impossible to use.

**Real-World Analogy or Example:** A password visibility control announces its purpose and state without requiring a mouse or relying on an eye icon alone.

**Implementation Details:** Component has `visible = signal(false)` and a `toggleVisibility()` method:

```html
<label for="password">Password</label>
<input id="password" [type]="visible() ? 'text' : 'password'"
  autocomplete="current-password">
<button type="button" (click)="toggleVisibility()"
  [attr.aria-pressed]="visible()">Show password</button>
```

Keep the toggle label stable when using `aria-pressed`; do not suppress focus outlines without an equally visible replacement.

Official references: [Angular Material components](https://material.angular.dev/components/categories), [CDK](https://material.angular.dev/cdk/categories), [Material theming](https://material.angular.dev/guide/theming), [Angular accessibility](https://angular.dev/best-practices/a11y).
