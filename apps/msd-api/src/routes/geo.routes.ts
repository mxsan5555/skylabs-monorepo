import { Router } from 'express';
import { validateParams, validateQuery } from '../middleware/validate';
import { GeoAutocompleteQuerySchema, GeoPlaceParamsSchema, GeoPlaceQuerySchema, GeoReverseQuerySchema } from '../schemas/geo.schema';
import * as geoService from '../services/geo.service';
import { sendData } from '../lib/http';

/**
 * Public, unauthenticated location lookups (PLANNING.md §4 Location, D40, ST-53) — a thin proxy
 * over Google Places/Geocoding so `GOOGLE_MAPS_API_KEY` never reaches the browser. Rate-limited
 * per IP at the mount point in `app.ts` (`geoRateLimiter`), same "its own router, no
 * authenticate/requirePermission" pattern as `catalog.routes.ts`.
 */
const router = Router();

router.get('/autocomplete', validateQuery(GeoAutocompleteQuerySchema), async (req, res, next) => {
  try {
    const { q, sessionToken, latitude, longitude } = req.validatedQuery as ReturnType<typeof GeoAutocompleteQuerySchema.parse>;
    sendData(res, await geoService.getAutocomplete({ query: q, sessionToken, latitude, longitude }));
  } catch (err) {
    next(err);
  }
});

router.get('/places/:placeId', validateParams(GeoPlaceParamsSchema), validateQuery(GeoPlaceQuerySchema), async (req, res, next) => {
  try {
    const { sessionToken } = req.validatedQuery as ReturnType<typeof GeoPlaceQuerySchema.parse>;
    sendData(res, await geoService.getPlaceDetails({ placeId: req.params.placeId, sessionToken }));
  } catch (err) {
    next(err);
  }
});

router.get('/reverse', validateQuery(GeoReverseQuerySchema), async (req, res, next) => {
  try {
    const { latitude, longitude } = req.validatedQuery as ReturnType<typeof GeoReverseQuerySchema.parse>;
    sendData(res, await geoService.getReverseGeocode({ latitude, longitude }));
  } catch (err) {
    next(err);
  }
});

export default router;
