---
feature: Plan catalog and compare
slug: plan-catalog
page: Membership (../membership.md, v1.4.0)
status: Specified
version: 1.1.0
updated: 2026-12-24
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Plan catalog and compare

A public page where anyone can see the Diamond, Gold and Silver membership plans, compare them side by side, and start a purchase. It shows one model at a time, Coupon or Session, with a switch. Every price, quantity, validity and benefit is read from the API. Nothing is written into the page. The page is read only. The purchase itself belongs to [membership-purchase](../membership-purchase/membership-purchase.md).

| Where | `/membership` (catalog and compare, model in the URL as `?model=`), `/membership/:planSlug` (plan detail). Linked from the My Account menu |
|---|---|
| Users | Everyone (public). A signed-in customer also sees a note when they already hold an active plan |
| Release | First. All 7 flow steps |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page, with no new actions.

| Role | Can do | Notes |
|---|---|---|
| Visitor (not signed in) | View plans, compare, open plan detail | Buy now sends to `/sign-in?redirect=<url>`. Sign-in is needed only when the visitor goes on to buy |
| Customer | Same, plus Buy now | Buying is feature 2. An active membership does not block another purchase |
| Vendor | View plans | Own offers are managed in feature 5 |
| Marketing | View. Plan copy and promotion are edited in feature 10 | No sales counts here |
| Super Admin, Admin, Sales, Support | View | Plans are created, edited and switched off in feature 10. No draft preview here |

Visibility: only plans that are active and inside their sales window are shown and can be bought. Draft, switched-off and out-of-window plans never appear. No customer data is shown here.

Notifications: none.

## 2. Flow

1. The visitor opens `/membership`. The page shows an intro, a model switch (Coupon, Session) and one card per tier (Diamond, Gold, Silver) for the chosen model. The default model is a `membership-config` value (Coupon at launch). The chosen model is in the URL (`?model=session`), so refresh, back and share keep it.
2. Each card shows the tier name, plan name, price, validity, a short benefit summary and two actions: View details and Buy now.
3. Below the cards, a **comparison table** lists the three tiers of the chosen model in columns. It compares only inside the chosen model and never mixes Coupon and Session. Rows: price, validity, what it includes (Coupon: services and quantities. Session: number of sessions and any service limit), and how many vendors accept it.
4. The visitor opens `/membership/:planSlug` for the full benefit list, how it works (buy once, pay the platform, walk in, show the QR, get served), where it can be used (link to [eligible-vendors](../eligible-vendors/eligible-vendors.md)) and the terms.
5. **Buy now:** a signed-in customer goes to `/membership/:planSlug/checkout` ([membership-purchase](../membership-purchase/membership-purchase.md)). A visitor goes to `/sign-in?redirect=/membership/:planSlug/checkout`. Buy now shows only for an active plan inside its sales window.
6. If the signed-in customer already holds an active membership of the same plan, the page shows a short note: an active membership does not stop another purchase. Buy now stays available, and every purchase creates a new, separate membership (page open question 1, decided for the first release). If the check fails, the note is hidden and Buy now still works.
7. With no active plans, the page shows an empty message and no cards.

States: loading (skeleton), offline, load error (with Retry), empty, and not found (404). Details in section 5.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| List active plans (optional `tier`, `model`) | GET | `/api/v1/membership/plans` |
| One plan by slug, with benefits | GET | `/api/v1/membership/plans/:slug` |
| Signed-in customer's active plan ids, for the note in flow step 6 | GET | `/api/v1/membership/me` ([my-membership](../my-membership/my-membership.md)) |

All three are inside the page's API contract.

Behaviour:
- Both plan endpoints are public, with no token needed, and return only active plans inside their sales window.
- The response carries the plan, its tier and model, price (paise), validity (days), benefits and a count of approved vendors accepting it. It never carries sales counts, internal notes or vendor data.
- Unknown, inactive or out-of-window slug returns 404.
- The list is ordered Diamond, Gold, Silver by the plan's display order, not by name.
- `GET /membership/me` needs a signed-in customer and is called only when signed in. If it fails, the note is hidden and Buy now stays. The failure never blocks the public catalog.
- On a temporary network or server error the page shows Retry. There is no unlimited automatic retry.
- Responses are cacheable for a short time. The value is a `membership-config` value.
- Zod `.strict()` on the query. Registered in `src/openapi/registry.ts`.
- The page is prerendered at build time for SEO, with client hydration. It uses `usePrerenderedData`.
- The canonical URL follows the chosen model (for example `/membership` for the default model and `/membership?model=session` for the other).

## 4. Data

This feature adds no table or field. It only reads what the page defines. Plans are seeded until feature 10 ships.

| Field | Required | Rule |
|---|---|---|
| Tier | Yes | Diamond, Gold or Silver only |
| Model | Yes | Coupon or Session |
| Plan name, slug | Yes | Slug unique, URL safe |
| Price | Yes | Paise from the API. Shown in rupees with the existing price formatter. Never calculated in the page |
| Validity | Yes | Days from the API. Shown as days, months or years by the formatter |
| Benefits | Yes | Coupon: service plus quantity. Session: session count plus optional service limit |
| Short and long description, promotion label, terms | No | Edited by Super Admin, Admin and Marketing (feature 10) |
| Sales window, visibility, display order | Yes | Plan data in the database, read through the API |
| Vendor count | Derived | Approved vendors offering the plan |

Config (`membership-config`): the default model and the response cache time.

Tables: `MembershipPlan`, `MembershipPlanBenefit` (new, read here), `MembershipVendorParticipation` (new, read for the vendor count).

Validation (Both = app + API, API = server only):
- `tier` and `model` query values must be valid enum values (API)
- `slug` must match the slug pattern (API)
- Only active plans in their sales window are returned (API)
- The `model` URL value is checked in the app. An unknown value falls back to the default model (app)

Sensitive: none. The page is public.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| `PageSection`, `SectionHead`, `CardGrid`, `ChipNav` | None | Reuse for layout, intro and the model switch |
| `sky-feature-card`, `sky-tile-card`, `sky-badge`, `md-filled-button` (`shared-ui`) | None | Reuse for the plan cards and Buy action |
| `DurationPackageSelector`, `RadioCardGroup` | Not a plan comparison | Not used here |
| No comparison table component | Gap | Add an app-level `PlanComparison` component in `apps/msd/src/app/components/`, with token-only CSS and tests. Not in `shared-ui`, which stays app-neutral |
| `api/catalog.ts` public client pattern | No plan calls | Add `api/membership.ts` with plan calls |
| `apps/msd/src/content.json` (existing file) | Hardcoded text on the page: headings, labels, buttons, empty and error messages, how-it-works steps | Put every text in the existing `content.json`. Do not create a new content JSON file for membership. Reuse existing keys and wording where they fit (for example `validation`, `notFound`), and add only the missing strings to that same file, following its one-key-per-page pattern. The SEO title and description go under the existing `content.meta` |
| `prerender/routes.ts`, `app/seo/` | No membership routes | Add `/membership`, `/membership?model=` and the plan routes |
| `routes.tsx` public layout | No route | Add the two public routes in `PublicLayout` |
| `my-account-layout.tsx` `NAV_ITEMS` | No entry | Add a Membership item that links to `/membership` for now. Feature 3 changes it to My Membership. This is the only entry point in this feature |
| `MembershipPlan` tables, plan seed | Not present | Seed plans until feature 10 ships. No value is invented. The seed waits for the business (open question 1) |

Reuse across projects: No. The page stays in msd. Plan content, sales window, visibility and display order come from the database and API, never from code.

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Offline | Page message: "You're offline. Try again when you're back online." |
| Plan not found, inactive or not on sale | "Membership plan not found." with a link back to `/membership`. No Buy now |
| Plans failed to load | "Couldn't load membership plans. Try again." with Retry |
| No active plans | "Membership plans are coming soon." |
| Already holds this plan | A short note. Buy now stays. See flow step 6 |
| Existing-membership check failed | No message. The note is hidden and Buy now stays |

## 6. Rules

Must:
1. Show Diamond, Gold and Silver for both models, in that order, one model at a time with a switch.
2. Take the default model from `membership-config`, not from code. Put the chosen model in the URL and the canonical URL.
3. Read every price, validity, benefit, sales window and display order from the API. No amount or quantity in the page or in `content.json`. Use only approved business data. Do not invent or calculate prices, validity or benefits.
4. A comparison table for the chosen model with the same rows for every tier. Coupon plans compare with Coupon plans and Session plans with Session plans.
5. A public, indexable, prerendered page with a title, description and structured data per page. A plan page has one `<h1>` and a canonical URL. The catalog needs no sign-in. Sign-in is needed only when a visitor goes on to buy.
6. Show Buy now only for an active plan inside its sales window. It goes to checkout for a signed-in customer and to sign-in with a redirect for a visitor.
7. An active membership must not stop a customer from buying another one. Show a short note.
8. Handle loading, offline, API error, empty and 404 states. Retry for recoverable load failures. A link back to the catalog from the 404 state.
9. Colour through M3 roles only (60/30/10), no hex values. Tier accents use theme roles.
10. Mobile first, WCAG 2.2 AA. The comparison table scrolls or stacks at 360 px and works by keyboard.
11. All text from the existing `apps/msd/src/content.json`. No new content JSON file, and no text written in the component.

Must not:
1. Hard-coded prices, counts or validity.
2. Showing a draft, switched-off or out-of-window plan, or Buy now on an unavailable plan.
3. Showing ratings or reviews (no review system exists).
4. Showing vendor earnings, sales counts or customer data. No customer contact details or cross-side amounts.
5. Starting a purchase on this page, or any new purchase, order, payment or voucher flow. No duplicate membership, order, payment, vendor or voucher system.
6. A cart, or any link to the existing deal or product cart.
7. A fourth tier, or a tier name other than Diamond, Gold and Silver.
8. Appointment-slot booking, transfer or sharing of a membership.
9. Paying the vendor at purchase, or any non-online payment method.
10. Trusting an id from the browser for access or purchase eligibility.
11. Deleting or losing unused expired membership value.
12. Mixing Coupon and Session in one comparison table.

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | A visitor opens `/membership` | Sees Diamond, Gold and Silver cards for the default model (from config), in that order, with price and validity from the API |
| 2 | The visitor switches the model to Session | The URL becomes `/membership?model=session`. Cards and the comparison table show the Session plans only |
| 3 | The visitor opens `/membership?model=session` directly or refreshes | The Session plans show. The canonical URL matches the model |
| 4 | The visitor opens the comparison table | One column per tier, the same rows in each, values from the API, one model only |
| 5 | The visitor opens `/membership/:planSlug` for an active plan | Sees benefits, how it works, where it can be used and the terms |
| 6 | The visitor opens a slug for an inactive, switched-off or out-of-window plan | 404 "Membership plan not found." with a link to `/membership`. No Buy now |
| 7 | A visitor taps Buy now | Goes to `/sign-in?redirect=/membership/:planSlug/checkout` |
| 8 | A signed-in customer taps Buy now | Goes to `/membership/:planSlug/checkout` |
| 9 | A signed-in customer already holds this plan | A short note says it does not stop another purchase. Buy now stays available |
| 10 | `GET /membership/me` fails | The note is hidden, Buy now stays, the catalog loads |
| 11 | There are no active plans | "Membership plans are coming soon." and no cards |
| 12 | The plans API fails | "Couldn't load membership plans. Try again." with Retry. No endless automatic retry |
| 13 | The device is offline | The page's offline message shows |
| 14 | A plan's price or sales window changes in the database | The page shows the new value or hides the plan, with no code change |
| 15 | The page source is read by a crawler | Prerendered HTML with title, description and structured data |
| 16 | The page opens at 360 px, keyboard only | Every control works and the table is readable |
| 17 | Any hex colour search in the page's CSS | None found |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Real plan values (prices, counts, validity) and what differs between the tiers. None are assumed here, so the seed and the comparison rows wait for the business | 2026-12-17 |
| 2 | Which tier accent roles (primary, secondary, tertiary) do Diamond, Gold and Silver use? | 2026-12-17 |
| 3 | Header, footer and home entry points (page open question 2). Only the My Account menu is decided | 2026-12-17 |

Answered 2026-12-24: renewal or stacking for a customer who already holds the plan (Buy stays, every purchase is a new membership), the default model (Coupon, a config value, with a switch), and comparison only inside one model.

Claude recommendations (not requirements until accepted):
1. Add JSON-LD `ItemList` for the plans, and `Offer` data on each plan page, from the same API values.
2. Add an FAQ block (expiry, transfer, where to use) from `content.json`, with `FAQPage` structured data.
3. Add an "Included with membership" badge on eligible deals after the entry points are decided.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-17 | First spec. Public catalog and plan detail, model switch, comparison table, Buy now handoff to feature 2, plan API, reuse and gaps, 14 acceptance rows, 6 open questions |
| 1.0.1 | 2026-12-17 | Section 4 and rule 8: all hardcoded text goes in the existing `apps/msd/src/content.json`, with no new content JSON file for membership |
| 1.1.0 | 2026-12-24 | Specified from guided questions. Buy stays for holders with a note, model in the URL with a canonical, default model from config, comparison inside one model, `/membership/me` failure never blocks the catalog, Retry and 404 link, expanded must and must not lists, 17 acceptance rows, 3 open questions |
