---
feature: Vendor plan offers
slug: vendor-plan-offers
page: Membership (../membership.md, v1.4.0)
status: Draft
version: 1.0.0
updated: 2026-12-21
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Vendor plan offers

An approved vendor chooses which membership plans it accepts, and for each plan which of its deals and services and which branches a customer can use. A coupon or session can then be used at any approved vendor that offers the covered service.

| Where | `/account/vendor-membership/offers` (under the vendor Membership program) |
|---|---|
| Users | Vendor (approved). Admin, Super Admin, Sales, Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page.

| Role | Can do | Notes |
|---|---|---|
| Vendor (approved) | Choose plans, deals, services and branches. Turn an offer on or off | Own offers only |
| Vendor (not approved, rejected, suspended) | View a message, no editing | See feature 4 |
| Super Admin, Admin | View all offers | Edit on a vendor's behalf is not in scope (open question 4) |
| Sales, Support | View | |
| Marketing, Customer | ❌ | |

Visibility: a vendor sees only own offers. Staff see every vendor's offers. The vendor never sees the plan price paid by customers or another vendor's offers.

Notifications: none.

## 2. Flow

1. The vendor opens **Offers**. The page lists the active plans (tier, model, name) with a switch per plan, **Accept this plan**.
2. Turning a plan on opens its offer form. For a **Coupon** plan the form lists the services the plan covers. For a **Session** plan it lists the plan's service restriction, or all services when there is none.
3. The vendor picks, for each covered service, which of its existing **deals** (from the vendor's available deals) deliver it, and at which **branches**.
4. The vendor taps **Save**. The server validates and replaces the vendor's offers for that plan in one transaction.
5. Turning a plan off stops new redemptions of that plan at this vendor. Customers who already hold units can use them elsewhere. The vendor's past redemptions and earnings are untouched.
6. Leaving the form with unsaved changes shows a confirm (route guard).
7. An offer whose deal, service or branch is later removed or closed becomes inactive and the vendor sees a warning on that row.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Plans with the vendor's current offers | GET | `/api/v1/membership/vendor/offers` (new) |
| Replace the vendor's offers (per plan) | PUT | `/api/v1/membership/vendor/offers` (new) |

Behaviour:
- The vendor is read from the session. Only approved vendors can write. Others get 403.
- PUT takes a plan id and the full list of `{ dealId, serviceKey, branchIds[] }`. The server replaces that plan's rows for the vendor in one transaction. Idempotent.
- Every `dealId` and `branchId` must belong to the session vendor. A foreign id returns 404, not 403, per the API convention for foreign-owned records.
- A service must be one the plan covers. A deal must be active and bookable at the branch.
- The plan must be active.
- Zod `.strict()`. Registered in `src/openapi/registry.ts`. Audit log writes old and new offer sets.
- Gate: `requirePermission('vendor-portal.memberships', 'edit')`.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Plan | Yes | Active plan |
| Deal | Yes | Vendor's own active deal |
| Service | Yes | Covered by the plan (Coupon: listed services. Session: restriction or any) |
| Branches | Yes, one or more | Vendor's own open branches |
| Enabled | Yes | On or off per plan |

Tables: `MembershipOffer` (new). Reads `MembershipPlan`, `MembershipPlanBenefit`, existing deals, branches and services.

Validation (Both = app + API, API = server only):
- At least one branch per offered service (Both)
- Deal, service and branches belong to the vendor (API)
- Service covered by the plan (API)
- Vendor approved for the program (API)

Sensitive: none beyond business data. Changes are audit logged.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| Vendor deal and branch lists in the vendor console | None | Reuse to fill the pickers |
| `RadioCardGroup`, console form controls, `FormField` | None | Reuse for the plan switch and rows |
| Unsaved-changes route guard pattern | Check the existing guard in the console | Reuse if present, else add a small app-level hook |
| `MembershipOffer` | Not present | Add (page 5.2) |
| Eligibility from existing deals | No link between a deal and a covered service | Define the service key used to match the plan's benefit to a deal (open question 1) |
| `content.json` | No offers text | Add to the existing `apps/msd/src/content.json` |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Not approved | "Your membership application is waiting for approval." |
| Plan not active | "This plan isn't available." |
| No branch chosen | "Choose at least one branch." |
| Service not covered | "This plan doesn't cover that service." |
| Deal no longer available | "This deal is no longer available." |
| Unsaved changes | "You have unsaved changes. Leave without saving?" |

## 6. Rules

Must:
1. Only approved vendors set offers, and only for active plans.
2. A vendor can offer only its own deals, services and branches.
3. Save replaces the plan's offers in one transaction.
4. A customer can use a unit at any approved vendor offering the covered service.
5. Offers that lose their deal or branch go inactive and warn the vendor.
6. All text from the existing `apps/msd/src/content.json`. Mobile first, WCAG 2.2 AA.

Must not:
1. Create a deal or service from this screen.
2. Set a price or earning here (earning is feature 8, by Admin config).
3. Trust a vendor, deal or branch id without an ownership check.
4. Hard-code plan or service names.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | An approved vendor opens Offers | Sees active plans with a switch each |
| 2 | The vendor turns on a Coupon plan | Sees the plan's covered services and the vendor's deals and branches |
| 3 | The vendor saves with no branch | "Choose at least one branch." |
| 4 | The vendor saves a valid offer | Saved, the vendor appears in the finder for that plan |
| 5 | The vendor sends a deal id of another vendor | 404 |
| 6 | The vendor turns a plan off | New redemptions of that plan stop at this vendor. Past earnings stay |
| 7 | A deal is deactivated | The row warns and is inactive |
| 8 | The vendor leaves with unsaved changes | A confirm appears |
| 9 | A suspended vendor opens Offers | Read only with "Your membership access is paused." |
| 10 | Support opens a vendor's offers | View only |
| 11 | The page opens at 360 px, keyboard only | Every control works |
| 12 | A hex colour search in the page's CSS | None found |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | How does a plan's covered "service" match a vendor deal: by service category, by an explicit mapping, or by deal tag? The plan benefit stores a service and the vendor's deals need a matching key | 2026-12-21 |
| 2 | Can a vendor offer a plan at only some branches, or must all branches be included? This spec allows some | 2026-12-21 |
| 3 | Are therapists in scope as an offered service, or deals only? (Therapists are disabled in the current change list) | 2026-12-21 |
| 4 | May Admin edit a vendor's offers on its behalf? | 2026-12-21 |
| 5 | What happens to an in-progress redemption when a vendor turns a plan off? | 2026-12-21 |

Claude recommendations (not requirements until accepted):
1. Match on an explicit service key stored on the deal, not on free text.
2. Let a vendor see a count of customers within reach only if it can be done without customer data. Otherwise skip.
3. Warn the vendor before turning a plan off if redemptions are reserved.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-21 | First spec. Per-plan offers by deal, service and branch, transactional replace, ownership checks, 12 acceptance rows, 5 open questions |
