import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { OutlinedSelect, OutlinedTextField, SelectOption, TextButton } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import {
  createCategory,
  getCategory,
  listCategories,
  updateCategory,
  type Category,
  type CategoryInput,
} from '../../../../api/rbac/categories';
import { ApiRequestError } from '../../../../api/rbac/client';
import { MediaUploader } from '../../../components/media-uploader';
import { AdminFormPage, AdminFormStatus, useAdminRecord } from '../../../components/admin-form-page/admin-form-page';
import { extractFieldErrors } from '../../../../utils/field-errors';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';

type Scope = 'top' | 'sub';
type CategoryFieldKey = 'name' | 'slug' | 'description' | 'parentId' | 'sortOrder' | 'type';

const BASE_PATHS: Record<Scope, string> = {
  top: '/account/masters/categories',
  sub: '/account/masters/sub-categories',
};
const ADD_LABELS: Record<Scope, string> = { top: 'Add category', sub: 'Add subcategory' };
const EDIT_LABELS: Record<Scope, string> = { top: 'Edit category', sub: 'Edit subcategory' };
const LIST_LABELS: Record<Scope, string> = { top: 'All categories', sub: 'All subcategories' };
const LIST_TITLES: Record<Scope, string> = { top: 'Categories', sub: 'Sub Categories' };

const CATEGORY_TYPE_OPTIONS: { value: 'SERVICE' | 'PRODUCT' | 'THERAPY'; label: string }[] = [
  { value: 'SERVICE', label: 'Service' },
  { value: 'PRODUCT', label: 'Product' },
  { value: 'THERAPY', label: 'Therapy' },
];

/**
 * Add / edit one category (`scope="top"`) or subcategory (`scope="sub"`) on its own page
 * (`/account/masters/categories/new`, `/account/masters/categories/:id/edit`, and the same under
 * `/account/masters/sub-categories`); `CategoryManagement` links here. `scope="sub"` adds a flat
 * "Parent category" picker; `type` only applies to a top-level row. A new category continues on its
 * edit page after the first save, because its images upload against the saved category.
 */
export function CategoryFormPage({ scope }: { scope: Scope }) {
  const { id } = useParams();
  const { token } = useAuth();
  const { record, error } = useAdminRecord(id, (categoryId) => getCategory(token, categoryId), 'Could not load the category.');
  return id && !record ? <AdminFormStatus error={error} /> : <CategoryForm key={record?.id ?? 'new'} category={record} scope={scope} />;
}

function CategoryForm({ category, scope }: { category?: Category; scope: Scope }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const listPath = BASE_PATHS[scope];

  // scope='sub' only: top-level categories, for the single "Parent category" picker.
  const [parentOptions, setParentOptions] = useState<Category[]>([]);
  const [parentOptionsLoading, setParentOptionsLoading] = useState(false);
  const [parentOptionsError, setParentOptionsError] = useState('');
  const loadParentOptions = useCallback(() => {
    if (scope === 'top') return;
    setParentOptionsLoading(true);
    setParentOptionsError('');
    listCategories(token, { scope: 'top', pageSize: 100 })
      .then(({ data }) => setParentOptions(data))
      .catch((err) => {
        setParentOptions([]);
        setParentOptionsError(err instanceof ApiRequestError ? err.message : 'Unable to load categories.');
      })
      .finally(() => setParentOptionsLoading(false));
  }, [token, scope]);
  useEffect(() => {
    loadParentOptions();
  }, [loadParentOptions]);

  const [form, setForm] = useState<CategoryInput>({
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    description: category?.description ?? '',
    parentId: category?.parentId ?? undefined,
    sortOrder: category?.sortOrder ?? 0,
    type: category?.type ?? 'SERVICE',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CategoryFieldKey, string>> | null>(null);

  // A new subcategory starts on the first parent once the list has loaded, until one is picked.
  useEffect(() => {
    if (category) return;
    if (scope === 'sub' && !form.parentId && parentOptions.length > 0) {
      setForm((f) => ({ ...f, parentId: parentOptions[0].id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentOptions, scope, category]);

  const goBack = () => navigate(listPath);

  const submit = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      setError('Name and slug are required.');
      return;
    }
    if (scope === 'sub' && !form.parentId) {
      setError('Select a parent category.');
      return;
    }
    if (scope === 'top' && !form.type) {
      setError('Select a type.');
      return;
    }
    setError('');
    setFieldErrors(null);
    // `type` only ever applies to a top-level row — a subcategory row inherits its top-level
    // ancestor's type by join and never carries its own (see msd-api's category.schema.ts doc
    // comment), so it's omitted from a non-top payload.
    const payload: CategoryInput = scope === 'top' ? form : { ...form, type: undefined };
    // Editing with nothing changed: no API call and no "Saved." message, just go back.
    if (category && skipIfUnchanged(payload, category, Object.keys(payload))) {
      goBack();
      return;
    }
    try {
      if (category) {
        await updateCategory(token, category.id, payload);
        showSnackbar('Saved.', { variant: 'success' });
        goBack();
      } else {
        const { data } = await createCategory(token, payload);
        showSnackbar('Saved. Add the images below.', { variant: 'success' });
        navigate(`${listPath}/${data.id}/edit`, { replace: true });
      }
    } catch (err) {
      const fields = extractFieldErrors<CategoryFieldKey>(err);
      if (fields) {
        setFieldErrors(fields);
        setError('Fix the highlighted fields and try again.');
      } else {
        setError(err instanceof ApiRequestError ? err.message : 'Could not save.');
      }
    }
  };

  return (
    <AdminFormPage
      title={`${category ? EDIT_LABELS[scope] : ADD_LABELS[scope]} · ${LIST_TITLES[scope]}`}
      heading={category ? EDIT_LABELS[scope] : ADD_LABELS[scope]}
      section={LIST_TITLES[scope]}
      backTo={listPath}
      backLabel={LIST_LABELS[scope]}
      error={error}
      onSubmit={submit}
      onCancel={goBack}
    >
      <section className="panel form-grid form-grid--two" aria-labelledby="category-details">
        <h2 id="category-details" className="form-grid__full">Details</h2>
        {scope !== 'top' && parentOptionsLoading && <p className="loading-state">Loading categories…</p>}
        {scope !== 'top' && !parentOptionsLoading && parentOptionsError && (
          <p className="error-state" role="alert">
            {parentOptionsError} <TextButton onClick={loadParentOptions}>Retry</TextButton>
          </p>
        )}
        {scope !== 'top' && !parentOptionsLoading && !parentOptionsError && parentOptions.length === 0 && (
          <p className="empty-state">No categories available</p>
        )}
        {scope === 'sub' && !parentOptionsLoading && !parentOptionsError && parentOptions.length > 0 && (
          <OutlinedSelect
            className="form-grid__full"
          label="Parent category"
            value={form.parentId ?? ''}
            onChange={(e: Event) => setForm((f) => ({ ...f, parentId: (e.target as HTMLSelectElement).value }))}
            error={Boolean(fieldErrors?.parentId)}
          >
            {parentOptions.map((p) => (
              <SelectOption key={p.id} value={p.id}>
                <div slot="headline">{p.name}</div>
              </SelectOption>
            ))}
          </OutlinedSelect>
        )}
        {fieldErrors?.parentId && <p className="error-state" role="alert">{fieldErrors.parentId}</p>}

        <OutlinedTextField
          label="Name"
          required
          value={form.name}
          onInput={(e: Event) => setForm((f) => ({ ...f, name: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.name)}
          error-text={fieldErrors?.name}
        />
        <OutlinedTextField
          label="Slug"
          required
          value={form.slug}
          onInput={(e: Event) => setForm((f) => ({ ...f, slug: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.slug)}
          error-text={fieldErrors?.slug}
        />
        <OutlinedTextField
          className="form-grid__full"
          label="Description"
          value={form.description ?? ''}
          onInput={(e: Event) => setForm((f) => ({ ...f, description: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.description)}
          error-text={fieldErrors?.description}
        />
        <OutlinedTextField
          label="Sort order"
          type="number"
          value={String(form.sortOrder ?? 0)}
          onInput={(e: Event) => setForm((f) => ({ ...f, sortOrder: Number((e.target as HTMLInputElement).value) || 0 }))}
          error={Boolean(fieldErrors?.sortOrder)}
          error-text={fieldErrors?.sortOrder}
        />
        {scope === 'top' ? (
          <>
            <OutlinedSelect
              label="Type"
              value={form.type ?? 'SERVICE'}
              onChange={(e: Event) => setForm((f) => ({ ...f, type: (e.target as HTMLSelectElement).value as CategoryInput['type'] }))}
              error={Boolean(fieldErrors?.type)}
            >
              {CATEGORY_TYPE_OPTIONS.map((opt) => (
                <SelectOption key={opt.value} value={opt.value}>
                  <div slot="headline">{opt.label}</div>
                </SelectOption>
              ))}
            </OutlinedSelect>
            {fieldErrors?.type && <p className="error-state" role="alert">{fieldErrors.type}</p>}
          </>
        ) : (
          <p className="field-hint">Type is inherited from the parent category.</p>
        )}
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="category-images">
        <h2 id="category-images" className="form-grid__full">Images</h2>
        {category ? (
          <MediaUploader
            entityType="category"
            entityId={category.id}
            existingImages={category.mediaImages ?? []}
            existingVideo={null}
            hideVideo
            token={token}
          />
        ) : (
          <p className="field-hint">Save the category first, then add its images.</p>
        )}
      </section>
    </AdminFormPage>
  );
}

export default CategoryFormPage;
