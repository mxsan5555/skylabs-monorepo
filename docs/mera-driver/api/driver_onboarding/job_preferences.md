# How you want to work (step 3 of 4)

> Source: design frame only (`screens/design/driver-onboarding/code.html`, Frame 3). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | How you want to work (step 3 of 4) |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Record availability and job preferences |
| User role | Signed-in driver applicant |
| Entry point | Next from documents, or Account > Job preferences |
| Previous screen | Documents |
| Next screen | Submit application |
| Related features | Sign in, Driver account, Driver support |

## 2. Functional Overview

**Shown on screen:** Instant jobs switch; Shift; Job length; Trip way; Vehicle; States with Add state; button "Next: Fee".

| User action | Expected behaviour |
|---|---|
| Toggle chips and switch | Client state until saved |
| Add state | Pick from the state list |
| Next: Fee | Save preferences |

## 3. Backend Responsibilities

- Return reference options
- Validate and store preferences used by search matching

## 4. API Specifications

### Reference options

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/reference/options` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Shifts, job lengths, trip ways, vehicle types, languages, states |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "shifts": [
      "MORNING",
      "DAY",
      "EVENING",
      "NIGHT"
    ],
    "jobLengths": [
      "HOURLY",
      "DAILY",
      "MONTHLY"
    ],
    "tripWays": [
      "ONE_WAY",
      "ROUND_TRIP",
      "OUTSTATION"
    ],
    "states": [
      {
        "code": "MH",
        "name": "Maharashtra"
      }
    ]
  }
}
```

### Save job preferences

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | PUT |
| Endpoint | `/driver/preferences` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Replace the preference set |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| instantJobs | boolean | Yes |  |
| shifts | enum[] | Yes | At least one |
| jobLengths | enum[] | Yes | At least one |
| tripWays | enum[] | Yes | At least one |
| vehicleTypes | enum[] | Yes | At least one |
| stateCodes | string[] | Yes | At least one, from reference list |

**Example request**

```json
{
  "instantJobs": true,
  "shifts": [
    "MORNING",
    "DAY"
  ],
  "jobLengths": [
    "HOURLY",
    "DAILY"
  ],
  "tripWays": [
    "ONE_WAY",
    "ROUND_TRIP"
  ],
  "vehicleTypes": [
    "CAR"
  ],
  "stateCodes": [
    "MH",
    "GA"
  ]
}
```

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "complete": true
  }
}
```

**Error responses:** `VALIDATION_ERROR` (see section 10).

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `DriverPreference`.

## 6. Business Logic

1. Validate every value against the enums and state list.
2. Upsert one preference row per driver.
3. Approved drivers can change preferences; matching uses them immediately.

## 7. Authentication and Security

- Write is scoped to the signed-in driver.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

- Cache reference options (long max-age).
- GIN indexes on array columns used by search.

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

1. Load reference options and current values.
2. Save on Next; on success open Submit application.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /reference/options, PUT /driver/preferences |
| Database | Not assessed | Design frame only | DriverPreference |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Button says "Next: Fee" but step 4 is titled Submit. Confirm the label.
- Vehicle choices here (Two wheeler to Truck) do not match customer search (Hatchback, Sedan, SUV). Which taxonomy?
- Where are languages, shown to customers, collected?
