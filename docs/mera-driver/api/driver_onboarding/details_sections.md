# Your details (step 1 of 4)

> Source: design frame only (`screens/design/driver-onboarding/code.html`, Frame 1). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Your details (step 1 of 4) |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Show which detail sections are complete |
| User role | Signed-in driver applicant |
| Entry point | New driver after sign-in |
| Previous screen | Verify code |
| Next screen | Documents |
| Related features | Sign in, Driver account, Driver support |

## 2. Functional Overview

**Shown on screen:** Progress 1 of 4; rows Personal, Address, Health, Bank (Required), Education, Employment (optional); Next disabled.

| User action | Expected behaviour |
|---|---|
| Open a section | Loads and saves that section (section forms are not designed) |
| Next: Documents | Enabled when all required sections are complete |

## 3. Backend Responsibilities

- Create the draft application on first visit
- Return completion per section
- Save each section

## 4. API Specifications

### Get my application

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/application` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Status, step completion, sections, documents, preferences and review items |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "id": "app_1",
    "status": "DRAFT",
    "sections": [
      {
        "key": "personal",
        "required": true,
        "complete": false
      }
    ],
    "documentsComplete": false,
    "preferencesComplete": false,
    "feePaid": false,
    "issues": []
  }
}
```

**Error responses:** `UNAUTHORIZED`, `FORBIDDEN` (see section 10).

### Save a detail section

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PUT |
| Endpoint | `/driver/application/sections/:section` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Create or replace one section |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| section | enum | `personal`, `address`, `health`, `bank`, `education`, `employment` |

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| data | object | Yes | Schema per section; fields to be defined, no form is designed |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "key": "personal",
    "complete": true
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `CONFLICT` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `DriverProfile`, `DriverApplication`, `ApplicationSection`, `BankAccount`.

Bank details go to `BankAccount` (encrypted), not the section JSON.

## 6. Business Logic

1. Get or create the draft application for the user.
2. Validate the section with its own schema and upsert it.
3. Recompute completion; Next is allowed when the four required sections are complete.

## 7. Authentication and Security

- Applicant can read and write only their own application.
- Editing is allowed only in `DRAFT` or `CHANGES_REQUESTED`.
- Encrypt bank and health data at rest; return bank numbers masked.
- Collect only the health data actually required, with consent.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

- `application.section.saved` (section key only, no values)

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Call Get my application on load and render Required or done per row.
2. After saving a section, refetch and enable Next.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /driver/application, PUT /driver/application/sections/:section |
| Database | Not assessed | Design frame only | DriverProfile, DriverApplication, ApplicationSection, BankAccount |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Fields of all six sections are not designed. This blocks the section schemas.
- What health data is required and why?
- Who verifies bank details (penny drop)?
