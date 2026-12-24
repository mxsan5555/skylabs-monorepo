---
screen: Driver arriving
area: customer
spec: ../../customer/trip-tracking/trip-tracking.md
status: Draft
updated: 2026-12-21
---

# Driver arriving

Status `on the way`. The driver is driving to the pickup. The customer sees the ETA, the driver's live location and the OTP to share at the pickup.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Suresh is on the way" |
| 2 | Map | Map area, 55% of the screen, driver marker and pickup pin | Live location |
| 3 | Bottom sheet | Standard bottom sheet, drag handle, over the map | See below |
| 3a | ETA | Headline, progress bar | "Arriving in 8 min" / "2.1 km away" |
| 3b | OTP | Card on `surfaceContainer` | "Your code: 4 8 2 9" |
| 3c | Driver | List item, photo, name, vehicle number, call icon button | "Suresh K, MH 12 AB 1234" |
| 3d | Actions | Tonal button and text button | "Meet here" (opens a sheet to move the pickup pin) and "Cancel booking" |

Live location is visible only to the 2 people on the booking. The pickup pin can move a limited number of times ([trip-tracking](../../customer/trip-tracking/trip-tracking.md)).

## States

| State | Show |
|---|---|
| On the way | As above |
| Location stale | Small line "Last seen 2 min ago" under the ETA |
| Driver reached pickup | Moves to [booking-waiting.md](./booking-waiting.md) |
| Offline | Offline banner, last ETA stays |
| Cancel tapped | [cancel-booking.md](./cancel-booking.md) |

## From and to

| From | To |
|---|---|
| [booking-accepted.md](./booking-accepted.md) | This screen |
| Driver reached | [booking-waiting.md](./booking-waiting.md) |
| Cancel | [cancel-booking.md](./cancel-booking.md) |

## Stitch prompt

```
Screen: Driver is on the way. Small top app bar with back arrow, title "Suresh is on the way".
Top 55%: a map with a car marker and a pickup pin, a faint route line.
Over the map a standard Material 3 bottom sheet with a drag handle: headline "Arriving in 8 min",
a linear progress bar (#33618D) and a line "2.1 km away".
A card (#ECEEF4) "Your code: 4 8 2 9". A list item with photo 40dp, "Suresh K, MH 12 AB 1234" and a call icon button.
Two buttons side by side: tonal "Meet here" and text "Cancel booking". No filled button.
```
