---
screen: Trip in progress
area: customer
spec: ../../customer/trip-tracking/trip-tracking.md
status: Draft
updated: 2026-12-21
---

# Trip in progress

Statuses `started` and `in progress`. The customer follows the trip on the map. The screen is calm, with no actions that can cost money.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small | "Trip in progress" |
| 2 | Map | Map area, 60% of the screen, route line, car marker, drop pin | Live location |
| 3 | Bottom sheet | Standard bottom sheet, drag handle | See below |
| 3a | Progress | Headline, linear progress | "12 min to drop" / "6.4 km left" |
| 3b | Driver | List item, photo, name, call icon button | "Suresh K" |
| 3c | Trip | Two list items | "To: Hinjewadi Phase 2", "Started 9:12 AM" |
| 3d | Safety | Tonal button | "Share trip" and "Get help" as two buttons in a row |

## States

| State | Show |
|---|---|
| Started | As above |
| Location stale | "Last seen 1 min ago" under the progress line |
| Trip ended | Moves to [trip-complete.md](./trip-complete.md) |
| Offline | Offline banner, map keeps the last position |

## From and to

| From | To |
|---|---|
| [booking-waiting.md](./booking-waiting.md) | This screen |
| Driver ends the trip | [trip-complete.md](./trip-complete.md) |
| "Get help" | [support.md](./support.md) |

## Stitch prompt

```
Screen: Trip in progress. Small top app bar titled "Trip in progress", no back arrow.
Top 60%: map with a route line, a car marker and a drop pin.
A Material 3 standard bottom sheet with a drag handle: headline "12 min to drop", linear progress bar (#33618D),
line "6.4 km left". A list item with photo 40dp, "Suresh K" and a call icon button.
Two list items: "To: Hinjewadi Phase 2" and "Started 9:12 AM".
Two tonal buttons in a row: "Share trip" and "Get help". No filled button, no bottom navigation.
```
