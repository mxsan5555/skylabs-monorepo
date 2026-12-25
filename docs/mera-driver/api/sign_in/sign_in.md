# Sign in or create account

> Source: design frame only (`screens/design/sign-in/code.html`, Frame 1). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Sign in or create account |
| Application | Shared (Driver and Customer) |
| Route / URL | Not specified by the design |
| Purpose | Start passwordless sign-in or sign-up by mobile, email or Google |
| User role | Guest |
| Entry point | App launch, or after sign out |
| Previous screen | None |
| Next screen | Verify code |
| Related features | Customer home, Driver home, Driver onboarding |

## 2. Functional Overview

**Shown on screen:** Method toggle (Mobile / Email), mobile number with +91 prefix, Send code, Continue with Google, Terms and Privacy links.

| User action | Expected behaviour |
|---|---|
| Toggle Mobile / Email | Client only; changes the input |
| Type number | Client validation; Send code stays disabled until valid |
| Send code | Create an OTP challenge and deliver a 6 digit code |
| Continue with Google | Verify the Google identity and sign in or create the account |
| Terms / Privacy | Static content; no API |

## 3. Backend Responsibilities

- Normalise and validate the identifier
- Generate, hash and store a 6 digit OTP
- Send it by SMS or email
- Verify Google identity

## 4. API Specifications

### Request OTP

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/auth/otp/request` |
| Authentication | Not required |
| Authorization | None |
| Content-Type | application/json |
| Purpose | Send a 6 digit code |

**Headers:** `Content-Type`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| channel | enum | Yes | `mobile` or `email` |
| identifier | string | Yes | Mobile: 10 digits, stored as +91XXXXXXXXXX. Email: valid address, lower-cased |

**Example request**

```json
{
  "channel": "mobile",
  "identifier": "9876543210"
}
```

**Success response: 202**

```json
{
  "success": true,
  "data": {
    "challengeId": "c1f0…",
    "maskedIdentifier": "+91 98xxxxxx21",
    "expiresInSeconds": 300,
    "resendAfterSeconds": 30
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `RATE_LIMITED` (see section 10).

### Google sign-in

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/auth/google` |
| Authentication | Not required |
| Authorization | None |
| Content-Type | application/json |
| Purpose | Exchange a Google ID token for app tokens |

**Headers:** `Content-Type`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| idToken | string | Yes | Signature, audience, issuer and expiry checked server-side |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "accessToken": "…",
    "expiresIn": 900,
    "isNewUser": true,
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

**Error responses:** `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `User`, `OtpChallenge`, `RefreshSession`, `AuditLog`.

## 6. Business Logic

1. Validate `channel` and `identifier`.
2. Enforce resend cooldown and per-identifier and per-IP limits.
3. Invalidate any open challenge for the identifier.
4. Generate a cryptographically random code; store only its hash with expiry and attempt counter.
5. Queue delivery; respond the same way whether or not the account exists.
6. The account is created at verification, not here.

## 7. Authentication and Security

- No account enumeration: identical response for new and existing identifiers.
- Rate limit per identifier and per IP to stop SMS pumping.
- OTP hashed at rest, short expiry, limited attempts.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

- Send SMS/email from a queue so the request does not wait on the provider.
- Keep rate-limit counters in a shared store if more than one instance runs.

## 9. Third-Party Integrations

- SMS provider (not named by the design): API key, template ID; 5 s timeout, one retry, no retry after accept.
- Email provider for the email channel.
- Google Identity: client ID; verify the ID token against Google keys.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |

## 11. Notifications and Background Processing

- OTP message by SMS or email.

## 12. Logging and Monitoring

- `otp.requested` (masked identifier, IP)
- Provider failures and latency
- `auth.google` success and failure

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Validate locally, then call Request OTP.
2. Show a spinner on Send code and block double taps.
3. On 202 keep `challengeId` in memory and open Verify code.
4. On 400 show the field error (see Sign in error). On 429 show the wait time.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /auth/otp/request, POST /auth/google |
| Database | Not assessed | Design frame only | User, OtpChallenge, RefreshSession, AuditLog |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Which role does a new account get (customer or driver)? No frame asks for it.
- Is the country code fixed to +91?
- The email variant of this frame is not designed.
- Which SMS provider and DLT template?
