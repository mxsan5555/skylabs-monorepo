---
screen: Verify code
area: entry
spec: ../../sign-in/sign-in.md
status: Draft
updated: 2026-12-25
---

# Verify code

The user types the 6 digit code sent to the mobile or email. After success the server's roles decide where they go. A new account goes to [create-account.md](./create-account.md) first.

| Users | Customer, driver, staff (staff on web only) |
|---|---|
| Platforms | Flutter `/otp`, Angular web `/otp` |

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | No title |
| 2 | Headline and line | Headline, body | "Enter the code" / "Sent to 98•••••210" with a text button "Change" |
| 3 | Code input | 6 outlined text fields, one digit each, 48dp wide | Autofill from SMS on mobile, paste on web |
| 4 | Resend | Text button, disabled with a countdown | "Resend code in 0:30", then "Resend code" |
| 5 | Primary action | Filled button, full width | "Verify" |

### Web (expanded, 840dp and wider)

Same two-pane frame as [sign-in.md](./sign-in.md). The left card holds this form. The right pane stays the same.

## States

| State | Show |
|---|---|
| Default | Empty fields, first focused |
| Wrong code | All 6 fields in error state, "That code is wrong. 2 tries left." |
| Expired or used up | Inline message "This code has expired. Send a new one.", "Resend code" enabled |
| Verifying | Button shows a progress indicator |
| Blocked account | Dialog "Your account is blocked. Contact support." |

## From and to

| From | To |
|---|---|
| [sign-in.md](./sign-in.md) | This screen |
| New account (customer or driver) | [create-account.md](./create-account.md) |
| Customer | `redirectTo` if allowed, else [customer/home.md](../customer/home.md) |
| Driver | [driver/home.md](../driver/home.md), with remaining KYC steps until approved |
| Customer and driver | The last role used (`lastActiveRole`), with the role switch |
| Staff on web | `/account` dashboard |
| Staff on mobile | [staff-use-web.md](./staff-use-web.md) |

## Stitch prompt (mobile)

```
Screen: Verify code. Small top app bar with back arrow, no title.
Headline "Enter the code", body "Sent to 98•••••210" with a small text button "Change" beside it.
Six outlined single-digit text fields in a row, 48dp wide, 8dp apart, first one focused.
Under them a text button "Resend code in 0:30" (disabled look).
Bottom: full-width filled button "Verify" (#33618D).
```

## Stitch prompt (web)

```
Screen: Verify code, web, 1440 x 900. Same frame as the web sign-in screen: top bar with
"mera-driver", 1280 container, two panes. Left card (#F2F3F9, 12dp, 440 wide) holds:
headline "Enter the code", body "Sent to 98•••••210" with text button "Change",
six outlined single-digit fields in a row, text button "Resend code in 0:30" (disabled),
full-width filled button "Verify" (#33618D). Right pane unchanged (#D6E4F7 panel, headline, photo).
```

Dark follow-up: use the one in [sign-in.md](./sign-in.md).
