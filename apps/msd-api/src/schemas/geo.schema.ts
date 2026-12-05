import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

/** Google's own session-token shape is opaque (a client-generated UUID) — bounded only so a
 *  caller can't send an oversized string. */
const sessionTokenParam = z.string().min(1).max(100);
const latitudeParam = z.coerce.number().min(-90).max(90);
const longitudeParam = z.coerce.number().min(-180).max(180);

/** `GET /geo/autocomplete` — India-biased place suggestions (PLANNING.md §4 Location, D40).
 *  `.strict()`: every route under `/geo` is public, so an unknown param is refused rather than
 *  silently ignored. */
export const GeoAutocompleteQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(200),
    sessionToken: sessionTokenParam,
    latitude: latitudeParam.optional(),
    longitude: longitudeParam.optional(),
  })
  .strict()
  .openapi('GeoAutocompleteQuery');

export const GeoPlaceParamsSchema = z.object({ placeId: z.string().min(1).max(300) }).strict().openapi('GeoPlaceParams');

export const GeoPlaceQuerySchema = z.object({ sessionToken: sessionTokenParam }).strict().openapi('GeoPlaceQuery');

export const GeoReverseQuerySchema = z
  .object({ latitude: latitudeParam, longitude: longitudeParam })
  .strict()
  .openapi('GeoReverseQuery');
