import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { listMyCustomers, listVendorCustomersForAdmin, type CustomerRow } from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';

const CUSTOMER_COLUMNS = JSON.stringify([
  { key: 'Name', label: 'Name' },
  { key: 'City', label: 'City' },
  { key: 'Orders', label: 'Orders' },
  { key: 'Last Order', label: 'Last Order' },
  { key: 'Contact', label: 'Contact', secondaryKey: 'ContactEmail' },
]);

// An ordinary action event — never the magic `__view_detail__` string, which `sky-data-table`
// intercepts natively to open its own generic key/value drawer and never dispatches as
// `sky-dt-row-action` at all (same drawer-trap bug already fixed on `orders.tsx`'s "View" action
// and `vendor-settlements.tsx`'s "View" action — fixed here too now that a real Customer Detail
// page exists to navigate to).
const CUSTOMER_ACTIONS = JSON.stringify([{ icon: 'visibility', label: 'View', event: 'view-customer' }]);

/** D19: the API withholds phone and email until the customer has an open order with you. */
const CONTACT_HIDDEN = 'Hidden until an order is open';

/** Flat row for <sky-data-table>. Contact is one cell: phone on the first line, email beneath it
 *  (`secondaryKey`); with only one of them present that one stands alone. */
function toCustomerRow(customer: CustomerRow, showContact: boolean): Record<string, string | number> {
  const canSee = showContact || customer.hasOpenOrder;
  const [first, second] = [customer.phone, customer.email].filter(Boolean) as string[];
  return {
    Name: customer.name || '—',
    City: customer.city || '—',
    Orders: customer.orderCount,
    'Last Order': new Date(customer.lastActivityAt).toLocaleDateString(),
    Contact: canSee ? first || '—' : CONTACT_HIDDEN,
    ContactEmail: canSee ? second ?? '' : '',
    __customerId: customer.id,
  };
}

interface TableParams {
  page: number;
  pageSize: number;
  search: string;
}

const DEFAULT_PARAMS: TableParams = { page: 1, pageSize: 20, search: '' };
/** Vendor self-service "Customers" page — everyone who has ordered from the logged-in vendor,
 *  resolved server-side from the JWT (`GET /vendors/me/customers`, gated
 *  `vendors:custom` — the same permission every other vendor self-service route already
 *  uses). The table search is sent as `search` (name, phone or email, matched server-side); the
 *  staff view on a member's page lists through the admin route, which has no search. */
export function VendorCustomers({ vendorId }: { vendorId?: string } = {}) {
  const navigate = useNavigate();
  const { token } = useAuth();
  /** Staff on a member's page (P10-49): the staff route, full contact details (D12), no page header. */
  const staffView = Boolean(vendorId);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [params, setParams] = useState<TableParams>(DEFAULT_PARAMS);

  const tableRef = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const paging = { page: params.page, pageSize: params.pageSize };
      const { data, meta } = vendorId
        ? await listVendorCustomersForAdmin(token, vendorId, paging)
        : await listMyCustomers(token, { ...paging, search: params.search || undefined });
      setCustomers(data);
      setTotal(meta?.total ?? data.length);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : staffView ? 'Could not load the customers.' : 'Could not load your customers.');
    } finally {
      setLoading(false);
    }
  }, [token, params, vendorId, staffView]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => JSON.stringify(customers.map((c) => toCustomerRow(c, staffView))), [customers, staffView]);

  // The table is replaced by the error or the "no customers yet" panel, so the listeners must be
  // re-attached whenever it comes back.
  const noCustomersYet = !loading && !error && total === 0 && !params.search;
  const showTable = !error && !noCustomersYet;

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;

    const onParamsChange = (e: Event) => {
      const detail = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      setParams({ page: detail.page, pageSize: detail.pageSize, search: detail.search });
    };
    const onRowAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; row: Record<string, unknown> }>).detail;
      if (detail.action !== 'view-customer') return;
      const customerId = detail.row['__customerId'];
      if (typeof customerId !== 'string') return;
      // Staff are on a member's page: the member-only detail route would 404 for them.
      navigate(staffView ? `/account/customers/${customerId}` : `/account/vendor-customers/${customerId}`);
    };

    el.addEventListener('sky-dt-params-change', onParamsChange);
    el.addEventListener('sky-dt-row-action', onRowAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParamsChange);
      el.removeEventListener('sky-dt-row-action', onRowAction);
    };
  }, [navigate, staffView, showTable]);

  const table = error ? (
    <p className="error-state" role="alert">{error}</p>
  ) : noCustomersYet ? (
    <p className="empty-state" role="status">
      {staffView ? 'This business has no customers yet.' : 'No customers yet. They appear after someone orders from you.'}
    </p>
  ) : (
      <sky-data-table no-skeleton
        ref={tableRef as RefObject<HTMLElement>}
        caption="Customers"
        columns={CUSTOMER_COLUMNS}
        rows={rows}
        total={total}
        page={params.page}
        page-size={params.pageSize}
        loading={loading}
        searchable={!staffView}
        search-placeholder="Search by name, phone or email…"
        actions={CUSTOMER_ACTIONS}
      />
  );

  // Inside the member page the tab supplies the heading and the page title.
  if (staffView) return table;

  return (
    <div className="admin-page admin-page--wide">
      <title>Customers · MSD</title>
      <header className="page-head">
        <div>
          <h1>Customers</h1>
          <p>Everyone who has ordered from or booked with your business. Contact details show while a customer has an open order.</p>
        </div>
      </header>

      {table}
    </div>
  );
}

export default VendorCustomers;
