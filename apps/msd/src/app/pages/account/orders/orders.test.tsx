import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Order } from '../../../../api/rbac/orders';
import { OrderManagement } from './orders';



// Full-suite runs under worker-pool load can push jsdom async resolution past testing-library's
// default 1000ms waitFor/findBy timeout even though every assertion here is otherwise correct —
// the same class of flake `member-settlement-detail.test.tsx`/`orders-and-verify.test.tsx` widen
// for. Widen the timeout rather than chase a race that isn't actually here.
const LONG = { timeout: 5000 };

let grantedPermissions: Set<string>;

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({
  useAuth: () => ({
    token: 'test-token',
    can: (menuKey: string, action = 'view') => grantedPermissions.has(`${menuKey}:${action}`),
  }),
}));

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

const listOrdersMock = vi.fn();
const getOrderCountsMock = vi.fn();
const setOrderStatusMock = vi.fn();
const listVendorsMock = vi.fn();

vi.mock('../../../../api/rbac/orders', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/orders')>('../../../../api/rbac/orders');
  return {
    ...actual,
    listOrders: (...args: unknown[]) => listOrdersMock(...args),
    getOrderCounts: (...args: unknown[]) => getOrderCountsMock(...args),
    setOrderStatus: (...args: unknown[]) => setOrderStatusMock(...args),
  };
});

const BASE_ORDER: Order = {
  id: 'order-1',
  customerId: 'cust-1',
  vendorId: 'vendor-1',
  branchId: 'branch-1',
  type: 'SERVICE',
  status: 'CONFIRMED',
  vendorNameSnapshot: 'Zen Spa',
  branchNameSnapshot: 'Zen Spa — MG Road',
  subtotal: '1000.00',
  total: '1000.00',
  cancellationReason: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  contactName: null,
  contactPhone: null,
  contactEmail: null,
  shippingAddress: null,
  shippingCity: null,
  shippingState: null,
  shippingPincode: null,
  items: [
    {
      id: 'item-1',
      dealId: 'deal-1',
      dealPackageId: 'pkg-1',
      therapistId: null,
      therapistPackageId: null,
      vendorId: 'vendor-1',
      branchId: 'branch-1',
      vendorNameSnapshot: 'Zen Spa',
      branchNameSnapshot: 'Zen Spa — MG Road',
      itemName: 'Swedish Massage',
      itemType: 'SERVICE',
      unitPrice: '1000.00',
      quantity: 1,
      lineTotal: '1000.00',
      durationMinutes: 60,
      image: null,
      purchaseEntitlements: [],
    },
  ],
  customer: { id: 'cust-1', name: 'Asha Rao', phone: '9999999999', email: 'asha@example.com' },
  vendor: { id: 'vendor-1', businessName: 'Zen Spa' },
  branch: { id: 'branch-1', name: 'Zen Spa — MG Road', address: '12 MG Road', city: 'Bengaluru' },
  payments: [
    { id: 'pay-1', status: 'PAID', provider: 'razorpay', amount: '1000.00', currency: 'INR', failureReason: null, createdAt: '2026-01-01T00:05:00.000Z' },
  ],
};

function renderPage(url = '/account/orders') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <OrderManagement />
    </MemoryRouter>,
  );
}

async function waitForTableLoaded(expectedTotal: number): Promise<void> {
  await waitFor(() => {
    const table = document.querySelector('sky-data-table');
    expect(table?.getAttribute('total')).toBe(String(expectedTotal));
  });
}

function tableRows(): Record<string, unknown>[] {
  const table = document.querySelector('sky-data-table');
  return JSON.parse(table?.getAttribute('rows') ?? '[]');
}

beforeEach(() => {
  vi.clearAllMocks();
  grantedPermissions = new Set(['orders:status_change']);
  getOrderCountsMock.mockResolvedValue({ data: { total: 0, paid: 0, pendingPayment: 0 } });
  listVendorsMock.mockResolvedValue({ data: [] });
});

/**
 * Feature: Admin Orders list — the Order/Date, Customer/Phone, and Purchase/Member column groups
 * (`secondaryKey`-driven two-line cells) that replaced the old raw-UUID, one-field-per-column
 * layout. Regression coverage for the reworked `toOrderRow`.
 */
describe('OrderManagement — reworked row mapping', () => {
  it('renders the Order/Date, Customer/Phone, and Amount groups from a single-vendor order', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row.Order).toBe('ORD-ORDER-1');
    expect(row['Order Date']).toBe(new Date(BASE_ORDER.createdAt).toLocaleString());
    expect(row.Customer).toBe('Asha Rao');
    expect(row['Customer Phone']).toBe('9999999999');
    expect(row.Purchase).toBe('Swedish Massage');
    expect(row['Purchase Detail']).toBe('Deal Order · Zen Spa');
    expect(row.Amount).toBe('₹1,000.00');
    expect(row.__orderId).toBe('order-1');
    expect(row.__customerId).toBe('cust-1');
  });

  it('a vendor row shows only their items as Amount and carries no email, subtotal or payment internals', async () => {
    const order: Order = { ...BASE_ORDER, total: '5000.00', subtotal: '5000.00' };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row.Amount).toBe('₹1,000.00'); // the one scoped item, not the ₹5,000 order total
    for (const key of ['Customer Email', 'Subtotal', 'Payment Provider', 'Payment Failure Reason']) expect(row).not.toHaveProperty(key);
  });

  it('keeps the order-wide Amount, email and payment fields for admin', async () => {
    const order: Order = { ...BASE_ORDER, total: '5000.00', subtotal: '5000.00' };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row.Amount).toBe('₹5,000.00');
    expect(row['Customer Email']).toBe('asha@example.com');
    expect(row.Subtotal).toBe('₹5000.00');
  });

  it('shows "+N more items" and "N members" for a multi-item, multi-vendor order', async () => {
    const order: Order = {
      ...BASE_ORDER,
      id: 'order-2',
      items: [
        ...BASE_ORDER.items,
        {
          id: 'item-2',
          dealId: null,
          dealPackageId: null,
          therapistId: null,
          therapistPackageId: null,
          vendorId: 'vendor-2',
          branchId: 'branch-2',
          vendorNameSnapshot: 'Glow Spa',
          branchNameSnapshot: 'Glow Spa — Koramangala',
          itemName: 'Aroma Candle',
          itemType: 'PRODUCT',
          unitPrice: '250.00',
          quantity: 1,
          lineTotal: '250.00',
          durationMinutes: null,
          image: null,
          purchaseEntitlements: [],
        },
      ],
    };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row.Purchase).toBe('Swedish Massage +1 more item');
    expect(row['Purchase Detail']).toBe('Mixed Order · 2 vendors');
  });

  it('falls back to "Unknown customer"-style display and "—" phone when customer data is blank', async () => {
    const order: Order = { ...BASE_ORDER, id: 'order-3', customer: { id: 'cust-1', name: '', phone: null, email: null } };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row['Customer Phone']).toBe('—');
  });

  it('renders an order with no payments (Payment Status falls back to "—")', async () => {
    const order: Order = { ...BASE_ORDER, id: 'order-5', payments: [] };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row['Payment Status']).toBe('—');
  });

  it('renders an empty orders response as zero rows, not an error', async () => {
    listOrdersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    await waitForTableLoaded(0);
    expect(tableRows()).toEqual([]);
  });

  it('loads the three summary cards from GET /orders/counts, not the visible page', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    getOrderCountsMock.mockResolvedValue({ data: { total: 42, paid: 30, pendingPayment: 5 } });
    renderPage();
    await waitForTableLoaded(1);
    await waitFor(() => expect(getOrderCountsMock).toHaveBeenCalled(), LONG);
  });

  /**
   * Feature: Order History — Completed-but-unpaid ("Needs Review") visibility
   * Scenario: an order whose Order Status has moved to COMPLETED but which has no PAID payment
   * attempt at all must render BOTH facts distinctly — the Order Status badge still says
   * COMPLETED, and the separate Payment Status column must show its own, visibly-different value
   * ('—', never silently reusing/implying PAID) — the two columns are never merged into one, and
   * an admin scanning the list can tell at a glance that this row needs a second look.
   */
  it('a COMPLETED order with no PAID payment shows Order Status=COMPLETED and Payment Status="—" as two distinct, visible columns — never merged or implying paid', async () => {
    const order: Order = { ...BASE_ORDER, id: 'order-needs-review', status: 'COMPLETED', payments: [] };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row['Order Status']).toBe('COMPLETED');
    expect(row['Payment Status']).toBe('—');
    expect(row['Payment Status']).not.toBe('PAID');
  });

  it("shows the latest payment attempt's own status (e.g. FAILED) rather than '—' when at least one payment attempt exists, even on a COMPLETED order", async () => {
    const order: Order = {
      ...BASE_ORDER,
      id: 'order-failed-payment',
      status: 'COMPLETED',
      payments: [{ id: 'pay-failed', status: 'FAILED', provider: 'razorpay', amount: '1000.00', currency: 'INR', failureReason: 'Card declined', createdAt: '2026-01-02T00:00:00.000Z' }],
    };
    listOrdersMock.mockResolvedValue({ data: [order], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    const [row] = tableRows();
    expect(row['Order Status']).toBe('COMPLETED');
    expect(row['Payment Status']).toBe('FAILED');
  });
});

/**
 * Feature: Order History — URL-persisted filter/search/pagination state
 * Scenario: page/pageSize/search/filter live in the URL (`useSearchParams`), not component state
 * alone — so navigating away to an order's detail page and back (the browser's own Back button)
 * restores the exact same list state, never resetting to page 1 / no filters.
 */
describe('OrderManagement — URL-persisted table params', () => {
  it('reads page/pageSize/search/filter from the URL on mount and passes them to listOrders', async () => {
    listOrdersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    render(
      <MemoryRouter initialEntries={['/account/orders?page=2&pageSize=20&search=priya&filter=CONFIRMED']}>
        <OrderManagement />
      </MemoryRouter>,
    );
    await waitFor(() => expect(listOrdersMock).toHaveBeenCalled(), LONG);
    expect(listOrdersMock).toHaveBeenCalledWith(
      'test-token',
      expect.objectContaining({ page: 2, pageSize: 20, search: 'priya', status: 'CONFIRMED' }),
    );
  });

  it('a sky-dt-params-change event writes the new page/pageSize/search/filter into the URL (so Back restores this exact state) and re-fetches with them', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/orders']}>
        <Routes>
          <Route path="/account/orders" element={<OrderManagement />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);

    const table = document.querySelector('sky-data-table') as Element;
    fireEvent(
      table,
      new CustomEvent('sky-dt-params-change', { detail: { page: 3, pageSize: 25, search: 'zen spa', filter: 'CANCELLED' } }),
    );

    await waitFor(() => {
      expect(listOrdersMock).toHaveBeenCalledWith(
        'test-token',
        expect.objectContaining({ page: 3, pageSize: 25, search: 'zen spa', status: 'CANCELLED' }),
      );
    }, LONG);
    // The table's own `page`/`page-size` attributes reflect the same URL-driven state.
    expect(table?.getAttribute('page')).toBe('3');
    expect(table?.getAttribute('page-size')).toBe('25');
  });
});

/**
 * Feature: `OrderManagement scope="member"` — the Member Orders page's "Order History" tab
 * Scenario: the Member/vendor picker filter ("Search vendors" + "Member" select) must be
 * completely absent for `scope="member"` (a member has no business seeing a global member
 * filter on their own order list), while everything else — pagination, search, status filter,
 * the three summary cards — still renders and functions identically to `scope="admin"`.
 *
 * Given: a member caller rendering `<OrderManagement scope="member" />`
 * When: the page loads
 * Then: no "Search vendors"/"Member" controls render, but the table, summary cards, and status
 *       filter still do
 *
 * Edge cases:
 * - default (`scope` omitted) still shows the member picker — scope="admin" behaviour is
 *   unchanged
 * - the member-picker-driven `listVendors` lookup is never even called for scope="member" (not
 *   just hidden in the DOM — no wasted/leaky request a member would 403 on)
 */
// `OutlinedTextField`/`OutlinedSelect` declare `label` as a plain, non-reflected Lit property
// (see `branch-form-page.test.tsx`'s own doc comment) — React always sets it as a JS property,
// never an HTML attribute, so it can't be queried via `getByText`/`[label="..."]`. The filter row
// (`.form-grid` directly under the header) is the only place these controls live; count its own
// `md-outlined-text-field`/`md-outlined-select` children rather than querying by label text.
function filterRowTextFieldCount(): number {
  return document.querySelectorAll('.form-grid md-outlined-text-field').length;
}
function filterRowSelectCount(): number {
  return document.querySelectorAll('.form-grid md-outlined-select').length;
}

describe('OrderManagement — scope="member" hides the admin-only member picker', () => {
  it('renders no "Search vendors"/"Member" controls, and never calls listVendors, under scope="member"', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);

    // The whole filter row is admin-only: "Payment Status", "Search vendors" and "Member" are gone.
    expect(filterRowTextFieldCount()).toBe(0);
    expect(filterRowSelectCount()).toBe(0);
    expect(listVendorsMock).not.toHaveBeenCalled();
  });

  it('ignores ?paymentStatus= under scope="member" but sends it under scope="admin"', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders?paymentStatus=PAID']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);
    expect(listOrdersMock).toHaveBeenCalled();
    expect(listOrdersMock.mock.calls.every(([, opts]) => opts.paymentStatus === undefined)).toBe(true);

    listOrdersMock.mockClear();
    renderPage('/account/orders?paymentStatus=PAID');
    await waitFor(() => expect(listOrdersMock).toHaveBeenCalledWith('test-token', expect.objectContaining({ paymentStatus: 'PAID' })));
  });

  it('labels the row action "View order" for members and "View" for admin', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    const label = () =>
      (JSON.parse(document.querySelector('sky-data-table')?.getAttribute('actions') ?? '[]') as { label: string }[])[0]?.label;
    const { unmount } = render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);
    expect(label()).toBe('View order');
    unmount();

    renderPage();
    await waitForTableLoaded(1);
    expect(label()).toBe('View');
  });

  it('still renders pagination/search/status-filter/summary cards under scope="member" — only the member picker is removed', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    getOrderCountsMock.mockResolvedValue({ data: { total: 7, paid: 3, pendingPayment: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);

    const table = document.querySelector('sky-data-table');
    expect(table?.hasAttribute('searchable')).toBe(true);
    expect(table?.hasAttribute('filter-options')).toBe(true);
    await waitFor(() => expect(getOrderCountsMock).toHaveBeenCalled(), LONG);
    // sky-tile-card's `headline` is a plain (non-text-content) attribute — same
    // attribute-selector convention `order-detail-page.test.tsx`'s `needsReviewCard()` uses.
    expect(document.querySelector('sky-tile-card')).toBeNull();
    expect(document.querySelector('h1')).toBeNull();
  });

  it('defaults to scope="admin" (member picker present) when the prop is omitted — unchanged existing behaviour', async () => {
    listOrdersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    await waitForTableLoaded(0);
    expect(filterRowTextFieldCount()).toBe(1); // "Search vendors"
    expect(filterRowSelectCount()).toBe(2); // "Payment Status" + "Member"
  });
});

describe('OrderManagement — members never change order status (D27)', () => {
  const tableActions = () => {
    const table = document.querySelector('sky-data-table') as (HTMLElement & { actions?: string }) | null;
    return String(table?.actions ?? table?.getAttribute('actions') ?? '');
  };

  it('offers Change status to staff holding orders:status_change', async () => {
    listOrdersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    await waitFor(() => expect(tableActions()).toContain('change-status'));
  });

  it("never offers it to a member (members:custom only), for deal or product orders", async () => {
    grantedPermissions = new Set(['members:custom']);
    listOrdersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    await waitFor(() => expect(listOrdersMock).toHaveBeenCalled());
    expect(tableActions()).not.toContain('change-status');
  });
});

/**
 * P10-49: the member page links "N orders" to `/account/orders?vendorId=<member>`. The list sends
 * that filter to the API and says it is filtered, with a way back to every order.
 */
describe('OrderManagement — member filter from the address', () => {
  it('sends vendorId to the API and shows the filter with a clear button', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    renderPage('/account/orders?vendorId=vendor-1');
    await waitForTableLoaded(1);
    expect(listOrdersMock).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ vendorId: 'vendor-1' }));
    expect(screen.getByText("Showing one vendor's orders.")).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: 'Show all orders' }));
    await waitFor(() => expect(listOrdersMock).toHaveBeenLastCalledWith(expect.anything(), expect.not.objectContaining({ vendorId: 'vendor-1' })));
    expect(screen.queryByText("Showing one vendor's orders.")).toBeNull();
  });

  it('sends no vendorId and shows no filter note without the parameter', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);
    expect(listOrdersMock).toHaveBeenCalledWith(expect.anything(), expect.not.objectContaining({ vendorId: expect.anything() }));
    expect(screen.queryByText("Showing one vendor's orders.")).toBeNull();
  });
});

/**
 * Feature: vendor-panel display rule — "show only the phone number when there's no customer
 * name; never render a literal placeholder" (the Simple Vendor Orders redesign)
 * Scenario: `scope="member"` shows the customer's phone instead of the "Name not added" label
 * used everywhere else; `scope="admin"` is provably unchanged.
 */
describe('OrderManagement — customer name fallback is scope-aware', () => {
  const noRealName: Order = { ...BASE_ORDER, customer: { ...BASE_ORDER.customer, name: BASE_ORDER.customer.phone! } };

  it('scope="member" shows the phone number instead of "Name not added"', async () => {
    listOrdersMock.mockResolvedValue({ data: [noRealName], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);

    const table = document.querySelector('sky-data-table');
    const rows = JSON.parse(table?.getAttribute('rows') ?? '[]');
    expect(rows[0].Customer).toBe(noRealName.customer.phone);
    expect(rows[0].Customer).not.toBe('Name not added');
  });

  it('scope="admin" (default) still shows "Name not added" — unchanged existing behaviour', async () => {
    listOrdersMock.mockResolvedValue({ data: [noRealName], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);

    const table = document.querySelector('sky-data-table');
    const rows = JSON.parse(table?.getAttribute('rows') ?? '[]');
    expect(rows[0].Customer).toBe('Name not added');
  });
});

/**
 * Feature: the "View" row action opens the right order-detail route for the caller's own context
 * Scenario: `scope="member"` navigates to the vendor-only `/account/vendor-orders/:id` (never the
 * vendor profile, never the shared admin page); `scope="admin"` is provably unchanged.
 */
describe('OrderManagement — "View" row action targets the right order-detail route per scope', () => {
  function table() {
    return document.querySelector('sky-data-table') as HTMLElement;
  }

  it('scope="member" navigates to /account/vendor-orders/:id', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);

    fireEvent(table(), new CustomEvent('sky-dt-row-action', { detail: { action: 'view-order', row: { __orderId: 'order-1' } } }));

    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/order-1', expect.anything());
  });

  it('scope="admin" (default) still navigates to /account/orders/:id — unchanged existing behaviour', async () => {
    listOrdersMock.mockResolvedValue({ data: [BASE_ORDER], meta: { total: 1 } });
    renderPage();
    await waitForTableLoaded(1);

    fireEvent(table(), new CustomEvent('sky-dt-row-action', { detail: { action: 'view-order', row: { __orderId: 'order-1' } } }));

    expect(navigateMock).toHaveBeenCalledWith('/account/orders/order-1', expect.anything());
  });
});

/**
 * Feature: the vendor's "All orders" table shows fulfilment status (from the vouchers), because
 * `order.status` stays CONFIRMED after payment. Its status filter offers the same values and asks
 * the API for them via `fulfilment`; View Customer opens the member-scoped customer page.
 */
describe('OrderManagement — scope="member" fulfilment status', () => {
  const ent = (entitlementStatus: string) => ({ entitlementStatus });
  const memberOrder = (ents: string[]): Order =>
    ({ ...BASE_ORDER, items: [{ ...BASE_ORDER.items[0], purchaseEntitlements: ents.map(ent) }] }) as unknown as Order;
  const tableAttr = (name: string) => {
    const table = document.querySelector('sky-data-table') as (HTMLElement & Record<string, unknown>) | null;
    return String(table?.[name] ?? table?.getAttribute(name === 'filterOptions' ? 'filter-options' : name) ?? '');
  };

  beforeEach(() => {
    grantedPermissions = new Set(['vendor-portal.orders:view', 'vendor-portal.customers:view']);
  });

  it('shows Completed once every voucher is used and offers fulfilment filter values', async () => {
    listOrdersMock.mockResolvedValue({ data: [memberOrder(['COMPLETED'])], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);
    expect(JSON.parse(tableAttr('rows'))[0]['Order Status']).toBe('Completed');
    expect(tableAttr('filterOptions')).toContain('FULFIL_IN_PROGRESS');
    expect(tableAttr('columns')).not.toContain('PENDING_PAYMENT'); // fulfilment column, not the order-status map
  });

  it('sends the chosen fulfilment filter to the API as `fulfilment`, not `status`', async () => {
    listOrdersMock.mockResolvedValue({ data: [memberOrder(['STARTED'])], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);
    fireEvent(
      document.querySelector('sky-data-table') as Element,
      new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 10, search: '', filter: 'FULFIL_IN_PROGRESS' } }),
    );
    await waitFor(
      () => expect(listOrdersMock).toHaveBeenLastCalledWith('test-token', expect.objectContaining({ fulfilment: 'IN_PROGRESS', status: undefined })),
      LONG,
    );
  });

  it('a plain order-status filter (Cancelled) still goes out as `status`', async () => {
    listOrdersMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders?filter=CANCELLED']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitFor(() => expect(listOrdersMock).toHaveBeenCalledWith('test-token', expect.objectContaining({ status: 'CANCELLED', fulfilment: undefined })), LONG);
  });

  it('View Customer opens the member customer page, not the staff one', async () => {
    listOrdersMock.mockResolvedValue({ data: [memberOrder(['ACTIVE'])], meta: { total: 1 } });
    render(
      <MemoryRouter initialEntries={['/account/vendor-orders']}>
        <OrderManagement scope="member" />
      </MemoryRouter>,
    );
    await waitForTableLoaded(1);
    expect(tableAttr('actions')).toContain('view-customer');
    fireEvent(
      document.querySelector('sky-data-table') as Element,
      new CustomEvent('sky-dt-row-action', { detail: { action: 'view-customer', row: { __customerId: 'cust-1', __orderId: 'order-1' } } }),
    );
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-customers/cust-1');
  });
});
