# Rate your driver

> Source: design frame only (`screens/design/customer/code.html`, Frame 13). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Rate your driver |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Collect a rating after a trip |
| User role | Signed-in customer |
| Entry point | After payment, or notification |
| Previous screen | Trip complete |
| Next screen | Customer home |
| Related features | Driver profile reviews |

## 2. Functional Overview

**Shown on screen:** Stars 1 to 5, tags (On time, Safe driving, Clean ride, Polite), note, Submit, Skip.

| User action | Expected behaviour |
|---|---|
| Pick stars and tags | Client state |
| Submit | Save rating |
| Skip / Close | No API |

## 3. Backend Responsibilities

- Store one rating per booking and update driver aggregates

## 4. API Specifications

### Rate a trip

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/bookings/:bookingId/rating` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Submit rating |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| stars | int | Yes | 1 to 5 |
| tags | enum[] | No | `ON_TIME`, `SAFE_DRIVING`, `CLEAN_RIDE`, `POLITE` |
| note | string | No | Max 500 |

**Example request**

```json
{
  "stars": 5,
  "tags": [
    "ON_TIME",
    "SAFE_DRIVING"
  ],
  "note": "Smooth ride"
}
```

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "id": "r_1"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Rating`, `DriverProfile`, `Booking`.

## 6. Business Logic

1. Booking must be completed and owned by the caller.
2. Unique on booking.
3. Update `ratingAvg` and `ratingCount` in the same transaction.

## 7. Authentication and Security

- Customer can access only their own records; other IDs return 404.
- Sanitise the note; it appears on the public profile.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Already rated | 409 | CONFLICT | Close the screen |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Driver sees the rating; reminder once if skipped.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Enable Submit after a star is chosen.
2. On success or 409 go home.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /bookings/:bookingId/rating |
| Database | Not assessed | Design frame only | Rating, DriverProfile, Booking |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Are notes moderated before publishing?
- Can a rating be edited?
- The driver screen says the customer rated; do drivers rate customers too?
