# Trips list

> Source: design frame only (`screens/design/driver/code.html`, Frame 5). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Trips list |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Browse upcoming, completed and cancelled jobs |
| User role | Approved driver |
| Entry point | Trips tab |
| Previous screen | Driver home |
| Next screen | Job detail |
| Related features | Earnings |

## 2. Functional Overview

**Shown on screen:** Search button, tabs with counts, month groups, cards with status, penalty tag, date, customer, route, earning, rating.

| User action | Expected behaviour |
|---|---|
| Change tab | Reload with status filter |
| Search | Filter by customer, area or job number |
| Open card | Job detail |
| Scroll | Load next page |

## 3. Backend Responsibilities

- Paginated job list with counts and search

## 4. API Specifications

### List my jobs

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/bookings` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Driver job list |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| tab | enum | No | `upcoming` (default), `completed`, `cancelled` |
| q | string | No | Max 60 |
| cursor | string | No |  |
| limit | int | No | 1 to 50, default 20 |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "id": "b_1",
      "jobNo": "MD-1042",
      "status": "COMPLETED",
      "hasPenalty": true,
      "startsAt": "2026-12-22T03:42:00Z",
      "customerName": "Rohan",
      "pickup": "Baner",
      "drop": "Hinjewadi",
      "earningPaise": 98000,
      "rating": 4
    }
  ],
  "meta": {
    "nextCursor": null,
    "counts": {
      "upcoming": 1,
      "completed": 48,
      "cancelled": 2
    }
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `Rating`, `LedgerEntry`.

## 6. Business Logic

1. Upcoming: confirmed, arrived or in progress. Completed. Cancelled: cancelled, declined or expired (confirm).
2. Sort upcoming ascending, others descending by start time.

## 7. Authentication and Security

- Driver sees only offers and bookings assigned to them; other IDs return 404.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Index `(driverId, status, startsAt)`.
- Join rating and penalty in one query to avoid N+1.
- Cursor pagination.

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

1. Load the Upcoming tab; show skeleton, then list or empty state.
2. Debounce search by 300 ms.
3. Group by month on the client.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /driver/bookings |
| Database | Not assessed | Design frame only | Booking, Rating, LedgerEntry |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Do declined and expired requests appear under Cancelled?
- Empty states are not designed.
