---
screen: Customer notifications
area: customer
spec: ../../navigation/routes.md
status: Draft
updated: 2026-12-21
---

# Customer notifications

In-app list of booking and payment events. Which events notify, and on which channel, is still an open question in the feature specs. This screen lists whatever the server sends. Each item opens the matching screen.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow, text button right | "Notifications" / "Mark all read" |
| 2 | Group title | Section title | "Today", "Earlier" |
| 3 | Item (repeat) | List item, leading icon on a `secondaryContainer` circle, 2 lines, trailing time. Unread: bold title and a small `primary` dot | "Suresh accepted your booking" / "Mon 22 Dec, 9:00 AM" |

Icons by type: booking (car), payment (wallet), refund (arrow), support (chat).

## States

| State | Show |
|---|---|
| Empty | Icon, "You are up to date" |
| Loading | 5 skeleton rows |
| Item swiped | Reveals "Dismiss" |

## From and to

| From | To |
|---|---|
| Bell icon on [home.md](./home.md) | This screen |
| Booking item | The matching booking screen |
| Payment, refund item | [booking-detail.md](./booking-detail.md) |

## Stitch prompt

```
Screen: Notifications. Small top app bar with back arrow, title "Notifications", text button "Mark all read".
Section title "Today" with 3 list items: leading icon (car, wallet, arrow) on a #D6E4F7 circle, title, a second line, trailing time.
The first two are unread: bold title and a small #33618D dot. Section title "Earlier" with 2 read items.
No bottom bar, no filled button.
```
