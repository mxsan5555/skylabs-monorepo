# Waiting for the driver to accept

> Source: design frame only (`screens/design/customer/code.html`, Frame 6). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Waiting for the driver to accept |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Wait for the driver's answer |
| User role | Signed-in customer |
| Entry point | After Send request |
| Previous screen | Booking form |
| Next screen | Booking confirmed or declined |
| Related features | Cancellation |

## 2. Functional Overview

**Shown on screen:** Progress, expiry countdown, driver, time, route, Cancel request.

| User action | Expected behaviour |
|---|---|
| Wait | Receive status updates |
| Cancel request | Cancel with no fee |

## 3. Backend Responsibilities

- Report booking status until resolved

## 4. API Specifications

### Booking live status

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/bookings/:bookingId/status` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Small payload for polling |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| bookingId | uuid | Own booking |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "REQUESTED",
    "offerExpiresAt": "2026-12-22T02:54:00Z",
    "etaMinutes": null,
    "driverLocation": null,
    "freeWaitEndsAt": null
  }
}
```

**Error responses:** `NOT_FOUND` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Cancel booking | `POST /bookings/:bookingId/cancel` | [customer/bookings/cancel_booking.md](../bookings/cancel_booking.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingOffer`.

## 6. Business Logic

1. If the offer has expired, report `EXPIRED` even before the sweep job runs.

## 7. Authentication and Security

- Customer can access only their own bookings; other IDs return 404.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Push an event on change; poll every 5 s as fallback.
- Keep this query index-only and cheap.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Cancel after acceptance race | 409 | CONFLICT | Show confirmed state |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |

## 11. Notifications and Background Processing

- Expired: push to customer.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Countdown from `offerExpiresAt`.
2. On CONFIRMED open Booking confirmed; on DECLINED or EXPIRED open Declined.
3. Stop polling when the screen closes.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings/:bookingId/status, POST /bookings/:bookingId/cancel |
| Database | Not assessed | Design frame only | Booking, BookingOffer |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Realtime choice: polling, SSE or WebSocket?
- Expired state has no own design; assumed same as declined.
