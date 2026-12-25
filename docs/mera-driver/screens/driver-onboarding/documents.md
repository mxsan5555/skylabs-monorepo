---
screen: Onboarding, documents
area: driver-onboarding
spec: ../../add-a-driver/document-upload/document-upload.md
status: Draft
updated: 2026-12-21
---

# Onboarding: documents

Step 2 of 4. A checklist of required documents, each opening a small form. Document types and which details each needs come from the lookups API. Preferences unlocks when the required set is complete. Aadhaar is stored per the legal rule in the spec.

| Users | Driver (new) |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Documents" |
| 2 | Step indicator | Text and linear progress | "Step 2 of 4: Documents" |
| 3 | Checklist | One card with list items, leading icon (check, upload), trailing status | "Driving licence" Required, "Police verification" Required, "Aadhaar", "Photo ID" and others as the type list defines. Status: "Add", "Uploaded", "Expires in 40 days" |
| 4 | Sticky bar | Filled button, disabled until required items are done | "Next: Preferences" |

### One document form (bottom sheet or full screen)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Title | Top app bar | Document type name |
| 2 | Details | Outlined text fields | Number, issue date, expiry date (date pickers) as the type needs |
| 3 | Files | Two upload tiles (front, back), 1 or 2 files | Camera or gallery. Shows a thumbnail after upload |
| 4 | Action | Filled button | "Save document" |

## States

| State | Show |
|---|---|
| Missing | List item shows "Required" in `onSurfaceVariant` |
| Uploading | Linear progress in the tile |
| Wrong file | Tile error text, "Use a JPG, PNG or PDF up to 5 MB" |
| Expiring or expired | Badge on `tertiaryContainer` or `errorContainer` with the date |
| Changes requested by KYC | Banner at the top "Fix 1 document", item marked with the comment |

## From and to

| From | To |
|---|---|
| [personal-details.md](./personal-details.md) | This screen |
| "Next: Preferences" | [job-preferences.md](./job-preferences.md) |

## Stitch prompt

```
Screen: Driver onboarding step 2, documents checklist. Small top app bar with back arrow, title "Documents".
Text "Step 2 of 4: Documents" with a linear progress bar at 50%.
One card (#ECEEF4) with 5 list items and trailing status text: Driving licence "Uploaded" with a check icon,
Police verification "Add" Required, Aadhaar "Add", Photo ID "Add", Vehicle papers "Add".
Sticky bottom bar: full-width filled button "Next: Preferences" (#33618D), shown disabled.
```
