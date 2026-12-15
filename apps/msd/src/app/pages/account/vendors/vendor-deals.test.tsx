import { render, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Deal } from '../../../../api/rbac/vendors';
import { VendorDeals } from './vendor-deals';

/**
 * Feature: the vendor's own Deals table. Search (title / branch / category) and the status
 * filter run client-side over the loaded list; the total follows the filtered list.
 */

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const listAllMock = vi.fn();
vi.mock('../../../../api/rbac/vendors', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/vendors')>('../../../../api/rbac/vendors');
  return {
    ...actual,
    dealApi: () => ({ listAll: (...args: unknown[]) => listAllMock(...args), setStatus: vi.fn() }),
    listMyBranches: () => Promise.resolve({ data: [{ id: 'b1' }] }),
  };
});

const deal = (id: string, title: string, status: string, branch: string, category: string) =>
  ({ id, title, status, branchId: 'b1', branch: { name: branch, city: 'Pune' }, category: { id: 'c', name: category }, packages: [] }) as unknown as Deal;

const DEALS = [
  deal('d1', 'Deep Tissue', 'ACTIVE', 'Lower Parel', 'Massage'),
  deal('d2', 'Foot Reflexology', 'DRAFT', 'Colaba', 'Reflexology'),
  deal('d3', 'Aroma Relax', 'ACTIVE', 'Colaba', 'Massage'),
];

const table = () => document.querySelector('sky-data-table') as HTMLElement;
const titles = () => (JSON.parse(table().getAttribute('rows') ?? '[]') as Record<string, string>[]).map((r) => r.Deal);
const paramsChange = (detail: Record<string, unknown>) =>
  act(() => {
    table().dispatchEvent(
      new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 20, sortKey: '', sortDir: '', search: '', filter: '', ...detail } }),
    );
  });

beforeEach(() => {
  vi.clearAllMocks();
  listAllMock.mockResolvedValue({ data: DEALS });
});

describe('VendorDeals search and filter', () => {
  it('is searchable with a status filter', async () => {
    render(<MemoryRouter><VendorDeals /></MemoryRouter>);
    await waitFor(() => expect(titles()).toHaveLength(3));
    expect(table().hasAttribute('searchable')).toBe(true);
    expect(table().hasAttribute('selectable')).toBe(true); // checkboxes + select-all, as in the showcase
    expect(JSON.parse(table().getAttribute('filter-options') ?? '[]').map((o: { value: string }) => o.value)).toEqual(['', 'ACTIVE', 'DRAFT', 'INACTIVE', 'EXPIRED']);
  });

  it('searches title, branch and category, and total follows the matches', async () => {
    render(<MemoryRouter><VendorDeals /></MemoryRouter>);
    await waitFor(() => expect(titles()).toHaveLength(3));

    paramsChange({ search: 'colaba' });
    await waitFor(() => expect(titles()).toEqual(['Foot Reflexology', 'Aroma Relax']));
    expect(table().getAttribute('total')).toBe('2');

    paramsChange({ search: 'reflexology' });
    await waitFor(() => expect(titles()).toEqual(['Foot Reflexology']));
  });

  it('filters by status and combines it with search', async () => {
    render(<MemoryRouter><VendorDeals /></MemoryRouter>);
    await waitFor(() => expect(titles()).toHaveLength(3));

    paramsChange({ filter: 'ACTIVE' });
    await waitFor(() => expect(titles()).toEqual(['Deep Tissue', 'Aroma Relax']));

    paramsChange({ filter: 'ACTIVE', search: 'colaba' });
    await waitFor(() => expect(titles()).toEqual(['Aroma Relax']));
  });
});

describe('VendorDeals sorting', () => {
  it('marks Deal, Branch, Packages and Status sortable but not Price', async () => {
    render(<MemoryRouter><VendorDeals /></MemoryRouter>);
    await waitFor(() => expect(titles()).toHaveLength(3));
    const columns = JSON.parse(table().getAttribute('columns') ?? '[]') as { key: string; sortable?: boolean }[];
    expect(columns.filter((c) => c.sortable).map((c) => c.key)).toEqual(['Deal', 'Branch', 'Packages', 'Status']);
  });

  it('sorts the whole list ascending and descending, and keeps search applied', async () => {
    render(<MemoryRouter><VendorDeals /></MemoryRouter>);
    await waitFor(() => expect(titles()).toHaveLength(3));

    paramsChange({ sortKey: 'Deal', sortDir: 'asc' });
    await waitFor(() => expect(titles()).toEqual(['Aroma Relax', 'Deep Tissue', 'Foot Reflexology']));

    paramsChange({ sortKey: 'Deal', sortDir: 'desc' });
    await waitFor(() => expect(titles()).toEqual(['Foot Reflexology', 'Deep Tissue', 'Aroma Relax']));

    paramsChange({ sortKey: 'Deal', sortDir: 'asc', search: 'colaba' });
    await waitFor(() => expect(titles()).toEqual(['Aroma Relax', 'Foot Reflexology']));
  });

  it('sorts before paging, so page 1 holds the true first rows', async () => {
    render(<MemoryRouter><VendorDeals /></MemoryRouter>);
    await waitFor(() => expect(titles()).toHaveLength(3));

    paramsChange({ sortKey: 'Deal', sortDir: 'desc', pageSize: 1 });
    await waitFor(() => expect(titles()).toEqual(['Foot Reflexology']));
    paramsChange({ sortKey: 'Deal', sortDir: 'desc', pageSize: 1, page: 2 });
    await waitFor(() => expect(titles()).toEqual(['Deep Tissue']));
  });
});
