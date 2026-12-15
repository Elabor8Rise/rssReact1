import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchWeatherByCoords, searchCityWeather } from './weatherApi';

function mockJsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve(body),
  } as Response;
}

describe('weatherApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects empty city names before calling fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(searchCityWeather('   ', 'metric')).rejects.toThrow(/please enter a city name/iu);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('throws a readable error when geocoding HTTP request fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockJsonResponse({}, false, 503));
    await expect(searchCityWeather('Warsaw', 'metric')).rejects.toThrow(
      /could not look up "Warsaw" \(503\)/iu,
    );
  });

  it('throws a readable error when forecast HTTP request fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockJsonResponse({}, false, 500));
    await expect(fetchWeatherByCoords(52.23, 21.01)).rejects.toThrow(
      /weather service returned an error \(500\)/iu,
    );
  });

  it('throws when forecast payload has no current weather', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockJsonResponse({}));
    await expect(fetchWeatherByCoords(52.23, 21.01)).rejects.toThrow(
      /weather data is unavailable/iu,
    );
  });

  it('forwards AbortSignal to fetch', async () => {
    const controller = new AbortController();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse({ current: { temperature_2m: 10, weather_code: 3 } }),
      );

    await fetchWeatherByCoords(52.23, 21.01, controller.signal);

    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('latitude=52.23'), {
      signal: controller.signal,
    });
  });
});
