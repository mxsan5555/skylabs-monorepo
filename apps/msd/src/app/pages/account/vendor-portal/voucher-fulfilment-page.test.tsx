import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import { ApiRequestError } from '../../../../api/rbac/client';
import { VoucherFulfilmentPage } from './voucher-fulfilment-page';

/**
 * Feature: Verify Voucher page (`/account/vendor-orders/verify/:code`)
 * Scenario: the page always re-runs the full server-side check (`verifyVoucher`) on mount — never
 * trusting how it was reached — and branches purely on `{result, entitlement}`: VALID+ACTIVE offers
 * "Start Service", VALID+STARTED/OTP_REQUESTED offers "Finish Service", ALREADY_USED shows
 * "Service Completed" with no service action, and every other result explains why with no service
 * action (and, for another spa's voucher, no details at all).
 */

const LONG = { timeout: 5000 };

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

const verifyVoucherMock = vi.fn();
const startServiceMock = vi.fn();
const finishServiceMock = vi.fn();
vi.mock('../../../../api/rbac/vouchers', () => ({
  verifyVoucher: (...args: unknown[]) => verifyVoucherMock(...args),
  startService: (...args: unknown[]) => startServiceMock(...args),
  finishService: (...args: unknown[]) => finishServiceMock(...args),
}));

const CODE = 'MSD-DL-ABC123';

function hasButton(tag: 'md-filled-button' | 'md-outlined-button', label: string): boolean {
  return Array.from(document.querySelectorAll(tag)).some((el) => el.textContent?.includes(label));
}
function findButton(tag: 'md-filled-button' | 'md-outlined-button', label: string): HTMLElement {
  const btn = Array.from(document.querySelectorAll(tag)).find((el) => el.textContent?.includes(label));
  if (!btn) throw new Error(`${tag} "${label}" not found`);
  return btn as HTMLElement;
}
function clickButton(tag: 'md-filled-button' | 'md-outlined-button', label: string) {
  fireEvent.click(findButton(tag, label));
}

function entitlementFixture(overrides: Record<string, unknown> = {}) {
  return {
    voucherCode: CODE,
    itemName: 'Deep Tissue Massage',
    fulfilmentKind: 'SERVICE_SESSION',
    entitlementStatus: 'ACTIVE',
    customerName: 'Jane Doe',
    customerPhone: '+919876543210',
    orderId: 'order-1',
    orderNumber: 'ORD-AB123456',
    branchName: 'MG Road',
    grossAmount: '1000.00',
    memberShareAmount: '800.00',
    settlementStatus: 'PENDING_FULFILMENT',
    purchasedAt: '2026-10-29T10:00:00.000Z',
    qrExpiresAt: '2099-01-01T00:00:00.000Z',
    completedAt: null,
    serviceStartedAt: null,
    ...overrides,
  };
}
const valid = (overrides: Record<string, unknown> = {}) => ({ data: { result: 'VALID', entitlement: entitlementFixture(overrides) } });
const started = () => valid({ entitlementStatus: 'STARTED', serviceStartedAt: '2026-11-20T09:00:00.000Z' });

function renderAt(code = CODE, state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: `/account/vendor-orders/verify/${code}`, state }]}>
      <Routes>
        <Route path="/account/vendor-orders/verify/:code" element={<VoucherFulfilmentPage />} />
      </Routes>
      <SnackbarHost />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('VoucherFulfilmentPage — page chrome', () => {
  it('has a Verify Voucher heading, a description and a labelled Back to Orders button', async () => {
    verifyVoucherMock.mockResolvedValue(valid());
    renderAt();

    expect(await screen.findByRole('heading', { level: 1, name: 'Verify Voucher' }, LONG)).toBeTruthy();
    expect(screen.getByText(/check a customer's voucher/i)).toBeTruthy();
    clickButton('md-outlined-button', 'Back to Orders');
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders');
  });

  it('opened from a history list, Back returns to that list; a foreign or missing path falls back to Orders', async () => {
    verifyVoucherMock.mockResolvedValue(valid());
    const first = renderAt(CODE, { backTo: '/account/vendor-orders/history/services?x=1' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Verify Voucher' }, LONG)).toBeTruthy();
    clickButton('md-outlined-button', 'Back to history');
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/history/services?x=1');
    first.unmount();

    navigateMock.mockClear();
    renderAt(CODE, { backTo: 'https://evil.example/' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Verify Voucher' }, LONG)).toBeTruthy();
    clickButton('md-outlined-button', 'Back to Orders');
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders');
  });
});

describe('VoucherFulfilmentPage — Voucher details', () => {
  it('shows the real voucher fields with paise-precise amounts', async () => {
    verifyVoucherMock.mockResolvedValue(valid());
    renderAt();

    await screen.findByRole('heading', { name: 'Voucher details' }, LONG);
    for (const text of [CODE, 'Deep Tissue Massage', 'Jane Doe', '+919876543210', 'MG Road', 'ORD-AB123456', '₹1,000.00', '₹800.00']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByText('Active')).toBeTruthy();
  });

  it('omits fields the API did not return instead of showing null or a blank row', async () => {
    verifyVoucherMock.mockResolvedValue(valid({ customerName: null, customerPhone: null, branchName: null, qrExpiresAt: null }));
    renderAt();

    await screen.findByRole('heading', { name: 'Voucher details' }, LONG);
    for (const label of ['Customer name', 'Customer phone', 'Branch', 'Valid until']) {
      expect(screen.queryByText(label)).toBeNull();
    }
    expect(document.body.textContent).not.toMatch(/null|undefined/);
  });
});

describe('VoucherFulfilmentPage — ACTIVE (Start Service)', () => {
  it('offers Start Service with an explanation, and no Finish Service', async () => {
    verifyVoucherMock.mockResolvedValue(valid());
    renderAt();

    await screen.findByRole('heading', { name: 'Service action' }, LONG);
    expect(hasButton('md-filled-button', 'Start Service')).toBe(true);
    expect(hasButton('md-filled-button', 'Finish Service')).toBe(false);
    expect(screen.getByText(/scanning only checked this voucher/i)).toBeTruthy();
  });

  it('Start Service calls startService once, shows the real outcome, then re-verifies into Finish Service', async () => {
    verifyVoucherMock.mockResolvedValueOnce(valid()).mockResolvedValue(started());
    startServiceMock.mockResolvedValue({ data: {} });
    renderAt();
    await screen.findByRole('heading', { name: 'Service action' }, LONG);

    const start = findButton('md-filled-button', 'Start Service');
    fireEvent.click(start);
    fireEvent.click(start); // a second tap before the request settles

    await waitFor(() => expect(hasButton('md-filled-button', 'Finish Service')).toBe(true), LONG);
    expect(startServiceMock).toHaveBeenCalledTimes(1);
    expect(startServiceMock).toHaveBeenCalledWith('tok', CODE);
    expect(verifyVoucherMock).toHaveBeenCalledTimes(2);
    expect(findButton('md-filled-button', 'Finish Service').hasAttribute('disabled')).toBe(false);
    expect(screen.queryByText('Checking voucher…')).toBeNull();
  });

  it('says Starting… while the request is in flight (disabled itself is checked in the browser run)', async () => {
    verifyVoucherMock.mockResolvedValue(valid());
    let release: () => void = () => undefined;
    startServiceMock.mockReturnValue(new Promise<void>((resolve) => { release = resolve; }));
    renderAt();
    await screen.findByRole('heading', { name: 'Service action' }, LONG);

    clickButton('md-filled-button', 'Start Service');

    await waitFor(() => expect(hasButton('md-filled-button', 'Starting…')).toBe(true), LONG);
    release();
    await waitFor(() => expect(verifyVoucherMock).toHaveBeenCalledTimes(2), LONG);
  });

  it('shows the API error, keeps Start Service available, and re-verifies', async () => {
    verifyVoucherMock.mockResolvedValue(valid());
    startServiceMock.mockRejectedValue(new ApiRequestError('CONFLICT', 'This voucher was already started.', 409));
    renderAt();
    await screen.findByRole('heading', { name: 'Service action' }, LONG);

    clickButton('md-filled-button', 'Start Service');

    const alerts = await screen.findAllByText('This voucher was already started.', {}, LONG);
    expect(alerts.length).toBeGreaterThan(0);
    await waitFor(() => expect(verifyVoucherMock).toHaveBeenCalledTimes(2), LONG);
    expect(findButton('md-filled-button', 'Start Service').hasAttribute('disabled')).toBe(false);
  });
});

describe('VoucherFulfilmentPage — STARTED (Finish Service)', () => {
  it('offers Finish Service for a STARTED voucher and not Start Service', async () => {
    verifyVoucherMock.mockResolvedValue(started());
    renderAt();

    await screen.findByText('Service in progress', {}, LONG);
    expect(hasButton('md-filled-button', 'Finish Service')).toBe(true);
    expect(hasButton('md-filled-button', 'Start Service')).toBe(false);
    expect(screen.getByText(/finish service completes the voucher/i)).toBeTruthy();
  });

  it('treats a legacy OTP_REQUESTED voucher identically to STARTED — not orphaned by the retired OTP system', async () => {
    verifyVoucherMock.mockResolvedValue(valid({ entitlementStatus: 'OTP_REQUESTED' }));
    renderAt();

    await screen.findByText('Service in progress', {}, LONG);
    expect(hasButton('md-filled-button', 'Finish Service')).toBe(true);
  });

  it('Finish Service calls finishService then re-verifies into the completed state', async () => {
    verifyVoucherMock
      .mockResolvedValueOnce(started())
      .mockResolvedValue({ data: { result: 'ALREADY_USED', entitlement: entitlementFixture({ entitlementStatus: 'COMPLETED', completedAt: '2026-11-20T10:30:00.000Z' }) } });
    finishServiceMock.mockResolvedValue({ data: {} });
    renderAt();
    await screen.findByText('Service in progress', {}, LONG);

    clickButton('md-filled-button', 'Finish Service');

    await waitFor(() => expect(finishServiceMock).toHaveBeenCalledWith('tok', CODE), LONG);
    await screen.findByText('Service Completed', {}, LONG);
    expect(hasButton('md-filled-button', 'Finish Service')).toBe(false);
  });
});

describe('VoucherFulfilmentPage — COMPLETED', () => {
  const completed = () => ({
    data: { result: 'ALREADY_USED', entitlement: entitlementFixture({ entitlementStatus: 'COMPLETED', completedAt: '2026-11-20T10:30:00.000Z' }) },
  });

  it('shows Service Completed and the payout, with no Start/Finish action', async () => {
    verifyVoucherMock.mockResolvedValue(completed());
    renderAt();

    await screen.findByText('Service Completed', {}, LONG);
    expect(screen.getAllByText('₹800.00').length).toBeGreaterThan(0);
    expect(hasButton('md-filled-button', 'Start Service')).toBe(false);
    expect(hasButton('md-filled-button', 'Finish Service')).toBe(false);
  });

  it('"Scan next customer" navigates to the scanner', async () => {
    verifyVoucherMock.mockResolvedValue(completed());
    renderAt();
    await screen.findByText('Service Completed', {}, LONG);

    clickButton('md-filled-button', 'Scan next customer');

    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/scan');
  });
});

describe('VoucherFulfilmentPage — every other result explains why and offers no service action', () => {
  it.each([
    ['EXPIRED', 'Expired on', 'Expired'],
    ['CANCELLED_REFUNDED', 'cancelled or refunded', 'Cancelled or refunded'],
    ['PAYMENT_NOT_COMPLETE', 'Payment not completed', 'Payment pending'],
    ['NEEDS_REVIEW', 'admin review', 'Needs review'],
    ['NOT_QR_ELIGIBLE', "don't need a QR", 'Product'],
  ])('result %s shows its message and a result-based badge, not the stored status', async (result, message, badge) => {
    verifyVoucherMock.mockResolvedValue({ data: { result, entitlement: entitlementFixture({ qrExpiresAt: '2020-01-01T00:00:00.000Z' }) } });
    renderAt();

    expect((await screen.findByRole('alert', {}, LONG)).textContent?.toLowerCase()).toContain(message.toLowerCase());
    expect(screen.getByText(badge)).toBeTruthy();
    expect(screen.queryByText('Active')).toBeNull();
    expect(hasButton('md-filled-button', 'Start Service')).toBe(false);
    expect(hasButton('md-filled-button', 'Finish Service')).toBe(false);
    expect(hasButton('md-filled-button', 'Scan another QR code')).toBe(true);
  });

  it("never shows another spa's customer or payment details", async () => {
    verifyVoucherMock.mockResolvedValue({ data: { result: 'WRONG_MEMBER_BRANCH', entitlement: entitlementFixture() } });
    renderAt();

    expect((await screen.findByRole('alert', {}, LONG)).textContent).toContain('another spa');
    expect(screen.queryByRole('heading', { name: 'Voucher details' })).toBeNull();
    for (const secret of ['Jane Doe', '+919876543210', '₹1,000.00', '₹800.00']) {
      expect(screen.queryByText(secret)).toBeNull();
    }
    expect(hasButton('md-filled-button', 'Start Service')).toBe(false);
  });
});

describe('VoucherFulfilmentPage — always re-verifies regardless of how the page was reached', () => {
  it('a direct mount with a stale/invalid code still re-runs the full check and shows the correct screen', async () => {
    verifyVoucherMock.mockResolvedValue({
      data: { result: 'ALREADY_USED', entitlement: entitlementFixture({ entitlementStatus: 'COMPLETED', completedAt: '2026-11-01T00:00:00.000Z' }) },
    });
    renderAt();

    await waitFor(() => expect(verifyVoucherMock).toHaveBeenCalledWith('tok', CODE), LONG);
    await screen.findByText('Service Completed', {}, LONG);
  });

  it('shows an error state (never a crash) with a way forward when verifyVoucher itself fails', async () => {
    verifyVoucherMock.mockRejectedValue(new Error('network down'));
    renderAt();

    expect(await screen.findByRole('alert', {}, LONG)).toBeTruthy();
    expect(screen.getByText(/nothing has been changed/i)).toBeTruthy();
    expect(hasButton('md-outlined-button', 'Back to Orders')).toBe(true);
    expect(hasButton('md-filled-button', 'Scan a QR code')).toBe(true);
  });
});

describe('VoucherFulfilmentPage — accessibility', () => {
  it('gives every button visible text (no icon-only action) and the progress list a name', async () => {
    verifyVoucherMock.mockResolvedValue(valid());
    renderAt();
    await screen.findByRole('heading', { name: 'Service action' }, LONG);

    for (const button of document.querySelectorAll('md-filled-button, md-outlined-button')) {
      if (!button.textContent?.trim()) continue; // the hidden confirm dialog's own buttons
      const label = (button.textContent ?? '').replace(/\b(play_arrow|task_alt|arrow_back|qr_code_scanner)\b/g, '').trim();
      expect(label.length).toBeGreaterThan(0);
    }
    expect(screen.getByRole('list', { name: 'Voucher progress' })).toBeTruthy();
  });
});
