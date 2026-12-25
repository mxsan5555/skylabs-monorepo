import { Router, type RequestHandler } from 'express';
import { passport } from '../lib/passport';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';
import {
  otpDummyIdentifierVerifyRateLimiter,
  otpDummyVerifyRateLimiter,
  otpIdentifierRateLimiter,
  otpRequestRateLimiter,
  googleMobileLoginRateLimiter,
} from '../middleware/rateLimiter';
import {
  GoogleMobileLoginSchema,
  OtpRequestSchema,
  OtpVerifySchema,
  RefreshTokenBodySchema,
} from '../schemas/auth.schema';
import { requestOtp, verifyOtp } from '../services/otp.service';
import { loginWithGoogle, loginWithIdentifier } from '../services/auth.service';
import { verifyGoogleIdToken } from '../lib/google-id-token';
import { normalizeIdentifier } from '../lib/normalizeIdentifier';
import { rotateRefreshToken, revokeRefreshToken, revokeAllRefreshTokens } from '../services/token.service';
import { signAccessToken } from '../lib/jwt';
import { ApiError, sendData, sendError } from '../lib/http';
import {
  clearAuthCookies,
  ensureCsrfCookie,
  readCsrfCookie,
  readRefreshCookie,
  requireCsrfHeader,
  setAuthCookies,
} from '../lib/auth-cookies';
import { prisma } from '../lib/prisma';
import { getMemberAccessState } from '../services/member-access.service';
import { suspendedMessage } from '../lib/member-messages';
import {
  clearGoogleCookies,
  clearGoogleReturnCookie,
  createGoogleState,
  googleFrontendRedirect,
  hasValidGoogleState,
  sanitizeGoogleReturnTo,
  setGoogleReturnCookie,
  setGoogleStateCookie,
} from '../lib/google-oauth-redirect';

const router = Router();

function requestMeta(req: import('express').Request) {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}

/** Same bar `authenticate.ts`/`auth.service.ts#assertUserMayLogIn` already enforce at request
 *  time and at login — re-checked here too so a suspended/deactivated account can't silently
 *  regain a working access token through a refresh it's still technically able to call (the
 *  refresh route runs before `authenticate`, since it has no access token to verify yet). */
async function assertRefreshedUserMayContinue(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true, deletedAt: true } });
  if (!user || user.deletedAt || user.status !== 'active') {
    throw new ApiError('FORBIDDEN', 'This account has been disabled. Please contact support.');
  }
  const access = await getMemberAccessState(userId);
  if (access.kind === 'blocked') {
    throw new ApiError('MEMBER_SUSPENDED', suspendedMessage(access.reason));
  }
}

router.post('/otp/request', otpRequestRateLimiter, otpIdentifierRateLimiter, validateBody(OtpRequestSchema), async (req, res, next) => {
  try {
    const ClientIp = req.ip;
    console.log("the client ip is", ClientIp);
    const { purpose } = req.body as { identifier: string; purpose: 'login' | 'signup' | 'change_phone' | 'change_email' };
    const identifier = normalizeIdentifier(req.body.identifier as string);
    await requestOtp(identifier, purpose);
    // Same response whether or not the identifier has an account — no user enumeration.
    sendData(res, { message: 'OTP sent if the identifier is valid' });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/otp/verify',
  otpDummyVerifyRateLimiter,
  otpDummyIdentifierVerifyRateLimiter,
  validateBody(OtpVerifySchema),
  async (req, res, next) => {
  try {
    const { otp } = req.body as { identifier: string; otp: string };
    const identifier = normalizeIdentifier(req.body.identifier as string);
    await verifyOtp(identifier, otp);
    const { refreshToken, ...result } = await loginWithIdentifier(identifier, requestMeta(req));
    setAuthCookies(res, refreshToken);
    sendData(res, result);
  } catch (err) {
    next(err);
  }
  },
);

router.get('/google', (req, res, next) => {
  const state = createGoogleState();
  setGoogleStateCookie(res, state);
  const returnTo = sanitizeGoogleReturnTo(req.query.next);
  if (returnTo) setGoogleReturnCookie(res, returnTo);
  else clearGoogleReturnCookie(res);
  (
    passport.authenticate('google', { scope: ['profile', 'email'], session: false, state }) as RequestHandler
  )(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  const returnTo = sanitizeGoogleReturnTo(req.cookies?.msd_google_return_to);
  if (!hasValidGoogleState(req)) {
    clearGoogleCookies(res);
    res.redirect(303, googleFrontendRedirect('/sign-in?error=google'));
    return;
  }
  clearGoogleCookies(res);
  const complete = (err: unknown, user: Express.User | false | null) => {
    if (err || !user) {
      res.redirect(303, googleFrontendRedirect('/sign-in?error=google'));
      return;
    }
    const { refreshToken } = user as unknown as Awaited<ReturnType<typeof loginWithIdentifier>>;
    setAuthCookies(res, refreshToken);
    const destination = `/auth/google/callback${returnTo ? `?next=${encodeURIComponent(returnTo)}` : ''}`;
    res.redirect(303, googleFrontendRedirect(destination));
  };
  (passport.authenticate('google', { session: false }, complete) as RequestHandler)(req, res, next);
});

/** Native apps have no cookies or browser redirect: they sign in with Google on the device and
 *  post the ID token. Tokens come back in the JSON body, and the app keeps them in secure storage. */
router.post('/google/mobile', googleMobileLoginRateLimiter, validateBody(GoogleMobileLoginSchema), async (req, res, next) => {
  try {
    const { idToken } = req.body as { idToken: string };
    const identity = await verifyGoogleIdToken(idToken);
    const result = await loginWithGoogle(identity.googleId, identity.email, identity.name, requestMeta(req));
    res.setHeader('Cache-Control', 'no-store');
    sendData(res, result);
  } catch (err) {
    next(err);
  }
});

router.get('/google/failure', (_req, res) => {
  clearGoogleCookies(res);
  res.redirect(303, googleFrontendRedirect('/sign-in?error=google'));
});

router.get('/csrf', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  sendData(res, { csrfToken: ensureCsrfCookie(req, res) });
});

/** A native client sends its refresh token in the body. It is not an ambient credential like a
 *  cookie, so the CSRF check does not apply to it. Anything else falls back to the cookie. */
function readBodyRefreshToken(req: import('express').Request): string | undefined {
  const parsed = RefreshTokenBodySchema.safeParse(req.body);
  return parsed.success ? parsed.data.refreshToken : undefined;
}

router.post('/refresh', async (req, res, next) => {
  try {
    const bodyToken = readBodyRefreshToken(req);
    const refreshToken = bodyToken ?? readRefreshCookie(req);
    if (!refreshToken) {
      clearAuthCookies(res);
      sendError(res, 'UNAUTHORIZED', 'No refresh session');
      return;
    }
    if (!bodyToken && !requireCsrfHeader(req)) {
      sendError(res, 'FORBIDDEN', 'Missing or invalid CSRF token');
      return;
    }
    const rotated = await rotateRefreshToken(refreshToken, requestMeta(req));
    try {
      await assertRefreshedUserMayContinue(rotated.userId);
    } catch (err) {
      // The session we just rotated to is for a now-blocked account — don't leave it live.
      await revokeAllRefreshTokens(rotated.userId);
      throw err;
    }
    const accessToken = signAccessToken({ sub: rotated.userId, roles: rotated.roles, app: 'msd' });
    if (bodyToken) {
      res.setHeader('Cache-Control', 'no-store');
      sendData(res, { accessToken, refreshToken: rotated.token });
      return;
    }
    setAuthCookies(res, rotated.token, readCsrfCookie(req));
    sendData(res, { accessToken });
  } catch (err) {
    if (err instanceof ApiError && err.code === 'UNAUTHORIZED') clearAuthCookies(res);
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const bodyToken = readBodyRefreshToken(req);
    const refreshToken = bodyToken ?? readRefreshCookie(req);
    if (refreshToken && !bodyToken && !requireCsrfHeader(req)) {
      sendError(res, 'FORBIDDEN', 'Missing or invalid CSRF token');
      return;
    }
    if (refreshToken) await revokeRefreshToken(refreshToken);
    clearAuthCookies(res);
    sendData(res, { message: 'Logged out' });
  } catch (err) {
    next(err);
  }
});

router.post('/logout-all', authenticate, async (req, res, next) => {
  try {
    await revokeAllRefreshTokens(req.user!.sub);
    clearAuthCookies(res);
    sendData(res, { message: 'All sessions revoked' });
  } catch (err) {
    next(err);
  }
});

export default router;
