import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { OutlinedButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { deleteCategory, listCategories, setCategoryStatus, type Category } from '../../../../api/rbac/categories';
import { ApiRequestError } from '../../../../api/rbac/client';
import { useConfirmDialog } from '../../../components/confirm-dialog';

interface CategoryManagementProps {
  /** 'top' → the Categories page (parentId: null rows); 'sub' → Sub Categories (parentId set,
   *  parent itself top-level). The former 3rd, "Category Types" tier (Type rows nested under a
   *  Subcategory) has been removed as its own Master screen — existing Type-tier Category rows
   *  are untouched and still selectable wherever they were before (e.g. Product's own category
   *  picker), only this dedicated CRUD screen and Deal's optional Type picker are gone. */
  scope: 'top' | 'sub';
}

const STATUS_COLUMN = { key: 'Status', label: 'Status', type: 'status', statusMap: { Active: 'success', Inactive: 'error' } };

const TOP_COLUMNS = JSON.stringify([
  { key: 'Name', label: 'Name' },
  { key: 'Slug', label: 'Slug' },
  { key: 'Type', label: 'Type' },
  { key: 'Sort Order', label: 'Sort Order' },
  { key: 'Sub-categories', label: 'Sub-categories' },
  STATUS_COLUMN,
]);

const SUB_COLUMNS = JSON.stringify([
  { key: 'Name', label: 'Name' },
  { key: 'Slug', label: 'Slug' },
  { key: 'Parent Category', label: 'Parent Category' },
  { key: 'Sort Order', label: 'Sort Order' },
  STATUS_COLUMN,
]);

const TITLES: Record<CategoryManagementProps['scope'], string> = {
  top: 'Categories',
  sub: 'Sub Categories',
};

const DESCRIPTIONS: Record<CategoryManagementProps['scope'], string> = {
  top: 'Top-level marketplace categories.',
  sub: 'Subcategories, grouped under a parent category.',
};

const ADD_LABELS: Record<CategoryManagementProps['scope'], string> = {
  top: 'Add category',
  sub: 'Add subcategory',
};

const BASE_PATHS: Record<CategoryManagementProps['scope'], string> = {
  top: '/account/masters/categories',
  sub: '/account/masters/sub-categories',
};

interface TableParams {
  page: number;
  pageSize: number;
  search: string;
}

const DEFAULT_PARAMS: TableParams = { page: 1, pageSize: 10, search: '' };

/**
 * Categories AND Sub Categories share this one component/page — same underlying Category table
 * (a row with a parentId IS a subcategory), just a different `scope` filter and, for
 * `scope="sub"`, a "Parent category" selector on the add / edit page (`category-form-page.tsx`). Standardized onto the same
 * <sky-data-table> used by Orders/Services/Products. The Category list endpoint has no
 * server-side active/inactive filter (unlike Services/Products), so no status filter is wired
 * here — only search + pagination.
 */
export function CategoryManagement({ scope }: CategoryManagementProps) {
  const { token, can } = useAuth();
  const navigate = useNavigate();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const canCreate = can('masters.categories', 'create');
  const canEdit = can('masters.categories', 'edit');
  const canDelete = can('masters.categories', 'delete');

  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState<TableParams>(DEFAULT_PARAMS);
  const [error, setError] = useState('');

  const tableRef = useRef<HTMLElement>(null);

  const title = TITLES[scope];

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, meta } = await listCategories(token, {
        scope,
        page: params.page,
        pageSize: params.pageSize,
        search: params.search || undefined,
      });
      setCategories(data);
      setTotal(meta?.total ?? data.length);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : `Could not load ${title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  }, [token, scope, params, title]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (category: Category) => {
    setError('');
    try {
      const { data } = await setCategoryStatus(token, category.id, !category.isActive);
      setCategories((prev) => prev.map((c) => (c.id === data.id ? data : c)));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not change status.');
    }
  };

  // Known pre-existing backend gap (out of scope for this UI-only change): the delete guard
  // checks child categories, Deals, and Services but not Products, so deleting a category still
  // referenced by a Product can fall through to a raw FK-constraint error. This catch's fallback
  // message is unchanged from before and applies uniformly to any delete failure.
  const remove = async (category: Category) => {
    if (!(await confirm(`Delete "${category.name}"? This cannot be undone.`))) return;
    setError('');
    try {
      await deleteCategory(token, category.id);
      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setTotal((t) => t - 1);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not delete — it may still have subcategories or deals attached.');
    }
  };

  /** Flat row for <sky-data-table>; row index is used to map a click back to `categories`. */
  const rows = useMemo(
    () =>
      JSON.stringify(
        categories.map((category) => ({
          Name: category.name,
          Slug: category.slug,
          Type: category.type ?? '—',
          'Sort Order': category.sortOrder,
          'Sub-categories': category._count?.children ?? 0,
          'Parent Category': category.parent?.name ?? '—',
          Status: category.isActive ? 'Active' : 'Inactive',
        })),
      ),
    [categories],
  );

  const actions = useMemo(
    () =>
      JSON.stringify([
        ...(canEdit ? [{ icon: 'edit', label: 'Edit', event: 'edit' }] : []),
        ...(canEdit ? [{ icon: 'toggle_on', label: 'Activate / Deactivate', event: 'toggle-status' }] : []),
        ...(canDelete ? [{ icon: 'delete', label: 'Delete', event: 'delete', variant: 'danger' }] : []),
      ]),
    [canEdit, canDelete],
  );

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;

    const onParamsChange = (e: Event) => {
      const detail = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      setParams({ page: detail.page, pageSize: detail.pageSize, search: detail.search });
    };
    const onRowAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; row: Record<string, unknown>; rowIndex: number }>).detail;
      const category = categories[detail.rowIndex];
      if (!category) return;
      if (detail.action === 'edit') {
        navigate(`${BASE_PATHS[scope]}/${category.id}/edit`);
      } else if (detail.action === 'toggle-status') {
        toggleStatus(category);
      } else if (detail.action === 'delete') {
        remove(category);
      }
    };

    el.addEventListener('sky-dt-params-change', onParamsChange);
    el.addEventListener('sky-dt-row-action', onRowAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParamsChange);
      el.removeEventListener('sky-dt-row-action', onRowAction);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories]);

  const columns = scope === 'top' ? TOP_COLUMNS : SUB_COLUMNS;

  return (
    <div className="admin-page admin-page--wide">
      <title>{title} · MSD</title>
      <header className="page-head">
        <div>
          <h1>{title}</h1>
          <p>{DESCRIPTIONS[scope]}</p>
        </div>
        <div className="page-head__actions">
          {canCreate && (
            <OutlinedButton onClick={() => navigate(`${BASE_PATHS[scope]}/new`)}>
              <Icon slot="icon" aria-hidden="true">add</Icon>
              {ADD_LABELS[scope]}
            </OutlinedButton>
          )}
        </div>
      </header>
      {error && <p className="error-state" role="alert">{error}</p>}

      <sky-data-table no-skeleton
        ref={tableRef as RefObject<HTMLElement>}
        caption={title}
        columns={columns}
        rows={rows}
        total={total}
        page={params.page}
        page-size={params.pageSize}
        loading={loading}
        searchable
        search-placeholder="Search by name or slug…"
        actions={actions}
      />

      {ConfirmDialog}
    </div>
  );
}

export default CategoryManagement;
