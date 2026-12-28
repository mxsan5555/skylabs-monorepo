import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Category, VendorProduct } from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import { VendorProducts } from './vendor-products';

/**
 * Feature: the vendor's own Products table (`/account/vendor-products`).
 * Scenarios: search/status filter and paging go to the server; Edit opens its dialog on the
 * first click; Delete asks first (Yes / No) and reports the result in a snackbar.
 */

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));
vi.mock('../../../components/media-uploader', () => ({ MediaUploader: () => null }));

const CATEGORY = { id: 'c1', name: 'Skincare', parentId: null } as unknown as Category;

const listMyProductsMock = vi.fn();
const deleteMyProductMock = vi.fn();
const updateMyProductMock = vi.fn();
vi.mock('../../../../api/rbac/vendors', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/vendors')>('../../../../api/rbac/vendors');
  return {
    ...actual,
    getMyVendor: () => Promise.resolve({ data: { id: 'v1' } }),
    listCategories: () => Promise.resolve({ data: [CATEGORY] }),
    listMyProducts: (...args: unknown[]) => listMyProductsMock(...args),
    deleteMyProduct: (...args: unknown[]) => deleteMyProductMock(...args),
    updateMyProduct: (...args: unknown[]) => updateMyProductMock(...args),
  };
});

const PRODUCT: VendorProduct = {
  id: 'p1',
  vendorId: 'v1',
  name: 'Face Cream',
  slug: 'face-cream',
  brand: 'GlowCo',
  categoryId: 'c1',
  subcategoryId: null,
  price: '499.00',
  isNew: false,
  isFeatured: false,
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  category: { id: 'c1', name: 'Skincare' },
};

const table = () => document.querySelector('sky-data-table') as HTMLElement;
const rows = () => JSON.parse(table().getAttribute('rows') ?? '[]') as Record<string, string>[];
const paramsChange = (detail: Record<string, unknown>) =>
  act(() => {
    table().dispatchEvent(
      new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 20, sortKey: '', sortDir: '', search: '', filter: '', ...detail } }),
    );
  });
// Let the effect that re-binds the row listener to the loaded rows flush before acting.
const rowAction = async (action: string) => {
  await act(() => Promise.resolve());
  fireEvent(table(), new CustomEvent('sky-dt-row-action', { detail: { action, rowIndex: 0 } }));
};

function renderPage() {
  return render(
    <>
      <VendorProducts />
      <SnackbarHost />
    </>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  listMyProductsMock.mockResolvedValue({ data: [PRODUCT], meta: { total: 41 } });
});

describe('VendorProducts', () => {
  it('lists one server page and uses meta.total, not the row count', async () => {
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(listMyProductsMock).toHaveBeenCalledWith('tok', { page: 1, pageSize: 20, search: undefined, status: undefined });
    expect(table().getAttribute('total')).toBe('41');
    expect(table().hasAttribute('searchable')).toBe(true);
    expect(table().hasAttribute('selectable')).toBe(true); // checkboxes + select-all, as in the showcase
    expect(JSON.parse(table().getAttribute('filter-options') ?? '[]').map((o: { value: string }) => o.value)).toEqual(['', 'active', 'inactive']);
  });

  it('sends search, status filter and page changes to the server', async () => {
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    paramsChange({ search: 'cream', filter: 'inactive' });
    await waitFor(() => expect(listMyProductsMock).toHaveBeenLastCalledWith('tok', { page: 1, pageSize: 20, search: 'cream', status: 'inactive' }));
    paramsChange({ page: 3, search: 'cream', filter: 'inactive' });
    await waitFor(() => expect(listMyProductsMock).toHaveBeenLastCalledWith('tok', expect.objectContaining({ page: 3 })));
  });

  it('opens the edit dialog on the first Edit click', async () => {
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    await rowAction('edit');
    await waitFor(() => {
      const dialog = Array.from(document.querySelectorAll('md-dialog')).find((d) => d.textContent?.includes('Edit product'));
      expect(dialog).toBeTruthy();
      expect((dialog as unknown as { open: boolean }).open).toBe(true);
    });
  });

  it('marks Delete as a danger action', async () => {
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    const actions = JSON.parse(table().getAttribute('actions') ?? '[]') as { event: string; variant?: string }[];
    expect(actions.find((a) => a.event === 'delete')?.variant).toBe('danger');
  });

  it('Delete asks "Delete \'<name>\'? This can be undone." and only deletes after Yes', async () => {
    deleteMyProductMock.mockResolvedValue({ data: null });
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    await rowAction('delete');
    expect(await screen.findByText("Delete 'Face Cream'? This can be undone.")).toBeTruthy();
    expect(deleteMyProductMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Yes'));
    await waitFor(() => expect(deleteMyProductMock).toHaveBeenCalledWith('tok', 'p1'));
    await waitFor(() => expect(document.querySelector('sky-snackbar')?.textContent).toContain("'Face Cream' was deleted."));
    await waitFor(() => expect(listMyProductsMock).toHaveBeenCalledTimes(2));
  });

  it('No cancels the delete without calling the API', async () => {
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    await rowAction('delete');
    fireEvent.click(await screen.findByText('No'));
    await waitFor(() => expect(deleteMyProductMock).not.toHaveBeenCalled());
    expect(listMyProductsMock).toHaveBeenCalledTimes(1);
  });

  // Text fields cannot be driven here, so a real edit is the "New" checkbox (an `md-checkbox`).
  const openEditDialog = async () => {
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    await rowAction('edit');
    await waitFor(() => expect(editDialog()).toBeTruthy());
  };
  const editDialog = () => Array.from(document.querySelectorAll<HTMLElement>('md-dialog')).find((d) => d.textContent?.includes('Edit product'));
  const newCheckbox = () => (editDialog() as HTMLElement).querySelector('md-checkbox[aria-label="New"]') as HTMLElement;
  const toggleNew = () => {
    const box = newCheckbox() as HTMLElement & { checked: boolean };
    box.checked = !box.checked;
    fireEvent.change(box);
  };
  const clickSave = () =>
    fireEvent.click(
      Array.from(editDialog()?.querySelectorAll('md-filled-button') ?? []).find((b) => b.textContent?.trim() === 'Save') as HTMLElement,
    );
  const snackbarText = () => document.querySelector('sky-snackbar')?.textContent ?? '';

  it('Save with nothing edited makes no API call and shows no success message', async () => {
    await openEditDialog();
    clickSave();
    await waitFor(() => expect(snackbarText()).toContain('No changes to save.'));
    expect(updateMyProductMock).not.toHaveBeenCalled();
    expect(snackbarText()).not.toContain('Product updated.');
  });

  it('a field changed and put back before saving counts as unchanged', async () => {
    await openEditDialog();
    toggleNew();
    toggleNew();
    clickSave();
    await waitFor(() => expect(snackbarText()).toContain('No changes to save.'));
    expect(updateMyProductMock).not.toHaveBeenCalled();
  });

  it('a real change saves and shows the success message', async () => {
    updateMyProductMock.mockResolvedValue({ data: { ...PRODUCT, isNew: true } });
    await openEditDialog();
    toggleNew();
    clickSave();
    await waitFor(() => expect(updateMyProductMock).toHaveBeenCalledWith('tok', 'p1', expect.objectContaining({ isNew: true })));
    await waitFor(() => expect(snackbarText()).toContain('Product updated.'));
  });

  it('shows an error snackbar when the delete fails', async () => {
    deleteMyProductMock.mockRejectedValue(new ApiRequestError('CONFLICT', 'Product has orders', 409));
    renderPage();
    await waitFor(() => expect(rows()).toHaveLength(1));
    await rowAction('delete');
    fireEvent.click(await screen.findByText('Yes'));
    await waitFor(() => expect(document.querySelector('sky-snackbar')?.textContent).toContain('Product has orders'));
  });
});
