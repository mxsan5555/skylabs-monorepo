import { useCallback, useEffect, useState } from 'react';
import { FilledButton, OutlinedTextField } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { getFinanceSettings, updateFinanceSettings, type FinanceSettings } from '../../../../api/rbac/accounts';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';

interface FormState {
  defaultCommissionRatePercent: string;
  serviceHoldHours: string;
  productReturnHoldHours: string;
}

function toForm(s: FinanceSettings): FormState {
  return {
    defaultCommissionRatePercent: s.defaultCommissionRatePercent,
    serviceHoldHours: String(s.serviceHoldHours),
    productReturnHoldHours: String(s.productReturnHoldHours),
  };
}

/**
 * Fills the `/account/system-settings` stub (`system-settings:view`/`:edit`) with the Finance
 * Settings form — default commission rate and service/product hold periods. Singleton row
 * (`GET`/`PUT /accounts/finance-settings`) — a partial `PUT` leaves every other field untouched
 * server-side.
 */
export function SystemSettingsPage() {
  const { token, can } = useAuth();
  const canEdit = can('system-settings', 'edit');

  const [form, setForm] = useState<FormState | null>(null);
  // The stored values: what "unchanged" is measured against (set on load and after each save).
  const [saved, setSaved] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    getFinanceSettings(token)
      .then(({ data }) => {
        setForm(toForm(data));
        setSaved(toForm(data));
      })
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Could not load finance settings.'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (key: keyof FormState, value: string) => setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const submit = async () => {
    if (!form) return;
    // Nothing edited: no API call and no "saved" message.
    if (skipIfUnchanged(form, saved)) return;
    setSaving(true);
    setError('');
    try {
      const { data } = await updateFinanceSettings(token, {
        defaultCommissionRatePercent: Number(form.defaultCommissionRatePercent),
        serviceHoldHours: Number(form.serviceHoldHours),
        productReturnHoldHours: Number(form.productReturnHoldHours),
      });
      setForm(toForm(data));
      setSaved(toForm(data));
      showSnackbar('Finance settings saved.', { variant: 'success' });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not save finance settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <title>System Settings · MSD</title>
      <header className="admin-page__head">
        <h1 className="admin-page__title">System Settings</h1>
        <p className="admin-page__subtitle">Commission default and hold-period configuration.</p>
      </header>

      {error && <p className="error-state" role="alert">{error}</p>}

      {loading || !form ? (
        <p className="loading-state">Loading settings…</p>
      ) : (
        <div className="panel">
          <h2>Finance Settings</h2>
          <div className="form-grid">
            <OutlinedTextField
              label="Default commission rate (%)"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={form.defaultCommissionRatePercent}
              disabled={!canEdit}
              onInput={(e: Event) => setField('defaultCommissionRatePercent', (e.target as HTMLInputElement).value)}
            />
            <OutlinedTextField
              label="Service hold period (hours)"
              type="number"
              min="0"
              value={form.serviceHoldHours}
              disabled={!canEdit}
              onInput={(e: Event) => setField('serviceHoldHours', (e.target as HTMLInputElement).value)}
            />
            <OutlinedTextField
              label="Product return hold period (hours)"
              type="number"
              min="0"
              value={form.productReturnHoldHours}
              disabled={!canEdit}
              onInput={(e: Event) => setField('productReturnHoldHours', (e.target as HTMLInputElement).value)}
            />
          </div>
          {canEdit && (
            <div className="form-actions">
              <FilledButton onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save'}</FilledButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SystemSettingsPage;
