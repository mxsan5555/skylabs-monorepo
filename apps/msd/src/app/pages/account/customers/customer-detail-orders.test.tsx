import { render, waitFor } from '@testing-library/react';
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
