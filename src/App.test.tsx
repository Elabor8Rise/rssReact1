import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

function mockJsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as Response;
}
it('shows loading indicator while fetching and hides it once resolved', async () => {
  let resolveGeo: ((value: Response) => void) | undefined;
  const geoPromise = new Promise<Response>((resolve) => {
    resolveGeo = resolve;
  });

  vi.spyOn(globalThis, 'fetch')
    .mockReturnValueOnce(geoPromise)
    .mockResolvedValueOnce(
      mockJsonResponse({
        current: { temperature_2m: 12, weather_code: 999 },
      }),
    );

  const user = userEvent.setup();
  render(<App />);

  await user.type(screen.getByLabelText(/city name/i), 'Gdansk');
  await user.click(screen.getByRole('button', { name: /search/i }));

  expect(screen.getByRole('status')).toHaveTextContent(/loading weather data/i);

  resolveGeo?.(
    mockJsonResponse({
      results: [{ id: 3, name: 'Gdansk', latitude: 54.352, longitude: 18.6466 }],
    }),
  );

  expect(await screen.findByText('Gdansk')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(screen.getByText('Weather code 999')).toBeInTheDocument();
});

it('shows per-item error when refetch fails and aborts in-flight fetch on unmount', async () => {
  window.localStorage.setItem(
    'weather-dashboard-saved-locations',
    JSON.stringify([
      {
        id: '52.2297,21.0122',
        name: 'Warsaw, Poland',
        latitude: 52.2297,
        longitude: 21.0122,
        units: 'metric',
        weather: { tempC: 10, code: 0, fetchedAt: 1000 },
        status: 'success',
      },
    ]),
  );

  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(mockJsonResponse({}, false, 502))
    .mockImplementationOnce(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

  const consoleErrorSpy = vi.spyOn(console, 'error');
  const user = userEvent.setup();
  const { unmount } = render(<App />);

  await user.click(screen.getByRole('button', { name: /refresh weather for warsaw/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/502/);

  await user.click(screen.getByRole('button', { name: /refresh weather for warsaw/i }));
  unmount();

  expect(consoleErrorSpy).not.toHaveBeenCalled();
});
describe('Weather Dashboard App', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('searches a city in selected units, saves it, refetches it, and removes it', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse({
          results: [
            {
              id: 1,
              name: 'Poznan',
              country: 'Poland',
              latitude: 52.4064,
              longitude: 16.9252,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          current: { temperature_2m: 20, weather_code: 0 },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          current: { temperature_2m: 25, weather_code: 2 },
        }),
      );

    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/city name/i), 'Poznan');
    await user.selectOptions(screen.getByLabelText(/temperature units/i), 'imperial');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(await screen.findByText('Poznan, Poland')).toBeInTheDocument();
    expect(screen.getByText('68°F')).toBeInTheDocument();
    expect(screen.getByText('Clear sky')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save location/i }));
    expect(screen.getByText(/saved locations \(1\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /refresh weather for poznan/i }));
    await waitFor(() => {
      expect(screen.getByText('77°F')).toBeInTheDocument();
    });
    expect(screen.getByText(/partly cloudy/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /remove poznan/i }));
    expect(screen.getByText(/saved locations \(0\)/i)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('shows a human-readable error when city is not found', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockJsonResponse({ results: [] }));

    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/city name/i), 'AtlantisNowhere');
    await user.click(screen.getByRole('button', { name: /search/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/no city found matching "AtlantisNowhere"/i);
  });

  it('persists saved locations across remounts', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse({
          results: [
            {
              id: 2,
              name: 'Tokyo',
              country: 'Japan',
              latitude: 35.6762,
              longitude: 139.6503,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          current: { temperature_2m: 15, weather_code: 61 },
        }),
      );

    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.type(screen.getByLabelText(/city name/i), 'Tokyo');
    await user.click(screen.getByRole('button', { name: /search/i }));
    await screen.findByText('Tokyo, Japan');
    await user.click(screen.getByRole('button', { name: /save location/i }));

    unmount();
    render(<App />);

    expect(screen.getByText(/saved locations \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('Tokyo, Japan')).toBeInTheDocument();
    expect(screen.getByText('15°C')).toBeInTheDocument();
  });
});
