# CLAUDE.md

Guidance for Claude Code when working in this repository.

> Docs: start at **`docs/README.md`**.
> - **msd:** the eight files in `docs/msd/` (`README`, `PLANNING`, `ARCHITECTURE`, `DATABASE`, `API`,
>   `TASKS`, `TESTING`, `DEPLOYMENT`), with the same module sections in each. Read the app's
>   `README.md` and `PLANNING.md` at the start of a session; tick `TASKS.md` and update the module's
>   sections in the same commit as the work. Never add a new Markdown file there. For every feature,
>   change or bug fix, follow the workflow in `docs/README.md` ("How to work on a feature").
> - **mera-driver:** start at **`docs/mera-driver/README.md`**. It is spec driven: one spec per feature
>   under `docs/mera-driver/<page>/<feature>/`, written with the `/page` and `/feature` commands
>   (templates in `.claude/templates`). Read the feature's spec before changing code, and update the
>   spec (version and changelog) in the same commit as the behaviour change. Amounts and limits live
>   only in `docs/mera-driver/pricing-config/`. Research goes in `docs/mera-driver/research/`,
>   decisions in `docs/mera-driver/decisions/`. Staff use the Angular web portal only. Customers and
>   drivers use the web and the Flutter app.

## Repo State

Nx 22.7.5 monorepo (npm). Two frontend apps, two independent backends, six
shared packages.

- **`apps/msd`** — React 19 + Vite, port **4200**. Business: **massage deals** (public storefront + the full RBAC admin console under `/account/*`). Theme: green (`#007C2B`).
- **`apps/mera-driver`** — Angular 21 (standalone) + Tailwind, port **4400**. Business: **driver booking** (same public + admin-console split as msd). Theme: blue (`#1175BC`).
- **`apps/mera-driver-legacy`** — the archived previous mera-driver Angular app (port **4401**, Nx project `mera-driver-legacy`). Kept buildable for reference; the specs under `docs/mera-driver/` describe it. `apps/mera-driver` is now a fresh Angular 21 project (port 4400) holding only the component showcase page; port features across from the legacy app one feature at a time (read its spec first). Web is Angular only, mobile is Flutter only (`apps/mera-driver-mobile`): see `docs/mera-driver/decisions/2026-12-28-app-set.md`.
- **`apps/msd-api`** — Express + TypeScript + Prisma + PostgreSQL (db `msd`), port **3333**, all routes under `/api/v1`. MSD's own RBAC + business modules: Customers, Members (+ KYC documents, branches, therapists), Products, Deals, Orders, Cart, Wishlist, Payments (Razorpay), Reports, Notifications, CMS (blog, FAQs, pages, site content) and the public storefront catalog are real; only **Inventory** is still a permission-gated stub.
- **`apps/mera-driver-api`** — Express + TypeScript + Prisma + PostgreSQL (db `mera_driver`), port **3334**, routes mounted at root (no `/api/v1` prefix). MeraDriver's own RBAC + business modules: Drivers, Vehicles, Bookings, Trip types, Attendance, Customers and master data are real; **Payments** and **Reports** are still permission-gated stubs (see `docs/mera-driver/research/2026-11-24-api-architecture-audit.md`).
- **`packages/shared-ui`** (`@skylabs-monorepo/shared-ui`) — Material 3 web components (Material Web + LIT), theme, React wrappers, test helpers. Presentational only and **app-neutral**: mera-driver consumes it with a different design and purpose, so only common components live here. App layout pieces (page bands, grids, filter panels) live in each app.
- **`packages/shared-types`** — cross-app RBAC domain types (`Role`, `Permission`, `MenuNode`, `BootstrapResponse`, `ApiEnvelope<T>`, …). Types only, no runtime code, no business data.
- **`packages/shared-permissions`** — pure functions `can()`, `filterMenuByPermissions()`, `permissionKeyFor()`.
- **`packages/shared-menu`** — static menu trees `msd-menu.json` / `mera-driver-menu.json` (id/title/icon/route/permissionKey/parent/children/order) + `getMenuForApp()`.
- **`packages/shared-auth`** — auth core + `/react` (msd) and `/angular` (mera-driver) entry points: `AuthProvider`/`AuthService`, `RequireAuth`/`authGuard`, `RequirePermission`/`permissionGuard`, `PermissionButton`/`HasPermissionDirective`, and the "Login As" preview-token flow.
- **`packages/shared-utils`** — small cross-cutting helpers (date formatting, debounce).

The two apps are **different businesses** with **fully independent** backends —
own routes/controllers/services/Prisma schema/database/env per API, never a
shared table or shared identity DB. RBAC is duplicated **by pattern** (same
Prisma schema template, same `shared-auth`/`shared-permissions` packages),
never by shared data. See `docs/ARCHITECTURE.md`.

## Commands

```bash
# Serve (dev)
npx nx serve msd                      # http://localhost:4200
npx nx run mera-driver:serve          # http://localhost:4400
npx nx serve msd-api                  # http://localhost:3333/api/v1 (docs at /docs)
npx nx serve mera-driver-api          # http://localhost:3334 (docs at /docs)

# Build a project (shared-ui/shared-* build first as dependencies)
npx nx build shared-ui
npx nx build msd
npx nx build mera-driver

# Lint / test / build everything we have, in one go
npx nx run-many -t lint test build --projects=shared-ui,shared-types,shared-permissions,shared-menu,shared-auth,shared-utils,msd,mera-driver,msd-api,mera-driver-api

# Single project targets
npx nx run <project>:lint
npx nx run <project>:test             # vitest (msd, shared-*, msd-api, mera-driver-api) / @angular/build:unit-test (mera-driver)
npx nx affected -t build --base=main
npx nx graph

# Prisma (per API — each owns its own schema/migrations/seed)
npx prisma validate --schema=apps/msd-api/prisma/schema.prisma
npx prisma generate --schema=apps/msd-api/prisma/schema.prisma
npx prisma migrate dev --schema=apps/msd-api/prisma/schema.prisma
# same pattern with apps/mera-driver-api/prisma/schema.prisma
```

If pages render unstyled or an import 500s in dev, it's almost always a **stale
`nx serve`** holding the old config — kill it and reserve fresh, don't assume a code bug.

## shared-ui — the design system

- Register all M3 elements once per app: `import '@skylabs-monorepo/shared-ui';`
- Theme: `import '@skylabs-monorepo/shared-ui/theme.css';` + `applyTheme('light' | 'dark', contrast?)`.
- App-shell / auth layout styles: `@skylabs-monorepo/shared-ui/layout.css` (msd imports it in `main.tsx`; mera-driver lists it in `project.json` build `styles`).
- **React (msd)** uses typed wrappers for `md-*`: `import { FilledButton } from '@skylabs-monorepo/shared-ui/react';`. `sky-*` elements have no wrappers: use raw tags, and write any option whose LIT attribute is kebab-case in that form (`price-first`, `image-alt`, `icon-style`, also as keys in `{...spread}` objects). Server rendering writes `priceFirst` as a `pricefirst` attribute and hydration never sets the property, so a camelCase option is lost on prerendered pages. `apps/msd/src/sky-element-props.test.ts` enforces this; element-valued props (`controlsElement`) and arrays stay camelCase properties.
- **Angular (mera-driver)** uses raw `<md-*>` tags; any component using them needs `schemas: [CUSTOM_ELEMENTS_SCHEMA]`.
- Custom in-house components live in `packages/shared-ui/src/components/` (e.g. `sky-badge`, `sky-card`), written in LIT **without decorators** for cross-framework source compatibility.
- **Card components** (compose M3 web components inside, themed by `--md-sys-color-*`, primitive props → same usage in React/Angular):
  - `sky-product-card` — listing card (image, badge, favorite, rating **stars** via `rating`+`reviews` _or_ a **score badge** via `score`+`score-label`, price/discount, optional `description`); `variant="outlined"` for the bordered look; `price-first` for the offer order (price + one-star rating row, heading, description, eyebrow, location + distance row, slotted actions spanning the card; showcase "Offer card"); with `divided`, a hairline then the member and place on one line each (no description, for services); `badge-color` (`primary|secondary|tertiary|error`) + `badge-tone="tonal"` draw the badge as a theme-role `sky-badge`; `color` (same `m3-surface` vocabulary as the feature card) colours the body, text, accents and slotted buttons (shared `actionRoles`); `layout="horizontal"` for list rows (media left, content right; stacks under 600px of its own width via a container query).
  - `sky-image-card` — full-bleed image with overlay `label` (+ optional `href`, `ratio`).
  - `sky-category-card` — rounded image + `heading`/`subheading` (+ optional `href`).
  - `sky-info-card` — surface card with an illustration (`media` slot) or `icon` + `heading`/`subheading`.
  - Raw `<sky-*-card>` tags in both apps (typed in `apps/msd/src/types/sky-elements.d.ts`).
- **M3 surface components** (`sky-image`, `sky-tile-card`, `sky-feature-card`, `sky-cta-banner`) share one option vocabulary from `components/m3-surface.ts`, every value mapped to an M3 token (no brand values in the components): `color` = `none|surface|surface-high|primary|secondary|tertiary|inverse` (container + on-container + accent roles), `variant` = `filled|outlined|elevated`, `shape` = M3 corner scale `none…extra-large|full`, `icon` + `icon-style` (`filled|tonal|surface|plain`) + `icon-shape`. Linked surfaces use `md-ripple` + `md-focus-ring` (M3 state layer).
  - `sky-image` — framed image/logo (`fit="contain"`, `ratio`) with a placeholder icon when `src` is missing or fails; `href` makes it one link.
  - `sky-tile-card` — icon + headline + text tile (category grids); `href` = whole-tile link; a slotted `headline` holding a link (home category tiles) gets the same hover/press state layer.
  - `sky-feature-card` — icon + headline + text + CTA (`cta-label`/`cta-href`/`cta-icon`, accent-tinted `md-filled-button`) or an `actions` slot (its buttons take the card's accent role too); `layout="horizontal"` for a strip; optional `image`/`image-alt` (leading media, decorative without alt, placeholder if it fails to load) and `cta-color` (`primary|secondary|tertiary|inverse` button role).
  - `sky-cta-banner` — `sky-feature-card` preset to horizontal (stacks under 600px of its own width).
  - All four are raw tags in both apps (typed in `apps/msd/src/types/sky-elements.d.ts`). msd's `useShadowLinkNavigation` (in `AppRoutes`) routes same-origin shadow-DOM `href` clicks through React Router, so these links don't reload the page.
- **Action field** (`sky-action-field`): M3 text field with an attached action button, for any "type, then act" UI (site search, newsletter, coupon, pincode). Options: `icon` (leading), `action-label` → `md-filled-button` / `action-icon` alone → `md-filled-icon-button`, `variant="filled|outlined"`, `shape` (default `full`), `dense` (48dp), `clearable` (+ `clear-label`), `combobox` + `expanded` + `controlsElement`/`activeOption` (ARIA element reflection for a popup listbox in the page), plus native `type`/`name`/`autocomplete`/`enterkeyhint`/`required`/`disabled`. Fires `sky-submit` `{ value }` (trimmed); in React 19 bind it with the `onsky-submit` prop. Put `role="search"` on the host for a search landmark. Used by the msd header and home hero.
- **Skeleton** (`sky-skeleton`): loading placeholder. `variant="text|rectangle|circle"`, `lines` (text), `width`/`height`, `shape`, `animated` (shimmer, off under reduced motion), `elevation="0|1|2|3"` (CSS `box-shadow` from `--sky-elevation-N`, default 0), `label` (makes it a polite `role="status"`; without it the placeholder is `aria-hidden`). Raw tag in React (typed in `apps/msd/src/types/sky-elements.d.ts`), no wrapper.
- **Accordion** (`sky-accordion` + `sky-accordion-item`): expandable card panels with a rotating `md-icon` chevron. Each header is one accessible trigger (`aria-expanded`/`aria-controls`); collapsed bodies are `hidden`. `sky-accordion single` keeps only one item open. Raw `<sky-accordion>`/`<sky-accordion-item>` tags in both apps.
  - All cards are **fluid** (fill their container — wrap them in a responsive grid/flex), support **`align="left|center|right"`**, and are **semantic + accessible by default**: `figure`/`figcaption` (image & category), `article` + `h3`/`p`, `<img alt>`, `href` renders one labelled stretched link, and `aria` on the rating and favorite button.
- Icons: self-hosted Material Symbols Outlined (the `material-symbols` package, imported in `theme/base.css`). Use `<md-icon>name</md-icon>` and `aria-hidden="true"` when decorative.

### Carousel (Swiper Element)

We do **not** wrap carousels in a custom component — Swiper already ships
framework-agnostic web components (`<swiper-container>` / `<swiper-slide>`), and
slide content is app-specific, so a wrapper would add surface for no reuse.

- **Opt-in registration**: `import '@skylabs-monorepo/shared-ui/carousel';` once on a
  page/component that uses a carousel (separate entry so Swiper's bundle isn't in the
  base bundle). Then use raw `<swiper-container>` / `<swiper-slide>` tags.
- **React (msd)**: tags work in JSX; `apps/msd/src/types/swiper-elements.d.ts` types them.
- **Angular (mera-driver)**: the component needs `schemas: [CUSTOM_ELEMENTS_SCHEMA]`.
- **Card carousels clip at `::part(container)`** (Swiper's inner `overflow: hidden`), not the
  host: put room for hover shadows / focus rings in `swiper-container::part(container) { padding }`
  and cancel it with a negative host margin (see `card-rail.css`, `.home-hero__carousel`).
- **Theming is automatic**: `theme/base.css` maps `--swiper-theme-color` to
  `--md-sys-color-primary`, so pagination/scrollbar/arrows match each app's brand.
- **Features are attributes** (`slides-per-view="auto"`, `space-between`, `loop`,
  `pagination`, `pagination-type="fraction"`, `scrollbar`, `centered-slides`, …). For
  object params (custom breakpoints) use `init="false"` + property assignment +
  `el.initialize()`. See the showcase in each app for all 10 demoed features.

## msd storefront (public pages)

Public pages (home, category, explore, ...) are **composition only**: shared-ui components plus the
msd building blocks below. No page-specific CSS files with hardcoded colours, sizes or copy;
copy lives in `apps/msd/src/content.json`. Page-level CSS that still exists (`home.css` for
hero/steps/offers) is legacy and is being migrated. Static pages compose `StaticPage`
(`components/static-page/`); CMS body blocks render through `components/blog-blocks/`.

**Colour split (60/30/10, M3 roles only):** 60 = `surface` (page base); 30 = `surface-container`
bands (`PageSection tone="tint"`) + `secondary-container` fills (category tiles, step markers,
gift card); 10 = `primary`, reserved for actions (buttons, active states, links, prices, focus).
No hex values in app code; brand colour comes from each app's generated M3 theme.

**msd building blocks** (`apps/msd/src/app/components/`, each with token-only CSS + tests):

| Component | Use |
|---|---|
| `PageSection` | Full-bleed band (`tone="surface"` or `"tint"`, `flush`, `stack`) + 1280px / 16px container. Every page section uses it. |
| `SectionHead` | Section header row (h2, or `as="h1"` for a page title), subheading (string or node), See all link, actions. |
| `CardRail` / `CardGrid` | Swiper carousel / responsive grid (272px min columns, `layout="list"` one per row; `above`, `panel` tabpanel, `fallback`). |
| `ChipNav` | Single-select pill row (`md-filter-chip`), or a `<nav>` of real links when items have `href` (category chips); `end` = the result count at the row end. Scrolls sideways on phones. |
| `listing/` | `ListingBody` (toolbar, filter panel, grid or map, load more), `useListingParams` (URL state), `listingCards`, `useListingFacets`: the shared results band of category, `/deals`, `/products`, `/therapists` and explore. |
| `StatusPanel` | Outcome panel for a finished task (order result): `tone` picks an M3 role pair for panel and text plus the icon badge (`success` = primary-container / primary, the brand green; `error` = error-container / error; `neutral` = surface-container), filled and outlined actions recoloured to keep contrast on that container, h1, text, `facts` description list, `actions`, `footer`. `compact` for a notice inside a page (refund, failed payment). |
| `SummaryPanel` | Totals panel beside a list (cart, checkout, order result): surface-container, optional `meta` (text or nodes, e.g. a status badge) and child lines (`PurchaseLineList variant="receipt"`), rows and total as a `dl`, total in primary, note, full-width actions (`inlineActions` for one end-aligned button, the order list); `as="h3"` under a section heading. |
| `QuantityStepper` | Minus / value / plus as one named group (`groupLabel` or `labelledBy`), `min` / `max` guarded in code; cart lines and detail pages. |
| `FormPanel` / `FormPanelSection` | One form step on the page surface (the 60, no card, no corners): h2 + intro, sections and footer split by dividers (optional h3 with icon and an action such as Edit details); the footer holds `footerLead`, `actions` and `note`. Checkout steps. |
| `StepIndicator` | Read-only progress through a short flow (checkout, order page): named `ol`, `aria-current="step"`, check on done steps; `tone="error"` marks the current step in the error role (a cancellation). |
| `RadioCardGroup` | Single choice as cards (payment method): fieldset + legend, raw `md-radio` per option, chosen card on secondary-container. |
| `FormField` (`form-controls`) | One control with its error as an alert; `wide` spans a `.form-grid` row. `renderSelect` takes `selectKey` to remount a dependent list (City by State). |
| `ClampText` | Two-line clamped description with More / Less. |
| `ListingToolbar` | Toolbar row above a listing (`start` / `end` slots). |
| `ChoiceMenu` | Trigger (assist chip or text button) + `md-menu` of single choices (sort). |
| `ViewSwitch` | List / Grid / Map icon-button group (`aria-pressed`). |
| `LoadMore` | Infinite-scroll footer (IntersectionObserver) with a visible "Show more" fallback and status text. |
| `SidebarLayout` | Filter column from 840px; below it a modal left side sheet (portal to `<body>`, rest of the page `inert`, Escape / scrim / close). |
| `FilterPanel` | Your location, Distance, Price, Business, Branches (`sky-accordion` sections), Clear all. |
| `CheckboxFacet` / `PriceRangeField` | Searchable checkbox list with counts / range slider + Min/Max fields. |
| `CityPickerDialog` | City picker (used by the header `CityChip` and the filter panel). |
| `DealMap` | Deal price markers on a map (see Maps below). |
| `OfferCard` | Deal or product as `sky-product-card price-first` (tag, price, two-line title; services: no description, then `divided` member, place and distance; products: two-line description, then the business name; Add to cart, wishlist; whole card opens the detail page). Options: `tag`, `color`, `variant`, `layout`, `slider` (image slider with previous / next buttons and dots via `ProductCardGallery fill`, when the item has 2+ images; default off). Used by the home hero (`color="surface-high" variant="plain"`). |
| `TherapistCard` | Therapist listing card (image slider, member, area, distance, From price; optional actions); helpers `lowestPackagePrice`, `formatDistance`. Home, search, category, therapists, related rails. |
| `detail-page/` | Detail page blocks shared by `/deal/:id` and `/therapist/:id`: `DetailGallery`, `DetailPrice`, `DetailPurchase` (quantity, total, Add to cart, share), `BranchPanels` (location + hours), `DetailNotFound`; with `DurationPackageSelector` for packages. |

Hooks: `usePagedList` (page-by-page lists keyed by the filter set, seeded from prerender),
`useMediaQuery(query, fallback)`, `useVisitorLocation()` (the one visitor location: city +
coordinates, also drives the header "Set location"), `useCustomEvent` (listen to `sky-*` / `md-*`
events on elements React hydrated from prerendered HTML).

**Listing pages** (category `/category/:slug[/:city]`, `ListingPage` for `/deals[/:city]`,
`/products`, `/therapists[/:city]`, explore `/explore`): h1, description, chip row with the total
(`meta.total`) at its end, toolbar (Filters, List/Grid/Map, Sort per kind), filter panel per kind
(deals: location, distance, price, tags, business, branches; products: category on `/products`,
price, tags, business; therapists: deals minus tags; explore "All": location, distance, price), 12 cards per
page. Card images carry the API's tag (New, Deal, Hot, Expire soon). All view state is in the
URL: `sub`, `sort`, `view`, `radius`, `vendor`, `branch`, `min`, `max`, `tag`, `cat`, `kind`.
No ratings anywhere until a review system exists.

**Maps:** `DealMap` lazy-loads its engine only when a map view opens. `VITE_MAP_PROVIDER=leaflet`
(default: Leaflet + OpenStreetMap tiles, free, no key; tile URL/attribution overridable via
`VITE_MAP_TILE_URL` / `VITE_MAP_TILE_ATTRIBUTION`, attribution must stay visible) or `google`
(uses `VITE_GOOGLE_MAPS_API_KEY`). Used by the category and explore map views.

**Catalog API used by the storefront** (`msd-api`, public, under `/api/v1/catalog`):
`GET /deals` (`sort=relevance|price_asc|price_desc|distance|newest|discount`, `vendorIds`,
`branchIds` comma lists, `radiusKm` with `latitude`/`longitude`, `minPrice`/`maxPrice`, paging
with `meta.total`), `GET /deals/facets` (vendor / branch / distance-bucket counts + price range,
each facet ignoring its own selection, plus tag counts), `GET /products` (sorts, `categoryIds`,
`vendorIds`, `tags`) + `GET /products/facets` (category / business / tag / price), `GET /therapists` (server-side `sort`, price = lowest package,
`radiusKm`, `city`, `vendorIds`, `branchIds`) + `GET /therapists/facets`. Deals and products carry
a computed `tag` (`services/offer-tag.ts`, rule in `docs/msd/PLANNING.md` §4) and accept `tags=`.
With coordinates the deal and therapist lists are ranked in memory (`deal-ranking.ts`,
`therapist-ranking.ts`).

**Testing gotchas (msd, Vitest + jsdom):**
- `@lit/react` resolves to its Node/SSR build under Vitest, so shared-ui React **wrappers**
  (`Menu`, `Slider`, `TextButton`, `IconButton`, ...) do not set element properties in tests.
  Components that tests must drive render raw `createElement('md-...')` elements; tests assert
  behaviour, attributes and URLs, not wrapper-set properties.
- Prerendered pages must hydrate cleanly: never pass `prop={undefined}` to a custom element
  (skip it), and gate client-only state (location, panel open) behind effects or `useHydrated`.
  `src/hydration.test.tsx` guards this.
- ESLint rejects empty functions, including in tests: use `vi.fn()`.

## Conventions

- **Pages live in each app**, never as shared web components. Reuse happens at the component level (`shared-ui`) and as app-local logic. Compose pages from `shared-ui` pieces.
- **shared-ui stays app-neutral.** Add only components both apps could use; app layout components (bands, grids, toolbars, filter panels) go in that app's `components/`. A new option on a shared component must leave its default rendering unchanged.
- **No page CSS on storefront pages**: compose `PageSection`, `SectionHead`, `CardGrid` and friends (see "msd storefront"). Colour through M3 roles only, following the 60/30/10 split.
- **Notifications (msd)**: one `<sky-snackbar>` mounted in `app.tsx` (`SnackbarHost`); screens call `showSnackbar(message, { variant })` from `apps/msd/src/snackbar/snackbar.tsx` after the action resolved. No React toast, no per-page snackbar element. Unit tests that assert snackbar copy render `<SnackbarHost />` next to the page.
- Each app owns its **routing, layouts, auth, api client, and models** (logic is app-local, not shared between apps).
- **Accessibility** (WCAG 2.2 AA): semantic landmarks (`<main>`, `<header>`, `<nav>`), labelled controls, `aria-hidden` on decorative icons, `autocomplete` hints on inputs, keyboard-navigable.
- **SEO**: per-route `<title>` (React 19 hoists `<title>`/`<meta>`; Angular uses the route `title`), default `<meta name="description">` in each `index.html`, `noindex` on auth pages.
- Tag projects in `project.json` (`type:app|lib`, `scope:<domain>`) and enforce boundaries in `nx.json`.

## Auth & roles (Dynamic RBAC)

After sign-in (OTP or Google) the user lands on the **account console**
(`/account`), an admin layout shown for every persona. Nothing is hardcoded:
roles, permissions, menus, and dashboard widgets are all database rows, and
what a given user sees is resolved fresh from their granted permissions —
not from a fixed role→page mapping in the frontend.

### Default roles (seeded, both apps' DBs independently)

`super_admin` (flagged `isSuperAdmin`, auto-granted every permission),
`admin`, `customer`, `member` (msd; mera-driver keeps `vendor`), `marketing`, `sales`, `support` — all `isSystem: true`
(undeletable). SuperAdmin can create unlimited additional custom roles
(HR, Dispatcher, Warehouse, …) at runtime; nothing about a custom role
requires a code change.

### The permission model

- A **permission** is a `${menuKey}:${action}` pair, e.g. `members:create`,
  `members:status_change`. `action` is one of 16 fixed kinds (`view create edit
  delete export import approve reject upload download print assign restore
  permanent_delete status_change custom` — see `PermissionAction` in
  `packages/shared-types`).
- `menuKey` comes from the **static** menu tree in
  `packages/shared-menu/src/{msd,mera-driver}-menu.json` — the *only* thing
  that isn't database-driven, per the original spec ("menu structure comes
  from `packages/shared-menu`"). Everything else (which menu items a role
  can see, which CRUD actions it can perform, which dashboard widgets it
  gets) is rows in each API's `Role`/`Permission`/`RolePermission`/
  `DashboardWidget`/`RoleDashboardWidget` tables.
- A menu node is visible to a role iff the role holds `${permissionKey}:view`
  (no separate `RoleMenu` table needed — see `filterMenuByPermissions` in
  `packages/shared-permissions`).

### How login → dashboard actually flows

1. `POST /auth/otp/verify` (or the Google callback) issues a JWT
   (`{ sub, roles: roleKey[], app, iat, exp }`, 15-min access / rotated
   30-day opaque refresh) — **no permissions embedded in the token**.
2. The frontend immediately calls `GET /rbac/bootstrap`, which returns
   `{ user, roles, permissions: string[], menu, dashboardWidgets, preview? }`
   — already filtered server-side for this user. This is the single source
   of truth the UI renders from; it is refetched after every sign-in and
   token refresh, so a SuperAdmin's live role edit reaches affected users
   within one refresh cycle with no code change and no forced re-login.
3. Sidebar renders `bootstrap.menu` directly. Routes/buttons check
   `bootstrap.permissions` via `can()`/`RequirePermission`/`PermissionButton`
   (React) or `AuthService.can()`/`permissionGuard`/`HasPermissionDirective`
   (Angular).
4. **Every API route re-checks the permission server-side** via
   `requirePermission(menuKey, action)` middleware — the frontend guard is
   UX only and is never the security boundary.

### Auth files

| Concern | msd (React) | mera-driver (Angular) |
|---------|-------------|------------------------|
| Auth state + bootstrap | `@skylabs-monorepo/shared-auth/react`'s `AuthProvider`/`useAuth()` | `@skylabs-monorepo/shared-auth/angular`'s `AuthService` (signals) |
| Token storage | inside `shared-auth` (keyed by `appPrefix="msd"`) | inside `shared-auth` (keyed by `appPrefix="mera_driver"`) |
| Auth route guard | `<RequireAuth>` | `authGuard` |
| Permission route guard | `<RequirePermission menuKey action?>` | `permissionGuard` (`data: { permission: { menuKey, action? } }`) |
| Permission button/directive | `<PermissionButton menuKey action?>` | `*appHasPermission="{menuKey,action}"` |
| HTTP token injection | fetch wrapper inside `shared-auth` | `core/auth/auth.interceptor.ts` |
| Dynamic menu | `getMenuForApp('msd')` (server pre-filters into `bootstrap.menu`) | `getMenuForApp('mera-driver')` (same) |
| Sidebar | `app/admin/sidebar.tsx` (renders `bootstrap.menu`) | `app/admin/sidebar/sidebar.ts` (same) |
| Dashboard widgets | `app/dashboard/widget-registry.tsx` (`WIDGET_REGISTRY` keyed by widget `key`) | equivalent local registry in `pages/account/dashboard/` |
| RBAC admin screens | `app/pages/account/{roles,users,audit-logs}/` | `pages/account/administration/{roles,users,audit-logs}/` |

### Backend files (identical pattern in `msd-api` and `mera-driver-api`, independent DBs)

- `middleware/requirePermission.ts` — the *only* permission gate; resolves
  `UserRole → RolePermission → Permission` per request (short-TTL cache).
  **No route ever compares a role name as a string.**
- `routes/rbac.routes.ts` — roles CRUD/clone/status, `GET
  /permissions/catalog` (menu × action matrix with real `Permission.id`s),
  `GET /roles/:id/permissions` (a role's current grants), `PUT
  /roles/:id/permissions`, `PUT /roles/:id/widgets`, users CRUD/status/
  role-assign/session-revoke/OTP-reset/login-history/device-sessions, `GET
  /audit-logs`, `POST /impersonate`, `GET /bootstrap`.
- `prisma/seed.ts` — seeds the default roles (7 in msd-api: super_admin, admin,
  marketing, sales, member, support, customer; 13 in mera-driver-api) + a starter permission set
  walked from that app's `shared-menu` JSON, auto-granting everything to
  the `isSuperAdmin`-flagged role.

### Login As (SuperAdmin role/user preview)

SuperAdmin calls `POST /rbac/impersonate {targetUserId}` → gets back a
short-lived preview JWT (`isPreview: true, impersonatedBy`). The frontend
stashes its real token, swaps in the preview token, and shows a persistent
"Previewing as {name} — Return to SuperAdmin" banner (`useAuth().isPreviewing`
/ `AuthService.isPreviewing()`); clicking it restores the real token. No
`RefreshSession` is created for the impersonated user, so the preview
can't outlive its 15-minute token or leave a lingering session — and the
action is written to `ImpersonationSession` + `AuditLog` for traceability.

To add a role-gated section: add a node to the relevant `shared-menu` JSON
(controls visibility once a role is granted its `:view` permission) + a
route wrapped in `RequirePermission`/`permissionGuard` + a
`requirePermission(menuKey, action)` call on every API route it hits. No
role name ever appears in any of these three places.

## Stack (this workspace — overrides global defaults)

- Web: React 19 + Vite (msd), Angular 21 (mera-driver), TypeScript, Tailwind (mera-driver), Material 3 via `shared-ui`.
- Backend (built, per app — `msd-api`, `mera-driver-api`, never shared): **Express + TypeScript**, **PostgreSQL** (in-house, not Supabase), **Prisma** ORM (pinned `6.19.3` — Prisma 7 dropped `datasource.url` from the schema file, which the singleton-client pattern below relies on), **Zod** + **zod-to-openapi** for validation + spec, `swagger-ui-express` for `/docs`. Each app generates its Prisma client to its own `src/generated/prisma-client` (not the shared `node_modules/@prisma/client` default) so the two independent schemas never clobber each other in this single-`node_modules` monorepo.
- Auth (in-house): JWT + phone/email OTP + Google OAuth (`passport-google-oauth20`).
- CI/CD: GitHub Actions.

## Deployment

Branch flow: `feature/* → develop → release → main`. The two **frontends** deploy
to **two independent Vercel projects** (`apps/msd`, `apps/mera-driver`); each runs
`npx nx-ignore <app>` as its Ignored Build Step, so a push only rebuilds the app(s)
its Nx graph actually affects — `main` never routes which project deploys. `main`
is Production (bought custom domain); `release`/`develop` use Vercel preview URLs.
Versioning is `npx nx release --skip-publish` run on the `release` branch (not
`main`), tagging only changed apps (`msd@x.y.z`, `mera-driver@x.y.z`; each app has
a minimal `package.json` with a `version` field so Nx has a manifest to bump). The
two Express APIs host **off Vercel on Railway** (always-on servers): `msd-api` runs
`node dist/apps/msd-api/main.js`, reuses the **Neon** Postgres DB via `DATABASE_URL`
(the same Neon store attached to msd's Vercel project — not a separate DB), and
stores uploaded media on **Cloudflare R2** (Railway's disk is wiped on redeploy). CI gate:
`.github/workflows/ci.yml` runs `nx affected -t lint test build` on every PR.

**Developer workflow:** always branch new work off `develop` (never `main`);
`develop` is the daily source of truth, `main` is production-only. After every
`release → main`, **back-merge into `develop`** (`git checkout develop && git pull
&& git pull origin main --no-edit && git push`) so the release's version bump +
changelog don't leave `develop` behind. Full detail (Vercel `vercel.json` per app,
dashboard settings, domains, env vars, back-merge): see **`docs/DEPLOYMENT.md`**,
`docs/msd/DEPLOYMENT.md` and `docs/mera-driver/deployment.md`.

## AI Dev Team

This project ships with a set of project-scoped agents, skills, and commands under `.claude/`. They are loaded automatically when Claude Code is opened in this repo.

### Agent routing

| Agent | Call for |
|-------|---------|
| `skylabs-abhi` | Any schema design, Prisma migration, Express route, Zod validation, auth flow (OTP/OAuth/JWT) in either API |
| `skylabs-ravi` | Any React 19 or Angular 21 UI task — pages, components, routing, guards |
| `skylabs-neha` | Design spec before building any new screen or component (60/30/10, M3 tokens, accessibility) |
| `skylabs-dev` | Test cases (before coding), Vitest unit tests, Angular unit tests, Playwright e2e |
| `skylabs-udaya` | SEO meta + JSON-LD + GA4 events before any public page ships; social media copy |
| `skylabs-reena` | Any copywriting, `content.json` updates, blog articles, marketing text |

### Commands (invoke as slash commands)

| Command | What it does |
|---------|-------------|
| `/msd-feature` | Full 6-agent pipeline for a new msd feature (design → API → frontend → tests → SEO → copy) |
| `/mera-driver-feature` | Same pipeline for mera-driver |
| `/new-endpoint` | Build a new API endpoint in msd-api or mera-driver-api (abhi → dev) |
| `/new-shared-component` | Add a new `sky-*` component to shared-ui (neha → ravi → dev) |
| `/skylabs-audit` | Full project audit across all 5 dimensions (code/tests/SEO/content/design) |

### Skills (auto-loaded by each agent)

Skills are reference documents in `.claude/skills/`. Each agent loads only what it needs.

| Skill file | Covers |
|------------|--------|
| `msd-stack.md` | React 19 + Vite file layout, routing, auth context, Vitest config |
| `mera-driver-stack.md` | Angular 21 standalone patterns, routing, auth service, signals |
| `skylabs-auth.md` | JWT, OTP, Google OAuth patterns for both APIs |
| `skylabs-api.md` | Express + Prisma + Zod + OpenAPI conventions |
| `shared-ui-usage.md` | All `sky-*` and `md-*` component usage for both apps |
| `skylabs-testing.md` | Vitest + Playwright config, test templates per framework |
| `skylabs-seo.md` | Per-app SEO, JSON-LD, GA4 event schema, noindex rules |
| `skylabs-content.md` | Voice rules, content.json structure, blog schema |

### Agent handoff format

```
HANDOFF: skylabs-<from> → skylabs-<to>
Task: [one line]
Delivers: [bullet list of what is handed over]
Needs from you: [what the next agent must do]
Constraints: [hard limits]
```

## Adding things

- **New page**: create `apps/<app>/src/app/pages/<name>/`, add it to the route table (`routes.tsx` / `app.routes.ts`) under the right layout; protect with `RequireAuth` (React) / `canActivate: [authGuard]` (Angular).
- **New console (account/admin) page**: put it under `pages/account/`, add a node to that app's `packages/shared-menu` JSON (`permissionKey`, icon, route, order), route it under the admin layout wrapped in `RequirePermission`/`permissionGuard` for that `menuKey`, and gate every API route it calls with `requirePermission(menuKey, action)` server-side. Then have SuperAdmin grant the permission to whichever roles need it via the Role Management screen — no code change required to change who can see it.
- **New shared component**: add to `packages/shared-ui/src/components/` + barrel; add a React wrapper in `src/react.ts`. Use `/new-shared-component` command to run the full pipeline.
- **New app/lib**: `npx nx g @nx/react:app`, `@nx/angular:app`, `@nx/express:app`, or `@nx/js:lib`. Apps under `apps/`, shared code under `packages/`. Current app set is fixed at `msd`, `mera-driver`, `msd-api`, `mera-driver-api` — RBAC/ERP screens belong inside these existing apps' admin areas, not new standalone apps.

## Environment Variables

Each app manages its own `.env.local` (never committed); add `.env.example` when created.
Frontends read the API base from an env var (e.g. `VITE_API_URL`); secrets go in CI/CD env, never in source.
msd map vars: `VITE_MAP_PROVIDER` (`leaflet` default or `google`), optional `VITE_MAP_TILE_URL` /
`VITE_MAP_TILE_ATTRIBUTION`, and `VITE_GOOGLE_MAPS_API_KEY` (kept for the Google switch).

## Notes

- **Git safety for agents:** the user keeps real work in `git stash`. No agent or subagent may run
  `git stash`, `git reset`, `git checkout -- <file>`, `git restore`, `git clean`, `git apply`,
  `git worktree`, or delete directories to "compare with an old version". Read old files with
  `git show <rev>:<path> > <temp file>` instead. Stage only the files a task names.
- Known pre-existing test failures: listed once in `docs/msd/TESTING.md` §3 (msd, msd-api,
  shared-menu) and `docs/mera-driver/known-test-failures.md` (12 web specs). They must not grow.

- `nx.json` `defaultBase` is `"main"` (matches the active branch) — `nx affected`
  in CI and `nx-ignore` on Vercel both compare against it. See `docs/DEPLOYMENT.md`.
