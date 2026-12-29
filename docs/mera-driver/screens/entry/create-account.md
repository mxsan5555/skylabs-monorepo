---
screen: Create your account
area: entry
spec: ../../sign-in/sign-in.md
status: Draft
updated: 2026-12-25
---

# Create your account

Shown once, only for a new account, after the code or Google is verified. The user picks how they will use mera-driver, so nobody becomes a customer or a driver by accident. The entry button preselects the type. With no entry button, nothing is selected.

| Users | New customer, new driver. Never staff (staff accounts exist already, so staff never reach this screen) |
|---|---|
| Platforms | Flutter, Angular web |

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow (back signs out the half-created session) | No title |
| 2 | Headline | Headline | "Create your account" |
| 3 | Type choice | Radio group as 2 cards (fieldset + legend "How will you use mera-driver?"), chosen card on `secondaryContainer` | "Book a driver" / "Hire a driver for your car". "Drive with us" / "Earn by driving. Needs KYC" |
| 4 | Driver note | Supporting text under the driver card, only when it is chosen | "You'll upload your licence and documents next." |
| 5 | First name | Outlined text field | Label "First name", `autocomplete="given-name"` |
| 6 | Consent | Checkbox list item | "I agree to the Terms and Privacy Policy" (links) |
| 7 | Primary action | Filled button, full width | "Create account". Disabled until a type, a name and consent are set |
| 8 | Staff line | Body small, `onSurfaceVariant` | "Joining as staff? Ask your Admin for an invite. Don't create an account here." |

### Web (expanded, 840dp and wider)

Same two-pane frame as [sign-in.md](./sign-in.md). The two type cards sit side by side inside the left card when it is wide enough, otherwise stacked.

## States

| State | Show |
|---|---|
| No intent | Neither card selected, button disabled |
| From "Book a driver" | Customer card selected |
| From "Drive with us" | Driver card selected, driver note shown |
| Submit with no type | Error text on the group, "Choose how you'll use mera-driver." |
| Creating | Button shows a progress indicator |
| Server error | Inline error card "Something went wrong. Try again in a minute." |

## From and to

| From | To |
|---|---|
| [otp-verify.md](./otp-verify.md) or Google, new account | This screen |
| Book a driver | `redirectTo` if set, else [customer/home.md](../customer/home.md) |
| Drive with us | [driver-onboarding/personal-details.md](../driver-onboarding/personal-details.md) |

## Stitch prompt (mobile)

```
Screen: Create your account. Small top app bar with back arrow, no title.
Headline "Create your account". A group label "How will you use mera-driver?".
Two full-width selectable cards stacked, 8dp apart, each with a radio on the left, an icon,
a title and one line:
Card 1 "Book a driver" / "Hire a driver for your car" (unselected, outlined #C2C7CF).
Card 2 "Drive with us" / "Earn by driving. Needs KYC" (selected, fill #D6E4F7, radio #33618D),
under it small grey text "You'll upload your licence and documents next."
16dp gap. Outlined text field "First name". A checkbox row "I agree to the Terms and Privacy Policy"
with the two words as links.
Full-width filled button "Create account" (#33618D).
Under it small grey text "Joining as staff? Ask your Admin for an invite. Don't create an account here."
```

Variant follow-up: `Show the same screen with neither card selected and the "Create account" button disabled.`

## Stitch prompt (web)

```
Screen: Create your account, web, 1440 x 900. Same frame as the web sign-in screen:
top bar, 1280 container, two panes. Left card (#F2F3F9, 12dp, 520 wide) holds the mobile form,
with the two type cards "Book a driver" and "Drive with us" side by side (radio, icon, title, one line),
"Drive with us" selected on #D6E4F7. Then "First name" field, consent checkbox,
full-width filled button "Create account" (#33618D), and the small staff line.
Right pane unchanged.
```

Dark follow-up: use the one in [sign-in.md](./sign-in.md).
