# My bookings

> Source: design frame only (`screens/design/customer/code.html`, Frame 15). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | My bookings |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | List upcoming and past bookings |
| User role | Signed-in customer |
| Entry point | Bookings tab |
| Previous screen | Customer home |
| Next screen | Booking detail or live trip |
| Related features | Payments |

## 2. Functional Overview

**Shown on screen:** Upcoming / Past tabs; cards with driver, time, status (On the way, Confirmed, Payment due), route, amount.

| User action | Expected behaviour |
|---|---|
| Change tab | Reload |
| Open card | Detail or live screen |

## 3. Backend Responsibilities

- Paginated booking list

## 4. API Specifications

### List my bookings

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/bookings` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Customer booking list |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| tab | enum | No | `upcoming` (default), `past` |
| cursor | string | No |  |
| limit | int | No | 1 to 50, default 20 |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "id": "b_1",
      "status": "CONFIRMED",
      "paymentStatus": "NOT_DUE",
      "driverName": "Suresh K",
      "startsAt": "2026-12-22T03:30:00Z",
      "pickup": "Home, Baner",
      "drop": "Hinjewadi",
      "amountPaise": 120000
    }
  ],
  "meta": {
    "nextCursor": null
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `DriverProfile`, `Payment`.

## 6. Business Logic

1. Upcoming: requested, confirmed, arrived, in progress. Past: all others.
2. "On the way" and "Payment due" are display labels derived from status and payment.

## 7. Authentication and Security

- Customer can access only their own records; other IDs return 404.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Index `(customerId, status, startsAt)`; join driver to avoid N+1.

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

1. Load Upcoming; skeleton, empty and retry states.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings |
| Database | Not assessed | Design frame only | Booking, DriverProfile, Payment |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Frame 15 shows "Open menu" but the menu is not designed.
- The frame lists a payment-due trip next to upcoming ones; which tab holds it?
