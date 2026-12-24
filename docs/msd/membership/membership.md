---
page: Membership
slug: membership
app: msd (React 19 + Vite) + msd-api (Express, Prisma, PostgreSQL)
status: Draft
version: 1.7.0
updated: 2026-12-24
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Membership

A customer buys a Diamond, Gold or Silver membership once and pays the platform. They then use it at many participating vendors and branches, over time, from that one purchase. A vendor earns only when a coupon or session is used, not at purchase.

| Users | Customer, Vendor. Super Admin, Admin (manage, approve, settle). Marketing, Sales, Support (limited view) |
|---|---|
| Labels | "Membership", "My Membership", "Membership program" (vendor). The vendor business is always "Vendor", never "Member" |
| Stack | React 19 + Vite (`msd`), Express + Prisma + Zod + PostgreSQL (`msd-api`), Razorpay (existing), Railway cron (existing internal jobs) |
| Release | First: features 1 to 9. Second: features 10 to 12 |

How it differs from a normal purchase:

| Normal deal | Membership |
|---|---|
| Customer pays vendor A, uses at vendor A | Customer pays the platform, uses at vendors A, B, C |
| Vendor is paid for the sale | Vendor earns only when a unit is used |
| One purchase, one use | One purchase, many uses over time |

Two purchase models:
- **Coupon:** the customer gets coupons for specific services.
- **Session:** the customer gets a fixed number of sessions to use at eligible vendors.

Fixed rules: three tiers only (Diamond, Gold, Silver). A membership belongs to one customer account and is not transferable. Purchase is online payment only. Use is walk in, scan, serve, with no appointment slots. The vendor is paid per redemption.

Use is "anywhere": once a customer buys a membership, they can go to any approved vendor that offers the covered service (from the vendor's available deals) and take the benefit there. A coupon or session is not tied to the vendor where the customer first looks.

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Only page-specific rules here. Permissions follow the `menuKey:action` model (`CLAUDE.md`, "Auth & roles").

| Role | View | Create | Edit | Delete | Export | Status |
|---|---|---|---|---|---|---|
| Customer | Own memberships, units, history | Buy (own account only) | ❌ | ❌ | Own history | ❌ |
| Vendor | Intro, own offers, own redemptions and earnings | Apply to join, choose plans and services | Own offers | ❌ | Own earnings | ❌ |
| Super Admin | ✅ | ✅ | ✅ | Plans with no sales only | ✅ | ✅ |
| Admin | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ (approve or reject vendor, suspend) |
| Marketing | Plans and sales numbers | ❌ | Plan copy and promotion only | ❌ | ❌ | ❌ |
| Sales | ✅ (view) | ❌ | ❌ | ❌ | ❌ | ❌ |
| Support | ✅ (view) | ❌ | ❌ | ❌ | ❌ | ❌ |

- Plans with no sales only: a plan nobody has bought can be deleted. Once sold it can only be switched off, so existing holders keep their benefits.
- Plan copy and promotion only: description, banner text and promotion labels. Not price, quantities, validity or eligibility.
- Marketing sees sales numbers, never customer personal details.
- Any vendor can apply. Admin or Super Admin approves or rejects.
- Admin and Super Admin can both approve refunds and release settlements. The code today allows only Super Admin to release payouts (`requireSuperAdmin`), so this is a gap (open question 5).
- No role edits a saved redemption. Corrections are separate adjustment rows.

### 1.1 Visibility

| Data | Customer | Vendor | Marketing | Sales, Support | Admin, Super Admin |
|---|---|---|---|---|---|
| Plans, benefits, tiers | ✅ | ✅ (own offers) | ✅ | ✅ | ✅ |
| Customer name, tier, unit being redeemed | Own | ✅ (at redeem only) | ❌ | ✅ | ✅ |
| Customer phone, email | Own | ❌ | ❌ | ✅ | ✅ |
| Plan price paid | Own | ❌ | Totals only | ✅ | ✅ |
| Vendor earning per redemption | ❌ | Own | ❌ | View | ✅ |
| Unit status and history | Own | Own redemptions | ❌ | ✅ | ✅ |
| Breakage report | ❌ | ❌ | ❌ | ❌ | ✅ |

### 1.2 Notifications

| Event | To | Channel |
|---|---|---|
| Membership expires soon (7 days before expiry, config value) | Customer | Email or SMS (customers have no in-app notifications today) |
| Earning moves from on hold to payable | Vendor | In-app (existing vendor notifications) |
| Vendor applied to join | Admin, Super Admin | In-app (existing permission-holder notifications) |
| Other events | Not discussed | Open question 7 |

## 2. Features

| # | Feature | Spec | Release | Status |
|---|---|---|---|---|
| 1 | Plan catalog and compare (Diamond, Gold, Silver; Coupon and Session) | [plan-catalog](./plan-catalog/plan-catalog.md) | First | Specified |
| 2 | Membership purchase: choose plan, apply, order, Razorpay, verify, order CONFIRMED | [membership-purchase](./membership-purchase/membership-purchase.md) | First | Specified |
| 3 | My Membership: coupons and sessions, status, history | [my-membership](./my-membership/my-membership.md) | First | Specified |
| 4 | Vendor onboarding: introduction, apply, Admin approval | [vendor-onboarding](./vendor-onboarding/vendor-onboarding.md) | First | Not started |
| 5 | Vendor plan offers: which deals and services are offered under membership | [vendor-plan-offers](./vendor-plan-offers/vendor-plan-offers.md) | First | Not started |
| 6 | Eligible vendors and branches finder | [eligible-vendors](./eligible-vendors/eligible-vendors.md) | First | Not started |
| 7 | QR redeem: scan, checks, RESERVED and service starts, vendor marks finished | [qr-redeem](./qr-redeem/qr-redeem.md) | First | Specified |
| 8 | Vendor earnings on hold and settlement per redemption | [vendor-earnings](./vendor-earnings/vendor-earnings.md) | First | Specified |
| 9 | Expiry: daily job, check at redeem time, reminders, breakage report | [membership-expiry](./membership-expiry/membership-expiry.md) | First | Specified |
| 10 | Admin plan management and policies | [admin-plan-management](./admin-plan-management/admin-plan-management.md) | Second | Not started |
| 11 | Admin dashboard, memberships and redemptions lists | [admin-membership-overview](./admin-membership-overview/admin-membership-overview.md) | Second | Not started |
| 12 | Cancellation and refund | [membership-cancel-refund](./membership-cancel-refund/membership-cancel-refund.md) | Second | Not started |

Related pages: the existing deals, therapists, orders, checkout, vendor-portal (voucher scan, earnings) and accounts (settlements, refunds) pages. Reuse map and gaps: section 5.2.

Until features 10 to 12 ship, plans are seeded and managed by Super Admin through the database seed, and refunds use the existing admin refund flow.

## 3. Routing

| Item | Value |
|---|---|
| Routes | Public: `/membership`, `/membership/:planSlug`, `/membership/vendors?plan=&city=`. Buy: `/membership/:planSlug/checkout`. Customer: `/my-account/membership`, `/my-account/membership/:id`. Vendor: `/account/vendor-membership` (introduction, apply, offers), `/account/vendor-membership/redeem`, `/account/vendor-membership/earnings`. Admin (second release): `/account/memberships/*` |
| Access | Catalog, plan detail, vendors finder: public. Checkout and My Membership: signed-in customer, own data only. Vendor routes: `vendor-portal.memberships` permission. Admin routes: `memberships.*` permissions |
| Not logged in / wrong role / not found | `/sign-in?redirect=<url>` / 403 "You don't have access to this page." / 404 "Membership not found." |
| Unsaved changes | Route guard on the vendor offers form |
| SEO, deep links | `/membership` and `/membership/:planSlug` are indexable and prerendered (title, description, JSON-LD). Account, checkout and console routes are `noindex`. A QR opens the vendor redeem screen only when the vendor is signed in |
| Entry points | My Account menu (a Membership item in the customer sidebar). Header, footer, home and deal pages: which of these to add is still open (question 2) |
| Purchase path | Direct Buy now. One plan per purchase. No cart |

## 4. API

All under `/api/v1`, Zod `.strict()` validation, registered in `src/openapi/registry.ts`. Details live in each feature spec.

| Purpose | Method | Path | Roles |
|---|---|---|---|
| List and read plans | GET | `/membership/plans`, `/membership/plans/:slug` | Public |
| Eligible vendors and branches | GET | `/membership/vendors` | Public |
| Start a purchase (creates the order) | POST | `/membership/checkout` | Customer |
| Pay and verify | POST | Existing `/orders/me/:id/pay`, `/orders/me/:id/verify`, Razorpay webhook | Customer, public (signed) |
| My memberships and units | GET | `/membership/me`, `/membership/me/:id` | Customer |
| Short-lived QR for a unit | POST | `/membership/me/:id/units/:unitId/qr` | Customer |
| Vendor applies to join | POST | `/membership/vendor/apply` | Vendor |
| Vendor sets offers | PUT | `/membership/vendor/offers` | Vendor |
| Verify a scanned QR (runs the checks, sets RESERVED and starts the service) | POST | `/membership/redeem/verify` | Vendor |
| Finish service (vendor updates the status, no customer OTP) | POST | `/membership/redeem/:redemptionId/finish` | Vendor |
| Vendor earnings | GET | `/membership/vendor/earnings` | Vendor |
| Approve or reject a vendor, suspend | PATCH | `/membership/vendors/:id/status` | Admin, Super Admin |
| Daily expiry and reminders | POST | `/internal/jobs/membership-expiry` | Cron secret only |
| Admin plans, lists, dashboard, refunds | Various | Second release | Admin, Super Admin |

Notes:
- The vendor is always read from the logged-in user (`getVendorByOwnerUserId`). A vendor id from the browser is never trusted.
- Payment status changes only on a verified Razorpay signature or webhook, using the existing payment service.
- The redeem endpoints are idempotent (idempotency key on the redemption).
- Known issues to handle: the current checkout page and order flow assume a deal, therapist or product (and shipping), and the scan flow is bound to one vendor (section 5.2).

## 5. Data

### 5.1 Fields

Every value below is entered by Super Admin as data. None is fixed in this spec or in code.

| Field | Required | Rule |
|---|---|---|
| Plan: tier | Yes | Diamond, Gold or Silver only |
| Plan: model | Yes | Coupon or Session |
| Plan: name, price, validity, status | Yes | Values by business (open question 3). Price in paise, validity in days |
| Plan benefit (Coupon) | Yes | Service and quantity per coupon |
| Plan benefit (Session) | Yes | Number of sessions, optional service restriction |
| Vendor participation | Yes | Vendor, plan, status (applied, approved, rejected, suspended), decided by, decided at |
| Vendor offer | Yes | Deals, services and branches the vendor accepts under a plan. A coupon or session can be used at any approved vendor that offers the covered service |
| Customer membership | Yes | Customer, plan snapshot, order, status, start and end date |
| Unit | Yes | One row per coupon or session |
| Redemption | Yes | Unit, vendor, branch, service, times, earning, settlement status |

### 5.2 Tables

| Table | New / existing | Holds |
|---|---|---|
| `MembershipPlan` | New | Plans |
| `MembershipPlanBenefit` | New | What a plan gives |
| `MembershipVendorParticipation` | New | Vendor opt-in and approval |
| `MembershipOffer` | New | What a vendor offers under a plan |
| `CustomerMembership` | New | The purchase, with a plan snapshot (price and benefits frozen at purchase) |
| `MembershipUnit` | New | One row per coupon or session, with `qrNonceHash` and `qrExpiresAt` for the current QR |
| `MembershipRedemption` | New | Append-only usage ledger, with the idempotency key and the earning |
| `Order`, `OrderItem` | Existing, change | New membership order type and plan reference |
| `Payment`, `Refund` | Existing, reuse | Razorpay payment and refund, unchanged |
| `MemberPayoutItem` | Existing, change | Nullable link to a redemption (today it links only to an entitlement) |
| `AuditLog`, `Notification` | Existing, reuse | Audit entries. Notification enums need new values |

Naming: nothing is called `Member…`. `Member` is the vendor business in the code.

Reuse and gaps (existing piece, gap, change):

| Existing piece | Gap | Change |
|---|---|---|
| `Order.type` (SERVICE, PRODUCT), `OrderItem` (one of deal, therapist, product) | No membership type | Add membership type and plan reference. Skip the cart (direct Buy now) |
| `PurchaseEntitlement` + `voucher.service.ts` | Bound to one vendor, needs an order item | Do not stretch it. Copy the pattern into `MembershipRedemption` and a membership redeem service |
| `lib/voucher.ts` codes (`DL`, `TH`, `PR`) | No membership prefix | Add a prefix or use random, non-sequential codes |
| `CompletionOtpChallenge` (never used) | Not wired | Not used for membership. No OTP is taken from the customer (question 6). The scan starts the service and the vendor marks it finished |
| `MemberPayout`, `MemberPayoutItem`, `FinanceSettings` | Payout items link only to entitlements | Add the redemption link. Reuse hold and commission fields |
| `requireSuperAdmin` on payout release | Admin cannot release | Decide and change (open question 5) |
| `checkout.tsx` | Requires shipping details | Add a no-shipping membership variant (Buy now) |
| `refund.service.ts` | No refund idempotency key | Add one before membership refunds (feature 12) |
| `NotificationType`, `NotificationRecipientType` | No customer recipient, no membership types | Extend enums, or email and SMS only for customers |
| `msd-menu.json`, `seed.ts`, `permission-matrix.ts` | No membership keys | Add menu nodes, extra actions, grants. Add keys to `MATRIX_GOVERNED_MENU_KEYS` |
| `my-account-layout.tsx` `NAV_ITEMS` | No Membership entry | Add it |
| `internal-jobs.routes.ts` | One job only | Add the expiry job and a Railway cron entry |
| `reports.service.ts` | Orders only | Add membership queries (second release) |

### 5.3 Validation, sensitive data, storage

- Every rule is checked in the app and again in the API.
- A plan must be active to be bought. The plan's price and benefits are frozen onto the purchase.
- One account owns a membership. It is never transferable.
- Redeem checks run in this order: membership active, not expired, vendor approved for the plan, service eligible, unit available. The unit is set to RESERVED by one atomic guarded update, so two scans cannot both succeed.
- The QR is short-lived and regenerated each time the customer opens it. The length in minutes is a config value (still open, question 6).
- No OTP is taken from the customer at any step.
- Money and limits come only from `membership-config` (to be written with feature 2).
- Sensitive data: card and UPI details stay with Razorpay. The vendor never sees the customer's phone or email. Plan changes, approvals, redemptions, adjustments and payouts are audit logged with old and new values.

## 6. Workflow and status rules

**Customer purchase (feature 2):**
1. The customer opens a plan and taps Buy.
2. The server creates the order (`PENDING_PAYMENT`) with a plan snapshot.
3. The customer pays through Razorpay.
4. After a verified payment, the order becomes `CONFIRMED`. In the same transaction the membership becomes ACTIVE and the units are created. A repeated webhook creates nothing twice.
5. Old versus new customer treatment (renewal, upgrade) is not decided (open question 1).

**Vendor onboarding (features 4 and 5):** membership introduction, apply, Admin or Super Admin approves, the vendor chooses which plans, deals and services it offers, and it then appears in the finder.

**Redeem (feature 7):**
1. The customer opens the QR for a unit.
2. The vendor scans it.
3. The server checks: active and not expired, vendor approved for this plan, service eligible (the vendor offers the covered service, at any vendor, not only one named vendor), unit available.
4. The unit becomes RESERVED and the service starts at once. The customer gives no OTP.
5. The service finishes. The vendor updates the status to finished. The redemption is recorded and the vendor earning is on hold.
6. When the hold ends, the earning becomes payable (settlement, feature 8).

**Expiry (feature 9):** a daily job marks memberships EXPIRED. The same check runs at redeem time. The customer gets a reminder 7 days before expiry (a `membership-config` value, to be reviewed after the business team discusses it). Unused value at expiry is breakage. It is reported to Admin and never silently deleted.

**Vendor suspended or branch closed after purchase (question 9):** the customer is refunded for the affected unused units. The amount rule belongs to feature 12 and question 8.

Statuses:

| Thing | Statuses |
|---|---|
| Order | `PENDING_PAYMENT`, `CONFIRMED` (existing) |
| Membership | ACTIVE, EXPIRED. A pending state before payment is verified is derived (open question 6) |
| Unit | AVAILABLE, RESERVED, USED, EXPIRED |
| Vendor participation | Applied, approved, rejected, suspended *(derived)* |
| Earning | On hold, payable, paid (reuses the existing settlement statuses) |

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
| Vendor not approved for the plan | "This vendor doesn't accept this membership." |
| Service not eligible | "This service isn't covered by the membership." |
| QR expired | "This QR has expired. Ask the customer to open it again." |

## 8. Rules

Must:
1. Online payment only. A membership is active only after the payment is verified and the order is `CONFIRMED`.
2. Both models, Coupon and Session, under Diamond, Gold and Silver.
3. One customer account owns each membership.
4. Redeem runs in the order in section 6, and the unit is locked atomically.
5. The vendor is paid per redemption, not at purchase.
6. A daily expiry job, with the same check at redeem time.
7. Reminders before expiry.
8. Breakage (unused expired value) is reported and never silently deleted.
9. Every amount, quantity, validity and window comes from `membership-config`, never hard-coded.
10. Every plan change, approval, redemption and payout is audit logged.
11. Mobile first, WCAG 2.2 AA, keyboard friendly.

Must not:
1. Appointment slots or a booking calendar.
2. Transferring or sharing a membership.
3. Paying the vendor at purchase.
4. Cash on delivery or any non-online payment.
5. Using the cart, or mixing a membership with deals or products in one order.
6. Trusting a vendor or customer id sent by the browser.
7. Showing the customer's phone or email to the vendor, or amounts across sides (vendor earning to customer, plan price to vendor).
8. Deleting or silently dropping unused expired value.
9. A second system for orders, payments, vendors or vouchers. The existing ones are reused.

## 9. Every feature spec must answer

1. Which roles from the section 1 matrix can use this feature, and what does each see (1.1)?
2. Which new or changed routes does it add, and does it need `RequireAuth`, `RequirePermission` or `noindex`?
3. Which membership, unit or redemption statuses does it change, and is the change atomic and idempotent?
4. Does it move money? Which `membership-config` keys does it read, and how are duplicates (webhook replay, double scan) prevented?
5. Which existing code does it reuse, and which gap from section 5.2 does it close?
6. Which notifications does it send, to whom, and by which channel?
7. Which menu key, permission and audit entry does it add?
8. Which errors does it add, and does it handle offline, timeout and 409?
9. Does it work at 360 px and by keyboard, and does it need prerender or SEO?

## 10. Risks

| Risk | Mitigation |
|---|---|
| Double redemption (two scans at once) | One atomic guarded update to RESERVED, unique idempotency key on the redemption |
| Customer shares or screenshots the QR | Short-lived QR regenerated on open. No OTP is used (question 6), so the short QR life and the audit trail are the controls |
| Vendor fakes redemptions to earn | Earning on hold, an audit trail and a review report. Rate limits per vendor |
| Unused value becomes an unreported liability | Breakage is reported and never deleted |
| Refund after partial use | Pro-rata rule, decided in feature 12 (second release) |
| Webhook replay creates two memberships | Terminal-state guard, as in the existing payment service |
| A vendor is suspended after a customer bought | The customer is refunded for the affected unused units (question 9). Because use is at any vendor offering the service, the customer can also go to another vendor |
| Admin cannot release settlements in code today | Open question 5 |

## 11. Open questions

| # | Question | Raised | Status |
|---|---|---|---|
| 1 | Old versus new customer treatment (renewal, upgrade, repurchase) | 2026-12-16 | First release (decided 2026-12-17): every purchase creates a new membership. Renew and upgrade remain TBD by business |
| 2 | "Association at anywhere" | 2026-12-16 | Meaning answered 2026-12-17: once a customer buys a membership, they can go to any vendor and take the service benefit from the available deals of vendors that offer that service. Still open: whether to add header, footer, home and an "included with membership" badge on deal, vendor and therapist pages |
| 3 | Prices, coupon and session counts, validity and what differs between Diamond, Gold and Silver. Business to confirm. None assumed | 2026-12-16 | Open |
| 4 | Vendor earning per redemption and the platform commission. Docs say 1% (`PLANNING.md` D17), the schema default is 10 | 2026-12-16 | Open |
| 5 | Admin and Super Admin can both release settlements and approve refunds. Today only Super Admin can release payouts. Change the code, or keep it? | 2026-12-16 | Open |
| 6 | QR validity in minutes, the RESERVED timeout if a service never finishes, whether OTP is needed at finish, and the unit and membership state before payment is verified | 2026-12-16 | OTP answered 2026-12-17: no OTP is taken from the customer. The scan starts the service and the vendor updates the status when finished. State before payment answered 2026-12-17: no membership row exists until the payment is verified, and validity starts at payment confirmation. Still open: QR minutes, RESERVED timeout |
| 7 | Reminder timing before expiry and the other notification events and channels (customers have no in-app notifications) | 2026-12-16 | Timing answered 2026-12-17: 7 days before expiry, a config value the business team may change. Still open: other events and channels |
| 8 | Refund and cancellation rules (feature 12) and GST on a membership sale | 2026-12-16 | Open |
| 9 | What happens to unused units if a vendor is suspended or a branch closes after purchase? | 2026-12-16 | Answered 2026-12-17: the customer is refunded. Amount rule falls under question 8 |
| 10 | Can a coupon be used at any vendor offering that service, or only at vendors the plan names? | 2026-12-16 | Answered 2026-12-17: at any vendor offering that service |
| 11 | Repo rule says no new Markdown under `docs/msd/`. Update `docs/README.md`, `CLAUDE.md` and `docs/msd/README.md` to point at this folder? | 2026-12-16 | Open |

Claude recommendations (not requirements until accepted):
1. Store a plan snapshot on every purchase so later price or benefit edits never change what a customer bought.
2. Use random, non-sequential codes and rate limits on the redeem endpoints. The existing voucher codes are sequential.
3. Fix the missing refund idempotency key before any membership refund ships.
4. Add a daily breakage report for Admin, and keep it in the analytics later.
5. Add MSD-specific page and feature templates in `.claude/templates`, because the current ones point at mera-driver.
6. Show an "Included with membership" badge on eligible deals once the entry points in open question 2 are decided.
7. With no OTP, rely on a short QR life, per-vendor rate limits and the vendor review report. Add a RESERVED timeout so a scan that never finishes frees the unit (question 6).

## 12. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-16 | First spec from /page guided questions. 12 features (1 to 9 first release), direct Buy now, one row per unit, short-lived QR, 11 open questions |
| 1.7.0 | 2026-12-24 | Feature membership-expiry specified: daily idempotent batched job, same expiry function at redeem, one reminder 7 days before expiry, breakage recorded and reported to Admin only, RESERVED handling and report format left open |
| 1.6.0 | 2026-12-24 | Feature vendor-earnings specified: on hold to payable lifecycle, vendor-only earnings screen, one payable notice, existing payout flow and `requireSuperAdmin` unchanged (gap kept open), separate adjustment rows |
| 1.5.0 | 2026-12-24 | Feature qr-redeem specified: approved vendor owner only, opaque QR, atomic lock, idempotent verify and finish, no customer notification, earning recorded on hold |
| 1.4.0 | 2026-12-24 | Feature plan-catalog specified: one model at a time with a switch in the URL, default model from `membership-config`, Buy now stays for holders of an active plan |
| 1.3.0 | 2026-12-17 | Feature my-membership specified: customer-only screens, Active and Expired tabs, QR fields on `MembershipUnit`, only the latest QR valid, no export in the first release |
| 1.2.0 | 2026-12-17 | Feature membership-purchase specified: every purchase is a new membership, validity starts at payment confirmation, no membership row before verified payment |
| 1.1.0 | 2026-12-17 | Answered questions 9 and 10, and parts of 2, 6 and 7: use at any vendor offering the service, no customer OTP (scan starts the service, vendor marks finished), reminder 7 days before expiry (config), refund for unused units if a vendor is suspended. Question 1 marked TBD |

Original description: [membership-source.md](membership-source.md)
