# Driver profile (customer view)

> Source: design frame only (`screens/design/customer/code.html`, Frame 4). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Driver profile (customer view) |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Decide whether to book a driver |
| User role | Signed-in customer |
| Entry point | View on a card |
| Previous screen | Search results or home |
| Next screen | Booking request form |
| Related features | Rating, Booking request |

## 2. Functional Overview

**Shown on screen:** Photo, name, KYC badge, rating, experience, completed trips, about, languages, vehicles, work preferences, states, latest reviews, Book.

| User action | Expected behaviour |
|---|---|
| Show more | Client expands text |
| See all reviews | Paginated reviews |
| Share | Device share of a public link |
| Book | Open booking form |

## 3. Backend Responsibilities

- Return the public profile and reviews

## 4. API Specifications

### Driver public profile

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/drivers/:driverId` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Profile with two latest reviews |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| driverId | uuid | Approved driver |

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "id": "d_1",
    "name": "Suresh K",
    "kycVerified": true,
    "rating": 4.7,
    "ratingCount": 120,
    "experienceYears": 8,
    "completedTrips": 320,
    "about": "…",
    "languages": [
      "Hindi",
      "English"
    ],
    "vehicleTypes": [
      "SEDAN",
      "SUV"
    ],
    "transmissions": [
      "MANUAL"
    ],
    "shifts": [
      "MORNING",
      "DAY"
    ],
    "states": [
      "MH",
      "GA"
    ],
    "reviews": [
      {
        "author": "Ananya",
        "stars": 5,
        "note": "Reached 10 minutes early."
      }
    ]
  }
}
```

**Error responses:** `NOT_FOUND` (see section 10).

### Driver reviews

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/drivers/:driverId/reviews` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | All reviews |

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
      "author": "Karan",
      "stars": 5,
      "note": "…"
    }
  ],
  "meta": {
    "nextCursor": null
  }
}
```

**Error responses:** `NOT_FOUND` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `DriverProfile`, `DriverPreference`, `Vehicle`, `Rating`.

## 6. Business Logic

1. Hidden or suspended drivers return 404.
2. Rating and trip count are stored aggregates.

## 7. Authentication and Security

- Reviewer first name only.
- Escape review and about text (stored XSS).

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Cache the profile briefly.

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

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Fetch on open; 404 shows "Driver not available".
2. Book passes `driverId` to the form.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /drivers/:driverId, GET /drivers/:driverId/reviews |
| Database | Not assessed | Design frame only | DriverProfile, DriverPreference, Vehicle, Rating |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Is the shared link public without sign-in?
- Full review list screen is not designed.
- Where does "experience years" come from?
