# Trip in progress

> Source: design frame only (`screens/design/customer/code.html`, Frame 11). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Trip in progress |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Follow the trip and share it |
| User role | Signed-in customer |
| Entry point | Trip started |
| Previous screen | Driver has arrived |
| Next screen | Trip complete |
| Related features | Driver active trip |

## 2. Functional Overview

**Shown on screen:** Live route, destination, time remaining, driver with Call, Share trip, more options.

| User action | Expected behaviour |
|---|---|
| Share trip | Create a tracking link |
| Call | Device dialer |
| More options | Not designed (likely SOS) |

## 3. Backend Responsibilities

- Position and remaining time
- Create and serve share links

## 4. API Specifications

### Create share link

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/bookings/:bookingId/share` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Time-limited public tracking link |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "url": "https://…/track/{token}",
    "expiresAt": "2026-12-22T06:00:00Z"
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

### View shared trip

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/track/:token` |
| Authentication | Not required |
| Authorization | None |
| Content-Type | none (query/path only) |
| Purpose | Limited trip view for the recipient |

**Headers:** `Content-Type`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "IN_PROGRESS",
    "driverFirstName": "Suresh",
    "destination": "Hinjewadi",
    "etaMinutes": 32,
    "driverLocation": {
      "lat": 18.58,
      "lng": 73.73
    }
  }
}
```

**Error responses:** `NOT_FOUND`, `RATE_LIMITED` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Booking detail | `GET /bookings/:bookingId` | [customer/booking_request/booking_confirmed.md](../booking_request/booking_confirmed.md) |
| Booking live status | `GET /bookings/:bookingId/status` | [customer/booking_request/waiting_for_driver.md](../booking_request/waiting_for_driver.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `DriverLocation`, `TripShare`.

## 6. Business Logic

1. Link allowed only while the trip is active; expires at completion.

## 7. Authentication and Security

- Customer can access only their own bookings; other IDs return 404.
- Random 128-bit token stored hashed; no phone, code or customer name in the shared view.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

- Directions for remaining time; device share sheet.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Keep polling status and position.
2. On COMPLETED open Trip complete.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /bookings/:bookingId/share, GET /track/:token, GET /bookings/:bookingId, GET /bookings/:bookingId/status |
| Database | Not assessed | Design frame only | Booking, DriverLocation, TripShare |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- The shared tracking page is not designed.
- Contents of More options; is an SOS required?
