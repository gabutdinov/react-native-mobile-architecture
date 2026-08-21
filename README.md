# TripDeck

TripDeck is a focused travel-planning app for browsing upcoming and previous trips, inspecting itineraries, and keeping selected trips available offline. It uses deterministic demo data so the repository can exercise realistic mobile behavior without depending on a hosted service.

## What it demonstrates

- React Native 0.87 with the New Architecture, Hermes, and strict TypeScript
- TanStack Query ownership of remote state, retries, cancellation, and cursor pagination
- Typed React Navigation routes and cold-start deep links
- Explicit DTO-to-domain mapping at the transport boundary
- Versioned offline trip persistence with AsyncStorage
- Foreground refresh through `AppState`
- Opportunistic background refresh through BGTaskScheduler and WorkManager
- A small React Native Codegen/TurboModule boundary
- Accessible controls, large-text layouts, and contextual error states
- Behavioral tests for loading, errors, search, pagination, offline use, links, and sync

## Running locally

The checked-in `.nvmrc` selects Node 22.14.0. Android builds use JDK 17. iOS requires Xcode, CocoaPods, Ruby 4.0, and the Bundler version recorded in `Gemfile.lock`.

```sh
npm ci
npm start
```

In another terminal:

```sh
npm run android
# or
npm run ios
```

Install iOS pods after cloning or changing native dependencies:

```sh
bundle install
cd ios && bundle exec pod install
```

The main verification commands are:

```sh
npm run typecheck
npm run lint
npm test -- --runInBand
```

## Architecture

Remote trip data belongs to TanStack Query. Screens supply a `TripQuery`, and query options call `TripsRepository`, which maps transport DTOs into the app’s domain model. Search text and filter-sheet state stay local to `TripsScreen`; navigation carries stable IDs rather than copied trip objects.

```text
React Native screens
        ↓
TanStack Query options
        ↓
 TripsRepository
        ↓
JSON client → DTO mapping → domain trips
```

Offline copies are a separate product concept rather than a second remote cache. `SavedTripsStore` persists complete mapped trips in one versioned envelope. Detail screens prefer a fresh remote trip and fall back to a saved copy when the request fails. A successful remote read replaces an existing saved copy without changing its original `savedAt` value.

```text
Trip detail
   ↙       ↘
remote    saved copy
   ↓         ↓
fresh wins; saved remains available on failure
```

See [docs/architecture.md](docs/architecture.md) for state ownership, failure behavior, query identities, and the native boundary.

## Engineering decisions

### TanStack Query instead of global application state

Trips are server state: they have request identity, freshness, cancellation, retry, and pagination concerns. TanStack Query handles those directly. Adding Redux or another global store would duplicate those responsibilities. The current UI state is small enough to remain in the screen that owns it.

### DTO mapping at the boundary

The demo transport deliberately uses API-shaped names and values such as `start_date`, `planned`, and `public_transit`. Runtime parsers validate unknown JSON and map it to the domain model. Screens never depend on transport naming, and malformed records fail before reaching UI code.

### Explicit offline saving

The query cache is not treated as durable storage. A user chooses “Save offline,” which stores the full trip and itinerary. This keeps cache eviction independent from the offline promise and makes cold-launch behavior deterministic.

### IDs in navigation

Routes contain `tripId` and `itemId`. Each destination resolves its own data, so a deep link does not depend on a list screen having rendered first. Supported links include:

```text
tripdeck://trips/lisbon-autumn-light
tripdeck://trips/lisbon-autumn-light/itinerary/lisbon-autumn-light-highlight
```

### Deliberate rendering choices

Previous trips use `FlatList` with stable keys. The upcoming and saved sections are short by design. Their transformations are inexpensive, so rows and callbacks are not memoized without a measured reason.

## Background refresh

TypeScript owns the sync policy: list saved trips, skip fresh records, refresh stale records sequentially, update successful results, and retain old copies after failures. Native code only asks the operating system for an execution opportunity and reports invocation or expiration across the typed module boundary.

iOS uses BGTaskScheduler and completes each task explicitly. Android uses unique periodic WorkManager work to launch one Headless JS task. Scheduling is opportunistic on both platforms; the operating system may delay or omit work. Correctness therefore relies on saved data plus foreground refresh, not on an exact background interval.

## Development scenarios

`src/app/developmentOptions.ts` selects the local demo behavior in development builds. Available transport scenarios cover empty data, initial failure, refresh failure, next-page failure, offline transport, and missing trips. Increasing `latencyMs` exercises slow-loading states. Background scheduling can also be reported as unavailable. Release builds always use the normal scenario.

## Scope

TripDeck does not include authentication, remote writes, collaborative editing, push notifications, or conflict resolution. The local store uses one versioned JSON envelope because the saved set is small. A larger product with editable offline data would likely need record-level persistence, migrations, and a more explicit reconciliation model.
