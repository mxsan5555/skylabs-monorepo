# Booking declined

> Source: design frame only (`screens/design/customer/code.html`, Frame 7). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Booking declined |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Offer alternative drivers after a refusal |
| User role | Signed-in customer |
| Entry point | Offer declined or expired |
| Previous screen | Waiting |
| Next screen | Waiting or Search |
| Related features | Driver discovery |

## 2. Functional Overview

**Shown on screen:** Declined message, two nearby drivers with price and Send request, Back to search.

| User action | Expected behaviour |
|---|---|
| Send request | Same trip, different driver |
| Back to search | Open search with the same criteria |

## 3. Backend Responsibilities

- Suggest alternatives with prices
- Re-send the trip to another driver

## 4. API Specifications

### Alternative drivers

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/bookings/:bookingId/alternatives` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Available drivers for the same trip with their price |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "driverId": "d_2",
      "name": "Vikram S",
      "rating": 4.8,
      "completedTrips": 210,
      "vehicleTypes": [
        "SEDAN",
        "SUV"
      ],
      "totalPaise": 125000
    }
  ]
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

### Send to another driver

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/bookings/:bookingId/offers` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | New offer on the same booking |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`, `Idempotency-Key` (required)

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| driverId | uuid | Yes | From alternatives |

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "status": "REQUESTED",
    "offerExpiresAt": "2026-12-22T03:05:00Z"
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingOffer`, `DriverProfile`, `FareQuote`.

## 6. Business Logic

1. Only for bookings in `DECLINED` or `EXPIRED` with a future start.
2. Exclude drivers already offered.
3. Price per driver is computed server-side and stored with the new offer.

## 7. Authentication and Security

- Customer can access only their own bookings; other IDs return 404.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Return at most 5 alternatives; price them in one pass.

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
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Declined: push to customer.
- New request: push to the new driver.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load alternatives; empty state points to search.
2. After Send request return to Waiting.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings/:bookingId/alternatives, POST /bookings/:bookingId/offers |
| Database | Not assessed | Design frame only | Booking, BookingOffer, DriverProfile, FareQuote |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Why does price differ per driver? Pricing rule needed.
- Frame says "He couldn't take this trip": use neutral wording or driver gender data.
