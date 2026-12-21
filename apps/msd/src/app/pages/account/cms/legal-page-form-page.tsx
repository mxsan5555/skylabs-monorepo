import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { OutlinedSelect, OutlinedTextField, SelectOption } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { ApiRequestError } from '../../../../api/rbac/client';
import {
  getWebsitePage,
  updateWebsitePage,
  type WebsitePage,
  type WebsitePageInput,
  type WebsitePageStatus,
} from '../../../../api/rbac/website-pages';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import { AdminFormPage, AdminFormStatus, useAdminRecord } from '../../../components/admin-form-page/admin-form-page';
import { BlogBlockEditor, sanitizeBlogBlocks } from './blog-block-editor';
import { extractWebsitePageFieldErrors, type WebsitePageFieldKey } from './field-errors';

const LIST_PATH = '/account/cms/legal-pages';
const STATUS_OPTIONS: { value: WebsitePageStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
];

/**
 * Edit one of the 4 fixed legal pages on its own page (`/account/cms/legal-pages/:id/edit`). There
 * is no add or delete for this resource (see `api/rbac/website-pages.ts`), so there is no "new"
 * route. `slug` is read-only (the page's stable public URL key); `content` reuses `BlogBlockEditor`,
 * same as About Us's body.
 */
export function LegalPageFormPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const { record, error } = useAdminRecord(id, (pageId) => getWebsitePage(token, pageId), 'Could not load the page.');
  return record ? <LegalPageForm key={record.id} page={record} /> : <AdminFormStatus error={error} />;
}

function LegalPageForm({ page }: { page: WebsitePage }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<WebsitePageInput>({
    title: page.title,
    content: page.content,
    status: page.status,
    metaTitle: page.metaTitle ?? '',
    metaDescription: page.metaDescription ?? '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<WebsitePageFieldKey, string>> | null>(null);

  const goBack = () => navigate(LIST_PATH);

  const submit = async () => {
    setError('');
    setFieldErrors(null);
    if (!form.title?.trim()) {
      setError('Title is required.');
      return;
    }
    const payload: WebsitePageInput = {
      ...form,
      content: sanitizeBlogBlocks(form.content ?? []),
      metaTitle: form.metaTitle?.trim() || undefined,
      metaDescription: form.metaDescription?.trim() || undefined,
    };
    // Nothing edited: no API call and no "Legal page updated." message, just go back.
    if (skipIfUnchanged(payload, page, Object.keys(payload))) {
      goBack();
      return;
    }
    try {
      await updateWebsitePage(token, page.id, payload);
      showSnackbar('Legal page updated.', { variant: 'success' });
      goBack();
    } catch (err) {
      const fields = extractWebsitePageFieldErrors(err);
      if (fields) {
        setFieldErrors(fields);
        setError('Fix the highlighted fields and try again.');
      } else {
        setError(err instanceof ApiRequestError ? err.message : 'Could not save legal page.');
      }
    }
  };

  return (
    <AdminFormPage
      title={`Edit ${page.title} · Legal pages`}
      heading={`Edit ${page.title}`}
      section="Legal Pages"
      parents={['CMS', 'Static']}
      backTo={LIST_PATH}
      backLabel="All legal pages"
      error={error}
      onSubmit={submit}
      onCancel={goBack}
    >
      <section className="panel form-grid form-grid--two" aria-labelledby="legal-details">
        <h2 id="legal-details" className="form-grid__full">Page</h2>
        <p className="field-hint">Slug: {page.slug} (not editable — it's the page's public URL)</p>
        <OutlinedTextField
          label="Title"
          required
          value={form.title ?? ''}
          onInput={(e: Event) => setForm((f) => ({ ...f, title: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.title)}
          error-text={fieldErrors?.title}
        />
        <OutlinedSelect
          label="Status"
          value={form.status ?? 'DRAFT'}
          onChange={(e: Event) => setForm((f) => ({ ...f, status: (e.target as HTMLSelectElement).value as WebsitePageStatus }))}
          error={Boolean(fieldErrors?.status)}
        >
          {STATUS_OPTIONS.map((opt) => (
            <SelectOption key={opt.value} value={opt.value}>
              <div slot="headline">{opt.label}</div>
            </SelectOption>
          ))}
        </OutlinedSelect>
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="legal-content">
        <h2 id="legal-content" className="form-grid__full">Content</h2>
        <BlogBlockEditor blocks={form.content ?? []} onChange={(content) => setForm((f) => ({ ...f, content }))} />
        {fieldErrors?.content && <p className="error-state" role="alert">{fieldErrors.content}</p>}
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="legal-seo">
        <h2 id="legal-seo" className="form-grid__full">SEO (optional)</h2>
        <OutlinedTextField
          className="form-grid__full"
          label="Meta title"
          value={form.metaTitle ?? ''}
          onInput={(e: Event) => setForm((f) => ({ ...f, metaTitle: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.metaTitle)}
          error-text={fieldErrors?.metaTitle}
        />
        <OutlinedTextField
          className="form-grid__full"
          label="Meta description"
          type="textarea"
          rows={2}
          value={form.metaDescription ?? ''}
          onInput={(e: Event) => setForm((f) => ({ ...f, metaDescription: (e.target as HTMLTextAreaElement).value }))}
          error={Boolean(fieldErrors?.metaDescription)}
          error-text={fieldErrors?.metaDescription}
        />
      </section>
    </AdminFormPage>
  );
}

export default LegalPageFormPage;
