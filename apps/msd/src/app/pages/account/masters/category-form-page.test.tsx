import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ApiRequestError } from '../../../../api/rbac/client';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import { CategoryFormPage } from './category-form-page';

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'test-token' }) }));

const apiMock = vi.hoisted(() => ({ getCategory: vi.fn(), listCategories: vi.fn(), createCategory: vi.fn(), updateCategory: vi.fn() }));
vi.mock('../../../../api/rbac/categories', () => apiMock);

// `MediaUploader` hits the media API on its own — mocked the same way `media-uploader.test.tsx` does.
vi.mock('../../../../api/media', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/media')>('../../../../api/media');
  return { ...actual, uploadImage: vi.fn(), deleteImage: vi.fn(), reorderImages: vi.fn(), setPrimaryImage: vi.fn(), uploadVideo: vi.fn(), deleteVideo: vi.fn() };
});

// Text fields cannot be driven under jsdom, so the tests that submit an unedited form switch the
// "nothing changed" guard off here; the test about the guard itself turns it on.
const guard = vi.hoisted(() => ({ on: false }));
vi.mock('../../../../utils/dirty', async (orig) =>
  (await import('../../../../utils/dirty-test-support')).withGuardToggle(await orig(), guard),
);

const TOP_CATEGORY = {
  id: 'cat-1',
  name: 'Massage',
  slug: 'massage',
  parentId: null,
  sortOrder: 1,
  type: 'SERVICE',
  isActive: true,
  mediaImages: [],
};
const SUB_CATEGORY = { ...TOP_CATEGORY, id: 'sub-1', name: 'Swedish', slug: 'swedish', parentId: 'cat-1', type: undefined };

function renderAt(path: string, scope: 'top' | 'sub') {
  const base = scope === 'top' ? '/account/masters/categories' : '/account/masters/sub-categories';
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={`${base}/new`} element={<CategoryFormPage scope={scope} />} />
        <Route path={`${base}/:id/edit`} element={<CategoryFormPage scope={scope} />} />
      </Routes>
      <SnackbarHost />
    </MemoryRouter>,
  );
}

const clickSave = () => fireEvent.click(screen.getByText('Save'));

/** The `md-outlined-select`s on the page: the Type select (top) or
 *  the Parent category select (sub). */
const selects = () => Array.from(document.querySelectorAll('md-outlined-select'));

beforeEach(() => {
  vi.clearAllMocks();
  guard.on = false;
  apiMock.getCategory.mockImplementation((_t: string, id: string) => Promise.resolve({ data: id === 'sub-1' ? SUB_CATEGORY : TOP_CATEGORY }));
  apiMock.listCategories.mockResolvedValue({ data: [TOP_CATEGORY] });
});

describe('CategoryFormPage — Type selector (top-level only)', () => {
  it('scope="top" offers exactly Service / Product / Therapy, with no blank choice', async () => {
    renderAt('/account/masters/categories/new', 'top');
    expect(selects()).toHaveLength(1);
    const labels = Array.from(selects()[0].querySelectorAll('md-select-option')).map((o) => o.textContent?.trim());
    expect(labels).toEqual(['Service', 'Product', 'Therapy']);
  });

  it('scope="sub" shows an "inherited from parent" message and only the flat Parent category picker', async () => {
    renderAt('/account/masters/sub-categories/new', 'sub');
    expect(screen.getByText('Type is inherited from the parent category.')).toBeTruthy();
    await waitFor(() => expect(selects()).toHaveLength(1));
    const options = Array.from(selects()[0].querySelectorAll('md-select-option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['Massage']);
    expect(apiMock.listCategories).toHaveBeenCalledWith('test-token', { scope: 'top', pageSize: 100 });
  });
});

describe('CategoryFormPage — add and edit', () => {
  it('opens an empty form to add a category and asks for the required fields', async () => {
    renderAt('/account/masters/categories/new', 'top');
    expect(screen.getByRole('heading', { level: 1, name: 'Add category' })).toBeTruthy();
    expect(apiMock.getCategory).not.toHaveBeenCalled();
    clickSave();
    expect(await screen.findByText('Name and slug are required.')).toBeTruthy();
    expect(apiMock.createCategory).not.toHaveBeenCalled();
  });

  it('loads the saved category to edit and saves it through updateCategory, then returns to the list', async () => {
    apiMock.updateCategory.mockResolvedValue({ data: TOP_CATEGORY });
    renderAt('/account/masters/categories/cat-1/edit', 'top');
    expect(await screen.findByRole('heading', { level: 1, name: 'Edit category' })).toBeTruthy();
    expect(apiMock.getCategory).toHaveBeenCalledWith('test-token', 'cat-1');
    clickSave();
    await waitFor(() => expect(apiMock.updateCategory).toHaveBeenCalledOnce());
    const [token, id, payload] = apiMock.updateCategory.mock.calls[0];
    expect(token).toBe('test-token');
    expect(id).toBe('cat-1');
    expect(payload).toEqual(expect.objectContaining({ name: 'Massage', slug: 'massage', type: 'SERVICE' }));
    expect(await screen.findByText('Saved.')).toBeTruthy();
    expect(navigateMock).toHaveBeenCalledWith('/account/masters/categories');
  });

  it('a subcategory is saved without a type and returns to the Sub Categories list', async () => {
    apiMock.updateCategory.mockResolvedValue({ data: SUB_CATEGORY });
    renderAt('/account/masters/sub-categories/sub-1/edit', 'sub');
    await screen.findByRole('heading', { level: 1, name: 'Edit subcategory' });
    clickSave();
    await waitFor(() => expect(apiMock.updateCategory).toHaveBeenCalledOnce());
    expect(apiMock.updateCategory.mock.calls[0][2]).toEqual(expect.objectContaining({ parentId: 'cat-1', type: undefined }));
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/account/masters/sub-categories'));
  });

  it('saving an edited category with nothing changed makes no API call and shows no "Saved." message', async () => {
    guard.on = true;
    renderAt('/account/masters/categories/cat-1/edit', 'top');
    await screen.findByRole('heading', { level: 1, name: 'Edit category' });
    clickSave();
    expect(await screen.findByText('No changes to save.')).toBeTruthy();
    expect(apiMock.updateCategory).not.toHaveBeenCalled();
    expect(screen.queryByText('Saved.')).toBeNull();
  });

  it('shows a slug-taken 422 under the form with the fix-the-fields message', async () => {
    apiMock.updateCategory.mockRejectedValue(
      new ApiRequestError('VALIDATION_ERROR', 'Validation failed', 422, { fieldErrors: { slug: ['A category with this slug already exists.'] } }),
    );
    renderAt('/account/masters/categories/cat-1/edit', 'top');
    await screen.findByRole('heading', { level: 1, name: 'Edit category' });
    clickSave();
    expect(await screen.findByText('Fix the highlighted fields and try again.')).toBeTruthy();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('a new category asks to save first before adding images', async () => {
    renderAt('/account/masters/categories/new', 'top');
    expect(screen.getByText('Save the category first, then add its images.')).toBeTruthy();
  });

  it('shows the load error instead of a form', async () => {
    apiMock.getCategory.mockRejectedValue(new Error('boom'));
    renderAt('/account/masters/categories/cat-1/edit', 'top');
    expect((await screen.findByRole('alert')).textContent).toBe('Could not load the category.');
  });
});
