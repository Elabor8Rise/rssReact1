# Decision log — Weather Dashboard (Task 1)

# Changelog

## Session 1 — Project Setup & Architecture Decisions

### Decisions

- **State management (`useReducer` vs `useState`)**: Chose `useReducer` for `SavedLocation[]` because each item has an independent async lifecycle (`idle` -> `loading` -> `success` | `error`) alongside list mutations (`add`, `remove`). A pure reducer prevents impossible states (e.g., stale error after successful refetch) and is directly unit-testable without rendering React.
- **Custom hook boundary**: Extracted `useLocalStorage<T>` as a generic reusable hook for browser storage synchronization with safe JSON parsing. Kept simple controlled form state (`city`, `units`) inline inside `SearchBar` to avoid unnecessary indirection.
- **Test strategy**: Test user-visible behavior via Testing Library accessible queries (`getByRole`, `getByLabelText`, `findByText`) and real user interactions (`userEvent`), mocking network calls at the `fetch` boundary. Test pure reducer logic and `useLocalStorage` directly via input/output contracts.
- **Units storage**: Always store `tempC` from Open-Meteo in Celsius to match the `SavedLocation` contract and convert to Fahrenheit at render time when `units === 'imperial'`.

### Changes

- Created working branch from `functional-components`.
- Added strict TypeScript domain types in `src/types/weather.ts`.
