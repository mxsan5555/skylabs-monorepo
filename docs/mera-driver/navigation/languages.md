---
page: Languages and copy
slug: languages
app: mera-driver (Angular 21) + Flutter app + mera-driver-api
status: Draft
version: 0.2.2
updated: 2026-12-16
routes_source: docs/mera-driver/navigation/routes.md
---

# Languages and copy

All static text in mera-driver (one word, a label, a sentence) lives in one copy file per language, addressed by key. Change the text in one place and every page, the header, the footer and the app change with it. This file defines the languages, the file layout and the workflow.

Header and footer behaviour: [header.md](./header.md), [footer.md](./footer.md). URL and SEO rules for languages: [routes.md](./routes.md) section 6.

## 1. Languages

| Order | Language | Code | Script | URL |
|---|---|---|---|---|
| default | English | `en` | Latin | `/services` |
| 1 | Hindi | `hi` | Devanagari | `/hi/services` |
| 2 | Marathi | `mr` | Devanagari | `/mr/services` |
| 3 | Telugu | `te` | Telugu | `/te/services` |
| 4 | Tamil | `ta` | Tamil | `/ta/services` |
| 5 | Malayalam | `ml` | Malayalam | `/ml/services` |

English is the source. A language appears in the switcher once its file passes the release check in section 9.

State: `hi.json` and `mr.json` exist with every key of `en.json` (drafts, not yet reviewed), so `enabled` is still `false` for both in `core/i18n/languages.ts`. A spec (`copy-files.spec.ts`) fails when a language file misses a key, has an empty value or drops a `{{variable}}`.

## 2. Files

One file per language, same keys in every file.

```
packages/i18n/mera-driver/
  en.json  hi.json  mr.json  te.json  ta.json  ml.json
```

- Web serves them at `/i18n/{code}.json` (copied from the package at build).
- Mobile generates its ARB files from the same JSON with a script, like `design-tokens:generate`. Generated files are never edited by hand.
- One file per language, not one file for all languages: a visitor downloads one language, translators edit one file each, and a missing key is easy to find.
- Split a language into area files (`header/en.json`, `footer/en.json`) only when a file passes about 100 KB.

## 3. Key rules

1. Keys group by area, then meaning: `common.cta.signIn`, `header.nav.book`, `footer.customers.support`, `home.hero.title`.
2. Key by meaning, never by wording. The English text can change without renaming the key.
3. Values are text only. Use `{{name}}` for variables: `"welcome": "Welcome, {{name}}"`.
4. Never join text pieces in code. Word order differs between languages, so each sentence is one key.
5. Plurals and counts use one key with the count as a variable, and the plural form is decided in the value (a message-format plugin is an option if needed).
6. Translator notes go in `<key>.comment`. Tooling ignores them.
7. No HTML in values. A link inside a sentence is a separate key.

```json
{
  "common": { "cta": { "signIn": "Sign in", "getApp": "Get the app" } },
  "header": {
    "nav": { "book": "Book a driver", "services": "Services", "drive": "Become a driver", "support": "Support" },
    "language": "Language"
  },
  "footer": { "customers": { "heading": "For customers", "support": "Customer support" } }
}
```

## 4. What is not copy

| Item | Lives in |
|---|---|
| Routes and link targets | [routes.md](./routes.md), nav config |
| Phone numbers, counts, prices, limits | API or `pricing-config` |
| Icons, image paths | Component or nav config |
| Service, state and trip-type names, FAQs | Database (section 8) |

Today `public/data/layout.json` mixes labels with a helpline number, a drivers-online count, routes and icons. Split it: labels go to the copy files, the rest to config or the API.

## 5. English-only content

These stay in English in every language. They have no translated copy keys and no language-prefixed URLs.

| Content | Pages |
|---|---|
| Blog | `/blog`, `/blog/:slug` |
| Press | `/press`, `/press/:slug` |
| Legal | `/terms`, `/privacy` |
| Staff console | `/account/*` |
| Reviews written by users (driver ratings, feedback text) | Shown as written. Everything around them (labels, buttons) is translated. |

Rules:
- One URL per page, no prefix, no `hreflang` alternates, sitemap entry in English only.
- `<html lang="en">` on these pages. The header and footer still follow the visitor's chosen language, with a `lang` attribute on each so screen readers switch voice.
- Links to them from translated pages (footer Blog, Terms, Privacy) go to the unprefixed URL. Link text is translated, and the page shows a one-line "This page is available in English only" notice in the visitor's language.
- Legal text is written and reviewed once, in English.

## 6. Web (Angular)

- Library: Transloco (`@jsverse/transloco`). Runtime JSON, so a copy change needs no per-language build.
- Config: `availableLangs` set to the six codes, `defaultLang: 'en'`, `fallbackLang: 'en'`, an HTTP loader for `/i18n/{code}.json`.
- With server rendering the loader fetches from an absolute base URL.
- Templates use keys, never literal text: the pipe or structural directive for text, the service for text in code (titles, snackbar messages).
- Route `title` and page `Meta` description also come from keys, so SEO text is translated too.
- `transloco-keys-manager find` runs in CI. It fails the build when a key used in code is missing from a file, and when another language lacks a key that `en.json` has.

## 7. Mobile (Flutter)

- ARB files are generated from the same JSON. Strings come from the generated localisation class, never literals in widgets.
- The app starts in the device language when it is supported, otherwise English. The Account tab has a Language row that overrides it and saves the choice on the account.

## 8. Content that comes from the API (planned)

The copy files hold fixed text only. Records edited by staff need per-language values:

| Content | Approach |
|---|---|
| Service (trip type) name and summary | `translations: { hi: { name, summary }, ... }` on the record |
| State names | Same |
| FAQs | Same, per `audience` |
| Blog, press, user reviews | English only (section 5) |

Public endpoints accept `?lang=<code>` and fall back to English per field when a translation is empty. Staff enter translations in the console. The shape is added to the schemas in [routes.md](./routes.md) section 4.3 when this ships.

## 9. Workflow

**Add or change text**
1. Add the key to `en.json` and use it in code.
2. Copy the key to the other five files with the English text as a placeholder and mark it untranslated in the `.comment`.
3. CI passes. The key is translated in a later pass.

**Add a language**
1. Add `{code}.json` with every key from `en.json`.
2. Add the code to `availableLangs` and the sitemap language list.
3. Load the script font (section 10).
4. Run the release check below, then switch it on in the switcher.

**Release check for a language**
- 100% of keys translated, reviewed by a native speaker.
- Header, footer, sign-in, booking and support pages checked at 360px width for overflow.
- `hreflang` and sitemap entries generated.

Machine translation may produce a first draft. It never ships without review, especially on driver-facing text, where a wrong word changes the meaning.

## 10. Fonts and layout

| Language | Font (free, Google Fonts) |
|---|---|
| English | Existing app font |
| Hindi, Marathi | Noto Sans Devanagari |
| Telugu | Noto Sans Telugu |
| Tamil | Noto Sans Tamil |
| Malayalam | Noto Sans Malayalam |

- Load only the active language's font, with `font-display: swap`.
- Allow taller line height for these scripts.
- Tamil and Malayalam strings run longer than English. Buttons and header items must wrap or grow, never clip.
- Dates, numbers and currency use `Intl` with the language's locale (`hi-IN`, `mr-IN`, `te-IN`, `ta-IN`, `ml-IN`).

## 11. Migration order

| Step | Scope | Source today |
|---|---|---|
| 1 | Transloco, `en.json`, `common` (buttons, validation, errors, empty states). **Done** for Transloco, `en.json` and `common.cta`. Validation and error messages come with their pages. | Hardcoded in templates |
| 2 | Header and footer. **Done**, `layout.json` deleted. | `layout.json`, `header.html`, `footer.ts` |
| 3 | Sign-in, OTP | Templates |
| 4 | Home | `home.json` |
| 5 | About, Safety, Contact, Careers, Gift, Cities, Press | `public/data/*.json` |
| 6 | Customer and driver portals | Templates |
| 7 | Staff console | Stays English |

Each step is one commit and deletes the page JSON it replaces. A test per page checks that the keys it uses exist in `en.json`.

## 12. Open questions

| # | Question | Default |
|---|---|---|
| 1 | Who reviews the translation of each language? | Not assigned. Blocks release of that language. |
| 2 | Message-format plugin for plurals, or avoid plurals in copy? | Avoid plurals until needed |
| 3 | Accessibility statement: translated or English only? | Translated with the copy files |

## Changelog

| Version | Date | Change |
|---|---|---|
| 0.2.2 | 2026-12-16 | Hindi and Marathi drafts added (disabled until reviewed). Key parity spec. |
| 0.2.1 | 2026-12-16 | Steps 1 and 2 implemented. Language list lives in `core/i18n/languages.ts` with an `enabled` flag per language. |
| 0.2.0 | 2026-12-16 | Blog, press, terms, privacy, staff console and user reviews are English only. |
| 0.1.0 | 2026-12-16 | First draft. Languages en, hi, mr, te, ta, ml. One JSON file per language, Transloco on web, ARB on mobile. |
