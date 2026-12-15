import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { CustomerDetailOrders } from './customer-detail-orders';

/** Feature: the Vendor column of a customer's order table is on by default (admin) and can be
 *  turned off for the vendor portal, where every order is the vendor's own. */

const listOrdersMock = vi.fn();
vi.mock('../../../../api/rbac/orders', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/orders')>('../../../../api/rbac/orders');
  return { ...actual, listOrders: (...args: unknown[]) => listOrdersMock(...args) };
});

const ORDER = {
  id: 'o1',
  vendorNameSnapshot: 'Calm Spa',
  branchNameSnapshot: 'Colaba',
  type: 'DEAL',
  items: [{ itemName: 'Massage' }],
  total: '500',
  status: 'CONFIRMED',
  payments: [],
  createdAt: '2026-01-01T00:00:00Z',
};

const columnKeys = () =>
  (JSON.parse(document.querySelector('sky-data-table')?.getAttribute('columns') ?? '[]') as { key: string }[]).map((c) => c.key);
const rows = () => JSON.parse(document.querySelector('sky-data-table')?.getAttribute('rows') ?? '[]') as Record<string, string>[];

describe('CustomerDetailOrders showVendor', () => {
  it('keeps the Vendor column by default', async () => {
    listOrdersMock.mockResolvedValue({ data: [ORDER], meta: { total: 1 } });
    render(<CustomerDetailOrders token="t" customerId="c1" onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(columnKeys()).toContain('Vendor');
    expect(rows()[0].Vendor).toBe('Calm Spa');
  });

  it('drops the Vendor column and cell when showVendor is false', async () => {
    listOrdersMock.mockResolvedValue({ data: [ORDER], meta: { total: 1 } });
    render(<CustomerDetailOrders token="t" customerId="c1" showVendor={false} onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(columnKeys()).not.toContain('Vendor');
    expect(rows()[0]).not.toHaveProperty('Vendor');
  });
});

describe('CustomerDetailOrders search', () => {
  it('is searchable and sends the typed search to listOrders', async () => {
    listOrdersMock.mockResolvedValue({ data: [ORDER], meta: { total: 1 } });
    render(<CustomerDetailOrders token="t" customerId="c1" onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(document.querySelector('sky-data-table')?.hasAttribute('searchable')).toBe(true);

    fireEvent(
      document.querySelector('sky-data-table') as Element,
      new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 10, search: 'massage', filter: '' } }),
    );
    await waitFor(() => expect(listOrdersMock).toHaveBeenLastCalledWith('t', expect.objectContaining({ customerId: 'c1', search: 'massage' })));
  });
});

describe('CustomerDetailOrders row action label', () => {
  const actionLabel = () =>
    (JSON.parse(document.querySelector('sky-data-table')?.getAttribute('actions') ?? '[]') as { label: string }[])[0]?.label;

  it('reads "View order" in the vendor view and calls onView', async () => {
    listOrdersMock.mockResolvedValue({ data: [ORDER], meta: { total: 1 } });
    const onView = vi.fn();
    render(<CustomerDetailOrders token="t" customerId="c1" showVendor={false} vendorView onView={onView} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(actionLabel()).toBe('View order');

    fireEvent(
      document.querySelector('sky-data-table') as Element,
      new CustomEvent('sky-dt-row-action', { detail: { action: 'view', row: rows()[0] } }),
    );
    await waitFor(() => expect(onView).toHaveBeenCalledTimes(1));
  });

  it('keeps "View" outside the vendor view', async () => {
    listOrdersMock.mockResolvedValue({ data: [ORDER], meta: { total: 1 } });
    render(<CustomerDetailOrders token="t" customerId="c1" onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(actionLabel()).toBe('View');
  });
});

describe('CustomerDetailOrders amount scoping', () => {
  it('a vendor sees the sum of their own items, staff see the order total', async () => {
    const order = { ...ORDER, total: '5000', items: [{ itemName: 'Massage', lineTotal: '500' }] };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    const { unmount } = render(<CustomerDetailOrders token="t" customerId="c1" showVendor={false} vendorView onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(rows()[0].Amount).toContain('500');
    expect(rows()[0].Amount).not.toContain('5,000');
    unmount();

    render(<CustomerDetailOrders token="t" customerId="c1" onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(rows()[0].Amount).toContain('5,000');
  });
});

describe('CustomerDetailOrders vendorView status', () => {
  const ent = (entitlementStatus: string) => ({ entitlementStatus });
  const withEnts = (status: string, ents: string[]) => ({ ...ORDER, status, items: [{ itemName: 'Massage', purchaseEntitlements: ents.map(ent) }] });

  it('shows Completed when every voucher is used even though the order is still CONFIRMED', async () => {
    listOrdersMock.mockResolvedValue({ data: [withEnts('CONFIRMED', ['COMPLETED', 'COMPLETED'])], meta: { total: 1 } });
    render(<CustomerDetailOrders token="t" customerId="c1" showVendor={false} vendorView onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(rows()[0]['Order Status']).toBe('Completed');
  });

  it('shows In progress for a partly used order and Pending for an untouched one', async () => {
    listOrdersMock.mockResolvedValue({ data: [withEnts('CONFIRMED', ['COMPLETED', 'ACTIVE']), withEnts('CONFIRMED', ['ACTIVE'])], meta: { total: 2 } });
    render(<CustomerDetailOrders token="t" customerId="c1" showVendor={false} vendorView onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(rows().map((r) => r['Order Status'])).toEqual(['In progress', 'Pending']);
  });

  it('keeps the order status for staff (no vendorView)', async () => {
    listOrdersMock.mockResolvedValue({ data: [withEnts('CONFIRMED', ['COMPLETED'])], meta: { total: 1 } });
    render(<CustomerDetailOrders token="t" customerId="c1" onView={vi.fn()} />);
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(rows()[0]['Order Status']).toBe('CONFIRMED');
  });
});
