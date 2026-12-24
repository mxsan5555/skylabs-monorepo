---
screen: Job history
area: driver
spec: ../../customer/my-bookings/my-bookings.md
status: Draft
updated: 2026-12-21
---

# Job history

The driver's own trips, grouped by status. This is the "Trips" tab. The driver sees their own fare, never the customer's charges.

| Users | Driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, search icon button | "Trips" |
| 2 | Tabs | Primary tabs | "Upcoming 1", "Completed 48", "Cancelled 2" |
| 3 | Month group | Section title | "December 2026" |
| 4 | Job card (repeat) | Card on `surfaceContainer` | Status badge, date and time, customer first name, "Baner to Hinjewadi", earned amount in `primary`, rating given (stars) for completed, trailing chevron |
| 5 | Load more | Text button | "Show more" |
| 6 | Bottom bar | Navigation bar, Trips selected | |

## States

| State | Show |
|---|---|
| Empty | Icon, "No trips yet", line "Go online to get requests", tonal button "Go online" |
| Loading | 3 skeleton cards |
| Penalty on a job | Small badge "Penalty" on `tertiaryContainer` |
| Cancelled by driver | Badge "Cancelled by you" |

## From and to

| From | To |
|---|---|
| Bottom bar | This screen |
| Card | [job-detail.md](./job-detail.md) |
| "Go online" | [home.md](./home.md) |

## Stitch prompt

```
Screen: Driver trips list. Small top app bar titled "Trips" with a search icon button.
Primary tabs: Upcoming 1, Completed 48 (selected), Cancelled 2.
Section title "December 2026". A vertical list of 3 cards on #ECEEF4, 12dp corners, 8dp apart.
Each: badge "Completed", "Mon 22 Dec, 9:12 AM", customer "Rohan", "Baner to Hinjewadi",
amount "₹ 980" in #33618D, 4 filled stars, trailing chevron. One card has a small badge "Penalty".
Bottom navigation bar: Home, Requests, Trips (selected), Account.
```
