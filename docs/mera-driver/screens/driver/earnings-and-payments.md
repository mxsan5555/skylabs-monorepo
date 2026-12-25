---
screen: Earnings and payments
area: driver
spec: ../../pricing-config/pricing-config.md
status: Draft
updated: 2026-12-21
---

# Earnings and payments

What the driver earned, penalties taken off, and payouts made. The driver portal has no payout spec yet, so this screen shows earnings and the payment history the server provides. Payout method and schedule are open questions to settle in the driver portal spec before building.

| Users | Driver |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, back arrow | "Earnings" |
| 2 | Period | Segmented button | "Today", "Week", "Month" |
| 3 | Total | Card on `primaryContainer`, large amount in `primary`, 3 small stats | "₹ 12,480" / "26 trips", "Penalties ₹ 60", "Paid out ₹ 9,000" |
| 4 | Chart | Simple bar chart in a card, one bar per day, `primary` bars | Optional, hide if it slows the first release |
| 5 | Payments | Section title, list items (repeat) | Trip earning (job, date, `+ ₹ 980`), Penalty (`- ₹ 20`), Payout (date, `₹ 9,000`, badge "Paid") |
| 6 | Payout details | List item, trailing chevron | "Bank or UPI: HDFC ••4521" |

## States

| State | Show |
|---|---|
| Empty period | Icon, "No earnings in this period" |
| Pending payout | Badge "Processing" |
| No payout details | Card "Add bank or UPI to get paid", tonal button "Add" |
| Loading | Skeleton card and 4 rows |

## From and to

| From | To |
|---|---|
| [home.md](./home.md) Today card, [my-profile.md](./my-profile.md) | This screen |
| Trip earning row | [job-detail.md](./job-detail.md) |
| Payout details | [my-profile.md](./my-profile.md) bank section |

## Stitch prompt

```
Screen: Driver earnings. Small top app bar with back arrow, title "Earnings".
A segmented button: Today, Week, Month (Week selected).
A card on #D0E4FF with a large amount "₹ 12,480" in #33618D and three small stats: "26 trips", "Penalties ₹ 60", "Paid out ₹ 9,000".
A card with a simple bar chart, 7 bars in #33618D.
Section title "Payments" and 5 list items: "Trip with Rohan, 22 Dec" "+ ₹ 980"; "Late start penalty" "- ₹ 20"; "Payout, 20 Dec" "₹ 9,000" with a badge "Paid".
A list item "Bank or UPI: HDFC ••4521" with a chevron. No filled button.
```
