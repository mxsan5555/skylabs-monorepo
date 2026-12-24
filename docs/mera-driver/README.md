# mera-driver docs

The single home for mera-driver requirements, specs, research and decisions. Specs are written before code, and a code change that changes behaviour updates its spec in the same commit.

History of the specs before they moved here: the archived `command-script` repo (`github.com/mxsan5555/delete-sky-md`).

## Start here

| Need | Read |
|---|---|
| The 11 roles and their permissions | [roles.md](./roles.md) |
| Stack, free tiers, swappable services, scale plan | [system-design.md](./system-design.md) |
| Every URL for web and mobile, SEO rules, dynamic routes | [navigation/routes.md](./navigation/routes.md) |
| Header menu and footer links | [navigation/header.md](./navigation/header.md), [navigation/footer.md](./navigation/footer.md) |
| Languages, copy files and translation workflow | [navigation/languages.md](./navigation/languages.md) |
| Every amount, rate and limit (Super Admin edits) | [pricing-config](./pricing-config/pricing-config.md) |
| Mobile screen briefs and Stitch prompts (M3, Flutter) | [screens/README.md](./screens/README.md) |
| How to write a page or feature spec | `/page` and `/feature` commands (`.claude/commands`), templates in `.claude/templates` |
| How the spec work was run and who does what | [TEAM-GUIDE.md](./TEAM-GUIDE.md) |
| Env vars for Vercel and Railway | [deployment.md](./deployment.md) |
| Test commands and the known failing specs | [known-test-failures.md](./known-test-failures.md) |
| Dated research notes | [research/](./research/README.md) |
| Decisions that were made, and why | [decisions/](./decisions/README.md) |

## Status by feature

Spec status comes from each spec. API, Web and Mobile say whether the feature is built. They have not been audited against the code yet, so each starts as "Not audited". A feature is Done only when the API, web and Flutter all pass the same acceptance table in its spec.

### Customer ([customer.md](./customer/customer.md))

| Feature | Spec | API | Web | Mobile |
|---|---|---|---|---|
| [customer-sign-in](./customer/customer-sign-in/customer-sign-in.md) | Specified | Not audited | Not audited | Not audited |
| [customer-personal-details](./customer/customer-personal-details/customer-personal-details.md) | Specified | Not audited | Not audited | Not audited |
| [customer-driver-preferences](./customer/customer-driver-preferences/customer-driver-preferences.md) | Specified | Not audited | Not audited | Not audited |
| [driver-search](./customer/driver-search/driver-search.md) | Specified | Not audited | Not audited | Not audited |
| [booking-request](./customer/booking-request/booking-request.md) | Specified | Not audited | Not audited | Not audited |
| [trip-tracking](./customer/trip-tracking/trip-tracking.md) | Specified | Not audited | Not audited | Not audited |
| [waiting-charges](./customer/waiting-charges/waiting-charges.md) | Specified | Not audited | Not audited | Not audited |
| [booking-cancellation-refund](./customer/booking-cancellation-refund/booking-cancellation-refund.md) | Specified | Not audited | Not audited | Not audited |
| [booking-payment](./customer/booking-payment/booking-payment.md) | Specified | Not audited | Not audited | Not audited |
| [my-bookings](./customer/my-bookings/my-bookings.md) | Specified | Not audited | Not audited | Not audited |
| [driver-rating](./customer/driver-rating/driver-rating.md) | Specified | Not audited | Not audited | Not audited |

### Add a driver ([add-a-driver.md](./add-a-driver/add-a-driver.md))

| Feature | Spec | API | Web | Mobile |
|---|---|---|---|---|
| [personal-details](./add-a-driver/personal-details/personal-details.md) | Specified | Not audited | Not audited | Not audited |
| [document-upload](./add-a-driver/document-upload/document-upload.md) | Specified | Not audited | Not audited | Not audited |
| [job-preferences](./add-a-driver/job-preferences/job-preferences.md) | Specified | Not audited | Not audited | Not audited |
| [consent-and-fee](./add-a-driver/consent-and-fee/consent-and-fee.md) | Specified | Not audited | Not audited | Not audited |
| [driver-activation](./add-a-driver/driver-activation/driver-activation.md) | Specified | Not audited | Not audited | Not audited |
| [kyc-status-tracking](./add-a-driver/kyc-status-tracking/kyc-status-tracking.md) | Specified | Not audited | Not audited | Not audited |
| [kyc-notifications](./add-a-driver/kyc-notifications/kyc-notifications.md) | Specified | Not audited | Not audited | Not audited |
| [missing-document-reminders](./add-a-driver/missing-document-reminders/missing-document-reminders.md) | Specified | Not audited | Not audited | Not audited |
| [document-expiry](./add-a-driver/document-expiry/document-expiry.md) | Specified | Not audited | Not audited | Not audited |
| [profile-change-requests](./add-a-driver/profile-change-requests/profile-change-requests.md) | Specified | Not audited | Not audited | Not audited |
| [application-refund](./add-a-driver/application-refund/application-refund.md) | Specified | Not audited | Not audited | Not audited |

## Rules

- Research goes in `research/` (dated). A final choice goes in `decisions/`. Open questions stay in the spec's own table.
- Specs carry a version and a changelog. Bump both on every change.
- Staff use the Angular web portal only. Customers and drivers use the web and the Flutter app.
- No amount, rate or limit is written into code or a spec if it exists as a key in [pricing-config](./pricing-config/pricing-config.md).
