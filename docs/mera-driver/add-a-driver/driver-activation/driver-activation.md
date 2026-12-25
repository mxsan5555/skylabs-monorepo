---
feature: Driver activation (shared account management)
slug: driver-activation
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 1.2.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Driver activation

Owns the account status: `pending_activation`, `active`, `deactivated`, `suspended`. Admin and Super Admin act from the driver profile view, not from the Add a Driver form. The system also suspends an account automatically 15 days after a required document expires with no approved replacement.

| Where | Driver profile view (`driver-profile-view`), behind a confirmation dialog |
|---|---|
| Users | Admin, Super Admin (all actions). System (auto-suspend). Driver (views own status) |
| Release | First |

## 1. Roles

| Role | Can do | Sees |
|---|---|---|
| Admin, Super Admin | Activate, deactivate, suspend, reactivate | Status, full history, internal notes |
| Driver | ❌ | Own status, driver-visible reason, next steps |
| KYC, DEO, Sales & Marketing, Support | ❌ | Current status only, if their profile view allows |
| System | Automatic suspension only | |
| Customer, Contributor | ❌ | ❌ |

Permission: `driver.account_status.manage` (Admin, Super Admin). Reuse an equivalent if it exists.

Notifications (Email + SMS):

| Event | To |
|---|---|
| Activated, deactivated, reactivated | Driver, Admin, Super Admin |
| Suspended (manual or automatic) | Driver, Admin, Super Admin, KYC Validator, enrolling DEO, enrolling Sales & Marketing, Support |

Messages carry the new status, effective date and driver-visible reason. Never internal notes. No duplicate messages.

## 2. Flow

Status changes:

| From → To | Action | Condition |
|---|---|---|
| `pending_activation` → `active` | Activate | KYC `approved`, fee paid, consent recorded, no unresolved restriction |
| `active` → `deactivated` | Deactivate | Reason. Business closure. Data kept |
| `active` → `suspended` | Suspend (manual or automatic) | Reason. Temporary restriction. Data kept |
| `deactivated` → `active` | Reactivate | Admin review |
| `suspended` → `active` | Reactivate | Manual: issue resolved and verified. Automatic: approved replacement and KYC `approved` |

- No direct move between `deactivated` and `suspended`. Reactivate first (Q2).
- **Unresolved restriction:** checked from existing records, with no new column. Any one of these blocks activation:
  - KYC not `approved`
  - an expired document, or a replacement waiting for approval
  - a compliance hold (Q3)
  - incomplete onboarding
- Uploading or approving a replacement never restores access on its own.

What each status allows:

| Status | Sign-in | Dashboard | Portal and jobs |
|---|---|---|---|
| `pending_activation` | ✅ | ✅ (banner) | ❌ |
| `active` | ✅ | ✅ | ✅ |
| `suspended` | ✅ | ✅ (banner; can raise replacement change requests) | ❌ |
| `deactivated` | ❌ (sessions revoked) | ❌ | ❌ |

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Read status | GET | `/drivers/:driverId` |
| Change status (`activate`, `deactivate`, `suspend`, `reactivate`) | PATCH | `/drivers/:driverId/account-status` |
| History | GET | `/drivers/:driverId/status-history` |
| Sign-in check | POST | Existing login endpoint: block `deactivated`, give other non-active statuses a dashboard-only session |

Behaviour:
- **Buttons:** the action button is disabled while pending. A repeated request returns the same result.
- **Conflicts:** `updatedAt` check. A stale request gets 409.
- **Timeout:** the app checks `GET /drivers/:driverId` before any retry.
- **Sessions:**
  - `deactivated`: revoked in the same operation.
  - `suspended`: portal and job access is removed at once.
- **Commits:** the status and its history row commit together. Notifications are sent separately and never roll back the status.
- **Daily suspension job:** idempotent, uses the existing job setup, and records the system as the actor.
- Inspect the existing routes and services before adding anything new.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Account status | Yes | 4 values, separate from KYC status |
| Status updated at | Yes | |
| Reason (driver-visible) | Every manual action | 10 to 500 characters after trimming |
| Internal note | No | Admin and Super Admin only |
| History: type `ACCOUNT`, from, to, reason, by, role, source, document (optional), time | Yes | Append only |

Tables:
- `Driver`: `account_status` (add `pending_activation`), `account_status_updated_at`.
- Also `driver_status_history`, the session store, `notifications` and `AuditLog`.

Validation: role and transition (API), eligibility (API, 422), reason length (Both), `updatedAt` (API).

Sensitive: internal notes and complaint details never reach the driver. No Aadhaar, payment data, tokens or OTPs in history or messages.

## 5. Errors

| Case | Message |
|---|---|
| Missing reason (400) | "A valid reason is required for this action." |
| 409 | "This driver record was updated by someone else. Reload to see the latest information." |
| Activation blocked (422) | "The driver does not meet the activation requirements." |
| Reactivation blocked (422) | "The driver does not meet the reactivation requirements." (`REPLACEMENT_DOCUMENT_NOT_APPROVED`: "The replacement document must be approved before reactivation.") |
| Banner: awaiting activation | "Your account is awaiting activation. Please contact the support team for assistance." |
| Banner: suspended | "Your account is temporarily suspended. Please contact the support team for further information." |
| Sign-in: deactivated | "Your account has been deactivated. Please contact the support team for assistance." |
| In progress | "Updating account status. Please wait..." |
| Timeout | "We couldn't confirm the update. Checking the latest account status." |

## 6. Rules

Must:
1. Only Admin and Super Admin act, with a reason and a confirmation dialog.
2. Activation only when every condition in 2 is met. Never automatic.
3. Reactivation is always an explicit Admin action.
4. Blocking is enforced in the API and sessions, not only in the UI.

Must not:
1. KYC decisions, fee collection or refunds.
2. Account actions on the Add a Driver form.
3. Deleting driver data on deactivation or suspension.
4. A refund started by a status change.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | KYC approved, not yet activated, driver opens the portal | Blocked |
| 2 | KYC approved and fee paid, no Admin action | Stays `pending_activation` |
| 3 | Admin activates an eligible driver | `active`. Driver, Admin, Super Admin notified |
| 4 | Any other role attempts an action | 403 |
| 5 | Reason under 10 characters | 400 |
| 6 | Deactivated driver signs in or uses a session | Rejected. Sessions revoked |
| 7 | Suspended driver signs in | Dashboard with banner. Portal blocked |
| 8 | Document 15 days past expiry, no approved replacement | Auto-suspended (source `SYSTEM`). 7 roles notified |
| 9 | Replacement approved | Stays suspended until Admin reactivates |
| 10 | Auto-suspended, no approved replacement, Admin reactivates | 422 |
| 11 | Suspended → deactivated directly | Rejected |
| 12 | Two admins at once | Stale one gets 409 |
| 13 | Same action repeated | One history row, one set of notices |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 2 | Is "no direct move between `deactivated` and `suspended`" accepted? | 2026-12-08 |
| 3 | How is a compliance hold stored so it can block activation? | 2026-12-08 |
| 4 | How is "manual suspension issue resolved" checked at reactivation? | 2026-12-08 |
| 6 | Which feature blocks jobs for a non-active account (job management is not specified)? | 2026-12-08 |

Claude recommendations (proposed):
- Generic sign-in errors, so they don't reveal which accounts exist.
- End-to-end session revocation test.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-08 | First spec |
| 1.1.0 | 2026-12-11 | No credential step. Pending and suspended drivers keep dashboard sign-in |
| 1.2.0 | 2026-12-11 | Condensed. Q5 closed (Email + SMS per kyc-notifications). No requirement changed |

Original description: [driver-activation-source.md](driver-activation-source.md)
