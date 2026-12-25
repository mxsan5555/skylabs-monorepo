# Active trip

> Source: design frame only (`screens/design/driver/code.html`, Frame 3). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Active trip |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Arrive at pickup, verify the customer code and start the trip |
| User role | Approved driver |
| Entry point | Accept, or open the current job |
| Previous screen | Incoming request |
| Next screen | Job detail after completion |
| Related features | Customer live trip |

## 2. Functional Overview

**Shown on screen:** Route map to pickup, Arrived, 4 digit code entry, customer contact, waiting timer, "Verify code and start trip", more options.

| User action | Expected behaviour |
|---|---|
| Arrived | Record arrival and start the wait timer |
| Enter code and start | Verify code; trip begins |
| Call | Device dialer |
| More options | Menu contents not designed |

## 3. Backend Responsibilities

- Record trip milestones
- Verify the start code
- Compute waiting time and fare
- Complete the trip

## 4. API Specifications

### Mark arrived

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/bookings/:bookingId/arrived` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Arrival at pickup |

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
    "status": "ARRIVED",
    "arrivedAt": "2026-12-22T03:38:00Z",
    "freeWaitSeconds": 300
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

### Verify code and start trip

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/bookings/:bookingId/start` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Start the trip with the customer code |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| code | string | Yes | Exactly 4 digits |

**Example request**

```json
{
  "code": "4829"
}
```

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "IN_PROGRESS",
    "startedAt": "2026-12-22T03:42:00Z"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED` (see section 10).

### Complete trip

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/bookings/:bookingId/complete` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | End the trip and compute the final fare |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| lat | number | Yes | Current position |
| lng | number | Yes | Current position |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "COMPLETED",
    "fare": {
      "totalPaise": 126000
    },
    "earningPaise": 98000
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Report location | `PUT /driver/location` | [driver/home/driver_home.md](../home/driver_home.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingEvent`, `BookingFareLine`, `LedgerEntry`, `DriverLocation`.

## 6. Business Logic

1. `CONFIRMED` to `ARRIVED` records `arrivedAt`.
2. `ARRIVED` to `IN_PROGRESS` requires the correct code; count failures and lock after the limit.
3. `IN_PROGRESS` to `COMPLETED` computes distance, duration, wait charge and fees from server data in one transaction with ledger entries and penalties.
4. Every transition writes a `BookingEvent` (the timeline).

```mermaid
stateDiagram-v2
  [*] --> REQUESTED
  REQUESTED --> CONFIRMED: accept
  REQUESTED --> DECLINED
  REQUESTED --> EXPIRED
  CONFIRMED --> ARRIVED
  ARRIVED --> IN_PROGRESS: code
  IN_PROGRESS --> COMPLETED
  REQUESTED --> CANCELLED
  CONFIRMED --> CANCELLED
  ARRIVED --> CANCELLED
```

## 7. Authentication and Security

- Driver sees only offers and bookings assigned to them; other IDs return 404.
- The start code is never returned to the driver.
- Limit code attempts per booking.
- Check arrival against GPS to deter false arrivals.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

- Maps and directions (provider not specified): route, ETA, distance; cache and degrade to straight-line ETA on failure.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Wrong trip code | 400 | TRIP_CODE_INCORRECT | Show attempts left |
| Out of attempts | 429 | RATE_LIMITED | Contact support |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |

## 11. Notifications and Background Processing

- Arrived, started and completed: push to customer.
- Completion: queue receipt and rating prompt.

## 12. Logging and Monitoring

- All status transitions with location

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Open the map and stream location.
2. Call Mark arrived, show the code boxes and free wait timer.
3. Submit code; on success switch to the in-progress state.
4. Retry safely: repeating a done transition returns the current state.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /driver/bookings/:bookingId/arrived, POST /driver/bookings/:bookingId/start, POST /driver/bookings/:bookingId/complete, PUT /driver/location |
| Database | Not assessed | Design frame only | Booking, BookingEvent, BookingFareLine, LedgerEntry, DriverLocation |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- The in-progress driver screen with a Complete trip action is not designed.
- What is in More options (cancel, SOS)?
- Is the Arrived label a button or a status?
- Start code length is 4; confirm expiry and attempt limit.
