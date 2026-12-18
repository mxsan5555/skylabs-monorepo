---
feature: My Membership
slug: my-membership
page: Membership (../membership.md, v1.3.0)
status: Specified
version: 1.0.0
updated: 2026-12-17
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# My Membership

The customer sees their memberships, the coupons or sessions inside each, the usage history, and opens a short-lived QR for an available unit to redeem at a vendor.

| Where | `/my-account/membership`, `/my-account/membership/:id` |
|---|---|
| Users | Customer, own data only |
| Release | First |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page.

| Role | Can do | Notes |
|---|---|---|
| Customer | View own memberships, units and history. Open a QR for an AVAILABLE unit | No export in the first release |
| Vendor | ❌ | Sees the customer only at redeem (feature 7) |
| Admin, Super Admin, Sales, Support, Marketing | ❌ here | Staff views are feature 11 (second release) |

Visibility: the customer sees vendor name, branch and service of past uses. Never vendor earnings.

Notifications: none sent here. The expiry reminder comes from [membership-expiry](../membership-expiry/membership-expiry.md).

## 2. Flow

1. The customer opens **My Membership** from the My Account menu. The list has two tabs, **Active** and **Expired**. Each card shows tier, plan, end date and units left.
2. With no membership, the page shows an empty state with a link to the plans.
3. Opening a membership shows a summary, its units grouped by status (Available, Reserved, Used, Expired), and the usage history, paged, newest first: vendor, branch, service, date.
4. On an AVAILABLE unit the customer taps **Open QR**. A fresh short-lived QR is shown. Opening it again replaces the old one. Only the latest QR works.
5. While the QR is open, the screen re-checks the unit every few seconds and shows Reserved or Used once the vendor has scanned.
6. A **Find a vendor** link goes to [eligible-vendors](../eligible-vendors/eligible-vendors.md).

## 3. API

| Purpose | Method | Path |
|---|---|---|
| List own memberships (`?tab=active\|expired`) | GET | `/api/v1/membership/me` (new) |
| One membership with units and paged history | GET | `/api/v1/membership/me/:id` (new) |
| Issue a fresh QR for a unit | POST | `/api/v1/membership/me/:id/units/:unitId/qr` (new) |

Behaviour:
- Route is the page's routes, plus `?tab=active|expired` on the list. Not signed in goes to `/sign-in?redirect=<url>`.
- All three are inside the page's API contract.
- Issuing a QR replaces any earlier one for that unit, so a double tap leaves one valid QR.
- Zod `.strict()` on every call. Registered in `src/openapi/registry.ts`.
- History uses the existing paged list pattern (`usePagedList`) with a Show more button.
- The unit status re-check is a normal GET of the membership while the QR is open. The interval is a config value.

## 4. Data

Reads: `CustomerMembership` (with its frozen plan), `MembershipUnit`, `MembershipRedemption` (vendor name, branch, service, time).

Writes: only the QR. The unit keeps the hash of the current token and its expiry.

Migration: two fields on `MembershipUnit`, `qrNonceHash` and `qrExpiresAt`, inside the page's new tables.

| Field | Required | Rule |
|---|---|---|
| Membership id | Yes | Must belong to the signed-in customer |
| Unit id | Yes | Must belong to that membership |
| Tab | No | `active` or `expired`, default `active` |

Validation (Both = app + API, API = server only):
- Membership belongs to the signed-in customer, else 404 (API)
- A QR is issued only for an AVAILABLE unit of an ACTIVE, unexpired membership (API)
- QR issuing is rate limited per customer (API)
- Only the latest QR is accepted at redeem (API)

Sensitive: the QR token is never logged. No vendor earnings or contact details are returned.

## 5. Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `my-account-layout.tsx` `NAV_ITEMS` | Feature 1 added a temporary link to `/membership` | Point the Membership item at `/my-account/membership` |
| `entitlement-qr.tsx`, `order-item-card.tsx` | Built for a one-vendor voucher with a fixed QR | Reuse the QR display. Add a refresh and a short life |
| `usePagedList`, `StatusPanel`, `ChipNav`, `PageSection`, `SectionHead` | None | Reuse for history, empty state, tabs and layout |
| `MembershipUnit` (new, page) | No QR fields | Add `qrNonceHash`, `qrExpiresAt` |
| `lib/voucher.ts`, `voucher.service.ts` | Sequential codes, one vendor | Use a random token for the QR, not a voucher code |
| `routes.tsx`, `RequireAuth` | No routes | Add the two routes under the customer account layout, `noindex` |
| `apps/msd/src/content.json` | No membership text | Add the strings to the existing file. No new content file |

## 6. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| No memberships | "You don't have a membership yet." with a link to plans |
| QR could not be opened | "Couldn't open the QR. Try again." |
| QR timed out on screen | "This QR has expired. Tap to refresh." |

## 7. Rules

Must:
1. A list with Active and Expired tabs, and a detail with units grouped by status.
2. A short-lived QR for an AVAILABLE unit only, refreshed each time it opens, only the latest valid.
3. The status re-checked while the QR is open.
4. Paged usage history, newest first: vendor, branch, service, date.
5. An empty state with a link to the plans, and a Find a vendor link.
6. Own data only. All text from the existing `content.json`.
7. `noindex`, mobile first, WCAG 2.2 AA, keyboard friendly.

Must not:
1. Showing another customer's membership, or a vendor's earnings.
2. A QR for a unit that is not AVAILABLE, or for an expired membership.
3. Any transfer, share or gift action.
4. Editing a membership, unit or history here.
5. Exporting history in the first release.

## 8. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A customer with an active membership opens My Membership | Active tab lists it with tier, plan, end date and units left |
| 2 | The customer opens the Expired tab | Expired memberships are listed |
| 3 | A customer with none opens the page | "You don't have a membership yet." with a link to plans |
| 4 | The customer opens a membership | Units grouped by status and a paged history, newest first |
| 5 | The customer taps Open QR on an AVAILABLE unit | A fresh QR is shown |
| 6 | The customer opens the QR twice | Only the latest QR works at redeem |
| 7 | The customer taps Open QR on a USED, RESERVED or EXPIRED unit | No QR. "This coupon or session is no longer available." |
| 8 | The customer opens the QR on an expired membership | "This membership has expired." |
| 9 | The vendor scans while the QR is open | The screen shows Reserved, then Used, without a manual reload |
| 10 | The QR is left open past its life | "This QR has expired. Tap to refresh." |
| 11 | A customer opens another customer's membership id | 404 "Membership not found." |
| 12 | A customer looks at history | Sees vendor, branch, service, date. No vendor earnings |
| 13 | The history has more than one page | Show more loads the next page |
| 14 | A visitor opens the route | Goes to `/sign-in?redirect=<url>` |
| 15 | The page opens at 360 px, keyboard only | Every control works |

## 9. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | QR validity in minutes (page question 6) | 2026-12-17 |
| 2 | How often the screen re-checks the unit while the QR is open (config value) | 2026-12-17 |
| 3 | History page size | 2026-12-17 |
| 4 | How long expired memberships stay in the Expired tab | 2026-12-17 |
| 5 | What "units left" shows for a Coupon plan (per service) compared with a Session plan | 2026-12-17 |

Claude recommendations (not requirements until accepted):
1. Show the countdown to expiry on the open QR.
2. Rate limit QR issuing per customer.
3. Show the end date and a reminder note on memberships close to expiry.

## 10. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-17 | First spec from /feature guided questions. Customer-only list with Active and Expired tabs, detail with units and paged history, short-lived refreshed QR, status re-check while the QR is open, no export in the first release, 15 acceptance rows, 5 open questions |
