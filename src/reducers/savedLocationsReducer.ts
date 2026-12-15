import type { SavedLocation, WeatherSnapshot } from '../types/weather';

export type SavedLocationsAction =
  | { type: 'ADD_LOCATION'; payload: SavedLocation }
  | { type: 'REMOVE_LOCATION'; payload: { id: string } }
  | { type: 'REFETCH_START'; payload: { id: string } }
  | { type: 'REFETCH_SUCCESS'; payload: { id: string; weather: WeatherSnapshot } }
  | { type: 'REFETCH_ERROR'; payload: { id: string; error: string } };

export function normalizeInitialLocations(items: SavedLocation[]): SavedLocation[] {
  return items.map((item) =>
    item.status === 'loading' ? { ...item, status: 'idle', error: undefined } : item,
  );
}

export function savedLocationsReducer(
  state: SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'ADD_LOCATION': {
      const exists = state.some((item) => item.id === action.payload.id);
      if (exists) {
        return state.map((item) => (item.id === action.payload.id ? action.payload : item));
      }
      return [action.payload, ...state];
    }

    case 'REMOVE_LOCATION':
      return state.filter((item) => item.id !== action.payload.id);

    case 'REFETCH_START':
      return state.map((item) =>
        item.id === action.payload.id ? { ...item, status: 'loading', error: undefined } : item,
      );

    case 'REFETCH_SUCCESS':
      return state.map((item) =>
        item.id === action.payload.id
          ? {
              ...item,
              weather: action.payload.weather,
              status: 'success',
              error: undefined,
            }
          : item,
      );

    case 'REFETCH_ERROR':
      return state.map((item) =>
        item.id === action.payload.id
          ? { ...item, status: 'error', error: action.payload.error }
          : item,
      );
  }
}
