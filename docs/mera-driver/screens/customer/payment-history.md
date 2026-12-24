---
screen: Payment history
area: customer
spec: ../../customer/booking-payment/booking-payment.md
status: Draft
updated: 2026-12-21
---

# Payment history

All payments, refunds and credits for the customer, newest first. Each row opens the booking. Receipts download from the booking.

| Users | Customer |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Payment history" |
| 2 | Summary | Card on `surfaceContainer`, 2 columns | "Paid this month ₹ 4,620" and "Credit ₹ 150" |
| 3 | Filter | Filter chips | "All", "Paid", "Refunds", "Due" |
| 4 | Month group | Section title | "December 2026" |
| 5 | Payment row (repeat) | List item, 3 lines, trailing amount | "Suresh K, Baner to Hinjewadi" / "22 Dec, UPI" / status badge. Amount "₹ 1,155". Refunds show "+ ₹ 200" with "Refund" badge |
| 6 | Due banner | Card on `tertiaryContainer`, only if something is unpaid | "1 trip to pay" with tonal button "Pay now" |

## States

| State | Show |
|---|---|
| Empty | Icon, "No payments yet", line "Pay for a trip and it shows here" |
| Loading | 5 skeleton rows |
| Payment pending | Badge "Confirming" |
| Failed | Badge "Failed" in error colours, trailing text button "Retry" |
| Error | Inline error card |

## From and to

| From | To |
|---|---|
| [my-account.md](./my-account.md) | This screen |
| Row | [booking-detail.md](./booking-detail.md) |
| "Pay now", "Retry" | [trip-complete.md](./trip-complete.md) |

## Stitch prompt

```
Screen: Payment history. Small top app bar with back arrow, title "Payment history".
A card (#ECEEF4) with two columns: "Paid this month ₹ 4,620" and "Credit ₹ 150".
A row of filter chips: All (selected), Paid, Refunds, Due.
A section title "December 2026". Then 4 list items with 3 lines each and a trailing amount:
"Suresh K, Baner to Hinjewadi", "22 Dec, UPI", badge "Paid", amount "₹ 1,155"; one with badge "Refund" and "+ ₹ 200";
one with badge "Failed" and a text button "Retry". A card on #F1DAFF at the top of the list "1 trip to pay" with a tonal button "Pay now".
No bottom bar.
```
