---
feature: Personal Details
slug: customer-personal-details
page: Customer (../customer.md, v1.2.0)
status: Specified
version: 1.0.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Personal Details

Tab 1 of My Account. Three sections, each with its own Save: Personal, Address and Bank. Booking needs a complete profile (name, photo, at least 1 address, verified email), and this tab is where it is completed.

| Where | `/account?tab=personal` |
|---|---|
| Users | Customer (edit own). Admin, Super Admin (edit). Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md` (3.2 Customer). Same as the page.

| Role | Can do | Notes |
|---|---|---|
| Customer | View, edit, export own. Add, edit and delete own other addresses | Cannot delete the account |
| Admin, Super Admin | View, edit, export, delete | |
| Support | View only | City for addresses, bank last 4 |
| Driver | No access to this tab | Sees only the booking-side fields (page 1.1) |
| Others | ❌ | |

Visibility: per page 1.1. Religion and marital status: Customer, Support, Admin, Super Admin only. Emergency phone: same as the phone (open question 8).

Notifications:

| Event | To | Channel |
|---|---|---|
| Bank or UPI details changed | Customer | Open question 7 |

## 2. Flow

1. Open the tab. All three sections load, each marked ✓ or "Incomplete".
2. **Personal:** edit the fields and add a photo (upload or camera). Phone is shown from sign-in. Email is verified through [customer-sign-in](../customer-sign-in/customer-sign-in.md).
3. **Address:** fill current and permanent ("Same as current" copies and locks). Add other addresses with a label (Personal, Family, Office, Other).
4. **Bank:** choose UPI or Bank. Enter the number twice. The IFSC fills the bank name and branch.
5. Save each section on its own. Partial saves are allowed.
6. When name, photo, at least 1 address and a verified email are present, the profile is complete and booking is allowed.
7. Leaving with unsaved changes asks for confirmation.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Load profile, sections and completion | GET | `/customers/me` |
| Save a section (`personal`, `address`, `bank`) | PATCH | `/customers/me/sections/:section` |
| Other addresses | GET, POST, PATCH, DELETE | `/customers/me/addresses[/:addressId]` |
| Photo | POST | `/customers/me/photo` (new) |
| IFSC lookup (cached) | GET | `/lookups/ifsc/:ifsc` (shared with the driver) |
| Dropdowns | GET | `/lookups/:type` (gender, marital-status, religion, language, state, account-type, address-label) |

Behaviour:
- Route is the page route as-is.
- Save is disabled while saving. Each save sends the section's `updated_at`, and the API returns 409 if it changed. Timeout after 15 seconds.
- If the IFSC lookup fails, the customer types the bank name and branch.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

Field rules reuse [add-a-driver personal-details](../../add-a-driver/personal-details/personal-details.md).

| Section | Field | Required | Rule |
|---|---|---|---|
| Personal | Photo | Yes | GIF, PNG, JPG, max 5 MB |
| Personal | First name | Yes | Letters, space, `.` and `'`. Max 50 |
| Personal | Last name | No | Same rule |
| Personal | Date of birth | Yes | Date picker, age 18 or over |
| Personal | Phone | Yes | 10 digits, from sign-in, read only here |
| Personal | Email | Before booking | Valid, unique, OTP verified (sign-in feature) |
| Personal | Emergency phone | Yes | 10 digits, differs from own phone |
| Personal | Gender | Yes | Male, Female, Other |
| Personal | Marital status | No | Lookup |
| Personal | Religion | No | Dropdown (options: open question 2) |
| Personal | Languages | Yes, at least 1 | Same list as the driver. Others needs text |
| Address | Current and permanent: line 1, city, state, PIN | Yes | PIN has 6 digits and does not start with 0. "Same as current" copies and locks |
| Address | Line 2 | No | |
| Address | Other (many) | No | Label + line 1, line 2, city, state, PIN |
| Bank | Method | No | UPI or Bank |
| Bank | UPI ID | If UPI | `name@handle` |
| Bank | Account holder name | If Bank | Warning if it differs from the customer's name |
| Bank | Account number, typed twice | If Bank | 9 to 18 digits, both entries match |
| Bank | IFSC | If Bank | `^[A-Z]{4}0[A-Z0-9]{6}$` |
| Bank | Bank name, branch | Auto | From the IFSC, read only |
| Bank | Account type | If Bank | Savings, Current |

Tables: `Customer` (reconcile), `customer_addresses` (new), `customer_bank_accounts` (new, method, UPI ID, encrypted number, last 4, IFSC, bank, branch, type), `customer_languages` (new), `AuditLog`. Each section has `is_complete` and `updated_at`.

Validation (Both = app + API, API = server only):
- Field rules (Both)
- Emergency phone differs from own phone (Both)
- Profile complete before booking (API)
- Account numbers match (Both)

Sensitive:
- Date of birth, address, religion and bank fields stay in memory only, never in browser storage.
- The bank number is encrypted. After saving, only the last 4 show. The audit log keeps only the last 4.
- The photo goes to the private R2 bucket.
- Every save is audit logged with old and new values.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| 409 | "Someone else updated this section. Reload to see the latest." |
| Account numbers differ | "Account numbers don't match." |
| IFSC not found | "We couldn't find this IFSC. Check it, or type the bank name and branch." |
| Emergency phone same as own | "Use a different number for the emergency contact." |
| Holder name differs (warning) | "The account holder name doesn't match your name. Check before saving." |
| Photo too large or wrong type | "Use a GIF, PNG or JPG up to 5 MB." |
| Camera blocked | "Camera access is off. Upload a photo instead." |

## 6. Rules

Must:
1. Three sections, each with its own Save and a ✓ or "Incomplete" marker. Partial saves allowed.
2. Photo by upload or camera.
3. Current and permanent address with "Same as current". Any number of labelled other addresses.
4. UPI or bank account: number typed twice, encrypted, masked after saving.
5. A profile-complete state (name, photo, 1 address, verified email) that booking checks.
6. Unsaved-changes guard. Same layout on web and Flutter.

Must not:
1. QR code upload for UPI.
2. Progress % on the tab.
3. Sensitive fields in browser storage.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A new customer opens the tab | Personal, Address and Bank show "Incomplete" |
| 2 | Required Personal fields saved | Personal shows ✓ |
| 3 | Photo over 5 MB or the wrong type | The save is blocked |
| 4 | Emergency phone equals own phone | The save is blocked |
| 5 | "Same as current" ticked, current address changes | Permanent follows |
| 6 | 2 other addresses added with labels | Both appear in the booking address picker |
| 7 | The two account numbers differ | The save is blocked |
| 8 | Saved bank details reopened | Last 4 digits only |
| 9 | Name, photo, 1 address and verified email present | Booking is allowed |
| 10 | Two tabs save the same section | The second gets the 409 message |
| 11 | Bank or UPI details change | The customer gets an alert |
| 12 | Support opens a customer | Read only, city and bank last 4 |
| 13 | Unsaved changes and the customer navigates away | A leave-page prompt appears |
| 14 | Religion left empty | The save works |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Which other fields in the field table should change? ("Change some fields", not specified) | 2026-12-11 |
| 2 | What are the Religion dropdown options? | 2026-12-11 |
| 3 | How does a customer change their phone or email? | 2026-12-11 |
| 4 | How is a customer account deleted? | 2026-12-11 |
| 5 | What happens to an address used by an upcoming booking when it is edited or deleted? | 2026-12-11 |
| 6 | Is Google Places autocomplete used for addresses? | 2026-12-11 |
| 7 | Which channel carries the bank-change alert: SMS, email or both? | 2026-12-11 |
| 8 | Who sees the emergency phone besides the customer, Support and Admin? | 2026-12-11 |

Claude recommendations (not requirements until accepted):
- Treat Religion as sensitive personal data under DPDP. Keep it out of the driver view and exports.
- Re-check saved bank details before the first charge.
- Rate-limit photo uploads.
- Block deleting an address used by an upcoming booking until question 5 is answered.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /feature guided questions |

Original description: [customer-personal-details-source.md](customer-personal-details-source.md)
