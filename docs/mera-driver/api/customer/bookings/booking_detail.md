# Booking detail (completed, unpaid)

> Source: design frame only (`screens/design/customer/code.html`, Frame 16). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Booking detail (completed, unpaid) |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Review a booking and pay what is due |
| User role | Signed-in customer |
| Entry point | My bookings or notification |
| Previous screen | My bookings |
| Next screen | Payment |
| Related features | Payment, Support |

## 2. Functional Overview

**Shown on screen:** Payment due, route, driver with Call, timeline, fare lines, total, Pay, more options.

| User action | Expected behaviour |
|---|---|
| Pay | Same payment flow as Trip complete |
| Call | Device dialer |
| More options | Not designed |

## 3. Backend Responsibilities

- Return detail with timeline and payment state

## 4. API Specifications

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Booking detail | `GET /bookings/:bookingId` | [customer/booking_request/booking_confirmed.md](../booking_request/booking_confirmed.md) |
| Start payment | `POST /bookings/:bookingId/payments` | [customer/payment/trip_complete_payment.md](../payment/trip_complete_payment.md) |
| Verify payment | `POST /payments/:paymentId/verify` | [customer/payment/trip_complete_payment.md](../payment/trip_complete_payment.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingEvent`, `BookingFareLine`, `Payment`.

## 6. Business Logic

1. Show Pay only when completed and not paid.

## 7. Authentication and Security

- Customer can access only their own records; other IDs return 404.
- Hide the driver phone after the retention window.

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

None.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Fetch detail; Pay opens method selection and runs the payment flow.
2. Refetch after verification.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings/:bookingId, POST /bookings/:bookingId/payments, POST /payments/:paymentId/verify |
| Database | Not assessed | Design frame only | Booking, BookingEvent, BookingFareLine, Payment |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Is there a due date or penalty for unpaid trips?
- The frame shows no method selector before Pay.
