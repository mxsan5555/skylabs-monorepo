---
screen: Incoming request
area: driver
spec: ../../customer/booking-request/booking-request.md
status: Draft
updated: 2026-12-21
---

# Incoming request

A customer picked this driver. The driver has 10 minutes to accept or decline, after which the request expires. The driver sees the customer's first name, photo, masked phone, and the trip pickup and drop only. A late accept returns a conflict and the screen says so.

| Users | Driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "New request" |
| 2 | Timer | Linear progress, text | "Answer within 8:42" |
| 3 | Customer | List item, photo 40dp, first name | "Rohan" |
| 4 | Trip | Card on `surfaceContainer`, list items with leading icons | Pickup area and time, drop area, "Hourly, one way", vehicle |
| 5 | Notes | Card, body text | Customer notes, if any |
| 6 | Your fare | Card on `primaryContainer`, amount in `primary` | "You earn ₹ {amount}" (from the fare, never the customer's charges) |
| 7 | Sticky bar | Filled button and outlined button side by side | "Accept" and "Decline" |

Accept is the one filled button. Decline asks for an optional reason in a small sheet (Busy, Too far, Not available, Other).

## States

| State | Show |
|---|---|
| Open | As above |
| Expired | Card "This request expired". Buttons gone. Text button "Back to requests" |
| Taken (409 on accept) | Snackbar "This request is no longer available" |
| Another accepted job | Accept disabled, line "You are on a job" |
| Accepted | Moves to [active-trip.md](./active-trip.md) |

The Requests tab lists open requests as the same cards, newest first. Empty: "No new requests", line "Stay online to get them".

## From and to

| From | To |
|---|---|
| [home.md](./home.md), Requests tab, push notification | This screen |
| "Accept" | [active-trip.md](./active-trip.md) |
| "Decline", expired | Requests tab |

## Stitch prompt

```
Screen: Driver incoming request. Small top app bar with back arrow, title "New request".
A linear progress bar (#33618D) with text "Answer within 8:42".
A list item with photo 40dp and "Rohan".
A card (#ECEEF4) with 4 list items and leading icons: "Mon 22 Dec, 9:00 AM, Baner", "Drop: Hinjewadi", "Hourly, one way", "Sedan".
A small card "Notes: Please call at the gate".
A card on #D0E4FF "You earn ₹ 980" with the amount in #33618D.
Sticky bottom bar with two buttons side by side: a filled "Accept" (#33618D) and an outlined "Decline".
```
