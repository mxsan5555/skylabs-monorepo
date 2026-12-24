---
screen: Verify code
area: entry
spec: ../../customer/customer-sign-in/customer-sign-in.md
status: Draft
updated: 2026-12-21
---

# Verify code

The user types the 6 digit code sent to the mobile or email. After success a new customer goes to profile setup and a returning user goes to Home.

| Users | Customer, driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | No title |
| 2 | Headline and line | Headline, body | "Enter the code" / "Sent to +91 98xxxxxx21" with a text button "Change" |
| 3 | Code input | 6 outlined text fields, one digit each, 48dp wide | Autofill from SMS |
| 4 | Resend | Text button, disabled with a countdown | "Resend code in 0:30" then "Resend code" |
| 5 | Primary action | Filled button, full width | "Verify" |

## States

| State | Show |
|---|---|
| Default | Empty fields, first focused |
| Wrong code | All 6 fields in error state, "That code is not right. {n} tries left" |
| Expired | Inline message, "This code expired", "Resend code" enabled |
| Verifying | Button shows a progress indicator |
| Locked | Inline error card, "Too many tries. Try again later" |

## From and to

| From | To |
|---|---|
| [sign-in.md](./sign-in.md) | This screen |
| Verify, new customer | [customer/my-account.md](../customer/my-account.md) (profile setup), then [customer/home.md](../customer/home.md) |
| Verify, returning customer | [customer/home.md](../customer/home.md) |
| Verify, driver | [driver/home.md](../driver/home.md), or onboarding if the application is not complete |

## Stitch prompt

```
Screen: Verify code. Small top app bar with back arrow, no title.
Headline "Enter the code", body "Sent to +91 98xxxxxx21" with a small text button "Change" beside it.
Six outlined single-digit text fields in a row, 48dp wide, 8dp apart, first one focused.
Under them a text button "Resend code in 0:30" (disabled look).
Bottom: full-width filled button "Verify" (#33618D).
```
