---
screen: Onboarding, fee and consent
area: driver-onboarding
spec: ../../add-a-driver/consent-and-fee/consent-and-fee.md
status: Draft
updated: 2026-12-21
---

# Onboarding: fee and consent

Step 4 of 4, the submit step. The driver reads the terms, which say the application fee is not refunded if KYC fails. Then pays. Submit stays disabled until the consent is ticked and the payment is confirmed. The amount comes from [pricing-config](../../pricing-config/pricing-config.md), never typed into the screen.

| Users | Driver (new) |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Submit application" |
| 2 | Step indicator | Text and linear progress | "Step 4 of 4: Submit" |
| 3 | Summary | Card on `surfaceContainer`, 3 list items with check icons | "Details done", "Documents done", "Preferences done" |
| 4 | Fee | Card on `primaryContainer`, amount in `primary`, one line | "Application fee ₹ {fee}" / "Not refunded if KYC fails" |
| 5 | Consent | Checkbox row, link text | "I accept the Terms and the fee rule" |
| 6 | Sticky bar | Filled button, disabled until consent | "Pay ₹ {fee} and submit" |

## States

| State | Show |
|---|---|
| Consent not ticked | Button disabled |
| Paying | Razorpay sheet, button progress |
| Payment failed | Inline error card, "Payment did not go through", "Try again" |
| Payment pending | "We are confirming your payment" |
| Paid and submitted | Moves to [kyc-status.md](./kyc-status.md) |
| Incomplete application (422) | Card lists the sections to fix, each a link |

## From and to

| From | To |
|---|---|
| [job-preferences.md](./job-preferences.md) | This screen |
| Submitted | [kyc-status.md](./kyc-status.md) |

## Stitch prompt

```
Screen: Driver onboarding step 4, submit. Small top app bar with back arrow, title "Submit application".
Text "Step 4 of 4: Submit" with a linear progress bar at 100%.
A card (#ECEEF4) with 3 list items and check icons: Details done, Documents done, Preferences done.
A card on #D0E4FF "Application fee ₹ 500" with the amount in #33618D and a line "Not refunded if KYC fails".
A checkbox row "I accept the Terms and the fee rule" with links.
Sticky bottom bar: full-width filled button "Pay ₹ 500 and submit" (#33618D), shown disabled.
```
