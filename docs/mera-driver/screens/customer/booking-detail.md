---
screen: Booking detail
area: customer
spec: ../../customer/my-bookings/my-bookings.md
status: Draft
updated: 2026-12-21
---

# Booking detail

One finished, upcoming or cancelled booking, read mostly. Live bookings open their live screen instead. Actions that apply to the status sit at the bottom.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow, overflow menu | "Booking {id}" / menu: "Get help" |
| 2 | Status | Card on `surfaceContainer`, badge, date and time | "Completed" / "Mon 22 Dec, 9:12 AM" |
| 3 | Driver | List item, photo, name, rating, trailing chevron to the profile | "Suresh K, 4.7" |
| 4 | Trip | Card with 3 list items | Pickup, drop, vehicle and trip way |
| 5 | Timeline | List items with a dot and line | Requested, Accepted, Arrived, Started, Completed, each with a time |
| 6 | Fare | Card, same lines as [trip-complete.md](./trip-complete.md) | Total in `primary` |
| 7 | Payment | List item | "Paid by UPI, 22 Dec" or "Payment due" |
| 8 | Action | One of: filled "Pay ₹ {total}", tonal "Rate your driver", tonal "Book again", none | By status |

## States

| State | Show |
|---|---|
| Upcoming | Timeline stops at Accepted. Action "Cancel booking" (outlined) |
| Completed, unpaid | Action "Pay" |
| Completed, paid, unrated | Action "Rate your driver" |
| Completed, rated | Your rating shown read only. Action "Book again" |
| Cancelled | Status shows who cancelled and the reason. Charge or refund line if any. Action "Book again" |

## From and to

| From | To |
|---|---|
| [my-bookings.md](./my-bookings.md), [payment-history.md](./payment-history.md) | This screen |
| Driver row | [driver-profile.md](./driver-profile.md) |
| "Pay" | [trip-complete.md](./trip-complete.md) |
| "Rate" | [rate-driver.md](./rate-driver.md) |
| "Book again" | [booking-request.md](./booking-request.md) |

## Stitch prompt

```
Screen: Booking detail, completed and unpaid. Small top app bar with back arrow, title "Booking MD-1042", overflow menu.
A card (#ECEEF4) with badge "Completed" and "Mon 22 Dec, 9:12 AM".
A list item with photo 40dp, "Suresh K, 4.7", trailing chevron.
A card with 3 list items: pickup "Baner, Pune", drop "Hinjewadi", "Sedan, one way".
A vertical timeline with 5 dots: Requested 8:40, Accepted 8:44, Arrived 9:10, Started 9:12, Completed 9:58.
A fare card with lines and total "₹ 1,155" in #33618D. A list item "Payment due".
Sticky bottom bar with a full-width filled button "Pay ₹ 1,155" (#33618D).
```
