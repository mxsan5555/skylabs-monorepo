---
feature: QR redeem
slug: qr-redeem
page: Membership (../membership.md, v1.5.0)
status: Specified
version: 1.0.0
updated: 2026-12-24
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# QR redeem

An approved vendor scans the customer's short-lived QR, the server runs the checks and locks the unit, the service starts, and the vendor marks it finished. The customer gives no OTP. The vendor earning is recorded as on hold. The amount and the payout belong to [vendor-earnings](../vendor-earnings/vendor-earnings.md).

| Where | Vendor: `/account/vendor-membership/redeem`. The QR carries a link to this screen. Customer: sees the result on the existing My Membership screen ([my-membership](../my-membership/my-membership.md)) |
|---|---|
| Users | Vendor (owner, approved). Customer (opens the QR). Admin, Super Admin, Sales, Support (view, lists are in feature 11) |
| Release | First. All 6 flow steps |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page, with the actions below.

| Role | Can do | Notes |
|---|---|---|
| Vendor (approved, owner) | Scan, verify, start the service, mark it finished, see own redemptions | Owner only in this release. No branch-staff scanning |
| Customer | Opens the QR (feature 3). Sees the unit change from Reserved to Used | No OTP at any step |
| Super Admin, Admin, Sales, Support | View redemptions | The list is feature 11 (second release). No edit |
| Marketing | ❌ | Not on this feature |

An unapproved or suspended vendor cannot scan or redeem. The message is "This vendor doesn't accept this membership."

Visibility:
- The vendor sees the customer name, tier, unit and covered service, at redeem only. Never the customer's phone, email or the plan price.
- The customer never sees the vendor earning.
- No role edits a saved redemption. A correction is a separate adjustment row with a reason.

Notifications: none. There is no separate customer notification for scan or finish. The My Membership screen shows the unit status change within its existing flow.

## 2. Flow

1. The customer opens the QR for an AVAILABLE unit ([my-membership](../my-membership/my-membership.md)). Only the latest QR works.
2. The vendor scans it. The QR carries a link to the redeem screen. A vendor who is not signed in goes to `/sign-in?redirect=<url>` and then back. Opening or scanning a QR never skips vendor sign-in or approval.
3. **Verify:** the server runs the checks in this order: membership active, not expired, vendor approved for the plan, service eligible, unit available. The selected branch and covered service are checked against the vendor's approved offers ([vendor-plan-offers](../vendor-plan-offers/vendor-plan-offers.md)) before the unit is reserved.
4. The unit becomes RESERVED by one atomic guarded update, and the service starts at once. The vendor sees the customer name, tier, unit and covered service, with Start and Finish actions.
5. **Finish:** the vendor marks the service finished. The unit becomes USED, the redemption is recorded and the vendor earning is on hold. The customer's My Membership screen shows Used.
6. The earning becomes payable when the hold ends (feature 8).

Duplicates and retries:
- Verify and Finish are idempotent through the idempotency key on the redemption.
- Action buttons are disabled while a request runs.
- After a lost connection, the screen fetches the redemption's current status before another attempt. It never retries blindly.
- A rescan of a QR whose unit is already reserved or used returns "This coupon or session is no longer available."

The RESERVED timeout (how long a unit stays reserved if the vendor never finishes) is not decided here. See open question 2.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Verify a scanned QR (runs the checks, sets RESERVED, starts the service) | POST | `/api/v1/membership/redeem/verify` (new) |
| Finish the service | POST | `/api/v1/membership/redeem/:redemptionId/finish` (new) |

Both are inside the page's API contract.

Behaviour:
- The vendor is read from the logged-in user (`getVendorByOwnerUserId`). A vendor id or customer id from the browser is never trusted. Zod `.strict()` rejects it.
- The QR token is opaque and non-guessable. It carries no customer or membership details. The server holds only its hash (`qrNonceHash`) and expiry (`qrExpiresAt`), and only the latest token is accepted. The token is never logged.
- The unit moves to RESERVED in one atomic guarded update, so two scans cannot both succeed.
- Both endpoints are idempotent. A repeated call with the same key returns the same result and creates nothing twice.
- Every successful redemption links to the customer, vendor, branch, service and membership unit, and is audit logged.
- Per-vendor rate limits apply to both endpoints. The limit values come from `membership-config`.
- Permission gate: `vendor-portal.memberships` via `requirePermission(menuKey, action)`. No route compares a role name.
- Zod `.strict()` on every body. Registered in `src/openapi/registry.ts`.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Redemption | Yes | One row per redeem, append-only |
| Unit, vendor, branch, service | Yes | From the verified QR and the vendor session. Never from the browser |
| Started at, finished at | Yes | Set by the server |
| Idempotency key | Yes | Unique on the redemption |
| Earning, settlement status | Yes | Earning recorded as on hold at finish. Amount rule: feature 8 |
| Unit status | Yes | AVAILABLE → RESERVED → USED |

Tables: `MembershipRedemption` (new, page 5.2). `MembershipUnit` (new, carries `qrNonceHash` and `qrExpiresAt`, added in feature 3). `MemberPayoutItem` (existing) gets a nullable link to a redemption. `AuditLog` (existing, reuse). This feature adds no other table or field.

A saved redemption is never edited. A correction is a separate adjustment row with a reason.

Validation (Both = app + API, API = server only):
- Membership active and not expired (API)
- Vendor approved for the plan (API)
- Branch and service belong to the vendor's approved offers (API)
- Unit AVAILABLE, then locked by one guarded update (API)
- QR token matches the latest hash and is not expired (API)
- Idempotency key unique (API)

Sensitive: the QR token is never logged. The vendor never sees the customer's phone, email or the plan price. The customer never sees the vendor earning. Redemptions are audit logged with old and new unit status.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| `PurchaseEntitlement`, `voucher.service.ts` | Bound to one vendor, needs an order item | Do not reuse. Copy the pattern into `MembershipRedemption` and a membership redeem service |
| `lib/voucher.ts` codes | Sequential | Not used. The QR uses a random opaque token |
| `entitlement-qr.tsx` | Fixed QR for one vendor | Reuse the QR display only (feature 3 owns refresh and short life) |
| `getVendorByOwnerUserId`, vendor console layout | None | Reuse |
| `requirePermission`, `seed.ts`, `permission-matrix.ts` | No membership grants | Add the `vendor-portal.memberships` grants (page 5.2) |
| `MemberPayoutItem` | Links only to entitlements | Add the nullable redemption link |
| `AuditLog` | None | Reuse |
| `content.json` | No redeem text | Add the redeem screen text to the existing `apps/msd/src/content.json`. No new content file |

Reuse across projects: No. msd only.

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Membership expired | "This membership has expired." |
| Unit used or reserved, or rescan | "This coupon or session is no longer available." |
| Vendor not approved or suspended | "This vendor doesn't accept this membership." |
| Service not eligible | "This service isn't covered by the membership." |
| QR expired or does not match a unit | "This QR has expired. Ask the customer to open it again." |
| Not signed in | Goes to `/sign-in?redirect=<url>` |
| Wrong role | 403 "You don't have access to this page." |
| Offline, 5xx or timeout | Page messages. The screen checks the latest status before another attempt |

## 6. Rules

Must:
1. Only an approved, signed-in vendor owner can scan and redeem. Opening or scanning a QR never bypasses sign-in or approval.
2. Run the checks in the order in section 2. Validate the branch and covered service against the vendor's approved offers before reserving.
3. Lock the unit with one atomic guarded update.
4. Use an opaque, non-guessable QR token that exposes no customer or membership details.
5. Link every successful redemption to the customer, vendor, branch, service and unit, with an audit record.
6. Verify and Finish are idempotent. Disable buttons while a request runs. After a lost connection, fetch the latest status before another attempt.
7. Per-vendor rate limits, with values from `membership-config`.
8. The customer's My Membership screen shows the unit change from Reserved to Used. No separate notification.
9. Record the earning as on hold at finish.
10. Keep the separate `MembershipRedemption` ledger and a membership redeem service.
11. All text from the existing `apps/msd/src/content.json`.
12. Mobile first, WCAG 2.2 AA, keyboard friendly.

Must not:
1. Take an OTP from the customer at any step.
2. Show the customer's phone, email or the plan price to the vendor.
3. Edit a saved redemption. A correction is a separate adjustment row.
4. Add a new notification to the customer for scan or finish.
5. Calculate the earning or release a payout here. That is feature 8.
6. Decide the RESERVED timeout value here.
7. Allow branch-staff scanning in this release.
8. Add refund, cancellation or dispute workflows here. Those follow [membership-cancel-refund](../membership-cancel-refund/membership-cancel-refund.md).
9. Reuse `PurchaseEntitlement` or `voucher.service.ts`.
10. Trust a vendor, customer or unit id sent by the browser.
11. Appointment slots, transfer or sharing, paying the vendor at purchase, or a second system for orders, payments, vendors or vouchers (page rules).

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | An approved, signed-in vendor scans a valid QR | The checks pass, the unit is RESERVED and the vendor sees the customer name, tier, unit and service |
| 2 | The vendor taps Finish | The unit becomes USED, the redemption is recorded and the earning is on hold |
| 3 | The customer has the My Membership screen open | It shows Reserved after the scan and Used after finish, with no notification |
| 4 | Two vendors scan the same QR at once | One succeeds. The other gets "This coupon or session is no longer available." |
| 5 | The vendor taps Verify or Finish twice | One result, no second redemption |
| 6 | The connection drops after verify | The screen fetches the redemption status before another attempt |
| 7 | An unapproved or suspended vendor scans | Refused with "This vendor doesn't accept this membership." |
| 8 | A vendor who is not signed in opens the QR link | Goes to sign-in, then back to the redeem screen. No redemption before sign-in |
| 9 | The QR is expired, replaced or unknown | "This QR has expired. Ask the customer to open it again." |
| 10 | The membership has expired | "This membership has expired." |
| 11 | The service is not covered, or the branch or service is not in the vendor's offers | "This service isn't covered by the membership." |
| 12 | A rescan of a used or reserved unit | "This coupon or session is no longer available." |
| 13 | A vendor sends another vendor's or a customer's id | Ignored or rejected. The session vendor is used |
| 14 | The vendor looks at the screen and the API response | No customer phone, email or plan price |
| 15 | A Customer opens the vendor redeem route | 403 "You don't have access to this page." |
| 16 | A vendor exceeds the redeem rate limit | The request is refused until the limit resets |
| 17 | Any redemption is saved | An audit record links customer, vendor, branch, service and unit |
| 18 | The screen opens at 360 px, keyboard only | Every control works |
| 19 | A hex colour search in the feature's CSS | None found |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | QR validity in minutes (page question 6). Set in `membership-config` once decided | 2026-12-24 |
| 2 | The RESERVED timeout: how long a unit stays reserved if the vendor never marks it finished (page question 6). Not decided here | 2026-12-24 |
| 3 | The per-vendor rate limit values for verify and finish | 2026-12-24 |
| 4 | The vendor earning amount and the platform commission (page question 4). Recorded as on hold here, decided in feature 8 | 2026-12-24 |

Claude recommendations (not requirements until accepted):
1. Add a RESERVED timeout that frees the unit if a service never finishes (page recommendation 7), once the value is decided.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-24 | First spec from guided questions. Vendor-owner scan, approved vendors only, atomic lock, opaque QR, idempotent verify and finish, lost-connection check, no customer notification, separate redemption ledger, 19 acceptance rows, 4 open questions |
