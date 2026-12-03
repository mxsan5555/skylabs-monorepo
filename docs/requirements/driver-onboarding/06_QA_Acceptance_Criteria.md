# 06 — Do's & Don'ts & QA Acceptance Criteria

---

## 7. Do's & Don'ts

### Do:
* **DO** verify the driver's phone number before saving — the driver needs it to receive their login OTP.
* **DO** have the Admin click **"Create Driver User"** right after registration so the driver gets mobile app access.
* **DO** use the **"Save draft"** button frequently when entering lengthy documents to avoid data loss.
* **DO** enter a clear and valid reason whenever reassigning a driver to a different KYC verifier.

### Don't:
* **DON'T** enter duplicate phone numbers or dummy emails — the system will reject them with conflict errors (`HTTP 409 CONTACT_CONFLICT`).
* **DON'T** expect Data Operators to assign verifiers — they do not have the `drivers:assign` permission.
* **DON'T** approve a driver as `Verified` until all KYC checklist items and Driving License checks have passed.

---

## 8. Acceptance Criteria (QA Sign-Off)

* [ ] **AC-1:** Data Operator can open `/account/drivers` and launch the **"Add Driver"** form.
* [ ] **AC-2:** Validation blocks "Save & Register Driver" if any mandatory field is missing or invalid: First Name, Gender, Phone, Email, Address, City, State, Pincode, Profile Image, Driver Type (min 1), Payment Method (and its conditional bank/UPI fields), Driving License No. and Expiry Date, and the uploads for Driving License, Aadhaar Card, Medical Fitness Certificate and PCC.
* [ ] **AC-3:** Data Operator can fill details across the 4 categories and click **"Save draft"** at any stage (First Name and Phone only required) to safely persist partial progress.
* [ ] **AC-4:** Clicking **"Save & Register Driver"** creates the record with KYC status `KYC pending` (shown as `Non-Verified`), Onboarding status `Completed` and Account status `Inactive`.
* [ ] **AC-5:** The **"Assign Verifier"** option is visible to Admin but strictly hidden from Data Operator.
* [ ] **AC-6:** Admin can click **"Create Driver User"**, enabling the driver to log into `/sign-in` using their mobile OTP.
* [ ] **AC-7:** Inactive or suspended drivers cannot go online; suspended drivers cannot log in and receive an error message: *"Your driver account has been deactivated."*
* [ ] **AC-8:** A KYC Verifier sees only assigned drivers, can run Verify DL and raise "Changes requested", and cannot give final approval; reassignment removes the previous verifier's access immediately.
* [ ] **AC-9:** Setting `kycStatus = KYC Done` does not change registration fee, Driver User or account status on its own; trip readiness requires all four conditions in section 5.
* [ ] **AC-10:** A duplicate phone on the public `/become-driver` form does not create a second record.

---
*Section 7 & 8 of Driver Onboarding FRD | Prepared by Shruti Brijpuriya*
