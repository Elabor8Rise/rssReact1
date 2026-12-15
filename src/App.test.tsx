import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

interface MockCity {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
}

const SAVED_WARSAW = [
  {
    id: '52.2297,21.0122',
    name: 'Warsaw, Poland',
    latitude: 52.2297,
    longitude: 21.0122,
    units: 'metric',
    weather: { tempC: 10, code: 0, fetchedAt: 1000 },
    status: 'success',
  },
];

function mockJsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve(body),
  } as Response;
}

function mockCityGeo(city: MockCity): Response {
  return mockJsonResponse({ results: [city] });
}

function mockForecast(tempC: number, code: number): Response {
  return mockJsonResponse({ current: { temperature_2m: tempC, weather_code: code } });
}

function createAbortableResponse(_input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Weather Dashboard — search and saved list flow', () => {
  it('searches a city in selected units, saves it, refetches it, and removes it', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockCityGeo({
          id: 1,
          name: 'Poznan',
          country: 'Poland',
          latitude: 52.4064,
          longitude: 16.9252,
        }),
      )
      .mockResolvedValueOnce(mockForecast(20, 0))
      .mockResolvedValueOnce(mockForecast(25, 2));

    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/city name/iu), 'Poznan');
    await user.selectOptions(screen.getByLabelText(/temperature units/iu), 'imperial');
    await user.click(screen.getByRole('button', { name: /search/iu }));

    expect(await screen.findByText('Poznan, Poland')).toBeInTheDocument();
    expect(screen.getByText('68°F')).toBeInTheDocument();
    expect(screen.getByText('Clear sky')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save location/iu }));
    expect(screen.getByText(/saved locations \(1\)/iu)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /refresh weather for poznan/iu }));
    await waitFor(() => {
      expect(screen.getByText('77°F')).toBeInTheDocument();
    });
    expect(screen.getByText(/partly cloudy/iu)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /remove poznan/iu }));
    expect(screen.getByText(/saved locations \(0\)/iu)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });
});

describe('Weather Dashboard — loading and error states', () => {
  it('shows a human-readable error when city is not found', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockJsonResponse({ results: [] }));

    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/city name/iu), 'AtlantisNowhere');
    await user.click(screen.getByRole('button', { name: /search/iu }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/no city found matching "AtlantisNowhere"/iu);
  });

  it('shows loading indicator while fetching and hides it once resolved', async () => {
    let resolveGeo: ((value: Response) => void) | undefined;
    const geoPromise = new Promise<Response>((resolve) => {
      resolveGeo = resolve;
    });

    vi.spyOn(globalThis, 'fetch')
      .mockReturnValueOnce(geoPromise)
      .mockResolvedValueOnce(mockForecast(12, 999));

    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/city name/iu), 'Gdansk');
    await user.click(screen.getByRole('button', { name: /search/iu }));
    expect(screen.getByRole('status')).toHaveTextContent(/loading weather data/iu);

    resolveGeo?.(mockCityGeo({ id: 3, name: 'Gdansk', latitude: 54.352, longitude: 18.6466 }));

    expect(await screen.findByText('Gdansk')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Weather code 999')).toBeInTheDocument();
  });
});

describe('Weather Dashboard — persistence and refetch cleanup', () => {
  it('persists saved locations across remounts', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockCityGeo({
          id: 2,
          name: 'Tokyo',
          country: 'Japan',
          latitude: 35.6762,
          longitude: 139.6503,
        }),
      )
      .mockResolvedValueOnce(mockForecast(15, 61));

    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.type(screen.getByLabelText(/city name/iu), 'Tokyo');
    await user.click(screen.getByRole('button', { name: /search/iu }));
    await screen.findByText('Tokyo, Japan');
    await user.click(screen.getByRole('button', { name: /save location/iu }));

    unmount();
    render(<App />);

    expect(screen.getByText(/saved locations \(1\)/iu)).toBeInTheDocument();
    expect(screen.getByText('Tokyo, Japan')).toBeInTheDocument();
    expect(screen.getByText('15°C')).toBeInTheDocument();
  });

  it('shows per-item error when refetch fails and aborts in-flight fetch on unmount', async () => {
    window.localStorage.setItem('weather-dashboard-saved-locations', JSON.stringify(SAVED_WARSAW));

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockJsonResponse({}, false, 502))
      .mockImplementationOnce(createAbortableResponse);

    const consoleErrorSpy = vi.spyOn(console, 'error');
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.click(screen.getByRole('button', { name: /refresh weather for warsaw/iu }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/502/u);

    await user.click(screen.getByRole('button', { name: /refresh weather for warsaw/iu }));
    unmount();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });
});
