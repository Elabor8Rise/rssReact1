import type { SavedLocation, WeatherSnapshot } from '../types/weather';
import { SavedLocationItem } from './SavedLocationItem';

interface SavedLocationsProps {
  locations: SavedLocation[];
  onRemove: (id: string) => void;
  onRefetchStart: (id: string) => void;
  onRefetchSuccess: (id: string, weather: WeatherSnapshot) => void;
  onRefetchError: (id: string, error: string) => void;
}

export function SavedLocations({
  locations,
  onRemove,
  onRefetchStart,
  onRefetchSuccess,
  onRefetchError,
}: SavedLocationsProps) {
  return (
    <section className="saved-section" aria-labelledby="saved-locations-heading">
      <h2 id="saved-locations-heading">Saved Locations ({locations.length})</h2>

      {locations.length === 0 ? (
        <p className="empty-state">
          No saved locations yet. Search for a city and click &ldquo;Save location&rdquo; to keep it
          here.
        </p>
      ) : (
        <ul className="saved-list">
          {locations.map((location) => (
            <SavedLocationItem
              key={location.id}
              location={location}
              onRemove={onRemove}
              onRefetchStart={onRefetchStart}
              onRefetchSuccess={onRefetchSuccess}
              onRefetchError={onRefetchError}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
