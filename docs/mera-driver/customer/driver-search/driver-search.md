---
feature: Driver search
slug: driver-search
page: Customer (../customer.md, v1.4.0)
status: Specified
version: 1.1.1
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Driver search

Public search for drivers by area, right now, shift, job length, trip way, vehicle, language and states. Drivers who match the chosen filters and are near come first, then the rest. Only active, KYC-approved drivers appear. A visitor opens a driver profile, and "Book" leads to sign-in and then to the booking.

| Where | `/drivers/search`, `/drivers/:driverId/profile` |
|---|---|
| Users | Everyone, signed in or not. A signed-in customer also gets saved preferences prefilled and "Book" |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Same as the page, no new roles.

| Role | Can do | Notes |
|---|---|---|
| Visitor | Search, open a driver profile | "Book" asks for sign-in |
| Customer | Same, plus prefilled filters and "Book" | Booking needs a complete profile and verified email |
| Driver, Admin, Super Admin, Support, other roles | Public search only | No special view |
| Company, Vendor | Later | Page open question 7 |

Visibility: per page 1.1 and 1 ("Customers see only active, KYC-approved drivers"). Never shown: last name, phone, email, documents, Aadhaar, bank, address, date of birth.

Notifications: none.

## 2. Flow

1. Open the search. A signed-in customer's saved preferences fill the filters ([customer-driver-preferences](../customer-driver-preferences/customer-driver-preferences.md)). Changing a filter never changes the saved preferences.
2. Set near by, right now, shift, job length, trip way, vehicle, language and states. Results update. The URL keeps the filters, the page and the sort.
   - **Ranking (default sort `best`):** tier 1 matches every job group the customer selected and is near, tier 2 matches some, tier 3 is everyone else. Nobody is hidden for a job group. Within a tier: nearer, then rating, then experience.
   - **Match rule:** a driver matches a group when any selected value is in the driver's saved values. A group the customer left empty is ignored. A group the driver left empty means "open to anything" and ranks below an explicit match.
   - **Near:** same PIN, then same locality or city, then same state, then the rest.
   - **Right now (hard filter):** only drivers who are Online, ticked Right now, and have a location no older than `search.right_now_max_location_age_minutes`. Sorted by straight-line distance from the customer's pickup pin, limited to `search.right_now_radius_km`. Other drivers are not shown in this mode.
   - A driver with an accepted job is locked: from `accepted` until `completed` or `cancelled` the driver appears in no search at all, including Right now. A cancel or completion releases the driver at once.
3. See driver cards: photo, first name, rating, experience, languages, vehicles. 20 per page.
4. Open a driver profile.
5. Tap "Book":
   - A visitor goes to `/customer/sign-in?redirect=<profile url>` and returns to the same driver.
   - A customer with an incomplete profile goes to My Account first.
   - Otherwise the customer continues to `/bookings/new?driverId=` ([booking-request](../booking-request/booking-request.md)).
6. No result shows an empty state.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Search drivers (filters, paging, sort) | GET | `/drivers/search` |
| Public driver profile | GET | `/drivers/:driverId/profile` (new) |
| Options (`shift`, `job_length`, `trip_way`, `language`, `vehicle`, `state`) | GET | `/lookups/:type` (shared) |

Behaviour:
- Route: `/drivers/search?near=&right_now=&shift=&job_length=&trip_way=&vehicle=&lang=&states=&page=&sort=`. The back button restores the filters and the page.
- Both driver endpoints are public, rate limited per IP and cached (limits: open question 5).
- 20 results per page. Filters are debounced, and a new search cancels the previous request.
- Only active, KYC-approved drivers are returned. Any other id returns 404.
- No Google Maps call. "Near by" matches the locality or PIN code against the driver's preferred areas.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

Read only. Nothing is saved.

| Item | Rule |
|---|---|
| `near` | Locality (max 80) or one 6-digit PIN, not starting with 0 |
| `vehicle`, `lang`, `shift`, `job_length`, `trip_way`, `states` | Lookup keys, many allowed |
| `right_now` | `true` or absent |
| `sort`, `page` | Valid sort key (`best` default, `rating`, `experience`), page size capped at 20 |
| Config | `search.right_now_max_location_age_minutes` (5), `search.right_now_radius_km` (10) in [pricing-config](../../pricing-config/pricing-config.md) |
| Driver availability (read) | `online` and the time of the last location, from the driver portal (open question 7) |
| Result card | Photo, first name, rating, experience, languages, vehicles |
| Profile | Same fields as the card |

Tables read: `Driver`, `driver_languages`, `driver_preferences`, `driver_preference_values`, `driver_ratings` and the driver's vehicles. No new table, no migration. An index on the preference values is optional.

Validation (Both = app + API, API = server only):
- Filter format, PIN rule and page size cap (Both)
- Valid lookup keys (API)
- Only active, KYC-approved drivers returned (API)

Sensitive: no sensitive fields in any response. Search is not audit logged. Rate-limit hits are logged.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Bad filter | "Choose a valid option." |
| Bad PIN | "Enter a 6-digit PIN code." |
| No result | "No drivers available nearby. Try again or change the time." |
| Driver not found or not approved | "Driver not found." |
| Too many requests | "Too many searches. Try again in a minute." |

## 6. Rules

Must:
1. Public search and public driver profile, with no login.
2. Filters in the URL, so the back button and shared links keep them.
3. Saved preferences prefill the filters for a signed-in customer. Changing a filter never changes the saved preferences.
4. Only active, KYC-approved drivers, with only the safe fields.
5. "Book" on the profile. A visitor signs in first and returns to the same driver.
6. Options from lookups only. Same layout on web and Flutter.
7. Search and profile pages are indexable. Clear empty state.

Must not:
1. Any driver data on the page's "never shown" list, including phone, last name and address.
2. Company or Vendor bulk search.
3. Auto-assigning a driver. The customer chooses one driver.
4. Showing drivers that are not active and approved, even by direct link.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A visitor opens the search without signing in | Results load |
| 2 | A filter changes | The URL updates, and the back button restores the earlier filters |
| 3 | A signed-in customer with saved preferences opens search | The filters are prefilled |
| 4 | The customer changes a filter | The saved preferences stay unchanged |
| 5 | A driver who is not active or not KYC approved | Never in results, and the profile link gives "Driver not found." |
| 6 | A card or profile is shown | No phone, last name, documents, Aadhaar, bank, address or date of birth |
| 7 | No driver matches | "No drivers available nearby. Try again or change the time." |
| 8 | A visitor taps "Book" | Goes to sign-in, then returns to the same driver |
| 9 | A customer with an incomplete profile taps "Book" | Goes to My Account first |
| 10 | A PIN with fewer than 6 digits | "Enter a 6-digit PIN code." |
| 11 | Too many searches from one IP | "Too many searches. Try again in a minute." |
| 12 | The page opens at 360 px, keyboard only | Every filter, card and "Book" works |
| 13 | The customer picks Night and Two way | Drivers matching both and near come first, then drivers matching one, then the rest |
| 14 | The customer leaves shift empty | Shift is ignored in the ranking |
| 15 | A driver left job length empty | Counted as "open to anything", below an explicit match |
| 16 | Two drivers match equally, one in the same PIN | The same-PIN driver comes first |
| 17 | The customer turns Right now on | Only Online drivers who ticked Right now with a fresh location show, nearest first |
| 18 | An Online driver's last location is 8 minutes old | Not shown in Right now |
| 19 | A driver who ticked Right now is offline | Not shown in Right now. Shown in normal search |
| 20 | A driver has an accepted job (any status from `accepted` to `in progress`) | Not in any search, and the profile link gives "Driver not found." |
| 20a | That job is cancelled or completed | The driver appears in search again |
| 21 | The customer's preferences are saved | The filters are prefilled, and changing them does not change the saved ones |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | How is the driver's photo shown to customers? (driver spec question, still open) | 2026-12-11 |
| 2 | The driver has no "about" field. Does the public profile need one? | 2026-12-11 |
| 3 | Decided: sort options `best` (default, the tier ranking), `rating`, `experience`. Confirm | 2026-12-11 |
| 4 | How are rating and experience shown for a driver with no ratings yet? | 2026-12-11 |
| 5 | What are the rate limits for search and profile, and the cache time? | 2026-12-11 |
| 6 | Decided (2026-12-14): a driver with an accepted job is hidden from all search until the job is completed or cancelled | 2026-12-11 |
| 7 | The driver Online toggle and location freshness belong to `driver-portal`, which has no spec yet | 2026-12-14 |
| 8 | "Near" uses PIN, locality and state. Is a real distance in kilometres needed later (a PIN-to-coordinates table)? | 2026-12-14 |

Claude recommendations (not requirements until accepted):
- Keep this spec in step with `booking-request`, `customer-driver-preferences` and the driver activation spec, since "Book", the prefill and "active and approved" use their data.
- Cache public results for a short time and add a CDN, because search is public and indexable.
- Show only an approximate area on the profile, never a street address.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /feature guided questions |
| 1.1.0 | 2026-12-14 | New job filters (right now, shift, job length, trip way), tier ranking with near first, Right now hard filter |
| 1.1.1 | 2026-12-14 | A driver with an accepted job is hidden from search until completed or cancelled |

Original description: [driver-search-source.md](driver-search-source.md)
