# Customer home

> Source: design frame only (`screens/design/customer/code.html`, Frame 1). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Customer home |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Show the active booking, search entry and nearby drivers |
| User role | Signed-in customer |
| Entry point | Sign in; Home tab |
| Previous screen | Verify code |
| Next screen | Search filters, Search results, Driver profile, Live trip |
| Related features | Driver discovery, Bookings, Notifications |

## 2. Functional Overview

**Shown on screen:** Greeting, notifications, active booking card with ETA, search field, quick filters, drivers near the city.

| User action | Expected behaviour |
|---|---|
| Active booking card | Open live trip |
| Search field | Open search filters |
| Quick filter | Open results with that filter |
| Driver card | Open profile |
| See all | Open results |

## 3. Backend Responsibilities

- Return the active booking and nearby drivers

## 4. API Specifications

### Customer home

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/customer/home` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Aggregated home data |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| lat | number | No | With lng |
| lng | number | No | With lat |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "name": "Rohan",
    "unreadNotifications": 2,
    "activeBooking": {
      "id": "b_1",
      "status": "CONFIRMED",
      "driverName": "Suresh K",
      "etaMinutes": 8
    },
    "city": "Pune",
    "drivers": [
      {
        "id": "d_1",
        "name": "Suresh",
        "rating": 4.7,
        "experienceYears": 8,
        "distanceKm": 2.1,
        "languages": [
          "Hindi",
          "English"
        ]
      }
    ]
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `User`, `Booking`, `DriverProfile`, `DriverLocation`, `Notification`.

## 6. Business Logic

1. Active booking: latest in requested, confirmed, arrived or in progress.
2. Nearby: approved and online drivers within a configured radius, sorted by distance.
3. Without coordinates use the saved home address city.

## 7. Authentication and Security

- Never return another driver's exact position or phone in lists.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Geo index on driver location.
- Limit to about 10 cards; cache per area for a few seconds.

## 9. Third-Party Integrations

- Device location; reverse geocoding for the city name.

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

1. Ask for location permission; call without it if denied.
2. Show skeletons; empty state when no drivers.
3. Refresh the ETA periodically.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /customer/home |
| Database | Not assessed | Design frame only | User, Booking, DriverProfile, DriverLocation, Notification |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Maps and geocoding provider?
- Empty state (no drivers) is not designed.
