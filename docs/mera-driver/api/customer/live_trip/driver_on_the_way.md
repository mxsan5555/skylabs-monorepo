# Driver is on the way

> Source: design frame only (`screens/design/customer/code.html`, Frame 9). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Driver is on the way |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Track the driver to the pickup |
| User role | Signed-in customer |
| Entry point | Home card, notification, confirmed booking |
| Previous screen | Booking confirmed |
| Next screen | Driver has arrived |
| Related features | Driver active trip |

## 2. Functional Overview

**Shown on screen:** Live map, arrival ETA and progress, driver with area and Call, pickup code, Cancel booking.

| User action | Expected behaviour |
|---|---|
| Watch map | Position updates |
| Call | Device dialer |
| Cancel booking | Open cancel confirmation |

## 3. Backend Responsibilities

- Serve driver position and ETA to the booking owner

## 4. API Specifications

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Booking detail | `GET /bookings/:bookingId` | [customer/booking_request/booking_confirmed.md](../booking_request/booking_confirmed.md) |
| Booking live status | `GET /bookings/:bookingId/status` | [customer/booking_request/waiting_for_driver.md](../booking_request/waiting_for_driver.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `DriverLocation`, `BookingEvent`.

## 6. Business Logic

1. Return position only between driver departure and trip end.
2. ETA from the directions service, recalculated at intervals, not on every poll.

## 7. Authentication and Security

- Customer can access only their own bookings; other IDs return 404.
- Driver location is never available outside an active booking.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Cache the latest position and ETA; fan out updates through one channel per booking.

## 9. Third-Party Integrations

- Maps tiles on the client; directions for ETA with cached fallback.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |

## 11. Notifications and Background Processing

- Driver nearby: push.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load detail, poll or subscribe for position every few seconds.
2. If the position is stale show the last update time.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings/:bookingId, GET /bookings/:bookingId/status |
| Database | Not assessed | Design frame only | Booking, DriverLocation, BookingEvent |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- When does "on the way" start? The driver screens have no "start driving" action.
