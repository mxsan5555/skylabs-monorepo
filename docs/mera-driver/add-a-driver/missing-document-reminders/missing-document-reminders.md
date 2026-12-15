---
feature: Missing document reminders (shared job)
slug: missing-document-reminders
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 1.2.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Missing document reminders

A daily job that reminds the driver and staff when a required document is missing, invalid, rejected, expired or needs correction. It sends Email and SMS, shows the driver a list of what is outstanding, and lets staff track delivery. It only reminds. It never changes any status.

| Where | Background job. Driver list on the dashboard. Staff tracking on the driver profile view |
|---|---|
| Users | Driver, KYC Validator, enrolling DEO, enrolling Sales & Marketing, Admin, Super Admin, Support (receive). Admin, Super Admin (retry) |
| Release | First |

## 1. Roles

| Role | Sees | Can do |
|---|---|---|
| Driver | Own outstanding list, reasons, deadlines, last reminder | Upload through the Documents tab |
| Enrolling DEO | Per profile view (Q4) | ❌ |
| Enrolling Sales & Marketing | Requirement names and deadlines | ❌ |
| KYC Validator | Per profile view (Q4) | ❌ |
| Admin, Super Admin | Full reminder and delivery history | Retry a failed channel (`driver.document_reminder.retry`) |
| Support | Names and deadlines only | ❌ |
| Customer, Contributor, Vendor, Company | ❌ | ❌ |

Nobody can pause, stop, edit or delete a reminder. No role ever sees internal notes, Aadhaar, file contents or private URLs.

Recipients (Email + SMS, each tracked separately):
- Driver
- KYC Validator:
  - the assigned validator, if there is one
  - the intake DEOs, for a `submitted` application
  - nobody, for a draft
- Enrolling DEO and enrolling Sales & Marketing (only the user who created the driver)
- Admin, Super Admin, Support

A person reached through 2 routes gets 1 message per channel.

## 2. Flow

1. **Detect:** the daily job, plus events (upload, review, expiry, submit, forward), checks the 3 required items:
   - driving licence
   - identity: 1 approved, valid Aadhaar, Voter ID or Passport
   - police verification

   Only an approved, valid document counts. A pending upload does not.
2. **Deadline:**

   | Case | Deadline |
   |---|---|
   | Draft | None |
   | Submitted or forwarded | 30 days from the first submit or forward, never reset |
   | Expired document | 15 days from the expiry date |

3. **Schedule:**
   - First reminder when the gap is found.
   - Then every 7 calendar days.
   - A final reminder 3 days before a deadline (not for drafts).
   - A new gap found between cycles gets an immediate reminder.
4. **Consolidate:** one reminder per driver per cycle, listing each item with its own deadline.
5. **Send:** Email and SMS through the shared notification service. Each channel is retried on its own.
6. **Show:**
   - Driver list: name, reason, deadline, days left, upload button, last reminder date.
   - Staff view: items, deadlines, history, delivery status, stop reason.
7. **Stop:** when the requirement is met, or the application is closed or abandoned (Q2). Pending sends are cancelled and history is kept.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Outstanding requirements (role filtered) | GET | `/drivers/:driverId/document-requirements` |
| Reminder history and delivery | GET | `/drivers/:driverId/document-reminders` |
| Retry a failed channel | POST | `/drivers/:driverId/document-reminders/:reminderId/deliveries/:deliveryId/retry` |
| Daily job | POST | `/jobs/missing-document-reminders` (`CRON_SECRET`) |

Behaviour:
- **Job:**
  - A wrong secret gets 401.
  - Reruns create no new cycle and no duplicate send.
  - Schedule state is saved in the database.
- **Idempotency key:** driver + cycle + requirements + recipient + channel (unique).
- **Recheck:** state is read again just before sending. A document approved meanwhile is dropped. If nothing is left, the send is cancelled.
- **Retry:** only a failed channel can be retried. A delivered one gets 409. A concurrent retry gets 409 (`updated_at`).
- **Failures:** a failure never changes any status.
- **Dates:** one configured timezone, calendar days.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Driver, application | Yes | |
| Requirement | Yes | Licence, identity or police only |
| Document | No | ID only |
| Reason | Yes | Missing, invalid, rejected, expired, changes requested. From records, not notes |
| Driver-visible correction reason | No | From the validator's driver text |
| Deadline | No | None for a draft |
| Sequence, cycle | Yes | Initial, follow-up, final |
| State, stop reason | Yes | Active or stopped |
| Delivery: recipient, channel, status (pending, sent, failed, skipped), safe reason, attempts, times, retry actor | Yes | Safe reason never holds a phone number or email |

Tables:
- `document_reminders` (new): one row per driver per cycle, with a snapshot of the requirements and deadlines.
- Deliveries: reuse `notifications` if it fits.
- Reads from `DriverDocument`, `Driver`, the KYC tables and `driver_status_history`.
- Uses `AuditLog`.
- Rows are never edited or deleted.

Validation (all API):
- Required items only.
- Approved documents only.
- One reminder per cycle per recipient per channel.
- Retry roles.
- Job secret.

Sensitive:
- Contacts are looked up at send time and are not stored.
- No Aadhaar, notes, tokens or file URLs.
- Retries are audit logged.

## 5. Errors

| Case | Message |
|---|---|
| Bad job secret | 401, no detail |
| Retry on a delivered channel | "This message was already delivered." |
| Retry by another role | "You don't have access to this action." |
| No phone | SMS skipped, Email continues. Staff see "No valid phone number" |
| No email | Email skipped, SMS continues. Staff see "No valid email address" |
| No contact at all | Kept as undelivered, flagged to staff |
| Driver list fails | "Couldn't load your document list. Try again." |
| Nothing outstanding | "All your required documents are in order." |

## 6. Rules

Must:
1. Remind for drafts too, with no deadline.
2. First reminder, then every 7 days, and a final one 3 days before a deadline.
3. 30-day deadline from the first submit or forward. 15-day deadline from expiry. Neither is ever reset.
4. One consolidated message per driver per cycle.
5. Only the enrolling DEO and Sales & Marketing user, not all of them.
6. An idempotent job that rechecks before every send.

Must not:
1. Any status change, or automatic submission or abandonment.
2. Reminders for optional types.
3. Counting a pending upload as done.
4. Pause or stop controls.
5. Duplicate messages.

## 7. Acceptance criteria

The developer's 30 criteria plus 1 derived. Rows 11 and 12 are adapted to the new required set.

| # | Given / When | Then |
|---|---|---|
| 1 | Draft missing a required document | First reminder sent |
| 2 | 7 days pass | Follow-up sent, repeats until met |
| 3 | Draft | No 30-day deadline shown or invented |
| 4 | Submitted | Deadline uses the first submit or forward date |
| 5 | Resubmission | Timer not reset |
| 6 | 3 days before the 30-day deadline | Final reminder |
| 7 | 30 days pass | Only kyc-status-tracking changes the status |
| 8 | Required document expires, no replacement | Reminders with the 15-day deadline |
| 9 | Day 12 after expiry | Final reminder |
| 10 | Day 15 | Expiry or activation workflow suspends, not this feature |
| 11 | Optional document missing | No reminder |
| 12 | One approved Aadhaar plus a rejected Voter ID | Identity counts as met |
| 13 | Document uploaded, pending review | Still outstanding |
| 14 | `changes_requested` on a required document | Listed with the driver-visible reason |
| 15 | Several items outstanding | One consolidated reminder |
| 16 | Reminder due | 7 groups, Email + SMS, enrolling staff only |
| 17 | Driver message | Action-oriented, no internal details |
| 18 | Driver dashboard | Names, reasons, deadlines, upload button |
| 19 | Staff profile view | Tracking by role |
| 20 | Email fails | SMS still sent, tracked separately |
| 21 | Delivery retried | No duplicate reminder |
| 22 | Phone or email invalid | Failure visible to staff |
| 23 | Admin retries | Only the failed channel. Other roles cannot |
| 24 | Pause or stop control | None exists |
| 25 | Application closed or abandoned | Reminders stop, history kept |
| 26 | Driver inactive | Not marked abandoned |
| 27 | Wrong secret, or rerun | 401, or no duplicates |
| 28 | Any send or failure | No status change |
| 29 | Any view | No Aadhaar, notes, tokens, URLs |
| 30 | Date maths | Calendar days, one timezone |
| 31 | Document approved just before a send | Dropped from the message, or the send is cancelled |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Where is "approved and valid" stored per document? (page Q22) | 2026-12-08 |
| 2 | Which states mean "closed or abandoned"? Do `unapproved`, `suspended` and `deactivated` stop reminders? | 2026-12-08 |
| 4 | What exactly does each staff role see? | 2026-12-08 |
| 5 | Does a new gap restart the 7-day cycle for the others? | 2026-12-08 |
| 6 | Timezone (Asia/Kolkata?), and where is it set? | 2026-12-08 |
| 7 | Retry count and intervals? | 2026-12-08 |
| 9 | Do expiry reminders come from here or from document-expiry? (page Q25) | 2026-12-08 |
| 10 | How long is history kept? | 2026-12-08 |
| 11 | Weekly messages per driver to every staff role, or a daily digest? | 2026-12-08 |

Claude recommendations (proposed):
- Requirement snapshot per cycle.
- 8am to 8pm SMS window.
- Staff daily digest.
- Early DLT templates.
- One shared requirement service.
- A retention period.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-08 | First spec. 30 developer criteria |
| 1.1.0 | 2026-12-11 | Required set reduced to 3. 30-day deadline from submit or forward. Validator recipient rule |
| 1.2.0 | 2026-12-11 | Condensed. No requirement changed |

Original description: [missing-document-reminders-source.md](missing-document-reminders-source.md)
