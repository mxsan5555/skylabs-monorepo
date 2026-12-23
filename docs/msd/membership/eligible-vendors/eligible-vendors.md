---
feature: Eligible vendors and branches finder
slug: eligible-vendors
page: Membership (../membership.md, v1.4.0)
status: Draft
version: 1.0.0
updated: 2026-12-21
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Eligible vendors and branches finder

A public page where anyone, and above all a membership holder, finds the approved vendors and branches that accept a membership plan, by city or distance.

| Where | `/membership/vendors?plan=&city=`. Linked from plan detail ("Where it can be used"), My Membership and a unit's detail |
|---|---|
| Users | Everyone (public) |
| Release | First |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page, with no new actions.

| Role | Can do | Notes |
|---|---|---|
| Visitor, Customer, Vendor, staff | View the list and map, filter, open a vendor | Read only |

Visibility: only approved vendors with an active offer for the chosen plan, and only open branches. The page never shows earnings, plan sales, customer data or a vendor's other plan choices.

Notifications: none.

## 2. Flow

1. The visitor opens `/membership/vendors`. A plan chip row (all plans, or `?plan=`) and the visitor's city (`useVisitorLocation`) are the starting filters.
2. The results band is the shared listing: toolbar (Filters, List and Map, Sort), filter panel, 12 cards per page, **Show more**.
3. Each card shows vendor name, branch area, distance (when location is known), the services covered and a link to the vendor's page.
4. Filters: plan, location, distance, service, vendor. All state is in the URL.
5. With no results the page shows an empty message and suggests another city or plan.
6. A signed-in holder opening from a unit sees the plan preselected and the unit's covered service filtered.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Eligible vendors and branches | GET | `/api/v1/membership/vendors` (new, public) |
| Facets (counts per vendor, service, distance bucket) | GET | `/api/v1/membership/vendors/facets` (new, public) |

Behaviour:
- Query: `plan` (slug), `city`, `serviceKey`, `vendorIds`, `radiusKm` with `latitude` and `longitude`, `sort` (`distance|name|newest`), `page`, `limit`.
- Returns only vendors with participation `APPROVED`, an enabled offer for the plan, and open branches. Suspended and rejected vendors never appear.
- With coordinates, results are ranked in memory as the deal and therapist lists are.
- Responses are cacheable for a short time (config value). Zod `.strict()` on the query. Registered in `src/openapi/registry.ts`.
- Paging returns `meta.total`.

## 4. Data

Reads `MembershipVendorParticipation`, `MembershipOffer`, `MembershipPlan`, and the existing vendor, branch and service data. Writes nothing.

Validation (API): `plan` is a valid slug of an active plan. Coordinates both present or both absent. `radiusKm` within the existing range.

Sensitive: no customer data, no earnings. Branch address is already public on the catalog.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| `listing/` (`ListingBody`, `useListingParams`, `useListingFacets`), `usePagedList` | Built for deals, products, therapists | Add a membership vendor kind, or a thin listing config |
| `FilterPanel`, `CheckboxFacet`, `ChipNav`, `ViewSwitch`, `LoadMore`, `SidebarLayout` | None | Reuse |
| `DealMap` and `useVisitorLocation` | Markers show deal prices | Marker label variant for a vendor (no price) |
| `deal-ranking.ts` / `therapist-ranking.ts` | No vendor ranking | Add a small `membership-vendor-ranking` or reuse the distance helper |
| Public catalog routes | No membership vendor route | Add `/membership/vendors` in `PublicLayout`, prerender the base route |
| `content.json` | No finder text | Add to the existing `apps/msd/src/content.json`, `content.meta` for SEO |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| No vendors found | "No vendors accept this plan here yet. Try another city or plan." |
| Plan not found | "Membership plan not found." |
| Vendors failed to load | "Couldn't load vendors. Try again." with Retry |
| Location blocked | "Turn on location to sort by distance, or choose a city." |

## 6. Rules

Must:
1. Show only approved vendors with an enabled offer and open branches.
2. All view state in the URL (`plan`, `city`, `radius`, `vendor`, `service`, `sort`, `view`).
3. Prerender the base route with title, description and structured data. Filtered URLs are `noindex` or canonical to the base.
4. Colour through M3 roles only. No hex values.
5. Mobile first, WCAG 2.2 AA. The map has a list alternative.
6. All text from the existing `apps/msd/src/content.json`.

Must not:
1. Show a suspended, rejected or unapproved vendor.
2. Show earnings, sales counts, customer data or ratings.
3. Ask for location before the visitor chooses to.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A visitor opens `/membership/vendors?plan=gold-session` | Sees approved vendors accepting that plan |
| 2 | The visitor switches to Map | Markers show vendors, with a list alternative |
| 3 | A vendor is suspended | It disappears from the list |
| 4 | A vendor turns the plan off | It disappears for that plan |
| 5 | The visitor filters by distance with location on | Results are within the radius and ranked by distance |
| 6 | No vendor matches | The empty message with a suggestion |
| 7 | The filters change | The URL changes and a reload keeps them |
| 8 | A crawler reads the base route | Prerendered HTML with title and description |
| 9 | A holder opens it from a unit | The plan and service are preselected |
| 10 | The page opens at 360 px, keyboard only | Every control works |
| 11 | A hex colour search in the page's CSS | None found |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Is the finder one page for all plans with a plan filter (this spec), or one per plan? | 2026-12-21 |
| 2 | Should the finder also appear as a section on the existing deal and category pages ("Included with membership"), tied to page question 2? | 2026-12-21 |
| 3 | Does the vendor card link to an existing vendor page, or is there none yet? | 2026-12-21 |
| 4 | Therapists in scope (see vendor-plan-offers question 3)? | 2026-12-21 |

Claude recommendations (not requirements until accepted):
1. Reuse the shared listing so behaviour matches deals and therapists.
2. Add `ItemList` JSON-LD for the base route only.
3. Show the count of open branches per vendor on the card.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-21 | First spec. Public finder reusing the shared listing, approved vendors only, URL state, vendor facets API, 11 acceptance rows, 4 open questions |
