import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { MdDialog } from '@material/web/dialog/dialog.js';
import { useSearchParams } from 'react-router-dom';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import {
  Dialog,
  FilledButton,
  OutlinedSelect,
  OutlinedTextField,
  SelectOption,
  TextButton,
} from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import {
  listDisputes,
  getDispute,
  resolveDispute,
  type DisputeDetail,
  type DisputeListRow,
  type DisputeResolutionType,
  type DisputeStatus,
} from '../../../../api/rbac/disputes';
import { createRefund, listRefundsForOrderItem, type Refund } from '../../../../api/rbac/refunds';
import { listVendors, type Vendor } from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';

const STATUS_LABEL: Record<DisputeStatus, string> = { OPEN: 'Open', UNDER_REVIEW: 'Under review', RESOLVED: 'Resolved' };

const DISPUTE_COLUMNS = JSON.stringify([
  { key: 'Voucher', label: 'Voucher' },
  { key: 'Vendor', label: 'Vendor' },
  { key: 'Customer', label: 'Customer' },
  { key: 'Reason', label: 'Reason' },
  { key: 'Amount', label: 'Amount' },
  {
    key: 'Status',
    label: 'Status',
    type: 'status',
    statusMap: { Open: 'warning', 'Under review': 'info', Resolved: 'success' },
  },
  { key: 'Raised', label: 'Raised', type: 'date' },
]);

const STATUS_FILTER_OPTIONS = JSON.stringify(
  (Object.keys(STATUS_LABEL) as DisputeStatus[]).map((s) => ({ label: STATUS_LABEL[s], value: s })),
);

interface TableParams {
  page: number;
  pageSize: number;
  status: DisputeStatus | '';
}

const DEFAULT_PARAMS: TableParams = { page: 1, pageSize: 10, status: '' };

/**
 * Super-Admin "Refunds & Disputes" — the admin review surface for customer-raised disputes
 * (`accounts.refunds-disputes:{view,status_change,approve,reject}`) plus the standalone admin
 * refund action (`accounts.refunds-disputes:approve`). A `sky-data-table` whose row actions open
 * a Resolve dialog, an independent Create Refund dialog, and a refunds-for-this-item dialog.
 */
export function RefundsDisputesPage() {
  const { token, can } = useAuth();
  const canApprove = can('accounts.refunds-disputes', 'approve');
  const canReject = can('accounts.refunds-disputes', 'reject');
  const canStatusChange = can('accounts.refunds-disputes', 'status_change');

  const [searchParams, setSearchParams] = useSearchParams();
  const params = useMemo<TableParams>(
    () => ({
      page: Number(searchParams.get('page')) || DEFAULT_PARAMS.page,
      pageSize: Number(searchParams.get('pageSize')) || DEFAULT_PARAMS.pageSize,
      status: (searchParams.get('status') as DisputeStatus | null) ?? DEFAULT_PARAMS.status,
    }),
    [searchParams],
  );
  const tableRef = useRef<HTMLElement>(null);

  const [rows, setRows] = useState<DisputeListRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vendors, setVendors] = useState<Vendor[]>([]);

  useEffect(() => {
    listVendors(token, { pageSize: 100 }).then(({ data }) => setVendors(data)).catch(() => setVendors([]));
  }, [token]);
  const vendorName = (id: string) => vendors.find((v) => v.id === id)?.businessName ?? id;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, meta } = await listDisputes(token, { page: params.page, pageSize: params.pageSize, status: params.status || undefined });
      setRows(data);
      setTotal(meta?.total ?? data.length);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not load disputes.');
    } finally {
      setLoading(false);
    }
  }, [token, params]);

  useEffect(() => {
    load();
  }, [load]);

  // ─── Resolve dialog ──────────────────────────────────────────────────────────
  const resolveDialogRef = useRef<MdDialog>(null);
  const [resolveTarget, setResolveTarget] = useState<DisputeDetail | null>(null);
  const [resolveType, setResolveType] = useState<DisputeResolutionType | ''>('');
  const [resolveNotes, setResolveNotes] = useState('');
  const [resolveError, setResolveError] = useState('');
  const [resolveSaving, setResolveSaving] = useState(false);

  const openResolve = async (id: string) => {
    setResolveError('');
    try {
      const { data } = await getDispute(token, id);
      setResolveTarget(data);
      setResolveType('');
      setResolveNotes('');
      resolveDialogRef.current?.show();
    } catch (err) {
      showSnackbar(err instanceof ApiRequestError ? err.message : 'Could not load this dispute.', { variant: 'error' });
    }
  };

  const submitResolve = async () => {
    if (!resolveTarget || !resolveType) return;
    setResolveSaving(true);
    setResolveError('');
    try {
      await resolveDispute(token, resolveTarget.id, { resolutionType: resolveType, resolutionNotes: resolveNotes.trim() || undefined });
      resolveDialogRef.current?.close();
      showSnackbar('Dispute resolved.', { variant: 'success' });
      if (resolveType === 'REFUNDED') {
        openRefund({ orderItemId: resolveTarget.orderItemId, entitlementId: resolveTarget.entitlementId ?? undefined, disputeId: resolveTarget.id });
      }
      await load();
    } catch (err) {
      setResolveError(err instanceof ApiRequestError ? err.message : 'Could not resolve this dispute.');
    } finally {
      setResolveSaving(false);
    }
  };

  // ─── Create Refund dialog (standalone, or chained off a REFUNDED resolve) ───
  const refundDialogRef = useRef<MdDialog>(null);
  const [refundCtx, setRefundCtx] = useState<{ orderItemId: string; entitlementId?: string; disputeId?: string } | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundType, setRefundType] = useState<'FULL' | 'PARTIAL'>('FULL');
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState('');
  const [refundSaving, setRefundSaving] = useState(false);

  const openRefund = (ctx: { orderItemId: string; entitlementId?: string; disputeId?: string }) => {
    setRefundCtx(ctx);
    setRefundAmount('');
    setRefundType('FULL');
    setRefundReason('');
    setRefundError('');
    refundDialogRef.current?.show();
  };

  const submitRefund = async () => {
    if (!refundCtx) return;
    const amount = Number(refundAmount);
    if (!amount || amount <= 0) {
      setRefundError('Enter a refund amount greater than zero.');
      return;
    }
    setRefundSaving(true);
    setRefundError('');
    try {
      await createRefund(token, {
        orderItemId: refundCtx.orderItemId,
        entitlementId: refundCtx.entitlementId,
        disputeId: refundCtx.disputeId,
        amount,
        type: refundType,
        reason: refundReason.trim() || undefined,
      });
      refundDialogRef.current?.close();
      showSnackbar('Refund recorded.', { variant: 'success' });
    } catch (err) {
      setRefundError(err instanceof ApiRequestError ? err.message : 'Could not record this refund.');
    } finally {
      setRefundSaving(false);
    }
  };

  // ─── View refunds for an order item ──────────────────────────────────────────
  const viewRefundsDialogRef = useRef<MdDialog>(null);
  const [viewedRefunds, setViewedRefunds] = useState<Refund[]>([]);

  const openViewRefunds = async (orderItemId: string) => {
    try {
      const { data } = await listRefundsForOrderItem(token, orderItemId);
      setViewedRefunds(data);
      viewRefundsDialogRef.current?.show();
    } catch (err) {
      showSnackbar(err instanceof ApiRequestError ? err.message : 'Could not load refunds for this item.', { variant: 'error' });
    }
  };

  // ─── sky-data-table wiring ───────────────────────────────────────────────────
  const tableRows = useMemo(
    () =>
      JSON.stringify(
        rows.map((row) => ({
          Voucher: row.entitlement?.voucherCode ?? '—',
          Vendor: row.entitlement ? vendorName(row.entitlement.vendorId) : '—',
          Customer: row.customer.name ?? '—',
          Reason: row.reason,
          Amount: row.entitlement ? `₹${row.entitlement.grossAmount}` : '—',
          Status: STATUS_LABEL[row.status],
          Raised: row.createdAt,
          'Dispute ID': row.id,
        })),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- vendorName reads `vendors`
    [rows, vendors],
  );

  const tableActions = useMemo(
    () =>
      JSON.stringify([
        ...(canStatusChange || canApprove || canReject ? [{ icon: 'task_alt', label: 'Resolve', event: 'resolve' }] : []),
        ...(canApprove ? [{ icon: 'currency_rupee', label: 'Refund', event: 'refund' }] : []),
        { icon: 'receipt_long', label: 'View refunds', event: 'view-refunds' },
      ]),
    [canStatusChange, canApprove, canReject],
  );

  // Latest handlers, so the one-time listeners below never act on a stale closure.
  const onRowActionRef = useRef<(action: string, disputeId: string) => void>(() => undefined);
  onRowActionRef.current = (action, disputeId) => {
    const row = rows.find((r) => r.id === disputeId);
    if (!row) return;
    if (action === 'resolve') {
      if (row.status === 'RESOLVED') showSnackbar('This dispute is already resolved.', { variant: 'info' });
      else void openResolve(row.id);
    } else if (action === 'refund') {
      openRefund({ orderItemId: row.orderItemId, entitlementId: row.entitlementId ?? undefined, disputeId: row.id });
    } else if (action === 'view-refunds') {
      void openViewRefunds(row.orderItemId);
    }
  };

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const onParamsChange = (e: Event) => {
      const detail = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      setSearchParams((prev) => {
        const usp = new URLSearchParams(prev);
        usp.set('page', String(detail.page));
        usp.set('pageSize', String(detail.pageSize));
        if (detail.filter) usp.set('status', detail.filter);
        else usp.delete('status');
        return usp;
      });
    };
    const onRowAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; row: Record<string, unknown> }>).detail;
      onRowActionRef.current(detail.action, String(detail.row['Dispute ID']));
    };
    el.addEventListener('sky-dt-params-change', onParamsChange);
    el.addEventListener('sky-dt-row-action', onRowAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParamsChange);
      el.removeEventListener('sky-dt-row-action', onRowAction);
    };
  }, [setSearchParams]);

  return (
    <div className="admin-page admin-page--wide">
      <title>Refunds &amp; Disputes · MSD</title>
      <header className="page-head">
        <div>
          <h1>Refunds &amp; Disputes</h1>
          <p>Customer-raised disputes, scoped to one voucher each — review, resolve, and refund.</p>
        </div>
      </header>

      {error && <p className="error-state" role="alert">{error}</p>}

      <sky-data-table no-skeleton
        ref={tableRef as RefObject<HTMLElement>}
        caption="Disputes"
        columns={DISPUTE_COLUMNS}
        rows={tableRows}
        total={total}
        page={params.page}
        page-size={params.pageSize}
        loading={loading}
        filter-label="Status"
        filter-options={STATUS_FILTER_OPTIONS}
        actions={tableActions}
      />

      <Dialog ref={resolveDialogRef} onClose={() => setResolveTarget(null)}>
        <div slot="headline">Resolve dispute</div>
        <div slot="content" className="form-grid">
          {resolveTarget && (
            <>
              <p className="field-hint">Voucher {resolveTarget.entitlement?.voucherCode ?? '—'} · {resolveTarget.reason}</p>
              {resolveTarget.description && <p className="field-hint">{resolveTarget.description}</p>}
              <OutlinedSelect label="Resolution" value={resolveType} onChange={(e: Event) => setResolveType((e.target as HTMLSelectElement).value as DisputeResolutionType)}>
                <SelectOption value=""><div slot="headline">Select…</div></SelectOption>
                {canApprove && <SelectOption value="REFUNDED"><div slot="headline">Refunded — claim upheld</div></SelectOption>}
                {canReject && <SelectOption value="NO_ACTION"><div slot="headline">No action — claim not upheld</div></SelectOption>}
                {canReject && <SelectOption value="OTHER"><div slot="headline">Other</div></SelectOption>}
              </OutlinedSelect>
              <OutlinedTextField
                label="Resolution notes"
                type="textarea"
                rows={3}
                value={resolveNotes}
                onInput={(e: Event) => setResolveNotes((e.target as HTMLTextAreaElement).value)}
              />
              {resolveError && <p className="error-state" role="alert">{resolveError}</p>}
            </>
          )}
        </div>
        <div slot="actions">
          <TextButton onClick={() => resolveDialogRef.current?.close()}>Cancel</TextButton>
          <FilledButton onClick={submitResolve} disabled={!resolveType || resolveSaving}>
            {resolveSaving ? 'Resolving…' : 'Resolve'}
          </FilledButton>
        </div>
      </Dialog>

      <Dialog ref={refundDialogRef} onClose={() => setRefundCtx(null)}>
        <div slot="headline">Create refund</div>
        <div slot="content" className="form-grid">
          <OutlinedTextField
            label="Amount (₹)"
            type="number"
            min="0"
            step="0.01"
            value={refundAmount}
            onInput={(e: Event) => setRefundAmount((e.target as HTMLInputElement).value)}
          />
          <OutlinedSelect label="Type" value={refundType} onChange={(e: Event) => setRefundType((e.target as HTMLSelectElement).value as 'FULL' | 'PARTIAL')}>
            <SelectOption value="FULL"><div slot="headline">Full</div></SelectOption>
            <SelectOption value="PARTIAL"><div slot="headline">Partial</div></SelectOption>
          </OutlinedSelect>
          <OutlinedTextField
            label="Reason (optional)"
            value={refundReason}
            onInput={(e: Event) => setRefundReason((e.target as HTMLInputElement).value)}
          />
          {refundError && <p className="error-state" role="alert">{refundError}</p>}
        </div>
        <div slot="actions">
          <TextButton onClick={() => refundDialogRef.current?.close()}>Cancel</TextButton>
          <FilledButton onClick={submitRefund} disabled={refundSaving}>
            {refundSaving ? 'Recording…' : 'Record Refund'}
          </FilledButton>
        </div>
      </Dialog>

      <Dialog ref={viewRefundsDialogRef}>
        <div slot="headline">Refunds for this item</div>
        <div slot="content" className="form-grid">
          {viewedRefunds.length === 0 ? (
            <p className="empty-state">No refunds recorded for this item.</p>
          ) : (
            viewedRefunds.map((r) => (
              <p key={r.id} className="field-hint">
                ₹{r.amount} · {r.type} · {r.status} · {new Date(r.createdAt).toLocaleDateString()}
              </p>
            ))
          )}
        </div>
        <div slot="actions">
          <TextButton onClick={() => viewRefundsDialogRef.current?.close()}>Close</TextButton>
        </div>
      </Dialog>
    </div>
  );
}

export default RefundsDisputesPage;
