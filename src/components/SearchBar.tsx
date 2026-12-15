import { type SyntheticEvent, useState } from 'react';
import type { Units } from '../types/weather';

interface SearchBarProps {
  isLoading: boolean;
  onSearch: (city: string, units: Units) => void;
}

export function SearchBar({ isLoading, onSearch }: SearchBarProps) {
  const [city, setCity] = useState('');
  const [units, setUnits] = useState<Units>('metric');

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = city.trim();
    if (!trimmed) {
      return;
    }
    onSearch(trimmed, units);
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit} aria-label="City weather search">
      <div className="search-field">
        <label htmlFor="city-input" className="sr-only">
          City name
        </label>
        <input
          id="city-input"
          type="text"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="Enter city (e.g., Warsaw, Tokyo)..."
          autoComplete="off"
        />
      </div>

      <div className="search-controls">
        <label htmlFor="units-select" className="sr-only">
          Temperature units
        </label>
        <select
          id="units-select"
          aria-label="Temperature units"
          value={units}
          onChange={(event) => setUnits(event.target.value as Units)}
        >
          <option value="metric">Metric (°C)</option>
          <option value="imperial">Imperial (°F)</option>
        </select>

        <button type="submit" disabled={isLoading || city.trim().length === 0}>
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </div>
    </form>
  );
}
