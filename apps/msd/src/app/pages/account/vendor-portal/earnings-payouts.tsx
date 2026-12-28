import './vendor-portal.css';
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { getMyEarnings, type MyEarnings, type MyEarningsStatementRow } from '../../../../api/rbac/settlements';
import { shortOrderNumber } from '../../../../api/rbac/orders';
import { ApiRequestError } from '../../../../api/rbac/client';
import { formatINR } from '../../../../utils/format';

/** Payout state of one voucher, in the vendor's words. A voucher whose hold is over reads "Ready
 *  for payout", the same rule the summary uses. */
function payoutLabel(row: MyEarningsStatementRow): string {
  if (row.settlementStatus === 'ON_HOLD' && row.holdUntil && new Date(row.holdUntil).getTime() <= Date.now()) return 'Ready for payout';
  const labels: Record<string, string> = {
    PENDING_FULFILMENT: 'Awaiting service',
    ON_HOLD: 'On hold',
    DISPUTED_BLOCKED: 'Blocked by dispute',
    PROCESSING: 'Processing',
    PAID: 'Paid to you',
    FAILED: 'Failed',
    VOID: 'Void',
  };
  return labels[row.settlementStatus] ?? row.settlementStatus;
}

const STATEMENT_STATUS_TONE = {
  'Awaiting service': 'warning',
  'On hold': 'warning',
  'Blocked by dispute': 'error',
  'Ready for payout': 'info',
  Processing: 'info',
  'Paid to you': 'success',
  Failed: 'error',
  Void: 'error',
};

const STATEMENT_COLUMNS = JSON.stringify([
  { key: 'Purchase', label: 'Purchase', secondaryKey: 'Voucher Detail' },
  { key: 'Customer Paid', label: 'Customer paid' },
  { key: 'Commission', label: 'MSD fee' },
  { key: 'My Share', label: 'Your share' },
  { key: 'Payout Status', label: 'Payout status', type: 'status', statusMap: STATEMENT_STATUS_TONE },
]);
const STATEMENT_ACTIONS = JSON.stringify([{ icon: 'receipt_long', label: 'View order', event: 'view-order' }]);

const PAYOUT_STATUS_LABEL: Record<string, string> = { PENDING: 'Pending', PROCESSING: 'Processing', PAID: 'Paid', FAILED: 'Failed' };
const PAYOUT_COLUMNS = JSON.stringify([
  { key: 'Date', label: 'Date', sortable: true },
  { key: 'Amount', label: 'Amount', sortable: true },
  { key: 'Items', label: 'Vouchers', sortable: true },
  { key: 'Reference', label: 'Reference', sortable: true },
  { key: 'Status', label: 'Status', sortable: true, type: 'status', statusMap: { Pending: 'warning', Processing: 'info', Paid: 'success', Failed: 'error' } },
]);

function toStatementRow(row: MyEarningsStatementRow): Record<string, string> {
  return {
    Purchase: row.itemName ?? '—',
    'Voucher Detail': `Voucher ${row.voucherCode}${row.orderId ? ` · Order ${shortOrderNumber(row.orderId)}` : ''}`,
    'Customer Paid': formatINR(row.customerPaid),
    Commission: formatINR(row.commission),
    'My Share': formatINR(row.share),
    'Payout Status': payoutLabel(row),
    __orderId: row.orderId ?? '',
  };
}

interface TableParams {
  page: number;
  pageSize: number;
  search: string;
}

/**
 * Vendor "Earnings & Payouts" (`/account/vendor-payments`, `vendor-portal.payments`). Read-only:
 * payout controls stay super-admin-only. Four balance cards, the order-wise statement (server-side search and paging)
 * and the payout history. Data is `GET /settlements/me/earnings`, a vendor-safe shape (no raw
 * voucher rows, audit trail or full account number).
 */
export function EarningsPayouts() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState<MyEarnings | null>(null);
  const [statementTotal, setStatementTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const [params, setParams] = useState<TableParams>({ page: 1, pageSize: 10, search: '' });
  const tableRef = useRef<HTMLElement>(null);
  const payoutTableRef = useRef<HTMLElement>(null);
  const [payoutSort, setPayoutSort] = useState<{ key: string; dir: 'asc' | 'desc' | '' }>({ key: '', dir: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setForbidden(false);
    try {
      const { data: earnings, meta } = await getMyEarnings(token, { page: params.page, pageSize: params.pageSize, search: params.search || undefined });
      setData(earnings);
      setStatementTotal(meta?.total ?? earnings.statement.length);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 403) setForbidden(true);
      else setError(err instanceof ApiRequestError ? err.message : 'Could not load your earnings.');
    } finally {
      setLoading(false);
    }
  }, [token, params]);

  useEffect(() => {
    load();
  }, [load]);

  // The table only exists once data has loaded, so re-attach when it first appears.
  const hasData = data !== null;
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
      if (d.action === 'view-order' && typeof orderId === 'string' && orderId) {
        navigate(`/account/vendor-orders/${orderId}`, { state: { backTo: `${location.pathname}${location.search}` } });
      }
    };
    el.addEventListener('sky-dt-params-change', onParams);
    el.addEventListener('sky-dt-row-action', onAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParams);
      el.removeEventListener('sky-dt-row-action', onAction);
    };
  }, [navigate, location.pathname, location.search, hasData]);

  // The payout table is a single page and only exists when there are payouts.
  const hasPayouts = (data?.payoutHistory.length ?? 0) > 0;
  useEffect(() => {
    const el = payoutTableRef.current;
    if (!el) return;
    const onParams = (e: Event) => {
      const d = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      setPayoutSort({ key: d.sortKey, dir: d.sortDir });
    };
    el.addEventListener('sky-dt-params-change', onParams);
    return () => el.removeEventListener('sky-dt-params-change', onParams);
  }, [hasPayouts]);

  const statementRows = useMemo(() => JSON.stringify(data?.statement.map(toStatementRow) ?? []), [data]);
  const payoutRows = useMemo(() => {
    const payouts = [...(data?.payoutHistory ?? [])];
    // Sort on the real value (time, amount, count), not the formatted text shown in the cell.
    const value = (p: (typeof payouts)[number]): string | number => {
      if (payoutSort.key === 'Date') return Date.parse(p.date);
      if (payoutSort.key === 'Amount') return Number(p.amount);
      if (payoutSort.key === 'Items') return p.itemCount;
      if (payoutSort.key === 'Reference') return p.reference ?? '';
      return PAYOUT_STATUS_LABEL[p.status] ?? p.status;
    };
    if (payoutSort.key) {
      payouts.sort((a, b) => {
        const x = value(a);
        const y = value(b);
        const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
        return payoutSort.dir === 'desc' ? -cmp : cmp;
      });
    }
    return JSON.stringify(
      payouts.map((p) => ({
        Date: new Date(p.date).toLocaleDateString(),
        Amount: formatINR(p.amount),
        Items: String(p.itemCount),
        Reference: p.reference ?? '—',
        Status: PAYOUT_STATUS_LABEL[p.status] ?? p.status,
      })),
    );
  }, [data, payoutSort]);

  const totals = data?.totals;

  return (
    <div className="admin-page admin-page--wide vendor-portal">
      <title>Earnings &amp; Payouts · MSD</title>
      <meta name="robots" content="noindex" />
      <header className="page-head">
        <div>
          <h1>Earnings &amp; Payouts</h1>
          <p>What you have earned, what is ready to be paid, and what has reached your account.</p>
        </div>
      </header>

      {forbidden && <p className="empty-state">Your account doesn’t have access to earnings data yet — ask your SuperAdmin to grant it.</p>}
      {error && <p className="error-state" role="alert">{error}</p>}

      {loading && !data ? (
        <p className="loading-state" role="status">Loading your earnings…</p>
      ) : data && totals ? (
        <>
          <div className="vendor-payment-cards">
            {[
              { label: 'Service Pending', amount: totals.pending, note: 'Your share awaiting service completion.' },
              { label: 'On Hold', amount: totals.onHold, note: 'Within the hold period or under dispute.' },
              { label: 'Ready for Payout', amount: totals.eligible, note: 'Eligible for the next payout.' },
              { label: 'Received', amount: totals.received, note: totals.processing > 0 ? `Already paid to your bank account. ${formatINR(totals.processing)} more is being processed.` : 'Already paid to your bank account.' },
            ].map((card) => (
              <sky-card key={card.label} variant="outlined">
                <h2 className="vendor-card-label">{card.label}</h2>
                <p className="vendor-card-amount">{formatINR(card.amount)}</p>
                <p className="field-hint">{card.note}</p>
              </sky-card>
            ))}
          </div>
          <section aria-labelledby="my-statement-title">
            <h2 id="my-statement-title" className="section-title">Order-wise statement</h2>
            {statementTotal === 0 && !params.search ? (
              <p className="empty-state">No vouchers yet.</p>
            ) : (
              <sky-data-table no-skeleton
                ref={tableRef as RefObject<HTMLElement>}
                caption="Order-wise statement"
                columns={STATEMENT_COLUMNS}
                rows={statementRows}
                total={statementTotal}
                page={params.page}
                page-size={params.pageSize}
                loading={loading}
                searchable
                search-placeholder="Search by purchase or voucher…"
                actions={STATEMENT_ACTIONS}
              />
            )}
          </section>

          <section aria-labelledby="payout-history-title">
            <h2 id="payout-history-title" className="section-title">Payout history</h2>
            {data.payoutHistory.length === 0 ? (
              <p className="empty-state">No payouts received yet.</p>
            ) : (
              <sky-data-table no-skeleton
                ref={payoutTableRef as RefObject<HTMLElement>}
                caption="Payout history"
                columns={PAYOUT_COLUMNS}
                rows={payoutRows}
                total={data.payoutHistory.length}
                page={1}
                page-size={data.payoutHistory.length}
              />
            )}
          </section>
        </>
      ) : (
        !forbidden && !error && <p className="empty-state">No earnings data yet.</p>
      )}
    </div>
  );
}

export default EarningsPayouts;
