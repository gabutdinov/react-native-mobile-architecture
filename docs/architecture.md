# Architecture

## Boundaries

TripDeck has three data boundaries:

```text
UI and navigation
       ↓
TanStack Query
       ↓
TripsRepository → JsonClient

UI and sync policy
       ↓
SavedTripsStore → AsyncStorage

TypeScript sync policy
       ↓
BackgroundSyncScheduler
      ↙                 ↘
BGTaskScheduler       WorkManager
```

`TripsRepository` is the only caller that understands trip endpoints. `tripDto.ts` validates `unknown` JSON and translates transport names and status values into `Trip` and `TripSummary`. This keeps API changes out of screens and query-key construction.

The app currently uses a deterministic `JsonClient`, but the repository is also compatible with `createFetchJsonClient`. The demo client supports cancellation and the same pagination/filter parameters as a remote endpoint.

## State ownership

TanStack Query owns remote collections and details. Query keys include every input that can change a response:

```text
trips / collection / page     / period / search / destination / status
trips / collection / infinite / period / search / destination / status
trips / detail / tripId
```

Normalized search text prevents whitespace and case differences from creating accidental identities. Infinite queries store the server cursor as their page parameter. The `AbortSignal` supplied by TanStack Query reaches the JSON client, so an obsolete request cannot become the current result for another key.

`TripsScreen` owns only controlled search input, selected filters, and whether the filter sheet is visible. The debounced value is separate because it represents a timed user-input transition, not copied server state. No global client-state store is needed.

React Navigation owns the route stack. Routes pass identifiers rather than domain objects. Detail screens can therefore resolve independently during cold launch, and stale objects are not copied into navigation state.

## Query behavior and failures

The application QueryClient uses a five-minute default stale window and a thirty-minute inactive-cache lifetime. Detail queries use a ten-minute stale window. Client HTTP errors are not retried; other failures receive two attempts. `AppState` is mapped to TanStack Query’s focus manager, making active-state refresh the reliable freshness path.

Failure UI depends on context:

- Initial collection failure replaces the empty screen and offers retry.
- Pull-to-refresh failure leaves existing trips visible and shows a notice.
- Next-page failure keeps loaded pages and places retry at the list boundary.
- A failed detail request falls back to its saved record when one exists.
- Missing linked IDs show a recoverable not-found state.
- Background failures retain the last persisted record and do not interrupt the user.

## Offline data

`SavedTripsStore` persists one envelope under the `saved-trips` key:

```text
version: 1
trips:
  - trip
  - saved_at
  - refreshed_at
```

Reads validate the envelope, timestamps, and nested trip DTO before returning domain data. Writes are serialized through a small promise queue so overlapping save/remove actions cannot overwrite a newer operation. `savedAt` records the original user action; `refreshedAt` changes whenever a fresh remote copy replaces the stored trip.

Offline query entries use an infinite stale time because their freshness is controlled explicitly by persistence writes and sync. They are invalidated after save, remove, and background refresh. The remote query remains the preferred source while the saved query supplies the fallback.

The store is intentionally not a generic key-value repository. There are no local trip edits, so operation logs or conflict resolution would add machinery without a product requirement.

## Background execution

`TripSyncService` owns synchronization semantics. It reads saved records, considers records older than six hours stale, and refreshes them sequentially. Sequential work bounds network load without introducing a concurrency pool for a small saved set. An individual request failure increments the result and leaves that record unchanged. Cancellation stops subsequent requests.

`BackgroundSyncController` schedules work only when saved trips exist. On iOS it listens for request and expiration events, passes an `AbortSignal` into the service, invalidates saved queries after work, and reports completion. It also checks for a pending request at mount so a task delivered during cold startup is not lost before event listeners attach.

The Swift implementation registers one `BGAppRefreshTask`, keeps the active task until TypeScript completes it, handles expiration, and requests a future opportunity. The Kotlin implementation enqueues one network-constrained periodic WorkManager request using `KEEP`; the worker launches a bounded Headless JS service. Neither implementation contains trip mapping, stale rules, persistence, or repository calls.

Operating-system scheduling is not a correctness dependency. The next active-state query refresh can recover even if background work never runs.

## Native module contract

The TypeScript spec in `specs/NativeBackgroundSyncScheduler.ts` defines the New Architecture module. Its product-facing operations are availability, schedule, and cancel. Request events, pending-request lookup, completion, and expiration exist only to manage the lifetime of an iOS background task. Android completes the Headless JS lifetime through the task promise.

Keeping this boundary narrow makes the platform code replaceable without duplicating domain logic.

## Deliberate trade-offs

- Complete trips are stored in one envelope. This is simple and atomic for a small set, but record-level storage would scale better.
- The remote query cache is not hydrated from AsyncStorage. Saved trips remain explicit and cannot be confused with general cache persistence.
- Demo data is deterministic and local. The fetch client exists, but authentication and a live endpoint are outside the current scope.
- List rows are not memoized. Their rendering and transformations are small; memoization would add comparison and dependency complexity without evidence of a bottleneck.
- Background sync is sequential and one-way. Editable local data would require conflict and retry semantics that do not exist here.
