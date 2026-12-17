---
feature: Application refund
slug: application-refund
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 1.2.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Application refund

Refunds the ₹500 application fee only after a payment problem or an authorized cancellation. Admin or Super Admin approve. The money goes back through Razorpay to the original method. A refund succeeds only when Razorpay confirms it. KYC ending `unapproved` (rejection or the 30-day timeout) never gives a refund.

| Where | Refund block on the driver dashboard and the driver profile view. Background job |
|---|---|
| Users | Driver (request, view own). Admin, Super Admin (request on behalf, decide). Support (read only) |
| Release | First |

## 1. Roles

| Role | Can do |
|---|---|
| Driver | Request own refund, view own |
| Admin, Super Admin | Request on behalf, approve or reject with a reason |
| Support | View, notified. No actions |
| DEO, Sales & Marketing, KYC, Customer, Contributor, Vendor, Company | ❌ |

Permissions (proposed): `driver.refund.request`, `driver.refund.decide`. Nobody edits or deletes a refund record.

Visibility:
- Amount, reason, status, decision and processing info: Driver (own), Admin, Super Admin, Support.
- Razorpay references: not shown to Support (Q3).
- Requester, approver, internal notes and audit: Admin and Super Admin only.

Notifications (Email + SMS):
- Requested, decided, initiated, processed or failed: Driver, Admin, Super Admin, Support (read only).
- Not initiated within 5 business days of approval: Admin and Super Admin.

## 2. Flow

1. **Eligibility:** a captured fee payment, and one of these 4 reasons:
   - duplicate payment
   - double deduction
   - technical failure with money deducted
   - authorized cancellation before activation
2. **Request:** by Driver, Admin or Super Admin. Needs a reason and the payment.
3. **Decide:** Admin or Super Admin approve or reject, with a reason.
4. **Initiate:** a Razorpay refund to the original method, within 5 business days of approval.
5. **Confirm:** a verified webhook sets `processed` or `failed`. Until then the status is `initiated`.
6. **Daily job:**
   - starts approved refunds
   - flags refunds past 5 business days
   - reconciles refunds still `initiated`

Not eligible:
- `unapproved` applications
- suspension or deactivation on its own
- any destination other than the original Razorpay method, including cash

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Request | POST | `/drivers/:driverId/refund-requests` |
| List (role filtered) | GET | `/drivers/:driverId/refund-requests` |
| Decide | POST | `/drivers/:driverId/refund-requests/:refundId/decision` |
| Razorpay refund events | POST | `/payments/webhook` (add `refund.processed`, `refund.failed`) |
| Daily job | POST | `/jobs/application-refund` (`CRON_SECRET`) |

Behaviour:
- **Requests:** idempotency key. Only one open request per payment.
- **Checks:** before accepting or approving, the API checks the payment at Razorpay (captured, amount, already refunded).
- **Decision:** `updated_at` check. A second decision gets 409.
- **Refund call:** uses an idempotency key. The amount comes from the server, never the browser.
- **Webhooks:** only a verified webhook sets the outcome. A duplicate is processed once.
- **Razorpay down:** the refund stays `approved` and the job retries.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Driver and payment | Yes | This driver's captured `DRIVER_APPLICATION_FEE` |
| Reason | Yes | `duplicate_payment`, `double_deduction`, `technical_failure_deducted`, `authorized_cancellation` |
| Note | No | No card or personal details |
| Requested by, at | Yes | |
| Status | Yes | `requested`, `approved`, `rejected`, `initiated`, `processed`, `failed` |
| Decision: by, at, reason, driver-visible reason | On decision | Reason required |
| Amount | Yes | From the payment. Never more than the unrefunded amount |
| Razorpay refund ID, initiated at, processed at, failure reason | When used | |
| Due date | Yes | Approval date + 5 business days |

Tables:
- `payment_refunds` (new)
- `PaymentIntent` (refunded amount)
- also `notifications` and `AuditLog`

Validation (Both = app + API):
- Reason value (Both)
- Payment ownership and capture (API)
- No other open refund (API)
- Amount limit (API)
- Decision roles (API)
- Decision reason (Both)

Sensitive: no card, UPI or bank details stored or shown. Every step is audit logged.

## 5. Errors

| Case | Message |
|---|---|
| Payment not found | "We couldn't find this payment." |
| Refund already in progress | "A refund for this payment is already in progress." |
| Not eligible | "This request isn't eligible for a refund." |
| Not allowed | "You don't have access to this action." |
| Decision conflict | "This request changed while you were reviewing it. Review the latest status." |
| Razorpay call failed | Staff: "Refund not started. It will be retried." Driver sees "Approved" |
| Not yet confirmed | "Your refund has been started. We'll confirm when your bank processes it." |
| Failed at Razorpay | "The refund could not be completed. Support will contact you." |
| Rejected | "Your refund request was not approved. <reason>" |

## 6. Rules

Must:
1. Only the 4 reasons. Admin or Super Admin approve.
2. Refund to the original Razorpay method only. Successful only after Razorpay confirms.
3. Idempotent request, decision, refund call and webhook.

Must not:
1. A refund for `unapproved`, suspension or deactivation.
2. Any KYC or account status change.
3. Approval guaranteed by raising a request.
4. Editing or deleting refund records.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | Each of the 4 reasons with a captured payment | Request accepted |
| 2 | `unapproved` application requests a refund | Not eligible |
| 3 | Account suspended or deactivated | No refund created |
| 4 | Another role requests or decides | 403 |
| 5 | Admin decides with a reason | Approved or rejected |
| 6 | Approved | Razorpay refund to the original method |
| 7 | 5 business days, not initiated | Admin and Super Admin flagged |
| 8 | Razorpay has not confirmed | Status `initiated` |
| 9 | Same webhook twice | Recorded once |
| 10 | Second request on the same payment | Blocked |
| 11 | Support opens a refund | Read only |
| 12 | Any step | Audit row. No status change |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 2 | May an Admin approve a request they raised? | 2026-12-09 |
| 3 | Should Support see the Razorpay reference? | 2026-12-09 |
| 5 | Which business-day calendar and timezone? | 2026-12-09 |
| 6 | What is an "authorized cancellation", and who authorizes it? (page Q27) | 2026-12-09 |
| 7 | Is initiation automatic on approval, or started by Admin? | 2026-12-09 |
| 8 | Partial refunds, or always the full amount? | 2026-12-09 |
| 9 | How is a payment confirmed manually by Admin (no Razorpay payment) refunded? | 2026-12-09 |
| 10 | Can the driver ask again after a rejection? | 2026-12-09 |
| 11 | Does a refund after cancellation stop activation? | 2026-12-09 |
| 12 | A driver pays cash or UPI twice. How is it returned? | 2026-12-11 |

Claude recommendations (proposed):
- The approver is not the requester.
- Daily Razorpay reconciliation.
- A simple driver timeline.
- Show Razorpay's status text.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-09 | First spec |
| 1.1.0 | 2026-12-11 | Fee before KYC. No refund on `unapproved` |
| 1.2.0 | 2026-12-11 | Condensed. Q4 closed (Email + SMS). No requirement changed |

Original description: [application-refund-source.md](application-refund-source.md)
