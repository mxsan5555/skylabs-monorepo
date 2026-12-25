# Cancel booking confirmation

> Source: design frame only (`screens/design/customer/code.html`, Frame 14). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Cancel booking confirmation |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Confirm cancellation with a reason and fee notice |
| User role | Signed-in customer |
| Entry point | Cancel booking or Cancel request |
| Previous screen | Waiting, confirmed or on the way |
| Next screen | My bookings |
| Related features | Payments (refunds) |

## 2. Functional Overview

**Shown on screen:** Fee notice ("free up to 1 hr before pickup"), reasons, Yes cancel, Keep booking.

| User action | Expected behaviour |
|---|---|
| Open | Fetch the fee that applies now |
| Yes, cancel | Cancel |
| Keep booking | Close; no API |

## 3. Backend Responsibilities

- Quote the fee
- Cancel, charge or refund, release the driver

## 4. API Specifications

### Cancellation quote

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/bookings/:bookingId/cancellation` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Fee that applies now |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "allowed": true,
    "feePaise": 0,
    "freeUntil": "2026-12-22T02:30:00Z"
  }
}
```

**Error responses:** `NOT_FOUND` (see section 10).

### Cancel booking

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/bookings/:bookingId/cancel` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Cancel with reason |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| reason | enum | No for pending requests | `PLANS_CHANGED`, `DRIVER_TOO_FAR`, `FOUND_OTHER`, `OTHER` |
| note | string | No | Max 250 |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "CANCELLED",
    "feePaise": 0
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingEvent`, `BookingOffer`, `Payment`, `LedgerEntry`.

## 6. Business Logic

1. Allowed before `IN_PROGRESS`.
2. Recompute the fee at cancel time from configuration.
3. Set cancelled, close open offers, record fee or refund in one transaction.
4. Notify the driver.

## 7. Authentication and Security

- Customer can access only their own records; other IDs return 404.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

- Gateway refund when money was already taken.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Trip already started | 409 | CONFLICT | Show trip screen |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Cancelled: push and SMS to driver.

## 12. Logging and Monitoring

- `booking.cancelled` with actor, reason, fee

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Fetch the quote and show it.
2. On confirm call Cancel; then open My bookings.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /bookings/:bookingId/cancellation, POST /bookings/:bookingId/cancel |
| Database | Not assessed | Design frame only | Booking, BookingEvent, BookingOffer, Payment, LedgerEntry |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Fee inside the 1 hour window is not stated.
- How is a fee collected when payment is after the trip?
- Can drivers cancel? No driver screen for it.
