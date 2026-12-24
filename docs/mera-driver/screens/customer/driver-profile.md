---
screen: Driver profile (customer view)
area: customer
spec: ../../customer/driver-search/driver-search.md
status: Draft
updated: 2026-12-21
---

# Driver profile (customer view)

The public profile of one driver. The customer decides here, so the screen shows trust facts first and a single "Book" action. Never shown: last name, phone, email, documents, Aadhaar, bank, address, date of birth.

| Users | Visitor, customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow, share icon button | No title |
| 2 | Identity | Photo 96dp, name (headline), badge "KYC verified" | "Suresh K" |
| 3 | Key facts | Row of 3 equal items in one card | Rating "4.7 (120)", "8 yrs" experience, "320 trips" |
| 4 | About | Card, body text | Short bio, "Show more" text button after 3 lines |
| 5 | Languages and vehicles | Card with two titled chip groups | Languages: Hindi, English. Vehicles: Sedan, SUV, Manual, Automatic |
| 6 | Works | Card with list items, leading icons | Shifts, job length, trip way, states |
| 7 | Reviews | Section title, up to 3 list items, "See all" text button | Stars, first name, one line |
| 8 | Sticky bar | Filled button, full width | "Book Suresh" |

## States

| State | Show |
|---|---|
| Default | As above |
| Driver busy (locked on a booking) | Button disabled, line "Suresh is on a trip right now", tonal button "See similar drivers" |
| No reviews yet | Block 7 shows "No reviews yet" |
| Visitor | Button reads "Sign in to book" |
| Incomplete customer profile | Tap on Book opens [my-account.md](./my-account.md) first |

## From and to

| From | To |
|---|---|
| [search-results.md](./search-results.md), [home.md](./home.md) | This screen |
| "Book" | [booking-request.md](./booking-request.md), or [sign-in.md](../entry/sign-in.md) for a visitor |
| "See similar drivers" | [search-results.md](./search-results.md) |

## Stitch prompt

```
Screen: Driver profile seen by a customer. Small top app bar with back arrow and a share icon button.
Centred photo 96dp, name "Suresh K" as a headline, a small tonal badge "KYC verified".
One card with three equal columns: "4.7 (120)" rating, "8 yrs" experience, "320 trips".
A card "About" with 3 lines of text and a text button "Show more".
A card with two small titled chip groups: "Languages" (Hindi, English) and "Vehicles" (Sedan, SUV, Manual).
A card "Works" with list items and leading icons: Morning and day shifts, Hourly and daily, One way and round trip, Maharashtra and Goa.
A section "Reviews" with 2 list items (stars, first name, one line) and a text button "See all".
Sticky bottom bar with a full-width filled button "Book Suresh" (#33618D). No navigation bar.
```
