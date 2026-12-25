# Customer account

> Source: design frame only (`screens/design/customer/code.html`, Frame 19). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Customer account |
| Application | Customer |
| Route / URL | Not specified by the design |
| Purpose | Profile, saved addresses and settings |
| User role | Signed-in customer |
| Entry point | Navigation menu (entry control not shown) |
| Previous screen | Customer home |
| Next screen | Payment history, Notifications, Driver mode, Sign in |
| Related features | Sign in, Driver onboarding |

## 2. Functional Overview

**Shown on screen:** Initials, name, masked phone, saved addresses, Add address, links, Switch to driver mode, Sign out.

| User action | Expected behaviour |
|---|---|
| Add address | Create a saved address |
| Switch to driver mode | Start onboarding or open driver home |
| Sign out | Revoke session |

## 3. Backend Responsibilities

- Return profile
- Manage addresses
- Switch role

## 4. API Specifications

### My profile

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/me` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Name, contact, roles, driver application status |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "name": "Sandeep Upadhyay",
    "phoneMasked": "+91 98xxxxxx21",
    "roles": [
      "customer"
    ],
    "driverStatus": null
  }
}
```

### List addresses

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | GET |
| Endpoint | `/customer/addresses` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Saved addresses |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": [
    {
      "id": "a_1",
      "label": "Home",
      "line": "Baner, Pune",
      "lat": 18.559,
      "lng": 73.786
    }
  ]
}
```

### Add address

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/customer/addresses` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Save an address |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| label | string | Yes | 1 to 30 |
| line | string | Yes | 3 to 200 |
| lat | number | Yes |  |
| lng | number | Yes |  |

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "id": "a_2"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `CONFLICT` (see section 10).

### Delete address

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | DELETE |
| Endpoint | `/customer/addresses/:id` |
| Authentication | Required: customer |
| Authorization | Role check; records scoped to the caller |
| Content-Type | none (query/path only) |
| Purpose | Remove a saved address |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 204**

Empty body.

**Error responses:** `NOT_FOUND` (see section 10).

### Become a driver

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/me/driver-mode` |
| Authentication | Required: any signed-in user |
| Authorization | Role check; records scoped to the caller |
| Content-Type | application/json |
| Purpose | Grant the driver role and open a draft application |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Success response: 200**

```json
{
  "success": true,
  "data": {
    "roles": [
      "customer",
      "driver"
    ],
    "driverStatus": "DRAFT"
  }
}
```

**Error responses:** `FORBIDDEN` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Sign out | `POST /auth/logout` | [sign_in/verify_code.md](../../sign_in/verify_code.md) |
| Place search | `GET /geo/places` | [customer/driver_discovery/search_filters.md](../driver_discovery/search_filters.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `User`, `UserRole`, `SavedAddress`, `DriverApplication`.

## 6. Business Logic

1. Driver role does not grant job access until the application is approved.
2. Limit saved addresses per user (configurable).

## 7. Authentication and Security

- Customer can access only their own records; other IDs return 404.
- Role grant only for the driver role; never accept a role name from the client.
- New access token after a role change.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

Nothing specific; single indexed reads.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |
| Resource missing or not owned by caller | 404 | NOT_FOUND | Return not found |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

- `role.driver.added`, address changes

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load profile and addresses.
2. Switching mode refreshes the token and routes by `driverStatus`.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /me, GET /customer/addresses, POST /customer/addresses, DELETE /customer/addresses/:id, POST /me/driver-mode, POST /auth/logout, GET /geo/places |
| Database | Not assessed | Design frame only | User, UserRole, SavedAddress, DriverApplication |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Edit profile, Add and edit address screens are not designed.
- Is account deletion required (app store rule)?
- No API to edit the customer name is designed.
