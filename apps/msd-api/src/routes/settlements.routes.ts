import { Router } from 'express';
import type { Request } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/requirePermission';
import { requireSuperAdmin } from '../middleware/requireSuperAdmin';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { MemberSettlementsQuerySchema, MyEarningsQuerySchema, RecordPayoutSchema, VendorIdParamSchema, VendorCommissionRateUpdateSchema } from '../schemas/settlement.schema';
import * as settlementService from '../services/settlement.service';
import { writeAuditLog } from '../services/audit.service';
import { sendData } from '../lib/http';

/**
 * Member Settlements — vendor-wise aggregates, per-vendor detail (bank details, statement,
 * eligible items, payout history, audit trail), and payout recording. `POST /payouts` is the one
 * route in this whole domain gated by BOTH `requirePermission('accounts.member-settlements',
 * 'approve')` AND `requireSuperAdmin()` — see that middleware's own doc comment for why.
 */
const router = Router();
router.use(authenticate);

function requestMeta(req: Request) {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}

router.get(
  '/members',
  requirePermission('accounts.member-settlements', 'view'),
  validateQuery(MemberSettlementsQuerySchema),
  async (req, res, next) => {
    try {
      const { page, pageSize, search, status } = req.validatedQuery as ReturnType<typeof MemberSettlementsQuerySchema.parse>;
      const { items, total } = await settlementService.listMemberSettlements({ page, pageSize, search, status });
      sendData(res, items, { meta: { total, page, pageSize } });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * The vendor's own Earnings & Payouts page. Always the caller's own vendor (resolved from the
 * token, no id in the URL), and a vendor-safe shape: totals, masked payout destination, one
 * statement page, payout history. The raw admin detail below is staff-only.
 */
router.get(
  '/me/earnings',
  requirePermission('vendor-portal.payments', 'view'),
  validateQuery(MyEarningsQuerySchema),
  async (req, res, next) => {
    try {
      const { page, pageSize, search } = req.validatedQuery as ReturnType<typeof MyEarningsQuerySchema.parse>;
      const { statementTotal, ...earnings } = await settlementService.getMyEarnings(req.user!.sub, { page, pageSize, search });
      sendData(res, earnings, { meta: { total: statementTotal, page, pageSize } });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  '/members/:vendorId',
  validateParams(VendorIdParamSchema),
  requirePermission('accounts.member-settlements', 'view'),
  async (req, res, next) => {
    try {
      sendData(res, await settlementService.getMemberSettlementDetail(req.params.vendorId));
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  '/members/:vendorId/commission-rate',
  requirePermission('accounts.member-settlements', 'status_change'),
  validateParams(VendorIdParamSchema),
  validateBody(VendorCommissionRateUpdateSchema),
  async (req, res, next) => {
    try {
      const updated = await settlementService.setVendorCommissionRate(req.params.vendorId, req.body.commissionRatePercent);
      await writeAuditLog({
        actorUserId: req.user!.sub,
        action: 'vendor.commission_rate.update',
        targetType: 'Vendor',
        targetId: updated.id,
        after: { commissionRatePercent: updated.commissionRatePercent },
        ...requestMeta(req),
      });
      sendData(res, updated);
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/members/:vendorId/payouts',
  // DELIBERATE double-gate — see middleware/requireSuperAdmin.ts's own doc comment for why this
  // is the one documented exception to this codebase's "no role ever hardcoded" rule.
  requirePermission('accounts.member-settlements', 'approve'),
  requireSuperAdmin(),
  validateParams(VendorIdParamSchema),
  validateBody(RecordPayoutSchema),
  async (req, res, next) => {
    try {
      const payout = await settlementService.recordMemberPayout(req.user!.sub, req.params.vendorId, req.body);
      await writeAuditLog({
        actorUserId: req.user!.sub,
        action: 'settlement.payout.recorded',
        targetType: 'MEMBER_PAYOUT',
        targetId: payout.id,
        after: payout,
        ...requestMeta(req),
      });
      sendData(res, payout, { status: 201 });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
