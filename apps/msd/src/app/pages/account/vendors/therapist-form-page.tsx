import { createElement, useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import '@skylabs-monorepo/shared-ui';
import { FilledButton } from '@skylabs-monorepo/shared-ui/react';
import {
  createVendorTherapist,
  getVendor,
  listBranches,
  listCategories,
  listVendorTherapistsForAdmin,
  updateVendorTherapist,
  type AdminTherapist,
  type Branch,
  type Category,
  type Vendor,
} from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';
import { useSetBreadcrumbs } from '../../../admin/breadcrumb-context';
import { MediaUploader } from '../../../components/media-uploader';
import { vendorTrail } from './vendor-crumbs';
import { skipIfUnchanged } from '../../../../utils/dirty';

interface TherapistFormPageProps {
  token: string | null;
}

type DrivenChangeEvent = ChangeEvent<HTMLElement & { value: string }>;

/** Raw M3 elements — see `BranchFormPage`/`DealFormPage`'s own doc comments for why: the
 *  shared-ui React wrappers set element state via an imperative property effect that does not
 *  run under Vitest's `@lit/react` resolution. */
function renderSelect({
  label,
  value,
  disabled,
  placeholder,
  options,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  placeholder: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return createElement(
    'md-outlined-select',
    { label, value, disabled, onChange: (e: DrivenChangeEvent) => onChange(e.currentTarget.value) },
    [
      createElement('md-select-option', { key: '__placeholder__', value: '' }, createElement('div', { slot: 'headline' }, placeholder)),
      ...options.map((o) => createElement('md-select-option', { key: o.value, value: o.value }, createElement('div', { slot: 'headline' }, o.label))),
    ],
  );
}

function renderTextField({
  label,
  value,
  required,
  type,
  onInput,
}: {
  label: string;
  value: string;
  required?: boolean;
  type?: string;
  onInput: (value: string) => void;
}) {
  return createElement('md-outlined-text-field', {
    label,
    value,
    required,
    type,
    onInput: (e: DrivenChangeEvent) => onInput(e.currentTarget.value),
  });
}

/** Raw `<sky-rich-text-editor>` — see `deal-form-page.tsx`'s own doc comment on `RichTextField`
 *  for why this is a real component (ref + `addEventListener`), not a plain element-returning
 *  function: `onsky-change={...}` never actually wires up as a listener for a custom DOM event
 *  on a custom element. Value is HTML; the backend sanitizes it server-side — UX only. */
function RichTextField({ label, value, onChange }: { label: string; value: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handler = (e: Event) => onChangeRef.current((e as CustomEvent<{ html: string; text: string }>).detail.html);
    el.addEventListener('sky-change', handler);
    return () => el.removeEventListener('sky-change', handler);
  }, []);

  return createElement('sky-rich-text-editor', { ref, label, value });
}

/** Same convention as `BranchFormPage`/`DealFormPage`'s own `vendorDisplayName`. */
function vendorDisplayName(vendor: Vendor): string | null {
  return vendor.businessName || vendor.owner?.name || null;
}

const EMPTY_FORM = {
  branchId: '',
  therapistType: '',
  personName: '',
  gender: '',
  specializationCategoryId: '',
  bio: '',
  experienceYears: '',
};

/** A therapist as the form holds it (also the "unchanged" baseline). */
function formFromTherapist(found: AdminTherapist): typeof EMPTY_FORM {
  return {
    branchId: found.branchId,
    therapistType: found.therapistType,
    personName: found.personName,
    gender: found.gender ?? '',
    specializationCategoryId: found.specializationCategoryId ?? '',
    bio: found.bio ?? '',
    experienceYears: found.experienceYears != null ? String(found.experienceYears) : '',
  };
}

/** Add/Edit therapist — `/account/vendors/:vendorId/therapists/new` and
 *  `.../therapists/:therapistId`. One page: Branch (any of the member's branches), the therapist's
 *  own fields, and a Specialization picker of every active top-level Therapy category (D10: no
 *  category grants; same picker as `TherapistFormDialog` in `vendor-therapists.tsx`).
 *
 *  Adapted from `TherapistFormDialog`'s fields rather than extracted into a shared component —
 *  same known dedup opportunity already flagged for `BranchFormPage`/`DealFormPage`. Renders raw
 *  M3 elements for the same testability reason those two pages do. */
export function TherapistFormPage({ token }: TherapistFormPageProps) {
  // Quill reads `document` on import, so load it in the browser only (see register-editor.ts).
  useEffect(() => {
    void import('../../showcase/register-editor');
  }, []);

  const { vendorId, therapistId } = useParams<{ vendorId: string; therapistId?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(therapistId);

  const [vendorName, setVendorName] = useState<string | null>(null);
  const [therapist, setTherapist] = useState<AdminTherapist | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');

  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [specializationCategories, setSpecializationCategories] = useState<Category[]>([]);

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<'branchId' | 'therapistType' | 'personName', string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Presentational only — feeds the breadcrumb, never blocks the page's own loading state.
  useEffect(() => {
    if (!vendorId) return;
    getVendor(token, vendorId)
      .then(({ data }) => setVendorName(vendorDisplayName(data)))
      .catch(() => setVendorName(null));
  }, [token, vendorId]);

  useEffect(() => {
    if (!vendorId) return;
    setBranchesLoading(true);
    listBranches(token, vendorId)
      .then(({ data }) => setBranches(data))
      .catch(() => setBranches([]))
      .finally(() => setBranchesLoading(false));
  }, [token, vendorId]);

  useEffect(() => {
    if (!vendorId) return;
    // D10: every active top-level Therapy category, the same list for every member.
    listCategories(token, { type: 'THERAPY' })
      .then(({ data }) => setSpecializationCategories(data.filter((c) => !c.parentId)))
      .catch(() => setSpecializationCategories([]));
  }, [token, vendorId]);

  // No single-therapist GET exists — load every therapist for the vendor and find this one, same
  // `listX` + `find` pattern `BranchFormPage`/`DealFormPage` use for their own entity.
  useEffect(() => {
    if (!isEdit || !vendorId || !therapistId) return;
    setLoading(true);
    listVendorTherapistsForAdmin(token, vendorId)
      .then(({ data }) => {
        const found = data.find((t) => t.id === therapistId);
        if (!found) {
          setLoadError('Therapist not found.');
          return;
        }
        setTherapist(found);
        setForm(formFromTherapist(found));
      })
      .catch((err) => setLoadError(err instanceof ApiRequestError ? err.message : 'Could not load this therapist.'))
      .finally(() => setLoading(false));
  }, [token, vendorId, therapistId, isEdit]);

  const name = therapist?.personName || (isEdit ? 'Therapist' : 'New therapist');
  useSetBreadcrumbs([
    ...vendorTrail(vendorId, vendorName),
    { label: 'Therapists', to: `/account/vendors/${vendorId}/therapists` },
    { label: isEdit ? name : 'Add therapist' },
  ]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key as keyof typeof errors] ? { ...e, [key]: undefined } : e));
  };

  const save = useCallback(async () => {
    if (!vendorId) return;
    const nextErrors: typeof errors = {
      branchId: form.branchId ? undefined : 'Select a branch.',
      therapistType: form.therapistType.trim() ? undefined : 'Type is required.',
      personName: form.personName.trim() ? undefined : 'Name is required.',
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      setSaveError('Fix the highlighted fields before saving.');
      return;
    }

    // Editing with nothing changed: no API call.
    if (isEdit && therapist && skipIfUnchanged(form, formFromTherapist(therapist))) return;

    setSaving(true);
    setSaveError('');
    try {
      const input = {
        therapistType: form.therapistType,
        personName: form.personName,
        gender: form.gender || undefined,
        specializationCategoryId: form.specializationCategoryId || undefined,
        bio: form.bio || undefined,
        experienceYears: form.experienceYears ? Number(form.experienceYears) : undefined,
      };
      const saved =
        isEdit && therapistId
          ? (await updateVendorTherapist(token, vendorId, therapistId, input)).data
          : (await createVendorTherapist(token, vendorId, form.branchId, input)).data;
      // The saved row becomes the new baseline, so a later edit is compared with what is stored.
      if (isEdit) setTherapist((prev) => (prev ? { ...prev, ...saved } : prev));
      navigate(`/account/vendors/${vendorId}/therapists/${saved.id}`, { replace: true });
    } catch (err) {
      setSaveError(err instanceof ApiRequestError ? err.message : 'Could not save this therapist.');
    } finally {
      setSaving(false);
    }
  }, [vendorId, therapistId, isEdit, therapist, form, token, navigate]);

  if (loading) return <p className="loading-state">Loading therapist…</p>;
  if (loadError) return <p className="error-state" role="alert">{loadError}</p>;

  return (
    <div className="admin-page">
      <title>{`${isEdit ? 'Edit' : 'Add'} therapist · MSD`}</title>
      <header className="page-head">
        <h1>{isEdit ? 'Edit therapist' : 'Add therapist'}</h1>
      </header>

      {saveError && <p className="error-state" role="alert">{saveError}</p>}

      <div className="form-grid">
        {isEdit ? (
          <p className="field-hint">Branch: {branches.find((b) => b.id === form.branchId)?.name ?? therapist?.branch.name ?? '—'} (cannot be changed)</p>
        ) : (
          renderSelect({
            label: 'Branch',
            value: form.branchId,
            disabled: branchesLoading,
            placeholder: branchesLoading ? 'Loading branches…' : 'Select a branch',
            options: branches.map((b) => ({ value: b.id, label: b.name })),
            onChange: (value) => set('branchId', value),
          })
        )}
        {errors.branchId && <p className="error-state" role="alert">{errors.branchId}</p>}
        {!branchesLoading && !isEdit && branches.length === 0 && (
          <p className="empty-state">This member has no branch yet. Add a branch first.</p>
        )}

        {renderTextField({ label: 'Therapist Type / Service Name', required: true, value: form.therapistType, onInput: (value) => set('therapistType', value) })}
        {errors.therapistType && <p className="error-state" role="alert">{errors.therapistType}</p>}
        {renderTextField({ label: 'Person Name', required: true, value: form.personName, onInput: (value) => set('personName', value) })}
        {errors.personName && <p className="error-state" role="alert">{errors.personName}</p>}
        {renderTextField({ label: 'Gender', value: form.gender, onInput: (value) => set('gender', value) })}

        {specializationCategories.length > 0 ? (
          renderSelect({
            label: 'Specialization',
            value: form.specializationCategoryId,
            placeholder: 'None',
            options: specializationCategories.map((c) => ({ value: c.id, label: c.name })),
            onChange: (value) => set('specializationCategoryId', value),
          })
        ) : (
          <p className="empty-state">No active Therapy categories yet. Staff add them in Category Master.</p>
        )}
        {therapist?.specialization && (
          <p className="field-hint">Previously recorded specialization (historical, read-only): {therapist.specialization}</p>
        )}

        {renderTextField({ label: 'Experience (years)', type: 'number', value: form.experienceYears, onInput: (value) => set('experienceYears', value) })}
      </div>

      <div className="form-grid">
        <p className="field-hint">Bio — shown on the therapist's public page.</p>
        <RichTextField label="Bio" value={form.bio} onChange={(html) => set('bio', html)} />
      </div>

      <p className="field-hint">The therapist's photos and an optional short video — shown on their public page.</p>
      <MediaUploader
        entityType="therapist"
        entityId={therapist?.id ?? null}
        selfService={false}
        vendorId={vendorId}
        existingImages={therapist?.mediaImages ?? []}
        existingVideo={therapist?.mediaVideo ?? null}
        token={token}
      />

      <div className="form-actions">
        <FilledButton disabled={saving} onClick={() => save()}>
          {saving ? 'Saving…' : 'Save'}
        </FilledButton>
      </div>
    </div>
  );
}

export default TherapistFormPage;
