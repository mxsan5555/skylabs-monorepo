---
screen: Driver home
area: driver
spec: ../../roles.md
status: Draft
updated: 2026-12-21
---

# Driver home

The driver's start screen. One big decision: Online or Offline. Below it, the current job if there is one, today's numbers, and the next scheduled job. Only an active, KYC approved driver can go Online. A driver with an accepted job is locked and hidden from search until the job ends.

| Users | Driver (active, KYC approved). Others see [kyc-status.md](../driver-onboarding/kyc-status.md) instead |
|---|---|

## Layout (top to bottom)

| # | Block | M3 component | Content |
|---|---|---|---|
| 1 | Top app bar | Small, notifications icon button | "Hello, {first name}" |
| 2 | Availability | Card on `surfaceContainer`, headline, switch, line | "You are Offline" / switch / "Go online to get requests". Online: card on `primaryContainer`, "You are Online" |
| 3 | Right now | Switch row inside the card, shown when Online | "Take jobs that start right now" |
| 4 | Current job | Card on `primaryContainer`, status badge, customer first name, pickup, trailing chevron | Only when a job is `accepted` to `in progress` |
| 5 | Open requests | Card, badge with count, tonal button | "2 new requests" / "View requests" |
| 6 | Today | Card, 3 equal columns | Trips, hours online, earned ₹ |
| 7 | Next job | List item | "Tomorrow 8:00 AM, Baner" |
| 8 | Bottom bar | Navigation bar, Home selected | Home, Requests (badge), Trips, Account |

## States

| State | Show |
|---|---|
| Offline | Block 2 plain. Blocks 4 and 5 hidden |
| Online, waiting | Block 2 on `primaryContainer`, line "Waiting for requests" |
| Locked on a job | Switch disabled, line "You are on a job" |
| KYC not approved | Replaces blocks 2 to 7 with a card "Your application is {status}" and a tonal button "View status" |
| Location off | Inline card, "Turn on location to go online", button "Turn on" |

## From and to

| From | To |
|---|---|
| Sign-in, bottom bar | This screen |
| Current job card | [active-trip.md](./active-trip.md) |
| "View requests" | [incoming-request.md](./incoming-request.md) |
| Today card | [earnings-and-payments.md](./earnings-and-payments.md) |

## Stitch prompt

```
Screen: Driver home. Small top app bar "Hello, Suresh" with a notifications icon button.
A card on #D0E4FF: headline "You are Online", a switch (on), line "Waiting for requests",
and below a switch row "Take jobs that start right now".
A card (#ECEEF4) "2 new requests" with a badge and a tonal button "View requests".
A card "Today" with 3 equal columns: "3 trips", "5.5 hrs online", "₹ 2,340 earned".
A list item "Next job: Tomorrow 8:00 AM, Baner".
Bottom navigation bar: Home (selected), Requests with badge 2, Trips, Account. No filled button.
```
