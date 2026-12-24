---
screen: KYC status
area: driver-onboarding
spec: ../../add-a-driver/kyc-status-tracking/kyc-status-tracking.md
status: Draft
updated: 2026-12-21
---

# KYC status

What the driver sees after submitting, and every time they open the app until approved. The status tells them what happens next, and what to fix if changes are requested. Only comments marked driver-visible show here. An approved driver goes to [driver/home.md](../driver/home.md).

| Users | Driver (submitted) |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small | "Application" |
| 2 | Status | Card on a tone by status, icon 48dp, headline, body | See table |
| 3 | Progress | Vertical stepper as list items with dots | Submitted, In review, Decision |
| 4 | Fixes | Card, list items with chevrons, only for `changes_requested` | Each flagged item and the comment, tapping opens that screen |
| 5 | Action | Filled button, only when a fix is needed or resubmit is possible | "Fix and resubmit" |
| 6 | Help | Text button | "Contact Support" |

### Status tones

| Status | Tone | Headline | Body |
|---|---|---|---|
| `submitted` | `surfaceContainer` | "Application received" | "We will start the review soon" |
| `under_review` | `secondaryContainer` | "We are checking your documents" | "This usually takes a few days" |
| `changes_requested` | `tertiaryContainer` | "A few things need fixing" | "Update the items below and resubmit" |
| `approved` | `primaryContainer` | "You are approved" | "Go online to start getting jobs" with filled button "Go to home" |
| `unapproved` | `errorContainer` | "We could not approve your application" | Reason from the reviewer, the fee rule line, "Contact Support" |
| `pending` (a required document was lost) | `tertiaryContainer` | "Add your missing document" | Name of the document |

## States

| State | Show |
|---|---|
| Loading | Skeleton card |
| Offline | Offline banner, last known status |
| Notified | The same text arrives as an in-app notification |

## From and to

| From | To |
|---|---|
| [fee-and-consent.md](./fee-and-consent.md), app start while not approved | This screen |
| Fix item | [documents.md](./documents.md), [personal-details.md](./personal-details.md) or [job-preferences.md](./job-preferences.md) |
| "Go to home" | [driver/home.md](../driver/home.md) |
| "Contact Support" | [driver/support.md](../driver/support.md) |

## Stitch prompt

```
Screen: KYC status, changes requested. Small top app bar titled "Application".
A card on #F1DAFF with an edit icon 48dp, headline "A few things need fixing", body "Update the items below and resubmit".
A vertical stepper with 3 dots: Submitted (done), In review (done), Decision (current).
A card "To fix" with 2 list items and chevrons: "Driving licence: photo is blurry", "Photo: face not clear".
A full-width filled button "Fix and resubmit" (#33618D) and a text button "Contact Support".
```
