# Incoming request

> Source: design frame only (`screens/design/driver/code.html`, Frame 2). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Incoming request |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Accept or decline a booking request before it expires |
| User role | Approved driver |
| Entry point | Push notification or View requests |
| Previous screen | Driver home |
| Next screen | Active trip (accept) or Driver home (decline) |
| Related features | Customer booking request, Notifications |

## 2. Functional Overview

**Shown on screen:** Countdown, customer name and phone with Call, date and pickup, drop, length and way, vehicle, notes, driver earning.

| User action | Expected behaviour |
|---|---|
| Accept | Assign the booking to this driver |
| Decline | Reject the offer |
| Call | Device dialer; no API |

## 3. Backend Responsibilities

- List pending offers
- Accept or decline atomically
- Expire unanswered offers

## 4. API Specifications

### List pending requests

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/offers` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Open offers with expiry |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "id": "of_1",
      "expiresAt": "2026-12-22T03:09:00Z",
      "customer": {
        "name": "Rohan",
        "phone": "+91…"
      },
      "startsAt": "2026-12-22T03:30:00Z",
      "pickup": "Baner",
      "drop": "Hinjewadi",
      "jobLength": "HOURLY",
      "tripWay": "ONE_WAY",
      "vehicle": "SEDAN",
      "notes": "Please call at the gate",
      "earningPaise": 98000
    }
  ]
}
```

### Accept request

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/offers/:offerId/accept` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Confirm the booking |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| offerId | uuid | Own pending offer |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "bookingId": "b_1",
    "status": "CONFIRMED"
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

### Decline request

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/offers/:offerId/decline` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Reject the offer |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| offerId | uuid | Own pending offer |

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| reason | string | No | Max 200 |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "DECLINED"
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingOffer`, `BookingEvent`.

## 6. Business Logic

1. Lock the offer and booking; require offer `PENDING`, not expired, booking `REQUESTED`.
2. Check the driver has no overlapping booking.
3. Accept: offer `ACCEPTED`, booking `CONFIRMED`, generate the 4 digit start code, write an event.
4. Decline: offer `DECLINED`, booking `DECLINED`; the customer picks another driver.
5. A job expires pending offers.

## 7. Authentication and Security

- Driver sees only offers and bookings assigned to them; other IDs return 404.
- Customer phone is exposed only for an open offer or active booking; consider call masking.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Conditional update (`where status = PENDING`) prevents double accept.
- Run expiry from a delayed queue job, plus a sweep.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Offer expired | 410 | OFFER_EXPIRED | Return home |
| Booking cancelled or already taken | 409 | CONFLICT | Show message and refresh |
| Overlapping job | 409 | SCHEDULE_CONFLICT | Block accept |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Accepted or declined: push to customer.

## 12. Logging and Monitoring

- `offer.accepted`, `offer.declined`, `offer.expired`

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Countdown from `expiresAt` (server time).
2. Disable both buttons while pending.
3. On accept open the active trip; on 410 or 409 go home with a message.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /driver/offers, POST /driver/offers/:offerId/accept, POST /driver/offers/:offerId/decline |
| Database | Not assessed | Design frame only | Booking, BookingOffer, BookingEvent |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Answer window: driver frame shows about 9 minutes, customer waiting frame about 4. One value is needed.
- Should the full customer phone be visible before acceptance?
- Is a request sent to one driver at a time? The customer screens suggest yes.
