# Verify code: incorrect OTP

> Source: design frame only (`screens/design/sign-in/code.html`, Frame 4). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Verify code: incorrect OTP |
| Application | Shared (Driver and Customer) |
| Route / URL | Not specified by the design |
| Purpose | Report a wrong code and the attempts left |
| User role | Guest |
| Entry point | Wrong code submitted |
| Previous screen | Verify code |
| Next screen | Verify code success, or Request new OTP |
| Related features | Customer home, Driver home, Driver onboarding |

## 2. Functional Overview

**Shown on screen:** Entered digits, "Incorrect code. Check and try again (2 attempts left).", Resend code, Verify.

| User action | Expected behaviour |
|---|---|
| Verify | Re-check; decrements attempts on failure |
| Resend code | New challenge; old code stops working |

## 3. Backend Responsibilities

- Failure path of Verify OTP: return the remaining attempts.

## 4. API Specifications

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Verify OTP | `POST /auth/otp/verify` | [sign_in/verify_code.md](verify_code.md) |
| Request OTP | `POST /auth/otp/request` | [sign_in/sign_in.md](sign_in.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `OtpChallenge`.

## 6. Business Logic

1. Increment `attempts` atomically (conditional update) so parallel guesses cannot exceed the limit.
2. Return `attemptsLeft`. At 0 the challenge is dead and a new code is required.

## 7. Authentication and Security

- Brute force: 3 attempts per challenge (inferred from "2 attempts left") plus resend cooldown.
- Same message for every wrong code.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Wrong code | 400 | OTP_INCORRECT | `details.attemptsLeft` |
| No attempts left | 429 | OTP_ATTEMPTS_EXCEEDED | Force a new code |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

- `auth.otp.failed` with attempt number

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Show the server `attemptsLeft` in the alert.
2. Keep Resend available.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /auth/otp/verify, POST /auth/otp/request |
| Database | Not assessed | Design frame only | OtpChallenge |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Confirm the maximum attempts (3 is inferred).
- Is there a temporary lock after repeated dead challenges?
