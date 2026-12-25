# Customer support

> Source: design frame only (`screens/design/customer/code.html`, Frame 20). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Customer support |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Emergency call, FAQs and problem reports |
| User role | Signed-in customer |
| Entry point | Support tab |
| Previous screen | Customer home |
| Next screen | Help answer or ticket (not designed) |
| Related features | Driver support |

## 2. Functional Overview

**Shown on screen:** 24x7 safety line with Call, common questions, Report a problem.

| User action | Expected behaviour |
|---|---|
| Call safety line | Device dialer; no API |
| Open question | Show answer |
| Report a problem | Create a ticket |

## 3. Backend Responsibilities

- Serve help content and accept tickets

## 4. API Specifications

### List help articles

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/help/articles` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | FAQs for the caller's audience |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| audience | enum | No | `CUSTOMER`, `DRIVER` |
| topic | enum | No |  |
| q | string | No | Max 80 |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "slug": "fare",
      "question": "How is the fare calculated?"
    }
  ]
}
```

### Help article

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/help/articles/:slug` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | One answer |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "slug": "fare",
    "question": "…",
    "answer": "…"
  }
}
```

**Error responses:** `NOT_FOUND` (see section 10).

### Report a problem

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/support/tickets` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Open a ticket |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| topic | enum | Yes | `TRIP`, `PAYMENT`, `KYC`, `SAFETY`, `OTHER` |
| message | string | Yes | 10 to 1000 |
| bookingId | uuid | No | Own booking |

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "id": "t_1",
    "status": "OPEN"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `NOT_FOUND`, `RATE_LIMITED` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `HelpArticle`, `SupportTicket`.

## 6. Business Logic

1. Safety tickets are flagged urgent.

## 7. Authentication and Security

- Booking ownership check; escape message text; rate limit tickets.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Cache published articles.

## 9. Third-Party Integrations

- Telephony: the safety number is configuration, not code.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |

## 11. Notifications and Background Processing

- Ticket acknowledgement; urgent alert for safety.

## 12. Logging and Monitoring

- `ticket.created`

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Call link works offline.
2. Load FAQs; on submit show the ticket number.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /help/articles, GET /help/articles/:slug, POST /support/tickets |
| Database | Not assessed | Design frame only | HelpArticle, SupportTicket |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Who staffs the safety line, and is in-app SOS required?
- Ticket form and history screens are not designed.
