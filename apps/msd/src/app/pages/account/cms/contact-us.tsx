import { useCallback, useEffect, useRef, useState } from 'react';
import { FilledButton, Icon, OutlinedButton, OutlinedTextField } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { useSetBreadcrumbs } from '../../../admin/breadcrumb-context';
import { getContactUs, updateContactUs, type ContactUsContent, type ContactUsInput, type SocialLink, } from '../../../../api/rbac/site-content';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import { extractSiteContentFieldErrors } from './field-errors';
import content from '../../../../content.json';
import { validateEmail, validatePhone } from '../../../../utils/validation';
type ContactUsFieldKey = keyof ContactUsInput;

const EMPTY_FORM: ContactUsInput = {
  address: '',
  phone: '',
  email: '',
  mapEmbedUrl: '',
  socialLinks: [],
  metaTitle: '',
  metaDescription: '',
};

/** Repeatable `{platform, url}` rows — same bordered-row shape as `BlogBlockEditor`'s
 *  `.block-editor__row`, kept as a small local component since Contact Us is the only place
 *  social links are edited (not promoted to a shared file, per this task's own "doesn't need to
 *  be the same component" note). */
function SocialLinksEditor({
  links,
  onChange,
  disabled,
}: {
  links: SocialLink[];
  onChange: (links: SocialLink[]) => void;
  disabled: boolean;
}) {
  const update = (i: number, patch: Partial<SocialLink>) => onChange(links.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const remove = (i: number) => onChange(links.filter((_, idx) => idx !== i));
  const add = () => onChange([...links, { platform: '', url: '' }]);

  return (
    <fieldset className="block-editor">
      <legend className="sr-only">Social links</legend>
      {links.length === 0 && <p className="empty-state">No social links yet.</p>}
      {links.map((link, i) => (
        <div className="block-editor__row" key={i}>
          <OutlinedTextField
            label="Platform"
            value={link.platform}
            disabled={disabled}
            onInput={(e: Event) => update(i, { platform: (e.target as HTMLInputElement).value })}
          />
          <OutlinedTextField
            label="URL"
            value={link.url}
            disabled={disabled}
            onInput={(e: Event) => update(i, { url: (e.target as HTMLInputElement).value })}
          />
          <div className="block-editor__row-actions">
            <OutlinedButton onClick={() => remove(i)} disabled={disabled} aria-label={`Remove ${link.platform || 'social link'}`}>
              <Icon slot="icon" aria-hidden="true">delete</Icon>
              Remove
            </OutlinedButton>
          </div>
        </div>
      ))}
      <OutlinedButton onClick={add} disabled={disabled}>
        <Icon slot="icon" aria-hidden="true">add</Icon>
        Add social link
      </OutlinedButton>
    </fieldset>
  );
}

/** The stored Contact Us content as the form holds it (also the "unchanged" baseline). */
function formFromContactUs(data: ContactUsContent): ContactUsInput {
  return {
    address: data.address,
    phone: data.phone,
    email: data.email,
    mapEmbedUrl: data.mapEmbedUrl,
    socialLinks: data.socialLinks,
    metaTitle: data.metaTitle ?? '',
    metaDescription: data.metaDescription ?? '',
  };
}

/** What a save sends: trimmed contact details, complete social links only, blank meta left out. */
function toPayload(form: ContactUsInput): ContactUsInput {
  return {
    ...form,
    email: form.email?.trim() ?? '',
    phone: form.phone?.trim() ?? '',
    socialLinks: (form.socialLinks ?? []).filter((l) => l.platform.trim() && l.url.trim()),
    metaTitle: form.metaTitle?.trim() || undefined,
    metaDescription: form.metaDescription?.trim() || undefined,
  };
}

/**
 * Contact Us singleton form — same GET-on-mount/PATCH-on-save/snackbar/field-error shape as
 * `about-us.tsx`. No `MediaUploader` (`ContactUsContent` has no media relation, see
 * msd-api's schema doc comment).
 */
export function ContactUsPage() {
  const { token, can } = useAuth();
  useSetBreadcrumbs([{ label: 'CMS' }, { label: 'Static' }, { label: 'Contact Us' }]);
  const canEdit = can('cms.contact-us', 'edit');
  const validation = content.validation;
  const [loaded, setLoaded] = useState<ContactUsContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<ContactUsInput>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ContactUsFieldKey, string>> | null>(null);
  const [saving, setSaving] = useState(false);
  const submittingRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await getContactUs(token);
      setLoaded(data);
      setForm(formFromContactUs(data));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not load Contact Us content.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (submittingRef.current) return;

    setError('');
    setFieldErrors(null);

    const email = form.email?.trim() ?? '';
    const phone = form.phone?.trim() ?? '';

    const errors: Partial<Record<ContactUsFieldKey, string>> = {};

    if (!email) {
      errors.email = validation.email.empty;
    } else if (!validateEmail(email)) {
      errors.email = validation.email.invalid;
    }

    if (!phone) {
      errors.phone = validation.phone.empty;
    } else if (!validatePhone(phone)) {
      errors.phone = validation.phone.invalid;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Fix the highlighted fields and try again.');
      return;
    }

    const payload = toPayload(form);
    // Nothing edited: no API call and no "saved" message.
    if (loaded && skipIfUnchanged(payload, toPayload(formFromContactUs(loaded)))) return;

    submittingRef.current = true;
    setSaving(true);

    try {
      const { data } = await updateContactUs(token, payload);
      setLoaded(data);
      showSnackbar('Contact Us content saved.', { variant: 'success' });
    } catch (err) {
      const fields = extractSiteContentFieldErrors<ContactUsFieldKey>(err);
      if (fields) {
        setFieldErrors(fields);
        setError('Fix the highlighted fields and try again.');
      } else {
        const msg = err instanceof ApiRequestError ? err.message : 'Could not save Contact Us content.';
        setError(msg);
        showSnackbar(msg, { variant: 'error' });
      }
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <title>Contact Us · MSD</title>
        <meta name="robots" content="noindex" />
        <p className="loading-state">Loading…</p>
      </div>
    );
  }

  return (
    <div className="admin-page admin-form">
      <title>Contact Us · MSD</title>
      <meta name="robots" content="noindex" />
      <header className="page-head">
        <div>
          <h1>Contact Us</h1>
          <p>Edit the content shown on the public Contact Us page.</p>
          {loaded?.updatedAt && <p className="field-hint">Last saved {new Date(loaded.updatedAt).toLocaleString()}</p>}
        </div>
      </header>

      {error && <p className="error-state" role="alert">{error}</p>}

      <section className="panel form-grid form-grid--two" aria-labelledby="contact-details">
        <h2 id="contact-details" className="form-grid__full">Contact details</h2>
        <OutlinedTextField
          label="Phone"
          type="tel"
          required
          value={form.phone ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setForm((f) => ({ ...f, phone: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.phone)}
          error-text={fieldErrors?.phone}
        />
        <OutlinedTextField
          label="Email"
          type="email"
          required
          value={form.email ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setForm((f) => ({ ...f, email: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.email)}
          error-text={fieldErrors?.email}
        />
        <OutlinedTextField
          className="form-grid__full"
          label="Address"
          type="textarea"
          rows={3}
          value={form.address ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setForm((f) => ({ ...f, address: (e.target as HTMLTextAreaElement).value }))}
          error={Boolean(fieldErrors?.address)}
          error-text={fieldErrors?.address}
        />
        <OutlinedTextField
          className="form-grid__full"
          label="Map embed URL"
          value={form.mapEmbedUrl ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setForm((f) => ({ ...f, mapEmbedUrl: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.mapEmbedUrl)}
          error-text={fieldErrors?.mapEmbedUrl}
        />
      </section>
      <section className="panel form-grid form-grid--two" aria-labelledby="contact-social">
        <h2 id="contact-social" className="form-grid__full">Social links</h2>
        <SocialLinksEditor
          links={form.socialLinks ?? []}
          onChange={(socialLinks) => setForm((f) => ({ ...f, socialLinks }))}
          disabled={!canEdit}
        />
        {fieldErrors?.socialLinks && <p className="error-state" role="alert">{fieldErrors.socialLinks}</p>}
      </section>
      <section className="panel form-grid form-grid--two" aria-labelledby="contact-seo">
        <h2 id="contact-seo" className="form-grid__full">SEO (optional)</h2>
        <OutlinedTextField
          label="Meta title"
          value={form.metaTitle ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setForm((f) => ({ ...f, metaTitle: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.metaTitle)}
          error-text={fieldErrors?.metaTitle}
        />
        <OutlinedTextField
          label="Meta description"
          type="textarea"
          rows={2}
          value={form.metaDescription ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setForm((f) => ({ ...f, metaDescription: (e.target as HTMLTextAreaElement).value }))}
          error={Boolean(fieldErrors?.metaDescription)}
          error-text={fieldErrors?.metaDescription}
        />
      </section>

      {canEdit && (
        <div className="form-actions">
          <FilledButton onClick={submit} disabled={saving}>
            <Icon slot="icon" aria-hidden="true">save</Icon>
            {saving ? 'Saving…' : 'Save'}
          </FilledButton>
        </div>
      )}
    </div>
  );
}

export default ContactUsPage;
