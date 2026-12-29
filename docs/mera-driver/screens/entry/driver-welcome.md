---
screen: Driver welcome
area: entry
spec: ../../add-a-driver/add-a-driver.md, ../../sign-in/sign-in.md
status: Draft
updated: 2026-12-25
---

# Driver welcome

Explains how a driver joins in 3 steps, then leads to sign-in. The registration fee and documents are shown only as step names. Amounts come from [pricing-config](../../pricing-config/pricing-config.md).

| Users | Visitor choosing "I am a driver" |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | No title |
| 2 | Headline | Headline medium | "Drive for customers near you" |
| 3 | Steps | One card (`surfaceContainer`) with 3 numbered list items | "1 Add your details and documents" / "2 We verify you (KYC)" / "3 Go online and accept jobs" |
| 4 | Keep ready | Card (outlined), chips | Chips: "Driving licence", "Aadhaar", "Photo", "Bank or UPI" |
| 5 | Primary action | Filled button, full width | "Become a driver" |
| 6 | Secondary action | Text button | "I already have an account. Sign in" |

## States

| State | Show |
|---|---|
| Default | As above |
| Signed-in driver | Skip this screen, go to driver Home |

## From and to

| From | To |
|---|---|
| [role-choice.md](./role-choice.md) | This screen |
| "Become a driver" | [sign-in.md](./sign-in.md) with `intent=driver`, then [create-account.md](./create-account.md) (driver preselected), then [driver-onboarding/personal-details.md](../driver-onboarding/personal-details.md) |
| "Sign in" | [sign-in.md](./sign-in.md) with `intent=driver` |

## Stitch prompt

```
Screen: Driver welcome. Small top app bar with back arrow, no title.
Headline "Drive for customers near you". One card (#ECEEF4, 12dp) with 3 numbered list
items: "Add your details and documents", "We verify you (KYC)", "Go online and accept jobs".
Under it an outlined card titled "Keep ready" with 4 assist chips: Driving licence,
Aadhaar, Photo, Bank or UPI.
Bottom: full-width filled button "Become a driver" (#33618D), then a text button
"I already have an account. Sign in".
```
