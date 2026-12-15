---
feature: Trip tracking
slug: trip-tracking
page: Customer (../customer.md, v1.6.0)
status: Specified
version: 1.1.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Trip tracking

From the moment the driver accepts, both sides see the ETA and the driver's live location. The status moves from `accepted` to `completed`. The driver enters an OTP at the pickup, marks the trip started, and ends it at the drop.

| Where | `/bookings/:bookingId` (the driver's side is in `driver-portal`) |
|---|---|
| Users | Customer, Driver (the 2 booking parties). Admin, Super Admin (view). Support (view status and ETA) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, no new roles.

| Role | Can do | Notes |
|---|---|---|
| Customer | See the OTP, the ETA, the live location and the status | |
| Driver | Share location. Mark on the way, enter the OTP, mark started, end the trip | Only for their own booking |
| Admin, Super Admin | View the trip and its location | Read only |
| Support | View the status and ETA | No live location |
| Others | ❌ | |

Visibility: per page 1.1 and 5.3. Live location is visible only to the 2 parties and Admin. The driver sees a masked customer phone.

Notifications: open question 1.

## 2. Flow

1. **`accepted`:** the driver accepted ([booking-request](../booking-request/booking-request.md)). The customer sees the trip OTP.
2. **`on the way`:** the driver taps "Start driving to pickup" and picks a travel mode (walk, bike or scooter, car, bus or metro). Both sides see the ETA to the pickup for that mode and the live location.
   - At about 500 m from the pin, the customer is asked "Is this still your pickup spot?" and can confirm or move it.
   - The customer can tap "Move my pickup pin" until `reached`. The phone location is read once, at the tap. Max 2 moves.
3. **`reached` (a time, not a status):** the driver taps "I've arrived". The server checks the driver's last location is inside the pickup radius of the pin. If yes, the OTP input unlocks, the pin freezes, and the waiting clock starts ([waiting-charges](../waiting-charges/waiting-charges.md)).
   - **Meet here (once):** after `reached`, if the customer is not at the pin, the driver can move to the customer and tap "Meet here". The new pin is the driver's position, within the meet distance of the frozen pin. The customer confirms in-app. The waiting clock keeps running.
4. **`arrived`:** the driver enters the customer's OTP.
5. **`started`:** the driver marks the trip as begun. Both sides see the ETA to the drop.
6. **`in progress`:** set by the server once the driver has covered 2% of the planned trip distance.
7. **`completed`:** the driver taps "End trip" at the drop. Tracking stops.

Status moves forward one step at a time. The `wait` step is in [waiting-charges](../waiting-charges/waiting-charges.md).

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Status, ETA, route | GET | `/bookings/:bookingId` |
| Driver heads to the pickup, sends `travel_mode` (`on the way`) | POST | `/bookings/:bookingId/depart` (new) |
| Customer moves the pickup pin | POST | `/bookings/:bookingId/pickup-pin` (new) |
| Driver reports arrival, server checks the radius (`reached_at`) | POST | `/bookings/:bookingId/reach` (new) |
| Driver proposes "Meet here", customer confirms | POST | `/bookings/:bookingId/meet-here`, `/meet-here/confirm` (new) |
| Driver enters the OTP (`arrived`) | POST | `/bookings/:bookingId/arrive` |
| Driver marks the trip started (`started`) | POST | `/bookings/:bookingId/start` |
| Driver ends the trip (`completed`) | POST | `/bookings/:bookingId/end` |
| Live location and status updates | WebSocket | `/ws/bookings/:bookingId` |
| Location fallback when the socket is down | POST | `/bookings/:bookingId/location` (new) |

Behaviour:
- Route is the page route as-is. The back button never repeats an action.
- `in progress` is set by the server, with no endpoint.
- Every status change is idempotent. A change from the wrong status returns 409.
- The ETA and route come from Google Maps on the server for the driver's `travel_mode`, cached and recalculated every 30 to 60 seconds, only when the driver has moved (open question 2 covers the budget). Transit ETAs are labelled approximate. If Google fails, the ETA is the straight-line distance divided by the driver's recent speed. Keys never reach the browser.
- `/reach` passes only if the driver's last location is inside the pickup radius and its accuracy is no worse than the radius. Otherwise the API returns "Move to an open area" or "You are not at the pickup yet".
- The customer's location is read once per pin move, never streamed. The driver never sees the customer's live location.
- The server records the driver's distance travelled since `depart` and the time of the last real movement. [booking-cancellation-refund](../booking-cancellation-refund/booking-cancellation-refund.md) uses them to decide "real progress", a stalled driver and an early arrival.
- Mock-location flags, impossible speeds and location jumps are rejected on `/reach` and logged for review. Taps on "Call customer" are logged with the time.
- For `abuse.offplatform_watch_minutes` after a cancel that follows `reached_at`, the driver's location is still recorded, for the review flag only.
- `/pickup-pin` is customer only, blocked after `reached_at`, max 2 moves. `/meet-here` is driver only, once per booking, and the new pin must be within the meet distance of the frozen pin.
- Location is sent about every 5 seconds while moving, slower when stopped.
- If the socket drops, the page refreshes every 10 seconds and reconnects with a back-off.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

| Item | Rule |
|---|---|
| Status | `accepted`, `on the way`, `arrived`, `started`, `in progress`, `completed`. Forward only, one step at a time |
| Trip OTP | Generated on accept, shown to the customer, entered by the driver at the pickup. Stored hashed (details: open question 3) |
| Planned trip | Distance and route from the pickup to the drop (Google Maps, server side) |
| ETA | To the pickup while `on the way`. To the drop while `started` and `in progress` |
| Travel mode | `walk`, `two_wheeler`, `car`, `transit`. Set by the driver at `depart`. Default is the driver's last choice |
| Pickup pin | Latitude, longitude. Starts as the booking's pickup address. Changed by customer moves (max 2) or one confirmed "Meet here". Frozen at `reached_at` except for "Meet here" |
| Location point | Latitude, longitude, accuracy, speed, recorded time |
| Times | `departed_at`, `reached_at`, `arrived_at`, `started_at`, `in_progress_at`, `ended_at` |
| Config | Keys `trip.*` in [pricing-config](../../pricing-config/pricing-config.md), edited by Super Admin only: `trip.pickup_radius_m` (150), `trip.pin_nudge_m` (500), `trip.pin_max_moves` (2), `trip.meet_here_max_m` (300), `trip.in_progress_distance_bps` (200), `trip.eta_refresh_seconds` (45) |

Tables: `Booking` (reconcile: new status values and times, `travel_mode`, `reached_at`, pickup pin, pin move count, planned distance, OTP hash, expiry and attempts), `booking_events` (pin moves, reach checks, meet-here), `booking_locations`, `AuditLog`. No other new table.

Validation (Both = app + API, API = server only):
- Only the booking's driver can send location or change status (API)
- Status changes in order only (API)
- Latitude and longitude in range, recorded time not in the future, accuracy limit (API)
- OTP matches, is not expired and tries are not exceeded (API)
- OTP entry only after `reached_at` is set (API)
- Pin moves: customer only, before `reached_at`, max 2. Meet here: driver only, once, within the meet distance (API)

Sensitive:
- Location is visible only to the 2 parties and Admin.
- The OTP is never in logs or in responses to the driver.
- Every status change and OTP attempt is audit logged.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Wrong OTP | "Wrong code. Ask the customer to check it." |
| OTP expired | "Code expired. Ask for a new one." |
| Too many wrong tries | "Too many attempts. Try again later." |
| Location off (driver) | "Turn on location to continue the trip." |
| Connection lost | "Live tracking paused. Reconnecting…" |
| Not at the pickup yet | "You are not at the pickup yet." |
| GPS too weak | "Move to an open area and try again." |
| Pin move limit reached | "You can't move the pin again." |
| Pin move after the driver reached | "The driver has reached the pickup. Please meet them there." |
| Meet here too far | "That spot is too far from the pickup." |
| Wrong status (409) | "This trip has already moved on. Reload to see the latest." |
| Booking not yours | "Booking not found." |

## 6. Rules

Must:
1. The status flow `accepted`, `on the way`, `arrived`, `started`, `in progress`, `completed`, moving forward only.
2. The ETA and the driver's live location for both parties, from accept to the end.
3. The trip OTP: the customer sees it, the driver enters it at the pickup, and that sets `arrived`. The input unlocks only after the server confirms the driver is inside the pickup radius (`reached_at`).
3a. The driver picks a travel mode at `depart`, and the ETA uses it.
3b. The pickup pin is the only place that counts. The customer moves it (max 2, before `reached_at`). The driver can propose one "Meet here" after `reached_at`, which the customer confirms.
4. The driver marks `started` and `completed`. The server sets `in progress` at 2% of the planned trip distance.
5. Location updates about every 5 seconds while moving, slower when stopped.
6. A "Live tracking paused" state with a reconnect, and a 10 second refresh as the fallback.
7. Every status change, OTP attempt and the location stream are logged. Location access is limited to the 2 parties and Admin.

Must not:
1. Tracking before the driver accepts, or after `completed`.
2. Anyone but the 2 parties and Admin seeing the live location (Support sees status and ETA only).
3. Moving a status backwards, or skipping a step.
4. The driver completing the trip without `started`.
5. The OTP shown to the driver, or kept in logs.
6. Hard-coding the 2% rule, the radius, the move limit or the meet distance.
7. Streaming the customer's location, or showing it to the driver.
8. Unlocking the OTP before `reached_at`.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | The driver accepts a request | Status `accepted`, and the customer sees the OTP |
| 2 | The driver taps "Start driving to pickup" | Status `on the way`, and both sides see the ETA and live location |
| 3 | The driver enters the correct OTP at the pickup | Status `arrived`, and the customer is told |
| 4 | Wrong OTP | "Wrong code. Ask the customer to check it." |
| 5 | Too many wrong tries | "Too many attempts. Try again later." |
| 6 | The driver marks the trip started | Status `started` |
| 7 | The driver has covered 2% of the planned trip distance | The server sets `in progress` |
| 8 | The driver taps "End trip" after `started` | Status `completed`, and tracking stops |
| 9 | The driver taps "End trip" before `started` | Blocked |
| 10 | A status change from the wrong status | 409 "This trip has already moved on. Reload to see the latest." |
| 11 | The same status change sent twice | One change is recorded |
| 12 | The socket drops | "Live tracking paused. Reconnecting…", and the page refreshes every 10 seconds |
| 13 | A driver other than the booking's driver sends a location | "Booking not found." |
| 14 | Support opens a trip | Status and ETA only, no live location |
| 15 | The driver's location is off | "Turn on location to continue the trip." |
| 16 | The page opens at 360 px, keyboard only | Every control works |
| 17 | The driver taps "Start driving to pickup" and picks a mode | The ETA uses that mode. Transit shows "approximate" |
| 18 | The driver taps "I've arrived" inside the radius with good GPS | `reached_at` is set, the OTP input unlocks, the pin freezes, the waiting clock starts |
| 19 | The driver taps "I've arrived" outside the radius | "You are not at the pickup yet." The OTP stays locked |
| 20 | GPS accuracy is worse than the radius | "Move to an open area and try again." |
| 21 | The customer moves the pin before `reached_at` | The pin and ETA update, the driver is told, the move is logged |
| 22 | The customer tries a 3rd pin move | "You can't move the pin again." |
| 23 | The customer moves the pin after `reached_at` | "The driver has reached the pickup. Please meet them there." |
| 24 | The driver taps "Meet here" within 300 m and the customer confirms | The pin moves, the waiting clock keeps running |
| 25 | The driver taps "Meet here" beyond 300 m, or a second time | Blocked |
| 26 | The driver is 500 m from the pin | The customer sees "Is this still your pickup spot?" |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Who is notified at each status change, and by which channel? | 2026-12-11 |
| 2 | How often is the ETA recalculated, and what is the Google Maps budget? | 2026-12-11 |
| 3 | The trip OTP: how many digits, how long it is valid, how many wrong tries, and when it is generated | 2026-12-11 |
| 4 | How long is live location kept after a trip? (page open question 3) | 2026-12-11 |
| 5 | You answered "yes" to changing the validation or error messages but gave no details. What should change? | 2026-12-11 |
| 6 | Decided: the 2% rule is `trip.in_progress_distance_bps` in the pricing config | 2026-12-11 |
| 7 | What happens if the driver's connection is lost for a long time during a trip? | 2026-12-11 |
| 8 | Can the customer or driver cancel after `arrived`? (`booking-cancellation-refund` decides, but the status must allow it) | 2026-12-11 |

Claude recommendations (not requirements until accepted):
- Keep this spec in step with `waiting-charges` (it will use the `arrived` and `started` times), `booking-cancellation-refund`, `booking-payment` and `my-bookings`.
- Recalculate the ETA every 30 to 60 seconds, and only when the driver has moved.
- Store the 2% rule in the Admin pricing config.
- Add a short trip summary with the actual distance and times when the status is `completed`.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /feature guided questions |
| 1.1.0 | 2026-12-14 | Travel mode ETA, pickup radius check before OTP, pin moves, "Meet here" |

Original description: [trip-tracking-source.md](trip-tracking-source.md)
