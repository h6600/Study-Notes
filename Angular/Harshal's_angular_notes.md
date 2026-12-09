Notes are prepared by Harshal Dhake

# Harshal's Angular Notes

## 1) What is Angular? Why do we use Angular?

**Angular** is a TypeScript-based open-source front-end framework developed by Google for building scalable Single Page Applications (SPAs).

It provides built-in features like:
* Components
* Data binding
* Dependency Injection
* Routing
* Forms
* RxJS for async handling

### Why do we use Angular?
We use Angular because it helps in building fast, maintainable, and scalable web applications. It provides a complete solution for building dynamic single-page applications.
* Its component-based architecture, two-way data binding, dependency injection, and strong CLI support make development faster, maintainable, and scalable.
* It's also backed by Google and has a large community, which ensures continuous improvement and long-term support.

**Key reasons:**
* Component-based architecture $\rightarrow$ reusable UI
* Two-way data binding $\rightarrow$ automatic UI updates
* Dependency Injection $\rightarrow$ loose coupling
* Built-in routing $\rightarrow$ SPA navigation
* RxJS & Observables $\rightarrow$ efficient async handling
* Strong typing with TypeScript $\rightarrow$ fewer runtime errors
* Good performance & testability
* Best suited for enterprise-level applications.

---

## 2) Difference between Angular and AngularJS

> **One-liner for Angular vs AngularJS:** Angular is a modern, TypeScript-based, component-driven framework, while AngularJS is an older JavaScript-based MVC framework that is now deprecated.

| Feature | Angular | AngularJS |
| :--- | :--- | :--- |
| **Version** | Angular 2+ | Angular 1.x |
| **Language** | TypeScript | JavaScript |
| **Architecture** | Component-based | MVC |
| **Data Binding** | Two-way (optimized) | Two-way (digest cycle) |
| **Performance** | Fast (AOT, Ivy) | Slower (digest cycle) |
| **Mobile Support** | $\checkmark$ Yes | $\times$ Limited |
| **Dependency Injection** | Built-in & hierarchical | Limited |
| **Tooling** | Angular CLI | No CLI |
| **Learning Curve** | Moderate | Easy |
| **Support** | Actively supported | Deprecated |

---

## 3) What is SPA?

A **Single Page Application (SPA)** is a web application that loads a single HTML page once and dynamically updates the content without reloading the entire page when the user navigates. Only the required data is fetched from the server, not the whole page.

* SPA or single page applications are those applications where the main page is loaded once and the other pages get loaded on demand.
* For example, in a typical website we have master pages (some term them templates). A typical master page has a left menu, footer, top banner, etc. The master page gets loaded once and then on demand, depending on which link the user clicks, other pages are loaded without reloading the main master page again and again.

### How SPA Works:
1. Browser loads `index.html` (once)
2. Angular app is loaded
3. User clicks a link
4. Angular Router changes view
5. Data is fetched via API (AJAX/HTTP)
6. Page updates without reload

> **Interview One-liner:** A Single Page Application loads a single HTML page and dynamically updates content using JavaScript without full page reloads, providing a fast and smooth user experience.

---

## 4) What is Angular CLI?

* **Angular CLI (Command Line Interface)** is a tool that helps create, build, test, and manage Angular projects easily using terminal commands.
* Angular CLI is a command-line interface tool provided by the Angular team.
* It helps in creating, building, testing, and maintaining Angular applications easily.
* Using CLI, we can generate components, services, modules, and run or build projects with simple commands, ensuring consistency and speed in development.

> **One-liner for interview:** Angular CLI simplifies Angular development by automating project setup, code generation, build optimization, testing, and version upgrades following best practices.

---

## 5) Some Commands

```bash
node -v                         # to check node version
npm -v                          # to check npm version
ng version                      # to check angular version
npm install -g @angular/cli     # to install angular (-g indicates global installation)
ng new myProject                # to create new project
```

---

## 6) What are the main building blocks of Angular? / Angular Architecture?

There are 7 important pillars in Angular Architecture:
1. **Template** $\rightarrow$ The HTML view of Angular.
2. **Component** $\rightarrow$ Binds the View and Model.
3. **Modules** $\rightarrow$ Groups components logically.
4. **Bindings** $\rightarrow$ Defines how view and component communicate.
5. **Directive** $\rightarrow$ Changes the HTML DOM behaviour.
6. **Services** $\rightarrow$ Helps to share common logic across the project.
7. **DI** $\rightarrow$ Dependency injection helps to inject instances across constructors.

---

## 7) File structure of Angular project

* `package.json` $\rightarrow$ Consists of name of project, version of project, scripts (commands), dependencies, and devDependencies.
  * **Difference between dependencies and devDependencies:**
    * `dependencies`: Packages required to run the application in production.
    * `devDependencies`: Packages needed only during development, testing, or build time. Not included in the production bundle.
* `tsconfig.json` $\rightarrow$ TypeScript compiler configuration.
* `tsconfig.app.json` $\rightarrow$ Used to configure TypeScript specifically for the `app` folder (`src` folder).
* `angular.json` $\rightarrow$ Angular CLI config file (configuration of your project, like output path and assets location).
* `package-lock.json` $\rightarrow$ Has the exact versions installed after analysis of `package.json`. Automatically created after running `npm i`.
* `node_modules/` $\rightarrow$ Installed npm packages listed in `package.json`.
* `src/` $\rightarrow$ Application source code (main working directory):
  * `app/` $\rightarrow$ Root app module and components:
    * `app.component.ts` $\rightarrow$ Root component (logic)
    * `app.component.html` $\rightarrow$ Root component template
    * `app.component.css` $\rightarrow$ Root component styles
    * `app.module.ts` $\rightarrow$ Root module (`NgModule`)
  * `assets/` $\rightarrow$ Static assets (images, fonts, etc.)
  * `environments/` $\rightarrow$ Environment config files (`environment.ts` for dev, `environment.prod.ts` for prod)
  * `index.html` $\rightarrow$ HTML entry point; loads first when application starts
  * `main.ts` $\rightarrow$ Entry file of TS; app bootstrapping (starts Angular)
  * `styles.css` $\rightarrow$ Global styles entry file
  * `polyfills.ts` $\rightarrow$ Browser compatibility settings
* `e2e/` $\rightarrow$ End-to-end test folder
* `README.md` $\rightarrow$ Project documentation

---

## 8) What is a Component in Angular? What are the main parts of a component?

* A **component** is the basic building block of an Angular application.
* It controls a portion of the UI (view) and contains the logic, template, and styles for that view.
* Component is where you write your binding code; it binds the UI and Model.
* The `@Component` decorator is used to define a component, specifying the selector, template, and styles.
* Every Angular application is a tree of components.

> **Interview One-liner:** A component in Angular controls a part of the UI and consists of a TypeScript class for logic, an HTML template for the view, and a CSS file for styling.

```typescript
@Component({
  selector: 'bn-entry-v3-component',
  templateUrl: '../bn-entry-v3.component.html',
  styleUrls: ['./bn-entry-v3.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class BnEntryV3Component implements OnInit, AfterViewInit, OnDestroy {
  entryListener: Subscription;
  disclaimerListener: Subscription;
  customerInfoListener: Subscription;
}
```

### Main Parts of an Angular Component
An Angular component mainly consists of 3 files (plus an optional test file):

1. **Component Class (`.ts` file)**
   * Written in TypeScript
   * Contains business logic, data, and methods
   * Decorated with `@Component`
   ```typescript
   @Component({
     selector: 'app-login',
     templateUrl: './login.component.html',
     styleUrls: ['./login.component.css']
   })
   export class LoginComponent {
     username = 'Sam';
   }
   ```

2. **Template (`.html` file)**
   * Defines how the UI looks
   * Uses Angular syntax: Interpolation `{{ }}`, Property binding `[]`, Event binding `()`
   ```html
   <h2>{{ username }}</h2>
   <button (click)="login()">Login</button>
   ```

3. **Styles (`.css` / `.scss` file)**
   * Contains component-specific styles, scoped only to that component by default.
   ```css
   h2 {
     color: blue;
   }
   ```

* **Optional:** `.spec.ts` $\rightarrow$ Unit test file.

---

## 9) Data Binding

**Data Binding** is the mechanism that connects the component (TypeScript) and the template (HTML), allowing data to flow between them and keep the UI in sync with the application state.

| Type | Syntax | Direction | Purpose |
| :--- | :--- | :--- | :--- |
| **Interpolation** | `{{ expression }}` | Component (TS) $\rightarrow$ View (HTML) (One-way) | Displays data in the view from the component |
| **Property Binding** | `[property]="expression"` | Component (TS) $\rightarrow$ View (HTML) (One-way) | Binds DOM property values to component data |
| **Event Binding** | `(event)="expression"` | View (HTML) $\rightarrow$ Component (TS) (One-way) | Listens for user events and triggers component logic |
| **Two-Way Data Binding** | `[(ngModel)]="expression"` | Component (TS) $\leftrightarrow$ View (HTML) (Two-way) | Synchronizes data between the view and component |

> **Interview One-liner:** Data binding in Angular connects the component and template. Angular supports interpolation, property binding, event binding, and two-way binding.

---

## 10) Interpolation

**Interpolation** is a one-way data binding technique used to display component data in the HTML template using double curly braces `{{ }}`. Data flows from component (TypeScript) $\rightarrow$ view (HTML).

* **Syntax:** `{{ expression }}`

### Simple Example:
**Component (`.ts`)**
```typescript
export class AppComponent {
  name = 'Harshal';
}
```
**Template (`.html`)**
```html
<h1>Hello {{ name }}</h1>
```
**Output:**
```text
Hello Harshal
```

---

## 11) Property Binding

**Property Binding** is a one-way data binding technique used to bind a component property to an HTML element's property. Data flows from component (TypeScript) $\rightarrow$ view (HTML).

> **Interview One-liner:** Property binding in Angular binds a component property to an element's property using square brackets, allowing dynamic updates in the view.

* **Syntax:** `[property]="expression"`

### Simple Example:
**Component (`.ts`)**
```typescript
export class AppComponent {
  imageUrl = 'assets/logo.png';
}
```
**Template (`.html`)**
```html
<img [src]="imageUrl">
```
*(The `src` attribute of the image is dynamically updated using component data.)*

### Another Example (Disable Button):
```typescript
isDisabled = true;
```
```html
<button [disabled]="isDisabled">Submit</button>
```

---

## 12) Event Binding

**Event Binding** is a one-way data binding technique used to send data or events from the view (HTML) to the component (TypeScript). It handles user actions like click, keypress, submit, mouse events, etc.

> **Interview One-liner:** Event binding in Angular is used to handle user actions by binding DOM events to component methods using parentheses `()`.

* **Syntax:** `(event)="method()"`

### Simple Example:
**Component (`.ts`)**
```typescript
export class AppComponent {
  showMessage() {
    console.log('Button clicked');
  }
}
```
**Template (`.html`)**
```html
<button (click)="showMessage()">Click Me</button>
```

### Event Binding with Data:
```html
<input (keyup)="onKey($event)">
```
```typescript
onKey(event: any) {
  console.log(event.target.value);
}
```

### Event Binding with Parameters:
```html
<button (click)="deleteUser(5)">Delete</button>
```
```typescript
deleteUser(id: number) {
  console.log('User deleted:', id);
}
```

### Common Events Used:
* `click` $\rightarrow$ `(click)`
* `keyup` $\rightarrow$ `(keyup)`
* `change` $\rightarrow$ `(change)`
* `submit` $\rightarrow$ `(ngSubmit)`
* `mouseover` $\rightarrow$ `(mouseover)`

### Event Binding vs Property Binding:
| Event Binding | Property Binding |
| :--- | :--- |
| View (HTML) $\rightarrow$ Component (TS) | Component (TS) $\rightarrow$ View (HTML) |
| Uses `()` | Uses `[]` |
| Handles user actions | Updates UI elements |

---

## 13) Two-way Data Binding

**Two-way data binding** allows data to flow in both directions:
* Component (TypeScript) $\rightarrow$ View (HTML)
* View (HTML) $\rightarrow$ Component (TypeScript)

Any change in the UI updates the component property, and any change in the component updates the UI automatically.

> **Interview One-liner:** Two-way data binding in Angular synchronizes data between the component and the view using `[(ngModel)]`, automatically reflecting changes on both sides.

* **Syntax:** `[(ngModel)]="propertyName"` *(This is called banana-in-a-box syntax.)*

### Simple Example:
**Component (`.ts`)**
```typescript
export class AppComponent {
  username = '';
}
```
**Template (`.html`)**
```html
<input [(ngModel)]="username">
<p>Hello {{ username }}</p>
```
*(Typing in the input updates `username`, and `{{ username }}` updates automatically.)*

### Required Module:
To use `ngModel`, you must import `FormsModule`:
```typescript
import { FormsModule } from '@angular/forms';

@NgModule({
  imports: [FormsModule]
})
export class AppModule {}
```

---

## 14) Component Life Cycle / Life Cycle Hooks

* Every component in Angular has a lifecycle and goes through different phases from the time of creation to the time it's destroyed.
* Angular provides hooks to tap into these phases and trigger changes at specific phases in a lifecycle.

> **Interview One-liner:** Angular lifecycle hooks are methods that allow developers to run code at different stages of a component's life, such as initialization, change detection, and destruction.

### Lifecycle Hooks in Order:
1. **`constructor`:** Not really an event of Angular; it's an event of a TypeScript class. Fires first when an object of the class is created, before any Angular component event fires.
2. **`ngOnChanges`:** Called before `ngOnInit` and whenever one or more `@Input()` properties of the component change. Receives a `SimpleChanges` object containing previous and current values.
3. **`ngOnInit()`:** Gets called once after the first `ngOnChanges` hook. Initializes the component and sets input properties. Best place for **API calls** and **data initialization**.
4. **`ngDoCheck()`:** Called after `ngOnChanges` and `ngOnInit`, and on **every change detection cycle**. Used to detect and act on custom changes that Angular cannot detect on its own.
5. **`ngAfterContentInit()`:** Called once after the first `ngDoCheck` hook, responding after external content gets projected inside the component.
6. **`ngAfterContentChecked()`:** Called after Angular checks the content projected into the component (change detection check for projected content).
7. **`ngAfterViewInit()`:** Responds once after a component's view and child component views are initialized.
8. **`ngAfterViewChecked()`:** Runs every time the component's view has been checked for changes.
9. **`ngOnDestroy()`:** Called just before Angular destroys the component. Used to clean up code, unsubscribe Observables, clear timers, detach event handlers, and prevent memory leaks.
   ```typescript
   ngOnDestroy() {
     this.subscription.unsubscribe();
   }
   ```

### Additional Hooks in Latest Angular Versions:
1. **`afterNextRender`:** Runs once the next time that all components have been rendered to the DOM.
2. **`afterEveryRender`:** Runs every time all components have been rendered to the DOM.

### Summary Sequence:
* **Kick-start events:** `ngOnInit`, `ngDoCheck`
* **Content projection events:** `ngAfterContentInit`, `ngAfterContentChecked`
* **Final view events:** `ngAfterViewInit`, `ngAfterViewChecked`
* **Cleanup event:** `ngOnDestroy`

---

## 15) What is Module? What is NgModule? What is AppModule?

### What is a Module in Angular?
A **module** is a logical container that groups related components, directives, pipes, and services together. It helps in organizing the application and managing dependencies.

### What is NgModule?
**NgModule** is a decorator (`@NgModule`) used to define a module and tell Angular what belongs to this module, what it uses, and what it exposes.

```typescript
@NgModule({
  declarations: [],
  imports: [],
  providers: [],
  bootstrap: []
})
export class MyModule {}
```

### Important NgModule Properties:
| Property | Purpose |
| :--- | :--- |
| **`declarations`** | Components, directives, pipes of this module |
| **`imports`** | Other modules required |
| **`exports`** | Components/directives/pipes exposed to other modules |
| **`providers`** | Services available for DI |
| **`bootstrap`** | Root component (only in `AppModule`) |

### What is AppModule?
**AppModule** is the root module of an Angular application. Every Angular app has only one `AppModule`.
```typescript
@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule],
  bootstrap: [AppComponent]
})
export class AppModule {}
```

> **One-liner for interview:** A module is a logical container for Angular features, `NgModule` is the decorator that defines the module, and `AppModule` is the root module that bootstraps the Angular application.

---

## 16) Template in Angular

* A **template** is an HTML file that defines how the component's view looks in the browser.
* It displays data and handles user interaction.
* You can write templates in two ways: **inline templates** or **external templates** (a separate HTML file linked to the component).

### Inline Template:
```typescript
@Component({
  template: '<h1>Test</h1>'
})
export class AppComponent {}
```

### External Template (Separate HTML File):
```typescript
@Component({
  selector: 'bn-entry-v3-component',
  templateUrl: '../bn-entry-v3.component.html',
  styleUrls: ['./bn-entry-v3.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
```

---

## 17) Decorator

* A **decorator** is a special function (written using the `@` symbol) that adds metadata to a class, method, property, or parameter and tells Angular how to process it.
* For example, decorating a class with `@Component` tells Angular to treat it as a component; `@NgModule` makes it an Angular module.

### Why Decorators are used:
* To tell Angular what a class represents
* To configure components, modules, services, etc.
* To provide metadata required at runtime

### Types of Decorators in Angular:

1. **Class Decorators** (used on classes):
   | Decorator | Purpose |
   | :--- | :--- |
   | `@Component` | Defines a component |
   | `@NgModule` | Defines a module |
   | `@Injectable` | Defines a service |
   | `@Directive` | Defines a directive |
   | `@Pipe` | Defines a pipe |

   ```typescript
   @Component({
     selector: 'app-login',
     templateUrl: './login.component.html'
   })
   export class LoginComponent {}
   ```

2. **Property Decorators** (used on class properties):
   | Decorator | Purpose |
   | :--- | :--- |
   | `@Input()` | Gets data from parent |
   | `@Output()` | Sends data to parent |
   | `@ViewChild()` | Accesses child view |

   ```typescript
   @Input() username: string;
   ```

3. **Method Decorators** (used on methods):
   ```typescript
   @HostListener('click')
   onClick() {}
   ```

4. **Parameter Decorators** (used on constructor parameters):
   ```typescript
   constructor(@Inject(API_URL) private api: string) {}
   ```

---

## 18) Directives? Types of Directives?

A **directive** is used to change the behaviour, appearance, or structure of HTML elements in an Angular application. Directives extend the power of HTML.

> **One-liner for interview:** Directives in Angular are used to modify the structure, behaviour, or appearance of HTML elements, and they are of three types: component, structural, and attribute directives.

### Types of Directives in Angular:

1. **Component Directive:**
   * Controls a specific part of the UI and is the main building block of Angular applications.
   * Consists of TypeScript logic, HTML template, and CSS styles (technically a directive with its own view).
   ```typescript
   @Component({
     selector: 'app-header',
     template: '<h1>Header</h1>'
   })
   export class HeaderComponent {}
   ```

2. **Structural Directive:**
   * Changes the structure of the DOM by adding or removing elements.
   * Identified by the `*` symbol. Used mainly for conditions and loops.
   * Examples: `*ngIf`, `*ngFor`, `*ngSwitch`
   ```html
   <div *ngIf="isLoggedIn">Welcome</div>
   <li *ngFor="let user of users">{{ user.name }}</li>
   ```

3. **Attribute Directive:**
   * Changes the appearance or behavior of an element without changing the DOM structure.
   * Works by modifying element properties or styles.
   * Examples: `ngClass`, `ngStyle`
   ```html
   <p [ngClass]="{'active': isActive}">Text</p>
   <p [ngStyle]="{'color': 'red'}">Styled Text</p>
   ```

### Structural vs Attribute Directives:
| Structural | Attribute |
| :--- | :--- |
| Changes DOM structure | Changes style/behavior |
| Uses `*` | No `*` |
| Example: `*ngIf` | Example: `ngClass` |

### Can we create a Custom Directive in Angular?
Yes, Angular allows us to create custom directives when built-in directives are not sufficient.

**Step 1: Create Directive**
```bash
ng generate directive highlight
```
**Step 2: Directive Code**
```typescript
@Directive({
  selector: '[appHighlight]'
})
export class HighlightDirective {
  constructor(private el: ElementRef) {
    this.el.nativeElement.style.backgroundColor = 'yellow';
  }
}
```
**Step 3: Use in Template**
```html
<p appHighlight>This text is highlighted</p>
```

---

## 19) Pipes

* A **pipe** is used to transform data in the template before displaying it to the user.
* Pipes only change how data looks, not the actual underlying data in the component.

### Why Pipes are used:
* Format data easily in HTML
* Keep templates clean
* Avoid writing formatting logic in HTML

### Built-in Pipes:
| Pipe | Purpose | Example |
| :--- | :--- | :--- |
| `date` | Format date | `{{ today \| date }}` |
| `uppercase` | Uppercase text | `{{ name \| uppercase }}` |
| `lowercase` | Lowercase text | `{{ name \| lowercase }}` |
| `currency` | Format currency | `{{ price \| currency }}` |
| `percent` | Percentage | `{{ value \| percent }}` |
| `slice` | Slice array/string | `{{ name \| slice:0:3 }}` |
| `async` | Handle observables | `{{ data$ \| async }}` |

### Pipe Example:
```typescript
name = 'angular';
```
```html
<p>{{ name | uppercase }}</p>
<!-- Output: ANGULAR -->
```

### Custom Pipe:
Yes, we can create custom pipes when built-in pipes are not enough.
```typescript
@Pipe({
  name: 'reverse'
})
export class ReversePipe implements PipeTransform {
  transform(value: string) {
    return value.split('').reverse().join('');
  }
}
```
**Usage:** `{{ 'Angular' | reverse }}`

### Pure vs Impure Pipes:
* **Pure Pipes:** By default, Angular pipes are pure (`pure: true`), meaning they only execute when their inputs change. Ensures efficient rendering.
* **Impure Pipes:** Created by setting `pure: false` in `@Pipe`. Executed on every change detection cycle, even if inputs haven't changed.

| Pure Pipe | Impure Pipe |
| :--- | :--- |
| Runs only when data changes | Runs on every change detection |
| Better performance | Slower |
| Default behavior (`pure: true`) | `pure: false` |

---

## 20) What is a Service in Angular? How do you create a service using CLI?

### What is a Service in Angular?
A **service** is a class used to store business logic, reusable code, or data access logic that can be shared across multiple components (e.g., API calls, data sharing, logging, authentication). Created using Angular CLI or manually by decorating a class with `@Injectable()`.

### How to Create a Service using Angular CLI:
```bash
ng generate service user
# or short form:
ng g s user
```

### Service Example (`user.service.ts`):
```typescript
@Injectable({
  providedIn: 'root'
})
export class UserService {
  getUsers() {
    return ['Sam', 'John'];
  }
}
```
**Component using Service:**
```typescript
constructor(private userService: UserService) {}

ngOnInit() {
  this.users = this.userService.getUsers();
}
```

### Why `providedIn: 'root'`?
* Makes the service a singleton
* Available throughout the entire application
* No need to manually register it in `AppModule`

---

## 21) Why do we use Dependency Injection and how in Angular?

### Why do we use Dependency Injection (DI)?
**Dependency Injection** allows Angular to provide required services to a component automatically, instead of creating them manually.
* **Benefits:** Loose coupling, better reusability, easy testing, centralized logic.

### How Dependency Injection works in Angular:
1. Service is registered in the DI container (e.g., via `providedIn: 'root'`).
2. Component requests the service via its constructor:
   ```typescript
   constructor(private userService: UserService) {}
   ```
3. Angular injects the service instance automatically.

> **One-liner for interview:** Dependency Injection is used to reduce tight coupling by letting Angular create and inject required services automatically through its built-in DI framework.

---

## 22) Lazy Loading and Eager Loading

### What is Lazy Loading? (Demand Loading)
* **Lazy loading** means loading modules only when they are needed—i.e., when a specific route is accessed. Used to improve performance of large applications.
* *Example:* In a hospital management system, when a front-desk user logs in, we load only the Appointment and Billing modules; when a doctor logs in, we load Treatment and Operation Theatre modules.
* **Implementation:** Dividing the project into feature modules/child routes and loading children dynamically on route navigation.

### What is Eager Loading?
* **Eager loading** means loading all modules at application startup. By default, Angular loads modules eagerly.
* **Characteristics:** Faster initial navigation once loaded, slower app startup for large apps, suitable for small applications.

---

## 23) Difference between `ng serve` and `ng build`

### `ng serve`
Used to run the Angular application locally during development.
* Starts a development server
* App runs in memory
* Supports live reload
* Used only for development

### `ng build`
Used to compile the Angular application and generate static files for deployment.
* Creates a `dist/` folder
* Optimizes code (minification, bundling)
* Used for production deployment

---

## 24) `let` vs `var` vs `const`

### `var`
* Function-scoped
* Can be re-declared and re-assigned
* Hoisted and initialized as `undefined` (can cause scope bugs)
```typescript
var x = 10;
var x = 20; // allowed
```

### `let`
* Block-scoped (`{}`)
* Can be re-assigned, but cannot be re-declared in the same scope
* Not accessible before declaration
```typescript
let y = 10;
y = 20; // allowed
```

### `const`
* Block-scoped (`{}`)
* Cannot be re-assigned
* Must be initialized at declaration (best choice for constants)
```typescript
const z = 10;
// z = 20; // Error
```
> **Important Note:** `const` object properties can be changed, even though the object reference cannot:
> ```typescript
> const obj = { name: 'Sam' };
> obj.name = 'John'; // allowed
> ```

---

## 25) What is `app.component.ts` and why is it important?

### What is `app.component.ts`?
`app.component.ts` is the root component of an Angular application. It controls the main UI layout and acts as the entry point of the component tree. It is the first component loaded when the application starts.

### Why is `app.component.ts` important?
* Bootstrapped by `AppModule`
* Hosts the main layout (header, footer, `router-outlet`)
* Parent of all other components
* Application UI flow starts from here

### Application Startup Flow:
```text
index.html
  -> app-root
  -> app.component.ts
  -> child components
```

> **One-liner for interview:** `app.component.ts` is the root component of an Angular application that acts as the starting point of the UI and hosts all other components.

---

## 26) What is Bootstrapping in Angular?

### What is Bootstrapping?
**Bootstrapping** in Angular is the process of starting the Angular application by loading the root module and root component. It tells Angular where the application starts.

### How Bootstrapping works:
1. Browser loads `index.html`
2. Angular looks for the root selector (`<app-root>`)
3. `main.ts` bootstraps `AppModule`
4. `AppModule` bootstraps `AppComponent`
5. UI is rendered in the browser

### Why Bootstrapping is important:
* Starts the Angular app, loads the root module/component, and initializes the component tree. Without bootstrapping, the app will not run.

> **One-liner for interview:** Bootstrapping in Angular is the process of initializing the application by loading the root module and root component when the app starts.

---

## 27) Difference between `*ngIf` and `ngSwitch`

### `*ngIf`
A structural directive used to add or remove an element from the DOM based on a boolean condition.
* Works with `true` / `false` conditions
* Removes element completely from DOM if condition is `false`
* Used for single condition checks
```html
<div *ngIf="isLoggedIn">Welcome</div>
```

### `ngSwitch`
A structural directive used to display one element from multiple options based on a matching value.
* Works like a `switch-case` statement
* Uses `[ngSwitch]`, `*ngSwitchCase`, and `*ngSwitchDefault`
* Best for multiple conditions
```html
<div [ngSwitch]="role">
  <p *ngSwitchCase="'admin'">Admin</p>
  <p *ngSwitchCase="'user'">User</p>
  <p *ngSwitchDefault>Guest</p>
</div>
```

---

## 28) Change Detection

### What is Change Detection?
**Change Detection** is the process by which Angular checks for data changes and updates the UI automatically when component data changes, keeping the view (HTML) in sync with the model (component data).

### How Change Detection Works:
Angular runs change detection when:
* User events occur (`click`, `input`)
* HTTP/API responses arrive
* Timers (`setTimeout`), Promises, or Observables emit
* `@Input()` values change

### Change Detection Strategies:

1. **Default Change Detection Strategy (`ChangeDetectionStrategy.Default`)**
   * Angular checks all components from root to leaf.
   * Can be performance-heavy for large apps.

2. **OnPush Change Detection Strategy (`ChangeDetectionStrategy.OnPush`)**
   * Angular checks the component only when:
     * `@Input()` reference changes
     * An event happens inside the component
     * An Observable emits via the `async` pipe
   * Improves performance; best for large and performance-critical applications.

| Feature | Default | OnPush |
| :--- | :--- | :--- |
| **Checks** | All components | Only when needed |
| **Performance** | Slower | Faster |
| **`@Input` change** | Any change | Reference change only |
| **Usage** | Small apps | Large apps |

### `ChangeDetectorRef` (Manual Control):
Used to manually trigger or control change detection using `detectChanges()`, `markForCheck()`, and `detach()`:
```typescript
constructor(private cdr: ChangeDetectorRef) {}

triggerCheck() {
  this.cdr.detectChanges();
}
```

### Performance Optimization Techniques:
* Use `OnPush` strategy
* Use `trackBy` with `*ngFor`
* Use `async` pipe
* Avoid unnecessary object creation
* Unsubscribe properly

> **One-liner for interview:** Change detection in Angular is the mechanism that automatically updates the view when component data changes, and it can be optimized using the `OnPush` strategy.

---

## 29) Component Communication

Component communication is how data is shared between components in an Angular application.

### 1) Parent to Child — `@Input()`
Used when a parent component sends data one-way to a child component.
* **Parent Template:** `<app-child [childMessage]="message"></app-child>`
* **Parent Class:**
  ```typescript
  export class ParentComponent {
    message = 'Hello from parent!';
  }
  ```
* **Child Class:**
  ```typescript
  import { Component, Input } from '@angular/core';

  @Component({
    selector: 'app-child',
    template: '<p>{{ childMessage }}</p>'
  })
  export class ChildComponent {
    @Input() childMessage: string = '';
  }
  ```

### 2) Child to Parent — `@Output()` & `EventEmitter`
Used when a child component needs to send data or emit custom events (e.g., button click, form submit) to its parent component.

> **One-liner for interview:** Child to parent communication in Angular is achieved using `@Output()` and `EventEmitter`, where the child emits an event and the parent listens to it.

* **Child Component:**
  ```typescript
  @Output() notifyParent = new EventEmitter<string>();

  sendMessage() {
    this.notifyParent.emit('Hello Parent');
  }
  ```
  ```html
  <button (click)="sendMessage()">Send</button>
  ```
* **Parent Template & Class:**
  ```html
  <app-child (notifyParent)="receiveMessage($event)"></app-child>
  ```
  ```typescript
  receiveMessage(msg: string) {
    console.log(msg);
  }
  ```

### 3) Parent $\leftrightarrow$ Child — Two-Way Binding
Used when both parent and child can update the same data. Internally combines `@Input()` and `@Output()`.
```html
<app-child [(value)]="count"></app-child>
```

### 4) Sibling / Unrelated Component Communication (Shared Service + `BehaviorSubject`)
Angular sibling components at the same level cannot talk directly; a shared service using an RxJS `Subject` / `BehaviorSubject` acts as a loosely coupled middle layer. (`BehaviorSubject` stores the latest value so new subscribers receive current data immediately.)

* **Shared Service:**
  ```typescript
  @Injectable({ providedIn: 'root' })
  export class DataService {
    private messageSource = new BehaviorSubject<string>('Initial');
    message$ = this.messageSource.asObservable();

    changeMessage(msg: string) {
      this.messageSource.next(msg);
    }
  }
  ```
* **Sibling A (Send Data):**
  ```typescript
  constructor(private dataService: DataService) {}
  send() {
    this.dataService.changeMessage('Hello from A');
  }
  ```
* **Sibling B (Receive Data):**
  ```typescript
  constructor(private dataService: DataService) {}
  ngOnInit() {
    this.dataService.message$.subscribe(msg => {
      this.message = msg;
    });
  }
  ```

### 5) Using `@ViewChild()`
`@ViewChild()` gives a parent component direct reference to a child component, directive, or DOM element after view initialization (`ngAfterViewInit`).
* **Access Child Component:**
  ```typescript
  @ViewChild(ChildComponent) child!: ChildComponent;

  ngAfterViewInit() {
    this.child.sayHello();
  }
  ```
* **Access DOM Element:**
  ```html
  <input #inputBox />
  ```
  ```typescript
  @ViewChild('inputBox') input!: ElementRef;
  ```

---

## 30) Forms in Angular

Forms in Angular are used to collect user input, validate data, and submit data to the backend. Angular provides two types of forms:
1. **Template-driven forms**
2. **Reactive forms**

---

## 31) Template-Driven Form

A **template-driven form** is a form where most of the logic is written in HTML, and Angular automatically creates and manages the form model behind the scenes using `ngModel`.

* **Key Characteristics:** Logic mostly in HTML, uses two-way binding `[(ngModel)]`, easy to create, best for small/simple forms (not recommended for complex forms).
* **Required Module:** Import `FormsModule` in `AppModule`.

### Simple Example:
**Template (HTML)**
```html
<form #userForm="ngForm" (ngSubmit)="submit(userForm)">
  <input type="text" name="username" [(ngModel)]="username" required />
  <button type="submit">Submit</button>
</form>
```
**Component (TS)**
```typescript
username = '';
submit(form: any) {
  console.log(form.value);
}
```

### Validation in Template-Driven Forms:
Uses HTML attributes such as `required`, `minlength`, `maxlength`, `email`:
```html
<input type="email" name="email" ngModel required email />
```

---

## 32) Reactive Form

A **reactive form** is a form where form logic, structure, and validation are written explicitly in TypeScript rather than in HTML.

* **Key Characteristics:** Logic in TypeScript; uses `FormGroup`, `FormControl`, `FormArray`; strong validation, better testing, dynamic form creation, easy state tracking. Best for large and complex forms.
* **Required Module:** Import `ReactiveFormsModule` in `AppModule`.

### Simple Example:
**Component (TS)**
```typescript
this.userForm = new FormGroup({
  username: new FormControl('', Validators.required),
  email: new FormControl('', Validators.email)
});
```
**Template (HTML)**
```html
<form [formGroup]="userForm" (ngSubmit)="submit()">
  <input formControlName="username">
  <input formControlName="email">
  <button type="submit">Submit</button>
</form>
```

---

## 33) `FormGroup` vs `FormControl`

### `FormControl`
Represents a single form input field and tracks its value, validation status, and state (e.g., username, email, password).
```typescript
username = new FormControl('', Validators.required);
```

### `FormGroup`
A collection of `FormControl`s that represents the entire form or a section of a form.
```typescript
this.userForm = new FormGroup({
  username: new FormControl(''),
  email: new FormControl('')
});
```

---

## 34) `FormArray`

A **`FormArray`** is used to manage a dynamic list of form controls or form groups when the number of form fields can change at runtime (e.g., multiple phone numbers, skills list, dynamic rows).

### Simple Example:
**Component (TS)**
```typescript
this.userForm = new FormGroup({
  skills: new FormArray([
    new FormControl('')
  ])
});

get skills() {
  return this.userForm.get('skills') as FormArray;
}

addSkill() {
  this.skills.push(new FormControl(''));
}

removeSkill(index: number) {
  this.skills.removeAt(index);
}
```
**Template (HTML)**
```html
<div formArrayName="skills">
  <div *ngFor="let skill of skills.controls; let i = index">
    <input [formControlName]="i">
    <button (click)="removeSkill(i)">Remove</button>
  </div>
</div>
<button (click)="addSkill()">Add Skill</button>
```

### `FormControl` vs `FormGroup` vs `FormArray`:
| Type | Used For |
| :--- | :--- |
| **`FormControl`** | Single field |
| **`FormGroup`** | Group of fields |
| **`FormArray`** | Dynamic list of fields |

---

## 35) `FormBuilder`

**`FormBuilder`** is a service provided by Angular that acts as a shortcut for creating `FormGroup`, `FormControl`, and `FormArray` instances with cleaner, shorter, and more readable code.

### Usage:
```typescript
constructor(private fb: FormBuilder) {}

this.userForm = this.fb.group({
  username: ['', Validators.required],
  email: ['', Validators.email]
});
```

> **One-liner for interview:** `FormBuilder` is an Angular service that simplifies the creation of reactive forms by reducing boilerplate code for `FormGroup`, `FormControl`, and `FormArray`.

---

## 36) Validators

**Validators** validate form input data and return valid or invalid status (`ValidationErrors | null`).

1. **Built-in Validators:**
   * `Validators.required`, `Validators.minLength(3)`, `Validators.maxLength(10)`, `Validators.email`, `Validators.pattern('[a-zA-Z]+')`
   ```typescript
   username: ['', [Validators.required, Validators.minLength(3)]]
   ```

2. **Custom Validators:**
   ```typescript
   function noSpaceValidator(control: AbstractControl) {
     return control.value.includes(' ') ? { noSpace: true } : null;
   }
   // Usage:
   username: ['', [noSpaceValidator]]
   ```

3. **Async Validators:**
   Perform asynchronous validation (such as server-side/API checks to see if a username is already taken).
   ```typescript
   usernameValidator(control: AbstractControl): Observable<ValidationErrors | null> {
     return this.userService.checkUsername(control.value).pipe(
       map(isTaken => (isTaken ? { usernameTaken: true } : null))
     );
   }

   this.form = this.fb.group({
     username: ['', Validators.required, [this.usernameValidator.bind(this)]]
   });
   ```

---

## 37) Routing

**Routing** in Angular is used to navigate between different views (components) in a Single Page Application without reloading the page.

### How Routing Works:
1. User changes URL
2. Angular Router matches the route
3. Loads the mapped component
4. Displays it inside `<router-outlet>`

### Basic Routing Example:
```typescript
// Step 1: Define Routes
const routes: Routes = [
  { path: 'home', component: HomeComponent },
  { path: 'login', component: LoginComponent }
];

// Step 2: Import RouterModule
@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
```
```html
<!-- Step 3: Add router-outlet -->
<router-outlet></router-outlet>

<!-- Step 4: Navigation -->
<a routerLink="/home">Home</a>
```
```typescript
// Or programmatically in TS:
this.router.navigate(['/home']);
```

---

## 38) What is Routing in Angular?

Routing is used to navigate between different views/components in a Single Page Application without reloading the page.
> **One-liner:** Routing in Angular enables navigation between components without page reload.

---

## 39) What is the role of `RouterModule`?

`RouterModule` provides routing directives and services like `routerLink`, `router-outlet`, and route configuration (`forRoot` / `forChild`).
> **One-liner:** `RouterModule` enables routing functionality and navigation in Angular applications.

---

## 40) How do you enable routing using CLI?

```bash
ng new my-app --routing
```
*(Or select "Yes" when the Angular CLI prompts you during project creation.)*
> **One-liner:** Routing is enabled using the `--routing` flag during project creation.

---

## 41) What is a Route in Angular?

A **route** is an object that maps a URL path to a component:
```typescript
const routes: Routes = [
  { path: 'home', component: HomeComponent },
  { path: 'login', component: LoginComponent }
];
```
> **One-liner:** A route defines which component should load for a given URL path.

---

## 42) What is `path` and `component` in routes?

* **`path`** $\rightarrow$ URL segment
* **`component`** $\rightarrow$ Component to render
> **One-liner:** `path` represents the URL and `component` represents the view to display.

---

## 43) How do you navigate using `routerLink`?

```html
<a routerLink="/login">Login</a>
```
> **One-liner:** `routerLink` is used in templates to navigate between routes.

---

## 44) Difference between `routerLink` and `href`

| `routerLink` | `href` |
| :--- | :--- |
| Angular routing | Normal HTML navigation |
| No page reload | Full page reload |
| SPA friendly | Not SPA friendly |

> **One-liner:** `routerLink` is used for Angular navigation without reload, while `href` reloads the page.

---

## 45) What is `router-outlet`?

`<router-outlet>` is a directive that acts as a placeholder where Angular dynamically loads and displays routed components based on the active URL.

```html
<nav>
  <a routerLink="/home">Home</a>
  <a routerLink="/about">About</a>
</nav>
<router-outlet></router-outlet>
```

---

## 46) Can we have multiple `router-outlet`s? How?

Yes, Angular allows multiple `router-outlet`s in an application using **named router-outlets** (useful for layouts with sidebars, dashboards, or simultaneous views).

```html
<!-- Default router-outlet -->
<router-outlet></router-outlet>

<!-- Named router-outlets -->
<router-outlet name="sidebar"></router-outlet>
<router-outlet name="content"></router-outlet>
```
```typescript
const routes: Routes = [
  {
    path: 'dashboard',
    component: DashboardComponent,
    children: [
      { path: 'menu', component: MenuComponent, outlet: 'sidebar' },
      { path: 'details', component: DetailsComponent, outlet: 'content' }
    ]
  }
];

// Navigation Example:
this.router.navigate([
  {
    outlets: {
      sidebar: ['menu'],
      content: ['details']
    }
  }
]);
```

---

## 47) What is a Default Route (`''`) and a Wildcard Route (`**`)?

### Default Route (Empty Path `''`)
Defined using an empty path (`''`). Tells Angular which component to load first when the app starts or when no specific path is provided (usually the home or landing page).
```typescript
{ path: '', component: HomeComponent }
```

### Wildcard Route (`**`)
Matches any URL that does not match existing configured routes. Mainly used to display a **404 - Page Not Found** page. **Always keep the wildcard route at the end of the route configuration.**
```typescript
{ path: '**', component: PageNotFoundComponent }
```

### Default vs Wildcard Route:
| Feature | Default Route | Wildcard Route |
| :--- | :--- | :--- |
| **Path** | `''` | `**` |
| **Used for** | Initial page | Invalid URLs |
| **Position** | Anywhere | Always last |
| **Example** | Home page | 404 page |

---

## 48) What are Route Parameters?

**Route parameters** are mandatory dynamic values passed through the URL path (using `:`) to identify or load specific data (e.g., `/user/5`, `/product/25`).

```typescript
// Route definition:
const routes: Routes = [
  { path: 'user/:id', component: UserComponent }
];

// Reading via Observable (ActivatedRoute):
constructor(private route: ActivatedRoute) {}

ngOnInit() {
  this.route.params.subscribe(params => {
    console.log(params['id']);
  });

  // Alternative (Snapshot - use if parameter won't change while on the same component):
  const id = this.route.snapshot.paramMap.get('id');
}
```

---

## 49) Query Parameters

**Query parameters** are optional key-value pairs added to the URL after `?` to pass extra data during navigation without changing the route (e.g., `/products?category=mobile&sort=price` for filtering, sorting, or pagination).

```html
<!-- Sending via routerLink -->
<a [routerLink]="['/products']" [queryParams]="{ category: 'mobile', sort: 'price' }">
  Products
</a>
```
```typescript
// Sending programmatically
this.router.navigate(['/products'], {
  queryParams: { category: 'mobile', sort: 'price' }
});

// Reading via ActivatedRoute
constructor(private route: ActivatedRoute) {}
ngOnInit() {
  this.route.queryParams.subscribe(params => {
    console.log(params['category']);
    console.log(params['sort']);
  });
}
```

### Difference: Route Params vs Query Params
| Feature | Route Params | Query Params |
| :--- | :--- | :--- |
| **Part of URL** | Path | After `?` |
| **Mandatory** | Mostly yes | Optional |
| **Example** | `/user/10` | `?page=1` |
| **Usage** | Identify resource | Filter / sort / pagination |

---

## 50) What are Child Routes?

**Child routes** are nested routes defined inside a parent route (`children: [...]`) to load sub-sections (tabs, dashboard panels) inside the parent component's `<router-outlet>`.

```typescript
const routes: Routes = [
  {
    path: 'dashboard',
    component: DashboardComponent,
    children: [
      { path: 'profile', component: ProfileComponent },
      { path: 'settings', component: SettingsComponent }
    ]
  }
];
```
```html
<!-- Parent Component Template -->
<h2>Dashboard</h2>
<router-outlet></router-outlet>
```
> **One-liner for interview:** Child routes in Angular are used to define nested routes that load components inside a parent component using a `router-outlet`.

---

## 51) What is `redirectTo` in Routing?

`redirectTo` is used in Angular routing to automatically redirect one route to another route without rendering a component itself. Often paired with `pathMatch: 'full'` to prevent partial URL matching issues.

```typescript
const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'home', redirectTo: 'dashboard' }
];
```

| `redirectTo` | `component` |
| :--- | :--- |
| Redirects URL | Loads component |
| No UI rendered | UI rendered |
| Used for navigation rules | Used for views |

> **One-liner for interview:** `redirectTo` in Angular routing is used to automatically redirect one route to another without loading a component, commonly used for default or fallback navigation.

---

## 52) What is a Guard (`AuthGuard`)?

* **Guard:** Used to control access to routes in an Angular application by deciding whether a user can navigate to or away from a route.
* **`AuthGuard`:** A commonly used route guard that allows or blocks access based on user authentication status (e.g., redirecting unauthenticated users to `/login`).

```typescript
{
  path: 'dashboard',
  canActivate: [AuthGuard],
  component: DashboardComponent
}
```

> **One-liner for interview:** A guard in Angular, such as `AuthGuard`, is used to protect routes by allowing or preventing navigation based on conditions like user authentication.

---

## 53) Types of Guards

1. **`CanActivate`:** Checks before loading a route (most common, e.g., `AuthGuard`).
2. **`CanActivateChild`:** Protects child routes before navigating into them.
3. **`CanDeactivate`:** Checks before leaving a route (used to prevent data loss on unsaved forms).
4. **`Resolve`:** Pre-loads data before a route activates so the component has data in advance.
5. **`CanLoad`:** Prevents unauthorized lazy-loaded modules from even being downloaded/loaded.

| Guard | Purpose |
| :--- | :--- |
| **`CanActivate`** | Allow/deny route |
| **`CanActivateChild`** | Protect child routes |
| **`CanDeactivate`** | Stop leaving page |
| **`Resolve`** | Preload data |
| **`CanLoad`** | Protect lazy modules |

---

## 54) What is RxJS? Why do we use RxJS in Angular?

**RxJS (Reactive Extensions for JavaScript)** is a library used for handling asynchronous data streams using Observables.

### Why we use RxJS in Angular:
Angular applications deal heavily with API/HTTP calls, user events, real-time data, and async operations. RxJS manages these async streams in a clean, powerful, and scalable way.

---

## 55) What is Observable and Observer?

* **Observable:** An asynchronous stream of data that can emit multiple values over time and can be subscribed to or cancelled. Data is emitted only when subscribed.
  ```typescript
  this.service.getUsers().subscribe(data => {
    this.users = data;
  });
  ```
* **Observer:** The listener/consumer that subscribes to an Observable to receive emitted data, errors, or completion notifications via 3 methods:
  * `next()` $\rightarrow$ receive data
  * `error()` $\rightarrow$ handle error
  * `complete()` $\rightarrow$ handle completion

---

## 56) Difference between Observable vs Promise

| Observable (RxJS) | Promise |
| :--- | :--- |
| Returns a stream of multiple values over time | Returns a single value |
| Lazy (executes only when subscribed) | Eager (executes immediately on creation) |
| Can be cancelled (`unsubscribe()`) | Cannot be cancelled |
| Supports powerful transformation operators | Basic `.then()` / `.catch()` chaining |

---

## 57) What is `subscribe()` used for?

`subscribe()` is used to start listening to an Observable and receive its emitted data. Without `subscribe()`, an Observable does not execute.
```typescript
this.http.get(url).subscribe(data => {
  console.log(data);
});
```
> **One-liner:** `subscribe()` is used to execute an Observable and receive its emitted values.

---

## 58) What is `unsubscribe()` and why is it needed?

`unsubscribe()` stops listening to an Observable to **prevent memory leaks** and stop unnecessary background execution.
```typescript
this.subscription.unsubscribe();
```

### Rapid-Fire RxJS Summary:
* `Observable` $\rightarrow$ data stream
* `Observer` $\rightarrow$ listens to data
* `subscribe()` $\rightarrow$ starts listening
* `unsubscribe()` $\rightarrow$ stops listening
* `Subject` $\rightarrow$ shared/multicast observable

---

## 59) Basic RxJS Transformation & Flattening Operators

1. **`map()`:** Transforms each emitted value while keeping the emission count the same.
   ```typescript
   of(1, 2, 3).pipe(map(x => x * 2)).subscribe(res => console.log(res)); // 2, 4, 6
   ```
2. **`filter()`:** Allows only values that match a condition.
   ```typescript
   of(1, 2, 3, 4).pipe(filter(x => x % 2 === 0)).subscribe(res => console.log(res)); // 2, 4
   ```
3. **`tap()`:** Performs side effects (such as logging/debugging) without modifying stream data.
   ```typescript
   of(10, 20).pipe(tap(x => console.log('Value:', x))).subscribe();
   ```
4. **`switchMap()`:** Maps to an inner Observable and **cancels** previous in-flight requests if a new value arrives (best for search/autocomplete).
   ```typescript
   this.search.valueChanges.pipe(
     switchMap(value => this.api.search(value))
   ).subscribe();
   ```
5. **`mergeMap()`:** Runs all inner Observables concurrently without cancelling previous calls.
6. **`concatMap()`:** Executes inner Observables sequentially one after another in strict order.

| Operator | Behavior |
| :--- | :--- |
| **`map`** | Transforms value |
| **`filter`** | Filters value |
| **`tap`** | Side effects only |
| **`switchMap`** | Cancels previous |
| **`mergeMap`** | Runs all concurrently |
| **`concatMap`** | Runs sequentially |

---

## 60) What is `HttpClient` in Angular?

* **`HttpClient`** is an Angular service used to communicate with backend REST APIs using HTTP methods (`GET`, `POST`, `PUT`, `DELETE`).
* **Required Module:** `HttpClientModule`
* **Return Type:** Always returns an **Observable**.

> **One-liner for interview:** `HttpClient` is an Angular service used to communicate with backend APIs using HTTP methods and returns Observables for handling asynchronous data.

---

## 61) HTTP Interceptors

An **HTTP Interceptor** is a special Angular service used to globally intercept and modify outgoing HTTP requests or incoming responses before they are sent or received.

### Common Uses:
* Add `Authorization` tokens to request headers
* Handle errors globally
* Log HTTP requests/responses
* Show/hide global loading spinners

> **One-liner for interview:** HTTP Interceptors in Angular are used to globally intercept and modify HTTP requests and responses, commonly for authentication, logging, and error handling.

---

## 62) Error Handling with `HttpClient`

Used to gracefully catch and handle API status errors (`400` Bad Request, `401` Unauthorized, `404` Not Found, `500` Server Error) using RxJS `catchError` and `throwError`.

```typescript
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

getUsers() {
  return this.http.get('api/users').pipe(
    catchError(error => {
      console.error(error);
      return throwError(() => 'Something went wrong');
    })
  );
}
```

> **One-liner for interview:** Error handling in Angular `HttpClient` is done using RxJS `catchError` to catch API failures and handle them gracefully, either locally or globally using interceptors.

---

## 63) What is AOT (Ahead of Time) Compilation?

**AOT compilation** compiles Angular HTML templates and TypeScript into optimized JavaScript at **build time**, before the browser loads the app.

### Benefits of AOT:
* Faster application load
* Smaller bundle size
* Early template error detection before deployment
* Better security (prevents template injection)

### AOT vs JIT (Just-in-Time):
| Feature | AOT | JIT |
| :--- | :--- | :--- |
| **Compilation time** | Build time | Runtime (in browser) |
| **App load speed** | Fast | Slower |
| **Error detection** | Before deploy | At runtime |
| **Used in** | Production | Development |

> **One-liner for interview:** AOT compilation compiles Angular templates and code at build time, resulting in faster load time, better performance, and early error detection.

---

## 64) What is MVVM?

**MVVM (Model - View - ViewModel)** is an architectural design pattern used to separate UI, presentation logic, and data.

1. **Model:** Represents data and business logic from backend services/APIs (`export interface User { id: number; name: string; }`).
2. **View:** Represents the UI written in HTML (`<h2>{{ user.name }}</h2>`).
3. **ViewModel:** Acts as the bridge between View and Model containing presentation logic; in Angular, this is the **Component (`.ts`)**.

| MVVM Layer | Angular Equivalent |
| :--- | :--- |
| **Model** | Service / API data |
| **View** | HTML Template |
| **ViewModel** | Component (`.ts`) |

---

## 65) Standalone Components

Introduced in **Angular 14+**, a **standalone component** works independently without needing to be declared inside an `NgModule`, reducing boilerplate code and simplifying architecture.

```bash
ng generate component login --standalone
```
```typescript
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  template: '<h2>Login Works</h2>'
})
export class LoginComponent {}
```

> **One-liner for interview:** A standalone component is an Angular component that works independently without being declared in an `NgModule`, making applications simpler and more modular.

---

## 66) State Management (NgRx Library in Angular)

**State management** is how we store, update, and share application data (user info, login status, cart items, filters) consistently across components. **NgRx** is a Redux-pattern state management library built on RxJS for large Angular applications.

### Core Building Blocks of NgRx:
1. **Store:** Single source of truth holding the application state (`Store<{ users: UserState }>`).
2. **Actions:** Simple event objects describing what happened (`loadUsers()`).
3. **Reducers:** Pure functions that take current state + action and return a new state:
   ```typescript
   on(loadUsersSuccess, (state, action) => ({
     ...state,
     users: action.users
   }))
   ```
4. **Selectors:** Memoized functions used to read slices of data from the store (`this.users$ = this.store.select(selectUsers)`).
5. **Effects:** Handle asynchronous side effects like API calls to keep reducers pure:
   ```typescript
   loadUsers$ = createEffect(() =>
     this.actions$.pipe(
       ofType(loadUsers),
       switchMap(() => this.service.getUsers())
     )
   );
   ```

> **One-liner for interview:** NgRx is a Redux-based state management library for Angular that manages application state using actions, reducers, selectors, and effects in a predictable way.

---

## 67) Signals in Angular

**Signals** are a reactive state management primitive in Angular used to store values and automatically re-render the UI when the value changes, without manual subscriptions or RxJS overhead.

```typescript
import { signal, computed } from '@angular/core';

export class CounterComponent {
  count = signal(0);
  doubleCount = computed(() => this.count() * 2);

  increment() {
    this.count.update(v => v + 1);
  }

  reset() {
    this.count.set(0);
  }
}
```
```html
<p>Count: {{ count() }} | Double: {{ doubleCount() }}</p>
<button (click)="increment()">+</button>
```

---

## 68) Performance Optimization in Angular

1. **Change Detection Optimization:** Use `ChangeDetectionStrategy.OnPush` so Angular checks components only when input references change or internal events/Observables fire.
2. **Use `trackBy` with `*ngFor`:** Prevents Angular from re-rendering unchanged DOM list items.
3. **Lazy Loading Modules:** Loads feature modules on demand, reducing initial bundle size and speeding up startup.
4. **Avoid Unnecessary Subscriptions:** Always unsubscribe in `ngOnDestroy` or use the `async` pipe to prevent memory leaks.
5. **Keep Templates Clean:** Avoid calling heavy functions in templates, avoid frequent object creation, and use immutable data patterns.
6. **Use Pure Pipes:** Runs only when input values change rather than every change detection cycle.
7. **Use AOT Compilation:** Compiles templates at build time for faster rendering and smaller bundles.
8. **Optimize Images & Assets:** Lazy load images, compress files, and serve static assets via a CDN.
9. **Use Standalone Components & Signals:** Reduces `NgModule` overhead and provides fine-grained reactivity.