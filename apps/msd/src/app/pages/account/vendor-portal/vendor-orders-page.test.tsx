import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VendorOrdersPage } from './vendor-orders-page';

/**
 * Feature: vendor "Orders" page (no tabs) — the scan entry point, the vendor's own open
 * services/products, and the existing order history list.
 * Scenario: "Scan customer QR" navigates to the scanner; "Services waiting"/"Products to give or
 * send" render from `GET /vouchers/pending-fulfilment`; a product's "Picked up"/"Ship instead"
 * actions call the right endpoint and reload the lists; legacy `?tab=scan` redirects to the
 * scanner (never lands on a tab that no longer exists).
 */

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const listPendingFulfilmentMock = vi.fn();
const markProductPickedUpMock = vi.fn();
const shipVoucherMock = vi.fn();
vi.mock('../../../../api/rbac/vouchers', () => ({
  EMPTY_FULFILMENT_COUNTS: { serviceWaiting: 0, serviceScanned: 0, productToSend: 0, productDelivered: 0 },
  listPendingFulfilment: (...args: unknown[]) => listPendingFulfilmentMock(...args),
  markProductPickedUp: (...args: unknown[]) => markProductPickedUpMock(...args),
  shipVoucher: (...args: unknown[]) => shipVoucherMock(...args),
}));

// `OrderManagement` is already fully tested in `orders.test.tsx` — stub it here so this file only
// exercises `VendorOrdersPage`'s own logic (scan CTA, pending lists, legacy redirects).
const orderManagementPropsSeen: Record<string, unknown>[] = [];
vi.mock('../orders/orders', () => ({
  OrderManagement: (props: Record<string, unknown>) => {
    orderManagementPropsSeen.push(props);
    return <p>order-history-stub</p>;
  },
}));

function emptyPending() {
  return { data: { servicesWaiting: [], productsPending: [] } };
}

function renderAt(url = '/account/vendor-orders') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/account/vendor-orders" element={<VendorOrdersPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  orderManagementPropsSeen.length = 0;
  listPendingFulfilmentMock.mockResolvedValue(emptyPending());
});

describe('VendorOrdersPage — layout', () => {
  it('renders no tabs — Services waiting, Products pending, and All orders all render on one page', async () => {
    renderAt();
    await screen.findByText('order-history-stub');
    expect(screen.getByText('Services waiting (0)')).toBeTruthy();
    expect(screen.getByText('Products to give or send (0)')).toBeTruthy();
    expect(orderManagementPropsSeen[0]).toMatchObject({ scope: 'member' });
  });

  it('"Scan customer QR" is a floating bottom-center button that navigates to the scanner', async () => {
    renderAt();
    await screen.findByText('order-history-stub');
    const scanButton = Array.from(document.querySelectorAll('md-filled-button')).find((el) => el.textContent?.includes('Scan customer QR'));
    expect(scanButton?.classList.contains('vendor-orders-fab')).toBe(true);
    fireEvent.click(scanButton as HTMLElement);
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/scan');
  });
});

describe('VendorOrdersPage — count summaries', () => {
  const tile = (label: string) => screen.getByText(label).closest('.dashboard-stat') as HTMLElement;

  it('shows the four counts from the API above their lists', async () => {
    listPendingFulfilmentMock.mockResolvedValue({
      data: { servicesWaiting: [], productsPending: [], counts: { serviceWaiting: 3, serviceScanned: 12, productToSend: 2, productDelivered: 1234 } },
    });
    renderAt();
    await waitFor(() => expect(tile('Service Waiting').textContent).toContain('3'));
    expect(tile('Service Scanned').textContent).toContain('12');
    expect(tile('Product to Send').textContent).toContain('2');
    expect(tile('Product Delivered').textContent).toContain('1,234');
  });

  it('falls back to zero when the API sends no counts', async () => {
    renderAt();
    await screen.findByText('order-history-stub');
    for (const label of ['Service Waiting', 'Service Scanned', 'Product to Send', 'Product Delivered']) {
      expect(tile(label).querySelector('.dashboard-stat__value')?.textContent).toBe('0');
    }
  });
});

describe('VendorOrdersPage — Services waiting', () => {
  it('renders each service with its type tag, phone, and valid-till date', async () => {
    listPendingFulfilmentMock.mockResolvedValue({
      data: {
        servicesWaiting: [
          { id: 's1', voucherCode: 'MSD-DL-1', itemName: 'Deep Tissue Massage', kind: 'DEAL', customerPhone: '+919999999999', validTill: '2026-12-21T10:00:00.000Z', orderId: 'order-1' },
        ],
        productsPending: [],
      },
    });
    renderAt();
    expect(await screen.findByText('Deep Tissue Massage')).toBeTruthy();
    expect(screen.getByText('+919999999999 · Valid till 21 December 2026')).toBeTruthy();
    expect(screen.getByText('Waiting for scan')).toBeTruthy();
  });

  it('a started service reads In progress, not Waiting for scan', async () => {
    listPendingFulfilmentMock.mockResolvedValue({
      data: {
        servicesWaiting: [
          { id: 's2', voucherCode: 'MSD-DL-2', itemName: 'Thai Massage', kind: 'DEAL', customerPhone: null, validTill: null, orderId: 'order-9', entitlementStatus: 'STARTED' },
        ],
        productsPending: [],
      },
    });
    renderAt();
    await screen.findByText('Thai Massage');
    expect(screen.getByText('In progress')).toBeTruthy();
    expect(screen.queryByText('Waiting for scan')).toBeNull();
  });
});

describe('VendorOrdersPage — Products to give or send', () => {
  it('a PRODUCT_PICKUP row offers Picked up and Ship instead', async () => {
    listPendingFulfilmentMock.mockResolvedValue({
      data: { servicesWaiting: [], productsPending: [{ id: 'p1', voucherCode: 'MSD-PR-1', itemName: 'Serum', fulfilmentKind: 'PRODUCT_PICKUP', customerPhone: '+911111', orderId: 'order-2' }] },
    });
    renderAt();
    await screen.findByText('Serum');
    expect(Array.from(document.querySelectorAll('md-filled-button')).some((el) => el.textContent?.includes('Picked up'))).toBe(true);
    expect(Array.from(document.querySelectorAll('md-outlined-button')).some((el) => el.textContent?.includes('Ship instead'))).toBe(true);
  });

  it('tapping Picked up calls markProductPickedUp and reloads the list', async () => {
    listPendingFulfilmentMock.mockResolvedValue({
      data: { servicesWaiting: [], productsPending: [{ id: 'p1', voucherCode: 'MSD-PR-1', itemName: 'Serum', fulfilmentKind: 'PRODUCT_PICKUP', customerPhone: '+911111', orderId: 'order-2' }] },
    });
    markProductPickedUpMock.mockResolvedValue({ data: {} });
    renderAt();
    await screen.findByText('Serum');

    const pickedUpButton = Array.from(document.querySelectorAll('md-filled-button')).find((el) => el.textContent?.includes('Picked up'));
    fireEvent.click(pickedUpButton as HTMLElement);

    await waitFor(() => expect(markProductPickedUpMock).toHaveBeenCalledWith('tok', 'MSD-PR-1'));
    await waitFor(() => expect(listPendingFulfilmentMock).toHaveBeenCalledTimes(2));
  });

  it('a PRODUCT_SHIPPED row shows a Shipped badge with no action buttons', async () => {
    listPendingFulfilmentMock.mockResolvedValue({
      data: { servicesWaiting: [], productsPending: [{ id: 'p2', voucherCode: 'MSD-PR-2', itemName: 'Oil', fulfilmentKind: 'PRODUCT_SHIPPED', customerPhone: '+922222', orderId: 'order-3' }] },
    });
    renderAt();
    await screen.findByText('Oil');
    expect(screen.getByText('Shipped')).toBeTruthy();
    expect(document.querySelectorAll('md-filled-button')).toHaveLength(1); // only the "Scan customer QR" button
  });
});

describe('VendorOrdersPage — legacy deep links', () => {
  it('?tab=scan redirects straight to the scanner', async () => {
    renderAt('/account/vendor-orders?tab=scan');
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/scan', { replace: true }));
  });

  it('?tab=verify never triggers a scan redirect — lands on this page\'s own Services waiting list', async () => {
    renderAt('/account/vendor-orders?tab=verify');
    await screen.findByText('order-history-stub');
    expect(navigateMock).not.toHaveBeenCalledWith('/account/vendor-orders/scan');
    expect(screen.getByText('Services waiting (0)')).toBeTruthy();
  });
});

describe('VendorOrdersPage — View order links', () => {
  it('each pending row opens its own vendor order page and remembers the way back', async () => {
    listPendingFulfilmentMock.mockResolvedValue({
      data: {
        servicesWaiting: [{ id: 's1', voucherCode: 'MSD-DL-1', itemName: 'Deep Tissue Massage', kind: 'DEAL', customerPhone: null, validTill: null, orderId: 'order-1' }],
        productsPending: [{ id: 'p2', voucherCode: 'MSD-PR-2', itemName: 'Oil', fulfilmentKind: 'PRODUCT_SHIPPED', customerPhone: null, orderId: 'order-3' }],
      },
    });
    renderAt();
    await screen.findByText('Deep Tissue Massage');
    const link = (label: string) => Array.from(document.querySelectorAll('md-text-button')).find((el) => el.textContent?.includes(label)) as Element;

    fireEvent.click(link('View order'));
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/order-1', { state: { backTo: '/account/vendor-orders' } });
    fireEvent.click(link('Record delivery'));
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/order-3', { state: { backTo: '/account/vendor-orders' } });
  });
});

describe('VendorOrdersPage — tiles open their history or scroll to their list', () => {
  it('Service Scanned and Product Delivered link to their history pages; the open-work tiles scroll to their lists', async () => {
    listPendingFulfilmentMock.mockResolvedValue({ data: { servicesWaiting: [], productsPending: [], counts: { serviceWaiting: 1, serviceScanned: 2, productToSend: 3, productDelivered: 4 } } });
    renderAt();
    await screen.findByText('Service Waiting');
    const tile = (label: string) => screen.getByText(label).closest('.dashboard-stat') as HTMLElement;
    expect(tile('Service Scanned').getAttribute('href')).toBe('/account/vendor-orders/history/services');
    expect(tile('Product Delivered').getAttribute('href')).toBe('/account/vendor-orders/history/products');
    expect(tile('Service Waiting').getAttribute('href')).toBe('#services-waiting-title');
    expect(tile('Product to Send').getAttribute('href')).toBe('#products-pending-title');
  });

  it('clicking Service Waiting / Product to Send scrolls to that section and focuses its heading', async () => {
    listPendingFulfilmentMock.mockResolvedValue({ data: { servicesWaiting: [], productsPending: [], counts: { serviceWaiting: 1, serviceScanned: 2, productToSend: 3, productDelivered: 4 } } });
    renderAt();
    await screen.findByText('Service Waiting');
    const scrollMock = vi.fn();
    Element.prototype.scrollIntoView = scrollMock;
    const tile = (label: string) => screen.getByText(label).closest('.dashboard-stat') as HTMLElement;

    fireEvent.click(tile('Product to Send'));
    expect(scrollMock).toHaveBeenCalledTimes(1);
    expect(document.activeElement?.id).toBe('products-pending-title');

    fireEvent.click(tile('Service Waiting'));
    expect(scrollMock).toHaveBeenCalledTimes(2);
    expect(document.activeElement?.id).toBe('services-waiting-title');
  });
});
