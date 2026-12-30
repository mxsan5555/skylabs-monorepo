---
screen: Add a role and switch role
area: entry
spec: ../../sign-in/sign-in.md
status: Draft
updated: 2026-12-25
---

# Add a role and switch role

How a customer becomes a driver too, or a driver becomes a customer too, on the same account, and how they switch between the two. This is the fix for a wrong type picked on [create-account.md](./create-account.md).

| Users | Customer, driver. Never staff |
|---|---|
| Platforms | Flutter (Account tab), Angular web (header account menu) |

## Layout

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Entry in Account | List item with leading icon and chevron, only when the user has one role | Customer: "Drive with us" / "Earn by driving". Driver: "Book a driver" / "Hire a driver for your car" |
| 2 | Confirm | Bottom sheet (mobile) or dialog (web) | Title "Add a driver account?", body "You keep your customer account. You'll upload your licence and documents next.", filled "Continue", text "Cancel" |
| 3 | Role switch | Segmented button "Customer / Driver" in Account (mobile) and in the header account menu (web), only when the user has both roles | Selected role in `secondaryContainer` |
| 4 | Remove driver role | Text button in driver Account, only while no documents are uploaded and no fee is paid | "I don't want to drive. Remove driver account" then a confirm dialog |

## States

| State | Show |
|---|---|
| One role | "Drive with us" or "Book a driver" list item, no segmented button |
| Both roles | Segmented button, no add item |
| Switching | Linear progress under the app bar, then the other home |
| Remove not allowed | Text "Contact support to remove your driver account." |

## From and to

| From | To |
|---|---|
| [customer/my-account.md](../customer/my-account.md), [driver/my-profile.md](../driver/my-profile.md), web header | This block |
| Add driver role, Continue | [driver-onboarding/personal-details.md](../driver-onboarding/personal-details.md) |
| Add customer role, Continue | [customer/home.md](../customer/home.md) |
| Switch | The other role's home |

## Stitch prompt (mobile)

```
Screen: Customer account with an "add role" bottom sheet open.
Behind: small top app bar "Account", a card of list items, one of them
"Drive with us" / "Earn by driving" with a steering wheel icon and chevron.
Bottom navigation bar: Home, Bookings, Support, Account (selected).
Front: a modal bottom sheet with a drag handle, title "Add a driver account?",
body "You keep your customer account. You'll upload your licence and documents next.",
full-width filled button "Continue" (#33618D) and a text button "Cancel".
```

Follow-up: `Show the same account screen for a user with both roles: replace the "Drive with us" item with a segmented button "Customer / Driver", Customer selected (#D6E4F7).`

## Stitch prompt (web)

```
Screen: Web header account menu, 1440 wide. Top bar with "mera-driver" on the left,
nav links, and an avatar button on the right with an open menu below it.
The menu holds: name and phone, a segmented button "Customer / Driver" (Customer selected, #D6E4F7),
menu items "My profile", "My bookings", a divider, and "Sign out".
```

Dark follow-up: use the one in [sign-in.md](./sign-in.md).
