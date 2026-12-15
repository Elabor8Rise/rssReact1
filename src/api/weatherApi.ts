import type { SavedLocation, Units, WeatherSnapshot } from '../types/weather';

interface GeocodingResultItem {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

interface GeocodingResponse {
  results?: GeocodingResultItem[];
}

interface ForecastResponse {
  current?: {
    temperature_2m: number;
    weather_code: number;
  };
}

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export async function fetchWeatherByCoords(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code',
  });

  const response = await fetch(`${FORECAST_URL}?${params.toString()}`, { signal });

  if (!response.ok) {
    throw new Error(`Weather service returned an error (${response.status}). Please try again.`);
  }

  const data = (await response.json()) as ForecastResponse;

  if (!data.current) {
    throw new Error('Weather data is unavailable for this location.');
  }

  return {
    tempC: data.current.temperature_2m,
    code: data.current.weather_code,
    fetchedAt: Date.now(),
  };
}

export async function searchCityWeather(
  city: string,
  units: Units,
  signal?: AbortSignal,
): Promise<SavedLocation> {
  const trimmed = city.trim();
  if (!trimmed) {
    throw new Error('Please enter a city name.');
  }

  const geoParams = new URLSearchParams({
    name: trimmed,
    count: '1',
    language: 'en',
    format: 'json',
  });

  const geoResponse = await fetch(`${GEOCODING_URL}?${geoParams.toString()}`, { signal });

  if (!geoResponse.ok) {
    throw new Error(`Could not look up "${trimmed}" (${geoResponse.status}). Please try again.`);
  }

  const geoData = (await geoResponse.json()) as GeocodingResponse;
  const match = geoData.results?.[0];

  if (!match) {
    throw new Error(`No city found matching "${trimmed}". Check the spelling and try again.`);
  }

  const weather = await fetchWeatherByCoords(match.latitude, match.longitude, signal);
  const displayName = match.country ? `${match.name}, ${match.country}` : match.name;

  return {
    id: `${match.latitude.toFixed(4)},${match.longitude.toFixed(4)}`,
    name: displayName,
    latitude: match.latitude,
    longitude: match.longitude,
    units,
    weather,
    status: 'success',
  };
}
