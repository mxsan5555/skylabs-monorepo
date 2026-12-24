---
feature: Vendor earnings on hold and settlement per redemption
slug: vendor-earnings
page: Membership (../membership.md, v1.6.0)
status: Specified
version: 1.0.0
updated: 2026-12-24
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Vendor earnings on hold and settlement per redemption

A vendor earns only when a unit is redeemed, never at purchase. [qr-redeem](../qr-redeem/qr-redeem.md) records the earning as on hold when the vendor finishes the service. When the hold ends, it becomes payable, and Admin or Super Admin settles it through the existing payout flow. The vendor sees their own earnings on one screen.

| Where | Vendor: `/account/vendor-membership/earnings`. Settlement: the existing settlements screens |
|---|---|
| Users | Vendor (own earnings). Admin, Super Admin (settle). Sales, Support (view) |
| Release | First. All 5 flow steps |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page, with the actions below.

| Role | Can do | Notes |
|---|---|---|
| Vendor (owner) | See own earnings, filter and sort them, export them (format open) | Owner only, no branch view |
| Super Admin | View, release settlements | Release uses the existing payout flow |
| Admin | View | Release: see the permission gap below |
| Sales, Support | View | Read only |
| Marketing, Customer | ❌ | The customer never sees the vendor earning |

Permission gap (page question 5): the page lets Admin and Super Admin both release settlements. The existing payout release (`POST /settlements/members/:vendorId/payouts`) is limited to Super Admin by `requireSuperAdmin`. This feature keeps that restriction unchanged and adds no Admin release access. The difference stays an open question.

Visibility: the vendor sees only their own earnings. The earnings list and export never show the plan price, the customer's phone or email, or the customer name. No amount crosses the customer and vendor sides.

Notifications:

| Event | To | Channel |
|---|---|---|
| Earning moves from on hold to payable | Vendor | In-app (existing vendor notifications). One notice. This is the only notification |

## 2. Flow

1. When the vendor finishes a service, qr-redeem records the earning as **on hold**.
2. When the hold ends, the earning becomes **payable** and the vendor gets one in-app notice. The hold rule is not decided here (open question 1).
3. The vendor opens the earnings screen: a list of own earnings with unit, service, date, amount and status (on hold, payable, paid). Filters and sorting stay in the URL (for example `?status=on_hold`).
4. Settlement: Super Admin releases a payout through the existing flow. The payout includes only payable earnings, and they become paid.
5. A correction is a separate adjustment row with a reason. The original earning and the saved redemption are never edited.

Duplicates: a payout request takes only earnings that are payable at that moment, in one atomic server-side step, so the same earning can never be in two payouts, even for concurrent requests.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Vendor reads own earnings (filter by status, sort, page) | GET | `/api/v1/membership/vendor/earnings` (new) |
| Staff settlement list, release payout (existing) | GET, POST | `/api/v1/settlements/members`, `/api/v1/settlements/members/:vendorId/payouts` |

The page lists the vendor earnings endpoint. The settlement endpoints already exist and are reused with no new payout endpoint.

Behaviour:
- The vendor is read from the logged-in user (`getVendorByOwnerUserId`). A vendor id from the browser is never trusted. Zod `.strict()` rejects it.
- The response carries only the vendor's own earnings. It never carries the plan price, customer phone, email or name.
- Permission gate for the vendor route: `vendor-portal.memberships` via `requirePermission(menuKey, action)`. The existing settlement routes keep their current gates.
- A payout takes only payable earnings in one atomic guarded update.
- Zod `.strict()` on the query. Registered in `src/openapi/registry.ts`.
- On a failed load, the screen shows Retry. Lists are paged. After a payout, the list shows the latest server status.
- Export: the page lets the vendor export own earnings. The existing Earnings & Payouts page has no export, so no format exists to follow. The format is open question 3.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Earning per redemption | Yes | From the redemption row. Never from the browser. Amount rule: open question 2 |
| Settlement status | Yes | On hold, payable or paid, reusing the existing statuses |
| Hold and commission | Yes | From `FinanceSettings` (existing fields). Values open |
| Adjustment | When needed | A separate row with a reason. Original rows are never edited |

Tables: `MembershipRedemption` (feature 7, holds the earning and settlement status). `MemberPayoutItem` (existing) gets a nullable link to a redemption. `MemberPayout`, `FinanceSettings` and `AuditLog` (existing, reuse). This feature adds no other table. Where the adjustment row lives (a type inside `MembershipRedemption` or its own table) is open question 5.

Validation (API = server only):
- A payout includes only payable earnings (API)
- An earning is never in two payouts, with an atomic guarded update and a unique link (API)
- The vendor is read from the session (API)

Sensitive: the vendor's payout destination stays masked, as on the existing page. Payouts and adjustments are audit logged with old and new values.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| `MemberPayout`, `MemberPayoutItem`, `FinanceSettings` | Items link only to entitlements | Add the nullable redemption link. Reuse the hold and commission fields |
| `POST /settlements/members/:vendorId/payouts` with `requireSuperAdmin` | Admin cannot release | Keep unchanged. Record as open question 4 |
| `GET /settlements/me/earnings`, Earnings & Payouts page | Covers entitlement earnings | Not changed. The membership screen is separate |
| `getVendorByOwnerUserId`, vendor console layout, `AuditLog` | None | Reuse |
| `requirePermission`, `seed.ts`, `permission-matrix.ts` | No membership grants | Add the `vendor-portal.memberships` grants (page 5.2) |
| Existing vendor notifications | No membership event | Add a payable-earning type, or reuse a generic one (page 5.2 enum gap) |
| `content.json` | No earnings text | Add the earnings screen text to the existing `apps/msd/src/content.json`. No new content file |

Reuse across projects: No. msd only. No new configurable values beyond those already in `FinanceSettings`.

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Earnings failed to load | "Couldn't load your earnings. Try again." with Retry |
| No earnings yet | "No earnings yet. Earnings appear after a customer uses a membership at your business." |
| Offline | Page message |
| Wrong role | 403 "You don't have access to this page." |

## 6. Rules

Must:
1. Create the earning on hold when the vendor finishes the redemption, then move it to payable when the hold ends.
2. Send one in-app notice when the earning becomes payable. No other notification.
3. Scope earnings to the authenticated vendor session. Never trust a vendor id from the browser. The vendor sees and exports only their own earnings.
4. Keep the existing payout flow and its `requireSuperAdmin` restriction unchanged. Record the difference from the page's Admin and Super Admin access as an open permission gap.
5. A payout includes only payable earnings, enforced by a server-side atomic check, so the same earning is never in two payouts, even for concurrent requests.
6. A correction is a separate adjustment row with a reason. Never edit the original earning or saved redemption. Payouts and adjustments are audit logged with old and new values.
7. Keep filters and sorting in URL state.
8. All text from the existing `apps/msd/src/content.json`. Mobile first, WCAG 2.2 AA.
9. The export format stays subject to the open decision. Do not invent one or add unrelated export functions.

Must not:
1. Pay the vendor at purchase.
2. Decide the earning amount, the commission or the hold rule here.
3. Show the plan price, the customer's phone or email, or the customer name in the earnings list or export.
4. Edit a saved redemption or an original earning to make a correction.
5. Add a new payout endpoint or a separate payout or settlement system.
6. Add refund or clawback logic. That belongs to [membership-cancel-refund](../membership-cancel-refund/membership-cancel-refund.md).
7. Change the existing Earnings & Payouts page or its permission rules.
8. Add notifications beyond the payable notice.
9. Add any financial information that crosses the customer and vendor sides.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A vendor finishes a redemption | An earning appears on hold in the vendor's earnings list |
| 2 | The hold ends | The earning is payable and the vendor gets one in-app notice |
| 3 | The vendor opens the earnings screen | Sees only own earnings with unit, service, date, amount and status |
| 4 | The vendor filters by status and refreshes | The URL keeps the filter and sort, and the list matches |
| 5 | The vendor looks at the list and API response | No plan price, customer phone, email or name |
| 6 | A vendor sends another vendor's id | Ignored or rejected. The session vendor is used |
| 7 | Super Admin releases a payout | Only payable earnings are included and they become paid |
| 8 | Two payout requests run at once for the same earnings | Each earning is in only one payout |
| 9 | Admin tries to release a payout | Refused by the existing restriction. This feature does not change it |
| 10 | A correction is needed | A separate adjustment row with a reason is added. The original earning is unchanged |
| 11 | A payout or adjustment is saved | An audit entry holds the old and new values |
| 12 | The earnings API fails | "Couldn't load your earnings. Try again." with Retry |
| 13 | The vendor has no earnings | The empty message shows |
| 14 | A Customer opens the vendor earnings route | 403 "You don't have access to this page." |
| 15 | The screen opens at 360 px, keyboard only | Every control works |
| 16 | A hex colour search in the feature's CSS | None found |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | How the hold ends and for how long (no rule is given in the page) | 2026-12-24 |
| 2 | The earning amount per redemption and the platform commission (page question 4: docs say 1%, schema default is 10) | 2026-12-24 |
| 3 | The export format for the vendor's own earnings. The existing earnings page has none | 2026-12-24 |
| 4 | Permission gap (page question 5): both Admin and Super Admin release settlements, but `requireSuperAdmin` allows only Super Admin. Decide whether to change it | 2026-12-24 |
| 5 | Who creates an adjustment row, and where it lives (a type inside `MembershipRedemption` or its own table) | 2026-12-24 |

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-24 | First spec from guided questions. On hold to payable lifecycle, vendor-only earnings screen, one payable notice, atomic payout check, existing payout flow and `requireSuperAdmin` unchanged, separate adjustment rows, 16 acceptance rows, 5 open questions |
