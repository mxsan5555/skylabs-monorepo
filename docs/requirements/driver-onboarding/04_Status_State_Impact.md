# 04 — Status & State Impact

---

## 5. Status & State Impact

This section defines the operational state machine governing driver onboarding, compliance expiration, disciplinary action, and account termination:

| Status / Event (Current) | Badge Style | KYC Condition (Pending) | Final Status | Downstream / System Impact |
|---|:---:|---|:---:|---|
| **Enroll** | `secondary` | **KYC pending** | **Inactive** | New driver record is registered; trip requests remain blocked in the mobile app until KYC is approved. |
| **KYC Complete** | `primary` | **KYC Done** | **Active** | Admin has approved final KYC; driver is fully activated to toggle "Go Online" and accept customer bookings. |
| **DL Expire** | `error` | **KYC Done (old)** | **Inactive** | Driving License has passed its expiry date; previous KYC becomes invalid and rides are blocked until renewed DL is verified. |
| **Police Verification Expire** | `error` | **KYC Done (old)** | **Inactive** | Police Clearance Certificate has expired; driver is marked inactive for safety compliance until fresh PCC is submitted. |
| **KYC Expire since 1 Day** | `error` | **KYC Expire** | **Suspend** | Expired compliance documents were not updated within 24 hours; system suspends driver account and freezes app login. |
| **Misbehave** | `error` | **KYC Done** | **Suspend** | Passenger complaint or safety misconduct reported; driver is immediately suspended for disciplinary action despite having a valid KYC. |
| **Delete Account** | `error` | **Pending Trips & Dues Cleared** | **Delete** | Account deletion requested; permanently closed and archived after all ongoing rides and wallet balances are fully settled. |

---

### Additional notes (added for review; the table above is unchanged)

**Separate status fields.** Four fields are tracked independently and one action never sets the others: `onboardingStatus` (`Draft`, `Completed`), `kycStatus` (`KYC pending`, `Changes requested`, `KYC Done`, `Rejected`, `KYC Done (old)`, `KYC Expire`), `accountStatus` (`Active`, `Inactive`, `Suspended`, `Deleted`) and `registrationFeeStatus` (`Unpaid`, `Paid`).

The KYC words are the same ones used in the table above: `KYC pending` (also written `Non-Verified` in file 01 for a newly registered driver), `KYC Done` (shown as `Verified` in the registry badge), `KYC Done (old)` (a document just expired) and `KYC Expire` (not renewed after 1 day). `Changes requested` and `Rejected` are extra and are used only in the events below.

**Trip readiness** requires `kycStatus = KYC Done`, `accountStatus = Active`, `registrationFeeStatus = Paid` and an existing Driver User login.

**Events not covered by the table above:**

| Event | `kycStatus` after | `accountStatus` after | Downstream / System Impact |
|---|---|---|---|
| **Verifier assigned** | `KYC pending` | unchanged | Verifier sees the driver in `/account/kyc-assignments`. |
| **Reviewer raises document issue** | `Changes requested` | unchanged | Driver is notified (in-app + SMS), re-uploads, and returns to `KYC pending`. |
| **KYC Rejected** | `Rejected` | **Inactive** | Admin gives a reason; driver is notified. |
| **Renewal verified** | `KYC Done` | **Active** | Recovery after DL / PCC expiry, once the renewed document is verified. |
| **Activate (after suspension)** | unchanged | **Active** | Admin clicks Activate on a suspended driver and gives a mandatory reason; the driver can work again. |

---
*Section 5 of Driver Onboarding FRD | Prepared by Shruti Brijpuriya*
