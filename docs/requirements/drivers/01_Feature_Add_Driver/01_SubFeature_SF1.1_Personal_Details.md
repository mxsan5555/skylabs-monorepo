# Sub-feature SF1.1 — Personal Details

Sub-feature of [F1 Add Driver](00_Feature_F1_Add_Driver.md) · Page: [Driver](../00_Page_Driver/00_Page_Driver.md)

## 1. Overview

| Attribute | Value |
|---|---|
| **ID** | `SF1.1` (form Category 1, 22 fields) |
| **Where** | Add Driver wizard, step 1 (`/account/drivers?add=1`); also **Edit driver** (`/account/drivers?edit=:id`) |
| **Actions** | `Save draft` (needs only First Name and Gender) · `Save & Register Driver` (enforces every mandatory field) |

**Purpose.** Capture the driver's identity, contact details, residential address, physical attributes and demographics.

---

## 2. Role & Responsibilities

| Role | Access | Responsibility | Keys |
|---|---|---|---|
| **Data Operator** | Create, Read, Edit | Enters and edits personal details; verifies the phone number (it receives the login OTP); saves drafts. | `drivers:create`, `drivers:edit`, `drivers:view` |
| **Admin / SuperAdmin** | Read, Write | Same as Data Operator; may correct any driver's details. | same keys |
| **KYC Verifier** | Read, Review | Reads the details of assigned drivers during review. | `kyc-assignments:view` |
| **Driver** | Read own data | Sees own details in the app. | driver self-service |

---

## 3. Do's & Don'ts

**Do**
* Verify the phone number before saving; the login OTP is sent to it.
* Use **Save draft** often; only First Name and Gender are needed (OI-11).
* Enter the exact name shown on the Driving License, since a name mismatch is raised in KYC review.

**Don't**
* Enter a dummy phone or email: if a login already uses it, **Create Driver User** fails with `409 CONTACT_CONFLICT`.
* Enter a date of birth that makes the driver younger than 18 (spec rule; no check in code, OI-11).
* Upload a profile image that is not PNG, JPEG or WebP, or is over 10 MB.

---

## 4. Router (API, Schema)

Source: `apps/mera-driver-api/src/routes/drivers.routes.ts` (no `/api/v1`), schemas in `src/schemas/business.schema.ts`. Envelope, auth and the full route list: page §4.

| Route | Permission | Body | Success / errors |
|---|---|---|---|
| `POST /drivers` | `drivers:create` | `CreateDriverSchema`: personal fields below | `201` driver · `422` validation |
| `PATCH /drivers/:id` | `drivers:edit` | `UpdateDriverSchema` (all optional) | `200` driver · `403 / 404` ownership |
| `GET /drivers/:id/details` | `drivers:view` | none | Prefills the form |

**The API enforces only:** `firstName` and `gender` required, `email` valid format, `dob` not in the future (`age` is recomputed from `dob`). The other rules in §8 are form rules. `409 CONTACT_CONFLICT` comes from **Create Driver User** when a login already uses the phone or email.

---

## 5. Database

| Model | Key fields |
|---|---|
| `Driver` | `firstName` (required), `lastName`, `fatherName`, `motherName`, `dob`, `gender`, `maritalStatus`, `languages[]`, `phone`, `email`, `emergencyNumber`, `address`, `city`, `state`, `pincode`, `religion`, `color`, `height`, `weight`, `bloodGroup`, `eyeVision`, `avatar` (profile image) |

Also on `Driver` but not in the 22 fields: `country`, `passportNumber`, `language` (single), `age` (derived). **Gap (OI-12):** `languages[]` exists as a column, but `CreateDriverSchema` accepts only the single `language`; add `languages` to the schema. Full list: page §5.

---

## 6. JSON Copy

**Source and status.** In code (`pages/account/drivers/drivers.ts`): First Name, Gender, Phone, Email, Emergency Number, Pincode and Profile Image messages. **Not in code:** Address, City, State. The keys are proposed; nothing reads them.

```json
{
  "addDriver": {
    "personal": {
      "firstName": "First Name is required",
      "gender": "Gender is required",
      "phone": { "empty": "Phone number is required", "invalid": "Enter a valid 10-digit mobile number" },
      "email": { "empty": "Email address is required", "invalid": "Enter a valid email address" },
      "emergencyNumber": "Enter a valid 10-digit emergency number",
      "address": "Address is required",
      "city": "City is required",
      "state": "State is required",
      "pincode": { "empty": "Pincode is required", "invalid": "Enter a valid 6-digit pincode" },
      "profileImage": { "empty": "Profile Image is required", "invalid": "Upload a PNG, JPEG or WebP profile photo up to 10 MB" }
    }
  }
}
```

---

## 7. Status

| Status | Value after this sub-feature | When |
|---|---|---|
| `onboardingStatus` | `Draft` | **Save draft** (First Name and Gender present, other mandatory fields may be empty) |
| `onboardingStatus` | `Completed` | **Save & Register Driver**, once every mandatory field in SF1.1–SF1.4 passes |
| `kycStatus` | `KYC pending` (shown `Non-Verified`) | On register; SF1.1 never sets any other KYC value |
| `accountStatus` | `Inactive` (code default `Active`, OI-6) | On register; changed only by the page actions (`../00_Page_Driver/00_Page_Driver.md` section 7.2) |

Field states: a field is *empty*, *valid* or *invalid*; an invalid mandatory field blocks register but not save draft. A website lead arrives as `Draft` with Name, Phone and Driver Type prefilled.

---

## 8. Field Specification

*Note: Mandatory requirements represent the verified onboarding compliance criteria for driver registration. They are enforced on "Save & Register Driver"; "Save draft" needs only First Name and Phone.*

*Code check (OI-11): the form's Save draft needs First Name and Gender; Emergency Number is required in the form; no age ≥ 18 rule found.*

*Open review points: (1) Email is mandatory here but website leads and many walk-in drivers have none; consider optional-but-unique-if-given. (2) Religion and Color are sensitive attributes with no stated use; remove them or document the purpose.*

This category captures the driver's core identity, contact information, residential address, physical attributes, and demographics:

| Field Label | Input Type | Mandatory (Yes/No) | Default Value | Validation Rules | Inline Error Message |
|---|---|:---:|---|---|---|
| **First Name** | Text Field | **Yes** | Empty | Letters only, min 2 chars | `"First Name is required"` |
| **Last Name** | Text Field | No | Empty | Letters only | — |
| **Father Name** | Text Field | No | Empty | Letters only | — |
| **Mother Name** | Text Field | No | Empty | Letters only | — |
| **Date of Birth** | Date Picker (`type="date"`) | No | Empty | Valid calendar date (Age ≥ 18) | — |
| **Gender** | Select Dropdown | **Yes** | Empty | Standard choices: `Male`, `Female`, `Other` | `"Gender is required"` |
| **Marital Status** | Select Dropdown | No | Empty | Standard choices: `Unmarried`, `Married`, `Divorced`, `Widowed` | — |
| **Languages Spoken** | Multi-select Checkbox Menu | No | Empty | Active options from Languages master | — |
| **Phone** | Tel Field (`inputmode="numeric"`) | **Yes** | Empty | Regex: `/^\d{10}$/` (Exactly 10 digits, unique) | Empty: `"Phone number is required"`<br>Invalid: `"Enter a valid 10-digit mobile number"` |
| **Email** | Email Field (`type="email"`) | **Yes** | Empty | Regex: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` (Unique) | Empty: `"Email address is required"`<br>Invalid: `"Enter a valid email address"` |
| **Emergency Number** | Tel Field (`inputmode="numeric"`) | No | Empty | If entered, must be 10 digits (`/^\d{10}$/`) | `"Enter a valid 10-digit emergency number"` |
| **Address** | Text Field | **Yes** | Empty | Permanent or residential street address | `"Address is required"` |
| **City** | Text Field | **Yes** | Empty | City name (min 2 chars) | `"City is required"` |
| **State** | Text Field | **Yes** | Empty | State name | `"State is required"` |
| **Pincode** | Tel Field (`inputmode="numeric"`) | **Yes** | Empty | Exactly 6 numeric digits (`/^\d{6}$/`) | Empty: `"Pincode is required"`<br>Invalid: `"Enter a valid 6-digit pincode"` |
| **Religion** | Select Dropdown | No | Empty | Standard dropdown options | — |
| **Color** | Select Dropdown | No | Empty | Standard dropdown options | — |
| **Height** | Text Field (`inputmode="decimal"`) | No | Empty | Numeric height value | — |
| **Weight** | Text Field (`inputmode="decimal"`) | No | Empty | Numeric weight value | — |
| **Blood Group** | Select Dropdown | No | Empty | Standard medical options (`O+`, `A+`, `B+`, `AB+`, etc.) | — |
| **Eye Vision** | Select Dropdown | No | Empty | Active options from Eye Vision master | — |
| **Profile Image** | File Upload (`png, jpeg, webp`) | **Yes** | Empty | Max size 10MB, valid image format | Empty: `"Profile Image is required"`<br>Invalid: *"Upload a PNG, JPEG or WebP profile photo up to 10 MB"* |

---

## 9. Acceptance Criteria

* [ ] **SF1.1-AC-1:** Register is blocked when any mandatory field is missing or invalid, showing the inline error above.
* [ ] **SF1.1-AC-2:** Save draft succeeds with only First Name and Gender, and sets `onboardingStatus = Draft`.
* [ ] **SF1.1-AC-3:** **Create Driver User** is rejected with `409 CONTACT_CONFLICT` when a login already uses the phone or email.
* [ ] **SF1.1-AC-4:** A date of birth under 18 is rejected (not built yet, OI-11).
* [ ] **SF1.1-AC-5:** Register sets `KYC pending`, `Completed`, `Inactive`.

---
*Sub-feature SF1.1 Personal Details · Driver Requirements | Prepared by Shruti Brijpuriya*
