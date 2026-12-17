import * as crypto from 'crypto';
import { env } from '../config/env';
import { ApiError } from './http';

/**
 * Verifies a Google ID token sent by a native (mobile) app. The app signs in with Google on the
 * device and posts the resulting ID token; this proves the token is genuine before
 * `loginWithGoogle` trusts the email in it. Uses Node's built-in crypto, so there is no new
 * dependency (and no ESM-only package in a CommonJS build).
 */

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const DEFAULT_KEY_TTL_MS = 60 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 60;
const MAX_TOKEN_LENGTH = 4096;

export interface GoogleIdentity {
  googleId: string;
  email: string;
  name: string;
}

interface Jwk {
  kid?: string;
  kty?: string;
  n?: string;
  e?: string;
  [key: string]: unknown;
}

/** Returns Google's public signing keys. `forceRefresh` bypasses the cache (key rotation). */
export type JwksLoader = (forceRefresh: boolean) => Promise<Jwk[]>;

function invalid(message = 'Invalid Google sign-in.'): ApiError {
  return new ApiError('UNAUTHORIZED', message);
}

function decodeSegment(segment: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    // fall through
  }
  throw invalid();
}

let cachedKeys: { keys: Jwk[]; expiresAt: number } | null = null;

/** Fetches Google's JWKS, cached for as long as Google's Cache-Control allows (default 1 hour). */
export const loadGoogleJwks: JwksLoader = async (forceRefresh) => {
  if (!forceRefresh && cachedKeys && cachedKeys.expiresAt > Date.now()) return cachedKeys.keys;
  let response: Response;
  try {
    response = await fetch(GOOGLE_JWKS_URL, { signal: AbortSignal.timeout(5000) });
  } catch {
    throw new ApiError('UPSTREAM_ERROR', 'Could not reach Google to verify the sign-in.');
  }
  if (!response.ok) throw new ApiError('UPSTREAM_ERROR', 'Could not reach Google to verify the sign-in.');
  const body = (await response.json()) as { keys?: Jwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  const maxAge = /max-age=(\d+)/.exec(response.headers.get('cache-control') ?? '')?.[1];
  cachedKeys = { keys, expiresAt: Date.now() + (maxAge ? Number(maxAge) * 1000 : DEFAULT_KEY_TTL_MS) };
  return keys;
};

async function findKey(kid: string, loadKeys: JwksLoader): Promise<Jwk | undefined> {
  const cached = (await loadKeys(false)).find((key) => key.kid === kid);
  if (cached) return cached;
  // An unknown kid may mean Google rotated its keys: refetch once before rejecting.
  return (await loadKeys(true)).find((key) => key.kid === kid);
}

export interface VerifyOptions {
  audiences: string[];
  loadKeys?: JwksLoader;
  now?: () => number;
}

export async function verifyGoogleIdTokenWith(idToken: string, options: VerifyOptions): Promise<GoogleIdentity> {
  const loadKeys = options.loadKeys ?? loadGoogleJwks;
  const nowSeconds = Math.floor((options.now ? options.now() : Date.now()) / 1000);

  if (!idToken || idToken.length > MAX_TOKEN_LENGTH) throw invalid();
  const parts = idToken.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) throw invalid();
  const [headerPart, payloadPart, signaturePart] = parts;

  const header = decodeSegment(headerPart);
  // Pin the algorithm: never trust the header to pick "none" or a symmetric algorithm.
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw invalid();

  const jwk = await findKey(header.kid, loadKeys);
  if (!jwk || jwk.kty !== 'RSA') throw invalid();

  let signatureOk = false;
  try {
    const publicKey = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
    signatureOk = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${headerPart}.${payloadPart}`),
      publicKey,
      Buffer.from(signaturePart, 'base64url'),
    );
  } catch {
    signatureOk = false;
  }
  if (!signatureOk) throw invalid();

  const claims = decodeSegment(payloadPart);
  if (typeof claims.iss !== 'string' || !GOOGLE_ISSUERS.includes(claims.iss)) throw invalid();
  const audience = claims.aud;
  const audienceOk = typeof audience === 'string' && options.audiences.includes(audience);
  if (!audienceOk) throw invalid();
  if (typeof claims.exp !== 'number' || claims.exp + CLOCK_SKEW_SECONDS < nowSeconds) throw invalid('Google sign-in expired.');
  if (typeof claims.iat === 'number' && claims.iat - CLOCK_SKEW_SECONDS > nowSeconds) throw invalid();
  if (typeof claims.sub !== 'string' || !claims.sub) throw invalid();
  if (typeof claims.email !== 'string' || !claims.email) throw invalid();
  // Linking is by email, so an unverified address must never be accepted.
  if (claims.email_verified !== true && claims.email_verified !== 'true') {
    throw invalid('Google account has no verified email.');
  }

  const name = typeof claims.name === 'string' && claims.name.trim() ? claims.name.trim() : claims.email;
  return { googleId: claims.sub, email: claims.email, name };
}

/** Client IDs whose ID tokens this API accepts: the mobile clients plus the web client
 *  (Android returns tokens issued for the web client when the app sets `serverClientId`). */
export function googleAudiences(): string[] {
  return [...env.googleMobileClientIds, env.googleClientId].filter(Boolean);
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  const audiences = googleAudiences();
  if (audiences.length === 0) {
    throw new ApiError('SERVICE_UNAVAILABLE', 'Google sign-in is not configured.');
  }
  return verifyGoogleIdTokenWith(idToken, { audiences });
}
