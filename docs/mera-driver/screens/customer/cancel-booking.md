---
screen: Cancel booking
area: customer
spec: ../../customer/booking-cancellation-refund/booking-cancellation-refund.md
status: Draft
updated: 2026-12-21
---

# Cancel booking

A bottom sheet that states the cancellation rule in plain words before the customer confirms. The customer sees only their own charge, never the driver's penalty. Charges come from [pricing-config](../../pricing-config/pricing-config.md). A charge is added to the next trip. A refund, if due, shows as a status line.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Sheet | Modal bottom sheet, drag handle | Over the booking screen |
| 2 | Title | Headline small | "Cancel this booking?" |
| 3 | Charge notice | Card, one of 3 tones | Free: `surfaceContainer`, "No charge. The driver has not started yet". Fee: `tertiaryContainer`, "A fee of ₹ {fee} will be added to your next trip". Refund: `primaryContainer`, "₹ {amount} will be refunded" |
| 4 | Reason | Radio list items (4) | "Change of plans", "Booked by mistake", "Driver is late", "Other" |
| 5 | Actions | Filled button and text button | "Cancel booking" (the one filled button, uses `error` colour pair) and "Keep booking" |

The rule line states the time window in words, for example "Free until 30 minutes before pickup". Never show a rule that does not apply to this booking.

## States

| State | Show |
|---|---|
| Free cancel | Notice tone "no charge" |
| Charged cancel | Notice tone "fee", fee amount from the server |
| Driver on the way or arrived | Notice names the status rule |
| Cancelling | Button progress indicator |
| Cancelled | Snackbar "Booking cancelled", go to [my-bookings.md](./my-bookings.md), Cancelled tab |
| Already moved on (409) | Snackbar "This trip has already moved on. Reload to see the latest." |

## From and to

| From | To |
|---|---|
| [booking-awaiting.md](./booking-awaiting.md), [booking-accepted.md](./booking-accepted.md), [booking-arriving.md](./booking-arriving.md), [booking-waiting.md](./booking-waiting.md) | This sheet |
| Cancelled | [my-bookings.md](./my-bookings.md) |
| "Keep booking" | Back to the booking screen |

## Stitch prompt

```
Screen: Cancel booking confirmation as a Material 3 modal bottom sheet over a dimmed booking screen.
Drag handle, title "Cancel this booking?".
A card on #F1DAFF with text "A fee of ₹ 100 will be added to your next trip" and a small line "Free until 30 minutes before pickup".
Four radio list items: Change of plans, Booked by mistake, Driver is late, Other.
Two buttons stacked: a full-width filled button "Cancel booking" in error red #BA1A1A with white text,
and a full-width text button "Keep booking".
```
