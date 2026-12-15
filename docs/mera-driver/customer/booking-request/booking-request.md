---
feature: Booking request
slug: booking-request
page: Customer (../customer.md, v1.5.0)
status: Specified
version: 1.2.1
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Booking request

A signed-in customer sends a booking request to the one driver they picked. The driver accepts or declines in the app. If the driver doesn't answer within 10 minutes, the request expires.

| Where | `/bookings/new?driverId=&addressId=`, then `/bookings/:bookingId` |
|---|---|
| Users | Customer (create, view own). Driver (accept, decline). Admin, Super Admin, Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, no new roles.

| Role | Can do | Notes |
|---|---|---|
| Customer | Create a request, view own | Needs a complete profile and a verified email |
| Driver | Receive, accept or decline | Only requests addressed to them |
| Admin, Super Admin, Support | View | Read only. No staff role creates a booking |
| Others | ❌ | |

Visibility: per page 1.1. The driver sees the customer's first name, photo, a masked phone, and the trip pickup and drop only.

Notifications:

| Event | To | Channel |
|---|---|---|
| New request | The picked driver | In-app notification |
| Accepted, declined, expired | Customer | Open question 1 |

## 2. Flow

1. The customer picks a driver in [driver-search](../driver-search/driver-search.md) and taps "Book". Sign-in and the profile checks come first.
2. Fill the form: pickup address (saved or new), drop address, pickup date and time (or "Right now"), shift, job length, trip way, vehicle type, own vehicle, notes. The choices prefill from the customer's saved preferences. An estimated fare shows ([booking-payment](../booking-payment/booking-payment.md)).
3. Send. The booking is created as `pending` with an expiry 10 minutes ahead. The customer lands on `/bookings/:bookingId` ("Waiting for the driver").
4. The picked driver gets an in-app notification and accepts or declines.
5. **Accepted:** status `accepted`, and the driver is locked for this customer until the booking is `completed` or `cancelled`. The driver is hidden from search. Any other `pending` request to this driver becomes `expired` with the reason `driver_unavailable`, and those customers are told to choose another driver. Both sides see the booking. The ETA and live tracking belong to [trip-tracking](../trip-tracking/trip-tracking.md).
6. **Declined or no answer in 10 minutes:** status `declined` or `expired`. The customer is told and can choose another driver.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Create the request (idempotency key) | POST | `/bookings` |
| Booking status and details | GET | `/bookings/:bookingId` |
| Driver accepts or declines | POST | `/bookings/:bookingId/accept`, `/decline` |
| Saved addresses | GET | `/customers/me/addresses` |
| Options (`job-type`, `vehicle`) | GET | `/lookups/:type` |
| Estimated fare | POST | `/fare-estimate` (see booking-payment) |
| Live status | WebSocket | `/ws/bookings/:bookingId` |

Behaviour:
- Routes are the page routes. The back button never re-sends the request.
- Status updates arrive by WebSocket, with a refresh every 10 seconds as the fallback.
- Send is disabled while sending. The idempotency key returns the same booking. Timeout after 15 seconds on create.
- Accept race: the API locks the booking row. A late accept returns 409.
- The 10 minute expiry is a server timer.
- No Google Maps call in this feature.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Driver | Yes | From search. Active and KYC approved |
| Pickup address | Yes | A saved address, or a new one (saved with a label if "Save" is ticked) |
| Drop address | Yes | Same address fields as the customer's addresses |
| Pickup date and time | Yes | Not in the past. Minimum lead time: open question 2. Maximum 30 days ahead (assumed) |
| Right now | No | If yes, the pickup time is set to now by the server, `booking.min_lead_minutes` is skipped, and the driver must still be Online with a fresh location |
| Shift | Yes | One lookup value: Hourly, Day, Night, Full day |
| Job length | Yes | One lookup value: Outstation 1-3, 4-5, 6+ days, Weekly, Monthly |
| Trip way | Yes | One lookup value: One way, Two way |
| Vehicle type | Yes | Lookup |
| Own vehicle | Yes | Yes or no |
| Notes | No | Max 300 |

The booking keeps a copy of both addresses, so editing a saved address later does not change it.

Tables: `Booking` (reconcile: driver, address copies, pickup time, shift, job length, trip way, right now flag, vehicle type, own vehicle, notes, `expires_at`, status), `booking_events` (request sent, driver alerted, accepted, declined, expired, with time and actor), `AuditLog`. No other new table.

Status added to the page list: `declined`, `expired`.

Validation (Both = app + API, API = server only):
- Field formats and pickup time not in the past (Both)
- Profile complete and email verified (API)
- The driver is still active and approved (API)
- One open request per customer and driver (API)
- The driver has no accepted job (API). Accept runs in one transaction, and a database rule allows only one booking per driver in the statuses `accepted`, `on the way`, `arrived`, `started`, `in progress`

Sensitive: the driver sees a masked customer phone and only the trip pickup and drop. Every event is logged with time and actor.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Pickup time in the past | "Choose a pickup time in the future." |
| Driver not available | "This driver is no longer available. Choose another driver." |
| Profile or email incomplete | "Complete your profile and verify your email to book." |
| Already requested | "You already have a request with this driver." |
| Driver declined | "The driver declined. Choose another driver." |
| No answer before the timeout | "The driver didn't respond. Try again or choose another driver." |
| 409 (late accept) | "This request is no longer open." |

## 6. Rules

Must:
1. A booking form with driver, pickup address, drop address, pickup date and time (or Right now), shift, job length, trip way, vehicle type, own vehicle and notes.
2. Pre-checks: signed in, profile complete, email verified, driver active and approved.
3. The request goes only to the picked driver, as an in-app notification.
4. The driver accepts or declines. The booking is `pending` until then, with a 10 minute expiry.
5. If the driver declines or doesn't answer in time, the customer is told and can choose another driver.
6. The create call is idempotent. A late accept returns 409.
7. Every request, alert, accept, decline and expiry is logged in `booking_events`.

Must not:
1. Sending a request to any driver other than the picked one.
2. Taking payment or showing a final fare at request time. Only an estimate shows (postpaid, and the fare is server only).
3. The driver seeing the customer's full phone, bank or non-trip addresses.
4. More than one driver per booking, or two open requests for the same customer and driver.
5. Auto re-assigning to another driver.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A signed-in customer with a complete profile sends a request | The booking is `pending`, with an expiry 10 minutes ahead |
| 2 | A visitor opens the booking form | Goes to sign-in and returns |
| 3 | Incomplete profile or unverified email | "Complete your profile and verify your email to book." |
| 4 | Pickup time in the past | "Choose a pickup time in the future." |
| 5 | Drop address empty | The request is blocked |
| 6 | Send tapped twice, or the page reloaded | One booking is created |
| 7 | The picked driver accepts | Status `accepted`, both sides notified, event logged |
| 8 | The driver declines | Status `declined`, "The driver declined. Choose another driver." |
| 9 | No answer within 10 minutes | Status `expired`, "The driver didn't respond. Try again or choose another driver." |
| 10 | A driver accepts after the expiry | 409 "This request is no longer open." |
| 11 | An open request with the same driver exists | "You already have a request with this driver." |
| 12 | The picked driver is no longer active or approved | "This driver is no longer available. Choose another driver." |
| 13 | The customer edits a saved address afterwards | The existing booking keeps the old address |
| 14 | A driver opens the request | Masked phone, only the trip pickup and drop |
| 15 | The page opens at 360 px, keyboard only | Every field and button works |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | What does the customer get when the driver accepts, declines or doesn't answer: an in-app notification, email, or nothing beyond the booking screen? | 2026-12-11 |
| 2 | What is the minimum lead time for the pickup time? (the 30 day maximum is assumed) | 2026-12-11 |
| 3 | Decided (2026-12-14): no. One accepted job locks the driver until completed or cancelled. Consequence: a job accepted for a date far ahead hides the driver until then. Confirm | 2026-12-11 |
| 4 | Does the in-app notification need a push (Firebase) behind it when the driver's app is closed? | 2026-12-11 |
| 5 | Does Support or Admin need to see requests that expired or were declined? | 2026-12-11 |

Claude recommendations (not requirements until accepted):
- Keep this spec in step with `trip-tracking` (ETA after accept), `booking-cancellation-refund` and `my-bookings`.
- Remind the driver once, 5 minutes before the request expires.
- Store the 10 minute timeout in the Admin pricing config, so nothing is hard-coded.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /feature guided questions |
| 1.1.0 | 2026-12-14 | Estimate step and `/fare-estimate` added (from booking-payment) |
| 1.2.0 | 2026-12-14 | Job type replaced by shift, job length, trip way. Right now option |
| 1.2.1 | 2026-12-14 | Driver lock on accept, other pending requests expire |

Original description: [booking-request-source.md](booking-request-source.md)
