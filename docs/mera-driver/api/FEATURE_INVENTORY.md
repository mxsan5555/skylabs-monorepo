# Feature Inventory

Built from the design frames only. All APIs are **Proposed**; implementation status was not assessed.

## Screen coverage

| Application | Total screens | Mapped | Documented | Pending |
|---|---|---|---|---|
| Sign in (shared) | 5 | 5 | 5 | 0 |
| Driver onboarding | 5 | 5 | 5 | 0 |
| Driver | 8 | 8 | 8 | 0 |
| Customer | 20 | 20 | 20 | 0 |
| **Total** | 38 | 38 | 38 | 0 |

## Features

| Feature folder | Screens | APIs specified here | Status |
|---|---|---|---|
| `sign_in/` | [Sign in or create account](sign_in/sign_in.md), [Sign in: invalid input](sign_in/sign_in_error.md), [Verify code](sign_in/verify_code.md), [Verify code: incorrect OTP](sign_in/verify_code_error.md), [Verify code: request new OTP](sign_in/request_new_otp.md) | 5 | Proposed |
| `driver_onboarding/` | [Your details (step 1 of 4)](driver_onboarding/details_sections.md), [Documents (step 2 of 4)](driver_onboarding/documents.md), [How you want to work (step 3 of 4)](driver_onboarding/job_preferences.md), [Submit application (step 4 of 4)](driver_onboarding/submit_application.md), [KYC status: changes requested](driver_onboarding/kyc_changes_requested.md) | 7 | Proposed |
| `driver/home/` | [Driver home](driver/home/driver_home.md) | 3 | Proposed |
| `driver/trip_execution/` | [Incoming request](driver/trip_execution/incoming_request.md), [Active trip](driver/trip_execution/active_trip.md) | 6 | Proposed |
| `driver/trips/` | [Trips list](driver/trips/trips_list.md), [Job detail (completed)](driver/trips/job_detail.md) | 2 | Proposed |
| `driver/earnings/` | [Earnings](driver/earnings/earnings.md) | 4 | Proposed |
| `driver/account/` | [Driver account](driver/account/account.md) | 2 | Proposed |
| `driver/support/` | [Driver support](driver/support/support.md) | 0 | Proposed |
| `customer/home/` | [Customer home](customer/home/customer_home.md) | 1 | Proposed |
| `customer/driver_discovery/` | [Search filters](customer/driver_discovery/search_filters.md), [Search results](customer/driver_discovery/search_results.md), [Driver profile (customer view)](customer/driver_discovery/driver_profile.md) | 5 | Proposed |
| `customer/booking_request/` | [Booking request form](customer/booking_request/booking_form.md), [Waiting for the driver to accept](customer/booking_request/waiting_for_driver.md), [Booking declined](customer/booking_request/booking_declined.md), [Booking confirmed](customer/booking_request/booking_confirmed.md) | 6 | Proposed |
| `customer/live_trip/` | [Driver is on the way](customer/live_trip/driver_on_the_way.md), [Driver has arrived](customer/live_trip/driver_arrived.md), [Trip in progress](customer/live_trip/trip_in_progress.md) | 2 | Proposed |
| `customer/payment/` | [Trip complete and payment](customer/payment/trip_complete_payment.md), [Payment history](customer/payment/payment_history.md) | 5 | Proposed |
| `customer/rating/` | [Rate your driver](customer/rating/rate_driver.md) | 1 | Proposed |
| `customer/bookings/` | [Cancel booking confirmation](customer/bookings/cancel_booking.md), [My bookings](customer/bookings/my_bookings.md), [Booking detail (completed, unpaid)](customer/bookings/booking_detail.md) | 3 | Proposed |
| `customer/notifications/` | [Notifications](customer/notifications/notifications.md) | 4 | Proposed |
| `customer/account/` | [Customer account](customer/account/account.md) | 5 | Proposed |
| `customer/support/` | [Customer support](customer/support/support.md) | 3 | Proposed |

## API catalogue (64 endpoints)

| Method | Endpoint | Access | Name | Specified in |
|---|---|---|---|---|
| POST | `/auth/otp/request` | public | Request OTP | [sign_in/sign_in.md](sign_in/sign_in.md) |
| POST | `/auth/google` | public | Google sign-in | [sign_in/sign_in.md](sign_in/sign_in.md) |
| POST | `/auth/otp/verify` | public | Verify OTP | [sign_in/verify_code.md](sign_in/verify_code.md) |
| POST | `/auth/refresh` | public | Refresh token | [sign_in/verify_code.md](sign_in/verify_code.md) |
| POST | `/auth/logout` | any | Sign out | [sign_in/verify_code.md](sign_in/verify_code.md) |
| GET | `/driver/application` | driver | Get my application | [driver_onboarding/details_sections.md](driver_onboarding/details_sections.md) |
| PUT | `/driver/application/sections/:section` | driver | Save a detail section | [driver_onboarding/details_sections.md](driver_onboarding/details_sections.md) |
| POST | `/driver/application/documents` | driver | Upload document | [driver_onboarding/documents.md](driver_onboarding/documents.md) |
| GET | `/reference/options` | any | Reference options | [driver_onboarding/job_preferences.md](driver_onboarding/job_preferences.md) |
| PUT | `/driver/preferences` | driver | Save job preferences | [driver_onboarding/job_preferences.md](driver_onboarding/job_preferences.md) |
| POST | `/driver/application/submit` | driver | Start submission | [driver_onboarding/submit_application.md](driver_onboarding/submit_application.md) |
| POST | `/driver/application/resubmit` | driver | Resubmit application | [driver_onboarding/kyc_changes_requested.md](driver_onboarding/kyc_changes_requested.md) |
| GET | `/driver/dashboard` | driver | Driver dashboard | [driver/home/driver_home.md](driver/home/driver_home.md) |
| PATCH | `/driver/availability` | driver | Set availability | [driver/home/driver_home.md](driver/home/driver_home.md) |
| PUT | `/driver/location` | driver | Report location | [driver/home/driver_home.md](driver/home/driver_home.md) |
| GET | `/driver/offers` | driver | List pending requests | [driver/trip_execution/incoming_request.md](driver/trip_execution/incoming_request.md) |
| POST | `/driver/offers/:offerId/accept` | driver | Accept request | [driver/trip_execution/incoming_request.md](driver/trip_execution/incoming_request.md) |
| POST | `/driver/offers/:offerId/decline` | driver | Decline request | [driver/trip_execution/incoming_request.md](driver/trip_execution/incoming_request.md) |
| POST | `/driver/bookings/:bookingId/arrived` | driver | Mark arrived | [driver/trip_execution/active_trip.md](driver/trip_execution/active_trip.md) |
| POST | `/driver/bookings/:bookingId/start` | driver | Verify code and start trip | [driver/trip_execution/active_trip.md](driver/trip_execution/active_trip.md) |
| POST | `/driver/bookings/:bookingId/complete` | driver | Complete trip | [driver/trip_execution/active_trip.md](driver/trip_execution/active_trip.md) |
| GET | `/driver/bookings` | driver | List my jobs | [driver/trips/trips_list.md](driver/trips/trips_list.md) |
| GET | `/driver/bookings/:bookingId` | driver | Job detail | [driver/trips/job_detail.md](driver/trips/job_detail.md) |
| GET | `/driver/earnings/summary` | driver | Earnings summary | [driver/earnings/earnings.md](driver/earnings/earnings.md) |
| GET | `/driver/earnings/entries` | driver | Earnings entries | [driver/earnings/earnings.md](driver/earnings/earnings.md) |
| GET | `/driver/payout-account` | driver | Get payout account | [driver/earnings/earnings.md](driver/earnings/earnings.md) |
| PUT | `/driver/payout-account` | driver | Update payout account | [driver/earnings/earnings.md](driver/earnings/earnings.md) |
| GET | `/driver/profile` | driver | Driver profile | [driver/account/account.md](driver/account/account.md) |
| PATCH | `/driver/profile` | driver | Update personal settings | [driver/account/account.md](driver/account/account.md) |
| GET | `/customer/home` | customer | Customer home | [customer/home/customer_home.md](customer/home/customer_home.md) |
| GET | `/drivers/count` | customer | Count matching drivers | [customer/driver_discovery/search_filters.md](customer/driver_discovery/search_filters.md) |
| GET | `/geo/places` | any | Place search | [customer/driver_discovery/search_filters.md](customer/driver_discovery/search_filters.md) |
| GET | `/drivers` | customer | Search drivers | [customer/driver_discovery/search_results.md](customer/driver_discovery/search_results.md) |
| GET | `/drivers/:driverId` | customer | Driver public profile | [customer/driver_discovery/driver_profile.md](customer/driver_discovery/driver_profile.md) |
| GET | `/drivers/:driverId/reviews` | customer | Driver reviews | [customer/driver_discovery/driver_profile.md](customer/driver_discovery/driver_profile.md) |
| POST | `/bookings/estimate` | customer | Fare estimate | [customer/booking_request/booking_form.md](customer/booking_request/booking_form.md) |
| POST | `/bookings` | customer | Send booking request | [customer/booking_request/booking_form.md](customer/booking_request/booking_form.md) |
| GET | `/bookings/:bookingId/status` | customer | Booking live status | [customer/booking_request/waiting_for_driver.md](customer/booking_request/waiting_for_driver.md) |
| GET | `/bookings/:bookingId/alternatives` | customer | Alternative drivers | [customer/booking_request/booking_declined.md](customer/booking_request/booking_declined.md) |
| POST | `/bookings/:bookingId/offers` | customer | Send to another driver | [customer/booking_request/booking_declined.md](customer/booking_request/booking_declined.md) |
| GET | `/bookings/:bookingId` | customer | Booking detail | [customer/booking_request/booking_confirmed.md](customer/booking_request/booking_confirmed.md) |
| POST | `/bookings/:bookingId/share` | customer | Create share link | [customer/live_trip/trip_in_progress.md](customer/live_trip/trip_in_progress.md) |
| GET | `/track/:token` | public | View shared trip | [customer/live_trip/trip_in_progress.md](customer/live_trip/trip_in_progress.md) |
| POST | `/bookings/:bookingId/payments` | customer | Start payment | [customer/payment/trip_complete_payment.md](customer/payment/trip_complete_payment.md) |
| POST | `/payments/:paymentId/verify` | any | Verify payment | [customer/payment/trip_complete_payment.md](customer/payment/trip_complete_payment.md) |
| POST | `/webhooks/razorpay` | gateway | Gateway webhook | [customer/payment/trip_complete_payment.md](customer/payment/trip_complete_payment.md) |
| POST | `/driver/bookings/:bookingId/cash-received` | driver | Driver confirms cash | [customer/payment/trip_complete_payment.md](customer/payment/trip_complete_payment.md) |
| POST | `/bookings/:bookingId/rating` | customer | Rate a trip | [customer/rating/rate_driver.md](customer/rating/rate_driver.md) |
| GET | `/bookings/:bookingId/cancellation` | customer | Cancellation quote | [customer/bookings/cancel_booking.md](customer/bookings/cancel_booking.md) |
| POST | `/bookings/:bookingId/cancel` | customer | Cancel booking | [customer/bookings/cancel_booking.md](customer/bookings/cancel_booking.md) |
| GET | `/bookings` | customer | List my bookings | [customer/bookings/my_bookings.md](customer/bookings/my_bookings.md) |
| GET | `/notifications` | any | List notifications | [customer/notifications/notifications.md](customer/notifications/notifications.md) |
| PATCH | `/notifications/:id/read` | any | Mark one read | [customer/notifications/notifications.md](customer/notifications/notifications.md) |
| POST | `/notifications/read-all` | any | Mark all read | [customer/notifications/notifications.md](customer/notifications/notifications.md) |
| PUT | `/devices` | any | Register push device | [customer/notifications/notifications.md](customer/notifications/notifications.md) |
| GET | `/customer/payments` | customer | List my payments | [customer/payment/payment_history.md](customer/payment/payment_history.md) |
| GET | `/me` | any | My profile | [customer/account/account.md](customer/account/account.md) |
| GET | `/customer/addresses` | customer | List addresses | [customer/account/account.md](customer/account/account.md) |
| POST | `/customer/addresses` | customer | Add address | [customer/account/account.md](customer/account/account.md) |
| DELETE | `/customer/addresses/:id` | customer | Delete address | [customer/account/account.md](customer/account/account.md) |
| POST | `/me/driver-mode` | any | Become a driver | [customer/account/account.md](customer/account/account.md) |
| GET | `/help/articles` | any | List help articles | [customer/support/support.md](customer/support/support.md) |
| GET | `/help/articles/:slug` | any | Help article | [customer/support/support.md](customer/support/support.md) |
| POST | `/support/tickets` | any | Report a problem | [customer/support/support.md](customer/support/support.md) |

## Screens with no dedicated API

- [Sign in: invalid input](sign_in/sign_in_error.md) (uses shared APIs)
- [Verify code: incorrect OTP](sign_in/verify_code_error.md) (uses shared APIs)
- [Verify code: request new OTP](sign_in/request_new_otp.md) (uses shared APIs)
- [Driver support](driver/support/support.md) (uses shared APIs)
- [Driver is on the way](customer/live_trip/driver_on_the_way.md) (uses shared APIs)
- [Driver has arrived](customer/live_trip/driver_arrived.md) (uses shared APIs)
- [Booking detail (completed, unpaid)](customer/bookings/booking_detail.md) (uses shared APIs)
