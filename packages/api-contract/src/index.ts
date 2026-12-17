import createClient, { type ClientOptions } from 'openapi-fetch';
import type { paths } from '../mera-driver/schema';

export type { components, operations, paths } from '../mera-driver/schema';

/**
 * Typed client for mera-driver-api. Paths, parameters, request bodies and responses
 * are checked against the generated contract, so a mismatch is a compile error.
 */
export function createMeraDriverClient(options: ClientOptions) {
  return createClient<paths>(options);
}
