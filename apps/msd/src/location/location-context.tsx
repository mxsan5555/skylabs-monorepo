import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getReverseGeocode } from '../api/geo';
import type { Coordinates, GeoResult } from './geo';

export type LocationSource = 'saved' | 'browser' | 'ip' | 'none';
export type LocationStatus = 'locating' | 'ready' | 'none';
export type BrowserLocateResult = 'located' | 'failed' | 'superseded';

/** An arbitrary place the visitor picked (from `LocationSearch`'s Google autocomplete, or the
 *  browser's own geolocation reverse-geocoded) — never a partner-city centre, always an exact
 *  point (PLANNING §4 Location, D40). */
export interface LocationPlace {
  label: string;
  latitude: number;
  longitude: number;
  city: string | null;
  state: string | null;
}

export interface LocationValue {
  status: LocationStatus;
  source: LocationSource;
  /** The place's own display label ("{place name}, {city}" from Google), distinct from `city` —
   *  shown by `LocationSearch`'s "current place" line. `null` until a label resolves. */
  label: string | null;
  city: string | null;
  state: string | null;
  coords: Coordinates | null;
  /** Saves an explicitly picked place (always wins over anything in flight — see `choiceGen`). */
  setLocation: (place: LocationPlace) => void;
  /** Asks the browser for coordinates, then reverse-geocodes them. Resolves `located`, `failed`
   *  when the visitor refused or the lookup failed, and `superseded` when a newer request or a
   *  `setLocation` call won meanwhile. */
  requestBrowser: () => Promise<BrowserLocateResult>;
  /** The search bar's own city/area selector (item F4) — deliberately independent of `city`
   *  above (which still drives the footer's popular-searches links and the listing pages'
   *  "near you" copy, unaffected by this). Defaults once from `city` the first time it resolves,
   *  then persists whatever the visitor explicitly picks (including clearing it back to "all
   *  cities"); cleared automatically if a new `setLocation` pick puts it outside the chosen
   *  state. */
  searchCity: string | null;
  setSearchCity: (city: string | null) => void;
}

/** What's persisted under `STORAGE_KEY` (PLANNING §4: "{ label, latitude, longitude, city,
 *  state, source }"). */
type PersistedLocation = { label: string; latitude: number; longitude: number; city: string | null; state: string | null; source: string };

interface Resolved {
  status: LocationStatus;
  source: LocationSource;
  label: string | null;
  city: string | null;
  state: string | null;
  coords: Coordinates | null;
}

const STORAGE_KEY = 'msd.location';
const SEARCH_CITY_KEY = 'msd.searchCity';
const NONE: Resolved = { status: 'none', source: 'none', label: null, city: null, state: null, coords: null };
const noop = () => undefined;
const failed = () => Promise.resolve<BrowserLocateResult>('failed');

const LocationContext = createContext<LocationValue>({ ...NONE, setLocation: noop, requestBrowser: failed, searchCity: null, setSearchCity: noop });

function isPersistedLocation(value: unknown): value is PersistedLocation {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as { latitude?: unknown; longitude?: unknown; city?: unknown; state?: unknown };
  return typeof v.latitude === 'number' && typeof v.longitude === 'number' && (typeof v.city === 'string' || v.city === null) && (typeof v.state === 'string' || v.state === null);
}

function readSaved(): PersistedLocation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isPersistedLocation(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeSaved(value: PersistedLocation | null) {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked (private mode): the choice lasts for this visit only.
  }
}

function readSearchCity(): string | null {
  try {
    return localStorage.getItem(SEARCH_CITY_KEY);
  } catch {
    return null;
  }
}

function writeSearchCity(city: string | null) {
  try {
    if (city) localStorage.setItem(SEARCH_CITY_KEY, city);
    else localStorage.removeItem(SEARCH_CITY_KEY);
  } catch {
    // Storage blocked (private mode): the choice lasts for this visit only.
  }
}

/** True iff `ip` is a usable `GeoResult` — has a non-empty `city` string. `/api/geo` can resolve
 *  to `{}` (or, in local dev, to something that isn't a `GeoResult` at all), which must be
 *  treated the same as "no data" rather than surfaced as a city named `undefined`. */
function isUsableGeoResult(ip: unknown): ip is GeoResult {
  return typeof ip === 'object' && ip !== null && typeof (ip as { city?: unknown }).city === 'string' && (ip as GeoResult).city.length > 0;
}

function readBrowserCoords(): Promise<Coordinates | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      () => resolve(null),
      { maximumAge: 600_000, timeout: 5_000 },
    );
  });
}

async function fetchIpLocation(): Promise<GeoResult | null> {
  try {
    const res = await fetch('/api/geo');
    if (!res.ok) return null;
    return (await res.json()) as GeoResult | null;
  } catch {
    // Local dev serves index.html for /api/geo, so JSON parsing fails here: treat as no data.
    return null;
  }
}

/** Reverse-geocodes browser coordinates via msd-api's `/geo/reverse` (ST-53) — never throws: a
 *  Google failure (missing key, network error, no match) just means the visitor keeps their raw
 *  coordinates with no label/city/state, exactly like today's "coordinates only" IP fallback. */
async function reverseGeocodeSafe(coords: Coordinates): Promise<{ label: string | null; city: string | null; state: string | null }> {
  try {
    const { data } = await getReverseGeocode(coords.latitude, coords.longitude);
    return { label: data.label, city: data.city, state: data.state };
  } catch {
    return { label: null, city: null, state: null };
  }
}

/**
 * One location lookup per visit (PLANNING §4 Location, D40), first match wins:
 * 1. Saved location (`localStorage`) — exact point plus its city/state, kept until the visitor
 *    picks another place.
 * 2. Browser geolocation: `getCurrentPosition` itself handles "ask if unanswered, succeed
 *    silently if already granted, fail immediately if denied" — there is no separate permission
 *    pre-check. A success is reverse-geocoded to a label/city/state and saved.
 * 3. IP location (Vercel headers via `/api/geo`), used silently and never persisted — a later
 *    visit retries the browser first (fails instantly if blocked, per the browser's own memory).
 * 4. None: `LocationSearch` shows its search field with no current place.
 *
 * `choiceGen` is bumped only by `setLocation` — the one action that must always win. The mount
 * effect and `requestBrowser` each capture its value before starting and skip committing if it
 * has since changed, so an explicit pick can never be clobbered by a slower lookup already in
 * flight. `browserRequestId` is bumped by every `requestBrowser` call, so an older, still-pending
 * geolocation lookup discards its own result instead of clobbering a newer one; it never touches
 * the mount effect's own IP lookup, which commits independently.
 */
export function LocationProvider({ children }: { children: ReactNode }) {
  const [resolved, setResolved] = useState<Resolved>({ ...NONE, status: 'locating' });
  const [searchCityState, setSearchCityState] = useState<string | null>(() => readSearchCity());
  const choiceGen = useRef(0);
  const browserRequestId = useRef(0);
  const searchCityRef = useRef(searchCityState);
  // True once the visitor has an explicit (or previously-persisted) search city, including
  // deliberately clearing it to "all cities" — only the one-time default-from-`city` below must
  // never overwrite that.
  const searchCityDefaulted = useRef(searchCityState !== null);
  useEffect(() => {
    searchCityRef.current = searchCityState;
  }, [searchCityState]);

  useEffect(() => {
    let cancelled = false;
    const myChoiceGen = choiceGen.current;
    (async () => {
      const saved = readSaved();
      if (saved) {
        if (cancelled || choiceGen.current !== myChoiceGen) return;
        setResolved({ status: 'ready', source: 'saved', label: saved.label, city: saved.city, state: saved.state, coords: { latitude: saved.latitude, longitude: saved.longitude } });
        return;
      }
      const coords = await readBrowserCoords();
      if (cancelled || choiceGen.current !== myChoiceGen) return;
      if (coords) {
        const place = await reverseGeocodeSafe(coords);
        if (cancelled || choiceGen.current !== myChoiceGen) return;
        writeSaved({ label: place.label ?? '', latitude: coords.latitude, longitude: coords.longitude, city: place.city, state: place.state, source: 'browser' });
        setResolved({ status: 'ready', source: 'browser', label: place.label, city: place.city, state: place.state, coords });
        return;
      }
      const ip = await fetchIpLocation();
      if (cancelled || choiceGen.current !== myChoiceGen) return;
      if (!isUsableGeoResult(ip)) {
        setResolved(NONE);
        return;
      }
      const ipCoords = ip.latitude != null && ip.longitude != null ? { latitude: ip.latitude, longitude: ip.longitude } : null;
      setResolved({ status: 'ready', source: 'ip', label: ip.city, city: ip.city, state: ip.region, coords: ipCoords });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setLocation = useCallback(
    (place: LocationPlace) => {
      choiceGen.current += 1;
      writeSaved({ label: place.label, latitude: place.latitude, longitude: place.longitude, city: place.city, state: place.state, source: 'saved' });
      setResolved({ status: 'ready', source: 'saved', label: place.label, city: place.city, state: place.state, coords: { latitude: place.latitude, longitude: place.longitude } });
      // A search city picked under the PREVIOUS state is meaningless under the new one — clear
      // it rather than leave a "searching in {old city}" filter silently scoped to a place the
      // visitor no longer has selected.
      if (searchCityRef.current && place.state !== null && place.city !== searchCityRef.current) {
        writeSearchCity(null);
        setSearchCityState(null);
      }
    },
    [],
  );

  const setSearchCity = useCallback((city: string | null) => {
    searchCityDefaulted.current = true;
    writeSearchCity(city);
    setSearchCityState(city);
  }, []);

  const requestBrowser = useCallback(async (): Promise<BrowserLocateResult> => {
    const myBrowserId = ++browserRequestId.current;
    const myChoiceGen = choiceGen.current;
    setResolved((r) => ({ ...r, status: 'locating' }));
    const coords = await readBrowserCoords();
    // A newer requestBrowser() call superseded this one, or the visitor picked a place while
    // this lookup was in flight — either way, this result is stale and must not be applied.
    if (browserRequestId.current !== myBrowserId || choiceGen.current !== myChoiceGen) return 'superseded';
    if (!coords) {
      setResolved((r) => ({ ...r, status: r.city || r.state || r.coords ? 'ready' : 'none' }));
      return 'failed';
    }
    const place = await reverseGeocodeSafe(coords);
    if (browserRequestId.current !== myBrowserId || choiceGen.current !== myChoiceGen) return 'superseded';
    writeSaved({ label: place.label ?? '', latitude: coords.latitude, longitude: coords.longitude, city: place.city, state: place.state, source: 'browser' });
    setResolved({ status: 'ready', source: 'browser', label: place.label, city: place.city, state: place.state, coords });
    return 'located';
  }, []);

  // One-time default: the first time a real city resolves (auto-detected or a legacy saved
  // pick), it also seeds the search bar's own city selector — but never overwrites a choice the
  // visitor already made there (including explicitly clearing it), per `searchCityDefaulted`.
  useEffect(() => {
    if (!searchCityDefaulted.current && resolved.city) {
      searchCityDefaulted.current = true;
      writeSearchCity(resolved.city);
      setSearchCityState(resolved.city);
    }
  }, [resolved.city]);

  const value = useMemo<LocationValue>(
    () => ({ ...resolved, setLocation, requestBrowser, searchCity: searchCityState, setSearchCity }),
    [resolved, setLocation, requestBrowser, searchCityState, setSearchCity],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

/**
 * Note: this hook is named `useVisitorLocation` (rather than `useLocation`) specifically to
 * avoid a name clash with React Router's `useLocation`.
 */
export function useVisitorLocation(): LocationValue {
  return useContext(LocationContext);
}
