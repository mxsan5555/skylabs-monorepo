---
page: Footer navigation
slug: footer
app: mera-driver (Angular 21) + Flutter app
status: Draft
version: 0.3.1
updated: 2026-12-16
routes_source: docs/mera-driver/navigation/routes.md
---

# Footer navigation

The footer on every public page (`PublicLayout`). It lists every public page that the [header](./header.md) does not.

Component: `apps/mera-driver/src/app/shared/footer/`. Data-driven: columns, stores and social links are in `core/navigation/nav.config.ts`, copy in `packages/i18n/mera-driver/en.json`. A change is an edit to the data, not the template.

Rule: every link goes to a real page. No `#` placeholders. All text comes from copy keys ([languages.md](./languages.md)), never literals.

## 1. Columns

### For customers
| Label | Target |
|---|---|
| Book a driver | `/ride` |
| My bookings | `/customer/bookings` |
| mera-driver services | `/services` |
| States we serve | `/states` |
| Rider safety | `/safety#customers` |
| Customer support | `/support/customers` |

### For drivers
| Label | Target |
|---|---|
| Become a driver | `/become-driver` |
| Driver portal | `/driver` |
| Driving jobs | `/become-driver#job-types` |
| Earnings | `/become-driver#earnings` |
| Driver safety | `/safety#drivers` |
| Driver support | `/support/drivers` |

My bookings and Driver portal send signed-out users to `/sign-in?redirectTo=<path>`.

### Company
| Label | Target |
|---|---|
| About us | `/about` |
| Careers | `/careers` |
| Blog | `/blog` |
| Contact us | `/contact` (company, press and partnership enquiries only) |

### Get the app
| Control | Target |
|---|---|
| Google Play button | Play Store URL (TBD) |
| App Store button | App Store URL (TBD) |
| Learn more | `/app` |

One app serves customers and drivers.

## 2. Language

A language icon button (`language`) with the current language name sits beside the Get the app column. It opens the same menu as the header (English, Hindi, Marathi, Telugu, Tamil, Malayalam). Behaviour: [header.md](./header.md) section 3. Files and workflow: [languages.md](./languages.md).

## 3. Bottom bar

Left: Terms `/terms`, Privacy `/privacy`, Accessibility `/accessibility`, "© {year} mera-driver. All rights reserved."

Right: social icons.

| Platform | `aria-label` | URL |
|---|---|---|
| Facebook | mera-driver on Facebook | TBD |
| Instagram | mera-driver on Instagram | TBD |
| LinkedIn | mera-driver on LinkedIn | TBD |
| WhatsApp | Chat with mera-driver on WhatsApp | `https://wa.me/<number>` TBD |

External links use `target="_blank"` and `rel="noopener noreferrer me"`. Brand icons are inline SVG with `aria-hidden="true"`, and the label sits on the link. The same URLs feed `sameAs` in the Organization JSON-LD ([routes.md](./routes.md) section 7).

## 4. Copy keys

| Text | Key prefix |
|---|---|
| Column headings and links, customers | `footer.customers.*` |
| Column headings and links, drivers | `footer.drivers.*` |
| Column headings and links, company | `footer.company.*` |
| Get the app column | `footer.app.*` and `common.cta.getApp` |
| Terms, Privacy, Accessibility, copyright | `footer.legal.*` (link text translated, Terms and Privacy pages are English only) |
| Social `aria-label`s | `footer.social.*` |

## 5. Flutter app

No footer. The Account tab holds Terms, Privacy, Accessibility, Support and Language.

## 6. Open questions

| # | Question | Default |
|---|---|---|
| 1 | Store URLs | Buttons show "Coming soon" until set |
| 2 | Social URLs and WhatsApp number | An icon stays hidden until its URL exists |
| 3 | Legal copy for Terms, Privacy, Accessibility | Needs reviewed text before launch |
| 4 | Support phone number and hours | On `/support/*` only |

## Changelog

| Version | Date | Change |
|---|---|---|
| 0.3.1 | 2026-12-16 | Implemented. Social icons render only when a URL is set in `nav.config.ts`. |
| 0.3.0 | 2026-12-16 | Language list and copy keys. |
| 0.2.0 | 2026-12-16 | Added Language and Get the app. Removed the old-footer comparison and hidden-items list. |
| 0.1.0 | 2026-12-16 | First draft. |
