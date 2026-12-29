---
screen: Driver support
area: driver
spec: ../../navigation/routes.md
status: Draft
updated: 2026-12-21
---

# Driver support

Help for a driver: KYC, payments, trips, safety. Same pattern as [customer support](../customer/support.md), with driver topics. Support staff reply in the signed-in support inbox (`/driver/support`).

| Users | Driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Support" |
| 2 | Search | Search bar | "Search help" |
| 3 | Topics | 2 by 2 grid of tonal cards, icon and label | "KYC and documents", "Earnings and payouts", "Trips and penalties", "Safety" |
| 4 | Recent trip | Card, tonal button | "Problem with your last trip?" / "Get help" |
| 5 | Common questions | Expandable list items, 5 | "Why was a penalty added?", "How long does KYC take?" |
| 6 | Contact | Filled button, full width | "Message Support" |

## States

| State | Show |
|---|---|
| Open ticket | Card on `primaryContainer`: "Your request is open", text button "View" |
| Message form | Topic dropdown, Job dropdown (optional), text area, sticky "Send" |
| Sent | Snackbar "Sent. We reply here within {hours} hours" |

## From and to

| From | To |
|---|---|
| [my-profile.md](./my-profile.md), [active-trip.md](./active-trip.md) "Get help" | This screen |

## Stitch prompt

```
Screen: Driver support. Small top app bar with back arrow, title "Support". A search bar "Search help".
A 2 by 2 grid of tonal cards (#ECEEF4): KYC and documents, Earnings and payouts, Trips and penalties, Safety.
A card "Problem with your last trip?" with a tonal button "Get help".
Section "Common questions" with 4 expandable list items.
A full-width filled button "Message Support" (#33618D). No bottom bar.
```
