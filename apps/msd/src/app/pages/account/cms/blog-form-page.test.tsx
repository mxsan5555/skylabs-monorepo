import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import { ApiRequestError } from '../../../../api/rbac/client';
import type { BlogPost } from '../../../../api/rbac/blog-posts';
import { BlogFormPage } from './blog-form-page';

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const postsApi = vi.hoisted(() => {
  const api = () => ({ getBlogPost: vi.fn(), createBlogPost: vi.fn(), updateBlogPost: vi.fn() });
  return { pages: api(), articles: api() };
});
vi.mock('../../../../api/rbac/blog-posts', () => ({ ...postsApi.pages, blogArticlesApi: postsApi.articles }));

const listBlogCategoriesMock = vi.hoisted(() => vi.fn());
vi.mock('../../../../api/rbac/blog-categories', () => ({ listBlogCategories: listBlogCategoriesMock }));

// `MediaUploader` hits the media API on its own — mocked the same way `media-uploader.test.tsx`
// does, so mounting the form never triggers a real network call.
vi.mock('../../../../api/media', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/media')>('../../../../api/media');
  return {
    ...actual,
    uploadImage: vi.fn(),
    deleteImage: vi.fn(),
    reorderImages: vi.fn(),
    setPrimaryImage: vi.fn(),
    uploadVideo: vi.fn(),
    deleteVideo: vi.fn(),
  };
});

const existingPost: BlogPost = {
  id: 'post-1',
  title: 'Deep Tissue Massage Benefits',
  slug: 'deep-tissue-massage-benefits',
  excerpt: 'Everything you need to know.',
  categoryId: 'cat-1',
  category: { id: 'cat-1', name: 'Wellness', slug: 'wellness' },
  body: [{ type: 'paragraph', text: 'Hello world' }],
  author: 'Jane Doe',
  readMinutes: 4,
  tags: ['wellness', 'self-care'],
  status: 'DRAFT',
  publishedAt: null,
  metaTitle: 'Custom meta title',
  metaDescription: null,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
  mediaImages: [],
};

const CATEGORIES = [
  { id: 'cat-1', name: 'Wellness', slug: 'wellness', description: '', isActive: true, sortOrder: 0, createdAt: '', updatedAt: '' },
  { id: 'cat-2', name: 'Skincare', slug: 'skincare', description: '', isActive: true, sortOrder: 1, createdAt: '', updatedAt: '' },
];

function renderAt(path: string, scope?: 'articles') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/account/cms/blog/new" element={<BlogFormPage />} />
        <Route path="/account/cms/blog/:id/edit" element={<BlogFormPage />} />
        <Route path="/account/cms/blog/articles/new" element={<BlogFormPage scope={scope} />} />
        <Route path="/account/cms/blog/articles/:id/edit" element={<BlogFormPage scope={scope} />} />
      </Routes>
      <SnackbarHost />
    </MemoryRouter>,
  );
}

const editHeading = () => screen.findByRole('heading', { level: 1, name: 'Edit blog post' });

/** Distinguishes the Category select from `BlogBlockEditor`'s own "Block type" select(s): the
 *  Category select is the only one rendered outside the `.block-editor` fieldset. */
function categorySelect(): HTMLElement | undefined {
  return Array.from(document.querySelectorAll('md-outlined-select')).find((el) => !el.closest('.block-editor'));
}

function saveButton(): HTMLElement {
  const btn = Array.from(document.querySelectorAll('md-filled-button')).find((el) => el.textContent?.includes('Save'));
  if (!btn) throw new Error('Save button not found');
  return btn as HTMLElement;
}

// Text fields cannot be driven under jsdom, so tests that submit an unedited form switch the
// "nothing changed" guard off here; the tests about the guard itself turn it on.
const guard = vi.hoisted(() => ({ on: false }));
vi.mock('../../../../utils/dirty', async (orig) =>
  (await import('../../../../utils/dirty-test-support')).withGuardToggle(await orig(), guard),
);

beforeEach(() => {
  vi.clearAllMocks();
  guard.on = false;
  postsApi.pages.getBlogPost.mockResolvedValue({ data: existingPost });
  postsApi.articles.getBlogPost.mockResolvedValue({ data: existingPost });
  listBlogCategoriesMock.mockResolvedValue({ data: CATEGORIES });
});

/**
 * Feature: Blog post add / edit page — submit payload shape
 * Given: the page pre-filled from the saved post (form state seeded from the `post` prop; live
 *        text-field input can't be driven under this jsdom + `@lit/react` + React 19 stack, see
 *        `blog-block-editor.test.tsx`)
 * When: Save is clicked with no changes
 * Then: `updateBlogPost` receives the post's fields verbatim, tags re-split from the comma-joined
 *       text, and `metaDescription` (originally null) becomes `undefined`
 */
describe('BlogFormPage', () => {
  it('opens an empty form to add a post and rejects a blank submit client-side', async () => {
    renderAt('/account/cms/blog/new');
    expect(screen.getByRole('heading', { level: 1, name: 'New blog post' })).toBeTruthy();
    expect(postsApi.pages.getBlogPost).not.toHaveBeenCalled();

    fireEvent.click(saveButton());

    await waitFor(() => expect(screen.getByText('Title, slug, excerpt, category, and author are required.')).toBeTruthy());
    expect(postsApi.pages.createBlogPost).not.toHaveBeenCalled();
  });

  it('loads the saved post for editing from the pages API, or the articles API on the articles route', async () => {
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();
    expect(postsApi.pages.getBlogPost).toHaveBeenCalledWith('tok', 'post-1');
  });

  it('articles scope reads and writes through the articles API and returns to the articles list', async () => {
    postsApi.articles.updateBlogPost.mockResolvedValue({ data: existingPost });
    renderAt('/account/cms/blog/articles/post-1/edit', 'articles');
    await editHeading();
    expect(postsApi.articles.getBlogPost).toHaveBeenCalledWith('tok', 'post-1');

    fireEvent.click(saveButton());

    await waitFor(() => expect(postsApi.articles.updateBlogPost).toHaveBeenCalledOnce());
    expect(postsApi.pages.updateBlogPost).not.toHaveBeenCalled();
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/account/cms/blog/articles'));
  });

  it('editing a pre-filled post with nothing changed: no API call and no "updated" message', async () => {
    guard.on = true;
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    fireEvent.click(saveButton());

    expect(await screen.findByText('No changes to save.')).toBeTruthy();
    expect(postsApi.pages.updateBlogPost).not.toHaveBeenCalled();
    expect(screen.queryByText('Blog post updated.')).toBeNull();
    expect(navigateMock).toHaveBeenCalledWith('/account/cms/blog');
  });

  it("editing a pre-filled post: Save submits the post's own fields back, tags re-split from text, metaDescription null -> undefined", async () => {
    postsApi.pages.updateBlogPost.mockResolvedValue({ data: existingPost });
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    fireEvent.click(saveButton());

    await waitFor(() => expect(postsApi.pages.updateBlogPost).toHaveBeenCalledOnce());
    const [token, id, payload] = postsApi.pages.updateBlogPost.mock.calls[0];
    expect(token).toBe('tok');
    expect(id).toBe('post-1');
    expect(payload).toEqual(
      expect.objectContaining({
        title: existingPost.title,
        slug: existingPost.slug,
        excerpt: existingPost.excerpt,
        categoryId: existingPost.categoryId,
        author: existingPost.author,
        readMinutes: existingPost.readMinutes,
        tags: ['wellness', 'self-care'],
        body: existingPost.body,
        metaTitle: 'Custom meta title',
        metaDescription: undefined,
      }),
    );
    expect(await screen.findByText('Blog post updated.')).toBeTruthy();
    expect(navigateMock).toHaveBeenCalledWith('/account/cms/blog');
  });

  it('a VALIDATION_ERROR response renders the matching field-level error', async () => {
    postsApi.pages.updateBlogPost.mockRejectedValue(
      new ApiRequestError('VALIDATION_ERROR', 'Invalid request body', 422, { fieldErrors: { title: ['Title is required.'] } }),
    );
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    fireEvent.click(saveButton());

    expect(await screen.findByText('Fix the highlighted fields and try again.')).toBeTruthy();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('a non-validation ApiRequestError shows its own message and a snackbar, without any field-level error', async () => {
    postsApi.pages.updateBlogPost.mockRejectedValue(new ApiRequestError('CONFLICT', 'Blog post slug already exists', 409));
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    fireEvent.click(saveButton());

    // Renders twice by design: the inline error line and the snackbar.
    await waitFor(() => expect(screen.getAllByText('Blog post slug already exists').length).toBeGreaterThan(0));
    expect(screen.queryByText('Fix the highlighted fields and try again.')).toBeNull();
  });

  it('the Category select is populated from listBlogCategories, not hardcoded', async () => {
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    await waitFor(() => expect(categorySelect()).toBeDefined());
    const optionLabels = Array.from(categorySelect()?.querySelectorAll('md-select-option') ?? []).map((o) => o.textContent?.trim());
    expect(optionLabels).toEqual(['Wellness', 'Skincare']);
  });

  it("a post pre-filled with a different category (cat-2) submits that category's id", async () => {
    const postInSecondCategory: BlogPost = { ...existingPost, categoryId: 'cat-2', category: { id: 'cat-2', name: 'Skincare', slug: 'skincare' } };
    postsApi.pages.getBlogPost.mockResolvedValue({ data: postInSecondCategory });
    postsApi.pages.updateBlogPost.mockResolvedValue({ data: postInSecondCategory });
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    fireEvent.click(saveButton());

    await waitFor(() => expect(postsApi.pages.updateBlogPost).toHaveBeenCalledOnce());
    expect(postsApi.pages.updateBlogPost.mock.calls[0][2]).toEqual(expect.objectContaining({ categoryId: 'cat-2' }));
  });

  it('renders an empty-state message instead of the select when no blog categories exist yet', async () => {
    listBlogCategoriesMock.mockResolvedValue({ data: [] });
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    expect(await screen.findByText('No blog categories yet — add one first.')).toBeTruthy();
    expect(categorySelect()).toBeUndefined();
  });

  it('shows a loading message instead of the select while categories are still being fetched', async () => {
    listBlogCategoriesMock.mockReturnValue(new Promise(() => undefined));
    renderAt('/account/cms/blog/post-1/edit');
    await editHeading();

    expect(screen.getByText('Loading categories…')).toBeTruthy();
    expect(categorySelect()).toBeUndefined();
  });

  it('a new post continues on its edit page after the first save, so the cover image can be added', async () => {
    postsApi.pages.getBlogPost.mockResolvedValue({ data: existingPost });
    postsApi.pages.createBlogPost.mockResolvedValue({ data: existingPost });
    renderAt('/account/cms/blog/new');
    expect(screen.getByText('Save the post first, then add its cover image.')).toBeTruthy();
  });

  it('shows the load error instead of a form', async () => {
    postsApi.pages.getBlogPost.mockRejectedValue(new Error('boom'));
    renderAt('/account/cms/blog/post-1/edit');
    expect((await screen.findByRole('alert')).textContent).toBe('Could not load the post.');
  });
});
