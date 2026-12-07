# MSD QR Code feature

## 1. Overview

When a customer pays for a **service** (a deal booking), MSD gives each purchased unit a
**voucher code**. The customer sees that code as a QR image on their order page. At the spa, the
vendor scans the QR with the phone camera, the server checks it, and the vendor then starts and
finishes the service. Finishing the service is what releases the payout to the vendor.

Only service vouchers get a QR. Products never do.

## 2. Purpose

- Prove that a customer really bought the service, without typing codes.
- Stop a voucher being used twice, by the wrong spa, after a refund, or after it expired.
- Give the vendor one trusted step ("finish service") that moves money into the settlement flow.

## 3. Current implementation

| Part | What is used | File |
|---|---|---|
| Make the QR image | npm `qrcode` (`toDataURL`), in the browser | `apps/msd/src/app/components/entitlement-qr/entitlement-qr.tsx` |
| Read the QR | npm `jsqr`, on frames from the camera (`getUserMedia`) drawn on a canvas | `apps/msd/src/app/pages/account/vendor-portal/scan-qr-panel.tsx` |
| Customer sees the QR | `OrderItemCard` renders one `EntitlementQr` per unit | `apps/msd/src/app/components/order-item-card/order-item-card.tsx`, `pages/orders/order-detail.tsx` |
| Scan page | `/account/vendor-orders/scan` | `.../vendor-portal/scan-qr-page.tsx` |
| After a good scan | `/account/vendor-orders/verify/:code` | `.../vendor-portal/voucher-fulfilment-page.tsx` |
| Scan error text | one message per result | `.../vendor-portal/voucher-scan-copy.ts` |
| Entry button | "Scan customer QR" on the vendor Orders page | `.../vendor-portal/vendor-orders-page.tsx` |
| Frontend API calls | `verifyVoucher`, `startService`, `finishService` | `apps/msd/src/api/rbac/vouchers.ts` |
| Routes (frontend) | wrapped in `RequirePermission` | `apps/msd/src/app/routes.tsx` |
| API router | mounted at `/api/v1/vouchers` | `apps/msd-api/src/routes/vouchers.routes.ts`, `app.ts` |
| Business rules | verify, start, finish | `apps/msd-api/src/services/voucher.service.ts` |
| Code and expiry creation | on payment success | `apps/msd-api/src/services/settlement.service.ts`, `apps/msd-api/src/lib/voucher.ts` |
| Database | table `PurchaseEntitlement` | `apps/msd-api/prisma/schema.prisma` |
| Copy | `orderDetail.qr` | `apps/msd/src/content.json` |

The `qrcode` and `jsqr` packages are listed in the root `package.json`. mera-driver also uses `qrcode`
for its own, separate download-app QR cards; it shares nothing else with this feature.

### API endpoints (all under `/api/v1/vouchers`)

| Endpoint | Does what | Changes data? |
|---|---|---|
| `POST /verify` `{ code }` | Looks up a voucher and returns a result plus details | No |
| `GET /pending-fulfilment` | Vendor's open services and products | No |
| `POST /:code/start` | Service starts (`ACTIVE` to `STARTED`) | Yes, audited |
| `POST /:code/finish-service` | Service done (`COMPLETED`, settlement `ON_HOLD`) | Yes, audited |
| `POST /:code/pick-up`, `/ship`, `/record-delivery-evidence` | Product steps, **no QR involved** | Yes, audited |

## 4. Working flow

**A. Voucher is created (confirmed in code)**

1. Customer pays for an order. `settlement.service.ts` creates one `PurchaseEntitlement` per unit.
2. `nextVoucherCode()` reads the Postgres sequence `purchase_entitlement_voucher_seq` and builds a
   code such as `MSD-DL-1A2B` (`DL` deal, `TH` therapist, `PR` product; the number is base 36).
3. For a service, `qrExpiresAt` is set to creation time plus **30 days** (a fixed constant,
   `QR_VALIDITY_DAYS`). For a product it stays `null`.

**B. Customer shows the QR (confirmed)**

4. The customer opens the order page. The order API returns `voucherCode`, `entitlementStatus`,
   `qrExpiresAt` and `purchasedAt` (`order.service.ts`).
5. `qrStatusOf()` decides the state: no block for cancelled or refunded, `redeemed` if completed,
   otherwise `active` or `expired` by date.
6. Only for `active`, the browser turns `voucherCode` into a 160px QR image. No server call is made.
   For `redeemed` and `expired` the facts show but the image is hidden.

**C. Vendor scans (confirmed)**

7. The vendor opens the scan page. The browser asks for the back camera and reads every frame with `jsQR`.
8. On a decode it calls `POST /vouchers/verify`. A busy flag allows only one check at a time.
9. Server: `authenticate`, then `requirePermission('vendor-portal.orders', 'custom')`, then
   `classifyVoucher()` returns one result: `VALID`, `ALREADY_USED`, `EXPIRED`, `CANCELLED_REFUNDED`,
   `WRONG_MEMBER_BRANCH`, `PAYMENT_NOT_COMPLETE`, `NEEDS_REVIEW` or `NOT_QR_ELIGIBLE`.
10. `VALID` goes to the fulfilment page. Any other result shows a plain message and the camera keeps
    scanning. A code that is not a voucher gives 404, shown as "This QR isn't a My Spa Deal voucher".
11. The fulfilment page runs `verify` again when it opens (it never trusts how it was reached).
12. "Start service" calls `/start`, then "Finish service" calls `/finish-service`. Each is one guarded
    database update, so two taps cannot both win. `finish-service` sets `completedAt`,
    `redeemedByUserId` and puts settlement on hold for the configured hours.

Scanning alone changes nothing. The data only changes at steps 12 (`start`, `finish-service`).

## 5. Data encoded

The QR contains **only the voucher code text**, for example `MSD-DL-1A2B`. No customer data, no
order id, no price, no link, no signature, no expiry. Everything else is looked up on the server
after the scan (confirmed by `lib/voucher.ts` and the `toDataURL(voucherCode, …)` call).

## 6. Use cases and links to other data

- **Deal or therapist booking:** yes, one QR per unit. This is the only QR use case.
- **Customer, vendor, branch, order:** the voucher row links to `customerId`, `vendorId`, `branchId`
  and `orderItemId` (and so to the order and its payment). Settlement and payout also hang off it.
- **Products:** no QR. The vendor taps "Picked up" or enters shipping details instead.
- **Users, deals, bookings as separate QR types:** not implemented. There is no QR for a profile,
  a deal page, a branch or a payment.

## 7. Security and validation

Present today:

- Whole voucher router needs a login and the permission `vendor-portal.orders:custom`. The
  frontend routes use the same key, but the server check is the real gate.
- The code is checked with Zod (`VoucherVerifySchema`: trimmed, 1 to 64 characters, no extra fields).
- `start` and `finish-service` check that the voucher belongs to the caller's own vendor
  (`assertCallerOwnsVoucher`). A wrong vendor gets 403.
- The server never takes a status from the client. State changes use a conditional `updateMany`
  that also checks order and settlement state, so double use is blocked.
- Expiry, refund, unpaid order and dispute states are all checked by one function.
- Voucher codes come from a database sequence, so they cannot collide, and no personal data is in them.
- `start` and `finish-service` write an audit log entry.

Things worth knowing (observed, not changed):

- **`verify` returns full details even for another vendor's voucher.** The ownership check sets
  `result = WRONG_MEMBER_BRANCH`, but the response still includes `customerName`, `customerPhone`,
  amounts and `itemName` (`verifyVoucher` in `voucher.service.ts`). Codes are sequential, so
  guessable. This looks unintended; the file's own comment says state must not leak to a non-owner.
- The code in `docs/msd/PLANNING.md` is described as having no sequential id, but it is a
  base-36 sequence number.
- `verify` has no rate limiter (only `/geo` has one) and is not audit-logged.
- Ownership is by vendor, not by branch. `branchId` is stored but never compared, despite the
  result name `WRONG_MEMBER_BRANCH`.
- The QR is not signed. Anyone who sees the code text can make the same QR. A copied code is
  protected only by the vendor-side checks above.

## 8. Limitations and missing parts

- No download, print, share or "save to wallet" for the QR. It is only shown on screen
  (`entitlement-qr.tsx` has no download code).
- The QR image is not stored. It is rebuilt in the browser each time.
- Customers cannot scan anything. Scanning exists only for vendors.
- No manual code entry (by design). If the camera is blocked the vendor cannot act; the only
  message is "Allow camera access to scan QR codes".
- The 30 days is a constant, not a setting, and does not follow the deal's `validityDays`.
- No branch-level check, no one-time token, no QR signature, no scan history table.
- Products have no QR or delivery-courier integration.
- No end-to-end (Playwright) camera test; unit tests mock the pieces
  (`scan-qr-panel.test.tsx`, `voucher.service.test.ts`). I did not run the app or the tests for this review.

## 9. Future implementation plan (proposals, not built)

Practical next steps that fit the current architecture. Per the repo rules, each needs rules written
in `docs/msd/PLANNING.md` first and a review stop before any API or schema change.

1. **Close the verify data leak.** In `verifyVoucher`, return only `result` (and no customer or
   amount fields) when the caller does not own the voucher. Add a test for it. Small, high value.
2. **Rate limit and audit `verify`.** Reuse `middleware/rateLimiter.ts` (as `/geo` does) and write a
   `voucher.verify` audit entry, at least for non-`VALID` results.
3. **Add a download or print button** to `EntitlementQr` using the data URL it already builds.
4. **Branch check.** If the business wants it, compare `branchId` with the vendor's branch and
   rename the result to match.
5. **Harder-to-guess codes.** Add a random part (or sign the QR payload) so a copied or guessed code
   is not enough. This changes `lib/voucher.ts` and needs a data-migration decision.
6. **Make validity configurable** through `FinanceSettings` instead of `QR_VALIDITY_DAYS`.
7. **Add a scan log** (who scanned, when, result) if disputes need evidence.
8. **A Playwright test** for scan to start to finish using a fake camera stream.
