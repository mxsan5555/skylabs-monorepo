---
screen: Trip complete and payment
area: customer
spec: ../../customer/booking-payment/booking-payment.md
status: Draft
updated: 2026-12-21
---

# Trip complete and payment

Status `completed`. The server has calculated the final fare. The customer sees every line and pays through Razorpay (postpaid). A failed payment can be retried. After payment, the customer is asked to rate the driver.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, close icon | "Trip complete" |
| 2 | Result | Check icon, headline, body | "You reached Hinjewadi" / "9:12 AM to 9:58 AM, 18.4 km" |
| 3 | Fare breakdown | Card on `surfaceContainer`, lines as list items with trailing amounts, divider, total | Base fare, distance, time, waiting charge (if any), night surcharge (if any), cancellation fee owed (if any), credits (negative), GST, **Total** in `primary` |
| 4 | Driver | List item, photo, name | "Suresh K" |
| 5 | Sticky bar | Filled button, full width | "Pay ₹ {total}" |
| 6 | Secondary | Text button | "Rate your driver" (shown after payment) |

Show only the lines that apply to this trip. The driver's penalty never appears here. Lines and amounts come from the final fare in [booking-payment](../../customer/booking-payment/booking-payment.md).

## States

| State | Show |
|---|---|
| Unpaid | As above |
| Paying | Razorpay sheet opens, button shows progress |
| Payment pending | Inline card, "We are confirming your payment", screen checks every 5 seconds |
| Payment failed | Inline error card, "Payment did not go through", button "Try again" |
| Paid | Button replaced by a tonal "Paid" badge and "Rate your driver" filled button. Receipt text button "Download receipt" |

## From and to

| From | To |
|---|---|
| [trip-in-progress.md](./trip-in-progress.md) | This screen |
| After payment, "Rate your driver" | [rate-driver.md](./rate-driver.md) |
| Close | [home.md](./home.md), booking stays in [my-bookings.md](./my-bookings.md) |

## Stitch prompt

```
Screen: Trip complete. Small top app bar with a close icon, title "Trip complete".
A check icon, headline "You reached Hinjewadi", body "9:12 AM to 9:58 AM, 18.4 km".
A card (#ECEEF4) titled "Fare" with list items and right-aligned amounts: Base fare ₹ 300, Distance ₹ 540,
Time ₹ 230, Waiting charge ₹ 30, GST ₹ 55, divider, then "Total ₹ 1,155" in bold #33618D.
A list item with photo 40dp "Suresh K".
Sticky bottom bar with a full-width filled button "Pay ₹ 1,155" (#33618D).
```
