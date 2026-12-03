# 03 — UI & Content Specifications

---

## 4. UI & Content Specifications

### Text & Microcopy

| Element Type | Exact Copy / Label | Placement / Display Condition |
|---|---|---|
| **Headline (H1)** | `Driver Registry` (Table View)<br>`Add Driver` (Form View) | Page title header at top-left |
| **Sub-headline** | `Manage drivers, verification and registration fees.` (Table)<br>`Add a new driver lead to the registry` (Form) | Displayed directly beneath the H1 title |
| **Empty State Copy** | `No drivers found.` / `No drivers match the selected filters.` | Centered inside the table when search/filter returns zero records |

---

### Form Layout Specifications

* **Form Name:** Add Driver Form
* **Form Structure:** Divided across 4 Functional Categories:
  1. **Category 1: Personal Details (22 Fields)** — Detailed in `03a_Fields_Personal_Details.md`
  2. **Category 2: Document Type (Personal, Education, Health, Police Verification)** — Detailed in `03b_Fields_Document_Type.md`
  3. **Category 3: Employment Type (10 Fields)** — Detailed in `03c_Fields_Employment_Type.md`
  4. **Category 4: Job Preference (Driver Types, Shifts, Job Choices, Work Locations, Vehicles, Experience, Salary)** — Detailed in `03d_Fields_Job_Preference.md`
* **Form Actions:**
  * **Primary Action:** `"Save & Register Driver"` (completes driver registration).
  * **Secondary Action:** `"Save draft"` (persists partial entered data safely to database). A draft needs only First Name and Phone; the full mandatory set is enforced on "Save & Register Driver".
  * **Cancel Action:** `"Cancel"` (closes the form and prompts confirmation modal: *"Discard unsaved changes?"* before returning to the registry table).

---

### Table Specifications (Driver Registry)

| Column Header | Data Source Field | Formatting / Display Rules | Searchable / Filterable |
|---|---|---|---|
| **Driver Info** | `firstName`, `lastName`, `phone`, `email` | Profile photo avatar + Full Name in bold + Phone number & Email beneath | Searchable by name and 10-digit phone |
| **Driver Type** | `driverType` | Material chips (Active options from Driver Types master) | Filterable by Driver Type |
| **City / State** | `city`, `state` | Text display: `{city}, {state}` | Filterable by active operational cities |
| **KYC Status** | `kycStatus` | Status badge (`KYC pending` / `Changes requested` / `KYC Done` / `Rejected` / `KYC Done (old)` / `KYC Expire`) | Filterable by KYC status |
| **Source** | `sourceType` | Text (`Walk-in` / `Website` / master values) | Filterable by Source Type |
| **Fee Status** | `registrationFeeStatus` | Status badge (`Paid` / `Unpaid`) | Filterable by Registration Fee status |
| **Actions** | Action dialog / menu button | • **Edit driver** (opens form with prefilled driver data)<br>• **Create Driver User** (links or generates driver mobile app login)<br>• **Assign Verifier** (allocates driver to compliance officer; reason required on reassignment)<br>• **Activate** / **Deactivate** (separate items, shown by current state)<br>• **Suspend** (disciplinary hold, reason required) | Row-level action menu |

---
*Section 4 of Driver Onboarding FRD | Prepared by Shruti Brijpuriya*
