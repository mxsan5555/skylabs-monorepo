---
feature: Membership purchase
slug: membership-purchase
page: Membership (../membership.md, v1.2.0)
status: Specified
version: 1.0.0
updated: 2026-12-17
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Membership purchase

A signed-in customer buys a Diamond, Gold or Silver plan with Buy now. They confirm, pay online through Razorpay, and after the payment is verified the order is CONFIRMED and the membership is active.

| Where | `/membership/:planSlug/checkout`, result on the existing `/orders/:id/confirmation` |
|---|---|
| Users | Customer. Staff view the order in the existing order screens |
| Release | First |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page.

| Role | Can do | Notes |
|---|---|---|
| Customer | Buy for own account, pay, see own order and result | Only when signed in as a customer. A vendor identity cannot buy |
| Visitor | Sent to `/sign-in?redirect=<url>`, then back to checkout | |
| Vendor | ❌ | |
| Admin, Super Admin, Sales, Support | View the order and payment | Existing order screens, read only |
| Marketing | Sales totals only | No customer details |

Visibility: same as page 1.1. The customer sees the price paid. The vendor never does.

Notifications:

| Event | To | Channel |
|---|---|---|
| Purchase confirmed | Customer | Email or SMS (existing providers) |

## 2. Flow

1. On a plan page the customer taps **Buy now**. A visitor signs in first.
2. The checkout page shows the plan name, tier, price, validity and the terms. There are no shipping fields. Contact details come from the account.
3. The customer ticks accept and taps **Pay**. This is the apply step. No approval is needed.
4. The server creates an order (`PENDING_PAYMENT`) with a frozen copy of the plan. If the customer already has an open unpaid order for this plan, that order is returned instead.
5. Razorpay opens. The customer pays.
6. The payment is verified by signature or webhook. In one transaction: the order becomes `CONFIRMED`, the membership is created ACTIVE, and one AVAILABLE unit is created per coupon or session.
7. The customer lands on `/orders/:id/confirmation` and gets an email or SMS. The page links to My Membership.
8. A failed payment adds a new payment to the same order. The customer can retry.

Rules in this flow:
- Every purchase creates a new membership. Renew and upgrade come later (page open question 1).
- Validity starts when the order is CONFIRMED and ends after the plan's validity days.
- No membership row exists before the payment is verified.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Create or reuse the order for a plan | POST | `/api/v1/membership/checkout` (new) |
| Create the Razorpay payment | POST | `/api/v1/orders/me/:id/pay` (existing) |
| Verify the payment | POST | `/api/v1/orders/me/:id/verify` (existing) |
| Razorpay events | POST | `/api/v1/payments/webhook/razorpay` (existing) |
| Order and result | GET | `/api/v1/orders/me/:id` (existing, extended) |

Behaviour:
- `POST /membership/checkout` takes only the plan id. The server reads the price, validity and benefits from the plan, never from the browser.
- It is idempotent: one open unpaid order per customer and plan. A double tap or retry returns the same order.
- The webhook and the browser verify can arrive in any order. The second one finds the order already CONFIRMED and does nothing.
- Same web checkout page, same API. Zod `.strict()` on the body. Registered in `src/openapi/registry.ts`.
- The Pay button is disabled while sending. Timeout 15 seconds.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Plan id | Yes | Must exist, be active and inside its sales window |
| Accept terms | Yes | Must be true (app and API) |
| Contact email and phone | From account | Not typed again |
| Price, validity, benefits | Server | Copied from the plan onto the order item |

Tables: `Order` (new membership type), `OrderItem` (plan reference, frozen name, price, validity, benefits), `Payment` (existing), `CustomerMembership` (new), `MembershipUnit` (new), `AuditLog`.

Migration: yes, with `down.sql`. Adds the membership order type and the plan reference on `OrderItem`, and loosens the rule that an item is exactly one of deal, therapist or product.

Validation (Both = app + API, API = server only):
- Plan exists, active, in its sales window (API)
- Terms accepted (Both)
- Price comes from the plan, never the request (API)
- Only a customer identity can buy, no shipping fields (API)
- Razorpay signature and amount match the order (API)

Sensitive: card and UPI details stay with Razorpay and are never stored. The purchase is audit logged.

## 5. Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `order.service.ts` `createOrderFromCart` | Built from a cart | Add a direct membership order path. No cart |
| `payment.service.ts` pay, verify, webhook | Entitlements are created on confirmation | Create `CustomerMembership` and units in the same confirmation transaction. Keep the already-confirmed guard |
| `Order.type`, `OrderItem` | No membership type or plan reference | Migration above |
| `checkout.tsx` | Needs shipping and contact fields | A membership checkout variant with no shipping |
| `order-result.tsx`, `utils/cart-items.ts` (`PurchaseLine`) | No Membership kind | Add a Membership line kind and a membership result |
| `api/orders.ts` | No membership order type | Add the type and a `checkoutMembership` call in `api/membership.ts` |
| Order email and SMS (`order-notice.service.ts`) | No membership notice | Add a purchase confirmation |
| `apps/msd/src/content.json` | No membership text | Add the strings to the existing file. No new content file |

## 6. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Terms not accepted | "Please accept the terms to continue." |
| Plan not available | "This plan isn't available right now." |
| Payment pending | "We're confirming your payment. This can take a minute." |
| Vendor account tries to buy | "Sign in as a customer to buy a membership." |
| Duplicate tap | The same order is returned. No message |

## 7. Rules

Must:
1. A checkout with plan summary, price, validity and accept terms.
2. Online payment through the existing Razorpay flow only.
3. A frozen copy of the plan on the purchase.
4. The membership and its units created once, in one transaction, only after a verified payment.
5. Reuse the open unpaid order on retry and double tap.
6. A confirmation by email or SMS and the existing confirmation screen.
7. Validity starts at payment confirmation.
8. Every purchase creates a new membership.
9. An audit log entry and no shipping fields.

Must not:
1. A cart, or mixing a membership with deals or products in one order.
2. Cash on delivery.
3. Activating a membership before the payment is verified.
4. A price, plan or customer id taken from the browser.
5. A purchase by a vendor identity, or moving it to another account.
6. A new payment, order or voucher system.

## 8. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A signed-in customer taps Buy now on an active plan | The checkout shows plan, price, validity and terms, with no shipping fields |
| 2 | A visitor taps Buy now | Goes to sign-in, then back to checkout |
| 3 | The customer taps Pay without accepting the terms | "Please accept the terms to continue." |
| 4 | The customer pays and the payment is verified | Order `CONFIRMED`, membership ACTIVE, one AVAILABLE unit per coupon or session |
| 5 | The confirmation page opens | Shows the membership order with a link to My Membership |
| 6 | The webhook and the browser verify both arrive | One membership and one set of units |
| 7 | The customer double taps Pay | One open order, one Razorpay payment attempt at a time |
| 8 | The payment fails | The order stays `PENDING_PAYMENT`. "Payment failed. You haven't been charged. Try again." Retry adds a payment to the same order |
| 9 | The plan price changes after the order is created | The order keeps its frozen price |
| 10 | The plan is switched off before payment | "This plan isn't available right now." |
| 11 | A vendor identity tries to buy | "Sign in as a customer to buy a membership." |
| 12 | The browser sends a different price | Ignored. The plan's price is used |
| 13 | The same customer buys the same plan again after confirming | A new, separate membership |
| 14 | The purchase is confirmed | The customer gets an email or SMS |
| 15 | The page opens at 360 px, keyboard only | Every control works |

## 9. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | How long can an unpaid order be reused before it expires? | 2026-12-17 |
| 2 | Is GST charged on the plan price (page question 8)? | 2026-12-17 |
| 3 | Is an invoice issued for a membership? | 2026-12-17 |
| 4 | The wording and version of the terms the customer accepts | 2026-12-17 |
| 5 | The confirmation message content, and email, SMS or both | 2026-12-17 |
| 6 | Which `membership-config` keys this feature reads, since that file is not written yet | 2026-12-17 |

Claude recommendations (not requirements until accepted):
1. Store the accepted terms version on the order so a later change to the terms is traceable.
2. Expire an unpaid membership order with the existing pending-order handling, and release it from reuse.
3. Rate limit `POST /membership/checkout` per customer.

## 10. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-17 | First spec from /feature guided questions. Buy now, confirm and pay, reuse of the open unpaid order, validity from payment confirmation, new membership on every purchase, email or SMS confirmation, 15 acceptance rows, 6 open questions |
