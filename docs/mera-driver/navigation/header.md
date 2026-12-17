---
page: Header navigation
slug: header
app: mera-driver (Angular 21) + Flutter app
status: Draft
version: 0.3.1
updated: 2026-12-16
routes_source: docs/mera-driver/navigation/routes.md
---

# Header navigation

The site header on every public page (`PublicLayout`). One job: get a visitor to book, drive or sign in.

Layout: `Logo` | 4 links | `Language icon` `App icon` `Sign in`

Component: `apps/mera-driver/src/app/shared/header/` (links and keys in `core/navigation/nav.config.ts`, copy in `packages/i18n/mera-driver/en.json`). Paths and SEO rules are in [routes.md](./routes.md). The footer is in [footer.md](./footer.md). All text comes from copy keys ([languages.md](./languages.md)), never literals.

## 1. Menu links

| # | Label | Target |
|---|---|---|
| 1 | Book a driver | `/ride` |
| 2 | Services | `/services` |
| 3 | Become a driver | `/become-driver` |
| 4 | Support | `/support` |

Rules:
- Plain links (`<a routerLink>`), no dropdowns. The current page has `aria-current="page"`.
- Maximum 4 links. A 5th needs a decision file in `decisions/`.

## 2. Right side

| Control | Type | Behaviour |
|---|---|---|
| Language | Icon button (`language`), `aria-label="Language"` | Opens a small menu of languages. See section 3. |
| Get the app | Icon button (`download`), `aria-label="Get the app"` | Opens a small panel with Google Play and App Store buttons and a QR code. One app serves customers and drivers. The role comes from the account after sign-in. Links to `/app` when JavaScript is off. |
| Sign in | Filled button | `/sign-in`. One label because OTP sign-in creates the account on first use. |

Order left to right: Language, Get the app, Sign in. The two icons are 40px targets with a visible focus ring and a tooltip.

## 3. Language

- Menu lists each language by its own name ("English", then the others), with a check on the current one.
- The choice is saved in a cookie (`md_lang`) and sets `<html lang>`.
- English is the default and has no URL prefix. Hindi (`hi`), Marathi (`mr`), Telugu (`te`), Tamil (`ta`) and Malayalam (`ml`) use a prefix such as `/hi/...`.
- A language is listed once its copy file is complete. Order in the menu: English, Hindi, Marathi, Telugu, Tamil, Malayalam.
- Languages, files and workflow: [languages.md](./languages.md). URL and SEO rules: [routes.md](./routes.md) section 6.

## 4. Signed in

Sign in becomes one account button with the user's first name. It opens a menu:

| Role | Entries |
|---|---|
| Customer | My bookings (`/customer/bookings`), My profile (`/customer/profile`), Log out |
| Driver | Driver portal (`/driver`), My profile (`/driver/profile`), Log out |
| Staff | Dashboard (`/account/dashboard`), Log out |

Language and Get the app stay. Staff have no public sign-in link: they use `/sign-in` and `adminAreaGuard` sends them to `/account`.

## 5. Mobile web

A hamburger opens a drawer with the 4 links as a plain list. At the bottom: Language, Get the app, Sign in. Focus stays in the drawer while open. Escape and the scrim close it.

## 6. Flutter app

No marketing header. Equivalents:

| Web | App |
|---|---|
| Book a driver | Home tab |
| Services | Services tab |
| Become a driver, Support | Account tab rows |
| Language | Account tab, "Language" (device language by default, in-app override) |
| Get the app | Not shown |
| Sign in | Sign-in screen, then the Account tab |

## 7. Copy keys

| Text | Key |
|---|---|
| Book a driver | `header.nav.book` |
| Services | `header.nav.services` |
| Become a driver | `header.nav.drive` |
| Support | `header.nav.support` |
| Language (tooltip, name) | `header.language` |
| Get the app (tooltip, name) | `common.cta.getApp` |
| Sign in | `common.cta.signIn` |
| Account menu entries | `header.account.*` |

## 8. Accessibility

- `<header>`, `<nav aria-label="Primary">`, skip link first, tab order: logo, links, Language, Get the app, Sign in.
- Icon buttons have text names. The language and app panels are menus or dialogs with Escape to close and focus return.
- AA contrast minimum in light and dark.

## 9. Open questions

| # | Question | Default |
|---|---|---|
| 1 | Show the language icon before Hindi is complete? | Yes, with English only, so the placement is settled |
| 2 | Google Play and App Store URLs | `/app` shows "Coming soon" until set |
| 3 | Long-Term Staffing as its own header link? | A section on `/services` |

## Changelog

| Version | Date | Change |
|---|---|---|
| 0.3.1 | 2026-12-16 | Implemented: header, language menu, app panel, account menu. |
| 0.3.0 | 2026-12-16 | Language list (en, hi, mr, te, ta, ml) and copy keys. |
| 0.2.0 | 2026-12-16 | Added Language and Get the app icons. Removed the old header comparison. |
| 0.1.0 | 2026-12-16 | First draft. |
