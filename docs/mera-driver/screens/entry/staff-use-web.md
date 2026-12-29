---
screen: Staff use the web portal
area: entry
spec: ../../sign-in/sign-in.md
status: Draft
updated: 2026-12-25
---

# Staff use the web portal

Mobile only. Shown when a staff account signs in on the Flutter app. The app has already signed the user out, so nothing staff-only is ever shown on mobile.

| Users | Super Admin, Admin, Data Entry Operator, Sales & Marketing, KYC Validator, Support, Contributor |
|---|---|
| Platforms | Flutter only. On web, staff land on `/account` |

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Icon | Icon 48dp, `primary` | Desktop computer |
| 2 | Headline and line | Headline, body | "Use the web portal" / "Staff accounts use the web portal at {portalUrl}." (open question 3 in the spec) |
| 3 | Primary action | Filled button, full width | "Copy link" (snackbar "Link copied") |
| 4 | Secondary action | Text button | "Sign in with another account" (back to [sign-in.md](./sign-in.md)) |

No top app bar, no bottom bar.

## From and to

| From | To |
|---|---|
| [otp-verify.md](./otp-verify.md) or Google, staff-only roles | This screen |
| "Sign in with another account" | [sign-in.md](./sign-in.md) |

## Stitch prompt (mobile)

```
Screen: Staff use the web portal. No app bar, no bottom bar. Content centred vertically.
A 48dp desktop computer icon in #33618D. Headline "Use the web portal".
Body "Staff accounts use the web portal. Open it on your computer: [portal link]."
Full-width filled button "Copy link" (#33618D), under it a text button
"Sign in with another account".
```

Dark follow-up: use the one in [sign-in.md](./sign-in.md).
