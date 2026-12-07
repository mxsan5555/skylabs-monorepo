# Feature F2 — Delete Driver (Delete Account)

Feature of the [Driver page](../00_Page_Driver/00_Page_Driver.md). Page-wide roles, the permission matrix (§2.1) and the status model (§7) are on the page. This file is the whole feature; it has no sub-features.

## 1. Overview

| Attribute | Value |
|---|---|
| **ID** | `F2` |
| **Where** | Driver app profile (raise the request; route to be designed) · `/account/drivers` (SuperAdmin decision; proposed) |
| **Document status** | **Proposed.** Nothing below exists in the code except `DELETE /drivers/:id`, which always returns `422 DRIVER_ARCHIVE_UNAVAILABLE` (OI-4). Names of routes, errors and tables are proposed. |
| **Result** | `accountStatus = Deleted` after approval and settlement. KYC, fee and onboarding statuses do not change. A rejected request leaves the account as it was. |

**Purpose.** A driver can ask to close their own account. The SuperAdmin decides, with a reason. The account is closed only when ongoing trips and dues are settled. Onboarding, KYC and audit history stay with staff; nothing protected is hard-deleted.

---

## 2. Role & Responsibilities

| Role | Access | Responsibility | Keys |
|---|---|---|---|
| **Driver** | Own data | Raises one request for their own account; settles trips and dues. | self-service (driver id comes from the token, never the body) |
| **SuperAdmin** | Full control | Approves or rejects every request, with a reason; views the closed record. | `drivers:delete` |
| **Admin** | Read | Sees the request and its state. No decision. | `drivers:view` |
| **Data Operator / KYC Verifier** | none | No delete action. | none |
| **System** | none | Runs the settlement check, closes the account, stops login, writes the audit log, sends messages. | none |

---

## 3. Do's & Don'ts

**Do**
* Let the driver raise the request, from their own account only.
* Settle ongoing trips and dues before expecting the request to proceed.
* Record a reason for every approve and every reject.
* Run the settlement check again just before closing.
* Keep onboarding, KYC and audit history after closure.

**Don't**
* Let a driver delete the account directly or raise a request for someone else.
* Allow a second request while one is open.
* Approve while trips or dues are unsettled, or decide without a reason.
* Let Admin, Data Operator or KYC Verifier decide; only `drivers:delete` can.
* Hard-delete `DriverKycCheck`, `DriverKycDecision` or the audit log.

---

## 4. Router (API, Schema)

Source: `apps/mera-driver-api/src/routes/drivers.routes.ts` and `driverSelf.routes.ts`. Envelope, auth and ownership rules: page §4. Every route below except the last is **proposed**.

| Route | Permission | Body | Success / errors |
|---|---|---|---|
| `POST /drivers/me/delete-request` | driver self-service | `{ reason?: string ≤1000 }` | `201` `{ id, state }`, state `Pending` or `Blocked` (settlement). `409 DELETE_REQUEST_OPEN` |
| `GET /drivers/me/delete-request` | driver self-service | none | `200` the latest request or `null` |
| `GET /drivers/delete-requests` | `drivers:view` | query `state`, `page`, `pageSize` | `200` list, read only |
| `PATCH /drivers/:id/delete-request` | `drivers:delete` | `DeleteDecisionSchema`: `decision` (`approve` / `reject`), `reason` (trimmed, 1–2000) | `200` request. `422` validation, `409 DELETE_REQUEST_NOT_PENDING`, `409 SETTLEMENT_BLOCKED` |
| `DELETE /drivers/:id` | `drivers:delete` | none | **Exists.** Audit `driver.delete`; always `422 DRIVER_ARCHIVE_UNAVAILABLE`. Decide whether closure reuses it or it is retired |

Closing (`Approved` → `Closed`) is done by the system after a clear settlement check, not by a route. Every new route needs the schema and API review stop required by `docs/README.md`.

---

## 5. Database

Prisma `apps/mera-driver-api/prisma/schema.prisma`.

| Model | Key fields | State |
|---|---|---|
| `DriverDeleteRequest` | `id`, `driverId` FK (restrict), `state`, `reason`, `requestedAt`, `decidedById` FK → `User`, `decidedAt`, `decisionReason`, `closedAt`, `createdAt`, `updatedAt`; only one open request per driver (unique where `state` in `Pending`, `Blocked`, `Approved`) | **To add** |
| `Driver` | `accountStatus` gains `Deleted`. `SetDriverStatusSchema` accepts only `Active`, `Inactive`, `Suspended`, so `Deleted` is set only by closure, never by `PATCH /:id/status`. `userId`: decide whether the login link is cleared or kept | **To change** |
| Login gate | `assertDriverAccountActive` blocks only `Inactive` and `Suspended` (`403 DRIVER_DEACTIVATED`); `resolveOwnDriver` blocks inactive logins (`ACCOUNT_INACTIVE`). Both must also block `Deleted` | **To change** |
| `Booking` | Settlement reads `driverId` with `status` in `confirmed`, `on_the_way`, `arrived`, `in_progress` (`ACTIVE_TRIPS` in `trip-workflow.service.ts`) | Exists |
| `MoneyMovement` | Settlement reads the driver's `driver_cod_collection`, `driver_payout`, `driver_recovery` rows; the exact "unsettled" rule is to be defined | Exists |
| `DriverKycCheck`, `DriverKycDecision` | `onDelete: Restrict`; history is kept | Exists |
| `AuditLog` | New actions `driver.delete_request`, `driver.delete_decision`, `driver.delete_close` | Exists (table) |
| `PortalMessage` | In-app messages | Exists |

---

## 6. JSON Copy

**Source and status.** None of these messages exists in code (OI-8). The text is the same as `driverPage.messages.delete*` in page §6, so change both together. The keys are proposed; nothing reads them.

```json
{
  "deleteDriver": {
    "action": { "request": "Delete my account", "approve": "Approve", "reject": "Reject" },
    "validation": { "reasonRequired": "Enter a reason for this decision" },
    "messages": {
      "requestDriver": "Your account deletion request has been received.",
      "requestAdmin": "A driver has requested account deletion.",
      "blocked": "Settle your ongoing trips and pending dues to continue with account deletion.",
      "rejected": "Your account deletion request was rejected. See the reason in the app.",
      "deleted": "Your driver account has been deleted."
    }
  }
}
```

| Message | Title | Channel · persistence | To |
|---|---|---|---|
| `requestDriver` | `Delete request` | In-app + SMS, until decided | Driver |
| `requestAdmin` | `Delete request` | In-app, until decided | SuperAdmin |
| `blocked` | `Delete on hold` | In-app + SMS, until settled | Driver |
| `rejected` | `Delete request update` | In-app + SMS, inbox | Driver |
| `deleted` | `Account closed` | SMS, one-time | Driver |

---

## 7. Status

| Request state | Meaning | Next |
|---|---|---|
| `Pending` | Raised, settlement clear, waiting for the SuperAdmin | `Approved` or `Rejected` |
| `Blocked` | Ongoing trip or unsettled dues | `Pending` once settled |
| `Approved` | SuperAdmin approved with a reason | `Closed` after a final settlement check |
| `Rejected` | SuperAdmin rejected with a reason | end; account unchanged |
| `Closed` | Account closed and archived | end |

| Driver status | Effect of F2 |
|---|---|
| `accountStatus` | `Deleted` only on `Closed`; unchanged on `Rejected` |
| `kycStatus`, `registrationFeeStatus`, `onboardingStatus` | Not changed |

Matches the Delete Account row of the page status table (§7.2).

---

## 8. Field Specification

**Request form (driver app)**

| Field Label | Input Type | Mandatory | Default Value | Validation Rules | Inline Error Message |
|---|---|:---:|---|---|---|
| **Reason** | Text Area | No | Empty | Max 1000 characters | — |

**Decision form (SuperAdmin)**

| Field Label | Input Type | Mandatory | Default Value | Validation Rules | Inline Error Message |
|---|---|:---:|---|---|---|
| **Decision** | Radio: `Approve`, `Reject` | **Yes** | None | One choice; `Approve` is disabled while the request is `Blocked` | — |
| **Reason** | Text Area | **Yes** | Empty | 1–2000 characters, trimmed | `"Enter a reason for this decision"` |

### 8.1 Flow

| # | Step | Who | What happens | Message |
|---|---|---|---|---|
| 1 | **Raise request** | Driver | One open request per driver; no status change yet. | Driver: `requestDriver` · SuperAdmin: `requestAdmin` |
| 2 | **Settlement check** | System | The request cannot proceed while a trip is ongoing or dues are unsettled. Runs when raised and again before closing. | Driver, if blocked: `blocked` |
| 3 | **Decision** | SuperAdmin | Approve or reject, reason mandatory, audit-logged. Approve is refused while step 2 is blocked. | Driver, if rejected: `rejected` |
| 4 | **Close and archive** | System | After approval and a clear check: `accountStatus = Deleted`, login stops, history stays with staff. | Driver (SMS): `deleted` |

```
Driver raises Delete Account
   └─> trips and dues settled? ─> SuperAdmin decides
          ├─ Approve ─> Deleted (archived)
          └─ Reject  ─> account unchanged
```

### 8.2 Rules

* A rejected request leaves the account, KYC and fee statuses exactly as they were.
* Closure is soft: protected history is never hard-deleted.
* The login gate treats `accountStatus = Deleted` as blocked.
* "Ongoing" and "unsettled" come from `Booking` and `MoneyMovement`; the exact rule is to be confirmed in review.

---

## 9. Acceptance Criteria

These criteria are proposed.

* [ ] **F2-AC-1:** A driver can raise a request for their own account only; a second request while one is open is refused (`409 DELETE_REQUEST_OPEN`).
* [ ] **F2-AC-2:** While a trip is ongoing or dues are unsettled, the request is `Blocked` and the driver sees the `blocked` message.
* [ ] **F2-AC-3:** Only `drivers:delete` (SuperAdmin) can approve or reject; a decision without a reason is refused; every decision is audit-logged.
* [ ] **F2-AC-4:** Approve is refused while the request is `Blocked`; the settlement check runs again before closing.
* [ ] **F2-AC-5:** After approval and settlement, `accountStatus = Deleted` and sign-in stops working.
* [ ] **F2-AC-6:** Onboarding, KYC and audit history stay visible to staff; no protected record is hard-deleted.
* [ ] **F2-AC-7:** A rejected request leaves account, KYC and fee statuses unchanged and sends `rejected`.
* [ ] **F2-AC-8:** The closure SMS is sent once, after the account is actually closed.

---
*Feature F2 Delete Driver · Driver Requirements | Prepared by Shruti Brijpuriya*
