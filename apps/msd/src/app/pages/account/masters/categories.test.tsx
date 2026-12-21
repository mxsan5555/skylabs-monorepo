import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Category } from '../../../../api/rbac/categories';
import { CategoryManagement } from './categories';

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

const listCategoriesMock = vi.fn();

vi.mock('../../../../api/rbac/categories', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/categories')>('../../../../api/rbac/categories');
  return { ...actual, listCategories: (...args: unknown[]) => listCategoriesMock(...args) };
});

const TOP_CATEGORY: Category = {
  id: 'cat-1',
  name: 'Massage',
  slug: 'massage',
  parentId: null,
  sortOrder: 1,
  type: 'SERVICE',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  _count: { children: 2 },
};

beforeEach(() => {
  vi.clearAllMocks();
  grantedPermissions = new Set(['masters.categories:create', 'masters.categories:edit', 'masters.categories:delete']);
  listCategoriesMock.mockResolvedValue({ data: [TOP_CATEGORY], meta: { total: 1 } });
});

/** `sky-data-table` is never registered as a real custom element in this unit test's module graph,
 *  so it stays a plain `HTMLElement` and React sets every prop as a string attribute. Wait for the
 *  table's `total` attribute rather than just the mock having been called. */
async function waitForTableLoaded(expectedTotal: number): Promise<void> {
  await waitFor(() => {
    const table = document.querySelector('sky-data-table');
    expect(table?.getAttribute('total')).toBe(String(expectedTotal));
  });
}

const renderList = (scope: 'top' | 'sub') =>
  render(
    <MemoryRouter>
      <CategoryManagement scope={scope} />
    </MemoryRouter>,
  );

/**
 * Feature: Category and Sub Category lists — Add / Edit open their own page
 * Given: the Categories (`scope="top"`) or Sub Categories (`scope="sub"`) list
 * When: the admin clicks Add, or Edit on a row
 * Then: the app navigates to that scope's `/new` or `/:id/edit` page instead of opening a dialog
 */
describe('CategoryManagement — add and edit pages', () => {
  it.each([
    ['top', 'Add category', '/account/masters/categories'],
    ['sub', 'Add subcategory', '/account/masters/sub-categories'],
  ] as const)('scope="%s": "%s" opens %s/new', async (scope, label, base) => {
    renderList(scope);
    await waitForTableLoaded(1);
    fireEvent.click(screen.getByText(label));
    expect(navigateMock).toHaveBeenCalledWith(`${base}/new`);
  });

  it.each([
    ['top', '/account/masters/categories'],
    ['sub', '/account/masters/sub-categories'],
  ] as const)('scope="%s": the edit row action opens %s/:id/edit', async (scope, base) => {
    renderList(scope);
    await waitForTableLoaded(1);
    const table = document.querySelector('sky-data-table') as HTMLElement;
    await waitFor(() => {
      fireEvent(table, new CustomEvent('sky-dt-row-action', { detail: { action: 'edit', row: {}, rowIndex: 0 } }));
      expect(navigateMock).toHaveBeenCalledWith(`${base}/cat-1/edit`);
    });
  });

  it('hides the add button and every row action without the create / edit / delete permissions', async () => {
    grantedPermissions = new Set();
    renderList('top');
    await waitForTableLoaded(1);
    expect(screen.queryByText('Add category')).toBeNull();
    const actions = JSON.parse(document.querySelector('sky-data-table')?.getAttribute('actions') ?? '[]') as unknown[];
    expect(actions).toEqual([]);
  });
});
