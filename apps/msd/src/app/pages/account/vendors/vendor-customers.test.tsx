import { act, render, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ApiRequestError } from '../../../../api/rbac/client';
import type { CustomerRow } from '../../../../api/rbac/vendors';
import { VendorCustomers } from './vendor-customers';

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

// vi.mock calls are hoisted above the imports.
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const listMyCustomersMock = vi.fn();
const listVendorCustomersForAdminMock = vi.fn();
vi.mock('../../../../api/rbac/vendors', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/vendors')>('../../../../api/rbac/vendors');
  return {
    ...actual,
    listMyCustomers: (...args: unknown[]) => listMyCustomersMock(...args),
    listVendorCustomersForAdmin: (...args: unknown[]) => listVendorCustomersForAdminMock(...args),
  };
});

/**
 * Feature: the member's own Customers screen (D19, P4-16): name, city, order count, last order
 * date; phone and email only while the customer has an open order, otherwise a hidden note.
 */
const OPEN: CustomerRow = {
  id: 'c1',
  name: 'Asha',
  city: 'Pune',
  orderCount: 2,
  lastActivityAt: '2026-10-05T00:00:00.000Z',
  hasOpenOrder: true,
  phone: '+919800000001',
  email: 'asha@example.com',
};
const CLOSED: CustomerRow = { ...OPEN, id: 'c2', name: 'Ravi', city: null, hasOpenOrder: false, phone: null, email: null };

const tableRows = () => JSON.parse(document.querySelector('sky-data-table')?.getAttribute('rows') ?? '[]') as Record<string, unknown>[];

beforeEach(() => {
  vi.clearAllMocks();
  listMyCustomersMock.mockResolvedValue({ data: [OPEN, CLOSED], meta: { total: 2 } });
});

describe('VendorCustomers', () => {
  it('shows City and the contact details of a customer with an open order', async () => {
    render(<MemoryRouter><VendorCustomers /></MemoryRouter>);
    await waitFor(() => expect(tableRows()).toHaveLength(2));
    const columns = JSON.parse(document.querySelector('sky-data-table')?.getAttribute('columns') ?? '[]') as { label: string }[];
    expect(columns.map((c) => c.label)).toEqual(['Name', 'City', 'Orders', 'Last Order', 'Contact']);
    expect(tableRows()[0]).toMatchObject({ Name: 'Asha', City: 'Pune', Contact: '+919800000001', ContactEmail: 'asha@example.com', Orders: 2 });
  });

  it('says contact details are hidden until an order is open, and shows a dash for a missing city', async () => {
    render(<MemoryRouter><VendorCustomers /></MemoryRouter>);
    await waitFor(() => expect(tableRows()).toHaveLength(2));
    expect(tableRows()[1]).toMatchObject({
      Name: 'Ravi',
      City: '—',
      Contact: 'Hidden until an order is open',
      ContactEmail: '',
    });
  });
});

describe('VendorCustomers view, error and empty states', () => {
  const rowAction = (row: Record<string, unknown>) =>
    act(() => {
      document.querySelector('sky-data-table')?.dispatchEvent(new CustomEvent('sky-dt-row-action', { detail: { action: 'view-customer', row } }));
    });

  it('opens the member-only customer page from View', async () => {
    render(<MemoryRouter><VendorCustomers /></MemoryRouter>);
    await waitFor(() => expect(tableRows()).toHaveLength(2));
    rowAction({ __customerId: 'c1' });
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-customers/c1');
  });

  it('opens the admin customer page from View when staff look at a member', async () => {
    listVendorCustomersForAdminMock.mockResolvedValue({ data: [OPEN], meta: { total: 1 } });
    render(<MemoryRouter><VendorCustomers vendorId="m1" /></MemoryRouter>);
    await waitFor(() => expect(tableRows()).toHaveLength(1));
    rowAction({ __customerId: 'c1' });
    expect(navigateMock).toHaveBeenCalledWith('/account/customers/c1');
  });

  it('shows only the error, not an empty table, when loading fails', async () => {
    listMyCustomersMock.mockRejectedValue(new ApiRequestError('SERVER', 'Boom', 500));
    const { findByRole } = render(<MemoryRouter><VendorCustomers /></MemoryRouter>);
    expect((await findByRole('alert')).textContent).toBe('Boom');
    expect(document.querySelector('sky-data-table')).toBeNull();
  });

  it('shows "No customers yet" instead of an empty table when there are none and no search', async () => {
    listMyCustomersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    const { findByRole } = render(<MemoryRouter><VendorCustomers /></MemoryRouter>);
    expect((await findByRole('status')).textContent).toContain('No customers yet');
    expect(document.querySelector('sky-data-table')).toBeNull();
  });

  it('keeps the table (and its search box) when a search finds nothing', async () => {
    render(<MemoryRouter><VendorCustomers /></MemoryRouter>);
    await waitFor(() => expect(tableRows()).toHaveLength(2));
    listMyCustomersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    act(() => {
      document.querySelector('sky-data-table')?.dispatchEvent(
        new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 20, sortKey: '', sortDir: '', search: 'zzz', filter: '' } }),
      );
    });
    await waitFor(() => expect(tableRows()).toHaveLength(0));
    expect(document.querySelector('sky-data-table')).not.toBeNull();
  });
});

describe('VendorCustomers search', () => {
  it('sends the table search to the server and returns to page 1', async () => {
    render(<MemoryRouter><VendorCustomers /></MemoryRouter>);
    await waitFor(() => expect(tableRows()).toHaveLength(2));
    expect(document.querySelector('sky-data-table')?.hasAttribute('searchable')).toBe(true);
    expect(listMyCustomersMock).toHaveBeenLastCalledWith('tok', { page: 1, pageSize: 20, search: undefined });

    act(() => {
      document.querySelector('sky-data-table')?.dispatchEvent(
        new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 20, sortKey: '', sortDir: '', search: 'asha', filter: '' } }),
      );
    });
    await waitFor(() => expect(listMyCustomersMock).toHaveBeenLastCalledWith('tok', { page: 1, pageSize: 20, search: 'asha' }));
  });
});

/** P10-49: staff open the same table as the member page's Customers tab, through the staff route,
 *  with contact details (D12) and without the page header of the member's own screen. */
describe('VendorCustomers for staff (vendorId given)', () => {
  it('uses the staff route, shows contact details even without an open order, and renders no page heading', async () => {
    listVendorCustomersForAdminMock.mockResolvedValue({
      data: [{ ...CLOSED, phone: '+919800000002', email: 'ravi@example.com' }],
      meta: { total: 1 },
    });
    render(<MemoryRouter><VendorCustomers vendorId="m1" /></MemoryRouter>);
    await waitFor(() => expect(tableRows()).toHaveLength(1));
    expect(listVendorCustomersForAdminMock).toHaveBeenCalledWith('tok', 'm1', { page: 1, pageSize: 20 });
    expect(listMyCustomersMock).not.toHaveBeenCalled();
    expect(tableRows()[0]).toMatchObject({ Contact: '+919800000002', ContactEmail: 'ravi@example.com' });
    expect(document.querySelector('h1')).toBeNull();
  });
});
