# Notifications

> Source: design frame only (`screens/design/customer/code.html`, Frame 17). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Notifications |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | List and read notifications |
| User role | Signed-in customer |
| Entry point | Bell icon |
| Previous screen | Home |
| Next screen | Related booking or rating |
| Related features | All booking and payment events; drivers use the same APIs |

## 2. Functional Overview

**Shown on screen:** Items with title, time, unread dot; Mark all read.

| User action | Expected behaviour |
|---|---|
| Open item | Mark read and navigate |
| Mark all read | Mark all |
| Scroll | Older items |

## 3. Backend Responsibilities

- Store, list, mark read, register push devices

## 4. API Specifications

### List notifications

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/notifications` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Caller's notifications |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| cursor | string | No |  |
| limit | int | No | 1 to 50 |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "id": "n_1",
      "type": "BOOKING_ACCEPTED",
      "title": "Suresh accepted your booking",
      "target": {
        "bookingId": "b_1"
      },
      "readAt": null,
      "createdAt": "2026-12-22T02:47:00Z"
    }
  ],
  "meta": {
    "nextCursor": null,
    "unread": 2
  }
}
```

### Mark one read

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PATCH |
| Endpoint | `/notifications/:id/read` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Set read time |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 204**

Empty body.

**Error responses:** `NOT_FOUND` (see section 10).

### Mark all read

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/notifications/read-all` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Set read time on all |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 204**

Empty body.

### Register push device

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PUT |
| Endpoint | `/devices` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Store the push token |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| token | string | Yes |  |
| platform | enum | Yes | `WEB`, `ANDROID`, `IOS` |

**Success response: 204**

Empty body.

**Error responses:** `VALIDATION_ERROR` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `Notification`, `DeviceToken`.

## 6. Business Logic

1. Events write a notification and queue push/SMS through an outbox.
2. A dedupe key prevents repeats.

## 7. Authentication and Security

- Customer can access only their own records; other IDs return 404.
- No codes or full phone numbers in push text.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Index `(userId, createdAt)`; archive old rows.

## 9. Third-Party Integrations

- Push provider (FCM or similar, not specified): retry with backoff, drop invalid tokens.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |

## 11. Notifications and Background Processing

- This feature is the delivery channel for all other features.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load on open; badge from `meta.unread`.
2. Mark read optimistically, then navigate by `target`.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /notifications, PATCH /notifications/:id/read, POST /notifications/read-all, PUT /devices |
| Database | Not assessed | Design frame only | Notification, DeviceToken |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Driver notification screen is not designed (the driver home has the bell).
- Retention period?
