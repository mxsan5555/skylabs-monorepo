---
page: Membership
slug: membership
app: msd (React 19 + Vite) + msd-api (Express, Prisma, PostgreSQL)
status: Draft
version: 1.8.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Membership

A customer buys a Diamond, Gold or Silver membership once and pays the platform. They then use it at many participating vendors and branches, from that one purchase. A vendor earns only when a coupon or session is used, not at purchase.

| | |
|---|---|
| Users | Customer, Vendor. Super Admin, Admin (manage, review offers, approve, settle). Marketing, Sales, Support (limited view) |
| Labels | "Membership", "My Membership", "Membership program" (vendor). The vendor business is always "Vendor", never "Member" |
| Stack | React 19 + Vite (`msd`), Express + Prisma + Zod + PostgreSQL (`msd-api`), Razorpay (existing), Railway cron (existing internal jobs) |
| Release | First: features 1 to 9. Second: features 10 to 12. Offer review ships in the first release, otherwise no offer can go live |

| Normal deal | Membership |
|---|---|
| Customer pays vendor A, uses at vendor A | Customer pays the platform, uses at vendors A, B, C |
| Vendor is paid for the sale | Vendor earns only when a unit is used |
| One purchase, one use | One purchase, many uses over time |

**Purchase models:** *Coupon* (coupons for specific services) and *Session* (a fixed number of sessions at eligible vendors).

**Fixed rules:** three tiers only (Diamond, Gold, Silver). Platinum, which appears in the original request (`Changes_Requirement.md` §2.5), is excluded. One customer account owns a membership, not transferable. Online payment only. Use is walk in, scan, serve, with no appointment slots. The vendor is paid per redemption.

**Use anywhere:** after buying, the customer can go to any approved vendor that offers the covered service. A coupon or session is not tied to the vendor where the customer first looks. "Offers the covered service" means "has a live offer under the customer's plan".

### Offer approval model

1. **Tiers are customer benefit levels.** Diamond, Gold and Silver describe what a customer gets. They are not permanent vendor categories or vendor quality grades. No vendor is "a Diamond vendor".
2. **The same vendor can offer different services under different tiers.** Example: a salon offers a basic 60-minute massage under Silver and a luxury spa package under Diamond.
3. **Two separate approvals**:
   - **Program approval**: once per vendor (feature 4). It approves the vendor, not any offer.
   - **Offer approval**: per offer (feature 5). An *offer* is one plan, one deal, one covered service and one or more branches. Admin or Super Admin approves it, or rejects it with a reason.
4. **Customers only see live offers.** An offer is *live* when it is approved, switched on by the vendor, its deal is active, its branch is open, the vendor is approved and the plan is active. Pending, rejected, suspended and draft offers are never shown to customers.
5. **The customer picks an offer, then uses a unit.** The customer buys a plan, browses live offers for that plan, selects one, opens a QR for a coupon or session and the vendor scans it. The scan checks membership, vendor, offer, branch, service and remaining entitlement.

Full rules, statuses and examples: [vendor-plan-offers](./vendor-plan-offers/vendor-plan-offers.md). Flowchart: [membership-flowchart](./membership-flowchart.md).

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Permissions follow the `menuKey:action` model (`CLAUDE.md`, "Auth & roles").

| Role | View | Create | Edit | Delete | Export | Status |
|---|---|---|---|---|---|---|
| Customer | Own memberships, units, history, live offers | Buy (own account only) | ❌ | ❌ | Own history | ❌ |
| Vendor | Intro, own offers with review status and reason, own redemptions and earnings | Apply to join, create and submit offers | Own offers (edits may need re-approval) | ❌ | Own earnings | ❌ |
| Super Admin | ✅ | ✅ | ✅ | Plans with no sales only | ✅ | ✅ (approve or reject vendor, approve or reject offer, suspend vendor or offer) |
| Admin | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ (same as Super Admin for vendors and offers) |
| Marketing | Plans and sales numbers | ❌ | Plan copy and promotion only | ❌ | ❌ | ❌ |
| Sales | ✅ (view) | ❌ | ❌ | ❌ | ❌ | ❌ |
| Support | ✅ (view) | ❌ | ❌ | ❌ | ❌ | ❌ |

- **Plans with no sales only:** a plan nobody has bought can be deleted. Once sold it can only be switched off, so holders keep their benefits.
- **Plan copy and promotion only (Marketing):** description, banner text, promotion labels. Not price, quantities, validity or eligibility. Marketing sees sales numbers, never customer personal details.
- Any vendor can apply. Admin or Super Admin approves or rejects the vendor (program approval).
- Admin and Super Admin both review offers.
- Admin and Super Admin can both approve refunds and release settlements. The code today allows only Super Admin to release payouts (`requireSuperAdmin`): a gap.
- No role edits a saved redemption. A correction is a separate adjustment row.

### 1.1 Visibility

| Data | Customer | Vendor | Marketing | Sales, Support | Admin, Super Admin |
|---|---|---|---|---|---|
| Plans, benefits, tiers | ✅ | ✅ (own offers) | ✅ | ✅ | ✅ |
| Live offers (vendor, branch, deal, covered service) | ✅ | Own | ❌ | ✅ | ✅ |
| Offers that are draft, pending, rejected or suspended | ❌ never | Own | ❌ | ✅ | ✅ |
| Offer review status, decision reason | ❌ never | Own | ❌ | ✅ | ✅ |
| Customer name, tier, unit being redeemed | Own | ✅ (at redeem only) | ❌ | ✅ | ✅ |
| Customer phone, email | Own | ❌ | ❌ | ✅ | ✅ |
| Plan price paid | Own | ❌ | Totals only | ✅ | ✅ |
| Vendor earning per redemption | ❌ | Own | ❌ | View | ✅ |
| Unit status and history | Own | Own redemptions | ❌ | ✅ | ✅ |
| Breakage report | ❌ | ❌ | ❌ | ❌ | ✅ |

### 1.2 Notifications

| Event | To | Channel |
|---|---|---|
| Membership expires soon (7 days before, config value) | Customer | Email or SMS (customers have no in-app notifications today) |
| Earning moves from on hold to payable | Vendor | In-app (existing vendor notifications) |
| Vendor applied to join | Admin, Super Admin | In-app (existing permission-holder notifications) |
| Offer submitted for review | Admin, Super Admin | In-app |
| Offer approved, rejected or suspended (with reason) | Vendor | In-app |
| Other events | Not discussed | |

## 2. Features

| # | Feature | Spec | Release | Status |
|---|---|---|---|---|
| 1 | Plan catalog and compare | [plan-catalog](./plan-catalog/plan-catalog.md) | First | Specified |
| 2 | Membership purchase (plan, order, Razorpay, verify, order CONFIRMED) | [membership-purchase](./membership-purchase/membership-purchase.md) | First | Specified |
| 3 | My Membership (coupons, sessions, status, history, pick an offer, QR) | [my-membership](./my-membership/my-membership.md) | First | Specified |
| 4 | Vendor onboarding (introduction, apply, Admin program approval) | [vendor-onboarding](./vendor-onboarding/vendor-onboarding.md) | First | Draft |
| 5 | Vendor plan offers and offer review (vendor submits, Admin approves) | [vendor-plan-offers](./vendor-plan-offers/vendor-plan-offers.md) | First | Draft |
| 6 | Eligible offers, vendors and branches finder | [eligible-vendors](./eligible-vendors/eligible-vendors.md) | First | Draft |
| 7 | QR redeem (scan, checks, RESERVED, service starts, vendor marks finished) | [qr-redeem](./qr-redeem/qr-redeem.md) | First | Specified |
| 8 | Vendor earnings on hold, settlement per redemption | [vendor-earnings](./vendor-earnings/vendor-earnings.md) | First | Specified |
| 9 | Expiry (daily job, redeem-time check, reminders, breakage report) | [membership-expiry](./membership-expiry/membership-expiry.md) | First | Specified |
| 10 | Admin plan management and policies | `admin-plan-management` (spec not written) | Second | Not started |
| 11 | Admin dashboard, memberships and redemptions lists | `admin-membership-overview` (spec not written) | Second | Not started |
| 12 | Cancellation, refund, complaints and under-delivery handling | `membership-cancel-refund` (spec not written) | Second | Not started |

Related existing pages: deals, therapists, orders, checkout, vendor-portal (voucher scan, earnings), accounts (settlements, refunds). Reuse map and gaps: section 5.2.

Until features 10 to 12 ship, plans are seeded and managed by Super Admin through the database seed, and refunds use the existing admin refund flow.

## 3. Routing

| Item | Value |
|---|---|
| Public | `/membership`, `/membership/:planSlug`, `/membership/vendors?plan=&city=` (lists live offers grouped by vendor) |
| Buy | `/membership/:planSlug/checkout` |
| Customer | `/my-account/membership`, `/my-account/membership/:id` (optional `?offer=<offerId>` when coming from the finder) |
| Vendor | `/account/vendor-membership` (introduction, apply), `/account/vendor-membership/offers`, `/account/vendor-membership/redeem`, `/account/vendor-membership/earnings` |
| Admin | Vendor applications and offer review under `/account/memberships/*`. Exact routes and menu nodes are open. Offer review is first release |
| Access | Catalog, plan detail, finder: public. Checkout and My Membership: signed-in customer, own data only. Vendor routes: `vendor-portal.memberships`. Admin routes: `memberships.*` |
| Not logged in / wrong role / not found | `/sign-in?redirect=<url>` / 403 "You don't have access to this page." / 404 "Membership not found." |
| Unsaved changes | Route guard on the vendor offer form |
| SEO, deep links | `/membership` and `/membership/:planSlug` are indexable and prerendered (title, description, JSON-LD). Account, checkout and console routes are `noindex`. A QR opens the vendor redeem screen only when the vendor is signed in |
| Entry points | A Membership item in the My Account sidebar. Header, footer, home, deal pages: open |
| Purchase path | Direct Buy now. One plan per purchase. No cart |

## 4. API

All under `/api/v1`, Zod `.strict()`, registered in `src/openapi/registry.ts`. Details are in each feature spec.

| Purpose | Method | Path | Roles |
|---|---|---|---|
| List and read plans | GET | `/membership/plans`, `/membership/plans/:slug` | Public |
| Live offers, vendors and branches | GET | `/membership/vendors` | Public |
| Start a purchase (creates the order) | POST | `/membership/checkout` | Customer |
| Pay and verify | POST | Existing `/orders/me/:id/pay`, `/orders/me/:id/verify`, Razorpay webhook | Customer, public (signed) |
| My memberships and units | GET | `/membership/me`, `/membership/me/:id` | Customer |
| Short-lived QR for a unit, for a chosen live offer | POST | `/membership/me/:id/units/:unitId/qr` | Customer |
| Vendor applies to join | POST | `/membership/vendor/apply` | Vendor |
| Vendor lists own offers with review status | GET | `/membership/vendor/offers` | Vendor |
| Vendor creates, edits, switches on or off, submits or withdraws an offer | POST, PUT, PATCH | `/membership/vendor/offers`, `/membership/vendor/offers/:offerId`, `.../submit`, `.../withdraw` | Vendor |
| Admin lists offers for review | GET | `/membership/offers` | Admin, Super Admin (staff view) |
| Admin approves, rejects, suspends or re-activates an offer | PATCH | `/membership/offers/:id/status` | Admin, Super Admin |
| Verify a scanned QR (checks, RESERVED, service starts) | POST | `/membership/redeem/verify` | Vendor |
| Finish service (vendor updates status, no customer OTP) | POST | `/membership/redeem/:redemptionId/finish` | Vendor |
| Vendor earnings | GET | `/membership/vendor/earnings` | Vendor |
| Approve or reject a vendor, suspend | PATCH | `/membership/vendors/:id/status` | Admin, Super Admin |
| Daily expiry and reminders | POST | `/internal/jobs/membership-expiry` | Cron secret only |
| Admin plans, lists, dashboard, refunds, complaints | Various | Second release | Admin, Super Admin |

Notes:
- The vendor is always read from the logged-in user (`getVendorByOwnerUserId`). A vendor id from the browser is never trusted.
- Payment status changes only on a verified Razorpay signature or webhook, using the existing payment service.
- The redeem endpoints are idempotent (idempotency key on the redemption).
- Known issues to handle: the current checkout page and order flow assume a deal, therapist or product (and shipping), and the scan flow is bound to one vendor (section 5.2).

## 5. Data

### 5.1 Fields

Every value is entered by Super Admin as data. None is fixed in this spec or in code.

| Field | Required | Rule |
|---|---|---|
| Plan: tier | Yes | Diamond, Gold or Silver only. A customer benefit level, never a vendor attribute |
| Plan: model | Yes | Coupon or Session |
| Plan: name, price, validity, status | Yes | Values by business. Price in paise, validity in days |
| Plan benefit (Coupon) | Yes | Service and quantity per coupon |
| Plan benefit (Session) | Yes | Number of sessions, optional service restriction |
| Vendor participation | Yes | One record per vendor (not per plan): vendor, status (applied, approved, rejected, suspended), decided by, decided at. Matches vendor-onboarding. The earlier "vendor, plan, status" wording was inconsistent with it |
| Vendor offer | Yes | Plan, deal, covered service, branches, enabled flag, review status, reviewed by, reviewed at, reason. One offer is one plan plus one deal plus one service plus one or more branches |
| Customer membership | Yes | Customer, plan snapshot, order, status, start and end date |
| Unit | Yes | One row per coupon or session |
| Redemption | Yes | Unit, offer, vendor, branch, service, times, earning, settlement status |

### 5.2 Tables, reuse and gaps

| Table | New / existing | Holds |
|---|---|---|
| `MembershipPlan` | New | Plans |
| `MembershipPlanBenefit` | New | What a plan gives |
| `MembershipVendorParticipation` | New | Vendor program approval (one per vendor) |
| `MembershipOffer` | New | What a vendor offers under a plan, with review status |
| `CustomerMembership` | New | The purchase, with a plan snapshot (price and benefits frozen at purchase) |
| `MembershipUnit` | New | One row per coupon or session, with `qrNonceHash`, `qrExpiresAt` and the chosen offer for the current QR |
| `MembershipRedemption` | New | Append-only usage ledger, with the offer, the idempotency key and the earning |
| `Order`, `OrderItem` | Existing, change | New membership order type and plan reference |
| `Payment`, `Refund` | Existing, reuse | Razorpay payment and refund, unchanged |
| `MemberPayoutItem` | Existing, change | Nullable link to a redemption (today only to an entitlement) |
| `AuditLog`, `Notification` | Existing, reuse | Audit entries. Notification enums need new values |

Naming: nothing is called `Member…`. `Member` is the vendor business in the code.

| Existing piece | Gap | Change |
|---|---|---|
| `Order.type` (SERVICE, PRODUCT), `OrderItem` (one of deal, therapist, product) | No membership type | Add membership type and plan reference. Skip the cart (direct Buy now) |
| `PurchaseEntitlement` + `voucher.service.ts` | Bound to one vendor, needs an order item | Do not stretch it. Copy the pattern into `MembershipRedemption` and a membership redeem service |
| `lib/voucher.ts` codes (`DL`, `TH`, `PR`) | No membership prefix | Add a prefix or use random, non-sequential codes |
| `CompletionOtpChallenge` (never used) | Not wired | Not used for membership. No customer OTP |
| `Deal.status` (DRAFT, ACTIVE, INACTIVE, EXPIRED) | No approval status on a deal | Offer approval lives on `MembershipOffer`, not on the deal, so existing deal flows are unchanged |
| `MemberPayout`, `MemberPayoutItem`, `FinanceSettings` | Items link only to entitlements | Add the redemption link. Reuse hold and commission fields |
| `requireSuperAdmin` on payout release | Admin cannot release | Decide and change |
| `checkout.tsx` | Requires shipping details | Add a no-shipping membership variant (Buy now) |
| `refund.service.ts` | No refund idempotency key | Add one before membership refunds (feature 12) |
| `NotificationType`, `NotificationRecipientType` | No customer recipient, no membership or offer-review types | Extend enums, or email and SMS only for customers |
| `msd-menu.json`, `seed.ts`, `permission-matrix.ts` | No membership keys | Add menu nodes (including offer review), extra actions, grants. Add keys to `MATRIX_GOVERNED_MENU_KEYS` |
| `my-account-layout.tsx` `NAV_ITEMS` | No Membership entry | Add it |
| `internal-jobs.routes.ts` | One job only | Add the expiry job and a Railway cron entry |
| `reports.service.ts` | Orders only | Add membership queries (second release) |
| `PurchaseDispute` | Built for one-vendor entitlements | Not reused for membership complaints. Complaint handling is feature 12 |

### 5.3 Validation, sensitive data

- Every rule is checked in the app and again in the API.
- A plan must be active to be bought. Its price and benefits are frozen onto the purchase.
- **Redeem checks**, all re-checked at scan time and never trusted from the QR: (1) membership active and not expired, (2) vendor program status approved, (3) offer approved, switched on and live, and it belongs to the unit's own plan, (4) branch is one of the offer's branches, (5) covered service matches the unit and the offer, (6) unit available with remaining entitlement. The unit then moves to RESERVED by one atomic guarded update, so two scans cannot both succeed.
- The QR is short-lived and regenerated each time the customer opens it. Its length in minutes is a config value.
- No OTP is taken from the customer at any step.
- Money and limits come only from `membership-config` (to be written with feature 2).
- Card and UPI details stay with Razorpay. The vendor never sees the customer's phone or email. Plan changes, approvals, offer decisions, redemptions, adjustments and payouts are audit logged with old and new values.

## 6. Workflow and statuses

**Purchase (feature 2)**
1. The customer opens a plan and taps Buy.
2. The server creates the order (`PENDING_PAYMENT`) with a plan snapshot.
3. The customer pays through Razorpay.
4. After a verified payment the order becomes `CONFIRMED`. In the same transaction the membership becomes ACTIVE and the units are created. A repeated webhook creates nothing twice.

**Vendor onboarding and offers (features 4, 5)**
1. The vendor applies. Admin or Super Admin approves the vendor once (program approval). This makes no offer live.
2. The vendor creates offers as drafts, one per plan, deal, service and branch set, and submits them.
3. Admin or Super Admin reviews each offer: approve, or reject with a reason.
4. An approved offer that is switched on and live appears in the finder. Anything else never does.

**Customer use**
1. The customer opens My Membership or the finder, picks a live offer for their plan, and picks an available unit.
2. The customer opens a QR for that unit and offer. The vendor scans it.
3. The server runs the section 5.3 checks. The unit becomes RESERVED and the service starts at once. No customer OTP.
4. The vendor updates the status to finished. The redemption is recorded and the earning is on hold.
5. When the hold ends the earning becomes payable (feature 8).

**Expiry (feature 9):** a daily job marks memberships EXPIRED, and the same check runs at redeem time. The customer gets a reminder 7 days before expiry (`membership-config`, business may change it). Unused value at expiry is breakage, reported to Admin and never silently deleted.

**Vendor suspended or branch closed after purchase:** the customer is refunded for the affected unused units. The amount rule belongs to feature 12.

| Thing | Statuses |
|---|---|
| Order | `PENDING_PAYMENT`, `CONFIRMED` (existing) |
| Membership | ACTIVE, EXPIRED. No row exists before payment is verified |
| Unit | AVAILABLE, RESERVED, USED, EXPIRED |
| Vendor participation | APPLIED, APPROVED, REJECTED, SUSPENDED |
| Offer review | DRAFT, PENDING_REVIEW, APPROVED, REJECTED, SUSPENDED. Transitions in vendor-plan-offers |
| Earning | On hold, payable, paid (existing settlement statuses) |

A saved redemption is never edited. A correction is a separate adjustment row with a reason.

## 7. Errors

| Case | Message |
|---|---|
| Offline | "You're offline. Try again when you're back online." |
| Invalid input | Message under the field, plus a summary at the top |
| 403 | "You don't have access to this page." |
| 404 | "Membership not found." |
| 5xx or timeout | "Couldn't save. Try again." with Retry |
| Payment failed | "Payment failed. You haven't been charged. Try again." |
| Membership expired | "This membership has expired." |
| Unit used or reserved | "This coupon or session is no longer available." |
| Vendor not approved for the program | "This vendor doesn't accept this membership." |
| Offer not live: pending, rejected, suspended, switched off | "This offer isn't available." |
| Service or branch not covered | "This service isn't covered by the membership." |
| QR expired | "This QR has expired. Ask the customer to open it again." |

## 8. Rules

Must:
1. Online payment only. A membership is active only after payment is verified and the order is `CONFIRMED`.
2. Both models (Coupon, Session) under Diamond, Gold and Silver.
3. One customer account owns each membership.
4. Redeem runs the checks in section 5.3, with an atomic unit lock.
5. The vendor is paid per redemption, not at purchase.
6. A daily expiry job, with the same check at redeem time, and reminders before expiry.
7. Breakage (unused expired value) is reported, never silently deleted.
8. Every amount, quantity, validity and window comes from `membership-config`, never hard-coded.
9. Every plan change, approval, offer decision, redemption and payout is audit logged.
10. Mobile first, WCAG 2.2 AA, keyboard friendly.
11. Tiers describe customer benefits. No tier or grade is stored on a vendor.
12. Only live offers are shown to customers or accepted at scan. Program approval never approves an offer.

Must not:
1. Appointment slots or a booking calendar.
2. Transfer or sharing of a membership.
3. Paying the vendor at purchase.
4. Cash on delivery or any non-online payment.
5. The cart, or mixing a membership with deals or products in one order.
6. Trusting a vendor, customer, offer or unit id sent by the browser.
7. Showing the customer's phone or email to the vendor, or amounts across sides (vendor earning to customer, plan price to vendor).
8. Deleting or silently dropping unused expired value.
9. A second system for orders, payments, vendors or vouchers. Reuse the existing ones.
10. Showing a pending, rejected, suspended or draft offer to a customer, or its review reason.
11. A permanent Diamond, Gold or Silver grade on a vendor.

## 9. Every feature spec must answer

1. Which roles from section 1 can use it, and what does each see (1.1)?
2. Which new or changed routes does it add, and does it need `RequireAuth`, `RequirePermission` or `noindex`?
3. Which membership, unit, offer or redemption statuses does it change, and is the change atomic and idempotent?
4. Does it move money? Which `membership-config` keys does it read, and how are duplicates (webhook replay, double scan) prevented?
5. Which existing code does it reuse, and which gap from section 5.2 does it close?
6. Which notifications does it send, to whom, by which channel?
7. Which menu key, permission and audit entry does it add?
8. Which errors does it add, and does it handle offline, timeout and 409?
9. Does it work at 360 px and by keyboard, and does it need prerender or SEO?

## 10. Risks

| Risk | Mitigation |
|---|---|
| Double redemption (two scans at once) | One atomic guarded update to RESERVED, unique idempotency key on the redemption |
| Customer shares or screenshots the QR | Short-lived QR regenerated on open. No OTP, so short QR life and the audit trail are the controls |
| Vendor fakes redemptions to earn | Earning on hold, audit trail, review report, rate limits per vendor |
| Unused value becomes an unreported liability | Breakage is reported and never deleted |
| Refund after partial use | Pro-rata rule, decided in feature 12 (second release) |
| Webhook replay creates two memberships | Terminal-state guard, as in the existing payment service |
| A vendor is suspended after a customer bought | The customer is refunded for affected unused units. Use is at any vendor with a live offer, so the customer can also go elsewhere |
| Admin cannot release settlements in code today | Listed in the open questions |
| A vendor edits an approved offer or its deal to something cheaper | Edits that change what the customer gets send the offer back to review and hide it |
| Offer review backlog keeps good vendors hidden | Review turnaround and reviewer ownership are open |
| A vendor under-delivers a premium offer | Admin can suspend the offer or the vendor. Complaint handling is feature 12 |
| Offer review in the second release would leave no offer live | Offer review ships in the first release |

## 11. Decisions and open questions

### 11.1 Decided

| Topic | Decision | Date |
|---|---|---|
| Customer treatment | First release: every purchase creates a new membership. Renew and upgrade are open | 2026-12-17 |
| Use anywhere | A customer can go to any vendor and take the service benefit from the available deals of vendors that offer that service | 2026-12-17 |
| OTP | No OTP from the customer. The scan starts the service and the vendor updates the status when finished | 2026-12-17 |
| State before payment | No membership row exists until payment is verified. Validity starts at payment confirmation | 2026-12-17 |
| Reminder timing | 7 days before expiry, a config value the business may change | 2026-12-17 |
| Vendor suspended or branch closed | The customer is refunded for unused units. The amount rule is open | 2026-12-17 |
| Which vendors | A coupon can be used at any vendor offering that service | 2026-12-17 |

### 11.2 Open questions

This is the only list of open questions. Feature specs do not repeat them.

| # | Question | Feature |
|---|---|---|
| 1 | Prices, coupon and session counts, validity, and what differs between Diamond, Gold and Silver. None assumed | 1 |
| 2 | Which theme colour role each tier uses | 1 |
| 3 | Renewal, upgrade and repurchase | 2 |
| 4 | Header, footer and home entry points, and an "Included with membership" badge on deal, vendor and therapist pages | 1, 6 |
| 5 | Refund and cancellation rules, GST on a membership sale, pro-rata refund after partial use | 12 |
| 6 | Complaints and under-delivery: how a customer reports a used redemption, who reviews it, and the outcomes (suspend the offer or vendor, restore a unit, adjust an earning) | 12 |
| 7 | Purchase details: how long an unpaid order can be reused, invoice, wording and version of the terms, confirmation message content and channel, which `membership-config` keys are read | 2 |
| 8 | Vendor earning per redemption and platform commission, and whether they differ by tier or offer. The 1% in `PLANNING.md` D17 and the schema default of 10 are not assumed for membership | 8 |
| 9 | When and how the earning hold ends, dispute handling, the payout cycle for membership, the earnings export format, and who creates adjustment rows and where they are stored | 8 |
| 10 | Admin and Super Admin should both release settlements and approve refunds, but only Super Admin can release payouts today (`requireSuperAdmin`). Change it or keep it? | 8 |
| 11 | Offer review: who reviews, the criteria for "basic", "premium" and "luxury", review turnaround, and any limit on resubmitting a rejected offer | 5 |
| 12 | Which deal edits send linked offers back to review | 5 |
| 13 | How a plan's covered service matches a vendor deal (category, mapping or tag). Whether a vendor may offer at only some branches (this spec allows it), whether therapists are in scope, whether Admin may edit an offer on a vendor's behalf | 5 |
| 14 | Is the QR tied to the offer the customer picked (this spec), or generic with the vendor choosing the offer at scan? | 3, 7 |
| 15 | Warn on the plan page or checkout when the visitor's city has no live offers? May a higher-tier holder see lower-tier offers as information (this spec allows seeing, not using)? | 1, 6 |
| 16 | QR validity in minutes, the RESERVED timeout, what happens to RESERVED units when a membership expires, and the per-vendor rate limit values | 3, 7, 9 |
| 17 | Daily expiry job run time, breakage storage and report format, where the reminder-sent marker lives, the reminder channel and any other notification events (SMS needs the DLT templates, TASKS P10-43) | 9 |
| 18 | My Membership: how often the unit status is re-checked, history page size, how long expired memberships stay in the Expired tab, what "units left" shows for Coupon versus Session | 3 |
| 19 | Vendor onboarding: where the Admin applications list lives, when a rejected vendor may re-apply, any extra approval check (KYC), who can suspend (Admin and Super Admin, or Super Admin only) | 4 |
| 20 | Finder: one page for all plans (this spec) or one per plan, and whether the vendor card links to an existing vendor page | 6 |
| 21 | Repo rule says no new Markdown under `docs/msd/`. Update `docs/README.md`, `CLAUDE.md` and `docs/msd/README.md` to point at this folder? | Docs |

### 11.3 Suggestions (not requirements)

- Random, non-sequential codes and rate limits on the redeem endpoints. Existing voucher codes are sequential.
- Add MSD-specific page and feature templates in `.claude/templates`, because the current ones point at mera-driver.
- A daily breakage report for Admin, later in analytics.
- Store the accepted terms version on the order. Expire an unpaid membership order with the existing pending-order handling. Rate limit `POST /membership/checkout` per customer.
- A countdown on the open QR, and an end-date reminder note on memberships close to expiry. A RESERVED timeout so a scan that never finishes frees the unit.
- Plan catalog: `ItemList` and `Offer` JSON-LD, and an FAQ block with `FAQPage` data. Finder: `ItemList` JSON-LD on the base route, and the open-branch count on the card.
- Match a plan's covered service to a deal with an explicit service key stored on the deal. Warn a vendor before turning off or editing an offer while redemptions are reserved.
- Show the Admin reviewer the vendor's earlier decisions. Keep a decision history list on the vendor row for Support. Email the vendor on rejection as well as in-app.

## 12. Changelog

| Version | Date | Change |
|---|---|---|
| 1.8.0 | 2026-12-30 | Offer approval model: tiers are customer benefit levels, separate program and offer approval, live-offer visibility, offer-aware redeem. Participation record is per vendor. Open questions consolidated in section 11 |
| 1.7.1 | 2026-12-30 | Documentation cleanup only. Merged duplicate sections, split decisions from open questions. No requirement changed |
| 1.7.0 | 2026-12-24 | membership-expiry specified |
| 1.6.0 | 2026-12-24 | vendor-earnings specified |
| 1.5.0 | 2026-12-24 | qr-redeem specified |
| 1.4.0 | 2026-12-24 | plan-catalog specified |
| 1.3.0 | 2026-12-17 | my-membership specified |
| 1.2.0 | 2026-12-17 | membership-purchase specified |
| 1.1.0 | 2026-12-17 | Questions 9 and 10 answered, parts of 2, 6 and 7 answered, question 1 marked TBD |
| 1.0.0 | 2026-12-16 | First spec from /page guided questions. 12 features, direct Buy now, one row per unit, short-lived QR, 11 open questions |

The original description `membership-source.md` is not in the repository.
