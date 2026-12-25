# Earnings

> Source: design frame only (`screens/design/driver/code.html`, Frame 6). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Earnings |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Show earnings, penalties, payouts and payment entries |
| User role | Approved driver |
| Entry point | Earn tab or Account |
| Previous screen | Driver home |
| Next screen | Job detail, Bank or UPI |
| Related features | Trips, Account |

## 2. Functional Overview

**Shown on screen:** Period toggle (Today, Week, Month), total, completed trips, penalties, paid out, daily chart, payment entries, payout account.

| User action | Expected behaviour |
|---|---|
| Change period | Reload summary |
| Open entry | Job detail |
| Bank or UPI | Edit payout account |

## 3. Backend Responsibilities

- Aggregate the ledger
- List entries
- Run weekly payouts
- Manage the payout account

## 4. API Specifications

### Earnings summary

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/earnings/summary` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Totals and daily breakdown |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| period | enum | No | `today`, `week` (default), `month` |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "totalPaise": 1248000,
    "trips": 26,
    "penaltiesPaise": 6000,
    "paidOutPaise": 900000,
    "daily": [
      {
        "date": "2026-12-21",
        "earnedPaise": 210000
      }
    ]
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

### Earnings entries

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/earnings/entries` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Ledger entries |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| period | enum | No | As above |
| cursor | string | No |  |
| limit | int | No | 1 to 50 |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "type": "TRIP",
      "amountPaise": 98000,
      "label": "Trip with Rohan",
      "date": "2026-12-22",
      "bookingId": "b_1"
    }
  ],
  "meta": {
    "nextCursor": null
  }
}
```

### Get payout account

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/driver/payout-account` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Masked bank or UPI |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "method": "BANK",
    "label": "HDFC ••4521",
    "verified": true
  }
}
```

### Update payout account

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PUT |
| Endpoint | `/driver/payout-account` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Replace the payout destination |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| method | enum | Yes | `BANK` or `UPI` |
| accountNumber | string | If BANK | 9 to 18 digits |
| ifsc | string | If BANK | IFSC format |
| holderName | string | If BANK |  |
| upiId | string | If UPI | VPA format |
| otpChallengeId | uuid | Yes | Fresh OTP step-up |
| otpCode | string | Yes | 6 digits |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "label": "HDFC ••4521",
    "verified": false
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `RATE_LIMITED` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `LedgerEntry`, `Payout`, `BankAccount`.

## 6. Business Logic

1. Ledger is append-only: trip earning, penalty, adjustment, payout.
2. Totals are sums over the period in Asia/Kolkata; define week start as Monday (frame shows M to S).
3. A weekly job creates one payout per driver per period (unique key), then records the provider result.
4. Cash trips create a receivable for the platform share.

## 7. Authentication and Security

- Strict ownership.
- Encrypt account numbers; return masked values only.
- Changing the payout account needs OTP step-up, an alert and an audit entry.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Index `(driverId, createdAt)`; add daily rollups only if aggregation gets slow.
- Payout job is queued and idempotent.

## 9. Third-Party Integrations

- Payout provider (RazorpayX or bank transfer, to be chosen): idempotency key per payout, webhook for result, retry with backoff, never retry blindly after timeout.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |

## 11. Notifications and Background Processing

- Payout paid or failed: push and SMS.
- Payout account changed: SMS.

## 12. Logging and Monitoring

- `payout.created`, `payout.paid`, `payout.failed`, `payout_account.changed`

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load summary and entries together.
2. Changing period refetches both.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /driver/earnings/summary, GET /driver/earnings/entries, GET /driver/payout-account, PUT /driver/payout-account |
| Database | Not assessed | Design frame only | LedgerEntry, Payout, BankAccount |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Payout schedule and minimum amount?
- How is the platform share of cash trips recovered?
- Bank or UPI edit screen is not designed.
