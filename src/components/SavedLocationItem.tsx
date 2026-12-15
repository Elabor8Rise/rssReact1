import { useEffect } from 'react';
import { fetchWeatherByCoords } from '../api/weatherApi';
import type { SavedLocation, WeatherSnapshot } from '../types/weather';
import { describeWeatherCode, formatTemperature, formatTimestamp } from '../utils/weatherFormat';

interface SavedLocationItemProps {
  location: SavedLocation;
  onRemove: (id: string) => void;
  onRefetchStart: (id: string) => void;
  onRefetchSuccess: (id: string, weather: WeatherSnapshot) => void;
  onRefetchError: (id: string, message: string) => void;
}

function useLocationRefetch(
  location: SavedLocationItemProps['location'],
  onRefetchSuccess: SavedLocationItemProps['onRefetchSuccess'],
  onRefetchError: SavedLocationItemProps['onRefetchError'],
) {
  useEffect(() => {
    if (location.status !== 'loading') {
      return;
    }

    const controller = new AbortController();

    fetchWeatherByCoords(location.latitude, location.longitude, controller.signal)
      .then((weather) => {
        onRefetchSuccess(location.id, weather);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message = err instanceof Error ? err.message : 'Unable to refresh weather right now.';
        onRefetchError(location.id, message);
      });

    return () => {
      controller.abort();
    };
  }, [
    location.status,
    location.id,
    location.latitude,
    location.longitude,
    onRefetchSuccess,
    onRefetchError,
  ]);
}

type SavedLocationActionsProps = Pick<
  SavedLocationItemProps,
  'location' | 'onRefetchStart' | 'onRemove'
> & {
  isLoading: boolean;
};

function SavedLocationActions({
  location,
  isLoading,
  onRefetchStart,
  onRemove,
}: SavedLocationActionsProps) {
  return (
    <div className="saved-item-actions">
      <button
        type="button"
        onClick={() => onRefetchStart(location.id)}
        disabled={isLoading}
        aria-label={`Refresh weather for ${location.name}`}
      >
        {isLoading ? 'Refreshing...' : 'Refresh'}
      </button>

      <button
        type="button"
        className="danger-btn"
        onClick={() => onRemove(location.id)}
        aria-label={`Remove ${location.name}`}
      >
        Remove
      </button>
    </div>
  );
}

export function SavedLocationItem({
  location,
  onRemove,
  onRefetchStart,
  onRefetchSuccess,
  onRefetchError,
}: SavedLocationItemProps) {
  useLocationRefetch(location, onRefetchSuccess, onRefetchError);

  const isLoading = location.status === 'loading';

  return (
    <li className="saved-item">
      <div className="saved-item-main">
        <div className="saved-item-title">
          <h3>{location.name}</h3>
          <span className="unit-badge">{location.units}</span>
        </div>

        {isLoading && <output className="status-loading">Refreshing weather...</output>}

        {location.status === 'error' && location.error && (
          <p className="status-error" role="alert">
            {location.error}
          </p>
        )}

        {location.weather && (
          <p className="saved-weather">
            <strong>{formatTemperature(location.weather.tempC, location.units)}</strong> —{' '}
            {describeWeatherCode(location.weather.code)}{' '}
            <span className="timestamp">
              (updated {formatTimestamp(location.weather.fetchedAt)})
            </span>
          </p>
        )}
      </div>

      <SavedLocationActions
        location={location}
        isLoading={isLoading}
        onRefetchStart={onRefetchStart}
        onRemove={onRemove}
      />
    </li>
  );
}
