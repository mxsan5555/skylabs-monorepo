# Search filters

> Source: design frame only (`screens/design/customer/code.html`, Frame 2). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Search filters |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Choose location and driver criteria |
| User role | Signed-in customer |
| Entry point | Search field or filter button |
| Previous screen | Customer home or results |
| Next screen | Search results |
| Related features | Search results |

## 2. Functional Overview

**Shown on screen:** Location with Use my location, Right now switch, shift, job length, trip way, vehicle, language, "Show 24 drivers".

| User action | Expected behaviour |
|---|---|
| Change a filter | Refresh the live count |
| Use my location | Device location then reverse geocode |
| Reset | Client clears filters |
| Show drivers | Open results |

## 3. Backend Responsibilities

- Count matching drivers
- Geocode the location

## 4. API Specifications

### Count matching drivers

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/drivers/count` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Live count for the button |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| (filters) | as search | No | Same parameters as Search drivers |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "total": 24
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

### Place search

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/geo/places` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Address suggestions or reverse geocode |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| q | string | One of | Min 3 characters |
| lat,lng | number | One of | Reverse geocode |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "label": "Baner, Pune",
      "lat": 18.559,
      "lng": 73.786
    }
  ]
}
```

**Error responses:** `VALIDATION_ERROR`, `RATE_LIMITED` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Reference options | `GET /reference/options` | [driver_onboarding/job_preferences.md](../../driver_onboarding/job_preferences.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `DriverProfile`, `DriverPreference`, `DriverLocation`.

## 6. Business Logic

1. Count uses exactly the same predicate as search.

## 7. Authentication and Security

- Rate limit geocoding to protect paid quota; keep the API key server-side.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Debounce count calls; cache geocode results.

## 9. Third-Party Integrations

- Geocoding provider: API key, 3 s timeout, fall back to manual text.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Too many requests | 429 | RATE_LIMITED | Return Retry-After |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Debounce 300 ms, show count in the button.
2. On count failure keep the button as "Show drivers".

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /drivers/count, GET /geo/places, GET /reference/options |
| Database | Not assessed | Design frame only | DriverProfile, DriverPreference, DriverLocation |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Maps and geocoding provider?
- "Own vehicle" is listed with vehicle types; it is a different dimension.
- Vehicle taxonomy differs from driver preferences.
