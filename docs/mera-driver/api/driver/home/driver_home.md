# Driver home

> Source: design frame only (`screens/design/driver/code.html`, Frame 1). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Driver home |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Go online and see today's summary |
| User role | Approved driver |
| Entry point | Sign in as approved driver; Home tab |
| Previous screen | Verify code |
| Next screen | Incoming request, Trips, Earnings, Notifications |
| Related features | Trip execution, Earnings, Notifications |

## 2. Functional Overview

**Shown on screen:** Online switch and state, instant jobs switch, new request count, today trips / online hours / earnings, next job, bottom navigation with request badge.

| User action | Expected behaviour |
|---|---|
| Go online switch | Change availability |
| Instant jobs switch | Change instant job preference |
| View requests | Open pending offers |
| Next job row | Open the booking |
| Notifications | Open notification list |

## 3. Backend Responsibilities

- Store availability and track online time
- Aggregate today's summary
- Receive driver location while online

## 4. API Specifications

### Driver dashboard

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/dashboard` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Everything the home screen shows |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "online": true,
    "instantJobs": true,
    "pendingRequests": 2,
    "today": {
      "trips": 3,
      "onlineMinutes": 330,
      "earnedPaise": 234000
    },
    "nextJob": {
      "bookingId": "b_1",
      "startsAt": "2026-12-23T02:30:00Z",
      "area": "Baner"
    },
    "unreadNotifications": 1
  }
}
```

### Set availability

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PATCH |
| Endpoint | `/driver/availability` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Go online or offline, toggle instant jobs |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| online | boolean | No |  |
| instantJobs | boolean | No | At least one field required |

**Example request**

```json
{
  "online": true
}
```

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "online": true,
    "instantJobs": true
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `CONFLICT`, `FORBIDDEN` (see section 10).

### Report location

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PUT |
| Endpoint | `/driver/location` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Update the current position while online or on a job |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| lat | number | Yes | -90 to 90 |
| lng | number | Yes | -180 to 180 |
| recordedAt | datetime | Yes | Not in the future |

**Success response: 204**

Empty body.

**Error responses:** `VALIDATION_ERROR`, `RATE_LIMITED` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `DriverProfile`, `DriverLocation`, `DriverOnlineSession`, `Booking`, `BookingOffer`, `LedgerEntry`.

## 6. Business Logic

1. Only approved drivers with a valid licence may go online.
2. Going online opens an online session; going offline closes it.
3. A driver on an active trip cannot go offline.
4. "Today" uses Asia/Kolkata day boundaries.

## 7. Authentication and Security

- Driver sees only offers and bookings assigned to them; other IDs return 404.
- Location is collected only while online or on a job, with consent.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Location writes are frequent: keep the latest position in one row (upsert) with a geo index; batch history.
- Compute today totals from indexed ledger rows; cache for a few seconds if needed.

## 9. Third-Party Integrations

- Device location services on the client.
- Push provider for new request alerts.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Not approved or licence expired | 403 | DRIVER_NOT_ELIGIBLE | Explain and link to documents |
| Offline during active trip | 409 | CONFLICT | Keep online |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |

## 11. Notifications and Background Processing

- Push for every new request.
- Job: mark a driver offline when location is stale.

## 12. Logging and Monitoring

- `driver.online`, `driver.offline`

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load the dashboard; refresh on focus and on push.
2. Update the switch optimistically and roll back on error.
3. While online send location every 10 to 30 s (proposed).

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /driver/dashboard, PATCH /driver/availability, PUT /driver/location |
| Database | Not assessed | Design frame only | DriverProfile, DriverLocation, DriverOnlineSession, Booking, BookingOffer, LedgerEntry |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- No "Requests" list screen is designed although the tab and badge exist.
- Offline variant of this frame is not designed.
