import { describe, it, expect } from 'vitest';
import { ApiRequestError } from '../api/rbac/client';
import { authErrorNeedsResend, classifyAuthError } from './auth-errors';

const apiError = (status: number, reason?: string, message = 'msg') =>
  new ApiRequestError('CODE', message, status, reason ? { reason } : undefined);

describe('classifyAuthError', () => {
  it('treats a fetch TypeError as a network error', () => {
    expect(classifyAuthError(new TypeError('Failed to fetch'))).toEqual({ kind: 'network' });
  });

  it('maps each OTP reason', () => {
    expect(classifyAuthError(apiError(401, 'not_requested')).kind).toBe('notRequested');
    expect(classifyAuthError(apiError(401, 'expired')).kind).toBe('expired');
    expect(classifyAuthError(apiError(401, 'already_used')).kind).toBe('alreadyUsed');
    expect(classifyAuthError(apiError(401, 'incorrect')).kind).toBe('incorrect');
    expect(classifyAuthError(apiError(429, 'too_many_attempts')).kind).toBe('tooManyAttempts');
  });

  it('maps a 429 without a reason to rate limited', () => {
    expect(classifyAuthError(apiError(429)).kind).toBe('rateLimited');
  });

  it('passes the API message through for other 4xx responses', () => {
    expect(classifyAuthError(apiError(422, undefined, 'Invalid phone'))).toEqual({
      kind: 'api',
      message: 'Invalid phone',
    });
  });

  it('maps 5xx and unknown errors to server', () => {
    expect(classifyAuthError(apiError(500)).kind).toBe('server');
    expect(classifyAuthError(new Error('boom')).kind).toBe('server');
  });
});

describe('authErrorNeedsResend', () => {
  it('is true only for codes that cannot succeed on retry', () => {
    expect(authErrorNeedsResend('expired')).toBe(true);
    expect(authErrorNeedsResend('alreadyUsed')).toBe(true);
    expect(authErrorNeedsResend('notRequested')).toBe(true);
    expect(authErrorNeedsResend('incorrect')).toBe(false);
    expect(authErrorNeedsResend('network')).toBe(false);
  });
});
