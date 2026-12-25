---
screen: Customer support
area: customer
spec: ../../navigation/routes.md
status: Draft
updated: 2026-12-21
---

# Customer support

Help for a customer. Answers first, then a way to contact Support. A booking can be attached so Support sees the trip. Support staff reply in the signed-in support inbox (`/customer/support`).

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small | "Support" |
| 2 | Search | Search bar | "Search help" |
| 3 | Topics | Grid of 4 tonal cards, icon and label | "Bookings", "Payments and refunds", "Safety", "Account" |
| 4 | Recent trip | Card with the last booking, tonal button | "Problem with your last trip?" / "Get help" |
| 5 | Common questions | Expandable list items, 5 | "How do I cancel?", "Why was I charged waiting time?" |
| 6 | Contact | Filled button, full width | "Message Support" |
| 7 | Bottom bar | Navigation bar, Support selected | |

## States

| State | Show |
|---|---|
| No recent trip | Block 4 hidden |
| Open ticket | Card on `primaryContainer` at the top: "Your request is open", text button "View" |
| Message form | Full screen: Topic dropdown, Booking dropdown (optional), outlined text area, sticky "Send" |
| Sent | Snackbar "Sent. We reply here within {hours} hours" |
| Visitor | "Message Support" asks to sign in. Common questions still show |

## From and to

| From | To |
|---|---|
| Bottom bar, [trip-in-progress.md](./trip-in-progress.md) "Get help" | This screen |
| "Message Support" | Message form, then ticket thread |

## Stitch prompt

```
Screen: Customer support. Small top app bar titled "Support". A search bar "Search help".
A 2 by 2 grid of tonal cards (#ECEEF4) with an icon and label: Bookings, Payments and refunds, Safety, Account.
A card "Problem with your last trip?" with the trip line "Mon 22 Dec, Baner to Hinjewadi" and a tonal button "Get help".
Section "Common questions" with 4 expandable list items.
A full-width filled button "Message Support" (#33618D).
Bottom navigation bar: Home, Bookings, Support (selected), Account.
```
