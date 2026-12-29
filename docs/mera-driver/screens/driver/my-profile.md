---
screen: Driver profile (own)
area: driver
spec: ../../add-a-driver/profile-change-requests/profile-change-requests.md
status: Draft
updated: 2026-12-21
---

# Driver profile (own)

The driver's account hub and their own profile. Some changes are applied at once. Changes to KYC items (documents, phone, email) go to Admin as a request ([profile-change-requests](../../add-a-driver/profile-change-requests/profile-change-requests.md)).

| Users | Driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small | "Account" |
| 2 | Identity | Photo 72dp, name, rating, "KYC verified" badge | "Suresh K, 4.7 (120)" |
| 3 | Documents alert | Card on `tertiaryContainer`, only if a document expires soon | "Driving licence expires in 12 days", tonal button "Update" |
| 4 | Profile list | List items in one card | "Personal details", "Documents", "Job preferences", "Vehicles" |
| 5 | Money list | List items | "Earnings and payments", "Bank or UPI" |
| 6 | App list | List items | "Notifications", "Language", "Terms", "Privacy", "Support" |
| 7 | Role switch | Segmented button, only if both roles | "Driver / Customer" |
| 8 | Sign out | Text button | "Sign out" |
| 9 | Bottom bar | Navigation bar, Account selected | |

Sub screens reuse the onboarding screens in edit mode ([personal-details.md](../driver-onboarding/personal-details.md), [documents.md](../driver-onboarding/documents.md), [job-preferences.md](../driver-onboarding/job-preferences.md)). A KYC field shows a lock icon and the action "Request change".

## States

| State | Show |
|---|---|
| Pending change request | Badge "Waiting for approval" on the item |
| Change declined | Snackbar and badge with the reason |
| Document expiring | Block 3 shown |

## From and to

| From | To |
|---|---|
| Bottom bar | This screen |
| "Earnings and payments" | [earnings-and-payments.md](./earnings-and-payments.md) |
| "Support" | [support.md](./support.md) |
| Role switch to Customer | [customer/home.md](../customer/home.md) |

## Stitch prompt

```
Screen: Driver account. Small top app bar titled "Account".
Photo 72dp, name "Suresh K", rating "4.7 (120)", a tonal badge "KYC verified".
A card on #F1DAFF "Driving licence expires in 12 days" with a tonal button "Update".
Three cards of list items with leading icons and chevrons: (Personal details, Documents, Job preferences, Vehicles),
(Earnings and payments, Bank or UPI), (Notifications, Language, Terms, Privacy, Support).
A text button "Sign out". Bottom navigation bar: Home, Requests, Trips, Account (selected).
```
