import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { MdDialog } from '@material/web/dialog/dialog.js';
import { Link, useParams } from 'react-router-dom';
import {
  Dialog,
  Divider,
  FilledButton,
  Icon,
  List,
  ListItem,
  OutlinedButton,
  OutlinedTextField,
  TextButton,
} from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import {
  getMemberSettlementDetail,
  recordMemberPayout,
  setVendorCommissionRate,
  type MemberSettlementDetail,
  type PurchaseEntitlement,
} from '../../../../api/rbac/settlements';
import { getVendor, type Vendor } from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import { formatINR } from '../../../../utils/format';
import { useSetBreadcrumbs } from '../../../admin/breadcrumb-context';

const ENTITLEMENT_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Not started',
  STARTED: 'Started',
  OTP_REQUESTED: 'OTP requested',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
};

const SETTLEMENT_STATUS_LABEL: Record<string, string> = {
  PENDING_FULFILMENT: 'Pending fulfilment',
  ON_HOLD: 'On hold',
  DISPUTED_BLOCKED: 'Disputed — blocked',
  PROCESSING: 'Processing',
  PAID: 'Paid',
  FAILED: 'Failed',
  VOID: 'Void',
};

const FULFILMENT_KIND_LABEL: Record<string, string> = {
  SERVICE_SESSION: 'Service',
  PRODUCT_PICKUP: 'Product pickup',
  PRODUCT_SHIPPED: 'Product shipped',
};

const PAYOUT_STATUS_LABEL: Record<string, string> = { PAID: 'Paid', PROCESSING: 'Processing', FAILED: 'Failed', VOID: 'Void' };

/** Status chips: `type: 'status'` columns map the cell text to a tone. */
const SETTLEMENT_TONES = { 'Pending fulfilment': 'neutral', 'On hold': 'warning', 'Disputed — blocked': 'error', Processing: 'info', Paid: 'success', Failed: 'error', Void: 'neutral' };
const ENTITLEMENT_TONES = { 'Not started': 'neutral', Started: 'info', 'OTP requested': 'info', Completed: 'success', Cancelled: 'error', Refunded: 'warning' };

const STATEMENT_COLUMNS = JSON.stringify([
  { key: 'Voucher', label: 'Voucher' },
  { key: 'Item', label: 'Item' },
  { key: 'Fulfilment', label: 'Fulfilment' },
  { key: 'Status', label: 'Status', type: 'status', statusMap: ENTITLEMENT_TONES },
  { key: 'Gross', label: 'Gross' },
  { key: 'Commission', label: 'Commission' },
  { key: 'Vendor share', label: 'Vendor share' },
  { key: 'Settlement', label: 'Settlement', type: 'status', statusMap: SETTLEMENT_TONES },
]);
const ELIGIBLE_COLUMNS = JSON.stringify([
  { key: 'Voucher', label: 'Voucher' },
  { key: 'Item', label: 'Item' },
  { key: 'Hold until', label: 'Hold until' },
  { key: 'Payable', label: 'Payable' },
]);
const PAYOUT_COLUMNS = JSON.stringify([
  { key: 'Date', label: 'Date' },
  { key: 'Amount', label: 'Amount' },
  { key: 'Items', label: 'Items' },
  { key: 'Reference', label: 'Reference' },
  { key: 'Status', label: 'Status', type: 'status', statusMap: { Paid: 'success', Processing: 'info', Failed: 'error', Void: 'neutral' } },
]);
const AUDIT_COLUMNS = JSON.stringify([
  { key: 'Action', label: 'Action' },
  { key: 'When', label: 'When' },
]);

function payable(e: PurchaseEntitlement): number {
  return e.adjustments.reduce((sum, a) => sum + Number(a.amount), Number(e.memberShareAmount));
}

/**
 * Super-Admin Member Settlement detail (`/account/accounts/vendor-settlements/:vendorId`) —
 * bank details, the order-wise statement, eligible-for-payout selection + "Record Bank Payment",
 * payout history, and the audit trail. Mirrors `vendor-detail-page.tsx`'s Overview-of-cards
 * shape. `POST /settlements/members/:vendorId/payouts` is double-gated server-side
 * (`accounts.member-settlements:approve` AND `requireSuperAdmin()`) — the "Record Bank Payment"
 * action is hidden unless BOTH hold here too, matching that explicit backend exception.
 */
export function VendorSettlementDetailPage() {
  const { vendorId = '' } = useParams<{ vendorId: string }>();
  const { token, can, bootstrap } = useAuth();

  const canEditCommission = can('accounts.member-settlements', 'status_change');
  const canApprove = can('accounts.member-settlements', 'approve');
  const isSuperAdmin = bootstrap?.roles.some((r) => r.isSuperAdmin) ?? false;
  const canRecordPayout = canApprove && isSuperAdmin;

  const [detail, setDetail] = useState<MemberSettlementDetail | null>(null);
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(
    async (silent = false) => {
      if (!vendorId) return;
      if (!silent) setLoading(true);
      try {
        const [{ data: d }, { data: v }] = await Promise.all([
          getMemberSettlementDetail(token, vendorId),
          getVendor(token, vendorId),
        ]);
        setDetail(d);
        setVendor(v);
        setLoadError('');
      } catch (err) {
        if (!silent) setLoadError(err instanceof ApiRequestError ? err.message : 'Could not load this vendor’s settlement.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, vendorId],
  );

  useEffect(() => {
    load();
  }, [load]);

  const name = vendor?.businessName ?? detail?.vendor.businessName ?? 'Vendor';
  useSetBreadcrumbs([
    { label: 'Accounts' },
    { label: 'Vendor Settlements', to: '/account/accounts/vendor-settlements' },
    { label: name },
  ]);

  // ─── Commission override ────────────────────────────────────────────────────
  const commissionDialogRef = useRef<MdDialog>(null);
  const [commissionValue, setCommissionValue] = useState('');
  const [commissionError, setCommissionError] = useState('');
  const [commissionSaving, setCommissionSaving] = useState(false);

  const openCommissionDialog = () => {
    setCommissionValue(vendor?.commissionRatePercent ?? '');
    setCommissionError('');
    commissionDialogRef.current?.show();
  };

  const submitCommission = async () => {
    setCommissionSaving(true);
    setCommissionError('');
    try {
      const trimmed = commissionValue.trim();
      const value = trimmed === '' ? null : Number(trimmed);
      if (value !== null && (Number.isNaN(value) || value < 0 || value > 100)) {
        setCommissionError('Enter a percentage between 0 and 100, or leave it blank to clear the override.');
        setCommissionSaving(false);
        return;
      }
      // Same rate as the one already stored: no API call and no "Commission rate updated." message.
      const stored = vendor?.commissionRatePercent == null ? null : Number(vendor.commissionRatePercent);
      if (skipIfUnchanged(value, stored)) {
        commissionDialogRef.current?.close();
        setCommissionSaving(false);
        return;
      }
      await setVendorCommissionRate(token, vendorId, value);
      commissionDialogRef.current?.close();
      showSnackbar('Commission rate updated.', { variant: 'success' });
      await load(true);
    } catch (err) {
      setCommissionError(err instanceof ApiRequestError ? err.message : 'Could not update the commission rate.');
    } finally {
      setCommissionSaving(false);
    }
  };

  // ─── Eligible items selection + Record Bank Payment ─────────────────────────
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const payoutDialogRef = useRef<MdDialog>(null);
  const [reference, setReference] = useState('');
  const [transferDate, setTransferDate] = useState('');
  const [proofStorageKey, setProofStorageKey] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [payoutError, setPayoutError] = useState('');
  const [payoutSaving, setPayoutSaving] = useState(false);

  // `sky-data-table` keeps its own ticks by row position, so it is remounted (new key) after a
  // payout instead of trying to clear them from here.
  const eligibleTableRef = useRef<HTMLElement>(null);
  const [eligibleTableKey, setEligibleTableKey] = useState(0);
  useEffect(() => {
    const el = eligibleTableRef.current;
    if (!el) return;
    const onSelect = (e: Event) => {
      const rows = (e as CustomEvent<{ selected: Record<string, unknown>[] }>).detail.selected;
      setSelected(new Set(rows.map((r) => String(r['Voucher Id']))));
    };
    el.addEventListener('sky-dt-row-select', onSelect);
    return () => el.removeEventListener('sky-dt-row-select', onSelect);
  }, [detail, eligibleTableKey]);

  const openPayoutDialog = () => {
    if (selected.size === 0) return;
    setReference('');
    setTransferDate('');
    setProofStorageKey('');
    setPayoutError('');
    setIdempotencyKey(crypto.randomUUID());
    payoutDialogRef.current?.show();
  };

  const submitPayout = async () => {
    setPayoutSaving(true);
    setPayoutError('');
    try {
      await recordMemberPayout(token, vendorId, {
        entitlementIds: [...selected],
        reference: reference.trim() || undefined,
        transferDate: transferDate ? new Date(transferDate).toISOString() : undefined,
        proofStorageKey: proofStorageKey.trim() || undefined,
        idempotencyKey,
      });
      payoutDialogRef.current?.close();
      showSnackbar('Payout recorded.', { variant: 'success' });
      setSelected(new Set());
      setEligibleTableKey((k) => k + 1);
      await load(true);
    } catch (err) {
      setPayoutError(err instanceof ApiRequestError ? err.message : 'Could not record this payout.');
    } finally {
      setPayoutSaving(false);
    }
  };

  const selectedTotal = [...selected].reduce((sum, id) => {
    const item = detail?.eligibleItems.find((e) => e.id === id);
    return item ? sum + payable(item) : sum;
  }, 0);

  if (loading) {
    return (
      <div className="admin-page admin-page--wide">
        <p className="loading-state">Loading vendor settlement…</p>
      </div>
    );
  }
  if (loadError || !detail) {
    return (
      <div className="admin-page admin-page--wide">
        <p className="error-state" role="alert">{loadError || 'Vendor settlement not found.'}</p>
        <Link to="/account/accounts/vendor-settlements">Back to Vendor Settlements</Link>
      </div>
    );
  }

  const bankComplete = Boolean(detail.vendor.bankAccountHolder && detail.vendor.bankAccountNumber && detail.vendor.bankIfsc);

  return (
    <div className="admin-page admin-page--wide">
      <title>{`${name} · Vendor Settlement · MSD`}</title>
      <header className="page-head">
        <div>
          <h1>{name}</h1>
          <p>Bank details, order-wise statement, payout history, and audit trail.</p>
        </div>
      </header>

      <section aria-labelledby="bank-details-title">
        <h2 id="bank-details-title" className="section-title">Bank details</h2>
        {!bankComplete && <p className="error-state" role="alert">Bank details are incomplete — a payout cannot be recorded until they are added.</p>}
        <sky-card aria-label="Bank details">
          <List>
            <ListItem>
              <Icon slot="start" aria-hidden="true">person</Icon>
              <div slot="headline">{detail.vendor.bankAccountHolder ?? 'Not added'}</div>
              <div slot="supporting-text">Account holder</div>
            </ListItem>
            <ListItem>
              <Icon slot="start" aria-hidden="true">account_balance</Icon>
              <div slot="headline">{detail.vendor.bankName ?? 'Not added'}</div>
              <div slot="supporting-text">Bank</div>
            </ListItem>
            <ListItem>
              <Icon slot="start" aria-hidden="true">pin</Icon>
              <div slot="headline">{detail.vendor.bankAccountNumber ?? 'Not added'}</div>
              <div slot="supporting-text">Account number</div>
            </ListItem>
            <ListItem>
              <Icon slot="start" aria-hidden="true">tag</Icon>
              <div slot="headline">{detail.vendor.bankIfsc ?? 'Not added'}</div>
              <div slot="supporting-text">IFSC</div>
            </ListItem>
            <ListItem>
              <Icon slot="start" aria-hidden="true">qr_code_2</Icon>
              <div slot="headline">{detail.vendor.upiId ?? 'Not added'}</div>
              <div slot="supporting-text">UPI ID</div>
            </ListItem>
          </List>
          {canEditCommission && (
            <>
              <Divider />
              <ListItem>
                <Icon slot="start" aria-hidden="true">percent</Icon>
                <div slot="headline">{vendor?.commissionRatePercent ? `${vendor.commissionRatePercent}% (override)` : 'Using default rate'}</div>
                <div slot="supporting-text">Commission rate</div>
                <OutlinedButton slot="end" onClick={openCommissionDialog}>Edit</OutlinedButton>
              </ListItem>
            </>
          )}
        </sky-card>
      </section>

      <section aria-labelledby="statement-title">
        <h2 id="statement-title" className="section-title">Order-wise statement ({detail.statement.length})</h2>
        {detail.statement.length === 0 ? (
          <p className="empty-state">No vouchers yet for this vendor.</p>
        ) : (
          <sky-data-table no-skeleton
            caption="Order-wise statement"
            columns={STATEMENT_COLUMNS}
            rows={JSON.stringify(
              detail.statement.map((row) => ({
                Voucher: row.voucherCode,
                Item: row.orderItem?.itemName ?? '—',
                Fulfilment: FULFILMENT_KIND_LABEL[row.fulfilmentKind] ?? row.fulfilmentKind,
                Status: ENTITLEMENT_STATUS_LABEL[row.entitlementStatus] ?? row.entitlementStatus,
                Gross: formatINR(Number(row.grossAmount)),
                Commission: formatINR(Number(row.commissionAmount)),
                'Vendor share': formatINR(payable(row)),
                Settlement: SETTLEMENT_STATUS_LABEL[row.settlementStatus] ?? row.settlementStatus,
              })),
            )}
            total={detail.statement.length}
            page={1}
            page-size={Math.max(10, detail.statement.length)}
          />
        )}
      </section>

      <section aria-labelledby="eligible-title">
        <h2 id="eligible-title" className="section-title">Ready for payout ({detail.eligibleItems.length})</h2>
        {detail.eligibleItems.length === 0 ? (
          <p className="empty-state">Nothing is eligible for payout right now.</p>
        ) : (
          <>
            <sky-data-table no-skeleton
              key={eligibleTableKey}
              ref={eligibleTableRef as RefObject<HTMLElement>}
              caption="Ready for payout"
              columns={ELIGIBLE_COLUMNS}
              rows={JSON.stringify(
                detail.eligibleItems.map((row) => ({
                  Voucher: row.voucherCode,
                  Item: row.orderItem?.itemName ?? '—',
                  'Hold until': row.holdUntil ? new Date(row.holdUntil).toLocaleString() : '—',
                  Payable: formatINR(payable(row)),
                  'Voucher Id': row.id,
                })),
              )}
              total={detail.eligibleItems.length}
              page={1}
              page-size={Math.max(10, detail.eligibleItems.length)}
              selectable
            />
            {canRecordPayout ? (
              <p className="field-hint">
                {selected.size} selected · ₹{selectedTotal.toFixed(2)} total{' '}
                <FilledButton disabled={selected.size === 0 || !bankComplete} onClick={openPayoutDialog}>
                  Record Bank Payment
                </FilledButton>
              </p>
            ) : (
              <p className="field-hint">Recording a payout is restricted to a SuperAdmin.</p>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="payout-history-title">
        <h2 id="payout-history-title" className="section-title">Payout history ({detail.payoutHistory.length})</h2>
        {detail.payoutHistory.length === 0 ? (
          <p className="empty-state">No payouts recorded yet.</p>
        ) : (
          <sky-data-table no-skeleton
            caption="Payout history"
            columns={PAYOUT_COLUMNS}
            rows={JSON.stringify(
              detail.payoutHistory.map((p) => ({
                Date: new Date(p.transferDate ?? p.createdAt).toLocaleDateString(),
                Amount: formatINR(Number(p.amount)),
                Items: p.items.length,
                Reference: p.reference ?? '—',
                Status: PAYOUT_STATUS_LABEL[p.status] ?? p.status,
              })),
            )}
            total={detail.payoutHistory.length}
            page={1}
            page-size={Math.max(10, detail.payoutHistory.length)}
          />
        )}
      </section>

      <section aria-labelledby="audit-title">
        <h2 id="audit-title" className="section-title">Audit trail ({detail.auditTrail.length})</h2>
        {detail.auditTrail.length === 0 ? (
          <p className="empty-state">No payout audit entries yet.</p>
        ) : (
          <sky-data-table no-skeleton
            caption="Audit trail"
            columns={AUDIT_COLUMNS}
            rows={JSON.stringify(detail.auditTrail.map((entry) => ({ Action: entry.action, When: new Date(entry.createdAt).toLocaleString() })))}
            total={detail.auditTrail.length}
            page={1}
            page-size={Math.max(10, detail.auditTrail.length)}
          />
        )}
      </section>

      <Dialog ref={commissionDialogRef}>
        <div slot="headline">Commission rate override</div>
        <div slot="content" className="form-grid">
          <OutlinedTextField
            label="Commission % (leave blank to use the default rate)"
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={commissionValue}
            onInput={(e: Event) => setCommissionValue((e.target as HTMLInputElement).value)}
          />
          {commissionError && <p className="error-state" role="alert">{commissionError}</p>}
        </div>
        <div slot="actions">
          <TextButton onClick={() => commissionDialogRef.current?.close()}>Cancel</TextButton>
          <FilledButton onClick={submitCommission} disabled={commissionSaving}>
            {commissionSaving ? 'Saving…' : 'Save'}
          </FilledButton>
        </div>
      </Dialog>

      {canRecordPayout && (
      <Dialog ref={payoutDialogRef}>
        <div slot="headline">Record Bank Payment</div>
        <div slot="content" className="form-grid">
          <p className="field-hint">
            Recording {selected.size} item(s) · ₹{selectedTotal.toFixed(2)} total. This only RECORDS a bank
            transfer that has already happened outside this system — no live payout API is called.
          </p>
          <OutlinedTextField
            label="Reference / UTR"
            value={reference}
            onInput={(e: Event) => setReference((e.target as HTMLInputElement).value)}
          />
          <label className="field-hint" htmlFor="payout-transfer-date">Transfer date</label>
          <input
            id="payout-transfer-date"
            type="date"
            value={transferDate}
            onChange={(e) => setTransferDate(e.target.value)}
          />
          <OutlinedTextField
            label="Proof storage key (optional)"
            value={proofStorageKey}
            onInput={(e: Event) => setProofStorageKey((e.target as HTMLInputElement).value)}
          />
          {payoutError && <p className="error-state" role="alert">{payoutError}</p>}
        </div>
        <div slot="actions">
          <TextButton onClick={() => payoutDialogRef.current?.close()}>Cancel</TextButton>
          <FilledButton onClick={submitPayout} disabled={payoutSaving}>
            {payoutSaving ? 'Recording…' : 'Record Payment'}
          </FilledButton>
        </div>
      </Dialog>
      )}
    </div>
  );
}

export default VendorSettlementDetailPage;
