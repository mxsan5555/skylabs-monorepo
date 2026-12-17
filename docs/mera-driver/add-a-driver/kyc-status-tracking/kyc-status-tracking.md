---
feature: Submit, intake and KYC status tracking
slug: kyc-status-tracking
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 2.1.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Submit, intake and KYC status tracking

Moves an application from `draft` to a KYC decision:

- **Offline:** staff forward it to a KYC Validator they choose.
- **Online:** it goes to a DEO intake queue first.

It also covers resubmission, status history and the automatic rules. The approve, request-changes and reject actions live on the KYC review page.

| Where | Submit step (`tab=submit`). Intake queue on the `application-intake` page. Status on the dashboards |
|---|---|
| Users | Driver, DEO, Sales & Marketing, Admin, Super Admin. KYC Validator and Support view |
| Release | First |

## 1. Roles

| Role | Can do |
|---|---|
| Driver | Submit (to intake), resubmit flagged items, see own status and driver-visible comments |
| DEO | Forward with a validator, work the intake queue (claim, forward, return with comments), resubmit for the driver |
| Sales & Marketing | Forward with a validator, resubmit own enrolments. No intake queue |
| KYC Validator | View assigned applications. Decides on the KYC review page |
| Admin, Super Admin | Everything, plus reassign a claim or a validator, and see internal notes |
| Support | View status and driver-visible comments |

Permissions:
- `driver.kyc.forward`: DEO, Sales & Marketing, Admin, Super Admin
- `driver.intake.work`: DEO, Admin, Super Admin
- `driver.kyc.reassign`: Admin, Super Admin

Visibility:
- Internal review notes: assigned validator, Admin, Super Admin only.
- Validator name: DEO, Sales & Marketing (own enrolments), KYC, Admin, Super Admin.
- Intake claim: DEO, Admin, Super Admin.
- Full Aadhaar never appears in history, comments or notifications.

Notifications: per page 1.2 (submitted, returned, forwarded, reassigned, `changes_requested`, resubmitted, `unapproved`, `approved`). One per recipient per event.

## 2. Flow

1. The submit step is enabled when the tabs are complete, consent is recorded and the fee is `paid`.
2. Submit or forward:
   - **Driver submits:** `submitted`, locked, shown in the intake queue.
   - **Staff forward:** they choose an active validator. `under_review`, locked.
3. **Intake (online only):**
   - Every DEO sees the unclaimed applications, oldest first. Opening one claims it.
   - Admin can reassign a claim.
   - The DEO then forwards it with a validator, or returns it with comments.
4. The validator decides on the KYC review page:
   - `approved`
   - `changes_requested`, with 1 comment per failed field or document
   - `unapproved`
5. **Fix and resubmit:** only flagged items can be edited. The resubmission goes back to the same validator, or to the same intake DEO.
6. **Automatic rules:**
   - 30 days after the first submit or forward with no valid documents: `unapproved`.
   - An approved driver's required document expires or its removal is accepted: `pending`.

### 2.1 Allowed status changes

| From → To | By | Condition |
|---|---|---|
| `draft` → `submitted` | Driver | Tabs complete, consent, `paid` |
| `draft` → `under_review` | DEO, Sales & Marketing, Admin, Super Admin | Same, plus an active validator |
| `submitted` → `under_review` | Claiming DEO, Admin, Super Admin | Active validator |
| `submitted` → `changes_requested` | Claiming DEO, Admin, Super Admin | At least 1 comment |
| `under_review` → `approved` / `changes_requested` / `unapproved` | Validator, Admin, Super Admin | Comments or a reason required |
| `changes_requested` → previous stage | Driver, enrolling staff, Admin, Super Admin | Every flagged item changed |
| `submitted`, `under_review`, `changes_requested` → `unapproved` | System | 30-day rule |
| `approved` → `pending` → `approved` | System, then validator | Required document lost, then replaced |
| `unapproved` → anything | Not allowed | Page Q30 |

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Submit, forward (`kycValidatorId`), resubmit | POST | `/drivers/:driverId/submit` |
| Validators for the dropdown | GET | `/kyc-validators` |
| Intake queue | GET | `/intake-queue` |
| Claim | POST | `/drivers/:driverId/intake/claim` |
| Return with comments | POST | `/drivers/:driverId/intake/return` |
| Assign or reassign a validator | POST | `/drivers/:driverId/kyc-assignment` |
| Status history | GET | `/drivers/:driverId/status-history` |

Behaviour:
- **Submit:** idempotency key. A repeat returns the first result, with no extra history or notice. On timeout, the app checks `GET /drivers/:driverId` before retrying.
- **Claim:** atomic (only if unclaimed). The loser gets 409.
- **Incomplete application:** one 422 that lists every missing field, consent or payment.
- **Notices:** sent async with retry. A failed notice never changes a status.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| KYC status | Yes | Values in page 6.1 |
| First submitted, last submitted, status updated | Yes | First submitted starts the 30-day timer |
| Intake claim: by, at | Online | Active DEO |
| Assignment: validator, by, at | From `under_review` | Active `kyc_validator` |
| Comment: target (field or document), driver text, internal note, by, resolved | For `changes_requested` | At least 1, max 500 characters |
| Rejection reason | For `unapproved` | Required |
| History: from, to, reason, by, role, source, time | Yes | Append only |

Tables:
- `Driver`: new columns.
- `driver_kyc_assignments`: new, unless the KYC review schema already has one.
- `driver_review_comments`: new, unless `DriverKycDecision` can hold the comments.
- `driver_status_history`: new.
- Also `DriverKycCheck`, `DriverKycDecision`, `AuditLog`.

Validation (Both = app + API):
- Tabs, consent and `paid` before submit (Both)
- Active validator (Both)
- Only the allowed changes in 2.1 (API)
- Only the claiming DEO works a claim (API)
- Resubmit only when every flagged item changed (Both)
- History is append only (API and database)

## 5. Errors

| Case | Message |
|---|---|
| Incomplete (422) | "Complete the required information before submitting your application." plus the fields to fix |
| No consent or fee | "Accept the terms and pay the application fee to submit." |
| No validator | "Choose a KYC Validator before forwarding." |
| Claim lost | "Another operator has already picked this application." |
| 409 | "This application was updated by someone else. Reload to see the latest information." |
| Already submitted | "Your application is already submitted." |
| Locked | "Your application is under review and can't be changed." |
| Unflagged edit | "Only the items the reviewer flagged can be changed." |
| Flagged items unchanged | "Fix every flagged item before resubmitting." |
| Invalid validator | "Select an active KYC Validator." |
| Submit timed out | "We couldn't confirm your submission. Checking the latest status." |

## 6. Rules

Must:
1. Staff choose a named, active validator.
2. Online applications pass through the DEO intake queue.
3. One comment per failed item. Only flagged items are editable.
4. Resubmission goes back to the same reviewer.
5. Every status change is logged. The 30-day timer is never reset.

Must not:
1. KYC decisions on this page.
2. Account status changes.
3. Submit by Support or KYC Validator.
4. Intake queue access for Sales & Marketing.
5. Internal notes shown to the driver.
6. Editing or deleting history.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | Complete and paid, Driver submits | `submitted`. Driver and all DEOs notified |
| 2 | DEO forwards with no validator | Blocked |
| 3 | Sales & Marketing forwards with a validator | `under_review`. Driver and validator notified |
| 4 | Two DEOs open the same application | One claims it. The other sees the claim-lost message |
| 5 | DEO returns it with 2 comments | `changes_requested`. The driver sees both |
| 6 | Driver fixes both and resubmits | Back to the same validator |
| 7 | Unflagged field edited | Blocked |
| 8 | 30 days, no valid documents | `unapproved`, system reason, no refund |
| 9 | `unapproved`, resubmit attempted | Blocked |
| 10 | Same submit sent twice | One history row, one set of notices |
| 11 | Driver views the status | Comments shown, internal notes never |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Which rule wins: the 30-day rule or document expiry? | 2026-12-08 |
| 4 | What counts as a "valid" document for the 30-day rule? | 2026-12-08 |
| 9 | Check the KYC review schema before adding assignment or comment tables | 2026-12-08 |
| 10 | Do existing APIs already cover status history and assignment? | 2026-12-08 |
| 11 | Can an `unapproved` driver resubmit or apply again? (page Q30) | 2026-12-11 |
| 12 | What if no DEO claims an application in time? (page Q31) | 2026-12-11 |

Claude recommendations (proposed):
- Idempotent daily jobs that never overwrite a newer decision.
- A simple driver timeline.
- An Admin alert after 24 hours unclaimed.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-08 | First spec |
| 2.0.0 | 2026-12-11 | Intake queue, staff choose the validator, per-item comments, fee before submit, status change table |
| 2.1.0 | 2026-12-11 | Condensed. No requirement changed |

Original description: [kyc-status-tracking-source.md](kyc-status-tracking-source.md)
