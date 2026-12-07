# Page — Driver

Route `/account/drivers` · Features: [F1 Add Driver](../01_Feature_Add_Driver/00_Feature_F1_Add_Driver.md) (journeys, form) · [F2 Delete Driver](../02_Feature_Delete_Driver/00_Feature_F2_Delete_Driver.md). Page-wide points are here once; each feature holds its own detail.

## 1. Overview

| | |
|---|---|
| **ID / topic** | `PG-DRV` · Driver Walk-in Onboarding & Registry Management |
| **Status / release** | `Under Review` · Driver Core Sprint |
| **Owners** | Driver Operations, Engineering, QA · prepared by Shruti Brijpuriya |

**Purpose.** Staff onboard walk-in and website drivers, review their KYC, give them app access and manage their account lifecycle.

**Two ways in** (full journeys in F1):
* **Walk-in:** a Data Operator clicks **Add Driver**.
* **Website:** the driver registers himself at `/become-driver` (**Become a Driver**) giving only **Full Name**, **Phone** and **Driver Type**. This creates a lead (`Source: Website`, KYC `Non-Verified`, onboarding `Draft`). Staff filter `Source: Website`, open **Edit driver** (3 fields prefilled) and complete it. The form is rate-limited (captcha is required by the docs but not built, OI-10); a phone already registered creates no second record.

**In scope:** the registry (server-side pagination, search by name / phone, filters City · KYC Status · Fee Status · Source · Driver Type, export) · 4-category Add Driver form with **Save draft** / **Save & Register Driver** · **Create Driver User** · **Assign Verifier** · Activate / Deactivate / Suspend.
**Out of scope:** unassisted self-registration (every lead needs staff completion and KYC) · the review itself (`/account/kyc-assignments`) · dispatch, booking, GPS.

**URLs (frontend and API).**

| Screen | Browser URL | Defined in | Same or different? |
|---|---|---|---|
| Driver page (registry) | `/account/drivers` | `apps/mera-driver/src/app/app.routes.ts` (`account` → `drivers`, guard `drivers:view`) | Same page as the menu `/drivers`: the menu JSON `packages/shared-menu/src/mera-driver-menu.json` stores `/drivers` and the sidebar adds the `/account` prefix (`accountPath` in `admin/sidebar/`) |
| Driver detail / resume | `/account/drivers/:id/details`, `/account/drivers/:id/resume` | `app.routes.ts` | Sub-pages of the same page |
| Add Driver form | `/account/drivers?add=1` (or the **Add Driver** button) | `drivers.ts`, `ngOnInit` | Same page, form opened |
| Website application | `/become-driver` | `app.routes.ts`; footer link in `shared/footer/footer.ts` | **Different**: public, no sign-in, outside `/account` |
| KYC review | `/account/kyc-assignments` | `app.routes.ts` | **Different** page (verifier work) |
| API | `${apiUrl}/drivers…`, no `/api/v1` prefix | `drivers.routes.ts` | Different origin from the browser URLs (Railway in production) |

**Registry text** (headings, sub-headlines, empty states): see §6 `registry.*` and `form.*`.

**Registry columns:** Driver Info (avatar, name, phone, email) · Driver Type (chips) · City / State · KYC Status (badge) · Source (`Walk-in` / `Website`) · Fee Status (`No fee required`, `Paid`, `Waived`, `Partial`, `Refunded`, `Pending`, `Failed`, `Unpaid`) · Actions (**Edit driver**, **Create Driver User**, **Assign Verifier** (reason on reassignment), **Activate** / **Deactivate**, **Suspend** (reason)).

---

## 2. Role & Responsibilities

Roles and keys are the seeded ones (`apps/mera-driver-api/prisma/seed.ts`); a SuperAdmin can create more roles at run time.

| Role (key) | Access | Responsibility | Keys |
|---|---|---|---|
| **Data Operator** (`data_operator`) | Create, Read, Edit | Views the registry, adds and edits drivers, saves drafts, registers walk-ins. Own drivers only. No verifier assignment, no approval. | `drivers:view` `create` `edit` |
| **Vendor**, **Sales** (`vendor`, `sales`) | Create, Read, Edit | Same as Data Operator, for the drivers they created. | `drivers:view` `create` `edit` |
| **Support** (`support`) | Read | Views the registry. | `drivers:view` |
| **Admin** (`admin`) | Read, Write, Action | Operator duties + **Create Driver User**, **Assign Verifier**, Activate / Deactivate / Suspend, final KYC approval, records the registration fee. | + `assign` `status_change` · `kyc-assignments:view` `edit` · `payments.overview:view` `create` `edit` |
| **SuperAdmin** (`super_admin`) | Full control | Admin duties + decides Delete Account (`drivers:delete`), audit logs. | every existing permission |
| **KYC Verifier** (`kyc_verification`) | Read, Review | Assigned drivers only: reads documents, **Verify DL**, checklist, "Changes requested", notes. No final approval, no flat `drivers:*` access. | `kyc-assignments:view` `edit` |
| **Website applicant** | Public form | Submits Full Name, Phone, Driver Type. Nothing else. | public, rate-limited |
| **Driver** (`driver`) | Own data | Signs in with phone + SMS OTP (`/sign-in`), sees own profile and KYC progress, raises Delete Account. | self-service |

`drivers:export` and `drivers:approve` are **not seeded** for any role (OI-5): the PDF export routes need `drivers:export`, and final approval uses `drivers:edit` + `drivers:assign`.

### 2.1 Permission matrix

| Capability | Key | Operator / Vendor / Sales | Admin | SuperAdmin | Verifier | Driver |
|---|---|:-:|:-:|:-:|:-:|:-:|
| View, add, edit (own drivers for Operator, Vendor, Sales) | `drivers:view` `create` `edit` | Y | Y | Y | — | — |
| Create Driver User, assign verifier | `drivers:assign` | — | Y | Y | — | — |
| Activate / Deactivate / Suspend | `drivers:status_change` | — | Y | Y | — | — |
| Final KYC approval | `drivers:edit` + `drivers:assign` (`drivers:approve` not seeded) | — | Y | Y | — | — |
| Record registration fee | `payments.overview:create` `edit` | — | Y | Y | — | — |
| Export resume / profile PDF | `drivers:export` (not seeded) | — | — | — | — | — |
| Decide Delete Account | `drivers:delete` | — | — | Y | — | — |
| Review assigned drivers | `kyc-assignments:view` `edit` | — | Y | Y | Y | — |
| Raise own Delete Account | self-service | — | — | — | — | Y |

---

## 3. Do's & Don'ts

**Do**
* Verify the driver's phone before saving: the login OTP goes there.
* Use **Save draft** often; click **Create Driver User** right after registration.
* Give a reason when changing a verifier, suspending, or activating after suspension.
* Process website leads by filtering `Source: Website` and using **Edit driver**.
* Run **Verify DL** and mark every checklist item before recommending approval.

**Don't**
* Use a dummy phone or email: **Create Driver User** fails with `409 CONTACT_CONFLICT` when a login already uses that phone or email, and `409 ALREADY_LINKED` when the driver already has a login.
* Approve as `Verified` before every checklist item and the DL check pass.
* Let a Data Operator assign verifiers, or a verifier give final approval or open an unassigned driver.
* Treat a website application as a complete driver.
* Hard-delete onboarding, KYC or audit history.

---

## 4. Router (API, Schema)

Source: `apps/mera-driver-api/src/routes/drivers.routes.ts` (mounted at `/drivers`, no `/api/v1`), schemas in `src/schemas/business.schema.ts`, `src/services/driver-list.service.ts`, `src/services/driver-application.service.ts`. Envelope `{ data, error, meta? }`; errors `{ data:null, error:{ code, message, details? } }`. Auth: JWT; every route below is `requirePermission(menu, action)`, per-driver routes also `requireDriverOwnership` (a Vendor, Sales or Data Operator sees only drivers they created; `drivers:assign` holders see all). Every write writes an `AuditLog` row.

### 4.1 Public (no sign-in)

| Route | Body / query | Success | Errors |
|---|---|---|---|
| `GET /drivers/application-options` (rate limit 30) | none | `200` `[{ id, label }]` active `driver-types` | |
| `POST /drivers/applications` (rate limit) | `DriverApplicationSchema` strict: `fullName` 2–150, has a letter · `phone` normalised to `+91[6-9]xxxxxxxxx` · `driverTypeId` uuid of an Active `driver-types` item | `201` `{ message }` | `409 APPLICATION_ALREADY_EXISTS` (phone already a Driver or User) · `422 DRIVER_TYPE_INVALID` · `503 APPLICATION_CONFIG_MISSING` (no active `source-types` item "website") · `422` validation. Creates the Driver via `createDriver` with `sourceType` Website, in one transaction under a phone advisory lock |

### 4.2 Registry and detail (`drivers:view`)

| Route | Detail |
|---|---|
| `GET /drivers`, `GET /drivers/search` | Query (`DriverListQuery`): `view` all·users·review·ready (default all) · `page` ≥1 · `pageSize` 1–100 (default 25) · `search` ≤200 (id, name, phone, email, DL no.; multi-word matches first + last name) · `city`, `state`, `sourceType`, `driverType`, `status` (KYC; `Needs Review` = not Verified) · `accountStatus` Active·Inactive·Suspended · `login` linked·unlinked · `fee` Unpaid·Partial·No fee required·Pending·Paid·Failed·Waived·Refunded · `eligibility` ready·blocked · `profile=incomplete` · `documents=missing` · `licence` · `sort` (createdAt default, firstName, lastName, phone, email, status, state, driverType, accountStatus, city, id, completionPercentage) · `direction` asc·desc. Returns `{ data: rows, meta }` |
| `GET /drivers/:id/details`, `/:id/resume`, `/:id/pill-review`, `/:id/dl-verification`, `/:id/documents`, `GET /workflow/drivers/:id/overview` | Detail screens; `Cache-Control: private, no-store` |
| `GET /drivers/available` (`trips.bookings:view`) | Safe projection for booking (no email / phone / bank / documents) |

**Response shape of `GET /drivers`** (each row):

| Part | Fields |
|---|---|
| Driver columns | Every column in §5. Unfilled text fields come back as `""`, not null (for example `sourceType`, `vehicle`, `trainingCertificate`, `currentSalary`, `upiIdOrChequeNo`). |
| Computed by the list | `feeStatus` (§7.1) · `registrationNetReceivedPaise`, `registrationRemainingPaise` · `busyNow` (a trip in `confirmed`, `on_the_way`, `arrived` or `in_progress`) · `licenceStatus` (`Manual approved`, `Expired / invalid`, `Not checked`) · `readyForTrips` · `needsKycReview` (status not `Verified` and onboarding completed, a verifier assigned, or any KYC check made) · `blockingReasons[]` · `profilePhoto` (`/uploads/drivers/:id/…`, served only to signed-in, authorised users) · `dlApiStatus` · `driverStatusName` |
| Relations | `documents[]`, `assignedVerifier` {`id`, `name`, `email`, `phone`}, `driverStatusMaster`, `user` |
| `meta` | `total`, `page`, `pageSize`, `summary` {`totalDrivers`, `driverUsers`, `kycPending`, `readyForTrips`, `feeUnpaid`, `noLogin` (= `totalDrivers` − `driverUsers`)} |

`blockingReasons` texts: `Account is not active` · `Required onboarding pills are incomplete` · `Final KYC approval is required` · `A valid reviewed driving licence is required` · `Required registration fee is not settled` · `Driver is offline` · `Driver has ongoing or confirmed work now`. **Privacy (OI-14):** every row carries the bank account number, IFSC, date of birth, emergency number and verification notes.

### 4.3 Create and edit (F1)

| Route | Permission | Body | Success / errors |
|---|---|---|---|
| `POST /drivers` | `drivers:create` | `CreateDriverSchema` (below). Optional header `Idempotency-Key` (uuid): same key returns the existing driver `200`, else `201` | `422 IDEMPOTENCY_KEY_INVALID` · `422` validation · owner set server-side from the caller |
| `PATCH /drivers/:id` | `drivers:edit` | `UpdateDriverSchema` = `CreateDriverSchema.partial()` | `403 KYC_APPROVAL_FORBIDDEN` when setting `status: Verified` without administrative authority · `403 / 404` ownership |
| `PATCH /drivers/:id/resume` | `drivers:edit` | `UpdateResumeSchema` | Optional resume facts only |
| `POST /drivers/:id/documents` | `drivers:edit` | multipart: `file` (max 10 MB, stored under `drivers/:id`) + `CreateDriverDocumentSchema`: `category` personal·health·education·police · `type` (not `Select Document Type`) · `typeKey?` · `replaceDocumentId?` uuid · `regNo?` · `expiresAt?` `YYYY-MM-DD` valid date | `201` document · replacing creates `version + 1`, old row archived · `422 VALIDATION_ERROR` |
| `DELETE /drivers/:id/documents/:docId` | `drivers:edit` | none | Row locked `FOR UPDATE`, audited |

**`CreateDriverSchema` fields** (all strings unless noted; full field text, limits and messages are in SF1.1–SF1.4):
* Personal (SF1.1): `firstName` (required, min 1), `lastName`, `fatherName`, `motherName`, `email` (valid email, empty allowed), `phone`, `emergencyNumber`, `dob` (not in future), `gender` (required), `maritalStatus`, `passportNumber`, `religion`, `color`, `language`, `age` (ignored: recomputed from `dob`), `height`, `weight`, `country`, `state`, `city`, `pincode`, `address`, `avatar`.
* Document and health (SF1.2): `education`, `trainingStatus`, `trainingCertificate`, `eyeVision`, `healthInsurance`, `bloodGroup`, `licenseDetails`, `vehicleType`, `dlNo`, `dlIssueDate`, `dlExpiryDate`, `policeVerifiedStatus`, `policeVerifiedNo`.
* Employment (SF1.3): `driverType`, `sourceType`, `vehicle`, `registrationFeeEntryChoice` (`Paid`·`Unpaid`), `preferredPaymentMode`, `accountPaymentMethod`, `amount`, `paymentReceiptDate`, `bankName`, `bankAccountNo`, `ifscCode`, `branchName`, `upiIdOrChequeNo`.
* Job preference (SF1.4): `jobType` (≤1000), `jobChoices` (≤20 items, each 1–150), `workLocation` (`Same State`·`Other States`·null), `workStates` (≤50, each 1–150), `experience`, `currentSalary`, `expectedSalary`.
* Admin: `status` (KYC: `Verified`, `Partially Verified (P)`, `Partially Verified (K)`, `Non-Verified`, `Blacklisted`, `Closed`, `Not Useful`), `driverStatusMasterId` (uuid or null), `driverStatusChangeReason` (≤2000).
* **Wizard progress** (sent with each step save, never stored as given): `stepCompleted` 1–4, one per category (1 = SF1.1 Personal Details, 2 = SF1.2 Document Type, 3 = SF1.3 Employment Type, 4 = SF1.4 Job Preference), and `completeStep` boolean. There are no sub-steps: each category is saved as one step. The server derives `completedSteps[]`, `currentStep` (the next unfinished category), `completionPercentage` (finished categories ÷ 4) and `onboardingStatus` (`completed` when all four are finished). A plain admin edit with no step info leaves progress unchanged.

### 4.4 Lifecycle and login

| Route | Permission | Body | Notes |
|---|---|---|---|
| `PATCH /drivers/:id/status` | `drivers:status_change` | `SetDriverStatusSchema`: `accountStatus` Active·Inactive·Suspended, `reason?` 1–2000 | Audited `driver.status_change`; enforced at login and on every `/drivers/me*` call |
| `POST /drivers/:id/create-user` | `drivers:assign` | none | Creates and links the Driver User login (`driver.user.create`) |
| `PATCH /drivers/:id/link-user` | `drivers:assign` | `{ userId: uuid }` | One User can link to one Driver |
| `PATCH /drivers/:id/unlink-user` | `drivers:assign` | none | |
| `GET /drivers/eligible-verifiers` | `drivers:assign` | none | Staff who can review |
| `GET /drivers/:id/assignment` | `drivers:assign` | none | Current verifier |
| `PATCH /drivers/:id/assign-verifier` | `drivers:assign` | `AssignVerifierSchema`: `verifierId` uuid or null (unassign) · `expectedVerifierId?` uuid or null · `reason?` ≤1000 | `409 ASSIGNMENT_CHANGED` if `expectedVerifierId` is stale |
| `DELETE /drivers/:id` | `drivers:delete` | none | Always `422 DRIVER_ARCHIVE_UNAVAILABLE` today (F2, OI-4) |

### 4.5 KYC review (verifier)

| Route | Permission | Body | Notes |
|---|---|---|---|
| `GET /drivers/assigned-to-me`, `/assigned-to-me/:id`, `/assigned-to-me/:id/pill-review` | `kyc-assignments:view` | none | Only drivers assigned to the caller |
| `PATCH /drivers/:id/kyc-checklist` | `kyc-assignments:edit` | `KycChecklistSchema`: `category` personal·health·education·police · `status` Verified·Rejected·Correction Requested · `notes?` | Updates `<category>DocsStatus` / `Notes` |
| `PATCH /drivers/:id/pill-review` | `kyc-assignments:edit` | per-item decision (`key`, status, reason) | Writes `DriverKycCheck` + `DriverKycDecision`; "changes requested" adds a `PortalMessage` |
| `POST /drivers/:id/dl-verification/preflight` | `kyc-assignments:edit` | `{ retry: boolean }` strict, rate limit 10 | Licence check |
| `POST /drivers/:id/dl-verification` | `drivers:edit` | any | Always `403 DL_REVIEW_REQUIRED` |
| `POST /drivers/:id/kyc-approval` | `drivers:edit` **and** `drivers:assign` | `{}` strict | Sets `status: Verified`; audit `driver.kyc.final_approval` |

### 4.6 Export and driver self-service

| Route | Permission |
|---|---|
| `GET /drivers/:id/resume.pdf`, `/profile.pdf`, `/profile-report` | `drivers:export` |
| `GET /drivers/me`, `PATCH /drivers/me` (`UpdateOwnDriverSchema`), `GET` / `POST /drivers/me/documents`, `DELETE /drivers/me/documents/:docId`, `GET /drivers/me/resume`, `GET /drivers/me/resume.pdf`, `GET /drivers/me/dl-verification`, `GET /drivers/me/pill-review`, `PATCH /drivers/me/pill`, `PATCH /drivers/me/location` (rate limit 20 per minute) | The signed-in driver only; id resolved from the token, never from the client |

---

## 5. Database

Prisma `apps/mera-driver-api/prisma/schema.prisma`, PostgreSQL db `mera_driver`.

### 5.1 `Driver` (one row per driver)

| Group | Columns |
|---|---|
| Identity | `id` uuid PK · `creationRequestId` unique (idempotency) · `createdAt` · `updatedAt` · `userId` unique FK → `User` (login) · `createdByUserId` FK → `User` (owner) · `assignedVerifierId` FK → `User` |
| Personal | `firstName` (required), `lastName`, `fatherName`, `motherName`, `email`, `phone`, `emergencyNumber`, `dob`, `maritalStatus`, `gender`, `passportNumber`, `religion`, `color`, `language`, `languages[]`, `age`, `height`, `weight`, `country`, `state`, `city`, `pincode`, `address`, `avatar` (all text) |
| Documents and health | `education`, `trainingStatus`, `trainingCertificate`, `eyeVision`, `healthInsurance`, `bloodGroup`, `licenseDetails`, `vehicleType`, `dlNo`, `dlIssueDate`, `dlExpiryDate`, `policeVerifiedStatus`, `policeVerifiedNo` |
| Employment | `driverType`, `sourceType`, `vehicle`, `registrationFeeRequired` bool (default false), `registrationFeePaise` int (default 0), `preferredPaymentMode`, `accountPaymentMethod`, `amount`, `paymentReceiptDate`, `bankName`, `bankAccountNo`, `ifscCode`, `branchName`, `upiIdOrChequeNo` |
| Job preference | `jobChoices[]`, `workLocation`, `workStates[]`, `jobType`, `experience`, `currentSalary`, `expectedSalary`, `resumeProfile` json |
| Status | `status` (KYC, default `Non-Verified`) · `accountStatus` (default `Active`) · `verificationNotes` · `driverStatusMasterId` FK → `MasterListItem` · `online` bool · `currentLat`, `currentLng`, `locationUpdatedAt` |
| KYC checklist | `personalDocsStatus`, `healthDocsStatus`, `educationDocsStatus`, `policeDocsStatus` (default `Pending`) + matching `…Notes` |
| Onboarding progress | `onboardingStatus`, `currentStep` (1–4), `completedSteps[]`, `completionPercentage` (0–100) |
| Relations | `documents[]`, `kycChecks[]`, `kycDecisions[]`, `bookings[]`, `offers[]`, `financialMovements[]`, `paymentIntents[]` |
| Indexes | `status`, `accountStatus`, `assignedVerifierId`, `createdByUserId` |

### 5.2 Related tables

| Model | Columns | Rules |
|---|---|---|
| `DriverDocument` | `id`, `driverId` FK (cascade), `category`, `type`, `regNo`, `fileName`, `filePath`, `mimeType`, `sizeBytes`, `version` (default 1), `archivedAt`, `expiresAt`, `createdAt` | Index `driverId`, `category`. Replace = new version, old archived |
| `DriverKycCheck` | `id`, `driverId` FK (restrict), `itemKey`, `status`, `reason`, `valueHash`, `reviewerId`, `reviewedAt` | Unique `(driverId, itemKey)`: latest decision per item |
| `DriverKycDecision` | same plus `submittedValue` json, `createdAt` | Append-only history; index `(driverId, createdAt)` |
| `AuditLog` | actor, action (`driver.create`, `driver.update`, `driver.status_change`, `driver.user.create`, `driver.kyc.final_approval`, `driver.delete`), target type and id, before / after, request meta | One row per write |
| `PortalMessage` | `userId`, `kind`, `subject`, `body`, `readAt`, `createdAt` | In-app messages |
| `User`, `MasterListItem` | login, and master lists (`driver-types`, `source-types`, driver status) | Referenced by FK |

**Not columns:** registration **fee status** (`Paid`, `Unpaid`, …) is derived from payment records, not stored on `Driver`; "trip ready" is computed (KYC Verified + Active + fee Paid + a linked login).

**Gaps (OI-6, OI-10):** `onboardingStatus` is `in_progress` / `completed` (docs say `Draft` / `Completed`) · `accountStatus` defaults to `Active` (docs say `Inactive` until KYC) · no preferred-shift column · Aadhaar / PAN are document rows, not Driver columns.

---

## 6. JSON Copy

**Source and status.**
* **Text in this JSON** is the text for this page: UI text, form actions, field errors and every message. This file is the single source for it.
* **Implemented today: partly.** The Drivers page loads UI text from **`apps/mera-driver/public/data/drivers-registry.json`** (read in `pages/account/drivers/drivers.ts`, `ngOnInit`, with built-in defaults if it fails). That file holds a different "Register New Driver" copy: only `title` and `subtitle` match this JSON, and no other page uses it. All other text is hardcoded in `drivers.html`, `drivers.ts`, `shared/driver-application/` and the API.
* **To implement:** extend that file with the keys below and read it from the page, the same way `drivers-registry.json` is read today. The keys are proposed.

```json
{
  "driverPage": {
    "registry": {
      "title": "Driver Registry",
      "subtitle": "Manage drivers, verification and registration fees.",
      "empty": "No drivers found.",
      "emptyFiltered": "No drivers match the selected filters."
    },
    "form": {
      "title": "Add Driver",
      "subtitle": "Add a new driver lead to the registry",
      "primary": "Save & Register Driver",
      "secondary": "Save draft",
      "cancel": "Cancel",
      "discardPrompt": "Discard unsaved changes?"
    },
    "website": {
      "entry": "Become a Driver",
      "submit": "Submit Application",
      "confirmation": "Application submitted successfully. Our operations team will contact you to complete your verification."
    },
    "errors": { "suspendedLogin": "Your driver account has been suspended." },
    "messages": {
      "saved": "Driver lead saved successfully.",
      "loginCreated": "Driver login account created successfully.",
      "verifierAssigned": "A driver has been assigned to you for verification.",
      "reassignReason": "Reason for changing the KYC verifier",
      "otp": "Your sign-in code is {otp}. It expires in 10 minutes.",
      "changesRequested": "Document corrections required for your profile",
      "kycApproved": "Your KYC is verified.",
      "kycRejected": "Your KYC was not approved. See the reason in the app.",
      "documentExpiring": "Your {document} expires on {date}. Upload a renewed copy to keep driving.",
      "suspended": "Your driver account is suspended. Contact support.",
      "activated": "Your driver account is active again.",
      "deleteRequestDriver": "Your account deletion request has been received.",
      "deleteRequestAdmin": "A driver has requested account deletion.",
      "deleteBlocked": "Settle your ongoing trips and pending dues to continue with account deletion.",
      "deleteRejected": "Your account deletion request was rejected. See the reason in the app.",
      "deleted": "Your driver account has been deleted."
    }
  }
}
```

### Where each message is delivered

| Key | Title | Channel · persistence | To | Built today? (file) |
|---|---|---|---|---|
| `registry.*`, `form.*` | — | Page text | Staff | **Partly**: `title`, `subtitle` in `drivers-registry.json`; **Save draft**, **Save & Register Driver** (label varies: `Save Changes`, `Record Fee Receipt`) and **Cancel** hardcoded in `drivers.html`; `No drivers found.` and the discard prompt not in code |
| `website.*` | `Application submitted` | Banner, until dismissed | Visitor | **Partly**: form and **Submit Application** exist (`shared/driver-application/driver-application.html` / `.ts`, footer link in `shared/footer/footer.ts`, route `become-driver` in `app.routes.ts`); the success text comes from the API (`driver-application.service.ts`) and differs from this text |
| `errors.suspendedLogin` | — | Login error | Driver | **Partly**: login is blocked, but the API returns `ACCOUNT_INACTIVE` "Your login account is inactive. Contact support." (`lib/resolveOwnDriver.ts`), so the text differs |
| `saved` | `Success` | Toast, 3 s | Operator, Admin | No |
| `loginCreated` | `Success` | Toast, 3 s | Admin | No |
| `verifierAssigned` | `New KYC assignment` | In-app, until review opened | Verifier | No |
| `reassignReason` | `Audit Prompt` | Modal, open until a reason is entered | Admin | **Partly**: `window.prompt('Reason for changing the KYC verifier…')` in `drivers.ts` (not a modal) |
| `otp` | `Your login code` | SMS, one-time | Driver | **Yes**: SMS (`providers/sms/connectExpress.provider.ts`) and email OTP in `services/otp.service.ts`, expiry set by `OTP_EXPIRY_MINUTES` (default 10); SMS wording comes from the `SMS_OTP_TEMPLATE` env variable (must contain `{otp}`), email says "Your OTP is {otp}…"; align the text |
| `changesRequested` | `KYC changes requested` | In-app + SMS, inbox until resolved | Driver | **Partly**: in-app `PortalMessage` in `services/driver-pill.service.ts`, subject matches, body differs (*"{item}: {reason}. Open KYC & Documents and choose Fix this pill."*); no SMS |
| `kycApproved` / `kycRejected` | `KYC update` | In-app + SMS, inbox | Driver | No |
| `documentExpiring` | `Document expiring` | In-app + SMS; 30, 7, 1 days before expiry and before the 24-hour suspension | Driver | No |
| `suspended` / `activated` | `Account update` | In-app + SMS, inbox | Driver | No |
| `deleteRequestDriver` / `deleteRequestAdmin` | `Delete request` | In-app (+ SMS to driver), until decided | Driver / SuperAdmin | No (F2 proposed) |
| `deleteBlocked` | `Delete on hold` | In-app + SMS, until settled | Driver | No (F2) |
| `deleteRejected` | `Delete request update` | In-app + SMS, inbox | Driver | No (F2) |
| `deleted` | `Account closed` | SMS, one-time | Driver | No (F2) |

**Reading the "Built today?" column.** *Yes / Partly* = the message or its text already exists in the file named. *No* = nothing exists: the text and key are new. Keys are never in code today (nothing reads them).

In-app store: `PortalMessage` (`userId`, `kind`, `subject`, `body`, `readAt`, in `prisma/schema.prisma`), already used for KYC and trip messages. SMS beyond OTP is not built (OI-8). Text that differs from this copy is listed in OI-9.

---

## 7. Status

### 7.1 Four statuses (an action never changes the others)

| Status | Values |
|---|---|
| `onboardingStatus` | `Draft`, `Completed` |
| `kycStatus` | Stored in `status`: `Non-Verified` (default), `Partially Verified (P)`, `Partially Verified (K)`, `Verified`, `Blacklisted`, `Closed`, `Not Useful`. `KYC pending` is the computed flag `needsKycReview`. §7.2 uses the lifecycle names `KYC pending`, `Changes requested`, `KYC Done` (= `Verified`), `Rejected`, `KYC Done (old)`, `KYC Expire`, which have no stored value of their own (OI-2). |
| `accountStatus` | `Active`, `Inactive`, `Suspended`, `Deleted` |
| `registrationFeeStatus` | Computed as `feeStatus`, not a column: `No fee required` (fee amount 0), `Unpaid`, `Pending`, `Failed`, `Partial`, `Paid`, `Waived`, `Refunded` |

**Trip ready** (`readyForTrips`) needs all of: `accountStatus` `Active` · KYC `Verified` · driver **online** · a current driving licence and DL No. · the required onboarding steps complete · registration fee `Paid` or `Waived` **only when a fee is required** (`registrationFeeRequired` and amount above 0) · **no ongoing or confirmed trip** (`busyNow` false). A Driver User login is not part of the rule. `blockingReasons` (§4.2) lists what is missing. Inactive or suspended drivers cannot go online; a suspended driver cannot sign in (OI-1).

### 7.2 Transitions

| Event | By | KYC after | Account after | Note |
|---|---|---|---|---|
| Website application | Visitor | `Non-Verified` | not stated | onboarding `Draft` |
| Save & Register Driver | Operator | `KYC pending` | `Inactive` | onboarding `Completed`; trips blocked until KYC approved |
| Create Driver User | Admin | — | — | driver can sign in |
| Assign Verifier | Admin | `KYC pending` | — | reason mandatory if reassigning; old verifier loses access |
| Document issue raised | Verifier | `Changes requested` → `KYC pending` after re-upload | — | driver notified |
| Final approve | Admin / SuperAdmin | `KYC Done` | `Active` | only after all checks and **Verify DL** pass |
| Final reject (reason) | Admin / SuperAdmin | `Rejected` | `Inactive` | driver notified |
| DL or PCC expires | System | `KYC Done (old)` | `Inactive` | trips blocked until renewal verified |
| Not renewed within 1 day | System | `KYC Expire` | `Suspended` | app login frozen |
| Renewal verified | Verifier / Admin | `KYC Done` | `Active` | still needs the fee settled (if required) and the driver online |
| Misbehave (reason) | Admin / SuperAdmin | unchanged | `Suspended` | valid KYC kept |
| Activate after suspension (reason) | Admin | unchanged | `Active` | |
| Delete Account closed (F2) | System | unchanged | `Deleted` | after approval and settlement |

Badges: Enroll `secondary`, KYC Complete `primary`, expiries / Misbehave / Delete `error`.

### 7.3 Flow

```
Add Driver / /become-driver ─> Save & Register (KYC pending · Inactive)
   ─> Create Driver User ─> Assign Verifier ─> review + Verify DL
        ├─ problem ─> Changes requested ─> fixed ─> KYC pending
        └─ pass ─> Approve (KYC Done · Active) / Reject (Rejected · Inactive)
   ─> Active + Verified + online + licence + fee settled (if required) + not busy = TRIP READY
Expiry ─> Inactive ─> 1 day ─> Suspended · Renewal ─> Active
Misbehave ─> Suspended ─> Activate ─> Active
Delete Account (F2) ─> settled? ─> SuperAdmin decides ─> Deleted or unchanged
```

---

## 8. Acceptance Criteria

* [ ] **AC-1:** Data Operator can open `/account/drivers` and launch **Add Driver**.
* [ ] **AC-2:** **Save & Register Driver** is blocked if any mandatory field is missing or invalid (First Name, Gender, Phone, Email, Address, City, State, Pincode, Profile Image, Driver Type, Payment Method and its bank / UPI fields, DL No. and Expiry, uploads for DL, Aadhaar, Medical Fitness, PCC).
* [ ] **AC-3:** **Save draft** works at any stage with only First Name and Gender (what the API and form require; OI-11).
* [ ] **AC-4:** Register creates KYC `KYC pending` (shown `Non-Verified`), onboarding `Completed`, account `Inactive`.
* [ ] **AC-5:** **Assign Verifier** is visible to Admin and hidden from Data Operator.
* [ ] **AC-6:** **Create Driver User** lets the driver sign in at `/sign-in` with a mobile OTP.
* [ ] **AC-7:** Inactive or suspended drivers cannot go online; suspended drivers cannot sign in and see *"Your driver account has been suspended."* (OI-1).
* [ ] **AC-8:** A verifier sees only assigned drivers, can run Verify DL and raise "Changes requested", cannot give final approval; reassignment removes the previous verifier's access at once.
* [ ] **AC-9:** `KYC Done` alone does not change fee, login or account status; trip ready needs every condition in 7.1.
* [ ] **AC-10:** A duplicate phone on `/become-driver` creates no second record.

---
*Page: Driver · Driver Requirements | Prepared by Shruti Brijpuriya*
