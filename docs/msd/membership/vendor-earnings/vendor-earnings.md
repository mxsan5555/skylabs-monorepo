---
feature: Vendor earnings on hold and settlement per redemption
slug: vendor-earnings
page: Membership (../membership.md)
status: Specified
version: 1.1.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Vendor earnings on hold and settlement per redemption

A vendor earns only when a unit is redeemed, never at purchase. [qr-redeem](../qr-redeem/qr-redeem.md) records the earning as on hold when the vendor finishes the service. When the hold ends it becomes payable, and Admin or Super Admin settles it through the existing payout flow. The vendor sees their own earnings on one screen.

| | |
|---|---|
| Where | Vendor: `/account/vendor-membership/earnings`. Settlement: the existing settlements screens |
| Users | Vendor (own earnings). Admin, Super Admin (settle). Sales, Support (view) |
| Release | First |

## 1. Roles and visibility

Same as the page. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Vendor (owner) | See own earnings, filter and sort, export (format open) | Owner only, no branch view |
| Super Admin | View, release settlements | Uses the existing payout flow |
| Admin | View | Release: see the permission gap below |
| Sales, Support | View | Read only |
| Marketing, Customer | ❌ | The customer never sees the vendor earning |

**Permission gap:** the page says Admin and Super Admin can both release settlements, but the existing payout release (`POST /settlements/members/:vendorId/payouts`) is limited to Super Admin by `requireSuperAdmin`. This feature keeps that restriction unchanged and adds no Admin release access. The difference stays open.

- The vendor sees only their own earnings. The list and export never show the plan price, or the customer's phone, email or name. No amount crosses the customer and vendor sides.
- Notification: when an earning moves from on hold to payable, the vendor gets one in-app notice (existing vendor notifications). It is the only notification.

## 2. Flow

1. When the vendor finishes a service, qr-redeem records the earning as **on hold**.
2. When the hold ends, the earning becomes **payable** and the vendor gets one in-app notice. The hold rule is not decided here.
3. The vendor opens the earnings screen: own earnings with unit, service, date, amount and status (on hold, payable, paid). Filters and sorting stay in the URL (for example `?status=on_hold`).
4. Settlement: Super Admin releases a payout through the existing flow. The payout includes only payable earnings, which become paid.
5. A correction is a separate adjustment row with a reason. The original earning and the saved redemption are never edited.

Duplicates: a payout request takes only earnings payable at that moment, in one atomic server-side step, so the same earning is never in two payouts, even for concurrent requests.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Vendor reads own earnings (filter by status, sort, page) | GET | `/api/v1/membership/vendor/earnings` (new) |
| Staff settlement list, release payout (existing) | GET, POST | `/api/v1/settlements/members`, `/api/v1/settlements/members/:vendorId/payouts` |

The settlement endpoints already exist and are reused. No new payout endpoint.

- The vendor is read from the logged-in user (`getVendorByOwnerUserId`). A vendor id from the browser is never trusted: Zod `.strict()` rejects it.
- The response carries only the vendor's own earnings, never plan price, or customer phone, email or name.
- Gate for the vendor route: `vendor-portal.memberships` via `requirePermission(menuKey, action)`. Existing settlement routes keep their gates.
- A payout takes only payable earnings in one atomic guarded update.
- Zod `.strict()` on the query. Registered in `src/openapi/registry.ts`.
- On a failed load the screen shows Retry. Lists are paged. After a payout the list shows the latest server status.
- Export: the page says the vendor can export own earnings, but the existing Earnings & Payouts page has no export, so no format exists to follow.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Earning per redemption | Yes | From the redemption row, never the browser. Amount rule is open |
| Offer | Yes | The redeemed offer, from the redemption row. Used to show the vendor which offer earned it. No customer or plan-price data comes with it |
| Settlement status | Yes | On hold, payable or paid (existing statuses) |
| Hold and commission | Yes | From `FinanceSettings` (existing fields). Values open |
| Adjustment | When needed | A separate row with a reason. Original rows never edited |

- Tables: `MembershipRedemption` (feature 7, holds earning and settlement status). `MemberPayoutItem` (existing) gets a nullable link to a redemption. `MemberPayout`, `FinanceSettings`, `AuditLog` (existing). No other table. Where the adjustment row lives (a type inside `MembershipRedemption` or its own table) is open.
- Validation (API): a payout includes only payable earnings. An earning is never in two payouts (atomic guarded update and a unique link). The vendor is read from the session.
- Sensitive: the vendor's payout destination stays masked as on the existing page. Payouts and adjustments are audit logged with old and new values.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `MemberPayout`, `MemberPayoutItem`, `FinanceSettings` | Items link only to entitlements | Add the nullable redemption link. Reuse hold and commission fields |
| `POST /settlements/members/:vendorId/payouts` with `requireSuperAdmin` | Admin cannot release | Keep unchanged. Open |
| `GET /settlements/me/earnings`, Earnings & Payouts page | Covers entitlement earnings | Not changed. The membership screen is separate |
| `getVendorByOwnerUserId`, vendor console layout, `AuditLog` | None | Reuse |
| `requirePermission`, `seed.ts`, `permission-matrix.ts` | No membership grants | Add `vendor-portal.memberships` grants (page 5.2) |
| Existing vendor notifications | No membership event | Add a payable-earning type, or reuse a generic one (page 5.2 enum gap) |
| `content.json` | No earnings text | Add to the existing file |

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
2. Send one in-app notice when the earning becomes payable, and no other notification.
3. Scope earnings to the authenticated vendor session. The vendor sees and exports only their own.
4. Keep the existing payout flow and its `requireSuperAdmin` restriction unchanged, recording the difference as an open permission gap.
5. Include only payable earnings in a payout, enforced by a server-side atomic check.
6. Corrections are separate adjustment rows with a reason. Payouts and adjustments are audit logged with old and new values.
7. Keep filters and sorting in URL state.
8. All text from the existing `content.json`. Mobile first, WCAG 2.2 AA.
9. The export format stays open. Do not invent one or add unrelated export functions.

Must not:
1. Pay the vendor at purchase.
2. Decide the earning amount, commission or hold rule here.
3. Show plan price, customer phone, email or name in the list or export.
4. Edit a saved redemption or an original earning to correct it.
5. Add a new payout endpoint or a separate payout or settlement system.
6. Add refund or clawback logic (membership-cancel-refund, spec not written).
7. Change the existing Earnings & Payouts page or its permission rules.
8. Add notifications beyond the payable notice.
9. Add any financial information that crosses the customer and vendor sides.

## 7. Acceptance criteria

All derived.

| # | Given / When | Then |
|---|---|---|
| 1 | A vendor finishes a redemption | An earning appears on hold in the vendor's list |
| 2 | The hold ends | The earning is payable and the vendor gets one in-app notice |
| 3 | The vendor opens the earnings screen | Own earnings only: unit, service, date, amount, status |
| 4 | Filter by status and refresh | The URL keeps filter and sort, the list matches |
| 5 | List and API response | No plan price, customer phone, email or name |
| 6 | A vendor sends another vendor's id | Ignored or rejected. Session vendor used |
| 7 | Super Admin releases a payout | Only payable earnings included, they become paid |
| 8 | Two payout requests at once for the same earnings | Each earning is in only one payout |
| 9 | Admin tries to release a payout | Refused by the existing restriction. Not changed here |
| 10 | A correction is needed | A separate adjustment row with a reason. Original unchanged |
| 11 | A payout or adjustment is saved | Audit entry with old and new values |
| 12 | The earnings API fails | "Couldn't load your earnings. Try again." with Retry |
| 13 | No earnings | The empty message |
| 14 | A Customer opens the route | 403 "You don't have access to this page." |
| 15 | 360 px, keyboard only | Every control works. No hex colour in the CSS |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2026-12-30 | Marked all amount, commission, hold and cycle values earning refers to the redeemed offer. No value added |
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-24 | First spec: on hold to payable lifecycle, vendor-only earnings screen, one payable notice, atomic payout check, existing payout flow and `requireSuperAdmin` unchanged, separate adjustment rows |
