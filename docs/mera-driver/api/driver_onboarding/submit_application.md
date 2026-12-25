# Submit application (step 4 of 4)

> Source: design frame only (`screens/design/driver-onboarding/code.html`, Frame 4). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Submit application (step 4 of 4) |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Accept terms, pay the application fee and submit for KYC |
| User role | Signed-in driver applicant |
| Entry point | Next from preferences |
| Previous screen | How you want to work |
| Next screen | Application status (not designed for the pending state) |
| Related features | Sign in, Driver account, Driver support |

## 2. Functional Overview

**Shown on screen:** Three done checks; fee with "Not refunded if KYC fails"; consent checkbox; Pay and submit disabled.

| User action | Expected behaviour |
|---|---|
| Accept checkbox | Enables Pay |
| Pay and submit | Create a payment order, open checkout, verify, then submit |

## 3. Backend Responsibilities

- Re-check completeness
- Record consent
- Create and verify the fee payment
- Move the application to review

## 4. API Specifications

### Start submission

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/application/submit` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Record consent and create the fee order |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`, `Idempotency-Key` (required)

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| acceptTerms | boolean | Yes | Must be true |
| termsVersion | string | Yes | Current version |

**Example request**

```json
{
  "acceptTerms": true,
  "termsVersion": "1.0"
}
```

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "paymentId": "pay_1",
    "gatewayOrderId": "order_…",
    "amountPaise": 50000,
    "currency": "INR"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `CONFLICT` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Get my application | `GET /driver/application` | [driver_onboarding/details_sections.md](details_sections.md) |
| Verify payment | `POST /payments/:paymentId/verify` | [customer/payment/trip_complete_payment.md](../customer/payment/trip_complete_payment.md) |
| Gateway webhook | `POST /webhooks/razorpay` | [customer/payment/trip_complete_payment.md](../customer/payment/trip_complete_payment.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `DriverApplication`, `Payment`, `Consent`.

## 6. Business Logic

1. Require all required sections, documents and preferences; else 409.
2. Store consent with terms and fee-rule versions.
3. Read the fee from server configuration; never from the client.
4. Create a gateway order.
5. After verified capture set status `SUBMITTED` in the same transaction as the payment update.
6. If already paid and resubmitting after changes, skip payment (confirm).

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SUBMITTED: fee captured
  SUBMITTED --> IN_REVIEW
  IN_REVIEW --> CHANGES_REQUESTED
  CHANGES_REQUESTED --> IN_REVIEW: resubmit
  IN_REVIEW --> APPROVED
  IN_REVIEW --> REJECTED
```

## 7. Authentication and Security

- Applicant can read and write only their own application.
- Editing is allowed only in `DRAFT` or `CHANGES_REQUESTED`.
- Idempotency key prevents double charge.
- Payment is trusted only after signature verification or webhook.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

- Razorpay (assumed; the design names only UPI, Card, Cash): key ID, key secret, webhook secret; 10 s timeout; reconcile pending orders.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Application incomplete | 409 | APPLICATION_INCOMPLETE | Return missing items |
| Payment failed or cancelled | 402 | PAYMENT_FAILED | Stay on the screen; retry |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Application received: in-app and SMS.
- Internal alert to reviewers.

## 12. Logging and Monitoring

- `application.submitted`, payment events, consent record

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Call Start submission, open gateway checkout.
2. Send the gateway result to Verify payment.
3. On success show application status; if the app closes, the webhook completes it.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /driver/application/submit, GET /driver/application, POST /payments/:paymentId/verify, POST /webhooks/razorpay |
| Database | Not assessed | Design frame only | DriverApplication, Payment, Consent |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Fee amount and refund rule must come from configuration; the frame value is a sample.
- Is the fee charged again on resubmission?
- No "under review" or "approved" screen is designed.
- Who reviews applications? No admin screen was supplied.
