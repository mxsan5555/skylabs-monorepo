import type { Order } from '../../../../api/rbac/orders';

/** Status a vendor sees for an order. The order's own status stays CONFIRMED after payment (only
 *  staff move it on), so a vendor needs the voucher state, the same one their order page shows.
 *  Server-side filter twin: msd-api `order.service.ts#fulfilmentWhere`. */
export function fulfilmentStatus(order: Order): string {
  if (order.status === 'CANCELLED') return 'Cancelled';
  if (order.status === 'PENDING_PAYMENT') return 'Pending payment';
  const all = order.items.flatMap((i) => i.purchaseEntitlements ?? []);
  const live = all.filter((e) => e.entitlementStatus !== 'CANCELLED' && e.entitlementStatus !== 'REFUNDED');
  if (live.length === 0) return all.length > 0 ? 'Cancelled' : order.status === 'COMPLETED' ? 'Completed' : 'Pending';
  if (live.every((e) => e.entitlementStatus === 'COMPLETED')) return 'Completed';
  return live.some((e) => e.entitlementStatus !== 'ACTIVE') ? 'In progress' : 'Pending';
}

/** `<sky-data-table>` status column for {@link fulfilmentStatus}; keeps the `Order Status` key. */
export const FULFILMENT_COLUMN = {
  key: 'Order Status',
  label: 'Status',
  type: 'status',
  statusMap: { 'Pending payment': 'warning', Pending: 'info', 'In progress': 'info', Completed: 'success', Cancelled: 'error' },
};
