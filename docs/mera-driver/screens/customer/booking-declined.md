---
screen: Declined or timed out
area: customer
spec: ../../customer/booking-request/booking-request.md
status: Draft
updated: 2026-12-21
---

# Declined or timed out

Status `declined` or `expired`. The customer is told plainly, with no blame and no charge, and is offered the next step: other drivers.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, close icon | "Booking" |
| 2 | Result | Icon 48dp on `surfaceContainer` circle, headline, body | Declined: "Suresh can't take this trip". Expired: "Suresh didn't answer in time". Body: "You were not charged" |
| 3 | Trip summary | Card with 2 list items | Pickup and time, drop |
| 4 | Similar drivers | Section title, 2 driver cards (same card as search results) | "Other drivers for this trip" |
| 5 | Action | Filled button, full width | "See more drivers" |
| 6 | Secondary | Text button | "Back to home" |

## States

| State | Show |
|---|---|
| Declined | Reason line only if the driver gave one |
| Expired | As above, wording "didn't answer in time" |
| Driver became unavailable | Wording "Suresh took another trip", same layout |
| No similar drivers | Block 4 replaced by "No other drivers match right now", button "Change filters" |

## From and to

| From | To |
|---|---|
| [booking-awaiting.md](./booking-awaiting.md) | This screen |
| Driver card | [driver-profile.md](./driver-profile.md) |
| "See more drivers" | [search-results.md](./search-results.md) with the same filters |
| "Back to home" | [home.md](./home.md) |

## Stitch prompt

```
Screen: Booking declined. Small top app bar with a close icon, title "Booking".
Centred 48dp icon on a #ECEEF4 circle, headline "Suresh can't take this trip", body "You were not charged".
A card with two list items: "Mon 22 Dec, 9:00 AM, Baner, Pune" and "Drop: Hinjewadi".
Section title "Other drivers for this trip" with 2 driver cards on #ECEEF4 (photo 56dp, name, rating, experience, distance, tonal "View").
Bottom: full-width filled button "See more drivers" (#33618D) and a text button "Back to home". No error red.
```
