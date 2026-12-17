import request from 'supertest';
import bcrypt from 'bcrypt';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma', async () => {
  const { createPrismaMock } = await import('../test-utils/prisma-mock');
  return { prisma: createPrismaMock() };
});

// otp.service now calls real providers (network SMS gateway / SMTP) — mock both so tests
// never hit a live provider. `vi.hoisted` is required since `vi.mock` factories are
// hoisted above normal `const` declarations.
const { sendSmsOtpMock, sendOtpEmailMock } = vi.hoisted(() => ({
  sendSmsOtpMock: vi.fn().mockResolvedValue(true),
  sendOtpEmailMock: vi.fn().mockResolvedValue(true),
}));
vi.mock('../providers/sms/connectExpress.provider', () => ({
  sendOtp: sendSmsOtpMock,
  missingOtpConfiguration: vi.fn().mockReturnValue([]),
}));
vi.mock('../providers/email/smtp.provider', () => ({ sendOtpEmail: sendOtpEmailMock }));

// Google's JWKS is not reachable from tests: the ID-token check itself is covered in
// lib/google-id-token.test.ts, here only the route around it.
const { verifyGoogleIdTokenMock } = vi.hoisted(() => ({ verifyGoogleIdTokenMock: vi.fn() }));
vi.mock('../lib/google-id-token', () => ({ verifyGoogleIdToken: verifyGoogleIdTokenMock }));

import app from '../app';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { passport } from '../lib/passport';

const prismaMock = vi.mocked(prisma, true);

const USER_ID = 'cbd1fefc-c00d-4cdc-bfaf-f57b7f425978';
const OTP_CHALLENGE_ID = '3c8ac548-50c2-41ce-83eb-5e5c6249cfd2';

beforeEach(() => {
  vi.clearAllMocks();
  env.otpProvider = 'sms';
  sendSmsOtpMock.mockReset().mockResolvedValue(true);
  sendOtpEmailMock.mockReset().mockResolvedValue(true);
  prismaMock.user.findFirst.mockResolvedValue(null);
});

describe('POST /api/v1/auth/otp/request', () => {
  it('returns 200 with a generic message for a valid identifier (no user enumeration)', async () => {
    prismaMock.otpChallenge.create.mockResolvedValue({} as any);
    const res = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ identifier: 'happy-path@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.data.message).toMatch(/OTP sent/);
    expect(prismaMock.otpChallenge.create).toHaveBeenCalledOnce();
  });

  it('returns 422 for an identifier shorter than 3 characters', async () => {
    const res = await request(app).post('/api/v1/auth/otp/request').send({ identifier: 'ab' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for an invalid purpose enum value', async () => {
    const res = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ identifier: 'bad-purpose@example.com', purpose: 'not_a_real_purpose' });
    expect(res.status).toBe(422);
  });

  it('does not return or persist role OTP credentials in dummy mode', async () => {
    env.otpProvider = 'dummy';
    env.adminLoginOtp = '222222';
    prismaMock.user.findFirst.mockResolvedValue({
      id: USER_ID,
      status: 'active',
      deletedAt: null,
      roles: [{ role: { key: 'admin' } }],
    } as never);
    prismaMock.member.findUnique.mockResolvedValue(null);

    const res = await request(app).post('/api/v1/auth/otp/request').send({ identifier: '+919111111111' });

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('222222');
    expect(JSON.stringify(res.body)).not.toContain('+919111111111');
    expect(prismaMock.otpChallenge.create).not.toHaveBeenCalled();
    expect(sendSmsOtpMock).not.toHaveBeenCalled();
  });

  // Edge case: rate limiting — 5/10min per (ip + identifier) per apps/msd-api/.env.local.
  it('returns 429 after exceeding the per-identifier OTP request rate limit', async () => {
    prismaMock.otpChallenge.create.mockResolvedValue({} as any);
    const identifier = 'rate-limited@example.com';
    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      const res = await request(app).post('/api/v1/auth/otp/request').send({ identifier });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});

describe('POST /api/v1/auth/otp/verify', () => {
  const identifier = 'verify-happy@example.com';

  function mockPendingChallenge(
    overrides: Partial<{ attempts: number; expiresAt: Date; hashedOtp: string; verifiedAt: Date | null }> = {},
  ) {
    prismaMock.otpChallenge.findFirst.mockResolvedValue({
      id: OTP_CHALLENGE_ID,
      identifier,
      createdAt: new Date(),
      updatedAt: new Date(),
      purpose: 'login',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      attempts: 0,
      hashedOtp: '$2b$10$invalidPlaceholderHashForMismatchTests..................',
      verifiedAt: null,
      ...overrides,
    } as any);
  }

  it('returns an access token and HttpOnly refresh cookie on a correct OTP', async () => {
    const realOtp = '123456';
    const hashedOtp = await bcrypt.hash(realOtp, 10);
    mockPendingChallenge({ hashedOtp });
    prismaMock.otpChallenge.update.mockResolvedValue({} as any);
    prismaMock.user.upsert.mockResolvedValue({
      id: USER_ID,
      name: identifier,
      email: identifier,
      phone: null,
      roles: [{ role: { key: 'customer' } }],
    } as any);
    prismaMock.userRole.findMany.mockResolvedValue([{ role: { key: 'customer' } }] as any);
    prismaMock.loginHistory.create.mockResolvedValue({} as any);
    prismaMock.refreshSession.create.mockResolvedValue({} as any);

    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier, otp: realOtp });

    expect(res.status).toBe(200);
    expect(typeof res.body.data.accessToken).toBe('string');
    expect(res.body.data.refreshToken).toBeUndefined();
    expect(res.body.data.user.email).toBe(identifier);
    expect(res.headers['set-cookie']).toEqual(
      expect.arrayContaining([expect.stringContaining('msd_refresh_token=')]),
    );
    expect(String(res.headers['set-cookie'])).toContain('HttpOnly');
  });

  it('returns 422 when the OTP is not exactly 6 digits', async () => {
    const res = await request(app).post('/api/v1/auth/otp/verify').send({ identifier, otp: '123' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a frontend-supplied role instead of trusting it during login', async () => {
    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier, otp: '123456', role: 'super_admin' });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(prismaMock.user.upsert).not.toHaveBeenCalled();
  });

  it('returns 401 for a wrong OTP code', async () => {
    mockPendingChallenge();
    prismaMock.otpChallenge.update.mockResolvedValue({} as any);
    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier, otp: '000000' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.body.error.message).toMatch(/Incorrect OTP/);
    // Wrong attempt increments the counter.
    expect(prismaMock.otpChallenge.update).toHaveBeenCalledWith({
      where: { id: OTP_CHALLENGE_ID },
      data: { attempts: { increment: 1 } },
    });
  });

  it('returns 401 when the OTP challenge has expired', async () => {
    mockPendingChallenge({ expiresAt: new Date(Date.now() - 1000) });
    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier, otp: '123456' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/expired/);
  });

  it('returns 429 once the max incorrect-attempt count has been reached', async () => {
    mockPendingChallenge({ attempts: 5 }); // env.otpMaxAttempts is 5
    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier, otp: '123456' });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });

  it('returns 401 when there is no pending OTP challenge for the identifier', async () => {
    prismaMock.otpChallenge.findFirst.mockResolvedValue(null);
    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier: 'never-requested@example.com', otp: '123456' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/No pending OTP/);
    expect(res.body.error.details).toEqual({ reason: 'not_requested' });
  });

  it('returns a distinct "already used" reason for a replayed/double-submitted OTP, not "No pending OTP"', async () => {
    mockPendingChallenge({ verifiedAt: new Date() });
    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier, otp: '123456' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/already been used/);
    expect(res.body.error.details).toEqual({ reason: 'already_used' });
    // Already-consumed challenges are never re-marked or re-compared against.
    expect(prismaMock.otpChallenge.update).not.toHaveBeenCalled();
  });

  it('rate-limits repeated dummy OTP failures without storing the fixed value', async () => {
    env.otpProvider = 'dummy';
    const identifier = `+9192222${String(Date.now()).slice(-5)}`;
    prismaMock.user.findFirst.mockResolvedValue(null);
    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      const res = await request(app).post('/api/v1/auth/otp/verify').send({ identifier, otp: '000000' });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
    expect(prismaMock.otpChallenge.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.otpChallenge.create).not.toHaveBeenCalled();
  });
});

describe('POST /api/v1/auth/refresh', () => {
  it('returns 401 and clears auth cookies when the refresh cookie is missing', async () => {
    const res = await request(app).post('/api/v1/auth/refresh');
    expect(res.status).toBe(401);
    expect(String(res.headers['set-cookie'])).toContain('Max-Age=0');
  });

  it('rejects a request without the matching CSRF header', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', ['msd_refresh_token=refresh-value', 'msd_csrf_token=csrf-value']);
    expect(res.status).toBe(403);
  });

  it('returns 401 when the refresh cookie does not match any active session', async () => {
    prismaMock.refreshSession.findFirst.mockResolvedValue(null);
    prismaMock.refreshSession.findMany.mockResolvedValue([]);
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', ['msd_refresh_token=a-refresh-token-that-is-long-enough', 'msd_csrf_token=csrf-value'])
      .set('X-CSRF-Token', 'csrf-value');
    expect(res.status).toBe(401);
    expect(String(res.headers['set-cookie'])).toContain('Max-Age=0');
  });
});

describe('POST /api/v1/auth/logout', () => {
  it('revokes from the refresh cookie without requiring a still-valid access token', async () => {
    const refreshToken = 'refresh-value';
    const now = new Date();
    prismaMock.refreshSession.findMany.mockResolvedValue([
      {
        id: 'session-1',
        userId: USER_ID,
        hashedToken: await bcrypt.hash(refreshToken, 10),
        lookupHash: null,
        deviceInfo: null,
        ip: null,
        userAgent: null,
        expiresAt: new Date(now.getTime() + 60_000),
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    prismaMock.refreshSession.update.mockResolvedValue({} as never);
    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [`msd_refresh_token=${refreshToken}`, 'msd_csrf_token=csrf-value'])
      .set('X-CSRF-Token', 'csrf-value');
    expect(res.status).toBe(200);
    expect(res.body.data.message).toBe('Logged out');
    expect(prismaMock.refreshSession.update).toHaveBeenCalledWith({
      where: { id: 'session-1' },
      data: { revokedAt: expect.any(Date) },
    });
    expect(String(res.headers['set-cookie'])).toContain('Max-Age=0');
  });

  it('rejects logout when the CSRF cookie and header do not match', async () => {
    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', ['msd_refresh_token=refresh-value', 'msd_csrf_token=csrf-value'])
      .set('X-CSRF-Token', 'other-value');
    expect(res.status).toBe(403);
  });
});

describe('POST /api/v1/auth/google/mobile', () => {
  const ID_TOKEN = 'a-google-id-token-that-is-long-enough';

  it('returns both tokens in the body, sets no cookie and creates a customer', async () => {
    verifyGoogleIdTokenMock.mockResolvedValue({ googleId: 'google-sub-1', email: 'ada@example.com', name: 'Ada' });
    const customerRole = { id: 'role-customer', key: 'customer', name: 'Customer' };
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({ id: USER_ID, name: 'Ada', email: 'ada@example.com', phone: null } as never);
    prismaMock.role.findUnique.mockResolvedValue(customerRole as never);
    prismaMock.userRole.create.mockResolvedValue({} as never);
    prismaMock.userRole.findMany.mockResolvedValue([{ role: customerRole }] as never);
    prismaMock.refreshSession.create.mockResolvedValue({} as never);
    prismaMock.loginHistory.create.mockResolvedValue({} as never);

    const res = await request(app).post('/api/v1/auth/google/mobile').send({ idToken: ID_TOKEN });

    expect(res.status).toBe(200);
    expect(verifyGoogleIdTokenMock).toHaveBeenCalledWith(ID_TOKEN);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.refreshToken).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ id: USER_ID, email: 'ada@example.com', roles: ['customer'] });
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(res.headers['cache-control']).toContain('no-store');
  });

  it('returns 401 when the Google token is not valid and creates nothing', async () => {
    const { ApiError } = await import('../lib/http');
    verifyGoogleIdTokenMock.mockRejectedValue(new ApiError('UNAUTHORIZED', 'Invalid Google sign-in.'));
    const res = await request(app).post('/api/v1/auth/google/mobile').send({ idToken: ID_TOKEN });
    expect(res.status).toBe(401);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
    expect(prismaMock.refreshSession.create).not.toHaveBeenCalled();
  });

  it('refuses Super Admin, who must use OTP', async () => {
    verifyGoogleIdTokenMock.mockResolvedValue({ googleId: 'g', email: 'sa@example.com', name: 'SA' });
    prismaMock.user.findUnique.mockResolvedValue({ id: 'sa', status: 'active', deletedAt: null, name: 'SA', email: 'sa@example.com' } as never);
    prismaMock.userRole.findMany.mockResolvedValue([{ role: { key: 'super_admin' } }] as never);
    prismaMock.loginHistory.create.mockResolvedValue({} as never);
    const res = await request(app).post('/api/v1/auth/google/mobile').send({ idToken: ID_TOKEN });
    expect(res.status).toBe(403);
    expect(prismaMock.refreshSession.create).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing idToken', {}],
    ['a too-short idToken', { idToken: 'short' }],
    ['an unknown key', { idToken: ID_TOKEN, role: 'super_admin' }],
  ])('returns 422 for %s', async (_label, body) => {
    const res = await request(app).post('/api/v1/auth/google/mobile').send(body);
    expect(res.status).toBe(422);
    expect(verifyGoogleIdTokenMock).not.toHaveBeenCalled();
  });
});

describe('native app refresh token in the body', () => {
  it('refresh does not need a CSRF header for a body token (it reaches the session lookup and fails there)', async () => {
    prismaMock.refreshSession.findFirst.mockResolvedValue(null);
    prismaMock.refreshSession.findMany.mockResolvedValue([]);
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: 'a-refresh-token-that-is-long-enough' });
    expect(res.status).toBe(401);
  });

  it('logout revokes a body token without a CSRF header', async () => {
    const refreshToken = 'refresh-value';
    const now = new Date();
    prismaMock.refreshSession.findMany.mockResolvedValue([
      {
        id: 'session-2',
        userId: USER_ID,
        hashedToken: await bcrypt.hash(refreshToken, 10),
        lookupHash: null,
        deviceInfo: null,
        ip: null,
        userAgent: null,
        expiresAt: new Date(now.getTime() + 60_000),
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    prismaMock.refreshSession.update.mockResolvedValue({} as never);
    const res = await request(app).post('/api/v1/auth/logout').send({ refreshToken });
    expect(res.status).toBe(200);
    expect(prismaMock.refreshSession.update).toHaveBeenCalledWith({
      where: { id: 'session-2' },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('still requires the CSRF header when only the cookie is present', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', ['msd_refresh_token=refresh-value', 'msd_csrf_token=csrf-value']);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/v1/auth/csrf', () => {
  it('returns the token paired with the CSRF cookie', async () => {
    const res = await request(app).get('/api/v1/auth/csrf');
    expect(res.status).toBe(200);
    expect(typeof res.body.data.csrfToken).toBe('string');
    expect(String(res.headers['set-cookie'])).toContain('msd_csrf_token=');
  });
});

describe('Google OAuth browser callback', () => {
  const oauthUser = {
    accessToken: 'access-token-must-not-leak',
    refreshToken: 'refresh-token-must-stay-http-only',
    user: { id: USER_ID, roles: ['customer'] },
  };

  it('validates state and redirects successful authentication to the frontend callback with only a safe return path', async () => {
    const agent = request.agent(app);
    const authenticate = vi.spyOn(passport, 'authenticate').mockImplementation(((strategy: string, options: any, callback?: any) => {
      if (callback) {
        return (_req: any, res: any) => callback(null, oauthUser);
      }
      return (_req: any, res: any) => res.redirect(`https://accounts.google.com/mock?state=${options.state}`);
    }) as never);

    const started = await agent.get('/api/v1/auth/google').query({ next: '/my-dashboard?tab=orders' });
    expect(started.status).toBe(302);
    const googleLocation = new URL(started.headers.location);
    const state = googleLocation.searchParams.get('state');
    expect(state).toBeTruthy();
    expect(String(started.headers['set-cookie'])).toContain('HttpOnly');

    const completed = await agent.get('/api/v1/auth/google/callback').query({ state });
    expect(completed.status).toBe(303);
    const location = new URL(completed.headers.location);
    expect(env.corsOrigin).toContain(location.origin);
    expect(location.pathname).toBe('/auth/google/callback');
    expect(location.searchParams.get('next')).toBe('/my-dashboard?tab=orders');
    expect(completed.headers.location).not.toContain(oauthUser.accessToken);
    expect(completed.headers.location).not.toContain(oauthUser.refreshToken);
    expect(String(completed.headers['set-cookie'])).toContain('msd_refresh_token=');
    expect(String(completed.headers['set-cookie'])).toContain('HttpOnly');
    authenticate.mockRestore();
  });

  it('redirects failed Google authentication to sign-in without exposing provider details', async () => {
    const agent = request.agent(app);
    vi.spyOn(passport, 'authenticate').mockImplementation(((strategy: string, options: any, callback?: any) => {
      if (callback) return (_req: any, _res: any) => callback(new Error('provider detail with secret'), false);
      return (_req: any, res: any) => res.redirect(`https://accounts.google.com/mock?state=${options.state}`);
    }) as never);
    const started = await agent.get('/api/v1/auth/google');
    const state = new URL(started.headers.location).searchParams.get('state');
    const completed = await agent.get('/api/v1/auth/google/callback').query({ state });
    expect(completed.status).toBe(303);
    expect(completed.headers.location).toMatch(/\/sign-in\?error=google$/);
    expect(completed.headers.location).not.toContain('provider detail');
    vi.restoreAllMocks();
  });

  it('rejects missing or invalid OAuth state before invoking Passport', async () => {
    const authenticate = vi.spyOn(passport, 'authenticate');
    const missing = await request(app).get('/api/v1/auth/google/callback');
    expect(missing.status).toBe(303);
    expect(missing.headers.location).toMatch(/\/sign-in\?error=google$/);
    const invalid = await request(app)
      .get('/api/v1/auth/google/callback')
      .set('Cookie', 'msd_google_oauth_state=expected-state')
      .query({ state: 'invalid-state' });
    expect(invalid.status).toBe(303);
    expect(invalid.headers.location).toMatch(/\/sign-in\?error=google$/);
    expect(authenticate).not.toHaveBeenCalled();
    authenticate.mockRestore();
  });
});
