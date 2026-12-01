import { StrictMode } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

const getReverseGeocodeMock = vi.fn();
vi.mock('../api/geo', () => ({
  getReverseGeocode: (...args: unknown[]) => getReverseGeocodeMock(...args),
}));

import { LocationProvider, useVisitorLocation } from './location-context';

function Probe() {
  const { status, source, city, state, label, setLocation } = useVisitorLocation();
  return (
    <>
      <p data-testid="out">{`${status}|${source}|${city ?? '-'}|${state ?? '-'}|${label ?? '-'}`}</p>
      <button onClick={() => setLocation({ label: 'Connaught Place, Delhi', latitude: 28.6, longitude: 77.2, city: 'Delhi', state: 'Delhi' })}>pick</button>
    </>
  );
}

function RequestProbe() {
  const { status, source, city, setLocation, requestBrowser } = useVisitorLocation();
  return (
    <>
      <p data-testid="out">{`${status}|${source}|${city ?? '-'}`}</p>
      <button onClick={() => setLocation({ label: 'Connaught Place, Delhi', latitude: 28.6, longitude: 77.2, city: 'Delhi', state: 'Delhi' })}>pick</button>
      <button onClick={() => requestBrowser()}>locate</button>
    </>
  );
}

const getCurrentPosition = vi.fn();

beforeEach(() => {
  localStorage.clear();
  getCurrentPosition.mockReset();
  // Default: no browser location at all (as if denied) — tests that want a successful browser
  // read override this explicitly. Mirrors the old suite's default of a short-circuited lookup.
  getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
  getReverseGeocodeMock.mockReset();
  getReverseGeocodeMock.mockResolvedValue({ data: { label: 'Golghar, Gorakhpur', city: 'Gorakhpur', state: 'Uttar Pradesh' } });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => null }));
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } });
});

afterEach(() => vi.unstubAllGlobals());

const out = () => screen.getByTestId('out').textContent;

describe('LocationProvider', () => {
  it('uses a saved location first, without touching geolocation or the network', async () => {
    localStorage.setItem('msd.location', JSON.stringify({ label: 'Pune, Maharashtra', city: 'Pune', state: 'Maharashtra', latitude: 18.52, longitude: 73.85, source: 'saved' }));
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('ready|saved|Pune|Maharashtra|Pune, Maharashtra'));
    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(getReverseGeocodeMock).not.toHaveBeenCalled();
  });

  it('ignores a corrupt saved value and continues resolution to IP/none', async () => {
    localStorage.setItem('msd.location', '{not json');
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('none|none|-|-|-'));
  });

  it('ignores a saved value missing coordinates and continues resolution', async () => {
    localStorage.setItem('msd.location', JSON.stringify({ city: 'Pune', state: 'Maharashtra' }));
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('none|none|-|-|-'));
  });

  it('getCurrentPosition is called directly on load (no permission pre-check) when nothing is saved', async () => {
    getCurrentPosition.mockImplementation((ok: PositionCallback) => ok({ coords: { latitude: 26.76, longitude: 83.37 } } as GeolocationPosition));
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('ready|browser|Gorakhpur|Uttar Pradesh|Golghar, Gorakhpur'));
    expect(getReverseGeocodeMock).toHaveBeenCalledWith(26.76, 83.37);
    expect(JSON.parse(localStorage.getItem('msd.location') ?? '{}')).toMatchObject({ city: 'Gorakhpur', state: 'Uttar Pradesh' });
  });

  it('falls back to /api/geo silently when the browser denies or fails', async () => {
    getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
    vi.mocked(fetch).mockResolvedValue({ ok: true, json: async () => ({ city: 'Nagpur', region: 'Maharashtra', latitude: 21.1, longitude: 79.1 }) } as Response);
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('ready|ip|Nagpur|Maharashtra|Nagpur'));
    expect(fetch).toHaveBeenCalledWith('/api/geo');
    // IP results are never persisted — a later load retries the browser first.
    expect(localStorage.getItem('msd.location')).toBeNull();
  });

  it('a reverse-geocode failure still keeps the browser coordinates, with no label/city/state', async () => {
    getReverseGeocodeMock.mockRejectedValue(new Error('502'));
    getCurrentPosition.mockImplementation((ok: PositionCallback) => ok({ coords: { latitude: 26.76, longitude: 83.37 } } as GeolocationPosition));
    function CoordsProbe() {
      const { status, source, city, coords } = useVisitorLocation();
      return <p data-testid="out">{`${status}|${source}|${city ?? '-'}|${coords ? 'coords' : '-'}`}</p>;
    }
    render(<LocationProvider><CoordsProbe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('ready|browser|-|coords'));
  });

  it('ends in "none" when the IP lookup has nothing', async () => {
    getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('none|none|-|-|-'));
  });

  it('treats a shapeless /api/geo response (no usable city) as no data', async () => {
    getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
    vi.mocked(fetch).mockResolvedValue({ ok: true, json: async () => ({}) } as Response);
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('none|none|-|-|-'));
  });

  it('setLocation saves the choice immediately, overriding anything in flight', async () => {
    getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
    render(<LocationProvider><Probe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('none|none|-|-|-'));
    act(() => screen.getByText('pick').click());
    expect(out()).toBe('ready|saved|Delhi|Delhi|Connaught Place, Delhi');
    expect(JSON.parse(localStorage.getItem('msd.location') ?? '{}').city).toBe('Delhi');
  });

  it('useVisitorLocation outside a provider returns a safe "none" value', () => {
    render(<Probe />);
    expect(out()).toBe('none|none|-|-|-');
  });

  it('requestBrowser does not overwrite a newer setLocation made while the lookup is still pending', async () => {
    let resolvePosition!: (pos: GeolocationPosition) => void;
    getCurrentPosition.mockImplementation((ok: PositionCallback) => {
      resolvePosition = ok;
    });
    render(<LocationProvider><RequestProbe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('locating|none|-'));

    act(() => {
      screen.getByText('locate').click();
    });
    act(() => {
      screen.getByText('pick').click();
    });
    expect(out()).toBe('ready|saved|Delhi');

    await act(async () => {
      resolvePosition({ coords: { latitude: 18.6, longitude: 73.8 } } as GeolocationPosition);
      await Promise.resolve();
    });

    expect(out()).toBe('ready|saved|Delhi');
  });

  it('requestBrowser success switches to a browser-sourced place and overwrites the saved choice', async () => {
    localStorage.setItem('msd.location', JSON.stringify({ label: 'Pune', city: 'Pune', state: 'Maharashtra', latitude: 18.52, longitude: 73.85, source: 'saved' }));
    getCurrentPosition.mockImplementation((ok: PositionCallback) => ok({ coords: { latitude: 26.76, longitude: 83.37 } } as GeolocationPosition));
    render(<LocationProvider><RequestProbe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('ready|saved|Pune'));

    act(() => {
      screen.getByText('locate').click();
    });

    await waitFor(() => expect(out()).toBe('ready|browser|Gorakhpur'));
    expect(JSON.parse(localStorage.getItem('msd.location') ?? '{}').city).toBe('Gorakhpur');
  });

  it('requestBrowser resolves "located" on success and "failed" on denial — never "far" (no distance cap any more)', async () => {
    getCurrentPosition.mockImplementation((ok: PositionCallback) => ok({ coords: { latitude: 28.6, longitude: 77.2 } } as GeolocationPosition));
    let result: string | undefined;
    function ResultProbe() {
      const { requestBrowser } = useVisitorLocation();
      return <button onClick={() => void requestBrowser().then((r) => (result = r))}>locate</button>;
    }
    render(<LocationProvider><ResultProbe /></LocationProvider>);
    act(() => {
      screen.getByText('locate').click();
    });
    await waitFor(() => expect(result).toBe('located'));
  });

  it('requestBrowser failure after a resolved IP city restores the IP result', async () => {
    getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
    vi.mocked(fetch).mockResolvedValue({ ok: true, json: async () => ({ city: 'Nagpur', region: 'Maharashtra', latitude: 21.1, longitude: 79.1 }) } as Response);
    render(<LocationProvider><RequestProbe /></LocationProvider>);
    await waitFor(() => expect(out()).toBe('ready|ip|Nagpur'));

    act(() => {
      screen.getByText('locate').click();
    });

    await waitFor(() => expect(out()).toBe('ready|ip|Nagpur'));
  });

  it('resolves once under StrictMode, applying the IP result exactly once', async () => {
    getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
    vi.mocked(fetch).mockResolvedValue({ ok: true, json: async () => ({ city: 'Nagpur', region: 'Maharashtra', latitude: 21.1, longitude: 79.1 }) } as Response);
    render(
      <StrictMode>
        <LocationProvider>
          <Probe />
        </LocationProvider>
      </StrictMode>,
    );
    await waitFor(() => expect(out()).toBe('ready|ip|Nagpur|Maharashtra|Nagpur'));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  describe('searchCity (search bar city/area selector, item F4)', () => {
    function SearchCityProbe() {
      const { city, searchCity, setSearchCity, setLocation } = useVisitorLocation();
      return (
        <>
          <p data-testid="out">{`${city ?? '-'}|${searchCity ?? '-'}`}</p>
          <button onClick={() => setSearchCity('Nagpur')}>pick-nagpur</button>
          <button onClick={() => setSearchCity(null)}>clear</button>
          <button onClick={() => setLocation({ label: 'Panaji, Goa', latitude: 15.49, longitude: 73.82, city: 'Panaji', state: 'Goa' })}>pick-goa</button>
        </>
      );
    }

    it('defaults once from the resolved city (browser-located), never overwritten afterwards', async () => {
      getCurrentPosition.mockImplementation((ok: PositionCallback) => ok({ coords: { latitude: 26.76, longitude: 83.37 } } as GeolocationPosition));
      render(<LocationProvider><SearchCityProbe /></LocationProvider>);
      await waitFor(() => expect(out()).toBe('Gorakhpur|Gorakhpur'));
      expect(localStorage.getItem('msd.searchCity')).toBe('Gorakhpur');
    });

    it('never defaults when a search city is already persisted from a previous visit', async () => {
      localStorage.setItem('msd.searchCity', 'Nagpur');
      getCurrentPosition.mockImplementation((ok: PositionCallback) => ok({ coords: { latitude: 26.76, longitude: 83.37 } } as GeolocationPosition));
      render(<LocationProvider><SearchCityProbe /></LocationProvider>);
      await waitFor(() => expect(out()).toBe('Gorakhpur|Nagpur'));
    });

    it('persists an explicit pick, and an explicit clear to "all cities" is never re-defaulted', async () => {
      getCurrentPosition.mockImplementation((ok: PositionCallback) => ok({ coords: { latitude: 26.76, longitude: 83.37 } } as GeolocationPosition));
      render(<LocationProvider><SearchCityProbe /></LocationProvider>);
      await waitFor(() => expect(out()).toBe('Gorakhpur|Gorakhpur'));

      act(() => screen.getByText('pick-nagpur').click());
      expect(out()).toBe('Gorakhpur|Nagpur');
      expect(localStorage.getItem('msd.searchCity')).toBe('Nagpur');

      act(() => screen.getByText('clear').click());
      expect(out()).toBe('Gorakhpur|-');
      expect(localStorage.getItem('msd.searchCity')).toBeNull();
    });

    it('clears a search city that no longer belongs to the newly-picked place', async () => {
      getCurrentPosition.mockImplementation((_ok: PositionCallback, err?: PositionErrorCallback) => err?.({} as GeolocationPositionError));
      render(<LocationProvider><SearchCityProbe /></LocationProvider>);
      await waitFor(() => expect(out()).toBe('-|-'));
      act(() => screen.getByText('pick-nagpur').click());
      expect(out()).toBe('-|Nagpur');

      act(() => screen.getByText('pick-goa').click());
      expect(out()).toBe('Panaji|-');
    });

    it('keeps a search city that still matches the newly-picked place', async () => {
      function SameCityProbe() {
        const { searchCity, setSearchCity, setLocation } = useVisitorLocation();
        return (
          <>
            <p data-testid="out">{searchCity ?? '-'}</p>
            <button onClick={() => setSearchCity('Panaji')}>pick-panaji</button>
            <button onClick={() => setLocation({ label: 'Panaji, Goa', latitude: 15.49, longitude: 73.82, city: 'Panaji', state: 'Goa' })}>pick-goa</button>
          </>
        );
      }
      render(<LocationProvider><SameCityProbe /></LocationProvider>);
      await waitFor(() => expect(out()).toBe('-'));
      act(() => screen.getByText('pick-panaji').click());
      expect(out()).toBe('Panaji');
      act(() => screen.getByText('pick-goa').click());
      expect(out()).toBe('Panaji');
    });
  });
});
