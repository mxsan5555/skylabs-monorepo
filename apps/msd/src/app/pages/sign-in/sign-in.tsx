import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FilledButton, OutlinedButton, OutlinedTextField, Tabs, PrimaryTab, Icon, TextButton } from '@skylabs-monorepo/shared-ui/react';
import content from '../../../content.json';
import { Seo } from '../../seo/seo';
import { googleSignInUrl, requestOtp } from '../../../api/rbac/auth';
import { classifyAuthError } from '../../../auth/auth-errors';
import { extractReturnUrl } from '../../../auth/role-routing';
import { LOGO_SRC as logo, LOGO_COMPACT_SRC as logo2 } from '../../../brand';
import { validateEmail, validatePhone } from '../../../utils/validation';
type Method = 'email' | 'phone';

const API_BASE_URL = import.meta.env.VITE_API_URL;

/**
 * Sign-in screen. Choose Email or Phone, request a one-time code from the
 * real msd-api (`POST /auth/otp/request`), then continue to the OTP screen.
 * Serves every signed-in area of the app — the consumer storefront (cart,
 * wishlist, checkout) and the staff console under `/account/*` alike; which
 * one a user lands on and can navigate to is entirely permission-driven via
 * `bootstrap.menu`/`bootstrap.permissions`, not anything decided here.
 */
export function SignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const [method, setMethod] = useState<Method>('phone');
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState(() =>
    new URLSearchParams(location.search).get('error') === 'google' ? content.auth.signIn.googleError : '',
  );
  const auth = content.auth.signIn;
  const validation = content.validation;
  const isPhone = method === 'phone';
  const onTabChange = (event: Event) => {
    const index = (event.target as HTMLElement & { activeTabIndex: number })
      .activeTabIndex;
    setMethod(index === 1 ? 'phone' : 'email');
    setValue('');
    setError('');
  };
  const sendOtp = async () => {
    // The ref closes the gap before React re-renders, so Enter plus a click sends once.
    if (loading || submittingRef.current) return;
    setError('');
    const input = value.trim();
    if (!input) {
      setError(isPhone ? validation.phone.empty : validation.email.empty);
      return;
    }
    if (isPhone && !validatePhone(input)) {
      setError(validation.phone.invalid);
      return;
    }
    if (!isPhone && !validateEmail(input)) {
      setError(validation.email.invalid);
      return;
    }
    submittingRef.current = true;
    setLoading(true);
    try {
      await requestOtp(input, 'login');
      const returnUrl = extractReturnUrl(location);
      navigate('/otp', {
        state: { identifier: input, method, returnUrl },
      });
    } catch (err) {
      setError(signInErrorMessage(err));
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const signInErrorMessage = (err: unknown): string => {
    const { kind, message } = classifyAuthError(err);
    switch (kind) {
      case 'network':
        return auth.validation.networkError;
      case 'rateLimited':
        return auth.validation.tooManyRequests;
      case 'api':
        return message || auth.validation.somethingWentWrong;
      default:
        return auth.validation.somethingWentWrong;
    }
  };

  // Back to the page the visitor came from: the stored return URL first (exact page), then one
  // step back in history when they navigated here inside the app, else the home page. Arriving
  // from the OTP screen's back arrow never steps back into /otp.
  const returnBack = () => {
    const returnUrl = extractReturnUrl(location);
    if (returnUrl) {
      navigate(returnUrl);
    } else if (location.key !== 'default' && !(location.state as { fromOtp?: boolean } | null)?.fromOtp) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="auth-screen">
      <Seo title={auth.pageTitle} description={content.meta.signIn.description} path={content.meta.signIn.path} noindex />
      <div className="auth-brand">
        <div className="auth-brand__logo">
          <img
            src={logo}
            alt="MySpaDeal"
            className="auth-brand__logo-image auth-brand__logo-image--desktop"
          />
          <img
            src={logo2}
            alt="MySpaDeal"
            className="auth-brand__logo-image auth-brand__logo-image--mobile"
          />
        </div>
      </div>

      <div className="auth-card">
        <h2>{auth.heading}</h2>
        <p>{auth.description}</p>

        <Tabs
          className="auth-tabs"
          activeTabIndex={isPhone ? 1 : 0}
          onChange={onTabChange}
        >
          <PrimaryTab>
            <Icon slot="icon" aria-hidden="true">
              {auth.tabs.email.icon}
            </Icon>
            {auth.tabs.email.label}
          </PrimaryTab>
          <PrimaryTab>
            <Icon slot="icon" aria-hidden="true">
              {auth.tabs.phone.icon}
            </Icon>
            {auth.tabs.phone.label}
          </PrimaryTab>
        </Tabs>

        <OutlinedTextField
          className="auth-field"
          label={isPhone ? auth.fields.phone.label : auth.fields.email.label}
          type={isPhone ? 'tel' : 'email'}
          autocomplete={isPhone ? 'tel' : 'email'}
          inputMode={isPhone ? 'numeric' : 'email'}
          maxLength={isPhone ? 10 : undefined}
          value={value}
          error={!!error}
          errorText={error}
          onInput={(event: Event) => {
            const target = event.target as HTMLInputElement;
            if (isPhone) {
              // Allow only digits and limit to 10 characters
              const phone = target.value.replace(/\D/g, '').slice(0, 10);
              target.value = phone;
              setValue(phone);
            } else {
              setValue(target.value.trim());
            }
            if (error) setError('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !loading) {
              event.preventDefault();
              sendOtp();
            }
          }}
        >
          <Icon slot="leading-icon" aria-hidden="true">
            {isPhone ? auth.tabs.phone.icon : auth.tabs.email.icon}
          </Icon>
        </OutlinedTextField>
        <FilledButton className="auth-submit" onClick={sendOtp} disabled={loading}>
          {loading ? auth.buttons.sendingOtp : auth.buttons.sendOtp}
        </FilledButton>
      </div>
      <div className="auth-divider">
        <span>{auth.divider}</span>
      </div>

      <OutlinedButton className="auth-google" href={googleSignInUrl(API_BASE_URL, extractReturnUrl(location))}>
        <Icon slot="icon" aria-hidden="true">
          {auth.googleIcon}
        </Icon>
        {auth.buttons.continueWithGoogle}
      </OutlinedButton>

      <p className="auth-note">{auth.note}</p>

      <TextButton className="auth-return" onClick={returnBack}>
        <Icon slot="icon" aria-hidden="true">
          {auth.returnIcon}
        </Icon>
        {auth.buttons.returnBack}
      </TextButton>
    </div>
  );
}

export default SignIn;
