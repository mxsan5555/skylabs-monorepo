---
screen: Search
area: customer
spec: ../../customer/driver-search/driver-search.md
status: Draft
updated: 2026-12-21
---

# Search

The customer sets what they need. Filters open as a full screen on mobile. Saved preferences prefill the filters, and changing a filter here never changes the saved preferences. Public: works without sign-in.

| Users | Visitor, customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, close icon, text button right | "Find a driver" / "Reset" |
| 2 | Where | Outlined text field with a location icon | "Near" (area or PIN), supporting text "Use my location" |
| 3 | Right now | Switch row in a card | "Right now" with line "Drivers online and free" |
| 4 | Shift | Filter chips, multi select | Morning, Day, Evening, Night |
| 5 | Job length | Segmented button | Hourly, Daily, Monthly |
| 6 | Trip way | Segmented button | One way, Round trip |
| 7 | Vehicle | Filter chips | Hatchback, Sedan, SUV, Own vehicle |
| 8 | Language | Filter chips, "More" chip opens a sheet | Hindi, English, Marathi |
| 9 | States | Filter chip row | States the driver can travel to |
| 10 | Sticky bar | Filled button, full width, 16dp margins | "Show {n} drivers" |

Groups 4 to 9 sit in cards of `surfaceContainer`, each with a small title. Options come from the lookups API ([driver-search](../../customer/driver-search/driver-search.md)).

## States

| State | Show |
|---|---|
| Prefilled | Chips selected from saved preferences, line "From your preferences" |
| Right now on | Shift, job length and trip way cards hidden |
| No matches yet | Button reads "No drivers, change filters" and stays tonal |
| Loading count | Button shows a small progress indicator |

## From and to

| From | To |
|---|---|
| [home.md](./home.md) | This screen |
| "Show {n} drivers" | [search-results.md](./search-results.md) |
| Close | Back to the previous screen |

## Stitch prompt

```
Screen: Search filters, full screen. Small top app bar with a close icon, title "Find a driver", text button "Reset".
Outlined text field "Near" with location icon and helper text "Use my location".
A card (#ECEEF4) with a switch row "Right now" and a line "Drivers online and free".
Then cards with small titles: "Shift" with 4 filter chips (Morning, Day, Evening, Night);
"Job length" with a segmented button (Hourly, Daily, Monthly); "Trip way" with a segmented button (One way, Round trip);
"Vehicle" with chips (Hatchback, Sedan, SUV, Own vehicle); "Language" with chips (Hindi, English, Marathi, More).
A sticky bottom bar with a full-width filled button "Show 24 drivers" (#33618D). 16 / 24dp spacing between cards.
```
