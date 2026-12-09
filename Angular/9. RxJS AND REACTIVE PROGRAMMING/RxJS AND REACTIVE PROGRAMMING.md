Notes are prepared by Harshal Dhake

<a id="s9-root"></a>
# 9. RxJS AND REACTIVE PROGRAMMING

**Topic tree navigation:** Click any node.

<pre>
<a href="#s9-root">9. RxJS AND REACTIVE PROGRAMMING</a>
│   │
│   ├── <a href="#s9-1">9.1 RxJS Fundamentals</a>
│   │   ├── <a href="#s9-what">What is RxJS?</a>
│   │   ├── <a href="#s9-observable">Observable</a>
│   │   ├── <a href="#s9-observer">Observer</a>
│   │   ├── <a href="#s9-subscription">Subscription</a>
│   │   ├── <a href="#s9-subscribe">subscribe()</a>
│   │   ├── <a href="#s9-pipe">pipe()</a>
│   │   └── <a href="#s9-unsubscription">Unsubscription</a>
│   │
│   ├── <a href="#s9-2">9.2 RxJS Subjects</a>
│   │   ├── <a href="#s9-subject">Subject</a>
│   │   ├── <a href="#s9-behavior">BehaviorSubject</a>
│   │   ├── <a href="#s9-replay">ReplaySubject</a>
│   │   └── <a href="#s9-async-subject">AsyncSubject</a>
│   │
│   ├── <a href="#s9-3">9.3 Transformation Operators</a>
│   │   ├── <a href="#s9-map">map</a>
│   │   ├── <a href="#s9-switch">switchMap</a>
│   │   ├── <a href="#s9-merge-map">mergeMap</a>
│   │   ├── <a href="#s9-concat-map">concatMap</a>
│   │   └── <a href="#s9-exhaust">exhaustMap</a>
│   │
│   ├── <a href="#s9-4">9.4 Filtering Operators</a>
│   │   ├── <a href="#s9-filter">filter</a>
│   │   ├── <a href="#s9-debounce">debounceTime</a>
│   │   ├── <a href="#s9-distinct">distinctUntilChanged</a>
│   │   ├── <a href="#s9-take">take</a>
│   │   ├── <a href="#s9-until">takeUntil</a>
│   │   └── <a href="#s9-destroyed">takeUntilDestroyed</a>
│   │
│   ├── <a href="#s9-5">9.5 Combination Operators</a>
│   │   ├── <a href="#s9-combine">combineLatest</a>
│   │   ├── <a href="#s9-fork">forkJoin</a>
│   │   ├── <a href="#s9-merge">merge</a>
│   │   ├── <a href="#s9-concat">concat</a>
│   │   └── <a href="#s9-with-latest">withLatestFrom</a>
│   │
│   └── <a href="#s9-6">9.6 Advanced RxJS</a>
│       ├── <a href="#s9-hot-cold">Hot vs Cold Observables</a>
│       ├── <a href="#s9-share">shareReplay</a>
│       ├── <a href="#s9-error">Error Handling</a>
│       ├── <a href="#s9-memory">Memory Leak Prevention</a>
│       ├── <a href="#s9-higher">Higher-Order Observables</a>
│       └── <a href="#s9-practices">RxJS Best Practices</a>
│
</pre>

> Independent RxJS/TypeScript examples, not one application. Console output demonstrates
> finite streams; real application failures should also be rendered as UI state.
> Standalone Angular examples show template imports. Relative imports denote application
> files you would supply. Never infer that unsubscribing reverses a server-side write.
> Long-lived subscriptions use finite operators, AsyncPipe, or destruction-aware teardown.

**Simplest Definition:** RxJS represents values over time as Observables and composes their transformation, coordination, and cleanup.

**How to Explain in an Interview:**
> I use RxJS when behavior depends on sequences of events rather than a single value. A pipeline can normalize input, wait for a pause, replace stale requests, and turn failures into explicit UI states. The most important decisions are concurrency, error scope, and subscription lifetime, not memorizing operator names. Signals are often simpler for synchronous local state, while RxJS is strong for asynchronous coordination. I avoid nested subscriptions because they hide ownership and cancellation relationships.

**Real-World Analogy or Example:** A search field sends only meaningful changed terms and ignores responses for obsolete searches.

**Implementation Details:** Independent finite normalization example:

```typescript
import { distinctUntilChanged, filter, from, map, toArray } from 'rxjs';
from([' a ', 'ab', 'ab', 'abc']).pipe(
  map(term => term.trim()),
  filter(term => term.length >= 2),
  distinctUntilChanged(),
  toArray()
).subscribe(terms => console.log(terms)); // ['ab', 'abc']
```

Higher-order mapping comparison:

| Operator | New outer value while inner work is active | Typical use | Main risk |
|---|---|---|---|
| `switchMap` | Unsubscribe previous inner | Latest search | Does not undo writes |
| `mergeMap` | Run concurrently | Independent work | Out-of-order results / overload |
| `concatMap` | Queue | Ordered saves | Unbounded backlog |
| `exhaustMap` | Ignore new outer value | Prevent duplicate submit interaction | Dropped user intent |

<a id="s9-1"></a>
## 9.1 RxJS Fundamentals

**Simplest Definition:** Observables describe streams; observers consume notifications; subscriptions represent active execution and teardown.

**How to Explain in an Interview:**
> I distinguish a stream description from its execution. An Observable defines what happens on subscription, an observer handles next, error, and completion notifications, and a Subscription lets me release the work. Operators create new stream descriptions without normally starting execution. Completion and error are terminal; unsubscription is consumer cancellation and does not send complete to the observer. Understanding those distinctions helps prevent both duplicate HTTP calls and resource leaks in Angular components.

**Real-World Analogy or Example:** A recipe is the Observable, cooking is the subscription, and stopping the cooker is teardown.

**Implementation Details:** Independent finite timer:

```typescript
import { finalize, interval, take } from 'rxjs';
interval(10).pipe(
  take(3),
  finalize(() => console.log('Timer released'))
).subscribe({
  next: tick => console.log(tick),
  complete: () => console.log('Finished')
});
```

`finalize` also runs on unsubscription and error; the observer's `complete` callback does not run on a direct unsubscribe.

<a id="s9-what"></a>
### What is RxJS?

**Simplest Definition:** RxJS is a library for composing event and asynchronous value streams using Observables.

**How to Explain in an Interview:**
> RxJS gives me one vocabulary for events, timers, HTTP, and derived asynchronous work. Instead of manually tracking callbacks and flags, I describe how values flow and how newer work relates to older work. That is particularly useful for search, autosave, and combining screen data. The learning cost is real, especially around flattening and multicasting, so I do not use a stream for every local calculation. A plain function, signal, or promise may be clearer.

**Real-World Analogy or Example:** Combine two independently loaded settings values before calculating a display preference.

**Implementation Details:** Independent finite combination:

```typescript
import { combineLatest, map, of } from 'rxjs';
const language$ = of('en');
const region$ = of('IN');
combineLatest([language$, region$]).pipe(
  map(([language, region]) => `${language}-${region}`)
).subscribe(locale => console.log(locale)); // en-IN
```

For ongoing streams, a combined value appears only after each source has emitted at least once.

<a id="s9-observable"></a>
### Observable

**Simplest Definition:** An Observable is a source that can emit zero or more values and then complete or fail.

**How to Explain in an Interview:**
> An Observable can represent synchronous data, a single asynchronous response, or a long-lived event stream. Many sources are lazy, meaning subscription starts the work, but hot producers can exist independently of subscribers. A custom Observable should return teardown logic for resources it creates. The abstraction supports cancellation, but cancellation only does what the source implements. I avoid assuming all Observables are asynchronous or that every subscription shares the same producer.

**Real-World Analogy or Example:** Subscribing to a delayed notification schedules a timer, and cancellation clears it.

**Implementation Details:** Independent custom source:

```typescript
import { Observable } from 'rxjs';
const reminder$ = new Observable<string>(subscriber => {
  const timer = setTimeout(() => {
    subscriber.next('Time to review');
    subscriber.complete();
  }, 50);
  return () => clearTimeout(timer);
});
const subscription = reminder$.subscribe(message => console.log(message));
subscription.unsubscribe(); // Cancels before the timer fires.
```

Prefer built-in creation functions when available; custom sources must handle resource ownership correctly.

<a id="s9-observer"></a>
### Observer

**Simplest Definition:** An observer is a set of callbacks for a stream's next, error, and complete notifications.

**How to Explain in an Interview:**
> I treat an observer as the destination of stream notifications. Next handles data, error handles a terminal failure, and complete handles normal termination. Completion does not carry a final value, and no next notifications follow a terminal event. In application code I usually pass a partial observer object to subscribe, especially when errors need an explicit path. I keep transformation inside operators so the observer remains a small boundary for rendering or another deliberate side effect.

**Real-World Analogy or Example:** A file-upload UI receives progress values, then either a completion signal or a visible failure.

**Implementation Details:** Independent observer with a visible demo failure state:

```typescript
import { Observer, throwError } from 'rxjs';
const screen = { message: '' };
const observer: Observer<number> = {
  next: percent => { screen.message = `${percent}%`; },
  error: () => { screen.message = 'Upload failed. Retry is available.'; },
  complete: () => { screen.message = 'Upload complete'; }
};
throwError(() => new Error('Demo failure')).subscribe(observer);
console.log(screen.message); // Upload failed. Retry is available.
```

In Angular, bind equivalent signal state into the template; mutating an arbitrary plain object is only a console demonstration.

<a id="s9-subscription"></a>
### Subscription

**Simplest Definition:** A Subscription is the handle for an active Observable execution and its teardown.

**How to Explain in an Interview:**
> A Subscription represents the resource side of a stream, not the stream's values. I can unsubscribe to release work, inspect closed, or group teardown handles with add. Finite streams release themselves on completion, while timers and event streams can remain active indefinitely. In Angular I usually prefer AsyncPipe or takeUntilDestroyed over manual subscription collections. Manual grouping is still useful at non-Angular boundaries, but its owner must reliably execute cleanup.

**Real-World Analogy or Example:** Closing a monitoring panel stops all subscriptions that panel started.

**Implementation Details:** Independent manual owner with immediate explicit cleanup:

```typescript
import { Subscription, interval } from 'rxjs';
const owner = new Subscription();
owner.add(interval(1000).subscribe(value => console.log('A', value)));
owner.add(interval(2000).subscribe(value => console.log('B', value)));
owner.unsubscribe();
console.log(owner.closed); // true
```

This demonstration intentionally stops immediately. A real owner calls cleanup when its workflow or lifetime ends.

<a id="s9-subscribe"></a>
### subscribe()

**Simplest Definition:** `subscribe()` attaches an observer and starts or joins a stream execution.

**How to Explain in an Interview:**
> I subscribe at the edge where data becomes a side effect, such as rendering, logging, or starting an intentional command. Services usually return Observables so callers can compose them instead of hiding subscriptions internally. Each subscription to a cold HTTP Observable can dispatch another request, and the return value is a Subscription, not the eventual data. I avoid nested subscribe calls because higher-order operators express ordering, cancellation, and errors much more clearly.

**Real-World Analogy or Example:** Two independent subscriptions to an uncached user request can make two network calls.

**Implementation Details:** Independent cold-execution demonstration:

```typescript
import { defer, of } from 'rxjs';
let executions = 0;
const request$ = defer(() => of(++executions));
request$.subscribe(value => console.log('First', value)); // 1
request$.subscribe(value => console.log('Second', value)); // 2
```

The finite source needs no manual teardown. Real requests still need visible error handling or an error-state pipeline.

<a id="s9-pipe"></a>
### pipe()

**Simplest Definition:** `pipe()` composes operators into a new Observable without normally subscribing to it.

**How to Explain in an Interview:**
> Pipe makes a stream's processing stages explicit and type-checked from left to right. I might normalize an input, filter it, map it into a request, and recover errors into view state. Operators return new Observables rather than mutating the source. Ordering changes behavior, so trimming before distinctUntilChanged avoids treating whitespace-only differences as new searches. I keep pipelines readable and extract named transformations when a long anonymous chain starts hiding domain intent.

**Real-World Analogy or Example:** A price feed first rejects invalid prices, then converts valid prices to display units.

**Implementation Details:** Independent finite pipeline:

```typescript
import { filter, from, map } from 'rxjs';
const pricesMinor$ = from([100, -1, 250]);
const pricesMajor$ = pricesMinor$.pipe(
  filter(price => price >= 0),
  map(price => price / 100)
);
pricesMajor$.subscribe(price => console.log(price)); // 1, 2.5
```

For invalid business data, silently filtering may be inappropriate; this demo treats negative entries as explicitly unwanted samples.

<a id="s9-unsubscription"></a>
### Unsubscription

**Simplest Definition:** Unsubscription stops a consumer's participation and invokes the source's teardown logic.

**How to Explain in an Interview:**
> I unsubscribe when a consumer no longer needs a long-lived stream, especially for events, intervals, and shared state. Finite HTTP requests normally complete, but canceling them when a component disappears still avoids stale effects. Unsubscription is not the same as completion and does not invoke an observer's complete callback. It also cannot reverse a request the server already processed. I place lifecycle teardown after higher-order mapping so active inner work is released along with the outer stream.

**Real-World Analogy or Example:** Leaving a live dashboard disconnects its timer-driven updates.

**Implementation Details:** Independent timer with finite automatic unsubscription:

```typescript
import { finalize, interval, takeUntil, timer } from 'rxjs';
interval(100).pipe(
  takeUntil(timer(350)),
  finalize(() => console.log('Released polling timer'))
).subscribe(value => console.log(value));
```

For Angular component ownership, prefer `takeUntilDestroyed` or `AsyncPipe` rather than a timer-based lifetime.

<a id="s9-2"></a>
## 9.2 RxJS Subjects

**Simplest Definition:** Subjects are multicast Observables that can also receive imperative notifications.

**How to Explain in an Interview:**
> A Subject bridges imperative events into a stream and sends notifications to all current subscribers. Its variants differ mainly in what late subscribers receive: nothing, the latest state, a bounded history, or a final value on completion. I keep the writable Subject private so consumers cannot emit arbitrary state changes. Subjects are useful, but they add lifecycle and mutation concerns; if a stream can be derived directly from existing sources, an extra Subject may be unnecessary.

**Real-World Analogy or Example:** A refresh button emits a transient event, while a selected-account store exposes the current account.

**Implementation Details:** Independent encapsulated event source:

```typescript
import { Subject } from 'rxjs';
export class RefreshEvents {
  private readonly refreshSubject = new Subject<void>();
  readonly refresh$ = this.refreshSubject.asObservable();
  requestRefresh() { this.refreshSubject.next(); }
}
```

Consumers own their subscriptions. Calling `complete()` is not a substitute for unregistering every consumer from a still-active shared stream.

<a id="s9-subject"></a>
### Subject

**Simplest Definition:** A plain Subject broadcasts new notifications to current subscribers without replaying older values.

**How to Explain in an Interview:**
> I use a plain Subject for transient events such as refresh requests or panel actions. A late subscriber does not receive events emitted before it subscribed, which is correct for many notifications but wrong for current state. By default next delivers synchronously, so subscribers can run before the emitting method returns. I expose only asObservable and keep emission behind named methods. If missing an event would violate a business guarantee, a transient in-memory Subject is not a durable messaging system.

**Real-World Analogy or Example:** A bell rings for people currently in the room; newcomers do not hear earlier rings.

**Implementation Details:** Independent finite demonstration:

```typescript
import { Subject } from 'rxjs';
const refresh = new Subject<string>();
refresh.next('before subscription');
refresh.subscribe(value => console.log(value));
refresh.next('refresh now'); // Only this value is observed.
refresh.complete();
```

Use state replay or persistence when late consumers require past information; do not make a Subject masquerade as an audit log.

<a id="s9-behavior"></a>
### BehaviorSubject

**Simplest Definition:** A BehaviorSubject stores an initial/current value and emits it immediately to active new subscribers.

**How to Explain in an Interview:**
> I use BehaviorSubject for observable current state when I have a meaningful initial value. New subscribers immediately receive the current state, unlike a plain Subject. That makes it useful for selection or filters, but a fabricated initial value can cause premature requests or UI flicker. I prefer an explicit loading or unknown state when initialization is asynchronous. Synchronous value access is available, but overusing it can turn reactive code back into loosely coordinated mutable state.

**Real-World Analogy or Example:** A newly opened toolbar immediately learns the currently selected project.

**Implementation Details:** Independent state container:

```typescript
import { BehaviorSubject } from 'rxjs';
type Selection = { kind: 'none' } | { kind: 'selected'; id: string };
export class ProjectSelection {
  private readonly state = new BehaviorSubject<Selection>({ kind: 'none' });
  readonly selection$ = this.state.asObservable();
  select(id: string) { this.state.next({ kind: 'selected', id }); }
}
```

Avoid mutating previously emitted objects. A completed BehaviorSubject does not replay its last value to later subscribers as ReplaySubject does.

<a id="s9-replay"></a>
### ReplaySubject

**Simplest Definition:** A ReplaySubject replays a configured buffer of past notifications to new subscribers.

**How to Explain in an Interview:**
> I use ReplaySubject when a late subscriber needs recent history but there is no sensible initial value. Buffer size and time window must be deliberate because unbounded history retains memory and possibly sensitive data. It differs from BehaviorSubject by not requiring a seed and by supporting more than one historical value. Replay also retains terminal behavior. It is not automatically a cache with expiration-triggered refetch; retaining events and deciding when to fetch again are separate policies.

**Real-World Analogy or Example:** A status panel opened late shows the most recent two deployment milestones.

**Implementation Details:** Independent bounded replay:

```typescript
import { ReplaySubject } from 'rxjs';
const milestones = new ReplaySubject<string>(2);
milestones.next('queued');
milestones.next('building');
milestones.next('deploying');
milestones.subscribe(value => console.log(value)); // building, deploying
milestones.complete();
```

A time window trims replay eligibility; it does not by itself schedule new network work when cached values become old.

<a id="s9-async-subject"></a>
### AsyncSubject

**Simplest Definition:** An AsyncSubject emits only its last value, and only after successful completion.

**How to Explain in an Interview:**
> AsyncSubject is useful when consumers care only about one final result after a process completes. Intermediate values are ignored, and if the subject never completes, subscribers never receive a result. An error is forwarded instead of a successful final value. Late subscribers can receive the completed result. It resembles promise-style delivery but remains an Observable abstraction, so I choose it deliberately rather than confusing its name with the general concept of asynchronous streams.

**Real-World Analogy or Example:** A calculation publishes its final score only when all calculation stages finish.

**Implementation Details:** Independent finite demonstration:

```typescript
import { AsyncSubject } from 'rxjs';
const result = new AsyncSubject<number>();
result.subscribe(value => console.log('Final score', value));
result.next(10);
result.next(42);
result.complete(); // Emits 42, then completes.
result.subscribe(value => console.log('Late result', value)); // 42
```

A pipeline using `last()` or a shared finite request may be simpler when the source already exists.

<a id="s9-3"></a>
## 9.3 Transformation Operators

**Simplest Definition:** Transformation operators change emitted values or map them into coordinated inner streams.

**How to Explain in an Interview:**
> I separate synchronous transformation from asynchronous flattening. Map converts one value into another, while switchMap, mergeMap, concatMap, and exhaustMap manage inner Observables with different concurrency rules. The correct choice comes from the business requirement: newest wins, work can overlap, order must be preserved, or repeated triggers should be ignored. Choosing by habit can lose writes or overload a server. I make failure scope and teardown explicit in the same pipeline.

**Real-World Analogy or Example:** Search uses latest-wins behavior, but ordered draft writes may need serialization.

**Implementation Details:** Independent finite ordered transformation:

```typescript
import { concatMap, delay, from, map, of } from 'rxjs';
from([1, 2, 3]).pipe(
  map(id => ({ id, label: `Task ${id}` })),
  concatMap(task => of(task.label).pipe(delay(10)))
).subscribe(label => console.log(label));
```

This simulated delay is not a request implementation. For actual writes, preserve errors and provide visible retry or conflict handling.

<a id="s9-map"></a>
### map

**Simplest Definition:** `map` synchronously projects each emitted value to another value.

**How to Explain in an Interview:**
> I use map for pure transformations such as selecting a field or converting a DTO into a view model. It preserves the number and order of ordinary next notifications unless the projection throws. Returning an Observable from map creates an Observable of Observables; it does not subscribe to the inner work. For asynchronous composition I use a flattening operator. I keep side effects in a deliberate boundary or tap rather than hiding them in a projection.

**Real-World Analogy or Example:** Convert product prices in minor units into formatted display labels.

**Implementation Details:** Independent finite projection:

```typescript
import { from, map } from 'rxjs';
from([{ priceMinor: 1250 }, { priceMinor: 990 }]).pipe(
  map(product => (product.priceMinor / 100).toFixed(2))
).subscribe(label => console.log(label)); // 12.50, 9.90
```

For currency UI use `Intl.NumberFormat` or Angular's currency formatting with an explicit currency; `toFixed` is only numeric formatting.

<a id="s9-switch"></a>
### switchMap

**Simplest Definition:** `switchMap` subscribes to the newest inner stream and unsubscribes from the previous one.

**How to Explain in an Interview:**
> I choose switchMap when a new input makes the previous result obsolete, such as search text or a selected record ID. It releases the previous inner subscription and forwards only the latest active inner stream. With HttpClient this generally aborts the old transport, but it does not undo backend work already performed. That makes switchMap a poor default for must-complete writes. I catch request errors inside the mapping when the outer input stream should remain usable.

**Real-World Analogy or Example:** Typing “angular” supersedes a slower request for “ang.”

**Implementation Details:** Independent finite latest-wins demonstration:

```typescript
import { delay, from, of, switchMap } from 'rxjs';
from(['ang', 'angular']).pipe(
  switchMap(term => of(`Results for ${term}`).pipe(delay(20)))
).subscribe(result => console.log(result)); // Only Results for angular
```

Both outer values arrive synchronously, so the first delayed inner stream is canceled before it emits.

<a id="s9-merge-map"></a>
### mergeMap

**Simplest Definition:** `mergeMap` runs inner streams concurrently and merges their results as they arrive.

**How to Explain in an Interview:**
> I use mergeMap for independent work where completion order is not important. I normally set a concurrency limit for bulk requests so the browser and server are not flooded. Results arrive in completion order rather than input order, so I preserve identifiers when I need to correlate them. A single inner error normally fails the whole result stream; independent per-item recovery must be explicit. Limiting active work does not automatically bound a backlog from a very fast producer.

**Real-World Analogy or Example:** Generate several independent thumbnails with only two jobs active at once.

**Implementation Details:** Independent bounded concurrent simulation:

```typescript
import { delay, from, mergeMap, of } from 'rxjs';
from([1, 2, 3, 4]).pipe(
  mergeMap(id => of({ id, thumbnail: `thumb-${id}` }).pipe(
    delay(id % 2 === 0 ? 10 : 30)
  ), 2)
).subscribe(result => console.log(result));
```

This emits out of input order. For real APIs, map each failure into an explicit per-item error state only if partial success is acceptable.

<a id="s9-concat-map"></a>
### concatMap

**Simplest Definition:** `concatMap` queues outer values and runs their inner streams one at a time in order.

**How to Explain in an Interview:**
> I choose concatMap when the next operation must wait for the previous one to complete, such as ordered draft revisions. Unlike switchMap it does not cancel earlier work, and unlike mergeMap it does not overlap it. A never-completing inner stream blocks the queue, while rapid input can create a large backlog. I therefore reduce unnecessary changes before queuing and define what a failed write should do: stop, retry safely, or surface an explicit item failure.

**Real-World Analogy or Example:** Save revision two only after revision one is acknowledged.

**Implementation Details:** Independent ordered simulation:

```typescript
import { concatMap, delay, from, of } from 'rxjs';
from(['revision-1', 'revision-2', 'revision-3']).pipe(
  concatMap(revision => of(`Saved ${revision}`).pipe(delay(20)))
).subscribe(message => console.log(message));
```

Serialization in one browser is not cross-client concurrency control. Production saves still need versions, failure handling, and safe retry semantics.

<a id="s9-exhaust"></a>
### exhaustMap

**Simplest Definition:** `exhaustMap` ignores new outer emissions while its current inner stream remains active.

**How to Explain in an Interview:**
> I use exhaustMap when repeated triggers should be ignored until one operation finishes, such as a login submission. It does not queue the ignored values, so it is inappropriate when every event must be processed. An inner error must be recovered inside the mapping if later clicks should still work. It helps prevent accidental repeated UI actions, but it does not guarantee exactly-once server processing. Critical writes still require backend idempotency and a reconciliation strategy.

**Real-World Analogy or Example:** Multiple rapid clicks on Submit start only one active request.

**Implementation Details:** Independent finite trigger simulation:

```typescript
import { delay, exhaustMap, from, of } from 'rxjs';
from(['click-1', 'click-2', 'click-3']).pipe(
  exhaustMap(click => of(`Processed ${click}`).pipe(delay(20)))
).subscribe(message => console.log(message)); // Processed click-1
```

In a form, validate before accepting a trigger, show saving/error state, and avoid silently discarding materially different submissions.

<a id="s9-4"></a>
## 9.4 Filtering Operators

**Simplest Definition:** Filtering operators control which values are forwarded or when a stream stops.

**How to Explain in an Interview:**
> I use filtering operators to reduce unnecessary work and express lifetime rules. Filter removes values that do not satisfy a predicate, debounceTime waits for quiet input, and distinctUntilChanged suppresses consecutive duplicates. Take and lifecycle operators control completion and teardown. Ordering matters: normalizing before duplicate comparison changes what counts as equivalent. I avoid filtering away an invalid state if the UI needs to display it, because suppressing a value is not the same as explaining a validation error.

**Real-World Analogy or Example:** A search box trims input and skips repeated terms before contacting the server.

**Implementation Details:** Independent finite stream:

```typescript
import { distinctUntilChanged, filter, from, map, take } from 'rxjs';
from([' a ', 'ab', 'ab', 'abc', 'abcd']).pipe(
  map(term => term.trim()),
  filter(term => term.length >= 2),
  distinctUntilChanged(),
  take(2)
).subscribe(term => console.log(term)); // ab, abc
```

Short search terms may need an explicit idle view instead of simply leaving old results on screen.

<a id="s9-filter"></a>
### filter

**Simplest Definition:** `filter` forwards only values for which a predicate returns true.

**How to Explain in an Interview:**
> Filter selects notifications; it does not modify their values or report why others were rejected. A TypeScript type predicate can also narrow downstream types, which is helpful when removing null from optional state. The stream still completes or errors according to the source. I use it for events I genuinely want to ignore, not to hide invalid API data or application failures. Those situations need validation and an explicit error or unavailable state.

**Real-World Analogy or Example:** Only selected customer IDs should trigger customer-specific processing.

**Implementation Details:** Independent type-narrowing example:

```typescript
import { filter, from, map } from 'rxjs';
from(['42', null, '43'] as (string | null)[]).pipe(
  filter((id): id is string => id !== null),
  map(id => `/customers/${encodeURIComponent(id)}`)
).subscribe(url => console.log(url));
```

If a null selection should clear the screen, handle it as an idle state rather than filtering it out and retaining stale content.

<a id="s9-debounce"></a>
### debounceTime

**Simplest Definition:** `debounceTime` emits the latest pending value after the source has stayed quiet for a configured duration.

**How to Explain in an Interview:**
> I use debounceTime for bursty interactions such as typing, where intermediate values are less useful than the user's paused input. It reduces request volume but adds a deliberate delay, so I do not apply it to every button or accessibility interaction. It does not cancel an already running request by itself; that requires an appropriate flattening operator. A continuously active source can postpone output indefinitely, and completion flushes a pending value rather than waiting for the full quiet period.

**Real-World Analogy or Example:** Search waits until the user pauses instead of sending one request per keystroke.

**Implementation Details:** Independent timed typing simulation:

```typescript
import { debounceTime, map, take, timer } from 'rxjs';
timer(0, 40).pipe(
  take(3),
  map(index => ['a', 'an', 'angular'][index]),
  debounceTime(100)
).subscribe(term => console.log(term)); // angular, flushed at completion
```

For live form input, normalize and compare values deliberately; use `AsyncPipe` or lifecycle teardown for the ongoing valueChanges stream.

<a id="s9-distinct"></a>
### distinctUntilChanged

**Simplest Definition:** `distinctUntilChanged` suppresses a value when it is equal to the most recently forwarded value.

**How to Explain in an Interview:**
> DistinctUntilChanged removes consecutive duplicates, not all duplicates throughout a stream's history. Its default comparison is strict equality, so two newly created objects with identical properties are still different references. I provide a comparator or project a stable key when value equality is what the feature needs. Immutable updates matter: mutating an already emitted object can defeat comparison. I also place normalization before comparison when differences such as surrounding whitespace should not trigger fresh work.

**Real-World Analogy or Example:** Re-emitting the same selected record object shape should not reload its details.

**Implementation Details:** Independent comparator:

```typescript
import { distinctUntilChanged, from } from 'rxjs';
from([{ id: '1' }, { id: '1' }, { id: '2' }, { id: '1' }]).pipe(
  distinctUntilChanged((previous, current) => previous.id === current.id)
).subscribe(value => console.log(value.id)); // 1, 2, 1
```

The last `1` is forwarded because it differs from the preceding forwarded `2`.

<a id="s9-take"></a>
### take

**Simplest Definition:** `take(n)` forwards at most the first `n` values and then completes its output.

**How to Explain in an Interview:**
> I use take for a bounded snapshot of a stream, such as consuming one confirmed selection. It releases the upstream subscription once enough values arrive. Take one does not wait for a meaningful value automatically, so I filter an initial unknown state first when appropriate. It also does not guarantee a value will arrive; a never-emitting source still needs a timeout or external cancellation. If the source errors first, take does not turn that failure into completion.

**Real-World Analogy or Example:** A one-time dialog action uses the first non-null selected account.

**Implementation Details:** Independent bounded selection:

```typescript
import { filter, from, take } from 'rxjs';
from([null, 'account-7', 'account-8'] as (string | null)[]).pipe(
  filter((id): id is string => id !== null),
  take(1)
).subscribe(id => console.log(id)); // account-7
```

The output completes after the first real selection. `take(0)` completes without subscribing for values.

<a id="s9-until"></a>
### takeUntil

**Simplest Definition:** `takeUntil` completes its output when a notifier emits a value.

**How to Explain in an Interview:**
> TakeUntil is useful when a separate event owns cancellation, such as closing a panel or ending a workflow. The notifier must emit; merely completing it does not stop the source. I place it after higher-order mapping when cancellation should also release active inner work. A plain Subject does not replay old cancellation events to subscriptions created later, so lifetime ownership still matters. In Angular component code, takeUntilDestroyed usually reduces the manual notifier boilerplate.

**Real-World Analogy or Example:** Stop reading progress updates when a user closes the progress panel.

**Implementation Details:** Independent manual cancellation demonstration:

```typescript
import { Subject, finalize, interval, takeUntil } from 'rxjs';
const close$ = new Subject<void>();
interval(1000).pipe(
  takeUntil(close$),
  finalize(() => console.log('Panel updates released'))
).subscribe(value => console.log(value));
close$.next(); // Emits cancellation; close$.complete() alone would not do this.
close$.complete();
```

Do not create new panel subscriptions after this owner has closed; create a fresh owner for a new panel lifetime.

<a id="s9-destroyed"></a>
### takeUntilDestroyed

**Simplest Definition:** Angular's `takeUntilDestroyed` completes a stream when its associated `DestroyRef` is destroyed.

**How to Explain in an Interview:**
> I use takeUntilDestroyed for imperative Angular subscriptions tied to a component or service lifetime. Without an explicit DestroyRef it must be called in an injection context, such as a field initializer or constructor. For a method called later, I capture DestroyRef first and pass it explicitly. I place the operator after flattening to release inner subscriptions too. Its lifetime follows the injected owner, so a root service's destruction is not the same as a feature component disappearing.

**Real-World Analogy or Example:** A component timer stops automatically when the component is removed.

**Implementation Details:** Independent component:

```typescript
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
@Component({ standalone: true, selector: 'app-clock',
  template: '<p>Ticks: {{ ticks() }}</p>' })
export class Clock {
  private readonly destroyRef = inject(DestroyRef);
  readonly ticks = signal(0);
  constructor() {
    interval(1000).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => this.ticks.set(value + 1));
  }
}
```

For simple stream rendering, `AsyncPipe` may remove the imperative subscription entirely.

<a id="s9-5"></a>
## 9.5 Combination Operators

**Simplest Definition:** Combination operators coordinate values or execution from several source streams.

**How to Explain in an Interview:**
> I choose a combination operator from its emission and completion rules. CombineLatest models a continuously derived view, forkJoin waits for final values from finite tasks, merge forwards independent events, and concat runs sources sequentially. WithLatestFrom lets one trigger sample supporting state. The wrong choice can leave a screen waiting forever or repeatedly reload data. I check whether every source emits, whether every source completes, and which source should actually cause the next UI update.

**Real-World Analogy or Example:** A checkout total reacts to both cart and discount, while initial page bootstrap may await several finite API calls.

**Implementation Details:** Operator checklist:

| Operator | Emits when | Key caveat |
|---|---|---|
| `combineLatest` | Any source emits after all have emitted | Needs initial value from each |
| `forkJoin` | All sources complete with values | Infinite source prevents result |
| `merge` | Any source emits | Interleaves results |
| `concat` | Current source emits, then next after completion | Earlier infinite source blocks later ones |
| `withLatestFrom` | Primary emits after others have values | Supporting changes do not trigger output |

```typescript
import { forkJoin, of } from 'rxjs';
forkJoin({ profile: of('Ada'), permissions: of(['read']) })
  .subscribe(result => console.log(result));
```

<a id="s9-combine"></a>
### combineLatest

**Simplest Definition:** `combineLatest` emits the latest value from every input whenever one changes, after all inputs have emitted.

**How to Explain in an Interview:**
> I use combineLatest for derived state that depends on multiple ongoing sources, such as a price and quantity. It waits until every source supplies a first value, so an unseeded event stream can leave the output silent. I add a meaningful initial value only when the domain supports it, not just to force rendering. If one source errors, the combination errors unless recovery is designed. It is not the same as waiting for all sources to finish.

**Real-World Analogy or Example:** Changing either quantity or unit price updates an order-line total.

**Implementation Details:** Independent finite current-state demonstration:

```typescript
import { BehaviorSubject, combineLatest, map } from 'rxjs';
const quantity = new BehaviorSubject(2);
const price = new BehaviorSubject(10);
const subscription = combineLatest([quantity, price]).pipe(
  map(([count, unit]) => count * unit)
).subscribe(total => console.log(total)); // 20
quantity.next(3); // 30
subscription.unsubscribe();
quantity.complete();
price.complete();
```

Large derived models should avoid unnecessary object creation or add deliberate equality comparisons downstream.

<a id="s9-fork"></a>
### forkJoin

**Simplest Definition:** `forkJoin` emits one collection of final values after all inputs have emitted and completed.

**How to Explain in an Interview:**
> ForkJoin fits independent finite requests that must all succeed before a screen can initialize. It subscribes to the inputs and waits for completion, then emits their final values. An ongoing interval prevents a result, and an input completing without a value can cause no combined result. One error normally fails the whole group. If partial success is acceptable, I model per-request outcomes explicitly instead of catching everything as empty data and pretending initialization succeeded.

**Real-World Analogy or Example:** Open a management page after both profile and permission requests finish.

**Implementation Details:** Independent finite request simulation:

```typescript
import { delay, forkJoin, of } from 'rxjs';
forkJoin({
  profile: of({ name: 'Ada' }).pipe(delay(10)),
  permissions: of(['read', 'edit']).pipe(delay(20))
}).subscribe({
  next: result => console.log('Ready', result),
  error: error => console.error('Initialization failed', error)
});
```

These sources do not fail, but the observer shows the failure boundary. A real UI must render an initialization error and recovery action.

<a id="s9-merge"></a>
### merge

**Simplest Definition:** `merge` forwards values from multiple subscribed sources as they arrive.

**How to Explain in an Interview:**
> I use merge when several independent sources represent the same kind of event, such as multiple refresh triggers. It does not pair values or wait for all sources to emit first. Timing determines interleaving, and output completes only when all subscribed sources complete. I map events into a consistent shape before combining them so downstream logic knows their origin if needed. A source error normally fails the merged stream, so recovery needs a deliberate scope.

**Real-World Analogy or Example:** Both a toolbar refresh and a keyboard shortcut trigger the same reload workflow.

**Implementation Details:** Independent finite event sources:

```typescript
import { map, merge, timer } from 'rxjs';
const toolbar$ = timer(10).pipe(map(() => ({ source: 'toolbar' as const })));
const shortcut$ = timer(20).pipe(map(() => ({ source: 'shortcut' as const })));
merge(toolbar$, shortcut$).subscribe(event => console.log(event.source));
```

For real DOM events, use `fromEvent` with owner teardown or framework bindings, and prevent default keyboard behavior only when appropriate.

<a id="s9-concat"></a>
### concat

**Simplest Definition:** `concat` subscribes to sources in sequence, moving to the next only when the current source completes.

**How to Explain in an Interview:**
> I use concat when stream phases must happen in order, such as showing cached data before a fresh server response. It differs from merge because later sources are not subscribed immediately. That also means events from a hot later source may be missed while waiting. A source that never completes prevents subsequent sources from starting, and an error stops the sequence unless handled. I distinguish this fixed-source sequencing from concatMap, which queues work created from incoming values.

**Real-World Analogy or Example:** Render a local draft immediately, then replace it with a refreshed version.

**Implementation Details:** Independent finite staged values:

```typescript
import { concat, delay, of } from 'rxjs';
const cached$ = of({ source: 'cache', name: 'Old name' });
const refreshed$ = of({ source: 'server', name: 'Updated name' }).pipe(delay(20));
concat(cached$, refreshed$).subscribe(value => console.log(value));
```

Mark cached data as potentially stale. A refresh failure should show a warning while preserving stale data only if that is an explicit product decision.

<a id="s9-with-latest"></a>
### withLatestFrom

**Simplest Definition:** `withLatestFrom` enriches a primary source emission with the latest values from supporting sources.

**How to Explain in an Interview:**
> I use withLatestFrom when one event should trigger work and other streams merely supply context. For example, a Save click samples the latest draft without every draft edit causing a save. It waits until supporting streams have emitted, so I provide meaningful state initialization. Unlike combineLatest, changes in supporting streams alone do not produce output. I validate the sampled data before a command and avoid assuming the sampled client state is current enough to authorize a server operation.

**Real-World Analogy or Example:** A checkout click samples the latest delivery option and cart snapshot.

**Implementation Details:** Independent event and state example:

```typescript
import { BehaviorSubject, Subject, withLatestFrom } from 'rxjs';
const save = new Subject<void>();
const draft = new BehaviorSubject('Initial draft');
const subscription = save.pipe(withLatestFrom(draft))
  .subscribe(([, value]) => console.log('Save', value));
draft.next('Edited draft'); // Does not trigger output.
save.next(); // Save Edited draft
subscription.unsubscribe();
save.complete();
draft.complete();
```

State snapshots do not lock the backend; use concurrency checks for shared records.

<a id="s9-6"></a>
## 9.6 Advanced RxJS

**Simplest Definition:** Advanced RxJS design makes execution sharing, nested concurrency, errors, and resource ownership explicit.

**How to Explain in an Interview:**
> The difficult RxJS bugs usually come from assumptions about execution and lifetime. I ask whether a source is shared, whether a new subscriber reruns work, what happens on error, and who cancels active inner streams. I then choose multicasting and flattening operators deliberately rather than adding shareReplay or catchError everywhere. The trade-off is managing complexity: a well-named small pipeline is valuable, but a deeply nested reactive abstraction can be harder to maintain than a straightforward workflow.

**Real-World Analogy or Example:** Two widgets share one user request, but logout must invalidate the result rather than replay the previous user's data.

**Implementation Details:** Independent lazy shared finite work:

```typescript
import { defer, of, shareReplay } from 'rxjs';
let builds = 0;
const shared$ = defer(() => of({ build: ++builds })).pipe(
  shareReplay({ bufferSize: 1, refCount: true })
);
shared$.subscribe(value => console.log(value));
shared$.subscribe(value => console.log(value)); // Same completed result.
```

Sharing policy is not invalidation policy. Define when to recreate or reset a user-specific cache.

<a id="s9-hot-cold"></a>
### Hot vs Cold Observables

**Simplest Definition:** Cold sources create producer work per subscription; hot producers exist independently and can be shared by subscribers.

**How to Explain in an Interview:**
> I think about producer ownership rather than labeling syntax. A cold HTTP request normally starts separately for each subscription, while a Subject forwards events from an externally driven producer to current subscribers. Hot sources can lose events before subscription, and cold sources can duplicate expensive work. Operators such as sharing can change the subscription relationship. The distinction does not mean synchronous versus asynchronous, and wrapping an already running promise does not make its original work lazy.

**Real-World Analogy or Example:** A fresh video playback per viewer is cold-like; a live broadcast is hot-like.

**Implementation Details:** Independent contrast:

```typescript
import { Subject, defer, of } from 'rxjs';
let runs = 0;
const cold$ = defer(() => of(++runs));
cold$.subscribe(console.log); // 1
cold$.subscribe(console.log); // 2
const hot$ = new Subject<number>();
hot$.next(1); // Nobody listening.
hot$.subscribe(console.log);
hot$.next(2); // 2
hot$.complete();
```

For lazy promise creation, use `defer(() => promiseFactory())`, not `from(promiseFactory())` created ahead of time.

<a id="s9-share"></a>
### shareReplay

**Simplest Definition:** `shareReplay` multicasts one source subscription and replays a bounded number of recent values.

**How to Explain in an Interview:**
> I use shareReplay to share expensive stream work and provide the latest result to late subscribers. I specify bufferSize and refCount rather than relying on defaults. RefCount can disconnect an unfinished source when the final consumer leaves, but a successfully completed HTTP response can remain cached; it is not automatic refresh or logout invalidation. Placement relative to error recovery also matters because a recovered error-state value may be cached as ordinary successful data.

**Real-World Analogy or Example:** Header and settings view reuse one profile fetch while a session service owns cache invalidation.

**Implementation Details:** Independent API service:

```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { shareReplay } from 'rxjs';
@Injectable({ providedIn: 'root' })
export class ProfileApi {
  private readonly http = inject(HttpClient);
  readonly profile$ = this.http.get<{ id: string; name: string }>('/api/me').pipe(
    shareReplay({ bufferSize: 1, refCount: true })
  );
}
```

Requires `provideHttpClient()`. Consumers must handle errors visibly. Recreate/invalidate this cache on session changes; do not assume refCount clears a completed response.

<a id="s9-error"></a>
### Error Handling

**Simplest Definition:** RxJS errors terminate a stream unless an operator deliberately replaces that failed portion.

**How to Explain in an Interview:**
> I place error recovery where the application can make an honest decision. Inside a request mapping, catchError can turn one failure into a visible state while preserving future refresh events. Outside the mapping, it may replace the whole interaction stream and end retries. I distinguish recovery values from valid data and use finalize for cleanup rather than treating complete as universal cleanup. Retrying resubscribes and can repeat side effects, so writes require extra safeguards.

**Real-World Analogy or Example:** One failed search shows a message but does not stop future searches.

**Implementation Details:** Independent finite failure-to-state example:

```typescript
import { catchError, of, throwError } from 'rxjs';
type State = { kind: 'error'; message: string };
throwError(() => new Error('Demo unavailable')).pipe(
  catchError(() => of<State>({
    kind: 'error', message: 'Search unavailable. Try another request.'
  }))
).subscribe(state => console.log(state.message));
```

In Angular, render the state in the template. Do not recover with `of([])` unless an actual empty successful result is the intended domain meaning.

<a id="s9-memory"></a>
### Memory Leak Prevention

**Simplest Definition:** Leak prevention releases subscriptions and retained values when their owner no longer needs them.

**How to Explain in an Interview:**
> I look beyond whether unsubscribe appears in the code. Long-lived event streams, manual nested subscriptions, unbounded replay buffers, and cached objects can all retain component state. AsyncPipe and takeUntilDestroyed make ownership clearer, while bounded buffers reduce retained history. For higher-order pipelines, teardown belongs after flattening if it must release active inner work. Root services live much longer than components, so injecting a service does not automatically give its internal subscriptions the screen's lifetime.

**Real-World Analogy or Example:** Repeatedly opening a live panel should not create another permanent timer every time.

**Implementation Details:** Independent component with template-owned teardown:

```typescript
import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { interval, map } from 'rxjs';
@Component({ standalone: true, selector: 'app-live-panel',
  imports: [AsyncPipe],
  template: '<p>Elapsed: {{ elapsed$ | async }}</p>' })
export class LivePanel {
  readonly elapsed$ = interval(1000).pipe(map(tick => tick + 1));
}
```

AsyncPipe unsubscribes when the view is destroyed or its bound Observable changes. This does not clear unrelated global caches.

<a id="s9-higher"></a>
### Higher-Order Observables

**Simplest Definition:** A higher-order Observable emits other Observables, which require an explicit flattening policy to consume.

**How to Explain in an Interview:**
> Higher-order streams appear whenever a value creates asynchronous work, such as an ID mapped to an HTTP request. Plain map gives me a stream of streams; a flattening operator decides how and when inner subscriptions run. I choose switchMap, mergeMap, concatMap, or exhaustMap based on cancellation, concurrency, ordering, and dropped-trigger requirements. This is more than syntax sugar for nested subscribe: the operator connects error propagation and teardown, which nested callbacks often leave unmanaged.

**Real-World Analogy or Example:** Each selected document ID creates a document-loading stream, but only the newest selection should remain active.

**Implementation Details:** Independent explicit higher-order construction and flattening:

```typescript
import { delay, from, map, of, switchAll } from 'rxjs';
const requests$ = from(['doc-1', 'doc-2']).pipe(
  map(id => of({ id, title: `Document ${id}` }).pipe(delay(20)))
);
requests$.pipe(switchAll()).subscribe(document => console.log(document.id));
// doc-2; map + switchAll has the corresponding latest-inner behavior.
```

For everyday code, `switchMap` expresses this common combination more directly.

<a id="s9-practices"></a>
### RxJS Best Practices

**Simplest Definition:** Good RxJS code makes data flow, concurrency, errors, and lifetime easy to reason about.

**How to Explain in an Interview:**
> I return Observables from API services, compose rather than nest subscriptions, and subscribe at clear ownership boundaries. I select flattening operators from business semantics, preserve failures as explicit states, and use AsyncPipe or lifecycle teardown. Sharing and retrying are opt-in policies with invalidation and idempotency consequences. I test time-sensitive behavior with controlled schedulers where needed. I also keep synchronous local state simple; reactive composition should reduce accidental complexity rather than make every variable a stream.

**Real-World Analogy or Example:** A refreshable account panel remains usable after an outage, cancels stale reads, and releases work when closed.

**Implementation Details:** Independent complete standalone component:

```typescript
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
@Component({ standalone: true, selector: 'app-account-panel',
  imports: [AsyncPipe],
  template: `
    <button (click)="refresh.next()">Refresh</button>
    @if (state$ | async; as state) {
      @switch (state.kind) {
        @case ('loading') { <p role="status">Loading account…</p> }
        @case ('ready') { <p>{{ state.account.name }}</p> }
        @case ('error') { <p role="alert">{{ state.message }}</p> }
      }
    }
  ` })
export class AccountPanel {
  private readonly http = inject(HttpClient);
  readonly refresh = new Subject<void>();
  readonly state$ = this.refresh.pipe(
    startWith(undefined),
    switchMap(() => this.http.get<{ name: string }>('/api/account').pipe(
      map(account => ({ kind: 'ready' as const, account })),
      catchError(() => of({
        kind: 'error' as const, message: 'Account unavailable. Use Refresh to retry.'
      })),
      startWith({ kind: 'loading' as const })
    ))
  );
}
```

Provide `provideHttpClient()` in application configuration. Validate external payloads at the API boundary for stronger runtime guarantees; a generic response type alone does not do so.
