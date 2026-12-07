# Sub-feature SF1.2 — Document Type

Sub-feature of [F1 Add Driver](00_Feature_F1_Add_Driver.md) · Page: [Driver](../00_Page_Driver/00_Page_Driver.md)

## 1. Overview

| Attribute | Value |
|---|---|
| **ID** | `SF1.2` (form Category 2) |
| **Where** | Add Driver wizard, step 2 (`/account/drivers?add=1`); also **Edit driver** (`/account/drivers?edit=:id`) |
| **Mandatory set** | Driving License, Aadhaar Card, Medical Fitness Certificate, Police Clearance Certificate (PCC) |

**Purpose.** Collect the driver's identity, qualification, medical and police-verification proofs through one document classification. Uploaded documents are private files, served only through authorised, scoped endpoints (assigned verifier, Admin, SuperAdmin, and the driver for their own).

---

## 2. Role & Responsibilities

| Role | Access | Responsibility | Keys |
|---|---|---|---|
| **Data Operator** | Create, Read, Edit | Uploads, clears and deletes document rows for drivers they onboard; enters DL and identity numbers. | `drivers:create`, `drivers:edit`, `drivers:view` |
| **Admin / SuperAdmin** | Read, Write | Same; sees the full Aadhaar number. | same keys |
| **KYC Verifier** | Read, Review | Reads documents of assigned drivers only (and the full Aadhaar number); marks the checklist per category. | `kyc-assignments:view`, `kyc-assignments:edit` |
| **Driver** | Read own data | Views own documents; re-uploads when changes are requested. | driver self-service |

---

## 3. Do's & Don'ts

**Do**
* Upload the four mandatory documents (DL, Aadhaar, Medical Fitness, PCC) before registering.
* Enter the DL number exactly as printed (`UP3220210123456` format) and a future expiry date.
* Keep each file a PDF, PNG or JPEG under 10 MB.
* Re-upload a corrected document when the verifier raises "Changes requested".

**Don't**
* Upload an expired Driving License; trips stay blocked until a valid one is verified.
* Show or share the full Aadhaar number outside Admin and the assigned verifier; it should be stored encrypted and shown masked (**proposed**: no Aadhaar handling exists in the API today, OI-11).
* Attach a document to the wrong type; the verifier checks each category separately.
* Let an unassigned verifier or another driver open the file; there is no public URL.

---

## 4. Router (API, Schema)

Source: `apps/mera-driver-api/src/routes/drivers.routes.ts` (no `/api/v1`), schemas in `src/schemas/business.schema.ts`. Envelope, auth and the full route list: page §4.

| Route | Permission | Body | Success / errors |
|---|---|---|---|
| `GET /drivers/:id/documents` | `drivers:view` | none | `200` list |
| `POST /drivers/:id/documents` | `drivers:edit` | multipart `file` (max 10 MB) + `CreateDriverDocumentSchema`: `category` (`personal` / `health` / `education` / `police`), `type`, `regNo?`, `expiresAt?` (`YYYY-MM-DD`), `replaceDocumentId?` | `201` document; a replacement adds `version + 1` and archives the old row · `422 VALIDATION_ERROR`, `422 DOCUMENT_TYPE_DUPLICATE` |
| `DELETE /drivers/:id/documents/:docId` | `drivers:edit` | none | Row removed, audited |
| `PATCH /drivers/:id/kyc-checklist` | `kyc-assignments:edit` | `KycChecklistSchema`: `category`, `status` (`Verified` / `Rejected` / `Correction Requested`), `notes?` | Sets `<category>DocsStatus` and notes |

DL fields (`dlNo`, `dlIssueDate`, `dlExpiryDate`, `licenseDetails`, `policeVerifiedStatus`, `policeVerifiedNo`) are saved through `POST /drivers` and `PATCH /drivers/:id`. Files are served only through scoped endpoints, never a public URL.

---

## 5. Database

| Model | Fields |
|---|---|
| `DriverDocument` | `driverId`, `category` (`personal` / `health` / `education` / `police`), `type`, `regNo`, `expiresAt`, `version`, `archivedAt`, `fileName`, `filePath`, `mimeType`, `sizeBytes` |
| `Driver` | `dlNo`, `dlIssueDate`, `dlExpiryDate`, `licenseDetails`, `passportNumber`, `policeVerifiedStatus`, `policeVerifiedNo`, and per-category checklist `personalDocsStatus`, `healthDocsStatus`, `educationDocsStatus`, `policeDocsStatus` (+ `...Notes`) |

*Gaps (README OI-12, OI-11):* no Aadhaar Number or PAN Number column or schema field; the number can only live in `DriverDocument.regNo`. No code encrypts or masks it.

---

## 6. JSON Copy

**Source and status.** In code (`drivers.ts`): only *Driving License No. is required*. **Not in code:** every other message. The keys are proposed; nothing reads them.

```json
{
  "addDriver": {
    "documents": {
      "drivingLicense": "Driving License is required",
      "drivingLicenseNo": { "empty": "Driving License No. is required", "invalid": "Enter 15 characters, e.g. UP3220210123456" },
      "dlExpiry": { "empty": "DL Expiry Date is required", "expired": "Licence has expired — enter future date" },
      "aadhaarCard": "Aadhaar Card is required",
      "aadhaarNumber": "Enter a valid 12-digit Aadhaar number",
      "panNumber": "Enter a valid PAN, e.g. ABCDE1234F",
      "medicalFitness": "Medical Fitness is required",
      "pcc": "PCC is required"
    }
  }
}
```

---

## 7. Status

| Status | Values | Rule |
|---|---|---|
| **Per-category checklist** (`personal`, `health`, `education`, `police`) | `Pending` (default) → `Verified` / `Rejected` / `Correction Requested` | Set by the assigned verifier only. |
| `kycStatus` | `Changes requested` | A document marked `Correction Requested`; the driver re-uploads and KYC returns to `KYC pending`. |
| `kycStatus` | `KYC Done (old)` | DL or PCC passes its expiry date; account becomes `Inactive` until a renewed document is verified. |
| `kycStatus` | `KYC Expire` | Not renewed within 1 day of expiry; account `Suspended`. |
| **Document row** | active / archived (`archivedAt`), `version` | A replaced document is archived and the version increases; history is kept. |

Transitions and notifications for these are on the page: `../00_Page_Driver/00_Page_Driver.md` sections 7.2 and 6.

---

## 8. Field Specification

*Note: All document categories, specific credentials, mandatory rules, and file upload formats are standardized for driver onboarding.*

This category manages the driver's identity, qualifications, medical fitness, and background verification proofs through a centralized document classification system.

### Document Classification & Verification Specifications

The table below outlines the 4 main document types, their specific document options line-by-line, and the individual mandatory status for each:

| Document Type | Specific Document | Mandatory (Yes/No) | Default Value | Supported File Format | Validation Rules & Inline Error Message |
|---|---|:---:|---|---|---|
| **Personal** | **Driving License (DL)** | **Yes** | Empty | PDF, PNG, JPEG (Max 10 MB) | 15 characters, valid future expiry date (`"Driving License is required"`) |
| | **Aadhaar Card** | **Yes** | Empty | PDF, PNG, JPEG (Max 10 MB) | 12-digit Government UIDAI proof (`"Aadhaar Card is required"`) |
| | **PAN Card** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | 10-character Tax identity card |
| | **Voter ID Card** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | 10-character EPIC card |
| | **Passport** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Valid Indian passport document |
| **Education** | **Primary School Certificate** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Basic school completion proof |
| | **Secondary School (10th)** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | 10th / Matriculation marksheet |
| | **Higher Secondary (12th)** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | 12th / Intermediate marksheet |
| | **Diploma Certificate** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Technical / Polytechnic diploma certificate |
| | **Bachelor Degree** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Graduation degree certificate |
| | **Master Degree** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Post-graduation degree certificate |
| | **Doctorate (PhD)** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Doctoral degree certificate |
| **Health** | **Medical Fitness Certificate** | **Yes** | Empty | PDF, PNG, JPEG (Max 10 MB) | Registered medical practitioner fitness proof (`"Medical Fitness is required"`) |
| | **Eye Vision Report** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Optometrist eyesight test report |
| | **Vaccination Certificate** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Immunization / COVID vaccination certificate |
| | **Health Insurance Policy Card** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Active health insurance coverage document |
| | **Blood Group Report** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Pathological lab blood test report |
| **Police Verification** | **Police Clearance Certificate (PCC)** | **Yes** | Empty | PDF, PNG, JPEG (Max 10 MB) | Police commissioner / SP clearance certificate (`"PCC is required"`) |
| | **Character Verification Form** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Attested character certificate / form |
| | **Police Station Verification Report** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Local police station inquiry report |
| | **Police NOC** | No | Empty | PDF, PNG, JPEG (Max 10 MB) | Police No Objection Certificate |

### Driving License Specific Fields

In addition to document uploads, the following core Driving License fields are captured under Personal documentation:

| Field Label | Input Type | Mandatory (Yes/No) | Default Value | Validation Rules | Inline Error Message |
|---|---|:---:|---|---|---|
| **Driving License No.** | Text Field | **Yes** | Empty | 15 characters: 2 letters + 13 digits (`/^[A-Z]{2}\d{13}$/`) | Empty: `"Driving License No. is required"`<br>Invalid: *"Enter 15 characters, e.g. UP3220210123456"* |
| **DL Issue Date** | Date Picker (`type="date"`) | No | Empty | Past valid calendar date | — |
| **DL Expiry Date** | Date Picker (`type="date"`) | **Yes** | Empty | Future date required for trip readiness | Empty: `"DL Expiry Date is required"`<br>Invalid: `"Licence has expired — enter future date"` |
| **License Details** | Select Dropdown | No | `'LMV'` | Standard categories: `LMV`, `Commercial`, `HMV` | — |

### Identity Number Fields

| Field Label | Input Type | Mandatory (Yes/No) | Validation Rules | Inline Error Message |
|---|---|:---:|---|---|
| **Aadhaar Number** | Text Field | **Yes** | 12 digits; stored encrypted, displayed masked (`XXXX XXXX 1234`); full number visible only to Admin and the assigned verifier | `"Enter a valid 12-digit Aadhaar number"` |
| **PAN Number** | Text Field | No | `/^[A-Z]{5}\d{4}[A-Z]$/` | `"Enter a valid PAN, e.g. ABCDE1234F"` |

Uploaded documents are private files: served only through authorised, scoped endpoints (assigned verifier, Admin, SuperAdmin, the driver for their own).

### Document Upload & Row Actions

* **Add Document Row:** Operator selects the **Document Type**, picks the **Specific Document**, and uploads the file.
* **Inline File Clear (`close` button):** Clears the chosen file without deleting the document row.
* **Delete Document Row (`delete` button):** Removes unwanted or duplicate document records.

---

## 9. Acceptance Criteria

* [ ] **SF1.2-AC-1:** Register is blocked unless DL, Aadhaar Card, Medical Fitness Certificate and PCC are uploaded, and DL No. and Expiry Date are valid.
* [ ] **SF1.2-AC-2 (proposed):** Aadhaar is shown masked to everyone except Admin and the assigned verifier.
* [ ] **SF1.2-AC-3:** An unassigned verifier or another driver cannot fetch a driver's documents.
* [ ] **SF1.2-AC-4:** Clearing a file keeps the row; deleting a row removes it.
* [ ] **SF1.2-AC-5:** Replacing a document archives the old version and keeps its history.

---
*Sub-feature SF1.2 Document Type · Driver Requirements | Prepared by Shruti Brijpuriya*
