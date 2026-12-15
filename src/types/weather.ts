// src/types/weather.ts
export type Units = 'metric' | 'imperial';
export type Status = 'idle' | 'loading' | 'success' | 'error';

export interface WeatherSnapshot {
  tempC: number;
  code: number;
  fetchedAt: number;
}

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather?: WeatherSnapshot;
  status: Status;
  error?: string;
}

export interface SearchRequest {
  city: string;
  units: Units;
  requestId: number;
}
