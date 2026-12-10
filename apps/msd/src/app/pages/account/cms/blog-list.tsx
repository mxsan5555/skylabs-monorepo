import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { MdDialog } from '@material/web/dialog/dialog.js';
import { useNavigate } from 'react-router-dom';
import { OutlinedButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import * as blogPostsApi from '../../../../api/rbac/blog-posts';
import type { BlogPost, BlogPostInput } from '../../../../api/rbac/blog-posts';
import { listBlogCategories, type BlogCategory } from '../../../../api/rbac/blog-categories';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { formatDate } from '../../../../blog/blog';
import { useConfirmDialog } from '../../../components/confirm-dialog';
import { BlogFormDialog } from './blog-form-dialog';

const COLUMNS = JSON.stringify([
  { key: 'Title', label: 'Title' },
  { key: 'Slug', label: 'Slug' },
  { key: 'Category', label: 'Category' },
  { key: 'Author', label: 'Author' },
  { key: 'Status', label: 'Status', type: 'status', statusMap: { Published: 'success', Draft: 'error' } },
  { key: 'Published', label: 'Published' },
]);

interface TableParams {
  page: number;
  pageSize: number;
  search: string;
}

const DEFAULT_PARAMS: TableParams = { page: 1, pageSize: 10, search: '' };

/**
 * Blog Posts admin list — mirrors `categories.tsx`'s exact `<sky-data-table>` +
 * add/edit-dialog + `window.confirm` delete pattern, gated throughout on the `cms.blog.pages`
 * menu key (view/create/edit/delete actions) — split out from the old shared `cms.blog` key so
 * this "Pages" row toggles independently of the (currently unimplemented) "Articles" row in the
 * Role Permission Matrix; see blog-posts.routes.ts's own doc comment. Uses `showSnackbar()` for
 * every mutation's outcome rather than categories.tsx's older inline-`<p>` message.
 */
export function BlogList({ scope = 'pages' }: { scope?: 'pages' | 'articles' }) {
  const { token, can } = useAuth();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const navigate = useNavigate();
  const baseRoute = scope === 'articles' ? '/account/cms/blog/articles' : '/account/cms/blog';
  const heading = scope === 'articles' ? 'Articles' : 'Blog Pages';
  const blogApi = scope === 'articles' ? blogPostsApi.blogArticlesApi : blogPostsApi;
  const menuKey = `cms.blog.${scope}`;
  const canCreate = can(menuKey, 'create');
  const canEdit = can(menuKey, 'edit');
  const canDelete = can(menuKey, 'delete');

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState<TableParams>(DEFAULT_PARAMS);
  const [error, setError] = useState('');

  // Loaded once for the category picker in the add/edit dialogs (and this list's own Category
  // column display) — a blog post's `categoryId` is now a real FK, not a free-text slug (see
  // `api/rbac/blog-posts.ts`'s own doc comment).
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    setCategoriesLoading(true);
    listBlogCategories(token, { pageSize: 100 })
      .then(({ data }) => setCategories(data))
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));
  }, [token]);

  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const addDialogRef = useRef<MdDialog>(null);
  const editDialogRef = useRef<MdDialog>(null);
  const tableRef = useRef<HTMLElement>(null);

  // Open the keyed dialog only after React commits its selected article.
  useEffect(() => {
    if (editingPost) editDialogRef.current?.show();
  }, [editingPost]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, meta } = await blogApi.listBlogPosts(token, {
        page: params.page,
        pageSize: params.pageSize,
        search: params.search || undefined,
      });
      const nextPosts = data ?? [];
      setPosts(nextPosts);
      setTotal(meta?.total ?? nextPosts.length);
    } catch (err) {
      setPosts([]);
      setTotal(0);
      setError(err instanceof ApiRequestError ? err.message : 'Could not load blog posts.');
    } finally {
      setLoading(false);
    }
  }, [blogApi, token, params]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (input: BlogPostInput, existing?: BlogPost) => {
    if (existing) {
      const { data } = await blogApi.updateBlogPost(token, existing.id, input);
      setPosts((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      return data;
    }
    const { data } = await blogApi.createBlogPost(token, input);
    setPosts((prev) => [...prev, data]);
    setTotal((t) => t + 1);
    return data;
  };

  const toggleStatus = useCallback(async (post: BlogPost) => {
    setError('');
    try {
      const nextStatus = post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
      const { data } = await blogApi.setBlogPostStatus(token, post.id, nextStatus);
      setPosts((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      showSnackbar(nextStatus === 'PUBLISHED' ? 'Post published.' : 'Post unpublished.', { variant: 'success' });
    } catch (err) {
      const msg = err instanceof ApiRequestError ? err.message : 'Could not change status.';
      setError(msg);
      showSnackbar(msg, { variant: 'error' });
    }
  }, [blogApi, token]);

  const remove = useCallback(async (post: BlogPost) => {
    if (!(await confirm(`Delete "${post.title}"? This cannot be undone.`))) return;
    setError('');
    try {
      await blogApi.deleteBlogPost(token, post.id);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setTotal((t) => Math.max(0, t - 1));
      showSnackbar('Blog post deleted.', { variant: 'success' });
    } catch (err) {
      const msg = err instanceof ApiRequestError ? err.message : 'Could not delete blog post.';
      setError(msg);
      showSnackbar(msg, { variant: 'error' });
    }
  }, [blogApi, confirm, token]);

  const rows = useMemo(
    () =>
      JSON.stringify(
        posts.map((post) => ({
          Title: post.title,
          Slug: post.slug,
          Category: post.category?.name ?? '—',
          Author: post.author,
          Status: post.status === 'PUBLISHED' ? 'Published' : 'Draft',
          Published: post.publishedAt ? formatDate(post.publishedAt) : '—',
        })),
      ),
    [posts],
  );

  const actions = useMemo(
    () =>
      JSON.stringify([
        { icon: 'visibility', label: 'View', event: 'view' },
        ...(canEdit ? [{ icon: 'edit', label: 'Edit', event: 'edit' }] : []),
        ...(canEdit ? [{ icon: 'publish', label: 'Publish / Unpublish', event: 'toggle-status' }] : []),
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
      const detail = (e as CustomEvent<{ action: string; rowIndex: number }>).detail;
      const post = posts[detail.rowIndex];
      if (!post) return;
      if (detail.action === 'view') {
        navigate(`${baseRoute}/${post.id}`);
      } else if (detail.action === 'edit') {
        setEditingPost(post);
      } else if (detail.action === 'toggle-status') {
        toggleStatus(post);
      } else if (detail.action === 'delete') {
        remove(post);
      }
    };

    el.addEventListener('sky-dt-params-change', onParamsChange);
    el.addEventListener('sky-dt-row-action', onRowAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParamsChange);
      el.removeEventListener('sky-dt-row-action', onRowAction);
    };
  }, [baseRoute, navigate, posts, remove, toggleStatus]);

  return (
    <div className="admin-page admin-page--wide">
      <title>{heading} &middot; MSD</title>
      <meta name="robots" content="noindex" />
      <header className="page-head">
        <div>
          <h1>{heading}</h1>
          <p>{scope === 'articles' ? 'Manage articles shown on the public blog.' : 'Manage pages shown on the public blog.'}</p>
        </div>
        <div className="page-head__actions">
          {canCreate && (
            <OutlinedButton onClick={() => addDialogRef.current?.show()}>
              <Icon slot="icon" aria-hidden="true">add</Icon>
              {scope === 'articles' ? 'New article' : 'New page'}
            </OutlinedButton>
          )}
        </div>
      </header>

      {error && <p className="error-state" role="alert">{error}</p>}

      <sky-data-table no-skeleton
        ref={tableRef as RefObject<HTMLElement>}
        caption={heading}
        columns={COLUMNS}
        rows={rows}
        total={total}
        page={params.page}
        page-size={params.pageSize}
        loading={loading}
        searchable
        search-placeholder="Search by title…"
        actions={actions}
      />

      {canCreate && (
        <BlogFormDialog
          dialogRef={addDialogRef}
          token={token}
          scope={scope}
          categories={categories}
          categoriesLoading={categoriesLoading}
          onSave={(input) => save(input)}
        />
      )}

      {canEdit && (
        <BlogFormDialog
          key={editingPost?.id ?? 'edit-empty'}
          dialogRef={editDialogRef}
          post={editingPost ?? undefined}
          token={token}
          scope={scope}
          categories={categories}
          categoriesLoading={categoriesLoading}
          onSave={(input) => save(input, editingPost ?? undefined)}
          onClose={() => setEditingPost(null)}
        />
      )}
      {ConfirmDialog}
    </div>
  );
}

export default BlogList;
