# Feature F1 — Add Driver

Feature of the [Driver page](../00_Page_Driver/00_Page_Driver.md). Page-wide roles, the permission matrix (section 2.1), the status model and KYC review (section 7) and page notifications (section 6) are on the page and are not repeated here. This feature has four sub-features, one per form category.

## 1. Overview

| Attribute | Value |
|---|---|
| **Feature ID** | `F1` |
| **Entry points** | Walk-in: **Add Driver** on `/account/drivers` (`?add=1` opens the form). Website: lead from `/become-driver`, opened with **Edit driver** (`/account/drivers?edit=:id`). |
| **Result** | Driver registered with `kycStatus = KYC pending` (shown `Non-Verified`), `onboardingStatus = Completed`, `accountStatus = Inactive` (code today stores `completed` and defaults the account to `Active`, OI-6). KYC review continues on the page. |

**Purpose.** Let staff capture a driver's details in four categories, save partial progress safely, and register the driver so KYC review can start.

### Sub-features

| ID | Sub-feature | File | Covers |
|---|---|---|---|
| **SF1.1** | Personal Details | [01_SubFeature_SF1.1_Personal_Details.md](01_SubFeature_SF1.1_Personal_Details.md) | 22 identity, contact, address and physical fields |
| **SF1.2** | Document Type | [02_SubFeature_SF1.2_Document_Type.md](02_SubFeature_SF1.2_Document_Type.md) | 4 document types, DL and identity numbers, upload rules |
| **SF1.3** | Employment Type | [03_SubFeature_SF1.3_Employment_Type.md](03_SubFeature_SF1.3_Employment_Type.md) | Bank / UPI payout, source, insurance, registration fee |
| **SF1.4** | Job Preference | [04_SubFeature_SF1.4_Job_Preference.md](04_SubFeature_SF1.4_Job_Preference.md) | Driver types, shifts, vehicles, experience, salary, locations |

---

## 2. Role & Responsibilities

| Role | Access | Responsibility | Keys |
|---|---|---|---|
| **Data Operator** | Create, Read, Edit (drafts and forms) | Fills SF1.1–SF1.4, saves drafts, registers walk-in drivers, processes website leads, edits drivers they onboard. | `drivers:view`, `drivers:create`, `drivers:edit` |
| **Admin** | Read, Write, Action | Everything a Data Operator does; takes over after registration (login, verifier, decision: page section 7.2). | same + `drivers:assign` |
| **SuperAdmin** | Full control | Everything an Admin does. | same |
| **KYC Verifier** | Read, Review | Reads the submitted data during review. | `kyc-assignments:view` |
| **Driver** (website applicant / registered) | Read own data | Website visitors submit the short application form; registered drivers see their own data. | public form / driver self-service |

---

## 3. Do's & Don'ts

**Do**
* Verify the driver's phone number before saving; the login OTP goes there.
* Use **Save draft** often; it needs only First Name and Gender (OI-11).
* Open website leads with **Edit driver**; Name, Phone and Driver Type are already filled.
* Register only after the four mandatory documents are in hand (DL, Aadhaar, Medical Fitness, PCC).

**Don't**
* Use a phone or email that already has a login: **Create Driver User** fails with `409 CONTACT_CONFLICT`. Use the existing record.
* Expect a Data Operator to assign a verifier or create a login.
* Register with a mandatory field missing; the full set is enforced on **Save & Register Driver**.

---

## 4. Router (API, Schema)

Source: `apps/mera-driver-api/src/routes/drivers.routes.ts` (no `/api/v1`), schemas in `src/schemas/business.schema.ts`. Envelope, auth and the full route list: page §4.

| Route | Permission | Body | Success / errors |
|---|---|---|---|
| `POST /drivers` | `drivers:create` | `CreateDriverSchema`; optional `Idempotency-Key` (uuid) | `201` driver (`200` if the key was already used) · `422` validation |
| `PATCH /drivers/:id` | `drivers:edit` | `UpdateDriverSchema` (all optional) | `200` driver · `403 KYC_APPROVAL_FORBIDDEN` when setting `Verified` without authority |
| `GET /drivers/:id/details` | `drivers:view` | none | Prefills the form |
| `GET /drivers/application-options` | public, rate-limited | none | `200` `[{ id, label }]` |
| `POST /drivers/applications` | public, rate-limited | `DriverApplicationSchema`: `fullName`, `phone`, `driverTypeId` | `201` `{ message }` · `409 APPLICATION_ALREADY_EXISTS` · `422 DRIVER_TYPE_INVALID` · `503 APPLICATION_CONFIG_MISSING` |

**Routes are shared.** The four sub-features have no routes of their own for their text fields. Each step sends its fields to the same `PATCH /drivers/:id` (first save of a new driver: `POST /drivers`) with `stepCompleted` 1–4, one per sub-feature (page §4.3). The schema is one `CreateDriverSchema` and the table is `Driver`. Only SF1.2 (documents, checklist) and SF1.3 (fee) add routes. Progress is tracked per category, four steps in all (page §4.3).

**Support check: do the API schema and database have each sub-feature's fields?**

| Sub-feature | Exists in `CreateDriverSchema` and `Driver` | Missing or different (OI-12) |
|---|---|---|
| SF1.1 Personal Details | All 22 fields except Languages | **Languages Spoken** (multi): the `languages[]` column exists, but the admin schema accepts only the single `language` |
| SF1.2 Document Type | Document rows (`DriverDocument`), DL No., issue and expiry dates, License Details | **Aadhaar Number**, **PAN Number**: no column or schema field (only `DriverDocument.regNo`) |
| SF1.3 Employment Type | Payout fields, source, health insurance, preferred payment mode | **Registration Fee Status** has no column; it is derived from payments and saved through `registrationFeeEntryChoice` and the fee routes |
| SF1.4 Job Preference | Driver Type (stored as comma-joined text), Job Type, Job Choice, Work Location, work states, Experience, Expected Salary | **Preferred Shift**: no column or schema field. **Vehicle Choice** (multi): only single `vehicle` and `vehicleType` |

Values for types, jobs, states and sources are checked against the master lists (`services/driver-preferences.service.ts`).

---

## 5. Database

| Model | Key fields |
|---|---|
| `Driver` | Every F1 field (listed per sub-feature). F1-wide: `sourceType` (`Walk-in` / `Website`), `onboardingStatus`, `currentStep`, `completedSteps`, `completionPercentage` (form progress, derived on every save), `createdByUserId` (owner), `creationRequestId` (unique, stops duplicate submits) |
| `DriverDocument` | Uploaded documents (SF1.2) |

Full column list: page §5.

---

## 6. JSON Copy

**Source and status.** Form labels and messages are in `../00_Page_Driver/00_Page_Driver.md` §6 (`driverPage.form.*`, `driverPage.website.*`, `driverPage.messages.saved`, `driverPage.messages.loginCreated`). F1 uses `website.confirmation` (banner to the visitor), `saved` and `loginCreated` (toast, 3 s). Field error messages are in each sub-feature. The keys below are proposed; nothing in code reads them.

```json
{
  "addDriver": {
    "steps": {
      "personal": "Personal Details",
      "documents": "Document Type",
      "employment": "Employment Type",
      "jobPreference": "Job Preference"
    }
  }
}
```

---

## 7. Status

| Event | `onboardingStatus` | `kycStatus` | `accountStatus` |
|---|---|---|---|
| Website application submitted | `Draft` (shown Incomplete / Draft) | `Non-Verified` | not stated |
| **Save draft** | `Draft` | unchanged | unchanged |
| **Save & Register Driver** | `Completed` | `KYC pending` (shown `Non-Verified`) | `Inactive` |
| After registration | — | continues on the page: verifier, review, decision (page section 7.2) | — |

Values are the documented ones; the code stores `in_progress` / `completed` for onboarding and defaults `accountStatus` to `Active` (OI-6). The four statuses never change each other. Fee status is `No fee required` when the fee is 0, otherwise `Unpaid` until payments arrive (SF1.3). Full status model: page section 7.

---

## 8. Details

### 8.1 Journeys

#### Journey A: Walk-in (hub visit)
1. Driver visits the hub with original documents. Mandatory set: Driving License, Aadhaar Card, Medical Fitness Certificate, PCC. PAN and other proofs are optional; the payout details follow SF1.3.
2. Data Operator opens `/account/drivers` and clicks **Add Driver** (multi-step wizard).
3. Operator enters the four categories (SF1.1–SF1.4), using **Save draft** for partial progress.
4. Operator clicks **Save & Register Driver**: record created as KYC pending / Completed / Inactive.
5. The page takes over: Admin creates the Driver User, assigns a verifier, the verifier reviews, Admin or SuperAdmin decides (page section 7.2).

#### Journey B: Website application
1. Visitor opens **Become a Driver** (footer, Driver column; `/become-driver`) and submits Full Name, Phone (10-digit Indian mobile) and Driver Type, then **Submit Application**. The form is rate-limited (captcha is required by the docs but not built, OI-10). A phone that is already registered creates no second record. Required: the visitor sees the normal confirmation. Code today: the API returns a visible `409 APPLICATION_ALREADY_EXISTS` (OI-9).
2. The system creates a lead: `Source Type: Website`, KYC `Non-Verified`, onboarding `Incomplete / Draft`.
3. Data Operator filters by `Source: Website`, clicks **Edit driver** and collects: address, city, state, pincode; document uploads; bank / UPI details; job preferences, shifts, expected salary.
4. Operator clicks **Save & Register Driver**: onboarding moves Draft to Completed.
5. The page takes over, as in Journey A step 5.

```
Add Driver (walk-in)  ─┐
                       ├─> Fill 4 categories ─> Save & Register Driver ─> page: KYC review
/become-driver lead  ──┘   (Save draft any time)   KYC pending · Inactive
```

### 8.2 Form Layout and Actions

* **Form name:** Add Driver Form, four categories (SF1.1–SF1.4).
* **Primary action:** `Save & Register Driver` (enforces the full mandatory set).
* **Secondary action:** `Save draft` (needs only First Name and Gender).
* **Cancel:** closes the form after the confirmation *"Discard unsaved changes?"*.

---

## 9. Acceptance Criteria

* [ ] **F1-AC-1:** Data Operator can open `/account/drivers` and launch **Add Driver**.
* [ ] **F1-AC-2:** Register creates the record as `KYC pending` (shown `Non-Verified`), onboarding `Completed`, account `Inactive`.
* [ ] **F1-AC-3:** Saving a draft or registering shows the toast and it auto-dismisses after 3 seconds.
* [ ] **F1-AC-4:** A duplicate phone on `/become-driver` creates no second record (required: same confirmation as a new one; today a 409 message, OI-9).
* [ ] **F1-AC-5:** Every acceptance criterion in SF1.1–SF1.4 passes.

---
*Feature F1 Add Driver · Driver Requirements | Prepared by Shruti Brijpuriya*
