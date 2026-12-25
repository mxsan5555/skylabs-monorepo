# KYC status: changes requested

> Source: design frame only (`screens/design/driver-onboarding/code.html`, Frame 5). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | KYC status: changes requested |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Show review progress and the items to fix |
| User role | Signed-in driver applicant |
| Entry point | Notification, or app open while status is changes requested |
| Previous screen | Submit application |
| Next screen | Documents, then status in review |
| Related features | Sign in, Driver account, Driver support |

## 2. Functional Overview

**Shown on screen:** Timeline Submitted, In review, Decision; To fix list (licence photo blurry, face not clear); Fix and resubmit; Contact Support.

| User action | Expected behaviour |
|---|---|
| Open an issue row | Go to that upload |
| Fix and resubmit | Send back to review once every issue has a new upload |
| Contact Support | Open driver support |

## 3. Backend Responsibilities

- Return status, timeline and issues
- Accept resubmission

## 4. API Specifications

### Resubmit application

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/application/resubmit` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Return a corrected application to review |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "IN_REVIEW"
  }
}
```

**Error responses:** `CONFLICT` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Get my application | `GET /driver/application` | [driver_onboarding/details_sections.md](details_sections.md) |
| Upload document | `POST /driver/application/documents` | [driver_onboarding/documents.md](documents.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `DriverApplication`, `DriverDocument`, `ReviewIssue`.

## 6. Business Logic

1. Only valid from `CHANGES_REQUESTED`.
2. Every open issue must have a newer document or section update.
3. Close issues and set `IN_REVIEW` in one transaction.

## 7. Authentication and Security

- Applicant can read and write only their own application.
- Editing is allowed only in `DRAFT` or `CHANGES_REQUESTED`.
- Do not expose reviewer identity or internal notes.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Open issues remain | 409 | ISSUES_UNRESOLVED | Return the open items |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Changes requested: push and SMS to the driver.
- Resubmitted: alert to reviewers.

## 12. Logging and Monitoring

- `application.status.changed` with old and new status

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load application and render `issues` and timeline.
2. Upload fixes, then call Resubmit and show In review.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /driver/application/resubmit, GET /driver/application, POST /driver/application/documents |
| Database | Not assessed | Design frame only | DriverApplication, DriverDocument, ReviewIssue |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Reviewer-side actions are needed to create issues; no admin screen was supplied.
- Limit on resubmissions?
