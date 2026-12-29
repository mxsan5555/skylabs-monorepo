---
screen: App shell
area: shared
spec: ../navigation/header.md, ../navigation/routes.md
status: Draft
updated: 2026-12-21
---

# App shell

The frame every screen sits in. Design these once, then reuse them on all other screens.

## Parts

| Part | M3 component | Rule |
|---|---|---|
| Top app bar (main screens) | Small top app bar | Title left, 1 to 2 icon buttons right (notifications, filter). `surface` background |
| Top app bar (flow screens) | Small top app bar | Back arrow, title, no bottom bar |
| Customer bottom bar | Navigation bar, 4 items | Home, Bookings, Support, Account. Selected item uses a `secondaryContainer` pill and a `primary` label |
| Driver bottom bar | Navigation bar, 4 items | Home, Requests, Trips, Account. A badge on Requests shows the open request count |
| Primary action | Filled button, full width, 48dp | Inside content, or in a sticky bottom bar on flow screens |
| Snackbar | Snackbar | Result of an action, 4 seconds, one action at most |
| Empty state | Icon 48dp, title, one line, one tonal button | Centred in the content area |
| Loading | Linear progress under the app bar, skeleton cards for lists | No full-screen spinner |
| Error | Card on `errorContainer`, one line, "Try again" text button | Inline, never a full-screen takeover |
| Offline | Banner on `surfaceContainer` under the app bar | "You are offline. Showing saved data." |

## States to design

| State | Show |
|---|---|
| Customer bar, Home selected | Bar with 4 items on a plain screen |
| Driver bar, Requests selected with badge "2" | Bar with a badge |
| Empty list | Icon, "No bookings yet", "Find a driver" tonal button |
| Loading list | 3 skeleton cards |
| Error | Inline error card with "Try again" |

## Stitch prompt

```
Screen: App shell reference sheet, 3 frames side by side.
Frame 1: customer home skeleton. Small top app bar titled "mera-driver" with a
notifications icon button. Empty content area. Navigation bar at the bottom with 4
items: Home (selected, pill #D6E4F7, label #33618D), Bookings, Support, Account.
Frame 2: driver skeleton. Same app bar. Navigation bar with Home, Requests (badge "2"),
Trips, Account.
Frame 3: empty state. Top app bar with back arrow and title "My bookings". Centred
48dp icon, title "No bookings yet", one line "Find a driver and your trips will show here",
one tonal button "Find a driver". No bottom bar.
```
