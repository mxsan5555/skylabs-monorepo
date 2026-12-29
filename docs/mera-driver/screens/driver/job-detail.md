---
screen: Job detail
area: driver
spec: ../../customer/my-bookings/my-bookings.md
status: Draft
updated: 2026-12-21
---

# Job detail

One finished or upcoming job for the driver. After "End trip" the driver lands here with the summary. Shows the driver's own fare and any penalty. Never shows the customer's charges, refunds or payment details.

| Users | Driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow, overflow menu | "Job {id}" / menu: "Get help" |
| 2 | Status | Card on `surfaceContainer`, badge, date and time | "Completed" / "Mon 22 Dec, 9:12 AM to 9:58 AM" |
| 3 | Customer | List item, photo, first name | "Rohan" |
| 4 | Trip | Card, 3 list items | Pickup, drop, distance and time |
| 5 | Timeline | List items with a dot and line | Accepted, Started driving, Arrived, Started, Completed, with times |
| 6 | You earned | Card on `primaryContainer` | Lines: Trip fare, Waiting pay (if any), Penalty (negative, if any), **You earned** in `primary` |
| 7 | Rating | List item | "Rohan rated you 5 stars" or "Not rated yet" |
| 8 | Action | Filled button, shown right after "End trip" | "Back to home" |

## States

| State | Show |
|---|---|
| Just completed | Block 8 shown, snackbar "Trip completed" |
| Upcoming | Timeline stops at Accepted. Outlined button "Cancel trip" |
| Cancelled | Badge, who cancelled, reason, penalty line if any |
| Late-start penalty | Line in the earnings card with the minutes |

## From and to

| From | To |
|---|---|
| [active-trip.md](./active-trip.md), [job-history.md](./job-history.md) | This screen |
| "Back to home" | [home.md](./home.md) |
| Earnings line | [earnings-and-payments.md](./earnings-and-payments.md) |

## Stitch prompt

```
Screen: Driver job detail, completed. Small top app bar with back arrow, title "Job MD-1042", overflow menu.
A card (#ECEEF4) with badge "Completed" and "Mon 22 Dec, 9:12 AM to 9:58 AM".
A list item with photo 40dp "Rohan". A card with 3 list items: "Baner", "Hinjewadi", "18.4 km, 46 min".
A vertical timeline of 5 dots with times. A card on #D0E4FF with lines "Trip fare ₹ 1,000", "Penalty - ₹ 20",
and a bold total "You earned ₹ 980" in #33618D. A list item "Rohan rated you 5 stars" with filled stars.
Sticky bottom bar: full-width filled button "Back to home" (#33618D).
```
