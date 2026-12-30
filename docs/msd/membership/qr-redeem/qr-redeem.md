---
feature: QR redeem
slug: qr-redeem
page: Membership (../membership.md)
status: Specified
version: 1.1.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# QR redeem

An approved vendor scans the customer's short-lived QR, the server runs the checks and locks the unit, the service starts, and the vendor marks it finished. The customer gives no OTP. The vendor earning is recorded as on hold. Amount and payout belong to [vendor-earnings](../vendor-earnings/vendor-earnings.md).

| | |
|---|---|
| Where | Vendor: `/account/vendor-membership/redeem` (the QR carries a link to it). Customer sees the result on My Membership ([my-membership](../my-membership/my-membership.md)) |
| Users | Vendor (owner, approved). Customer (opens the QR). Admin, Super Admin, Sales, Support (view, lists are feature 11) |
| Release | First |

## 1. Roles and visibility

Same as the page. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Vendor (approved, owner) | Scan, verify, start the service, mark it finished, see own redemptions | Owner only. No branch-staff scanning |
| Customer | Opens the QR (feature 3). Sees the unit change from Reserved to Used | No OTP at any step |
| Super Admin, Admin, Sales, Support | View redemptions | List is feature 11 (second release). No edit |
| Marketing | ❌ | |

- An unapproved or suspended vendor cannot scan or redeem: "This vendor doesn't accept this membership."
- The vendor sees customer name, tier, unit and covered service, at redeem only. Never the customer's phone, email or the plan price. The customer never sees the vendor earning.
- No role edits a saved redemption. A correction is a separate adjustment row with a reason.
- No notification. The My Membership screen shows the status change within its existing flow.

## 2. Flow

1. The customer picks a live offer, then opens the QR for an AVAILABLE unit at that offer ([my-membership](../my-membership/my-membership.md)). Only the latest QR works.
2. The vendor scans it. A vendor who is not signed in goes to `/sign-in?redirect=<url>` and back. Opening or scanning a QR never skips vendor sign-in or approval.
3. **Verify:** the server checks in this order: (1) membership active and not expired, (2) vendor program status approved, (3) the offer is **live** (approved, switched on, deal active) and belongs to the session vendor and the unit's own plan, (4) the scanning branch is one of the offer's branches, (5) the covered service matches the unit and the offer, (6) the unit is available with entitlement remaining. All of this is checked now, not trusted from when the QR was issued. The branch and service are checked against the vendor's approved offers ([vendor-plan-offers](../vendor-plan-offers/vendor-plan-offers.md)) before the unit is reserved.
4. The unit becomes RESERVED by one atomic guarded update and the service starts at once. The vendor sees the customer name, tier, unit and covered service, with Start and Finish actions.
5. **Finish:** the vendor marks the service finished. The unit becomes USED, the redemption is recorded and the vendor earning is on hold. The customer's screen shows Used.
6. The earning becomes payable when the hold ends (feature 8).

Duplicates and retries:
- Verify and Finish are idempotent through the idempotency key on the redemption. Buttons are disabled while a request runs.
- After a lost connection the screen fetches the redemption's current status before another attempt. It never retries blindly.
- A rescan of a unit already reserved or used returns "This coupon or session is no longer available."
- If the offer is edited, suspended or switched off after the unit was reserved, the vendor may still finish that redemption. No new scan of that offer is accepted. A scan of an offer that is suspended or pending is refused and the unit stays AVAILABLE.
- The RESERVED timeout (how long a unit stays reserved if the vendor never finishes) is not decided here.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Verify a scanned QR (checks, RESERVED, service starts) | POST | `/api/v1/membership/redeem/verify` (new) |
| Finish the service | POST | `/api/v1/membership/redeem/:redemptionId/finish` (new) |

Both are inside the page's API contract.

- The vendor is read from the logged-in user (`getVendorByOwnerUserId`). A vendor or customer id from the browser is never trusted: Zod `.strict()` rejects it.
- The QR token is opaque and non-guessable and carries no customer or membership details. The server holds only its hash (`qrNonceHash`) and expiry (`qrExpiresAt`). Only the latest token is accepted. It is never logged.
- Both endpoints are idempotent: a repeated call with the same key returns the same result and creates nothing twice.
- Every successful redemption links to customer, vendor, branch, service and unit, and is audit logged.
- Per-vendor rate limits on both endpoints, values from `membership-config`.
- Permission gate: `vendor-portal.memberships` via `requirePermission(menuKey, action)`. No route compares a role name.
- Zod `.strict()` on every body. Registered in `src/openapi/registry.ts`.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Redemption | Yes | One row per redeem, append-only |
| Unit, vendor, branch, service | Yes | From the verified QR and vendor session. Never from the browser |
| Offer | Yes | The live offer the redemption used. Stored on the redemption so earnings and complaints can refer to it |
| Started at, finished at | Yes | Set by the server |
| Idempotency key | Yes | Unique on the redemption |
| Earning, settlement status | Yes | Recorded as on hold at finish. Amount rule: feature 8 |
| Unit status | Yes | AVAILABLE → RESERVED → USED |

- Tables: `MembershipRedemption` (new, page 5.2). `MembershipUnit` (new, carries `qrNonceHash` and `qrExpiresAt`, added in feature 3). `MemberPayoutItem` (existing) gets a nullable link to a redemption. `AuditLog` (existing). No other table or field.
- Validation (API): membership active and not expired. Vendor approved for the program. Offer live, owned by the session vendor and in the unit's plan. Branch and service belong to that offer. Unit AVAILABLE, then locked by one guarded update. QR token matches the latest hash and is not expired. Idempotency key unique.
- Sensitive: the QR token is never logged. Redemptions are audit logged with old and new unit status.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `PurchaseEntitlement`, `voucher.service.ts` | Bound to one vendor, needs an order item | Do not reuse. Copy the pattern into `MembershipRedemption` and a membership redeem service |
| `lib/voucher.ts` codes | Sequential | Not used. The QR uses a random opaque token |
| `entitlement-qr.tsx` | Fixed QR for one vendor | Reuse the QR display only (feature 3 owns refresh and short life) |
| `getVendorByOwnerUserId`, vendor console layout, `AuditLog` | None | Reuse |
| `requirePermission`, `seed.ts`, `permission-matrix.ts` | No membership grants | Add `vendor-portal.memberships` grants (page 5.2) |
| `MemberPayoutItem` | Links only to entitlements | Add the nullable redemption link |
| `content.json` | No redeem text | Add the text to the existing file |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Membership expired | "This membership has expired." |
| Unit used or reserved, or rescan | "This coupon or session is no longer available." |
| Vendor not approved or suspended | "This vendor doesn't accept this membership." |
| Offer pending, rejected, suspended, switched off, or another vendor's or tier's | "This offer isn't available." |
| Service not eligible | "This service isn't covered by the membership." |
| QR expired or does not match a unit | "This QR has expired. Ask the customer to open it again." |
| Not signed in | Goes to `/sign-in?redirect=<url>` |
| Wrong role | 403 "You don't have access to this page." |
| Offline, 5xx or timeout | Page messages. The screen checks the latest status before another attempt |

## 6. Rules

Must:
1. Only an approved, signed-in vendor owner can scan and redeem. A QR never bypasses sign-in or approval.
2. Run the checks in the section 2 order, with branch and service validated against the live offer before reserving. The offer itself must be live.
3. Lock the unit with one atomic guarded update.
4. Use an opaque, non-guessable QR token that exposes no customer or membership details.
5. Link every successful redemption to customer, vendor, branch, service and unit, with an audit record.
6. Idempotent Verify and Finish, disabled buttons while running, fetch the latest status after a lost connection.
7. Per-vendor rate limits from `membership-config`.
8. Record the earning as on hold at finish.
9. Keep the separate `MembershipRedemption` ledger and a membership redeem service.
10. All text from the existing `content.json`. Mobile first, WCAG 2.2 AA, keyboard friendly.

Must not:
1. Take an OTP from the customer at any step.
2. Show the customer's phone, email or the plan price to the vendor.
3. Edit a saved redemption. A correction is a separate adjustment row.
4. Add a customer notification for scan or finish.
5. Calculate the earning or release a payout here (feature 8).
6. Decide the RESERVED timeout value here.
7. Allow branch-staff scanning in this release.
8. Add refund, cancellation or dispute workflows (membership-cancel-refund, spec not written).
9. Reuse `PurchaseEntitlement` or `voucher.service.ts`.
10. Trust a vendor, customer or unit id from the browser.
11. Appointment slots, transfer or sharing, paying the vendor at purchase, or a second system for orders, payments, vendors or vouchers (page rules).

## 7. Acceptance criteria

All derived.

| # | Given / When | Then |
|---|---|---|
| 1 | An approved, signed-in vendor scans a valid QR | Checks pass, unit RESERVED, vendor sees customer name, tier, unit, service |
| 2 | The vendor taps Finish | Unit USED, redemption recorded, earning on hold |
| 3 | The customer has My Membership open | Shows Reserved after the scan, Used after finish, no notification |
| 4 | Two vendors scan the same QR at once | One succeeds. The other gets "This coupon or session is no longer available." |
| 5 | Verify or Finish tapped twice | One result, no second redemption |
| 6 | Connection drops after verify | The screen fetches the redemption status before another attempt |
| 7 | An unapproved or suspended vendor scans | "This vendor doesn't accept this membership." |
| 8 | A vendor not signed in opens the QR link | Sign-in, then back to the redeem screen. No redemption before sign-in |
| 9 | QR expired, replaced or unknown | "This QR has expired. Ask the customer to open it again." |
| 10 | The membership has expired | "This membership has expired." |
| 11 | Service not covered, or branch or service not in the vendor's offers | "This service isn't covered by the membership." |
| 12 | Rescan of a used or reserved unit | "This coupon or session is no longer available." |
| 13 | A vendor sends another vendor's or a customer's id | Ignored or rejected. The session vendor is used |
| 14 | Screen and API response | No customer phone, email or plan price |
| 15 | A Customer opens the vendor redeem route | 403 "You don't have access to this page." |
| 16 | A vendor exceeds the rate limit | Refused until the limit resets |
| 17 | Any redemption is saved | An audit record links customer, vendor, branch, service, unit |
| 18 | 360 px, keyboard only | Every control works. No hex colour in the CSS |
| 19 | the offer is suspended or sent back to review after the QR was issued | Scan refused with "This offer isn't available." Unit stays AVAILABLE |
| 20 | a Diamond unit is scanned at a vendor that only has a Silver offer | Refused with "This offer isn't available." |
| 21 | the offer is suspended while a redemption is RESERVED | The vendor can still finish it. No new scan is accepted |
| 22 | the redemption is saved | It stores the offer id and the audit record includes it |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2026-12-30 | scan checks the live offer (approved, switched on, owned by the vendor, in the unit's plan), redemption stores the offer id, in-progress rule. Earlier rules kept |
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-24 | First spec: vendor-owner scan, approved vendors only, atomic lock, opaque QR, idempotent verify and finish, lost-connection check, no customer notification, separate redemption ledger |
