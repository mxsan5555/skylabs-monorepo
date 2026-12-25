---
screen: My bookings
area: customer
spec: ../../customer/my-bookings/my-bookings.md
status: Draft
updated: 2026-12-21
---

# My bookings

The customer's booking history in four tabs: Upcoming, Ongoing, Completed, Cancelled. Each tab shows its count. One booking is one card.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small | "My bookings" |
| 2 | Tabs | Primary tabs, 4, scrolls if narrow | "Upcoming 2", "Ongoing 1", "Completed 14", "Cancelled 3" |
| 3 | Booking card (repeat) | Card on `surfaceContainer` | Status badge, date and time, driver photo 40dp and name, "Baner to Hinjewadi", total or estimate in `primary`, trailing chevron |
| 4 | Card action | Text button inside the card, one only | Ongoing: "Track". Upcoming: "View". Completed unpaid: "Pay". Completed unrated: "Rate". Otherwise none |
| 5 | Load more | Text button | "Show more" |
| 6 | Bottom bar | Navigation bar, Bookings selected | Home, Bookings, Support, Account |

## States

| State | Show |
|---|---|
| Empty tab | Icon, "No {tab} bookings", tonal button "Find a driver" (Upcoming tab only) |
| Loading | 3 skeleton cards |
| Error | Inline error card, "Try again" |
| Unpaid completed booking | Badge "Payment due" on `tertiaryContainer` |

## From and to

| From | To |
|---|---|
| Bottom bar | This screen |
| Ongoing card | The matching live screen ([booking-awaiting.md](./booking-awaiting.md), [booking-arriving.md](./booking-arriving.md), [trip-in-progress.md](./trip-in-progress.md)) |
| Any other card | [booking-detail.md](./booking-detail.md) |
| "Pay" | [trip-complete.md](./trip-complete.md) |
| "Rate" | [rate-driver.md](./rate-driver.md) |

## Stitch prompt

```
Screen: My bookings. Small top app bar titled "My bookings".
Material 3 primary tabs: Upcoming 2, Ongoing 1, Completed 14, Cancelled 3, with Completed selected.
A vertical list of 3 booking cards on #ECEEF4, 12dp corners, 8dp apart. Each card: a small status badge ("Completed"),
date "Mon 22 Dec, 9:00 AM", driver photo 40dp with name "Suresh K", line "Baner to Hinjewadi", amount "₹ 1,155" in #33618D,
a trailing chevron. One card has a badge "Payment due" and a text button "Pay". One has a text button "Rate".
Bottom navigation bar: Home, Bookings (selected), Support, Account.
```
