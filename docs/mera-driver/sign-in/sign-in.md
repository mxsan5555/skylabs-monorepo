---
page: Sign in and role landing
slug: sign-in
app: mera-driver (Angular web + Flutter mobile)
status: Specified
version: 1.2.0
updated: 2026-12-25
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Sign in and role landing

One sign-in journey for customers, drivers and staff, on web and Flutter: email or phone OTP, or Google. After sign-in the server's roles decide where the user lands.

| Users | Visitor, Customer, Driver, all staff roles |
|---|---|
| Labels | Account types "Book a driver" (customer) and "Drive with us" (driver), on the entry buttons and the Create your account screen |
| Stack | Angular 21 web, Flutter mobile, `mera-driver-api` (Express + Prisma) |
| Release | First (Vendor and Company later) |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Only page-specific rules here.

| Role | View | Create | Edit | Delete | Export | Status |
|---|---|---|---|---|---|---|
| Visitor | Sign-in screen | Own account (customer or driver, picked on the Create your account screen) | ❌ | ❌ | ❌ | ❌ |
| Customer | Own landing, own sessions | Add the driver role to own account | ❌ | ❌ | ❌ | ❌ |
| Driver | Own landing, own sessions | Add the customer role to own account | ❌ | ❌ | ❌ | ❌ |
| Staff (Data Entry Operator, Sales & Marketing, KYC Validator, Support, Contributor) | Own `/account` dashboard (web only) | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | Own dashboard, all accounts | Staff accounts | ❌ | ❌ | ❌ | Block or unblock |
| Super Admin | Own dashboard, all accounts | Staff accounts, including Admin | ❌ | ❌ | ❌ | Block or unblock |
| Vendor, Company | Later release | | | | | |

Rules:
- One account can hold both `customer` and `driver`, with a role switch.
- Staff never self-register and never hold `customer` or `driver` on the same account. They use a separate account.
- Staff sign in on web only.
- A new account always picks its type on the Create your account screen. It is never set silently.

### 1.1 Visibility

| Data | Customer | Driver | Staff | Admin, Super Admin |
|---|---|---|---|---|
| Role switch | If also driver | If also customer | ❌ | ❌ |
| Remaining KYC steps on landing | ❌ | Until KYC approved | ❌ | ❌ |
| Sign-in history of others | ❌ | ❌ | ❌ | ✅ |

### 1.2 Notifications

| Event | To | Channel |
|---|---|---|
| OTP | The phone or email entered | SMS or email |
| Welcome (new account) | New customer or driver | Open question 2 |
| Sign-in from a new device | The user | Open question 2 |

## 2. Features

| # | Feature | Spec | Status |
|---|---|---|---|
| 1 | OTP sign-in (email or phone), same on web and Flutter | [otp-sign-in](./otp-sign-in/otp-sign-in.md) | Not started |
| 2 | Google sign-in | [google-sign-in](./google-sign-in/google-sign-in.md) | Not started |
| 3 | Sign-up intent: entry button sets customer or driver for a new account | [sign-up-intent](./sign-up-intent/sign-up-intent.md) | Not started |
| 4 | Role landing: roles from bootstrap pick customer, driver or staff home | [role-landing](./role-landing/role-landing.md) | Not started |
| 5 | Role switch for a driver who is also a customer | [role-switch](./role-switch/role-switch.md) | Not started |
| 6 | Staff account creation by Admin, first sign-in by OTP | [staff-account-creation](./staff-account-creation/staff-account-creation.md) | Not started |
| 7 | Sign out of this device or all devices | [sign-out](./sign-out/sign-out.md) | Not started |
| 8 | Blocked or inactive account on sign-in | [blocked-account](./blocked-account/blocked-account.md) | Not started |
| 9 | Add a role: "Drive with us" or "Book a driver" from the profile, and removing a wrong driver role | [add-role](./add-role/add-role.md) | Not started |
| 10 | Vendor and Company sign-in and landing (later) | [vendor-company-sign-in](./vendor-company-sign-in/vendor-company-sign-in.md) | Not started |

Screens (Stitch prompts, mobile + web): [sign-in](../screens/entry/sign-in.md), [otp-verify](../screens/entry/otp-verify.md), [create-account](../screens/entry/create-account.md), [staff-use-web](../screens/entry/staff-use-web.md), [add-role](../screens/entry/add-role.md), [role-choice](../screens/entry/role-choice.md).

Related pages: [customer](../customer/customer.md) ([customer-sign-in](../customer/customer-sign-in/customer-sign-in.md) keeps only customer-only rules), [routes](../navigation/routes.md), [roles](../roles.md).

## 3. Routing

| Item | Value |
|---|---|
| Routes | Web: `/sign-in?redirectTo=<path>&sessionExpired=1&intent=customer\|driver` (`intent` only preselects the account type), `/otp`. Flutter: `/sign-in`, `/otp` (rename from `/signin`; OTP contact moves out of `state.extra`) |
| Access | Public. A signed-in user who opens `/sign-in` goes to their landing |
| Landing | Customer `/customer`. Driver `/driver` (shows remaining KYC steps until approved). Staff `/account` (web). Both customer and driver: `User.lastActiveRole` |
| Not logged in / wrong role / not found | Guards send to `/sign-in?redirectTo=<path>`. Wrong role goes to `/unauthorized`. Staff on Flutter: message, then sign out |
| Unsaved changes | None. Back from `/otp` returns to `/sign-in` with the contact filled in |
| SEO, deep links | `noindex`. `redirectTo` accepts only an internal path starting with `/`. Same paths on web and Flutter so one link works on both |

## 4. API

| Purpose | Method | Path | Roles |
|---|---|---|---|
| Send OTP | POST | `/auth/otp/request` | Public |
| Verify OTP, sign in, or tell the app the account is new | POST | `/auth/otp/verify` | Public |
| Create the account (first name, consent, `accountType`) | POST | `/auth/sign-up` (new, uses the verified OTP or Google session) | Public, verified |
| Google sign-in, web redirect (intent kept through the flow) | GET | `/auth/google`, callback | Public |
| Google sign-in, Flutter ID token | POST | `/auth/google/token` (new) | Public |
| Roles, permissions, menu | GET | `/rbac/bootstrap` | Signed in |
| Switch active role, saves `lastActiveRole` | POST | `/auth/role` (new) | Customer + driver |
| Add the other role to own account | POST | `/auth/me/roles` (new) | Customer, Driver |
| Remove a wrong driver role (no documents, no fee paid) | DELETE | `/auth/me/roles/driver` (new) | Driver |
| Refresh | POST | `/auth/refresh` | Signed in |
| Sign out, sign out of all devices | POST | `/auth/logout`, `/auth/logout-all` | Signed in |
| Create staff account (refused if the phone or email has a customer or driver account) | POST | `/rbac/users` | Admin, Super Admin |
| Block or unblock | PATCH | `/rbac/users/:id/status` | Admin, Super Admin |

Notes:
- One shared `/auth/*` set for every role. The `/customers/auth/*` endpoints planned in customer-sign-in are dropped.
- `intent` only preselects the account type on the Create your account screen. An existing account ignores it.
- `accountType` is required to create an account. The API never defaults it.
- `/auth/password/*` is removed, along with the `/forgot-password` and `/reset-password` pages.

## 5. Data

### 5.1 Fields

| Field | Required | Rule |
|---|---|---|
| Phone or email | Yes | One field, type detected. Phone: Indian mobile. Email: valid format |
| OTP | Yes | 6 digits |
| First name | New account only | 1 to 50 letters |
| Consent to terms and privacy | New account only | Must be ticked |
| Account type | New account only | `customer` or `driver`. Must be picked. Preselected from `intent` when present, empty otherwise |

### 5.2 Tables

| Table | New / existing | Holds |
|---|---|---|
| `User` | Existing + new nullable `lastActiveRole` | Account, email, phone, googleId, status, last role used |
| `UserRole`, `Role` | Existing | Roles of the user |
| `OtpChallenge` | Existing | Hashed OTP, attempts, expiry |
| `RefreshSession` | Existing | Sessions per device |
| `LoginHistory` | Existing | Every sign-in attempt, success or failure |
| `Driver`, `Customer` | Existing | Empty profile row created at sign-up by intent |

### 5.3 Validation, sensitive data, storage

- Validate in the app and in the API (Zod). The API is the authority.
- OTP stored hashed. 6 digits, valid 5 minutes, 30 seconds before a resend, 3 wrong tries invalidate it.
- The OTP request returns the same response whether or not the account exists.
- Mask the phone and email on `/otp` (for example `98•••••210`).
- Every attempt is written to `LoginHistory` (method, success, IP, user agent).

## 6. Workflow and status rules

1. The user enters a phone or email, or picks Google. If they came from an entry button, `intent` travels with them.
2. They verify the OTP, or Google returns.
3. New account: the **Create your account** screen opens.
   - "How will you use Mera Driver?" with two options: **Book a driver** (Hire a driver for your car) and **Drive with us** (Earn by driving, needs KYC).
   - The option from `intent` is preselected. With no `intent`, nothing is selected and Create account stays disabled until one is picked.
   - Under Drive with us: "You'll upload your licence and documents next."
   - First name and consent.
   - Staff line: "Joining as staff? Ask your Admin for an invite. Don't create an account here."
   - The API creates `User` + `UserRole` (from `accountType`) + an empty `Driver` or `Customer` row.
4. Existing account: they are signed in and never see the create screen. Intent is ignored. A staff phone that uses "Drive with us" signs in as staff.
5. Google with an email that matches an existing account: `googleId` is set on that user (auto-link). The roles stay the same, so staff never gain customer or driver.
6. The app calls `/rbac/bootstrap` and maps the role keys to a landing table (no role names in `if` statements):
   - only staff roles: `/account` on web; on Flutter show the web-portal message and sign out
   - driver and customer: `lastActiveRole`, then a role switch in the header
   - driver: `/driver`
   - customer: `/customer`
7. A valid `redirectTo` wins over the landing when the user's role can open it.
8. Blocked or inactive account: sign-in is refused and the attempt is logged.
9. Wrong type picked:
   - A customer adds the driver role from "Drive with us" in their profile, and a driver adds the customer role from "Book a driver". Same account, then the role switch.
   - A driver role with no documents uploaded and no fee paid can be removed by the user. After that, only Support or Admin can remove it.
10. Staff: Admin creates the account first with the work phone or email. Staff sign in, skip the create screen and land on `/account`. If that phone or email already has a customer or driver account, `/rbac/users` refuses it.

## 7. Errors

| Case | Message |
|---|---|
| Wrong OTP | "That code is wrong. 2 tries left." |
| Expired or used-up OTP | "This code has expired. Send a new one." |
| Resend too soon | "You can send a new code in 30 seconds." *(derived)* |
| Invalid phone or email | "Enter a valid phone number or email." *(derived)* |
| Blocked or inactive account | "Your account is blocked. Contact support." |
| Staff on Flutter | "Staff accounts use the web portal at <url>." |
| Google email already on another account | "This email already has an account. Sign in with OTP." |
| No internet / timeout | "No connection. Check your internet and try again." |
| Server error | "Something went wrong. Try again in a minute." *(derived)* |
| Create account with no type picked | "Choose how you'll use Mera Driver." *(derived)* |
| Remove driver role after documents or fee | "Contact support to remove your driver account." *(derived)* |
| Admin creates staff with a customer or driver phone or email | "This number already has a customer or driver account. Use a work number, or ask the user to delete that account." |
| Session expired | "Your session has ended. Sign in again." *(derived)* |

## 8. Rules

Must:
1. Use one sign-in journey and one `/auth/*` endpoint set for every role, on web and Flutter.
2. Decide the landing from the server's roles (`/rbac/bootstrap`), never from the button pressed.
3. Make every new account pick its type on the Create your account screen. `intent` only preselects it.
4. Re-check every permission on the server. The frontend guard is UX only.
5. Accept only an internal `redirectTo` path.
6. Log every attempt to `LoginHistory`.

Must not:
1. Have passwords. Remove `/auth/password/*`, `/forgot-password` and `/reset-password`.
2. Let staff self-register, hold `customer` or `driver`, or sign in on Flutter.
3. Reveal whether an account exists when an OTP is requested.
4. Have separate sign-in screens or apps per role.
5. Put a role name in a frontend `if`. Map role keys to a landing table.

## 9. Every feature spec must answer

1. Which roles from section 1 can use this feature, and on web, Flutter or both?
2. Does it behave the same for a new account and an existing one, and how do `intent` and the account type apply?
3. Does it add a query param to `/sign-in` or `/otp`, and is it safe against open redirects?
4. Which `/auth/*` endpoint does it call, and does it change the request or response shape for both clients?
5. What does it write to `LoginHistory` or `AuditLog`?
6. How does it handle a blocked account, a staff account on Flutter and a dual-role user?
7. Which error rows from section 7 does it show, and does it need a new one?
8. Does it keep the rule that the OTP request never reveals whether an account exists?

## 10. Risks

| Risk | Mitigation |
|---|---|
| `customer-sign-in.md` repeats OTP, Google and the role switch, and plans `/customers/auth/*` | Trim it to customer-only rules (profile and email before the first booking) and link here |
| Removing `/auth/password/*` breaks tests and the forgot and reset pages | Remove the routes, pages and tests in one change, and update `routes.md` |
| Google auto-link merges a staff email into a customer or driver flow | Auto-link sets `googleId` only. It never adds roles. Intent is ignored for existing accounts |
| Intent lost during the Google redirect on web | Carry it in the OAuth `state` parameter. If lost, the create screen still asks |
| A user picks the wrong account type | The type is visible and must be picked. Add a role from the profile, or remove an unused driver role |
| A new staff member signs up before Admin creates their account | Staff line on the create screen. Admin's create refuses a phone or email with a customer or driver account |
| A dual-role user lands on the wrong role | `lastActiveRole` on the server, updated by `/auth/role` |
| Staff sign-in on Flutter blocked only in the client | Accepted for now. Staff data stays behind server permission checks |

## 11. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Which landing pages and permissions do Vendor and Company get? | 2026-12-25 |
| 2 | Which channel sends the welcome and new-device messages (SMS, email, push)? Carried over from customer-sign-in | 2026-12-25 |
| 3 | What is the exact web-portal URL shown to staff on Flutter? | 2026-12-25 |

Claude recommendations (not requirements until accepted):
- Keep one Flutter app with a home screen chosen by role. A separate driver app can come later without changing the API.
- Add a server-side check later: the API refuses staff tokens from the mobile client, based on a client header.
- Rate-limit `/auth/otp/request` per identifier and per IP.

## 12. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-25 | First version from the /page discussion |
| 1.2.0 | 2026-12-25 | Linked the entry screen briefs (Stitch prompts for mobile and web) |
| 1.1.0 | 2026-12-25 | New accounts pick their type on a Create your account screen (no silent default). Added feature 9 Add a role. Staff conflict rule on Admin create. Closed open question 4 |

Original description: [sign-in-source.md](sign-in-source.md)
