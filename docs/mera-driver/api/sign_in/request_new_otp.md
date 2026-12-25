# Verify code: request new OTP

> Source: design frame only (`screens/design/sign-in/code.html`, Frame 5). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Verify code: request new OTP |
| Application | Shared (Driver and Customer) |
| Route / URL | Not specified by the design |
| Purpose | Recover from an expired code |
| User role | Guest |
| Entry point | Code expiry |
| Previous screen | Verify code |
| Next screen | Verify code |
| Related features | Customer home, Driver home, Driver onboarding |

## 2. Functional Overview

**Shown on screen:** Disabled digit boxes, "Code expired", Request new OTP.

| User action | Expected behaviour |
|---|---|
| Request new OTP | Call Request OTP with the same identifier |
| Change / Back | Return to Sign in |

## 3. Backend Responsibilities

- Reject expired codes and issue a new challenge.

## 4. API Specifications

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Request OTP | `POST /auth/otp/request` | [sign_in/sign_in.md](sign_in.md) |
| Verify OTP | `POST /auth/otp/verify` | [sign_in/verify_code.md](verify_code.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `OtpChallenge`.

## 6. Business Logic

1. A challenge past `expiresAt` is rejected even if the digits match.
2. A new request replaces the old challenge.

## 7. Authentication and Security

- Resend cooldown and hourly cap apply.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Code expired | 410 | OTP_EXPIRED | Disable inputs, offer a new code |
| Resend too soon | 429 | RATE_LIMITED | Show wait time |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |

## 11. Notifications and Background Processing

- New OTP by SMS or email.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Enter this state from the client timer or a 410 response.
2. After 202 clear the inputs and restart the countdown.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /auth/otp/request, POST /auth/otp/verify |
| Database | Not assessed | Design frame only | OtpChallenge |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- OTP lifetime is not shown; 5 minutes proposed.
