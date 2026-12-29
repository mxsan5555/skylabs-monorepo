---
screen: Waiting for driver to accept
area: customer
spec: ../../customer/booking-request/booking-request.md
status: Draft
updated: 2026-12-21
---

# Waiting for driver to accept

Status `pending`. The picked driver has 10 minutes to accept or decline. The screen updates by itself when the status changes.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, close icon | "Booking" |
| 2 | Status | Circular progress indicator with the countdown inside, headline, body | "Waiting for Suresh" / "He has 8:42 left to answer" |
| 3 | Driver strip | List item with photo, name, rating | "Suresh K, 4.7" |
| 4 | Trip summary | Card on `surfaceContainer` with 3 list items | Pickup and time, drop, estimated total |
| 5 | Action | Outlined button, full width | "Cancel request" |

No charge applies for cancelling a `pending` request (check [booking-cancellation-refund](../../customer/booking-cancellation-refund/booking-cancellation-refund.md)).

## States

| State | Show |
|---|---|
| Waiting | As above |
| Accepted | Moves to [booking-accepted.md](./booking-accepted.md) |
| Declined or expired | Moves to [booking-declined.md](./booking-declined.md) |
| Offline | Offline banner, countdown keeps running from the server time |
| Cancel tapped | Dialog, "Cancel this request?", buttons "Keep waiting" and "Cancel request" |

## From and to

| From | To |
|---|---|
| [booking-request.md](./booking-request.md) | This screen |
| Accepted | [booking-accepted.md](./booking-accepted.md) |
| Declined, expired | [booking-declined.md](./booking-declined.md) |
| Close, cancel | [home.md](./home.md) |

## Stitch prompt

```
Screen: Waiting for the driver to accept. Small top app bar with a close icon, title "Booking".
Centred: a large circular progress indicator (#33618D) with the time "8:42" inside, a headline "Waiting for Suresh",
and a body line "He has 8:42 left to answer".
A list item with photo 40dp, "Suresh K, 4.7".
A card (#ECEEF4) with 3 list items and leading icons: "Mon 22 Dec, 9:00 AM, Baner, Pune", "Drop: Hinjewadi", "Estimated ₹ 1,200".
At the bottom one full-width outlined button "Cancel request". No filled button, no bottom bar.
```
