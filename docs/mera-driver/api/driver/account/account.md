# Driver account

> Source: design frame only (`screens/design/driver/code.html`, Frame 7). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Driver account |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Profile summary and links to settings |
| User role | Approved driver |
| Entry point | Account from navigation (entry control not shown in the design) |
| Previous screen | Driver home |
| Next screen | Documents, Job preferences, Earnings, Support, Sign in |
| Related features | Onboarding, Earnings, Support |

## 2. Functional Overview

**Shown on screen:** Photo, name, rating and count, KYC badge, licence expiry warning with Update, menu rows, Sign out.

| User action | Expected behaviour |
|---|---|
| Update licence | Upload a new licence |
| Menu rows | Open the section |
| Sign out | Revoke session and remove push token |

## 3. Backend Responsibilities

- Return profile header and alerts
- Update profile settings
- Renew documents after approval

## 4. API Specifications

### Driver profile

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/profile` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Header and alerts |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "name": "Suresh K",
    "photoUrl": "https://…",
    "rating": 4.7,
    "ratingCount": 120,
    "kycStatus": "APPROVED",
    "alerts": [
      {
        "type": "LICENCE_EXPIRING",
        "days": 12
      }
    ]
  }
}
```

### Update personal settings

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PATCH |
| Endpoint | `/driver/profile` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Edit allowed profile fields and language |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| name | string | No | 2 to 60 |
| languages | string[] | No | Reference list |
| appLanguage | string | No | Supported locale |
| about | string | No | Max 500 |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "name": "Suresh K"
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Upload document | `POST /driver/application/documents` | [driver_onboarding/documents.md](../../driver_onboarding/documents.md) |
| Save job preferences | `PUT /driver/preferences` | [driver_onboarding/job_preferences.md](../../driver_onboarding/job_preferences.md) |
| Get payout account | `GET /driver/payout-account` | [driver/earnings/earnings.md](../earnings/earnings.md) |
| Sign out | `POST /auth/logout` | [sign_in/verify_code.md](../../sign_in/verify_code.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `User`, `DriverProfile`, `DriverDocument`, `Vehicle`.

## 6. Business Logic

1. Rating is a stored average updated when ratings arrive.
2. Licence alert when expiry is within a configured window.
3. A renewed licence after approval goes to review; old licence stays valid until it expires.
4. Verified identity fields are not editable directly.

## 7. Authentication and Security

- Self only.
- Signed URL for the photo.
- Sign out revokes the refresh session.

Baseline controls: [conventions.md](../../_shared/conventions.md).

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

## 11. Notifications and Background Processing

- Scheduled licence expiry reminders.
- Block going online after expiry.

## 12. Logging and Monitoring

- `profile.updated`, `licence.renewal.submitted`

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load profile on open.
2. On Sign out call logout, clear tokens, go to Sign in.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /driver/profile, PATCH /driver/profile, POST /driver/application/documents, PUT /driver/preferences, GET /driver/payout-account, POST /auth/logout |
| Database | Not assessed | Design frame only | User, DriverProfile, DriverDocument, Vehicle |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Personal details, Vehicles, Language, Terms and Privacy screens are not designed.
- The bottom navigation has no Account item; how is this screen opened?
- Document upload after approval: `doc_upload` is specified for applications; confirm the renewal rule.
