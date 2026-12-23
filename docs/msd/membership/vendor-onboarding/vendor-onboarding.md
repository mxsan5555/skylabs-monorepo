---
feature: Vendor onboarding
slug: vendor-onboarding
page: Membership (../membership.md, v1.4.0)
status: Draft
version: 1.0.0
updated: 2026-12-21
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Vendor onboarding

A vendor reads what the membership program is, applies to join, and waits for Admin or Super Admin to approve or reject. Only approved vendors can choose offers ([vendor-plan-offers](../vendor-plan-offers/vendor-plan-offers.md)), appear in the finder ([eligible-vendors](../eligible-vendors/eligible-vendors.md)) and redeem ([qr-redeem](../qr-redeem/qr-redeem.md)).

| Where | Vendor: `/account/vendor-membership` (introduction, apply, status). Admin: a Vendor applications list under the console (route set in this spec, open question 1) |
|---|---|
| Users | Vendor (apply, see own status). Admin, Super Admin (decide). Sales, Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page, with the actions below.

| Role | Can do | Notes |
|---|---|---|
| Vendor | Read the introduction, apply, see own status and reason | Any vendor can apply. One participation record per vendor |
| Super Admin, Admin | View applications, approve, reject, suspend, re-activate | Both can decide. Every decision is audit logged |
| Sales, Support | View applications and status | Read only |
| Marketing, Customer | ❌ | Not on this feature |

Visibility: the vendor sees only their own application and the decision reason. Staff see vendor name, branches, business status and decision history. No customer data is involved.

Notifications:

| Event | To | Channel |
|---|---|---|
| Vendor applied to join | Admin, Super Admin | In-app (existing permission-holder notifications) |
| Application approved, rejected or suspended | Vendor | In-app (existing vendor notifications) |

## 2. Flow

1. The vendor opens **Membership program** in the vendor console. Before applying, the page explains the program: customers pay the platform, use at many vendors, and the vendor earns per redemption, not at purchase. It links to the terms.
2. The vendor taps **Apply to join** and confirms the terms. There is no document upload. The vendor's existing business profile is the application.
3. The server creates one participation record with status `APPLIED` and notifies Admin and Super Admin.
4. Admin or Super Admin opens the applications list, reviews the vendor and taps **Approve** or **Reject**. Reject needs a reason. Suspend needs a reason.
5. On approval the vendor sees **Approved** and a link to choose offers (feature 5). On rejection the vendor sees the reason and may apply again after fixing it (open question 2).
6. On suspension the vendor disappears from the finder and cannot redeem. Offers are kept but inactive. The customer rule for unused units is in [membership-cancel-refund](../membership-cancel-refund/membership-cancel-refund.md) and page question 9.
7. Re-activate sets a suspended vendor back to approved.

Status moves: `APPLIED → APPROVED | REJECTED`, `APPROVED → SUSPENDED`, `SUSPENDED → APPROVED`, `REJECTED → APPLIED` (new application). Every other move is refused with 409.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Vendor applies | POST | `/api/v1/membership/vendor/apply` (new) |
| Vendor reads own participation | GET | `/api/v1/membership/vendor/participation` (new) |
| List applications (filter by status, search) | GET | `/api/v1/membership/vendors/applications` (new) |
| Approve, reject, suspend, re-activate | PATCH | `/api/v1/membership/vendors/:id/status` (new) |

Behaviour:
- The vendor is read from the logged-in user (`getVendorByOwnerUserId`). A vendor id in the body is ignored and rejected by `.strict()`.
- Apply is idempotent: a second apply while `APPLIED` or `APPROVED` returns the existing record, not an error.
- The status change is one guarded update from the expected current status. A stale decision returns 409.
- Reject and suspend require a reason (length from config). The reason is shown to the vendor.
- Permission gates: vendor routes `vendor-portal.memberships`, staff routes `memberships.*` via `requirePermission(menuKey, action)`. No route compares a role name.
- Zod `.strict()` on every body and query. Registered in `src/openapi/registry.ts`. Rate limit on apply.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Vendor | Yes | From the session, one record per vendor |
| Status | Yes | `APPLIED`, `APPROVED`, `REJECTED`, `SUSPENDED` |
| Applied at | Yes | Set by the server |
| Decided by, decided at | On decision | Staff user and time |
| Reason | On reject or suspend | Text, length from `membership-config` |
| History | Yes | Append-only decisions (audit log carries old and new status) |

Tables: `MembershipVendorParticipation` (new, page 5.2). Reads the existing vendor and branch tables. The participation is per vendor. Which plans a vendor accepts is in `MembershipOffer` (feature 5), so a vendor can be approved once and opt in to plans later.

Validation (Both = app + API, API = server only):
- Reason present on reject and suspend (Both)
- Status move allowed from the current status (API)
- Vendor has an active business profile before applying (API)
- Only one open application per vendor (API, unique key)

Sensitive: the application carries business data only. Decisions are audit logged with the actor and old and new values.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| Vendor portal layout, `NAV_ITEMS` for the vendor console | No Membership program item | Add a node to `msd-menu.json` with `permissionKey` `vendor-portal.memberships`, route `/account/vendor-membership` |
| `requirePermission`, seed, `permission-matrix.ts` | No membership keys | Add keys, grants, and `MATRIX_GOVERNED_MENU_KEYS` entries (page 5.2) |
| Existing permission-holder notifications | No membership event | Add a `membership.vendor_applied` type or reuse a generic type (page 5.2 enum gap) |
| `getVendorByOwnerUserId` | None | Reuse |
| Data table pattern in the console (sort, checkbox, filter) | None | Reuse for the applications list |
| `content.json` | No membership program text | Add the introduction, button, status and error text to the existing `apps/msd/src/content.json`. No new content file |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Already applied | "You've already applied. We'll let you know the decision." |
| Application not found | "Application not found." |
| Reason missing | "Enter a reason." |
| Decision out of date | "This application changed. Reload and try again." |
| Vendor not approved yet | "Your membership application is waiting for approval." |
| Vendor suspended | "Your membership access is paused." |

## 6. Rules

Must:
1. Any vendor can apply. No document is required.
2. Only Admin and Super Admin decide. Every decision is audit logged with old and new status.
3. The vendor is always read from the session.
4. Only approved vendors can set offers, appear in the finder or redeem.
5. A suspended vendor stops appearing and redeeming at once.
6. All text from the existing `apps/msd/src/content.json`.
7. Mobile first, WCAG 2.2 AA, keyboard friendly.

Must not:
1. Show the application to another vendor or to customers.
2. Approve automatically.
3. Call the vendor "Member" anywhere in code, text or tables.
4. Hard-code a reason length or any limit.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A vendor opens the program page before applying | Sees the introduction, terms and Apply to join |
| 2 | The vendor applies | Status shows Applied, Admin and Super Admin are notified |
| 3 | The vendor applies twice | One record, the second call returns the first |
| 4 | Admin approves | Status Approved, the vendor is notified and can set offers |
| 5 | Admin rejects without a reason | Blocked with "Enter a reason." |
| 6 | Admin rejects with a reason | Vendor sees Rejected and the reason |
| 7 | Two staff decide the same application | The second gets 409 "This application changed. Reload and try again." |
| 8 | Admin suspends an approved vendor | The vendor leaves the finder and cannot redeem |
| 9 | A vendor sends another vendor's id | Ignored or rejected. The session vendor is used |
| 10 | A Customer opens the vendor route | 403 "You don't have access to this page." |
| 11 | Sales opens the applications list | Sees it, with no decision buttons |
| 12 | An unapproved vendor opens offers or redeem | "Your membership application is waiting for approval." |
| 13 | The page opens at 360 px, keyboard only | Every control works |
| 14 | A hex colour search in the page's CSS | None found |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Where does the Admin applications list live: its own menu node under Memberships, or a tab on the vendors screen? | 2026-12-21 |
| 2 | May a rejected vendor re-apply at once, or after a waiting period (config)? | 2026-12-21 |
| 3 | Does approval need any check on the vendor (active business, branches, KYC status) beyond Admin judgement? Vendor documents are optional today | 2026-12-21 |
| 4 | Should a vendor be approved per plan tier, or once for the whole program? This spec assumes once, with plan choice in feature 5 | 2026-12-21 |
| 5 | Who can suspend: Admin and Super Admin both, or Super Admin only? | 2026-12-21 |

Claude recommendations (not requirements until accepted):
1. Approve once per vendor and let plan choice live in offers, so Admin reviews a vendor one time.
2. Keep a decision history list on the vendor row for Support.
3. Notify the vendor by email as well as in-app on rejection, since they may not return to the console.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-21 | First spec. Introduction, apply, Admin decision with reasons, status moves, participation API, permission and menu gap, 14 acceptance rows, 5 open questions |
