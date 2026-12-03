import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FilledButton, OutlinedTextField, Icon, IconButton, TextButton, } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import content from '../../../content.json';
import { Seo } from '../../seo/seo';
import { requestOtp, verifyOtp } from '../../../api/rbac/auth';
import { authErrorNeedsResend, classifyAuthError, type AuthErrorKind } from '../../../auth/auth-errors';
import { resolvePostLoginPath, sanitizeReturnUrl, signInPathWithNext } from '../../../auth/role-routing';
// The API reports neither a resend delay nor a code lifetime, so the wait before "Resend code"
// unlocks is a client-side choice, kept in one place.
const RESEND_COOLDOWN_SECONDS = 24;

/**
 * OTP screen. Shows where the code was sent, takes the 6-digit code, and on
 * verify signs the user in. Includes a resend countdown. Wired to the real
 * msd-api `/auth/otp/verify` endpoint — `signIn()` (from
 * `@skylabs-monorepo/shared-auth/react`) stores the token and kicks off the
 * `/rbac/bootstrap` fetch, but doesn't await it synchronously in a way this
 * component can rely on (the `bootstrap` value here is only current after a
 * re-render). So the redirect itself is driven by a `useEffect` that watches
 * `bootstrap` becoming available post sign-in, then decides where to land:
 * `returnUrl` (the page the visitor was on before `sign-in.tsx` sent them
 * here — see `extractReturnUrl`) wins, but ONLY for the plain-customer
 * destination (`resolvePostLoginPath` resolving to `/`) — staff always land
 * on `/account/dashboard`, a vendor lands on the admin console, and a dual
 * customer+vendor user still goes to `/choose-experience`, exactly as
 * before `returnUrl` existed. `returnUrl` is re-validated with
 * `sanitizeReturnUrl` right here too, not just trusted from `sign-in.tsx`.
 * Never consumed until this effect actually fires (i.e. only after a real,
 * successful `verifyOtp` + `signIn`) — a failed or abandoned OTP attempt
 * leaves it untouched in this screen's own `location.state`, so a retry (or
 * the back button, which re-appends it to `/sign-in?next=...`) never loses
 * it; navigating away via a *successful* login replaces this history entry,
 * so nothing lingers for a later, unrelated login to accidentally reuse.
 */
export function Otp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, bootstrap, token } = useAuth();
  const [error, setError] = useState('');
  const otpContent = content.auth.otp;
  const [loading, setLoading] = useState(false);
  const [awaitingBootstrap, setAwaitingBootstrap] = useState(false);
  const { identifier, method, returnUrl } = (location.state as {
    identifier: string;
    method: 'email' | 'phone';
    returnUrl?: string | null;
  }) || {};
  const [code, setCode] = useState('');
  // The countdown runs off a deadline, not a decrement, so it stays accurate when the browser
  // throttles timers in a background tab.
  const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
  const [seconds, setSeconds] = useState(RESEND_COOLDOWN_SECONDS);
  const [resending, setResending] = useState(false);
  const resendingRef = useRef(false);
  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);
  const startCooldown = () => setResendAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
  const enableResend = () => setResendAt(Date.now());
  useEffect(() => {
    if (!identifier) { navigate(signInPathWithNext(returnUrl), { replace: true }); }
  }, [identifier, returnUrl, navigate]);

  // Once `signIn()` has kicked off the bootstrap fetch, wait for it to land in context, then
  // decide where to land. `returnUrl` only ever overrides the plain-customer destination ('/')
  // — staff/vendor/dual-role destinations are untouched, see this component's own doc comment.
  // If it fails (token cleared by `loadBootstrap`'s own error handling), fall back to an error
  // instead of hanging on this screen forever.
  useEffect(() => {
    if (!awaitingBootstrap) return;
    if (bootstrap) {
      const roleDestination = resolvePostLoginPath(bootstrap);
      const safeReturnUrl = returnUrl ? sanitizeReturnUrl(returnUrl) : null;
      navigate(roleDestination === '/' && safeReturnUrl ? safeReturnUrl : roleDestination, { replace: true });
    } else if (!token) {
      setAwaitingBootstrap(false);
      setError(otpContent.validation.invalidOtp);
    }
  }, [awaitingBootstrap, bootstrap, token, returnUrl, navigate, otpContent.validation.invalidOtp]);

  const verify = async () => {
    if (loading || awaitingBootstrap) return;
    setError('');
    if (!code.trim()) {
      setError(otpContent.validation.emptyOtp);
      return;
    }
    if (code.length !== 6) {
      setError(otpContent.validation.invalidOtp);
      return;
    }
    if (!identifier) {
      navigate(signInPathWithNext(returnUrl));
      return;
    }
    setLoading(true);
    try {
      const { data } = await verifyOtp(identifier, code);
      await signIn(data.accessToken);
      setAwaitingBootstrap(true);
    } catch (err) {
      const { kind } = classifyAuthError(err);
      setError(otpErrorMessage(kind));
      // A stale/expired/replayed code can't ever succeed on retry — let the visitor resend
      // right away instead of waiting out the countdown meant for "give the SMS a moment".
      if (authErrorNeedsResend(kind)) enableResend();
    } finally {
      setLoading(false);
    }
  };

  // Never surfaces a raw backend message: each kind maps to its own copy.
  function otpErrorMessage(kind: AuthErrorKind): string {
    const v = otpContent.validation;
    switch (kind) {
      case 'notRequested':
        return v.otpNotRequested;
      case 'expired':
        return v.otpExpired;
      case 'alreadyUsed':
        return v.otpAlreadyUsed;
      case 'tooManyAttempts':
        return v.tooManyAttempts;
      case 'network':
        return v.networkError;
      case 'rateLimited':
        return v.tooManyRequests;
      case 'server':
      case 'api':
        return v.somethingWentWrong;
      default:
        return v.invalidOtp;
    }
  }

  const resend = async () => {
    // The ref closes the gap before React re-renders, so a fast double click sends once.
    if (resendingRef.current || seconds > 0) return;
    resendingRef.current = true;
    setResending(true);
    setError('');
    try {
      await requestOtp(identifier, 'login');
      setCode('');
      startCooldown();
    } catch (err) {
      const { kind } = classifyAuthError(err);
      // A rate limit means "wait"; restart the cooldown so the visitor isn't hammering it.
      if (kind === 'rateLimited') startCooldown();
      setError(kind === 'network' || kind === 'rateLimited' ? otpErrorMessage(kind) : otpContent.validation.resendFailed);
    } finally {
      resendingRef.current = false;
      setResending(false);
    }
  };

  if (!identifier) return null;

  return (
    <div className="auth-screen otp-screen">
      <Seo title={otpContent.pageTitle} description={content.meta.otp.description} path={content.meta.otp.path} noindex />
      <IconButton
        className="otp-back"
        aria-label={otpContent.backAriaLabel}
        onClick={() => navigate(signInPathWithNext(returnUrl), { state: { fromOtp: true } })}
      >
        <Icon aria-hidden="true">{otpContent.icons.back}</Icon>
      </IconButton>

      <div className="auth-brand">
        <div className="auth-brand__logo">
          <Icon aria-hidden="true">{otpContent.icons.logo}</Icon>
        </div>
        <h1 className="auth-brand__title">{otpContent.heading}</h1>
        <p className="auth-brand__subtitle">{otpContent.subtitle}</p>
        <span className="auth-destination">
          <Icon aria-hidden="true">{method === 'phone' ? otpContent.icons.destination : 'mail'}</Icon>
          {identifier}
        </span>
      </div>

      <div className="auth-card">
        <h2>{otpContent.enterCode}</h2>
        <p>{otpContent.description}</p>

        <OutlinedTextField
          className="otp-field"
          label={otpContent.fieldLabel}
          type="text"
          inputMode="numeric"
          autocomplete="one-time-code"
          maxLength={6}
          value={code}
          error={!!error}
          errorText={error}
          onInput={(event: Event) => {
            const target = event.target as HTMLInputElement;
            const otp = target.value.replace(/\D/g, '').slice(0, 6);
            target.value = otp;
            setCode(otp);
            if (error) setError('');
          }}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' && code.length === 6 && !loading && !awaitingBootstrap
            ) {
              event.preventDefault();
              verify();
            }
          }}
        />
        <FilledButton className="auth-submit" onClick={verify} disabled={loading || awaitingBootstrap || code.length !== 6}>
          {loading || awaitingBootstrap ? otpContent.verifyingButton : otpContent.verifyButton}
        </FilledButton>
      </div>

      <p className="otp-resend">
        <span>{otpContent.resend.question}</span>

        {seconds > 0 ? (
          <span className="otp-muted">
            {otpContent.resend.countdown} {seconds}{otpContent.resend.secondsSuffix}
          </span>
        ) : (
          <span className="otp-resend__button">
            <TextButton onClick={resend} disabled={resending}>
              {resending ? otpContent.resend.sending : otpContent.resend.button}
            </TextButton>
          </span>
        )}
      </p>
    </div>
  );
}

export default Otp;
