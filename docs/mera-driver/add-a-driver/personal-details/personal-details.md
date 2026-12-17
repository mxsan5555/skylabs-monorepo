---
feature: Personal Details tab
slug: personal-details
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 2.1.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Personal Details tab

Tab 1. Six sections, each with its own Save: Personal, Address, Health, Bank, Education, Employment. The first save creates the draft driver.

| Where | `tab=personal` on `/application`, `/drivers/new`, `/drivers/:driverId/edit` |
|---|---|
| Users | Driver, DEO, Sales & Marketing, Admin, Super Admin (edit). KYC Validator (read only) |
| Release | First |

## 1. Roles

| Role | Can do | Notes |
|---|---|---|
| Driver | Edit own (page 6.4) | Verifies own phone by OTP |
| DEO, Sales & Marketing | Create, edit except locked fields | Enter the OTP the driver reads out. Cannot edit a verified phone or email |
| KYC Validator | View | |
| Admin, Super Admin | All | |
| Support, Customer, Contributor | No access | Support edits contact details on the profile view |

Visibility: per page 1.1. Staff see the full bank number only while typing it. After saving, it shows the last 4.

Notifications: OTP SMS to the driver's phone only. Saves on an active driver follow [profile-change-requests](../profile-change-requests/profile-change-requests.md).

## 2. Flow

1. Only Personal is enabled. Saving it creates the draft (`POST /drivers`) and runs the duplicate check.
2. Send the phone OTP. The driver enters it, or staff type it. Staff can save before it is verified.
3. Photo: upload a file or use the camera.
4. Save the other sections in any order. Partial saves are allowed, and a section shows ✓ or "Incomplete".
5. The Documents tab and Next unlock when every required field is saved and the phone is verified.

Progress % is not shown here. It shows once, at page level.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Create draft (idempotency key) | POST | `/drivers` |
| Load sections and completion | GET | `/drivers/:driverId` |
| Save a section (`personal`, `address`, `health`, `bank`, `education`, `employment`) | PATCH | `/drivers/:driverId/sections/:section` |
| Phone OTP send / verify | POST | `/drivers/:driverId/phone/otp`, `/phone/verify` |
| Photo | POST | `/drivers/:driverId/photo` |
| IFSC lookup (Razorpay IFSC API, cached) | GET | `/lookups/ifsc/:ifsc` |
| Dropdowns | GET | `/lookups/:type` (gender, marital-status, relationship, language, blood-group, eye-vision, qualification, state, account-type) |

Behaviour:
- After the first save, the URL changes to `/drivers/:driverId/edit?tab=personal` (history replace).
- Save is disabled while saving. Each save sends the section's `updated_at`, and the API returns 409 if it changed. Timeout after 15 seconds.
- If the IFSC lookup fails, the user types the bank name and branch.
- Active driver: the save returns `202` with a change request ID.

## 4. Data

| Section | Field | Required | Rule |
|---|---|---|---|
| Personal | Photo | Yes | GIF, PNG, JPG, max 5 MB |
| Personal | First name | Yes | As on Aadhaar or DL. Letters, space, `.` and `'`. Max 50 |
| Personal | Middle name, last name | No | Same rule |
| Personal | Date of birth | Yes | Date picker, age 18 or over |
| Personal | Phone | Yes | 10 digits, OTP verified, unique |
| Personal | Email | No | Valid, unique if given |
| Personal | Emergency contact: name, relationship, phone | Yes | Phone has 10 digits and differs from the driver's phone |
| Personal | Father and mother: first and last name | No | |
| Personal | Gender | Yes | Male, Female, Other |
| Personal | Marital status | No | Lookup |
| Personal | Languages | Yes, at least 1 | Hindi, Bengali, Bhojpuri, Marathi, Rajasthani, Telugu, Tamil, Malayalam, Kannada, Gujarati, Punjabi, Odia, Urdu, English, Others (text required) |
| Address | Current: line 1, city, state, PIN | Yes | PIN has 6 digits and does not start with 0 |
| Address | Current: line 2 | No | |
| Address | Permanent: same fields | Yes | "Same as current" copies and locks |
| Health | Height (cm), weight (kg) | No | 120 to 220 cm, 35 to 200 kg |
| Health | Blood group | No | A+, A-, B+, B-, AB+, AB-, O+, O- |
| Health | Eye vision | No | Normal, Corrected, Colour blind, Other |
| Bank | Payout method | No (open question 4) | UPI or Bank |
| Bank | UPI ID | If UPI | `name@handle` |
| Bank | Account holder name | If Bank | Warning if it differs from the driver's name |
| Bank | Account number, typed twice | If Bank | 9 to 18 digits, both entries match |
| Bank | IFSC | If Bank | `^[A-Z]{4}0[A-Z0-9]{6}$` |
| Bank | Bank name, branch | Auto | From the IFSC, read only |
| Bank | Account type | If Bank | Savings, Current |
| Education | Highest qualification | No | None, Below 10th, 10th, 12th, ITI or Diploma, Graduate, Post Graduate or above |
| Education | Institution, completion year | No | Year not in the future |
| Employment | Total driving experience | No | 0 to 50 years |
| Employment | Rows: employer, start, end, currently working | No | End after start. No end date if currently working |

Education and insurance documents are uploaded on the Documents tab only.

Tables:
- `Driver` (names, date of birth, gender, marital status, parents, emergency contact, experience, phone-verified flag, photo key)
- `driver_addresses`
- `driver_health`
- `driver_languages`
- `driver_bank_accounts` (method, UPI ID, encrypted number, last 4, IFSC, bank, branch, type)
- `driver_education`
- `driver_employment`

Each section table has `is_complete` and `updated_at`. Also reuses `OtpChallenge` and `AuditLog`.

Validation (Both = app + API):
- Field rules (Both)
- Personal is saved before any other section (Both)
- Locked fields for DEO and Sales & Marketing (API is the authority)
- Duplicate check: phone and email are blocked; Aadhaar last 4 + name + date of birth gives a warning (API)
- OTP:
  - 6 digits, valid 5 minutes
  - 3 wrong tries allowed
  - 30 seconds before a resend
  - max 5 sends per hour (API)

Sensitive:
- Date of birth, address, health and bank fields stay in memory only, never in browser storage.
- The bank number is encrypted. The audit log keeps only its last 4.
- The photo goes to the private R2 bucket.
- Every save is audit logged with old and new values.

## 5. Errors

| Case | Message |
|---|---|
| 409 | "Someone else updated this section. Reload to see the latest." |
| Wrong OTP | "Wrong code. 2 tries left." |
| OTP expired | "Code expired. Send a new one." |
| Too many OTPs | "Too many attempts. Try again in 30 minutes." |
| Camera blocked | "Camera access is off. Upload a photo instead." |
| Account numbers differ | "Account numbers don't match." |
| IFSC not found | "We couldn't find this IFSC. Check it, or type the bank name and branch." |
| Emergency phone same as driver's | "Use a different number for the emergency contact." |
| Holder name differs (warning) | "The account holder name doesn't match the driver's name. Check before saving." |

## 6. Rules

Must:
1. 6 sections with Save on each. Partial saves allowed.
2. Personal first. Documents locked until every required field is saved and the phone is verified.
3. Idempotent draft creation. 409 on conflict.
4. Bank number typed twice, encrypted, masked after saving.
5. Every save audit logged.

Must not:
1. Progress % on the tab.
2. Document uploads here.
3. Religion or medical conditions fields.
4. Sensitive fields in browser storage.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | New application, tab opens | Only Personal is enabled |
| 2 | Personal saved twice quickly | One draft is created, and the URL becomes `/drivers/:driverId/edit` |
| 3 | Phone or email already registered | Save is blocked with the duplicate message |
| 4 | A required field is empty, or the phone is not verified | Documents and Next are disabled |
| 5 | 3 wrong OTPs | The code is invalid, and "Send a new one" appears |
| 6 | DEO or Sales & Marketing, phone verified | Phone and email are read only |
| 7 | Driver with a first name only | Personal saves as complete |
| 8 | The two account numbers differ | Save is blocked |
| 9 | DEO reopens saved bank details | Last 4 digits only |
| 10 | "Same as current" ticked, then current address changes | Permanent address follows |
| 11 | Active driver saves a new address | A KYC change request is created, and the old address stays live |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | How is the driver photo shown to customers? (page Q7) | 2026-12-04 |
| 2 | Can a Vendor create drivers? (page Q8) | 2026-12-04 |
| 4 | Are bank details required before activation, or only before the first payout? | 2026-12-11 |

Claude recommendations (proposed):
- Rate-limit OTPs per phone number.
- Use the `capture` attribute for the camera.
- Compress photos on the device.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-04 | First spec |
| 2.0.0 | 2026-12-11 | New field list: split names, Bank section, emergency contact. Religion and medical conditions removed |
| 2.1.0 | 2026-12-11 | Condensed. Full field table moved here from the page. No requirement changed |

Original description: [personal-details-source.md](personal-details-source.md)
