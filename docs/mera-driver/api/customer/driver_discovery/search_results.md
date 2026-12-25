# Search results

> Source: design frame only (`screens/design/customer/code.html`, Frame 3). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Search results |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | List matching drivers |
| User role | Signed-in customer |
| Entry point | Show drivers or quick filter |
| Previous screen | Search filters |
| Next screen | Driver profile |
| Related features | Search filters |

## 2. Functional Overview

**Shown on screen:** Active filter chips, total, sort, driver cards with online state, rating, experience, vehicles, distance, languages, View.

| User action | Expected behaviour |
|---|---|
| Remove chip | Search again |
| Sort | Search with new sort |
| View | Open profile |
| Scroll | Next page |

## 3. Backend Responsibilities

- Filtered, sorted, paginated driver search

## 4. API Specifications

### Search drivers

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/drivers` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Find approved drivers |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Query parameters** (filtering, sorting, pagination)

| Name | Type | Required | Rule |
|---|---|---|---|
| lat,lng | number | Yes | Search centre |
| rightNow | boolean | No | Online, free and taking instant jobs |
| shift | enum | No |  |
| jobLength | enum | No |  |
| tripWay | enum | No |  |
| vehicleType | enum[] | No |  |
| language | string[] | No |  |
| sort | enum | No | `best_match` (default), `distance`, `rating`, `experience` |
| page | int | No | From 1 |
| limit | int | No | 1 to 50, default 20 |

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "id": "d_1",
      "name": "Suresh",
      "online": true,
      "rating": 4.7,
      "ratingCount": 120,
      "experienceYears": 8,
      "vehicleTypes": [
        "SEDAN",
        "SUV"
      ],
      "distanceKm": 4.2,
      "languages": [
        "Hindi",
        "English"
      ]
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 24
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `RATE_LIMITED` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `DriverProfile`, `DriverPreference`, `DriverLocation`.

## 6. Business Logic

1. Only approved, not suspended, licence-valid drivers.
2. Right now also excludes drivers on an active job.
3. `best_match` ranking: distance, rating, acceptance rate (weights to be agreed).

## 7. Authentication and Security

- Public driver fields only; no surname, phone or position.
- Rate limit to stop scraping.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- PostGIS or bounding box pre-filter, then distance sort.
- Fetch languages and vehicles in the same query.

## 9. Third-Party Integrations

None.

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

1. Keep filters in the URL.
2. Loading skeleton, empty state with Reset, retry on error.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /drivers |
| Database | Not assessed | Design frame only | DriverProfile, DriverPreference, DriverLocation |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Definition of "Best match".
- Maximum search radius.
