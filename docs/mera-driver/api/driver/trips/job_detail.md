# Job detail (completed)

> Source: design frame only (`screens/design/driver/code.html`, Frame 4). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Job detail (completed) |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Show one job with timeline, earning breakdown and rating |
| User role | Approved driver |
| Entry point | Trips list or trip completion |
| Previous screen | Trips list |
| Next screen | Driver home |
| Related features | Earnings, Support |

## 2. Functional Overview

**Shown on screen:** Job number, status, time range, customer with Call, pickup and drop, distance and duration, five-step timeline, fare, penalty, earning, rating received.

| User action | Expected behaviour |
|---|---|
| More options | Not designed (report issue) |
| Call | Device dialer |
| Back to home | Client navigation |

## 3. Backend Responsibilities

- Return one job with timeline and money lines

## 4. API Specifications

### Job detail

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/bookings/:bookingId` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | One job of the driver |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| bookingId | uuid | Assigned to caller |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "jobNo": "MD-1042",
    "status": "COMPLETED",
    "customer": {
      "name": "Rohan",
      "phone": null
    },
    "pickup": "Baner",
    "drop": "Hinjewadi",
    "distanceKm": 18.4,
    "durationMin": 46,
    "timeline": [
      {
        "type": "ACCEPTED",
        "at": "2026-12-22T03:30:00Z"
      }
    ],
    "farePaise": 100000,
    "penaltyPaise": 2000,
    "earningPaise": 98000,
    "ratingReceived": 5
  }
}
```

**Error responses:** `NOT_FOUND` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingEvent`, `LedgerEntry`, `Rating`.

## 6. Business Logic

1. Earning = driver fare minus penalties, read from the ledger, never recalculated on read.
2. Hide the customer phone after a retention window.

## 7. Authentication and Security

- Driver sees only offers and bookings assigned to them; other IDs return 404.
- Minimise customer personal data on past jobs.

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

None.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Fetch by ID; show skeleton.
2. On 404 show not found and return to Trips.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /driver/bookings/:bookingId |
| Database | Not assessed | Design frame only | Booking, BookingEvent, LedgerEntry, Rating |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Should the driver still see the phone number after completion? The frame shows it.
- Penalty rules (when and how much) are undefined.
