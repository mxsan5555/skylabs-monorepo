---
feature: Waiting and late-start charges
slug: waiting-charges
page: Customer (../customer.md, v1.7.0)
status: Specified
version: 1.1.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Waiting and late-start charges

The server charges for lateness at the pickup. A late driver pays a penalty. A customer who is late to start after the driver arrives pays a waiting charge. Both come from the pricing config and are saved as lines in `booking_charges`.

| Where | `/bookings/:bookingId` (charges and a timer on the booking) |
|---|---|
| Users | Customer (sees own charge), Driver (sees own penalty), Admin, Super Admin, Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, no new roles.

| Role | Can do | Notes |
|---|---|---|
| Customer | See the timer, the charge and the breakdown | The customer asks for nothing. The wait is measured automatically |
| Driver | See own penalty | Never sees the customer's charge as a penalty |
| Admin | View the charges | Cannot change or waive a charge on a booking |
| Super Admin | View the charges. Edit the amounts in the pricing config | Cannot change or waive a charge on a booking |
| Support | View the charges | Read only |
| Others | ❌ | |

Visibility: the driver's penalty is visible to that driver, Admin, Super Admin and Support. The customer's charge is visible to the customer.

Notifications:

| Event | To | Channel |
|---|---|---|
| Customer late-start charge applied | Customer | In-app |
| Driver late-start penalty applied | Driver | In-app |

## 2. Flow

1. **Driver late start:** the clock runs from the booking's pickup time to `arrived` ([trip-tracking](../trip-tracking/trip-tracking.md)). The first 5 minutes are free, then a penalty per minute. The driver pays.
2. **Customer late start (waiting at the pickup):** the clock runs from `reached_at` (the server confirmed the driver is inside the pickup radius) to `started`. The first 5 minutes are free, then a charge per minute. The customer pays. A running timer shows from `reached_at`, with the free minutes counting down. A confirmed "Meet here" does not reset the clock ([trip-tracking](../trip-tracking/trip-tracking.md)).
3. Minutes are rounded up.
4. The server saves each charge as a line in `booking_charges` and notifies the person charged.
5. Both sides see the minutes, rate and amount on the booking breakdown. [booking-payment](../booking-payment/booking-payment.md) adds them to the fare.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Booking with the timer and charge lines | GET | `/bookings/:bookingId` |
| Live timer updates | WebSocket | `/ws/bookings/:bookingId` |

Behaviour:
- Route is the page route as-is. No new endpoint. The page's `/wait` is not used.
- The server calculates the driver penalty when the driver reaches the pickup radius (`reached_at`), and the customer charge when the status changes to `started`, once per change (idempotent). The driver penalty clock also ends at `reached_at`, not at OTP entry.
- The timer is refreshed over the socket, with a 10 second refresh as the fallback.
- Pricing config keys read: free minutes and per-minute rate for each of the 2 rules, from the version live when the booking was accepted.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

| Item | Rule |
|---|---|
| Driver late start | Minutes from the pickup time to `reached_at`, minus the free minutes, times the rate. Paid by the driver |
| Customer late start | Minutes from `reached_at` to `started`, minus the free minutes, times the rate. Paid by the customer |
| Rounding | Whole minutes, rounded up |
| Charge line | Booking, type (`waiting` or `driver_late_start`), minutes, free minutes, rate, amount, who pays, pricing config version, created time |
| Cap | Customer waiting max ₹300, driver late start max ₹150 |
| Shares | Customer waiting charge: 100% to the driver. Driver penalty: to the platform. Saved as `driver_share_paise` and `platform_share_paise` |
| Defaults | 5 free minutes, then ₹5 per minute, for both rules. Keys `waiting.customer.*` and `waiting.driver_late.*` in [pricing-config](../../pricing-config/pricing-config.md), edited by Super Admin only |

Tables: `booking_charges` (new), `pricing_config` (read only here), `booking_events`, `AuditLog`. No other new table or migration.

Validation (API = server only):
- All times and amounts are calculated on the server (API).
- One charge line per type per booking (API).
- A charge can't be edited by the client, Admin or Support (API).

Sensitive: every charge and any change to it is audit logged.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Charges can't be loaded | "Couldn't load the charges. Try again." |
| Booking not found or not yours | "Booking not found." |

## 6. Rules

Must:
1. Two charge rules: driver late start (a penalty paid by the driver) and customer late start or waiting (paid by the customer). Each has free minutes and a per-minute rate from the pricing config.
2. The clocks run from the trip times: pickup time to `reached_at`, and the later of `reached_at` and the pickup time to `started`. A driver who arrives early does not start the customer's free minutes early. OTP entry time does not count against either side.
3. Minutes are rounded up. The charge is saved as a line in `booking_charges`.
4. The customer sees a running timer from `reached_at`, with the free minutes counting down.
5. Both sides see the minutes, rate and amount on the booking breakdown.
6. The charge is calculated once per status change, and the config version used is saved with it.

Must not:
1. Hard-coded minutes or rates.
2. A charge calculated or changed by the client, Admin or Support.
3. The driver's penalty shown to the customer, or the customer's charge shown as a driver penalty.
4. Charging for waiting at the pickup after `started`.
5. Taking a payment here (`booking-payment` does it).

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | The driver arrives 3 minutes after the pickup time | No penalty |
| 2 | The driver reaches the pickup radius 8 minutes after the pickup time | A 3 minute penalty line is saved, and the driver is notified in-app |
| 3 | The customer starts 4 minutes after `reached_at` | No charge |
| 4 | The customer starts 5 minutes 20 seconds after `reached_at` | 1 minute is charged (rounded up), and the customer is notified in-app |
| 4a | The driver takes 3 minutes to enter the OTP after `reached_at` | Those 3 minutes count toward the customer's free time, not extra |
| 4b | A "Meet here" is confirmed during the wait | The clock keeps running, with no reset |
| 5 | The pricing config rate changes after the booking is accepted | The booking keeps the version it was accepted with |
| 6 | The status change is sent twice | One charge line is saved |
| 7 | The customer opens the booking after `reached_at` | A running timer shows the free minutes counting down |
| 8 | The booking is `completed` | The breakdown shows each charge with minutes, rate and amount |
| 9 | Admin or Support tries to change a charge | Not allowed |
| 10 | A driver opens the booking | Sees only own penalty, never the customer's charge |
| 11 | A charge can't be loaded | "Couldn't load the charges. Try again." |
| 12 | The page opens at 360 px, keyboard only | Timer and breakdown are readable and work by keyboard |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Should the customer get an in-app reminder when the free minutes are nearly used up, and how many minutes before? | 2026-12-11 |
| 2 | What does the driver late start measure when the driver accepts after the pickup time has passed, or the pickup time changes? | 2026-12-11 |
| 3 | Caps are set at ₹300 (customer) and ₹150 (driver) in pricing-config. Confirm | 2026-12-11 |
| 4 | What happens to a late-start charge if the booking is cancelled after `arrived`? (`booking-cancellation-refund` decides) | 2026-12-11 |
| 5 | Should a penalty also apply when the driver never arrives? (cancellation covers it) | 2026-12-11 |
| 6 | Does GST apply to these charges? (page open question 1) | 2026-12-11 |

Claude recommendations (not requirements until accepted):
- Keep this spec in step with `trip-tracking` (the `arrived` and `started` times), `booking-payment` (the fare and pricing config) and `booking-cancellation-refund`.
- Show the free minutes counting down so the customer sees the charge coming.
- Keep a cap setting in the pricing config for the maximum late-start charge.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /feature guided questions |
| 1.1.0 | 2026-12-14 | Clocks now run to and from `reached_at` (radius check), not `arrived`. Caps, shares, Super Admin only edits |

Original description: [waiting-charges-source.md](waiting-charges-source.md)
