import { useEffect, useState } from 'react';
import { FilledButton, CircularProgress, OutlinedTextField, } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { getMyProfile, updateMyProfile } from '../../../../api/rbac/me';
import type { UserRecord } from '../../../../api/rbac/users';
import { ApiRequestError } from '../../../../api/rbac/client';
import { extractFieldErrors } from '../../../../utils/field-errors';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import content from '../../../../content.json';
import { validateEmail, validatePhone, } from '../../../../utils/validation';

const t = content.profileSettings;

type ProfileFieldKey = 'name' | 'email' | 'phone';
export function MyProfileSettings() {
  const { token } = useAuth();
  const [user, setUser] = useState<UserRecord | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProfileFieldKey, string>> | null>(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    getMyProfile(token)
      .then(({ data }) => {
        setUser(data);
        setForm({
          name: data.name ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
        });
      })
      .catch((err) => {
        setError(err instanceof ApiRequestError ? err.message : t.loadFailed);
      })
      .finally(() => { setLoading(false); });
  }, [token]);
  const saveProfile = async () => {
    setError('');
    setFieldErrors(null);
    const errors: Partial<Record<ProfileFieldKey, string>> = {};
    const name = form.name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    if (!name) { errors.name = t.nameRequired; }
    if (email && !validateEmail(email)) { errors.email = content.validation.email.invalid; }
    if (phone && !validatePhone(phone)) { errors.phone = content.validation.phone.invalid; }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(t.fixFields);
      return;
    }

    // Nothing edited: no API call and no "Profile saved." message.
    if (user && skipIfUnchanged({ name, email, phone }, { name: user.name, email: user.email, phone: user.phone })) return;

    setSaving(true);
    try {
      const { data } = await updateMyProfile(token, {
        name,
        email: email || undefined,
        phone: phone || undefined,
      });
      setUser(data);
      setForm({ name: data.name ?? '', email: data.email ?? '', phone: data.phone ?? '', });
      showSnackbar(t.saved, { variant: 'success' });
    } catch (err) {
      const fields = extractFieldErrors<ProfileFieldKey>(err);
      if (fields) {
        setFieldErrors(fields);
        setError(t.fixFields);
      } else {
        setError(err instanceof ApiRequestError ? err.message : t.saveFailed);
      }
    } finally { setSaving(false); }
  };
  return (
    <div className="admin-page">
      <title>My Profile · MSD</title>
      {/* <header className="page-head">
        <div>
          <h1>My Profile</h1>
          <p>View and update your own account details.</p>
        </div>
      </header> */}
      {loading ? (
        <div className="profile-loading">
          <CircularProgress
            indeterminate
            aria-label="Loading your profile"
          />
        </div>
      ) : (
        <>
          {error && (<p className="error-state" role="alert">{error}</p>)}
          <section className="account-card">
            <div className="account-card__head">
              <div>
                <h2>Contact details</h2>
                <p>Update your personal account information.</p>
              </div>
              
            </div>
            <div className="account-fields">
              <div>
                <OutlinedTextField
                  label="Name"
                  required
                  value={form.name}
                  onInput={(e: Event) => setForm((current) => ({ ...current, name: (e.target as HTMLInputElement).value, }))}
                  error={Boolean(fieldErrors?.name)}
                />
                {fieldErrors?.name && (
                  <p className="error-state" role="alert">{fieldErrors.name}</p>
                )}
              </div>
              <div>
                <OutlinedTextField
                  label="Email"
                  type="email"
                  value={form.email}
                  onInput={(e: Event) => setForm((current) => ({ ...current, email: (e.target as HTMLInputElement).value, }))}
                  error={Boolean(fieldErrors?.email)}
                />
                {fieldErrors?.email && (<p className="error-state" role="alert">{fieldErrors.email}</p>
                )}
              </div>
              <div>
                <OutlinedTextField
                  label="Phone"
                  type="tel"
                  value={form.phone}
                  onInput={(e: Event) => setForm((current) => ({ ...current, phone: (e.target as HTMLInputElement).value, }))}
                  error={Boolean(fieldErrors?.phone)}
                />
                {fieldErrors?.phone && (
                  <p className="error-state" role="alert">{fieldErrors.phone}</p>
                )}
              </div>
              <div>
                <OutlinedTextField
                  label="Role"
                  value={user?.roles.map((role) => role.name).join(', ') || '—'}
                  disabled
                />
              </div>
            </div>
            <div>
              <FilledButton onClick={saveProfile} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</FilledButton>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
export default MyProfileSettings;