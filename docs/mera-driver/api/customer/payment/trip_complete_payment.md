# Trip complete and payment

> Source: design frame only (`screens/design/customer/code.html`, Frame 12). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Trip complete and payment |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Show the final fare and take payment |
| User role | Signed-in customer |
| Entry point | Trip completed |
| Previous screen | Trip in progress |
| Next screen | Rate your driver |
| Related features | Booking detail, Payment history, Driver earnings |

## 2. Functional Overview

**Shown on screen:** Total, wait note, fare lines, payment method (UPI, Card, Cash on hand), Pay button.

| User action | Expected behaviour |
|---|---|
| Choose method | Client selection |
| Pay (UPI/Card) | Create order, open checkout, verify |
| Pay (Cash) | Record cash, awaiting driver confirmation |

## 3. Backend Responsibilities

- Create payment orders
- Verify gateway results
- Process webhooks
- Record cash

## 4. API Specifications

### Start payment

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/bookings/:bookingId/payments` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Create a payment for the final fare |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`, `Idempotency-Key` (required)

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| method | enum | Yes | `UPI`, `CARD`, `CASH` |

**Example request**

```json
{
  "method": "UPI"
}
```

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "paymentId": "pay_1",
    "status": "PENDING",
    "gatewayOrderId": "order_…",
    "amountPaise": 126000,
    "currency": "INR"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT` (see section 10).

### Verify payment

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/payments/:paymentId/verify` |
| Authentication | Required: any signed-in user |
| Authorization | Payer only |
| Content-Type | application/json |
| Purpose | Confirm the checkout result (bookings and application fee) |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| gatewayPaymentId | string | Yes |  |
| signature | string | Yes | HMAC of order and payment IDs |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "PAID"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT` (see section 10).

### Gateway webhook

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/webhooks/razorpay` |
| Authentication | Gateway signature (no user token) |
| Authorization | Signature verification |
| Content-Type | application/json |
| Purpose | Source of truth for capture, failure and refund |

**Headers:** `X-Razorpay-Signature`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "received": true
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

### Driver confirms cash

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/bookings/:bookingId/cash-received` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Mark a cash payment collected |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "status": "PAID"
  }
}
```

**Error responses:** `NOT_FOUND`, `CONFLICT` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Booking detail | `GET /bookings/:bookingId` | [customer/booking_request/booking_confirmed.md](../booking_request/booking_confirmed.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Booking`, `BookingFareLine`, `Payment`, `PaymentEvent`, `LedgerEntry`.

## 6. Business Logic

1. Booking must be `COMPLETED` and unpaid; amount comes from fare lines.
2. One successful payment per booking.
3. Verify signature, then mark paid and write ledger entries in one transaction.
4. Webhook is deduplicated by event ID; verify and webhook may arrive in either order.
5. A failed payment stays retryable.

```mermaid
sequenceDiagram
  participant C as Customer
  participant A as API
  participant G as Gateway
  C->>A: POST /bookings/:id/payments
  A->>G: create order
  A-->>C: orderId
  C->>G: checkout
  G-->>C: paymentId, signature
  C->>A: POST /payments/:id/verify
  G->>A: webhook captured
  A-->>C: PAID
```

## 7. Authentication and Security

- No card data touches the API.
- Verify webhook signature on the raw body.
- Idempotency keys; server-side amounts only.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Webhook returns fast and processes in a queue.
- Reconciliation job for stuck pending payments.

## 9. Third-Party Integrations

- Razorpay (assumed): key ID, key secret, webhook secret; 10 s timeout; gateway retries webhooks, so handlers are idempotent.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Already paid | 409 | ALREADY_PAID | Show paid state |
| Signature mismatch | 400 | PAYMENT_SIGNATURE_INVALID | Reject and alert |
| Payment failed | 402 | PAYMENT_FAILED | Allow retry or another method |
| Gateway unavailable | 502 | GATEWAY_ERROR | Retry later |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

- Payment received or failed: push and receipt.

## 12. Logging and Monitoring

- Every payment state change and webhook event ID

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Call Start payment, open checkout, call Verify.
2. Show processing until confirmed; never assume success from the client alone.
3. Then open rating.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /bookings/:bookingId/payments, POST /payments/:paymentId/verify, POST /webhooks/razorpay, POST /driver/bookings/:bookingId/cash-received, GET /bookings/:bookingId |
| Database | Not assessed | Design frame only | Booking, BookingFareLine, Payment, PaymentEvent, LedgerEntry |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Confirm Razorpay.
- Cash confirmation screen for drivers is not designed.
- Fare lines here differ from the estimate (no GST). Tax and invoice rules?
- Can a customer book again with an unpaid trip?
