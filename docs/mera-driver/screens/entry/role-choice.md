---
screen: Role choice
area: entry
spec: ../../sign-in/sign-in.md, ../../roles.md
status: Draft
updated: 2026-12-25
---

# Role choice

First screen after the splash. The visitor says whether they need a driver or are a driver. The choice only sets `intent`, which preselects the type on [create-account.md](./create-account.md) for a new account. It never assigns a role by itself. One login can hold both roles, see [add-role.md](./add-role.md).

| Users | New visitor, signed-out user |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Logo and name | Icon 48dp, headline | "mera-driver" |
| 2 | Line | Body | "Verified drivers, when you need them" |
| 3 | Customer card | Filled-tonal card, icon, title, one line | "I need a driver" / "Find and book a verified driver" |
| 4 | Driver card | Outlined card, icon, title, one line | "I am a driver" / "Get jobs and earn" |
| 5 | Language | Text button, icon | "English" (opens a bottom sheet of languages, see [languages.md](../../navigation/languages.md)) |

No filled button. The two cards are the actions, so the screen has no competing action.

## States

| State | Show |
|---|---|
| Default | As above |
| Signed-in user | Skip this screen, go to their landing |
| "I already have an account" | Text button under the cards, opens [sign-in.md](./sign-in.md) with no intent |
| Language sheet open | Bottom sheet, list items with a radio, one per language |

## From and to

| From | To |
|---|---|
| Splash | This screen |
| "I need a driver" | [customer-welcome.md](./customer-welcome.md) |
| "I am a driver" | [driver-welcome.md](./driver-welcome.md) |

## Stitch prompt

```
Screen: Role choice, first screen of the app. No app bar, no bottom bar.
Top: 48dp car-key icon in #33618D and the name "mera-driver" as a headline, then one
line "Verified drivers, when you need them". 24dp gap.
Two full-width cards stacked with 16dp between them. Card 1 (tonal, #D6E4F7): leading
icon, title "I need a driver", one line "Find and book a verified driver", trailing chevron.
Card 2 (outlined, #C2C7CF border, #F8F9FF fill): leading icon, title "I am a driver",
one line "Get jobs and earn", trailing chevron.
Under the cards a text button "I already have an account. Sign in".
Bottom: a text button with a globe icon "English". No filled button.
```
