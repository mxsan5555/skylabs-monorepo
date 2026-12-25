# Sign in: invalid input

> Source: design frame only (`screens/design/sign-in/code.html`, Frame 2). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Sign in: invalid input |
| Application | Shared (Driver and Customer) |
| Route / URL | Not specified by the design |
| Purpose | Show that the mobile number is invalid |
| User role | Guest |
| Entry point | Invalid number on Sign in |
| Previous screen | Sign in |
| Next screen | Verify code after correction |
| Related features | Customer home, Driver home, Driver onboarding |

## 2. Functional Overview

**Shown on screen:** Entered value `98765`, alert "Enter a valid 10-digit mobile number", Send code disabled.

| User action | Expected behaviour |
|---|---|
| Edit number | Client revalidates and clears the alert |
| Send code | Disabled until valid |

## 3. Backend Responsibilities

- No separate operation. The server repeats the same validation on Request OTP and returns field errors.

## 4. API Specifications

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Request OTP | `POST /auth/otp/request` | [sign_in/sign_in.md](sign_in.md) |

## 5. Database Schema

No database access for this screen.

## 6. Business Logic

1. Server rule equals the client rule: exactly 10 digits for mobile.

## 7. Authentication and Security

- Never trust the disabled button; validate on the server.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Mobile number not 10 digits | 400 | VALIDATION_ERROR | `details.identifier`: "Enter a valid 10-digit mobile number" |
| Too many code requests | 429 | RATE_LIMITED | Show wait time |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Client shows this state without calling the API.
2. If the server returns 400, map `details.identifier` to the same alert.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /auth/otp/request |
| Database | Not Required | Design frame only | None |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Should numbers be limited to Indian mobile ranges (starting 6 to 9)?
