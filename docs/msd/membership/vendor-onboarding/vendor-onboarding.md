---
feature: Vendor onboarding
slug: vendor-onboarding
page: Membership (../membership.md)
status: Draft
version: 1.1.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Vendor onboarding

A vendor reads what the membership program is, applies to join, and waits for Admin or Super Admin to approve or reject. This is **program approval**, once per vendor. Only approved vendors can submit offers ([vendor-plan-offers](../vendor-plan-offers/vendor-plan-offers.md)), appear in the finder ([eligible-vendors](../eligible-vendors/eligible-vendors.md)) and redeem ([qr-redeem](../qr-redeem/qr-redeem.md)).

Program approval approves the vendor only. It does not approve any offer and it carries no Diamond, Gold or Silver grade. Each offer is reviewed separately in vendor-plan-offers. A vendor is never "a Diamond vendor". Labels: [membership.md](../membership.md).

| | |
|---|---|
| Where | Vendor: `/account/vendor-membership` (introduction, apply, status). Admin: a Vendor applications list under the console (route open) |
| Users | Vendor (apply, see own status). Admin, Super Admin (decide). Sales, Support (view) |
| Release | First |

## 1. Roles and visibility

Same as the page. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Vendor | Read the introduction, apply, see own status and reason | Any vendor can apply. One participation record per vendor |
| Super Admin, Admin | View applications, approve, reject, suspend, re-activate | Both can decide. Every decision is audit logged |
| Sales, Support | View applications and status | Read only |
| Marketing, Customer | ❌ | |

- The vendor sees only their own application and the decision reason. Staff see vendor name, branches, business status and decision history. No customer data.

| Notification | To | Channel |
|---|---|---|
| Vendor applied to join | Admin, Super Admin | In-app (existing permission-holder notifications) |
| Application approved, rejected or suspended | Vendor | In-app (existing vendor notifications) |

## 2. Flow

1. The vendor opens **Membership program** in the vendor console. Before applying, the page explains the program (customers pay the platform, use at many vendors, the vendor earns per redemption, not at purchase) and links to the terms.
2. The vendor taps **Apply to join** and confirms the terms. No document upload. The existing business profile is the application.
3. The server creates one participation record `APPLIED` and notifies Admin and Super Admin.
4. Admin or Super Admin reviews in the applications list and taps **Approve** or **Reject**. Reject and suspend need a reason.
5. On approval the vendor sees **Approved** and a link to create offers (feature 5). Approval makes no offer live: each offer still needs its own review. On rejection the vendor sees the reason and may apply again after fixing it.
6. On suspension the vendor leaves the finder and cannot redeem. Offers are kept but inactive, and each keeps its own review status. On re-activation the vendor's approved offers are live again with no new review. The customer rule for unused units is page question 9 (membership-cancel-refund, spec not written).
7. Re-activate sets a suspended vendor back to approved.

Status moves: `APPLIED → APPROVED | REJECTED`, `APPROVED → SUSPENDED`, `SUSPENDED → APPROVED`, `REJECTED → APPLIED` (new application). Every other move is refused with 409.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Vendor applies | POST | `/api/v1/membership/vendor/apply` (new) |
| Vendor reads own participation | GET | `/api/v1/membership/vendor/participation` (new) |
| List applications (filter by status, search) | GET | `/api/v1/membership/vendors/applications` (new) |
| Approve, reject, suspend, re-activate | PATCH | `/api/v1/membership/vendors/:id/status` (new) |

- The vendor is read from the logged-in user (`getVendorByOwnerUserId`). A vendor id in the body is ignored and rejected by `.strict()`.
- Apply is idempotent: a second apply while `APPLIED` or `APPROVED` returns the existing record, not an error.
- A status change is one guarded update from the expected current status. A stale decision returns 409.
- Reject and suspend require a reason (length from config), shown to the vendor.
- Gates: vendor routes `vendor-portal.memberships`, staff routes `memberships.*`, via `requirePermission(menuKey, action)`. No route compares a role name.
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

- Table: `MembershipVendorParticipation` (new, page 5.2). Reads existing vendor and branch tables. Participation is per vendor. Which plans a vendor accepts, and for which deals and services, is in `MembershipOffer` (feature 5), so a vendor can be approved once and submit offers under any tier later. The participation record has no plan or tier field.
- Validation: reason present on reject and suspend (app + API). Status move allowed from the current status (API). Vendor has an active business profile before applying (API). One open application per vendor (API, unique key).
- Sensitive: business data only. Decisions are audit logged with actor and old and new values.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| Vendor portal layout, vendor console `NAV_ITEMS` | No Membership program item | Add a node to `msd-menu.json`, `permissionKey` `vendor-portal.memberships`, route `/account/vendor-membership` |
| `requirePermission`, seed, `permission-matrix.ts` | No membership keys | Add keys, grants and `MATRIX_GOVERNED_MENU_KEYS` entries (page 5.2) |
| Permission-holder notifications | No membership event | Add `membership.vendor_applied` or reuse a generic type (page 5.2 enum gap) |
| `getVendorByOwnerUserId` | None | Reuse |
| Console data table pattern (sort, checkbox, filter) | None | Reuse for the applications list |
| `content.json` | No program text | Add introduction, button, status and error text to the existing file |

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
2. Only Admin and Super Admin decide, with every decision audit logged (old and new status).
3. Read the vendor from the session.
4. Only approved vendors can submit offers, appear in the finder or redeem. A suspended vendor stops appearing and redeeming at once.
5. Program approval never approves an offer, and no tier or grade is stored on the vendor.
5. All text from the existing `content.json`. Mobile first, WCAG 2.2 AA, keyboard friendly.

Must not:
1. Show the application to another vendor or to customers.
2. Approve automatically.
3. Call the vendor "Member" anywhere in code, text or tables.
4. Hard-code a reason length or any limit.

## 7. Acceptance criteria

All derived.

| # | Given / When | Then |
|---|---|---|
| 1 | A vendor opens the program page before applying | Introduction, terms and Apply to join |
| 2 | The vendor applies | Status Applied, Admin and Super Admin notified |
| 3 | Applies twice | One record, the second call returns the first |
| 4 | Admin approves | Approved, vendor notified and can create offers. No offer is live until it is approved |
| 5 | Admin rejects without a reason | Blocked with "Enter a reason." |
| 6 | Admin rejects with a reason | Vendor sees Rejected and the reason |
| 7 | Two staff decide the same application | Second gets 409 "This application changed. Reload and try again." |
| 8 | Admin suspends an approved vendor | Vendor leaves the finder and cannot redeem. Its offers keep their review status |
| 9 | A vendor sends another vendor's id | Ignored or rejected. Session vendor used |
| 10 | A Customer opens the vendor route | 403 "You don't have access to this page." |
| 11 | Sales opens the applications list | Sees it, no decision buttons |
| 12 | An unapproved vendor opens offers or redeem | "Your membership application is waiting for approval." |
| 13 | 360 px, keyboard only | Every control works. No hex colour in the CSS |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2026-12-30 | Program approval is separate from offer approval, no tier or grade on a vendor, suspension keeps offer review status |
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-21 | First spec: introduction, apply, Admin decision with reasons, status moves, participation API, permission and menu gap |
