---
feature: Profile change requests
slug: profile-change-requests
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 1.1.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Profile change requests

Edits to an active or suspended driver become change requests instead of overwriting approved data. The type of change decides who reviews it. The old data stays in use, and the driver stays active, until the change is accepted.

| Where | The 3 tabs in change-request mode. Queues on the `change-request-queue` (DEO) and `kyc-review` (validator) pages |
|---|---|
| Users | Driver, DEO, Sales & Marketing, Admin, Super Admin (raise). DEO, KYC Validator, Admin, Super Admin (decide) |
| Release | First |

## 1. Roles

| Role | Raise | Decide | Notes |
|---|---|---|---|
| Driver | Own | ❌ | Can withdraw own pending request |
| DEO | ✅ | Minor, never their own | |
| Sales & Marketing | Own enrolments (not preferences) | ❌ | |
| KYC Validator | ❌ | KYC | |
| Admin, Super Admin | ✅ | Minor and KYC, never their own | |
| Support | ❌ | ❌ | Sees status only |

Permissions:
- `driver.change_request.raise`
- `driver.change_request.decide_minor`
- `driver.change_request.decide_kyc`

Visibility: old and new values are masked per page 1.1. For example, a DEO sees only the last 4 bank digits.

Notifications (Email + SMS):

| Event | To |
|---|---|
| Minor request raised | All DEOs |
| KYC request raised | Driver's last validator (or the KYC queue if they are inactive) |
| Accepted or rejected | Driver, whoever raised it |

## 2. Flow

1. Edit a section or a document. A banner says: "Changes are reviewed before they replace the approved details."
2. The server classifies each changed field (4). If one save holds several types, the highest wins: KYC, then minor, then contact, then none.
3. The route depends on the type:
   - **None:** applied at once and logged.
   - **Contact:** an OTP goes to the new phone or email. The change applies after verification.
   - **Minor:** goes to the DEO queue.
   - **KYC:** goes to the validator.
4. While pending, the changed fields show "Change pending review" and the old value stays live. Only one open request is allowed per section or document.
5. The reviewer sees old and new values side by side, then accepts or rejects. A rejection needs a reason.
6. Accept applies the change in one transaction. Reject changes nothing.
7. Whoever raised the request can withdraw it while it is pending.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Raise (normal save endpoints) | PATCH, PUT, POST, DELETE | Section, preferences and document endpoints return `202` with a request ID |
| A driver's requests | GET | `/drivers/:driverId/change-requests` |
| Queues | GET | `/change-requests?queue=minor\|kyc` |
| Accept or reject | POST | `/change-requests/:changeRequestId/decision` |
| Withdraw | POST | `/change-requests/:changeRequestId/withdraw` |

Behaviour:
- The type is decided on the server only.
- The API rejects a decision by the person who raised the request.
- A new edit to the same section updates the open request while it is unreviewed.
- If the approved data changed after the request was raised, the decision gets 409.
- Requests are allowed on suspended drivers, so an expired document can be replaced.

## 4. Data

Change type per field:

| Type | Fields |
|---|---|
| None | Preferences |
| Contact | Phone, email |
| Minor | Emergency contact, marital status, languages, health, education, employment, experience |
| KYC | Names, date of birth, gender, parents, addresses, photo, bank and UPI, any document (add, replace, remove, number, dates) |

| Field | Required | Rule |
|---|---|---|
| Driver | Yes | Active or suspended |
| Type | Yes | `minor`, `kyc` |
| Status | Yes | `pending`, `accepted`, `rejected`, `withdrawn` |
| Items: section or document, field, old value, new value | Yes | |
| Raised by and at; decided by, at and reason | Yes / on decision | Reason required to reject |

Tables:
- `driver_change_requests`
- `driver_change_request_items`: encrypted fields hold only a reference and the last 4.
- Also `driver_status_history` and `AuditLog`.

Validation: page field rules apply to the new values (Both). Classification, no self-decision and one open request per section are checked by the API.

## 5. Errors

| Case | Message |
|---|---|
| Own request | "You can't review a change you made." |
| Data changed since the request | "The driver's details changed after this request. Reload to review again." |
| Reject without a reason | "Add a reason for rejecting this change." |
| Section already in review | "A change to this section is already being reviewed." |
| Already decided | "This change was already reviewed." |

## 6. Rules

Must:
1. Server-side classification. The highest type wins.
2. Approved data stays live until a change is accepted.
3. Maker-checker: nobody decides their own request.
4. Accept is applied in one transaction, with audit and history.

Must not:
1. Direct overwrite of minor or KYC fields on an active driver.
2. Account status changes.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | Active driver changes the shift | Applied at once |
| 2 | Active driver changes the emergency contact | Minor request. The old contact stays live |
| 3 | Active driver uploads a new police verification | KYC request. The old document stays live |
| 4 | DEO opens their own request | Blocked |
| 5 | One save changes languages and address | One KYC request with both changes |
| 6 | New phone number | OTP to the new number first |
| 7 | Reject without a reason | Blocked |
| 8 | Suspended driver uploads a new DL | KYC request created |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Does a name or date of birth change need a supporting document attached? | 2026-12-11 |
| 2 | How long can a request stay pending before Admin is alerted? | 2026-12-11 |

Claude recommendations (proposed):
- Keep the field-to-type map in config.
- Expire unreviewed minor requests after 14 days.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec, from the developer's workflow |
| 1.1.0 | 2026-12-11 | Condensed. No requirement changed |

Original description: [profile-change-requests-source.md](profile-change-requests-source.md)
