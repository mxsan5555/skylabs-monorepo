---
screen: Sign in
area: entry
spec: ../../sign-in/sign-in.md
status: Draft
updated: 2026-12-25
---

# Sign in

One screen for everyone: customer, driver and staff. The user enters a mobile number or an email and gets a 6 digit code, or continues with Google. There is no password and no "I am a driver / customer" question here. The account type is asked only once, for a new account, on [create-account.md](./create-account.md).

| Users | Customer, driver, staff (staff on web only) |
|---|---|
| Platforms | Flutter `/sign-in`, Angular web `/sign-in?redirectTo=&intent=` |

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | No title |
| 2 | Headline and line | Headline, body | "Sign in or create account" / "We'll send a 6 digit code" |
| 3 | Intent chip | Assist chip, only when `intent` is set | "Booking a driver" or "Joining as a driver". Tells the user what a new account will be. No chip without an intent |
| 4 | Input | Outlined text field, one field | Label "Mobile number or email". Detects the type. Mobile shows a "+91" prefix. Supporting text "We never share your details" |
| 5 | Primary action | Filled button, full width | "Send code" (disabled until valid) |
| 6 | Divider | Divider with "or" | |
| 7 | Google | Outlined button, full width, Google logo | "Continue with Google" |
| 8 | Legal line | Body small | Terms and Privacy links |

### Web (expanded, 840dp and wider)

Two panes in a 1280 max-width container. Left pane: the same form as above in a card (`surfaceContainerLow`, 12dp corners, 440dp wide). Right pane: one line of brand copy and one simple photo on `secondaryContainer`. Under 840dp the web page uses the mobile layout. Staff sign in here too, with the same form.

## States

| State | Show |
|---|---|
| Default | Empty field, no chip |
| With intent | Chip "Joining as a driver" above the field |
| Invalid input | Field in error state, "Enter a valid phone number or email." |
| Sending | Button shows a progress indicator, field disabled |
| Resend too soon | Supporting text "You can send a new code in 30 seconds." |
| Blocked account | Dialog "Your account is blocked. Contact support." with "Contact support" |
| Session expired (web, `?sessionExpired=1`) | Banner on `surfaceContainer`, "Your session has ended. Sign in again." |
| Offline | Banner "No connection. Check your internet and try again." |

## From and to

| From | To |
|---|---|
| [role-choice.md](./role-choice.md), [customer-welcome.md](./customer-welcome.md), [driver-welcome.md](./driver-welcome.md) (these set `intent`), header "Sign in" (no intent), any guarded page (`redirectTo`) | This screen |
| "Send code" | [otp-verify.md](./otp-verify.md) |
| Google, new account | [create-account.md](./create-account.md) |
| Google, existing account | Role landing (see [otp-verify.md](./otp-verify.md), To) |

## Stitch prompt (mobile)

```
Screen: Sign in. Small top app bar with back arrow, no title.
Headline "Sign in or create account", body line "We'll send a 6 digit code".
An assist chip with a steering wheel icon "Joining as a driver".
One outlined text field, label "Mobile number or email", prefix "+91",
supporting text "We never share your details".
A full-width filled button "Send code" (#33618D), shown disabled.
A divider with the word "or", then a full-width outlined button with a Google logo
"Continue with Google".
At the bottom a small grey line about Terms and Privacy with the two words as links.
```

## Stitch prompt (web)

```
Screen: Sign in, web, 1440 x 900, desktop. No sidebar.
Small top bar with the "mera-driver" name on the left and a "English" text button on the right.
Centre a 1280 wide container with two panes, 24dp gap.
Left pane: a card (#F2F3F9, 12dp corners, 440 wide, 24dp padding) holding exactly the mobile
sign-in form: headline "Sign in or create account", body "We'll send a 6 digit code",
one outlined text field "Mobile number or email", full-width filled button "Send code" (#33618D),
divider "or", outlined button "Continue with Google", small Terms and Privacy line.
Right pane: a #D6E4F7 panel with 12dp corners, one headline "Verified drivers, when you need them",
one body line "Customers, drivers and staff sign in here", one simple photo of a driver at a car.
One filled button on the page only.
```

## Dark follow-up (both)

```
Same screen in dark theme: background #101418, card #191C20, panel #3B4857,
text #E0E2E8, secondary text #C2C7CF, filled button #9ECAFC with text #003256,
dividers #42474E. Keep layout identical.
```
