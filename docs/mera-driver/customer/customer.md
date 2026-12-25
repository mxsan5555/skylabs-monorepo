---
page: Customer
slug: customer
app: mera-driver (Angular 21) + mera-driver-api (Express, Prisma, PostgreSQL) + Flutter app (same API)
status: Draft
version: 1.14.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Customer

A customer signs up by email or phone and searches for drivers. They book one driver for a saved address. The picked driver gets the request and accepts or declines. Both sides see the ETA, and the trip is tracked live. Payment is postpaid, with waiting, late-start and cancellation rules. Both sides see their booking history.

| Users | Customer. Driver (sees the booking side). Admin, Super Admin, Support |
|---|---|
| Labels | "My Account", "Find a Driver", "My Bookings" |
| Stack | Angular 21 (`mera-driver` app), Express + Prisma + Zod + PostgreSQL, Google Maps (ETA, maps), WebSocket (live tracking), in-app notifications (driver alerts), Razorpay. The separate Flutter app must give the same journey on the same API |
| Release | All 11 features in the first release |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md` (3.2 Customer). Only page-specific rules here.

| Role | View | Create | Edit | Delete | Export | Status |
|---|---|---|---|---|---|---|
| Customer | Own | Own (self sign-up only) | Own | ❌ | Own | ❌ |
| Driver | Partial (on own bookings) | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin, Super Admin | ✅ | ❌ | ❌ (view only, open question 10) | ✅ | ✅ | ✅ |
| Support | Partial (view only) | ❌ | ❌ | ❌ | ❌ | ❌ |
| DEO, Sales & Marketing, KYC Validator, Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Company, Vendor | Later (open question 7) | | | | | |

- No internal role creates a customer.
- Search is public. Booking needs a signed-in customer with a complete profile (name, photo, 1 address) and a verified email.
- One login can hold both the driver and customer roles, with a role switch. This affects the Add a Driver `driver-sign-in` page.
- Admin and Super Admin can block a customer. Blocking stops sign-in and cancels upcoming bookings.

### 1.1 Visibility

| Data | Customer | Driver (own booking) | Support | Admin, Super Admin |
|---|---|---|---|---|
| Name, photo | ✅ | First name, photo | ✅ | ✅ |
| Phone, email | ✅ | Masked phone | ✅ | ✅ |
| Addresses | ✅ | Trip pickup and drop only | City | ✅ |
| Date of birth | ✅ | ❌ | ❌ | ✅ |
| Gender, languages | ✅ | Languages | ✅ | ✅ |
| Marital status, religion | ✅ | ❌ | ✅ | ✅ |
| Bank and UPI | ✅ | ❌ | ❌ | ✅ |
| Driver preferences | ✅ | ❌ | ✅ | ✅ (view) |
| Bookings, fares | ✅ | Own bookings | ✅ | ✅ |
| Customer charges, refunds | ✅ | ❌ | ✅ | ✅ (Admin, Super Admin also send refunds) |
| Driver penalties | ❌ | Own | ✅ | ✅ |
| Rating given | ✅ | Own rating | ✅ | ✅ |

Customers see only active, KYC-approved drivers. They see the name, photo, rating, experience, languages and vehicles, and never the driver's documents, Aadhaar, bank or full address.

### 1.2 Notifications

Not confirmed by the developer. Listed under Claude recommendations until each feature spec confirms them.

## 2. Features

| # | Feature | Spec | Status |
|---|---|---|---|
| 1 | Customer sign-up and sign-in (OTP, Google, one login with the driver role) | [customer-sign-in](./customer-sign-in/customer-sign-in.md) | Specified |
| 2 | Personal Details (personal, labelled addresses, bank) | [customer-personal-details](./customer-personal-details/customer-personal-details.md) | Specified |
| 3 | Driver Preferences | [customer-driver-preferences](./customer-driver-preferences/customer-driver-preferences.md) | Specified |
| 4 | Driver search (public) | [driver-search](./driver-search/driver-search.md) | Specified |
| 5 | Booking request (picked driver accepts or declines, 10 minute timeout) | [booking-request](./booking-request/booking-request.md) | Specified |
| 6 | Trip tracking (ETA, OTP arrival, live location) | [trip-tracking](./trip-tracking/trip-tracking.md) | Specified |
| 7 | Late-start and waiting charges (driver penalty, customer waiting at pickup) | [waiting-charges](./waiting-charges/waiting-charges.md) | Specified |
| 8 | Cancellation charges and refunds | [booking-cancellation-refund](./booking-cancellation-refund/booking-cancellation-refund.md) | Specified |
| 9 | Booking payment and pricing config | [booking-payment](./booking-payment/booking-payment.md) | Specified |
| 10 | My Bookings (upcoming, ongoing, completed, cancelled). The driver's list is separate, in the driver portal | [my-bookings](./my-bookings/my-bookings.md) | Specified |
| 11 | Driver rating after a trip | [driver-rating](./driver-rating/driver-rating.md) | Specified |

Related pages: `driver-portal` (the driver accepts requests, runs the trip, sees own history), `pricing-config` (Super Admin screen, defined in [pricing-config](../pricing-config/pricing-config.md)), [add-a-driver](../add-a-driver/add-a-driver.md) (the field rules reused here).

## 3. Routing

| Item | Value |
|---|---|
| Routes | `/customer/sign-in`, `/account?tab=personal\|preferences`, `/drivers/search?near=&right_now=&shift=&job_length=&trip_way=&vehicle=&lang=&states=&page=&sort=`, `/drivers/:driverId/profile`, `/bookings/new?driverId=&addressId=`, `/bookings/:bookingId`, `/bookings?tab=upcoming\|ongoing\|completed\|cancelled&page=`, `/admin/pricing-config` (Super Admin edits, Admin views) |
| Access | Search and driver profile: public. Everything else: signed-in customer (own data only) |
| Not logged in / wrong role / not found | `/customer/sign-in?redirect=<url>` / 403 "You don't have access to this page." / 404 "Booking not found." |
| Unsaved changes | Route guard + `beforeunload` on My Account |
| SEO, deep links | Search and driver profile are indexable. Account and bookings are `noindex`. The Flutter app follows the same journey |

## 4. API

Root mounted, no `/api/v1`. New endpoints, reconciled with the existing `Customer` and `Booking` models. Each feature spec has the details.

| Purpose | Method | Path | Roles |
|---|---|---|---|
| OTP and Google sign-up and sign-in | POST | `/customers/auth/otp`, `/customers/auth/verify`, `/customers/auth/google` | Public |
| Email verify, sessions | POST, GET | `/customers/me/email/otp`, `/customers/me/email/verify`, `/customers/me/sessions` | Customer |
| Shared login: me, role switch, sign out | GET, POST | `/auth/me`, `/auth/role`, `/auth/sign-out`, `/auth/sign-out-all` | Signed in |
| Block or unblock | PATCH | `/customers/:customerId/status` | Admin, Super Admin |
| Profile and sections | GET, PATCH | `/customers/me`, `/customers/me/sections/:section` | Customer |
| Profile photo | POST | `/customers/me/photo` | Customer |
| Addresses | GET, POST, PATCH, DELETE | `/customers/me/addresses[/:addressId]` | Customer |
| Driver preferences | PUT | `/customers/me/preferences` | Customer |
| Driver preferences (staff view) | GET | `/customers/:customerId/preferences` | Admin, Super Admin, Support |
| Search drivers | GET | `/drivers/search` | Public |
| Public driver profile | GET | `/drivers/:driverId/profile` | Public |
| Create booking | POST | `/bookings` | Customer |
| Driver accepts or declines | POST | `/bookings/:bookingId/accept`, `/decline` | Driver |
| Booking detail, list | GET | `/bookings/:bookingId`, `/bookings?tab=` | Customer, Driver (own), Admin, Support |
| Depart, arrive (OTP), start, end | POST | `/bookings/:bookingId/depart`, `/arrive`, `/start`, `/end` | Driver |
| Location fallback | POST | `/bookings/:bookingId/location` | Driver |
| Cancel | POST | `/bookings/:bookingId/cancel` | Customer, Driver |
| Cancel preview (own charge only) | GET | `/bookings/:bookingId/cancel-preview` | Customer, Driver |
| Refunds due, mark sent | GET, POST | `/refunds?status=due`, `/refunds/:refundId/sent` | Admin, Super Admin |
| Pay | POST | `/bookings/:bookingId/payments` | Customer |
| Rate | POST | `/bookings/:bookingId/rating` | Customer |
| Live location | WebSocket | `/ws/bookings/:bookingId` | Booking parties only |
| Pricing config | GET, PUT | `/pricing-config` | GET: Admin, Super Admin. PUT: Super Admin |
| Estimated fare | POST | `/fare-estimate` | Customer |
| Razorpay webhook | POST | `/webhooks/razorpay` | Public, signature verified |

Notes:
- Zod validation on every endpoint.
- Fares are calculated on the server only.
- Payment status changes only on a verified Razorpay webhook.
- Google Maps keys stay on the server or are restricted by domain and app.

## 5. Data

### 5.1 Fields

| Area | Field | Required | Rule |
|---|---|---|---|
| Personal | Same rules as [add-a-driver personal-details](../add-a-driver/personal-details/personal-details.md) | | Last name and email optional. Marital status and religion optional dropdowns. Full list: [customer-personal-details](./customer-personal-details/customer-personal-details.md) |
| Address | Current, permanent | Yes | Same rules as the driver |
| Address | Other addresses | No, many allowed | Label (Personal, Family, Office, Other) + line 1, line 2, city, state, PIN |
| Bank | UPI or bank account | No | Same as the driver, no QR code. Encrypted. Used for refunds and charges |
| Driver preferences | Near by, job (right now, shift, job length, trip way), language, vehicle, states | No | Same options as the driver's Preferences tab |
| Booking | Pickup address | Yes | Saved address or a new one |
| Booking | Drop address | Yes | Always required |
| Booking | Pickup date and time | Yes | Not in the past |
| Booking | Right now, shift, job length, trip way, vehicle type, own vehicle (yes or no), notes | Shift, job length, trip way, vehicle: yes | Lookups |
| Booking card | Driver photo, pickup address, drop address, pickup time, estimated end, late start, cost (taxes and charges), status | | Status: pending, declined, expired, accepted, on the way, arrived, started, in progress, completed, cancelled |
| Rating | Stars 1 to 5, comment | Stars: yes | Completed bookings only, once |

### 5.2 Tables

| Table | New / existing | Holds |
|---|---|---|
| `Customer` | Existing, reconcile | Core record |
| `customer_addresses` | New | Labelled addresses |
| `customer_languages` | New | Languages spoken |
| `customer_bank_accounts` | New | Encrypted, last 4 |
| `customer_preferences`, `customer_preference_values` | New | Driver preferences |
| `Booking` | Existing, reconcile | Booking, status, times, fare |
| `booking_events` | New | Request, accept, decline, expire, depart, arrive, start, end, cancel, with time and actor |
| `booking_locations` | New | Live location points (retention: open question 3) |
| `booking_charges` | New | Fare lines: distance, time, waiting, late start, cancellation, penalty, tax. Cancellation lines carry `owed` and `applied_to_booking_id` |
| `refunds` | New | Refund due or sent by Admin, with reference |
| `pricing_config` | New | Every amount and rule, versioned, edited by Super Admin only (see pricing-config) |
| `driver_ratings` | New | Ratings, one row per booking (unique). `Driver` also holds the average and the count |
| `PaymentIntent` | Existing, reconcile | Booking payments and charges |
| `payment_events` | New | One row per Razorpay webhook event id |

`Booking` also holds the estimate, the final total (rounded to the rupee) and the pricing config version.

### 5.3 Validation, sensitive data, storage

Validation:
- Every rule is checked in the app and again in the API.
- One driver per booking.
- Only active, KYC-approved drivers appear in search or can be booked.

Sensitive data:
- Bank and UPI details are encrypted.
- The customer's phone is masked for the driver.
- Live location is visible only to the 2 booking parties and Admin.

Storage and audit:
- The session lives in an httpOnly cookie. Sensitive fields are held in memory only.
- Every booking event and every money change is logged.

## 6. Workflow and status rules

**Booking:**
1. The customer picks a driver and an address, sees an estimated fare, and sends the request.
2. The request goes only to the picked driver, as an in-app notification.
3. The driver accepts or declines. If there is no answer within 10 minutes, or the driver declines, the customer is told and can choose another driver.
4. Both sides see the ETA, and the driver's location is tracked live.
5. The driver heads to the pickup (`on the way`), enters the customer's OTP on arrival (`arrived`), marks the trip started (`started`), and ends it at the drop (`completed`). The server sets `in progress` when 2% of the planned trip distance is covered.
6. The final fare is calculated on the server and the customer pays through Razorpay (postpaid). The status changes only on the verified webhook.

**Charges** (every amount comes from the pricing config, editable by Super Admin only; defaults are rough INR values, all in [pricing-config](../pricing-config/pricing-config.md)):

| Rule | Default |
|---|---|
| Fare | ₹60 base + ₹12 per km + ₹2 per minute, minimum ₹150, night +25% (22:00 to 06:00) |
| Driver late start (pickup time to `reached_at`) | First 5 minutes free, then ₹5 per minute, max ₹150. The driver pays |
| Customer waiting (`reached_at` to `started`) | First 5 minutes free, then ₹5 per minute, max ₹300. The customer pays |
| Taxes | GST 18% assumed (open question 1) |

Minutes are rounded up. Details: [waiting-charges](./waiting-charges/waiting-charges.md).

**Cancellation:**

| Case | Result (default) |
|---|---|
| Customer cancels while `pending`, in a limited 5 minute grace, more than 24 hours before the pickup, or when the driver is at fault (10 minutes late, or stalled) | Free |
| Customer cancels later, driver not yet on the way (or no real progress) | ₹50 on the next trip |
| Customer cancels with the driver really on the way | ₹100 on the next trip |
| Customer cancels after the driver reached the pickup (not early by more than 10 minutes) | ₹150 on the next trip |
| Customer never shows, the driver waited 10 minutes at the pickup | ₹150, no driver penalty |
| Driver cancels before reaching the pickup, or after | Driver penalty ₹50, or ₹100, doubled from the 3rd cancel in 30 days. The customer gets the same amount as a credit, within limits |

Abuse limits (repeat cancels, owed charges, credits, refunds, disputes, review flags) are in [booking-cancellation-refund](./booking-cancellation-refund/booking-cancellation-refund.md) section 2a and the keys in [pricing-config](../pricing-config/pricing-config.md).

Amounts come from the pricing config. A customer's charge is added to the next trip, and is written off after 90 days if there is none. The customer and driver never see each other's charge, penalty or refund. A cash refund goes only to a customer who already paid. Admin sends up to ₹500, Super Admin above that. Details: [booking-cancellation-refund](./booking-cancellation-refund/booking-cancellation-refund.md).

## 7. Errors

| Case | Message |
|---|---|
| Offline | "You're offline. Your unsaved changes are kept on this tab." |
| Invalid input | Message under the field, plus a summary at the top |
| 403 | "You don't have access to this page." |
| 404 | "Booking not found." |
| 5xx or timeout | "Couldn't save. Try again." with Retry |
| No driver nearby | "No drivers available nearby. Try again or change the time." |
| Driver cancelled | "The driver cancelled this booking." |
| Payment failed | "Payment failed. Your booking is saved; pay from My Bookings." |

## 8. Rules

Must:
1. Self sign-up by email or phone OTP, or Google. Search without login; booking needs login, a complete profile and a verified email.
2. Multiple labelled addresses. Every booking starts from one.
3. The picked driver is alerted in the app and accepts or declines. A 10 minute timeout or a decline tells the customer.
4. Both sides see the ETA. Live tracking from accept to trip end.
5. Postpaid fare with a cost breakdown (distance, time, waiting, late start, taxes).
6. Every money rule comes from the pricing config, which only Super Admin edits. Nothing is hard-coded.
7. A cancellation charge or penalty for each case.
8. My Bookings: upcoming, ongoing, completed and cancelled, with counts. The driver's list is built separately in the driver portal.
9. Rate the driver after a completed trip.
10. Web and Flutter give the same journey on one API.
11. Mobile first, WCAG 2.2 AA, keyboard only.

Must not:
1. Company and Vendor bulk search (later).
2. The customer seeing the driver's documents, Aadhaar, bank or full address.
3. The driver seeing the customer's full phone number, bank or non-trip addresses.
4. Inactive, suspended or non-approved drivers in search.
5. Support editing customer records.
6. More than one driver per booking.
7. Fares calculated in the browser.

## 9. Every feature spec must answer

1. Which roles use it, and what does each see (1.1)?
2. Is it the same on web and Flutter, using the same API?
3. Which booking status does it change, and is the event logged in `booking_events`?
4. Which notifications does it send, to whom, by which channel?
5. Does it move money? Which pricing config keys does it read, and how are duplicates prevented?
6. Does it use live location or Google Maps, and how are the cost and the update rate controlled?
7. Which errors does it add, and does it handle offline, timeout and 409?
8. Does it work at 360 px and by keyboard?

## 10. Risks

| Risk | Mitigation |
|---|---|
| An unpaid cancellation charge if the customer never books again | Open question 17 |
| Google Maps costs grow with ETA and tracking calls | Server-side caching, throttled location updates, budget alerts |
| Web and Flutter drift apart | This spec and one API contract are the single source for both teams |
| Recovering driver penalties | Deduct from payouts (needs driver bank details, add-a-driver) |
| Location data privacy (DPDP) | Short retention, parties-only access |
| No driver accepts | A clear timeout and retry flow |

## 11. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | What is the GST rate on fares, and is it shown separately? | 2026-12-11 |
| 2 | Is there a night charge? | 2026-12-11 |
| 3 | How long is live location kept after a trip? | 2026-12-11 |
| 4 | Does the driver call the customer through a masked number (Exotel or similar, paid), or is the phone not shared at all? | 2026-12-11 |
| 5 | Driver cancels a running trip: the rule is removed until the driver penalties are decided (see 17) | 2026-12-11 |
| 6 | Booking acceptance timeout is 10 minutes (set in booking-request). Should it be editable in the Admin pricing config? | 2026-12-11 |
| 7 | Company and Vendor bulk search ("bulk vs bulk"): when, and on which page? | 2026-12-11 |
| 8 | How does a customer change their phone or email, and how is an account deleted? (customer-personal-details) | 2026-12-11 |
| 9 | What happens to an address used by an upcoming booking when it is edited or deleted? (customer-personal-details) | 2026-12-11 |
| 10 | Admin and Super Admin are now view only on customers, but `docs/mera-driver/roles.md` (3.2) says they can edit. Change `roles.md`? Do they keep delete, export and block? (customer-driver-preferences) | 2026-12-11 |
| 11 | Support sees only limited customer fields (name, photo, phone, email, languages, gender, preferences, status, city). Apply this to the customer-personal-details spec, which still says bank last 4 | 2026-12-11 |
| 12 | How is the driver's photo shown to customers, and does the public profile need an "about" field? (driver-search) | 2026-12-11 |
| 13 | Search sort options and default, how a driver with no ratings is shown, and whether a busy driver appears (driver-search) | 2026-12-11 |
| 14 | Trip OTP details (digits, validity, tries), and who is notified at each trip status change (trip-tracking) | 2026-12-11 |
| 15 | ETA refresh interval and Google Maps budget, and whether the 2% "in progress" rule is in the pricing config (trip-tracking) | 2026-12-11 |
| 16 | Is there a cap on late-start charges, and does GST apply to them? How is the driver late start measured if the pickup time changes? (waiting-charges) | 2026-12-11 |
| 17 | Fixed cancellation amounts and driver penalties, when a refund is due under postpaid, and how an unpaid charge is collected if the customer never books again (booking-cancellation-refund) | 2026-12-14 |
| 18 | Who is notified when a refund is sent or a penalty applies, and how is a driver penalty recovered (booking-cancellation-refund) | 2026-12-14 |
| 19 | Fare and tax values (per km, per minute, minimum fare, GST, night charge), when the customer must pay, invoice format, and who is notified about payments (booking-payment) | 2026-12-14 |
| 20 | My Bookings: status-to-tab mapping (`pending` in Upcoming, `declined` and `expired` in Cancelled), the default tab, whether a card shows ratings, and how long old bookings stay in the list (my-bookings) | 2026-12-14 |
| 21 | What the driver sees of a rating (first name, comment), whether payment is needed before rating, who is notified, and whether Admin can hide an abusive comment (driver-rating) | 2026-12-14 |

Claude recommendations (not requirements until accepted):
1. (Removed in 1.8.0: cancellation charges are added to the next trip, so no AutoPay or e-mandate is needed.)
2. Notifications (each to be confirmed in the feature specs):
   - New request: the picked driver (in-app).
   - Accept, ETA and arrival: the customer.
   - Start and end: both sides.
   - Waiting started: both sides.
   - Cancellation: the other party, plus Admin and Support if the trip was running.
   - No driver: the customer.
   - Disputes: Admin, Super Admin, Support.
3. (Removed in 1.5.0: the request goes to one picked driver, so there is no auto re-assign.)
4. Throttle location updates to every 5 seconds while moving, slower when stopped.
5. A single fare service, used for both the estimate and the final cost.

## 12. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /page guided questions |
| 1.1.0 | 2026-12-11 | Feature customer-sign-in specified: Google sign-in, one login with a role switch, booking prerequisites, block and unblock, 7 auth APIs |
| 1.2.0 | 2026-12-11 | Feature customer-personal-details specified: optional Religion and Marital status, photo endpoint, `customer_languages`, 2 open questions |
| 1.3.0 | 2026-12-11 | Feature customer-driver-preferences specified: Admin and Super Admin view only on customer data, narrower Support view, staff preferences endpoint, 2 open questions |
| 1.4.0 | 2026-12-11 | Feature driver-search specified: extra search params, public profile endpoint, no Google Maps, 2 open questions |
| 1.5.0 | 2026-12-11 | Feature booking-request specified: request goes to the picked driver only, in-app notification, statuses `declined` and `expired`, drop address always required, pickup date and time, 10 minute timeout |
| 1.6.0 | 2026-12-11 | Feature trip-tracking specified: statuses `on the way`, `arrived`, `started`, `in progress` replace `arriving` and `running`, driver OTP at pickup replaces customer confirmation, `/depart` and `/location` endpoints, 8 open questions |
| 1.7.0 | 2026-12-11 | Feature waiting-charges specified: "waiting" and "customer late start" merged into one rule, `/wait` removed, charge clocks defined from the status times, in-app notifications, 6 open questions |
| 1.8.0 | 2026-12-14 | Feature booking-cancellation-refund specified: customer rules (free over 24 hours, otherwise added to the next trip, fixed charge after arrival), bank and UPI charging and AutoPay removed, Admin and Super Admin send refunds, parties never see each other's amounts, `refunds` table, 3 new endpoints, 8 open questions |
| 1.9.0 | 2026-12-14 | Feature booking-payment specified: estimate before the request, final fare at `completed` rounded to the rupee, Razorpay (all methods) with webhook-only status, `/admin/pricing-config`, `/fare-estimate` and `/webhooks/razorpay`, `payment_events`, 8 open questions |
| 1.10.0 | 2026-12-14 | Feature my-bookings specified: four tabs (upcoming, ongoing, completed, cancelled) replace current, upcoming and completed, status-to-tab mapping, driver's list kept separate, 6 open questions |
| 1.11.0 | 2026-12-14 | Feature driver-rating specified: one rating per booking, stars 1 to 5 and a comment, driver average and count, no edit or delete, no time limit, 7 open questions. All 11 features are now specified |
| 1.14.0 | 2026-12-14 | Job preferences cleaned: right now, shift, job length, trip way, shared by driver and customer. Search ranks matching nearby drivers first, Right now needs an Online driver |
| 1.13.0 | 2026-12-14 | Cancellation hardened against misuse: fairness rules, no-show unlock, driver strikes, owed collection, credit and refund limits, review flags, disputes |
| 1.12.0 | 2026-12-14 | Pricing config moved to the shared `docs/mera-driver/pricing-config/pricing-config.md`. Super Admin only edits. Default INR fare, waiting, cancellation, credit and refund values added. Trip tracking and waiting clocks now use `reached_at` |

Original description: [customer-source.md](customer-source.md)
