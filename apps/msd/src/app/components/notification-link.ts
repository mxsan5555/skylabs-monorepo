import type { PermissionAction } from '@skylabs-monorepo/shared-types';
import type { Notification } from '../../api/notifications';

const part = (value: string) => encodeURIComponent(value);

function metaString(notification: Notification, key: string): string | undefined {
  const value = notification.metadata?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

/** The signed-in user's permission check (`useAuth().can`). */
type Can = (menuKey: string, action?: PermissionAction) => boolean;

/**
 * Where a notification opens in the account console, or null when it has no target. A deal
 * notification opens the deal itself (`/account/vendors/:vendorId/deals/:dealId`), falling back to
 * the member's deals tab, then the member list. Used by the header bell and the notifications page.
 *
 * Pass `can` so a vendor (no `orders:view` / `vendors:view`) opens their own console pages instead
 * of the staff ones, which would bounce them. Without `can` the staff links are returned.
 */
export function notificationLink(notification: Notification, can?: Can): string | null {
  const { entityType, entityId } = notification;
  if (can && entityType === 'ORDER' && !can('orders', 'view')) {
    return entityId ? `/account/vendor-orders/${part(entityId)}` : '/account/vendor-orders';
  }
  if (can && entityType === 'DEAL' && !can('vendors', 'view')) {
    return entityId ? `/account/vendor-deals/${part(entityId)}` : '/account/vendor-deals';
  }
  if (can && entityType === 'VENDOR' && !can('vendors', 'view')) return '/account/vendor-profile';
  if (entityType === 'DEAL') {
    const vendorId = metaString(notification, 'vendorId');
    if (!vendorId) return '/account/vendors';
    return entityId ? `/account/vendors/${part(vendorId)}/deals/${part(entityId)}` : `/account/vendors/${part(vendorId)}/deals`;
  }
  if (entityType === 'ORDER') return `/account/orders?orderId=${part(entityId ?? '')}`;
  if (entityType === 'VENDOR') {
    const vendorId = metaString(notification, 'vendorId') ?? entityId;
    return vendorId ? `/account/vendors/${part(vendorId)}` : '/account/vendors';
  }
  return null;
}
