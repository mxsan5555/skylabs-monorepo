---
feature: Cancellation charges and refunds
slug: booking-cancellation-refund
page: Customer (../customer.md, v1.8.0)
status: Specified
version: 1.2.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Cancellation charges and refunds

The customer or the driver can cancel a booking. The server decides the charge or penalty from the status, the time to the pickup and the pricing config ([pricing-config](../../pricing-config/pricing-config.md), edited by Super Admin only). A customer's charge is added to the next trip. A driver's penalty becomes a credit on the customer's next trip. A cash refund goes only to a customer who already paid, and a person (Admin or Super Admin) sends it.

| Where | `/bookings/:bookingId` (Cancel booking), Admin refunds list |
|---|---|
| Users | Customer, Driver (cancel own). Admin, Super Admin (view, send refunds). Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, with one new action: Admin and Super Admin send refunds (`roles.md` is not changed here).

| Role | Can do | Notes |
|---|---|---|
| Customer | Cancel own booking. See the cancellation and own charge or refund | Never sees the driver's penalty |
| Driver | Cancel own booking. See the cancellation and own penalty | Never sees the customer's charge or refund |
| Admin | View cancellations, charges and refunds. Send refunds up to `refund.admin_limit_paise` | Cannot change or reverse a saved charge. Cannot edit the config |
| Super Admin | Same as Admin, with no refund limit. Edit the amounts in the pricing config. Reverse a disputed charge with an offsetting line | Cannot edit a saved charge |
| Support | View cancellations, charges and refunds | Read only |
| Others | ❌ | |

Visibility: both parties see the cancellation. The amounts are visible only to the person charged, Admin, Super Admin and Support.

Notifications:

| Event | To | Channel |
|---|---|---|
| Booking cancelled | The other party, without amounts | In-app |
| Refund sent, penalty applied | Open question 3 | Open question 3 |

## 2. Flow

1. The customer or driver taps "Cancel booking". A confirmation states the rule in plain words. The customer sees only their own charge.
2. **Customer cancels** (first matching row wins). Defaults are in pricing-config:

   | Case | Charge key | Default |
   |---|---|---|
   | Booking is `pending` | none | Free |
   | **Driver at fault** (see 2a rule 1) | none, and the driver is penalised | Free |
   | Grace: within `cancel.customer.grace_minutes_after_accept` of the accept, the driver not yet `on the way`, the pickup more than `cancel.customer.grace_min_hours_to_pickup` away, and fewer than `abuse.customer.grace_cancels_per_30d` grace cancels in 30 days | none | Free (5 min, 2 h, 2 per 30 days) |
   | More than `cancel.customer.free_hours_before_pickup` before the pickup | none | Free (24 h) |
   | Accepted, driver not yet `on the way` (or `on the way` with less than `cancel.on_the_way_min_progress_m` real progress) | `cancel.customer.accepted_paise` | ₹50 |
   | Driver is `on the way` with real progress | `cancel.customer.on_the_way_paise` | ₹100 |
   | After `reached_at` or `arrived`, and the driver reached no earlier than `cancel.early_arrival_buffer_minutes` before the pickup time | `cancel.customer.after_reached_paise` | ₹150 |

   A charge is saved as a line and added to the customer's next trip fare. `cancel.customer.driver_share_bps` (70%) of it is the driver's share, the rest is the platform's.
3. **Driver cancels:** a penalty, `cancel.driver.before_reached_paise` (₹50) before reaching the pickup, or `cancel.driver.after_reached_paise` (₹100) after. The penalty grows with repeat cancels (2a rule 6). `cancel.driver.customer_credit_bps` (100%) of it is credited to the customer as a negative line on the next trip fare, within the credit limits in 2a rule 8. The driver's penalty is recorded as owed by the driver.
3a. **Customer no-show (driver side):** if the customer never comes, the driver cannot just cancel for the customer's fee. The "Customer didn't show" button unlocks only when all of these are true: `reached_at` is set, the free waiting minutes plus `cancel.driver.no_show_extra_wait_minutes` (5) have passed, the driver's last location is still inside the pickup radius, and the driver tapped "Call customer" at least once. The booking is then `cancelled` with the reason `customer_no_show`, the customer pays the after-reached charge, and the driver has no penalty. A plain driver cancel before that unlock is a normal driver cancel with the penalty.
4. The status becomes `cancelled`. The other party is told, without amounts.
5. **Charge unpaid:** if the customer takes no trip within `owed.write_off_days` (90), the owed charge is written off. A credit that is never used stays on the account.
6. **Cash refund:** the customer is postpaid, so a cancellation never needs a cash refund. A refund exists only when the customer already paid, for these reasons:

   | Reason | Suggested amount | Limit |
   |---|---|---|
   | Duplicate payment | `refund.duplicate_payment_bps` (100%) of the duplicate | The duplicate |
   | Overcharge | `refund.overcharge_bps` (100%) of the excess | The excess |
   | Service issue (goodwill) | Up to `refund.service_issue_max_bps` (50%) | 50% of the fare paid |

   The refund shows in the Admin refunds list with the reason and the suggested amount. Admin can send up to `refund.admin_limit_paise` (₹500). Above that, only Super Admin can. The sender can lower the suggested amount, never raise it above the limit. Misuse controls are in 2a rule 9.

### 2a. Abuse protection

The server decides every case from recorded facts (events, times, locations), never from what a person claims or from the phone's clock.

1. **Driver at fault, customer cancels free.** The driver is more than `cancel.customer.driver_late_free_minutes` (10) past the pickup time and has not reached the pickup, or the driver is `on the way` but has made no real progress for `cancel.driver_stalled_minutes` (10). The driver pays the late-start penalty for the minutes so far ([waiting-charges](../waiting-charges/waiting-charges.md)), and it counts as a driver strike.
2. **Real progress, not a tap.** "On the way" only counts for the ₹100 charge when the driver has moved at least `cancel.on_the_way_min_progress_m` (500 m) since `depart`. A driver cannot raise the customer's charge by tapping "on the way" and staying put.
3. **Early arrival does not cost the customer.** The after-reached charge applies only if `reached_at` is no earlier than `cancel.early_arrival_buffer_minutes` (10) before the pickup time. The free waiting minutes also run from the later of `reached_at` and the pickup time.
4. **Grace is limited.** It ends the moment the driver is `on the way`, needs the pickup to be more than 2 hours away, and is allowed `abuse.customer.grace_cancels_per_30d` (2) times in 30 days.
5. **Owed charges are collected, not forgotten.** An owed charge up to `owed.block_above_paise` (₹150) is added to the next trip. Above that, or after `abuse.customer.late_cancels_before_block` (3) charged cancels in 30 days, the customer must pay the owed amount through Razorpay before sending a new request. A customer can also have at most `abuse.customer.max_open_bookings` (3) open bookings.
6. **Driver repeat cancels cost more.** From the `abuse.driver.repeat_after` (3rd) driver cancel in 30 days the penalty is multiplied by `abuse.driver.repeat_multiplier_bps` (2x). At `abuse.driver.suspend_after` (5), the driver cannot accept new bookings for `abuse.driver.suspend_hours` (72) and an Admin reviews. Cancels with the customer at fault do not count.
7. **No fake meet-ups.** The "I've arrived" check needs a good GPS fix inside the radius. Mock-location apps, a speed above a believable limit, and location jumps are rejected and flagged. The pickup time cannot be edited after the request. Cancel and rebook is the only way to change it.
8. **Credit limits.** A customer credit is applied to at most `credit.max_share_of_fare_bps` (50%) of one fare, expires after `credit.expiry_days` (90), is never paid out as cash, and a customer gets at most `abuse.credit_cap_30d_paise` (₹300) of credits in 30 days.
9. **Refund controls.** A refund is for a paid booking only, one refund per booking and reason, and the total never exceeds what was paid. Goodwill refunds: at most `abuse.goodwill_refunds_per_90d` (2) per customer in 90 days. The money goes back to the original Razorpay payment method only, and the reference is the Razorpay refund id. A refund an Admin raised by hand must be sent by a different Admin or a Super Admin (two-person rule).
10. **Review flags, no automatic punishment.** The server adds a booking to the Admin review queue when: the same customer and driver pair has `abuse.pair_cancels_30d` (2) or more cancels in 30 days (collusion), a cancel after `reached_at` is followed by the driver travelling more than `abuse.offplatform_km` (1 km) in `abuse.offplatform_watch_minutes` (10) minutes (a possible off-app ride), a driver's cancel rate is above 30% of the last 10 bookings, or a location check failed.
11. **Disputes.** Within `dispute.window_days` (7) the customer or driver can dispute a charge or penalty with a reason. Admin sees the evidence (times, status events, the location trail, call taps). A saved charge is never edited. Only Super Admin can reverse one, by adding an offsetting line with a reason.
12. **Rate limit.** `cancel.rate_limit_per_hour` (10) cancel calls per user per hour.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| What cancelling now would cost (the customer's own charge only) | GET | `/bookings/:bookingId/cancel-preview` (new) |
| Cancel (idempotency key, reason) | POST | `/bookings/:bookingId/cancel` |
| Booking with cancellation and own charge or refund | GET | `/bookings/:bookingId` |
| Refunds waiting to be sent (Admin, Super Admin) | GET | `/refunds?status=due` (new) |
| Mark a refund as sent (amount, Razorpay refund id, note) | POST | `/refunds/:refundId/sent` (new) |
| Driver reports a customer no-show (server checks the unlock rules) | POST | `/bookings/:bookingId/no-show` (new) |
| Dispute a charge or penalty (reason) | POST | `/bookings/:bookingId/disputes` (new) |
| Reverse a charge with an offsetting line (Super Admin) | POST | `/disputes/:disputeId/reverse` (new) |
| Review queue of flagged bookings (Admin, Super Admin) | GET | `/review-flags` (new) |
| Pay owed charges before a new request | POST | `/customers/me/owed/payments` (new) |

Behaviour:
- Route is the page route as-is, with the confirmation on the booking page.
- Cancelling is allowed from `pending` to `in progress`. A cancel on a `completed` or `cancelled` booking returns 409.
- The server decides the charge from the status, the time to the pickup and the pricing config version. The client never sends an amount.
- A customer charge becomes a line on the customer's next trip fare. That is added by the server ([booking-payment](../booking-payment/booking-payment.md)).
- The cancel is idempotent. The button is disabled while sending. Timeout after 15 seconds.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

| Item | Rule |
|---|---|
| Cancel | Booking, who cancelled, status at that time, time, reason (max 300), pickup time at that moment |
| Customer charge | Type `cancel_customer_accepted`, `cancel_customer_on_the_way` or `cancel_customer_after_reached`. Saved with `driver_share_paise` and `platform_share_paise`. Added to the next trip fare |
| Driver penalty | Type `cancel_driver_before_reached` or `cancel_driver_after_reached`. Owed by the driver |
| Customer credit | A negative line, type `cancel_driver_credit`, created from a driver penalty. Applied once to the customer's next fare |
| Unpaid charge | Stays on the customer's account as owed until a next trip applies it, or until `owed.write_off_days` |
| Refund | Booking, customer, reason (`duplicate_payment`, `overcharge`, `service_issue`), suggested amount, amount sent, status (`due`, `sent`), sent by, sent at, reference, note |
| Pricing config keys | All `cancel.*`, `owed.*` and `refund.*` keys. Defaults and limits: [pricing-config](../../pricing-config/pricing-config.md). The config version live at accept time is used |

Tables: `booking_charges` (new, with `owed`, `applied_to_booking_id`, the two share columns and `reverses_charge_id`), `refunds` (new, with `raised_by` and the Razorpay refund id), `review_flags` (new: booking, type `collusion`, `off_platform`, `driver_cancel_rate`, `location`, `dispute`, reason, status, resolved by), `pricing_config` (read only here), `booking_events`, `AuditLog`. `Booking` gets `cancelled_by`, `cancelled_at`, the reason code (`customer_cancel`, `driver_cancel`, `driver_at_fault`, `customer_no_show`) and the reason text.

Validation (Both = app + API, API = server only):
- Reason max 300 (Both)
- Cancel only from `pending` to `in progress` (API)
- All amounts calculated on the server from the config (API)
- One cancellation per booking, one charge line per type (API)
- Only Admin and Super Admin can mark a refund sent, once per refund. Admin only up to `refund.admin_limit_paise` (API)
- A refund amount can't exceed the paid amount for its reason, and a refund exists only for a paid booking (API)

Sensitive: each charge or penalty is visible only to the person charged, Admin, Super Admin and Support. Cancellations, charges, penalties and refunds are audit logged with old and new values.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Already completed or cancelled | "This booking can't be cancelled now." |
| Cancel failed | "Couldn't cancel. Try again." |
| Booking not found or not yours | "Booking not found." |
| Refund already sent | "This refund is already marked as sent." |
| Owed charge blocks a new request | "Please pay your pending cancellation charge to book again." |
| Too many open bookings | "You have too many open bookings. Finish or cancel one first." |
| No-show not yet allowed | "You can report a no-show after {minutes} more minutes at the pickup." |
| Dispute window closed | "The dispute period for this charge has ended." |
| Sent by the same person who raised it | "Another admin must send this refund." |
| Goodwill refund limit reached | "This customer has reached the goodwill refund limit." |
| Too many cancels | "Too many requests. Try again later." |
| Refund above the Admin limit | "Only a Super Admin can send a refund this large." |
| Refund above the allowed amount | "The refund can't be more than {amount}." |
| Not allowed (refund) | "You don't have access to this page." |

## 6. Rules

Must:
1. A "Cancel booking" action for the customer and the driver, from `pending` to `in progress`, with a confirmation that states the rule in plain words.
2. Customer cancellation: free while `pending`, in the grace minutes after accept, or more than the free hours before the pickup. Otherwise a 3-level charge (accepted, on the way, after reached), added to the next trip.
3. Driver cancellation: a penalty (before or after reaching the pickup), credited to the customer's next trip by the config percentage.
4. All amounts, percentages and windows come from the pricing config, edited by Super Admin only. The server calculates every amount.
4a. A cash refund only for a customer who already paid, with a reason and a suggested amount. Admin up to the limit, Super Admin above it.
5. Both parties see the cancellation, but never each other's charge, penalty or refund.
6. Admin and Super Admin see the refunds that are due and mark them as sent.
7. Every cancellation, charge, penalty and refund is audit logged.

Must not:
1. Hard-coded amounts or the 24 hour window.
2. The customer's charge or refund shown to the driver, or the driver's penalty shown to the customer.
3. A cancellation or charge changed by the client, Support, or Admin after it is saved.
4. Taking money from the saved bank or UPI at cancellation (the charge is added to the next trip).
5. Cancelling a `completed` or already `cancelled` booking.
6. Auto re-assigning the booking to another driver.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | The customer cancels more than 24 hours before the pickup | Free, and the booking is `cancelled` |
| 2 | The customer cancels while the booking is `pending` | Free |
| 3 | The customer cancels within 24 hours of the pickup, after the grace period, driver not yet `on the way` | A ₹50 line is saved and added to the next trip fare |
| 3a | The same, with the driver `on the way` | A ₹100 line (₹70 driver share, ₹30 platform) |
| 3b | The customer cancels 2 minutes after the driver accepts | Free |
| 4 | The customer cancels after `reached_at` or `arrived` | A ₹150 line |
| 5 | The customer has no next trip for 90 days | The charge is written off |
| 6 | The driver cancels after reaching the pickup | A ₹100 penalty is saved, the customer gets a ₹100 credit on the next trip, and is told of the cancellation without the amount |
| 6a | Super Admin changes `cancel.customer.on_the_way_paise` | Bookings accepted later use it. Existing bookings keep their version |
| 6b | Admin tries to change a cancellation amount | Not allowed |
| 6c | A duplicate payment of ₹283 is reported | A refund is due for ₹283, Admin can send it |
| 6d | A refund of ₹800 is due, Admin tries to send it | "Only a Super Admin can send a refund this large." |
| 7a | The driver is 15 minutes past the pickup time and has not reached it, and the customer cancels | Free. The driver gets a late-start penalty and a strike |
| 7b | The driver taps "on the way" and stays put, then the customer cancels | The ₹50 charge applies, not ₹100 |
| 7c | The driver reached 40 minutes before the pickup time, and the customer cancels | No after-reached charge. The ₹100 or ₹50 rule applies |
| 7d | A customer cancels within the grace time for the 3rd time in 30 days | The ₹50 charge applies |
| 7e | A customer owes more than ₹150, or has 3 charged cancels in 30 days | A new request is blocked until the owed amount is paid |
| 7f | A customer has 3 open bookings and sends a 4th | "You have too many open bookings. Finish or cancel one first." |
| 7g | A driver taps "Customer didn't show" 3 minutes after reaching | Blocked. "You can report a no-show after 7 more minutes at the pickup." |
| 7h | The same, after 10 minutes at the pickup, inside the radius, with a call tapped | Booking `cancelled` as `customer_no_show`. The customer pays ₹150. No driver penalty |
| 7i | A driver's 3rd cancel in 30 days | The penalty is doubled |
| 7j | A driver's 5th cancel in 30 days | The driver cannot accept new bookings for 72 hours, and an Admin review is raised |
| 7k | The same customer and driver cancel 2 times in 30 days | A collusion flag in the review queue |
| 7l | After a cancel following `reached_at`, the driver travels 3 km within 10 minutes | An off-platform flag in the review queue |
| 7m | A credit is applied to a ₹200 fare | At most ₹100 of it is used. The rest stays |
| 7n | An Admin raised a refund and tries to send it | "Another admin must send this refund." |
| 7o | A customer asks for a 3rd goodwill refund in 90 days | "This customer has reached the goodwill refund limit." |
| 7p | A customer disputes a charge after 8 days | "The dispute period for this charge has ended." |
| 7q | Super Admin reverses a disputed charge | An offsetting line is added with a reason. The original line stays |
| 7r | A cancel call is sent 11 times in an hour | "Too many requests. Try again later." |
| 7 | A customer opens the booking | Sees the cancellation and own charge, never the driver's penalty |
| 8 | A driver opens the booking | Sees the cancellation and own penalty, never the customer's charge or refund |
| 9 | Cancel tapped twice | One cancellation is recorded |
| 10 | Cancelling a `completed` or `cancelled` booking | "This booking can't be cancelled now." |
| 11 | The pricing config amounts change after the booking is accepted | The booking keeps the version it was accepted with |
| 12 | Admin or Super Admin opens the refunds due | Sees the list and marks a refund as sent with a reference |
| 13 | The same refund marked sent twice | "This refund is already marked as sent." |
| 14 | Support opens a cancelled booking | Read only, with no refund action |
| 15 | The confirmation before cancelling | Shows the rule in plain words and the customer's own charge only |
| 16 | The page opens at 360 px, keyboard only | Every control works |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | The amounts are rough defaults in pricing-config (₹50, ₹100, ₹150, driver ₹50 and ₹100). The business confirms them | 2026-12-14 |
| 2 | Decided: a refund exists only for a customer who already paid (duplicate, overcharge, goodwill). Confirm | 2026-12-14 |
| 3 | Who is notified when a refund is marked as sent or a penalty applies, and by which channel? | 2026-12-14 |
| 4 | Assumed: written off after 90 days (`owed.write_off_days`). Confirm | 2026-12-14 |
| 5 | How is a driver's penalty recovered: deducted from payouts (needs the driver's bank details), and when? The penalty is recorded as owed by the driver for now | 2026-12-14 |
| 6 | Can a customer or driver cancel after `started`? The driver's cases are decided later, and the page's running-trip rule is removed until then | 2026-12-14 |
| 7 | Does GST apply to cancellation charges? (page open question 1) | 2026-12-14 |
| 8 | Changed: only Super Admin can reverse a charge, by an offsetting line, after a dispute. Confirm | 2026-12-14 |
| 9 | Are the abuse limits right (3 driver cancels to a 2x penalty, 5 to a 72 hour block, 3 open bookings, ₹150 owed block)? All are config values | 2026-12-14 |
| 10 | Refunds go to the original Razorpay payment method only. This replaces "sent outside the app". Confirm | 2026-12-14 |
| 11 | Do repeat customer late cancels need a stronger step, such as a prepayment hold or a temporary ban? | 2026-12-14 |
| 12 | Residual risk: a person can open a new account to avoid owed charges. Phone and email verification limit it. Is a device check needed? | 2026-12-14 |

Claude recommendations (not requirements until accepted):
- Keep this spec in step with `booking-payment` (the next trip fare and refunds), `waiting-charges` and `trip-tracking` (the statuses).
- Show the customer a clear cancellation policy before they confirm a booking.
- Add a reason list (for example "Change of plans", "Driver late") so disputes are easier to review.
- Notify the customer when a refund is sent.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-14 | First spec from /feature guided questions |
| 1.1.0 | 2026-12-14 | 3-level customer charge, driver penalty with customer credit, refund reasons and Admin limit, default INR values from pricing-config, Super Admin only edits amounts |
| 1.2.0 | 2026-12-14 | Abuse protection: driver at fault, real progress, early arrival, grace limits, owed collection, no-show unlock, driver strikes, credit limits, refund controls, review flags, disputes, rate limit |

Original description: [booking-cancellation-refund-source.md](booking-cancellation-refund-source.md)
