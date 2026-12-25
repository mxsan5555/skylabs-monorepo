---
screen: Booking request
area: customer
spec: ../../customer/booking-request/booking-request.md
status: Draft
updated: 2026-12-21
---

# Booking request

The customer sends one request to the driver they picked. Choices prefill from saved preferences. The estimate shows before sending. Needs a signed-in customer with a complete profile and a verified email.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Book Suresh" |
| 2 | Driver strip | List item with photo 40dp, name, rating | "Suresh K, 4.7" |
| 3 | Where | Card with 2 list items (pickup, drop), leading icons, trailing chevron | Pickup: saved address with its label ("Home") or "Add address". Drop: "Add drop" |
| 4 | When | Segmented button, then date and time list items | "Right now" / "Schedule", date and time pickers open as M3 dialogs |
| 5 | Trip | Card: Shift chips, Job length segmented, Trip way segmented, Vehicle chips, Own vehicle switch | Prefilled |
| 6 | Notes | Outlined text field, 2 lines, counter | "Notes for the driver (optional)" |
| 7 | Estimate | Card on `primaryContainer`, list of lines, total with `primary` colour | Base, distance, time, GST, "Estimated total ₹ {fare}", line "Final fare is calculated after the trip" |
| 8 | Sticky bar | Filled button, full width | "Send request" |

Amounts come from [pricing-config](../../pricing-config/pricing-config.md). Never hard-code a rate.

## States

| State | Show |
|---|---|
| Default | Prefilled from preferences |
| Missing field | Field in error state, button stays enabled and scrolls to the first error |
| Estimating | Estimate card shows a progress indicator |
| Sending | Button shows a progress indicator and is disabled. Times out after 15 seconds with a snackbar |
| Driver no longer free | Dialog, "Suresh just took another trip", buttons "See similar drivers" and "Close" |

## From and to

| From | To |
|---|---|
| [driver-profile.md](./driver-profile.md) | This screen |
| "Send request" | [booking-awaiting.md](./booking-awaiting.md) |
| Address row | Bottom sheet of saved addresses, "Add new" opens the address form ([my-account.md](./my-account.md)) |

## Stitch prompt

```
Screen: Booking request form. Small top app bar with back arrow, title "Book Suresh".
A list item with photo 40dp, "Suresh K", "4.7 rating".
A card with two list items with leading icons and trailing chevrons: "Pickup, Home, Baner, Pune" and "Drop, Add drop".
A segmented button "Right now / Schedule", then a list item "Mon 22 Dec, 9:00 AM".
A card "Trip": filter chips for Shift (Morning, Day), segmented buttons for Job length and Trip way,
chips for Vehicle (Sedan, SUV), and a switch "Use my own vehicle".
An outlined text field "Notes for the driver (optional)".
A card on #D0E4FF titled "Estimate" with lines Base fare, Distance, Time, GST and a total "₹ 1,200" in #33618D,
and a small line "Final fare is calculated after the trip".
Sticky bottom bar with a full-width filled button "Send request" (#33618D).
```
