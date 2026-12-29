---
screen: Rate driver
area: customer
spec: ../../customer/driver-rating/driver-rating.md
status: Draft
updated: 2026-12-21
---

# Rate driver

After `completed`, the customer rates the driver once, 1 to 5 stars, with an optional comment. No edit or delete afterwards.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, close icon | "Rate your driver" |
| 2 | Driver | Photo 72dp, name, trip line | "Suresh K" / "Mon 22 Dec, Baner to Hinjewadi" |
| 3 | Stars | 5 icon buttons, 48dp each, filled star in `primary` when chosen | "How was your trip?" |
| 4 | Quick tags | Filter chips, appear after a star is chosen | 4 to 5 stars: "On time", "Polite", "Safe driving", "Clean car". 1 to 3 stars: "Late", "Rude", "Unsafe driving", "Wrong route" |
| 5 | Comment | Outlined text field, 3 lines, counter | "Add a comment (optional)" |
| 6 | Sticky bar | Filled button, disabled until a star is chosen | "Submit" |
| 7 | Skip | Text button | "Not now" |

## States

| State | Show |
|---|---|
| No star | Button disabled, no chips |
| Star chosen | Chips and button enabled |
| Submitting | Button progress indicator |
| Submitted | Snackbar "Thanks for your feedback", go to [home.md](./home.md) |
| Already rated | Screen shows the saved rating read only, no button |

## From and to

| From | To |
|---|---|
| [trip-complete.md](./trip-complete.md), [booking-detail.md](./booking-detail.md) | This screen |
| Submit, "Not now" | [home.md](./home.md) |

## Stitch prompt

```
Screen: Rate your driver. Small top app bar with a close icon, title "Rate your driver".
Centred photo 72dp, name "Suresh K", line "Mon 22 Dec, Baner to Hinjewadi".
Prompt "How was your trip?" with 5 star icon buttons, 4 filled in #33618D and 1 outline.
Four filter chips: On time, Polite, Safe driving, Clean car.
An outlined text field "Add a comment (optional)", 3 lines.
Sticky bottom bar: full-width filled button "Submit" (#33618D) and a text button "Not now" above it.
```
