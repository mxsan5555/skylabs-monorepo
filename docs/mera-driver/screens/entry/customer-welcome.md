---
screen: Customer welcome
area: entry
spec: ../../customer/customer.md, ../../sign-in/sign-in.md
status: Draft
updated: 2026-12-25
---

# Customer welcome

Explains what the customer gets in 3 short points, then leads to search or sign-in. Search is public, so a visitor can look at drivers before signing in.

| Users | Visitor choosing "I need a driver" |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | No title |
| 2 | Headline | Headline medium | "Book a driver you can trust" |
| 3 | Benefits | One card (`surfaceContainer`) with 3 list items, leading icons | "Verified drivers: KYC checked before they work" / "Pick your own driver: see profile, rating and languages" / "Pay after the trip: postpaid, no advance" |
| 4 | Primary action | Filled button, full width | "Find a driver" |
| 5 | Secondary action | Text button | "I already have an account. Sign in" |
| 6 | Legal line | Body small | "By continuing you accept the Terms and Privacy" (links) |

## States

| State | Show |
|---|---|
| Default | As above |
| Signed-in customer | Skip this screen, go to Home |

## From and to

| From | To |
|---|---|
| [role-choice.md](./role-choice.md) | This screen |
| "Find a driver" | [customer/search.md](../customer/search.md) |
| "Sign in" | [sign-in.md](./sign-in.md) with `intent=customer` |

## Stitch prompt

```
Screen: Customer welcome. Small top app bar with back arrow, no title.
Headline "Book a driver you can trust". Below, one card (#ECEEF4, 12dp) containing 3
list items with leading icons: "Verified drivers" with supporting text "KYC checked before they work";
"Pick your own driver" with "See profile, rating and languages"; "Pay after the trip" with "Postpaid, no advance".
Bottom area: one full-width filled button "Find a driver" (#33618D), under it a text
button "I already have an account. Sign in", then a small grey line about Terms and Privacy with the two words as links.
```
