import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { OutlinedSelect, OutlinedTextField, SelectOption } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { ApiRequestError } from '../../../../api/rbac/client';
import * as blogPostsApi from '../../../../api/rbac/blog-posts';
import type { BlogPost, BlogPostInput } from '../../../../api/rbac/blog-posts';
import { listBlogCategories, type BlogCategory } from '../../../../api/rbac/blog-categories';
import { MediaUploader } from '../../../components/media-uploader';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import { AdminFormPage, AdminFormStatus, useAdminRecord } from '../../../components/admin-form-page/admin-form-page';
import { BlogBlockEditor, sanitizeBlogBlocks } from './blog-block-editor';
import { extractBlogPostFieldErrors, type BlogPostFieldKey } from './field-errors';

type Scope = 'pages' | 'articles';
const listPathFor = (scope: Scope) => (scope === 'articles' ? '/account/cms/blog/articles' : '/account/cms/blog');

/**
 * Add / edit one blog page or article on its own page (`/account/cms/blog[/articles]/new`,
 * `/account/cms/blog[/articles]/:id/edit`); `BlogList` links here. A new post continues on its edit
 * page after the first save, because the cover image uploads against the saved post.
 */
export function BlogFormPage({ scope = 'pages' }: { scope?: Scope }) {
  const { id } = useParams();
  const { token } = useAuth();
  const blogApi = scope === 'articles' ? blogPostsApi.blogArticlesApi : blogPostsApi;
  const { record, error } = useAdminRecord(id, (postId) => blogApi.getBlogPost(token, postId), 'Could not load the post.');
  return id && !record ? <AdminFormStatus error={error} /> : <BlogForm key={record?.id ?? 'new'} post={record} scope={scope} />;
}

function BlogForm({ post, scope }: { post?: BlogPost; scope: Scope }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const blogApi = scope === 'articles' ? blogPostsApi.blogArticlesApi : blogPostsApi;
  const listPath = listPathFor(scope);
  const noun = scope === 'articles' ? 'article' : 'page';

  // A post's `categoryId` is a real FK (see `api/rbac/blog-posts.ts`), so the picker needs the list.
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  useEffect(() => {
    listBlogCategories(token, { pageSize: 100 })
      .then(({ data }) => setCategories(data))
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));
  }, [token]);

  const [form, setForm] = useState<BlogPostInput>({
    title: post?.title ?? '',
    slug: post?.slug ?? '',
    excerpt: post?.excerpt ?? '',
    categoryId: post?.categoryId ?? '',
    body: post?.body ?? [],
    author: post?.author ?? '',
    readMinutes: post?.readMinutes ?? 1,
    tags: post?.tags ?? [],
    metaTitle: post?.metaTitle ?? '',
    metaDescription: post?.metaDescription ?? '',
  });
  const [tagsText, setTagsText] = useState((post?.tags ?? []).join(', '));
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<BlogPostFieldKey, string>> | null>(null);

  const goBack = () => navigate(listPath);

  const submit = async () => {
    setError('');
    setFieldErrors(null);
    if (!form.title.trim() || !form.slug.trim() || !form.excerpt.trim() || !form.categoryId.trim() || !form.author.trim()) {
      setError('Title, slug, excerpt, category, and author are required.');
      return;
    }
    const body = sanitizeBlogBlocks(form.body);
    if (body.length === 0) {
      setError('Add at least one content block.');
      return;
    }
    const payload: BlogPostInput = {
      ...form,
      body,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      metaTitle: form.metaTitle?.trim() || undefined,
      metaDescription: form.metaDescription?.trim() || undefined,
    };
    // Editing with nothing changed: no API call and no "Blog post updated." message, just go back.
    if (post && skipIfUnchanged(payload, post, Object.keys(payload))) {
      goBack();
      return;
    }
    try {
      if (post) {
        await blogApi.updateBlogPost(token, post.id, payload);
        showSnackbar('Blog post updated.', { variant: 'success' });
        goBack();
      } else {
        const { data } = await blogApi.createBlogPost(token, payload);
        showSnackbar('Blog post created. Add the cover image below.', { variant: 'success' });
        navigate(`${listPath}/${data.id}/edit`, { replace: true });
      }
    } catch (err) {
      const fields = extractBlogPostFieldErrors(err);
      if (fields) {
        setFieldErrors(fields);
        setError('Fix the highlighted fields and try again.');
      } else {
        const msg = err instanceof ApiRequestError ? err.message : 'Could not save blog post.';
        setError(msg);
        showSnackbar(msg, { variant: 'error' });
      }
    }
  };

  return (
    <AdminFormPage
      title={`${post ? 'Edit' : 'New'} ${noun} · Blog`}
      heading={post ? 'Edit blog post' : 'New blog post'}
      section={scope === 'articles' ? 'Articles' : 'Pages'}
      parents={['CMS', 'Blog']}
      backTo={listPath}
      backLabel={scope === 'articles' ? 'All articles' : 'All blog pages'}
      error={error}
      onSubmit={submit}
      onCancel={goBack}
    >
      <section className="panel form-grid form-grid--two" aria-labelledby="blog-details">
        <h2 id="blog-details" className="form-grid__full">Details</h2>
        <OutlinedTextField
          label="Title"
          required
          value={form.title}
          onInput={(e: Event) => setForm((f) => ({ ...f, title: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.title)}
          error-text={fieldErrors?.title}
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
          label="Excerpt"
          type="textarea"
          rows={3}
          value={form.excerpt}
          onInput={(e: Event) => setForm((f) => ({ ...f, excerpt: (e.target as HTMLTextAreaElement).value }))}
          error={Boolean(fieldErrors?.excerpt)}
          error-text={fieldErrors?.excerpt}
        />
        {categoriesLoading && <p className="loading-state form-grid__full">Loading categories…</p>}
        {!categoriesLoading && categories.length === 0 && <p className="empty-state form-grid__full">No blog categories yet — add one first.</p>}
        {!categoriesLoading && categories.length > 0 && (
          <OutlinedSelect
            label="Category"
            value={form.categoryId}
            onChange={(e: Event) => setForm((f) => ({ ...f, categoryId: (e.target as HTMLSelectElement).value }))}
            error={Boolean(fieldErrors?.categoryId)}
          >
            {categories.map((c) => (
              <SelectOption key={c.id} value={c.id}>
                <div slot="headline">{c.name}</div>
              </SelectOption>
            ))}
          </OutlinedSelect>
        )}
        {fieldErrors?.categoryId && <p className="error-state" role="alert">{fieldErrors.categoryId}</p>}
        <OutlinedTextField
          label="Author"
          value={form.author}
          onInput={(e: Event) => setForm((f) => ({ ...f, author: (e.target as HTMLInputElement).value }))}
          error={Boolean(fieldErrors?.author)}
          error-text={fieldErrors?.author}
        />
        <OutlinedTextField
          label="Read minutes"
          type="number"
          value={String(form.readMinutes)}
          onInput={(e: Event) => setForm((f) => ({ ...f, readMinutes: Number((e.target as HTMLInputElement).value) || 1 }))}
          error={Boolean(fieldErrors?.readMinutes)}
          error-text={fieldErrors?.readMinutes}
        />
        <OutlinedTextField
          label="Tags (comma-separated)"
          value={tagsText}
          onInput={(e: Event) => setTagsText((e.target as HTMLInputElement).value)}
          error={Boolean(fieldErrors?.tags)}
          error-text={fieldErrors?.tags}
        />
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="blog-content">
        <h2 id="blog-content" className="form-grid__full">Content</h2>
        <BlogBlockEditor blocks={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} />
        {fieldErrors?.body && <p className="error-state" role="alert">{fieldErrors.body}</p>}
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="blog-image">
        <h2 id="blog-image" className="form-grid__full">Cover image</h2>
        {post ? (
          <MediaUploader
            entityType={scope === 'articles' ? 'blog-article' : 'blog'}
            entityId={post.id}
            existingImages={post.mediaImages ?? []}
            existingVideo={null}
            hideVideo
            token={token}
          />
        ) : (
          <p className="field-hint">Save the post first, then add its cover image.</p>
        )}
      </section>

      <section className="panel form-grid form-grid--two" aria-labelledby="blog-seo">
        <h2 id="blog-seo" className="form-grid__full">SEO (optional)</h2>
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

export default BlogFormPage;
