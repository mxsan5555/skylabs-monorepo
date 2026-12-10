import axios from 'axios';
import { env } from '../../config/env';
import { ApiError } from '../../lib/http';

/**
 * Thin, typed proxy over Google's legacy Place Autocomplete / Place Details / Geocoding REST
 * APIs (PLANNING.md §4 Location, D40) — the key stays server-side (`GOOGLE_MAPS_API_KEY`), and
 * every failure (missing key, network error, non-OK Google `status`) becomes a clean
 * `ApiError('UPSTREAM_ERROR', ...)`; the key itself is never interpolated into a thrown message
 * or returned to the caller, only into the one `console.error` line (same discipline as
 * `googleMapsUrlResolver.provider.ts`).
 */

const AUTOCOMPLETE_URL = 'https://maps.googleapis.com/maps/api/place/autocomplete/json';
const DETAILS_URL = 'https://maps.googleapis.com/maps/api/place/details/json';
const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
const REQUEST_TIMEOUT_MS = 8_000;
/** Biases (never restricts) Autocomplete toward the visitor's point — meters. */
const BIAS_RADIUS_M = 50_000;

const GENERIC_FAILURE_MESSAGE = 'Location lookup is temporarily unavailable. Please try again.';

export interface PlacePrediction {
  placeId: string;
  primary: string;
  secondary: string;
}

export interface PlaceDetails {
  label: string;
  latitude: number;
  longitude: number;
  city: string | null;
  state: string | null;
}

export interface ReverseGeocodeResult {
  label: string;
  city: string | null;
  state: string | null;
}

type GoogleAddressComponent = { long_name: string; types: string[] };

/** Google's address_components: `locality` is the city, `administrative_area_level_1` the
 *  state — the same two tiers the India location list already keys on. */
function cityStateFrom(components: GoogleAddressComponent[]): { city: string | null; state: string | null } {
  const city = components.find((c) => c.types.includes('locality'))?.long_name ?? null;
  const state = components.find((c) => c.types.includes('administrative_area_level_1'))?.long_name ?? null;
  return { city, state };
}

function requireApiKey(): string {
  if (!env.googleMapsApiKey) {
    console.error('[maps:googlePlaces] GOOGLE_MAPS_API_KEY is not set');
    throw new ApiError('UPSTREAM_ERROR', GENERIC_FAILURE_MESSAGE);
  }
  return env.googleMapsApiKey;
}

/** Every call site shares this try/catch shape: a thrown axios error (network/timeout) and a
 *  non-OK response body are both failures, logged with the Google `status`/error text but never
 *  the API key, and surfaced to the caller as one generic 502. `ZERO_RESULTS` is NOT a failure —
 *  callers that can get it (details/reverse) check it explicitly before calling this. */
async function googleGet<T>(url: string, params: Record<string, string | number | undefined>, label: string): Promise<T> {
  let data: { status: string; error_message?: string } & T;
  try {
    const res = await axios.get<{ status: string; error_message?: string } & T>(url, { params, timeout: REQUEST_TIMEOUT_MS });
    data = res.data;
  } catch (err) {
    const message = axios.isAxiosError(err) ? err.message : (err as Error).message;
    console.error(`[maps:googlePlaces] ${label} request failed: ${message}`);
    throw new ApiError('UPSTREAM_ERROR', GENERIC_FAILURE_MESSAGE);
  }
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    console.error(`[maps:googlePlaces] ${label} returned status=${data.status} error=${data.error_message ?? 'n/a'}`);
    throw new ApiError('UPSTREAM_ERROR', GENERIC_FAILURE_MESSAGE);
  }
  return data;
}

export async function autocomplete(opts: {
  query: string;
  sessionToken: string;
  latitude?: number;
  longitude?: number;
}): Promise<PlacePrediction[]> {
  const key = requireApiKey();
  const data = await googleGet<{ predictions: Array<{ place_id: string; structured_formatting?: { main_text: string; secondary_text?: string }; description: string }> }>(
    AUTOCOMPLETE_URL,
    {
      input: opts.query,
      key,
      sessiontoken: opts.sessionToken,
      components: 'country:in',
      ...(opts.latitude !== undefined && opts.longitude !== undefined
        ? { location: `${opts.latitude},${opts.longitude}`, radius: BIAS_RADIUS_M }
        : {}),
    },
    'autocomplete',
  );
  return (data.predictions ?? []).map((p) => ({
    placeId: p.place_id,
    primary: p.structured_formatting?.main_text ?? p.description,
    secondary: p.structured_formatting?.secondary_text ?? '',
  }));
}

export async function placeDetails(opts: { placeId: string; sessionToken: string }): Promise<PlaceDetails | null> {
  const key = requireApiKey();
  const data = await googleGet<{
    result?: { formatted_address: string; geometry: { location: { lat: number; lng: number } }; address_components: GoogleAddressComponent[] };
    status: string;
  }>(
    DETAILS_URL,
    { place_id: opts.placeId, key, sessiontoken: opts.sessionToken, fields: 'formatted_address,geometry,address_component' },
    'place details',
  );
  if (data.status === 'ZERO_RESULTS' || !data.result) return null;
  const { city, state } = cityStateFrom(data.result.address_components);
  return {
    label: data.result.formatted_address,
    latitude: data.result.geometry.location.lat,
    longitude: data.result.geometry.location.lng,
    city,
    state,
  };
}

export async function reverseGeocode(opts: { latitude: number; longitude: number }): Promise<ReverseGeocodeResult | null> {
  const key = requireApiKey();
  const data = await googleGet<{ results: Array<{ formatted_address: string; address_components: GoogleAddressComponent[] }>; status: string }>(
    GEOCODE_URL,
    { latlng: `${opts.latitude},${opts.longitude}`, key },
    'reverse geocode',
  );
  const first = data.results?.[0];
  if (data.status === 'ZERO_RESULTS' || !first) return null;
  const { city, state } = cityStateFrom(first.address_components);
  return { label: first.formatted_address, city, state };
}

/** Forward geocode (address → coordinates) — the branch-save fallback (ST-59) when no
 *  `mapLocationUrl` was given. Same failure/caching discipline as the others. */
export async function geocodeAddress(address: string): Promise<{ latitude: number; longitude: number } | null> {
  const key = requireApiKey();
  const data = await googleGet<{ results: Array<{ geometry: { location: { lat: number; lng: number } } }>; status: string }>(
    GEOCODE_URL,
    { address, key, components: 'country:IN' },
    'forward geocode',
  );
  const first = data.results?.[0];
  if (data.status === 'ZERO_RESULTS' || !first) return null;
  return { latitude: first.geometry.location.lat, longitude: first.geometry.location.lng };
}

const NEARBY_URL = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';
