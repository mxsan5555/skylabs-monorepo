---
feature: Vendor plan offers and offer review
slug: vendor-plan-offers
page: Membership (../membership.md)
status: Draft
version: 2.0.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Vendor plan offers and offer review

An approved vendor submits **offers**. An offer says: "under this plan, customers can use this deal, for this covered service, at these branches." Admin or Super Admin reviews each offer and approves it or rejects it with a reason. Only approved, switched-on, live offers are shown to customers and accepted at scan.

| | |
|---|---|
| Where | Vendor: `/account/vendor-membership/offers`. Admin: an offer review screen under the console (route and menu node open) |
| Users | Vendor (approved). Admin, Super Admin (review). Sales, Support (view) |
| Release | First. Without offer review no offer can go live |

## 0. Core idea and examples

Diamond, Gold and Silver are **customer benefit levels**, not vendor grades. Program approval (feature 4) approves the *vendor*. Offer approval (this feature) approves *what the vendor offers under each tier*.

**Example: Serenity Salon** (illustrative names only, no prices or counts are assumed)

| Offer | Plan (tier, model) | Deal | Covered service | Branches | Review status |
|---|---|---|---|---|---|
| 1 | Silver, Coupon | Basic massage | Massage | Andheri | APPROVED, on: live |
| 2 | Gold, Coupon | Aroma therapy | Massage | Andheri, Bandra | APPROVED, on: live |
| 3 | Diamond, Coupon | Luxury spa package | Massage | Andheri | PENDING_REVIEW: hidden |
| 4 | Diamond, Session | Signature spa day | Any service in the plan restriction | Bandra | REJECTED with a reason: hidden |

- A Silver customer sees only offer 1 in the finder. A Gold customer sees only offer 2. A Diamond customer sees none yet, because offers 3 and 4 are not approved.
- The salon is the same vendor under all three tiers. It has no tier or grade of its own.
- A Diamond holder cannot use offer 1 or 2, because they belong to other plans. To serve Diamond holders with the basic massage the salon must submit that deal under Diamond too.

## 1. Roles and visibility

Same as the page. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Vendor (approved) | Create, edit, switch on or off, submit and withdraw own offers. See own review status and reason | Own offers only. |
| Vendor (not approved, rejected, suspended) | View a message, no editing | See feature 4. |
| Super Admin, Admin | View all offers. Approve, reject (reason required), suspend (reason required), re-activate | Editing an offer on a vendor's behalf is out of scope |
| Sales, Support | View all offers and decisions | Read only |
| Marketing, Customer | ❌ | Customers see only live offers through the finder |

Visibility: a vendor sees only own offers, with status and reason. Staff see every vendor's offers. The vendor never sees the plan price paid by customers or another vendor's offers. **A customer never sees a draft, pending, rejected or suspended offer, nor any review reason**.

Notifications:

| Event | To | Channel |
|---|---|---|
| Offer submitted for review | Admin, Super Admin | In-app |
| Offer approved, rejected (with reason) or suspended (with reason) | Vendor | In-app |

## 2. Offer statuses and transitions

An offer has a **review status** and a vendor-controlled **on or off** switch.

| Status | Meaning | Visible to customers |
|---|---|---|
| DRAFT | Vendor is preparing it, not submitted | No |
| PENDING_REVIEW | Submitted, waiting for Admin | No |
| APPROVED | Admin approved | Only if live (below) |
| REJECTED | Admin rejected, with a reason | No |
| SUSPENDED | Admin suspended an approved offer, with a reason | No |

| From | To | By | Rule |
|---|---|---|---|
| DRAFT | PENDING_REVIEW | Vendor | Submit. The validations in section 7 must pass |
| PENDING_REVIEW | DRAFT | Vendor | Withdraw |
| PENDING_REVIEW | APPROVED | Admin, Super Admin | Approve |
| PENDING_REVIEW | REJECTED | Admin, Super Admin | Reason required |
| REJECTED | DRAFT | Vendor | Edit to fix the reason. Then submit again |
| APPROVED | SUSPENDED | Admin, Super Admin | Reason required |
| SUSPENDED | APPROVED | Admin, Super Admin | Re-activate |
| APPROVED | PENDING_REVIEW | System | A material edit by the vendor (section 3) |

Every other move is refused with 409. A decision made from an out-of-date status also returns 409 ("This offer changed. Reload and try again.").

**Live offer.** An offer is live only when **all** are true: review status APPROVED, switched on by the vendor, its deal ACTIVE, every offered branch open (a closed branch drops out), the vendor's program status APPROVED, and the plan active. The finder and the scan use this same rule (one server function).

## 3. Editing an approved offer

The aim: what Admin approved must be what the customer gets.

| Change | Effect |
|---|---|
| Vendor switches the offer on or off | No review. Off hides it at once. On shows it again if it is still live |
| Vendor changes the plan, deal, covered service, or adds or removes a branch | **Re-approval required.** The offer returns to PENDING_REVIEW and is hidden until approved |
| Vendor changes the linked deal in a way that changes what the customer gets (which deal fields count is open) | Linked offers return to PENDING_REVIEW |
| Vendor changes the deal's price | Not a membership concern. The customer does not pay the vendor. No review |
| A deal is deactivated, or a branch closes | The offer drops out of live and the vendor sees a warning on that row. Its review status is unchanged. When the deal or branch is restored the offer is live again with no new review |

**Example:** the salon changes offer 1 from "Basic massage" to "Hot stone massage". The offer returns to PENDING_REVIEW and disappears from the finder until Admin approves it. Customers who already hold a Silver unit are not affected and can use any other live Silver offer.

**In-progress work.** If an offer is edited, suspended or switched off while a redemption is already RESERVED, the vendor may finish that redemption. No new scan is accepted.

## 4. Suspension

| Event | Offer | Customers | Redemptions |
|---|---|---|---|
| Admin suspends one offer | SUSPENDED, reason shown to the vendor | Offer disappears from the finder | Past redemptions and earnings untouched. A RESERVED one may finish |
| Admin suspends the vendor (feature 4) | Each offer keeps its review status but is not live | All its offers disappear. The finder and the scan refuse them | Same |
| Admin re-activates the vendor | Offers that were APPROVED are live again with no new review | They reappear | |
| Vendor turns off every offer under a plan | Not live | The vendor disappears for that plan only | Past earnings stay |

A suspended offer cannot be edited by the vendor until Admin re-activates it. The reason is shown to the vendor.

## 5. Flow

1. The vendor opens **Offers** (approved vendors only). The page lists the vendor's offers grouped by plan, each with a status chip, the reason if rejected or suspended, and an on or off switch.
2. **Add offer:** the vendor picks an active plan. A **Coupon** plan lists the services it covers. A **Session** plan lists its service restriction, or all services when there is none.
3. The vendor picks which of its existing **deals** (from its own available deals) delivers that service, and the **branches** where it is offered.
4. **Save** stores a DRAFT. **Submit** moves it to PENDING_REVIEW. One plan can have many offers, and the same deal can appear in several plans as separate offers.
5. Admin opens the review queue, sees vendor, plan and tier, covered service, deal summary and branches, and approves or rejects with a reason. The vendor is notified.
6. An approved, switched-on offer that is live appears in the finder ([eligible-vendors](../eligible-vendors/eligible-vendors.md)).
7. Leaving the form with unsaved changes shows a confirm (route guard).
8. An offer whose deal, service or branch is later removed or closed becomes not live and the vendor sees a warning on that row.
9. **Higher tier and lower tier:** an offer serves only units of its own plan. A Diamond unit is not redeemable at a Silver or Gold offer.
10. **No live offers in a customer's city:** see [eligible-vendors](../eligible-vendors/eligible-vendors.md).
11. **Complaints:** feature 12 will define the customer report. Admin can then suspend the offer or the vendor, or correct a unit or an earning with an adjustment row.

Review criteria (what makes an offer "basic", "premium" or "luxury"), who reviews and how fast are open. Until they exist, Admin judgement applies and no value is assumed.

## 6. API

Offers are edited one at a time. A plan-level "replace all offers" call is not used, because it would reset approvals.

| Purpose | Method | Path |
|---|---|---|
| Vendor lists own offers, with status and reason | GET | `/api/v1/membership/vendor/offers` |
| Create a draft offer | POST | `/api/v1/membership/vendor/offers` |
| Edit an offer (a material edit returns it to PENDING_REVIEW) | PUT | `/api/v1/membership/vendor/offers/:offerId` |
| Switch on or off | PATCH | `/api/v1/membership/vendor/offers/:offerId` |
| Submit, withdraw | POST | `/api/v1/membership/vendor/offers/:offerId/submit`, `.../withdraw` |
| Staff lists offers for review (filter by status, vendor, plan) | GET | `/api/v1/membership/offers` |
| Approve, reject, suspend, re-activate | PATCH | `/api/v1/membership/offers/:id/status` |

- The vendor is read from the session. Only approved vendors can write, others get 403.
- Every `dealId` and `branchId` must belong to the session vendor. A foreign id returns 404, not 403, per the API convention.
- A service must be one the plan covers. A deal must be active and bookable at the branch. The plan must be active.
- A reason is required on reject and suspend (length from `membership-config`).
- A status change is one guarded update from the expected current status. A stale decision returns 409.
- Staff routes use `memberships.*` permissions. Vendor routes use `requirePermission('vendor-portal.memberships', 'edit')`. No route compares a role name.
- Zod `.strict()`. Registered in `src/openapi/registry.ts`. Every create, edit and decision is audit logged with old and new values.

## 7. Data

| Field | Required | Rule |
|---|---|---|
| Plan | Yes | Active plan |
| Deal | Yes | Vendor's own active deal |
| Covered service | Yes | Covered by the plan (Coupon: listed services. Session: restriction or any) |
| Branches | Yes, one or more | Vendor's own open branches |
| Enabled | Yes | On or off, set by the vendor |
| Review status | Yes | DRAFT, PENDING_REVIEW, APPROVED, REJECTED, SUSPENDED |
| Reviewed by, reviewed at | On decision | Staff user and time |
| Reason | On reject or suspend | Text, length from `membership-config` |

- Table: `MembershipOffer` (new). Reads `MembershipPlan`, `MembershipPlanBenefit`, and existing deals, branches and services.
- History is append-only through the audit log (old and new status), as in vendor-onboarding.
- Validation: at least one branch per offer (app + API). Deal, service and branches belong to the vendor, service covered by the plan, vendor approved (API).
- Sensitive: business data only. Changes are audit logged.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| Vendor deal and branch lists in the console | None | Reuse to fill the pickers |
| `RadioCardGroup`, console form controls, `FormField` | None | Reuse for plan choice and rows |
| Unsaved-changes route guard | Check the existing guard in the console | Reuse if present, else add a small app-level hook |
| Console data table pattern (sort, checkbox, filter) | None | Reuse for the Admin review queue |
| `Deal.status` | No approval status on a deal | Review stays on the offer. Deals are not changed |
| `MembershipOffer` | Not present | Add (page 5.2) |
| Eligibility from existing deals | No link between a deal and a covered service | Define the service key that matches a plan benefit to a deal |
| Notification enums, `msd-menu.json`, `permission-matrix.ts` | No offer-review events, menu node or permission | Add (page 5.2) |
| `content.json` | No offers text | Add to the existing file |

## 8. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Not approved | "Your membership application is waiting for approval." |
| Vendor suspended | "Your membership access is paused." |
| Plan not active | "This plan isn't available." |
| No branch chosen | "Choose at least one branch." |
| Service not covered | "This plan doesn't cover that service." |
| Deal no longer available | "This deal is no longer available." |
| Unsaved changes | "You have unsaved changes. Leave without saving?" |
| Reason missing | "Enter a reason." |
| Decision out of date | "This offer changed. Reload and try again." |
| Offer under review (vendor sees) | "This offer is waiting for review." |
| Edit of a suspended offer | "This offer is paused. Contact support." |

## 9. Rules

Must:
1. Only approved vendors set offers, only for active plans.
2. A vendor can offer only its own deals, services and branches.
3. Program approval never approves an offer. Every offer is reviewed on its own.
4. Reject and suspend need a reason, and the vendor sees it.
5. Only live offers reach customers or are accepted at scan. The finder and the scan use the same live rule.
6. A material edit sends an approved offer back to review and hides it.
7. A customer can use a unit at an offer of the unit's own plan, at any approved vendor offering the covered service.
8. Offers that lose their deal or branch drop out of live and warn the vendor.
9. All text from the existing `content.json`. Mobile first, WCAG 2.2 AA.

Must not:
1. Create a deal or service from this screen.
2. Set a price or earning here (earning is feature 8, by Admin config).
3. Trust a vendor, deal, branch or offer id without an ownership check.
4. Hard-code plan or service names.
5. Store a Diamond, Gold or Silver grade on a vendor.
6. Show a draft, pending, rejected or suspended offer, or any review reason, to a customer.
7. Let an approval for one plan carry over to another plan.

## 10. Acceptance criteria

All derived. Rows 1 to 12 keep or adapt the earlier draft. Rows 13 onward are

| # | Given / When | Then |
|---|---|---|
| 1 | An approved vendor opens Offers | Own offers by plan with status and a switch each |
| 2 | Adds an offer on a Coupon plan | Sees the plan's covered services and the vendor's deals and branches |
| 3 | Submits with no branch | "Choose at least one branch." |
| 4 | Submits a valid offer | PENDING_REVIEW. It is **not** in the finder yet |
| 5 | Sends a deal id of another vendor | 404 |
| 6 | Turns off every offer under a plan | New redemptions of that plan stop at this vendor. Past earnings stay |
| 7 | A deal is deactivated | The row warns and the offer is not live |
| 8 | Leaves with unsaved changes | A confirm appears |
| 9 | A suspended vendor opens Offers | Read only with "Your membership access is paused." |
| 10 | Support opens a vendor's offers | View only |
| 11 | 360 px, keyboard only | Every control works. No hex colour in the CSS |
| 12 | Edits a covered service not in the plan | "This plan doesn't cover that service." |
| 13 | Admin approves a pending offer | APPROVED. If switched on and live, it appears in the finder. The vendor is notified |
| 14 | Admin rejects without a reason | "Enter a reason." |
| 15 | Admin rejects with a reason | REJECTED. The vendor sees the reason. No customer ever sees the offer |
| 16 | The vendor edits a rejected offer and submits | PENDING_REVIEW again |
| 17 | The vendor edits the deal or branches of an approved offer | The offer returns to PENDING_REVIEW and leaves the finder |
| 18 | The vendor only switches an approved offer off, then on | No review. It disappears, then returns |
| 19 | Two staff decide the same offer | Second gets 409 "This offer changed. Reload and try again." |
| 20 | Admin suspends an offer | It disappears from the finder. A RESERVED redemption may still finish |
| 21 | The vendor is suspended, then re-activated | Its APPROVED offers disappear, then return with no new review |
| 22 | A vendor offers one deal under Silver and Diamond | Two offers, each reviewed separately. Approval of one does not approve the other |
| 23 | A Diamond holder looks for a Silver-only offer | It is not shown and a scan of it is refused: "This offer isn't available." |
| 24 | A customer or a customer-facing API call asks for a pending offer | Never returned |
| 25 | A vendor sends a status of APPROVED when creating an offer | Rejected by `.strict()`. Only Admin decides |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 11. Changelog

| Version | Date | Change |
|---|---|---|
| 2.0.0 | 2026-12-30 | Offer review statuses and transitions, Admin approve or reject with reason, re-approval on material edit, suspension rules, several tiers per vendor, higher tier cannot use lower offers, live-offer rule, per-offer API |
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-21 | First spec: per-plan offers by deal, service and branch, transactional replace, ownership checks |
