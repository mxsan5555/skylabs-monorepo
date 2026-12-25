---
screen: Active trip (driver)
area: driver
spec: ../../customer/trip-tracking/trip-tracking.md
status: Draft
updated: 2026-12-21
---

# Active trip (driver)

One screen, one big button that changes with the status. The driver moves the trip forward one step at a time: `accepted`, `on the way`, `arrived`, `started`, `in progress`, `completed`. A status change from the wrong state is refused. Only this driver sends location.

| Users | Driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow, overflow menu | "Trip with Rohan" / menu: "Get help", "Cancel trip" |
| 2 | Map | Map area, 50% of the screen, route, pickup or drop pin | Live location |
| 3 | Bottom sheet | Standard bottom sheet, drag handle | See below |
| 3a | Status | Badge and headline | "Go to pickup" / "Baner, 2.1 km, 8 min" |
| 3b | Customer | List item, photo, first name, call icon button (masked) | "Rohan" |
| 3c | Waiting | Card, shown from `arrived`: timer and note | "Waiting 2:10. Free for 5 min" |
| 3d | OTP | 4 outlined single-digit fields, shown at `arrived` | "Ask Rohan for the code" |
| 3e | Main action | Filled button, full width | Label by status, see below |

### Main action by status

| Status now | Button | Result |
|---|---|---|
| `accepted` | "Start driving to pickup" | `on the way` |
| `on the way` | "I've arrived" (enabled only inside the pickup radius) | `arrived`, OTP fields unlock |
| `arrived` | "Verify code and start trip" | `started` |
| `started`, `in progress` | "End trip" (confirm dialog) | `completed` |

## States

| State | Show |
|---|---|
| Outside pickup radius | "I've arrived" disabled, line "Move closer to the pin" |
| Wrong OTP | Fields in error state, "That code is not right. {n} tries left" |
| Customer moved the pin | Snackbar "Pickup moved to {place}" |
| Late start penalty | Notice card on `tertiaryContainer`: "Late start: ₹ {amount} penalty" (driver only) |
| Customer cancelled | Dialog "Booking cancelled by the customer", button "Back to home" |
| Offline | Offline banner. Location queues and sends when back |
| Completed | Moves to the trip summary in [job-detail.md](./job-detail.md) |

## From and to

| From | To |
|---|---|
| [incoming-request.md](./incoming-request.md), [home.md](./home.md) | This screen |
| "End trip" | [job-detail.md](./job-detail.md) |
| Cancel trip | Dialog with the cancel rule ([booking-cancellation-refund](../../customer/booking-cancellation-refund/booking-cancellation-refund.md)), then [home.md](./home.md) |

## Stitch prompt

```
Screen: Driver active trip, status "arrived". Small top app bar with back arrow, title "Trip with Rohan", overflow menu.
Top 45%: map with route and a pickup pin.
A Material 3 standard bottom sheet with drag handle: a small badge "Arrived" and headline "Ask Rohan for the code".
A list item with photo 40dp, "Rohan" and a call icon button.
A card (#ECEEF4) "Waiting 2:10. Free for 5 min".
Four outlined single-digit fields for the code.
A full-width filled button "Verify code and start trip" (#33618D). No bottom navigation bar.
```
