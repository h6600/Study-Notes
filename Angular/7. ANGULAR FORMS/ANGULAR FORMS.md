Notes are prepared by Harshal Dhake

<a id="s7-root"></a>
# 7. ANGULAR FORMS

**Topic tree navigation:** Click any node.

<pre>
<a href="#s7-root">7. ANGULAR FORMS</a>
│   │
│   ├── <a href="#s7-1">7.1 Template-Driven Forms</a>
│   │   ├── <a href="#s7-forms-module">FormsModule</a>
│   │   ├── <a href="#s7-model">ngModel</a>
│   │   ├── <a href="#s7-form">ngForm</a>
│   │   ├── <a href="#s7-template-validation">Form Validation</a>
│   │   └── <a href="#s7-errors">Error Messages</a>
│   │
│   ├── <a href="#s7-2">7.2 Reactive Forms</a>
│   │   ├── <a href="#s7-reactive-module">ReactiveFormsModule</a>
│   │   ├── <a href="#s7-control">FormControl</a>
│   │   ├── <a href="#s7-group">FormGroup</a>
│   │   ├── <a href="#s7-array">FormArray</a>
│   │   ├── <a href="#s7-builder">FormBuilder</a>
│   │   ├── <a href="#s7-nonnullable">NonNullableFormBuilder</a>
│   │   ├── <a href="#s7-typed">Typed Forms</a>
│   │   └── <a href="#s7-dynamic">Dynamic Forms</a>
│   │
│   ├── <a href="#s7-3">7.3 Form Validation</a>
│   │   ├── <a href="#s7-required">Required Validation</a>
│   │   ├── <a href="#s7-email">Email Validation</a>
│   │   ├── <a href="#s7-length">Min/Max Length</a>
│   │   ├── <a href="#s7-pattern">Pattern Validation</a>
│   │   ├── <a href="#s7-custom">Custom Validators</a>
│   │   ├── <a href="#s7-async">Async Validators</a>
│   │   └── <a href="#s7-cross">Cross-Field Validation</a>
│   │
│   └── <a href="#s7-4">7.4 Advanced Forms</a>
│       ├── <a href="#s7-cva">ControlValueAccessor</a>
│       ├── <a href="#s7-custom-control">Custom Form Controls</a>
│       ├── <a href="#s7-state">Form State Management</a>
│       ├── <a href="#s7-dynamic-validation">Dynamic Validation</a>
│       └── <a href="#s7-signals">Signal Forms</a>
│
</pre>

> Independent examples, not one application. Component examples are standalone.
> Template fragments name required component imports and members. Most TypeScript form snippets
> can be placed in a component field initializer; validators are file-level functions.
> Client validation improves feedback, but the server must validate submitted data too.
> Network errors must produce a visible message and preserve user input.

**Simplest Definition:** Angular forms coordinate user input, values, validation, interaction state, and submission.

**How to Explain in an Interview:**
> I choose a form approach based on complexity and ownership. Template-driven forms are convenient for small screens, while typed reactive forms make explicit models, dynamic structure, and unit tests straightforward. Signal Forms offer a signal-backed model with their own APIs and version requirements. Regardless of approach, I separate validation from submission, show errors at useful times, and preserve input when requests fail. Strong client types improve development but never replace server validation or runtime API checks.

**Real-World Analogy or Example:** A checkout form collects an address, explains invalid postal codes, and keeps the address if payment submission fails.

**Implementation Details:** Approach comparison:

| Approach | Primary model | Useful for | Trade-off |
|---|---|---|---|
| Template-driven | Template directives | Small, simple forms | Implicit control setup |
| Typed reactive | Explicit controls | Complex and dynamic forms | More model setup |
| Signal Forms | Signal-backed model and field tree | Signal-oriented applications | Check installed-version API support |

```typescript
import { FormControl, FormGroup, Validators } from '@angular/forms';
export const addressForm = new FormGroup({
  city: new FormControl('', { nonNullable: true, validators: Validators.required }),
  postalCode: new FormControl('', { nonNullable: true })
});
```

In an actual component, create the form per component instance rather than exporting a shared mutable singleton.

<a id="s7-1"></a>
## 7.1 Template-Driven Forms

**Simplest Definition:** Template-driven forms build controls from directives such as `ngModel` declared in HTML.

**How to Explain in an Interview:**
> I use template-driven forms when the form is small and closely tied to its presentation. NgModel connects a field to component data, and NgForm collects registered controls and their status. Validation attributes keep simple rules near the inputs. The trade-off is that dynamic structure and complex cross-field logic are less explicit and harder to test without a rendered template. I switch to reactive forms when the control model itself becomes a significant part of the feature.

**Real-World Analogy or Example:** A small contact-preferences form changes a display name and newsletter choice.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
@Component({ standalone: true, selector: 'app-preferences',
  imports: [FormsModule],
  template: `
    <form #f="ngForm" (ngSubmit)="save(f)">
      <label>Name <input name="name" [(ngModel)]="name" required></label>
      @if (f.submitted && f.invalid) { <p role="alert">Enter a name.</p> }
      <button>Save locally</button>
    </form>
    <p role="status">{{ status }}</p>
  ` })
export class Preferences {
  name = '';
  status = '';
  save(form: NgForm) {
    if (form.invalid) return;
    this.status = `Local preference saved for ${this.name}`;
  }
}
```

This demonstrates local state only; it does not pretend to persist to a server.

<a id="s7-forms-module"></a>
### FormsModule

**Simplest Definition:** `FormsModule` makes template-driven form directives available to a component's template.

**How to Explain in an Interview:**
> In a standalone component I import FormsModule in the component's imports array, not as a DI provider. That makes NgModel and NgForm available to the template. Importing the TypeScript symbol alone is not enough for template compilation. I keep this dependency local to components that need it. FormsModule is appropriate for template-driven controls; importing it does not automatically create a typed reactive form model or supply custom control behavior.

**Real-World Analogy or Example:** A settings widget imports the form vocabulary it needs without making every component use forms.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
@Component({ standalone: true, selector: 'app-search-box',
  imports: [FormsModule],
  template: '<label>Search <input [(ngModel)]="query"></label>' })
export class SearchBox { query = ''; }
```

Outside a form, no registration name is necessary. Inside a form, supply `name` or explicitly opt the model out of registration.

<a id="s7-model"></a>
### ngModel

**Simplest Definition:** `ngModel` connects an input's value and interaction state to template-driven form data.

**How to Explain in an Interview:**
> The banana-in-a-box syntax combines a model input with a model-change output, so editing the input updates the component property and property changes update the input. Within a form, the name identifies the registered control. I can export NgModel to inspect validity and touched state. I avoid combining ngModel and reactive form directives on the same input because that creates competing models. Update timing can be changed when validation on every keystroke is unnecessary.

**Real-World Analogy or Example:** A username field updates on blur so expensive validation is not requested after every character.

**Implementation Details:** Template fragment; component imports `FormsModule` and has `username = ''`:

```html
<form>
  <label>Username
    <input name="username" [(ngModel)]="username"
           [ngModelOptions]="{ updateOn: 'blur' }"
           required #field="ngModel">
  </label>
  @if (field.touched && field.invalid) {
    <p role="alert">A username is required.</p>
  }
</form>
```

With blur updates, submit workflows must use the form's committed value and status rather than assuming every keystroke is already reflected.

<a id="s7-form"></a>
### ngForm

**Simplest Definition:** `NgForm` aggregates named template-driven controls and exposes form values, status, and submission state.

**How to Explain in an Interview:**
> With FormsModule, an ordinary form receives NgForm behavior unless opted out. I export it as ngForm to inspect validity and handle ngSubmit. Each registered field needs a name, and form.submitted helps decide when to show feedback even for untouched fields. Resetting the component object alone does not reset touched, dirty, and submitted flags; resetForm handles the form state too. NgForm values are less strongly typed than an explicitly modeled reactive form, which matters for larger payloads.

**Real-World Analogy or Example:** A feedback dialog clears both its text and validation highlights after a successful local submission.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
@Component({ standalone: true, selector: 'app-feedback',
  imports: [FormsModule],
  template: `
    <form #f="ngForm" (ngSubmit)="submit(f)">
      <input aria-label="Feedback" name="message" ngModel required>
      @if (f.submitted && f.invalid) { <p role="alert">Feedback is required.</p> }
      <button>Record locally</button>
    </form>
    <p role="status">{{ status }}</p>
  ` })
export class Feedback {
  status = '';
  submit(form: NgForm) {
    if (form.invalid) return;
    this.status = 'Feedback recorded locally';
    form.resetForm({ message: '' });
  }
}
```

For server submission, reset only after confirmed success.

<a id="s7-template-validation"></a>
### Form Validation

**Simplest Definition:** Template-driven validation derives control validity from validation directives and their configured rules.

**How to Explain in an Interview:**
> I start with built-in rules such as required and minlength, then display messages using the control's errors and interaction state. The goal is to help the user correct input, not just disable a button. I still guard the submit handler because disabled buttons are not a security or correctness boundary. Template validation is convenient for local rules, but complex dependencies and dynamically changing rules are often clearer in an explicit reactive form model.

**Real-World Analogy or Example:** A support subject requires at least five characters before it can be submitted.

**Implementation Details:** Template fragment; import `FormsModule` in the standalone component and define `subject = ''`:

```html
<label for="subject">Subject</label>
<input id="subject" name="subject" [(ngModel)]="subject"
       required minlength="5" #s="ngModel"
       aria-describedby="subject-error">
@if (s.touched && s.hasError('required')) {
  <p id="subject-error" role="alert">Enter a subject.</p>
} @else if (s.touched && s.hasError('minlength')) {
  <p id="subject-error" role="alert">Use at least five characters.</p>
}
```

Whitespace may satisfy `required`; trim or add a specific rule if blank-looking content is unacceptable.

<a id="s7-errors"></a>
### Error Messages

**Simplest Definition:** Error messages translate validation and submission failures into specific, accessible recovery guidance.

**How to Explain in an Interview:**
> I show field errors after meaningful interaction or a submit attempt, not immediately on an untouched screen. Messages explain how to fix the problem and are associated with their inputs. I distinguish invalid input from an unavailable server so users do not keep editing correct data to solve a network outage. I also retain entered values on failure. The trade-off is avoiding both noisy per-keystroke announcements and hidden errors users cannot discover.

**Real-World Analogy or Example:** An invalid email shows field guidance; a failed account request shows a separate retry message.

**Implementation Details:** Reactive template fragment; component imports `ReactiveFormsModule` and owns a validated `email: FormControl<string>`, `submitted: boolean`, and `serverError: string`:

```html
<label for="email">Email</label>
<input id="email" [formControl]="email" aria-describedby="email-error"
       [attr.aria-invalid]="email.invalid && (email.touched || submitted)">
@if (email.invalid && (email.touched || submitted)) {
  <p id="email-error" role="alert">Enter a valid email address.</p>
}
@if (serverError) {
  <p role="alert">{{ serverError }} Your entries have been kept.</p>
}
```

Never render raw backend exception text or sensitive diagnostics directly into user messages.

<a id="s7-2"></a>
## 7.2 Reactive Forms

**Simplest Definition:** Reactive forms define an explicit tree of controls in TypeScript and bind that model to a template.

**How to Explain in an Interview:**
> I choose reactive forms when values, validation, and structure need to be modeled independently of the template. Controls expose synchronous state and observable changes, and typed forms catch many payload mistakes during development. Groups represent known fields, arrays represent repeated controls, and builders reduce setup code. The trade-off is additional model code for simple screens. I avoid copying every control value into another state object unless there is a clear synchronization policy.

**Real-World Analogy or Example:** A booking form adds and validates one passenger group for each traveler.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
@Component({ standalone: true, selector: 'app-profile-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <label>Name <input formControlName="name"></label>
      @if (form.controls.name.touched && form.controls.name.invalid) {
        <p role="alert">Name is required.</p>
      }
    </form>
  ` })
export class ProfileForm {
  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required })
  });
}
```

Use the model as the source of truth rather than manipulating input elements directly.

<a id="s7-reactive-module"></a>
### ReactiveFormsModule

**Simplest Definition:** `ReactiveFormsModule` exposes directives that bind controls, groups, and arrays to template elements.

**How to Explain in an Interview:**
> ReactiveFormsModule supplies template directives such as formControl, formGroup, and formControlName. In a standalone component I add the module to imports and create the control model separately in TypeScript. The module does not construct my form or choose validators automatically. I use formControl for an isolated control and formControlName within a bound group. Mixing reactive and template-driven ownership on the same field creates ambiguity, so I keep one form model per input.

**Real-World Analogy or Example:** A single search field needs a FormControl but no enclosing FormGroup.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
@Component({ standalone: true, selector: 'app-filter-input',
  imports: [ReactiveFormsModule],
  template: '<label>Filter <input [formControl]="filter"></label>' })
export class FilterInput {
  readonly filter = new FormControl('', { nonNullable: true });
}
```

ReactiveFormsModule is a template import, not an application provider. Subscription cleanup is still required if you manually observe `filter.valueChanges`.

<a id="s7-control"></a>
### FormControl

**Simplest Definition:** A `FormControl` tracks one value together with validation and interaction state.

**How to Explain in an Interview:**
> A FormControl represents one logical input, not necessarily one native HTML element. It owns value, errors, disabled status, and flags such as dirty and touched. I choose nonNullable when reset should restore the initial value rather than null. SetValue changes the model, while patchValue behaves similarly for a single control. Programmatic changes do not mean the user touched the field, so I manage interaction flags deliberately when implementing edit and reset workflows.

**Real-World Analogy or Example:** A quantity control starts at one, rejects values below one, and resets back to one.

**Implementation Details:** Independent control:

```typescript
import { FormControl, Validators } from '@angular/forms';
const quantity = new FormControl(1, {
  nonNullable: true,
  validators: [Validators.required, Validators.min(1)]
});
quantity.setValue(3);
quantity.reset(); // 1, not null
```

Number-input accessors can produce null when cleared at runtime; validate required input and do not treat static non-null types as runtime sanitization.

<a id="s7-group"></a>
### FormGroup

**Simplest Definition:** A `FormGroup` combines named controls into one structured form model.

**How to Explain in an Interview:**
> I use a group when field names are known, such as an address with city and postal code. It aggregates child validity and gives me a typed object value. SetValue expects the full structure, while patchValue updates a subset, which is convenient but can hide missing mappings. Disabled controls are omitted from the normal value, so getRawValue is useful when I deliberately need them. I still construct an explicit API payload rather than blindly submitting every internal control.

**Real-World Analogy or Example:** Loading an address patches just the city without resetting a user's existing delivery instructions.

**Implementation Details:** Independent typed group:

```typescript
import { FormControl, FormGroup } from '@angular/forms';
const address = new FormGroup({
  city: new FormControl('', { nonNullable: true }),
  postalCode: new FormControl('', { nonNullable: true })
});
address.patchValue({ city: 'Pune' });
address.controls.postalCode.disable();
const payload = address.getRawValue(); // includes postalCode
```

Including a disabled identifier does not make it trustworthy; the server must validate ownership and allowed updates.

<a id="s7-array"></a>
### FormArray

**Simplest Definition:** A `FormArray` manages an ordered collection of controls whose number can change.

**How to Explain in an Interview:**
> I choose FormArray for repeated inputs such as phone numbers or invoice lines. The array owns the controls, so I add and remove them through push, insert, or removeAt rather than mutating its controls array directly. Typed arrays work best when entries share a control shape. Index-based identity can shift after deletion, so the template should track control instances where appropriate. For arbitrary named fields, a FormRecord may fit better than an array.

**Real-World Analogy or Example:** A traveler can add several emergency-contact names and remove one without recreating the whole form.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
@Component({ standalone: true, selector: 'app-contacts',
  imports: [ReactiveFormsModule],
  template: `
    @for (control of contacts.controls; track control; let i = $index) {
      <input [formControl]="control" [attr.aria-label]="'Contact ' + (i + 1)">
      <button type="button" (click)="contacts.removeAt(i)">Remove</button>
    }
    <button type="button" (click)="add()">Add contact</button>
  ` })
export class Contacts {
  readonly contacts = new FormArray<FormControl<string>>([]);
  add() { this.contacts.push(new FormControl('', { nonNullable: true })); }
}
```

Production repeated records usually need stable domain IDs in addition to form control identity.

<a id="s7-builder"></a>
### FormBuilder

**Simplest Definition:** `FormBuilder` is a convenience API for constructing form control trees with less repeated setup.

**How to Explain in an Interview:**
> FormBuilder creates the same control classes I could construct directly; it is not a different kind of form. I use group and array helpers when they improve readability and keep nested structures clear. Default controls can still be nullable, so I choose the nonNullable builder or explicit options when that matches reset behavior. Large compact tuple expressions can obscure intent, so I use full control declarations where configuration or type inference becomes difficult to read.

**Real-World Analogy or Example:** Building a profile form with several fields requires less repetitive constructor syntax.

**Implementation Details:** Independent service-like form factory, registered if injected:

```typescript
import { Injectable, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
@Injectable({ providedIn: 'root' })
export class ProfileFormFactory {
  private readonly fb = inject(FormBuilder);
  create() {
    return this.fb.group({
      displayName: ['', Validators.required],
      bio: ['']
    });
  }
}
```

Call `create()` per editing session. Do not store one mutable form on a root factory and accidentally share drafts across screens.

<a id="s7-nonnullable"></a>
### NonNullableFormBuilder

**Simplest Definition:** `NonNullableFormBuilder` creates implicitly constructed controls with non-nullable types and initial-value reset behavior.

**How to Explain in an Interview:**
> I use NonNullableFormBuilder when the domain model uses concrete defaults such as empty strings and booleans rather than null. This reduces repeated options and makes reset restore the initial values. It is not a runtime guarantee that external data is valid, nor does it change a separately constructed nullable control passed into a group. Nullable fields still make sense when absence is meaningful. I choose based on domain semantics instead of eliminating null from every type automatically.

**Real-World Analogy or Example:** A preferences form resets newsletter consent to false rather than null.

**Implementation Details:** Component member fragment; imports:

```typescript
// import { inject } from '@angular/core';
// import { NonNullableFormBuilder } from '@angular/forms';
private readonly fb = inject(NonNullableFormBuilder);
readonly form = this.fb.group({
  displayName: '',
  newsletter: false
});
resetPreferences() { this.form.reset(); }
```

Disabled fields can still be absent from `form.value`; use `getRawValue()` when their inclusion is intentional.

<a id="s7-typed"></a>
### Typed Forms

**Simplest Definition:** Typed reactive forms preserve control and value shapes in TypeScript so incompatible updates are caught during development.

**How to Explain in an Interview:**
> Typed forms help me refactor field names and prevent obvious payload mismatches, such as assigning a number to a string control. The type describes the controls as well as their values, including nullability and optional disabled fields. It does not validate JSON from a server or stop a user from sending arbitrary requests. I still parse external data and map the form into a deliberate request DTO. Types reduce mistakes, while validators and server rules enforce actual constraints.

**Real-World Analogy or Example:** Renaming a profile field exposes stale references before the application runs.

**Implementation Details:** Independent explicit control shape:

```typescript
import { FormControl, FormGroup } from '@angular/forms';
interface ProfileControls {
  name: FormControl<string>;
  age: FormControl<number | null>;
}
const profile = new FormGroup<ProfileControls>({
  name: new FormControl('', { nonNullable: true }),
  age: new FormControl<number | null>(null)
});
profile.controls.age.setValue(30);
// profile.controls.age.setValue('30'); // Intentional compile-time error.
```

Convert and validate route or API strings before placing them into numeric domain fields.

<a id="s7-dynamic"></a>
### Dynamic Forms

**Simplest Definition:** Dynamic forms construct controls and templates from a changing model or metadata.

**How to Explain in an Interview:**
> I use dynamic forms for questionnaires or configurable fields where the exact keys are not known at compile time. FormArray models repeated ordered entries, while FormRecord models arbitrary keys sharing a control type. Metadata should be a constrained schema that maps to known components and validators, not executable code received from a server. Flexibility reduces static knowledge, so I validate metadata and preserve existing controls when possible to avoid losing edits, focus, and interaction state.

**Real-World Analogy or Example:** A survey adds locale-specific short-answer questions from validated metadata.

**Implementation Details:** Independent homogeneous keyed form:

```typescript
import { FormControl, FormRecord, Validators } from '@angular/forms';
const answers = new FormRecord<FormControl<string>>({});
function addQuestion(id: string) {
  if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Error('Invalid question ID');
  if (!answers.contains(id)) {
    answers.addControl(id, new FormControl('', {
      nonNullable: true, validators: Validators.required
    }));
  }
}
addQuestion('delivery_notes');
```

Validate duplicate IDs, allowed field types, and maximum field counts before rendering external schemas.

<a id="s7-3"></a>
## 7.3 Form Validation

**Simplest Definition:** Validation determines whether control values satisfy local and cross-field rules.

**How to Explain in an Interview:**
> I separate synchronous format checks, asynchronous availability checks, and server-enforced business rules. A validator returns null for success or a named error object for failure; it should not mutate unrelated controls or perform UI work. I show specific errors after interaction or submission, represent pending checks honestly, and block submission unless the form is valid. Client rules provide quick feedback, but the server rechecks everything because data may change or client code may be bypassed.

**Real-World Analogy or Example:** Signup checks email syntax locally and uniqueness remotely, while the database still enforces a unique email constraint.

**Implementation Details:** Independent layered synchronous validation:

```typescript
import { FormControl, Validators } from '@angular/forms';
const email = new FormControl('', {
  nonNullable: true,
  validators: [Validators.required, Validators.email],
  updateOn: 'blur'
});
function canSubmit() { return email.valid; }
```

`!invalid` is not equivalent to `valid` when a control is pending or disabled. Surface request failures separately from format errors.

<a id="s7-required"></a>
### Required Validation

**Simplest Definition:** Required validation rejects empty input; `requiredTrue` specifically requires a true boolean.

**How to Explain in an Interview:**
> I use required for mandatory values and requiredTrue for consent checkboxes that must actually be checked. These are different rules: a boolean false is a value, but it does not represent consent. Required also does not imply trimmed, meaningful text, so whitespace-only names may need a custom rule. I communicate required fields before submission and show actionable errors afterward. The server independently validates presence and, for legal consent, records the relevant policy version and evidence.

**Real-World Analogy or Example:** A user must enter a name and explicitly accept terms.

**Implementation Details:** Independent controls:

```typescript
import { FormControl, Validators } from '@angular/forms';
const name = new FormControl('', {
  nonNullable: true, validators: Validators.required
});
const acceptTerms = new FormControl(false, {
  nonNullable: true, validators: Validators.requiredTrue
});
```

Template feedback should distinguish “Enter your name” from “Accept the terms to continue.” Do not preselect consent merely to satisfy validation.

<a id="s7-email"></a>
### Email Validation

**Simplest Definition:** Email validation checks the syntactic shape of an email address, not mailbox existence or ownership.

**How to Explain in an Interview:**
> Angular's email validator is useful for catching common formatting mistakes, and I combine it with required when the field is mandatory. A syntactically valid address can still be undeliverable or belong to someone else. Verification links establish a stronger ownership signal, while the backend handles normalization and uniqueness consistently. I avoid an overly restrictive custom regex that rejects legitimate addresses. Browser autocomplete and an appropriate input type improve usability, but they do not prove the address is real.

**Real-World Analogy or Example:** Signup first checks address format, then sends a verification link.

**Implementation Details:** Independent component:

```typescript
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
@Component({ standalone: true, selector: 'app-email-input',
  imports: [ReactiveFormsModule],
  template: `
    <label>Email <input type="email" autocomplete="email" [formControl]="email"></label>
    @if (email.touched && email.invalid) {
      <p role="alert">Enter a valid email address.</p>
    }
  ` })
export class EmailInput {
  readonly email = new FormControl('', {
    nonNullable: true, validators: [Validators.required, Validators.email]
  });
}
```

An optional email field needs `Validators.email` without `required`.

<a id="s7-length"></a>
### Min/Max Length

**Simplest Definition:** Length validators constrain the size of text or another value with a supported length or size.

**How to Explain in an Interview:**
> I use minimum and maximum length rules for constraints such as display names or descriptions. Minimum length alone does not make a field required, because empty optional input is allowed; I add required separately when needed. I align client limits with backend and storage limits, and explain the expected range clearly. JavaScript string length is not always a count of user-perceived characters, so internationalized products may need a deliberate grapheme-counting rule instead of a naive character limit.

**Real-World Analogy or Example:** A display name is mandatory and must fit the account UI's supported range.

**Implementation Details:** Independent control:

```typescript
import { FormControl, Validators } from '@angular/forms';
const displayName = new FormControl('', {
  nonNullable: true,
  validators: [
    Validators.required,
    Validators.minLength(2),
    Validators.maxLength(40)
  ]
});
```

Error keys are `minlength` and `maxlength`; their metadata includes required and actual lengths. Native `maxlength` may limit typing, but paste and server requests still need validation.

<a id="s7-pattern"></a>
### Pattern Validation

**Simplest Definition:** Pattern validation checks whether a value matches a specified regular-expression rule.

**How to Explain in an Interview:**
> I use patterns for narrow, clearly defined formats such as an internal inventory code, not for every complex business rule. I make the accepted syntax visible in the label or hint and test boundary cases. String patterns receive full-match anchoring from Angular, while a RegExp follows the expression provided. I avoid global or sticky flags because stateful regex behavior can make repeated validation inconsistent. Server-side validation remains necessary and should follow the same documented format.

**Real-World Analogy or Example:** Warehouse codes consist of exactly three uppercase letters followed by four digits.

**Implementation Details:** Independent control:

```typescript
import { FormControl, Validators } from '@angular/forms';
const stockCode = new FormControl('', {
  nonNullable: true,
  validators: [Validators.required, Validators.pattern(/^[A-Z]{3}\d{4}$/)]
});
stockCode.setValue('ABC1234');
```

Provide a hint such as “Use ABC1234 format.” Do not use a US-only phone regex for an international phone field.

<a id="s7-custom"></a>
### Custom Validators

**Simplest Definition:** A custom synchronous validator returns a named error when a value violates a rule not covered by built-ins.

**How to Explain in an Interview:**
> I write validators as pure functions of the control value whenever possible. They return null on success and a meaningful error object on failure, making them easy to test without a component. I decide how empty input behaves so required remains a separate concern. Validators should not subscribe, show dialogs, or mutate the form during validation. A custom rule adds maintenance cost, so I use built-ins when their semantics already match the requirement.

**Real-World Analogy or Example:** An employee nickname may be optional but cannot contain only spaces.

**Implementation Details:** Independent validator:

```typescript
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
export const notWhitespace: ValidatorFn =
  (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (value === '' || value == null) return null;
    return typeof value === 'string' && value.trim().length > 0
      ? null : { whitespace: true };
  };
```

Combine with `Validators.required` for mandatory fields. Validate expected value types rather than calling string methods on arbitrary runtime input.

<a id="s7-async"></a>
### Async Validators

**Simplest Definition:** Async validators return a promise or observable that resolves to validation errors or null after an asynchronous check.

**How to Explain in an Interview:**
> I use asynchronous validation for checks such as username availability that require server knowledge. Angular runs it after synchronous validation succeeds and marks the control pending while waiting. The observable should finish, and network failure must not be interpreted as availability. I prefer blur updates or deliberate debouncing to reduce traffic. Cancellation prevents stale validation from winning, but it cannot prevent another user taking the name later, so submission still needs an authoritative server uniqueness check.

**Real-World Analogy or Example:** A username field distinguishes “already taken” from “could not verify; try again.”

**Implementation Details:** Independent validator factory; `NamesApi.available(value)` returns `Observable<boolean>`, and the app provides `HttpClient` if that API uses it:

```typescript
import { AsyncValidatorFn, FormControl, Validators } from '@angular/forms';
import { catchError, map, of, take, timeout } from 'rxjs';
import { NamesApi } from './names-api';
export function availableName(api: NamesApi): AsyncValidatorFn {
  return control => api.available(String(control.value)).pipe(
    timeout(4000), take(1),
    map(available => available ? null : { nameTaken: true }),
    catchError(() => of({ availabilityUnavailable: true }))
  );
}
export function createUsername(api: NamesApi) {
  return new FormControl('', {
    nonNullable: true, validators: Validators.required,
    asyncValidators: availableName(api), updateOn: 'blur'
  });
}
```

Render `availabilityUnavailable` as a visible verification failure; a retry action can call `updateValueAndValidity()`.

<a id="s7-cross"></a>
### Cross-Field Validation

**Simplest Definition:** Cross-field validation checks relationships among multiple controls, usually on their common group.

**How to Explain in an Interview:**
> I attach relationship rules to the containing group because no single field owns the entire rule. Examples include password confirmation and an end date that must follow a start date. The group gets the error, and the template displays it near the relevant fields after interaction. I avoid setting and clearing child errors inside a group validator, which can overwrite unrelated errors or trigger loops. Individual required and format validators remain separate responsibilities.

**Real-World Analogy or Example:** A user cannot confirm an account password with different text.

**Implementation Details:** Independent group validator:

```typescript
import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
const passwordsMatch: ValidatorFn = group => {
  const password = group.get('password')?.value;
  const confirm = group.get('confirm')?.value;
  return password === confirm ? null : { passwordMismatch: true };
};
const form = new FormGroup({
  password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  confirm: new FormControl('', { nonNullable: true, validators: Validators.required })
}, { validators: passwordsMatch });
```

Show `form.hasError('passwordMismatch')` after confirmation is touched or submission is attempted. Never log passwords.

<a id="s7-4"></a>
## 7.4 Advanced Forms

**Simplest Definition:** Advanced forms integrate reusable controls, coordinated state, dynamic rules, and alternative form models.

**How to Explain in an Interview:**
> Complex forms need clear ownership of value, interaction state, and persistence. I use ControlValueAccessor when a reusable component must participate in Angular forms, and explicit transitions when a workflow loads, saves, resets, or changes validation rules. Signal Forms use a different model and should be assessed against the installed Angular version rather than assumed interchangeable. The main trade-off is flexibility versus synchronization complexity; duplicating form state in several stores makes resets and error recovery especially difficult.

**Real-World Analogy or Example:** A booking editor combines a reusable rating input with conditional passenger fields and a recoverable save workflow.

**Implementation Details:** Independent conditional rule:

```typescript
import { FormControl, Validators } from '@angular/forms';
const companyName = new FormControl('', { nonNullable: true });
function setBusinessBooking(enabled: boolean) {
  companyName.setValidators(enabled ? [Validators.required] : []);
  companyName.updateValueAndValidity();
}
```

Keep dynamic rule changes in one policy function and show users why a previously optional field became required.

<a id="s7-cva"></a>
### ControlValueAccessor

**Simplest Definition:** `ControlValueAccessor` bridges an Angular form control and a custom input's view behavior.

**How to Explain in an Interview:**
> A value accessor implements model-to-view updates, view-to-model notification, touched notification, and disabled behavior. The critical separation is that writeValue updates the view without calling the registered change callback, otherwise model updates can loop. I call onChange for user edits and onTouched at an appropriate interaction boundary. The interface itself is not generic, so I keep the component's internal value contract explicit and test null, reset, disabled, and programmatic updates.

**Real-World Analogy or Example:** A custom rating widget behaves like a normal field inside a reactive form.

**Implementation Details:** Independent complete minimal accessor:

```typescript
import { Component, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
@Component({ standalone: true, selector: 'app-rating',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => Rating), multi: true
  }],
  template: `
    <button type="button" [disabled]="disabled" (click)="choose(1)"
            (blur)="onTouched()" [attr.aria-pressed]="value === 1">1 star</button>
    <button type="button" [disabled]="disabled" (click)="choose(2)"
            (blur)="onTouched()" [attr.aria-pressed]="value === 2">2 stars</button>
  ` })
export class Rating implements ControlValueAccessor {
  value = 0;
  disabled = false;
  private onChange: (value: number) => void = () => {};
  onTouched: () => void = () => {};
  writeValue(value: unknown) {
    this.value = value === 1 || value === 2 ? value : 0;
  }
  registerOnChange(fn: (value: number) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(disabled: boolean) { this.disabled = disabled; }
  choose(value: number) {
    if (this.disabled) return;
    this.value = value;
    this.onChange(value);
  }
}
```

Initial no-op callbacks are the CVA registration contract, not swallowed request failures. A production composite widget needs a deliberate keyboard and group-focus design.

<a id="s7-custom-control"></a>
### Custom Form Controls

**Simplest Definition:** Custom form controls package a domain-specific input with consistent value, accessibility, and forms integration.

**How to Explain in an Interview:**
> I create a custom control when an input has reusable interaction behavior, not just repeated markup. It needs a clear value type, correct labeling and keyboard support, disabled handling, and integration through a value accessor. Validation can remain on the parent control so different screens choose their own rules; the widget does not need to own every business constraint. Reuse saves duplication, but a polished accessible composite control costs more than wrapping an input in a component.

**Real-World Analogy or Example:** A two-level rating component is reused in review and feedback forms with different requiredness.

**Implementation Details:** Independent consumer of the `Rating` accessor shown above:

```typescript
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Rating } from './rating';
@Component({ standalone: true, selector: 'app-review',
  imports: [ReactiveFormsModule, Rating],
  template: `
    <fieldset><legend>Product rating</legend>
      <app-rating [formControl]="rating" />
    </fieldset>
    @if (rating.touched && rating.invalid) {
      <p role="alert">Choose a rating.</p>
    }
  ` })
export class Review {
  readonly rating = new FormControl(0, {
    nonNullable: true, validators: [Validators.min(1), Validators.max(2)]
  });
}
```

Test parent resets and disabled state, not just clicks. Keep visible error descriptions associated with the widget in production.

<a id="s7-state"></a>
### Form State Management

**Simplest Definition:** Form state management coordinates values, interaction flags, validation status, and submission lifecycle.

**How to Explain in an Interview:**
> I distinguish dirty from touched: dirty describes user changes, while touched normally means a blur interaction. Validity, pending checks, disabled fields, and saving state are separate dimensions. On submit I mark relevant controls touched, reject non-valid state, and prevent duplicate requests. A failed request preserves values and shows a retry message; a successful save can mark the form pristine. I avoid resetting the entire form while a user is still editing unless that transition is intentional.

**Real-World Analogy or Example:** An address save fails during an outage, so the form keeps its entries and remains eligible for retry.

**Implementation Details:** Component member fragment; imports `inject`, `signal` from `@angular/core`, `takeUntilDestroyed` from `@angular/core/rxjs-interop`, `finalize` from `rxjs`, and `DestroyRef` from `@angular/core`. Assumes a typed `form` and injected `api.save(payload)` returning an Observable:

```typescript
private readonly destroyRef = inject(DestroyRef);
readonly saving = signal(false);
readonly saveError = signal('');
save() {
  this.form.markAllAsTouched();
  if (!this.form.valid || this.saving()) return;
  this.saveError.set('');
  this.saving.set(true);
  this.form.disable();
  this.api.save(this.form.getRawValue()).pipe(
    takeUntilDestroyed(this.destroyRef),
    finalize(() => { this.saving.set(false); this.form.enable(); })
  ).subscribe({
    next: () => this.form.markAsPristine(),
    error: () => this.saveError.set('Save failed. Your entries are preserved; retry.')
  });
}
```

Render `saveError()` with `role="alert"`. This example assumes all controls were enabled before saving; preserve individual disabled states in more complex forms.

<a id="s7-dynamic-validation"></a>
### Dynamic Validation

**Simplest Definition:** Dynamic validation adds, removes, or replaces rules when form context changes.

**How to Explain in an Interview:**
> I change validators when requirements genuinely depend on another choice, such as requiring a tax ID for a business account. After changing validators I call updateValueAndValidity so status and errors reflect the new rules. Add and remove preserve unrelated validators, whereas setValidators replaces the collection. Removing a validator requires the same function reference, so I retain factory-created validators. If I subscribe to another control's changes, I manage teardown and avoid recursive updates with deliberate emission options.

**Real-World Analogy or Example:** Selecting a business account makes the company tax identifier mandatory without removing its format rule.

**Implementation Details:** Independent controls and policy function:

```typescript
import { FormControl, Validators } from '@angular/forms';
const taxId = new FormControl('', {
  nonNullable: true, validators: Validators.pattern(/^[A-Z0-9]{10}$/)
});
const required = Validators.required;
function applyBusinessRule(isBusiness: boolean) {
  if (isBusiness) taxId.addValidators(required);
  else taxId.removeValidators(required);
  taxId.updateValueAndValidity({ emitEvent: false });
}
```

Invoke for the initial selection too. If the UI observes only statusChanges, suppressing events may be inappropriate; choose emission policy for the actual consumers.

<a id="s7-signals"></a>
### Signal Forms

**Simplest Definition:** Signal Forms model form values in writable signals and expose a field tree for binding, validation, and state.

**How to Explain in an Interview:**
> Signal Forms use a signal-backed domain model instead of constructing a separate FormControl tree. The form function creates fields around that model, schema functions define validation, and FormField binds a field to an input. I would check the project's installed Angular version before adopting it because API availability and stability are version-specific. Typed reactive forms remain a valid choice for established applications; migrating only for novelty can cost more than the signal-based model saves.

**Real-World Analogy or Example:** A signal-oriented signup component keeps its email model synchronized with a validated field without manually copying values.

**Implementation Details:** Independent example using the official documented API:

```typescript
import { Component, signal } from '@angular/core';
import { FormField, email, form, required } from '@angular/forms/signals';
@Component({ standalone: true, selector: 'app-signal-signup',
  imports: [FormField],
  template: `
    <label>Email <input type="email" [formField]="signup.email"></label>
    @if (signup.email().touched() && signup.email().invalid()) {
      <p role="alert">Enter a valid email address.</p>
    }
  ` })
export class SignalSignup {
  readonly model = signal({ email: '' });
  readonly signup = form(this.model, path => {
    required(path.email);
    email(path.email);
  });
}
```

**Version caveat, checked against official public docs on 2026-12-08:** The
[overview](https://angular.dev/guide/forms/signals/overview) lists Angular v21 or higher
as a prerequisite. The [`form` API reference](https://angular.dev/api/forms/signals/form)
currently marks that API **stable since v22.0**. That does not imply identical APIs or
stability for every v21 release or every related symbol; check the versioned documentation
matching the installed packages. Do not mix `[formField]` with `[formControl]` on one input.
