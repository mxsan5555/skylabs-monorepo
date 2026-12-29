---
screen: Onboarding, job preferences
area: driver-onboarding
spec: ../../add-a-driver/job-preferences/job-preferences.md
status: Draft
updated: 2026-12-21
---

# Onboarding: job preferences

Step 3 of 4. Where and how the driver wants to work. Customers set the same kind of choices in search, so the groups mirror [search.md](../customer/search.md). A group left empty means "open to anything" and ranks lower than an explicit match.

| Users | Driver (new, and later edit) |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "How you want to work" |
| 2 | Step indicator | Text and linear progress | "Step 3 of 4: Preferences" |
| 3 | Right now | Switch row in a card | "I can start a job right away" |
| 4 | Shift | Card with filter chips | Morning, Day, Evening, Night |
| 5 | Job length | Card with filter chips | Hourly, Daily, Monthly |
| 6 | Trip way | Card with filter chips | One way, Round trip, Outstation |
| 7 | Vehicle | Card with filter chips, "Other" opens a text field | Two wheeler, Three wheeler, Car, Light commercial, Bus, Truck, Industrial, Other |
| 8 | States | Card with filter chips, "Add state" assist chip | States the driver can travel to |
| 9 | Sticky bar | Filled button | "Next: Fee" |

The vehicle group needs at least 1 choice. Right now only applies while the driver is Online.

## States

| State | Show |
|---|---|
| Default | Nothing selected, hint "Skip a group to accept any" |
| Vehicle empty | Card in error state, "Pick at least 1 vehicle" |
| Saved | Snackbar "Saved" |

## From and to

| From | To |
|---|---|
| [documents.md](./documents.md) | This screen |
| "Next: Fee" | [fee-and-consent.md](./fee-and-consent.md) |

## Stitch prompt

```
Screen: Driver onboarding step 3, job preferences. Small top app bar with back arrow, title "How you want to work".
Text "Step 3 of 4: Preferences" with a linear progress bar at 75%.
A card (#ECEEF4) with a switch row "I can start a job right away".
Cards with small titles and filter chips: Shift (Morning, Day, Evening, Night), Job length (Hourly, Daily, Monthly),
Trip way (One way, Round trip, Outstation), Vehicle (Two wheeler, Three wheeler, Car, Light commercial, Truck, Other),
States (Maharashtra, Goa, Add state).
Sticky bottom bar: full-width filled button "Next: Fee" (#33618D).
```
