# Open questions for TL / product

## Cross-screen conflicts (resolve first)

1. **Fare model:** the estimate shows Base, Distance, Time, GST; the receipt shows Base, Wait charge, Platform fee; the driver job shows a different fare. Which lines, taxes and driver share apply?
2. **Request answer window:** driver and customer countdowns differ.
3. **Vehicle taxonomy:** driver preferences (Two wheeler to Truck) and customer search (Hatchback, Sedan, SUV, Own vehicle) do not match.
4. **Missing screens:** onboarding section forms, document upload, under-review and approved status, driver requests list, driver in-progress and complete trip, cash confirmation, notifications for drivers, profile and address editing, bank/UPI edit, language, terms, privacy, support ticket, KYC reviewer console.
5. **Phone privacy:** full numbers are shown to both sides. Use masking?
6. **Name capture:** no screen collects the user's name.

## By screen

### [Sign in or create account](sign_in/sign_in.md)

- Which role does a new account get (customer or driver)? No frame asks for it.
- Is the country code fixed to +91?
- The email variant of this frame is not designed.
- Which SMS provider and DLT template?

### [Sign in: invalid input](sign_in/sign_in_error.md)

- Should numbers be limited to Indian mobile ranges (starting 6 to 9)?

### [Verify code](sign_in/verify_code.md)

- Token lifetimes are proposals.
- Where is the new user's name collected? Home greets by name but no frame captures it.
- Can one account be both customer and driver? "Switch to driver mode" suggests yes.

### [Verify code: incorrect OTP](sign_in/verify_code_error.md)

- Confirm the maximum attempts (3 is inferred).
- Is there a temporary lock after repeated dead challenges?

### [Verify code: request new OTP](sign_in/request_new_otp.md)

- OTP lifetime is not shown; 5 minutes proposed.

### [Your details (step 1 of 4)](driver_onboarding/details_sections.md)

- Fields of all six sections are not designed. This blocks the section schemas.
- What health data is required and why?
- Who verifies bank details (penny drop)?

### [Documents (step 2 of 4)](driver_onboarding/documents.md)

- Police verification is marked Required; are the other rows also mandatory?
- Upload screen is not designed (formats, size, front and back).
- Is Vehicle papers needed for drivers without a vehicle?
- Frame 5 mentions a "Photo" document that this list does not have.

### [How you want to work (step 3 of 4)](driver_onboarding/job_preferences.md)

- Button says "Next: Fee" but step 4 is titled Submit. Confirm the label.
- Vehicle choices here (Two wheeler to Truck) do not match customer search (Hatchback, Sedan, SUV). Which taxonomy?
- Where are languages, shown to customers, collected?

### [Submit application (step 4 of 4)](driver_onboarding/submit_application.md)

- Fee amount and refund rule must come from configuration; the frame value is a sample.
- Is the fee charged again on resubmission?
- No "under review" or "approved" screen is designed.
- Who reviews applications? No admin screen was supplied.

### [KYC status: changes requested](driver_onboarding/kyc_changes_requested.md)

- Reviewer-side actions are needed to create issues; no admin screen was supplied.
- Limit on resubmissions?

### [Driver home](driver/home/driver_home.md)

- No "Requests" list screen is designed although the tab and badge exist.
- Offline variant of this frame is not designed.

### [Incoming request](driver/trip_execution/incoming_request.md)

- Answer window: driver frame shows about 9 minutes, customer waiting frame about 4. One value is needed.
- Should the full customer phone be visible before acceptance?
- Is a request sent to one driver at a time? The customer screens suggest yes.

### [Active trip](driver/trip_execution/active_trip.md)

- The in-progress driver screen with a Complete trip action is not designed.
- What is in More options (cancel, SOS)?
- Is the Arrived label a button or a status?
- Start code length is 4; confirm expiry and attempt limit.

### [Trips list](driver/trips/trips_list.md)

- Do declined and expired requests appear under Cancelled?
- Empty states are not designed.

### [Job detail (completed)](driver/trips/job_detail.md)

- Should the driver still see the phone number after completion? The frame shows it.
- Penalty rules (when and how much) are undefined.

### [Earnings](driver/earnings/earnings.md)

- Payout schedule and minimum amount?
- How is the platform share of cash trips recovered?
- Bank or UPI edit screen is not designed.

### [Driver account](driver/account/account.md)

- Personal details, Vehicles, Language, Terms and Privacy screens are not designed.
- The bottom navigation has no Account item; how is this screen opened?
- Document upload after approval: `doc_upload` is specified for applications; confirm the renewal rule.

### [Driver support](driver/support/support.md)

- Is Message Support a chat or a ticket form? Neither is designed.

### [Customer home](customer/home/customer_home.md)

- Maps and geocoding provider?
- Empty state (no drivers) is not designed.

### [Search filters](customer/driver_discovery/search_filters.md)

- Maps and geocoding provider?
- "Own vehicle" is listed with vehicle types; it is a different dimension.
- Vehicle taxonomy differs from driver preferences.

### [Search results](customer/driver_discovery/search_results.md)

- Definition of "Best match".
- Maximum search radius.

### [Driver profile (customer view)](customer/driver_discovery/driver_profile.md)

- Is the shared link public without sign-in?
- Full review list screen is not designed.
- Where does "experience years" come from?

### [Booking request form](customer/booking_request/booking_form.md)

- Estimate shows Base, Distance, Time, GST; the receipt shows Base, Wait charge, Platform fee. One fare model is needed.
- Allowed scheduling window?
- Monthly job length is in search but not in this form.

### [Waiting for the driver to accept](customer/booking_request/waiting_for_driver.md)

- Realtime choice: polling, SSE or WebSocket?
- Expired state has no own design; assumed same as declined.

### [Booking declined](customer/booking_request/booking_declined.md)

- Why does price differ per driver? Pricing rule needed.
- Frame says "He couldn't take this trip": use neutral wording or driver gender data.

### [Booking confirmed](customer/booking_request/booking_confirmed.md)

- Should calls use number masking?
- Reminder timing?

### [Driver is on the way](customer/live_trip/driver_on_the_way.md)

- When does "on the way" start? The driver screens have no "start driving" action.

### [Driver has arrived](customer/live_trip/driver_arrived.md)

- Wait charge rate and free minutes belong in pricing configuration.
- Is there a no-show cancellation?

### [Trip in progress](customer/live_trip/trip_in_progress.md)

- The shared tracking page is not designed.
- Contents of More options; is an SOS required?

### [Trip complete and payment](customer/payment/trip_complete_payment.md)

- Confirm Razorpay.
- Cash confirmation screen for drivers is not designed.
- Fare lines here differ from the estimate (no GST). Tax and invoice rules?
- Can a customer book again with an unpaid trip?

### [Rate your driver](customer/rating/rate_driver.md)

- Are notes moderated before publishing?
- Can a rating be edited?
- The driver screen says the customer rated; do drivers rate customers too?

### [Cancel booking confirmation](customer/bookings/cancel_booking.md)

- Fee inside the 1 hour window is not stated.
- How is a fee collected when payment is after the trip?
- Can drivers cancel? No driver screen for it.

### [My bookings](customer/bookings/my_bookings.md)

- Frame 15 shows "Open menu" but the menu is not designed.
- The frame lists a payment-due trip next to upcoming ones; which tab holds it?

### [Booking detail (completed, unpaid)](customer/bookings/booking_detail.md)

- Is there a due date or penalty for unpaid trips?
- The frame shows no method selector before Pay.

### [Notifications](customer/notifications/notifications.md)

- Driver notification screen is not designed (the driver home has the bell).
- Retention period?

### [Payment history](customer/payment/payment_history.md)

- Are invoices or receipt downloads needed?
- Do failed attempts show a retry action?

### [Customer account](customer/account/account.md)

- Edit profile, Add and edit address screens are not designed.
- Is account deletion required (app store rule)?
- No API to edit the customer name is designed.

### [Customer support](customer/support/support.md)

- Who staffs the safety line, and is in-app SOS required?
- Ticket form and history screens are not designed.
