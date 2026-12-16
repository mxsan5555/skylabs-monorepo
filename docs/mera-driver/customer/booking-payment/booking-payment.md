---
feature: Booking payment and pricing config
slug: booking-payment
page: Customer (../customer.md, v1.9.0)
status: Specified
version: 1.1.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Booking payment and pricing config

One fare service on the server gives the estimate before a booking and the final fare at `completed`. The customer pays through Razorpay (postpaid). Every amount and rule comes from the versioned pricing config, which only Super Admin edits. The keys, defaults and screen are defined once in [pricing-config](../../pricing-config/pricing-config.md).

| Where | `/bookings/new` (estimate), `/bookings/:bookingId` (pay) |
|---|---|
| Users | Customer (pays). Driver (sees own fare). Admin (view payments and config). Super Admin (view payments, edit config). Support (view payments) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, no new roles.

| Role | Can do | Notes |
|---|---|---|
| Customer | See the estimate and the final breakdown. Pay a completed booking | Own bookings only |
| Driver | See the fare of own booking | Never the customer's charges or payment details |
| Admin | View payments and the pricing config | Config is read only |
| Super Admin | View payments. Edit the pricing config | Config edits are versioned, with a reason |
| Support | View payments and the fare breakdown | No access to the config screen |
| Others | ❌ | |

Notifications: open question 4.

## 2. Flow

1. **Estimate:** on `/bookings/new` the server calculates an estimated fare with its lines, from the config version live now. It is saved on the booking when the request is sent.
2. **Final fare:** at `completed`, the server calculates distance and time, adds any late-start lines ([waiting-charges](../waiting-charges/waiting-charges.md)), any owed cancellation charge ([booking-cancellation-refund](../booking-cancellation-refund/booking-cancellation-refund.md)), and taxes. The total is rounded to the rupee. The lines are saved in `booking_charges`.
3. **Breakdown:** the customer sees each line. The driver sees the fare without the customer's charges.
4. **Pay:** after `completed`, the customer taps Pay, from the booking or My Bookings. Razorpay offers all methods.
5. **Status:** the payment changes only on the verified Razorpay webhook. The screen refreshes every 5 seconds after checkout. A failed payment can be retried.
6. **Pricing config:** only Super Admin edits the values, on `/admin/pricing-config`, with a reason. A new version is created. Existing bookings keep the version live when the driver accepted. Full spec: [pricing-config](../../pricing-config/pricing-config.md).
7. **Final fare formula:** `max(base + km x per km + minutes x per minute, minimum)`, plus the night surcharge if the pickup is in the night window, plus waiting lines, minus customer credits, plus owed cancellation fees, plus GST. Rounded to the rupee. Every number is a pricing-config key.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Estimated fare (driver, addresses, pickup time, shift, job length, trip way, vehicle type) | POST | `/fare-estimate` (new) |
| Final fare breakdown and payment status | GET | `/bookings/:bookingId` |
| Start a payment (idempotency key). Returns the Razorpay order | POST | `/bookings/:bookingId/payments` |
| Razorpay webhook (signature verified, public) | POST | `/webhooks/razorpay` (new) |
| Pricing config: read, save | GET, PUT | `/pricing-config` (GET: Admin, Super Admin. PUT: Super Admin only. See pricing-config) |

Behaviour:
- Routes: the page routes. The config screen `/admin/pricing-config` belongs to [pricing-config](../../pricing-config/pricing-config.md).
- The estimate and the final fare use the same fare service. Distance and time come from Google Maps on the server. Keys never reach the browser.
- The checkout result in the browser or app is never trusted. The status changes only on the webhook.
- Payment creation is idempotent. The webhook is idempotent by event id. Timeout after 15 seconds.
- Saving the pricing config returns 409 if someone else saved first.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

| Item | Rule |
|---|---|
| Estimate | Distance, time, fare lines and total, from the config version live now |
| Final fare | Distance and time, late-start lines, owed cancellation charge, taxes. Saved as lines in `booking_charges` with the config version |
| Rounding | The final total is rounded to the rupee. Amounts are kept in paise |
| Pricing config keys | `fare.*`, `tax.gst_bps`, `payment.*`, `owed.*`. All keys, defaults and limits are in [pricing-config](../../pricing-config/pricing-config.md) |
| Charge line shares | Each line saves `driver_share_paise` and `platform_share_paise` |
| Customer credit | A negative line from a driver penalty, applied once to the customer's next fare |
| Unpaid completed booking | A customer with one older than `payment.block_new_booking_after_hours` cannot send a new request |
| Payment | Booking, amount (set by the server), currency INR, Razorpay order id and payment id, method, status (`created`, `paid`, `failed`), attempts, paid time |

Tables: `PaymentIntent` (reconcile), `booking_charges`, `pricing_config` (new), `payment_events` (new, one row per webhook event id), `booking_events`, `AuditLog`. `Booking` gets the estimate, the final total and the config version.

Validation (Both = app + API, API = server only):
- Every amount and total is calculated on the server (API)
- Only a `completed` booking can be paid, and only once (API)
- The webhook signature and event id (API)
- Config values and who may save: see pricing-config (Super Admin only)
- An owed cancellation charge is applied to one booking only (API)

Sensitive:
- No card or UPI details are stored, only the Razorpay ids.
- The Razorpay keys and the webhook secret stay on the server.
- Every payment, webhook event and config change is audit logged with old and new values.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Payment failed | "Payment failed. Your booking is saved; pay from My Bookings." |
| Not payable yet | "You can pay once the trip is completed." |
| Already paid | "This booking is already paid." |
| Estimate failed | "Couldn't estimate the fare. Try again." |
| Unpaid booking blocks a new request | "Please pay your completed trip before booking again." |
| Config errors | See pricing-config |

## 6. Rules

Must:
1. One fare service on the server for the estimate and the final fare.
2. An estimate on the booking form, and the final fare with a full breakdown when the trip is `completed`.
3. Pay a completed booking through Razorpay (all methods), from the booking or My Bookings.
4. The payment status set only by the verified Razorpay webhook. A failed payment can be retried.
5. Every amount and rule read from the pricing config, which only Super Admin edits (versioned, with a reason).
6. A booking keeps the config version live when the driver accepted.
7. Every payment, webhook event and config change is audit logged.

Must not:
1. A fare or total calculated, or accepted, from the browser or app.
2. Hard-coded amounts, rates or tax.
3. Changing a payment's status from the checkout result.
4. Storing card or UPI details.
5. The driver seeing the customer's charges or payment details.
6. A new config version changing an existing booking.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | The customer fills the booking form | An estimated fare shows, with its lines |
| 2 | The estimate fails | "Couldn't estimate the fare. Try again." |
| 3 | The trip is `completed` | The server saves the final fare lines and total, rounded to the rupee |
| 4 | The customer has an owed cancellation charge | It is added to this fare once |
| 5 | A late-start charge exists | It appears as a line in the breakdown |
| 6 | The customer taps Pay on a `completed` booking | A Razorpay order is created, and every method is offered |
| 7 | Pay tapped twice | One payment is created |
| 8 | The checkout says success, but no webhook has arrived | The status stays unpaid until the webhook |
| 9 | A verified webhook arrives | The booking is marked paid, and the event is saved |
| 10 | The same webhook event arrives twice | It is applied once |
| 11 | A webhook with a wrong signature | Rejected and logged |
| 12 | Payment fails | "Payment failed. Your booking is saved; pay from My Bookings." |
| 13 | Pay on a booking that is not `completed` | "You can pay once the trip is completed." |
| 14 | Pay on a booking that is already paid | "This booking is already paid." |
| 15 | Super Admin saves the pricing config | A new version is created with a reason, and existing bookings keep their version |
| 16 | Admin tries to save the config | Not allowed (403) |
| 16a | A 10 km, 30 min trip at the default config | Fare ₹240, GST ₹43.20, total ₹283 |
| 16b | A customer's unpaid completed booking is older than 48 hours | "Please pay your completed trip before booking again." |
| 17 | A driver opens the booking | Sees the fare but not the customer's charges |
| 18 | The page opens at 360 px, keyboard only | Every control works |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Confirm GST (18% assumed, shown as its own line). See pricing-config question 2 | 2026-12-14 |
| 2 | Night charge: 25% from 22:00 to 06:00 is assumed. Confirm | 2026-12-14 |
| 3 | The fare, minimum and other values are rough defaults in pricing-config. The business confirms them | 2026-12-14 |
| 4 | Who is notified about payments (success, failure, the final fare ready), and by which channel? | 2026-12-14 |
| 5 | What is the Google Maps cost control for the estimate (caching, budget alert)? | 2026-12-14 |
| 6 | Support has no access to the config screen (decided). Confirm | 2026-12-14 |
| 7 | Payment is due after `completed`. A new request is blocked after 48 hours unpaid (`payment.block_new_booking_after_hours`). Confirm | 2026-12-14 |
| 8 | Is an invoice or receipt needed, and what is its format (GST invoice)? | 2026-12-14 |

Claude recommendations (not requirements until accepted):
- Keep this spec in step with `waiting-charges`, `booking-cancellation-refund`, `trip-tracking` and `my-bookings`.
- Cache an estimate for the same route for a few minutes, and set a monthly Google Maps budget alert.
- Show the estimate as "about" and the final fare as exact.
- Send a receipt as an in-app message when a payment succeeds.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-14 | First spec from /feature guided questions |
| 1.1.0 | 2026-12-14 | Config moved to the shared pricing-config spec. Super Admin only edits. Fare formula, shares, credits, unpaid block, default values |

Original description: [booking-payment-source.md](booking-payment-source.md)
