# msd planning: scope, roles and business rules

Business source of truth for msd (MySpaDeal, massage and wellness deals). When this file and
another doc disagree on who can do what, this file wins. Technical design: `ARCHITECTURE.md`;
data: `DATABASE.md`; endpoints: `API.md`; work: `TASKS.md`.

## 0. Scope

- **Product:** a marketplace where members (spas, salons, therapists) list deals, therapists and
  products by branch, and customers find, buy and book them. One admin console under
  `/account/*` serves every staff persona; what each sees comes from their permissions.
- **Terminology (approved 2026-12-23):** users read **Vendor** everywhere: UI, emails, SMS,
  notifications, document titles and error messages. **Member** stays only as an internal
  identifier (Prisma `Member` models, the `member` role key, `members.*` permission keys, the
  `/members` API paths, audit action names); it is never shown to a user. The SMS wording must
  match the DLT-registered templates in `SMS-TEMPLATES.md` byte for byte.
- **Stack:** React 19 + Vite storefront and console (`apps/msd`, green M3 theme), Express +
  Prisma + PostgreSQL API (`apps/msd-api`), shared M3 components (`packages/shared-ui`).
- **Principles:** WCAG 2.2 AA and SEO are baseline, not extras; no fabricated data (no ratings
  until reviews exist); copy lives in `apps/msd/src/content.json`; M3 colour roles only
  (60 surface / 30 container / 10 primary for actions); free tiers before paid services.
- **Module order** (same in every msd doc): 1 Admin and staff, 2 Members, 3 Customers and orders,
  4 Storefront, 5 Static content, 6 CTA banners, 7 Home slider, 8 Masters, 9 Payments, payouts and
  reports, 10 Analytics, 11 Social media, 12 Platform, security and release.

## 1. Admin and staff

### 1.1 Roles

Seven fixed system roles; none can be deleted. Custom roles are not needed now, so role create,
clone and delete are locked (R1).

| Key | Role | What they do |
|---|---|---|
| `super_admin` | Super Admin | Full access: create, edit, delete, everything (`isSuperAdmin`) |
| `admin` | Admin | Same as Super Admin, but cannot delete anything |
| `marketing` | Marketing | View members, branches, deals, therapists, products; manages website content |
| `sales` | Sales | Creates members and their branches, deals, therapists and products |
| `member` (was `vendor`) | Member | The deal company: logs in, updates own profile, uploads documents, creates own branches, deals, therapists and products |
| `support` | Support | Contacts customers or members about issues; view only; can raise a refund request, never issue it |
| `customer` | Customer | Storefront buyer; not part of the console matrix |

### 1.2 Permission matrix

V view, C create, E edit, D delete; scope A = all records, O = own records only (a member sees only
their own). The 14 permission keys replace the old ~40 overlapping rows.

| Resource (key) | Super Admin | Admin | Marketing | Sales | Member | Support |
|---|---|---|---|---|---|---|
| Members (`members`) | VCED A | VCE A | V A | VCE A | VE O | V A |
| Branches (`branches`) | VCED A | VCE A | V A | VCE A | VCE O | V A |
| Deals (`deals`) | VCED A | VCE A | V A | VCE A | VCE O | V A |
| Therapists (`therapists`) | VCED A | VCE A | V A | VCE A | VCE O | V A |
| Products (`products`) | VCED A | VCE A | V A | VCE A | VCE O | V A |
| Orders (`orders`) | V A | V A | - | V A | V O | V A |
| Customers (`customers`) | V A | V A | - | V A | V O (customers who ordered from them) | V A |
| Content (`content`) | VCED A | VCE A | VCE A | V A | - | V A |
| Payments and payouts (`payments`) | V A | V A | - | - | V O | - |
| Reports (`reports`) | V A (overall) | V A (overall) | - | - | V O | - |
| Staff users (`staff-users`) | VCED A | V A | - | - | - | - |
| System settings (`settings`) | VE A | V A | - | - | - | - |
| Logs (`logs`, login history) | V A | V O | V O | V O | V O | V O |
| My profile (`profile`) | VE O | VE O | VE O | VE O | VE O | VE O |
| Masters (`masters.*`) and dashboard | VCED / dashboard | VCE / dashboard | V / dashboard | dashboard | dashboard | dashboard |

Extra actions (granted on top of the matrix, never beyond):

| Action | Permission | Who |
|---|---|---|
| Member status (activate, make inactive, suspend) | `members:status_change` | Super Admin, Admin |
| Member document approve / reject | `members:approve` / `members:reject` | Super Admin, Admin |
| Remind a member now about documents | `members:status_change` | Super Admin, Admin |
| Member delete | `members:delete` | Super Admin only |
| Order cancel | `orders:status_change` | Super Admin, Admin |
| Raise a refund request | `orders:custom` | Support, Admin, Super Admin |
| Approve or reject a refund | `orders:approve` | Super Admin, Admin |
| Customer block / unblock | `customers:status_change` | Super Admin, Admin |
| Payout release to members | `payments:approve` | Super Admin only |
| Report export | `reports:export` | Super Admin, Admin |

Sales gets no status change, approve, reject, export or delete. Members view their own orders
only and never change an order's status, for deals or products (D27).

### 1.3 Rules that apply everywhere

1. Members never delete. "Edit" includes pausing or unpublishing their own branch, deal,
   therapist or product.
2. Orders, payments and customers are never hard-deleted; use Cancel, Refund and Block.
3. Super-admin-only actions (`members:delete`, `payments:approve`, `staff-users:delete`,
   `settings:edit`, every delete on branches, deals, therapists, products) cannot be granted to
   another role.
4. "Own" scope is enforced on the server for every route; a foreign record returns 404.
5. A preview ("Login As") session is read-only for payouts, deletes, status changes, refunds,
   staff users and role grants. A Super Admin cannot be impersonated.
6. **Saving an unchanged form does nothing** (decided 2026-12-08). On every edit form (profile,
   branch, deal, product, therapist, role details and widgets, CMS content, masters, settings,
   commission override) a Save with no real change makes no API call and shows "No changes
   to save." on the app snackbar (`success` variant). "Unchanged" compares the form values with the stored
   record (what the last load or save returned), not whether an input event happened: blank and
   missing values match, text is trimmed, a number matches its string, a field changed and put back
   is unchanged. Create flows are never skipped. The one shared helper is
   `apps/msd/src/utils/dirty.ts` (`hasChanges`, `skipIfUnchanged`, `skipUnless`). Where a
   record's own fields do not show a change (a deal's therapist ids, a package card), the form
   compares those too, so a real change still saves.

### 1.4 Staff users, settings, logs, profile

- Staff users are created only with the roles super_admin, admin, marketing, sales, support; the
  last active Super Admin cannot be deactivated or deleted.
- System settings are a key allowlist (no secrets). The support contact used in member notices is
  `SUPPORT_EMAIL` / `SUPPORT_PHONE` until the settings table exists (D22).
- Login history: Super Admin sees all, everyone else sees their own.
- My profile: name, phone, email, avatar; phone and email changes go through OTP.
- OTP delivery is backend-configured with `OTP_PROVIDER=sms|dummy`. Dummy mode is local/testing
  only: Admin, Member, Sales, Marketing and Support use environment-configured role OTPs with
  their own registered mobile; user roles always come from the database. Super Admin uses only
  its separate `SUPERADMIN_LOGIN_MOBILE` + `SUPERADMIN_LOGIN_OTP` and an existing active
  `super_admin` account. OTP credentials are never stored in Prisma, logged, or sent in API
  responses. Dummy mode sends no SMS and is rejected in production; SMS mode retains the
  existing random, expiring OTP flow. These staff roles authenticate with their
  registered mobile, not email; Super Admin also cannot use Google login. Customer phone login
  uses the registered phone and fixed OTP `111111` in dummy mode; customer email
  login remains on the existing email OTP flow.

## 2. Members

### 2.1 Lifecycle

| State | Meaning |
|---|---|
| Active | Default at creation. A welcome message goes out by SMS and email. |
| Inactive | Business pause. The member logs in and sees everything (orders, customers, own catalog) but cannot change anything existing or add anything new, and sees a view-only banner on every screen. Their items are hidden from the website. Admin can return them to Active at any time; everything comes back as it was. |
| Suspended | Admin action, reason required (10 to 500 characters). The member cannot log in (open sessions end at once), everything they own and their profile disappear from the website, and they get an email and SMS with the reason, the support contact and the steps to return. A suspended member who tries to log in sees the same message. Customers who already paid are honoured by default; Admin can refund. |
| Archived | What Delete does (D36): Super Admin only, only from Suspended. Hidden everywhere (the default members list too, an Archived filter shows them), every record and file kept, owner cannot log in. Restore brings the member back as Inactive. |

- **Journey (item 6, 2026-10-29):** Active → Inactive → Suspended → Delete (Archived), one step at a
  time; Active cannot jump to Suspended ("Make the member inactive first"). Every step can come
  back: Inactive and Suspended reactivate to Active, Archived restores to Inactive. The console
  shows the next blocked step disabled with its reason, and only the action whose panel is open is
  filled.
- **Member page overview (item 7):** between the header and the tabs, dashboard-style cards
  (`StatTile`, shared with the admin dashboard): Status, Documents (complete or incomplete, due
  date), Branches, Deals, Therapists, Products (all, with how many are live), Customers, Orders.
  Each card opens its tab, Orders the filtered orders list, when the viewer may; plain otherwise.
  The header keeps the status and documents chips; the banners give the suspension reason.
- **Profile form (item 8):** one clean form, plain titled sections (Business details, Owner,
  Registered address, KYC documents, Bank details), two columns up to 960px and one on phones,
  State and City from the India location list. Save is never disabled without a reason: it
  validates on click and names what to fix; the save bar sits after the last field with Discard.
- **Notices:** every change sends the member an email and an SMS (inactive, suspended, active
  again, archived, restored) and emails every staff user holding `members:status_change`.
- Status can change at any time, even with no branches or deals.
- Branches, deals and therapists keep their own status. The storefront shows an item only when the
  member, the branch and the deal are all active, so reactivation restores everything.
- Every status change is written to the status history and audit log with who and why.

### 2.2 Onboarding

Staff (Sales or Admin) create every member with a short form (owner first and last name, mobile,
email, business name) and share the login details (D9). There is no public self-registration. The
member then completes the profile, branches, deals, therapists and products, and sees their order
history and customers.

### 2.3 Documents

A member is trusted from creation. Documents are a compliance follow-up, never a gate: a member
with incomplete documents can still publish.

- Required: Aadhaar card, PAN card, GST number. States: Missing, Submitted, Approved, Rejected
  (with reason), Expired. "Complete" means all three are Submitted or Approved.
- The member page shows "Documents complete" or "Documents incomplete" and the due date.
- Support sees only which document types are uploaded and their status, never the files.
- Files are private and opened with expiring links. Aadhaar and PAN show masked; the full number
  is stored encrypted, never in plain text, never in a response or log (D3). GST format is
  validated on entry. Uploads by staff on a member's behalf show "uploaded by <user> for member".

### 2.4 Document reminders and the suspension review flag (decided 2026-10-17)

| Day (from creation) | Event |
|---|---|
| 14 | Documents due. Reminder 1 of 3 by email and SMS, listing the exact documents still needed |
| 21 | Reminder 2 of 3 |
| 28 | Reminder 3 of 3, the final one: "If they are not received, an admin may suspend your account" |
| 35 | Flagged **Ready for suspension review** (D4: one week after the final reminder) |
| any later day | Super Admin or Admin decides, with the reason prefilled "Documents not completed". The system never suspends on its own. |

- Only Active and Inactive members get reminders. A missed day sends only the next reminder, and
  reminders stay at least 7 days apart.
- When the member is flagged, everyone whose roles grant `members:status_change` gets a bell
  notification.
- The flag clears automatically once documents are complete, and on reactivation.
- **Remind now:** staff with `members:status_change` can send one extra reminder per member per
  24 hours, outside the schedule. It does not move the schedule.
- The job runs daily at 10:00 IST (D14: Railway cron calling a secured endpoint).

### 2.5 Member detail page

Header: name, status, documents chip, due date, review flag badge, total customers and total
orders (P10-49: distinct customers and orders with an order line from the member; "N customers"
links to the Customers tab for `customers:view`, "N orders" to `/account/orders?vendorId=` for
`orders:view`, plain numbers otherwise), and only the actions the viewer may use (Make inactive,
Suspend, Reactivate, Delete, Remind now). Tabs: Profile, Documents, Branches, Deals, Therapists,
Products, Customers (`customers:view`; the member's customers with contact details, D12),
Activity (status history, document events, reminders, review flag). The All members list filters by status, documents incomplete and ready for review in
one grouped Filter menu, with distinct tonal colours per status.

### 2.6 Catalog flow

1. A member creates, edits, pauses or unpublishes own branches, deals, therapists and products;
   never deletes.
2. A deal belongs to exactly one branch. A therapist belongs to exactly one branch and may be on
   several deals of that branch.
3. A product belongs to the member, not a branch.
4. Sales and Admin create the same objects on a member's behalf; only Super Admin deletes.
5. Creation order: member → (staff-made categories) → branch (state first, then city, from the
   India location list) → deals (at least one package; therapists picked from that branch or
   created inline) → products. No branch, no deal (§2.7).
6. Categories and subcategories are created by staff and open to every member (D10). Type rules
   stay: deals need a `SERVICE` category, products `PRODUCT`, therapist specialization `THERAPY`.
7. One deal holds package options (`DealPackage`: name, duration, people, price, inclusions);
   options that differ by service become separate deals (D13, widened by D32).
8. Deals publish without an approval step (D6, task P3-15).
9. All long text is written in the rich text editor and stored as sanitized HTML; titles, brand,
   badge, short description, summary, benefits and how-to-use items stay plain text (D18, D20).

### 2.7 Deals: fields, forms, page and search (decided 2026-10-26, built 2026-10-27)

One field set used by the schema, the API, the console form and the storefront page, grouped the
same way everywhere. Tasks DL-01 to DL-14 (`TASKS.md` §2); data `DATABASE.md` §2 (S18 to S24);
endpoints `API.md` §2.1, §2.2, §4.

**Order of creation (member or staff on the member's behalf)**

1. **Branch first.** The branch form starts with **State** (select from the India location list),
   then **City** (cities of that state), then name, address lines, pincode, Google Maps link,
   phone, email and opening hours. State and city are required and must match the list exactly, so
   the branch lines up with the storefront location (city chip, `/deals/:city`, the per-state home
   slider). An unknown state or city returns 422.
2. **Then the deal.** The deal form asks for the branch first. A member with no branch sees "Add
   a branch first" with a link to the branch form instead of the deal form; the API refuses a
   deal whose branch is missing or belongs to another member (404). The branch can't change after creation; use **Copy to branch** to sell the
   same deal at another branch.
3. **Therapists on the deal** come only from the deal's branch: tick existing ones, or create a
   new one inline (type, name, gender optional). The new therapist always gets the deal's branch
   and member from the server. Therapists stay optional on a deal.

**Fields, in form and page order**

| Group | Field | Rule | Who sets it |
|---|---|---|---|
| Basics | Branch | Required, own member's branch, fixed after create | member, staff |
| | Category, Subcategory | Active `SERVICE` category; subcategory its child, optional | member, staff |
| | Title | 5 to 120 characters, plain text | member, staff |
| | Tagline | Up to 140 characters (today's `shortDescription`); h1 subtitle and meta description | member, staff |
| | Slug | Generated from title + member + city (see URLs); the member edits it while Draft only; staff may change it later | server, member, staff |
| Media | Images | 1 to 10, JPG/PNG/WebP up to 5 MB each, drag to reorder, one cover, alt text per image (up to 125 characters, defaults to the title) | member, staff |
| | Video | Optional, one | member, staff |
| Packages | Package cards | 1 to 10 active packages (see Packages) | member, staff |
| Description | Highlights | Up to 6 bullets, 80 characters each, plain text | member, staff |
| | Description | Rich text, up to 5000 characters ("What you get") | member, staff |
| Availability | Sale starts, sale ends | Optional dates; ends after starts; drives "Ends in" and the Expire soon tag | member, staff |
| | Valid for | Days after purchase the voucher can be used, 1 to 365, optional | member, staff |
| | Total stock | Optional; sold out at 0 | member, staff |
| | Limit per customer | Optional, 1 to 20 units | member, staff |
| Redemption | Booking required | Yes / No, default Yes | member, staff |
| | Booking instructions | Rich text, up to 2000 characters (today's `notes`) | member, staff |
| Fine print | Cancellation | Free up to 24 h before, Free up to 48 h before, or Non-refundable; plus an optional note (500) | member, staff |
| | Eligibility | Up to 6 short items, 40 characters each ("Women only", "18+") | member, staff |
| | Terms and conditions | Rich text, up to 5000 characters; the page links the site Terms of Service under it | member, staff |
| FAQs | Questions | Up to 10 question (200) and answer (1000) pairs, ordered | member, staff |
| Therapists | Linked therapists | From the deal's branch, or created inline | member, staff |
| Publish | Status | Draft, Active, Inactive | member, staff |
| Computed | Prices "from", discount %, currency INR, tag, bought count, sold out | Never typed in, never accepted from the client | server |

Removed fields: `policy` (moves to the cancellation note), `notes` (becomes booking
instructions), `discountPercent`, `salePrice`, `originalPrice` and `durationMinutes` as inputs
(the server derives them from the packages), legacy `images` JSON. Not added: redemption type
(msd has one flow: buy, then visit the branch), blackout dates (no slot booking yet; members write
them in the terms), regulatory disclaimers (site-wide Terms of Service), "why grab this offer"
(covered by highlights, tag, countdown and discount), ratings and reviews (ST-22).

**Packages (cards)**

- Each package is a card: name (optional, 80; shown as "{duration} min" when empty), duration in
  minutes (15 to 480), people (1 to 6, "For 2 people"), price, original price (optional, not
  below the price), what's included (up to 8 items of 80), Active switch. The card shows the
  discount % it computes.
- **Create screen:** add, edit and remove cards before the first save; all cards are sent with
  the deal.
- **Edit screen:** each card saves on its own (Add package, Edit, Delete); the order is drag to
  reorder.
- Duration plus people must be unique within a deal (a 60-min single and a 60-min couple package
  can sit together).
- Delete: refused with 409 "Deactivate it instead" when the package is in a cart or an order;
  the last active package can't be deleted or deactivated (409 `LAST_PACKAGE`).
- The cheapest active package sets the deal's "from" price, original price and discount.

**Publishing**

- No approval step (D6). A member's new deal starts as Draft; the member or staff set Active.
- Active needs: at least 1 image, 1 active package, an active branch and an active member.
  Otherwise 422 lists what is missing, and the console shows it as a checklist.
- Members never delete deals (§2.6). Delete is Super Admin only and refused with 409 when the
  deal has orders or cart lines.

**Who does what** (matrix §1.2, row Deals)

| Action | Member (own) | Sales | Admin | Super Admin | Marketing | Support |
|---|---|---|---|---|---|---|
| View deals in the console | yes | all | all | all | all | all |
| Create, edit, packages, media, therapists, Copy to branch | yes | all | all | all | no | no |
| Status (Draft, Active, Inactive) | yes | all | all | all | no | no |
| Delete | no | no | no | yes | no | no |
| Popular tags, promotions, home slider picks | no | no | no | yes | yes | no |

A member who opens another member's deal, branch, package or therapist gets 404.

**Storefront deal page** (`/deal/:slug`)

1. Breadcrumb: Home › Deals in {City} › {Category} › {Title} (BreadcrumbList JSON-LD).
2. Gallery: large image with the tag and discount, a thumbnail strip on desktop, swipe with dots
   on phones, video as the last slide; a click opens a full-screen view with arrow keys, Escape
   and a counter ("3 of 7"). Real alt text on every image.
3. Chips: subcategory or category, member name (links to the member page), city.
4. h1 title, tagline, highlights list.
5. Price for the selected package: price, struck original price, % off.
6. Package cards (radio group): name, duration, "For N people", what's included, price.
7. Buy box: quantity (capped by stock and the per-customer limit), total, Add to cart, wishlist,
   share; "Sold out" replaces Add to cart at 0 stock; "{n} bought" from 10 paid order lines;
   "Ends in {d}d {h}h" within 7 days of the sale end.
8. Accordions: What you get (description), How to redeem (booking required, instructions, valid
   for N days), Cancellation (policy and note), Fine print (eligibility, terms, link to Terms of
   Service).
9. Therapists at this deal (`TherapistCard` rail), when linked.
10. Location and hours: branch name, address lines, city, phone, Get directions, single-branch map
    (ST-26), opening hours.
11. About the business: logo, business name, about text, website, "See all deals from {member}".
12. FAQs (accordion, FAQPage JSON-LD).
13. More deals in {Category} near {City}, then the `DEAL_BOTTOM` banner.

**URLs and search engines**

- Deal URL: `/deal/{slug}`, slug = `{title}-{member}-{city}` in lowercase ASCII with hyphens, up
  to 90 characters, for example `/deal/swedish-full-body-massage-zen-spa-pune`; a numeric suffix
  on conflict. The slug is fixed once the deal first goes Active, so shared links never break;
  only staff can change it after that, and the old slug is kept on the deal and still opens it.
- Old `/deal/{uuid}` links and old slugs open the deal and replace the URL with the current slug;
  the canonical tag always carries the current slug.
- Title tag: "{Title} at {Member}, {City} | MSD" (up to 60 characters, the member and city kept
  first when trimmed; the deal title is cut on a word break). Meta description: the tagline, else the first 155 characters of the
  description. Open Graph image: the cover image.
- JSON-LD: `Service` (name, description, image list, `areaServed` city, provider `LocalBusiness`
  with address, geo, phone, opening hours), `AggregateOffer` (low and high package price, INR,
  offer count, `availability` InStock or SoldOut, `validThrough` = sale end), BreadcrumbList,
  FAQPage when FAQs exist. No rating markup until reviews exist.
- Every Active deal is prerendered and listed in `sitemap.xml` with `lastmod` = updated date.
  Draft, Inactive or hidden deals return the not-found page with `noindex`.
- Search: the header search, `/explore?q=` and `GET /catalog/deals?search=` match the deal
  title, the member's business name, the category and subcategory names and the branch city,
  case-insensitive, ranked title match first, then member, then the rest.
  The member page (`/vendor/:slug`) lists all of the member's active deals, so a search for the
  member name lands on both.

## 3. Customers and orders

- Customers sign in with OTP or Google and use cart, wishlist, checkout (Razorpay or COD), order
  history, payments and support requests. They have no console grants (R8).
- **Checkout details (item 2.2, D37):** checkout and payment need a signed-in customer (page guard
  and API). The form fills from the customer's profile and saved address; State is a list from the
  India location list and City lists that state's cities (City locked until a state is chosen,
  cleared when the state changes). Every field is required; Continue saves the address on the
  account, so the next checkout starts filled. The profile page (`/my-account`, `/account/profile`)
  shows and edits the same saved address with the same State and City lists, saved through
  `PUT /users/me/address`; it never reads the address from an order. Layout (no page CSS):
  `PageSection` + `SplitLayout`; h1 and a `StepIndicator` (Your Details, Payment); each step is a
  `FormPanel` (on the page surface, no card: blocks and the button footer split by dividers); the details
  form on `.form-grid` with a `FormField` per control (its error as an alert; City keyed by the
  state so the saved city shows) with Back to cart beside Continue; the payment step shows Delivering to with Edit details, a
  `RadioCardGroup` for Online or Cash on delivery (chosen card on secondary-container), the amount
  and Back / Pay; a `SummaryPanel` beside both steps lists the lines as receipt rows with the
  total. 60 = surface, 30 = the summary panel and the chosen card, 10 = primary on the current
  step, the Pay or Continue button and the total. Every string is in `content.json`.
- **Line cards (item 2.3):** the cart and both checkout steps show each line as its own card
  (`PurchaseLineCard`, built by `utils/cart-items.ts` from a cart item or an order item): type tag,
  title, the member's name and branch inside the card, duration, quantity and price. Title and
  image open the detail page in a new tab, and the title says so to screen readers.
- **Cart actions (item 2.1):** each cart card has a select checkbox, the quantity stepper, Move
  to wishlist (deals and products; therapists have no wishlist) and Remove. Select all plus
  Remove selected removes several lines at once (one clear call when every line is selected,
  otherwise one call per line); Move to wishlist adds the item first and only then removes it
  from the cart, so a failed add keeps the line. Layout (no page CSS): `PageSection` +
  `SplitLayout`; h1 with the item count (`SectionHead`), the Select all toolbar, the line cards
  (prices on-surface), and a `SummaryPanel` beside them (surface-container, the 30; subtotal,
  total in primary, the 10, with Proceed to Checkout). An empty cart is a neutral `StatusPanel`
  with Explore Deals. `QuantityStepper` is shared with the detail pages.
- **Order notices (item 3, D38):** the customer gets an email when an order is confirmed (online
  payment verified, webhook captured, or cash on delivery) and when an online payment fails
  (signature check failed or the `payment.failed` webhook), at the checkout contact email, else
  the account email. One email covers every order of a combined checkout and lists each line with
  its member, the total, the order links and the support contact. SMS goes out only when that
  notice's DLT template id is set. Local test accounts (`DEV_OTP_IDENTIFIERS`) see the notice in
  the API console. Sends run after the commit and never undo a payment. Payments settled by
  another attempt (`already settled`) send nothing.
- **Order result page (item 3):** checkout always lands on `/orders/:id/confirmation` (signed in,
  `noindex`): after cash on delivery, a verified payment, a failed verification, or closing the
  Razorpay window after a failed attempt (`?payment=failed`). The page reads the order from the
  server, so the URL never decides the result: confirmed or completed shows the thank-you page
  (contact email, lines with their member, total, View order); unpaid with a failed latest
  payment, or reported failed, shows payment failed with Pay now (back to checkout for the same
  order); unpaid otherwise shows waiting for payment; cancelled says so; a load error offers Try
  again. Focus moves to the h1. Layout: `SplitLayout` with a `StatusPanel` (panel and text in the
  outcome's M3 role pair: confirmed = primary-container, the brand green; failed and load
  error = error-container (with error-role buttons); waiting and cancelled = surface-container; icon badge, h1, text, order
  number and date, actions, help link) and a
  `SummaryPanel` beside it (item count, lines as receipt rows, prices on-surface; only the total
  and the actions take primary, the 10); stacked on phones; no page CSS.
- **Customer account pages** (`/my-dashboard`, `/my-account`, `/orders`, `/my-account/cart`,
  `/my-account/support`): one shell (`MyAccountLayout`), the sidebar on surface-container (the
  30, active link on secondary-container, a themed focus ring for keyboard only) beside the page
  on surface (the 60); every page an h1 (`SectionHead`) and `noindex`; all copy in `content.json`
  (`myAccount`, `customerDashboard`, `profileSettings`, `orders`, `support`). Dashboard: four
  `StatTile` counts that open each list, then the latest three orders. Profile: Contact details and
  Delivery address as two `FormPanel` blocks, each with its own save. Orders: All / Cancelled
  (`ChipNav`), each order a `SummaryPanel` receipt named by its short number with date, item count
  and a tonal status badge; one checkout can hold lines from several members, so every line shows
  its own image, member and branch and opens its detail page in a new tab. Cart: the cart page,
  flush in the column. Support: one `FormPanel` request form.
- **Order page** (`/orders/:id`, `noindex`, no page CSS): breadcrumb (Home, My orders, the short
  number), h1 `Order ORD-XXXXXXXX` with the date and the tonal status badge, one `StepIndicator`
  for the whole order (Order placed, Confirmed, then Delivered when it holds a product or Completed
  for services; Order placed, Cancelled for a cancelled order), a failed-payment `StatusPanel`
  (error) or a refund `StatusPanel` (cancelled and paid), the Items list (`PurchaseLineCard`s with
  their own image, member, branch and new-tab link), the delivery address for product orders, and
  a `SummaryPanel` beside it (Payment, Paid via, Placed on, Total; Pay, Download invoice, Cancel
  order). Cancel asks in the app dialog ("Keep order" / "Yes, cancel order").
- Staff block or unblock a customer with a reason (`customers:status_change`); customers are never
  deleted.
- **Refunds (D11):** Support raises a refund request; Admin or Super Admin approves or rejects
  (reject needs a reason). Partial refunds are allowed up to paid minus already refunded; payment
  must be `PAID` or `PARTIALLY_REFUNDED`.
- **Support access (D12):** Support sees name, phone, email and order lines, never payment gateway
  ids.
- **Member's own customers (D19, decided 2026-10-28):** name, city, order count, last order date;
  no phone or email unless an order is open. "Open" means the customer has a `CONFIRMED` order
  with this member (paid, not yet completed); `PENDING_PAYMENT`, `COMPLETED` and `CANCELLED` are
  not open. City is the shipping city of the customer's latest order with this member that has
  one, else empty. Staff on the member's page keep full contact details (D12).

- **Deal/Therapist QR redemption (D41, 2026-11-21) and the scan-only, no-OTP redesign (D41.1,
  2026-11-23):** payment confirmation creates one `PurchaseEntitlement` per purchased unit (an
  opaque `voucherCode`, no PII, no sequential id ever exposed). D41 first added a QR scan/one-tap
  path alongside the existing manual-code/OTP wizard; D41.1 then retired the OTP wizard and manual
  code entry entirely — **scanning the QR is now the only way a service voucher is identified**,
  and every vendor screen is a single plain-language action. This section describes the current
  (D41.1) design; D41's original OTP wizard no longer exists.
  - **Who gets a QR:** every `SERVICE_SESSION` entitlement — a Deal purchase or a direct Therapist
    booking, one QR per purchased unit (quantity 2 gets 2 separate, independently redeemable
    QRs). Products never get a QR and are never scanned — a `PRODUCT_PICKUP` is closed with one
    "Picked up" tap, a `PRODUCT_SHIPPED` with the existing carrier/tracking Ship form, both from
    the vendor's own order list (the voucher code there comes from the row, never typed).
  - **30-day QR validity, independent of the deal's own window:** the QR is scannable for exactly
    30 days from payment confirmation (the entitlement's own creation time). This does **not**
    replace or extend the deal's existing, separately configurable `validityDays` (§2.7: 1 to 365
    days, optional, never expires if unset) — the two never interact. Entitlements created before
    this expiry column existed were backfilled once (`createdAt + 30 days`, scoped to still-open
    rows only — migration `20261123120000_backfill_service_qr_expires_at`) so the cutover never
    orphaned anything already in flight.
  - **Customer view:** the order detail page shows, per purchased unit, the QR image, order
    reference, purchase date, expiry date, remaining validity, and a status — Active, Redeemed, or
    Expired. No QR is ever shown for an unpaid order (no entitlement exists until payment
    confirms) or once the entitlement is redeemed, cancelled or refunded.
  - **Vendor screens (no tabs, no stepper, no typed codes):**
    1. **Orders** (`/account/vendor-orders`) — one "Scan customer QR" button, "Services waiting"
       (open deal/therapist entitlements, oldest first — no action here, only a scan advances
       one), "Products to give or send" (`PRODUCT_PICKUP` → Picked up / Ship instead,
       `PRODUCT_SHIPPED` → a Shipped status line), then the existing order history, unchanged.
    2. **Scan QR** (`/account/vendor-orders/scan`) — camera only. Every decode runs the real
       server-side check before navigating anywhere ("Checking…"); only a `VALID` result
       navigates onward. Every other result (including a decoded string that isn't a voucher at
       all) shows its plain-language message inline and the camera keeps scanning — one check in
       flight at a time, never a duplicate request for the same decode.
    3–5. **Voucher Fulfilment** (`/account/vendor-orders/verify/:code`) — re-runs the full check
       on every mount, so typing this URL directly behaves identically to a fresh scan. It is also the
       way to re-check a past scan: each row of the Services scanned history
       (`/account/vendor-orders/history/services`) has a **Verify voucher** action that opens this
       page (Back then returns to the list); a delivered product has no QR, so its history row only
       offers View order. Renders
       purely from `{result, entitlementStatus}`: `ACTIVE` → "Valid voucher" + one "Start service"
       button; `STARTED` or legacy `OTP_REQUESTED` → "Service in progress" + one "Service done"
       button; `ALREADY_USED` (⇔ `COMPLETED`) → the finished/payout-eligible screen with "Scan
       next customer" and "Back to orders"; anything else is a read-only error card.
    6. **Order Detail** (`/account/vendor-orders/:orderId`, new) — order id/date, customer phone,
       paid amount, one row per item with its own status/action (the same Picked up/Ship/Record
       delivery evidence actions as the Orders page, plus the static Waiting for scan/In
       service/Completed labels for a service line).
  - **Scan error copy (exact, plain words):** "Already used on `<date, time>`", "Expired on
    `<date>`", "This voucher is for another spa", "Payment not completed", "Products don't need a
    QR. Use the Picked up button on the orders page.", "This QR isn't a My Spa Deal voucher"
    (an unreadable/unknown code), "This purchase was cancelled or refunded", "This voucher needs
    admin review — contact support".
  - **Classification (`voucher.service.ts#classifyVoucher`, backend):** an 8-value
    `VoucherScanResult` — `VALID`, `ALREADY_USED`, `EXPIRED` (now actually enforced — it was dead
    code under D41), `CANCELLED_REFUNDED`, `WRONG_MEMBER_BRANCH`, `PAYMENT_NOT_COMPLETE` and
    `NEEDS_REVIEW` (split from one combined bucket), `NOT_QR_ELIGIBLE` (a product code). Order of
    checks: ownership first (never leak a voucher's state to the wrong vendor), then QR
    eligibility, then closed/blocked states, then payment/order problems, then already-used, then
    the 30-day window, then `VALID`.
  - **No OTP anywhere, no manual code entry anywhere:** `requestCompletionOtp`/`completeVoucher`
    and their routes are deleted outright; `CompletionOtpChallenge` rows from before this change
    are left as harmless historical data. `finishService` (renamed from the QR-era `redeemViaQr`)
    and the new `markProductPickedUp` both accept the entitlement's prior-OTP state
    (`OTP_REQUESTED`) as equivalent to `STARTED`/`ACTIVE` respectively, so nothing stuck mid-OTP
    before this change was orphaned by removing the escape hatch.
  - **Vendor-visible customer phone is now plain, not masked** — the vendor needs to actually
    contact this specific paying customer; email is dropped from every vendor screen entirely (no
    screen needs it).
  - **Duplicate and concurrent redemption:** still atomic, the same guarded-update discipline
    every voucher state change uses — two simultaneous attempts on the same voucher can only ever
    produce one success; the loser always sees a clean conflict, never a second completion.
  - **Settlement:** `finishService`/`markProductPickedUp` feed the identical payout-hold pipeline
    (§9) the deleted OTP wizard fed — which path closed the entitlement makes no difference to
    payout timing or amount.
  - Redeeming a purchased unit never changes the master Deal's or Therapist's own catalog status;
    the listing stays exactly as it was before redemption.
  - **Voucher-code guessability (flagged, not fixed):** `voucherCode` is a sequential,
    base36-encoded Postgres counter (`lib/voucher.ts#nextVoucherCode`), not cryptographically
    random. Left as-is for this change — cross-vendor ownership checks already block the main
    risk (one vendor can never redeem another vendor's voucher regardless of knowing the code) —
    revisit separately if ever needed.

### 3.x Vendor console polish (frontend, built 2026-12-07)

- **Scanner placement:** the Orders "Scan customer QR" button is a sticky bar at the bottom of the console scroller, centred in the main column (never the viewport, so the sidebar is excluded whether open, collapsed or an overlay). The Scan page centres its camera panel in the main area on both axes. Scanner logic is unchanged.
- **Verify voucher page** (`/account/vendor-orders/verify/:code`): header with code and a status badge, a Service / Customer / Payment facts card, and a sticky action bar with helper text and labelled buttons ("Start service", "Mark service as done", "Scan next customer", "Back to orders"). After an action the page re-verifies in place, so the next state's button is visible and enabled at once.
- **Dashboard:** a vendor (owns a member business per `bootstrap.member`, no `reports:view`; not keyed off a permission key, since `vendors` was renamed `members`) sees one "Your business" group of seven `StatTile` cards from the vendor-scoped `GET /dashboard/stats` (orders, revenue, deals, branches, customers, products, therapists). A card links only when the user holds the matching `vendor-portal.*:view`. Staff keep the marketplace groups.
- **Business Profile:** one `sky-badge` (status tone) sits right of the page heading; the form has no status line. The save bar is in normal flow after the last field on every tab (not sticky, so it never covers fields). `Profile updated successfully.` shows as a snackbar only after `PATCH /vendors/me` resolves; a failure shows the error as a snackbar and keeps the field errors.
- **Tables:** Deals search (title, branch, category) and status filter run on the loaded list. Products search and Active/Inactive filter go to `GET /vendors/me/products` with real paging. Customers search goes to `GET /vendors/me/customers?search=` (name, phone, email); the staff view of a member's customers has no search.
- **Products:** Edit opens on the first click (dialog always mounted, opened from an effect). Delete asks "Delete '<name>'? This can be undone." with Yes / No and reports the result in a snackbar. Wording to confirm: the API delete is permanent today.
- **Customer detail:** `CustomerDetailOrders` takes `showVendor` (default true); the vendor portal passes false.
- **Vendor Earnings & Payouts (`/account/vendor-payments`, rules):** read-only, `vendor-portal.payments:view`. Four balance cards (Service Pending, On Hold, Ready for Payout, Received). Payout details (bank, UPI) are not repeated here; they live in Business profile → Bank details. The order-wise statement is server-side searchable and paginated (newest first) with the columns Purchase (+ voucher and order), Customer paid, MSD fee, Your share, Payout status; the single row action opens the vendor order page `/account/vendor-orders/:orderId` (never the scan page). A voucher whose hold has ended reads Ready for payout. Payout history is a visible table (date, amount, vouchers, reference, status). A voucher's share is its member share plus adjustments; FAILED and VOID vouchers count nowhere. The vendor reads `GET /settlements/me/earnings`, not the admin detail route, which is now staff-only.
- **Vendor Customers list (rules, D19 applies):** columns Name, City, Orders, Last Order, Contact. Contact is one cell: phone on the first line, email beneath it, shown only while the customer has an open order (a `CONFIRMED` order with this member, `hasOpenOrder`); otherwise "Hidden until an order is open". Staff on a member's Customers tab always see contact (D12) and their View action opens `/account/customers/:id` (needs `customers:view`); the member's own View opens `/account/vendor-customers/:id`. On that page the orders table is searchable (`search` param of `GET /orders`, member-scoped server-side) and its View action opens `/account/vendor-orders/:orderId` (a member lacks the staff `orders` permission, so `/account/orders/:id` would bounce to the profile), with Back returning to the customer. The table's status column for a member is the fulfilment status derived from the order's vouchers (Pending, In progress, Completed, Cancelled, Pending payment), not `order.status`, which stays CONFIRMED after payment until staff change it by hand. The vendor Orders page (`/account/vendor-orders`) follows the same rule: its "All orders" table shows that fulfilment status, the Service Scanned and Product Delivered tiles open `/account/vendor-orders/history/services|products` (searchable, paginated vouchers with dates, each row opens its order); its status filter (Pending, In progress, Completed, Pending payment, Cancelled) matches the column (`fulfilment` / `status` params), View Customer opens `/account/vendor-customers/:id`, search covers customer name and the member's own item names only, and every pending-list row links to its order (shipped products: Record delivery). A failed load shows only the error, never an empty table. A member with no customers sees "No customers yet" instead of an empty table; an empty search result keeps the table's own message. No sort, filter, Total Spent or average values until the API supplies them (sort and filter on one page of a paginated list would be wrong).
- **Orders:** the scan button floats at the bottom centre (navigation only). Above each list a count pair from `counts` on `GET /vouchers/pending-fulfilment` (Service Waiting, Service Already Scanned, Product to Send, Product Delivered); absent counts read 0. A started service reads "In progress" when the row carries `entitlementStatus: 'STARTED'`.

### 3.y Vendor table sorting, server-side (PROPOSED 2026-12-15, awaiting review, no code yet)

Why: Products, Orders, Customers and the Payments statement load one page from the API. Sorting
only the rows on screen gives wrong answers, so the API must sort before it pages.

- **Contract (same on all four):** two optional query params, `sort` (a per-endpoint allowlist
  below) and `dir` (`asc` | `desc`). Same shape as `GET /vendors` today. No `sort` keeps today's
  order exactly (newest first; customers: last order first), so nothing changes for existing
  callers. `dir` without `sort` is ignored. A value outside the allowlist is a 400 from Zod,
  never passed to Prisma.
- **Safety:** each endpoint maps an allowlisted key to a fixed Prisma `orderBy` (no raw SQL, no
  caller-supplied column names). Vendor scoping (`vendorId` forced from the signed-in owner) and
  the existing search/filter run first, then the sort, then paging. A second key `id` breaks ties so
  a page never repeats or skips a row.
- **Allowlists:**
  - `GET /vendors/me/products`: `name`, `brand`, `price`, `isActive`, `createdAt`.
  - `GET /orders` (vendor and admin callers): `createdAt`, `customerName`. Not `total` or the
    status column: a vendor's Amount is the sum of their own items and the vendor Status comes from
    the vouchers, neither is a stored column, so sorting them in the database would not match what
    the table shows. Those two columns stay unsortable.
  - `GET /vendors/me/customers`: `name`, `city`, `orderCount`, `lastOrderAt`. The list is already
    built and sorted in memory before paging, so this swaps the comparator only.
  - `GET /settlements/me/earnings` (statement only): `createdAt`, `itemName`. Amount columns are
    derived from entitlement fields; they are added only if the build confirms a stored column
    that matches the shown value. Otherwise they stay unsortable.
- **Frontend (msd):** only columns in the allowlist get `sortable`. The page maps the column key to
  the `sort` value, sends `sort`/`dir` with the other params, and returns to page 1 when the sort
  changes. Deals, Therapists and Payout history already sort in the page and are unchanged.
- **No schema change, no migration.** `docs/msd/API.md` and the OpenAPI schemas gain the two params.
- **Tests (written into TESTING.md before code):** each service passes the mapped `orderBy` plus the
  `id` tie-break and keeps the vendor filter; an unknown `sort` is a 400; no `sort` leaves the order
  unchanged; one vendor can never see another's rows under any sort; each page sends `sort`/`dir`
  and resets to page 1.
- **Open for your decision:** (1) agree with leaving Orders amount/status and the statement amount
  columns unsortable? (2) OK to add `customerName` sort on `GET /orders` for staff too, or vendor only?

## 4. Storefront

- **Shell:** desktop two-row header (logo, location chip, search, wishlist, cart, account; then
  category links and an "All categories" panel); phone header plus a bottom tab bar (Home,
  Categories, Wishlist, Cart, Account), no hamburger. Footer: trust strip, newsletter band (UI
  only until task ST-28), link columns, popular searches ("{Category} in {City}", built from the
  prerendered shell so every prerendered page carries the links; the visitor's city moves first
  after hydration), legal bar, theme switch.
- **Trust claims:** verified spas and therapists, secure payments via Razorpay, instant booking
  confirmation. No rating badge until reviews exist (task ST-22).
- **Location (D40, decided 2026-11-20, tasks ST-52 to ST-60; replaces the "nearest partner city
  within 75 km" rule and `NEAREST_CITY_MAX_KM`):** the visitor's location is always an **exact
  point plus its city and state**, never a partner city centre. Deals are found by distance from
  that point, not by "all deals in a city".
  - **Where it comes from, on every page load, first match wins:**
    1. Saved location (`localStorage`, key `msd.location`): `{ label, latitude, longitude, city,
       state, source }`. Kept until the visitor picks another place.
    2. Browser location: while the browser permission is still unanswered (`prompt`) and nothing
       is saved, the page asks for it on load. Allowed: exact coordinates, turned into city and
       state by reverse geocoding, then saved.
    3. IP location (Vercel headers via `/api/geo`: city, state, rough coordinates), used
       silently when the visitor blocks or the lookup fails. The browser remembers a block, so
       the site never asks again and shows no hint; the visitor can still type a place.
    4. None: pages show the location search (see "No deals" below).
  - **One shared header location trigger** on desktop and phones. It shows "Set location" until
    a place resolves, then shows the place label (for example "Indiranagar, Bengaluru"). It opens
    `LocationSearch`, also used in the header search panel's location step, the sidebar "Your
    location" section and the "No deals" panel. The control shows the current place, a field
    labelled "Search your location" and a "Use my current location" button.
    - Suggestions come from **Google Places Autocomplete**, India only, biased towards the
      current point so nearby places rank first, then localities, cities and states. They start
      at 3 characters, 300 ms after typing stops. Combobox keyboard path: arrows, Enter picks,
      Escape closes.
    - Picking a suggestion fetches its details (coordinates, city, state), saves it and reloads
      the results on the current page.
  - **Deal results** (home, header search, explore, category pages, `/deals`, `/therapists`):
    deals and therapists within a **20 km** radius of the point, **nearest first** by default.
    The sidebar Distance filter (1, 5, 10, 20, 50, 100 km) changes the radius; with no `radius`
    in the URL it is 20 km. Relevance and price sorts stay selectable. Products stay not location
    bound (D29).
  - **No deals** (inline `NoDealsPanel` in place of the cards; header and footer stay): one
    card, a badge, "No deals near {place}" (hero: "No deals in {place}"), one line "Try another
    location to explore spas and wellness deals nearby.", and a "Search another location" button
    that opens the header location picker (`openLocationPicker()`). {place} is the short name from
    `shortPlaceName` (`location/short-place.ts`): "{locality}, {city}" taken from the label
    ("Talwandi, Jaipur"), else the city, else the label's first part, else "this area"; the full
    address is the heading's `title`. No radius-widening steps; the Distance filter stays the only
    radius control. One `NoDealsPanel` serves the home hero (stacked card), home's "Deals near
    you" and the listings (full-width card, a row from 600px, stacked and centred below).
  - **City pages stay for search engines** (`/deals/:city`, `/category/:slug/:city`,
    `/therapists/:city`, prerendered, in the sitemap). They list that city's deals as today. The
    visitor's point only sorts them by distance.
  - **Available cities filter (ST-58, done)** — sidebar section on category pages, `/deals` and
    `/therapists` (deal and therapist kinds): every city with matching deals and its count, each
    a link to that city page; on a city page that city is marked current. Counts ignore the
    visitor's location and radius. Therapy categories link to the supported `/therapists/:city`
    pages. The city counts are included in the prerendered listing data. **`/explore` follow-up:**
    its merged "All" kind (deals, products and therapists together) needs a city-link strategy.
  - **State-based content** (home slider, home tag sections, CTA banners) uses the state of the
    saved point. Google's state name is matched to the India location list (aliases such as
    "NCT of Delhi" → "Delhi"); an unknown state falls back to Global as today.
  - **Map:** `DealMap` defaults to Google Maps (`VITE_MAP_PROVIDER=google`), since Google's terms
    expect Places results on a Google map; Leaflet stays as the fallback setting.
  - **Cost control:** Google calls go through msd-api so the key stays on the server; one session
    token per search, so a finished search bills as one Place Details call; reverse geocoding is
    cached on the server by coordinates rounded to 2 decimals (about 1 km); a Google Cloud budget
    alert and daily quota are set. At 1 lakh visits a month this stays inside Google's India free
    usage (70,000 per product).
  - **Branches need coordinates (ST-59, done):** radius search only finds branches with latitude
    and longitude. `mapLocationUrl` stays the primary source (no Google key needed); a branch
    saved or edited with none set (and none already stored) falls back to geocoding its own
    address fields (`address`, `addressLine2`, `city`, `state`, `pincode`) via Google — never a
    gate on saving, same as documents (§2.3): a missing key or no match just leaves it without
    coordinates. Existing branches are backfilled once via
    `npm run msd-api:prisma:backfill-branch-coordinates` (reports what it could not place).
  - **API (ST-53/ST-54, recorded in `API.md` §4):**
    - `GET /api/v1/geo/autocomplete?q=&sessionToken=&latitude=&longitude=` →
      `[{ placeId, primary, secondary }]`
    - `GET /api/v1/geo/places/:placeId?sessionToken=` → `{ label, latitude, longitude, city,
      state }`
    - `GET /api/v1/geo/reverse?latitude=&longitude=` → `{ label, city, state }`
    - All public, Zod `.strict()`, rate-limited per IP; Google errors map to 502 with no key in
      logs.
    - `cities: [{ city, state, slug, count }]` added to `GET /catalog/deals/facets` and
      `GET /catalog/therapists/facets`.
    - Env: `GOOGLE_MAPS_API_KEY` on msd-api (Places + Geocoding only); `VITE_GOOGLE_MAPS_API_KEY`
      in msd (Maps JavaScript only, restricted to the site's domains).
- **Header search** (`SearchPanel` under the header field, task ST-38): focusing the field opens
  a panel. Its first row names the visitor's location ("Near {label}", Change) or asks for one
  ("Set your location to see what's near you"). With no query it lists the top categories. From 2
  characters it shows, in order: matching categories and subcategories (text rows), Deals
  (within the radius of the visitor's point, nearest first with distance; none within it and the
  query still matched something else, the "No deals within {km} km" text of the Location rule —
  text only in this compact panel, no inline widen button; "Show all results" is the way to the
  full radius-widening panel on `/explore`), Therapists (nearest first), Products (not location
  bound); each a row with image, member, title, place, distance and price, 4 per group. The
  footer "Show all results" opens `/explore?q=` and carries the result count from the API, except
  while that note shows (ST-57: the shown rows no longer match the plain count, same as the
  "elsewhere" case below). The location row shows the visitor's full Google address
  (`label`, the city only when no label resolved). There is no separate city filter: one selected
  location (point + radius) drives the panel, `/explore`, the lists and the hero. Change switches the
  panel to a location step holding the location control (`LocationSearch`, Location rule above).
  Picking a location re-runs the search for it and returns to the results. Combobox keyboard
  path: arrows move through result rows, Enter opens one, Escape closes, Tab reaches Change and
  Show all. No new API: existing `/catalog/deals`, `/catalog/therapists`, `/catalog/products`.
- **Home:** hero with search, deals by category (5x2 tile grid from 840px, 2 columns below), deals near you (category tabs, within the radius, nearest first),
  how it works, therapists, offers, products, popular treatments, FAQ, partner banner.
- **Skeleton** (`sky-skeleton`, showcase "Skeleton", ST-66): loading placeholder in `shared-ui`.
  `variant` text / rectangle / circle, `lines` (text, 1 to 10, last line shorter), `width` / `height`,
  `shape` (M3 corners), `animated` (shimmer, driven by `--md-sys-motion-duration-extra-long2`, so it
  stops under reduced motion), and `elevation` 0 to 3 as a CSS `box-shadow` from
  `--sky-elevation-N` (not Shadow DOM). Default is flat (elevation 0) and still. Without `label` it
  is decorative (`aria-hidden`); with `label` the host is a polite `role="status"` with
  `aria-busy`. Colours are `surface-container` / `surface-container-high` only. No React wrapper.
  Shown on the msd showcase only; no existing screen is migrated yet.
- **Offer card** (`sky-product-card price-first`, showcase "Offer card", to replace listing cards
  page by page in task ST-31): tag on the image (New, Deal, Hot, Expire soon, each a theme role
  via `badge-color` / `badge-tone`), price, old price and discount with a one-star score, title
  (two lines, ellipsis). Services: no description; a hairline divider, then the member and the
  place with distance from the visitor, one line each (`divided`). Products: a two-line
  description, then the member's business name (item 4, D39). Add to cart and wishlist. The whole card opens the detail page; Add
  to cart (a deal asks for its package) and the heart act on their own, signed-out visitors go to
  sign in first. Grid or list view. `color` takes the same M3 roles as the feature card (none,
  surface, surface-high, primary, secondary, tertiary, inverse), slotted buttons included.
  `slider`: an image slider with previous / next buttons and dots when the item has two or more
  images (the buttons never open the detail page). On every listing: home, hero, category,
  explore, products, wishlist and "You May Also Like".
- **Therapist card** (`TherapistCard`): image slider, member, area, distance and "From" lowest
  package price; used on home, explore, category, therapists and the therapist page rail.
- **Detail pages** (`/deal/:slug` per §2.7, `/therapist/:id`): one layout. Breadcrumb; gallery with
  thumbnails and the discount tag; buy box with chips, h1, price, package list, quantity, total,
  Add to cart, wishlist (deals) and share; Details accordions beside Location (Get directions)
  and Hours; then a rail (deals: same category; therapists: same member). A therapist is added
  to cart from its own page with the chosen package, never through a deal.
- **Category page** (`/category/:slug`, `/category/:slug/:city`): h1, clamped description,
  subcategory pills with the total at the end of their row, Filters, List/Grid/Map, sort
  (Distance, the default when the visitor has a location; Relevance; Price low to high, high to
  low), filter
  panel per category type (table below) with Clear all, 12 cards per page with infinite scroll.
  All view state is in the URL.
- **Listing pages share the category layout** (D29, tasks ST-40 to ST-43): `/deals`,
  `/products`, `/therapists` and `/explore` use the category page's blocks (breadcrumb, h1 + clamped description, chip row, toolbar with Filters, List/Grid(/Map)
  and Sort, `FilterPanel` beside the cards, 12 per page with infinite scroll, all view state in
  the URL). One listing shell, per-kind config; no page-specific CSS.
  - **Result count** sits at the end of the chip row (`ChipNav` start, "{n} deals" end; it wraps
    under the chips on phones), on the category page too. Not in the h1 row any more.
  - **Chips are links where a page exists** (SEO): on `/deals`, `/products` and `/therapists` the
    chips are the top-level SERVICE, PRODUCT and THERAPY categories and link to
    `/category/:slug`; on a category page they stay the subcategory pills (`?sub=`). On
    `/explore` the chips are the kinds (All, Deals, Products, Therapists; `?kind=`), each with
    its count; they replace the old per-card kind label, so the image keeps the offer tag. "All"
    lists a page of each kind together and sorts by relevance only. `?category=<slug>` (treatment
    links) narrows to that category and picks its kind.
  - **Routes:** `/deals` and `/deals/:city` (new), `/products`, `/therapists` and
    `/therapists/:city` (new), prerendered with ItemList + BreadcrumbList JSON-LD and listed in
    `sitemap.xml` (city pages only for partner cities with results). `/explore?q=` stays a
    search page: `noindex, follow`, canonical `/explore`.
  - **Filters per kind** (`FilterPanel kind`):
    | Kind | Sections | Sort |
    |---|---|---|
    | Deals (`/deals`, SERVICE category) | Your location, Distance, Available cities (D40), Price, Tags, Business, Branches | Distance (default with a location), Relevance, Price low-high / high-low |
    | Products (`/products`, PRODUCT category) | Category (`/products` only), Price, Tags, Business (D39); no location, distance or branches | Relevance, Newest, Price low-high / high-low, Discount |
    | Therapists (`/therapists`, THERAPY category) | Your location, Distance, Available cities (D40), Price ("From" price), Business, Branches | Distance (default with a location), Relevance, Price low-high / high-low |
    | Explore | the selected kind's sections; "All" shows Your location, Distance, Available cities, Price | the selected kind's sorts |
    No Reviews filter until a review system exists (ST-22).
  - **Selections stay visible** (ST-25): a checked facet option is always shown, past "Show
    more" or outside the facet search (after the list, in its order), and one the facet stops
    listing keeps its last label with a 0 count so it can be cleared. A URL price outside the
    facet price range shows clamped into the slider range; the next change sends that range.
  - **Tags** (New, Deal, Hot, Expire soon; one per card on the image, theme role via
    `badge-color` / `badge-tone` as in the showcase): a Tags checkbox facet with counts on deal,
    product, category and explore pages, `?tag=new,hot`. They replace the popular-tag label on
    the card image. Product's free-text `badge` stays a member field and is not a tag.
  - **Tag rule** (D30, computed by the API on every request, no admin field), first match wins:
    1. **Expire soon** (`error`, tonal): a deal whose `endDate` is within the next 7 days.
    2. **Hot** (`error`, filled): in the top 10% of its kind by paid order lines (order
       `CONFIRMED` or `COMPLETED`) in the last 30 days, with at least 5 lines.
    3. **New** (`tertiary`, tonal): created in the last 14 days.
    4. **Deal** (`primary`, filled): 30% off or more.
    Otherwise no tag. Thresholds live in one API constant. Therapists have no tags.
  - **Sorting and filtering happen in the API** for every kind, so page 2 continues page 1's
    order (endpoints: `API.md` §4).
- **SEO, GEO, AEO:** public routes are prerendered at build time with JSON-LD (Organization,
  WebSite search, ItemList, FAQPage, BreadcrumbList); `sitemap.xml`, `robots.txt`, `llms.txt`;
  `noindex` on account, cart, checkout and auth pages.
- **Maps:** Leaflet + OpenStreetMap by default (free, attribution visible); Google Maps behind a
  switch.
- Open questions: ST-03 (staff "Account" on phones).
- **Explore filter sections (decided 2026-12-02):** on `/explore` only, the filter panel shows
  Explore (All / Deal / Product, writes `?kind=`) under Location and Categories (All Categories plus
  the catalog shell's categories, narrowed to the active kind, writes `?category=`) under Distance.
  On `/products` the existing Category facet (`?cat=`, `facets.categories`) is that Categories
  section, placed first; no Categories section on `/deals`. Price fields and slider labels show ₹;
  the API still receives bare numbers. Therapists stay a kind chip; only the heading and
  description wording dropped them.
- **Logout (2026-12-02):** every Logout control asks "Are you sure you want to logout?" in the
  shared confirm dialog (`useLogoutConfirm`); Yes runs the existing sign-out and redirect.
- **Sign-in / OTP (2026-12-02):** errors show on the field (`errorText`) through
  `classifyAuthError`; the OTP resend cooldown is a client constant (the API sends no timing);
  Sign-in has a Return Back button (return URL, else history, else `/`).
- **Phone header (2026-12-02):** below 840px the header shows a menu button (modal left drawer:
  brand, categories from `useCatalogShell`, Support, Profile, static pages), the brand, Wishlist and
  Cart with live counts, then the city and search rows. Bell and customer notifications are out of
  scope until customers are notified (ST-63).

## 5. Static content

Website content managed in the console under the `content` permission (today the `cms.*` keys,
task P8-07): blog (posts, categories, block editor), FAQs, legal and static pages (terms and
others), About us, Contact us, How it works, Careers (page and job listings). Marketing creates
and edits; Admin cannot delete (P10-31). Public pages read it from the catalog API. Rich text is
sanitized on write and on render (D18).

Blog category pages (CO-02): `/blog/category/:slug` is the blog index with that category fixed
(always in the query, not counted as a filter, kept by Clear, Category facet hidden), with its own
h1, title, description and canonical from `content.blog.category`, and a link back to all
articles. Each card's category label links there. An unknown slug shows the not-found page; a
failed category list never does. Blog pages are not prerendered and blog categories are not in
the sitemap yet.

Public static pages (About, Contact, Help Center, How it works, Careers, legal pages, Become a
member) share `StaticPage`: breadcrumb, h1 and intro on the left, the brand logo in the header
row's right column (`SectionHead media`, decorative, hidden under 600px because the site header
already shows it). The category page header uses the same logo slot.

- **Contact:** address, phone and email come from the CMS Contact Us row; empty fields fall back
  to `content.contact.defaults` (placeholders until the owner supplies real details, ST-34). Left
  column: details + contact form; right column: the CMS map embed, else a keyless Google Maps
  embed of the address. The form validates name, email, subject and message, then opens the
  visitor's email app with the message filled in, addressed to the contact email. A stored
  message needs a public endpoint first (ST-33).
- **Become a member:** same split layout. The existing application form stays (submit stays off
  while staff create every member); the right column shows the partner team contact details.
- **Help Center:** CMS FAQs replace the 8 content.json defaults once any exist.
- **About us:** describes MySpaDeal as a marketplace for deals and products from verified partner
  businesses. No comparison claims.

## 6. CTA banners

Call-to-action banners, managed under Masters → Promotions (`/account/masters/promotions`; super_admin
VCED, admin VCE, marketing V, D8). Decided 2026-10-18:

1. **Choose the state first** (or Global/Default), then create as many banners for it as needed.
2. **A banner holds:** background colour, one image, headline (1 to 120 characters), subheadline (up
   to 300), button label (1 to 40) and button colour, a destination, start and end dates, sort order
   and an active flag.
3. **Colours are theme roles, not free colours (D24):** background Primary, Secondary, Tertiary,
   Surface, Surface high or Inverse; button Primary, Secondary, Tertiary or Inverse (a strong fill,
   so the button keeps 3:1 against any background). Each role brings its own text colour, so every
   banner keeps WCAG contrast and the brand palette.
4. **Destination:** a page route, a category, or a deal or product found by searching the chosen
   state (same search as the home slider). The item must belong to that state.
5. **Placement (D25):** each banner goes into one or more named slots: Home after deals, Home
   after products, Category page top, Explore top, Deal page bottom, Product page bottom.
6. **Who sees what:** a visitor sees the active, in-date banners of their state for that slot; if
   their state has none for the slot, or their location is unknown, the Global/Default banners show.
   A slot with no banner shows nothing.

## 7. Home slider

Home hero slider, managed under Masters → Home hero (`/account/masters/home-hero`). Decided
2026-10-18:

1. **Overview first (D28).** The Home hero page is a table of every slider: Global / Default
   (always first) and each state that has one, with its status (Live, Draft, Empty), progress to
   live (eligible items out of 5), deal and product counts and last change. **New state slider**
   lists the states with an active branch that have no slider yet. Edit opens that slider's
   builder.
2. **Builder, no dialogs.** One page per slider: the ordered slides on the left, the **Add** panel
   on the right (tabs on phones). The Add panel lists that state's deals and products at once,
   newest first, with All / Deals / Products, a search by title, member or branch, and "Only
   visible to customers" on by default. **Add** turns into **Added** in place. A deal belongs to its
   branch's state; a product belongs to every state where its member has an active branch (D23).
   The same item cannot be added twice to one slider.
3. **Each slide is a live item:** it shows the deal's or product's current title, price and image;
   slides are ordered by dragging (or the move up / move down buttons) and can be switched off. A
   slide whose item customers cannot see says why (for example "branch paused").
4. **Visitors see their state's slider** (from their location) once it has at least 5 eligible
   slides (slide, item, branch and member all active); until then, and for visitors with no
   location, the Global/Default slider shows. The console shows progress ("3 of 5 to go live") as a
   draft, not an error.
5. **Storefront hero (D26):** the h1 and search stay on the left; the right side is a carousel of
   offer cards (`OfferCard`, see §4) with `color="surface-high"` and `variant="plain"`, two at a time (one
   and a peek on phones), mixing deals and products; a "Service" (primary) or "Product" (tertiary,
   tonal) tag names the type. Each card has the offer card's parts and actions: price, old price
   and discount, title and description (two lines each), member, place and distance for services,
   Add to cart (a deal asks for its package) and the wishlist heart; the whole card opens the detail
   page. No rating until reviews exist. Every slide has the same height and its actions at the
   bottom. Under the cards: the slide dots on the left, Previous and Next on the right. Autoplay
   pauses on hover and is off for reduced motion.
6. **Loading state:** while the slider request is pending the right side shows a `sky-skeleton`
   (animated, 4:3 like the fallback photo, labelled as loading) instead of the fallback photo, so
   the photo no longer flashes before the cards. When the request fails or returns no slides, the
   skeleton gives way to the photo and spotlight.

8. **Skeletons copy the real thing (ST-71).** A skeleton is the real card or page with `sky-skeleton`
   in place of its content, measured against the loaded UI: deal, product and therapist cards each
   have their own (the home therapist rail's has no button), plus category, blog post, order
   receipt, cart, wishlist (its own 4-column grid) and vendor (banner, header card, hours, tabs, row
   list, selection panel). Plain-DOM pages reuse their own layout classes; shadow-DOM cards are
   mirrored. The bone is `surface-container-highest`, because the bands and card bodies it sits on
   are `surface` to `surface-container`. Route chunk loading (`RouteFallback`) and session
   restore (`RequireAuth fallback`) draw the skeleton of the page the URL will become, so a
   refresh shows one placeholder, then the same one while data loads. Home rails and tag sections
   show a rail skeleton while their data loads.
9. **Wishlist, profile, showcase skeletons (ST-72).** The wishlist skeleton draws one card per saved
   item of the last list this browser saw (kinds remembered in `localStorage` `msd.wishlistShape`,
   kept in step by the wishlist context), none when unknown. The profile skeleton is the real two
   `FormPanel`s with their static headings and placeholder fields (pincode is taller, as it has a
   counter). The showcase skeleton is its own shell (nav column, title bar, `showcase__card`s).
10. **Home "Deals by category" skeleton (ST-73).** While the catalog shell is loading and has no categories,
   the band keeps its real heading and shows ten tile skeletons (round icon, name, count) in the real
   `.home-cats` grid (5 columns from 840px, else 2). Prerendered pages are seeded `ready`, so they never show it.
10. **Home "Deals by category" skeleton (ST-73).** While the catalog shell is loading and has no categories,
   the band keeps its real heading and shows ten neutral `sky-skeleton` tiles (one per tile, 9rem high) in
   the real `.home-cats` grid (5 columns from 840px, else 2). No wrapper component, container or colour of
   its own. Prerendered pages are seeded `ready`, so they never show it.
11. **Product page skeleton (ST-74).** While the product loads, the page draws its whole layout in its own
   classes with `sky-skeleton`: breadcrumb, gallery (the real 4 / 2.2 frame), brand/seller row, title, price,
   quantity, add-to-cart and stock line, the details band (description, "Sold by" and "Shipping" panels)
   and the related rail. No CSS of its own. It is defined once (`ProductPageSkeleton`, `page-skeletons.tsx`)
   and used both for the page's data loading and as `RouteFallback` for `/products/:slug`, so a refresh
   shows the Details band from the first paint (the generic detail fallback had none). The band keeps its
   static headings and the accordion shell; only the product's own content is a skeleton.
12. **One rule (ST-75).** Every data-dependent section of a storefront or customer page shows its own
   `sky-skeleton` layout (the page's real classes, static headings kept, only the loaded content a placeholder)
   until its data arrives, and the route fallback draws the same layout. Covered this round: deal and
   therapist details (hero, Details band with Location and Hours panels, vendor About band, related rail),
   category and listing page heads plus the filter panel's facet lists, order detail and result, payments and
   invoices lists, blog article, Home FAQ and popular treatments, dashboard stat values, checkout summary lines.
13. **No skeletons in the admin console (ST-76).** The console (`/account/*`) uses plain loading indicators:
   its tables set `no-skeleton` on `sky-data-table` (the progress bar only; rows keep their place and the
   empty state does not flash), its route and session-restore fallback is a progress ring (`AdminLoading`),
   and the shared profile form shows its text loader there (`skeleton` is for the customer page only).
   Customer-facing pages keep their skeletons; `sky-data-table` still draws skeleton rows by default
   (mera-driver, showcase).
7. **Loading states, storefront (ST-70):** content that waits on an API shows `sky-skeleton` presets
   (`components/loading-skeleton`) sized like the content: card grid (listings, categories, orders,
   wishlist, blog, vendor tabs, deals near you), detail (deal, product, therapist, vendor), page
   (cart, checkout, order pages, my-account, CMS pages). Each is one polite status region; error and
   empty states are unchanged. Route chunks (`lazy`) load behind one `Suspense` per layout `Outlet`;
   prerendered pages (`prerender/routes.ts`) stay static imports because `renderToString` does not
   wait for Suspense. Console list pages keep `sky-data-table`'s skeleton rows.

Still open (SL-01): slide schedule (start and end dates) and image size and alt text rules.

### 7.1 Home tag sections (built 2026-10-28)

Four more home-page rails — New, Deal, Hot Deal, Expire soon — one state-first admin screen per
tag, managed under Masters → Home Tag Sections (`/account/masters/home-tag-sections`). Shares the
hero's state-first/overview/builder mechanics end to end (§7 points 1–4: overview table, no-dialog
builder, "Only visible to customers" picker filter, live-vs-draft via an eligible-item count); only
what's different from the hero is written below. See ARCHITECTURE.md §7.1 and DATABASE.md §7.1 for
the implementation and schema.

1. **Tag assignment is manual, never computed.** The admin puts a deal into the New / Deal / Hot
   Deal / Expire soon section themselves — no automatic classification by creation date, discount
   size, or days to `endDate`. The deal picker (the hero's existing state-item search, filtered to
   deals only) shows each candidate's title, status, discount and expiry date so the admin can
   judge it themselves.
2. **One section per state × tag, an ordered list of deals inside each.** A state's page always
   shows all 4 tag rows (New, Deal, Hot Deal, Expire soon) with an Enabled switch each; enabling one
   opens its own builder (the hero's ordered-list-plus-Add-panel layout, deals only, no type
   toggle). Removing a deal removes it from that one section only — the same deal can sit in
   several sections (e.g. both Deal and Hot Deal) at once, each with its own order.
3. **Eligibility mirrors the hero's `ineligibleReason` exactly** (member active, branch active,
   deal `ACTIVE`, `approvalStatus APPROVED`) **plus one Expire-soon-only rule:** the deal needs a
   future `endDate` — a deal with **no end date at all is ineligible there too** (it cannot be
   judged "approaching expiry" without one; decided 2026-10-28, no arbitrary day-window; every
   other tag ignores `endDate` completely). A section publishes once it is enabled and has at
   least 1 currently-eligible deal — no slide-count minimum like the hero's 5, since each tag rail
   is useful even with a single deal and the admin's own manual curation is already the quality
   gate. Not configurable (no `SystemSetting` table yet, D22) — a plain constant
   (`MIN_ELIGIBLE_ITEMS_PER_TAG_SECTION = 1`), same pattern as the hero's `MIN_ELIGIBLE_SLIDES`.
4. **Per-tag fallback, not whole-state — and a configured state row never falls back.** Each of the
   4 tags is resolved independently. If the visitor's state has its OWN row for that tag — enabled
   or not, eligible or not, it doesn't matter — that row and only that row decides whether the rail
   shows; a disabled or currently-empty state row is a deliberate state, never silently replaced by
   Global. Only a tag the state has genuinely never configured at all falls back to the
   Global/Default row for that SAME tag. A tag with nothing eligible anywhere (state or Global) is
   simply absent; `Deals Near You` is unaffected either way.
5. **Storefront layout:** each resolved, eligible rail is its own `PageSection` + `SectionHead` +
   `CardRail` of `OfferCard`s, laid out like `Deals Near You` (no hero-style carousel, no type tag
   since every item here is a deal), placed immediately after the Hero and Deals Near You sections
   and before How It Works. Fixed rail order **New → Hot Deal → Deal → Expire soon** — deliberately
   different from the admin screen's row order (New, Deal, Hot Deal, Expire soon) — every time,
   regardless of which rails happen to render.

## 8. Masters

Categories and subcategories (types `SERVICE`, `PRODUCT`, `THERAPY`), popular tags and popular
treatment groups. Super Admin VCED, Admin VCE, Marketing V only (D8).

Recommended category tree for India (SEO-led, task MA-01 to confirm and load):

| Group | Subcategories |
|---|---|
| Massage | Full body, Ayurvedic, Deep tissue, Swedish, Head (champi), Couples, Foot reflexology, Prenatal, Hot stone |
| Spa and wellness | Body scrub and polishing, Body wraps, Steam and sauna, Aromatherapy, Detox, Bridal spa package |
| Hair | Women's haircut, Men's haircut, Colouring and highlights, Keratin and smoothening, Hair spa, Bridal hair, Extensions |
| Skin and beauty | Facials and cleanup, De-tan, Chemical peels, Body polishing, Laser hair removal, Anti-ageing, Body contouring and slimming, Bleaching |
| Nails and lashes | Manicure, Pedicure, Nail art, Gel and acrylic nails, Eyelash extensions, Lash lift and lamination |
| Therapy | Physiotherapy, Acupuncture, Chiropractic care, Naturopathy, Yoga and meditation |

Removed as not mainstream in India: float therapy, cold plunges, cryotherapy, IV therapy, vitamin
injections, dip powder nails.

## 9. Payments, payouts and reports

- **Payouts (D2, D17):** monthly, for the previous calendar month; eligible orders `CONFIRMED` or
  `COMPLETED` with payment `PAID`, minus approved refunds; commission 1% of the member's gross
  (`payout.commissionPercent`), rounded to 2 places half-up. Release is Super Admin only.
- **Reports:** Super Admin and Admin see overall figures, a member sees only their own: overall
  revenue, online payment waiting, payments transferred to members, deals ordered / cancelled /
  refunded, therapists ordered / cancelled / refunded, products ordered / cancelled / refunded.
  Date range up to 366 days; export for Super Admin and Admin.

## 10. Analytics

Not started. Plan: one GA4 property and GTM container for msd only, Google Consent Mode v2 with
analytics denied until consent, and `dataLayer` events with ids only (no names, emails or phones):
`view_deal`, `add_to_cart`, `begin_checkout`, `purchase`, `search`, `view_category`. Tasks AN-01
to AN-03.

## 11. Social media

Social links (label, URL, target) managed in the console and shown in the footer and in the
Organization JSON-LD `sameAs`. Further scope (share buttons, Open Graph images, post copy): to be
written (task SO-01).

## 12. Platform, security and release

Non-negotiables: no secrets in git; RLS-equivalent ownership checks on the server for every route;
input validation on every endpoint; HTTPS only; audit rows for status, document, refund, payout,
delete and role-grant changes in the same transaction (R4); Aadhaar Act / DPDP Act review of
document handling (P0-03, advisory). Files: one folder per owner (member, customer, home slider,
CTA banner, static content); identity documents only in a private bucket, opened with links that
expire after 5 minutes (ARCHITECTURE.md §12.3).

### 12.2 My account (customer) forms and navigation

Rules: a required field that is wrong shows its own message under that field, in the checkout's
words (`checkout.validation`). A save button stays enabled unless a
save is running, so pressing it always gives feedback (field errors, or "No changes to save."). The
pincode accepts digits only. The nav lists every real customer page (Dashboard, Profile, Orders,
Wishlist, Cart, Support); pages that are not built have no route. There are no separate Payments or
Invoices pages: each order page already shows its payment status and a Download Invoice button, so
the old URLs redirect to Orders. No API or
database change.

### 12.1 MyTherapist chat

Rules (guide: `MYTHERAPIST_CHAT.md`): an external AI service answers questions about MySpaDeal; msd
only shows the window. Only signed-in users see it, on storefront pages only. The browser calls the
chat service directly (no msd-api, no msd token). One saved session per user in `localStorage`;
sign-out or a different user deletes it. Replies are never rendered as HTML. `debug` and `refresh`
need an admin token and stay out of the browser (a future msd-api proxy, held).

## 13. Decisions

### 13.1 Owner decisions

| # | Topic | Decision |
|---|---|---|
| D1 | Old `REJECTED` vendors | Migrate to Suspended with reason "Migrated from rejected"; other old states become Active |
| D2 | Payout rule | As section 9 |
| D3 | Aadhaar and PAN storage | Full number encrypted at rest (AES-256-GCM), masked in responses, hash for duplicates; a switch to stop storing the full number later (task P5-16) |
| D4 | Review flag day | Day 35, one week after the final reminder (decided 2026-10-17) |
| D6 | Deal approval gate | Remove it (done 2026-10-27, P3-15) |
| D7 | Member delete | Super Admin only, only from Suspended; zero orders = delete, otherwise archive |
| D8 | Masters and dashboard | Super Admin VCED, Admin VCE, Marketing V only; dashboard for all console roles with scoped data |
| D9 | Onboarding | Staff create members and share logins; member gets own-scope customers view |
| D10 | Category access | Categories open to every member; no per-member grants |
| D11 | Refund policy | Section 3 |
| D12 | Support access to customer data | Section 3 |
| D13 | Package label | Keep `DealPackage` as duration plus price (widened by D32) |
| D14 | Scheduler | Railway cron calling a secured endpoint, daily 10:00 IST (decided 2026-10-17) |
| D17 | Payout commission | 1% |
| D18 | Content authoring | Rich text editor for all long text, stored as sanitized HTML |
| D19 | Member's own customers | Section 3 |
| D20 | Rich text scope | Long fields only; labels and lists stay plain text |
| D21 | Inactive and suspended behaviour | Section 2.1 |
| D22 | Support contact in notices | Env vars until the settings table exists |
| D23 | Product state | A product counts in every state where its member has an active branch (2026-10-18) |
| D24 | Banner colours | Theme colour roles only, no free colours (2026-10-18) |
| D25 | Banner placement | Named slots, several per banner (2026-10-18) |
| D26 | Home hero layout | Keep h1 and search on the left; larger mixed deal and product card carousel on the right (2026-10-18) |
| D28 | Home slider console | Overview table of every state slider, then a two-pane builder with no dialogs (2026-10-18) |
| D27 | Member order changes | None: members view own orders only (2026-10-18) |
| D29 | Listing pages | `/deals`, `/products`, `/therapists` and `/explore` use the category layout with per-kind filters; result count on the chip row (2026-10-24) |
| D30 | Card tags | Computed by the API, one per card: Expire soon, Hot, New, Deal (rules in §4); no admin field (2026-10-24) |
| D31 | Product and therapy category pages (ST-13) | Indexable: `/category/:slug` lists one category, `/products` and `/therapists` list all; chips link the two (2026-10-24) |
| D32 | Deal fields and packages (2026-10-26) | Field set, package cards (name, duration, people, price, inclusions) and page order of §2.7 |
| D33 | Branch before deal (2026-10-26) | Branch state and city required from the India location list; no deal without a branch; one branch per deal plus Copy to branch |
| D34 | Deal URLs (2026-10-26) | `/deal/{title}-{member}-{city}` slug, fixed once Active; old UUID links and old slugs still open the deal |
| D35 | Deal FAQs and reviews (2026-10-26) | Per-deal FAQs now; ratings and reviews wait for ST-22 |
| D36 | Member delete (2026-10-29, Q2) | Delete always archives: nothing is erased, Archived restores to Inactive; the journey is Active → Inactive → Suspended → Delete |
| D37 | Customer checkout details (2026-10-29, Q1) | Saved on the customer's account (address, state, city, pincode), pre-filled at checkout, editable, updated on each order |
| D38 | Order and status SMS (2026-10-29, Q3) | Email for every notice now; an SMS goes out only for notice types whose DLT template id is set in env |
| D39 | Product business (2026-10-29, item 4) | Overrides D29's "products have no Business filter": product cards show the member's business name and product listings (`/products`, product categories) get a Business filter; `GET /catalog/products` takes `vendorIds`, `/products/facets` returns `vendors` counts |
| D41 | Deal/Therapist QR redemption (2026-11-21); scan-only, no-OTP redesign (D41.1, 2026-11-23) | Section 3; a dedicated 30-day QR expiry on `PurchaseEntitlement`, independent of `Deal.validityDays`. D41.1 retired the manual-code/OTP wizard entirely — scanning is now the only way a service voucher is identified; vendor screens are 6 single-purpose, no-tab, no-stepper pages (`finishService`/`markProductPickedUp` replace `completeVoucher`/`requestCompletionOtp`) |
| D40 | Visitor location (2026-11-20) | Exact point plus city and state, never a city centre: saved in `localStorage`, else the browser prompt on load, else IP silently; one `LocationSearch` control on Google Places; deals within 20 km nearest first, then offer 50 and 100 km, then "No deals available" with the search inline; city pages stay for SEO plus an Available cities filter; Google for search, reverse geocoding and the map (§4 Location) |
| B2 | Vendor rename | Prisma `Vendor` → `Member`, `VendorDocument` → `MemberDocument` with `@@map`; FK columns stay `vendorId` |
| B5 | Permission key | `vendors` → `members`; role `vendor` → `member`; role `support` added |
| N1 | Reminder decisions (2026-10-17) | Clear the flag when documents complete; bell alert to `members:status_change` holders; Remind now in this release |

### 13.2 Rules this plan sets

| # | Rule |
|---|---|
| R1 | Fixed roles: role create, clone and delete return 403 `ROLE_MANAGEMENT_LOCKED`; Super Admin still edits grants |
| R3 | New and changed routes use `.strict()` schemas now; existing routes switch one by one |
| R4 | Mandatory audit rows are written in the same transaction and fail the request if the write fails |
| R5 | Customer block maps to the existing `UserStatus` `active` / `blocked`, plus reason columns |
| R6 | Refunds reuse `orders`: `orders:custom` raises, `orders:approve` decides |
| R7 | Canonical flat paths (`/members`, `/branches`, `/deals`, `/therapists`, `/products`); `/vendors/...` stays as a deprecated alias for one release |
| R8 | Customers get no console grants; self-service routes stay authenticated-only |
| R9 | Support's only extra is `orders:custom`; documents show type and status only |
| R10 | One member, one owner user |
| R11 | Bootstrap scopes use the DB values `ALL` and `OWN` |
| R12 | Staff users hold one role, set with `PUT /rbac/users/:id/role`; accounts that held several wait in Role Conflicts. Members and customers keep their own role flows |

### 13.3 Open decisions

| # | Decision | Recommendation |
|---|---|---|
| D5 | Migrated document rows | Start as Submitted; a re-upload resets Approved or Rejected to Submitted |
| D15 | Avatar | Reuse the existing media upload |
| D16 | Alias window for `/vendors/...` | One release, removed after 14 days of zero traffic |
