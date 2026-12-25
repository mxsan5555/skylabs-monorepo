---
screen: Onboarding, personal details
area: driver-onboarding
spec: ../../add-a-driver/personal-details/personal-details.md
status: Draft
updated: 2026-12-21
---

# Onboarding: personal details

Step 1 of 4. Six sections (Personal, Address, Health, Bank, Education, Employment), each saved on its own. On mobile each section is one screen in a short list, so the driver finishes one small thing at a time. The first save creates the draft application. Field rules are in the spec.

| Users | Driver (new) |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Your details" |
| 2 | Step indicator | Text and linear progress | "Step 1 of 4: Details" |
| 3 | Section list | List items in one card, leading status icon (check, dot), chevron | "Personal", "Address", "Health", "Bank", "Education", "Employment". Required sections show "Required" |
| 4 | Sticky bar | Filled button, disabled until required sections are done | "Next: Documents" |

### One section (example: Personal)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Personal" |
| 2 | Photo | Photo 96dp with camera icon button, helper text | "Add a clear face photo (JPG or PNG, up to 5 MB)" |
| 3 | Fields | Outlined text fields in one card, 16dp apart | First name, last name, date of birth (date picker), phone (verified badge), gender (segmented), languages (chips), emergency contact |
| 4 | Sticky bar | Filled button | "Save" |

## States

| State | Show |
|---|---|
| Section done | Check icon on its row |
| Field error | Field in error state with the rule, for example "Age must be 18 or over" |
| Phone not verified | Tonal button "Verify phone" opens [otp-verify.md](../entry/otp-verify.md) pattern |
| Saved | Snackbar "Saved" |
| Draft resumed | Opens on the first section that is not done |

## From and to

| From | To |
|---|---|
| [driver-welcome.md](../entry/driver-welcome.md), [sign-in.md](../entry/sign-in.md) | This screen |
| "Next: Documents" | [documents.md](./documents.md) |

## Stitch prompt

```
Screen: Driver onboarding step 1, section list. Small top app bar with back arrow, title "Your details".
Text "Step 1 of 4: Details" with a linear progress bar at 25%.
One card (#ECEEF4) with 6 list items, each with a leading status icon (check or empty dot) and a chevron:
Personal (check), Address (check), Health, Bank, Education, Employment; required ones carry a small "Required" label.
Sticky bottom bar: full-width filled button "Next: Documents" (#33618D), shown disabled.
```
