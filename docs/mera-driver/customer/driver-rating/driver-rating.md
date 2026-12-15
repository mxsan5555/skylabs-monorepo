---
feature: Driver rating after a trip
slug: driver-rating
page: Customer (../customer.md, v1.11.0)
status: Specified
version: 1.0.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Driver rating after a trip

After a booking is `completed`, the customer rates the driver once, with 1 to 5 stars and an optional comment. The driver's average and count update and show in search and on the profile.

| Where | `/bookings/:bookingId` (the "Rate your driver" form) |
|---|---|
| Users | Customer (rates). Driver (sees own). Admin, Super Admin, Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, no new roles.

| Role | Can do | Notes |
|---|---|---|
| Customer | Rate a driver once, after `completed`. See own rating | No edit or delete |
| Driver | See the rating on their own bookings and their average | Cannot rate or reply. What the driver sees of the comment: open question 1 |
| Admin, Super Admin | View ratings | Read only |
| Support | View ratings | Read only |
| Others | ❌ | |

Visibility: per page 1.1 ("Rating given").

Notifications: open question 3.

## 2. Flow

1. A booking becomes `completed`. The booking, and its card in the Completed tab of [my-bookings](../my-bookings/my-bookings.md), show "Rate your driver".
2. The customer picks stars 1 to 5 and may add a comment (max 500).
3. Save. The rating is stored once. The customer then sees their rating, with no edit or delete.
4. The driver's average and count update, and show in [driver-search](../driver-search/driver-search.md) and on the profile.
5. There is no time limit for rating.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Rate the driver (idempotency key) | POST | `/bookings/:bookingId/rating` |
| Booking with the customer's own rating | GET | `/bookings/:bookingId` |
| Driver average and count | GET | `/drivers/search`, `/drivers/:driverId/profile` (existing, in `driver-search`) |

Behaviour:
- Route is the page route as-is. The form shows on `/bookings/:bookingId`. No new endpoint.
- The server saves the rating and updates the driver's average and count in one transaction.
- Allowed only for the booking's own customer, and only when the status is `completed`.
- A second rating returns 409. The same request sent twice returns the same result.
- Save is disabled while saving. Timeout after 15 seconds. The back button never re-sends.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

| Item | Rule |
|---|---|
| Stars | Required. A whole number from 1 to 5 |
| Comment | Optional. Plain text, max 500, no HTML |
| Rating record | Booking (unique), customer, driver, stars, comment, created time |
| Driver average | Average of stars and the number of ratings, kept on the driver and updated in the same transaction |
| Uniqueness | One rating per booking, enforced in the database |

Tables: `driver_ratings` (new), `Driver` (adds the average and the count), `booking_events`, `AuditLog`. No other new table.

Validation (Both = app + API, API = server only):
- Stars is 1 to 5, and the comment is max 500 (Both)
- The booking is `completed` and belongs to the customer (API)
- One rating per booking (API)
- The comment is stripped of HTML (API)

Sensitive: the comment is personal text. Every rating is audit logged.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| No stars chosen | "Choose a star rating." |
| Comment too long | "Keep your comment under 500 characters." |
| Booking not completed | "You can rate once the trip is completed." |
| Already rated | "You have already rated this booking." |
| Booking not found or not yours | "Booking not found." |
| Save failed | "Couldn't save your rating. Try again." |

## 6. Rules

Must:
1. A "Rate your driver" form on a completed booking, with stars 1 to 5 (required) and a comment (optional, max 500).
2. One rating per booking, with no time limit and no edit or delete.
3. The driver's average and count update when a rating is saved, and show in search and on the profile.
4. The customer sees their own rating on the booking. The driver sees the rating on their own booking.
5. Admin, Super Admin and Support view ratings, read only.
6. Works at 360 px and by keyboard, with the same layout on web and Flutter.

Must not:
1. Rating before `completed`, or another customer's booking.
2. A second rating for the same booking.
3. Editing or deleting a rating, by the customer or by staff.
4. HTML or links in the comment.
5. The driver rating the customer.
6. Showing the customer's full phone, email or address with a rating.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A booking is `completed` | The booking and its Completed card show "Rate your driver" |
| 2 | The customer picks 4 stars and no comment | The rating is saved |
| 3 | No stars chosen | "Choose a star rating." |
| 4 | A comment over 500 characters | "Keep your comment under 500 characters." |
| 5 | The customer submits twice, or the page is reloaded | One rating is saved |
| 6 | The booking already has a rating | "You have already rated this booking." |
| 7 | The booking is not `completed` | "You can rate once the trip is completed." |
| 8 | A customer tries to rate another customer's booking | "Booking not found." |
| 9 | A rating is saved | The driver's average and count update, and show in search and on the profile |
| 10 | The comment has HTML or a link | It is stripped before saving |
| 11 | After saving | The customer sees their rating, with no edit or delete |
| 12 | A driver opens their own booking | Sees the rating on it |
| 13 | Admin, Super Admin or Support opens a rating | Read only |
| 14 | Saving fails | "Couldn't save your rating. Try again." |
| 15 | The page opens at 360 px, keyboard only | The stars and the form work by keyboard |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Does the driver see the customer's first name and the comment text, or only the stars? | 2026-12-14 |
| 2 | Must the customer pay before rating? (you answered "no limit", read as no time limit) | 2026-12-14 |
| 3 | Who is notified of a new rating (for example the driver), and by which channel? | 2026-12-14 |
| 4 | Can Admin or Super Admin hide or remove an abusive comment? (assumed no) | 2026-12-14 |
| 5 | How is a driver with no ratings shown in search? (page open question 13) | 2026-12-14 |
| 6 | Does a low rating trigger anything, such as a review by Admin or Support? | 2026-12-14 |
| 7 | Should `my-bookings` cards show the customer's own rating? (`my-bookings` open question 4) | 2026-12-14 |

Claude recommendations (not requirements until accepted):
- Show the average rounded to one decimal, with the number of ratings.
- Show a driver's rating in search only after a minimum number of ratings.
- Add a moderation flag for abusive comments, so Admin can review them.
- Let the star control work with the keyboard arrow keys and announce the value to a screen reader.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-14 | First spec from /feature guided questions |

Original description: [driver-rating-source.md](driver-rating-source.md)
