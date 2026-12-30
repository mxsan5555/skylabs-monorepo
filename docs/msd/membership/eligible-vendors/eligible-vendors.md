---
feature: Eligible offers, vendors and branches finder
slug: eligible-vendors
page: Membership (../membership.md)
status: Draft
version: 2.0.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Eligible offers, vendors and branches finder

A public page where anyone, and above all a membership holder, finds the **live offers** under a membership plan, with the vendors and branches that serve them, by city or distance. A holder can pick an offer here and go on to use a coupon or session at it.

| | |
|---|---|
| Where | `/membership/vendors?plan=&city=`. Linked from plan detail ("Where it can be used"), My Membership and a unit's detail |
| Users | Everyone (public) |
| Release | First |

## 1. Roles and visibility

Same as the page, no new actions. Role definitions: `docs/msd/PLANNING.md` §1.1.

- Visitor, Customer, Vendor and staff can view the list and map, filter and open a vendor. Read only.
- **Only live offers appear**. An offer is live when it is APPROVED, switched on, its deal is active, its branch is open, the vendor is approved and the plan is active (rule in [vendor-plan-offers](../vendor-plan-offers/vendor-plan-offers.md) §2). Draft, pending, rejected and suspended offers never appear, and no review status or reason is ever returned.
- Never earnings, plan sales, customer data, or a vendor's pending or rejected offers. No Diamond, Gold or Silver label on a vendor: the tier belongs to the plan being browsed.
- No notifications.


## 2. Flow

1. The visitor opens `/membership/vendors`. A plan chip row (all plans, or `?plan=`) and the visitor's city (`useVisitorLocation`) are the starting filters.
2. The results band is the shared listing: toolbar (Filters, List and Map, Sort), filter panel, 12 cards per page, **Show more**.
3. Each card shows vendor name, branch area, distance (when location is known), and the live offer: deal title and covered service, with a link to the vendor's page. A vendor with several live offers under the chosen plan shows them on one card.
4. Filters: plan, location, distance, service, vendor. All state is in the URL.
5. A signed-in holder with an available unit of the chosen plan sees **Use this offer**, which goes to My Membership with the offer preselected. A holder of another tier sees the card but not that action, and a visitor sees a sign-in prompt.
6. A signed-in holder opening from a unit sees the plan preselected and the unit's covered service filtered.
7. **No results:** the page shows an empty message and suggests another city or plan. A holder's units stay valid in any city and are not refunded automatically.

**Higher and lower tiers:** the finder lists only offers of the plan being browsed. A Diamond holder does not see Silver or Gold offers as usable.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Live offers with their vendors and branches | GET | `/api/v1/membership/vendors` (new, public) |
| Facets (counts per vendor, service, distance bucket) | GET | `/api/v1/membership/vendors/facets` (new, public) |

- Query: `plan` (slug), `city`, `serviceKey`, `vendorIds`, `radiusKm` with `latitude` and `longitude`, `sort` (`distance|name|newest`), `page`, `limit`.
- Returns only vendors whose participation is `APPROVED` with at least one **live** offer for the plan, and only that offer's open branches. Suspended and rejected vendors never appear. The offer filter is
- The response carries the offer title, covered service, vendor and branch details. Never review status, reason, earnings or customer data.
- With coordinates, results are ranked in memory as the deal and therapist lists are.
- Responses are cacheable for a short time (config value). Because an offer can be suspended at any moment, the scan re-checks it and never trusts a cached list.
- Zod `.strict()` on the query. Registered in `src/openapi/registry.ts`. Paging returns `meta.total`.

## 4. Data

Reads `MembershipVendorParticipation`, `MembershipOffer`, `MembershipPlan`, and existing vendor, branch, deal and service data. Writes nothing.

- Validation (API): `plan` is a valid slug of an active plan. Coordinates both present or both absent. `radiusKm` within the existing range.
- Sensitive: no customer data, no earnings, no review reasons. Branch address is already public on the catalog.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `listing/` (`ListingBody`, `useListingParams`, `useListingFacets`), `usePagedList` | Built for deals, products, therapists | Add a membership offer kind, or a thin listing config |
| `FilterPanel`, `CheckboxFacet`, `ChipNav`, `ViewSwitch`, `LoadMore`, `SidebarLayout` | None | Reuse |
| `DealMap`, `useVisitorLocation` | Markers show deal prices | Marker label variant for a vendor, no price |
| `deal-ranking.ts` / `therapist-ranking.ts` | No vendor ranking | Add a small `membership-vendor-ranking` or reuse the distance helper |
| Public catalog routes | No membership vendor route | Add `/membership/vendors` in `PublicLayout`, prerender the base route |
| `content.json` | No finder text | Add to the existing file, `content.meta` for SEO |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| No offers found | "No vendors accept this plan here yet. Try another city or plan." |
| Plan not found | "Membership plan not found." |
| Offers failed to load | "Couldn't load vendors. Try again." with Retry |
| Location blocked | "Turn on location to sort by distance, or choose a city." |

## 6. Rules

Must:
1. Show only vendors with a live offer for the plan, and only that offer's open branches. (was: approved vendors with an enabled offer)
2. Keep all view state in the URL (`plan`, `city`, `radius`, `vendor`, `service`, `sort`, `view`).
3. Prerender the base route with title, description and structured data. Filtered URLs are `noindex` or canonical to the base.
4. M3 roles only, no hex values.
5. Mobile first, WCAG 2.2 AA. The map has a list alternative.
6. All text from the existing `content.json`.

Must not:
1. Show a suspended, rejected or unapproved vendor.
2. Show a draft, pending, rejected or suspended offer, or its reason.
3. Show earnings, sales counts, customer data or ratings.
4. Ask for location before the visitor chooses to.
5. Label a vendor Diamond, Gold or Silver.

## 7. Acceptance criteria

All derived. Rows 1 to 11 keep the earlier draft. Rows 12 onward are

| # | Given / When | Then |
|---|---|---|
| 1 | A visitor opens `/membership/vendors?plan=gold-session` | Vendors with a live offer for that plan |
| 2 | Switches to Map | Markers show vendors, with a list alternative |
| 3 | A vendor is suspended | It disappears from the list |
| 4 | A vendor turns the plan's offers off | It disappears for that plan |
| 5 | Filters by distance with location on | Results within the radius, ranked by distance |
| 6 | No vendor matches | The empty message with a suggestion |
| 7 | Filters change | The URL changes and a reload keeps them |
| 8 | A crawler reads the base route | Prerendered HTML with title and description |
| 9 | A holder opens it from a unit | Plan and service preselected |
| 10 | 360 px, keyboard only | Every control works |
| 11 | A hex colour search in the CSS | None found |
| 12 | An offer is PENDING_REVIEW, REJECTED, SUSPENDED or DRAFT | It does not appear, and the response has no status or reason |
| 13 | Admin approves a pending offer | It appears for its plan only |
| 14 | A vendor has live Silver and pending Diamond offers | Appears under Silver, not under Diamond |
| 15 | A holder of Silver browses Gold | Sees Gold offers as information, with no Use action |
| 16 | A holder taps Use this offer | My Membership opens with the offer preselected |
| 17 | An offer is suspended after the list was cached | The scan still refuses it |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 2.0.0 | 2026-12-30 | The finder lists live offers only, never pending, rejected or suspended ones. Use this offer action, no vendor tier label, no-results handling |
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-21 | First spec: public finder reusing the shared listing, approved vendors only, URL state, vendor facets API |
