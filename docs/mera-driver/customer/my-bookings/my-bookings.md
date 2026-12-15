---
feature: My Bookings
slug: my-bookings
page: Customer (../customer.md, v1.10.0)
status: Specified
version: 1.0.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# My Bookings

The customer's booking history in four tabs: Upcoming, Ongoing, Completed and Cancelled, each with a count. Each booking is a card. The customer opens a booking to track, pay, cancel or rate it. The driver's own list is separate, in `driver-portal`.

| Where | `/bookings?tab=upcoming\|ongoing\|completed\|cancelled&page=` |
|---|---|
| Users | Customer (own). Admin, Super Admin, Support (view a customer's bookings) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, no new roles.

| Role | Can do | Notes |
|---|---|---|
| Customer | See own bookings in the four tabs, with counts. Open a booking | Pay, cancel and rate happen on the booking |
| Admin, Super Admin | View a customer's bookings | Read only |
| Support | View a customer's bookings | Read only |
| Driver | ❌ here | The driver's list is built separately in `driver-portal` |
| Others | ❌ | |

Visibility: per page 1.1. The customer never sees the driver's penalty. The driver's phone, documents, Aadhaar, bank and address are never shown on a card.

Notifications: none. This feature only reads.

## 2. Flow

1. Open My Bookings. The tab opens from the URL. The default is Ongoing if a trip is running, otherwise Upcoming.
2. Each tab shows its count and its cards (20 per page).
3. Tap a card to open `/bookings/:bookingId` for tracking, payment, cancellation and rating.
4. The list refreshes every 30 seconds while it is open, and when the window regains focus.

Tabs by status:

| Tab | Statuses |
|---|---|
| Upcoming | `pending`, `accepted`, `on the way`, `arrived` |
| Ongoing | `started`, `in progress` |
| Completed | `completed` |
| Cancelled | `cancelled`, `declined`, `expired` |

## 3. API

| Purpose | Method | Path |
|---|---|---|
| List one tab, with the counts of all four tabs in the response | GET | `/bookings?tab=&page=` |
| Open a booking | GET | `/bookings/:bookingId` |

Behaviour:
- Both endpoints are inside the page contract. The only change is the tab names.
- Paging: 20 per page. Sort: Upcoming by the soonest pickup, the other tabs by the newest.
- No new socket. Opening a booking uses its own `/ws/bookings/:bookingId`.
- A customer only gets their own bookings. Admin and Support pass a `customerId` filter and get read only data.
- Timeout after 15 seconds. A new tab request cancels the previous one.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

Read only. Nothing is saved.

| Item | Rule |
|---|---|
| Tab | `upcoming`, `ongoing`, `completed`, `cancelled`, from the status table above |
| Card | Driver photo and first name, pickup address, drop address, pickup time, estimated end, late start (minutes, if any), cost, status label |
| Cost on a card | The estimate until `completed`, then the final total. A "Pay" label if unpaid |
| Cancelled card | Who cancelled, and the time. The customer sees only their own charge, if any |
| Counts | One number for each of the four tabs |
| Paging | 20 per page |

Tables read: `Booking`, `booking_charges`, `PaymentIntent`, `booking_events` and the driver profile fields shown to customers. No new table or migration. An index on customer id, status and pickup time is optional.

Validation (Both = app + API, API = server only):
- `tab` is one of the four values, `page` is a positive number (Both)
- A customer only gets their own bookings (API)
- Admin and Support only read (API)

Sensitive: no driver phone, documents or address on a card. Cost lines follow page 1.1. Admin and Support views of a customer's bookings are audit logged.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Bad tab | "Choose a valid tab." |
| Empty Upcoming | "No upcoming bookings." |
| Empty Ongoing | "No trip is running right now." |
| Empty Completed | "No completed bookings yet." |
| Empty Cancelled | "No cancelled bookings." |
| List can't load | "Couldn't load your bookings. Try again." |
| Booking not found or not yours | "Booking not found." |

## 6. Rules

Must:
1. Four tabs: Upcoming, Ongoing, Completed and Cancelled, each with a count, kept in the URL.
2. A card for each booking with the driver photo and first name, pickup address, drop address, pickup time, estimated end, late start, cost and status.
3. The cost shows the estimate until `completed`, then the final total, with a "Pay" label if unpaid.
4. Open a booking to track, pay, cancel or rate it. Those actions belong to their own features.
5. Own bookings only. Paging with 20 per page, and the list refreshes every 30 seconds while it is open.
6. A clear empty state for each tab.
7. Works at 360 px and by keyboard, with the same layout on web and Flutter.

Must not:
1. Another customer's bookings.
2. The driver's phone, documents, Aadhaar, bank or full address on a card.
3. The driver's penalty shown to the customer, or the customer's charges shown to the driver.
4. Editing, paying or cancelling from the list itself.
5. Admin or Support changing anything here.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | The customer opens `/bookings` | The Ongoing tab shows if a trip is running, otherwise Upcoming |
| 2 | The customer switches the tab | The URL changes, and the back button returns to the earlier tab and page |
| 3 | Any tab is open | Each tab shows its count, and the counts match the lists |
| 4 | A booking is `accepted` and the trip has not started | It is in Upcoming |
| 5 | The trip is `started` or `in progress` | It is in Ongoing |
| 6 | The trip is `completed` | It is in Completed, with the final total |
| 7 | The booking is `cancelled`, `declined` or `expired` | It is in Cancelled, with who cancelled and when |
| 8 | The booking is not yet completed | The card shows the estimated cost |
| 9 | A completed booking is unpaid | The card shows "Pay", and tapping it opens the booking |
| 10 | A card is shown | No driver phone, documents, Aadhaar, bank or address |
| 11 | The customer views a card | The driver's penalty is never shown |
| 12 | A tab has no bookings | Its empty message shows (for example "No upcoming bookings.") |
| 13 | More than 20 bookings | Paging works, and each page keeps its tab |
| 14 | A booking status changes while the list is open | The card updates within 30 seconds |
| 15 | A customer asks for another customer's booking | "Booking not found." |
| 16 | Admin or Support opens a customer's bookings | Read only |
| 17 | The list can't load | "Couldn't load your bookings. Try again." |
| 18 | The page opens at 360 px, keyboard only | Every tab, card and page control works |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Is the status-to-tab mapping right, in particular `pending` in Upcoming and `declined` and `expired` in Cancelled? (assumed, accepted "as proposed") | 2026-12-14 |
| 2 | Does Upcoming need a separate place for a request that is still `pending`, so the customer sees it is waiting for the driver? | 2026-12-14 |
| 3 | What default tab does a customer with nothing running land on? (assumed Upcoming) | 2026-12-14 |
| 4 | Should a card show the driver's rating, and the customer's own rating for it? | 2026-12-14 |
| 5 | Do Admin and Support need a screen to find a customer's bookings, or do they open them from the customer profile? | 2026-12-14 |
| 6 | How long are old bookings kept in the list? | 2026-12-14 |

Claude recommendations (not requirements until accepted):
- Keep this spec in step with `trip-tracking` (the statuses), `booking-cancellation-refund`, `booking-payment` and `driver-rating`.
- Show the driver's name and photo on the card so the customer can recognize the driver.
- Add a "Book again" action on a completed card.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-14 | First spec from /feature guided questions |

Original description: [my-bookings-source.md](my-bookings-source.md)
