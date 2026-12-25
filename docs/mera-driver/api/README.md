# Mera Driver API documentation

Backend design derived **only from the design frames** in `docs/mera-driver/screens/design/` (sign-in, driver-onboarding, driver, customer). Existing code and requirement documents were not consulted, so every endpoint and model is **Proposed** and nothing is claimed as implemented.

## Navigation

- [Feature inventory and API catalogue](FEATURE_INVENTORY.md)
- [Open questions](OPEN_QUESTIONS.md)
- [Shared conventions: responses, auth, security, jobs](_shared/conventions.md)
- [Data model](_shared/data_model.md)

## Folders

| Folder | Contents |
|---|---|
| `sign_in/` | Shared authentication (5 screens) |
| `driver_onboarding/` | Application and KYC (5 screens) |
| `driver/` | home, trip_execution, trips, earnings, account, support (8 screens) |
| `customer/` | home, driver_discovery, booking_request, live_trip, payment, rating, bookings, notifications, account, support (20 screens) |

## Architecture overview

One API serving two roles. Modules: auth, onboarding and KYC, driver availability, discovery, booking, trip execution, pricing, payments and ledger, ratings, notifications, support.

```mermaid
flowchart TD
  A[Sign in] --> C[Customer home]
  A --> O[Driver onboarding] --> K[KYC review] --> D[Driver home]
  C --> S[Search] --> P[Driver profile] --> B[Booking request]
  B --> W{Driver answer}
  W -->|decline or expiry| X[Alternatives] --> W
  D --> W
  W -->|accept| Y[Confirmed] --> R[Arrived, code verified] --> T[Trip] --> M[Payment] --> G[Rating]
  M --> L[Driver ledger] --> Q[Weekly payout]
```

## Shared functionality and dependencies

| Shared capability | Used by |
|---|---|
| Authentication and sessions | All |
| Booking state machine | Customer booking and live trip, driver trip execution |
| Payments | Trip fare, application fee |
| Documents | Onboarding, licence renewal |
| Notifications | Booking, payment, KYC, payout |
| Help and tickets | Customer and driver support |
| Reference options, place search | Preferences, filters, addresses |

Dependencies not visible in the supplied screens: a KYC review console, pricing and penalty configuration, support agent tools. They are needed for the flows to work and have no design yet.

## Implementation status

Not assessed (screen-only scope). 38 screens documented, all APIs proposed.

| Application | Total screens | Mapped | Documented | Pending |
|---|---|---|---|---|
| Sign in (shared) | 5 | 5 | 5 | 0 |
| Driver onboarding | 5 | 5 | 5 | 0 |
| Driver | 8 | 8 | 8 | 0 |
| Customer | 20 | 20 | 20 | 0 |
| **Total** | 38 | 38 | 38 | 0 |

## Screen-to-feature mapping

| Application | Frame | Screen | Feature | Backend requirement |
|---|---|---|---|---|
| Sign in (shared) | Frame 1 | [Sign in or create account](sign_in/sign_in.md) | `sign_in` | Start passwordless sign-in or sign-up by mobile, email or Google |
| Sign in (shared) | Frame 2 | [Sign in: invalid input](sign_in/sign_in_error.md) | `sign_in` | Show that the mobile number is invalid |
| Sign in (shared) | Frame 3 | [Verify code](sign_in/verify_code.md) | `sign_in` | Verify the 6 digit code and create a session |
| Sign in (shared) | Frame 4 | [Verify code: incorrect OTP](sign_in/verify_code_error.md) | `sign_in` | Report a wrong code and the attempts left |
| Sign in (shared) | Frame 5 | [Verify code: request new OTP](sign_in/request_new_otp.md) | `sign_in` | Recover from an expired code |
| Driver onboarding | Frame 1 | [Your details (step 1 of 4)](driver_onboarding/details_sections.md) | `driver_onboarding` | Show which detail sections are complete |
| Driver onboarding | Frame 2 | [Documents (step 2 of 4)](driver_onboarding/documents.md) | `driver_onboarding` | Collect the driver's verification documents |
| Driver onboarding | Frame 3 | [How you want to work (step 3 of 4)](driver_onboarding/job_preferences.md) | `driver_onboarding` | Record availability and job preferences |
| Driver onboarding | Frame 4 | [Submit application (step 4 of 4)](driver_onboarding/submit_application.md) | `driver_onboarding` | Accept terms, pay the application fee and submit for KYC |
| Driver onboarding | Frame 5 | [KYC status: changes requested](driver_onboarding/kyc_changes_requested.md) | `driver_onboarding` | Show review progress and the items to fix |
| Driver | Frame 1 | [Driver home](driver/home/driver_home.md) | `driver/home` | Go online and see today's summary |
| Driver | Frame 2 | [Incoming request](driver/trip_execution/incoming_request.md) | `driver/trip_execution` | Accept or decline a booking request before it expires |
| Driver | Frame 3 | [Active trip](driver/trip_execution/active_trip.md) | `driver/trip_execution` | Arrive at pickup, verify the customer code and start the trip |
| Driver | Frame 5 | [Trips list](driver/trips/trips_list.md) | `driver/trips` | Browse upcoming, completed and cancelled jobs |
| Driver | Frame 4 | [Job detail (completed)](driver/trips/job_detail.md) | `driver/trips` | Show one job with timeline, earning breakdown and rating |
| Driver | Frame 6 | [Earnings](driver/earnings/earnings.md) | `driver/earnings` | Show earnings, penalties, payouts and payment entries |
| Driver | Frame 7 | [Driver account](driver/account/account.md) | `driver/account` | Profile summary and links to settings |
| Driver | Frame 8 | [Driver support](driver/support/support.md) | `driver/support` | Search help, read FAQs and raise a request |
| Customer | Frame 1 | [Customer home](customer/home/customer_home.md) | `customer/home` | Show the active booking, search entry and nearby drivers |
| Customer | Frame 2 | [Search filters](customer/driver_discovery/search_filters.md) | `customer/driver_discovery` | Choose location and driver criteria |
| Customer | Frame 3 | [Search results](customer/driver_discovery/search_results.md) | `customer/driver_discovery` | List matching drivers |
| Customer | Frame 4 | [Driver profile (customer view)](customer/driver_discovery/driver_profile.md) | `customer/driver_discovery` | Decide whether to book a driver |
| Customer | Frame 5 | [Booking request form](customer/booking_request/booking_form.md) | `customer/booking_request` | Define the trip, see an estimate and send a request |
| Customer | Frame 6 | [Waiting for the driver to accept](customer/booking_request/waiting_for_driver.md) | `customer/booking_request` | Wait for the driver's answer |
| Customer | Frame 7 | [Booking declined](customer/booking_request/booking_declined.md) | `customer/booking_request` | Offer alternative drivers after a refusal |
| Customer | Frame 8 | [Booking confirmed](customer/booking_request/booking_confirmed.md) | `customer/booking_request` | Show the accepted booking and pickup code |
| Customer | Frame 9 | [Driver is on the way](customer/live_trip/driver_on_the_way.md) | `customer/live_trip` | Track the driver to the pickup |
| Customer | Frame 10 | [Driver has arrived](customer/live_trip/driver_arrived.md) | `customer/live_trip` | Share the pickup code and see the free wait |
| Customer | Frame 11 | [Trip in progress](customer/live_trip/trip_in_progress.md) | `customer/live_trip` | Follow the trip and share it |
| Customer | Frame 12 | [Trip complete and payment](customer/payment/trip_complete_payment.md) | `customer/payment` | Show the final fare and take payment |
| Customer | Frame 13 | [Rate your driver](customer/rating/rate_driver.md) | `customer/rating` | Collect a rating after a trip |
| Customer | Frame 14 | [Cancel booking confirmation](customer/bookings/cancel_booking.md) | `customer/bookings` | Confirm cancellation with a reason and fee notice |
| Customer | Frame 15 | [My bookings](customer/bookings/my_bookings.md) | `customer/bookings` | List upcoming and past bookings |
| Customer | Frame 16 | [Booking detail (completed, unpaid)](customer/bookings/booking_detail.md) | `customer/bookings` | Review a booking and pay what is due |
| Customer | Frame 17 | [Notifications](customer/notifications/notifications.md) | `customer/notifications` | List and read notifications |
| Customer | Frame 18 | [Payment history](customer/payment/payment_history.md) | `customer/payment` | List payments and refunds |
| Customer | Frame 19 | [Customer account](customer/account/account.md) | `customer/account` | Profile, saved addresses and settings |
| Customer | Frame 20 | [Customer support](customer/support/support.md) | `customer/support` | Emergency call, FAQs and problem reports |
