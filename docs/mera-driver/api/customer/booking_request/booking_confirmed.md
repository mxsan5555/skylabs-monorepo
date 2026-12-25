# Booking confirmed

> Source: design frame only (`screens/design/customer/code.html`, Frame 8). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Booking confirmed |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Show the accepted booking and pickup code |
| User role | Signed-in customer |
| Entry point | Driver accepted |
| Previous screen | Waiting |
| Next screen | Driver on the way |
| Related features | Live trip, Cancellation |

## 2. Functional Overview

**Shown on screen:** Pickup code, driver with phone, pickup, drop, vehicle, estimate, "Pay after the trip", Cancel booking.

| User action | Expected behaviour |
|---|---|
| Call driver | Device dialer |
| Cancel booking | Open cancel confirmation |

## 3. Backend Responsibilities

- Return the booking with code and driver contact

## 4. API Specifications

### Booking detail

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/bookings/:bookingId` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Full booking for the owner |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "id": "b_1",
    "status": "CONFIRMED",
    "startsAt": "2026-12-22T03:30:00Z",
    "pickup": {
      "label": "Home, Baner"
    },
    "drop": {
      "label": "Hinjewadi"
    },
    "pickupCode": "4829",
    "driver": {
      "name": "Suresh K",
      "rating": 4.7,
      "phone": "+91…",
      "vehicleTypes": [
        "SEDAN"
      ]
    },
    "fare": {
      "estimatePaise": 120000,
      "lines": [],
      "totalPaise": null
    },
    "timeline": [
      {
        "type": "REQUESTED",
        "at": "2026-12-22T02:45:00Z"
      }
    ],
    "paymentStatus": "NOT_DUE"
  }
}
```

**Error responses:** `NOT_FOUND` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingEvent`, `BookingFareLine`, `Payment`.

## 6. Business Logic

1. Return the code only to the booking owner and only while `CONFIRMED` or `ARRIVED`.
2. Return the driver phone only for active bookings.

## 7. Authentication and Security

- Customer can access only their own bookings; other IDs return 404.
- Store the code encrypted; it must be displayable, so it cannot be only hashed.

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
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |

## 11. Notifications and Background Processing

- Accepted: push and SMS to customer.
- Reminder before a scheduled pickup.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Fetch detail once, then listen for status changes.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings/:bookingId |
| Database | Not assessed | Design frame only | Booking, BookingEvent, BookingFareLine, Payment |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Should calls use number masking?
- Reminder timing?
