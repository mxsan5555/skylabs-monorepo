import { lazy, Suspense } from 'react';
import { CircularProgress } from '@skylabs-monorepo/shared-ui/react';
import type { DealMapPoint } from './types';
import './deal-map.css';

export type { DealMapPoint } from './types';

/** Google Maps by default (PLANNING §4 Location, D40, ST-60: Google's terms expect Places
 *  results on a Google map); `VITE_MAP_PROVIDER=leaflet` falls back to Leaflet + OSM. */
export function resolveMapProvider(value: string | undefined): 'leaflet' | 'google' {
  return value === 'leaflet' ? 'leaflet' : 'google';
}

const Engine = lazy(() =>
  resolveMapProvider(import.meta.env.VITE_MAP_PROVIDER) === 'google' ? import('./google-map') : import('./leaflet-map'),
);

/** Deal locations as price markers. The map engine loads only when this renders (browser only).
 *  `compact` is the short variant for a single place (deal page Location panel). */
export function DealMap({
  points,
  ariaLabel,
  loadingLabel,
  compact = false,
}: {
  points: DealMapPoint[];
  ariaLabel: string;
  loadingLabel: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'deal-map deal-map--compact' : 'deal-map'} role="region" aria-label={ariaLabel}>
      <Suspense
        fallback={
          <div className="deal-map__loading">
            <CircularProgress indeterminate aria-label={loadingLabel} />
          </div>
        }
      >
        <Engine points={points} />
      </Suspense>
    </div>
  );
}
