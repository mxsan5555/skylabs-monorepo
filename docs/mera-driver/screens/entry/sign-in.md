---
screen: Sign in
area: entry
spec: ../../customer/customer-sign-in/customer-sign-in.md
status: Draft
updated: 2026-12-21
---

# Sign in

One screen for customers and drivers. The user enters a mobile number or an email and gets a one-time code (OTP), or continues with Google. There is no password. The same screen creates the account on first use.

| Users | Customer, driver (staff use the web portal only) |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | No title |
| 2 | Headline and line | Headline, body | "Sign in or create account" / "We will send a 6 digit code" |
| 3 | Method switch | Segmented button, 2 options | "Mobile" / "Email" |
| 4 | Input | Outlined text field | Mobile: prefix "+91", number keypad. Email: email keypad. Label and supporting text under the field |
| 5 | Primary action | Filled button, full width | "Send code" (disabled until the input is valid) |
| 6 | Divider | Divider with "or" | |
| 7 | Google | Outlined button, full width, Google logo | "Continue with Google" |
| 8 | Legal line | Body small | Terms and Privacy links |

## States

| State | Show |
|---|---|
| Default | Mobile selected, empty field |
| Invalid input | Field in error state, "Enter a 10 digit mobile number" |
| Sending | Button shows a progress indicator, field disabled |
| Too many tries | Inline error card, "Too many tries. Try again in {minutes} minutes" |
| Blocked account | Dialog, "This account is blocked. Contact support", button "Contact support" |

## From and to

| From | To |
|---|---|
| [customer-welcome.md](./customer-welcome.md), [driver-welcome.md](./driver-welcome.md), "Book" on a driver profile | This screen |
| "Send code" | [otp-verify.md](./otp-verify.md) |
| Google success, customer | [customer/home.md](../customer/home.md) or the page they came from |
| Google success, driver | [driver/home.md](../driver/home.md) or [driver-onboarding/personal-details.md](../driver-onboarding/personal-details.md) |

## Stitch prompt

```
Screen: Sign in. Small top app bar with back arrow, no title.
Headline "Sign in or create account", body line "We will send a 6 digit code".
A segmented button with 2 options, "Mobile" (selected) and "Email".
An outlined text field, label "Mobile number", prefix "+91", helper text "We never share your number".
A full-width filled button "Send code" (#33618D), shown disabled.
Then a divider with the word "or", then a full-width outlined button with a Google logo
and "Continue with Google".
At the bottom a small grey line about Terms and Privacy with the two words as links.
```
