# Payment history

> Source: design frame only (`screens/design/customer/code.html`, Frame 18). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Payment history |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | List payments and refunds |
| User role | Signed-in customer |
| Entry point | Account > Payment history |
| Previous screen | Customer account |
| Next screen | Booking detail |
| Related features | Payment |

## 2. Functional Overview

**Shown on screen:** All / Paid / Refunds filter; rows with trip, method, amount, status (Paid, Refund, Failed).

| User action | Expected behaviour |
|---|---|
| Filter | Reload |
| Scroll | Older items |

## 3. Backend Responsibilities

- Paginated payment list

## 4. API Specifications

### List my payments

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/customer/payments` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Payments and refunds |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| filter | enum | No | `all` (default), `paid`, `refunds` |
| cursor | string | No |  |
| limit | int | No | 1 to 50 |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "id": "pay_1",
      "bookingId": "b_1",
      "label": "Trip with Suresh",
      "method": "UPI",
      "amountPaise": 126000,
      "status": "PAID",
      "kind": "CHARGE",
      "at": "2026-12-22T04:20:00Z"
    }
  ],
  "meta": {
    "nextCursor": null
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Payment`, `Booking`.

## 6. Business Logic

1. Refunds are rows with `kind = REFUND` linked to the original.
2. Pending attempts that were abandoned are hidden.

## 7. Authentication and Security

- Customer can access only their own records; other IDs return 404.
- Do not return gateway internals.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Index `(payerId, createdAt)`.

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

1. Load All; empty state per filter.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /customer/payments |
| Database | Not assessed | Design frame only | Payment, Booking |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Are invoices or receipt downloads needed?
- Do failed attempts show a retry action?
