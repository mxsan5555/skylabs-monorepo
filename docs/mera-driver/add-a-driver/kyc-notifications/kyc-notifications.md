---
feature: KYC notifications (shared service)
slug: kyc-notifications
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 1.2.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# KYC notifications

One shared service that queues, sends, retries and logs Email and SMS for every feature. Each feature still owns its events and recipients; this service owns delivery only. It has 2 admin screens: Delivery Log and Template Manager (English and Hindi). In-app comes later.

| Where | Shared service. Screens: `/notifications/log`, `/notifications/templates` |
|---|---|
| Users | Admin, Super Admin (log, retry, templates). Support (read-only log). Everyone else only receives |
| Release | First (Email + SMS). In-app later |

## 1. Roles

| Role | Can do |
|---|---|
| Admin, Super Admin | View log, retry failed rows, create and edit templates |
| Support | View log (read only) |
| Others | Receive only |

Permissions (proposed):
- `notification.log.view`
- `notification.log.retry`
- `notification.template.manage`

Nobody deletes a template or a log row.

Visibility in the log:
- **All three roles see:** event, channel, status, times, attempts, masked recipient, safe failure reason, and the content with sensitive values redacted.
- **Templates:** Admin and Super Admin only (Support: Q6).
- **Provider credentials:** deployment config only.

Who triggers what:

| Events | Owner |
|---|---|
| Submit, intake, forward, assignment, `changes_requested`, `unapproved`, resubmit, approved | kyc-status-tracking |
| Payment result, cash or UPI recorded | consent-and-fee |
| Change request raised or decided | profile-change-requests |
| Account status changes | driver-activation |
| Preferences changed | job-preferences |
| Missing document reminders | missing-document-reminders |
| Expiry notice, expiry day, grace reminders, expiry suspension, replacement approved | document-expiry |
| Refund events | application-refund |

## 2. Flow

1. A feature calls `NotificationService.send()` with the event key, recipient, variables and an idempotency key.
2. The service picks the template for the event, channel and language. Hindi falls back to English.
3. It merges the variables and queues the message.
4. It sends through the configured provider. Each channel and each recipient is its own row.
5. It tracks status, attempts, the provider ID and response, and the failure reason.
6. Automatic retries follow the configured attempts and wait times. A sent channel is never resent.
7. In the Delivery Log, Admin can retry a failed row.
8. In the Template Manager, Admin edits English and Hindi templates with variables.

SMS: each template carries its DLT template ID and uses a registered sender ID.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Log list (filters, paging) | GET | `/notifications` |
| Log detail | GET | `/notifications/:notificationId` |
| Retry a failed row | POST | `/notifications/:notificationId/retry` |
| Templates: list, create, update, preview | GET, POST, PUT, POST | `/notification-templates`, `/notification-templates/:templateId`, `/notification-templates/:templateId/preview` |
| Outbox job | POST | `/jobs/notifications` (`CRON_SECRET`) |
| Provider receipts (proposed) | POST | `/notifications/provider-webhook/:provider` (signed) |
| Internal send | n/a | `NotificationService.send()` |

Behaviour:
- **Idempotency:** the key is event + business reference + recipient + channel + cycle. A repeat returns the original row.
- **Channels:** Email and SMS are independent. One failing never blocks the other.
- **Retries:**
  - Manual retry only on a `failed` row. A sent row gets 409.
  - Retries and template saves check `updated_at` (409).
- **Isolation:** a failure never changes any business status.
- **Missing contact:** the row is `skipped` or `failed`. The other channel continues.
- **Log:** paged on the server, newest first. Filters live in the URL: `status`, `channel`, `event`, `driverId`, `from`, `to`, `page`.
- **Template editor:** warns about unsaved changes.
- **Providers:** set in deployment config, never in code.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Event key, driver, business reference | Yes | Event key must exist |
| Recipient, role | Yes | Set by the owning feature |
| Channel | Yes | `email`, `sms` (`in_app` later) |
| Template, version, language | Yes | Falls back to English |
| Variables | Yes | Sensitive values redacted |
| Status | Yes | `queued`, `sending`, `sent`, `delivered`, `failed`, `skipped`, `cancelled` |
| Attempts, next attempt | Yes | Max from config |
| Provider, message ID, response, failure reason | When sent | Response stored cleaned |
| Idempotency key | Yes | Unique |
| Template: event, channel, language (`en`, `hi`), audience, subject, body, variables, status (`draft`, `active`, `inactive`), version | Yes | One active template per event, channel, language and audience |
| Template: DLT template ID, sender ID | SMS | Required before activation |

Tables:
- `notifications`: outbox and log, one row per recipient per channel.
- `notification_templates`.
- Event registry: a table or a code list.
- `AuditLog`.

Validation:
- English template required (Both)
- Only declared variables (Both)
- SMS needs a DLT ID and a sender ID (Both)
- SMS text matches the DLT format (API)
- Unique key (API)
- Retry roles (API)

Sensitive:
- Never in content or the log: OTPs, passwords, tokens, Aadhaar, full bank numbers, payment references.
- Phone and email are masked in the log.
- Template edits and retries are audit logged.

## 5. Errors

| Case | Message |
|---|---|
| Retry on a sent row (409) | "This message was already delivered." |
| Retry by another role (403) | "You don't have access to this action." |
| Template changed meanwhile | "This template changed while you were editing it. Review the latest version." |
| No DLT ID | "Add the DLT template ID before activating this SMS template." |
| Unknown variable | "Variable {{name}} is not allowed for this event." |
| No English template | "An English template is required." |
| No results | "No notifications match these filters." |
| Log failed to load | "Couldn't load the delivery log. Try again." |
| Provider down | Row shows "Provider unavailable" and is retried |
| Missing contact | Row shows "No valid phone number" or "No valid email address" |

## 6. Rules

Must:
1. One service for all features. Features keep their events and recipients.
2. Email and SMS now. The design allows in-app later.
3. English and Hindi templates, with English fallback.
4. DLT-compliant SMS.
5. Independent, idempotent channels. A success is never resent.
6. All other features use this service, with no separate retry system.

Must not:
1. Business rules or recipient decisions inside the service.
2. A failure changing a business status.
3. Hardcoded providers or DLT details.
4. Support retrying or editing.
5. Deleting templates or log rows.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | Email fails, SMS works | SMS is sent. Each row is tracked separately |
| 2 | Retries run out | Row stays `failed` |
| 3 | Channel already sent, job reruns | Not resent |
| 4 | Same send twice | One message |
| 5 | Hindi recipient, no Hindi template | English is used |
| 6 | SMS template without a DLT ID is activated | Blocked |
| 7 | Support opens the log | Read only, no retry button |
| 8 | Admin retries a failed row | Retried. Actor and time recorded |
| 9 | Template with an undeclared variable | Not saved |
| 10 | Message contains an OTP or Aadhaar number | Not stored or shown |
| 11 | No phone number | SMS `skipped`. Email continues |
| 12 | Wrong job secret | 401 |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Do the reminder and expiry retry endpoints stay, or does everything use `/notifications/:id/retry`? | 2026-12-09 |
| 2 | Where is the recipient's language kept? Do staff always get English? (page Q28) | 2026-12-09 |
| 3 | Do providers send delivery receipts? Is `delivered` required, or is `sent` enough? | 2026-12-09 |
| 4 | Do OTP messages go through this service? (page Q29) | 2026-12-09 |
| 5 | Which email and SMS providers? A backup provider? | 2026-12-09 |
| 6 | Can Support read templates? | 2026-12-09 |
| 7 | How many retries, how far apart, per channel? | 2026-12-09 |
| 8 | How long are log rows kept (DPDP)? | 2026-12-09 |
| 9 | Do template changes need a second approver? | 2026-12-09 |
| 10 | Is the outbox worker continuous, or part of the daily job? | 2026-12-09 |

Claude recommendations (proposed):
- SMS delivery receipts.
- Keep template versions.
- A daytime SMS window.
- Send-test in the preview.
- A failure count on the profile view.
- Transactional DLT category.
- A failure-spike alert.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-09 | First spec |
| 1.1.0 | 2026-12-11 | Intake, assignment and change request events added. Fee link events removed |
| 1.2.0 | 2026-12-11 | Condensed. No requirement changed |

Original description: [kyc-notifications-source.md](kyc-notifications-source.md)
