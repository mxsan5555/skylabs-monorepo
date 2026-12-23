import './vendor-portal.css';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FilledButton, Icon, OutlinedButton } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { verifyVoucher, startService, finishService, type VoucherVerifyResponse, type VoucherVerifyEntitlement } from '../../../../api/rbac/vouchers';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { formatLongDate } from '../../../../utils/format';
import { StepIndicator } from '../../../components/step-indicator/step-indicator';
import { scanResultCopy } from './voucher-scan-copy';

type Entitlement = VoucherVerifyEntitlement;
type StatusTone = 'success' | 'info' | 'warning' | 'error' | 'neutral';

const STATUS_LABEL: Record<Entitlement['entitlementStatus'], { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  STARTED: { label: 'In progress', tone: 'info' },
  OTP_REQUESTED: { label: 'In progress', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'error' },
  REFUNDED: { label: 'Refunded', tone: 'error' },
};

/** Rupees with paise (₹1,199.20), unlike the whole-rupee `formatINR`: a payout share is paise-precise. */
const money = (amount: string | number) => `₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const dateTime = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

/** One labelled value; rendered only when the API actually has the value (never "null" or a blank row). */
function Fact({ label, children }: { label: string; children?: ReactNode }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div className="voucher-fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** The badge for a voucher that failed the scan check: the reason it can't be used, not its stored status. */
const BLOCKED_BADGE: Record<string, { label: string; tone: StatusTone }> = {
  EXPIRED: { label: 'Expired', tone: 'error' },
  CANCELLED_REFUNDED: { label: 'Cancelled or refunded', tone: 'error' },
  PAYMENT_NOT_COMPLETE: { label: 'Payment pending', tone: 'warning' },
  NEEDS_REVIEW: { label: 'Needs review', tone: 'warning' },
  NOT_QR_ELIGIBLE: { label: 'Product', tone: 'neutral' },
};

function VoucherDetails({ entitlement, result }: { entitlement: Entitlement; result: VoucherVerifyResponse['result'] }) {
  const status = BLOCKED_BADGE[result] ?? STATUS_LABEL[entitlement.entitlementStatus];
  return (
    <sky-card variant="outlined" className="voucher-card voucher-card--details">
      <section aria-labelledby="voucher-details-title">
        <header className="voucher-card__head">
          <h2 id="voucher-details-title" className="title-medium">Voucher details</h2>
          <sky-badge status={status.tone}>{status.label}</sky-badge>
        </header>
        <dl className="voucher-facts">
          <Fact label="Voucher code"><code className="voucher-code">{entitlement.voucherCode}</code></Fact>
          <Fact label="Deal / service">{entitlement.itemName}</Fact>
          <Fact label="Customer name">{entitlement.customerName}</Fact>
          <Fact label="Customer phone">{entitlement.customerPhone}</Fact>
          <Fact label="Branch">{entitlement.branchName}</Fact>
          <Fact label="Order">{entitlement.orderNumber}</Fact>
          <Fact label="Purchased on">{formatLongDate(entitlement.purchasedAt)}</Fact>
          <Fact label="Valid until">{entitlement.qrExpiresAt ? formatLongDate(entitlement.qrExpiresAt) : null}</Fact>
          <Fact label="Service started">{entitlement.serviceStartedAt ? dateTime(entitlement.serviceStartedAt) : null}</Fact>
          <Fact label="Service completed">{entitlement.completedAt ? dateTime(entitlement.completedAt) : null}</Fact>
          <Fact label="Customer paid">{money(entitlement.grossAmount)}</Fact>
          <Fact label="Your share"><strong>{money(entitlement.memberShareAmount)}</strong></Fact>
        </dl>
      </section>
    </sky-card>
  );
}

/** Where the voucher is in its life: scanned -> service started -> service completed. */
function Progress({ current }: { current: number }) {
  return (
    <StepIndicator
      label="Voucher progress"
      steps={['Scanned', 'Started', 'Completed']}
      current={current}
      doneLabel="done"
    />
  );
}

/**
 * Vendor "Verify Voucher" page (`/account/vendor-orders/verify/:code`) — the Valid voucher → In
 * service → Done screens of the scan flow. Reachable from a scan, but typing this URL directly
 * works identically: the FULL server-side check (`verifyVoucher`) runs again on every mount, so the
 * page never trusts how it was reached. Scanning itself changes nothing; only the two explicit
 * actions do (`startService`: ACTIVE → STARTED, `finishService`: STARTED → COMPLETED), and each
 * re-verifies afterwards instead of merging its own response, so "resume after a refresh" and
 * "just acted" render through the same code path.
 *
 * Layout: header (title, description, Back to Orders), then a two-column area from 960px: the
 * Voucher details card and the Service action card (action first in the DOM so it is the first
 * thing a phone shows).
 */
export function VoucherFulfilmentPage() {
  const { code = '' } = useParams<{ code: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  // Opened from a history list: Back returns there (same-app paths only), not to the Orders page.
  const fromState = (useLocation().state as { backTo?: unknown } | null)?.backTo;
  const backTo = typeof fromState === 'string' && fromState.startsWith('/account/') ? fromState : null;

  const [verify, setVerify] = useState<VoucherVerifyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState<'start' | 'finish' | null>(null);
  const [actionError, setActionError] = useState('');
  const busyRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await verifyVoucher(token, code);
      setVerify(data);
    } catch (err) {
      setVerify(null);
      setLoadError(err instanceof ApiRequestError ? err.message : 'Could not load this voucher.');
    } finally {
      setLoading(false);
    }
  }, [token, code]);

  useEffect(() => {
    load();
  }, [load]);

  /**
   * Runs one action once (a ref blocks a second tap before React re-renders), shows the outcome of
   * the real API response, then re-verifies in place — no "Checking…" flash, and the new state and
   * the cleared busy flag land in one render so the next button is never shown disabled.
   */
  const runAction = async (kind: 'start' | 'finish', fn: () => Promise<void>, successMessage: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(kind);
    setActionError('');
    try {
      await fn();
      showSnackbar(successMessage, { variant: 'success' });
    } catch (err) {
      const message = err instanceof ApiRequestError ? err.message : 'Could not complete this action.';
      setActionError(message);
      showSnackbar(message, { variant: 'error' });
    }
    try {
      const { data } = await verifyVoucher(token, code);
      setVerify(data);
    } catch (err) {
      setVerify(null);
      setLoadError(err instanceof ApiRequestError ? err.message : 'Could not load this voucher.');
    }
    busyRef.current = false;
    setBusy(null);
  };

  const doStart = () =>
    runAction('start', async () => {
      await startService(token, code);
    }, 'Service started.');
  const doFinish = () =>
    runAction('finish', async () => {
      await finishService(token, code);
    }, 'Service finished.');

  const page = (children: ReactNode) => (
    <div className="admin-page admin-page--wide vendor-portal vendor-fulfil">
      <title>{`Verify voucher ${code} · MSD`}</title>
      <meta name="robots" content="noindex" />
      <header className="page-head vendor-fulfil-head">
        <div>
          <h1>Verify Voucher</h1>
          <p>Check a customer&apos;s voucher, then start and finish their service from here.</p>
        </div>
        <OutlinedButton onClick={() => navigate(backTo ?? '/account/vendor-orders')}>
          <Icon slot="icon" aria-hidden="true">arrow_back</Icon>
          {backTo ? 'Back to history' : 'Back to Orders'}
        </OutlinedButton>
      </header>
      {children}
    </div>
  );

  const scanNext = (label: string, primary = true) => {
    const Button = primary ? FilledButton : OutlinedButton;
    return (
      <Button onClick={() => navigate('/account/vendor-orders/scan')}>
        <Icon slot="icon" aria-hidden="true">qr_code_scanner</Icon>
        {label}
      </Button>
    );
  };

  /** The right-hand card: one heading, one status line, one primary action, one sentence of what happens next. */
  const actionCard = (body: ReactNode) => (
    <sky-card variant="outlined" className="voucher-card voucher-card--action">
      <section aria-labelledby="voucher-action-title">
        <h2 id="voucher-action-title" className="title-medium">Service action</h2>
        {body}
      </section>
    </sky-card>
  );

  if (loading) return page(<p className="loading-state" role="status">Checking voucher…</p>);

  if (loadError || !verify) {
    return page(
      <div className="voucher-layout voucher-layout--single">
        {actionCard(
          <div className="voucher-action">
            <p className="error-state" role="alert">{loadError || 'Voucher not found.'}</p>
            <p className="voucher-action__help">Nothing has been changed. Check the voucher code or scan the customer&apos;s QR again.</p>
            <div className="voucher-action__buttons">{scanNext('Scan a QR code')}</div>
          </div>,
        )}
      </div>,
    );
  }

  const { result, entitlement } = verify;

  // Not usable (expired, cancelled, ...): show why, the voucher, and no service action. A voucher
  // that belongs to another spa (`WRONG_MEMBER_BRANCH`) shows the reason only: the API classifies
  // ownership first so a vendor never learns another vendor's customer or payment details here.
  if (result !== 'VALID' && result !== 'ALREADY_USED') {
    const foreign = result === 'WRONG_MEMBER_BRANCH';
    return page(
      <div className={foreign ? 'voucher-layout voucher-layout--single' : 'voucher-layout'}>
        {actionCard(
          <div className="voucher-action">
            <p className="voucher-action__state"><Icon aria-hidden="true">block</Icon>This voucher can&apos;t be used</p>
            <p role="alert">{scanResultCopy(result, entitlement)}</p>
            <p className="voucher-action__help">No service action is available for this voucher.</p>
            <div className="voucher-action__buttons">{scanNext('Scan another QR code')}</div>
          </div>,
        )}
        {!foreign && <VoucherDetails entitlement={entitlement} result={result} />}
      </div>,
    );
  }

  if (result === 'ALREADY_USED') {
    return page(
      <div className="voucher-layout">
        {actionCard(
          <div className="voucher-action">
            <Progress current={3} />
            <p className="voucher-action__state voucher-action__state--done"><Icon aria-hidden="true">check_circle</Icon>Service Completed</p>
            <p>
              {entitlement.completedAt ? `Finished ${dateTime(entitlement.completedAt)}. ` : ''}
              Your payout of <strong>{money(entitlement.memberShareAmount)}</strong> is now eligible.
            </p>
            <div className="voucher-action__buttons">{scanNext('Scan next customer')}</div>
          </div>,
        )}
        <VoucherDetails entitlement={entitlement} result={result} />
      </div>,
    );
  }

  // result === 'VALID': ready to start, or already in service.
  const inService = entitlement.entitlementStatus === 'STARTED' || entitlement.entitlementStatus === 'OTP_REQUESTED';

  return page(
    <div className="voucher-layout">
      {actionCard(
        <div className="voucher-action">
          <Progress current={inService ? 2 : 1} />
          {actionError && <p className="error-state" role="alert">{actionError}</p>}
          {!inService ? (
            <>
              <p className="voucher-action__state"><Icon aria-hidden="true">check_circle</Icon>Valid voucher — ready to start</p>
              <p className="voucher-action__help">
                Scanning only checked this voucher; nothing has changed yet. Start Service marks it as in progress and it can then
                be finished once the customer has received the service.
              </p>
              <div className="voucher-action__buttons">
                <FilledButton onClick={doStart} disabled={busy !== null} aria-busy={busy === 'start'}>
                  <Icon slot="icon" aria-hidden="true">play_arrow</Icon>
                  {busy === 'start' ? 'Starting…' : 'Start Service'}
                </FilledButton>
              </div>
            </>
          ) : (
            <>
              <p className="voucher-action__state voucher-action__state--progress"><Icon aria-hidden="true">pending</Icon>Service in progress</p>
              <p className="voucher-action__help">
                Started {entitlement.serviceStartedAt ? dateTime(entitlement.serviceStartedAt) : 'just now'}. Finish Service completes the
                voucher and makes your payout eligible. A finished voucher cannot be used again.
              </p>
              <div className="voucher-action__buttons">
                <FilledButton onClick={doFinish} disabled={busy !== null} aria-busy={busy === 'finish'}>
                  <Icon slot="icon" aria-hidden="true">task_alt</Icon>
                  {busy === 'finish' ? 'Finishing…' : 'Finish Service'}
                </FilledButton>
              </div>
            </>
          )}
        </div>,
      )}
      <VoucherDetails entitlement={entitlement} result={result} />
    </div>,
  );
}

export default VoucherFulfilmentPage;
