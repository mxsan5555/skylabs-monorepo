import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BreadcrumbProvider } from '../../../admin/breadcrumb-context';
import { FulfilmentHistoryPage } from './fulfilment-history-page';
import { ApiRequestError } from '../../../../api/rbac/client';

/**
 * Feature: history behind the vendor Orders page's Service Scanned / Product Delivered tiles
 * Scenario: `/account/vendor-orders/history/:type` lists those vouchers (searchable, paginated)
 * with their dates, and each row opens its order.
 */

const LONG = { timeout: 5000 };

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const listHistoryMock = vi.fn();
vi.mock('../../../../api/rbac/vouchers', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/vouchers')>('../../../../api/rbac/vouchers');
  return { ...actual, listFulfilmentHistory: (...args: unknown[]) => listHistoryMock(...args) };
});

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

const SERVICE_ROW = {
  id: 'e1',
  voucherCode: 'MSD-DL-256A',
  itemName: 'Thai Massage',
  kind: 'DEAL',
  fulfilmentKind: 'SERVICE_SESSION',
  entitlementStatus: 'COMPLETED',
  customerName: 'Priya',
  customerPhone: '+919876543210',
  orderId: 'order-1',
  scannedAt: '2026-12-01T10:00:00.000Z',
  completedAt: '2026-12-01T11:00:00.000Z',
  shippedAt: null,
};

const PRODUCT_ROW = {
  ...SERVICE_ROW,
  id: 'e2',
  itemName: 'Argan Oil',
  kind: 'PRODUCT',
  fulfilmentKind: 'PRODUCT_SHIPPED',
  customerName: null,
  orderId: 'order-2',
  scannedAt: null,
  shippedAt: '2026-12-02T09:00:00.000Z',
};

function renderAt(path: string) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/account/vendor-orders/history/:type" element={<FulfilmentHistoryPage />} />
        </Routes>
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}

const table = () => document.querySelector('sky-data-table') as Element;
const attr = (name: string) => (table() as HTMLElement & Record<string, unknown>)[name] ?? table().getAttribute(name);
const tableRows = () => JSON.parse(String(attr('rows') ?? '[]')) as Record<string, string>[];

beforeEach(() => {
  vi.clearAllMocks();
});

describe('FulfilmentHistoryPage', () => {
  it('lists scanned services with their status and loads the services history', async () => {
    listHistoryMock.mockResolvedValue({ data: [SERVICE_ROW], meta: { total: 1 } });
    renderAt('/account/vendor-orders/history/services');

    expect(await screen.findByRole('heading', { level: 1, name: 'Services scanned' }, LONG)).toBeTruthy();
    await waitFor(() => expect(tableRows()).toHaveLength(1), LONG);
    expect(listHistoryMock).toHaveBeenCalledWith('tok', expect.objectContaining({ type: 'services', page: 1 }));
    expect(tableRows()[0]).toMatchObject({ Item: 'Thai Massage', Kind: 'Deal', Customer: 'Priya', Status: 'Completed' });
  });

  it('lists delivered products, falling back to the phone when there is no customer name', async () => {
    listHistoryMock.mockResolvedValue({ data: [PRODUCT_ROW], meta: { total: 1 } });
    renderAt('/account/vendor-orders/history/products');

    expect(await screen.findByRole('heading', { level: 1, name: 'Products delivered' }, LONG)).toBeTruthy();
    await waitFor(() => expect(tableRows()).toHaveLength(1), LONG);
    expect(listHistoryMock).toHaveBeenCalledWith('tok', expect.objectContaining({ type: 'products' }));
    expect(tableRows()[0]).toMatchObject({ Item: 'Argan Oil', Customer: '+919876543210', Status: 'Delivered' });
  });

  it('sends the typed search to the API', async () => {
    listHistoryMock.mockResolvedValue({ data: [SERVICE_ROW], meta: { total: 1 } });
    renderAt('/account/vendor-orders/history/services');
    await waitFor(() => expect(tableRows()).toHaveLength(1), LONG);

    fireEvent(table(), new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 10, search: 'thai', filter: '' } }));
    await waitFor(() => expect(listHistoryMock).toHaveBeenLastCalledWith('tok', expect.objectContaining({ type: 'services', search: 'thai' })), LONG);
  });

  it('opens the voucher\'s order and remembers the way back', async () => {
    listHistoryMock.mockResolvedValue({ data: [SERVICE_ROW], meta: { total: 1 } });
    renderAt('/account/vendor-orders/history/services');
    await waitFor(() => expect(tableRows()).toHaveLength(1), LONG);

    fireEvent(table(), new CustomEvent('sky-dt-row-action', { detail: { action: 'view-order', row: tableRows()[0] } }));
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/order-1', { state: { backTo: '/account/vendor-orders/history/services' } });
  });

  it('a scanned service can be verified: its row opens the Verify Voucher page and remembers the way back', async () => {
    listHistoryMock.mockResolvedValue({ data: [SERVICE_ROW], meta: { total: 1 } });
    renderAt('/account/vendor-orders/history/services');
    await waitFor(() => expect(tableRows()).toHaveLength(1), LONG);

    const actions = JSON.parse(String(attr('actions'))) as { label: string; event: string }[];
    expect(actions.map((a) => a.event)).toEqual(['verify-voucher', 'view-order']);
    fireEvent(table(), new CustomEvent('sky-dt-row-action', { detail: { action: 'verify-voucher', row: tableRows()[0] } }));
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/verify/MSD-DL-256A', { state: { backTo: '/account/vendor-orders/history/services' } });
  });

  it('a delivered product has no Verify voucher action (no QR), only View order', async () => {
    listHistoryMock.mockResolvedValue({ data: [{ ...PRODUCT_ROW, voucherCode: 'MSD-PR-1' }], meta: { total: 1 } });
    renderAt('/account/vendor-orders/history/products');
    await waitFor(() => expect(tableRows()).toHaveLength(1), LONG);
    const actions = JSON.parse(String(attr('actions'))) as { event: string }[];
    expect(actions.map((a) => a.event)).toEqual(['view-order']);
  });

  it('shows an empty state, an error, and a not-found for an unknown type', async () => {
    listHistoryMock.mockResolvedValueOnce({ data: [], meta: { total: 0 } });
    const first = renderAt('/account/vendor-orders/history/services');
    expect(await screen.findByText('No scanned services yet.', {}, LONG)).toBeTruthy();
    first.unmount();

    listHistoryMock.mockRejectedValueOnce(new ApiRequestError('FORBIDDEN', 'Not allowed', 403));
    const second = renderAt('/account/vendor-orders/history/products');
    expect(await screen.findByRole('alert', {}, LONG)).toBeTruthy();
    expect(screen.getByText('Not allowed')).toBeTruthy();
    second.unmount();

    renderAt('/account/vendor-orders/history/bogus');
    expect(await screen.findByText('This history does not exist.')).toBeTruthy();
    expect(listHistoryMock).toHaveBeenCalledTimes(2);
  });
});
