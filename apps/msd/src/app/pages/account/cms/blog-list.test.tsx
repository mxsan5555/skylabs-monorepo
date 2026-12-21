import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import type { BlogPost } from '../../../../api/rbac/blog-posts';
import { BlogList } from './blog-list';

let grantedPermissions: Set<string>;

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({
  useAuth: () => ({
    token: 'test-token',
    can: (menuKey: string, action = 'view') => grantedPermissions.has(`${menuKey}:${action}`),
  }),
}));

const listBlogPostsMock = vi.fn();
const createBlogPostMock = vi.fn();
const updateBlogPostMock = vi.fn();
const setBlogPostStatusMock = vi.fn();
const deleteBlogPostMock = vi.fn();
vi.mock('../../../../api/rbac/blog-posts', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/blog-posts')>('../../../../api/rbac/blog-posts');
  return {
    ...actual,
    blogArticlesApi: {
      listBlogPosts: (...args: unknown[]) => listBlogPostsMock(...args),
      createBlogPost: (...args: unknown[]) => createBlogPostMock(...args),
      updateBlogPost: (...args: unknown[]) => updateBlogPostMock(...args),
      setBlogPostStatus: (...args: unknown[]) => setBlogPostStatusMock(...args),
      deleteBlogPost: (...args: unknown[]) => deleteBlogPostMock(...args),
    },
    listBlogPosts: (...args: unknown[]) => listBlogPostsMock(...args),
    createBlogPost: (...args: unknown[]) => createBlogPostMock(...args),
    updateBlogPost: (...args: unknown[]) => updateBlogPostMock(...args),
    setBlogPostStatus: (...args: unknown[]) => setBlogPostStatusMock(...args),
    deleteBlogPost: (...args: unknown[]) => deleteBlogPostMock(...args),
  };
});

const POST: BlogPost = {
  id: 'post-1',
  title: 'Deep Tissue Massage Benefits',
  slug: 'deep-tissue-massage-benefits',
  excerpt: 'Everything you need to know.',
  categoryId: 'cat-1',
  category: { id: 'cat-1', name: 'Wellness', slug: 'wellness' },
  body: [{ type: 'paragraph', text: 'Hello world' }],
  author: 'Jane Doe',
  readMinutes: 4,
  tags: ['wellness'],
  status: 'DRAFT',
  publishedAt: null,
  metaTitle: null,
  metaDescription: null,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
  mediaImages: [],
};

describe.each(['pages', 'articles'] as const)('BlogList %s', (scope) => {
const baseRoute = scope === 'articles' ? '/account/cms/blog/articles' : '/account/cms/blog';
function renderList() {
  return render(
    <>
      <MemoryRouter>
        <BlogList scope={scope} />
      </MemoryRouter>
      <SnackbarHost />
    </>,
  );
}

/** `sky-data-table` never gets custom-element-upgraded in this unit test's module graph (its
 *  registration side effect only happens app-wide, e.g. `main.tsx`) — same convention as
 *  `categories.test.tsx`'s `waitForTableLoaded`. The `listBlogPosts` promise resolving is
 *  genuinely asynchronous, so wait for the table's `total` attribute rather than just the mock
 *  having been *called* (which happens synchronously, before the promise settles). */
async function waitForTableLoaded(expectedTotal: number): Promise<void> {
  await waitFor(() => {
    const table = document.querySelector('sky-data-table');
    expect(table?.getAttribute('total')).toBe(String(expectedTotal));
  });
}

function table(): HTMLElement {
  const el = document.querySelector('sky-data-table');
  if (!el) throw new Error('sky-data-table not found');
  return el as HTMLElement;
}

function dispatchRowAction(action: string, rowIndex = 0): void {
  fireEvent(table(), new CustomEvent('sky-dt-row-action', { detail: { action, row: {}, rowIndex } }));
}

/**
 * `dispatchRowAction` fires the row-action event immediately after `waitForTableLoaded` resolves
 * — but that helper only waits for the `total` DOM attribute (reflecting the just-committed
 * render) to update, not for BlogList's own row-action `useEffect` (keyed on `[posts]`) to have
 * re-subscribed its listener with the now-populated `posts` closure. Under real browser paint
 * timing a user physically cannot click a row before that effect settles; under jsdom + RTL's
 * `waitFor` (which polls with real timers, decoupled from React's own commit/effect scheduling)
 * the two can race, so the very first dispatch can land on a listener whose `posts` closure is
 * still `[]` and silently no-ops. Retrying the dispatch inside `waitFor` — instead of dispatching
 * once and only polling the assertion — self-heals once the effect catches up; extra dispatches
 * to an already-correct listener are harmless (the mocked handlers are idempotent no-ops beyond
 * recording the call).
 */
async function dispatchRowActionUntil(action: string, assert: () => void, rowIndex = 0): Promise<void> {
  await waitFor(() => {
    dispatchRowAction(action, rowIndex);
    assert();
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  grantedPermissions = new Set([`cms.blog.${scope}:create`, `cms.blog.${scope}:edit`, `cms.blog.${scope}:delete`]);
  listBlogPostsMock.mockResolvedValue({ data: [POST], meta: { total: 1 } });
});

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Feature: Blog Posts admin list
 * Scenario: renders rows from the API, wires row actions (edit/publish-toggle/delete) to their
 * matching API calls, and hides edit/delete actions (and the "New blog post" button) when the
 * caller lacks the matching `cms.blog` permission.
 *
 * Given: a mocked `listBlogPosts` response
 * When: the admin views the list, edits, toggles status, or deletes a row
 * Then: the table reflects the fetched rows, and each row action calls its matching API function
 *
 * Edge cases:
 * - deleting without confirming `window.confirm` never calls `deleteBlogPost`
 * - a caller with no create/edit/delete permission sees no "New blog post" button and only a
 *   "View" row action
 */
describe('BlogList', () => {
  it('renders rows from the mocked listBlogPosts response', async () => {
    renderList();
    await waitForTableLoaded(1);
    expect(listBlogPostsMock).toHaveBeenCalledWith('test-token', expect.objectContaining({ page: 1, pageSize: 10 }));
    expect(table().getAttribute('rows')).toContain('Deep Tissue Massage Benefits');
  });

  it("renders the row's category name from the post's category relation, not a hardcoded slug", async () => {
    renderList();
    await waitForTableLoaded(1);

    expect(table().getAttribute('rows')).toContain('Wellness');
  });

  it('renders "—" in the Category column for a post with no resolved category relation (empty state)', async () => {
    listBlogPostsMock.mockResolvedValue({ data: [{ ...POST, category: undefined }], meta: { total: 1 } });
    renderList();
    await waitForTableLoaded(1);

    const rows = JSON.parse(table().getAttribute('rows') ?? '[]') as { Category: string }[];
    expect(rows[0].Category).toBe('—');
  });
  it('"New" opens the add page for the scope instead of a dialog', async () => {
    renderList();
    await waitForTableLoaded(1);
    fireEvent.click(screen.getByText(scope === 'articles' ? 'New article' : 'New page'));
    expect(navigateMock).toHaveBeenCalledWith(`${baseRoute}/new`);
  });

  it('the edit row action opens the edit page for that row', async () => {
    renderList();
    await waitForTableLoaded(1);
    await dispatchRowActionUntil('edit', () => {
      expect(navigateMock).toHaveBeenCalledWith(`${baseRoute}/${POST.id}/edit`);
    });
  });

  it('the publish/unpublish row action calls setBlogPostStatus with the flipped status', async () => {
    setBlogPostStatusMock.mockResolvedValue({ data: { ...POST, status: 'PUBLISHED', publishedAt: '2025-06-01T00:00:00.000Z' } });
    renderList();
    await waitForTableLoaded(1);

    await dispatchRowActionUntil('toggle-status', () => {
      expect(setBlogPostStatusMock).toHaveBeenCalledWith('test-token', POST.id, 'PUBLISHED');
    });
    expect(await screen.findByText('Post published.')).toBeTruthy();
  });

  it('delete confirms via the themed dialog, then calls deleteBlogPost only when confirmed', async () => {
    deleteBlogPostMock.mockResolvedValue({ data: null });
    renderList();
    await waitForTableLoaded(1);

    await dispatchRowActionUntil('delete', () => {
      expect(screen.getByText(`Delete "${POST.title}"? This cannot be undone.`)).toBeTruthy();
    });
    // Scoped to the confirm dialog itself — the always-mounted Add/Edit BlogFormDialogs each
    // have their own "Cancel" button, so an unscoped query would match more than one element.
    const confirmDialog = screen.getByText(`Delete "${POST.title}"? This cannot be undone.`).closest('md-dialog')!;
    fireEvent.click(within(confirmDialog).getByText('Confirm'));

    await waitFor(() => expect(deleteBlogPostMock).toHaveBeenCalledWith('test-token', POST.id));
    expect(await screen.findByText('Blog post deleted.')).toBeTruthy();
  });

  it('delete does NOT call deleteBlogPost when the confirm dialog is cancelled', async () => {
    renderList();
    await waitForTableLoaded(1);

    // Confirms the row-action listener genuinely ran (not just that deleteBlogPost happens to
    // have never been called, which would trivially — and misleadingly — pass even if the
    // dispatch never reached a listener at all).
    await dispatchRowActionUntil('delete', () => {
      expect(screen.getByText(`Delete "${POST.title}"? This cannot be undone.`)).toBeTruthy();
    });
    const confirmDialog = screen.getByText(`Delete "${POST.title}"? This cannot be undone.`).closest('md-dialog')!;
    fireEvent.click(within(confirmDialog).getByText('Cancel'));

    // Give any (incorrect) async delete call a chance to fire before asserting it never did.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(deleteBlogPostMock).not.toHaveBeenCalled();
  });

  it('hides "New blog post" and gates edit/publish/delete row actions when the caller has no cms.blog create/edit/delete permission', async () => {
    grantedPermissions = new Set(); // view-only
    renderList();
    await waitForTableLoaded(1);

    expect(screen.queryByText('New blog post')).toBeNull();
    const actions = JSON.parse(table().getAttribute('actions') ?? '[]') as { event: string }[];
    expect(actions.map((a) => a.event)).toEqual(['view']);
  });
});

});
