---
screen: Driver waiting at pickup
area: customer
spec: ../../customer/waiting-charges/waiting-charges.md
status: Draft
updated: 2026-12-21
---

# Driver waiting at pickup

Status `arrived`. The server confirmed the driver is inside the pickup radius. A timer shows the free minutes counting down. After the free minutes (5 by default, set in [pricing-config](../../pricing-config/pricing-config.md)) a per-minute waiting charge applies. The customer gives the OTP to start the trip.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Suresh has arrived" |
| 2 | Arrived | Card on `primaryContainer`, headline, body | "Suresh is at your pickup" / "Share your code to start" |
| 3 | OTP | Card on `surfaceContainer`, 4 large digits in `primary` | "4 8 2 9" |
| 4 | Wait timer | Card with circular progress and time, one line | "Free waiting: 3:20 left" |
| 5 | Charge note | Body small, `onSurfaceVariant` | "After that, ₹ {rate} per minute is added to your fare" |
| 6 | Driver | List item, photo, name, vehicle number, call icon button | "Suresh K, MH 12 AB 1234" |
| 7 | Action | Text button | "Cancel booking" |

## States

| State | Show |
|---|---|
| Free time running | Timer counts down, card on `surfaceContainer` |
| Charge running | Timer card changes to `tertiaryContainer` (a notice, not an error). Text "Waiting charge: ₹ {amount} so far, ₹ {rate} per minute" |
| Trip started | Moves to [trip-in-progress.md](./trip-in-progress.md) |
| Cancel tapped | [cancel-booking.md](./cancel-booking.md), with the cancel rule for `arrived` |

Waiting minutes are rounded up. The final amount shows in the breakdown on [trip-complete.md](./trip-complete.md).

## From and to

| From | To |
|---|---|
| [booking-arriving.md](./booking-arriving.md) | This screen |
| Driver starts the trip | [trip-in-progress.md](./trip-in-progress.md) |
| Cancel | [cancel-booking.md](./cancel-booking.md) |

## Stitch prompt

```
Screen: Driver has arrived. Small top app bar with back arrow, title "Suresh has arrived".
A card on #D0E4FF with headline "Suresh is at your pickup" and body "Share your code to start".
A card (#ECEEF4) with four large digits "4 8 2 9" in #33618D.
A card with a circular progress indicator and "Free waiting: 3:20 left", under it a small grey line
"After that, ₹ 3 per minute is added to your fare".
A list item with photo 40dp, "Suresh K, MH 12 AB 1234" and a call icon button.
A text button "Cancel booking" at the bottom. No filled button.
```
