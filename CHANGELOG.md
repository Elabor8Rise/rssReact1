## Session 1 — Project Setup, Domain Types & Architecture Decisions

### What was done

- Switched to the `functional-components` branch and created the working branch `functional-components_<github-username>`.
- Verified the toolchain (`Vite`, `React`, `TypeScript`, `Oxlint`, `Oxfmt`, `Husky`, `Vitest`, React Testing Library).
- Defined strict TypeScript domain models (`Units`, `Status`, `WeatherSnapshot`, `SavedLocation`, `SearchRequest`) in `src/types/weather.ts` with zero `any` or `@ts-ignore`.

### Decisions

#### 1. `useState` vs `useReducer` for saved locations & per-item fetch lifecycle

- **Options considered:**
  - `useState<SavedLocation[]>` with standalone pure helper functions for updates.
  - `useReducer` with a discriminated union of actions (`ADD_LOCATION`, `REMOVE_LOCATION`, `REFETCH_START`, `REFETCH_SUCCESS`, `REFETCH_ERROR`).
- **Choice:** `useReducer`.
- **Justification:** Each saved location has its own independent async lifecycle (`idle` -> `loading` -> `success` | `error`) in addition to collection mutations (add, deduplicate/update, remove). Centralizing all transitions in a single pure reducer prevents impossible states (for example, keeping a stale `error` message after a successful refetch) and makes the state logic directly unit-testable without rendering React components.

#### 2. Custom hook vs inline state

- **Options considered:**
  - Inline `localStorage.getItem` / `setItem` inside `App.tsx`.
  - Extracting persistence into a generic `useLocalStorage<T>` custom hook, while keeping form state inline.
  - Also extracting search input state into a custom hook.
- **Choice:** Extract `useLocalStorage<T>` as a reusable custom hook; keep `city` and `units` inline in `SearchBar` via `useState`.
- **Justification:** Browser storage synchronization combines lazy initialization, JSON serialization, and error handling for malformed JSON or storage quota limits — a cross-cutting concern worth isolating and testing independently. Controlled form fields in `SearchBar` are trivial and tightly coupled to that single component, so moving them to a hook would only add indirection.

#### 3. Storing temperature in Celsius (`tempC`)

- **Choice:** Always fetch and cache `tempC` in Celsius from Open-Meteo and convert to Fahrenheit at render time when `location.units === 'imperial'`.
- **Justification:** Matches the required `SavedLocation` interface (`weather?: { tempC: number; code: number; fetchedAt: number }`) without mislabeling Fahrenheit values as `tempC`, while still displaying each saved city in the units chosen at search time.

---

## Session 2 — Open-Meteo Client, Persistence & Core UI (YYYY-MM-DD)

### What was done

- Implemented Open-Meteo API integration (`src/api/weatherApi.ts`) using the Geocoding and Forecast endpoints with `AbortSignal` support and human-readable error messages.
- Added weather formatting utilities (`src/utils/weatherFormat.ts`) for temperature conversion, WMO weather code descriptions, and timestamps.
- Implemented `useLocalStorage<T>` (`src/hooks/useLocalStorage.ts`) and `savedLocationsReducer` (`src/reducers/savedLocationsReducer.ts`).
- Built controlled `SearchBar` (city input + `metric`/`imperial` selector) and `WeatherCard` components.

### Concepts discussed with AI

- **Lazy state initialization:** Passing a function `() => readStorage(key, initialValue)` to `useState` ensures `localStorage.getItem` and `JSON.parse` run only on mount, not on every render.
- **`useReducer` initializer (`normalizeInitialLocations`):** If the page reloads while a saved item was persisted with `status: 'loading'`, normalizing it back to `'idle'` on initialization prevents permanently stuck spinners.

---

## Session 3 — `useEffect` Refetching, Cleanup & Error Boundary (YYYY-MM-DD)

### What was done

- Built `SavedLocations` and `SavedLocationItem`, running per-item weather refetches inside `useEffect` triggered by `location.status === 'loading'`.
- Connected search submission in `App.tsx` to `useEffect` so both initial searches and individual refetches follow the same lifecycle and cleanup pattern.
- Implemented the class-based `ErrorBoundary` component (`src/components/ErrorBoundary.tsx`) with `getDerivedStateFromError`, `componentDidCatch`, fallback UI, reset action, and a `CrashTrigger` test button.

### Concepts discussed with AI

- **Effect cleanup with `AbortController`:** Returning `() => controller.abort()` from `useEffect` cancels in-flight requests on unmount or when a newer search starts, preventing race conditions (stale responses overwriting newer results) and state updates on unmounted components. Ignoring `AbortError` keeps the console clean.
- **Avoiding synchronous `setState` in `useEffect`:** Setting the initial `loading` state in the submit handler (`handleSearch`) rather than synchronously inside `useEffect` avoids redundant cascading renders and satisfies strict React Hooks lint rules.
- **Why Error Boundaries are still class components:** React does not currently provide hook equivalents for `getDerivedStateFromError` and `componentDidCatch`, making `ErrorBoundary` the single justified class component in the app.

---

## Session 4 — Testing, Verification & Deployment (YYYY-MM-DD)

### Decisions

#### 4. Test strategy: user-visible behavior vs implementation details

- **Choice:** Test observable behavior through accessible queries (`getByRole`, `getByLabelText`, `findByText`) and real user events (`userEvent`), mocking external HTTP calls at the `fetch` boundary (`vi.spyOn(globalThis, 'fetch')`). Test pure logic (`savedLocationsReducer`) and the custom hook (`useLocalStorage`) directly via input/output contracts.
- **What is intentionally avoided:** No assertions on internal state variable names, CSS class names, or internal React hook call counts, so tests survive refactoring and catch real UX regressions.

### What was done

- Added unit and integration tests for `savedLocationsReducer`, `useLocalStorage`, `weatherApi`, `ErrorBoundary`, and `App` (search flow, loading indicator, human-readable errors, unit conversion, save/refetch/remove, persistence across remounts, and abort-on-unmount cleanup).
- Verified `npm run lint`, `npm run format:check`, `npx tsc --noEmit`, and `npm run build`.
- Coverage results (`npx vitest run --coverage`):
  - Statements: 98.75% (threshold >= 80%)
  - Branches: 89.13% (threshold >= 50%)
  - Functions: 100% (threshold >= 50%)
  - Lines: 99.34% (threshold >= 50%)
- Deployed the application to:
