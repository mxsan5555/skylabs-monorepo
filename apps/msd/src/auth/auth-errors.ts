import { ApiRequestError } from '../api/rbac/client';

export type AuthErrorKind =
  | 'network'
  | 'rateLimited'
  | 'tooManyAttempts'
  | 'notRequested'
  | 'expired'
  | 'alreadyUsed'
  | 'incorrect'
  | 'server'
  | 'api';

export interface AuthError {
  kind: AuthErrorKind;
  /** The API's own message, set only for `kind: 'api'` (a 4xx the API worded for the user). */
  message?: string;
}

/**
 * Sorts a failed sign-in / OTP request into one kind per UI message, so the sign-in and OTP
 * screens present errors the same way. `fetch` rejects with a `TypeError` when the network is
 * down; the API reports OTP failures through `details.reason`.
 */
export function classifyAuthError(err: unknown): AuthError {
  if (!(err instanceof ApiRequestError)) {
    return { kind: err instanceof TypeError ? 'network' : 'server' };
  }
  const reason = (err.details as { reason?: string } | undefined)?.reason;
  switch (reason) {
    case 'not_requested':
      return { kind: 'notRequested' };
    case 'expired':
      return { kind: 'expired' };
    case 'already_used':
      return { kind: 'alreadyUsed' };
    case 'too_many_attempts':
      return { kind: 'tooManyAttempts' };
    case 'incorrect':
      return { kind: 'incorrect' };
  }
  if (err.status === 429) return { kind: 'rateLimited' };
  if (err.status === 401) return { kind: 'incorrect' };
  if (err.status >= 400 && err.status < 500) return { kind: 'api', message: err.message };
  return { kind: 'server' };
}

/** A code that can never succeed on retry: the visitor should be able to resend at once. */
export function authErrorNeedsResend(kind: AuthErrorKind): boolean {
  return kind === 'notRequested' || kind === 'expired' || kind === 'alreadyUsed';
}
