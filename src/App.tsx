import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { searchCityWeather } from './api/weatherApi';
import { CrashTrigger } from './components/CrashTrigger';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SavedLocations } from './components/SavedLocations';
import { SearchBar } from './components/SearchBar';
import { WeatherCard } from './components/WeatherCard';
import { useLocalStorage } from './hooks/useLocalStorage';
import { normalizeInitialLocations, savedLocationsReducer } from './reducers/savedLocationsReducer';
import type { SavedLocation, SearchRequest, Status, Units, WeatherSnapshot } from './types/weather';
import './App.css';

const STORAGE_KEY = 'weather-dashboard-saved-locations';

function useSavedLocations() {
  const [persisted, setPersisted] = useLocalStorage<SavedLocation[]>(STORAGE_KEY, []);
  const [locations, dispatch] = useReducer(
    savedLocationsReducer,
    persisted,
    normalizeInitialLocations,
  );

  useEffect(() => {
    setPersisted(locations);
  }, [locations, setPersisted]);

  const onSave = useCallback((payload: SavedLocation) => {
    dispatch({ type: 'ADD_LOCATION', payload });
  }, []);
  const onRemove = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_LOCATION', payload: { id } });
  }, []);
  const onRefetchStart = useCallback((id: string) => {
    dispatch({ type: 'REFETCH_START', payload: { id } });
  }, []);
  const onRefetchSuccess = useCallback((id: string, weather: WeatherSnapshot) => {
    dispatch({ type: 'REFETCH_SUCCESS', payload: { id, weather } });
  }, []);
  const onRefetchError = useCallback((id: string, error: string) => {
    dispatch({ type: 'REFETCH_ERROR', payload: { id, error } });
  }, []);

  return { locations, onSave, onRemove, onRefetchStart, onRefetchSuccess, onRefetchError };
}

function useCitySearch() {
  const [searchRequest, setSearchRequest] = useState<SearchRequest | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<SavedLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestCounterRef = useRef(0);

  useEffect(() => {
    if (!searchRequest) return;

    const controller = new AbortController();

    searchCityWeather(searchRequest.city, searchRequest.units, controller.signal)
      .then((location) => {
        setResult(location);
        setStatus('success');
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof Error ? err.message : 'Failed to fetch weather. Please try again.';
        setResult(null);
        setError(message);
        setStatus('error');
      });

    return () => controller.abort();
  }, [searchRequest]);

  const search = useCallback((city: string, units: Units) => {
    requestCounterRef.current += 1;
    setStatus('loading');
    setError(null);
    setSearchRequest({ city, units, requestId: requestCounterRef.current });
  }, []);

  return { status, result, error, search };
}

interface SearchResultsProps {
  status: Status;
  error: string | null;
  result: SavedLocation | null;
  isSaved: boolean;
  onSave: (location: SavedLocation) => void;
}

function SearchResults({ status, error, result, isSaved, onSave }: SearchResultsProps) {
  return (
    <section className="results-section" aria-label="Search results">
      {status === 'loading' && <output className="status-loading">Loading weather data...</output>}

      {status === 'error' && error && (
        <p className="status-error" role="alert">
          {error}
        </p>
      )}

      {status === 'success' && result && (
        <WeatherCard location={result} isSaved={isSaved} onSave={onSave} />
      )}
    </section>
  );
}

function WeatherDashboard() {
  const { locations, onSave, onRemove, onRefetchStart, onRefetchSuccess, onRefetchError } =
    useSavedLocations();
  const { status, result, error, search } = useCitySearch();

  const isCurrentSaved = result ? locations.some((item) => item.id === result.id) : false;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Weather Dashboard</h1>
          <p className="subtitle">Search any city and track saved locations</p>
        </div>
        <CrashTrigger />
      </header>

      <main className="dashboard-main">
        <section className="search-section" aria-label="Search area">
          <SearchBar isLoading={status === 'loading'} onSearch={search} />
        </section>

        <SearchResults
          status={status}
          error={error}
          result={result}
          isSaved={isCurrentSaved}
          onSave={onSave}
        />

        <SavedLocations
          locations={locations}
          onRemove={onRemove}
          onRefetchStart={onRefetchStart}
          onRefetchSuccess={onRefetchSuccess}
          onRefetchError={onRefetchError}
        />
      </main>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <WeatherDashboard />
    </ErrorBoundary>
  );
}

export default App;
