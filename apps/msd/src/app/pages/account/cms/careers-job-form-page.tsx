import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { OutlinedSelect, OutlinedTextField, SelectOption } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { ApiRequestError } from '../../../../api/rbac/client';
import {
  createCareersJob,
  getCareersJob,
  setCareersJobStatus,
  updateCareersJob,
  type CareersJobListing,
  type CareersJobListingInput,
  type CareersJobStatus,
} from '../../../../api/rbac/careers';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import { AdminFormPage, AdminFormStatus, useAdminRecord } from '../../../components/admin-form-page/admin-form-page';
import { extractCareersJobFieldErrors, type CareersJobFieldKey } from './field-errors';

const LIST_PATH = '/account/cms/careers';
const EMPLOYMENT_TYPE_OPTIONS = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'] as const;
const STATUS_OPTIONS: { value: CareersJobStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
];

/**
 * Add / edit one careers job listing on its own page (`/account/cms/careers/new`,
 * `/account/cms/careers/:id/edit`); the Careers screen links here. `status` is shown here even though
 * msd-api's create / update schemas don't accept it (it has its own `PATCH /careers/jobs/{id}/status`
 * route): the page makes that extra call itself, only when the value actually changed.
 */
export function CareersJobFormPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const { record, error } = useAdminRecord(id, (jobId) => getCareersJob(token, jobId), 'Could not load the job listing.');
  return id && !record ? <AdminFormStatus error={error} /> : <CareersJobForm key={record?.id ?? 'new'} job={record} />;
}

function CareersJobForm({ job }: { job?: CareersJobListing }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<CareersJobListingInput>({
    jobTitle: job?.jobTitle ?? '',
    department: job?.department ?? '',
    location: job?.location ?? '',
    employmentType: job?.employmentType ?? EMPLOYMENT_TYPE_OPTIONS[0],
    description: job?.description ?? '',
    responsibilities: job?.responsibilities ?? '',
    requirements: job?.requirements ?? '',
    applyUrl: job?.applyUrl ?? '',
    applyInstructions: job?.applyInstructions ?? '',
    sortOrder: job?.sortOrder ?? 0,
  });
  const [status, setStatus] = useState<CareersJobStatus>(job?.status ?? 'DRAFT');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CareersJobFieldKey, string>> | null>(null);

  const goBack = () => navigate(LIST_PATH);
  const set = <K extends keyof CareersJobListingInput>(key: K, value: CareersJobListingInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    setError('');
    setFieldErrors(null);
    if (
      !form.jobTitle.trim() ||
      !form.department.trim() ||
      !form.location.trim() ||
      !form.employmentType.trim() ||
      !form.description.trim() ||
      !form.responsibilities.trim() ||
      !form.requirements.trim()
    ) {
      setError('Job title, department, location, employment type, description, responsibilities, and requirements are required.');
      return;
    }
    const payload: CareersJobListingInput = {
      ...form,
      applyUrl: form.applyUrl?.trim() || undefined,
      applyInstructions: form.applyInstructions?.trim() || undefined,
    };
    // Nothing edited (fields and status): no API call and no "Job listing updated." message.
    if (job && job.status === status && skipIfUnchanged(payload, job, Object.keys(payload))) {
      goBack();
      return;
    }
    try {
      let { data } = job ? await updateCareersJob(token, job.id, payload) : await createCareersJob(token, payload);
      if (data.status !== status) {
        ({ data } = await setCareersJobStatus(token, data.id, status));
      }
      showSnackbar(job ? 'Job listing updated.' : 'Job listing created.', { variant: 'success' });
      goBack();
    } catch (err) {
      const fields = extractCareersJobFieldErrors(err);
      if (fields) {
        setFieldErrors(fields);
        setError('Fix the highlighted fields and try again.');
      } else {
        setError(err instanceof ApiRequestError ? err.message : 'Could not save job listing.');
      }
    }
  };

  return (
    <AdminFormPage
      title={`${job ? 'Edit' : 'New'} job listing · Careers`}
      heading={job ? 'Edit job listing' : 'New job listing'}
      section="Careers"
      parents={['CMS', 'Static']}
      backTo={LIST_PATH}
      backLabel="Careers"
      error={error}
      onSubmit={submit}
      onCancel={goBack}
    >
      <section className="panel form-grid form-grid--two" aria-labelledby="job-role">
        <h2 id="job-role" className="form-grid__full">Role</h2>
        <OutlinedTextField
          label="Job title"
          required
          value={form.jobTitle}
          onInput={(e: Event) => set('jobTitle', (e.target as HTMLInputElement).value)}
          error={Boolean(fieldErrors?.jobTitle)}
          error-text={fieldErrors?.jobTitle}
        />
        <OutlinedTextField
          label="Department"
          value={form.department}
          onInput={(e: Event) => set('department', (e.target as HTMLInputElement).value)}
          error={Boolean(fieldErrors?.department)}
          error-text={fieldErrors?.department}
        />
        <OutlinedTextField
          label="Location"
          value={form.location}
          onInput={(e: Event) => set('location', (e.target as HTMLInputElement).value)}
          error={Boolean(fieldErrors?.location)}
          error-text={fieldErrors?.location}
        />
        <OutlinedSelect
          label="Employment type"
          value={form.employmentType}
          onChange={(e: Event) => set('employmentType', (e.target as HTMLSelectElement).value)}
          error={Boolean(fieldErrors?.employmentType)}
        >
          {EMPLOYMENT_TYPE_OPTIONS.map((opt) => (
            <SelectOption key={opt} value={opt}>
              <div slot="headline">{opt}</div>
            </SelectOption>
          ))}
        </OutlinedSelect>
        {fieldErrors?.employmentType && <p className="error-state" role="alert">{fieldErrors.employmentType}</p>}
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="job-description">
        <h2 id="job-description" className="form-grid__full">Description</h2>
        <OutlinedTextField
          className="form-grid__full"
          label="Description"
          type="textarea"
          rows={4}
          required
          value={form.description}
          onInput={(e: Event) => set('description', (e.target as HTMLTextAreaElement).value)}
          error={Boolean(fieldErrors?.description)}
          error-text={fieldErrors?.description}
        />
        <OutlinedTextField
          className="form-grid__full"
          label="Responsibilities"
          type="textarea"
          rows={4}
          value={form.responsibilities}
          onInput={(e: Event) => set('responsibilities', (e.target as HTMLTextAreaElement).value)}
          error={Boolean(fieldErrors?.responsibilities)}
          error-text={fieldErrors?.responsibilities}
        />
        <OutlinedTextField
          className="form-grid__full"
          label="Requirements"
          type="textarea"
          rows={4}
          value={form.requirements}
          onInput={(e: Event) => set('requirements', (e.target as HTMLTextAreaElement).value)}
          error={Boolean(fieldErrors?.requirements)}
          error-text={fieldErrors?.requirements}
        />
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="job-apply">
        <h2 id="job-apply" className="form-grid__full">How to apply and publish</h2>
        <OutlinedTextField
          className="form-grid__full"
          label="Apply URL"
          type="url"
          value={form.applyUrl ?? ''}
          onInput={(e: Event) => set('applyUrl', (e.target as HTMLInputElement).value)}
          error={Boolean(fieldErrors?.applyUrl)}
          error-text={fieldErrors?.applyUrl}
        />
        <OutlinedTextField
          className="form-grid__full"
          label="Apply instructions"
          type="textarea"
          rows={2}
          value={form.applyInstructions ?? ''}
          onInput={(e: Event) => set('applyInstructions', (e.target as HTMLTextAreaElement).value)}
          error={Boolean(fieldErrors?.applyInstructions)}
          error-text={fieldErrors?.applyInstructions}
        />
        <OutlinedSelect label="Status" value={status} onChange={(e: Event) => setStatus((e.target as HTMLSelectElement).value as CareersJobStatus)}>
          {STATUS_OPTIONS.map((opt) => (
            <SelectOption key={opt.value} value={opt.value}>
              <div slot="headline">{opt.label}</div>
            </SelectOption>
          ))}
        </OutlinedSelect>
        <OutlinedTextField
          label="Sort order"
          type="number"
          value={String(form.sortOrder ?? 0)}
          onInput={(e: Event) => set('sortOrder', Number((e.target as HTMLInputElement).value) || 0)}
          error={Boolean(fieldErrors?.sortOrder)}
          error-text={fieldErrors?.sortOrder}
        />
      </section>
    </AdminFormPage>
  );
}

export default CareersJobFormPage;
