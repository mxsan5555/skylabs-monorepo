# 01 — Feature Overview & Scope

---

## 1. Document Control & Metadata

| Attribute | Value |
|---|---|
| **Feature / Page ID** | `FRD-DRV-REG-001` |
| **Topic / Feature Name** | Driver Walk-in Onboarding & Registry Management |
| **Module / Route** | `/account/drivers` |
| **Document Status** | `Under Review` |
| **Target Release / Sprint** | `Driver Core Sprint` |
| **Owner / Stakeholders** | Driver Operations Team, Engineering, QA |
| **Prepared By** | Shruti Brijpuriya |

---

## 2. Overview & Scope

### Description

#### Business Purpose:
To provide a centralized administrative workflow allowing company staff (Data Operators and Admins) to onboard walk-in and website drivers. The system collects, validates, and stores driver information across four standardized categories (Personal Details, Document Types, Employment Details, and Job Preferences), establishes their initial Non-Verified onboarding record, creates their mobile application login access, and assigns them to authorized KYC verifiers for compliance clearance.

#### User Journey Entry Points:

The system supports two standardized onboarding journeys for driver enrollment:

##### Journey A: Walk-In Driver Onboarding (Hub Visit)
1. **Hub Visit & Physical Documents:** A driver physically visits the operational hub/office carrying their original compliance documents. The mandatory set is Driving License, Aadhaar Card, Medical Fitness Certificate and Police Clearance Certificate (PCC); PAN, bank details and other proofs are optional.
2. **Lead Initiation:** The Data Operator logs into the Staff Portal at `/account/drivers` and clicks the **"Add Driver"** button to launch the multi-step onboarding wizard.
3. **Data Entry Across 4 Categories:** The Data Operator enters details across the 4 standardized functional categories (Personal Details, Document Types, Employment Type, and Job Preferences), using the **"Save draft"** button to persist partial progress safely. A draft needs only First Name and Phone; every other mandatory field is enforced on "Save & Register Driver".
4. **Registration Completion:** The operator clicks **"Save & Register Driver"**, creating the record in the registry with KYC status `Non-Verified`, Onboarding status `Completed` and Account status `Inactive`.
5. **Account Activation:** The Admin clicks **"Create Driver User"** from the table row action menu, linking the driver's phone number to an active mobile app login account.
6. **KYC Allocation:** The Admin clicks **"Assign Verifier"** to allocate the driver's submitted documents to a designated compliance review officer.
7. **Driver App Access:** The driver receives an SMS OTP, logs into the Driver Mobile App via `/sign-in`, and can view their onboarding profile and review progress.
8. **KYC Review:** The assigned verifier reviews the documents and runs **"Verify DL"** (a separate action from final approval); a name mismatch is shown as a review issue, never auto-matched.
9. **KYC Clearance & Trip Readiness:** The Admin or SuperAdmin gives the final KYC approval (`Verified`). Once the registration fee is settled, the driver is ready to accept trips.
10. **Account Lifecycle Management (Activate / Deactivate / Suspend):** From `/account/drivers`, authorized staff can **Activate**, **Deactivate**, or **Suspend** (with a mandatory reason) the driver account whenever required; historical records remain preserved.

##### Journey B: Website Driver Onboarding (Website Application)
1. **Online Lead Submission via "Become a Driver":** A prospective driver visits the public website and navigates to the footer's **Driver** column, clicking **"Become a Driver"** (route: `/become-driver`). This opens the dedicated application form where the driver submits three core fields:
   - Full Name
   - Phone Number (10-digit Indian mobile number)
   - Driver Type (Selectable dropdown: *Bike Rider, Car Driver, Construction Vehicle Driver, Ambulance Driver etc*)
   - The driver clicks **"Submit Application"** and receives an on-screen confirmation: *"Application submitted successfully. Our operations team will contact you to complete your verification."*
   - Abuse controls: the public form is rate-limited and bot-protected (captcha). A phone number that already exists in the registry is not duplicated: the existing record is flagged for staff instead (`409 CONTACT_CONFLICT` internally, generic confirmation shown to the visitor).
2. **Automated Lead Generation:** The system automatically generates a pending driver record in the Driver Registry with:
   - `Source Type: Website`
   - Initial KYC Status: `Non-Verified`
   - Onboarding Status: `Incomplete / Draft`
3. **Staff Lead Processing (`/account/drivers`):**
   - The Data Operator filters the Driver Registry table by `Source: Website` to review new digital applications.
   - The operator clicks **"Edit driver"** on the lead row, where the driver's Name, Phone Number, and Driver Type are already pre-filled.
   - Staff contacts the driver to collect the remaining required information across the wizard:
     - Residential Address, City, State, and Pincode
     - Document Uploads (*Driving License, Aadhaar Card, Medical Fitness Certificate, PCC*)
     - Bank / UPI payout credentials
     - Job Preferences, Shift timings, and Expected Salary
4. **Registration Finalization:** The operator clicks **"Save & Register Driver"**, updating the onboarding status from `Draft` to `Completed`.
5. **App Credentials & KYC Assignment:** The Admin clicks **"Create Driver User"** and **"Assign Verifier"**, sending the driver an SMS OTP to access the Driver Mobile App.
6. **KYC Review & Clearance:** Same as Journey A steps 8-9: the verifier reviews and runs "Verify DL"; the Admin or SuperAdmin gives final approval (`Verified`); once the registration fee is settled, the driver is ready to accept trips.
7. **Account Lifecycle Management (Activate / Deactivate / Suspend):** From `/account/drivers`, authorized staff can **Activate**, **Deactivate**, or **Suspend** (with a mandatory reason) the driver account whenever required; historical records remain preserved.

#### In Scope:
- Processing both physical walk-in driver entries and incoming digital website leads (`Source: Website`) across the 4 functional categories with persistent "Save draft" and "Save & Register Driver" actions.
- Capturing data across the 4 functional categories:
  1. Personal Details
  2. Document Types (DL, PCC, ID proofs)
  3. Employment Type (Bank/UPI payout details, Insurance, Fee status)
  4. Job Preferences (Driver types, shift timings, vehicle choices, work location, expected salary)
- Driver Registry table with server-side pagination, search by name/phone, filters (City, KYC Status, Fee Status, Source Type), and export.
- Generating driver app login credentials via **"Create Driver User"**.
- Allocating KYC review tasks to staff via **"Assign Verifier"** with mandatory reassignment audit reasoning.
- Managing driver lifecycle states (Active, Inactive, Suspended).

#### Out of Scope:
- Direct, unassisted self-registration by drivers without staff document verification (all driver leads require staff completion and compliance check before ride dispatch).
- Final document KYC review and approval (review by KYC Verifiers on `/account/kyc-assignments`; final approval by Admin or SuperAdmin on `/account/drivers/:id/details`).
- Live ride dispatching, customer trip booking, and GPS tracking (handled via separate passenger and driver mobile workflows).

---
*Sections 1 & 2 of Driver Onboarding FRD | Prepared by Shruti Brijpuriya*
