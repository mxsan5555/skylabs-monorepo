---
feature: Consent and application fee
slug: consent-and-fee
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 2.1.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Consent and application fee

The submit step. The driver accepts the terms, which say the fee is not refunded if KYC fails. Then the fee is paid: ₹500 for now, set in config. Submit stays disabled until consent and a confirmed payment exist.

| Where | `tab=submit`, after Preferences |
|---|---|
| Users | Driver (online). DEO, Sales & Marketing (offline, on behalf). Admin, Super Admin (confirm). Support, KYC (status only) |
| Release | First |

## 1. Roles

| Role | Can do | Notes |
|---|---|---|
| Driver | Accept consent, pay online | |
| DEO, Sales & Marketing | Record consent on behalf; take Razorpay, cash or UPI | Saved as "captured by". Sales & Marketing: own enrolments. Field cash: page Q6 |
| Admin, Super Admin | Same, plus confirm a payment (reason required) | |
| Support, KYC Validator | Payment status only | No reference |
| Customer, Contributor | ❌ | |

New permissions:
- `driver.payment.record_manual`: DEO, Sales & Marketing, Admin, Super Admin
- `driver.payment.confirm`: Admin, Super Admin

Visibility:
- Amount, method, reference and consent: Driver (own), DEO, Sales & Marketing (own enrolments), Admin, Super Admin.
- Manual confirmation details: Admin and Super Admin only.

Notifications (Email + SMS):
- Payment success or failure: Driver, Admin, Super Admin.
- Cash or UPI recorded: the Driver (receipt), Admin, Super Admin.

## 2. Flow

1. The step shows a summary of the tabs, the consent text (versioned), the amount and the payment status.
2. Consent:
   - Online: the driver ticks the box.
   - Offline: staff tick "The driver has read and accepted the terms".
   - Payment stays disabled until then.
3. Pay:
   - Razorpay checkout, or
   - staff record cash or UPI with a reference (UPI transaction ID or cash receipt number).
4. Confirm: by a verified webhook, or by Admin with a reason.
5. Submit (Driver) or Forward (staff) unlocks. See [kyc-status-tracking](../kyc-status-tracking/kyc-status-tracking.md).

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Record consent | POST | `/drivers/:driverId/consent` |
| Online payment (`DRIVER_APPLICATION_FEE`) | POST | `/drivers/:driverId/payments` |
| Cash or UPI | POST | `/drivers/:driverId/payments/manual` |
| Webhook | POST | `/payments/webhook` |
| Admin confirm | POST | `/drivers/:driverId/payments/:paymentId/confirm` |

Behaviour:
- Pay is disabled after the first click, plus an idempotency key. There are never two orders.
- A slow response shows Pending or Processing. Nothing is retried blindly.
- A duplicate or late webhook is processed once.
- A manual payment is blocked while an online order is pending.
- A second payment after one is confirmed is blocked.
- Admin confirm and the webhook both check `updated_at`. The later one gets 409.
- The amount is set on the server and saved on each payment.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Consent: accepted, text version, accepted by, captured by, channel, time | Yes | Before payment |
| Amount | Yes | Server config |
| Method | Yes | `razorpay`, `cash`, `upi` |
| Status | Yes | `pending`, `processing`, `paid`, `failed`, `cancelled` |
| Reference | Yes | Razorpay ID, UPI transaction ID (12 digits) or cash receipt number |
| Recorded by, time | Yes | |
| Manual confirmation: by, time, reason | When used | Reason required |

Tables:
- `PaymentIntent` (add purpose, method, amount, reference, recorded by, confirmation columns)
- `driver_consents` (new)
- `AuditLog`

Validation (Both = app + API):
- Consent before payment (Both)
- One confirmed fee per application (API)
- One open online order (API)
- Manual payment needs a method and a reference (Both)
- Webhook signature (API)
- Confirm reason (Both)
- Submit needs consent and `paid` (API)

Sensitive:
- Payment references are hidden from Support and KYC.
- Nothing is kept in browser storage.
- Everything is audit logged.

## 5. Errors

| Case | Message |
|---|---|
| No consent | "Accept the terms to continue." |
| Processing | "Your payment is being processed. Check back in a few minutes." |
| Already paid | "Application fee already paid." |
| Failed | "Payment didn't go through. No money was taken. Try again." |
| Deducted, not confirmed | "We haven't received your payment confirmation yet. If money was deducted, please don't pay again. We'll confirm it shortly, or contact Support with your payment reference." |
| No reference | "Enter the UPI transaction ID or the cash receipt number." |
| Online order pending | "An online payment is in progress for this driver." |
| Confirm conflict | "This payment changed while you were confirming. Review the latest status." |

## 6. Rules

Must:
1. Consent before payment, recording who accepted and who captured it.
2. The consent text states the fee and the no-refund rule.
3. One confirmed fee per application. Idempotent orders and webhooks.

Must not:
1. Payment status set by the browser.
2. A refund when KYC ends `unapproved`.
3. Payment links, credentials or partial payments.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | No consent | Payment controls disabled |
| 2 | Pay clicked twice | One order |
| 3 | Same webhook twice | Recorded once |
| 4 | Cash without a receipt number | Blocked |
| 5 | Already paid, staff record another | Blocked |
| 6 | No confirmed payment | Submit and Forward disabled |
| 7 | Admin confirms without a reason | Blocked |
| 8 | Support views the payment | Status only |
| 9 | Staff capture consent | Driver shown as accepting, staff as capturing |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 5 | When does a pending payment count as stuck? | 2026-12-08 |
| 7 | Who writes the consent text, and is it versioned? (page Q5) | 2026-12-08 |
| 8 | Can the existing payments code carry a purpose and a method? | 2026-12-08 |
| 10 | Who verifies cash taken by Sales & Marketing? (page Q6) | 2026-12-11 |

Claude recommendations (proposed):
- A job that settles stuck orders with Razorpay.
- A daily cash reconciliation by Admin.
- An SMS receipt for cash and UPI.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-08 | First spec (fee after KYC through a link) |
| 2.0.0 | 2026-12-11 | Fee and consent before submit. Staff cash and UPI. Link and credentials removed |
| 2.1.0 | 2026-12-11 | Condensed. No requirement changed |

Original description: [consent-and-fee-source.md](consent-and-fee-source.md)
