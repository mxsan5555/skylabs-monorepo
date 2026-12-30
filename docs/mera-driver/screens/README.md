# mera-driver screens

Mobile-first screen briefs for the Flutter app (Material 3). One file per screen. Each file holds the layout, the states and a ready-to-paste prompt for [stitch.google.com](https://stitch.google.com). Behaviour, API and rules stay in the feature specs. A screen file links to its spec and never repeats it.

Status: Draft. Review each screen, then generate it in Stitch.

## How to use with Stitch

1. Create a Stitch project, choose **Mobile**.
2. Paste the **master prompt** below once, as the first prompt.
3. Paste one screen's **Stitch prompt** at a time. Generate, review, then refine with short follow-ups ("make the price smaller", "move the button into a bottom bar").
4. Check the result against the **review checklist** below.
5. Put the Stitch link or exported image beside the screen file when approved, and set the status to Approved.

## Design rules

| Rule | Value |
|---|---|
| Tokens | `packages/design-tokens/mera-driver/theme.json`, `schemes.light`. The seed `#1175BC` only generates the scheme. Use the scheme values. |
| Frame | 360 x 800, mobile first, light theme, English. Entry screens also have a web prompt (1440 x 900, Stitch **Web** project) and a dark follow-up. Hindi copy comes later. |
| Components | Material 3 only: top app bar, navigation bar, buttons (filled, tonal, outlined, text), cards, chips, text fields, list items, segmented buttons, bottom sheets, dialogs, snackbar, progress indicators, badges, switch. No custom widgets. |
| Type | M3 type scale. Title 22, body 16, label 14. |
| Touch targets | 48dp minimum. |
| Corners | 12dp on cards, full on buttons and chips. |

### 60/30/10

| Share | Role | Token (light) | Use |
|---|---|---|---|
| 60% | Base | `surface` `#F8F9FF`, `surfaceContainerLow` `#F2F3F9` | Page background, flat areas |
| 30% | Support | `surfaceContainer` `#ECEEF4`, `secondaryContainer` `#D6E4F7`, `primaryContainer` `#D0E4FF` | Cards, chips, selected nav item, grouped lists |
| 10% | Accent | `primary` `#33618D`, `onPrimary` `#FFFFFF` | The main button, active icon, links, price, focus |

`onSurface` `#191C20` for text, `onSurfaceVariant` `#42474E` for secondary text, `outlineVariant` `#C2C7CF` for dividers. `error` `#BA1A1A` on `errorContainer` `#FFDAD6` for errors only.

### Gestalt layout

| Principle | Rule on screen |
|---|---|
| Proximity | 8dp inside a group, 16dp between groups, 24dp between sections |
| Common region | Related items sit in one card or one list. No loose fields |
| Similarity | Every driver card, booking card and request card has the same shape and order |
| Figure-ground | One filled button per screen. Everything else is tonal, outlined or text |
| Continuity | One column, left-aligned, 16dp side margins |
| Hierarchy | Title, one key fact (status, price or ETA), then details |

### Navigation bars

| App | Items |
|---|---|
| Customer | Home, Bookings, Support, Account |
| Driver | Home, Requests, Trips, Account (earnings sits inside Home and Account) |

Full-screen flows (search results, booking, active trip, onboarding) hide the bar and use a top app bar with a back arrow.

## Master prompt (paste first)

```
Design mobile app screens for "mera-driver", an app where customers book
verified personal drivers in India. Platform: Android, Flutter, Material Design 3.
Frame: 360 x 800, mobile first, light theme, English.

Rules:
1. Use only standard Material 3 components: top app bar, navigation bar, filled /
   tonal / outlined / text buttons, cards, filter and assist chips, text fields,
   list items, segmented buttons, bottom sheets, dialogs, snackbar, progress
   indicators, badges. No custom widgets. No decorative illustrations beyond one
   simple icon or photo per screen.
2. Colors (60/30/10):
   60% background: #F8F9FF and #F2F3F9
   30% cards, chips, selected states: #ECEEF4, #D6E4F7, #D0E4FF
   10% accent, only for the main button, active icon, links, price: #33618D (text on it #FFFFFF)
   Text #191C20, secondary text #42474E, dividers #C2C7CF.
   Error only: #BA1A1A on #FFDAD6.
3. Layout (Gestalt): one column, 16dp side margins, 8dp spacing inside a group,
   16dp between groups, 24dp between sections. Group related items in one card.
   One filled button per screen. Same card shape everywhere. Touch targets at least 48dp.
4. Typography: Material 3 type scale, Roboto. Title 22, body 16, label 14.
5. Corners: 12dp on cards, full on buttons and chips.
6. Keep it minimal. Show only what the user needs for the task on this screen.
7. Use Indian rupee amounts like "₹ 1,200" and Indian names and places.
```

## Review checklist

- [ ] Only Material 3 components
- [ ] One filled button
- [ ] Colors only from the table above, accent under about 10% of the area
- [ ] 16dp side margins, 8 / 16 / 24dp spacing
- [ ] Touch targets 48dp or more
- [ ] Every state in the screen file is covered (empty, loading, error, variants)
- [ ] Text is plain and short

## Screens

### Shared

| Screen | File | Spec |
|---|---|---|
| App shell (bars, snackbar, empty, loading, error) | [app-shell.md](./app-shell.md) | [header.md](../navigation/header.md), [routes.md](../navigation/routes.md) |

### Entry

| Screen | File | Spec |
|---|---|---|
| Role choice (sets `intent` only) | [role-choice.md](./entry/role-choice.md) | [sign-in](../sign-in/sign-in.md), [roles.md](../roles.md) |
| Customer welcome | [customer-welcome.md](./entry/customer-welcome.md) | [customer.md](../customer/customer.md) |
| Driver welcome | [driver-welcome.md](./entry/driver-welcome.md) | [add-a-driver.md](../add-a-driver/add-a-driver.md) |
| Sign in (mobile + web) | [sign-in.md](./entry/sign-in.md) | [sign-in](../sign-in/sign-in.md) |
| Verify code (mobile + web) | [otp-verify.md](./entry/otp-verify.md) | [sign-in](../sign-in/sign-in.md) |
| Create your account (mobile + web) | [create-account.md](./entry/create-account.md) | [sign-in](../sign-in/sign-in.md) |
| Staff use the web portal (mobile) | [staff-use-web.md](./entry/staff-use-web.md) | [sign-in](../sign-in/sign-in.md) |
| Add a role and switch role (mobile + web) | [add-role.md](./entry/add-role.md) | [sign-in](../sign-in/sign-in.md) |

### Customer

| Screen | File | Spec |
|---|---|---|
| Home | [home.md](./customer/home.md) | [driver-search](../customer/driver-search/driver-search.md) |
| Search | [search.md](./customer/search.md) | [driver-search](../customer/driver-search/driver-search.md) |
| Search results | [search-results.md](./customer/search-results.md) | [driver-search](../customer/driver-search/driver-search.md) |
| Driver profile | [driver-profile.md](./customer/driver-profile.md) | [driver-search](../customer/driver-search/driver-search.md) |
| Booking request | [booking-request.md](./customer/booking-request.md) | [booking-request](../customer/booking-request/booking-request.md) |
| Waiting for driver to accept | [booking-awaiting.md](./customer/booking-awaiting.md) | [booking-request](../customer/booking-request/booking-request.md) |
| Driver accepted | [booking-accepted.md](./customer/booking-accepted.md) | [trip-tracking](../customer/trip-tracking/trip-tracking.md) |
| Declined or timed out | [booking-declined.md](./customer/booking-declined.md) | [booking-request](../customer/booking-request/booking-request.md) |
| Driver arriving | [booking-arriving.md](./customer/booking-arriving.md) | [trip-tracking](../customer/trip-tracking/trip-tracking.md) |
| Driver waiting at pickup | [booking-waiting.md](./customer/booking-waiting.md) | [waiting-charges](../customer/waiting-charges/waiting-charges.md) |
| Trip in progress | [trip-in-progress.md](./customer/trip-in-progress.md) | [trip-tracking](../customer/trip-tracking/trip-tracking.md) |
| Trip complete and payment | [trip-complete.md](./customer/trip-complete.md) | [booking-payment](../customer/booking-payment/booking-payment.md) |
| Rate driver | [rate-driver.md](./customer/rate-driver.md) | [driver-rating](../customer/driver-rating/driver-rating.md) |
| Cancel booking | [cancel-booking.md](./customer/cancel-booking.md) | [booking-cancellation-refund](../customer/booking-cancellation-refund/booking-cancellation-refund.md) |
| My bookings | [my-bookings.md](./customer/my-bookings.md) | [my-bookings](../customer/my-bookings/my-bookings.md) |
| Booking detail | [booking-detail.md](./customer/booking-detail.md) | [my-bookings](../customer/my-bookings/my-bookings.md) |
| Payment history | [payment-history.md](./customer/payment-history.md) | [booking-payment](../customer/booking-payment/booking-payment.md) |
| My account | [my-account.md](./customer/my-account.md) | [customer-personal-details](../customer/customer-personal-details/customer-personal-details.md), [customer-driver-preferences](../customer/customer-driver-preferences/customer-driver-preferences.md) |
| Support | [support.md](./customer/support.md) | [routes.md](../navigation/routes.md) |
| Notifications | [notifications.md](./customer/notifications.md) | [routes.md](../navigation/routes.md) |

### Driver

The driver portal has no spec of its own yet. These screens use the booking specs for the driver's side.

| Screen | File | Spec |
|---|---|---|
| Home | [home.md](./driver/home.md) | [roles.md](../roles.md) |
| Incoming request | [incoming-request.md](./driver/incoming-request.md) | [booking-request](../customer/booking-request/booking-request.md) |
| Active trip | [active-trip.md](./driver/active-trip.md) | [trip-tracking](../customer/trip-tracking/trip-tracking.md), [waiting-charges](../customer/waiting-charges/waiting-charges.md) |
| Job history | [job-history.md](./driver/job-history.md) | [my-bookings](../customer/my-bookings/my-bookings.md) |
| Job detail | [job-detail.md](./driver/job-detail.md) | [my-bookings](../customer/my-bookings/my-bookings.md) |
| Earnings and payments | [earnings-and-payments.md](./driver/earnings-and-payments.md) | [pricing-config](../pricing-config/pricing-config.md) |
| My profile | [my-profile.md](./driver/my-profile.md) | [profile-change-requests](../add-a-driver/profile-change-requests/profile-change-requests.md) |
| Support | [support.md](./driver/support.md) | [routes.md](../navigation/routes.md) |

### Driver onboarding

| Screen | File | Spec |
|---|---|---|
| Personal details | [personal-details.md](./driver-onboarding/personal-details.md) | [personal-details](../add-a-driver/personal-details/personal-details.md) |
| Documents | [documents.md](./driver-onboarding/documents.md) | [document-upload](../add-a-driver/document-upload/document-upload.md) |
| Job preferences | [job-preferences.md](./driver-onboarding/job-preferences.md) | [job-preferences](../add-a-driver/job-preferences/job-preferences.md) |
| Fee and consent | [fee-and-consent.md](./driver-onboarding/fee-and-consent.md) | [consent-and-fee](../add-a-driver/consent-and-fee/consent-and-fee.md) |
| KYC status | [kyc-status.md](./driver-onboarding/kyc-status.md) | [kyc-status-tracking](../add-a-driver/kyc-status-tracking/kyc-status-tracking.md) |

## Screen file format

Every screen file has: purpose and users, spec link, layout (top to bottom, one row per block with its M3 component), states, from and to, and a Stitch prompt. Amounts and limits come from [pricing-config](../pricing-config/pricing-config.md). Screens show placeholders such as `₹ {fare}` and never invent a rate.
