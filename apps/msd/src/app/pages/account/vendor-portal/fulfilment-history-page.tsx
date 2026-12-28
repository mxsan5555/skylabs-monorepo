import './vendor-portal.css';
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Icon, OutlinedButton } from '@skylabs-monorepo/shared-ui/react';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { listFulfilmentHistory, type FulfilmentHistoryRow, type FulfilmentHistoryType } from '../../../../api/rbac/vouchers';
import { ApiRequestError } from '../../../../api/rbac/client';
import { useSetBreadcrumbs } from '../../../admin/breadcrumb-context';

const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : '—');

const KIND_LABEL: Record<FulfilmentHistoryRow['kind'], string> = { DEAL: 'Deal', THERAPIST: 'Therapist', PRODUCT: 'Product' };

/** What happened to the voucher, in the vendor's words. */
function outcome(row: FulfilmentHistoryRow): string {
  if (row.fulfilmentKind === 'SERVICE_SESSION') return row.entitlementStatus === 'COMPLETED' ? 'Completed' : 'In service';
  return row.fulfilmentKind === 'PRODUCT_SHIPPED' ? 'Delivered' : 'Picked up';
}

const PAGE = {
  services: {
    title: 'Services scanned',
    intro: 'Every deal and therapist booking you have scanned, newest first.',
    placeholder: 'Search by service or customer…',
    columns: [
      { key: 'Item', label: 'Service', secondaryKey: 'Kind' },
      { key: 'Customer', label: 'Customer', secondaryKey: 'Phone' },
      { key: 'Scanned', label: 'Scanned' },
      { key: 'Finished', label: 'Finished' },
      { key: 'Status', label: 'Status', type: 'status', statusMap: { 'In service': 'info', Completed: 'success' } },
    ],
  },
  products: {
    title: 'Products delivered',
    intro: 'Every product you have handed over or delivered, newest first.',
    placeholder: 'Search by product or customer…',
    columns: [
      { key: 'Item', label: 'Product', secondaryKey: 'Kind' },
      { key: 'Customer', label: 'Customer', secondaryKey: 'Phone' },
      { key: 'Shipped', label: 'Shipped' },
      { key: 'Delivered', label: 'Delivered' },
      { key: 'Status', label: 'Status', type: 'status', statusMap: { 'Picked up': 'success', Delivered: 'success' } },
    ],
  },
} as const;

const VIEW_ORDER = { icon: 'receipt_long', label: 'View order', event: 'view-order' };
/** A scanned service can be re-checked on its Verify Voucher page; a product has no QR to verify. */
const ACTIONS = {
  services: JSON.stringify([{ icon: 'verified', label: 'Verify voucher', event: 'verify-voucher' }, VIEW_ORDER]),
  products: JSON.stringify([VIEW_ORDER]),
};

function toRow(row: FulfilmentHistoryRow): Record<string, string> {
  return {
    Item: row.itemName,
    Kind: KIND_LABEL[row.kind],
    Customer: row.customerName || row.customerPhone || '—',
    Phone: row.customerName ? row.customerPhone ?? '' : '',
    Scanned: dateText(row.scannedAt),
    Finished: dateText(row.completedAt),
    Shipped: dateText(row.shippedAt),
    Delivered: dateText(row.completedAt),
    Status: outcome(row),
    __orderId: row.orderId,
    __voucherCode: row.voucherCode,
  };
}

interface TableParams {
  page: number;
  pageSize: number;
  search: string;
}

/**
 * History behind the vendor Orders page's "Service Scanned" / "Product Delivered" tiles
 * (`/account/vendor-orders/history/:type`, `type` = `services` | `products`): a searchable,
 * paginated table of those vouchers with their dates, each row linking to its order. Read-only;
 * the data is `GET /vouchers/history` (own vendor only).
 */
export function FulfilmentHistoryPage() {
  const { type: typeParam } = useParams<{ type: string }>();
  const type: FulfilmentHistoryType | null = typeParam === 'services' || typeParam === 'products' ? typeParam : null;
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const config = type ? PAGE[type] : null;
  useSetBreadcrumbs([{ label: 'Orders', to: '/account/vendor-orders' }, { label: config?.title ?? 'History' }]);

  const [rows, setRows] = useState<FulfilmentHistoryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [params, setParams] = useState<TableParams>({ page: 1, pageSize: 10, search: '' });
  const tableRef = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    if (!type) return;
    setLoading(true);
    setError('');
    try {
      const { data, meta } = await listFulfilmentHistory(token, { type, page: params.page, pageSize: params.pageSize, search: params.search || undefined });
      setRows(data);
      setTotal(meta?.total ?? data.length);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not load this history.');
    } finally {
      setLoading(false);
    }
  }, [token, type, params]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const onParams = (e: Event) => {
      const d = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      setParams({ page: d.page, pageSize: d.pageSize, search: d.search });
    };
    const onAction = (e: Event) => {
      const d = (e as CustomEvent<{ action: string; row: Record<string, unknown> }>).detail;
      const orderId = d.row['__orderId'];
      const code = d.row['__voucherCode'];
      const state = { backTo: `${location.pathname}${location.search}` };
      if (d.action === 'view-order' && typeof orderId === 'string') {
        navigate(`/account/vendor-orders/${orderId}`, { state });
      } else if (d.action === 'verify-voucher' && typeof code === 'string') {
        navigate(`/account/vendor-orders/verify/${encodeURIComponent(code)}`, { state });
      }
    };
    el.addEventListener('sky-dt-params-change', onParams);
    el.addEventListener('sky-dt-row-action', onAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParams);
      el.removeEventListener('sky-dt-row-action', onAction);
    };
  }, [navigate, location.pathname, location.search]);

  const tableRows = useMemo(() => JSON.stringify(rows.map(toRow)), [rows]);
  const columns = useMemo(() => JSON.stringify(config?.columns ?? []), [config]);

  if (!type || !config) {
    return (
      <div className="admin-page admin-page--wide vendor-portal">
        <meta name="robots" content="noindex" />
        <p className="error-state" role="alert">This history does not exist.</p>
        <Link to="/account/vendor-orders">Back to orders</Link>
      </div>
    );
  }

  return (
    <div className="admin-page admin-page--wide vendor-portal">
      <title>{`${config.title} · MSD`}</title>
      <meta name="robots" content="noindex" />
      <header className="page-head">
        <div>
          <h1>{config.title}</h1>
          <p className="field-hint">{config.intro}</p>
        </div>
        <div className="page-head__actions">
          <OutlinedButton onClick={() => navigate('/account/vendor-orders')}>
            <Icon slot="icon" aria-hidden="true">arrow_back</Icon>
            Back to orders
          </OutlinedButton>
        </div>
      </header>

      {error && <p className="error-state" role="alert">{error}</p>}

      <sky-data-table no-skeleton
        ref={tableRef as RefObject<HTMLElement>}
        caption={config.title}
        columns={columns}
        rows={tableRows}
        total={total}
        page={params.page}
        page-size={params.pageSize}
        loading={loading}
        searchable
        search-placeholder={config.placeholder}
        actions={ACTIONS[type!]}
      />
      {!loading && !error && rows.length === 0 && (
        <p className="empty-state">{params.search ? 'Nothing matches your search.' : `No ${type === 'services' ? 'scanned services' : 'delivered products'} yet.`}</p>
      )}
    </div>
  );
}

export default FulfilmentHistoryPage;
