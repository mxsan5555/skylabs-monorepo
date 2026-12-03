import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as RouterDom from 'react-router-dom';
import { SignIn } from './sign-in';

// Typing into the md-* text fields cannot be simulated under this jsdom setup (see otp.test.tsx),
// so these tests cover the Return Back button, which depends only on router state.

const navigateMock = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof RouterDom>();
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock('../../../api/rbac/auth', () => ({
  requestOtp: vi.fn(),
  googleSignInUrl: vi.fn().mockReturnValue('/google'),
}));

function renderSignIn(entry: { pathname: string; search?: string; state?: unknown; key?: string }) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <SignIn />
    </MemoryRouter>,
  );
}

const clickReturnBack = (container: HTMLElement) =>
  fireEvent.click(container.querySelector('.auth-return') as HTMLElement);

describe('SignIn — Return Back', () => {
  beforeEach(() => navigateMock.mockClear());

  it('goes to the exact page in ?next=', () => {
    const { container } = renderSignIn({ pathname: '/sign-in', search: '?next=%2Fexplore%3Fq%3Dspa' });
    clickReturnBack(container);
    expect(navigateMock).toHaveBeenCalledWith('/explore?q=spa');
  });

  it('goes to the page in location.state.from', () => {
    const { container } = renderSignIn({
      pathname: '/sign-in',
      state: { from: { pathname: '/cart', search: '', hash: '' } },
    });
    clickReturnBack(container);
    expect(navigateMock).toHaveBeenCalledWith('/cart');
  });

  it('steps back in history when the visitor navigated here inside the app', () => {
    const { container } = renderSignIn({ pathname: '/sign-in', key: 'abc123' });
    clickReturnBack(container);
    expect(navigateMock).toHaveBeenCalledWith(-1);
  });

  it('falls back to home when the page was opened directly', () => {
    const { container } = renderSignIn({ pathname: '/sign-in', key: 'default' });
    clickReturnBack(container);
    expect(navigateMock).toHaveBeenCalledWith('/');
  });

  it('never steps back into /otp when arriving from the OTP back arrow', () => {
    const { container } = renderSignIn({ pathname: '/sign-in', key: 'abc123', state: { fromOtp: true } });
    clickReturnBack(container);
    expect(navigateMock).toHaveBeenCalledWith('/');
  });
});
