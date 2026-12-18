---
feature: Plan catalog and compare
slug: plan-catalog
page: Membership (../membership.md, v1.1.0)
status: Draft
version: 1.0.1
updated: 2026-12-17
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Plan catalog and compare

A public page where anyone can see the Diamond, Gold and Silver membership plans, compare them side by side, and start a purchase. It shows both models, Coupon and Session. Every price, quantity and validity is read from the API. Nothing is written into the page.

| Where | `/membership` (catalog and compare), `/membership/:planSlug` (plan detail). Linked from the My Account menu |
|---|---|
| Users | Everyone (public). A signed-in customer also sees a Buy button that continues to checkout |
| Release | First |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page, with no new actions.

| Role | Can do | Notes |
|---|---|---|
| Visitor (not signed in) | View plans, compare, open plan detail | Buy sends to `/sign-in?redirect=<url>` |
| Customer | Same, plus Buy now | Buying is feature 2 |
| Vendor | View plans | Own offers are managed in feature 5 |
| Marketing | View. Plan copy and promotion are edited in feature 10 | Not on this page |
| Super Admin, Admin, Sales, Support | View | Plans are managed in feature 10 |

Visibility: only plans that are active and inside their sales window are shown. Draft, switched-off and expired-window plans never appear. No customer data is shown here.

Notifications: none.

## 2. Flow

1. The visitor opens `/membership`. The page shows an intro, a model switch (Coupon, Session) and one card per tier (Diamond, Gold, Silver) for the chosen model.
2. Each card shows the tier name, plan name, price, validity, a short benefit summary and two actions: View details and Buy now.
3. Below the cards, a **comparison table** lists the three tiers for the chosen model in columns. Rows: price, validity, what it includes (Coupon: services and quantities. Session: number of sessions and any service limit), and how many vendors accept it.
4. The visitor opens `/membership/:planSlug` for the full benefit list, how it works (buy once, pay the platform, walk in, show the QR, get served), where it can be used (link to [eligible-vendors](../eligible-vendors/eligible-vendors.md)) and the terms.
5. **Buy now:** a signed-in customer goes to `/membership/:planSlug/checkout` ([membership-purchase](../membership-purchase/membership-purchase.md)). A visitor goes to `/sign-in?redirect=/membership/:planSlug/checkout`.
6. If the signed-in customer already holds an active membership of the same plan, the page shows a note. What Buy does then is open question 1, tied to the page's old versus new customer question.
7. With no active plans, the page shows an empty message and no cards.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| List active plans (optional `tier`, `model`) | GET | `/api/v1/membership/plans` |
| One plan by slug, with benefits | GET | `/api/v1/membership/plans/:slug` |
| Signed-in customer's active plan ids, for the note in flow step 6 | GET | `/api/v1/membership/me` ([my-membership](../my-membership/my-membership.md)) |

Behaviour:
- Both plan endpoints are public, with no token needed, and return only active plans inside their sales window.
- The response carries the plan, its tier and model, price (paise), validity (days), benefits and a count of approved vendors accepting it. It never carries sales counts, internal notes or vendor data.
- Unknown or inactive slug returns 404.
- The list is ordered Diamond, Gold, Silver by the plan's display order, not by name.
- Responses are cacheable for a short time. The value is a config value.
- Zod `.strict()` on the query. Registered in `src/openapi/registry.ts`.
- The page is prerendered at build time for SEO, with client hydration. It uses `usePrerenderedData`.

## 4. Data

| Field | Required | Rule |
|---|---|---|
| Tier | Yes | Diamond, Gold or Silver only |
| Model | Yes | Coupon or Session |
| Plan name, slug | Yes | Slug unique, URL safe |
| Price | Yes | Paise from the API. Shown in rupees with the existing price formatter |
| Validity | Yes | Days from the API. Shown as days, months or years by the formatter |
| Benefits | Yes | Coupon: service plus quantity. Session: session count plus optional service limit |
| Short and long description, promotion label | No | Edited by Super Admin, Admin and Marketing (feature 10) |
| Vendor count | Derived | Approved vendors offering the plan |

Tables: `MembershipPlan`, `MembershipPlanBenefit` (new, read here), `MembershipVendorParticipation` (new, read for the vendor count).

Validation (Both = app + API, API = server only):
- `tier` and `model` query values must be valid enum values (API)
- `slug` must match the slug pattern (API)
- Only active plans in their sales window are returned (API)

Sensitive: none. The page is public.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| `PageSection`, `SectionHead`, `CardGrid`, `ChipNav` | None | Reuse for layout, intro and the model switch |
| `sky-feature-card`, `sky-tile-card`, `sky-badge`, `md-filled-button` (`shared-ui`) | None | Reuse for the plan cards and Buy action |
| `DurationPackageSelector`, `RadioCardGroup` | Not a plan comparison | Not used here |
| No comparison table component | Gap | Add an app-level `PlanComparison` component in `apps/msd/src/app/components/`, with token-only CSS and tests. Not in `shared-ui`, which stays app-neutral |
| `api/catalog.ts` public client pattern | No plan calls | Add `api/membership.ts` with plan calls |
| `apps/msd/src/content.json` (existing file) | Hardcoded text on the page: headings, labels, buttons, empty and error messages, how-it-works steps, terms | Put every text in the existing `content.json`. Do not create a new content JSON file for membership. Reuse existing keys and wording where they fit (for example `validation`, `notFound`), and add only the missing strings to that same file, following its one-key-per-page pattern. The SEO title and description go under the existing `content.meta` |
| `prerender/routes.ts`, `app/seo/` | No membership routes | Add `/membership` and the plan routes |
| `routes.tsx` public layout | No route | Add the two public routes in `PublicLayout` |
| `my-account-layout.tsx` `NAV_ITEMS` | No entry | Add a Membership item that links to `/membership` for now. Feature 3 changes it to My Membership |
| `MembershipPlan` tables, plan seed | Not present | Seed plans until feature 10 ships. Values come from the business (open question 2) |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Plan not found or not on sale | "Membership plan not found." |
| Plans failed to load | "Couldn't load membership plans. Try again." with Retry |
| No active plans | "Membership plans are coming soon." |
| Already holds this plan | Open question 1 |

## 6. Rules

Must:
1. Show Diamond, Gold and Silver for both models, in that order.
2. Read every price, validity and benefit from the API. No amount or quantity in the page or in `content.json`.
3. A comparison table for the chosen model with the same rows for every tier.
4. A public, indexable, prerendered page with a title, description and structured data per page. A plan page has one `<h1>` and a canonical URL.
5. Buy now goes to checkout for a signed-in customer and to sign-in with a redirect for a visitor.
6. Colour through M3 roles only (60/30/10), no hex values. Tier accents use theme roles.
7. Mobile first, WCAG 2.2 AA. The comparison table scrolls or stacks at 360 px and works by keyboard.
8. All text from the existing `apps/msd/src/content.json`. No new content JSON file, and no text written in the component.

Must not:
1. Hard-coded prices, counts or validity.
2. Showing a draft, switched-off or out-of-window plan.
3. Showing ratings or reviews (no review system exists).
4. Showing vendor earnings, sales counts or customer data.
5. Starting a purchase on this page. Payment is in feature 2.
6. A fourth tier, or a tier name other than Diamond, Gold and Silver.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A visitor opens `/membership` | Sees Diamond, Gold and Silver cards for the default model, in that order, with price and validity from the API |
| 2 | The visitor switches the model to Session | Cards and the comparison table show the Session plans |
| 3 | The visitor opens the comparison table | One column per tier, the same rows in each, values from the API |
| 4 | The visitor opens `/membership/:planSlug` for an active plan | Sees benefits, how it works, where it can be used and the terms |
| 5 | The visitor opens a slug for a draft or switched-off plan | 404 "Membership plan not found." |
| 6 | A visitor taps Buy now | Goes to `/sign-in?redirect=/membership/:planSlug/checkout` |
| 7 | A signed-in customer taps Buy now | Goes to `/membership/:planSlug/checkout` |
| 8 | There are no active plans | "Membership plans are coming soon." and no cards |
| 9 | The API fails | "Couldn't load membership plans. Try again." with Retry |
| 10 | A plan's price changes in the database | The page shows the new price with no code change |
| 11 | The page source is read by a crawler | Prerendered HTML with title, description and structured data |
| 12 | The page opens at 360 px, keyboard only | Every control works and the table is readable |
| 13 | Any hex colour search in the page's CSS | None found |
| 14 | A signed-in customer already holds this plan | The note appears. The Buy behaviour follows open question 1 |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | If the customer already holds an active membership of the same plan, can they buy again (renew or stack), or is Buy replaced by a note? Same open question as the page's old versus new customer rule | 2026-12-17 |
| 2 | Real plan values (prices, counts, validity) and what differs between the tiers. None are assumed here, so the seed and the comparison rows wait for the business | 2026-12-17 |
| 3 | Is the default model on the page Coupon or Session, or are both shown together instead of a switch? | 2026-12-17 |
| 4 | Which tier accent roles (primary, secondary, tertiary) do Diamond, Gold and Silver use? | 2026-12-17 |
| 5 | Does the comparison table also compare across models, or only within one model? | 2026-12-17 |
| 6 | Header, footer and home entry points (page open question 2). Only the My Account menu is decided | 2026-12-17 |

Claude recommendations (not requirements until accepted):
1. Show Session and Coupon together on the catalog with a switch, defaulting to the model that has more active plans.
2. Add JSON-LD `ItemList` for the plans, and `Offer` data on each plan page, from the same API values.
3. Add an FAQ block (expiry, transfer, where to use) from `content.json`, with `FAQPage` structured data.
4. Add a "Included with membership" badge on eligible deals after the entry points are decided.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-17 | First spec. Public catalog and plan detail, model switch, comparison table, Buy now handoff to feature 2, plan API, reuse and gaps, 14 acceptance rows, 6 open questions |
| 1.0.1 | 2026-12-17 | Section 4 and rule 8: all hardcoded text goes in the existing `apps/msd/src/content.json`, with no new content JSON file for membership |
