---
page: Add a Driver
slug: add-a-driver
app: mera-driver (Angular 21) + mera-driver-api (Express, Prisma, PostgreSQL)
status: Draft
version: 2.1.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Add a Driver

One form to enrol a driver, used online by the driver or offline by a DEO (centre) or Sales & Marketing (field). It collects 3 tabs, takes consent and the fee, and sends the application to a KYC Validator. Admin activates approved drivers. Edits to active drivers become change requests.

| Users | Driver, DEO, Sales & Marketing, Admin, Super Admin |
|---|---|
| Labels | Driver sees "Application". Staff see "Add Driver". Same form |
| Stack | Angular 21 standalone, SSR, mobile first, `shared-ui` `md-*` components. Express + Prisma + Zod + PostgreSQL (`mera_driver`) on Railway. Files on Cloudflare R2 (private). Razorpay. Flutter app uses the same API |
| Release | All 11 features in the first release |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Only page-specific rules here.

| Role | View | Create | Edit | Delete | Export | Status |
|---|---|---|---|---|---|---|
| Driver | Own | Own | Own (5.4) | ❌ | Own | ❌ |
| DEO | Partial | ✅ | Partial | ❌ | ❌ | Forward for KYC, accept minor changes |
| Sales & Marketing | Partial | ✅ | Partial | ❌ | Mine | Forward for KYC |
| KYC Validator | ✅ | ❌ | ❌ | ❌ | ❌ | KYC decisions (KYC review page) |
| Admin, Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (account status on profile view) |
| Support | Partial | ❌ | ❌ (contact details on profile view) | ❌ | ❌ | ❌ |
| Customer, Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

- Sales & Marketing has the same enrolment powers as a DEO. Only a DEO works the online intake queue and accepts minor changes.
- Locked for DEO and Sales & Marketing:
  - OTP-verified phone and email
  - driving licence and police expiry dates
  - details of an uploaded document (remove and upload again instead)
- A driver can sign in at any account status except `deactivated`. Jobs and the portal open only when `active`.

### 1.1 Visibility

Masking happens in the API. Contributor has no access. Customer sees name, photo, rating, experience and languages only.

| Data | Driver | DEO | S&M | KYC | Admin | Super Admin | Support |
|---|---|---|---|---|---|---|---|
| Name, photo, experience, languages, emergency contact | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Phone, email | ✅ | ✅ | ✅ | Masked | ✅ | ✅ | ✅ |
| Gender, marital status, parents, health | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Full address | ✅ | City | ✅ | ✅ | ✅ | ✅ | City |
| Date of birth, ID numbers | ✅ | Masked | Masked | ✅ | Masked | ✅ | ❌ |
| Bank and UPI | ✅ | Last 4 | Last 4 | ✅ | ✅ | ✅ | Last 4 |
| Aadhaar number and image | Full | Full | Last 4, no image | Full | Full | Full | ❌ |
| Other documents | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Fee and payment | ✅ | ✅ | ✅ | Status | ✅ | ✅ | Status |
| KYC comments | Driver-visible | Driver-visible | Driver-visible | ✅ | ✅ | ✅ | Driver-visible |
| Assigned validator | ❌ | ✅ | Own enrolments | ✅ | ✅ | ✅ | ❌ |
| Change requests | Own | ✅ | Mine | KYC ones | ✅ | ✅ | Status |
| Refunds | Own | ❌ | ❌ | ❌ | ✅ | ✅ | Status |

Expiry, reminder and notification-log visibility: see document-expiry, missing-document-reminders and kyc-notifications.

### 1.2 Notifications

All by Email + SMS through [kyc-notifications](./kyc-notifications/kyc-notifications.md) (English and Hindi, DLT-approved SMS). "Enrolling staff" means the DEO or Sales & Marketing user who created this driver.

| Event | To |
|---|---|
| Fee paid or failed | Driver, Admin, Super Admin |
| Online application submitted | Driver, all DEOs |
| DEO returns an online application | Driver |
| Forwarded for KYC | Driver, assigned validator |
| Validator reassigned | Old and new validator |
| `changes_requested` | Driver, enrolling staff, Admin, Super Admin |
| Resubmitted | Assigned validator, enrolling staff |
| `unapproved` (including 30-day timeout) | Driver, enrolling staff, Admin, Super Admin, validator |
| `approved` | Driver, enrolling staff, Admin, Super Admin, Support |
| Change request raised | Minor: all DEOs. KYC: the validator |
| Change request decided | Driver, whoever raised it |
| Account status changes | Per [driver-activation](./driver-activation/driver-activation.md) |
| Preferences changed | Admin, Super Admin, Support |
| Missing documents, expiry, refunds | Per their feature specs |

## 2. Features

| # | Feature | Spec | Status |
|---|---|---|---|
| 1 | Personal Details tab (6 sections) | [personal-details](./personal-details/personal-details.md) | Specified |
| 2 | Documents tab | [document-upload](./document-upload/document-upload.md) | Specified |
| 3 | Preferences tab | [job-preferences](./job-preferences/job-preferences.md) | Specified |
| 4 | Consent and application fee | [consent-and-fee](./consent-and-fee/consent-and-fee.md) | Specified |
| 5 | Submit, intake and KYC status | [kyc-status-tracking](./kyc-status-tracking/kyc-status-tracking.md) | Specified |
| 6 | Driver activation (shared) | [driver-activation](./driver-activation/driver-activation.md) | Specified |
| 7 | Missing document reminders (shared job) | [missing-document-reminders](./missing-document-reminders/missing-document-reminders.md) | Specified |
| 8 | Document expiry and re-KYC (shared job) | [document-expiry](./document-expiry/document-expiry.md) | Specified |
| 9 | Application refund (shared) | [application-refund](./application-refund/application-refund.md) | Specified |
| 10 | KYC notifications (shared service) | [kyc-notifications](./kyc-notifications/kyc-notifications.md) | Specified |
| 11 | Profile change requests | [profile-change-requests](./profile-change-requests/profile-change-requests.md) | Specified |

Related pages (not specified yet):
- `driver-sign-in`: OTP sign-up and sign-in
- `driver-dashboard`: create application, status, comments, payments
- `application-intake`: DEO queue for online applications
- `kyc-review`: validator decisions and KYC change requests
- `change-request-queue`: DEO queue for minor changes
- `driver-profile-view`: role-based view and account actions
- `notification-log`, `notification-templates`: Admin screens
- `driver-portal`: active drivers only

## 3. Routing

| Item | Value |
|---|---|
| Routes | Driver: `/application?tab=`. Staff: `/drivers/new?tab=`, `/drivers/:driverId/edit?tab=` |
| Tabs | `personal`, `documents`, `preferences`, `submit` |
| Access | Logged-in Driver (own only), DEO, Sales & Marketing, Admin, Super Admin |
| Not logged in / wrong role / not found | `/sign-in?redirect=<url>` / 403 "You don't have access to this page." / 404 "Driver not found." |
| Active or suspended driver | Same route in change-request mode |
| Unsaved changes | Route guard + `beforeunload`: "You have unsaved changes in <section>. Leave anyway?" |
| SEO, deep links | `noindex`. Flutter deep links: open question 1 |

## 4. API

Root mounted, no `/api/v1` (existing convention). "Creators" = Driver (own), DEO, Sales & Marketing, Admin, Super Admin. Each feature spec has the details.

| Purpose | Method | Path | Roles |
|---|---|---|---|
| Create draft (duplicate check) | POST | `/drivers` | Creators |
| Load application | GET | `/drivers/:driverId` | Creators, KYC, Support (masked) |
| Save a section | PATCH | `/drivers/:driverId/sections/:section` | Creators |
| Phone OTP send / verify | POST | `/drivers/:driverId/phone/otp`, `/phone/verify` | Creators |
| Photo | POST | `/drivers/:driverId/photo` | Creators |
| IFSC lookup | GET | `/lookups/ifsc/:ifsc` | Logged in |
| Documents: upload, list, remove, open file | POST, GET, DELETE, GET | `/drivers/:driverId/documents[/:documentId[/file]]` | Per document-upload |
| Preferences | PUT | `/drivers/:driverId/preferences` | Creators |
| Consent | POST | `/drivers/:driverId/consent` | Creators |
| Online payment / manual payment / Admin confirm | POST | `/drivers/:driverId/payments`, `/payments/manual`, `/payments/:paymentId/confirm` | Per consent-and-fee |
| Razorpay webhook | POST | `/payments/webhook` | Razorpay (signed) |
| Validators list | GET | `/kyc-validators` | DEO, S&M, Admin, Super Admin |
| Submit / forward / resubmit | POST | `/drivers/:driverId/submit` | Creators |
| Intake queue, claim, return | GET, POST | `/intake-queue`, `/drivers/:driverId/intake/claim`, `/intake/return` | DEO, Admin, Super Admin |
| Assign validator | POST | `/drivers/:driverId/kyc-assignment` | Claiming DEO, Admin, Super Admin |
| Status history | GET | `/drivers/:driverId/status-history` | Per 1.1 |
| Change requests | GET, POST | `/drivers/:driverId/change-requests`, `/change-requests`, `/change-requests/:id/decision` | Per profile-change-requests |
| Account status | PATCH | `/drivers/:driverId/account-status` | Admin, Super Admin |
| Lookups | GET | `/lookups/:type` | Logged in |
| Reminders, expiry, refunds, notifications, daily jobs | Various | See those feature specs | Jobs: `CRON_SECRET` |

Notes:
- Uploads: max 5 MB; GIF, PNG, PDF, JPG; private R2 bucket; short-lived signed URLs.
- Zod validation on every endpoint.
- Payments change status only on a verified webhook or a recorded manual payment.

## 5. Data

### 5.1 Fields

Field details live in the tab specs:
- [personal-details](./personal-details/personal-details.md): Personal, Address, Health, Bank, Education, Employment
- [document-upload](./document-upload/document-upload.md): types, number and dates per type, required set
- [job-preferences](./job-preferences/job-preferences.md): area, right now, shift, job length, trip way, vehicle, states
- [consent-and-fee](./consent-and-fee/consent-and-fee.md): consent, fee (₹500 from config), payment method

### 5.2 Tables

| Table | New / existing | Holds |
|---|---|---|
| `Driver` | Existing, reconcile | Core record, names, KYC and account status, enrolled by, intake claim |
| `DriverDocument` | Existing, reconcile | Documents, number, dates, R2 keys |
| `DriverKycCheck`, `DriverKycDecision` | Existing, reconcile | Review results |
| `PaymentIntent` | Existing, reconcile | Fee payments (add purpose, method, recorded by) |
| `AuditLog`, `MasterListItem` | Existing | Audit; lookups |
| `driver_addresses`, `driver_health`, `driver_languages`, `driver_bank_accounts`, `driver_education`, `driver_employment` | New | Personal Details sections |
| `driver_document_files`, Aadhaar store | New | Files; encrypted Aadhaar |
| `driver_preferences`, `driver_preference_values` | New | Preferences |
| `driver_consents` | New | Consent records |
| `driver_kyc_assignments`, `driver_review_comments`, `driver_status_history` | New | KYC workflow |
| `driver_change_requests`, `driver_change_request_items` | New | Change requests |
| `notifications`, `notification_templates`, `payment_refunds`, `document_expiry_countdowns`, `document_reminders` | New | Shared features |

### 5.3 Validation, sensitive data, storage

Validation:
- Every rule is checked in the app and again in the API.
- Duplicates:
  - Phone, email and driving licence number are blocked.
  - Aadhaar last 4 + name + date of birth gives a warning only.
- Consent comes before payment, and payment before submit.

Sensitive data:
- Aadhaar and bank account numbers are encrypted. Masked per 1.1.
- All files are in a private bucket. Every view is audit logged.

Every edit, payment, consent, assignment and decision is logged with who, when, old value and new value.

Browser storage:

| Data | Where |
|---|---|
| Session | httpOnly cookie |
| Unsaved non-sensitive typing, last tab | Session storage. Cleared on logout and driver switch |
| ID numbers, date of birth, health, address, bank | Memory only |

## 6. Workflow and status rules

### 6.1 KYC status

| Status | Meaning | Set by |
|---|---|---|
| `draft` | Being filled | First save |
| `submitted` | Online application waiting in the DEO intake queue | Driver submit |
| `under_review` | With a named KYC Validator | Staff forward, or DEO from intake |
| `changes_requested` | Comments per failed field or document | Validator or intake DEO |
| `approved` | KYC passed, waits for activation | Validator |
| `unapproved` | Rejected, or 30-day timeout. No refund. No resubmit (open question 30) | Validator or system |
| `pending` | Was approved, but a required document expired or was removed | System |

Account status (Admin, Super Admin): `pending_activation`, `active`, `deactivated`, `suspended`.

### 6.2 Journeys

**Offline:**
1. Staff fill the 3 tabs.
2. The driver agrees to the terms, and staff record it.
3. Staff take the fee: cash, UPI or Razorpay.
4. Staff choose a validator. The status becomes `under_review`.

**Online:**
1. The driver signs up by OTP.
2. The driver opens "Create application" and fills the 3 tabs.
3. The driver accepts the terms, pays by Razorpay and submits. The status becomes `submitted`.
4. A DEO claims it from the queue, then either:
   - forwards it to a validator (`under_review`), or
   - returns it to the driver (`changes_requested`).

**Review:**
- Pass: `approved`. Admin activates the account.
- Fixable: `changes_requested`. The driver or staff fix only the flagged items and resubmit. It goes back to the same reviewer.
- Reject: `unapproved`, no refund.

### 6.3 Timers

| Rule | Effect |
|---|---|
| 30 days after the first submit or forward with no valid documents | `unapproved`. Never reset |
| 2 months before an approved document expires | Notice only |
| Expiry date, or an accepted removal, of a required document with no valid alternative | KYC `pending` |
| 15 days after expiry with no approved replacement | Account `suspended` automatically. Admin must reactivate |

### 6.4 Who can edit when

| Stage | Driver | DEO / S&M | Admin |
|---|---|---|---|
| `draft` | All | All except locked fields | All |
| `submitted`, `under_review`, `approved` (not yet active), `unapproved` | Locked | Locked (intake DEO can return) | Locked |
| `changes_requested` | Flagged items | Flagged items (enrolling staff) | Flagged items |
| Active or suspended | Change request | Change request | Change request |

Change request types (active or suspended driver):

| Type | Fields | Reviewed by |
|---|---|---|
| None | Preferences | Applied at once |
| Contact | Phone, email | OTP only |
| Minor | Emergency contact, marital status, languages, health, education, employment, experience | A DEO who did not raise it |
| KYC | Names, date of birth, gender, parents, addresses, photo, bank, any document | KYC Validator |

Approved data stays live and the driver stays active until a change is accepted.

## 7. Errors

| Case | Message |
|---|---|
| Offline | "You're offline. Your unsaved changes are kept on this tab." (Save disabled) |
| Invalid input | Message under the field, plus a summary at the top of the section |
| 403 | "You don't have access to this page." |
| 404 | "Driver not found." |
| 5xx or timeout | "Couldn't save. Try again." with Retry. Nothing typed is lost |
| File too large or wrong type | "File must be PDF, JPG, PNG or GIF and under 5 MB." |
| Expired document | "This document expired on <date>. Please upload a valid one." |
| Payment failed | "Payment didn't go through. No money was taken." |
| Duplicate driver | "A driver with this phone number is already registered." |
| Possible duplicate (warning) | "Possible duplicate. Check before continuing." |

## 8. Rules

Must:
1. One form for all creators, 3 tabs plus a submit step, Save per section.
2. Tab gating: the next tab unlocks only when every required field is saved (Personal also needs the phone OTP).
3. Progress % shown once, at page level.
4. Consent and fee before submit, in both journeys.
5. Staff pick a named validator. Online applications pass through the DEO queue first.
6. Per-item KYC comments. Only flagged items are editable.
7. Mobile first, 360 px, WCAG 2.2 AA, keyboard only, `noindex`.

Must not:
1. KYC decisions or account status changes on this form.
2. Delete for DEO or Sales & Marketing.
3. Sensitive data in browser storage.
4. Portal or jobs before `active`.
5. A DEO accepting their own change request.
6. A refund for `unapproved`.

## 9. Every feature spec must answer

1. Which roles use it, and what does each see (1.1)?
2. Does it differ for Driver vs staff, or online vs offline?
3. Which APIs does it call, and does it need a new one?
4. Which statuses does it change, who is notified, and is the change logged in `driver_status_history`?
5. What can be edited at each stage (6.4), and which change type does each field fall into?
6. Which sensitive data does it touch, and is it masked and audited?
7. What goes in browser storage?
8. Which errors does it add?
9. How does it affect the progress % and tab gating?
10. Does it handle 409 conflicts (`updated_at`), 360 px and keyboard?
11. Does it start or stop a timer, move money, or send a notification? If yes: who, how, and how are duplicates prevented?

## 10. Risks

| Risk | Mitigation |
|---|---|
| Existing Prisma models may not match | Reconciliation pass before any migration |
| DPDP Act (health, bank, ID data) | Versioned consent, retention limits, audit every view |
| Full Aadhaar storage (UIDAI) | Encrypted store, masking, legal review before release (Q12) |
| Field cash by Sales & Marketing unverified | Q6, recommendation 12 |
| SMS needs DLT registration | Start now |
| Bank change could divert payouts | KYC review with proof |
| Online applications left unclaimed | Q31 |
| No-refund rule disputed | State it in the consent text before payment |

## 11. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Should `/application` links open the Flutter app (App Links / Universal Links)? | 2026-12-03 |
| 3 | How is progress % calculated? | 2026-12-03 |
| 5 | Who writes the consent text, and is it versioned? It must state the no-refund rule | 2026-12-03 |
| 6 | Who verifies cash recorded by Sales & Marketing in the field? | 2026-12-03 |
| 7 | How is the driver photo shown to customers when it lives in a private bucket? | 2026-12-04 |
| 8 | Can a Vendor create drivers? | 2026-12-04 |
| 12 | Legal review of full Aadhaar storage (required before release) | 2026-12-04 |
| 21 | How is a compliance hold stored so it can block activation? | 2026-12-08 |
| 22 | Where is "approved and valid" stored per document, and which states mean "closed or abandoned"? | 2026-12-08 |
| 25 | Who sends day 0, 7 and 12 expiry reminders: document-expiry or missing-document-reminders? | 2026-12-09 |
| 27 | What is an "authorized cancellation", and is there a cancel action? | 2026-12-09 |
| 28 | Where is a recipient's notification language (English or Hindi) kept? | 2026-12-09 |
| 29 | Do OTP messages go through the shared notification service? | 2026-12-09 |
| 30 | Can an `unapproved` driver correct and resubmit (the 2026-12-08 rule), apply again, or neither? Pay again? | 2026-12-11 |
| 31 | What happens when no DEO claims an online application in time (for example 24 hours)? | 2026-12-11 |
| 32 | Sales & Marketing uploads Aadhaar but then sees only the last 4 and no image. Keep? | 2026-12-11 |

Claude recommendations (proposed):
- 5: Aadhaar duplicate warning.
- 6: `mera-driver-private` R2 bucket.
- 7: Reconcile with `mera-driver-api` first.
- 8: Start DLT registration.
- 9: Railway India region and backups.
- 11: Drop GIF.
- 12: Admin reconciles field cash daily.
- 13: Block exact Aadhaar duplicates by keyed hash.
- 14: Free Razorpay IFSC API.
- 15: Penny-drop bank check later.

## 12. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 to 1.10.0 | 2026-12-03 to 12-09 | First spec, then the 10 features specified |
| 2.0.0 | 2026-12-11 | Rework from the developer's field list and workflow. Fee before KYC, intake queue, staff choose the validator, per-item comments, change requests (feature 11), roles v3.1.0 |
| 2.1.0 | 2026-12-11 | Condensed for reading. Original texts moved to [add-a-driver-source.md](add-a-driver-source.md). Answered questions removed (answers are in the body). No requirement changed |

Original description: [add-a-driver-source.md](add-a-driver-source.md)
