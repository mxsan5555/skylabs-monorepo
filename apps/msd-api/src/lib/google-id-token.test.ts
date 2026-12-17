import * as crypto from 'crypto';
import { describe, it, expect, vi } from 'vitest';
import { verifyGoogleIdTokenWith, type JwksLoader } from './google-id-token';

const AUDIENCE = 'android-client.apps.googleusercontent.com';
const NOW_MS = Date.UTC(2026, 11, 17, 12, 0, 0);
const NOW_S = Math.floor(NOW_MS / 1000);

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const otherKey = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'key-1', alg: 'RS256', use: 'sig' };

const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

function sign(
  claims: Record<string, unknown> = {},
  header: Record<string, unknown> = {},
  key: crypto.KeyObject = privateKey,
): string {
  const head = b64({ alg: 'RS256', kid: 'key-1', typ: 'JWT', ...header });
  const body = b64({
    iss: 'https://accounts.google.com',
    aud: AUDIENCE,
    sub: 'google-sub-1',
    email: 'ada@example.com',
    email_verified: true,
    name: 'Ada Lovelace',
    iat: NOW_S - 10,
    exp: NOW_S + 3600,
    ...claims,
  });
  const signature = crypto.sign('RSA-SHA256', Buffer.from(`${head}.${body}`), key).toString('base64url');
  return `${head}.${body}.${signature}`;
}

function verify(token: string, loadKeys: JwksLoader = async () => [jwk]) {
  return verifyGoogleIdTokenWith(token, { audiences: [AUDIENCE], loadKeys, now: () => NOW_MS });
}

describe('verifyGoogleIdTokenWith', () => {
  it('returns the identity from a valid token', async () => {
    await expect(verify(sign())).resolves.toEqual({
      googleId: 'google-sub-1',
      email: 'ada@example.com',
      name: 'Ada Lovelace',
    });
  });

  it('accepts the bare accounts.google.com issuer and falls back to email when the name is missing', async () => {
    await expect(verify(sign({ iss: 'accounts.google.com', name: undefined }))).resolves.toMatchObject({
      name: 'ada@example.com',
    });
  });

  it.each([
    ['a signature from a different key', () => sign({}, {}, otherKey.privateKey)],
    ['another audience', () => sign({ aud: 'someone-elses-client' })],
    ['another issuer', () => sign({ iss: 'https://evil.example.com' })],
    ['an expired token', () => sign({ exp: NOW_S - 3600 })],
    ['an unverified email', () => sign({ email_verified: false })],
    ['a missing email', () => sign({ email: undefined })],
    ['a missing subject', () => sign({ sub: undefined })],
    ['an unknown key id', () => sign({}, { kid: 'other-key' })],
    ['alg none', () => sign({}, { alg: 'none' })],
    ['alg HS256', () => sign({}, { alg: 'HS256' })],
    ['a token that is not a JWT', () => 'not-a-jwt'],
    ['a token with an empty signature', () => `${sign().split('.').slice(0, 2).join('.')}.`],
  ])('rejects %s', async (_label, makeToken) => {
    await expect(verify(makeToken())).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('rejects a payload tampered with after signing', async () => {
    const [head, , signature] = sign().split('.');
    const forged = b64({
      iss: 'https://accounts.google.com',
      aud: AUDIENCE,
      sub: 'google-sub-1',
      email: 'victim@example.com',
      email_verified: true,
      exp: NOW_S + 3600,
    });
    await expect(verify(`${head}.${forged}.${signature}`)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('refetches the keys once when the key id is unknown, so a key rotation still works', async () => {
    const loadKeys = vi.fn<JwksLoader>(async (forceRefresh) => (forceRefresh ? [jwk] : []));
    await expect(verify(sign(), loadKeys)).resolves.toMatchObject({ email: 'ada@example.com' });
    expect(loadKeys).toHaveBeenNthCalledWith(1, false);
    expect(loadKeys).toHaveBeenNthCalledWith(2, true);
  });
});
