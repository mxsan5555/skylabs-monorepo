import { apiGet } from './rbac/client';

/**
 * Client for msd-api's public `/geo/*` routes (PLANNING §4 Location, D40, ST-53) — a thin proxy
 * over Google Places/Geocoding so the server key never reaches the browser. Mirrors `catalog.ts`'s
 * `apiGet` convention (no auth token on any of these).
 */

export interface GeoPrediction {
  placeId: string;
  primary: string;
  secondary: string;
}

export interface GeoPlace {
  label: string;
  latitude: number;
  longitude: number;
  city: string | null;
  state: string | null;
}

export interface GeoReverseResult {
  label: string;
  city: string | null;
  state: string | null;
}

export function getAutocomplete(opts: { query: string; sessionToken: string; latitude?: number; longitude?: number }) {
  const params = new URLSearchParams({ q: opts.query, sessionToken: opts.sessionToken });
  if (opts.latitude !== undefined && opts.longitude !== undefined) {
    params.set('latitude', String(opts.latitude));
    params.set('longitude', String(opts.longitude));
  }
  return apiGet<GeoPrediction[]>(`/geo/autocomplete?${params.toString()}`, null);
}

export function getPlaceDetails(placeId: string, sessionToken: string) {
  return apiGet<GeoPlace>(`/geo/places/${encodeURIComponent(placeId)}?sessionToken=${encodeURIComponent(sessionToken)}`, null);
}

export function getReverseGeocode(latitude: number, longitude: number) {
  return apiGet<GeoReverseResult>(`/geo/reverse?latitude=${latitude}&longitude=${longitude}`, null);
}
