---
feature: Plan catalog and compare
slug: plan-catalog
page: Membership (../membership.md)
status: Specified
version: 1.2.0
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Plan catalog and compare

A public, read-only page where anyone sees the Diamond, Gold and Silver plans, compares them, and starts a purchase. It shows one model at a time (Coupon or Session) with a switch. Every price, quantity, validity and benefit comes from the API. The purchase itself is [membership-purchase](../membership-purchase/membership-purchase.md).

| | |
|---|---|
| Where | `/membership` (catalog and compare, model in the URL as `?model=`), `/membership/:planSlug` (plan detail). Linked from the My Account menu |
| Users | Everyone (public). A signed-in customer also sees a note when they already hold an active plan |
| Release | First |

## 1. Roles and visibility

Same as the page, no new actions. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Visitor | View plans, compare, open plan detail | Buy now goes to `/sign-in?redirect=<url>`. Sign-in is needed only to buy |
| Customer | Same, plus Buy now | Buying is feature 2. An active membership does not block another purchase |
| Vendor | View plans | Own offers are managed in feature 5 |
| Marketing | View | Plan copy and promotion are edited in feature 10. No sales counts here |
| Super Admin, Admin, Sales, Support | View | Plans are managed in feature 10. No draft preview here |

- Only plans that are active and inside their sales window are shown and can be bought. Draft, switched-off and out-of-window plans never appear.
- No customer data is shown. No notifications.

## 2. Flow

1. The visitor opens `/membership`: an intro, a model switch (Coupon, Session) and one card per tier for the chosen model. The default model is a `membership-config` value (Coupon at launch). The model is in the URL (`?model=session`), so refresh, back and share keep it.
2. Each card shows tier name, plan name, price, validity, a short benefit summary, and two actions: View details and Buy now.
3. Below the cards a **comparison table** lists the three tiers of the chosen model in columns. It never mixes Coupon and Session. Rows: price, validity, what it includes (Coupon: services and quantities. Session: number of sessions and any service limit), and how many vendors accept it.
4. `/membership/:planSlug` shows the full benefit list, how it works (buy once, pay the platform, walk in, show the QR, get served), where it can be used (link to [eligible-vendors](../eligible-vendors/eligible-vendors.md)) and the terms.
5. **Buy now** (only for an active plan inside its sales window): a signed-in customer goes to `/membership/:planSlug/checkout`. A visitor goes to `/sign-in?redirect=/membership/:planSlug/checkout`.
6. If the signed-in customer already holds an active membership of the same plan, a short note says this does not stop another purchase. Buy now stays, and every purchase creates a new, separate membership. If the check fails, the note is hidden and Buy now still works.
7. With no active plans, an empty message shows and no cards.

States: loading (skeleton), offline, load error (with Retry), empty, not found (404).

## 3. API

| Purpose | Method | Path |
|---|---|---|
| List active plans (optional `tier`, `model`) | GET | `/api/v1/membership/plans` |
| One plan by slug, with benefits | GET | `/api/v1/membership/plans/:slug` |
| Signed-in customer's active plan ids, for the note in flow step 6 | GET | `/api/v1/membership/me` ([my-membership](../my-membership/my-membership.md)) |

All three are inside the page's API contract.

- Both plan endpoints are public and return only active plans inside their sales window. An unknown, inactive or out-of-window slug returns 404.
- A response carries plan, tier, model, price (paise), validity (days), benefits and the count of approved vendors accepting it. Never sales counts, internal notes or vendor data.
- The list is ordered Diamond, Gold, Silver by the plan's display order, not by name.
- `GET /membership/me` is called only when signed in. If it fails, the note is hidden and Buy now stays. It never blocks the public catalog.
- On a temporary network or server error the page shows Retry. No unlimited automatic retry.
- Responses are cacheable for a short time (a `membership-config` value).
- Zod `.strict()` on the query. Registered in `src/openapi/registry.ts`.
- The page is prerendered at build time with client hydration (`usePrerenderedData`). The canonical URL follows the model (`/membership` for the default, `/membership?model=session` for the other).

## 4. Data

No new table or field. It only reads what the page defines. Plans are seeded until feature 10 ships.

| Field | Required | Rule |
|---|---|---|
| Tier | Yes | Diamond, Gold or Silver only |
| Model | Yes | Coupon or Session |
| Plan name, slug | Yes | Slug unique, URL safe |
| Price | Yes | Paise from the API, shown in rupees by the existing formatter. Never calculated in the page |
| Validity | Yes | Days from the API, shown as days, months or years by the formatter |
| Benefits | Yes | Coupon: service plus quantity. Session: session count plus optional service limit |
| Short and long description, promotion label, terms | No | Edited by Super Admin, Admin and Marketing (feature 10) |
| Sales window, visibility, display order | Yes | Plan data, read through the API |
| Vendor count | Derived | Approved vendors offering the plan. vendors with at least one live offer under the plan, never counting pending, rejected or suspended offers |

- Config (`membership-config`): the default model and the response cache time.
- Tables read: `MembershipPlan`, `MembershipPlanBenefit`, `MembershipVendorParticipation` (for the vendor count).
- Validation (API unless noted): `tier` and `model` are valid enum values. `slug` matches the slug pattern. Only active, in-window plans are returned. An unknown `model` URL value falls back to the default model (app).
- Sensitive: none, the page is public.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `PageSection`, `SectionHead`, `CardGrid`, `ChipNav` | None | Reuse for layout, intro and model switch |
| `sky-feature-card`, `sky-tile-card`, `sky-badge`, `md-filled-button` | None | Reuse for plan cards and Buy action |
| `DurationPackageSelector`, `RadioCardGroup` | Not a plan comparison | Not used |
| Comparison table | No component | Add app-level `PlanComparison` in `apps/msd/src/app/components/` (token-only CSS, tests). Not in `shared-ui` |
| `api/catalog.ts` client pattern | No plan calls | Add `api/membership.ts` |
| `apps/msd/src/content.json` | No membership text | Add every text (headings, labels, buttons, empty and error messages, how-it-works steps) to the existing file, one key per page. No new content JSON. SEO title and description under `content.meta` |
| `prerender/routes.ts`, `app/seo/` | No membership routes | Add `/membership`, `/membership?model=` and plan routes |
| `routes.tsx` | No route | Add the two public routes in `PublicLayout` |
| `my-account-layout.tsx` `NAV_ITEMS` | No entry | Add a Membership item linking to `/membership` for now. Feature 3 changes it to My Membership. This is the only entry point here |
| Plan tables, seed | Not present | Seed plans until feature 10. No value is invented. The seed waits for the business (open 1) |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Plan not found, inactive or not on sale | "Membership plan not found." with a link back to `/membership`. No Buy now |
| Plans failed to load | "Couldn't load membership plans. Try again." with Retry |
| No active plans | "Membership plans are coming soon." |
| Already holds this plan | A short note. Buy now stays (flow step 6) |
| Existing-membership check failed | No message. Note hidden, Buy now stays |

## 6. Rules

Must:
1. Show Diamond, Gold and Silver for both models, in that order, one model at a time with a switch.
2. Take the default model from `membership-config`. Put the chosen model in the URL and canonical URL.
3. Read every price, validity, benefit, sales window and display order from the API. No amount or quantity in the page or `content.json`. Do not invent or calculate values.
4. Compare inside one model only, with the same rows for every tier.
5. Public, indexable, prerendered: title, description and structured data per page. A plan page has one `<h1>` and a canonical URL. Sign-in only when buying.
6. Show Buy now only for an active plan inside its sales window.
7. Handle loading, offline, API error, empty and 404, with Retry for recoverable failures and a link back to the catalog from 404.
8. M3 roles only (60/30/10), no hex values. Tier accents use theme roles.
9. Mobile first, WCAG 2.2 AA. The table scrolls or stacks at 360 px and works by keyboard.
10. All text from the existing `content.json`.

Must not:
1. Hard-code prices, counts or validity.
2. Show a draft, switched-off or out-of-window plan, or Buy now on one.
3. Show ratings or reviews (no review system exists).
4. Show vendor earnings, sales counts, customer data, or cross-side amounts.
5. Start a purchase here, or add any order, payment, voucher or duplicate membership system.
6. Use a cart or link to the deal or product cart.
7. Add a fourth tier or other tier names.
8. Appointment slots, transfer or sharing, paying the vendor at purchase, non-online payment.
9. Trust a browser id for access or purchase eligibility.
10. Delete or lose unused expired value.
11. Mix Coupon and Session in one comparison table.

## 7. Acceptance criteria

All derived.

| # | Given / When | Then |
|---|---|---|
| 1 | A visitor opens `/membership` | Diamond, Gold, Silver cards for the default model, in order, price and validity from the API |
| 2 | The visitor switches to Session | URL becomes `/membership?model=session`. Cards and table show Session plans only |
| 3 | The visitor opens or refreshes `?model=session` | Session plans show. The canonical URL matches |
| 4 | The comparison table opens | One column per tier, same rows, values from the API, one model |
| 5 | `/membership/:planSlug` for an active plan | Benefits, how it works, where it can be used, terms |
| 6 | A slug for an inactive, switched-off or out-of-window plan | 404 "Membership plan not found." with link to `/membership`. No Buy now |
| 7 | A visitor taps Buy now | `/sign-in?redirect=/membership/:planSlug/checkout` |
| 8 | A signed-in customer taps Buy now | `/membership/:planSlug/checkout` |
| 9 | A signed-in customer already holds this plan | A short note. Buy now stays |
| 10 | `GET /membership/me` fails | Note hidden, Buy now stays, catalog loads |
| 11 | No active plans | "Membership plans are coming soon." and no cards |
| 12 | The plans API fails | "Couldn't load membership plans. Try again." with Retry, no endless retry |
| 13 | Offline | The page's offline message |
| 14 | A plan's price or sales window changes in the database | The page shows the new value or hides the plan, no code change |
| 15 | A crawler reads the page | Prerendered HTML with title, description, structured data |
| 16 | 360 px, keyboard only | Every control works, the table is readable. No hex colour in the CSS |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 1.2.0 | 2026-12-30 | tiers are customer benefit levels, vendor count means vendors with a live offer, higher tier does not include lower-tier offers. Earlier rules kept |
| 1.1.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.1.0 | 2026-12-24 | Specified from guided questions: Buy stays for holders with a note, model in URL with canonical, default model from config, comparison in one model, `/membership/me` failure never blocks the catalog, Retry and 404 link, 17 acceptance rows, 3 open questions |
| 1.0.1 | 2026-12-17 | All text goes in the existing `content.json`, no new content file |
| 1.0.0 | 2026-12-17 | First spec: public catalog and detail, model switch, comparison table, Buy now handoff, plan API |
