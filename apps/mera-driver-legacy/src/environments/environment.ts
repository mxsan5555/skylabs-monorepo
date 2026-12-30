import { googleMapsApiKey } from './maps-key.generated';

/**
 * Development environment. mera-driver-api is mounted at its root, with no `/api/v1`
 * prefix (unlike msd-api), so every RBAC/auth call is `${apiUrl}/rbac/...` etc.
 */
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3334',
  // Browser Google Maps key (Maps JavaScript API, Places, Geocoding). It comes from
  // GOOGLE_MAPS_BROWSER_KEY via scripts/write-env.mjs, never from git. A browser key is public
  // by design, so restrict it by HTTP referrer and by API in Google Cloud.
  googleMapsApiKey,
};
