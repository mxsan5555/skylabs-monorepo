import { render, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VendorTherapists } from './vendor-therapists';

/**
 * Feature: the vendor's own Therapists table. Every therapist across the vendor's branches is
 * loaded once, so sorting and paging run in the page (same pattern as the showcase table).
 */

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const listMyTherapistsMock = vi.fn();
vi.mock('../../../../api/rbac/vendors', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/vendors')>('../../../../api/rbac/vendors');
  return {
    ...actual,
    listMyBranches: () => Promise.resolve({ data: [{ id: 'b1', name: 'Colaba' }] }),
    listMyTherapists: (...args: unknown[]) => listMyTherapistsMock(...args),
    listCategories: () => Promise.resolve({ data: [] }),
  };
});

const therapist = (id: string, personName: string, experienceYears: number) => ({
  id,
  personName,
  therapistType: 'Staff',
  specialization: 'Massage',
  specializationCategoryId: null,
  experienceYears,
  isActive: true,
});

const THERAPISTS = [therapist('t1', 'Meera', 5), therapist('t2', 'Asha', 12), therapist('t3', 'Zoya', 2)];

const table = () => document.querySelector('sky-data-table') as HTMLElement;
const names = () => (JSON.parse(table().getAttribute('rows') ?? '[]') as Record<string, string>[]).map((r) => r.Name);
const paramsChange = (detail: Record<string, unknown>) =>
  act(() => {
    table().dispatchEvent(new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 20, sortKey: '', sortDir: '', ...detail } }));
  });

beforeEach(() => {
  vi.clearAllMocks();
  listMyTherapistsMock.mockResolvedValue({ data: THERAPISTS });
});

describe('VendorTherapists sorting and paging', () => {
  it('marks every column sortable', async () => {
    render(<VendorTherapists />);
    await waitFor(() => expect(names()).toHaveLength(3));
    const columns = JSON.parse(table().getAttribute('columns') ?? '[]') as { sortable?: boolean }[];
    expect(columns.every((c) => c.sortable)).toBe(true);
  });

  it('sorts by name ascending and descending', async () => {
    render(<VendorTherapists />);
    await waitFor(() => expect(names()).toHaveLength(3));

    paramsChange({ sortKey: 'Name', sortDir: 'asc' });
    await waitFor(() => expect(names()).toEqual(['Asha', 'Meera', 'Zoya']));
    paramsChange({ sortKey: 'Name', sortDir: 'desc' });
    await waitFor(() => expect(names()).toEqual(['Zoya', 'Meera', 'Asha']));
  });

  it('sorts experience by number of years, not as text', async () => {
    render(<VendorTherapists />);
    await waitFor(() => expect(names()).toHaveLength(3));
    paramsChange({ sortKey: 'Experience', sortDir: 'asc' });
    await waitFor(() => expect(names()).toEqual(['Zoya', 'Meera', 'Asha']));
  });

  it('shows only the current page of a longer list and the rest on the next page', async () => {
    render(<VendorTherapists />);
    await waitFor(() => expect(names()).toHaveLength(3));

    paramsChange({ sortKey: 'Name', sortDir: 'asc', pageSize: 2 });
    await waitFor(() => expect(names()).toEqual(['Asha', 'Meera']));
    expect(table().getAttribute('total')).toBe('3');
    paramsChange({ sortKey: 'Name', sortDir: 'asc', pageSize: 2, page: 2 });
    await waitFor(() => expect(names()).toEqual(['Zoya']));
  });
});
