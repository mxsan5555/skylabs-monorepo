import * as googlePlaces from '../providers/maps/googlePlaces.provider';
import { ApiError } from '../lib/http';

/** How long a rounded-coordinate reverse-geocode result is reused (PLANNING §4: "a second
 *  reverse lookup within about 1 km is served from cache") — addresses don't move, so this is
 *  generous; matches the `hotCache`-style in-memory Map pattern already used elsewhere
 *  (catalog.service.ts's `getHotIds`). */
const REVERSE_CACHE_MS = 24 * 60 * 60 * 1000;
const reverseCache = new Map<string, { at: number; value: ReturnType<typeof shapeReverse> | null }>();

/** Clears the cached reverse-geocode results (tests). */
export function clearGeoCache() {
  reverseCache.clear();
}

/** Rounds to 2 decimals (~1.1 km at the equator) — the cache key, per PLANNING §4's own
 *  "rounded to 2 decimals (about 1 km)" wording. */
function reverseCacheKey(latitude: number, longitude: number): string {
  return `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
}

function shapeReverse(result: { label: string; city: string | null; state: string | null }) {
  return result;
}

export async function getAutocomplete(opts: { query: string; sessionToken: string; latitude?: number; longitude?: number }) {
  return googlePlaces.autocomplete(opts);
}

export async function getPlaceDetails(opts: { placeId: string; sessionToken: string }) {
  const result = await googlePlaces.placeDetails(opts);
  if (!result) throw new ApiError('NOT_FOUND', 'Place not found');
  return result;
}

export async function getReverseGeocode(opts: { latitude: number; longitude: number }) {
  const key = reverseCacheKey(opts.latitude, opts.longitude);
  const cached = reverseCache.get(key);
  if (cached && Date.now() - cached.at < REVERSE_CACHE_MS) {
    if (!cached.value) throw new ApiError('NOT_FOUND', 'Location not found');
    return cached.value;
  }
  const result = await googlePlaces.reverseGeocode(opts);
  reverseCache.set(key, { at: Date.now(), value: result ? shapeReverse(result) : null });
  if (!result) throw new ApiError('NOT_FOUND', 'Location not found');
  return shapeReverse(result);
}
