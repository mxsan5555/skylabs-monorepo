---
screen: My account
area: customer
spec: ../../customer/customer-personal-details/customer-personal-details.md
status: Draft
updated: 2026-12-21
---

# My account

The customer's profile hub. Booking needs a complete profile: name, photo, 1 address and a verified email. Driver preferences prefill search and booking. A user with both roles switches role here.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small | "Account" |
| 2 | Profile | Photo 72dp with edit badge, name, phone, email | "Rohan Mehta" |
| 3 | Completeness | Card on `primaryContainer`, linear progress, text button | "Profile 80% done. Add a verified email to book" (only if incomplete) |
| 4 | Profile list | List items in one card, leading icons, chevrons | "Personal details", "Saved addresses", "Driver preferences" |
| 5 | Money list | List items in one card | "Payment history", "Credits and refunds" |
| 6 | App list | List items in one card | "Notifications", "Language", "Terms", "Privacy" |
| 7 | Role switch | Segmented button, only if the login has both roles | "Customer / Driver" |
| 8 | Sign out | Text button | "Sign out" |
| 9 | Bottom bar | Navigation bar, Account selected | |

## Sub screens (same pattern, not separate files)

| Sub screen | Pattern |
|---|---|
| Personal details | Top app bar, grouped outlined text fields in cards (Name, Gender, Date of birth, Languages), sticky "Save" |
| Saved addresses | List items with label chip (Home, Work, Family), "Add address" tonal button, form in a full screen |
| Driver preferences | Same chips as [search.md](./search.md) (shift, job length, trip way, vehicle, language), sticky "Save preferences" |

Fields, validation and rules are in [customer-personal-details](../../customer/customer-personal-details/customer-personal-details.md) and [customer-driver-preferences](../../customer/customer-driver-preferences/customer-driver-preferences.md).

## States

| State | Show |
|---|---|
| Complete | Block 3 hidden |
| Incomplete | Block 3 shown, links to the missing item |
| Email unverified | Row "Verify email" with a badge |

## From and to

| From | To |
|---|---|
| Bottom bar | This screen |
| "Payment history" | [payment-history.md](./payment-history.md) |
| "Notifications" | [notifications.md](./notifications.md) |
| Role switch to Driver | [driver/home.md](../driver/home.md) |
| "Sign out" | [role-choice.md](../entry/role-choice.md) |

## Stitch prompt

```
Screen: Customer account. Small top app bar titled "Account".
Photo 72dp with a small edit badge, name "Rohan Mehta", phone "+91 98xxxxxx21", email "rohan@mail.com".
A card on #D0E4FF "Profile 80% done" with a linear progress bar and a text button "Verify email".
Three cards of list items with leading icons and chevrons: (Personal details, Saved addresses, Driver preferences),
(Payment history, Credits and refunds), (Notifications, Language, Terms, Privacy).
A segmented button "Customer / Driver". A text button "Sign out".
Bottom navigation bar: Home, Bookings, Support, Account (selected).
```
