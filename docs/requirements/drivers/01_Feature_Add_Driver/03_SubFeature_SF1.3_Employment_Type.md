# Sub-feature SF1.3 — Employment Type

Sub-feature of [F1 Add Driver](00_Feature_F1_Add_Driver.md) · Page: [Driver](../00_Page_Driver/00_Page_Driver.md)

## 1. Overview

| Attribute | Value |
|---|---|
| **ID** | `SF1.3` (form Category 3, 10 fields) |
| **Where** | Add Driver wizard, step 3 (`/account/drivers?add=1`); also **Edit driver** (`/account/drivers?edit=:id`) |

**Purpose.** Capture lead source, bank / UPI payout credentials, health insurance and registration-fee accounting.

---

## 2. Role & Responsibilities

| Role | Access | Responsibility | Keys |
|---|---|---|---|
| **Data Operator** | Create, Read, Edit | Enters payout details and source; saves drafts. | `drivers:create`, `drivers:edit`, `drivers:view` |
| **Admin / SuperAdmin** | Read, Write | Same; manages the registration fee status. | same keys |
| **KYC Verifier** | Read, Review | Reads payout details of assigned drivers. | `kyc-assignments:view` |
| **Driver** | Read own data | Sees own payout details. | driver self-service |

---

## 3. Do's & Don'ts

**Do**
* Choose the payment method first; it decides which bank or UPI fields become mandatory.
* Enter the IFSC as 11 characters and the UPI ID as `name@bank`.
* Record the registration fee accurately: when a fee is required, it must be `Paid` or `Waived` before the driver is trip ready.

**Don't**
* Leave Bank Name, Account No or IFSC empty when the method is `Bank Account`, or UPI ID empty when it is `UPI`.
* Record the fee as `Paid` without Accounts permission (`payments.overview` create + edit): the form blocks it with *"Accounts permission is required to record payment. Use Accounts for a verified payment."*
* Treat the fee status as KYC: setting `KYC Done` never changes the fee.

---

## 4. Router (API, Schema)

Source: `apps/mera-driver-api/src/routes/drivers.routes.ts` (no `/api/v1`), schemas in `src/schemas/business.schema.ts`. Envelope, auth and the full route list: page §4.

| Route | Permission | Body | Success / errors |
|---|---|---|---|
| `POST /drivers` | `drivers:create` | `CreateDriverSchema`: `sourceType`, `healthInsurance`, `accountPaymentMethod`, `bankName`, `bankAccountNo`, `ifscCode`, `branchName`, `upiIdOrChequeNo`, `preferredPaymentMode`, `registrationFeeEntryChoice` (`Paid` / `Unpaid`) | `201` driver · `422` validation |
| `PATCH /drivers/:id` | `drivers:edit` | `UpdateDriverSchema` (same, all optional) | `200` driver |
| `GET /drivers/:id/details` | `drivers:view` | none | Prefills the form |
| `GET /workflow/accounts/drivers/:id/fee` | `payments.overview:view` | none | `{ fee, remainingPaise, netReceivedPaise }` |
| `POST /workflow/accounts/movements` | `payments.overview:edit` + `create` | payment amount, reference, method (`cash` / `bank_transfer` / `upi`), reason | Records the registration fee payment |

The API does not enforce the Bank / UPI mandatory rules; they are form rules. Recording `Paid` in the form needs Accounts permission (`payments.overview` create and edit).

---

## 5. Database

| Model | Key fields |
|---|---|
| `Driver` | `accountPaymentMethod`, `bankName`, `bankAccountNo`, `ifscCode`, `branchName`, `upiIdOrChequeNo` (UPI ID and cheque number share one column), `preferredPaymentMode`, `sourceType`, `healthInsurance`, `registrationFeeRequired`, `registrationFeePaise` |

**Gap (OI-6):** no `registrationFeeStatus` (`Unpaid` / `Paid`) column; the status is derived from payment records.

---

## 6. JSON Copy

**Source and status.** In code (`drivers.html`): *Enter bank name*, *Enter account number*, *Enter IFSC code*. **Not in code:** the Payment Method and UPI messages. The keys are proposed; nothing reads them.

```json
{
  "addDriver": {
    "employment": {
      "paymentMethod": "Payment Method is required for payout setup",
      "bankName": "Enter bank name",
      "bankAccountNo": "Enter account number",
      "ifsc": "Enter IFSC code",
      "upiId": "Enter valid UPI ID (e.g. username@upi)"
    }
  }
}
```

---

## 7. Status

| Status | Values | Rule |
|---|---|---|
| `feeStatus` (computed, no column) | `No fee required` (fee 0), `Unpaid`, `Pending`, `Failed`, `Partial`, `Paid`, `Waived`, `Refunded` | Derived from payment records; independent of every other status. Trip ready needs `Paid` or `Waived` only when a fee is required (page §7.1). |
| **Payout method state** | `Bank Account` (default) or `UPI` | Switching the method changes which fields are mandatory; hidden fields are not validated. |
| `onboardingStatus` | contributes to `Completed` | Payment Method and its conditional fields must be valid before **Save & Register Driver**. |

Setting `kycStatus = KYC Done` does not change the fee status (`../00_Page_Driver/00_Page_Driver.md` section 7).

---

## 8. Field Specification

*Note: Mandatory requirements represent the verified onboarding compliance criteria for driver registration.*

This category captures lead sourcing, bank/payout credentials, health insurance, and registration fee accounting:

| Field Label | Input Type | Mandatory (Yes/No) | Default Value | Validation Rules | Inline Error Message |
|---|---|:---:|---|---|---|
| **Payment Method** | Select Dropdown | **Yes** | `'Bank Account'` | Standard choices: `'Bank Account'` or `'UPI'` | `"Payment Method is required for payout setup"` |
| **Bank Name** | Text Field | **Conditional** | Empty | Required if Payment Method is `'Bank Account'` | *"Enter bank name"* |
| **Bank Account No** | Text Fieldv | **Conditional** | Empty | Required if Payment Method is `'Bank Account'` (numeric account number) | *"Enter account number"* |
| **IFSC Code** | Text Field | **Conditional** | Empty | Required if Payment Method is `'Bank Account'` (11 characters) | *"Enter IFSC code"* |
| **Branch Name** | Text Field | No | Empty | Optional branch name | — |
| **UPI ID** | Text Field | **Conditional** | Empty | Required if Payment Method is `'UPI'` (`name@bank` format) | *"Enter valid UPI ID (e.g. username@upi)"* |
| **Source Type** | Select Dropdown | No | Empty | Active options from Source Types master | — |
| **Health Insurance** | Select Dropdown | No | `'No'` | Standard choices: `'Yes'` / `'No'` | — |
| **Registration Fee Status** | Select Dropdown | No | `'Unpaid'` | Standard choices: `'Unpaid'` or `'Paid'` | — |
| **Preferred Payment Mode** | Select Dropdown | No | Empty | Standard payment modes (e.g. `Cash`, `UPI`, `NEFT`) | — |

---

## 9. Acceptance Criteria

* [ ] **SF1.3-AC-1:** `Bank Account` makes Bank Name, Account No and IFSC mandatory; `UPI` makes UPI ID mandatory.
* [ ] **SF1.3-AC-2:** Payment Method defaults to `Bank Account`, Health Insurance to `No`, Registration Fee Status to `Unpaid`.
* [ ] **SF1.3-AC-3:** Changing the fee status does not change KYC or account status.

---
*Sub-feature SF1.3 Employment Type · Driver Requirements | Prepared by Shruti Brijpuriya*
