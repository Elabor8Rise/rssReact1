import type { SavedLocation } from '../types/weather';
import { describeWeatherCode, formatTemperature, formatTimestamp } from '../utils/weatherFormat';

interface WeatherCardProps {
  location: SavedLocation;
  isSaved: boolean;
  onSave: (location: SavedLocation) => void;
}

export function WeatherCard({ location, isSaved, onSave }: WeatherCardProps) {
  const { weather } = location;

  return (
    <article className="weather-card" aria-label={`Current weather in ${location.name}`}>
      <div className="weather-card-header">
        <div>
          <h2>{location.name}</h2>
          <p className="coords">
            {location.latitude.toFixed(2)}, {location.longitude.toFixed(2)} ·{' '}
            {location.units === 'metric' ? 'Metric' : 'Imperial'}
          </p>
        </div>

        <button
          type="button"
          className="secondary-btn"
          onClick={() => onSave(location)}
          disabled={isSaved}
        >
          {isSaved ? 'Saved' : 'Save location'}
        </button>
      </div>

      {weather && (
        <div className="weather-metrics">
          <p className="temperature">{formatTemperature(weather.tempC, location.units)}</p>
          <p className="condition">{describeWeatherCode(weather.code)}</p>
          <p className="timestamp">Updated at {formatTimestamp(weather.fetchedAt)}</p>
        </div>
      )}
    </article>
  );
}
