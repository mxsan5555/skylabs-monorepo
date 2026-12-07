# Sub-feature SF1.4 — Job Preference

Sub-feature of [F1 Add Driver](00_Feature_F1_Add_Driver.md) · Page: [Driver](../00_Page_Driver/00_Page_Driver.md)

## 1. Overview

| Attribute | Value |
|---|---|
| **ID** | `SF1.4` (form Category 4) |
| **Where** | Add Driver wizard, step 4 (`/account/drivers?add=1`); also **Edit driver** (`/account/drivers?edit=:id`) |
| **Mandatory** | At least one Driver Type |

**Purpose.** Capture work engagement choices, shift availability, vehicle categories, experience, salary expectation and preferred work locations, used for operational routing.

---

## 2. Role & Responsibilities

| Role | Access | Responsibility | Keys |
|---|---|---|---|
| **Data Operator** | Create, Read, Edit | Records the driver's preferences; selects at least one Driver Type. | `drivers:create`, `drivers:edit`, `drivers:view` |
| **Admin / SuperAdmin** | Read, Write | Same. | same keys |
| **KYC Verifier** | Read, Review | Sees preferences and the licence warning during review. | `kyc-assignments:view` |
| **Driver** | Read own data | Sees own preferences. | driver self-service |

---

## 3. Do's & Don'ts

**Do**
* Select at least one Driver Type before registering.
* Pick **Other States** only with at least one destination state selected.
* Check the licence warning: Construction, Commercial or Heavy choices need a `Commercial` or `HMV` licence.

**Don't**
* Leave Driver Type empty on **Save & Register Driver**.
* Treat the licence warning as a block: it informs the verifier, it does not stop saving.
* Use preferences to decide KYC: they affect routing only.

---

## 4. Router (API, Schema)

Source: `apps/mera-driver-api/src/routes/drivers.routes.ts` (no `/api/v1`), schemas in `src/schemas/business.schema.ts`. Envelope, auth and the full route list: page §4.

| Route | Permission | Body | Success / errors |
|---|---|---|---|
| `POST /drivers` | `drivers:create` | `CreateDriverSchema`: `driverType`, `jobType` (≤1000), `jobChoices` (≤20, each 1–150), `workLocation` (`Same State` / `Other States` / null), `workStates` (≤50, each 1–150), `vehicle`, `vehicleType`, `experience`, `currentSalary`, `expectedSalary` | `201` driver · `422` validation |
| `PATCH /drivers/:id` | `drivers:edit` | `UpdateDriverSchema` (all optional) | `200` driver |
| `GET /drivers/application-options` | public, rate-limited | none | Driver Type options for the website form |

Driver Type is not required by the API; the form requires it to register. The `Other States` rule is also checked in `services/driver-preferences.service.ts`.

---

## 5. Database

| Model | Key fields |
|---|---|
| `Driver` | `driverType`, `jobType`, `jobChoices[]`, `workLocation`, `workStates[]`, `vehicle`, `vehicleType`, `experience`, `expectedSalary`, `currentSalary` |

**Gaps (OI-12):** no Preferred Shift column or schema field; Vehicle Choice (multi) has only the single `vehicle` and `vehicleType`. Driver Type is stored as comma-joined text.

---

## 6. JSON Copy

**Source and status.** In code: *At least one Driver Type is required* (`drivers.ts`) and *Select at least one other work state* (`driver-preferences.service.ts`, API). The keys are proposed; nothing reads them.

```json
{
  "addDriver": {
    "jobPreference": {
      "driverType": "At least one Driver Type is required",
      "otherStates": "Select at least one other work state"
    }
  }
}
```

---

## 7. Status

| Status | Values | Rule |
|---|---|---|
| `onboardingStatus` | contributes to `Completed` | At least one Driver Type must be set before **Save & Register Driver**; **Save draft** does not check it in the form (SF1.4 §8 rule 1 says "before saving or registering", OI-11). |
| **Work location state** | `Same State` or `Other States` | `Other States` is valid only with one or more destination states. |
| **Licence cross-check** | `OK` or `Warning` | Warning when a Construction / Commercial / Heavy vehicle choice or the Construction Vehicle or Ambulance driver type is set and License Details is not `Commercial` or `HMV`. Shown to the verifier; never blocks. |
| `kycStatus` / `accountStatus` | unchanged | SF1.4 never changes them. |

---

## 8. Field Specification

*Note: Mandatory requirements represent the verified onboarding compliance criteria for driver registration.*

This category captures the driver's work engagement choices, shift availability, vehicle category preferences, driving experience, compensation expectations, and preferred operational work locations through a standardized classification table.

### Job Preference Classification & Specification Table

The table below outlines the core job preference categories, their specific options line-by-line, and their mandatory status:

| Preference Category | Specific Option | Mandatory (Yes/No) | Input Type | Default Value | Selection Rules & Description |
|---|---|:---:|---|---|---|
| **Driver Type** | **Bike Rider** | **Yes** *(Min 1)* | Multi-select Dropdown | Empty | Two-wheeler courier, delivery, and bike taxi (`"At least one Driver Type is required"`) |
| | **Car Driver** | | | | Passenger car, cab, and private car chauffeur |
| | **Construction Vehicle Driver** | | | | Heavy construction machinery & earthmover equipment (JCB, Crane, Dumper) |
| | **Ambulance Driver** | | | | Emergency medical response & patient transport vehicle |
| **Job Type** | **Full Time** | No | Checkbox Group (`fieldset`) | Empty | 8–10 hours daily continuous duty |
| | **Part Time** | | | | 4–5 hours half-day morning or evening duty |
| | **Contract Basis** | | | | Fixed-term project or seasonal contract assignment |
| **Preferred Shift** | **Day Shift** | No | Select Dropdown / Checkbox | Empty | Daytime hours (08:00 AM – 08:00 PM) |
| | **Night Shift** | | | | Night hours (08:00 PM – 08:00 AM) |
| | **Hourly Basis** | | | | On-call flexible hours |
| | **Rotational / Any Shift** | | | | Open to day or night shifts |
| **Job Choice** | **Local Trips** | No | Checkbox Group (`fieldset`) | Empty | Intra-city local rides |
| | **Outstation Trips** | | | | Inter-state highway transit |
| | **Personal Driver** | | | | Dedicated private driver for individual or family |
| | **Corporate Duty** | | | | Corporate staff commute |
| **Work Location** | **Same State** | No | Select Dropdown | Empty | Uses residential address state |
| | **Other States** | | Multi-select State List | Empty | Select 1 or more destination states (`"Select at least one other work state"`) |
| **Vehicle Choice** | **Two Wheeler / Bike** | No | Checkbox Group | Empty | Motorcycles & scooters |
| | **Hatchback** | | | | Compact cars (Swift, WagonR, i10) |
| | **Sedan** | | | | Mid-size sedans (Dzire, Etios, Aura) |
| | **SUV / MUV** | | | | 6–8 seaters (Ertiga, Innova, Scorpio) |
| | **Commercial / Heavy Vehicle** | | | | Vans, buses, trucks, ambulances, and construction equipment |
| | **Auto Rickshaw** | | | | Three-wheeler commercial |
| **Driving Experience** | **1 Year** | No | Select Dropdown | Empty | 1 year driving experience |
| | **2 Year** | | | | 2 years driving experience |
| | **3 Year** | | | | 3 years driving experience |
| | **4 Year** | | | | 4 years driving experience |
| | **5+ Years** | | | | 5+ years driving experience |
| **Expected Salary** | **₹10,000 – ₹15,000** | No | Select Dropdown | Empty | Monthly payout range |
| | **₹15,000 – ₹20,000** | | | | Monthly payout range |
| | **₹20,000 – ₹25,000** | | | | Monthly payout range |
| | **₹25,000+** | | | | Monthly payout range |

### Mandatory Validation & Conditional Behavior

1. **Driver Type Requirement:** At least one active Driver Type option must be selected before saving or registering the driver (`"At least one Driver Type is required"`).
2. **Conditional Work Location Dependency:**
   - If **"Same State"** is selected, the operational state references the registered residential `State`.
   - If **"Other States"** is selected, requires selecting at least one destination work state (`"Select at least one other work state"`).
3. **Selection Modes:** Driver Type, Job Type, Preferred Shift, Job Choice and Vehicle Choice are multi-select; Driving Experience and Expected Salary are single-select. Work Location is one choice: `Same State`, or `Other States` with a multi-select state list.
4. **Licence Cross-check (warning, not a block):** Construction / Commercial / Heavy vehicle choices and the Construction Vehicle or Ambulance driver types show a warning when License Details is not `Commercial` or `HMV`; the verifier sees it in review.
5. **Optional Preferences:** Job Types, Shifts, Job Choices, Vehicle Choices, Experience, and Expected Salary are optional fields for operational routing.

---

## 9. Acceptance Criteria

* [ ] **SF1.4-AC-1:** Register is blocked with no Driver Type selected.
* [ ] **SF1.4-AC-2:** `Other States` with no state selected shows the inline error.
* [ ] **SF1.4-AC-3:** The licence warning shows but does not block saving.
* [ ] **SF1.4-AC-4:** Selection modes match the table (multi vs single).

---
*Sub-feature SF1.4 Job Preference · Driver Requirements | Prepared by Shruti Brijpuriya*
