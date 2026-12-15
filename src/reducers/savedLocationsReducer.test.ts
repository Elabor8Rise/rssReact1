import { describe, expect, it } from 'vitest';
import { normalizeInitialLocations, savedLocationsReducer } from './savedLocationsReducer';
import type { SavedLocation } from '../types/weather';

const sampleLocation: SavedLocation = {
  id: '52.2297,21.0122',
  name: 'Warsaw, Poland',
  latitude: 52.2297,
  longitude: 21.0122,
  units: 'metric',
  weather: { tempC: 18, code: 0, fetchedAt: 1000 },
  status: 'success',
};

describe('savedLocationsReducer — collection operations', () => {
  it('adds a new location to the top of the list', () => {
    const result = savedLocationsReducer([], {
      type: 'ADD_LOCATION',
      payload: sampleLocation,
    });
    expect(result).toEqual([sampleLocation]);
  });

  it('updates an existing location instead of duplicating it', () => {
    const updated: SavedLocation = { ...sampleLocation, units: 'imperial' };
    const result = savedLocationsReducer([sampleLocation], {
      type: 'ADD_LOCATION',
      payload: updated,
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.units).toBe('imperial');
  });

  it('removes a location by id', () => {
    const result = savedLocationsReducer([sampleLocation], {
      type: 'REMOVE_LOCATION',
      payload: { id: sampleLocation.id },
    });
    expect(result).toEqual([]);
  });
});

describe('savedLocationsReducer — refetch lifecycle and init', () => {
  it('handles loading -> error -> success transitions', () => {
    const loadingState = savedLocationsReducer([sampleLocation], {
      type: 'REFETCH_START',
      payload: { id: sampleLocation.id },
    });
    expect(loadingState[0]?.status).toBe('loading');
    expect(loadingState[0]?.error).toBeUndefined();

    const errorState = savedLocationsReducer(loadingState, {
      type: 'REFETCH_ERROR',
      payload: { id: sampleLocation.id, error: 'Network error' },
    });
    expect(errorState[0]?.status).toBe('error');
    expect(errorState[0]?.error).toBe('Network error');

    const successState = savedLocationsReducer(errorState, {
      type: 'REFETCH_SUCCESS',
      payload: {
        id: sampleLocation.id,
        weather: { tempC: 22, code: 1, fetchedAt: 2000 },
      },
    });
    expect(successState[0]?.status).toBe('success');
    expect(successState[0]?.error).toBeUndefined();
    expect(successState[0]?.weather?.tempC).toBe(22);
  });

  it('normalizes stale loading status on initialization', () => {
    const normalized = normalizeInitialLocations([{ ...sampleLocation, status: 'loading' }]);
    expect(normalized[0]?.status).toBe('idle');
  });
});
