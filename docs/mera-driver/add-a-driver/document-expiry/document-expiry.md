---
feature: Document expiry and re-KYC (shared job)
slug: document-expiry
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 1.3.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Document expiry

A daily job that watches the expiry dates of approved documents. It does 4 things:

1. Warns 2 calendar months ahead.
2. Sets KYC to `pending` on the expiry date when a required document is no longer covered.
3. Gives each affected requirement its own 15-day grace period.
4. Suspends the account when a grace period ends with no approved replacement.

Approving a replacement never reactivates the account.

| Where | Background job. Shown on the driver dashboard, the driver profile view and KYC review. No page of its own |
|---|---|
| Users | Driver (sees own countdowns, uploads replacements). KYC Validator (reviews). Admin, Super Admin (view, retry). Support, enrolling DEO (notified) |
| Release | First |

## 1. Roles

| Role | Sees | Can do |
|---|---|---|
| Driver | Own dates, countdowns, replacement status | Upload a replacement (a KYC change request) |
| Enrolling DEO, Support | Per profile view permissions (Q8) | ❌ |
| KYC Validator | Expiry context in KYC review | Review replacements |
| Admin, Super Admin | Everything, including event and delivery history | Retry a failed channel (`driver.document_expiry.retry`) |
| Sales & Marketing | ❌ | ❌ (excluded from every view and notice) |
| Customer, Contributor, Vendor, Company | ❌ | ❌ |

Nobody can extend, reset or override a grace period. Full Aadhaar and internal notes are never shown to the driver.

Notifications (Email + SMS; in-app later). Recipients: Driver, KYC Validator, enrolling DEO, Admin, Super Admin, Support. Never Sales & Marketing.

| Event |
|---|
| 2 calendar months before expiry |
| Expiry date reached |
| Grace reminders on day 0, 7 and 12 (required documents only) |
| Automatic suspension |
| Replacement approved |

A rejected replacement uses the normal KYC notice (no duplicate).

## 2. Flow

What is monitored:
- **Types:** driving licence, Passport, police verification, insurance (the types with an expiry date).
- **Requirements:**
  - driving licence
  - police verification
  - identity: 1 valid Aadhaar, Voter ID or Passport
- A Passport expiring matters only if it is the driver's only valid identity document.
- Insurance is optional, so it gets notices only.

Steps:
1. **Capture:** the expiry date typed at upload is stored as unverified.
2. **Start:** when the validator approves the document, its date becomes authoritative and monitoring starts. A document that is already expired goes straight to overdue.
3. **Notice:** 2 calendar months before expiry.
4. **Expiry day:**
   - Record the event and notify.
   - If another valid document still covers the requirement, or the document is optional, nothing else changes.
   - Otherwise KYC becomes `pending` that day.
5. **Grace:** 15 calendar days per affected requirement, each running on its own.
6. **Replacement:** on an active or suspended driver, it is a KYC change request.
   - An upload before the deadline pauses that countdown and keeps the exact remaining time.
   - A rejection resumes it.
   - It is never reset or extended.
   - An upload after the deadline does not undo the breach.
7. **Breach:** the first breached deadline suspends the account. A `deactivated` account is not changed, and an account that is already `suspended` is not suspended again.
8. **Approval:** clears only that requirement. Admin must reactivate.
9. Monitoring continues for `suspended` and `deactivated` accounts.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Monitored documents, countdowns, earliest deadline | GET | `/drivers/:driverId/document-expiry` |
| Events and delivery history | GET | `/drivers/:driverId/document-expiry/events` |
| Retry a failed channel | POST | `/drivers/:driverId/document-expiry/notifications/:notificationId/retry` |
| Daily job | POST | `/jobs/document-expiry` (`CRON_SECRET`) |
| Upload, approve, reject | Existing | Hooks call the countdown service |

Behaviour:
- **Job:** a wrong or missing secret gets 401. Reruns are idempotent. The dedupe key is driver + document + event + cycle + recipient + channel.
- **Checks:** everything is re-read just before each action.
- **Timing:**
  - Deadlines are stored as timestamps. A late job judges overdue items by their due time, not the run time.
  - Upload vs deadline is decided by the stored upload time.
- **Transactions:** the status, countdown and history row change in one transaction.
- **Pause:** the remaining time is saved, so it survives restarts.
- **Notices:** a failure never blocks a status change. Retry only the failed channel; a delivered one gets 409.
- **Dates:** one configured timezone. Calendar-month maths, not a fixed number of days.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Uploaded expiry date | When the type has one | Unverified. Never starts monitoring |
| Authoritative expiry date | On approval | Both dates kept for audit |
| Required or optional | Yes | From the type config |
| Countdown: driver, requirement, document | Yes | One per affected requirement |
| Countdown state | Yes | `active`, `paused`, `cleared`, `breached` |
| Expiry date, start, deadline | Yes | Deadline = expiry + 15 calendar days |
| Paused at, remaining, resumed at | When paused | Exact. Never reset |
| Replacement document | No | ID only |
| Event: type, driver, document, time, source, outcome | Yes | Append only |

Tables:
- `DriverDocument`: uploaded and authoritative expiry dates.
- `document_expiry_countdowns`: new.
- `driver_status_history`, `AuditLog`, `notifications` (shared service), `MasterListItem`.

Validation (all API):
- Start only from an approved date.
- Skip types with no expiry date.
- An optional expiry never changes a status.
- A requirement stays covered while 1 valid document remains.
- Pause only for an upload before the deadline.
- Retry only by Admin or Super Admin.

Sensitive: no Aadhaar, file URLs or internal notes in messages or history. Retries are audit logged.

## 5. Errors

| Case | Message |
|---|---|
| Bad job secret | 401, no detail |
| Retry on a delivered channel | "This message was already delivered." |
| Retry by another role | "You don't have access to this action." |
| Panel fails to load | "Couldn't load your document expiry details. Try again." |
| Nothing monitored | "None of your documents are close to expiry." |
| Required document expired | "<Document> expired on <date>. Upload a new one before <deadline> to keep your account active." |
| Replacement in review | "Your new <document> is being reviewed. Your deadline is paused with <n> days left." |
| Replacement rejected | "Your new <document> was not accepted. <reason>. Your deadline continues with <n> days left." |
| Suspended | The existing suspended message (driver-activation) |

## 6. Rules

Must:
1. Monitor only from approved dates.
2. KYC `pending` on the expiry day, not at the end of the grace period.
3. An independent 15-day countdown per requirement, with pause and resume, never reset.
4. Suspend at the first breach. Never auto-reactivate.
5. An idempotent, catch-up-safe daily job.
6. Authorization and masking in the backend.

Must not:
1. Status changes for an optional document, or while another valid document covers the requirement.
2. Duplicate `pending` or suspension.
3. Pausing for a late upload.
4. Changing `deactivated` to `suspended`.
5. Notices to Sales & Marketing.
6. A separate expiry page or a second notification system.

## 7. Acceptance criteria

The developer's 40 criteria, shortened:

| # | Given / When | Then |
|---|---|---|
| 1 | Types with an expiry date, job runs | All monitored |
| 2 | Type without an expiry date | Excluded |
| 3 | Upload with an expiry date | Stored as unverified |
| 4 | Unapproved document | Not monitored |
| 5 | Rejected or correction-requested document | Not counted as valid |
| 6 | Approved document, 2 months left | Notice sent |
| 7 | Required and optional documents due | Both get notices |
| 8 | Optional document expires | No status change, no countdown |
| 9 | Aadhaar and Passport approved, Passport expires | Identity still covered |
| 10 | Last valid document of a requirement expires | Requirement uncovered |
| 11 | Requirement uncovered on the expiry date | KYC `pending` that day |
| 12 | KYC already `pending` | No duplicate change |
| 13 | Several requirements affected | Separate 15-day countdowns |
| 14 | Replacement uploaded in time | Countdown paused |
| 15 | Paused | Exact remaining time kept |
| 16 | Replacement approved | Only that requirement cleared |
| 17 | Replacement rejected | Countdown resumes |
| 18 | Another replacement uploaded | Paused again, same remaining time |
| 19 | Repeated replacements | Never reset |
| 20 | Upload after the deadline | Breach stays |
| 21 | Job runs late | Judged by due time |
| 22 | Active countdown | Reminders on day 0, 7, 12 |
| 23 | Paused countdown | Reminders pause and resume |
| 24 | Deadline passes, no approved replacement | Account `suspended` |
| 25 | Several deadlines | Suspend at the first |
| 26 | Auto-suspension | Data kept, history row written |
| 27 | Suspended driver, replacement approved | Not reactivated |
| 28 | Reactivation | Only Admin, via driver-activation |
| 29 | Suspended or deactivated account | Monitoring continues, no duplicate change |
| 30 | Any expiry event | Sales & Marketing gets nothing |
| 31 | Any expiry event | The 6 roles notified |
| 32 | Email and SMS | Tracked separately |
| 33 | One channel fails | Others continue, status not blocked |
| 34 | Admin retries | Only the failed channel |
| 35 | Driver dashboard | Expiry, countdowns, earliest deadline |
| 36 | Staff profile view | Authorized detail and history |
| 37 | KYC review with a replacement | Context shown, no activation controls |
| 38 | Any event | Audit recorded |
| 39 | Job rerun or missed | Idempotent, catches up |
| 40 | Any request | Backend enforces access and masking |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Who sends the day 0, 7 and 12 reminders: this feature or missing-document-reminders? (page Q25) | 2026-12-09 |
| 2 | Align driver-activation and missing-document-reminders with the pause rule | 2026-12-09 |
| 3 | For an auto-suspension, whose notice wins (this feature or driver-activation), sent once? | 2026-12-09 |
| 7 | How does a replacement link to the expired document? (proposed: the KYC change request) | 2026-12-09 |
| 8 | What exactly do the DEO and Support see? | 2026-12-09 |
| 9 | After a late resume, are missed day 7 or 12 reminders sent? | 2026-12-09 |
| 10 | Does approving a replacement set KYC back to `approved`, or is a full re-KYC needed? | 2026-12-09 |
| 11 | Which timezone, and when does the expiry day start? | 2026-12-09 |

Claude recommendations (proposed):
- Own all expiry reminders here.
- Pause maths: remaining = deadline − pause time; resume: deadline = now + remaining.
- One shared "requirement covered" service.
- SMS send window.
- Warn Admin before auto-suspending a driver with an open review.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-09 | First spec. 40 developer criteria |
| 1.1.0 | 2026-12-09 | In-app deferred |
| 1.2.0 | 2026-12-11 | New monitored types. Identity replaces Address Proof. Replacements are change requests |
| 1.3.0 | 2026-12-11 | Condensed. No requirement changed |

Original description: [document-expiry-source.md](document-expiry-source.md)
