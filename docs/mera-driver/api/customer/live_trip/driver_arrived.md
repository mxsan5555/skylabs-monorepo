# Driver has arrived

> Source: design frame only (`screens/design/customer/code.html`, Frame 10). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Driver has arrived |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Share the pickup code and see the free wait |
| User role | Signed-in customer |
| Entry point | Driver marks arrived |
| Previous screen | Driver on the way |
| Next screen | Trip in progress |
| Related features | Driver active trip |

## 2. Functional Overview

**Shown on screen:** Map, Arrived, code, "Free wait 3:40 left", driver with Call.

| User action | Expected behaviour |
|---|---|
| Share code | Spoken or shown to the driver |
| Call | Device dialer |

## 3. Backend Responsibilities

- Report arrival and free-wait end time

## 4. API Specifications

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Booking detail | `GET /bookings/:bookingId` | [customer/booking_request/booking_confirmed.md](../booking_request/booking_confirmed.md) |
| Booking live status | `GET /bookings/:bookingId/status` | [customer/booking_request/waiting_for_driver.md](../booking_request/waiting_for_driver.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `DriverLocation`, `BookingEvent`.

## 6. Business Logic

1. `freeWaitEndsAt` = `arrivedAt` + configured free wait.
2. Wait charges start after it.

## 7. Authentication and Security

- Customer can access only their own bookings; other IDs return 404.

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

- Arrived: push and SMS.
- Free wait ending: push.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Count down from `freeWaitEndsAt`, then show that charges apply.
2. Switch to in-progress when status changes.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings/:bookingId, GET /bookings/:bookingId/status |
| Database | Not assessed | Design frame only | Booking, DriverLocation, BookingEvent |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Wait charge rate and free minutes belong in pricing configuration.
- Is there a no-show cancellation?
