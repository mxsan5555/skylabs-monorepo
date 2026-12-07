import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Vendor, VendorFields } from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import { VendorBusinessProfile } from './vendor-business-profile';

/**
 * Feature: vendor Business Profile page. One status badge sits right of the heading (no
 * "Status:" text); the success snackbar shows only after the save resolves, an error snackbar
 * when it fails.
 */

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

let onSaveProp: ((input: VendorFields) => void) | undefined;
vi.mock('./vendor-profile-tabs', () => ({
  VendorProfileTabs: (props: { onSave: (input: VendorFields) => void }) => {
    onSaveProp = props.onSave;
    return <div>tabs-stub</div>;
  },
}));

const getMyVendorMock = vi.fn();
const updateMyVendorMock = vi.fn();
vi.mock('../../../../api/rbac/vendors', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/vendors')>('../../../../api/rbac/vendors');
  return {
    ...actual,
    getMyVendor: (...args: unknown[]) => getMyVendorMock(...args),
    updateMyVendor: (...args: unknown[]) => updateMyVendorMock(...args),
  };
});

const VENDOR = { id: 'v1', status: 'ACTIVE' } as unknown as Vendor;

const renderPage = () =>
  render(
    <>
      <VendorBusinessProfile />
      <SnackbarHost />
    </>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  getMyVendorMock.mockResolvedValue({ data: VENDOR });
});

describe('VendorBusinessProfile', () => {
  it('shows one status badge beside the heading and no "Status:" text', async () => {
    renderPage();
    await screen.findByText('tabs-stub');
    const badges = document.querySelectorAll('sky-badge');
    expect(badges).toHaveLength(1);
    expect(badges[0].textContent).toBe('Active');
    expect(badges[0].getAttribute('status')).toBe('success');
    expect(badges[0].parentElement?.querySelector('h1')?.textContent).toBe('Business Profile');
    expect(screen.queryByText(/Status:/)).toBeNull();
  });

  it('shows "Profile updated successfully." only once the save resolves', async () => {
    updateMyVendorMock.mockResolvedValue({ data: VENDOR });
    renderPage();
    await screen.findByText('tabs-stub');
    expect(document.querySelector('sky-snackbar')?.textContent ?? '').not.toContain('Profile updated successfully.');
    onSaveProp?.({} as VendorFields);
    await waitFor(() => expect(document.querySelector('sky-snackbar')?.textContent).toContain('Profile updated successfully.'));
  });

  it('shows the error in a snackbar, never the success message, when the save fails', async () => {
    updateMyVendorMock.mockRejectedValue(new ApiRequestError('VALIDATION', 'Phone is invalid', 400));
    renderPage();
    await screen.findByText('tabs-stub');
    onSaveProp?.({} as VendorFields);
    await waitFor(() => expect(document.querySelector('sky-snackbar')?.textContent).toContain('Phone is invalid'));
    expect(document.querySelector('sky-snackbar')?.textContent).not.toContain('Profile updated successfully.');
  });
});
