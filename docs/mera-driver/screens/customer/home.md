---
screen: Customer home
area: customer
spec: ../../customer/driver-search/driver-search.md
status: Draft
updated: 2026-12-21
---

# Customer home

The landing screen after sign-in. It leads to search first. If the customer has a live booking, that booking shows on top so they can resume it in one tap.

| Users | Signed-in customer (a visitor sees the same screen with "Sign in" in the app bar) |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, notifications icon button | "Hello, {first name}" |
| 2 | Live booking | Card on `primaryContainer`, status badge, driver name, ETA, trailing chevron | Only when a booking is `pending`, `accepted`, `on the way`, `arrived`, `started` or `in progress`. "Arriving in 8 min" |
| 3 | Search entry | Search bar (M3), leading search icon | "Find a driver near you" |
| 4 | Quick filters | Row of filter chips, scrolls sideways | "Right now", "Today", "Outstation", "Hindi", "Sedan" |
| 5 | Top drivers | Section title, then 3 driver cards (same card as [search-results.md](./search-results.md)) | "Drivers near {city}" and "See all" text button |
| 6 | Bottom bar | Navigation bar, Home selected | Home, Bookings, Support, Account |

## States

| State | Show |
|---|---|
| No live booking | Block 2 is not shown. Search bar moves up |
| Live booking | Block 2 shown, one only. Others are in Bookings |
| No drivers near | Empty state in block 5, "No drivers near you yet", "Change area" tonal button |
| Loading | 3 skeleton driver cards |
| No location | Chip row replaced by an assist chip "Set your area" |

## From and to

| From | To |
|---|---|
| [otp-verify.md](../entry/otp-verify.md) | This screen |
| Search bar, chips, "See all" | [search.md](./search.md) or [search-results.md](./search-results.md) |
| Driver card | [driver-profile.md](./driver-profile.md) |
| Live booking card | The matching booking screen ([booking-awaiting.md](./booking-awaiting.md), [booking-arriving.md](./booking-arriving.md), [trip-in-progress.md](./trip-in-progress.md)) |

## Stitch prompt

```
Screen: Customer home. Small top app bar with title "Hello, Rohan" and a notifications icon button.
Below: one card on #D0E4FF (12dp) with a small status badge "On the way", the driver name
"Suresh K", text "Arriving in 8 min" and a trailing chevron.
Then a Material 3 search bar with the hint "Find a driver near you".
Then a horizontally scrolling row of filter chips: Right now, Today, Outstation, Hindi, Sedan.
Then a section title "Drivers near Pune" with a text button "See all", and 3 driver cards:
round photo 56dp, first name, star rating, "8 yrs experience", language chips, "2.1 km away", on tonal #ECEEF4.
Bottom navigation bar: Home (selected), Bookings, Support, Account.
```
