---
feature: Driver Preferences
slug: customer-driver-preferences
page: Customer (../customer.md, v1.3.0)
status: Specified
version: 1.1.0
updated: 2026-12-14
roles_source: docs/mera-driver/roles.md (v3.2.0)
---

# Driver Preferences

Tab 2 of My Account. The customer saves what they like in a driver (area, right now, shift, job length, trip way, language, vehicle, states). The saved choices prefill the driver search filters. One Save for the whole tab.

| Where | `/account?tab=preferences` |
|---|---|
| Users | Customer (edit own). Admin, Super Admin, Support (view) |
| Release | First |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md` (3.2 Customer). Admin and Super Admin are view only here (page 1 updated, `roles.md` change: open question 3).

| Role | Can do | Notes |
|---|---|---|
| Customer | View, edit own | |
| Admin, Super Admin | View | Cannot edit |
| Support | View | Limited customer fields only (below) |
| Driver | ❌ | Never sees the customer's preferences (page 1.1) |
| Others | ❌ | |

Support sees only these customer fields: all preferences, name, photo, phone, languages, gender, email (with a verified flag), account status, last sign-in, and address city.

Notifications:

| Event | To | Channel |
|---|---|---|
| Preferences changed | Admin, Super Admin, Support | Open question 1 |

## 2. Flow

1. Open the tab. Saved preferences load. Everything is optional.
2. Choose near by (locality and PIN codes), right now, shift, job length, trip way, languages, vehicles and states.
3. One Save for the whole tab. Saving with nothing selected is allowed.
4. Driver search reads the saved preferences to prefill its filters. The customer can change them there without saving.
5. Leaving with unsaved changes asks for confirmation.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Load preferences (part of the profile) | GET | `/customers/me` |
| Save the whole tab | PUT | `/customers/me/preferences` |
| Options (`shift`, `job_length`, `trip_way`, `language`, `vehicle`, `state`) | GET | `/lookups/:type` |
| Staff view (Admin, Super Admin, Support) | GET | `/customers/:customerId/preferences` (new, read only) |

Behaviour:
- Route is the page route as-is.
- Save is disabled while saving. 409 if `updated_at` changed. Timeout after 15 seconds.
- Options come only from lookups. The API stores lookup keys, not labels.
- Zod validation on every endpoint. Same API for web and Flutter.

## 4. Data

Same options as [add-a-driver job-preferences](../../add-a-driver/job-preferences/job-preferences.md).

| Field | Required | Rule |
|---|---|---|
| Near by: city or locality | No | Max 80 |
| Near by: PIN codes | No | Up to 5, 6 digits each, not starting with 0, no duplicates |
| Right now | No | Yes or no. "I usually need a driver immediately" |
| Shift | No | Multi-select: Hourly, Day, Night, Full day (24 hours) |
| Job length | No | Multi-select: Outstation 1-3 days, Outstation 4-5 days, Outstation 6+ days, Weekly, Monthly |
| Trip way | No | Multi-select: One way, Two way |
| Language | No | Same list as the driver and Personal Details. Others needs text |
| Vehicle | No | Two wheeler, Three wheeler (auto), Car, Light commercial (tempo, pickup), Bus, Truck or heavy vehicle, Industrial or construction, Other (text, max 50) |
| Preferred states | No | State lookup, multi-select |

Tables: `customer_preferences` (one row per customer), `customer_preference_values` (one row per selected option or PIN code), `MasterListItem`, `AuditLog`.

Validation (Both = app + API, API = server only):
- "Other" needs text (Both)
- PIN code rules (Both)
- Valid lookup keys (API)

Sensitive: none. Every save is audit logged with old and new values.

## 5. Errors

Same as page 7, plus:

| Case | Message |
|---|---|
| Other without text | "Tell us which other option." |
| Bad PIN | "Enter a 6-digit PIN code." |
| Too many PINs | "Add up to 5 PIN codes." |
| Bad option | "Choose a valid option." |
| 409 | "Someone else updated this section. Reload to see the latest." |

## 6. Rules

Must:
1. One Save for the whole tab. Saving with nothing selected is allowed.
2. Options from lookups only.
3. Saved preferences prefill the driver search filters. The customer can change them there without saving.
4. Admin, Super Admin and Support see the tab read only.
5. Unsaved-changes guard. Same layout on web and Flutter.

Must not:
1. Job matching or auto-assigning drivers from preferences.
2. A salary field or hard-coded options.
3. The driver seeing the customer's preferences.
4. Preferences applied to a booking without the customer choosing the driver.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | Nothing selected, Save | Saved |
| 2 | Sixth PIN code added | Blocked |
| 3 | "Other" vehicle without text | Blocked |
| 4 | Preferences saved, customer opens driver search | Filters are prefilled |
| 5 | Customer changes a filter on the search page | Saved preferences stay as they were |
| 6 | Two tabs save the preferences | The second gets the 409 message |
| 7 | Admin or Super Admin opens a customer | Preferences are read only |
| 8 | Support opens a customer | Only the limited fields show |
| 9 | A driver opens a customer's booking | No preferences show |
| 10 | Preferences change | Admin, Super Admin and Support are notified |
| 11 | Unsaved changes and the customer navigates away | A leave-page prompt appears |
| 12 | The customer saves Night, Outstation 4-5 days and Two way | Saved as lookup keys, and search prefills them |
| 13 | The customer saves Right now | Search opens with Right now on |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Which channel carries the preference-change notice to staff? | 2026-12-11 |
| 2 | Is "Near by" a locality plus PIN codes (as assumed, like the driver's tab) or a distance? | 2026-12-11 |
| 3 | `docs/mera-driver/roles.md` (3.2) still lets Admin and Super Admin edit customers. Should it change to view only? | 2026-12-11 |
| 4 | Do Admin and Super Admin keep delete, export and block for customers, or only view? | 2026-12-11 |
| 5 | Does the Support field list also apply to the Personal Details feature, which needs updating? | 2026-12-11 |
| 6 | Does a customer with nothing saved see an empty tab or the search defaults? | 2026-12-11 |

Claude recommendations (not requirements until accepted):
- Notify staff once per save.
- Keep retired lookup keys readable.
- Show "Using your preferences" on search, with a clear reset.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-11 | First spec from /feature guided questions |
| 1.1.0 | 2026-12-14 | Shift and duration replaced by Right now, shift, job length and trip way (same lookups as the driver) |

Original description: [customer-driver-preferences-source.md](customer-driver-preferences-source.md)
