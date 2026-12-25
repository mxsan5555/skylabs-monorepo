# Verify code

> Source: design frame only (`screens/design/sign-in/code.html`, Frame 3). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Verify code |
| Application | Shared (Driver and Customer) |
| Route / URL | Not specified by the design |
| Purpose | Verify the 6 digit code and create a session |
| User role | Guest |
| Entry point | After Request OTP |
| Previous screen | Sign in |
| Next screen | Customer home, Driver home or Driver onboarding |
| Related features | Customer home, Driver home, Driver onboarding |

## 2. Functional Overview

**Shown on screen:** Masked number, Change link, six digit boxes, "Resend code in 0:30", Verify.

| User action | Expected behaviour |
|---|---|
| Enter digits | Client only |
| Verify | Check the code, create the user if new, issue tokens |
| Resend code | Enabled after the countdown; calls Request OTP again |
| Change / Back | Return to Sign in |

## 3. Backend Responsibilities

- Verify the code
- Create the account on first sign-in
- Issue access and refresh tokens
- Refresh and end sessions

## 4. API Specifications

### Verify OTP

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/auth/otp/verify` |
| Authentication | Not required |
| Authorization | None |
| Content-Type | application/json |
| Purpose | Verify the code and start a session |

**Headers:** `Content-Type`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| challengeId | uuid | Yes | Open challenge |
| code | string | Yes | Exactly 6 digits |

**Example request**

```json
{
  "challengeId": "c1f0…",
  "code": "482910"
}
```

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "accessToken": "…",
    "expiresIn": 900,
    "isNewUser": false,
    "user": {
      "id": "u_1",
      "name": "Rohan",
      "roles": [
        "customer"
      ]
    }
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `FORBIDDEN`, `RATE_LIMITED` (see section 10).

### Refresh token

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/auth/refresh` |
| Authentication | Not required |
| Authorization | Valid refresh token |
| Content-Type | application/json |
| Purpose | Rotate the refresh token and return a new access token |

**Headers:** `Content-Type`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "accessToken": "…",
    "expiresIn": 900
  }
}
```

**Error responses:** `UNAUTHORIZED` (see section 10).

### Sign out

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/auth/logout` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Revoke the current session |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 204**

Empty body.

**Error responses:** `UNAUTHORIZED` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Request OTP | `POST /auth/otp/request` | [sign_in/sign_in.md](sign_in.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `User`, `OtpChallenge`, `RefreshSession`, `AuditLog`.

## 6. Business Logic

1. Load the challenge; reject if used, expired or out of attempts.
2. Compare hashes in constant time; on mismatch increment attempts.
3. On match mark the challenge used, in one transaction with user creation and session creation.
4. Reject blocked accounts.
5. Return access token; set the refresh token as an HttpOnly, Secure cookie on web (secure storage on mobile).

```mermaid
sequenceDiagram
  participant U as App
  participant A as API
  participant S as SMS/Email
  U->>A: POST /auth/otp/request
  A->>S: queue code
  A-->>U: 202 challengeId
  U->>A: POST /auth/otp/verify
  alt correct
    A-->>U: 200 tokens and user
  else wrong
    A-->>U: 400 OTP_INCORRECT attemptsLeft
  else expired
    A-->>U: 410 OTP_EXPIRED
  end
```

## 7. Authentication and Security

- Short access token (15 min proposed), rotated refresh token with reuse detection.
- CSRF protection on the cookie-based refresh route (SameSite plus origin check).
- Attempt limit per challenge and rate limit per IP.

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
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

- `auth.otp.verified`, `auth.user.created`, `auth.logout`
- Refresh token reuse (security alert)

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Start the 30 s countdown from `resendAfterSeconds`.
2. Call Verify OTP; disable the button while pending.
3. Route by role and onboarding state from the response.
4. On failure show the incorrect or expired state.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /auth/otp/verify, POST /auth/refresh, POST /auth/logout, POST /auth/otp/request |
| Database | Not assessed | Design frame only | User, OtpChallenge, RefreshSession, AuditLog |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Token lifetimes are proposals.
- Where is the new user's name collected? Home greets by name but no frame captures it.
- Can one account be both customer and driver? "Switch to driver mode" suggests yes.
