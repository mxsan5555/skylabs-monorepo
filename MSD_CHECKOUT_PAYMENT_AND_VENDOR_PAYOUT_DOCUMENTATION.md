# MSD Checkout, Payment, Commission & Vendor Payout: Technical Documentation

> **Status of this document:** an investigation of the code as it exists on branch `feature/msd-qrcode-nikita-30nov26` (2026-12-01). Nothing was changed in the source. Everything marked **Implemented** was read in the code. Everything marked **Proposed** does not exist yet. No secrets, API keys or bank numbers appear here; only field names.
>
> **Short answer to the key question:** when a service is completed, MSD calculates and stores the commission and the vendor's share, holds it for a configurable period, then shows it as **"Ready for Payout"**. It does **not** send money to the vendor's bank. A Super Admin pays outside the system (bank app / net banking) and then clicks **Record Bank Payment** to log it. See [§17](#17-final-findings-and-conclusion).

---

## Contents

1. [Project overview](#1-project-overview)
2. [Complete checkout flow (what the user sees)](#2-complete-checkout-flow)
3. [Payment gateway integration](#3-payment-gateway-integration)
4. [Order lifecycle](#4-order-lifecycle)
5. [Service completion lifecycle](#5-service-completion-lifecycle)
6. [Commission calculation](#6-commission-calculation)
7. [Vendor payout lifecycle](#7-vendor-payout-lifecycle)
8. [Database schema and relationships](#8-database-schema-and-relationships)
9. [Frontend file references](#9-frontend-file-references)
10. [Backend API references](#10-backend-api-references)
11. [Vendor login and RBAC investigation](#11-vendor-login-and-rbac-investigation)
12. [Implemented vs missing](#12-existing-implementation-versus-missing-features)
13. [End-to-end money flow diagram](#13-end-to-end-money-flow-diagram)
14. [Sample financial calculation](#14-sample-financial-calculation)
15. [Recommended implementation architecture](#15-recommended-implementation-architecture)
16. [Testing scenarios](#16-testing-scenarios)
17. [Final findings and conclusion](#17-final-findings-and-conclusion)
- [Appendix A: UI user guide by persona](#appendix-a-ui-user-guide-by-persona)
- [Appendix B: Inconsistencies found in the code](#appendix-b-inconsistencies-found-in-the-code)

---

## 1. Project overview

| Item | Detail |
|---|---|
| Business | MSD (My Spa Deal): marketplace for massage / wellness deals, therapists and products |
| Frontend | `apps/msd`: React 19 + Vite, port 4200 |
| Backend | `apps/msd-api`: Express + TypeScript + Prisma + PostgreSQL, port 3333, routes under `/api/v1` |
| Payment gateway | Razorpay (customer payments and customer refunds only) |
| Auth / RBAC | JWT + OTP, database-driven roles and permissions (`packages/shared-auth`, `shared-permissions`, `shared-menu`) |

**Who uses the system**

| Persona | Role key | Where they work |
|---|---|---|
| Customer | `customer` | Public storefront, `/cart`, `/checkout`, `/orders`, `/my-account/*` |
| Vendor ("member", shown as "Vendor") | `member` | `/account/vendor-*` pages |
| Admin | `admin` | `/account/accounts/*` (view only), orders, customers |
| Super Admin | `super_admin` | Everything under `/account/*` except `vendor-portal.*`; the only persona that can record payouts |

**Vocabulary.** The code still uses older names in places: "member" = vendor, "entitlement" / "voucher" = one redeemable purchased unit (`PurchaseEntitlement`), "settlement" = money owed to a vendor for completed vouchers.

---

## 2. Complete checkout flow

### 2.1 Step by step, as the customer sees it

| # | Screen / action | What happens | Code |
|---|---|---|---|
| 1 | **Add to cart.** On a deal or therapist, click *Add to Cart*. A dialog asks for the duration package, shows the price and has *Cancel* / *Add to Cart*. A product adds in one tap. | Signed-out users are sent to sign in. The cart API takes the price from the database, never from the browser. A snackbar confirms. | `components/deal-add-to-cart-dialog.tsx`, `components/therapist-add-to-cart-dialog.tsx`, `hooks/use-add-product-to-cart.ts`, `api/cart.ts` |
| 2 | **Cart (`/cart`).** Change quantity, remove, move to wishlist, select several. | Subtotal and Total are computed in the browser as a preview. The server price is final. | `pages/cart/cart.tsx` |
| 3 | **Proceed to checkout** (`/checkout`), step 1 **Details**. Name, phone, email, address, state, city, pincode. Pre-filled from the profile. | Browser validation: phone `^[6-9]\d{9}$`, pincode 6 digits, email format, all fields required. *Next* calls `POST /orders/checkout`, which creates (or reuses) a `PENDING_PAYMENT` order. | `pages/checkout/checkout.tsx` (`validateDetails`, `submitDetails`) |
| 4 | **Step 2 Payment.** Shows "Delivering to ...", "Paying ₹X to *vendor*", one static "online" method and the order summary. | The page calls `POST /orders/me/:id/pay`, which creates a Razorpay order and returns its id and the public key. | `checkout.tsx` (effect calling `pay`) |
| 5 | **Click "Pay ₹X".** The Razorpay widget opens. | Script `checkout.razorpay.com/v1/checkout.js` is loaded on demand. | `checkout.tsx#openRazorpay`, `utils/razorpay.ts` |
| 6 | **Pay successfully.** | The widget calls our handler, which calls `POST /orders/me/:id/verify-payment`. The page then goes to `/orders/:id/confirmation` whether verification resolves or fails (the confirmation page reads the real status). | `checkout.tsx` handler |
| 7 | **Confirmation page.** Shows success / failed / pending / cancelled / error. | Outcome is derived from the real order and payment status, not from the URL alone. Failed or pending shows **Pay again**. Success shows **View order** and **Continue shopping**. | `pages/order-result/order-result.tsx` (`outcomeOf`) |
| 8 | **After payment.** `/orders` lists orders. `/orders/:id` shows progress, voucher QR codes, invoice, cancel button. `/my-account/payments` shows payment history. | A QR code per voucher appears on the order page while the voucher is active. | `pages/orders/*`, `pages/my-account/payments.tsx` |

If the user closes the Razorpay widget without a failure, nothing is recorded: the payment stays `CREATED` and is reused on the next *Pay*. A reported failure sends the user to `/orders/:id/confirmation?payment=failed`.

### 2.2 Price calculation, discounts and coupons

- `order.service.ts#createOrderFromCart(customerId, contactDetails)` runs in one database transaction. It **re-prices every cart line from the live package or product price** (`sellingPrice` / `price`). The browser's price is ignored.
- It also re-checks that the deal, therapist or product is still visible and purchasable (`VISIBLE_DEAL_WHERE`, `VISIBLE_THERAPIST_WHERE`, `VISIBLE_PRODUCT_WHERE`, `assertDealPurchasable` for stock and per-customer limits). Failure gives HTTP 409 "One or more items in your cart are no longer available".
- `subtotal` = sum of line totals (Prisma `Decimal`). **`total = subtotal`.**
- **There is no tax, coupon, voucher-code, discount-code or delivery fee logic anywhere in cart, checkout or payment.** The `Order.total` schema comment states "no coupons/tax/delivery yet". The checkout page has no coupon field. (`Promotion` in the schema is CMS banner content, not pricing.)
- "Discount" exists only as the gap between a deal's list price and its `sellingPrice`; the customer simply pays `sellingPrice`.
- **Cash on delivery is disabled**: `rejectCod()` is the first call in `createCodPayment` and `createCodBatchPayment`, so `POST /orders/me/:id/pay-cod` always returns 400.

### 2.3 Idempotency in checkout

| Mechanism | Protects against |
|---|---|
| `Cart.pendingOrderId` (unique) | Double *Next* click creates only one order; a repeat checkout returns the same `PENDING_PAYMENT` order |
| Reuse of the `CREATED` payment in `createOrReusePayment` | Double-click on *Pay* creating two Razorpay orders |
| Verify short-circuits when payment is already `PAID` | Verify and webhook racing each other |
| Webhook skips `PAID` / `FAILED` payments | Webhook retries |
| `createEntitlementsForOrder` is a no-op if vouchers exist | Duplicate vouchers |
| Front-end `submittingDetailsRef`, `payingRef` guards | Double submit in the browser |

---

## 3. Payment gateway integration

Razorpay is used **only to collect customer payments and to refund customers**. It is not used to pay vendors.

### 3.1 Files

| File | Role |
|---|---|
| `apps/msd-api/src/lib/razorpay.ts` | Lazy SDK client. Throws if the key id/secret env vars are empty. |
| `apps/msd-api/src/services/payment.service.ts` | `createOrReusePayment`, `verifyPayment`, batch variants, `verifyWebhookSignature`, `handleWebhookEvent`, `createRazorpayRefund` |
| `apps/msd-api/src/routes/payment.routes.ts` | Webhook route |
| `apps/msd-api/src/routes/orders.routes.ts` | `/pay`, `/verify-payment` routes |
| `apps/msd-api/src/config/env.ts` | Env var names: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (values not recorded here) |
| `apps/msd/src/utils/razorpay.ts` | Loads the checkout script |

### 3.2 Create the payment

`createOrReusePayment(customerId, orderId)`:

1. Loads the customer's own order (404 otherwise); it must be `PENDING_PAYMENT` (409 otherwise).
2. If a `Payment` with status `CREATED` exists, returns the same intent.
3. Otherwise calls `razorpay.orders.create({ amount: round(total*100), currency: 'INR', receipt: order.id })`, then inserts a `Payment` (`provider RAZORPAY`, `status CREATED`, `amount = order.total`).
4. Returns `{ providerOrderId, amount, currency, keyId }`. Only the public key id is sent to the browser.

### 3.3 Verify (browser callback)

`verifyPayment` (`POST /orders/me/:id/verify-payment`):

1. Find the `Payment` by `providerOrderId` + `orderId`; 404 if missing.
2. Already `PAID` → return unchanged (idempotent).
3. Order not `PENDING_PAYMENT` → mark payment `FAILED`, 409.
4. Compute `HMAC_SHA256(key_secret, order_id|payment_id)` and compare with the browser's signature using a constant-time compare. Mismatch → payment `FAILED` ("Signature verification failed"), failure notice, 400.
5. Success, in **one transaction**: payment → `PAID` (`providerPaymentId`, `signatureVerified true`), order → `CONFIRMED`, cart cleared (`finalizeCartForOrder`), **vouchers and commission created** (`createEntitlementsForOrder`), vendor + super-admin notifications.
6. After commit: email/SMS notice to the customer (`order-notice.service.ts`, never throws).

### 3.4 Webhook

`POST /api/v1/payments/webhook/razorpay` (no login; trust comes from the signature). `app.ts` keeps the raw request bytes; the handler checks `x-razorpay-signature` = `HMAC_SHA256(webhook secret, raw body)`.

| Event | Behaviour |
|---|---|
| `payment.captured` | Finds payments by Razorpay `order_id`. Ignores unknown orders and payments already `PAID`/`FAILED`. Marks live payments `PAID`, orders `CONFIRMED`, creates vouchers + commission, notifies. If the order is no longer `PENDING_PAYMENT` the payment is marked `FAILED` ("Order already settled by a different payment attempt"). |
| `payment.failed` | Pending payments → `FAILED` with `failureReason`; failure notice. Order stays `PENDING_PAYMENT`. |
| `refund.processed` / `refund.failed` | Updates the matching `Refund` row (`PROCESSED` + `processedAt` / `FAILED`) by `providerRefundId`. |
| anything else | Ignored. Always replies 200 after a valid signature. |

### 3.5 Outcomes

| Scenario | Result |
|---|---|
| Success, browser path | Verify call confirms the order |
| Success, browser closed | Webhook confirms; later verify is a no-op |
| Bad signature | Payment `FAILED`, 400 |
| Gateway failure | Payment `FAILED`; order stays `PENDING_PAYMENT`; *Pay again* creates a new Razorpay order + new `Payment` row on the same order |
| Widget closed, no failure | Payment stays `CREATED`, reused next time |
| Customer cancels | Order `CANCELLED`; **no refund or void is triggered** |

### 3.6 Payment-flow gaps found

| # | Gap | Impact |
|---|---|---|
| P1 | `PaymentStatus.CANCELLED` is never assigned | Dead enum value |
| P2 | `payment.failed` is terminal. If a customer retries inside the same widget and succeeds, a later `payment.captured` is ignored (payment already `FAILED`). Only the browser verify call can recover it. | Paid customer, order stays `PENDING_PAYMENT` if the browser closed |
| P3 | Customer cancels a `PENDING_PAYMENT` order, then a `payment.captured` arrives | Payment marked `FAILED`, **no refund triggered** → money collected without an order |
| P4 | `cancelMyOrder` on a `CONFIRMED` order only flips the status. It does not refund, void entitlements or touch the payment. The order page shows a "refund" message but refunds are admin-only. | Customer expectation vs reality |
| P5 | `orders.routes.ts:69-70` runs `console.log('checkout request body:', req.body)` and `console.log('checkout request user:', req.user)` | Name, phone, email, address in logs |
| P6 | When a pending order is reused, new contact details from "Edit details" are not applied to the order (only to the saved user profile) | Stale contact on the order |
| P7 | Batch pay endpoints (`/orders/pay-batch*`) exist but no frontend calls them | Unused code |
| P8 | `createRazorpayRefund` has no idempotency key, so a repeated admin call could refund twice | Duplicate refund risk |
| P9 | No polling on the confirmation page; webhook-confirmed payments appear on reload only | UX |

---

## 4. Order lifecycle

### 4.1 Order storage

`Order` (one per checkout) → `OrderItem[]` (one per cart line) → `Payment[]` (one per attempt).

| Field | Meaning |
|---|---|
| `Order.customerId` | The buyer |
| `Order.vendorId`, `Order.branchId` | Primary vendor / branch, taken from the **first** cart item (and first item with a branch) |
| `OrderItem.vendorId`, `branchId` + name snapshots | The real owner of each line (an order can span vendors) |
| `OrderItem.dealId` / `dealPackageId` / `therapistId` / `therapistPackageId` / `productId` | Traceability to what was bought |
| `OrderItem.unitPrice`, `quantity`, `lineTotal`, `durationMinutes` | Price snapshot at purchase time |
| `Order.type` | `PRODUCT` if all lines are products, else `SERVICE` |
| `Order.subtotal`, `total` | Equal |
| `contact*`, `shipping*` | Checkout contact and address snapshot |

**Vendor / branch association:** by snapshot columns on the order and each line, plus `PurchaseEntitlement.vendorId` for each voucher.
**Services and therapists:** `OrderItem` points to `dealId`/`dealPackageId` or `therapistId`/`therapistPackageId`. Therapists are linked to deals through `DealTherapist`.
**Grouping:** items are kept as separate `OrderItem` lines; the vendor view strips lines belonging to other vendors (`scopeOrderForMember`).

### 4.2 Status transitions

```
PENDING_PAYMENT --(payment verified / webhook)--> CONFIRMED --(admin)--> COMPLETED
       |                                              |
       +-----------(customer or admin cancel)---------+--> CANCELLED
```

- `OrderStatus`: `PENDING_PAYMENT`, `CONFIRMED`, `COMPLETED`, `CANCELLED`.
- Payment success is the only thing that moves `PENDING_PAYMENT → CONFIRMED`.
- Admin `PATCH /orders/:id/status` (`orders:status_change`, `setOrderStatus`) allows `PENDING_PAYMENT → CONFIRMED|CANCELLED` and `CONFIRMED → COMPLETED|CANCELLED`; nothing leaves `COMPLETED` or `CANCELLED`.
- Customer `PATCH /orders/me/:id/status` can only cancel (`PENDING_PAYMENT` or `CONFIRMED`).
- **Order `COMPLETED` is not what releases vendor money.** Vendor payout eligibility is driven by the voucher (`PurchaseEntitlement`), see §5.

---

## 5. Service completion lifecycle

### 5.1 What gets created at payment confirmation

`settlement.service.ts#createEntitlementsForOrder` (called inside the payment transaction at all five `CONFIRMED` transition sites) creates `PurchaseEntitlement` rows:

- **Services:** one voucher per quantity unit (the line total is split in whole paise; the remainder goes to the last unit).
- **Products:** one voucher per line regardless of quantity.
- Each voucher gets a unique code (shown to the customer as a QR), `qrExpiresAt` (fixed 30 days from creation, constant in `settlement.service.ts`; **not** linked to `Deal.validityDays`), the vendor and branch, and the commission snapshot (§6).
- Starting state: `entitlementStatus ACTIVE`, `settlementStatus PENDING_FULFILMENT`.

`FulfilmentKind`: `SERVICE_SESSION`, `PRODUCT_PICKUP`, `PRODUCT_SHIPPED`.

### 5.2 How completion is recorded (vendor screens)

**The vendor is the only one who marks completion.** The customer confirms nothing, and there is no admin override route. The OTP method was retired: `CompletionOtpChallenge`, `CompletionOtpPurpose`, `EntitlementStatus.OTP_REQUESTED` and the `FinanceSettings.completionOtp*` columns remain in the schema but are not used (old `OTP_REQUESTED` vouchers are still accepted so none get stuck).

**Service (deal / therapist booking)**

| Step | Vendor screen | API | Result |
|---|---|---|---|
| 1 | `/account/vendor-orders` → **Scan customer QR** → camera page `/account/vendor-orders/scan` | `POST /vouchers/verify` (read-only) | Shows an error or opens the voucher page |
| 2 | `/account/vendor-orders/verify/:code` shows customer phone, branch, valid till, customer paid, **your share** → **Start service** | `POST /vouchers/:code/start` | `ACTIVE → STARTED` |
| 3 | **Service done** | `POST /vouchers/:code/finish-service` | `STARTED → COMPLETED`, `completedAt` set, `settlementStatus = ON_HOLD`, `holdUntil = now + serviceHoldHours` |

Scan errors shown to the vendor: already used, expired, voucher for another spa, payment not completed, products need no QR, purchase cancelled or refunded, needs admin review, "This QR isn't a My Spa Deal voucher". There is no manual code entry; the camera must be allowed.

**Product pickup:** vendor taps **Picked up** on the Orders page → `POST /vouchers/:code/pick-up` → straight to `COMPLETED` + `ON_HOLD` (`productReturnHoldHours`).
**Product shipped:** **Ship instead** → carrier + tracking number → `POST /vouchers/:code/ship` (`ACTIVE → STARTED`). Then on the order detail page **Record delivery evidence** (photo JPEG/PNG/PDF + optional note) → `POST /vouchers/:code/record-delivery-evidence` → `COMPLETED` + `ON_HOLD`. This path does not set `redeemedByUserId` (the others do).

**Guards:** the caller must own the voucher (`assertCallerOwnsVoucher`, otherwise `FORBIDDEN`). Finishing requires the order to be `CONFIRMED` or `COMPLETED` and the settlement not `VOID` or `DISPUTED_BLOCKED`. Start/finish use guarded `updateMany` to avoid double transitions. The whole `/vouchers` router needs `vendor-portal.orders:custom`.

### 5.3 What makes a voucher payout-eligible

```
settlementStatus == ON_HOLD  AND  holdUntil <= now
```

Evaluated **at read time** (overview, settlement list, settlement detail `eligibleItems`, and `recordMemberPayout`). There is **no scheduled job** that moves items out of hold. Hold hours are read from `FinanceSettings` when the voucher completes (not snapshotted at purchase): service **24 h**, product **168 h (7 days)** by default, editable in System Settings.

### 5.4 Disputes and refunds around completion

| Item | Behaviour |
|---|---|
| Customer raises a dispute | API `POST /disputes` exists and has an ownership check. **No screen in `apps/msd/src` calls it**, so customers cannot raise a dispute from the UI today. |
| Effect of a dispute | `settlementStatus → DISPUTED_BLOCKED`, previous state saved in `preDisputeStatus`; vendor owner + super admins notified. Blocks payout. |
| Dispute window | None. A dispute can be raised at any time, and can overwrite `PAID` or `VOID`. |
| Admin resolves | `/account/accounts/refunds-disputes` → **Resolve**: `NO_ACTION` / `OTHER` restores the previous status; `REFUNDED` opens the refund dialog |
| Move to `UNDER_REVIEW` | API exists (`PATCH /disputes/:id/status`); **no UI** |
| Refund | `POST /refunds` (`accounts.refunds-disputes:approve`): FULL or PARTIAL, Razorpay refund call (COD is recorded only), `Refund` row, `SettlementAdjustment`, and for a full refund before payout `settlementStatus = VOID` |

---

## 6. Commission calculation

**Commission IS implemented.** Findings from the code:

| Question | Answer (as implemented) |
|---|---|
| Where is it calculated? | `settlement.service.ts#createEntitlementsForOrder`, at payment confirmation (not at completion) |
| Where is it stored? | On every `PurchaseEntitlement`: `grossAmount`, `commissionRatePercent`, `commissionAmount`, `memberShareAmount`. It is a **snapshot**; changing the rate later only affects future orders. |
| Global or per vendor? | **Global default plus per-vendor override.** Rate = `Member.commissionRatePercent` if set (nullable `Decimal(5,2)`), otherwise `FinanceSettings.defaultCommissionRatePercent`. |
| Per category / deal / branch / therapist? | **No.** No such rate exists. |
| Default value | `FinanceSettings.defaultCommissionRatePercent` has schema default **10** (`schema.prisma:2035`). The seed does not set it. The live value can differ: it is editable (0–100) in **Settings → System Settings**, so the value in a deployed database must be verified there. |
| Formula | `commission = round(gross × rate / 100, 2)`; `memberShare = gross − commission` |
| Base amount | `grossAmount` = the order line's `lineTotal` = the post-discount selling price. Because there is no tax or coupon system, tax, discount and delivery do not enter the calculation. |
| Effect of refunds | Commission snapshot is not changed. A refund creates a `SettlementAdjustment` of `-(refund × memberShare / gross)` (pro-rata, `refund.service.ts`), so the vendor bears their share of the refund. Payable = `memberShareAmount + Σ(adjustments)`. |
| Who can change it | Global: `system-settings:edit` (Super Admin; admin is view-only). Per vendor: `accounts.member-settlements:status_change` via the **Edit** button on the vendor settlement page; stored via `PUT /settlements/members/:vendorId/commission-rate`. |

**Related finance settings** (`FinanceSettings`, singleton row `id = "singleton"`, created by upsert): `defaultCommissionRatePercent`, `serviceHoldHours` (24), `productReturnHoldHours` (168).

---

## 7. Vendor payout lifecycle

### 7.1 Lifecycle as implemented

```
 Voucher created        Vendor scans + Start      Service done              Hold elapsed            Super Admin records transfer
 (payment confirmed)    ───────────────────►      ────────────►             ─────────────►          ────────────────────────────►
 PENDING_FULFILMENT                               ON_HOLD (holdUntil set)   "Ready for Payout"      PAID   (MemberPayout + MemberPayoutItem)
 (commission snapshot)                                                      (derived, no job)       (money moved OUTSIDE the system)
        │                                                  │
        └── refund / dispute ─► VOID / DISPUTED_BLOCKED ◄──┘
```

`SettlementStatus` values: `PENDING_FULFILMENT`, `ON_HOLD`, `DISPUTED_BLOCKED`, `PROCESSING`, `PAID`, `FAILED`, `VOID`. Code never assigns `PROCESSING` or `FAILED` (placeholders for a payout provider).

### 7.2 Super Admin payout screen

**Route:** `/account/accounts/vendor-settlements/:vendorId` (`vendor-settlement-detail.tsx`).

1. Open **Accounts → Vendor Settlements**, search and open the vendor.
2. Check the **Bank details** card (holder, bank, account number, IFSC, UPI). If holder, number or IFSC is missing, a red banner says "Bank details are incomplete" and payment is blocked.
3. In **Ready for payout (N)** tick the vouchers (select-all available). The line below shows "N selected · ₹total".
4. Click **Record Bank Payment**. The dialog states it only records a transfer that already happened outside the system. Fields: **Reference / UTR**, **Transfer date**, **Proof storage key (optional, typed text, no upload)**. A random idempotency key is created each time the dialog opens.
5. **Record Payment** → `POST /settlements/members/:vendorId/payouts` → snackbar "Payout recorded."
6. The vendor gets a `PAYOUT_RECORDED` notification; the vouchers become `PAID`.

The button shows only to users with `accounts.member-settlements:approve` who are also Super Admin; others see "Recording a payout is restricted to a SuperAdmin."

### 7.3 What `recordMemberPayout` does (`settlement.service.ts:414`)

1. Vendor must have `bankAccountHolder`, `bankAccountNumber`, `bankIfsc`, else `VALIDATION_ERROR`.
2. Every selected voucher must belong to this vendor and be `ON_HOLD` with `holdUntil <= now`, else `CONFLICT` listing the offenders.
3. Amount = Σ(payable per voucher).
4. One transaction: create `MemberPayout` directly as `PAID`, method `MANUAL_BANK_TRANSFER`, with a **snapshot of the bank details**, `reference`, `proofStorageKey`, `transferDate` (default now), `recordedByUserId`; create one `MemberPayoutItem` per voucher; set each voucher to `PAID` + `payoutItemId`.
5. Write audit `settlement.payout.recorded`; notify the vendor owner.

### 7.4 Duplicate-payout protection (exists)

| Control | Effect |
|---|---|
| `MemberPayout.idempotencyKey @unique` | Replaying the same request returns the original payout |
| `MemberPayoutItem.entitlementId @unique` | A voucher can be in only one payout |
| Eligibility check (`ON_HOLD`, hold elapsed, same vendor) | Blocks early/other-vendor payouts |
| `requireSuperAdmin()` + `accounts.member-settlements:approve` | Blocks unauthorized recording |

### 7.5 Payout weaknesses found

| # | Weakness | Risk |
|---|---|---|
| S1 | Eligibility is read **outside** the transaction, and the in-transaction update has no status guard | A dispute raised between read and write could be overwritten to `PAID` |
| S2 | A replayed idempotency key is returned without checking it belongs to the same vendor and voucher set | Wrong payout returned |
| S3 | If the client omits the key, the server makes a random one | No replay protection |
| S4 | No KYC or vendor-status check at payout time | Payout to unverified / suspended vendor |
| S5 | Zero/negative payable (after refunds) is not blocked | Incorrect balances |
| S6 | `RECOVERY` adjustments (refund after payout) are never netted against future payouts | Vendor keeps money from refunded sales |
| S7 | A failed Razorpay refund (webhook `refund.failed`) does not reverse the `SettlementAdjustment` or `VOID` | Vendor payable stays reduced for money never returned |
| S8 | No failed / reversed payout path | A wrongly recorded payout cannot be undone |
| S9 | Audit entry for payout stores the whole payout object including bank snapshot fields | Sensitive data in `AuditLog` |
| S10 | `getMemberSettlementDetail` returns the unmasked account number to anyone allowed to read it (admins, and the vendor for their own record) | Data exposure; account numbers stored as plain text |
| S11 | `proofStorageKey` is hand-typed, there is no proof upload route | Proof not actually stored |
| S12 | Dispute has no time window and can overwrite `PAID` / `VOID` | Money already paid can be re-blocked |
| S13 | Unused enum values: `PayoutStatus.PENDING/PROCESSING/FAILED`, `SettlementStatus.PROCESSING/FAILED`, `EntitlementStatus.CANCELLED/REFUNDED`, `SettlementAdjustmentType.MANUAL_ADJUSTMENT` | Misleading schema |
| S14 | No payout request by vendor, no approval queue, no scheduler | Manual operations only |

### 7.6 Is there an automatic bank transfer?

**No.** There is no RazorpayX or other payout provider, no payout webhook, no provider reference column on `MemberPayout`, and the only Razorpay env vars are the three used for customer payments. `lib/razorpay.ts` is used for orders and customer refunds only.

---

## 8. Database schema and relationships

File: `apps/msd-api/prisma/schema.prisma`.

### 8.1 Model presence

| Requested model | Exists? | Model / note |
|---|---|---|
| Orders | Yes | `Order` (line ~1714) |
| Order items | Yes | `OrderItem` |
| Payments | Yes | `Payment` (provider `RAZORPAY` / `COD`) |
| Vendors | Yes | `Member` (the vendor profile: business, KYC, bank, `commissionRatePercent`) |
| Vendor bank accounts | **Partial** | No separate model. Bank fields (`bankAccountHolder`, `bankName`, `bankAccountNumber`, `bankIfsc`, UPI) are plain columns on `Member`. No verification flag, no encryption, no history. |
| Commission records | **Partial** | No standalone model. Stored as columns on `PurchaseEntitlement`; rule = `FinanceSettings` + `Member.commissionRatePercent` |
| Vendor balances / ledger | **Partial** | No balance table. Balance is **derived**: `PurchaseEntitlement.memberShareAmount` + `SettlementAdjustment` rows, grouped by `settlementStatus` |
| Payouts | Yes | `MemberPayout` |
| Payout transactions | **Missing** | `MemberPayoutItem` links vouchers to a payout. There is no model for a provider transaction (provider id, UTR from gateway, attempts, failure reason) |
| Refunds | Yes | `Refund` |
| Disputes | Yes | `PurchaseDispute` |
| Finance configuration | Yes | `FinanceSettings` (singleton) |
| Payout request / approval | **Missing** | No model |
| Audit | Yes | `AuditLog` |

### 8.2 Relationships

```
User (customer) ──1:1── Cart ──1:N── CartItem ──► Deal/DealPackage | Therapist/TherapistPackage | Product
        │                 │ pendingOrderId (unique)
        │                 ▼
        └──1:N── Order ──1:N── OrderItem ──1:N── PurchaseEntitlement ──N:1── Member (vendor) / Branch
                  │                │                  │  ├─ commission snapshot (gross, rate, commission, memberShare)
                  │                │                  │  ├─ settlementStatus / holdUntil
                  │                │                  │  ├─ payoutItemId ──1:1── MemberPayoutItem ──N:1── MemberPayout ──N:1── Member
                  │                │                  │  ├─ 1:N SettlementAdjustment (REFUND | RECOVERY | MANUAL_ADJUSTMENT)
                  │                │                  │  └─ 1:N PurchaseDispute
                  │                ├──1:N── Refund ──N:1── Payment
                  │                └──1:N── PurchaseDispute
                  └──1:N── Payment (provider, providerOrderId, providerPaymentId, status, signatureVerified)

FinanceSettings (singleton): defaultCommissionRatePercent=10 (default), serviceHoldHours=24, productReturnHoldHours=168
Member.commissionRatePercent (nullable override)
```

### 8.3 Key models (fields that matter)

| Model | Fields |
|---|---|
| `Order` | `customerId`, `vendorId`, `branchId?`, `type`, `status`, `subtotal`, `total`, `cancellationReason?`, contact + shipping columns, `pendingForCart` |
| `OrderItem` | `orderId`, `itemName`, `itemType`, `unitPrice`, `quantity`, `lineTotal`, `durationMinutes?`, per-line `vendorId`/`branchId` snapshots, traceability ids |
| `Payment` | `orderId`, `provider`, `providerOrderId`, `providerPaymentId?`, `amount`, `currency`, `status`, `failureReason?`, `signatureVerified` |
| `Refund` | `orderItemId`, `paymentId`, `amount`, `type`, `status`, `providerRefundId (unique)`, `processedByUserId?`, `processedAt?`, `disputeId?` |
| `PurchaseEntitlement` | code/QR, `vendorId`, `branchId`, `fulfilmentKind`, `entitlementStatus`, `settlementStatus`, `preDisputeStatus`, `holdUntil`, `completedAt`, `redeemedByUserId`, `qrExpiresAt`, `grossAmount`, `commissionRatePercent`, `commissionAmount`, `memberShareAmount`, `payoutItemId` |
| `SettlementAdjustment` | `entitlementId`, `type`, `amount` (negative reduces vendor payable), reason / refund link |
| `MemberPayout` | `vendorId`, `amount`, `method`, `status` (schema default `PENDING`; the code creates it as `PAID`), bank snapshot fields, `reference?`, `transferDate?`, `proofStorageKey?`, `recordedByUserId`, `idempotencyKey (unique)` |
| `MemberPayoutItem` | `payoutId`, `entitlementId (unique)`, `amount` |
| `FinanceSettings` | `defaultCommissionRatePercent`, `serviceHoldHours`, `productReturnHoldHours`, legacy `completionOtp*` columns |

### 8.4 Enums

`OrderStatus`: PENDING_PAYMENT, CONFIRMED, COMPLETED, CANCELLED · `PaymentStatus`: CREATED, PAID, FAILED, CANCELLED · `PaymentProvider`: RAZORPAY, COD · `FulfilmentKind`: SERVICE_SESSION, PRODUCT_PICKUP, PRODUCT_SHIPPED · `EntitlementStatus`: ACTIVE, STARTED, OTP_REQUESTED, COMPLETED, CANCELLED, REFUNDED · `SettlementStatus`: see §7.1 · `SettlementAdjustmentType`: REFUND, MANUAL_ADJUSTMENT, RECOVERY · `DisputeStatus`: OPEN, UNDER_REVIEW, RESOLVED · `DisputeResolutionType`: NO_ACTION, REFUNDED, OTHER · `RefundType`: FULL, PARTIAL · `RefundStatus`: REQUESTED, PROCESSING, PROCESSED, FAILED · `PayoutMethod`: MANUAL_BANK_TRANSFER · `PayoutStatus`: PENDING, PROCESSING, PAID, FAILED.

---

## 9. Frontend file references

Paths are under `apps/msd/src/`.

### Customer

| Purpose | File |
|---|---|
| Add to cart (deal / therapist / product) | `app/components/deal-add-to-cart-dialog.tsx`, `app/components/therapist-add-to-cart-dialog.tsx`, `hooks/use-add-product-to-cart.ts`, `hooks/use-cart-count.ts` |
| Cart | `app/pages/cart/cart.tsx`, `api/cart.ts`, `utils/cart-items.ts` |
| Checkout | `app/pages/checkout/checkout.tsx`, `utils/razorpay.ts` |
| Order result | `app/pages/order-result/order-result.tsx` |
| Order list / detail / invoice | `app/pages/orders/orders.tsx`, `order-detail.tsx`, `customer-order-card.tsx`, `app/pages/invoice/invoice.tsx`, `app/components/order-item-card/` |
| Payment history | `app/pages/my-account/payments.tsx` (derived from the orders list, no payments endpoint) |
| Customer API client | `api/orders.ts` (`checkout`, `listMyOrders`, `getMyOrder`, `cancelMyOrder`, `pay`, `verifyPayment`) |
| Voucher QR | `app/components/order-item-card/`, `entitlement-qr` |

### Vendor

| Purpose | File |
|---|---|
| Orders, services waiting, products to hand over | `app/pages/account/vendor-portal/vendor-orders-page.tsx` |
| Scan QR | `.../scan-qr-page.tsx`, `scan-qr-panel.tsx`, `voucher-scan-copy.ts` |
| Voucher fulfilment (start / finish) | `.../voucher-fulfilment-page.tsx` |
| Order detail (pickup / ship / evidence) | `.../vendor-order-detail-page.tsx` |
| Earnings and payouts | `.../earnings-payouts.tsx` |
| Business profile (incl. Bank tab) | `app/pages/account/vendors/vendor-profile-form.tsx` (bank section ~l.844–895), `vendor-business-profile.tsx` |
| API clients | `api/rbac/vouchers.ts`, `api/rbac/settlements.ts`, `api/rbac/vendors.ts`, `api/rbac/orders.ts` |

### Admin / finance

| Purpose | File |
|---|---|
| Overview | `app/pages/account/accounts/accounts-overview.tsx` |
| Customer payments | `.../customer-payments.tsx` |
| Vendor settlements list / detail | `.../vendor-settlements.tsx`, `.../vendor-settlement-detail.tsx` |
| Refunds and disputes | `.../refunds-disputes.tsx`, `api/rbac/disputes.ts`, `api/rbac/refunds.ts` |
| System settings (commission, hold hours) | `app/pages/account/system-settings/system-settings.tsx` |
| Orders (admin) | `app/pages/account/orders/orders.tsx`, `order-detail-page.tsx` |
| Routes / sidebar | `app/routes.tsx`, `app/admin/sidebar.tsx` |
| API clients | `api/rbac/accounts.ts`, `api/rbac/settlements.ts` |

---

## 10. Backend API references

All under `/api/v1`, mounted in `apps/msd-api/src/app.ts`, behind `authenticate` unless noted.

### Cart (`routes/cart.routes.ts`, `services/cart.service.ts`)

| Method | Path | Handler |
|---|---|---|
| GET | `/cart` | `getOrCreateCart` |
| POST | `/cart/items` | `addItem` |
| PATCH | `/cart/items/:id` | `updateItemQuantity` |
| DELETE | `/cart/items/:id` | `removeItem` |
| DELETE | `/cart` | `clearCart` |

### Orders and payments (`routes/orders.routes.ts`, `routes/payment.routes.ts`)

| Method | Path | Permission | Handler |
|---|---|---|---|
| POST | `/orders/checkout` | customer | `createOrderFromCart` |
| GET | `/orders/me`, `/orders/me/:id` | customer | `listMyOrders`, `getMyOrderOrThrow` |
| PATCH | `/orders/me/:id/status` | customer | `cancelMyOrder` |
| POST | `/orders/me/:id/pay` | customer | `createOrReusePayment` |
| POST | `/orders/me/:id/pay-cod` | customer | always rejected |
| POST | `/orders/me/:id/verify-payment` | customer | `verifyPayment` |
| POST | `/orders/pay-batch`, `/pay-batch/verify`, `/pay-batch/cod` | customer | batch variants (unused by UI) |
| GET | `/orders`, `/orders/counts`, `/orders/:id`, `/orders/:id/activity` | `orders:view` or `members:custom` (vendor, force-scoped to own vendor) | list / detail |
| PATCH | `/orders/:id/status` | `orders:status_change` | `setOrderStatus` |
| POST | `/payments/webhook/razorpay` | none (signature) | `handleWebhookEvent` |

### Vouchers, vendor fulfilment (`routes/vouchers.routes.ts`; whole router needs `vendor-portal.orders:custom`)

`POST /vouchers/verify` · `GET /vouchers/pending-fulfilment` · `POST /vouchers/:code/start` · `/finish-service` · `/pick-up` · `/ship` · `/record-delivery-evidence` (file upload).

### Accounts and settlements

| Method | Path | Permission | Handler |
|---|---|---|---|
| GET | `/accounts/overview` | `accounts.overview:view` | `getAccountsOverview` |
| GET | `/accounts/customer-payments` (+ `/export`) | `accounts.customer-payments:view` / `:export` | `listCustomerPayments` |
| GET / PUT | `/accounts/finance-settings` | `system-settings:view` / `:edit` | `getFinanceSettings` / `updateFinanceSettings` |
| GET | `/settlements/members` | `accounts.member-settlements:view` | `listMemberSettlements` |
| GET | `/settlements/members/:vendorId` | `accounts.member-settlements:view`, **or** `vendor-portal.payments:view` for the vendor's own id | `getMemberSettlementDetail` |
| PUT | `/settlements/members/:vendorId/commission-rate` | `accounts.member-settlements:status_change` | `setVendorCommissionRate` |
| POST | `/settlements/members/:vendorId/payouts` | `accounts.member-settlements:approve` **and** `requireSuperAdmin()` | `recordMemberPayout` |

### Disputes and refunds

| Method | Path | Permission |
|---|---|---|
| POST | `/disputes` | authenticated customer (ownership checked) |
| GET | `/disputes`, `/disputes/:id` | `accounts.refunds-disputes:view` |
| PATCH | `/disputes/:id/status` | `accounts.refunds-disputes:status_change` |
| POST | `/disputes/:id/resolve` | `approve` if the resolution is `REFUNDED`, else `reject` |
| POST | `/refunds` | `accounts.refunds-disputes:approve` |
| GET | `/refunds/order-item/:id` | `accounts.refunds-disputes:view` |

### Vendor self-service

`GET /vendors/me`, `PATCH /vendors/me` (bank details live here) need `members:custom` (`vendors.routes.ts`).

---

## 11. Vendor login and RBAC investigation

### 11.1 What the vendor sees after signing in

Sign in with OTP at `/sign-in`. A pure vendor lands on `/account/dashboard`; a dual-role user sees `/choose-experience` first. The sidebar is the `member` role's `bootstrap.menu`:

Dashboard · Business Profile · Branch · Deal · Product · Therapist · Customer · Order · **Payments** · Reports · Settings → Profile.

(Not shown to a vendor: Admin, Members, Accounts, Customers, CMS, Analytics, Masters, System Settings.)

### 11.2 Menu configuration (`packages/shared-menu/src/msd-menu.json`)

Vendor-portal nodes (all flat, `parent: "business"`):

| id | Title | Route | permissionKey |
|---|---|---|---|
| business-profile | Business Profile | `/account/vendor-profile` | `vendor-portal.profile` |
| business-branch | Branch | `/account/vendor-branches-deals` | `vendor-portal.branches` |
| business-deal | Deal | `/account/vendor-deals` | `vendor-portal.deals` |
| business-product | Product | `/account/vendor-products` | `vendor-portal.products` |
| business-therapist | Therapist | `/account/vendor-therapists` | `vendor-portal.therapists` |
| business-customer | Customer | `/account/vendor-customers` | `vendor-portal.customers` |
| business-order | Order | `/account/vendor-orders` | `vendor-portal.orders` |
| **business-payment** | **Payments** | **`/account/vendor-payments`** | **`vendor-portal.payments`** |
| business-report | Reports | `/account/vendor-reports` | `vendor-portal.reports` |

Admin finance nodes: `accounts-overview`, `accounts-customer-payments`, `accounts-member-settlements` ("Vendor Settlements"), `accounts-refunds-disputes`; `system-settings` under Settings.

### 11.3 Routes (`apps/msd/src/app/routes.tsx`)

All `/account/*` are inside `RequireAuth` + `AdminLayout`. `RequirePermission` redirects to `/account/profile` when `can(menuKey, action)` fails.

| Route | Guard |
|---|---|
| `/account/vendor-orders` | `vendor-portal.orders:view` |
| `/account/vendor-orders/scan`, `/verify/:code` | `vendor-portal.orders:custom` |
| `/account/vendor-orders/:orderId` | `vendor-portal.orders:view` |
| `/account/vendor-payments` | `vendor-portal.payments:view` → `EarningsPayouts` |
| `/account/vendor-reports` | `vendor-portal.reports:view` → "Module coming soon" |
| `/account/accounts/overview` | `accounts.overview:view` |
| `/account/accounts/customer-payments` | `accounts.customer-payments:view` |
| `/account/accounts/vendor-settlements[/:vendorId]` | `accounts.member-settlements:view` |
| `/account/accounts/refunds-disputes` | `accounts.refunds-disputes:view` |

### 11.4 Default permissions by role (`prisma/permission-matrix.ts`, `seed.ts`)

| Role | Relevant default grants |
|---|---|
| `member` (vendor) | `vendor-portal.profile:{view,edit}`, `.branches/.deals/.therapists:{view,create,edit,status_change}`, `.products:{view,create,edit}`, `.customers:view`, **`.orders:{view,custom}`**, **`.payments:view`**, `.reports:view`, `members:custom`, `dashboard:view`, `settings:{view,edit}`. **No `accounts.*`, `system-settings`, `orders`, `customers`.** |
| `admin` | `accounts.overview:view`, `accounts.customer-payments:{view,export}`, `accounts.member-settlements:view`, `system-settings:view` (not edit), orders / customers / members management. No `accounts.member-settlements:approve`, nothing on `accounts.refunds-disputes`. |
| `super_admin` | Every key derived from the live menu **minus all `vendor-portal.*`** (so a Super Admin never sees vendor pages). Full `accounts.*` incl. `approve` and `refunds-disputes`; `system-settings` view+edit. |
| `sales`, `support`, `marketing` | No `accounts.*`. |
| `customer` | `dashboard:view` only (the storefront does not use RBAC) |

`accounts.refunds-disputes` is deliberately not governed by the permission matrix, so no seeded role except Super Admin has it.

### 11.5 Vendor data isolation (Implemented)

- Orders: `requireOrdersOrVendorSelf` + service-level scoping force a vendor to their own `vendorId` regardless of query; `scopeOrderForMember` strips other vendors' lines; other vendor's order → 404.
- Vouchers: `assertCallerOwnsVoucher` (FORBIDDEN on mismatch); `verifyVoucher` returns `WRONG_MEMBER_BRANCH`; `listPendingFulfilment` filters by caller's vendor.
- Settlements: `GET /settlements/members/:vendorId` allows the vendor only when `getVendorByOwnerUserId(sub).id === :vendorId`.
- `/vendors/me*` resolves the vendor from the signed-in user and rejects `SUSPENDED` members.
- Every API route calls `requirePermission(menuKey, action)`; no role name is compared as a string.

### 11.6 "Why can't the vendor see a payout menu?"

**The menu, permission, route and API are all wired.** The sidebar item exists but is titled **"Payments"** (the page header says "Earnings & Payouts"), at `/account/vendor-payments`. The vendor page is read-only; it has **no "Request payout" button** because that function does not exist. So the cause is one of the following, in order of likelihood:

| # | Cause | Category | Check / fix |
|---|---|---|---|
| 1 | Looking for a menu called "Payouts" or "Earnings" | Naming | Look for **Payments** |
| 2 | Logged in as Super Admin (or any staff role) | Role | Super Admin never gets `vendor-portal.*`. Log in as a vendor, or use **Login As** |
| 3 | Database not reseeded after the menu node or matrix was added | Missing permission data | Run the seed, or grant `vendor-portal.payments:view` to the role in Admin → Roles |
| 4 | User's role key is not `member` (old DBs used `vendor`) | Missing permission | The matrix grants apply to key `member` |
| 5 | Permission cache (up to 30 s) | Timing | Wait or sign in again |
| 6 | "Customer" experience chosen at `/choose-experience`, or the user has no vendor role | Role | Switch experience |
| 7 | No `Member` row, or the vendor is `SUSPENDED` | Data | Suspended vendors are signed out at bootstrap (403). With no `Member` row the menu shows but `GET /vendors/me` returns 404 ("Complete your business profile first") |
| 8 | Page shows "ask your SuperAdmin to grant it" | Permission / ownership | Appears only if the API returns 403 (missing `vendor-portal.payments:view` or the vendor id does not match) |

There is no KYC- or approval-based gating of the menu. An `INACTIVE` vendor only gets a view-only banner. The sidebar does no filtering of its own; it renders `bootstrap.menu` as returned by the server.

**Missing functionality** is separate from the menu: the vendor cannot request a payout, see a bank-transfer status, or download a statement because those features do not exist (§12).

---

## 12. Existing implementation versus missing features

| Area | Status | Notes |
|---|---|---|
| Cart (add / change / remove / wishlist) | **Implemented** | Server-priced, availability checked |
| Checkout details + validation | **Implemented** | Browser and Zod validation |
| Order creation, idempotent | **Implemented** | `pendingOrderId` guard |
| Razorpay order + verify + webhook | **Implemented** | HMAC verified, idempotent |
| Tax / GST on orders | **Missing** | None |
| Coupons / discount codes | **Missing** | None |
| COD | **Partial** | Code exists but is hard-disabled |
| Customer cancel with refund | **Partial** | Cancel flips status only; refund is admin-only |
| Handling late payment after cancel | **Missing** | No auto-refund (P3) |
| Retry-after-failure webhook recovery | **Partial** | Only the browser verify path recovers (P2) |
| Vouchers + QR for customers | **Implemented** | Per unit |
| Vendor scan / start / finish / pickup / ship / evidence | **Implemented** | |
| Customer confirmation of completion | **Missing** | By design vendor-only |
| Admin override of completion | **Missing** | |
| Commission calc + snapshot | **Implemented** | Global default + per-vendor |
| Per category / deal commission | **Missing** | |
| Tax on commission (GST/TCS/TDS) | **Missing** | |
| Hold period | **Implemented** | Configurable hours, derived at read time |
| Vendor earnings page (read-only) | **Implemented** | `earnings-payouts.tsx` |
| Vendor bank details entry | **Implemented (plain)** | On `Member`; no verification or encryption |
| Admin accounts overview + settlements | **Implemented** | |
| Manual payout *recording* | **Implemented** | Super Admin only |
| Idempotent recording | **Implemented** | With gaps S1, S2, S3 |
| Actual bank transfer (RazorpayX / IMPS / NEFT / UPI API) | **Missing** | |
| Payout transaction model, provider ids, statuses | **Missing** | Enum placeholders only |
| Payout webhook (processed / failed / reversed) | **Missing** | |
| Failed / reversed payout handling | **Missing** | |
| Vendor payout request | **Missing** | |
| Admin approval queue (maker-checker) | **Missing** | Single Super Admin step |
| Scheduled / automatic payout batch | **Missing** | |
| Vendor statement / invoice / export | **Missing** | |
| Payout proof upload | **Missing** | Typed text only |
| Recovery netting against future payouts | **Missing** | S6 |
| Customer raise-dispute UI | **Missing** | API only |
| Dispute UNDER_REVIEW UI | **Missing** | API only |
| Refund → vendor payable restore on refund failure | **Missing** | S7 |
| Vendor reports page | **Placeholder** | "Module coming soon" |
| Audit logging for payout, rate, settings, refunds, disputes, vouchers | **Implemented** | Allowlisted in `lib/audit.ts`; voucher routes omit IP / user agent |
| Vendor data isolation | **Implemented** | §11.5 |

**Requires verification** (cannot be proven from source alone):

1. The commission rate actually configured in the live database (the code default is 10; admins can change it in System Settings).
2. Whether the live Razorpay account has the webhook subscribed to `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`.
3. Whether a `Permission` row for key `vendors:custom` exists (used by `OrderDetailRouteGuard` in routes.tsx; the API checks `members:custom`).
4. Whether deployed databases were reseeded with the current permission matrix (determines whether vendors have `vendor-portal.payments:view`).
5. Whether the deployed role key is `member` rather than the older `vendor`.
6. Whether any deployed environment has RazorpayX credentials (none appear in the code's env config).

---

## 13. End-to-end money flow diagram

```
 CUSTOMER                 MSD API / DB                    RAZORPAY                    VENDOR              SUPER ADMIN / BANK
    │ add to cart            │                               │                          │                       │
    │ checkout details ─────►│ Order PENDING_PAYMENT         │                          │                       │
    │                        │ (re-priced, total=subtotal)   │                          │                       │
    │ click Pay ────────────►│ create Razorpay order ───────►│                          │                       │
    │◄───── widget ──────────│                               │                          │                       │
    │ pays ₹ ───────────────────────────────────────────────►│ collects money           │                       │
    │                        │◄── verify (HMAC) / webhook ───│  (held in MSD's          │                       │
    │                        │ Payment PAID, Order CONFIRMED │   Razorpay account)      │                       │
    │                        │ Vouchers + commission snapshot│                          │                       │
    │◄── QR voucher ─────────│ settlement = PENDING_FULFILMENT                          │                       │
    │                        │                               │                          │                       │
    │ shows QR at spa ──────────────────────────────────────────────────────────────────►│ scan → Start          │
    │                        │◄──────────────────────────────────────────── Service done │                       │
    │                        │ COMPLETED, settlement ON_HOLD (holdUntil = +24h / +7d)    │                       │
    │                        │        ... hold elapses → "Ready for Payout" (derived)    │                       │
    │                        │                               │                          │                       │
    │                        │◄───────────── Super Admin selects vouchers, Record Bank Payment (UTR, date)     │
    │                        │                               │                          │   transfer ₹ made     │
    │                        │                               │                          │◄──── OUTSIDE system ──│ bank
    │                        │ MemberPayout PAID, items PAID │                          │                       │
    │                        │ notify vendor (PAYOUT_RECORDED)                          │                       │
    │                        │                               │                          │ sees "Paid to you"    │

 Refund path:  dispute → DISPUTED_BLOCKED → admin Resolve → Refund → Razorpay refund → SettlementAdjustment (pro-rata) → VOID / RECOVERY
```

The step **"transfer made OUTSIDE system"** is the manual part. No software step moves money to the vendor.

---

## 14. Sample financial calculation

> ### The ₹2,000 / 20% example below is hypothetical.
> The project's code default is **10%** (and the live value is set in System Settings or per vendor). 20% is used here only because it gives round numbers.

### 14.1 Hypothetical: ₹2,000 service at 20% commission

| Step | Amount | Notes |
|---|---|---|
| Customer pays (gross, `lineTotal`) | ₹2,000.00 | Selling price, no tax or discount modelled |
| Razorpay collects | ₹2,000.00 | Gateway fees are **not modelled** by MSD (see note) |
| Order | `CONFIRMED`, voucher created | `grossAmount 2000.00`, `commissionRatePercent 20.00`, `commissionAmount 400.00`, `memberShareAmount 1600.00` |
| Service completed | Voucher `COMPLETED`, `ON_HOLD` | `holdUntil = completion + 24h` |
| Commission (MSD) | ₹400.00 | 2000 × 20% |
| Vendor payable | ₹1,600.00 | 2000 − 400 |
| Payout (after hold, if no dispute) | Super Admin pays ₹1,600.00 manually, records UTR | `MemberPayout PAID` |

**Gateway fees:** the code subtracts no Razorpay fee or GST on the fee. Those are borne by MSD out of its commission. If MSD wants to share them, that would be new logic.

### 14.2 Same order at the project's code default (10%)

Commission ₹200.00, vendor share ₹1,800.00.

### 14.3 Partial refund before payout (at 20%)

Customer is refunded ₹500 of ₹2,000:
- Adjustment = −(500 × 1600 / 2000) = **−₹400.00** on the vendor's share
- Vendor payable = 1600 − 400 = **₹1,200.00**
- MSD's recorded commission stays ₹400.00 in the snapshot (the code does not reduce commission on refunds). MSD effectively absorbs the remaining ₹100 refund share.

### 14.4 Refund after payout

An adjustment of type `RECOVERY` is written, but nothing deducts it from a later payout today (gap S6).

---

## 15. Recommended implementation architecture

> **Proposed. None of this exists yet.** Per the repository workflow (`docs/README.md`), rules go in `docs/msd/PLANNING.md` first, and a review checkpoint is required before any schema or API change.

### 15.1 Goal

Pay the vendor's payable automatically (or after one-click approval) through a payout provider, record every attempt, and reconcile with bank status, while keeping the existing derived-ledger design.

### 15.2 Database (proposed)

| Model | Purpose |
|---|---|
| `VendorBankAccount` | Separate from `Member`. Fields: holder, bank, account number (encrypted at rest, store last 4 for display), IFSC, UPI, `status` (UNVERIFIED / VERIFIED / REJECTED), `verifiedAt`, `providerFundAccountId`, `isPrimary`, history rows. Penny-drop or provider validation before first payout. |
| `PayoutTransaction` | One per transfer attempt: `payoutId`, `attempt`, `provider`, `providerPayoutId (unique)`, `utr`, `status` (QUEUED/PROCESSING/PROCESSED/FAILED/REVERSED), `failureCode`, `rawResponse` (redacted), timestamps. |
| `MemberPayout` (extend) | Use `PENDING → PROCESSING → PAID / FAILED` that already exist; add `approvedByUserId`, `approvedAt`, `requestedByUserId`, `source` (ADMIN / VENDOR_REQUEST / SCHEDULED), `providerReference`. |
| `PayoutRequest` (optional) | Vendor-initiated request with status `REQUESTED / APPROVED / REJECTED / CANCELLED`. |
| `LedgerEntry` (optional hardening) | Append-only credit/debit rows per vendor (SALE_SHARE, REFUND_ADJUSTMENT, RECOVERY, PAYOUT, REVERSAL) with a running balance and a DB check that balance ≥ 0, replacing the purely derived balance. |
| Commission rule (optional) | Only if per-category/deal rates are wanted: `CommissionRule(scope, scopeId, ratePercent, effectiveFrom)`. Keep snapshotting on the entitlement. |

### 15.3 Backend APIs (proposed)

| Method | Path | Permission |
|---|---|---|
| GET | `/vendor-portal/payouts`, `/vendor-portal/payouts/:id` | `vendor-portal.payments:view` (own vendor only) |
| GET | `/vendor-portal/earnings/statement?from&to` (+ CSV) | `vendor-portal.payments:export` |
| POST | `/vendor-portal/payout-requests` | `vendor-portal.payments:create` (own vendor, only eligible items, bank verified) |
| GET / POST | `/settlements/payout-requests`, `/:id/approve`, `/:id/reject` | `accounts.member-settlements:approve` (checker ≠ requester) |
| POST | `/settlements/members/:vendorId/payouts` (keep) | creates `PENDING` payout, then enqueues a transfer instead of marking `PAID` |
| POST | `/settlements/payouts/:id/retry` | `accounts.member-settlements:approve` |
| POST | `/payments/webhook/razorpayx` | signature verified; handles `payout.processed / failed / reversed` |
| POST / PATCH | `/vendors/me/bank-accounts`, `/settlements/members/:id/bank-accounts/:id/verify` | profile permission / `approve` |
| POST | `/settlements/payouts/:id/proof` (file upload) | `approve` |

### 15.4 Frontend pages (proposed)

- Vendor **Payments** page: add bank-account status card, **Request payout** (select eligible items, see commission and net), payout status timeline (Requested → Approved → Processing → Paid/Failed with UTR), statement download, downloadable payout advice.
- Admin **Payout queue**: pending requests, approve/reject with reason, failed payouts needing action, retry, reconciliation view.
- Vendor settlement detail: replace free-text proof key with a file upload; show transaction attempts.
- Add a customer **Raise dispute** form on the order page (API exists) and an "Under review" action in the admin disputes screen.

### 15.5 Permissions (proposed)

Use the existing keys: `vendor-portal.payments:{view,create,export}`, `accounts.member-settlements:{view,approve,status_change,export}`. Add maker-checker: the approver must differ from the requester. Keep `requireSuperAdmin` or replace it with an explicit `approve` grant plus a second approver for amounts over a threshold. Update the seed matrix and add the grants for roles in `permission-matrix.ts`.

### 15.6 Validations

- Bank account verified and not changed in the last N hours before a payout (fraud control).
- Vendor `ACTIVE` and KYC approved (S4).
- Each voucher: `ON_HOLD`, hold elapsed, no open dispute, not refunded.
- Net payable > 0 after adjustments; net out `RECOVERY` entries (S6).
- Amount ≤ available balance; provider minimum/maximum limits.
- Amount sent to the provider is derived server-side from the database, never from the client.

### 15.7 Transaction handling

1. `SELECT ... FOR UPDATE` (or an optimistic status guard) on the vouchers inside the transaction; update only `WHERE settlementStatus = 'ON_HOLD' AND holdUntil <= now()` and verify the row count equals the selection (fixes S1).
2. Create `MemberPayout(PENDING)` + items and move vouchers to `PROCESSING` in one transaction; commit **before** calling the provider.
3. Call the provider with `idempotencyKey = payout.id` (provider-side idempotency) so retries never double-send.
4. Provider callback/webhook moves `PROCESSING → PAID` (store UTR) or `FAILED` (return vouchers to `ON_HOLD`, record reason). Handle `REVERSED` after paid.
5. A reconciliation job polls provider status for payouts stuck in `PROCESSING` > N minutes.

### 15.8 Duplicate / unauthorized / incorrect-balance prevention

| Risk | Control |
|---|---|
| Duplicate payout | DB unique `entitlementId` per payout item (exists); provider idempotency key = payout id; state machine allows only `PENDING→PROCESSING→PAID/FAILED`; webhook handler idempotent by `providerPayoutId` |
| Unauthorized payout | `requirePermission` + maker-checker + Super Admin; rate-limit and alert on high amounts; bank account change cool-down |
| Incorrect balance | Append-only ledger or invariant tests: Σ(entitlement share + adjustments) = Σ(paid) + outstanding; nightly reconciliation job comparing the three |
| Race with dispute / refund | Guarded updates (15.7.1); disputes and refunds also lock the voucher rows; do not let a dispute overwrite `PAID` (create a recovery instead) |
| Failed refund | Reverse the `SettlementAdjustment` and `VOID` when `refund.failed` arrives |
| Data exposure | Encrypt account numbers; mask in API responses and audit logs (store last 4 only); secrets in env |

### 15.9 Audit logs

Add allowlisted actions in `lib/audit.ts`: `payout.requested`, `payout.approved`, `payout.rejected`, `payout.submitted`, `payout.processed`, `payout.failed`, `payout.reversed`, `bank_account.created/verified/changed`, with before/after (masked), actor, IP and user agent. Pass request metadata from the voucher routes too.

### 15.10 Failure recovery

- Provider outage → payout stays `PENDING/PROCESSING`; scheduler retries with backoff; admin sees the queue.
- Provider reports failure (invalid account, limit, insufficient balance) → `FAILED` + reason, vouchers back to `ON_HOLD`, vendor notified to fix bank details, admin can retry.
- Reversal after success → `REVERSED` ledger entry and notification.
- Insufficient provider balance → alert to finance; items stay queued.
- Reconciliation report for finance of everything not terminal.

### 15.11 Suggested build order

1. Fix the quick wins (S1, S2, S3, S5, S7, S9, S10, P3, P5) behind tests.
2. `VendorBankAccount` + verification.
3. `PayoutTransaction` + RazorpayX (or chosen provider) service + webhook.
4. Payout request + approval workflow and vendor UI.
5. Scheduler and reconciliation, statements and exports.

---

## 16. Testing scenarios

Existing test files include `settlement.service.test.ts`, `settlements.routes.test.ts`, `refund.service.test.ts`, `dispute.service.test.ts`, `voucher.service.test.ts`, `payment.service.test.ts`, `payment.routes.test.ts`, `order.service.test.ts` (msd-api) and `earnings-payouts.test.tsx`, `vendor-settlements.test.tsx`, `vendor-settlement-detail.test.tsx`, `accounts-overview.test.tsx`, `checkout.test.tsx`, `cart.test.tsx` (msd).

### 16.1 Checkout and payment

| # | Scenario | Expected |
|---|---|---|
| T1 | Add deal without choosing a package | Inline error, no API call |
| T2 | Signed-out add to cart | Sign-in prompt; no cart write |
| T3 | Tamper price in request | Ignored; server price used |
| T4 | Item becomes unavailable between cart and checkout | 409 "no longer available" |
| T5 | Double-click Next and Pay | One order, one Razorpay order |
| T6 | Invalid phone / pincode | Field errors |
| T7 | Successful payment, browser verify | Order `CONFIRMED`, vouchers + commission created, cart empty |
| T8 | Successful payment, browser closed | Webhook confirms the order |
| T9 | Verify then webhook (and reverse) | Idempotent, no duplicate vouchers |
| T10 | Bad signature on verify / webhook | 400 / 401, payment `FAILED` / no change |
| T11 | `payment.failed` event | Payment `FAILED`, order stays pending, *Pay again* works |
| T12 | Failed attempt then success in the same widget, browser closed | **Known gap P2**; assert intended behaviour once fixed |
| T13 | Cancel pending order, then `payment.captured` | **Known gap P3**; expect auto-refund after fix |
| T14 | Cancel a confirmed order | Document the current behaviour: status only |
| T15 | COD attempt | 400 |
| T16 | Checkout request log does not contain PII | After removing P5 |

### 16.2 Completion and commission

| # | Scenario | Expected |
|---|---|---|
| T17 | Vendor scans own valid QR | Opens fulfilment page |
| T18 | Other vendor scans it | `WRONG_MEMBER_BRANCH` |
| T19 | Scan used / expired / unpaid / refunded voucher | Matching error copy |
| T20 | Start → Done | `COMPLETED`, `ON_HOLD`, `holdUntil = now + serviceHoldHours` |
| T21 | Done twice | Second call rejected |
| T22 | Finish on `VOID` or `DISPUTED_BLOCKED` voucher | Rejected |
| T23 | Product pickup and shipped + evidence | `COMPLETED` + `ON_HOLD` with product hold |
| T24 | Default rate vs vendor override vs rate change after purchase | Snapshot unchanged for old orders |
| T25 | Split of ₹100 over 3 units | Whole paise, remainder on last unit |
| T26 | Quantity 3 service / product | 3 vouchers / 1 voucher |

### 16.3 Payout

| # | Scenario | Expected |
|---|---|---|
| T27 | Record payout for eligible vouchers | `MemberPayout PAID`, items, vouchers `PAID`, notification, audit |
| T28 | Include a voucher still in hold / other vendor's / already paid | `CONFLICT` with ids |
| T29 | Vendor without bank details | `VALIDATION_ERROR`, button disabled |
| T30 | Same idempotency key twice | Returns the original payout, one set of rows |
| T31 | Same key, different vendor or items | **Gap S2**; should be rejected |
| T32 | Admin without Super Admin | 403 even with `approve` |
| T33 | Dispute raised during payout (concurrency) | **Gap S1**; payout must not overwrite `DISPUTED_BLOCKED` |
| T34 | Refund before payout (full / partial) | `VOID` / pro-rata adjustment, payable correct |
| T35 | Refund after payout | `RECOVERY` entry written; (future) netted at next payout |
| T36 | `refund.failed` webhook | **Gap S7**; adjustment should be reversed |
| T37 | Vendor reads own settlement; another vendor's id | 200 / 403 |
| T38 | Vendor opens `/account/vendor-payments` with and without `vendor-portal.payments:view` | Page / redirect |
| T39 | Super Admin Login-As vendor | Sees vendor menu |
| T40 | Audit log contains no full bank number | After fixing S9 |

### 16.4 Future payout automation (proposed)

Provider success, failure, timeout and duplicate webhook; reversal after success; retry after failure; payout request approve/reject; maker ≠ checker; bank-account change cool-down; reconciliation job; ledger invariants after a random mix of sales, refunds, disputes and payouts.

---

## 17. Final findings and conclusion

### Findings

1. The customer checkout is complete: cart → details → Razorpay → verify/webhook → confirmed order with vouchers. It has no tax or coupon features, and COD is disabled.
2. Commission **is implemented**: global default (schema default 10%, editable) + optional per-vendor override, calculated on the post-discount line amount, snapshotted per voucher.
3. Completion is **vendor-driven** (scan QR → Start → Service done; pickup / ship / evidence for products). No customer confirmation, no admin override. The OTP method is retired.
4. A completed voucher enters a configurable hold (24 h services, 7 d products), after which it is "Ready for Payout". This is derived at read time; there is no scheduler.
5. The vendor has a read-only **Payments** page ("Earnings & Payouts"): pending, on hold, ready, received, order-wise statement with MSD fee and vendor share, payout history. It is wired through menu, permission, route and API.
6. The admin side has Accounts Overview, Customer Payments, Vendor Settlements (with commission override and bank details), Refunds & Disputes, and System Settings.
7. Payout is **manual**: a Super Admin transfers money outside MSD, then records it (UTR, date, optional proof key). The system does not call any bank or payout API.
8. Several correctness gaps exist (S1–S14, P1–P9), notably the payout race with disputes, refund-failure handling, `RECOVERY` netting, bank data handling and PII logging.

### Answer to the key question

> **When a service is completed in MSD, does the system currently release the vendor's payable amount after commission deduction?**
>
> **No.** On completion, the system deducts (already calculated) commission, stores the vendor's share, places it on hold, and later shows it as "Ready for Payout". It never transfers money to the vendor's bank account. A Super Admin has to pay the vendor outside the system and click **Record Bank Payment**, which only updates the records and sends a notification.

### What is missing to release payouts automatically

1. A payout provider integration (e.g. RazorpayX) with payee/fund-account creation and a payout API call.
2. A payout transaction model and a real state machine (`PENDING → PROCESSING → PAID / FAILED / REVERSED`) using the enum values that exist but are unused.
3. A provider webhook plus a reconciliation job for stuck payouts.
4. A verified, encrypted `VendorBankAccount` (currently plain columns on `Member`).
5. A payout request and approval workflow (maker-checker), and a scheduler for batch payouts.
6. Failure, retry and reversal handling, with vouchers returned to `ON_HOLD` on failure.
7. Concurrency-safe eligibility (S1), strict idempotency (S2, S3), KYC/vendor checks (S4), and non-negative payables (S5).
8. Netting of `RECOVERY` adjustments and reversing adjustments on failed refunds (S6, S7).
9. Vendor statements, exports and proof upload.
10. Masked bank data in API responses and audit logs (S9, S10).
11. Tests for all of the above (§16).

### What should be done first (small, high value)

Fix S1, S2, S3, S5, S7, S9, S10, P3 and P5, add the missing UI for customer disputes, rename the vendor menu to "Earnings & Payouts" (or keep "Payments" and update the page), and then build §15 in the order given.

---

## Appendix A: UI user guide by persona

### A.1 Customer

1. Open a deal, therapist or product → **Add to Cart** → choose package (services) → confirm. A snackbar confirms.
2. Open **Cart** (header icon). Change quantity, remove, or move to wishlist. Click **Proceed to checkout**.
3. **Details** step: check or fill name, phone (10 digits starting 6–9), email, address, state, city, pincode → **Next**.
4. **Payment** step: check the amount and click **Pay ₹X**; complete the Razorpay widget.
5. On the confirmation page: success → **View order**; failed or pending → **Pay again**.
6. **My Orders** → open an order: see progress, **voucher QR code per unit** (show it at the spa), download the invoice, or cancel (cancel does not refund automatically).
7. **My Account → Payments**: payment history per order.

### A.2 Vendor

1. Sign in (OTP). Open **Business Profile → Bank**: enter account holder, bank, account number, IFSC, UPI → Save. **Without holder, number and IFSC no payout can be recorded.**
2. **Order**: tap **Scan customer QR**, allow the camera, point at the customer's QR.
3. On the voucher page confirm customer, branch, amount and **Your share** → **Start service**; when finished → **Service done**.
4. Products: on **Order**, tap **Picked up**, or **Ship instead** (carrier + tracking) then open the order and **Record delivery evidence** (photo + note).
5. **Payments** (page title "Earnings & Payouts"): read the four cards (Service Pending, On Hold, Ready for Payout, Received), the statement (Customer Paid, MSD Fee, My Share, Status) and Payout History. Nothing to click except opening a row. When an item shows **Ready for Payout**, wait for the admin to pay and record it; it then shows **Paid to you**.

### A.3 Admin / Super Admin (finance)

1. **Settings → System Settings** (Super Admin edits; admin views): default commission %, service hold hours, product hold hours.
2. **Accounts → Overview**: tiles (collections, MSD commission, vendor dues, pending, on hold, ready, paid), "Members ready for payout" table, dispute banner.
3. **Accounts → Customer Payments**: filter by vendor, search, **Export CSV**.
4. **Accounts → Vendor Settlements** → open a vendor: check bank details, optionally **Edit** the commission override, review the order-wise statement.
5. **Super Admin only**: tick vouchers in "Ready for payout", make the bank transfer in your bank, then **Record Bank Payment** (UTR, date, optional proof key) → **Record Payment**.
6. **Accounts → Refunds & Disputes** (Super Admin or a role granted `accounts.refunds-disputes`): filter, **Resolve** (Refunded / No action / Other), **Refund** (amount, type, reason), **Refunds** list per item.

---

## Appendix B: Inconsistencies found in the code

| # | Finding | Location |
|---|---|---|
| B1 | Doc comment says the page "will 403 until a SuperAdmin grants `accounts.member-settlements:view`"; the API already allows the vendor through `vendor-portal.payments:view` plus an own-vendor check | `earnings-payouts.tsx:85-91` |
| B2 | Nine `business-*` menu nodes have `parent: "business"` but no node `business` exists; they render as flat top-level links. Seed comments still mention a "business group". | `msd-menu.json`, `seed.ts` |
| B3 | Menu title "Payments" vs page heading "Earnings & Payouts" | `msd-menu.json`, `earnings-payouts.tsx` |
| B4 | Menu key `payments` appears in the matrix, `SUPER_ADMIN_VIEW_ONLY_MENU_KEYS` and the catalog but no menu node uses it | `permission-matrix.ts`, `permission-catalog.ts` |
| B5 | Matrix grants `vendors:*` to admin/sales; the menu key is `members`, so those grants are silently dropped at seed time (admin's `members:*` comes from `MEMBER_GRANTS`) | `permission-matrix.ts`, `seed.ts` |
| B6 | `OrderDetailRouteGuard` checks `vendors:custom`; the API checks `members:custom` | `routes.tsx`, `orders.routes.ts` |
| B7 | "Fulfilment" and "Status" column headers appear swapped relative to their cell data | `vendor-settlement-detail.tsx` (~283–297) |
| B8 | Admin UI still says "Member Settlements" / "Member share" after the rename to vendor | `vendor-settlements.tsx` |
| B9 | `raiseDispute` and `markDisputeUnderReview` client functions have no UI callers | `api/rbac/disputes.ts` |
| B10 | A comment says a wrong-vendor voucher returns 404; the code returns 403 `FORBIDDEN` | `voucher.service.ts` |
| B11 | `packages/shared-menu` says permissions must not be generated from the menu, but the seed does generate them from the menu tree | `shared-menu/src/index.ts`, `seed.ts` |
| B12 | `role-migration.ts` still refers to the role key `vendor` | `apps/msd-api/prisma/role-migration.ts` |
| B13 | Legacy OTP model, columns and `OTP_REQUESTED` status remain though unused | `schema.prisma` |
| B14 | Voucher routes write audit entries without IP or user agent | `vouchers.routes.ts` |

*End of document.*
