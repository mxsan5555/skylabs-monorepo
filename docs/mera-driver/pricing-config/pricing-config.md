---
feature: Pricing config (single source of every amount and rule)
slug: pricing-config
page: Admin (`/admin/pricing-config`), read by customer, driver and trip features
status: Specified (values are rough, for development)
version: 1.2.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Pricing config

Every amount, percentage, time window and distance used by fares, waiting, trips, cancellations and refunds lives here, and nowhere else. Other specs link to a key name. They never copy a number. Only Super Admin can change a value.

All values below are **rough development defaults in INR**, picked from common Indian ride and driver-hire apps. The business confirms the real numbers later and changes them on the screen, with no code change.

| Where | `/admin/pricing-config` |
|---|---|
| Users | Super Admin (view, edit). Admin (view only). Everyone else ❌ |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. No new roles.

| Role | Can do | Notes |
|---|---|---|
| Super Admin | View every value and version. Save a new version. Reuse an older version | A reason is required on every save |
| Admin | View values and versions | Read only |
| Support, Customer, Driver, others | ❌ | They see the resulting charge lines on a booking, never the config |

## 2. How it stays DRY

1. **One registry file in the code.** Each key has: name, group, label, help text, type, unit, default, min, max. This file is the only place a key is declared.
2. **One table, `pricing_config`.** One row per version: version number, `values` (JSON of key to value), saved by, reason, created time. The first version is seeded from the registry defaults.
3. **One server helper, `getConfig(versionId)`.** Fare, waiting, trip, cancellation and refund code read values only through it, by key name. An unknown key throws, and a test checks every key used in code exists in the registry.
4. **One generic screen.** It is built from the registry: groups, labelled fields, and unit-aware inputs (rupees shown, paise stored; percent shown, basis points stored). **Adding a new rule = adding one registry entry.** The screen, validation, audit diff and API need no change. A version that lacks a new key falls back to the registry default.
5. **Versioned and frozen per booking.** A booking keeps the version live when the driver accepted. The estimate uses the newest version.

Units: money in **paise** (₹1 = 100 paise), percent in **basis points** (1% = 100 bps), distance in metres, time in minutes or hours.

## 3. Registry (default values)

### 3.1 Fare and tax

| Key | Default | Min to max | Meaning |
|---|---|---|---|
| `fare.base_paise` | 6000 (₹60) | 0 to 100000 | Fixed start of every fare |
| `fare.per_km_paise` | 1200 (₹12) | 0 to 10000 | Per kilometre of the planned trip |
| `fare.per_minute_paise` | 200 (₹2) | 0 to 2000 | Per minute of the planned trip |
| `fare.minimum_paise` | 15000 (₹150) | 0 to 500000 | The fare is never lower than this |
| `fare.night_surcharge_bps` | 2500 (25%) | 0 to 10000 | Added to the fare for a night pickup |
| `fare.night_start`, `fare.night_end` | 22:00, 06:00 | time | Night window by pickup time |
| `tax.gst_bps` | 1800 (18%) | 0 to 3000 | GST on the fare and customer charges (assumed). Confirm the rate with an accountant |

### 3.2 Waiting and late start

| Key | Default | Min to max | Meaning |
|---|---|---|---|
| `waiting.customer.free_minutes` | 5 | 0 to 60 | Free wait from `reached_at` |
| `waiting.customer.per_minute_paise` | 500 (₹5) | 0 to 5000 | After the free minutes, per minute, rounded up |
| `waiting.customer.cap_paise` | 30000 (₹300) | 0 to 500000 | Most a customer pays for waiting |
| `waiting.customer.driver_share_bps` | 10000 (100%) | 0 to 10000 | Part of the waiting charge that goes to the driver |
| `waiting.driver_late.free_minutes` | 5 | 0 to 60 | Free lateness from the pickup time |
| `waiting.driver_late.per_minute_paise` | 500 (₹5) | 0 to 5000 | Driver penalty per minute |
| `waiting.driver_late.cap_paise` | 15000 (₹150) | 0 to 500000 | Most a driver pays for lateness |

### 3.3 Trip and booking

| Key | Default | Min to max | Meaning |
|---|---|---|---|
| `trip.pickup_radius_m` | 150 | 20 to 1000 | Driver must be inside this to unlock the OTP |
| `trip.pin_nudge_m` | 500 | 100 to 3000 | Customer is asked to confirm the pin at this distance |
| `trip.pin_max_moves` | 2 | 0 to 10 | Customer pin moves per booking |
| `trip.meet_here_max_m` | 300 | 0 to 1000 | Largest "Meet here" shift from the frozen pin |
| `trip.in_progress_distance_bps` | 200 (2%) | 1 to 5000 | Share of the planned distance before `in progress` |
| `trip.eta_refresh_seconds` | 45 | 15 to 300 | ETA recalculation, only when the driver moved |
| `booking.request_expiry_minutes` | 10 | 1 to 120 | Driver answer window |
| `booking.min_lead_minutes` | 60 | 0 to 1440 | Earliest pickup from now |
| `booking.max_days_ahead` | 30 | 1 to 90 | Furthest pickup date |

### 3.3a Search

| Key | Default | Min to max | Meaning |
|---|---|---|---|
| `search.right_now_max_location_age_minutes` | 5 | 1 to 60 | A driver's location must be this fresh for Right now |
| `search.right_now_radius_km` | 10 | 1 to 100 | Furthest straight-line distance in Right now |

### 3.4 Cancellation

| Key | Default | Min to max | Meaning |
|---|---|---|---|
| `cancel.customer.free_hours_before_pickup` | 24 | 0 to 168 | Free if cancelled earlier than this |
| `cancel.customer.grace_minutes_after_accept` | 5 | 0 to 60 | Free for this long after the driver accepts |
| `cancel.customer.accepted_paise` | 5000 (₹50) | 0 to 100000 | Late cancel, driver not yet `on the way` |
| `cancel.customer.on_the_way_paise` | 10000 (₹100) | 0 to 100000 | Driver is `on the way` |
| `cancel.customer.after_reached_paise` | 15000 (₹150) | 0 to 100000 | After `reached_at` or `arrived` |
| `cancel.customer.driver_share_bps` | 7000 (70%) | 0 to 10000 | Part of the customer fee that goes to the driver. The rest is the platform's |
| `cancel.driver.before_reached_paise` | 5000 (₹50) | 0 to 100000 | Driver cancels before reaching the pickup |
| `cancel.driver.after_reached_paise` | 10000 (₹100) | 0 to 100000 | Driver cancels after reaching the pickup |
| `cancel.driver.customer_credit_bps` | 10000 (100%) | 0 to 10000 | Part of the driver penalty credited to the customer's next trip |

### 3.4a Cancellation fairness and abuse limits

| Key | Default | Min to max | Meaning |
|---|---|---|---|
| `cancel.customer.driver_late_free_minutes` | 10 | 0 to 120 | Driver this late and not reached: customer cancels free |
| `cancel.driver_stalled_minutes` | 10 | 1 to 60 | Driver `on the way` with no progress this long: customer cancels free |
| `cancel.on_the_way_min_progress_m` | 500 | 0 to 5000 | Real movement needed for the "on the way" charge |
| `cancel.early_arrival_buffer_minutes` | 10 | 0 to 120 | Arrival earlier than this before pickup time gives no after-reached charge |
| `cancel.customer.grace_min_hours_to_pickup` | 2 | 0 to 48 | Grace only applies if the pickup is further away than this |
| `cancel.driver.no_show_extra_wait_minutes` | 5 | 0 to 60 | Wait after the free minutes before the driver can report a no-show |
| `cancel.rate_limit_per_hour` | 10 | 1 to 100 | Cancel calls per user per hour |
| `abuse.customer.grace_cancels_per_30d` | 2 | 0 to 20 | Free grace cancels per customer in 30 days |
| `abuse.customer.late_cancels_before_block` | 3 | 1 to 20 | Charged cancels in 30 days before owed must be paid first |
| `abuse.customer.max_open_bookings` | 3 | 1 to 20 | Pending or accepted bookings at once |
| `abuse.driver.repeat_after` | 3 | 1 to 20 | Driver cancel count (30 days) when the penalty rises |
| `abuse.driver.repeat_multiplier_bps` | 20000 (2x) | 10000 to 50000 | Penalty multiplier from then on |
| `abuse.driver.suspend_after` | 5 | 1 to 50 | Driver cancel count (30 days) that blocks new accepts |
| `abuse.driver.suspend_hours` | 72 | 1 to 720 | Length of that block |
| `credit.max_share_of_fare_bps` | 5000 (50%) | 0 to 10000 | Most of one fare a credit can cover |
| `credit.expiry_days` | 90 | 7 to 730 | A credit expires after this |
| `abuse.credit_cap_30d_paise` | 30000 (₹300) | 0 to 1000000 | Credits per customer in 30 days |
| `abuse.pair_cancels_30d` | 2 | 1 to 20 | Same customer and driver cancels that raise a flag |
| `abuse.offplatform_km` | 1 | 0 to 20 | Driver travel after a cancel that raises a flag |
| `abuse.offplatform_watch_minutes` | 10 | 1 to 60 | How long the driver is watched after such a cancel |
| `abuse.goodwill_refunds_per_90d` | 2 | 0 to 20 | Goodwill refunds per customer in 90 days |
| `dispute.window_days` | 7 | 1 to 60 | Time to dispute a charge |

### 3.5 Payment, owed amounts and refunds

| Key | Default | Min to max | Meaning |
|---|---|---|---|
| `payment.block_new_booking_after_hours` | 48 | 0 to 720 | A customer with an unpaid completed booking older than this cannot send a new request |
| `owed.write_off_days` | 90 | 7 to 730 | An unused owed charge is written off after this |
| `owed.block_above_paise` | 15000 (₹150) | 0 to 1000000 | Owed above this must be paid before a new request |
| `refund.admin_limit_paise` | 50000 (₹500) | 0 to 10000000 | Admin sends refunds up to this. Above it, Super Admin only |
| `refund.duplicate_payment_bps` | 10000 (100%) | 0 to 10000 | Suggested refund of a duplicate payment |
| `refund.overcharge_bps` | 10000 (100%) | 0 to 10000 | Suggested refund of the amount charged wrongly |
| `refund.service_issue_max_bps` | 5000 (50%) | 0 to 10000 | Largest goodwill refund, as a share of the fare paid |

## 4. Who gets what (the money flow)

| Money | Paid by | Goes to |
|---|---|---|
| Fare | Customer (postpaid, Razorpay) | Driver and platform. The split is decided later (open question 3) |
| Waiting charge | Customer | Driver, by `waiting.customer.driver_share_bps` |
| Customer cancellation fee | Customer (added to the next trip) | Driver by `cancel.customer.driver_share_bps`, platform for the rest |
| Driver late-start penalty | Driver | Platform |
| Driver cancellation penalty | Driver | Customer as a credit on the next trip, by `cancel.driver.customer_credit_bps`, within the credit limits in 3.4a |
| Customer no-show fee | Customer | Driver by `cancel.customer.driver_share_bps`, platform for the rest |
| Cash refund | Platform | Customer only, and only for money the customer already paid |

Each charge line stores `driver_share_paise` and `platform_share_paise`, so a later payout feature needs no recalculation. A customer credit is a negative line on the next fare, reusing the same lines and the same "apply to the next trip" step as a charge.

## 5. Worked examples (with the defaults)

| Case | Calculation | Result |
|---|---|---|
| 10 km, 30 min day trip | 60 + 10 x 12 + 30 x 2 = ₹240. GST 18% = ₹43.20 | ₹283.20, rounded **₹283** |
| Very short trip (2 km, 8 min) | 60 + 24 + 16 = ₹100, below the minimum | Fare **₹150** before GST |
| Customer waits 12 min at the pickup | (12 - 5) x ₹5 | **₹35**, all to the driver |
| Customer cancels 3 hours before pickup, driver already `on the way` | `cancel.customer.on_the_way_paise` | **₹100**: driver ₹70, platform ₹30, added to the next trip |
| Customer cancels 2 minutes after the driver accepts | Inside the 5 minute grace | **Free** |
| Driver cancels after reaching the pickup | `cancel.driver.after_reached_paise` | Driver **₹100**, customer gets a **₹100** credit on the next trip |
| Customer paid twice by mistake | `refund.duplicate_payment_bps` of the duplicate | **100%** back, Admin sends it if up to ₹500 |

## 6. Flow

1. Super Admin opens `/admin/pricing-config`. The screen shows each group with its current values and the version number.
2. Super Admin edits values, types a reason (max 200), and sees a before and after list of every changed key.
3. Super Admin confirms. The server saves a new version. Existing bookings keep their own version.
4. To go back, Super Admin opens an older version and taps "Use this version again". That saves it as a new version.

## 7. API

| Purpose | Method | Path |
|---|---|---|
| Registry (labels, units, bounds) and the current values | GET | `/pricing-config` |
| One version | GET | `/pricing-config/versions/:version` |
| Save a new version (values, reason, base version) | PUT | `/pricing-config` |

Behaviour:
- GET: Admin and Super Admin. PUT: Super Admin only.
- Saving returns 409 if the base version is no longer the latest.
- The server rejects any key not in the registry, a missing key, and any value outside its min and max.
- Zod validation is generated from the registry. Same API for web and Flutter.

## 8. Data

Tables: `pricing_config` (new), `AuditLog`. `Booking` stores the version used. `booking_charges` stores the version, `driver_share_paise` and `platform_share_paise`.

Sensitive: every save is audit logged with the key, the old value, the new value, the reason and the person.

## 9. Errors

| Case | Message |
|---|---|
| Value outside its limits | "Enter a value between {min} and {max}." |
| Reason missing | "Add a reason for this change." |
| Saved by someone else first (409) | "Someone else updated the pricing. Reload to see the latest." |
| Not allowed | "You don't have access to this page." |

## 10. Rules

Must:
1. Declare every key once, in the registry.
2. Read every amount, percentage, window and distance through `getConfig`, by key.
3. Let only Super Admin save. Admin views.
4. Keep a version for every save, with the reason, and freeze the version on each booking at accept.
5. Show a before and after list before saving.

Must not:
1. A number in any feature code or spec that also exists as a key here.
2. Changing a saved version, a charge line or an existing booking's version.
3. Deleting a version.
4. The client sending an amount.

## 11. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | Super Admin opens the screen | Every registry key shows, grouped, with units in rupees and percent |
| 2 | Super Admin changes `fare.per_km_paise` and saves with a reason | A new version is saved, and the next estimate uses it |
| 3 | A booking was accepted under version 3, then version 4 is saved | The booking still uses version 3 |
| 4 | Admin opens the screen | Values and versions are visible, no save button |
| 5 | Admin sends a PUT | 403 |
| 6 | A value is outside its limits | "Enter a value between {min} and {max}." |
| 7 | The reason is empty | "Add a reason for this change." |
| 8 | Two Super Admins save from the same base version | The second gets "Someone else updated the pricing. Reload to see the latest." |
| 9 | A developer adds a new key to the registry only | The screen shows it, validates it, and audits it, with no other change |
| 10 | Code reads a key that is not in the registry | The test suite fails |
| 11 | Super Admin reuses version 2 | A new version is saved with version 2's values |
| 12 | The page opens at 360 px, keyboard only | Every field and button works |

## 12. Open questions (for the business)

| # | Question | Raised |
|---|---|---|
| 1 | Confirm every default above. All are rough |  2026-12-14 |
| 2 | GST: which rate, and does it apply to cancellation fees and penalties? | 2026-12-14 |
| 3 | The fare split between driver and platform (commission), and when drivers are paid | 2026-12-14 |
| 4 | Should a driver's first cancellations each month be free, as some apps do? | 2026-12-14 |
| 5 | Should a change take effect at a chosen future time? (not built, new version applies at once) | 2026-12-14 |

## 13. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-14 | First spec: registry, versioning, Super Admin only, default INR values, money flow |
| 1.1.0 | 2026-12-14 | Added the cancellation fairness and abuse limit keys (3.4a) and `owed.block_above_paise` |
| 1.2.0 | 2026-12-14 | Added the search keys (3.3a) for Right now |
