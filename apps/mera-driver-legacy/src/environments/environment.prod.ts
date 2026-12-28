import { googleMapsApiKey } from './maps-key.generated';

/**
 * Production environment. Swap `apiUrl` for the deployed mera-driver-api origin
 * via the build's `fileReplacements` (see project.json). Never hardcode secrets
 * here, only the public API base URL. The Maps key comes from GOOGLE_MAPS_BROWSER_KEY
 * (see scripts/write-env.mjs).
 */
export const environment = {
  production: true,
  apiUrl: 'https://mera-driver-api-production.up.railway.app',
  googleMapsApiKey,
};
