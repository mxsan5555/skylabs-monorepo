import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as RouterDom from 'react-router-dom';
import { Otp } from './otp';
import { requestOtp } from '../../../api/rbac/auth';
import content from '../../../content.json';

// Material-web custom text fields don't render their shadow-DOM internals under this app's
// jsdom test setup (no `installMaterialJsdomPolyfills`, unlike shared-ui's own suite — see
// settings.test.tsx's identical note), so typing a real OTP code can't be simulated here. These
// tests cover the parts of the returnUrl fix that don't require it (button clicks, mount-time
// redirects); the URL-resolution logic itself is covered exhaustively by role-routing.test.ts,
// and the post-verify `navigate(returnUrl ?? resolvePostLoginPath(bootstrap))` line was verified
// by direct code review plus a live browser check (see PR notes).
//
// Same constraint applies to `otpErrorMessage`/`otpErrorNeedsResend` (the `details.reason` →
// friendly-copy mapping added for the "No pending OTP" bug fix): every `reason` value
// ('not_requested' | 'expired' | 'already_used' | 'too_many_attempts' | 'incorrect') is exercised
// server-side in `apps/msd-api/src/routes/auth.routes.test.ts`; the mapping itself is a plain
// switch verified by direct code review (confirmed dispatching a synthetic `input` event at the
// host `md-outlined-text-field` does not reach `code` state under this test setup either, so the
// same workaround used elsewhere in this file doesn't apply here).

const navigateMock = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof RouterDom>();
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock('../../../api/rbac/auth', () => ({
  requestOtp: vi.fn().mockResolvedValue(undefined),
  verifyOtp: vi.fn(),
}));

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({
  useAuth: () => ({ signIn: vi.fn(), bootstrap: undefined, token: null }),
}));

function renderOtp(state: Record<string, unknown> | undefined) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/otp', state }]}>
      <Otp />
    </MemoryRouter>,
  );
}

describe('Otp — returnUrl preserved when bouncing back to /sign-in', () => {
  beforeEach(() => navigateMock.mockClear());

  it('redirects to /sign-in with no ?next= when arriving with no identifier and no returnUrl', () => {
    renderOtp(undefined);
    expect(navigateMock).toHaveBeenCalledWith('/sign-in', { replace: true });
  });

  it('redirects to /sign-in?next=<returnUrl> when arriving with no identifier but a returnUrl', () => {
    renderOtp({ returnUrl: '/vendor/urban-wellness-spa' });
    expect(navigateMock).toHaveBeenCalledWith(
      '/sign-in?next=%2Fvendor%2Furban-wellness-spa',
      { replace: true },
    );
  });

  it('the back button preserves the returnUrl in the query string', () => {
    const { container } = renderOtp({
      identifier: '9999999999',
      method: 'phone',
      returnUrl: '/explore?q=spa',
    });
    const backButton = container.querySelector('.otp-back') as HTMLElement;
    fireEvent.click(backButton);
    expect(navigateMock).toHaveBeenCalledWith('/sign-in?next=%2Fexplore%3Fq%3Dspa', { state: { fromOtp: true } });
  });

  it('the back button goes to plain /sign-in when there is no returnUrl', () => {
    const { container } = renderOtp({ identifier: '9999999999', method: 'phone' });
    const backButton = container.querySelector('.otp-back') as HTMLElement;
    fireEvent.click(backButton);
    expect(navigateMock).toHaveBeenCalledWith('/sign-in', { state: { fromOtp: true } });
  });
});

describe('Otp resend countdown', () => {
  const state = { identifier: '9999999999', method: 'phone' };
  const resendButton = (container: HTMLElement) => container.querySelector('.otp-resend__button md-text-button');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(requestOtp).mockReset().mockResolvedValue(undefined as never);
  });
  afterEach(() => vi.useRealTimers());

  it('counts down in seconds and shows no resend button until zero', () => {
    const { container } = renderOtp(state);
    expect(container.querySelector('.otp-muted')?.textContent).toContain('24s');
    act(() => vi.advanceTimersByTime(5000));
    expect(container.querySelector('.otp-muted')?.textContent).toContain('19s');
    expect(resendButton(container)).toBeNull();
  });

  it('enables resend at zero, sends once for a double click, then restarts the countdown', async () => {
    const { container } = renderOtp(state);
    act(() => vi.advanceTimersByTime(24000));
    const button = resendButton(container) as HTMLElement;
    expect(button).not.toBeNull();
    await act(async () => {
      fireEvent.click(button);
      fireEvent.click(button);
    });
    expect(requestOtp).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.otp-muted')?.textContent).toContain('24s');
    expect(resendButton(container)).toBeNull();
  });

  it('clears its timer on unmount', () => {
    const { unmount } = renderOtp(state);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Otp head tags (ST-08)', () => {
  it('has the page title, a meta description and noindex, nofollow', () => {
    renderOtp({ identifier: '9876543210', method: 'phone' });
    expect(document.title).toBe(content.auth.otp.pageTitle);
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(content.meta.otp.description);
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow');
  });
});
