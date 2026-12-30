---
feature: Membership purchase
slug: membership-purchase
page: Membership (../membership.md)
status: Specified
version: 1.0.1
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Membership purchase

A signed-in customer buys a Diamond, Gold or Silver plan with Buy now, confirms, and pays online through Razorpay. After the payment is verified the order is CONFIRMED and the membership is active.

| | |
|---|---|
| Where | `/membership/:planSlug/checkout`, result on the existing `/orders/:id/confirmation` |
| Users | Customer. Staff view the order in the existing order screens |
| Release | First |

## 1. Roles and visibility

Same as the page. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Customer | Buy for own account, pay, see own order and result | Only when signed in as a customer. A vendor identity cannot buy |
| Visitor | Sent to `/sign-in?redirect=<url>`, then back to checkout | |
| Vendor | ❌ | |
| Admin, Super Admin, Sales, Support | View the order and payment | Existing order screens, read only |
| Marketing | Sales totals only | No customer details |

The customer sees the price paid. The vendor never does.

Notification: purchase confirmed, to the customer, by email or SMS (existing providers).

## 2. Flow

1. On a plan page the customer taps **Buy now**. A visitor signs in first.
2. Checkout shows plan name, tier, price, validity and terms. No shipping fields. Contact details come from the account.
3. The customer ticks accept and taps **Pay**. No approval is needed.
4. The server creates an order (`PENDING_PAYMENT`) with a frozen copy of the plan. If the customer already has an open unpaid order for this plan, that order is returned instead.
5. Razorpay opens and the customer pays.
6. The payment is verified by signature or webhook. In one transaction: the order becomes `CONFIRMED`, the membership is created ACTIVE, and one AVAILABLE unit is created per coupon or session.
7. The customer lands on `/orders/:id/confirmation` and gets an email or SMS. The page links to My Membership.
8. A failed payment adds a new payment to the same order. The customer can retry.

- Every purchase creates a new membership. Renew and upgrade come later.
- Validity starts when the order is CONFIRMED and runs for the plan's validity days.
- No membership row exists before the payment is verified.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Create or reuse the order for a plan | POST | `/api/v1/membership/checkout` (new) |
| Create the Razorpay payment | POST | `/api/v1/orders/me/:id/pay` (existing) |
| Verify the payment | POST | `/api/v1/orders/me/:id/verify` (existing) |
| Razorpay events | POST | `/api/v1/payments/webhook/razorpay` (existing) |
| Order and result | GET | `/api/v1/orders/me/:id` (existing, extended) |

- `POST /membership/checkout` takes only the plan id. Price, validity and benefits are read from the plan, never from the browser.
- It is idempotent: one open unpaid order per customer and plan. A double tap or retry returns the same order.
- The webhook and the browser verify can arrive in any order. The second finds the order already CONFIRMED and does nothing.
- Same web checkout page, same API. Zod `.strict()` on the body. Registered in `src/openapi/registry.ts`.
- The Pay button is disabled while sending. Timeout 15 seconds.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Plan id | Yes | Must exist, be active and inside its sales window |
| Accept terms | Yes | Must be true (app and API) |
| Contact email and phone | From account | Not typed again |
| Price, validity, benefits | Server | Copied from the plan onto the order item |

- Tables: `Order` (new membership type), `OrderItem` (plan reference, frozen name, price, validity, benefits), `Payment` (existing), `CustomerMembership` (new), `MembershipUnit` (new), `AuditLog`.
- Migration: yes, with `down.sql`. Adds the membership order type and plan reference on `OrderItem`, and loosens the rule that an item is exactly one of deal, therapist or product.
- Validation: plan exists, active, in window (API). Terms accepted (app + API). Price from the plan, never the request (API). Only a customer identity can buy, no shipping fields (API). Razorpay signature and amount match the order (API).
- Sensitive: card and UPI details stay with Razorpay and are never stored. The purchase is audit logged.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `order.service.ts` `createOrderFromCart` | Built from a cart | Add a direct membership order path. No cart |
| `payment.service.ts` pay, verify, webhook | Entitlements created on confirmation | Create `CustomerMembership` and units in the same confirmation transaction. Keep the already-confirmed guard |
| `Order.type`, `OrderItem` | No membership type or plan reference | Migration above |
| `checkout.tsx` | Needs shipping and contact fields | A membership variant with no shipping |
| `order-result.tsx`, `utils/cart-items.ts` (`PurchaseLine`) | No Membership kind | Add a Membership line kind and result |
| `api/orders.ts` | No membership order type | Add the type and a `checkoutMembership` call in `api/membership.ts` |
| `order-notice.service.ts` | No membership notice | Add a purchase confirmation |
| `apps/msd/src/content.json` | No membership text | Add strings to the existing file |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Terms not accepted | "Please accept the terms to continue." |
| Plan not available | "This plan isn't available right now." |
| Payment pending | "We're confirming your payment. This can take a minute." |
| Vendor account tries to buy | "Sign in as a customer to buy a membership." |
| Duplicate tap | The same order is returned. No message |

## 6. Rules

Must:
1. Checkout with plan summary, price, validity and accept terms. No shipping fields.
2. Online payment through the existing Razorpay flow only.
3. Freeze a copy of the plan on the purchase.
4. Create the membership and units once, in one transaction, only after a verified payment. Validity starts at confirmation.
5. Reuse the open unpaid order on retry and double tap.
6. Confirm by email or SMS and the existing confirmation screen.
7. Every purchase creates a new membership, with an audit log entry.

Must not:
1. Use a cart, or mix a membership with deals or products in one order.
2. Cash on delivery.
3. Activate a membership before payment is verified.
4. Take a price, plan or customer id from the browser.
5. Allow a purchase by a vendor identity, or move it to another account.
6. Add a new payment, order or voucher system.

## 7. Acceptance criteria

All derived.

| # | Given / When | Then |
|---|---|---|
| 1 | A signed-in customer taps Buy now on an active plan | Checkout shows plan, price, validity, terms, no shipping fields |
| 2 | A visitor taps Buy now | Sign-in, then back to checkout |
| 3 | Pay without accepting terms | "Please accept the terms to continue." |
| 4 | The payment is verified | Order `CONFIRMED`, membership ACTIVE, one AVAILABLE unit per coupon or session |
| 5 | The confirmation page opens | Shows the membership order with a link to My Membership |
| 6 | Webhook and browser verify both arrive | One membership, one set of units |
| 7 | Double tap on Pay | One open order, one Razorpay attempt at a time |
| 8 | The payment fails | Order stays `PENDING_PAYMENT`. "Payment failed. You haven't been charged. Try again." Retry adds a payment to the same order |
| 9 | Plan price changes after the order is created | The order keeps its frozen price |
| 10 | Plan switched off before payment | "This plan isn't available right now." |
| 11 | A vendor identity tries to buy | "Sign in as a customer to buy a membership." |
| 12 | The browser sends a different price | Ignored, the plan's price is used |
| 13 | Same customer buys the same plan again | A new, separate membership |
| 14 | The purchase is confirmed | The customer gets an email or SMS |
| 15 | 360 px, keyboard only | Every control works |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-17 | First spec: Buy now, confirm and pay, reuse of open unpaid order, validity from payment confirmation, new membership every purchase, email or SMS confirmation |
