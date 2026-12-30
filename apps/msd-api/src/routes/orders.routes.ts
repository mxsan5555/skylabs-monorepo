import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import type { PermissionAction } from '@skylabs-monorepo/shared-types';
import { can } from '@skylabs-monorepo/shared-permissions';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/requirePermission';
import { resolveGrantedPermissionKeys } from '../services/permission-resolver.service';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { UuidParamSchema } from '../schemas/common.schema';
import {
  OrderCheckoutSchema,
  OrderCustomerCancelSchema,
  OrderStatusUpdateSchema,
  OrderListQuerySchema,
  OrderCountsQuerySchema,
} from '../schemas/order.schema';
import { VerifyPaymentSchema, OrderBatchSchema, VerifyBatchPaymentSchema } from '../schemas/payment.schema';
import * as orderService from '../services/order.service';
import * as paymentService from '../services/payment.service';
import { writeAuditLog } from '../services/audit.service';
import { sendData, sendError } from '../lib/http';

/**
 * Orders — the Cart convergence point: every purchase (Deal, Product, Therapist alike) becomes
 * one Order via `/orders/checkout`, never a separate Booking flow. Two access surfaces on one
 * router: `/orders/checkout`, `/orders/me*` are customer self-service (`authenticate` only, no
 * RBAC — mirrors `cart.routes.ts` exactly). `/orders` (list/get) and `/orders/:id/status` are
 * gated on the existing `orders` permission key (admin/sales) OR `members:custom` (the same
 * vendor self-service gate every other `/vendors/me/*` route already uses) — never `orders:view`
 * alone, which would also grant the `vendor` role the admin-wide top-level "Orders" sidebar node
 * (see msd-menu.json) even though `orderService.listOrders`/`getOrderOrThrow`/`setOrderStatus`
 * already force-scope a vendor caller to its own vendorId regardless of which gate let it in.
 */
const router = Router();
router.use(authenticate);

/** Passes if the caller holds `orders:{action}` (admin/sales) OR `members:custom` (vendor
 *  self-service — see this file's own doc comment for why `orders:view`/`status_change` are
 *  deliberately never granted to the `vendor` role directly). */
function requireOrdersOrVendorSelf(action: PermissionAction) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      sendError(res, 'UNAUTHORIZED', 'Authentication required');
      return;
    }
    try {
      const granted = await resolveGrantedPermissionKeys(req.user.roles);
      if (!can(granted, 'orders', action) && !can(granted, 'members', 'custom')) {
        sendError(res, 'FORBIDDEN', `Missing permission orders:${action}`);
        return;
      }
      // Without orders:{action} the caller may only ever reach their own business's orders.
      res.locals.orderScope = can(granted, 'orders', action) ? 'ALL' : 'OWN';
      next();
    } catch (err) {
      next(err);
    }
  };
}

function requestMeta(req: import('express').Request) {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}

// ─── Customer self-service ────────────────────────────────────────────────────

router.post('/checkout', validateBody(OrderCheckoutSchema), async (req, res, next) => {
  try {
    console.log('checkout request body:', req.body);
    console.log('checkout request user:', req.user);
    const { cartItemIds, ...contactDetails } = req.body;
    const order = await orderService.createOrderFromCart(req.user!.sub, contactDetails, cartItemIds);
    await writeAuditLog({
      actorUserId: req.user!.sub,
      action: 'order.create_from_cart',
      targetType: 'Order',
      targetId: order.id,
      after: order,
      ...requestMeta(req),
    });
    sendData(res, order, { status: 201 });
  } catch (err) {
    next(err);
  }
});

router.get('/me', validateQuery(OrderListQuerySchema), async (req, res, next) => {
  try {
    const { page, pageSize, status } = req.validatedQuery as ReturnType<typeof OrderListQuerySchema.parse>;
    const { items, total } = await orderService.listMyOrders(req.user!.sub, { page, pageSize, status });
    sendData(res, items, { meta: { total, page, pageSize } });
  } catch (err) {
    next(err);
  }
});

router.get('/me/:id', validateParams(UuidParamSchema), async (req, res, next) => {
  try {
    sendData(res, await orderService.getMyOrderOrThrow(req.user!.sub, req.params.id));
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/me/:id/status',
  validateParams(UuidParamSchema),
  validateBody(OrderCustomerCancelSchema),
  async (req, res, next) => {
    try {
      const order = await orderService.cancelMyOrder(req.user!.sub, req.params.id, req.body.cancellationReason);
      await writeAuditLog({
        actorUserId: req.user!.sub,
        action: 'order.self_cancel',
        targetType: 'Order',
        targetId: order.id,
        after: { status: order.status },
        ...requestMeta(req),
      });
      sendData(res, order);
    } catch (err) {
      next(err);
    }
  },
);

router.post('/me/:id/pay', validateParams(UuidParamSchema), async (req, res, next) => {
  try {
    sendData(res, await paymentService.createOrReusePayment(req.user!.sub, req.params.id));
  } catch (err) {
    next(err);
  }
});

router.post('/me/:id/pay-cod', validateParams(UuidParamSchema), async (req, res, next) => {
  try {
    const { order } = await paymentService.createCodPayment(req.user!.sub, req.params.id);
    await writeAuditLog({
      actorUserId: req.user!.sub,
      action: 'payment.cod_confirmed',
      targetType: 'Order',
      targetId: order.id,
      after: { status: order.status },
      ...requestMeta(req),
    });
    sendData(res, order);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/me/:id/verify-payment',
  validateParams(UuidParamSchema),
  validateBody(VerifyPaymentSchema),
  async (req, res, next) => {
    try {
      const { order } = await paymentService.verifyPayment(req.user!.sub, req.params.id, req.body);
      await writeAuditLog({
        actorUserId: req.user!.sub,
        action: 'payment.verified',
        targetType: 'Order',
        targetId: order.id,
        after: { status: order.status },
        ...requestMeta(req),
      });
      sendData(res, order);
    } catch (err) {
      next(err);
    }
  },
);

// ─── Combined checkout (Deal + Therapist + Product together — one checkout action, one
// payment, multiple Order rows under the hood; see payment.service.ts's `*Batch` functions) ──

router.post('/pay-batch', validateBody(OrderBatchSchema), async (req, res, next) => {
  try {
    sendData(res, await paymentService.createOrReuseBatchPayment(req.user!.sub, req.body.orderIds));
  } catch (err) {
    next(err);
  }
});

router.post('/pay-batch/cod', validateBody(OrderBatchSchema), async (req, res, next) => {
  try {
    const { orders } = await paymentService.createCodBatchPayment(req.user!.sub, req.body.orderIds);
    await Promise.all(
      orders.map((order) =>
        writeAuditLog({
          actorUserId: req.user!.sub,
          action: 'payment.cod_confirmed',
          targetType: 'Order',
          targetId: order.id,
          after: { status: order.status },
          ...requestMeta(req),
        }),
      ),
    );
    sendData(res, orders);
  } catch (err) {
    next(err);
  }
});

router.post('/pay-batch/verify', validateBody(VerifyBatchPaymentSchema), async (req, res, next) => {
  try {
    const { orderIds, ...verification } = req.body;
    const { orders } = await paymentService.verifyBatchPayment(req.user!.sub, orderIds, verification);
    await Promise.all(
      orders.map((order) =>
        writeAuditLog({
          actorUserId: req.user!.sub,
          action: 'payment.verified',
          targetType: 'Order',
          targetId: order.id,
          after: { status: order.status },
          ...requestMeta(req),
        }),
      ),
    );
    sendData(res, orders);
  } catch (err) {
    next(err);
  }
});

// ─── Admin / vendor-scoped (existing `orders` permission) ────────────────────

router.get('/', requireOrdersOrVendorSelf('view'), validateQuery(OrderListQuerySchema), async (req, res, next) => {
  try {
    const { page, pageSize, status, vendorId, branchId, customerId, excludeOrderId, paymentStatus, createdFrom, createdTo, search, fulfilment } = req.validatedQuery as ReturnType<typeof OrderListQuerySchema.parse>;
    const { items, total } = await orderService.listOrders(req.user!.sub, res.locals.orderScope, {
      page,
      pageSize,
      status,
      vendorId,
      branchId,
      customerId,
      excludeOrderId,
      paymentStatus,
      createdFrom,
      createdTo,
      search,
      fulfilment,
    });
    sendData(res, items, { meta: { total, page, pageSize } });
  } catch (err) {
    next(err);
  }
});

router.get('/counts', requireOrdersOrVendorSelf('view'), validateQuery(OrderCountsQuerySchema), async (req, res, next) => {
  try {
    const { vendorId, branchId, customerId, excludeOrderId, createdFrom, createdTo, search } = req.validatedQuery as ReturnType<typeof OrderCountsQuerySchema.parse>;
    const counts = await orderService.getOrderCounts(req.user!.sub, { vendorId, branchId, customerId, excludeOrderId, createdFrom, createdTo, search });
    sendData(res, counts);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireOrdersOrVendorSelf('view'), validateParams(UuidParamSchema), async (req, res, next) => {
  try {
    sendData(res, await orderService.getOrderOrThrow(req.user!.sub, res.locals.orderScope, req.params.id));
  } catch (err) {
    next(err);
  }
});

// Same guard as GET /:id — the order-activity timeline is visible to whoever can already see the
// order itself (never the narrower rbac.audit-logs:view, which is a different admin-only grant —
// see getOrderActivityHistory's own doc comment).
router.get('/:id/activity', requireOrdersOrVendorSelf('view'), validateParams(UuidParamSchema), async (req, res, next) => {
  try {
    sendData(res, await orderService.getOrderActivityHistory(req.user!.sub, res.locals.orderScope, req.params.id));
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  // D27: members view their own orders only; only orders:status_change (Super Admin, Admin) changes one.
  requirePermission('orders', 'status_change'),
  validateParams(UuidParamSchema),
  validateBody(OrderStatusUpdateSchema),
  async (req, res, next) => {
    try {
      const order = await orderService.setOrderStatus(req.params.id, req.body.status, req.body.cancellationReason);
      await writeAuditLog({
        actorUserId: req.user!.sub,
        action: 'order.status_change',
        targetType: 'Order',
        targetId: order.id,
        after: { status: order.status },
        ...requestMeta(req),
      });
      sendData(res, order);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
