---
screen: Search results
area: customer
spec: ../../customer/driver-search/driver-search.md
status: Draft
updated: 2026-12-21
---

# Search results

Driver cards, best match first. Drivers who match the chosen filters and are near come first, then the rest. Only active, KYC approved drivers appear. 20 per page.

| Users | Visitor, customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow, filter icon button | "Drivers near Pune" |
| 2 | Active filters | Row of input chips with a close icon, scrolls sideways | "Right now", "Hindi", "Sedan" |
| 3 | Count and sort | Text, assist chip | "24 drivers" / "Sort: Best match" (opens a menu: Best match, Nearest, Rating, Experience) |
| 4 | Driver card (repeat) | Card on `surfaceContainer`, 12dp | Photo 56dp, first name, star rating, "8 yrs experience", language chips, vehicle types, "4.2 km away", tonal button "View" |
| 5 | Load more | Text button, or progress at the end of the list | "Show more" |

One driver card is the same shape everywhere (home, results, related). Never show last name, phone, email, documents or address.

## States

| State | Show |
|---|---|
| Default | As above |
| Right now results | Each card carries a small badge "Online now" and sorts by distance |
| Empty | Icon, "No drivers match", line "Try fewer filters", tonal button "Change filters" |
| Loading | 4 skeleton cards |
| Error | Inline error card with "Try again" |

## From and to

| From | To |
|---|---|
| [search.md](./search.md), [home.md](./home.md) | This screen |
| Card or "View" | [driver-profile.md](./driver-profile.md) |
| Filter icon, chip | [search.md](./search.md) |

## Stitch prompt

```
Screen: Search results. Small top app bar with back arrow, title "Drivers near Pune", filter icon button.
Under it a horizontally scrolling row of input chips with close icons: Right now, Hindi, Sedan.
A line "24 drivers" on the left and an assist chip "Sort: Best match" on the right.
Then a vertical list of 4 driver cards on #ECEEF4, 12dp corners, 8dp apart. Each card: round photo 56dp,
first name "Suresh", star rating "4.7 (120)", "8 yrs experience", small chips for Hindi and English,
text "Sedan, SUV", text "4.2 km away", and a tonal button "View". One card has a small badge "Online now".
No bottom bar. No filled button.
```
