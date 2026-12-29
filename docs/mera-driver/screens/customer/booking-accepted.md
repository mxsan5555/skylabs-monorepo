---
screen: Driver accepted
area: customer
spec: ../../customer/trip-tracking/trip-tracking.md
status: Draft
updated: 2026-12-21
---

# Driver accepted

Status `accepted`. The booking is confirmed and the driver is locked for this customer. The customer sees the trip OTP, which they tell the driver at the pickup. The driver has not started driving yet.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Booking confirmed" |
| 2 | Confirmation | Card on `primaryContainer`, check icon, headline, body | "Suresh accepted" / "Mon 22 Dec, 9:00 AM" |
| 3 | OTP | Card on `surfaceContainer`, label, 4 large digits | "Share this code with Suresh at pickup" / "4 8 2 9" |
| 4 | Driver | List item, photo, name, rating, trailing "Call" icon button (masked number through the app) | "Suresh K, 4.7" |
| 5 | Trip | Card with 3 list items | Pickup, drop, vehicle |
| 6 | Fare | List item | "Estimated ₹ {fare}" with supporting text "Pay after the trip" |
| 7 | Action | Outlined button, full width | "Cancel booking" |

The OTP is the only element in `primary` colour on this screen, besides the check icon, because it is the one thing the customer must remember.

## States

| State | Show |
|---|---|
| Accepted, driver not started | As above |
| Driver starts driving | Moves to [booking-arriving.md](./booking-arriving.md) |
| Scheduled for later | Block 2 line reads "Starts in 2 days", OTP still visible |
| Cancel tapped | Opens [cancel-booking.md](./cancel-booking.md) |

## From and to

| From | To |
|---|---|
| [booking-awaiting.md](./booking-awaiting.md) | This screen |
| Driver starts driving | [booking-arriving.md](./booking-arriving.md) |
| Cancel | [cancel-booking.md](./cancel-booking.md) |

## Stitch prompt

```
Screen: Booking confirmed. Small top app bar with back arrow, title "Booking confirmed".
A card on #D0E4FF with a check icon, headline "Suresh accepted", body "Mon 22 Dec, 9:00 AM".
A card (#ECEEF4) with label "Share this code with Suresh at pickup" and four large digits "4 8 2 9" in #33618D.
A list item with photo 40dp, "Suresh K, 4.7" and a trailing call icon button.
A card with 3 list items and leading icons: pickup "Home, Baner", drop "Hinjewadi", vehicle "Sedan, Manual".
A list item "Estimated ₹ 1,200" with supporting text "Pay after the trip".
Bottom: one full-width outlined button "Cancel booking". No filled button.
```
