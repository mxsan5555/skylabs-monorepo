# Booking request form

> Source: design frame only (`screens/design/customer/code.html`, Frame 5). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Booking request form |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Define the trip, see an estimate and send a request |
| User role | Signed-in customer |
| Entry point | Book on a profile |
| Previous screen | Driver profile |
| Next screen | Waiting for the driver |
| Related features | Pricing, Saved addresses |

## 2. Functional Overview

**Shown on screen:** Driver, pickup, drop, Right now or Schedule, date and time, shift, job length, way, vehicle, own vehicle switch, notes, estimate lines, Send request.

| User action | Expected behaviour |
|---|---|
| Pickup / Drop | Pick a saved address or search a place |
| Change trip options | Recalculate estimate |
| Send request | Create booking and offer to the driver |

## 3. Backend Responsibilities

- Price an estimate
- Validate and create the booking
- Notify the driver

## 4. API Specifications

### Fare estimate

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/bookings/estimate` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Price without creating a booking |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| driverId | uuid | Yes |  |
| pickup | object | Yes | label, lat, lng |
| drop | object | For one way | label, lat, lng |
| startsAt | datetime | If scheduled | Future, within the booking window |
| jobLength | enum | Yes | `HOURLY`, `DAILY` |
| tripWay | enum | Yes |  |
| shift | enum | No |  |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "quoteId": "q_1",
    "expiresAt": "2026-12-22T03:00:00Z",
    "lines": [
      {
        "code": "BASE",
        "amountPaise": 30000
      },
      {
        "code": "DISTANCE",
        "amountPaise": 60000
      },
      {
        "code": "TIME",
        "amountPaise": 24000
      },
      {
        "code": "GST",
        "amountPaise": 6000
      }
    ],
    "totalPaise": 120000
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `NOT_FOUND` (see section 10).

### Send booking request

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/bookings` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Create the booking and offer it to the chosen driver |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`, `Idempotency-Key` (required)

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| quoteId | uuid | Yes | Own, not expired |
| vehicleType | enum | Yes |  |
| ownVehicle | boolean | Yes |  |
| notes | string | No | Max 250 |

**Example request**

```json
{
  "quoteId": "q_1",
  "vehicleType": "SEDAN",
  "ownVehicle": true,
  "notes": "Call at main gate"
}
```

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "id": "b_1",
    "status": "REQUESTED",
    "offerExpiresAt": "2026-12-22T02:54:00Z"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `CONFLICT` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Place search | `GET /geo/places` | [customer/driver_discovery/search_filters.md](../driver_discovery/search_filters.md) |
| List addresses | `GET /customer/addresses` | [customer/account/account.md](../account/account.md) |
| Driver public profile | `GET /drivers/:driverId` | [customer/driver_discovery/driver_profile.md](../driver_discovery/driver_profile.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `FareQuote`, `Booking`, `BookingOffer`, `BookingFareLine`, `BookingEvent`.

## 6. Business Logic

1. Estimate comes from server pricing configuration and route distance.
2. On create: check quote, driver eligibility and availability, and that the customer has no conflicting booking.
3. Create booking, fare lines, offer and event in one transaction.
4. Then push the request to the driver.

```mermaid
sequenceDiagram
  participant C as Customer
  participant A as API
  participant D as Driver
  C->>A: POST /bookings/estimate
  A-->>C: quoteId
  C->>A: POST /bookings
  A->>D: push request
  alt accept
    D->>A: accept
    A-->>C: CONFIRMED
  else decline or timeout
    A-->>C: DECLINED or EXPIRED
  end
```

## 7. Authentication and Security

- Client never sends a price.
- Idempotency key blocks duplicate bookings.
- Sanitise notes.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Cache route distance per quote.

## 9. Third-Party Integrations

- Directions API for distance and duration; on failure return 503 rather than guess a price.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Driver no longer available | 409 | DRIVER_UNAVAILABLE | Offer other drivers |
| Quote expired | 409 | QUOTE_EXPIRED | Re-estimate |
| Pricing or routing unavailable | 503 | ESTIMATE_UNAVAILABLE | Retry |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Push and SMS to driver: new request.

## 12. Logging and Monitoring

- `booking.requested` with quote ID

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Estimate whenever required fields are complete.
2. Disable Send request while pending; reuse the idempotency key on retry.
3. On 201 open Waiting.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /bookings/estimate, POST /bookings, GET /geo/places, GET /customer/addresses, GET /drivers/:driverId |
| Database | Not assessed | Design frame only | FareQuote, Booking, BookingOffer, BookingFareLine, BookingEvent |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Estimate shows Base, Distance, Time, GST; the receipt shows Base, Wait charge, Platform fee. One fare model is needed.
- Allowed scheduling window?
- Monthly job length is in search but not in this form.
