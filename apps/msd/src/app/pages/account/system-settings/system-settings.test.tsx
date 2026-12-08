import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import type { FinanceSettings } from '../../../../api/rbac/accounts';
import { SystemSettingsPage } from './system-settings';

// Text fields cannot be driven under jsdom, so the test that saves an unedited form switches the
// "nothing changed" guard off here; the test about the guard itself turns it on.
const guard = vi.hoisted(() => ({ on: false }));
vi.mock('../../../../utils/dirty', async (orig) =>
  (await import('../../../../utils/dirty-test-support')).withGuardToggle(await orig(), guard),
);

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({
  useAuth: () => ({ token: 'test-token', can: () => true }),
}));

const getFinanceSettingsMock = vi.fn();
const updateFinanceSettingsMock = vi.fn();
vi.mock('../../../../api/rbac/accounts', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/accounts')>('../../../../api/rbac/accounts');
  return {
    ...actual,
    getFinanceSettings: (...args: unknown[]) => getFinanceSettingsMock(...args),
    updateFinanceSettings: (...args: unknown[]) => updateFinanceSettingsMock(...args),
  };
});

const SETTINGS = {
  defaultCommissionRatePercent: '10.00',
  serviceHoldHours: 24,
  productReturnHoldHours: 168,
} as unknown as FinanceSettings;

function renderPage() {
  return render(
    <>
      <SystemSettingsPage />
      <SnackbarHost />
    </>,
  );
}

const saveButton = () =>
  Array.from(document.querySelectorAll('md-filled-button')).find((el) => el.textContent?.includes('Save')) as HTMLElement;

beforeEach(() => {
  vi.clearAllMocks();
  guard.on = false;
  getFinanceSettingsMock.mockResolvedValue({ data: SETTINGS });
});

/**
 * Feature: Finance Settings singleton form (`/account/system-settings`)
 * Scenario: Save with nothing edited never calls `PUT /accounts/finance-settings` and never says
 * "saved"; a save of a different form still does.
 */
describe('SystemSettingsPage', () => {
  it('Save with nothing edited makes no API call and shows no success message', async () => {
    guard.on = true;
    renderPage();
    await waitFor(() => expect(saveButton()).toBeTruthy());

    fireEvent.click(saveButton());

    expect(await screen.findByText('No changes to save.')).toBeTruthy();
    expect(updateFinanceSettingsMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Finance settings saved.')).toBeNull();
  });

  it('a save that is not skipped calls the API and shows the success message', async () => {
    updateFinanceSettingsMock.mockResolvedValue({ data: SETTINGS });
    renderPage();
    await waitFor(() => expect(saveButton()).toBeTruthy());

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(updateFinanceSettingsMock).toHaveBeenCalledWith('test-token', {
        defaultCommissionRatePercent: 10,
        serviceHoldHours: 24,
        productReturnHoldHours: 168,
      }),
    );
    expect(await screen.findByText('Finance settings saved.')).toBeTruthy();
  });
});
