---
feature: My Membership
slug: my-membership
page: Membership (../membership.md)
status: Specified
version: 1.1.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# My Membership

The customer sees their memberships, the coupons or sessions inside each, the usage history, and opens a short-lived QR for an available unit to redeem at a vendor.

| | |
|---|---|
| Where | `/my-account/membership`, `/my-account/membership/:id` |
| Users | Customer, own data only |
| Release | First |

## 1. Roles and visibility

Same as the page. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Customer | View own memberships, units, history. Open a QR for an AVAILABLE unit | No export in the first release |
| Vendor | ❌ | Sees the customer only at redeem (feature 7) |
| Admin, Super Admin, Sales, Support, Marketing | ❌ here | Staff views are feature 11 (second release) |

- The customer sees vendor name, branch and service of past uses. Never vendor earnings.
- No notification is sent here. The expiry reminder comes from [membership-expiry](../membership-expiry/membership-expiry.md).

## 2. Flow

1. The customer opens **My Membership** from the My Account menu. The list has **Active** and **Expired** tabs. Each card shows tier, plan, end date and units left.
2. With no membership, an empty state links to the plans.
3. Opening a membership shows a summary, its units grouped by status (Available, Reserved, Used, Expired), and the usage history (paged, newest first): vendor, branch, service, date.
4. The customer picks a live offer for the membership's plan (from the finder via **Use this offer**, or from a list on the membership page). Only live offers of the unit's own plan are offered, never pending, rejected or suspended ones, and never offers of another tier. For a Coupon unit the offer's covered service must match the unit's service.
   On an AVAILABLE unit the customer taps **Open QR**. A fresh short-lived QR is shown for that unit and offer. Opening again replaces the old one. Only the latest QR works.
5. While the QR is open, the screen re-checks the unit every few seconds and shows Reserved or Used once the vendor has scanned.
6. A **Find an offer** link goes to [eligible-vendors](../eligible-vendors/eligible-vendors.md).
7. A report-a-problem action on a used redemption is not part of this release. Complaint handling is not specified yet, and the history stays read only here.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| List own memberships (`?tab=active\|expired`) | GET | `/api/v1/membership/me` (new) |
| One membership with units and paged history | GET | `/api/v1/membership/me/:id` (new) |
| Issue a fresh QR for a unit, for a chosen live offer (`offerId`) | POST | `/api/v1/membership/me/:id/units/:unitId/qr` (new) |

- Routes are the page's routes, plus `?tab=active|expired` on the list. Not signed in goes to `/sign-in?redirect=<url>`. All three are inside the page's API contract.
- Issuing a QR replaces any earlier one for that unit, so a double tap leaves one valid QR.
- Zod `.strict()` on every call. Registered in `src/openapi/registry.ts`.
- History uses the existing paged list pattern (`usePagedList`) with a Show more button.
- The status re-check is a normal GET of the membership while the QR is open. The interval is a config value.

## 4. Data

- Reads: `CustomerMembership` (with its frozen plan), `MembershipUnit`, `MembershipRedemption` (vendor name, branch, service, time).
- Writes: only the QR. The unit keeps the hash of the current token and its expiry.
- Migration: two fields on `MembershipUnit`, `qrNonceHash` and `qrExpiresAt`, inside the page's new tables. a third, the chosen offer id for the current QR.

| Field | Required | Rule |
|---|---|---|
| Membership id | Yes | Must belong to the signed-in customer |
| Unit id | Yes | Must belong to that membership |
| Tab | No | `active` or `expired`, default `active` |
| Offer id | Yes, for the QR | Must be a live offer of the unit's plan. Re-checked at scan, never trusted from here |

Validation (API): membership belongs to the signed-in customer, else 404. A QR is issued only for an AVAILABLE unit of an ACTIVE, unexpired membership. the offer is live, belongs to the unit's plan and covers the unit's service. QR issuing is rate limited per customer. Only the latest QR is accepted at redeem.

Sensitive: the QR token is never logged. No vendor earnings or contact details are returned.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `my-account-layout.tsx` `NAV_ITEMS` | Feature 1 added a temporary link to `/membership` | Point the Membership item at `/my-account/membership` |
| `entitlement-qr.tsx`, `order-item-card.tsx` | One-vendor voucher with a fixed QR | Reuse the QR display. Add refresh and a short life |
| `usePagedList`, `StatusPanel`, `ChipNav`, `PageSection`, `SectionHead` | None | Reuse for history, empty state, tabs, layout |
| `MembershipUnit` (new, page) | No QR fields | Add `qrNonceHash`, `qrExpiresAt` |
| `lib/voucher.ts`, `voucher.service.ts` | Sequential codes, one vendor | Use a random token for the QR, not a voucher code |
| `routes.tsx`, `RequireAuth` | No routes | Add the two routes under the customer account layout, `noindex` |
| `apps/msd/src/content.json` | No membership text | Add strings to the existing file |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| No memberships | "You don't have a membership yet." with a link to plans |
| QR could not be opened | "Couldn't open the QR. Try again." |
| QR timed out on screen | "This QR has expired. Tap to refresh." |
| Offer no longer live when the QR is requested | "This offer isn't available." |

## 6. Rules

Must:
1. A list with Active and Expired tabs, and a detail with units grouped by status.
2. A short-lived QR for an AVAILABLE unit only, refreshed on every open, only the latest valid. issued for a chosen live offer of the unit's own plan.
3. Re-check the status while the QR is open.
4. Paged usage history, newest first.
5. An empty state with a link to plans, and a Find an offer link.
6. Own data only. All text from the existing `content.json`.
7. `noindex`, mobile first, WCAG 2.2 AA, keyboard friendly.

Must not:
1. Show another customer's membership, or a vendor's earnings.
2. Issue a QR for a unit that is not AVAILABLE, or for an expired membership.
3. Any transfer, share or gift action.
4. Edit a membership, unit or history here.
5. Export history in the first release.

## 7. Acceptance criteria

All derived.

| # | Given / When | Then |
|---|---|---|
| 1 | A customer with an active membership opens My Membership | Active tab lists it with tier, plan, end date, units left |
| 2 | Opens the Expired tab | Expired memberships are listed |
| 3 | A customer with none opens the page | "You don't have a membership yet." with link to plans |
| 4 | Opens a membership | Units grouped by status, paged history newest first |
| 5 | Taps Open QR on an AVAILABLE unit | A fresh QR shows |
| 6 | Opens the QR twice | Only the latest QR works at redeem |
| 7 | Open QR on a USED, RESERVED or EXPIRED unit | No QR. "This coupon or session is no longer available." |
| 8 | Open QR on an expired membership | "This membership has expired." |
| 9 | The vendor scans while the QR is open | Screen shows Reserved, then Used, without a manual reload |
| 10 | The QR is left open past its life | "This QR has expired. Tap to refresh." |
| 11 | Another customer's membership id | 404 "Membership not found." |
| 12 | History view | Vendor, branch, service, date. No vendor earnings |
| 13 | History has more than one page | Show more loads the next page |
| 14 | A visitor opens the route | `/sign-in?redirect=<url>` |
| 15 | 360 px, keyboard only | Every control works |
| 16 | the customer opens a QR for a live offer of the plan | QR issued, bound to that unit and offer |
| 17 | the customer requests a QR for a pending, rejected, suspended or other-tier offer | Refused: "This offer isn't available." |
| 18 | the offer is suspended after the QR is shown | The scan is refused and the unit stays AVAILABLE |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2026-12-30 | customer selects a live offer, QR issued for unit and offer, other-tier offers not usable. Earlier rules kept |
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-17 | First spec: customer-only list with Active and Expired tabs, detail with units and paged history, short-lived refreshed QR, status re-check, no export in the first release |
