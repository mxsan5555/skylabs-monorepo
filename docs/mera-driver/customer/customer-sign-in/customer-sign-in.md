---
feature: Customer sign-up and sign-in
slug: customer-sign-in
page: Customer (../customer.md, v1.1.0)
status: Specified
version: 1.0.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Customer sign-up and sign-in

Customers sign up and sign in with a phone or email OTP, or with Google. There are no passwords. One login can hold both the driver and customer roles, with a role switch. Before the first booking, the profile must be complete and the email verified.

| Where | `/customer/sign-in?redirect=<url>`. Opened when a visitor tries to book |
|---|---|
| Users | Visitor (sign up), Customer, Admin and Super Admin (block), Support (view) |
| Release | First |

## 1. Roles

| Role | Can do |
|---|---|
| Visitor | Register, request an OTP |
| Customer | Sign in, sign out (this device or all), see own sessions, switch role if also a driver |
| Admin, Super Admin | View accounts, block or unblock a customer |
| Support | View account status and last sign-in (read only) |
| Others | ❌ |

No staff role creates a customer account.

Notifications:

| Event | To | Channel |
|---|---|---|
| OTP | The phone or email entered | SMS or email |
| Welcome (new account) | Customer | Open question 2 |
| Sign-in from a new device | Customer | Open question 2 |

## 2. Flow

1. Enter a phone number or email in one field. The type is detected automatically.
2. Send the OTP (6 digits, valid 5 minutes, 30 seconds before a resend), or choose Google sign-in.
3. Enter the OTP. 3 wrong tries invalidate the code.
4. **New user:** enter a first name and tick consent to the terms and privacy policy. The account is created and the welcome message sent.
5. **Existing driver login:** the customer role is added to the same account. A role switch appears in the header.
6. **Existing customer:** signed in. A new device triggers the alert.
7. "Remember this device" keeps the session for 30 days.
8. **Where the customer lands:**
   - the `redirect` URL, or
   - My Account if the profile is incomplete.
9. **Before the first booking:** name, photo, at least 1 address and a verified email are required. A customer who signed up by phone adds and verifies an email by OTP.
10. **Sign out:** of this device, or of all devices.
11. **Blocked account:** sign-in is refused, no new bookings are allowed, and upcoming bookings are cancelled.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Send OTP (phone or email) | POST | `/customers/auth/otp` |
| Verify OTP; sign up (first name + consent) or sign in | POST | `/customers/auth/verify` |
| Google sign-in (ID token check on the server) | POST | `/customers/auth/google` |
| Add and verify an email | POST | `/customers/me/email/otp`, `/customers/me/email/verify` |
| Current user and roles | GET | `/auth/me` |
| Switch active role | POST | `/auth/role` |
| Sign out, sign out of all devices | POST | `/auth/sign-out`, `/auth/sign-out-all` |
| Own sessions | GET | `/customers/me/sessions` |
| Block or unblock | PATCH | `/customers/:customerId/status` (Admin, Super Admin) |

Behaviour:
- **One login:** the `/auth/...` endpoints are shared with the driver side.
- **Sessions:**
  - Web: httpOnly cookie.
  - Flutter: access and refresh tokens. Same API, same rules.
- **Rate limits:**
  - 5 OTPs per hour per phone or email
  - 20 per hour per IP
  - 30 seconds before a resend
- **Same response** whether or not an account exists, until the OTP is verified.
- **Double submit:** Verify is disabled while it runs. Timeout after 15 seconds.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Phone | Phone or email | 10-digit Indian mobile, unique |
| Email | Required before the first booking | Valid, unique, OTP verified |
| First name | Yes, at sign-up | Max 50 |
| Consent | Yes, at sign-up | Terms version, privacy version, accepted at, IP, channel (web or app) |
| Google ID | With Google sign-in | Unique, linked to the account |
| Account status | Yes | `active`, `blocked` (reason, by, at) |
| Session | Yes | Device, platform, created, last seen, remembered until (30 days) |

Tables:
- `Customer` (reconcile)
- `UserRole` (adds the customer role to an existing login)
- `OtpChallenge` (purposes: customer sign-in, email verify)
- `customer_consents` (new)
- `user_sessions` (new, unless one already exists)
- `AuditLog`

Validation (Both = app + API):
- Phone or email format (Both)
- First name and consent at sign-up (Both)
- OTP rules and rate limits (API)
- Google token check (API)
- Profile complete and email verified before booking (API)

Sensitive:
- The OTP is never in logs or responses.
- Audit logged: every sign-in, failed OTP, block, unblock and role switch.

## 5. Errors

| Case | Message |
|---|---|
| Wrong OTP | "Wrong code. 2 tries left." |
| OTP expired | "Code expired. Send a new one." |
| Too many requests | "Too many attempts. Try again in 30 minutes." |
| Invalid phone or email | "Enter a valid 10-digit mobile number or email." |
| No consent | "Accept the terms and privacy policy to continue." |
| Blocked | "Your account is blocked. Contact support." |
| Google failed | "Couldn't sign in with Google. Try again or use OTP." |
| Google email used by another account | "This email is linked to another account. Sign in with OTP." |

## 6. Rules

Must:
1. OTP by phone or email, plus Google sign-in.
2. Sign-up collects the first name and versioned consent.
3. One login for driver and customer, with a role switch.
4. 30-day remembered device. Sign out of this device or all devices.
5. No booking before the profile is complete and the email verified.
6. Admin and Super Admin can block. Blocking cancels upcoming bookings.
7. Rate limits and a full audit.

Must not:
1. Passwords.
2. Staff-created accounts.
3. The OTP in logs or responses.
4. Revealing whether an account exists before the OTP is verified.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | New phone, correct OTP, first name and consent | Account created, welcome sent, redirected |
| 2 | Consent not ticked | Sign-up blocked |
| 3 | 3 wrong OTPs | Code invalid |
| 4 | 6th OTP request in an hour | Too-many-attempts message |
| 5 | Phone already used by a driver | Customer role added to the same login, role switch shown |
| 6 | Signed up by phone, tries to book | Asked to add and verify an email first |
| 7 | Profile incomplete after sign-in | Goes to My Account |
| 8 | "Remember this device" ticked | Still signed in after 29 days, signed out after 30 |
| 9 | Sign out of all devices | Every session ends |
| 10 | Admin blocks a customer | Sign-in refused, upcoming bookings cancelled, audit row written |
| 11 | Unknown and known phone numbers | Same response before the OTP is verified |
| 12 | Flutter sign-in | Token pair issued, same rules as the web |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Who writes the terms and privacy text, and how are versions tracked? | 2026-12-11 |
| 2 | Which channel carries the welcome message and the new-device alert: email, SMS or both? | 2026-12-11 |

Claude recommendations (proposed):
- Skip the email step for Google sign-in users, since their email is already verified.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /feature guided questions |

Original description: [customer-sign-in-source.md](customer-sign-in-source.md)
