---
page: Route registry
slug: routes
app: mera-driver (Angular 21) + Flutter app (go_router) + mera-driver-api
status: Draft
version: 0.4.1
updated: 2026-12-16
---

# Route registry

The one list of every URL in mera-driver, for web and mobile. [header.md](./header.md) and [footer.md](./footer.md) link only to paths listed here. A route change updates this file in the same commit as the code.

Sources in code: web `apps/mera-driver/src/app/app.routes.ts`, mobile `apps/mera-driver-mobile/lib/core/router.dart`, staff menu `packages/shared-menu/src/mera-driver-menu.json`.

## 1. URL and SEO rules

| Rule | Detail |
|---|---|
| Shape | Lowercase, hyphen-separated nouns. `/become-driver`, not `/BecomeDriver` or `/become_driver`. |
| Depth | 2 levels at most for public pages (`/states/karnataka`). |
| No trailing slash | `/about`, never `/about/`. The server redirects the slashed form (301). |
| Identity in the path | Indexable content uses a path slug (`/blog/how-we-verify-drivers`), never `?id=12`. |
| Query strings | Only for state, never for identity: `?page=2`, `?redirectTo=`, `?sessionExpired=1`. Filters on public lists are not indexed. |
| Slug | `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 3 to 80 characters, unique per type, ASCII only. |
| Slug changes | A published slug never changes silently. A rename stores the old slug and returns a 301 to the new one. |
| Titles | `{Page title} · mera-driver`, 50 to 60 characters, set through the route `title` (pattern already used in `app.routes.ts`). |
| Description | 120 to 160 characters per public page, set with `Meta`. |
| Headings | One `h1` per page, matching the nav label closely. |
| Canonical | Every indexable page has `<link rel="canonical">` with the absolute, slashless URL on the production domain. |
| Open Graph | `og:title`, `og:description`, `og:image` (1200 x 630), `og:url` on every public page. |
| Indexing | Public marketing pages: `index, follow`. Auth, portals, staff, booking steps: `noindex, nofollow`. |
| Sitemap | `/sitemap.xml` lists every `index` route plus all dynamic slugs from section 4. Generated at build time. |
| robots.txt | Allows all public paths. Disallows `/account`, `/customer`, `/driver`, `/ride/`, `/sign-in`, `/otp`, `/forgot-password`, `/reset-password`, `/unauthorized`, `/location`, `/showcase`. Points to the sitemap. |
| Rendering | Public indexable routes need server-side rendering or prerendering so crawlers get the content without running JavaScript. Portals do not. |
| Not found | Unknown paths return the 404 page with a real HTTP 404, not a redirect to home. |

## 2. Web routes

Status: **Live** exists in `app.routes.ts`. **Placeholder** is routed to the coming-soon page (`pages/coming-soon`, `noindex`) until the real page is built: `/services`, `/support`, `/support/customers`, `/support/drivers`, `/app`, `/terms`, `/privacy`, `/accessibility`. **New** to build. **Rename** exists under another path. **Planned** is covered by a spec but not built.

### 2.1 Public (`PublicLayout`, header and footer)

| Path | Page | Index | In header | In footer | Mobile | Status |
|---|---|---|---|---|---|---|
| `/` | Home | yes | logo | | Splash then `/main` | Live |
| `/services` | mera-driver services | yes | Services | Customers | Services tab | New |
| `/services/:serviceSlug` | One trip type | yes | | | Services tab, detail | New |
| `/states` | States we serve | yes | | Customers | | Live (renamed from `/cities`, which redirects) |
| `/states/:stateSlug` | One state | yes | | | | New |
| `/become-driver` | Become a driver | yes | Become a driver | Drivers | Account tab | Live |
| `/app` | Get the app (store buttons, QR) | yes | App icon | Get the app column | | New |
| `/safety` | Safety & trust (sections `#customers`, `#drivers`) | yes | | Both (anchors) | | Live |
| `/support` | Support hub | yes | Support | | Account tab | New |
| `/support/customers` | Customer support | yes | | Customers | Account tab | New |
| `/support/drivers` | Driver support | yes | | Drivers | Account tab | New |
| `/about` | About us | yes | | Company | | Live |
| `/careers` | Careers | yes | | Company | | Live |
| `/blog` | Blog list (`?page=n`) | yes | | Company | | Live |
| `/blog/:slug` | Blog article | yes | | | | Live |
| `/contact` | Contact us | yes | | Company | | Live |
| `/terms` | Terms | yes | | Bottom bar | Account tab | New |
| `/privacy` | Privacy | yes | | Bottom bar | Account tab | New |
| `/accessibility` | Accessibility | yes | | Bottom bar | | New |
| `/press` | Press and media | yes | | | | Live, not in navigation |
| `/press/:slug` | Press release | yes | | | | Live, not in navigation |
| `/press-detail` | Old press release URL | no | | | | Live, redirect to `/press` |
| `/pricing` | Rate cards | yes | | | | Live, not in navigation |
| `/gift` | Gift a ride | yes | | | | Live, not in navigation |
| `/showcase` | Component showcase | no | | | `/showcase` | Dev only, remove from production builds |
| `**` | Page not found | no | | | | Live |

### 2.2 Sign-in and recovery (`AuthLayout`, all `noindex`)

| Path | Page | Mobile | Status |
|---|---|---|---|
| `/sign-in` | Sign in (customer, driver and staff share it) | `/sign-in` (today `/signin`) | Live |
| `/otp` | Verify code | `/otp` | Live |
| `/forgot-password` | Forgot password | | Live |
| `/reset-password` | Reset password | | Live |
| `/unauthorized` | No access | | Live |
| `/location` | Select location | `/location` | Live |

`/sign-in` accepts `?redirectTo=<path>` (set by `authGuard`) and `?sessionExpired=1`. `redirectTo` must be an internal path starting with `/`. Reject anything else, to avoid open redirects. After sign-in the role decides the landing: customer `/customer`, driver `/driver`, staff `/account`.

### 2.3 Booking flow (`RiderLayout`, `noindex`)

| Path | Page | Guard | Status |
|---|---|---|---|
| `/ride` | Find a driver | none | Live |
| `/ride/location` | Enable location | none | Live |
| `/ride/options` | Choose a ride | none | Live |
| `/ride/drivers` | Choose a driver | none | Live |
| `/ride/payment` | Payment | `authGuard`, `customerPortalGuard` | Live |
| `/ride/verify` | Redirect to `/ride/payment` | | Live |
| `/ride/confirmed` | Redirect to `/customer/bookings` | | Live |

Whether `/ride` itself should be indexed is open question 1.

### 2.4 Customer portal (`CustomerLayout`, `authGuard` + `customerPortalGuard`, `noindex`)

| Path | Page | Mobile | Status |
|---|---|---|---|
| `/customer` | Dashboard | `/main` | Live |
| `/customer/profile` | My profile | Account tab | Live |
| `/customer/bookings` | My bookings | Activity tab | Live |
| `/customer/bookings/:bookingId` | One booking and live tracking | same path | Planned (trip-tracking spec) |
| `/customer/book`, `/customer/payments` | Workflow pages | | Live |
| `/customer/notifications` | Notifications | | Live |
| `/customer/support` | Support inbox (signed in) | | Live |

### 2.5 Driver portal (`DriverLayout`, `authGuard` + `driverPortalGuard`, `noindex`)

| Path | Page | Status |
|---|---|---|
| `/driver` | Dashboard | Live |
| `/driver/profile` | My profile | Live |
| `/driver/kyc` | KYC status | Live |
| `/driver/documents` | Documents | Live |
| `/driver/resume` | Resume | Live |
| `/driver/fee` | Registration fee | Live |
| `/driver/availability` | Availability | Live |
| `/driver/requests` | Trip requests | Live |
| `/driver/trips` | My trips | Live |
| `/driver/earnings` | Earnings | Live |
| `/driver/vehicle` | My vehicle | Live (coming soon page) |
| `/driver/notifications` | Notifications | Live |
| `/driver/support` | Support inbox (signed in) | Live |

The same paths are used in the Flutter app for the driver tabs.

### 2.6 Staff console (`AdminLayout`, `authGuard` + `adminAreaGuard` + `permissionGuard`, `noindex`, web only)

All paths start with `/account/`. The menu tree, icons, order and permission keys live in `packages/shared-menu/src/mera-driver-menu.json`, and each route checks `${menuKey}:view`. This file does not copy them, so there is one place to change. Staff have no mobile routes.

## 3. Mobile routes (Flutter, `go_router`)

Today: `/` splash, `/intro`, `/signin`, `/otp`, `/main` (tab shell), `/location`, `/showcase`.

| Rule | Detail |
|---|---|
| Mirror the web | Customer and driver app paths use the web path for the same screen (section 2.4 and 2.5). Rename `/signin` to `/sign-in` so one deep link works on both. |
| Marketing pages stay on the web | The app has no `/about`, `/careers`, `/blog`, `/states`. Those links open in an in-app browser. |
| Path parameters in the path | `/customer/bookings/:bookingId`, never `extra` objects, so a link can open the screen cold. Today `/otp` passes its contact in `state.extra`. Move it to a query parameter or a short-lived session reference. |
| Guard in one place | A `redirect` on the router sends signed-out users to `/sign-in?redirectTo=<path>`, the same contract as the web. |
| Showcase | `/showcase` exists in debug builds only. |

### Deep links

| Platform | Mechanism | File |
|---|---|---|
| Android | App Links (verified) | `/.well-known/assetlinks.json` on the production domain |
| iOS | Universal Links | `/.well-known/apple-app-site-association` on the production domain |

Links that open the app: `/ride`, `/sign-in`, `/customer/*`, `/driver/*`. Every other path opens the browser. A booking notification carries the full `https://<domain>/customer/bookings/<bookingId>` URL, so the same link works on web, Android and iOS.

## 4. Dynamic routes

### 4.1 Parameters

| Route | Param | Type | Example | Source |
|---|---|---|---|---|
| `/services/:serviceSlug` | `serviceSlug` | slug | a Trip Types master slug | Trip Types master (`/trips/trip-types`) |
| `/states/:stateSlug` | `stateSlug` | slug | `karnataka` | States master (`/masters/states`) and service zones |
| `/blog/:slug` | `slug` | slug | `how-we-verify-drivers` | Blog content |
| `/press/:slug` | `slug` | slug | | Press content |
| `/customer/bookings/:bookingId` | `bookingId` | UUID | | Bookings |

A slug that does not exist returns the 404 page with HTTP 404. A retired slug returns 301 to its replacement, or 410 if there is none.

### 4.2 Public API (planned)

Mounted under `/public` in `mera-driver-api` (routes mount at root, no `/api/v1`). No authentication. GET only, except the support request. Cached with `Cache-Control: public, max-age=300, stale-while-revalidate=600`. Admin masters stay behind `requirePermission`. They are not reused here, because they are permission-gated and expose admin fields.

| Method | Path | Query | Response `data` |
|---|---|---|---|
| GET | `/public/services` | | `PublicService[]` |
| GET | `/public/services/:serviceSlug` | | `PublicService` |
| GET | `/public/states` | | `PublicState[]` |
| GET | `/public/states/:stateSlug` | | `PublicState` with `cities` and `services` |
| GET | `/public/faqs` | `audience=customer\|driver`, `limit` (default 20, max 50) | `PublicFaq[]` |
| GET | `/public/blog` | `page` (default 1), `pageSize` (default 12, max 24) | `BlogSummary[]` plus `meta.total` |
| GET | `/public/blog/:slug` | | `BlogPost` |
| POST | `/public/support-requests` | | `{ referenceId }`, HTTP 202 |
| GET | `/public/sitemap` | | `{ path, lastModified }[]` for the sitemap build |

Responses use the existing `ApiEnvelope<T>` from `packages/shared-types`.

### 4.3 Schemas (Zod, in `mera-driver-api`, exported to the OpenAPI contract)

```ts
const slug = z.string().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

PublicService   = { slug, name, summary, description, icon?, imageUrl?, updatedAt }
PublicState     = { slug, name, code, cityCount, status: 'live' | 'coming_soon', updatedAt }
PublicStateFull = PublicState & { cities: { slug, name }[], services: { slug, name }[] }
PublicFaq       = { id, audience: 'customer' | 'driver', question, answer, order }
BlogSummary     = { slug, title, excerpt, coverUrl?, publishedAt, readMinutes }
BlogPost        = BlogSummary & { body, author, tags: string[], updatedAt }

SupportRequestBody = {
  audience: 'customer' | 'driver',
  name: string (2..80),
  phone: string (E.164),
  email?: string (email),
  bookingId?: string (uuid),
  category: string (from a support-categories list),
  message: string (10..1000),
  consent: true,
  captchaToken: string,
}
```

Rules for `POST /public/support-requests`: validate with Zod, rate limit per IP and phone, verify the captcha (Cloudflare Turnstile has a free tier), store the request, notify the support team, never echo input back unescaped.

### 4.4 Database gaps

- States master rows and service zones need a unique `slug` column. Today the `states` category lives in the generic source-types table.
- Trip types need a `slug`, a public `summary` and a `published` flag.
- Blog and press are static JSON in `apps/mera-driver/public/data/` today, so they have no table or API. Move them to the database or keep them as static files and generate `/public/blog` at build time (open question 3).
- A `SlugHistory` table (`type`, `oldSlug`, `newSlug`, `createdAt`) backs the 301 redirects.

## 5. Redirects

| From | To | Code | Reason |
|---|---|---|---|
| `/cities` | `/states` | 301 | Page renamed |
| `/press-detail` | `/press` | 301 | Duplicate of `/press/:slug` |
| `/ride/verify` | `/ride/payment` | 301 | Exists |
| `/ride/confirmed` | `/customer/bookings` | 301 | Exists |
| any path with a trailing slash | same path without it | 301 | One URL per page |

Redirects live in `vercel.json` for static cases and in the Angular route table for client cases.

## 6. Languages

| Rule | Detail |
|---|---|
| Default | English, no prefix: `/services`. |
| Other languages | Path prefix with the ISO 639-1 code: `hi`, `mr`, `te`, `ta`, `ml` (for example `/hi/services`). Slugs stay English so one registry row covers every language. Files and workflow: [languages.md](./languages.md). |
| `<html lang>` | Set to the active language on every page. |
| `hreflang` | Each indexable page lists every language version plus `x-default` (the English URL). |
| Canonical | Each language version is its own canonical. |
| Sitemap | One entry per language version, with `xhtml:link` alternates. |
| Choice | Saved in the `md_lang` cookie. A request without a prefix never redirects by browser language (crawlers must see one stable URL). |
| English-only pages | `/blog`, `/blog/:slug`, `/press`, `/press/:slug`, `/terms`, `/privacy` have no language versions: one unprefixed URL, no `hreflang`, English sitemap entry only, `<html lang="en">`. See [languages.md](./languages.md) section 5. |
| Private areas | `/customer`, `/driver`, `/account` and `/ride` have no prefix. Language comes from the cookie. |
| Mobile | Device language, with an in-app override stored on the account. |
| Launch order | English, Hindi, Marathi, Telugu, Tamil, Malayalam. A language gets a prefix and sitemap entries once its copy file is complete. |

## 7. Structured data (JSON-LD)

| Route | Types |
|---|---|
| All public pages | `Organization` (name, url, logo, `sameAs` from [footer.md](./footer.md) social links) |
| `/` | `WebSite`, `Organization` |
| `/services/:serviceSlug` | `Service` (provider: Organization, areaServed: states) |
| `/states/:stateSlug` | `Service` with `areaServed` as a `State`, plus `BreadcrumbList` |
| `/support/customers`, `/support/drivers` | `FAQPage` from `/public/faqs` |
| `/blog/:slug` | `Article` (headline, datePublished, dateModified, author, image) |
| `/about`, `/contact` | `AboutPage`, `ContactPage` |
| Any page at depth 2 | `BreadcrumbList` |

## 8. Adding or changing a route

1. Add the row here first (path, index, header and footer placement, mobile path).
2. For a dynamic route, add its param, endpoint and schema in section 4.
3. Add the route to `app.routes.ts` (web) and `router.dart` (mobile) with a `title`.
4. Add it to the sitemap build if `Index` is yes. Add it to `robots.txt` if it is private.
5. Update [header.md](./header.md) or [footer.md](./footer.md) if it appears in either.
6. Bump the version and changelog of every file touched.

## 9. Open questions

| # | Question | Default until answered |
|---|---|---|
| 1 | Index `/ride`? It is an app screen today with little text. | `noindex` until the page has real content |
| 2 | Production domain for canonical, sitemap and deep links | Not set, so canonical tags wait for it |
| 3 | Blog and press: database or static files? | Static files, `/public/blog` generated at build |
| 4 | Do cities get their own pages (`/states/:stateSlug/:citySlug`)? | No, states only at launch |
| 5 | Rename mobile `/signin` to `/sign-in` now or with the API wiring? | With the API wiring |
| 6 | Which language is released first, and when? | Hindi, after review (see [languages.md](./languages.md) section 8) |

## Changelog

| Version | Date | Change |
|---|---|---|
| 0.4.1 | 2026-12-16 | `/states` live, `/cities` redirects, placeholder pages for the new public routes. |
| 0.4.0 | 2026-12-16 | English-only pages (blog, press, terms, privacy). |
| 0.3.0 | 2026-12-16 | Language codes and launch order. |
| 0.2.0 | 2026-12-16 | Added `/app` and the language rules. |
| 0.1.0 | 2026-12-16 | First draft. Web and mobile route inventory, SEO rules, dynamic routes with a planned public API, redirects, JSON-LD. |
