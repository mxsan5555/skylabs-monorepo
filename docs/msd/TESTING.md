# msd testing

How to test msd and what "works" means per module. Rules being tested: `PLANNING.md`; endpoints:
`API.md`.

## 1. Run the tests

```bash
npx nx run msd:test                 # Vitest + Testing Library (jsdom)
npx nx run msd-api:test             # Vitest + Supertest, Prisma mocked, no Postgres
npx nx run shared-ui:test           # also run mera-driver tests when shared-ui changes
npx nx run-many -t lint test build --projects=msd,msd-api,shared-ui,shared-types,shared-permissions,shared-menu,shared-auth,shared-utils
npx vitest run <path> --config apps/msd/vite.config.mts     # one folder or file (msd)
npx vitest run <path> --config apps/msd-api/vite.config.ts  # one folder or file (msd-api)
```

### Local test accounts

`npm run msd-api:prisma:seed-dev-users` creates (or updates) these accounts in the local database.
Their phones and emails are made up. For login testing, `OTP_PROVIDER=dummy` uses the role-wise
OTP environment variables documented in `apps/msd-api/.env.example`; customer phone login uses
the fixed OTP `111111`. No dummy OTP is logged and no SMS is sent. Super Admin uses
its separate `SUPERADMIN_LOGIN_MOBILE` and
`SUPERADMIN_LOGIN_OTP` environment values. With `OTP_PROVIDER=sms`, the normal random OTP flow
uses the configured SMS/email providers. Do not put credentials in frontend variables or source.

| Role | Name | Phone (sign in with) | Email | Business / city |
|---|---|---|---|---|
| Member | Alok Kumar | 9112312391 | test@test.com | Alok Kumar Wellness, New Delhi |
| Member | Ravi Singh | 9122558891 | hello@hello.com | Ravi Singh Spa, Mumbai |
| Customer | Neeraj Singh | 9177889991 | neeraj@test.com | New Delhi |
| Customer | Sudhir Vishwa | 9144556610 | suddhir@test.com | Bengaluru |

Needs Postgres (local, never Neon production): `prisma migrate dev`, seed twice, the role × resource
× action × own/other matrix test, IDOR tests, migration row-count rehearsal.

## 2. Testing rules and gotchas

- `@lit/react` resolves to its SSR build under Vitest, so shared-ui React wrappers (`Menu`,
  `Slider`, `TextButton`, ...) do not set element properties in tests. Components that tests must
  drive render raw `createElement('md-...')` elements; assert behaviour, attributes, URLs and API
  calls, not shadow DOM.
- M3 buttons keep their native `<button>` in shadow DOM; find them by tag and text. A button with
  an icon also contains the icon ligature text, so match on "contains", not equality.
- Prerendered pages must hydrate cleanly: never pass `prop={undefined}` to a custom element; gate
  client-only state behind effects or `useHydrated`. `src/hydration.test.tsx` guards this.
- `sky-*` options whose LIT attribute is kebab-case go in JSX in that form (`price-first`,
  `image-alt`, also as `{...spread}` keys): server rendering writes `priceFirst` as `pricefirst` and
  hydration never sets the property. `src/sky-element-props.test.ts` fails on the camelCase form and
  on unknown attributes.
- ESLint rejects empty functions, including in tests: use `vi.fn()`.
- Tests that assert snackbar copy render `<SnackbarHost />` next to the page.
- Saving an unchanged form (PLANNING §1.3 rule 6): every edit form has tests for save with no edit
  (API not called, no success text, "No changes to save." shown), a field changed and put back
  (same result), and a real change (API called, success text shown). Text fields cannot be driven
  under jsdom, so a test edits through a raw or plain control (a select, checkbox or
  `fireEvent.input` on a raw element). A suite that only needs to submit an unedited form for its own
  purpose (payload shape, error mapping) switches the guard off with
  `src/utils/dirty-test-support.ts` (`withGuardToggle`) and turns it on in the guard tests.
- API route tests: 401 without a token, 403 without the permission, 200 with it; 422 for invalid
  input; 404 for a foreign record under own scope.
- Prove a test catches the bug: break the code on purpose, watch the test fail, restore (done for
  the review flag on 2026-10-17).

## 3. Baseline and known failures

Known failures at 2026-10-18 (msd recounted 2026-10-27: `india-locations` moved to `shared-utils` and fixed); they must not grow. Anything else failing is a regression.

| Project | Failing | Where |
|---|---|---|
| msd | 0 (2026-11-05, X-07: 1,374 pass; `products-list-page` delete test failed once in a full run and passed 3 of 3 alone) | P10-46 fixed every known failure: `permission-matrix`, `roles`, `contact-us`, `settings`, `widget-registry`, `app.spec`, `deal-card`, `media-uploader`, `site-footer`, `wishlist`, `entry-server`, and the OfferCard regressions in `home` (FAQ section restored, hearts are the card's icon button) and `category`. Only the flaky tests below can fail, and they pass alone |
| msd-api | 0 | 2026-11-05 (X-07): 1,715 pass. Fixed 2026-10-29 (P10-46): 1,299 pass. `rbac.routes` tests moved to the scoped permission contract, `GET /roles/:id/permissions` validates its id again, order item images keep the bare key when `R2_PUBLIC_URL` is unset |
| shared-* | 0 | Fixed 2026-10-29 (P10-46): `shared-menu` tests follow the `/account/*` menu; every shared package has an `.eslintrc.json` (the root config ignores all files until a project opts in), so `nx run-many -t lint test` passes for all six |

Type check: `npx nx run msd:typecheck` runs `tsconfig.app.json` and `tsconfig.prerender.json` (ST-14,
`prerender/` has 0 errors; both report the same known `src/` errors until P10-46).

Lint and type drift: msd lint has 0 errors since 2026-10-29 (P10-46: late imports moved to the top,
the reports filter loaders set empty options on failure); still open:
`apps/msd-api/src/routes/members.routes.test.ts` type errors in its setup code (P10-46). ESLint
ignores every file under `apps/msd-api/src` today. Flaky under load: `deals-list-page.test.tsx`
"toggle-status flips a non-ACTIVE deal" and `popular-tags.test.tsx` "mapping a category calls
mapPopularTag" (both pass alone); also `branches-list-page.test.tsx` and
`products-list-page.test.tsx` "delete asks for confirmation" (seen 2026-10-28, pass alone), and
`home-hero.test.tsx` (one test, seen 2026-10-28, passes alone); msd-api `config/env-checks.test.ts` "boots with a
complete production environment" (seen 2026-10-29 in `nx run-many`, passes alone); `deals-list-page.test.tsx` "shows the DEAL_NOT_READY message" (seen 2026-10-29, passes alone).

**`npx nx run msd-api:build` is already red**, found 2026-10-23: 15 pre-existing TypeScript
errors, none in a file touched by that date's permission-engine change (confirmed file-by-file).
Six are in `rbac.routes.ts`'s `POST`/`DELETE /users/:id/roles/:roleId` handlers — a route pair
superseded by the atomic `PUT /users/:id/role` (see this file's own rbac.routes known-failure
note above) that still calls `userService.assignRole`/`unassignRole`, neither of which exists,
and references undefined `before`/`user` locals; the rest are scattered missing names/type
mismatches in `dispute.service.ts`, `order.service.ts`, `product.service.ts`,
`settlement.service.ts`, `vendor.service.ts`, `voucher.service.ts`. Vitest's transpile-only
transform doesn't type-check, which is why these don't block `msd-api:test`.

## 4. Acceptance per module

### 4.1 Admin and staff

- **Refresh-token rotation and grace retry** (`services/token.service.integration.test.ts`, 17 cases,
  real Postgres, opt-in): `TOKEN_IT_DATABASE_URL=<local db url> npx vitest run
  apps/msd-api/src/services/token.service.integration.test.ts --config apps/msd-api/vite.config.ts`.
  Never aim it at a shared or production database; it creates `zz-audit-token-it-*` users and deletes
  them in `afterAll`. It covers the grace window and its boundary, one grace use per token, replay
  after the client advanced, attacker-first then legitimate retry, concurrent grace retries and
  concurrent rotations (never two live children), logout, admin revoke, blocked account, expired
  token, grace off, legacy rows and the database index. Proved to catch the bug by removing the
  `graceUsedAt: null` guard (3 cases failed), then restoring it (2026-12-23).

- OTP provider tests: dummy mode uses backend environment values for Admin, Member, Sales,
  Marketing and Support; each rejects other roles' OTPs and never calls SMS. Customers can use
  their registered phone with fixed OTP `111111`. Super Admin uses only its
  separate configured mobile/OTP and must already be an active Super Admin account.
- Missing/invalid OTP configuration fails safely without returning or logging credential values;
  unknown, inactive, suspended, deleted and wrong-role accounts cannot obtain staff tokens.
- `OTP_PROVIDER=sms` preserves random OTP expiry/attempt behavior and the ConnectExpress sender;
  provider failure never falls back to dummy. Refresh, logout, JWT roles and RBAC remain unchanged.
- Google OAuth callback tests cover state validation, success/failure frontend redirects, safe
  customer return-to/dashboard routing, and the existing HttpOnly refresh-cookie session; OTP
  request/verify and refresh tests continue to run in `auth.routes.test.ts`.
- SMTP provider tests assert bounded connection/greeting/socket timeouts, IPv4 socket selection,
  and failure logging that redacts the OTP and SMTP credentials (`smtp.provider.test.ts`).

- Matrix snapshot test: 7 roles × 14 resources × actions × scope equals `PLANNING.md` §1.2 (P1-08,
  still open for the full 14-resource spec — `prisma/permission-matrix.test.ts` covers the
  governed-role set and the Member row's grants, including `vendor-portal.customers:view`).
- Every route has `requirePermission` or is on a documented public allowlist (P4-12).
- Preview token refused on payout, delete, status, refund, staff and role-grant routes; a Super
  Admin cannot be impersonated.
- Super Admin protection (P1-11): without the Super Admin role, nobody edits, blocks, deletes or
  re-roles a Super Admin account, gives or removes the Super Admin role, or edits a role they hold
  (403); the last active Super Admin cannot lose the role, be blocked or be deleted (409).
- Permission revoked while a token is active: the API refuses on the next request after the cache
  clears.
- Role create and clone return 403 `ROLE_MANAGEMENT_LOCKED` unconditionally (R1); the Role
  Management screen never renders New role/Clone (P2-15, verified 2026-10-23:
  `rbac.routes.test.ts`'s "POST /api/v1/rbac/roles" and "POST /api/v1/rbac/roles/:id/clone"
  blocks).
- Saving `scope: "OWN"` via `PUT /rbac/roles/:id/permissions` for a key outside
  `role.service.ts#SCOPE_ENFORCED_PERMISSION_KEYS` returns 422, never silently succeeds (verified
  2026-10-23).
- A non-Super-Admin's own audit-log view (`GET /rbac/audit-logs`) returns only rows where they are
  the actor once their resolved scope for `rbac.audit-logs:view` is `OWN`; Super Admin still sees
  every row (verified 2026-10-23, PLANNING.md §1.2 Logs row).
- **Role Permission Matrix screen — layout and catalog-key mismatch both fixed** (2026-10-27):
  the matrix table now uses the existing `.perm-matrix`/`.perm-matrix-wrap` classes (was a bare
  unstyled `<table>`, which read as "compressed, left-aligned, no column separation") with one
  column per View/Create/Edit/Delete/Scope and a dirty-cell highlight comparing the draft against
  the last-persisted `GET .../permissions` response (`permission-matrix.test.tsx`, 13/13).
  Separately, and the more load-bearing fix: this screen's catalog used to be a different key
  space than what `requirePermission()`/the sidebar actually read — see ARCHITECTURE.md §1 and
  TASKS.md P10-08 for the full root cause and the fix (`RBAC_RESOURCE_CATALOG` now declares real
  `menuKeys`, `getPermissionCatalog()` returns `permissionIds[]` per action, `content` aggregates
  its ~10 real `cms.*` leaves). Covered by `role.service.test.ts` (new, 6 tests: every row's real
  key, Content's grouping and atomic toggle, the singleton-CMS create/delete exclusion, the
  upsert set) and `permission-matrix.test.tsx`'s new "backed by several real keys" cases. Not
  covered end-to-end against a live resolver/bootstrap (that would need a real Postgres, per
  §1's "Needs Postgres" list) — the unit-level proof is that `getPermissionCatalog()`'s
  `menuKeys`/`permissionIds` now literally are the same `Permission` rows
  `permission-resolver.service.ts`/`requirePermission()` read, verified by key string equality,
  not a mocked assumption.
- **Sidebar node visibility is `:view`-gated only, by design** (investigated 2026-10-26):
  Marketing's resolved menu excludes Customers/Orders (the matrix denies both outright); Sales and
  Support correctly resolve to the SAME navigable nodes — both hold `view` on every shared
  resource, differing only in create/edit/delete, which never changes sidebar structure. This is
  not a resolver/bootstrap/sidebar bug; `prisma/permission-matrix.test.ts`'s "Marketing vs Sales
  vs Support" describe block locks this in so a future change doesn't get mistaken for a
  regression (or silently become one). `AuthProvider`'s own bootstrap-per-login behavior (never a
  stale/previous user's menu, cleared on sign-out) is covered in
  `packages/shared-auth/src/react/auth-context.test.tsx` (new 2026-10-26 — no prior test existed
  for `AuthProvider` at all).
- **Admin's grants now match every cell PLANNING.md §1.2 specifies** (audited and fixed
  2026-10-26 — needs a reseed to reach an already-provisioned database, see DATABASE.md §1):
  holds `orders:status_change`, `customers:status_change` and `reports:export` (Extra Actions
  table — each has a real backing route, so these were a genuine capability gap, not just a
  matrix-display mismatch); no longer holds `system-settings:edit` (§1.3 rule 3 — Edit is
  Super-Admin-only, Admin's row is `V A`); Masters is `VCE` (no delete) on every sub-resource, not
  the full CRUD-with-delete it had drifted to. Marketing's Masters grant is `V` (view only) on
  every sub-resource, not the mixed create/edit/full-CRUD it had drifted to. All covered in
  `prisma/permission-matrix.test.ts` and the new `prisma/seed-starter-permissions.test.ts`.
- Admin/Marketing/Sales/Support now actually hold `rbac.audit-logs:view` with `scope: 'OWN'`
  (fixed 2026-10-26 — see DATABASE.md §1 for the reseed step); before this, the own-scope
  enforcement code added 2026-10-23 had no effect for anyone but Super Admin because nobody else
  had ever been granted the key at all.
- Found, reported, not fixed (out of scope for a permission-grant change — see TASKS.md): the
  refund workflow (`disputes.routes.ts`/`refunds.routes.ts`) doesn't implement PLANNING.md §3's
  D11 "Support raises a refund request; Admin or Super Admin approves or rejects" — there is no
  staff-side "raise" step and no `orders:custom`/`orders:approve` keys anywhere in it, only a
  customer-initiated dispute and a single-step Admin-only `accounts.refunds-disputes:approve`
  refund-create. Tracked as the already-open P7-01 through P7-05/P10-25. Also found: Admin's and
  Sales's `vendors.deals:approve`/`reject` grants are vestigial from the pre-D6 deal-approval
  gate (already tracked as the open P3-15).
- **Traced the full Role Permission Matrix → Save → cache → bootstrap → sidebar/action/backend
  flow end to end (2026-10-26)**, per the Matrix-vs-sidebar mismatch investigation: found and
  fixed the one broken link — `PUT /rbac/roles/:id/permissions` never called
  `invalidatePermissionCache()`, unlike `DELETE /roles/:id` and `PATCH /roles/:id/status`, so a
  saved Matrix change could lag up to `CACHE_TTL_MS` (30s) behind what the Matrix UI already
  showed as current for anyone resolving that role's permissions. `rbac.routes.test.ts` now
  asserts the cache is invalidated on a successful save and NOT invalidated when the save fails
  validation. Every other link in the chain (Matrix UI's save payload, `setRolePermissions`,
  `GET /rbac/bootstrap`, `filterMenuByPermissions`, `requirePermission`) was re-verified against
  the current code this session and found already correct — the apparent "mismatch" otherwise
  traces entirely to the live database still predating the 2026-10-23 matrix fixes (see
  DATABASE.md §1's 2026-10-26 re-verification), not a code bug.
- **An already-open session now receives a saved Role Permission Matrix change** (fixed
  2026-10-26, closes the other half of TASKS.md P10-01): `AuthProvider`'s proactive token-refresh
  timer now silently reloads `bootstrap` on every renewal (≤ ~15 min), instead of a signed-in
  tab's sidebar/`can()` staying frozen at whatever it was at last sign-in until the user manually
  signs out and back in. Covered by a new test in `auth-context.test.tsx` asserting (a) the menu
  updates to the post-refresh bootstrap's menu and (b) `loading` never flips to `true` for this
  background refresh (which would otherwise trigger `RequireAuth`'s full-page placeholder).

### 4.2 Members

- Member page overview (item 7, `member-summary.test.tsx`, `stat-tile.test.tsx`,
  `member-detail-page.test.tsx`): eight cards in order (status, documents with due date, branches,
  deals, therapists, products with "N live", customer and order counts); each links to its tab or
  the filtered orders list only when the viewer may open it; the page outline is h1, h2 Overview,
  h2 tab, h3. The admin dashboard renders the same `StatTile`.
- Member profile form (item 8, `vendor-profile-form.test.tsx`): Save ("Save changes") is enabled
  whenever the viewer can edit; a click with missing or invalid fields saves nothing, marks each
  field and lists them in one "Fix these fields to save" alert (focus moves to the first); State
  and City are lists from the India location list, City unlocks after State and resets when State
  changes; "You have unsaved changes." with Discard appears after an edit; sections are titled
  regions, never bordered cards.

- Status journey (item 6, `member-status-machine.test.ts`, `member-status.service.test.ts`,
  `member-header-actions.test.tsx`, `member-status.test.ts`): Active → Suspended is 409 "Make the
  member inactive first"; Active → Inactive → Suspended works; Suspended and Inactive reactivate;
  Delete from Suspended always archives (no row or file removed, outcome `ARCHIVED`), even with no
  orders; Archived restores to Inactive (clears `archivedAt`), never straight to Active; each change
  sends the member notice (INACTIVE, SUSPENDED, REACTIVATED, ARCHIVED, RESTORED) and the staff
  email; a failed notice never fails the change. Console: Suspend shows disabled with its reason
  for an Active member, Delete disabled for an Inactive one; only the open action is filled;
  Archived shows Restore; the members list hides Archived unless that filter is chosen.

- Status machine: every allowed transition, every refused one returns 409; reason 10 to 500.
- Suspend: refresh sessions revoked; login and OTP request return 403 `MEMBER_SUSPENDED` with
  reason and steps, no OTP row; storefront hides everything; reactivation restores it and sends
  the notice.
- Inactive: any non-GET returns 403 `MEMBER_INACTIVE_READ_ONLY` (logout and refresh excepted);
  GET orders, customers and catalog return 200; banner on every console screen.
- Delete: only from Suspended and only for Super Admin; zero orders deletes, otherwise archives;
  every media file removed after commit: the member's documents, images and video plus the
  images and videos of its deals, products and therapists (P3-25); archive keeps every file.
- Documents: Support sees type and status only (no file key); masked numbers only; duplicate
  number 409; approve, reject with reason; deleting an Approved document 409. Uploader (P5-15;
  `member-document.service.test.ts`, `member-documents-tab.test.tsx`): an on-behalf upload names the
  staff member ("Uploaded by Priya for the member"), a missing account reads "staff", the member's
  own upload has no name, and the list makes one name lookup (none without on-behalf rows).
  Upload safety (P10-37; `member-documents-tab.test.tsx`, `shared-utils` `document-upload.test.ts`):
  the file input accepts PDF, JPEG and PNG only; a file over 5 MB is refused before upload with a
  message (the server limit is the same shared constant); a file name renders as text, never
  markup; "View <document> file" opens the signed URL in a new tab with `rel="noopener noreferrer"`
  and says so to screen readers; viewers without a file URL get no link.
- Counts (P10-49; `vendors.routes.test.ts` "customer and order counts", `member-detail-page.test.tsx`,
  `vendor-customers.test.tsx`, `orders.test.tsx`): the detail response counts distinct orders and
  distinct customers (two lines of one order count once; two orders of one customer, one
  customer); a member with no orders shows 0; "N customers" links to the Customers tab with
  `customers:view`, "N orders" to `/account/orders?vendorId=` with `orders:view`, plain text
  otherwise; the Customers tab is hidden without `customers:view` and its URL falls back to
  Profile; the tab uses the staff route with contact details; the Orders page sends `vendorId`,
  says "Showing one member's orders." and links back to every order.
- Activity (P3-24; `member-activity.service.test.ts`, `member-activity-tab.test.tsx`): status items
  carry from, to and the actor; document items the type, the event and `byStaff`; reminder items
  the sequence (null when manual), the delivered channels and the sender; the console writes
  "Status changed from Active to Suspended by Priya" and "Aadhaar card uploaded by staff for the
  member" from those fields and falls back to `summary` for unknown values or rows without fields.
- Reminders (all covered by unit tests): nothing before day 14; reminder 1 on the due date; 7-day
  spacing; after missed runs only the next reminder; final reminder carries the suspension
  sentence; documents asked for = missing + rejected; a second run sends nothing; a run that loses
  the claim sends nothing; a failed channel is retried alone, up to 5 attempts; flag on day 35 and
  not before; bell to `members:status_change` holders; flag never changes status; flag cleared on
  completion; one member's error does not stop the pass; batching by 200.
- Job route: 401 without or with a wrong `x-cron-secret`, 503 while `CRON_SECRET` is unset, 200
  summary; not in `/docs`.
- Remind now: 403 without `members:status_change`; 201 with per-channel result and audit row; 429
  within 24 hours; 409 for suspended, complete, or no contact; button hidden in those cases.
- Member customers (D19, P4-16; `vendor.service.test.ts` "listMyCustomers", `vendors.routes.test.ts`,
  `vendor-customers.test.tsx`): a member sees only customers with an order item from them; phone
  and email are `null` unless the customer has a `CONFIRMED` order with this member
  (`PENDING_PAYMENT`, `COMPLETED`, `CANCELLED` keep them hidden); city is the shipping city of the
  latest order that has one; order count counts distinct orders; the staff route always returns
  contact details; the console shows City and "Hidden until an order is open".
  Console cases (`vendor-customers.test.tsx`): one merged Contact column (phone, email beneath) with
  no separate Phone/Email columns; hidden note when no open order; View opens
  `/account/vendor-customers/:id` for a member and `/account/customers/:id` for staff; a failed load
  shows the alert and no table; zero customers without a search shows "No customers yet" and no
  table; an empty search keeps the table; Last Order is the formatted date.
  `?search=` (service cases): trimmed, case-insensitive on name; phone/email match only with an open
  order (never probes hidden contact); `meta.total` follows the filter; blank = no filter; over 200 chars is 422.
- Vendor console polish (frontend): `dashboard-groups.test.tsx` (vendor cards, links by permission, staff unchanged); `vendor-business-profile.test.tsx` (one badge, no "Status:", success snackbar only after save, error snackbar); `vendor-deals.test.tsx` (client search and status filter, total follows); `vendor-products.test.tsx` (server search/filter/paging, first-click edit, delete Yes / No / failure); `vendor-customers.test.tsx` (`search` param, back to page 1); `earnings-payouts.test.tsx` (balance cards, empty/403/error, statement mapping, search/paging, View order, payout history table); `settlement.service.test.ts` (`getMyEarnings` totals, paging); `settlements.routes.test.ts` (`/me/earnings` gate and shape, `/members/:vendorId` staff-only); `customer-detail-orders.test.tsx` (`showVendor`, search param, `vendorView` fulfilment status); `vendor-customer-detail-page.test.tsx` (order View opens `/account/vendor-orders/:id` with `backTo`); `vendor-order-detail-page.test.tsx` (Back honours `backTo`); `orders.test.tsx` member scope (fulfilment status, filter → `fulfilment`/`status`, View Customer); `vendor-orders-page.test.tsx` (View order / Record delivery links, tile links); `fulfilment-history-page.test.tsx` (history tables, search, View order, empty/error/unknown type); `voucher.service.test.ts` (`listFulfilmentHistory`); `order.service.test.ts` (`fulfilment` filter); `vendor-orders-page.test.tsx` (floating scan button, counts, zero fallback, In progress).
- Pending fulfilment `counts` (`voucher.service.test.ts` "listPendingFulfilment", `vouchers.routes.test.ts`):
  per-status tallies (service ACTIVE / STARTED+COMPLETED, product ACTIVE / COMPLETED, other statuses
  ignored), zero counts for an empty vendor, `groupBy` scoped to the caller vendor only.
- Breadcrumbs (P10-47; `member-crumbs.test.ts`, `branch-form-page.test.tsx`): every member page starts
  with Members > All members (linked to the list), then the member ("Member" until the name loads);
  the sidebar title reads "All members".
- Members list: the Filter menu sends exactly one filter per option; status and documents columns
  use their tonal colours.
- Own scope (after P4): member A reading member B's branch, deal, therapist or product gets 404.
- Deals (PLANNING §2.7; `deal.service.test.ts`, `vendors.routes.test.ts` "Deal routes" and "Branch state and city", `cart.routes.test.ts`, `deal-form-page.test.tsx`, `deals-list-page.test.tsx`, `branch-form-page.test.tsx`):
  - Branch: missing `state` or `city`, or a pair not in the India list, returns 422; the form
    lists cities only after a state is picked.
  - Deal create: a branch of another member returns 404; with no branch the console shows "Add a
    branch first" and no form; `salePrice`, `discountPercent`, `notes`, `policy`, `status` or any
    unknown key returns 422; an empty slug is generated as `{title}-{member}-{city}` with `-2`
    on conflict; the member can't change the slug once the deal was Active (422), staff can,
    and the old slug still opens the deal.
  - Derived prices: after any package change the deal's from price, original and discount equal
    the cheapest active package; discount is rounded down.
  - Packages: create with 0 or 11 packages returns 422; a duplicate duration + people returns 409;
    deleting a package in a cart or order returns 409; deleting or deactivating the last active
    one returns 409 `LAST_PACKAGE`; reorder keeps the given order.
  - Therapists: a therapist from another branch returns 422; an inline-created therapist has the
    deal's branch and member whatever the client sends.
  - Status: Active without an image or an active package returns 422 `DEAL_NOT_READY` listing
    both; a member's new deal is Draft and goes Active with no approval; approve and reject
    routes return 404.
  - Roles: Sales and Admin create and edit any member's deal; Marketing and Support get 403 on
    write; only Super Admin deletes (Admin with `vendors.deals:delete` still 403); a member gets
    404 on another member's deal, package, image or FAQ.
  - Copy to branch: copy is Draft at the target branch with the same packages and FAQs, no
    media, no therapists; a target branch of another member returns 404.
- Categories open to every member (D10, P4-15; `vendors.routes.test.ts` "Category grant routes are
  retired", `category.service.test.ts`, `categories.routes.test.ts`, `branch-form-page.test.tsx`,
  `vendor-branches.test.tsx`, `therapist-form-page.test.tsx`):
  - Each of the seven `.../category-access` routes returns 404 and writes nothing, even with every
    permission.
  - `GET /vendors/categories` returns the same list for every member, ignores `vendorId`, and
    reads no grant; the branch list has no `categoryTypes`.
  - Deleting a category no deal or product uses succeeds even when old grant rows point at it.
  - Branch forms (page and dialog) have no category section and save the branch fields only.
  - The therapist form offers every branch of the member and every active top-level Therapy
    category.
- Branch location columns (DL-02, S22): `npm run msd-api:prisma:report-branch-locations` lists
  branches whose state or city isn't in the India list and exits 1 when any exist; the
  `20261027100000_branch_location_required` migration stops with a clear message when a branch
  has no state or city, and otherwise sets both `NOT NULL`.

### 4.3 Customers and orders

- Checkout details (item 2.2, `checkout.test.tsx`): the form fills from `GET /users/me` (name,
  phone without +91, email, address, state, city, PIN) and Continue sends them; State lists the
  India states and City only the chosen state's cities; with nothing saved City is locked and
  Continue names the missing fields (the `content.json` validation copy) without calling
  checkout; Back to cart opens `/cart`; the form still fills under `StrictMode` (dev runs each effect twice); the summary
  region lists every line and the total (`step-indicator.test.tsx`: named list, current step,
  done steps read "completed"; `radio-card-group.test.tsx`: fieldset and legend, one radio per
  option, the chosen one checked, change reported; `form-field.test.tsx`: error as an alert,
  wide span; `form-panel.test.tsx`: region named by its h2, sections with an h3 and action,
  footer with actions and note, nothing empty rendered).
- Profile delivery address (item 2.2, `profile-form.test.tsx`, under `StrictMode`): fills from
  the saved account address, never from an order; City lists only the chosen state's cities and a
  new state clears it; Save address sends `{ address, state, city, pincode }` to
  `PUT /users/me/address` and confirms only after it resolves; an API refusal shows as an alert
  with no success message; an incomplete address names the missing fields without a request.
- Saved delivery address (item 2.2, `rbac.routes.test.ts`, `orders.routes.test.ts`): `GET
  /users/me` returns it; `PUT /users/me/address` saves a valid India address for the caller only
  and refuses a city outside the state, a bad PIN, an unknown key and no token; checkout with all
  four delivery fields saves them on the customer, with partial fields leaves the saved one alone,
  refuses a state/city off the list, and needs a signed-in customer (401).
- Line cards (item 2.3, `purchase-line-card.test.tsx`, `checkout.test.tsx`): one card per line
  with type, title, member, branch, duration, quantity and price; title and image link to the
  detail page with `target="_blank"`, `rel="noopener noreferrer"` and "(opens in a new tab)"; no
  link or image when the line has none; the cart slots (select, quantity, actions) render and hide
  "× qty"; the checkout summary lists every cart line as a card with the total.
- Cart page (item 2.1, `cart.test.tsx`): cards carry the member and a new-tab detail link, no
  vendor group headings; Move to wishlist shows for deals and products only, adds the product
  then removes the line, and keeps the line with an alert when the add fails; Remove selected is
  disabled with nothing selected and removes only the chosen lines; Select all (n) selects every
  line and clears the cart in one call; one h1 with the item count; the summary region shows the
  subtotal with the count and the total; the stepper updates a line's quantity; an empty cart
  shows the empty heading and copy and no summary (`quantity-stepper.test.tsx`: named group,
  polite value, steps, stops at min and max; `summary-panel.test.tsx`: region, rows, total).
- Order notices (item 3, `order-notice.service.test.ts`, `payment.routes.test.ts`): confirmation
  email to the checkout contact (account email as fallback) with every line, member, total and
  order link; payment-failed email with the pay-again link; SMS only with the DLT template id
  set; test accounts print to the console; a combined checkout sends one email; provider or
  database errors never throw. Sent after COD, verified payment and webhook capture; failure
  notice after a bad signature and `payment.failed`; nothing on a refused COD or a duplicate
  webhook.
- Order result page (item 3, `order-result.test.tsx`, `section-head.test.tsx`): the result comes
  from the order state, not the URL (`outcomeOf`: confirmed/completed, cancelled, waiting, failed
  by latest payment or by `?payment=failed`, error); the thank-you page names the email, the
  order number, each line with its member and the total, and focuses the h1; Pay now reopens
  checkout; a load error shows Try again and the Contact link, no facts and no summary, and
  recovers; the page is `noindex`; facts list the order number and date; the summary region
  counts items and shows the total (`status-panel.test.tsx`, `purchase-line-card.test.tsx`).
- Checkout payment result (item 3, `checkout.test.tsx`): a verified payment and a failed
  verification both open `/orders/:id/confirmation`; closing Razorpay after `payment.failed`
  opens it with `?payment=failed`; closing it with no failed attempt stays on checkout.

- Customer account pages (`customer-order-card.test.tsx`, `orders.test.tsx`,
  `customer-dashboard.test.tsx`, `support.test.tsx`, `profile-form.test.tsx`): an order with
  lines from three members lists all three with their own image, member, branch and a new-tab
  detail link, is named `Order ORD-XXXXXXXX` (never the full id), shows the date, item count,
  tonal status (cancelled = error) and total, and View details opens it; Orders hides orders
  awaiting payment, the Cancelled chip shows only cancelled ones, and no orders shows the empty
  state; the dashboard has one h1, four count links (cart and wishlist to their account pages),
  the latest three orders and a load error as an alert; Support asks for both fields, sends
  them trimmed and confirms; Profile shows Contact details as a region with a read-only phone and
  asks for a name.
- Order page (`order-detail.test.tsx`): h1 is the short number with the date and status badge,
  the full id never shows, the breadcrumb links My orders, `noindex`; one progress list with the
  current step marked (Delivered when the order holds a product); every line with its member and
  a new-tab detail link; the summary lists payment, method, date and total and the delivery
  address shows; Cancel calls the API only after the dialog confirms and the badge turns to
  cancelled; a cancelled paid order ends on Cancelled with the refund notice and no Cancel action;
  a failed payment shows its notice and Pay opens checkout for the order; a load error shows not
  found.
- A customer never reads or changes another customer's cart, wishlist or order by changing an id.
- A member never changes an order's status (403), for a deal or a product order (D27).
- A member with no business record gets empty Orders and Customers lists and 404 on any order;
  a `branchId` filter never widens a member past their own orders (P4-17).
- Payment state changes only through provider verification (Razorpay signature, webhook HMAC).
- Refunds (after P7): Support can raise, cannot approve; a double click refunds once; amount
  capped at paid minus refunded.
- **Deal/Therapist QR redemption, scan-only no-OTP redesign (D41/D41.1):** backend verified via
  `voucher.service.test.ts` (41 tests) + `vouchers.routes.test.ts` (18 tests); frontend via
  `scan-qr-panel.test.tsx` (9), `voucher-fulfilment-page.test.tsx` (15),
  `vendor-orders-page.test.tsx` (8), `vendor-order-detail-page.test.tsx` (12),
  `scan-qr-page.test.tsx` (1), plus 4 scope-aware cases added to `orders.test.tsx`. All green.
  - A `CONFIRMED` payment creates a `PurchaseEntitlement` with `qrExpiresAt = createdAt + 30 days`
    for a deal or direct-therapist-booking line; a product line's entitlement gets `qrExpiresAt:
    null`. Entitlements predating the D41 migration were backfilled once (migration
    `20261123120000_backfill_service_qr_expires_at`, scoped to still-open rows) so none were
    orphaned when the OTP escape hatch was removed.
  - `classifyVoucher` maps every ownership/fulfilment/status/settlement/order/expiry combination
    to exactly one of 8 `VoucherScanResult` values — `WRONG_MEMBER_BRANCH` always wins first (never
    leak a voucher's state to the wrong vendor), `NOT_QR_ELIGIBLE` for a product code,
    `CANCELLED_REFUNDED`/`NEEDS_REVIEW` for closed/blocked states, `PAYMENT_NOT_COMPLETE`/
    `NEEDS_REVIEW` split by order status, `ALREADY_USED` before the 30-day window check (a
    used-then-later-expired voucher says "already used", not "expired"), `EXPIRED` once the window
    has passed (including fail-closed on a stray `null` qrExpiresAt), else `VALID`.
  - **No OTP anywhere**: `requestCompletionOtp`/`completeVoucher` and their routes do not exist;
    `finishService` (deal/therapist) and `markProductPickedUp` (product pickup) each accept the
    entitlement's prior-OTP state (`OTP_REQUESTED`) as equivalent to `STARTED`/`ACTIVE`
    respectively, so a voucher stuck mid-OTP from before this redesign is not orphaned — it simply
    renders as "Service in progress" and finishes normally.
  - `finishService` rejects `ACTIVE` (Start service must be tapped first), a non-`SERVICE_SESSION`
    entitlement, a disputed/voided settlement, and a non-`CONFIRMED`/`COMPLETED` order; does NOT
    re-check `qrExpiresAt` (already validated at scan time). `markProductPickedUp` mirrors this for
    `PRODUCT_PICKUP`/`ACTIVE`. Both: one guarded `updateMany`, so two concurrent calls for the same
    voucher can only ever produce one success, and both set `redeemedByUserId`.
  - `GET /vouchers/pending-fulfilment` returns the caller's own vendor's open entitlements as two
    plain lists (no search, no pagination) — a Deal/Therapist line tagged by `kind`, a product line
    by `fulfilmentKind`; isolation is in the query, not just the permission gate.
  - **No manual voucher-code entry anywhere in the vendor panel** — the Scan QR page is
    camera-only; a decode runs `verifyVoucher` before navigating anywhere ("Checking…"), only
    `VALID` navigates, every other result (including a 404 for a decoded string that isn't a
    voucher at all) shows its plain-language message inline and the camera keeps scanning; one
    check in flight at a time (a repeated decode while checking is ignored). Camera unavailable/
    denied shows "Allow camera access to scan QR codes" + a working "Try again"; the
    `MediaStream` is stopped on unmount.
  - The Voucher Fulfilment page re-runs the full server-side check on every mount — a direct URL
    visit (not via a scan) behaves identically to a fresh scan, and "Start service"/"Service done"
    always re-verify afterward rather than trusting their own response.
  - Redeeming an entitlement never changes the master Deal's or Therapist's own catalog `status`.
  - Customer order detail: unaffected by the vendor-side redesign — no QR renders for an unpaid
    order, a cancelled/refunded line, or a product line; Active/Redeemed/Expired on a
    deal/therapist line matches `entitlementStatus`/`qrExpiresAt` exactly.
  - `orders.tsx` `scope="member"` shows the customer's phone instead of "Name not added", and the
    "View" row action opens `/account/vendor-orders/:orderId` (never the vendor profile, never the
    shared admin page) — `scope="admin"` is provably unchanged by both fixes (regression-tested).
  - Legacy `?tab=scan`/`?tab=verify` deep links from the deleted 3-tab page redirect to the
    scanner / this page's own Services-waiting list respectively, rather than landing on a tab
    that no longer exists.
  - **Vendor order flow refinement:** every vendor entry point (customer detail orders table,
    orders table, pending lists, payments statement) opens the one `/account/vendor-orders/:orderId`
    page, and the row action reads "View order" everywhere in the vendor console. Cases:
    - `orders.test.tsx`: `scope="member"` renders no Payment Status select (only the table's
      Status filter), and sends no `paymentStatus` to `listOrders` even when `?paymentStatus=PAID`
      is in the URL; `scope="admin"` still renders it and sends it. Member row action label is
      "View order", admin stays "View".
    - `customer-detail-orders.test.tsx`: with `vendorView` the row action is "View order" and calls
      `onView`; the admin/customer versions keep "View".
    - `vendor-order-detail-page.test.tsx`: "View customer" links to
      `/account/vendor-customers/:customerId` with `state.fromOrderBackTo` set to the order page,
      and is hidden without `vendor-portal.customers:view`.

  - **Vendor table sorting (client-side only, X-13):** only tables that already hold every row in
    the browser get `sortable` columns: Deals, Therapists, Payout history. Server-paged tables
    (orders, products, customers, statement, history) stay unsorted until their API takes `sort`.
    Cases:
    - Same pattern as the showcase: the page reads `sortKey`/`sortDir` from `sky-dt-params-change`,
      sorts the rows with `localeCompare`, then slices the page. No shared helper.
    - `vendor-deals.test.tsx`: Deal sort reorders the whole filtered list before paging (page 1
      shows the true first rows), and a row action after sorting acts on the clicked deal. Price
      stays unsortable (its text is not comparable).
    - `vendor-therapists.test.tsx`: Name sort; a list longer than the page size shows only that
      page's rows and the next page the rest; a row action acts on the clicked therapist.
    - `earnings-payouts.test.tsx`: Amount/Date sort uses the real amount and date, not the
      formatted text.

  - **Vendor flow audit fixes (X-14, frontend only):**
    - Money: vendor order rows and the vendor order page show the sum of the vendor's own items,
      never `order.total` or the order-wide payment (`orders.test.tsx`, `customer-detail-orders.test.tsx`,
      `vendor-order-detail-page.test.tsx`); vendor rows carry no email, subtotal or payment internals,
      admin rows are unchanged.
    - Notifications: a vendor (no `orders:view`/`vendors:view`) opens `/account/vendor-orders/:id`,
      `/account/vendor-deals/:id` or `/account/vendor-profile`; staff links unchanged
      (`notification-link.test.ts`).
    - Not unit-tested (verify by hand): therapist Edit opens on the first click; Products keeps its
      table when categories fail to load; one `noindex` tag in the account layout; breadcrumbs on the
      vendor order and scan pages; "Show all orders" hidden for vendors.
    - Held (needs API): order list/detail scoping server-side, customer detail contact masking.
  - **Vendor checkboxes (X-15):** Products and Deals set `selectable`, exactly as the showcase demo
    does: a checkbox column and select-all, no bulk action behind them (selection clears on a page,
    search or filter change, a shared-ui limit). Tests assert the attribute on both tables.

### 4.4 Storefront

- Offer card (`sky-product-card price-first`): default cards render unchanged; order is price row,
  title + description (two lines, ellipsis, space kept), member on the right, place + distance,
  actions; the old price is `<s>`; one star with the score, review count in the accessible name;
  `badge-color` / `badge-tone` draw a theme-role `sky-badge`; card click opens the detail page,
  Add to cart and the heart do not; signed-out cart or heart goes to sign in and back
  (`useRequireSignIn`); checked at 1440 and 390 px in grid and list view. Each `color` role keeps
  every text and the slotted buttons at AA (lowest 4.98:1, price on primary); no `color` = default look.
- `divided` (services): heading alone, then a `.place` block with the member and a one-line place
  (full text in `title`) and distance; no description (`sky-product-card.test.ts`, `offer-card.test.tsx`).
- `slider`: off by default (first image only); with 2+ images every slide renders, the buttons are
  named "Previous / Next image of {title}" and never change the page; one image keeps the plain
  image (`offer-card.test.tsx`). List cards keep one height whatever the photo ratio.
- Header search (ST-38, `site-header.test.tsx`, `use-search-suggestions.test.ts`,
  `city-picker.test.tsx`, `sky-action-field.test.ts`): focus opens the panel with "Near {city}" and
  Change, or the set-location prompt without a location; an empty query lists categories without
  any API call; a query shows categories, Deals, Therapists and Products rows (image, title,
  price, distance) with deals sent the city, state and coordinates; a location change re-runs the
  search; a city with no matching deal shows other cities' deals under the note and Show all
  without a count; Change shows the city filter, a pick calls `setCity` and returns to results; a refused
  browser location shows the error alert; Show all opens `/explore?q=` with the total; arrows,
  Enter and Escape work (Escape leaves the location step first) and the field's `activeOption` is the
  active row (ARIA element reflection on the inner combobox input);
  `sky-action-field clearable` clears and refocuses, default rendering unchanged. Checked at 1366
  and 390 px.
- Deal page (PLANNING §2.7; `deal-detail.test.tsx`, `catalog.routes.test.ts` "GET /api/v1/catalog/deals/:id"):
  - `/deal/{uuid}` and an old slug replace the URL with the current slug; the canonical carries
    it; a Draft or hidden deal shows the not-found page with `noindex`.
  - Sections render in the §2.7 order; one h1; highlights, eligibility and FAQs hidden when empty.
  - Picking a package changes the price, original price, % off and total; "For 2 people" and the
    inclusions show on its card.
  - Sold out replaces Add to cart; quantity stops at the per-customer limit; a cart call beyond
    it shows the 409 message; "{n} bought" absent under 10; "Ends in" only within 7 days.
  - Gallery: thumbnails on desktop, swipe and dots at 390 px, full-screen view opens on click with
    arrows, Escape (focus returns to the image) and "3 of 7"; every image has non-empty alt.
  - JSON-LD: `Service` + `AggregateOffer` (low and high price, availability from stock,
    `validThrough`), BreadcrumbList, FAQPage only with FAQs, no rating; passes the Rich Results
    test.
  - Search: a query with the member name returns that member's deals; title matches rank first.
  - Branch map (ST-26, `deal-detail.test.tsx`, `deal-map.test.tsx`, `marker-html.test.ts`): the
    Location panel shows a compact map labelled "Map of {branch}" with one marker (the branch
    name, not a link) when the branch has coordinates; no map without coordinates; the prerendered
    HTML has no map (it appears after hydration); the therapist page has no map.
  - Prerendered deal page hydrates without warnings; `sitemap.xml` lists Active deal slugs only.
- Therapist detail (`therapist-detail.test.tsx`): type as h1, person and experience, Details and
  the location aside, the rail leaves out the current therapist; the price follows the chosen
  package; signed-out Add to cart goes to sign in; a 404 shows the not-found state.
- Meta descriptions (ST-08; `seo/private-page-meta.test.ts`, `otp.test.tsx`): cart, sign in, OTP,
  orders, invoice and choose experience each have a 50 to 160 character description and stay
  noindex (sign in, OTP and choose experience also nofollow); the invoice not-found view is noindex.
- Branch address line (`utils/format.test.ts` "formatStreetAddress", `deal-detail.test.tsx`): the deal
  and member pages print the city once when the stored address already ends with it, and keep a
  state that only shares its last word ("Vasant Kunj, New Delhi, Delhi").
- Member page branch (ST-20, `vendor.test.tsx`): the page shows the branch nearest the visitor's
  location from `useVisitorLocation()`, the first branch without a location or mapped branches,
  and nothing for a member with no branches; `useCurrentLocation` no longer exists.
- Content width (ST-19, `content-width.test.ts`): `--sky-content-max` (1280px) and
  `--sky-content-gutter` (16px) are defined once on `:root`; no stylesheet repeats 1280px; header,
  footer and sections resolve to 1280px with 16px gutters and no sideways scroll at phone width.
- Footer (ST-07, `site-footer.test.tsx`): every footer link has a page; Help & Info lists Help Center
  (`/help-center`) and Wishlist, and no Gifting link until a gift-card feature exists.
- One `<main>` per page (ST-04, `one-main-landmark.test.ts`): only the layouts render `<main>`; no
  file under `app/pages` does, so the skip link keeps a single target.
- Rich text safety (P10-36, shared-ui `sky-rich-text-editor.test.ts`): an initial or later value
  with `onclick`, `onerror`, `<script>` and a `javascript:` link loads with the text and bold kept
  and none of those left, and a later value never fires `sky-change`.
- Blog category page (CO-02, `blog.test.tsx`): `/blog/category/massage` queries only that
  category, shows "Massage articles" as h1, title and description, links back to `/blog` and
  hides the Category facet; an unknown slug shows the not-found page; a failed category list still
  lists the posts; index cards link their category to `/blog/category/<slug>`.
- Contact page (CO-01, `contact.test.tsx`): defaults without a CMS row; CMS address, phone, email
  and map embed win; an empty CMS field falls back on its own (no phone row while neither has a
  phone); the CMS meta title and description override the page defaults; required fields first.
- Become a Member (ST-01, `header-actions.test.tsx`): the header link opens `/become-member`, and
  the route table serves the member sign-up page there. The sitemap paths (`prerender/routes.test.ts`)
  and `llms.txt` list `/become-member` and `/help-center`, and every sitemap path must be a route
  in `routes.tsx`, so the sitemap never points at a 404.
- Popular searches in the prerender (ST-18, `hydration.test.tsx`): the server-rendered home page
  lists every "{Category} in {City}" footer link in catalog order; with a saved city the client
  moves that city first after hydration, with no hydration error.
- Facet selections and price bounds (ST-25, `checkbox-facet.test.tsx`, `price-range-field.test.tsx`):
  a checked option past the limit shows while collapsed after the first rows, and Show more
  hides when only checked options are left past the limit; checked options stay during a
  search that does not match them; a checked option the facet stops listing stays with its last
  label, a 0 count and an enabled checkbox that clears it; URL prices outside the bounds show
  clamped in both fields and the slider, with min never above max.
- Use my current location (ST-05, `city-picker.test.tsx`, `location-context.test.tsx`): located
  near a partner city closes the picker; a refused or failed lookup and a location more than
  75 km from every partner city each keep it open with their own alert (the button points at it
  with `aria-describedby`); a far location still keeps the coordinates for distance sorting.
- Theme colours only (ST-16, `theme-colours.test.ts`): no CSS file outside `assets/theme` holds a
  hex, `rgb()`/`hsl()` or `white`/`black` value (no light fallback inside `var()` either), and no
  TypeScript file holds a hex colour string, so the dark and contrast themes reach every screen.
- Sign-in landing and account links (ST-06, `role-routing.test.ts`, `shell-labels.test.tsx`):
  staff (super admin, admin, sales, marketing, support) and members land on `/account/dashboard`;
  a customer who is also a member lands on `/choose-experience`; a customer on `/`. The account
  link goes to `/my-dashboard` for customers (with or without the member role) and to
  `/account/dashboard` for members and staff; signed out it goes to `/sign-in`.
- One `<h1>` per page; prerendered `/` contains the hero `<h1>`, category links and JSON-LD; no
  hydration warnings; `sitemap.xml`, `robots.txt`, `llms.txt` written when `VITE_SITE_URL` is set.
- Category page (`category.test.tsx`): pills set `?sub=`; sort and filters send the right API
  params; the count shows `meta.total` at the end of the chip row; page 2 requested on scroll;
  map hidden for products and therapists; a prerendered 404 renders not found on the first
  render; not-found keeps one h1; filter counts reload when the city resolves; a therapy category
  under a city URL does not filter by city; empty copy names the kind.
- Card tags (ST-40/ST-51, `offer-tag.test.ts`, `catalog.service.test.ts`, `catalog.routes.test.ts`): a deal ending in 7 days or
  less is Expire soon even when it is also hot, new or 30% off; ended deals get no Expire soon;
  Hot needs the top 10% of paid lines in 30 days and at least 5 (4 lines → not hot; pending,
  cancelled and confirmed-but-unpaid COD orders ignored); New is created within 14 days; Deal is
  30% off or more (29% → none);
  products never get Expire soon; `tags=hot,new` returns only items whose shown tag is one of
  them; tag facet counts equal the filtered list totals; `tags=foo` → 422.
- Catalog API for listings (ST-40, `catalog.routes.test.ts`): no new params → same items and
  order as before plus `tag`; `products?categoryIds=` narrows; products facets return category,
  tag and price counts, each ignoring its own selection; therapists `sort=price_asc` orders by
  the lowest active package across pages (page 2 continues page 1); `distance` without
  coordinates behaves like `relevance`; `radiusKm`, `city`, `vendorIds`, `branchIds`,
  `minPrice` / `maxPrice` narrow and `meta.total` matches; therapist facets match the list.
- Listing shell (ST-41, `filter-panel.test.tsx`, `chip-nav.test.tsx`, `category.test.tsx`): deals show Your location,
  Distance, Price, Tags, Business, Branches; products show Category (on `/products`), Price,
  Tags and Business with no location, distance or branches (item 4); therapists show Your location, Distance, Price, Business,
  Branches; Clear all empties every filter param; a tag checkbox writes `?tag=` and the card
  image shows the API tag with its theme role; no Reviews section.
- Listing pages (ST-42, `listing-page.test.tsx`, `prerender/routes.test.ts`): `/deals`, `/deals/:city`, `/products`,
  `/therapists` and `/therapists/:city` render one h1, breadcrumb, category chips as links to
  `/category/:slug`, the count on the chip row and 12 cards then page 2 on scroll; unknown city
  → not found and `noindex`; prerendered HTML holds the cards, ItemList and BreadcrumbList
  JSON-LD and hydrates without warnings; `sitemap.xml` lists the new routes and only cities
  with results. Checked at 1366 and 390 px, light and dark, no horizontal scroll at 320 px.
- Product business (item 4, D39; `product-facets.test.ts`, `catalog.routes.test.ts`,
  `offer-card.test.tsx`, `listing-page.test.tsx`): business counts ignore the business
  selection and apply the others, sorted by count with zero-count businesses kept;
  `vendorIds=` narrows `GET /catalog/products` and stays out of the facets SQL; a bad id → 422;
  `/products?vendor=` sends `vendorIds` to the list and the facets, and explore with
  `kind=products` to the list (`search.test.tsx`); a product card shows the
  member's business name without the `divided` service layout.
- Explore (ST-43, `search.test.tsx`): kind chips All, Deals, Products, Therapists with counts set
  `?kind=`; the filter panel follows the kind; list and grid render offer and therapist cards;
  signed-out Add to cart goes to sign in with the query kept; one (visually hidden) h1;
  `noindex, follow` and canonical `/explore`; `?category=` narrows to that category's kind.
- axe (WCAG 2.2 AA) clean on `/` in light, dark and high-contrast; no horizontal scroll at 320,
  390, 768 and 1280 px; full keyboard path (skip link, header, panels, tab bar, footer); Lighthouse
  SEO and Accessibility 100 and LCP under 2.5 s on mobile for `/`.
- Home slider console (D28): the overview lists Global first with each slider's status and progress;
  a row opens its builder; New state slider offers only states without one; the builder lists the
  state's visible items without typing, Add turns into Added, reorder saves the whole order and
  reverts on failure, remove offers Undo, a hidden item says why.
- Home slider: nothing can be added before a state is chosen; the search lists only that state's
  deals and products (a product through any active branch of its member); an item outside the
  state is 422 and a duplicate 409; a state with 5 eligible slides serves them, otherwise Global;
  the hero shows deal and product offer cards (`color="surface-high"`, `variant="plain"`), two at a time,
  with a "Service" / "Product" tag; each card links to its detail page and its actions group is
  named after the item; Add to cart and the heart work for a signed-in visitor and send others to
  sign in; every slide has the same height (checked at 1440 and 390 px); dots on the left and
  Previous / Next on the right move the slider (each dot a labelled button with a 24px target);
  while the request is pending a `sky-skeleton` shows and the fallback photo does not; it is gone
  once slides load, and on a failed request or no slides the photo shows instead (`home.test.tsx`).
- Loading states (ST-70): each preset renders one busy status region with the page's own label and decorative skeletons; card skeletons use the `CardGrid` classes; a lazy route shows `RouteFallback` until its chunk arrives; prerendered pages still hydrate (`hydration.test.tsx`) (`loading-skeleton.test.tsx`).
- Skeleton fidelity (ST-71): each card kind has its own structure; `RouteFallback` draws the wishlist, orders, cart, vendor, detail and explore pages for their URLs (`loading-skeleton.test.tsx`). Browser check: skeleton and loaded card sizes match within a few px at 1280 and 390px.
- Home category tiles (ST-73): the band shows tile skeletons under its real heading while the shell loads, then the tiles (`home.test.tsx`).
- Home category tiles (ST-73): the band shows skeleton tiles under its real heading while the shell loads, then the tiles (`home.test.tsx`).
- Product page loading (ST-74): every section, Details included, is a skeleton while loading (and in the route fallback), replaced by the product or the not-found panel (`product-detail.test.tsx`, `loading-skeleton.test.tsx`).
- Skeleton coverage (ST-75): route fallbacks for deal, therapist, order, order result, payments, invoices and blog pages; Home FAQ shows skeleton rows while loading (`loading-skeleton.test.tsx`, `home.test.tsx`).
- Console loading (ST-76): a table with `no-skeleton` shows the progress bar only (no skeleton rows, no empty flash); the console profile form shows a text loader and the customer one a skeleton (`sky-data-table.test.ts`, `profile-form.test.tsx`).
- Home Tag Sections console (PLANNING §7.1, built 2026-10-28): the overview lists Global first
  with how many of a state's 4 tags are enabled and live; a row opens the state page, which always
  shows all 4 rows (New, Deal, Hot Deal, Expire soon) even for a state never touched before; the
  Enabled switch upserts immediately and reverts on failure; "Open builder" goes to that one tag's
  ordered deal list (`home-tag-sections.test.tsx`, `home-tag-sections-state.test.tsx`,
  `home-tag-sections-builder.test.tsx` — 16 tests total).
- Home Tag Sections: a deal is manually picked per tag, never computed; the picker (`dealsOnly`
  mode of the shared `StateItemPicker`) shows status, discount and end date, hides the
  All/Deals/Products filter; an out-of-state deal is 422, a duplicate within one section is 409;
  Expire soon rejects a deal with no `endDate` or one already past as ineligible (not just
  unflagged); a section needs only 1 eligible deal to go live; a state's own configured row for a
  tag (enabled or not) never falls back to Global — only a tag the state never configured at all
  does (`home-tag-section.service.test.ts` — 25 tests). Storefront: up to 4 rails (New, Hot Deal,
  Deal, Expire soon — a different order from the admin screen) render right after Deals Near You,
  each only once the server resolves >=1 eligible deal for it (`home-tag-sections.test.tsx` in
  `pages/home` — 6 tests).
- CTA banners: a banner saves state, colour roles, image (one only) and slots; each slot shows the
  visitor's state's active in-date banners, else Global, else nothing; contrast holds for every
  colour role (axe); `<BannerSlot>` hydrates without warnings.
- JSON-LD is written only by `<JsonLd>`: a name containing `</script>` stays inside the script
  tag (ST-29, `seo/json-ld-usage.test.ts`).
- Suspended member's deals, branches and therapists absent; their deal URL returns the not-found
  page; prerender and sitemap exclude them (P10-33).
- Header account menu "Profile" and the tab bar "Account" use `useAccountLinks`: staff and
  members without the customer role go to `/account/dashboard`, customers to `/my-dashboard`. Staff who open a
  customer account URL directly (`/my-dashboard`, `/my-account/*`, `/orders`) land on
  `/account/dashboard`; customer + member users keep the customer layout.
- Visitor location (D40, ST-52 to ST-60; ST-55/ST-56/ST-57 verified 2026-11-30):
  - A saved location in `localStorage` wins on load and survives a new tab; no prompt shows.
  - With nothing saved and the permission unanswered, the browser prompt shows on load. Allowed:
    the exact point is reverse geocoded, saved, and the header shows "{label}, {city}". Blocked or
    failed: the IP location applies with no message; the next load does not ask again.
    (`location-context.test.tsx`, 20 tests)
  - Typing 3+ characters shows Google suggestions after 300 ms, nearest first; arrows, Enter and
    Escape work; picking one saves its point, city and state and reloads the results. The same
    control (`LocationSearch`) appears in the header dialog, the search panel and the sidebar
    (`location-search.test.tsx`, `city-picker-dialog.test.tsx`; `CityPicker` deleted).
  - ST-56 regression (2026-12-01): local Chromium at 1366 and 390 px on
    `/category/nails-lashes` with stubbed geo responses. The top header had one location
    trigger showing "Set location" before selection and "Indiranagar, Bengaluru" after a
    suggestion was picked and after reload. At both widths the sidebar opened
    `LocationSearch` and the header search panel accepted a place suggestion. The "Use my
    current location" action was present. F4 city selection carried the selected city into
    the submitted search.
  - Deal and therapist results use a 20 km radius from the point, nearest first; the Distance
    filter changes it and writes `radius` to the URL (`listing-params.test.ts`,
    `category.test.tsx`).
  - Nothing near the visitor: "No deals near {short place}" (hero: "No deals in …", full address as
    tooltip; `short-place.test.ts`) with a "Search another location" button
    that fires the open-picker event (no 50/100 km buttons). Header and footer stay. Covered by
    `no-deals-panel.test.tsx`, on category/explore/`/deals`/`/therapists` (`ListingBody`,
    `category.test.tsx`) and on home's "Deals near you" rail (`deals-near-you.tsx`, `home.test.tsx`). The header search panel shows the same "No deals within {km} km" text (no
    inline widen button in that compact panel) when the query still matched something else —
    (`use-search-suggestions.test.ts`, `site-header.test.tsx`). The row shows the full address;
    the old Search city control and `msd.searchCity` are gone. Home hero by location
    (`home-hero.service.test.ts`: radius filter, no cross-city fallback, products dropped, empty list;
    browser-checked 2026-12-11 on desktop and mobile with the empty state and Change Location).
  - Available cities lists each city with its count, links to its city page, marks the current
    city page, and its counts do not change with the visitor's location (`filter-panel.test.tsx`).
    ST-58 check (2026-12-01): Chromium confirmed the anchors and `aria-current` on
    `/category/nails-lashes`, `/deals`, `/therapists` and their Bengaluru variants with
    catalog fixtures. The SSR bundle produced these anchors and markers in the HTML before
    hydration. A therapy category produced links to `/therapists/:city`. `/explore` is a follow-up.
  - Focused D40 run (2026-12-01): 156 tests passed across `site-header.test.tsx`,
    `location-context.test.tsx`, `filter-panel.test.tsx`, `listing-page.test.tsx`,
    `category.test.tsx`, `location-search.test.tsx`,
    `city-picker-dialog.test.tsx`, `loaders.test.ts` and `use-search-suggestions.test.ts`.
  - City pages (`/deals/:city`, `/category/:slug/:city`, `/therapists/:city`) still prerender and
    stay in the sitemap.
  - Home slider, tag sections and banners follow the saved point's state; "NCT of Delhi" maps to
    "Delhi"; an unknown state shows Global.
  - Geo routes: invalid input 422; rate limit returns 429; a Google failure returns 502 and the
    key never appears in a response or log; a second reverse lookup within about 1 km is served
    from cache (`googlePlaces.provider.test.ts`, `geo.routes.test.ts`).
  - **Still blocked on ST-52** (no real `GOOGLE_MAPS_API_KEY`/`VITE_GOOGLE_MAPS_API_KEY` yet):
    manual browser checks of the full flow (ST-50), and `DealMap`'s Google provider actually
    rendering (ST-60).

- **ST-61 (2026-12-02):** Explore radios set `?kind=` and keep category only when it matches; All
  Categories clears `?category=`; Categories absent on `/deals`; products' Category facet is the
  first section; ₹ prefix on both price fields and the slider labels, API values unchanged; Logout
  asks first, Yes signs out once, No closes; Sign-in Return Back (`?next=`, history, direct open);
  OTP countdown, single resend, error copy per reason. Manual: phone width (390 px) toolbar and filter
  sheet, desktop and mobile filter state in sync.
- **ST-62 (2026-12-02):** menu drawer closed until opened; sections in order (categories, Support and
  Profile, More); category rows (icon, name, "N Services" count beneath, chevron; no accordion) linking to the category page; six static links from content;
  visitor Support/Profile go to Sign In (Support returns to the form), customer to the form and
  dashboard; close by button, scrim, Escape with scroll restored; link click navigates and closes;
  Wishlist and Cart actions show real counts and no badge at zero. Manual: 360 px and 430 px
  widths, no horizontal scroll, desktop header unchanged.
- **ST-66 (2026-12-03), `sky-skeleton`:** defaults are rectangle, elevation 0, not animated; variant,
  elevation and animated reflect; text renders 1 to 10 bones (0 gives 1, 50 gives 10) and only the
  last of several is shorter; rectangle and circle ignore `lines`; `width` / `height` reach the bone and
  a circle takes its height as width; elevation 0 to 3 map to `--sky-elevation-N`; the shimmer uses
  the motion token; no `label` is decorative, a `label` gives `role="status"`, `aria-busy` and
  one sr-only text, and removing it drops the role. Tests in `sky-skeleton.test.ts`. Manual: the
  `/showcase#skeleton` section in light and dark, with reduced motion on (no sweep), at 320 px.
### 4.5 Static content to 4.11 Social media

- Content routes enforce `content:<action>` (after P8-07); Admin sees no delete (P10-31).
- Rich text: an XSS payload is stripped on write and on render (P10-36).
- CTA banners, home slider, masters, social links: CRUD screens covered by their component tests;
  public catalog endpoints return active rows only.
- Static page header: `SectionHead media` renders in its right-column wrapper (`section-head.test`);
  hidden under 600px (checked in the browser at 390, 700 and 1366px, no horizontal scroll).
- Contact (`contact.test`): default address and email show when the CMS row is empty, the map
  embeds the address; CMS values and map embed win when set; an empty submit shows the required
  message. Become a member (`become-vendor.test`): h1 + partner team column; the notice is plain text
  before the form (no live region); an empty submit shows the business-name error.
- Analytics (after AN-02): no analytics cookie or GA request before consent; events carry ids only.

### 4.12 Platform

IDOR suite across all 14 resources, mass-assignment suite (extra keys → 422), upload abuse
(polyglot, wrong magic bytes, oversize, path traversal), PII scan of logs and responses for full
Aadhaar or PAN, concurrency (double refund, double payout, parallel status changes), migration and
rollback rehearsal (P11).

### 4.13 MyTherapist chat

Full guide: `MYTHERAPIST_CHAT.md`. Vitest: `api/mytherapist.test.ts`, `hooks/use-mytherapist-chat.test.tsx`,
`mytherapist-chat/*.test.tsx`. The chat service is always mocked.

- API: `startSession` returns the id; `sendMessage` posts `{session_id, message}` and returns `reply`;
  `getMessages` maps `assistant` to bot; `deleteSession` calls DELETE; no `Authorization` header and no
  credentials are sent; 429, 5xx, other 4xx, offline and a 30 s timeout map to distinct error codes.
- Hook: first send creates a session then chats; the id is saved with the user id; reopening
  restores history; an empty history clears a stale id; Retry replaces the error without a second
  user bubble; New chat deletes the session and empties the list; a different user or sign-out
  deletes the old session; nothing is cleared while auth is still loading; a send in flight is
  aborted on New chat and on unmount.
- Component: no output when signed out, while auth loads, or before hydration; launcher opens and
  closes the window and Escape returns focus to it; the parts are shared-ui ones (md-fab launcher,
  sky-card window, sky-action-field message box, suggestion chips, circular progress) with no plain
  button or input; a submitted message is sent and the box clears; an empty submit is ignored; a
  progress indicator shows while waiting; quick questions send and then disappear; error bubble
  shows Retry.
- Message text: https and http links become safe links; `javascript:` and `data:` stay text; trailing
  punctuation stays outside the link; emails become `mailto:`; `**bold**` renders; no HTML injection.

### 4.14 My account (customer)

Vitest: `profile-form.test.tsx`, `my-account-layout.test.tsx`, `form-controls` and the route skeleton
test.

- Contact: an empty name shows the name error under the Name field (not only in the footer); a bad
  email shows its error under Email; a valid change saves.
- Address: Save with the form empty or partly filled shows one error under each empty field (address,
  state, city, a 6-digit pincode) and does not call the API; typing in a field clears its error; the
  pincode keeps digits only; an API refusal still shows in the footer.
- Save is never disabled just because nothing changed: with no changes and a valid form it says
  "No changes to save." and does not call the API.
- Nav: the sidebar and dashboard cards list Dashboard, Profile, Orders, Wishlist, Cart and Support;
  `/my-account/payments` and `/my-account/invoices` redirect to `/orders` (payment status and the invoice are on each order page); `/my-account/settings` no longer exists (no placeholder page).

## 5. Security checklist (before each release)

- [ ] Public vs signed-in access matches `API.md` for every route.
- [ ] Ownership tested with another user's id (member, customer, order, branch): IDOR / BOLA.
- [ ] A member never sees another member's part of a shared order: lines, totals, payment amount,
      business or branch name, or a search hit (item 5, `services/order-member-scope.test.ts`);
      member dashboard revenue counts only their own paid lines.
- [ ] A normal user calling an admin endpoint directly gets 403.
- [ ] `/rbac/impersonate` restricted, short-lived, audited.
- [ ] OTP request and verify rate-limited, per IP + identifier and per identifier alone.
- [ ] Security headers present (`helmet`), `X-Powered-By` absent, body over 100 kb gets 413,
      `/docs` returns 404 in production, a token signed with another algorithm gets 401.
- [ ] Every name a member can set renders as text: no raw `dangerouslySetInnerHTML` with user data.
- [ ] No client can mark an order paid without provider verification.
- [ ] Uploads: type, size, content and ownership checked.
- [ ] No OTP, secret, token or unneeded private field in any response.
- [ ] Public catalog: only intended records and fields; maximum page size enforced; validated input.
- [ ] Errors expose no stack traces or database details.
- [ ] Logs carry a request id and no token, OTP, password, document or bank number (P2-10,
      `lib/logger.test.ts`, `middleware/requestLogger.test.ts`).
- [ ] No new loose body schema (P2-14, `body-schemas-strict.test.ts`; the frozen list only shrinks);
      shared field rules tested in `schemas/common.schema.test.ts`.
- [ ] Tokens only as bearer headers; the API sets no cookie (P2-16, `lib/token-transport.test.ts`).
- [ ] Raw SQL only as tagged `$queryRaw` / `$executeRaw` (P11-03, `lib/raw-sql.test.ts`).
- [ ] Every audit row uses an action from `lib/audit.ts` (P2-11: enforced by the type,
      `lib/audit.test.ts` checks the list is unique and dotted).
- [ ] Production boots only with a strong `JWT_SECRET`, exact `CORS_ORIGIN` origins and the four
      document and job secrets (P2-09, `config/env-checks.test.ts`, including a boot test).
- [ ] Sensitive admin actions are audited.

API docs prove that a route is registered, not that its runtime checks are right; this checklist
is the runtime check.

## 6. UAT by role

Log in as each console role (Super Admin, Admin, Marketing, Sales, Member, Support) and call one
route per resource. The result must match `PLANNING.md` §1.2: 200 where the role has the action,
403 where it does not, 404 for another member's record under own scope. Then repeat the main
journeys: Sales creates a member; the member completes profile, branch, therapist, deal, product;
Admin reviews documents; reminders arrive; Admin suspends and reactivates; a customer buys a deal.
Sign-off sheet: task P12-08.

## 7. Test data: 10 deals and 5 products

Status: draft, pending TL approval; do not insert until the blockers below are fixed.

Mapping to the API: category and subcategory resolve by name through `GET /vendors/categories`
(never hardcode ids); long text becomes sanitized HTML; packages map to
`{durationMinutes, sellingPrice, originalPrice}`; therapist type and name map to `therapistType`,
`personName` ("Not listed" becomes a neutral name such as "Team therapist"); discount is computed
on the server.

Blockers:
1. **Currency:** the content is USD; the app is INR and has no currency column. Convert first.
2. **Category type:** deals need a `SERVICE` category; deals 1 and 10 use "Therapy" (a `THERAPY`
   type). Move them or change the category.
3. **Same-duration packages:** deal 2 has two 60-minute options (body, foot); split into two deals
   (D13).
4. **Provenance:** copied from Groupon listings; rewrite as original copy and remove marketplace
   wording before any production insert.
5. **Ownership:** every therapist on a deal must belong to the deal's branch. Seed order: member,
   branch, therapists, deals (packages, therapist links), products, in a transaction per deal.

#### Index

| # | Deal | Category | Sub Category |
|---|------|----------|--------------|
| 1 | Consultation, Adjustments and Choice of Hydro Massage or Laser Therapy | Therapy | Physical Therapy |
| 2 | 60-Minute Deep Tissue Body or Foot Massage with Hot Stones and Essential Cream | Massage | Body Massage |
| 3 | 60-Minute Prenatal Massage with Aromatherapy | Massage | Prenatal Massage |
| 4 | 60-Minute Foot Reflexology Massage | Massage | Foot Massage |
| 5 | Full Body Steam, Exfoliating Scrub, Infrared Wrap and Shower | Spa & Wellness | Steam & Sauna |
| 6 | Keratin Smoothing Treatment | Hair | Hair Treatments |
| 7 | 60-Minute Hydrating Facial with Peel or Microdermabrasion | Skin & Beauty | Facial |
| 8 | Six Laser Hair Removal Sessions on a Choice of Area | Skin & Beauty | Hair Removal |
| 9 | Classic, Hybrid or Volume Full Set Eyelash Extensions | Nails & Lashes | Eyelash Services |
| 10 | 60-Minute Counseling Sessions for One or Two People | Therapy | Mental Wellness |

---

### PART 1: DEALS

---

#### Deal 1

**Category:** Therapy > Physical Therapy

**Source (reference only):** https://www.groupon.com/deals/delaware-injury-care-1 (Wilmington, DE)

**Title:** Consultation, Adjustments and Choice of Hydro Massage or Laser Therapy

**Slug:** consultation-adjustments-choice-of-hydro-massage-or-laser-therapy

**Short Description:** Patient needs are assessed in a preliminary consultation, followed by adjustments and therapy sessions for personalized care.

**Description:**
Struggling with chronic pain or a recent injury? This deal covers everything from an initial consultation to multiple adjustments and your choice of hydro massage or laser therapy sessions. Whether you are dealing with neck pain or back issues, these treatments are designed to help you feel better quickly.

The deal includes an initial consultation to assess patient needs, followed by either two or four adjustments. Patients can choose between hydro massage or laser therapy for additional relief. The clinic is staffed by board-certified chiropractors and treats back pain (including herniated discs, spinal misalignment and strained muscles), neck pain and shoulder pain. Dry hydrotherapy massage mimics the therapeutic effects of a hot tub lined with high-powered jets, and Class IV laser therapy is used for pain control. The clinic also offers specialized care for auto accident and work-related injuries.

**Notes:**
- Appointment required, subject to availability.
- Most insurances are also accepted as full payment.
- Redeemable at three locations: Wilmington, Milford and Dover (Delaware).

**Policy:**
Appointment required. Merchant's standard cancellation policy applies (any fees not to exceed the Groupon price).

**Terms and Conditions:**
- Consultation required before service. If you are ineligible, a refund will be provided.
- Valid only for option purchased.
- May be repurchased every 365 days.
- Limit 1 per visit.
- Limit 1 per person.
- All goods or services must be used by the same person.
- Promotional value expires 120 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| 1 Consultation, 2 Adjustments, Choice of 2 Hydro Massage or Laser Therapy Sessions | 5 visits (1 consultation + 2 adjustments + 2 therapy sessions) | $42.50 | $350.00 |
| 1 Consultation, 4 Adjustments, Choice of 4 Hydro Massage or Laser Therapy Sessions | 9 visits (1 consultation + 4 adjustments + 4 therapy sessions) | $65.00 | $550.00 |

**Therapist:**

| Type | Name |
|------|------|
| Board-Certified Chiropractor | Not listed on Groupon |

---

#### Deal 2

**Category:** Massage > Body Massage

**Source (reference only):** https://www.groupon.com/deals/777-massage (Austell, GA)

**Title:** 60-Minute Deep Tissue Body or Foot Massage with Hot Stones and Essential Cream

**Slug:** 60-minute-deep-tissue-body-or-foot-massage-hot-stones-essential-cream

**Short Description:** A 60-minute deep tissue massage on the full body or the feet, with hot stones and essential cream.

**Description:**
Looking for some well-deserved relaxation? This deal offers a soothing deep tissue massage experience that can help melt away the stress of everyday life. Choose a 60-minute deep tissue body massage or a 60-minute deep tissue foot massage. Each session uses firm pressure on the areas you ask for, combined with hot stones and essential cream. The body massage focuses on deep tissue work across the full body, while the foot massage targets deep tissue work on the feet. The service works well as a gift, giving the recipient a full, unhurried experience.

**Notes:**
- Phone appointment is required. Provide your voucher code when booking.
- You must tell the spa you are using a coupon when booking. If not disclosed, regular price will be charged.
- Please arrive on time. Late arrivals still end at the originally scheduled time.
- Coupons are not accepted on Fridays and Saturdays.
- Redeemable at two locations: Austell and Powder Springs (Georgia).

**Policy:**
No-shows will result in automatic redemption of your code. Only one coupon may be used per appointment, regardless of the number of guests. Consultation required; non-candidates and other refund requests will be honored before service is provided.

**Terms and Conditions:**
- Must sign waiver.
- Not valid with insurance.
- Not valid toward taxes or gratuity.
- May be repurchased every 60 days.
- Limit 1 per person.
- All goods or services must be used by the same person.
- Not valid with other offers or promotions.
- Promotional value expires 180 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| 60-Minute Deep Tissue Body Massage with Hot Stones and Essential Cream | 60 minutes | $89.60 | $128.00 |
| 60-Minute Deep Tissue Foot Massage with Hot Stones and Essential Cream | 60 minutes | $66.50 | $95.00 |

**Therapist:**

| Type | Name |
|------|------|
| Licensed Massage Therapist | Not listed on Groupon |

---

#### Deal 3

**Category:** Massage > Prenatal Massage

**Source (reference only):** https://www.groupon.com/deals/massage-therapy-by-mary-5-1 (Houston, TX)

**Title:** 60-Minute Prenatal Massage with Aromatherapy

**Slug:** 60-minute-prenatal-massage-with-aromatherapy

**Short Description:** A customized 60-minute prenatal massage with soothing aromatherapy for expecting moms.

**Description:**
Prenatal massage can help ease discomfort, reduce stress and prepare you for childbirth. Each session is customized to suit your personal preferences and health conditions, so comfort and care are the top priority during this special time. Soothing aromatherapy is included with every session. Choose a single session or a multi-session package for specialized care designed for pregnant women. The studio is located in a clinic inside a medical building in Houston.

**Notes:**
- Appointment required. Merchant contact information is available after purchase in your voucher.
- Same-day appointments are not allowed on Saturdays.
- The last available appointment is at 5:00 PM.
- The business is closed on Sundays.
- Location: 6301 Richmond Avenue, Suite 240, Houston, TX 77057.

**Policy:**
48-hour cancellation notice required.

**Terms and Conditions:**
- Limit 1 per person, may buy 1 additional as a gift.
- Not valid with other offers or promotions.
- Promotional value expires 180 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| One 60-Minute Prenatal Massage and Aromatherapy | 60 minutes | $64.00 | $125.00 |
| Two 60-Minute Prenatal Massages and Aromatherapy | 2 x 60 minutes | $134.00 | $250.00 |

**Therapist:**

| Type | Name |
|------|------|
| Licensed Massage Therapist | Not listed on Groupon |

---

#### Deal 4

**Category:** Massage > Foot Massage

**Source (reference only):** https://www.groupon.com/deals/brown-blissful-balance-llc-2 (Minneapolis, MN)

**Title:** 60-Minute Foot Reflexology Massage

**Slug:** 60-minute-foot-reflexology-massage

**Short Description:** Stress relief for tired feet. Reflexology targets pressure points to help you relax, with an optional upper body massage.

**Description:**
Looking for a way to unwind? Reflexology targets foot imbalances, enhancing well-being and promoting relaxation. Skilled reflexologists apply just the right amount of pressure on your feet, which can help ease stress and anxiety, manage pain and lift your mood. Choose a 60-minute foot reflexology massage, or the 60-minute Massage Special that combines reflexology with an upper body massage. Sessions are led by licensed massage therapists and begin with a brief intake to discuss pressure preferences, areas of focus and any contraindications.

**Notes:**
- All appointments must be scheduled online.
- Appointment time includes intake and dressing, so hands-on massage typically runs 50 minutes for a 60-minute booking.
- Reflexology is available for both male and female clients. Massage services are available for female clients only.
- The studio is on the 3rd floor of the building. Parking is plentiful.

**Policy:**
Appointment required. Merchant contact information is available after purchase in My Stuff. Must sign waiver.

**Terms and Conditions:**
- Not valid with other offers or promotions.
- May be repurchased every 30 days.
- Limit 1 per booking.
- Limit 1 per visit.
- Limit 1 per person.
- Promotional value expires 180 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| One 60-Minute Foot Reflexology Massage | 60 minutes | $50.40 | $80.00 |
| 60-Minute Massage Special: Reflexology and Upper Body Massage | 60 minutes | $64.80 | $120.00 |

**Therapist:**

| Type | Name |
|------|------|
| Licensed Massage Therapist / Reflexologist | Not listed on Groupon |

---

#### Deal 5

**Category:** Spa & Wellness > Steam & Sauna

**Source (reference only):** https://www.groupon.com/deals/avalon-day-spa-21 (Las Vegas, NV)

**Title:** Full Body Steam, Exfoliating Scrub, Infrared Wrap and Post-Treatment Shower

**Slug:** full-body-steam-exfoliating-scrub-infrared-wrap-post-treatment-shower

**Short Description:** A multi-step revitalizing package to detoxify your body, exfoliate your skin and soothe your senses.

**Description:**
Feeling stressed, tired or just not quite yourself lately? Reclaim your sense of well-being with a relaxing spa experience that goes beyond the ordinary. This multi-step Revitalizing Package includes a full body steam, an exfoliating scrub, an infrared wrap and a post-treatment shower, all in a tranquil, eco-conscious setting. The infrared sauna dome offers something different from a traditional spa. It is all about detoxification and deep relaxation.

**Notes:**
- Appointment required. Merchant contact information is available after purchase in your voucher.
- For 1 person.
- Package includes: full body steam, exfoliating scrub, infrared wrap and post-treatment shower.

**Policy:**
Fully refundable within 3 days after purchase. After that, the merchant's standard cancellation policy applies (any fees not to exceed the Groupon price).

**Terms and Conditions:**
- Valid only for option purchased.
- Not valid with other offers or promotions.
- Limit 1 per person.
- All goods or services must be used by the same person.
- Promotional value expires 90 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| Revitalizing Package: Full Body Steam, Exfoliating Scrub, Infrared Wrap and Post-Treatment Shower | Multi-step session (total time not listed on Groupon) | $159.00 | $200.00 |

**Therapist:**

| Type | Name |
|------|------|
| Spa Therapist | Not listed on Groupon |

---

#### Deal 6

**Category:** Hair > Hair Treatments

**Source (reference only):** https://www.groupon.com/deals/ariana-beauty-station-2 (Omaha, NE)

**Title:** Keratin Smoothing Treatment

**Slug:** keratin-smoothing-treatment

**Short Description:** Smooth, shiny, frizz-reduced hair with a keratin smoothing treatment, available as one or two sessions.

**Description:**
Ever wished for smooth, shiny hair without the frizz? A keratin smoothing treatment temporarily seals keratin into your hair. This helps reduce curls, repair damage and block humidity while making your hair soft and easy to manage. The salon uses award-winning products such as Keratin Complex, which reduce frizz and add shine without completely straightening the hair. A personalized consultation makes sure each client gets the right solution for their hair type. The stylist also offers keratin combined with color processing and a Cool Mint Scalp Treatment.

**Notes:**
- Appointment required. Contact the stylist by email to book.
- Treatment is done in a private salon suite.
- The stylist has 10 years of experience, with favorite services in coloring, straightening and keratin.

**Policy:**
Appointment required. May be repurchased every 30 days.

**Terms and Conditions:**
- Limit 3 per person, may buy 1 additional as a gift.
- May be repurchased every 30 days.
- Promotional value expires 180 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| One Keratin Smoothing Treatment | 1 session (length not listed on Groupon) | $175.00 | $350.00 |
| Two Keratin Smoothing Treatments | 2 sessions (length not listed on Groupon) | $270.00 | $600.00 |

**Therapist:**

| Type | Name |
|------|------|
| Hairstylist (10 years of experience) | Ariana |

---

#### Deal 7

**Category:** Skin & Beauty > Facial

**Source (reference only):** https://www.groupon.com/deals/skin-care-by-susan-7 (San Rafael, CA)

**Title:** 60-Minute Hydrating Facial with Peel or Microdermabrasion

**Slug:** 60-minute-hydrating-facial-with-peel-or-microdermabrasion

**Short Description:** A 60-minute hydrating facial with your choice of peel or microdermabrasion, plus an aromatic pressure point massage.

**Description:**
Looking to boost your skin's glow? Hydrating facials deeply moisturize and help prevent water loss, leaving your skin fresh. With the option of diamond microdermabrasion or a peel, dull skin cells are broken up to reveal a brighter, softer complexion, smoother makeup application and potential long-term benefits such as reduced sunspots. The signature Aqua Peel treatment revitalizes without discomfort, combining vacuum extraction and hydration. The service also includes an aromatic pressure point massage with essential oils.

**Notes:**
- Appointment required.
- Includes: hydrating facial, peel or microdermabrasion, Aqua Peel treatment and aromatic pressure point massage with essential oils.
- The esthetician explains each step and recommends products for at-home care.

**Policy:**
Fully refundable within 3 days after purchase. Merchant's standard cancellation policy applies (any fees not to exceed the Groupon price).

**Terms and Conditions:**
- Limit 1 per person, may buy 1 additional as a gift.
- Consultation required before service. If you are ineligible, a refund will be provided.
- Valid only for option purchased.
- May be repurchased every 365 days.
- All goods or services must be used by the same person.
- Promotional value expires 120 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| One 60-Minute Hydrating Facial with Peel or Microdermabrasion | 60 minutes | $110.20 | $190.00 |

**Therapist:**

| Type | Name |
|------|------|
| Licensed Esthetician | Susan |

---

#### Deal 8

**Category:** Skin & Beauty > Hair Removal

**Source (reference only):** https://www.groupon.com/deals/skinlicious-laser-aesthetics-1 (San Bruno, CA)

**Title:** Six Laser Hair Removal Sessions on a Choice of Area

**Slug:** six-laser-hair-removal-sessions-choice-of-area

**Short Description:** Say goodbye to razors. Six laser hair removal sessions performed by registered nurses on the area of your choice.

**Description:**
Enjoy six laser hair removal sessions and experience long-lasting smoothness without the hassle. Treatments are performed by skilled Registered Nurses using the Cynosure Elite iQ laser system, with a Skintel melanin reader for safety, and are suitable for all skin types. Choose one area when you book: underarms, bikini line, full face, chest, abdomen, Brazilian, Manzilian or buttocks. Hair reduces by roughly 10 to 15% per session, and treatment helps prevent razor bumps and ingrown hair.

**Notes:**
- Before your session: shave the area 24 to 48 hours prior. Avoid makeup, sunscreen, lotion or deodorant on the day.
- Aftercare: apply aloe vera, sunscreen or hydrocortisone within 24 hours. Avoid hot showers, exercise and high heat for 24 hours.
- Hair shedding occurs about 2 weeks after treatment. Shaving is allowed between sessions. Avoid plucking, tweezing, threading or waxing.
- Limit sun exposure 2 weeks before and after treatment.
- Not recommended if pregnant or breastfeeding. Avoid treatment on inflamed areas. Tell the clinic about recent acne or skincare medications, facial treatments or chemical peels.
- Possible reactions: temporary redness, mild rubber-band sensation, temporary follicle swelling.

**Policy:**
All sales final, no refunds. Appointment required: call the clinic and provide your coupon code. Consultation is required before service. If you are ineligible, a refund will be provided.

**Terms and Conditions:**
- Limit 1 voucher per person.
- Must use all treatments on the same area. Cannot be substituted for other body parts.
- Must be used within one year from activation date of the voucher.
- Must sign waiver.
- Promotional value expires 180 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| Six Sessions on Underarms or Bikini Line | 6 sessions (length not listed on Groupon) | $162.00 | $300.00 |
| Six Sessions on Full Face | 6 sessions (length not listed on Groupon) | $207.00 | $300.00 |
| Six Sessions on Chest, Abdomen, Brazilian, Manzilian or Buttocks | 6 sessions (length not listed on Groupon) | $243.00 | $300.00 |

**Therapist:**

| Type | Name |
|------|------|
| Registered Nurse (RN) | Not listed on Groupon |

---

#### Deal 9

**Category:** Nails & Lashes > Eyelash Services

**Source (reference only):** https://www.groupon.com/deals/lash-house-by-cam-3 (Napa, CA)

**Title:** Classic, Hybrid or Volume Full Set Eyelash Extensions

**Slug:** classic-hybrid-volume-full-set-eyelash-extensions

**Short Description:** A full set of silk eyelash extensions in a classic, hybrid or volume style for a natural, comfortable everyday look.

**Description:**
Enhance your look with a full set of eyelash extensions, choosing from classic, hybrid or volume styles. Each application is performed carefully for comfortable everyday wear, with results lasting about one month without a fill. A classic set applies one extension to each natural lash for added length and subtle volume. A hybrid set blends classic and volume techniques for a textured look with more fullness than classic but lighter than full volume. A volume set applies multiple lightweight extensions to each natural lash for a dramatic, dense look. The service is provided by a licensed esthetician based in Napa Valley.

**Notes:**
- Booking required: you must book directly through Groupon. Choose "Book Now" at purchase, or "Buy Now, Book Later" and book in My Stuff.
- Changes to bookings can generally be made up to 24 hours before the appointment in My Stuff.
- Silk eyelash extensions are used.

**Policy:**
24-hour notice required for cancellation or rescheduling. If the customer arrives late, the appointment may be forfeited with no refund. No-shows may not be entitled to a refund. Refunds are not possible once a booking has been made.

**Terms and Conditions:**
- Consultation required; non-candidates and other refund requests will be honored before service is provided.
- Not valid with other offers or promotions.
- May be repurchased every 90 days.
- Limit 1 per person.
- Promotional value expires 180 days after purchase.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| Classic Full Set | Full set (length not listed on Groupon) | $82.50 | $150.00 |
| Hybrid Full Set | Full set (length not listed on Groupon) | $90.00 | $150.00 |
| Volume Full Set | Full set (length not listed on Groupon) | $97.50 | $150.00 |

**Therapist:**

| Type | Name |
|------|------|
| Licensed Esthetician / Lash Artist | Cam (Camille) |

---

#### Deal 10

**Category:** Therapy > Mental Wellness

**Source (reference only):** https://www.groupon.com/deals/u-psych-llc (Miami, FL, telehealth)

**Title:** 60-Minute Counseling Sessions for One or Two People

**Slug:** 60-minute-counseling-sessions-for-one-or-two-people

**Short Description:** A 60-minute telehealth counseling session with a licensed mental health professional, for individuals or couples.

**Description:**
Whether you are feeling overwhelmed, facing relationship challenges, managing stress or anxiety, or simply looking for a safe place to talk, this 60-minute counseling session offers compassionate, professional support tailored to your needs. During your session, a licensed mental health professional listens carefully, helps you understand your concerns and works with you to identify practical next steps based on your goals. Choose an individual session or a couples session. Sessions are available in English and Spanish, and referrals or recommendations for ongoing care are given when appropriate. The clinic specializes in trauma, cognitive behavioral techniques, emotional regulation and systemic approaches for anxiety, social phobia, PTSD, depression, ADHD and family and couples counseling.

**Notes:**
- This is a confidential 60-minute phone (telehealth) session.
- Online redemption only. Appointment required. Merchant contact information is available after purchase in My Stuff.
- Available in English and Spanish.
- The clinic provides telehealth services to individuals in Florida.

**Policy:**
Merchant's standard cancellation policy applies (any fees not to exceed the Groupon price).

**Terms and Conditions:**
- May be repurchased every 30 days.
- Limit 5 per person.
- Promotional value expires 180 days after purchase. Amount paid never expires.

**Packages:**

| Package | Duration | Selling Price | Original Price |
|---------|----------|---------------|----------------|
| One or Two 60-Minute Intensive Counseling Sessions (1 person) | 60 minutes per session | $101.25 | $225.00 |
| One or Two 60-Minute Counseling Sessions for Two People | 60 minutes per session | $126.00 | $280.00 |
| Service Through Your Health Insurance (individual session) | 60 minutes | $11.00 | $25.00 |

**Therapist:**

| Type | Name |
|------|------|
| Licensed Mental Health Professional | Not listed on Groupon |

---

### PART 2: PRODUCTS

(Unchanged from the previous draft, as approved.)

---

#### Product 1

**Name:** Lavender and Sweet Almond Massage Oil, 100 ml

**Slug:** lavender-sweet-almond-massage-oil-100ml

**Brand:** Aurelle Botanicals

**Price:** $18.99

**Original Price:** $24.99

**Discount:** 24%

**Badge:** Best Seller

**Summary:** A silky, lightly scented massage oil that glides smoothly and leaves skin soft.

**Description:**
This massage oil blends nourishing sweet almond oil with calming lavender essential oil. It absorbs well without feeling greasy, so it works for full-body massage at home or for dry skin after a shower. The scent is soft and relaxing, suited to evening use. Pump bottle for easy, mess-free use. Suitable for most skin types. Patch test before first use.

**Ingredients:**
Prunus Amygdalus Dulcis (Sweet Almond) Oil, Helianthus Annuus (Sunflower) Seed Oil, Simmondsia Chinensis (Jojoba) Seed Oil, Lavandula Angustifolia (Lavender) Oil, Tocopherol (Vitamin E). Contains nut oil.

**Return Policy:**
Unopened and unused items can be returned within 30 days of delivery for a full refund. Opened items cannot be returned for hygiene reasons unless damaged or defective. Please contact support within 7 days with photos if the item arrives damaged.

---

#### Product 2

**Name:** Argan and Rosemary Scalp and Hair Oil, 100 ml

**Slug:** argan-rosemary-scalp-hair-oil-100ml

**Brand:** Verdana Hair Lab

**Price:** $16.50

**Original Price:** $22.00

**Discount:** 25%

**Badge:** New Arrival

**Summary:** A lightweight oil that nourishes the scalp, tames frizz and adds shine.

**Description:**
Made for dry, frizzy or rough hair. Argan oil softens the hair while rosemary oil leaves the scalp feeling fresh. Massage a few drops into the scalp as a pre-wash treatment, or smooth a small amount through the lengths and ends for shine. The formula is light and does not weigh hair down. Use 2 to 3 times a week.

**Ingredients:**
Argania Spinosa (Argan) Kernel Oil, Ricinus Communis (Castor) Seed Oil, Simmondsia Chinensis (Jojoba) Seed Oil, Rosmarinus Officinalis (Rosemary) Leaf Oil, Tocopherol, Parfum.

**Return Policy:**
Unopened items can be returned within 30 days of delivery for a full refund. Opened items cannot be returned unless damaged or defective. Refunds are issued to the original payment method within 5 to 7 business days of receiving the return.

---

#### Product 3

**Name:** Vitamin C and Hyaluronic Acid Brightening Face Serum, 30 ml

**Slug:** vitamin-c-hyaluronic-acid-brightening-face-serum-30ml

**Brand:** Lumiere Skin Co.

**Price:** $24.00

**Original Price:** $32.00

**Discount:** 25%

**Badge:** Top Rated

**Summary:** A daily serum that brightens dull skin and keeps it hydrated.

**Description:**
This lightweight serum pairs stable vitamin C with hyaluronic acid to help even out skin tone and boost hydration. It absorbs quickly and layers well under moisturizer and sunscreen. Apply 3 to 4 drops to a clean face every morning. Always follow with sunscreen. Suitable for normal, dry and combination skin. Not recommended for very sensitive skin without a patch test.

**Ingredients:**
Aqua, Ascorbyl Glucoside (Vitamin C), Sodium Hyaluronate, Glycerin, Niacinamide, Panthenol, Ferulic Acid, Propanediol, Phenoxyethanol.

**Return Policy:**
Unopened and sealed products can be returned within 30 days for a full refund. Opened products can be returned within 14 days only if you had an adverse skin reaction. Please share a photo of the product and a short description of the reaction with our support team.

---

#### Product 4

**Name:** Cuticle Oil and Nail Strengthener Duo

**Slug:** cuticle-oil-nail-strengthener-duo

**Brand:** Petal and Pearl

**Price:** $12.99

**Original Price:** $17.99

**Discount:** 28%

**Badge:** Staff Pick

**Summary:** A two-piece set to soften cuticles and help weak nails grow stronger.

**Description:**
This set includes a 10 ml cuticle oil pen and a 10 ml strengthening nail serum. Apply the cuticle oil once or twice daily to soften dry cuticles and reduce peeling. Use the nail serum under or over polish to help prevent splitting and breaking. Works well between manicure and nail extension appointments.

**Ingredients:**
Cuticle Oil: Simmondsia Chinensis (Jojoba) Seed Oil, Prunus Amygdalus Dulcis (Sweet Almond) Oil, Tocopherol, Citrus Aurantium Dulcis (Orange) Peel Oil.
Nail Serum: Aqua, Hydrolyzed Keratin, Panthenol, Biotin, Glycerin, Phenoxyethanol.

**Return Policy:**
Unopened sets can be returned within 30 days of delivery for a full refund. Opened sets cannot be returned unless defective. Contact support within 7 days of delivery if an item is missing or damaged.

---

#### Product 5

**Name:** Peppermint and Eucalyptus Foot Cream, 150 ml

**Slug:** peppermint-eucalyptus-foot-cream-150ml

**Brand:** Solewell Care

**Price:** $11.49

**Original Price:** $14.99

**Discount:** 23%

**Badge:** Limited Offer

**Summary:** A cooling, rich cream that softens rough heels and refreshes tired feet.

**Description:**
This foot cream combines shea butter and urea to soften dry, cracked heels and rough skin. Peppermint and eucalyptus give a cooling feel that is welcome after a long day on your feet. Massage into clean, dry feet at night and put on cotton socks for best results. Avoid broken skin and do not use between toes if irritated.

**Ingredients:**
Aqua, Butyrospermum Parkii (Shea) Butter, Urea, Glycerin, Cetearyl Alcohol, Mentha Piperita (Peppermint) Leaf Oil, Eucalyptus Globulus Leaf Oil, Dimethicone, Tocopherol, Phenoxyethanol.

**Return Policy:**
Unopened items can be returned within 30 days of delivery for a full refund. Opened items cannot be returned unless damaged or defective. Return shipping is free for damaged or incorrect items.

---

### Summary

| Item | Count |
|------|-------|
| Deals (all from Groupon) | 10 |
| Products | 5 |
| Categories covered | Massage (3), Spa & Wellness (1), Hair (1), Skin & Beauty (2), Nails & Lashes (1), Therapy (2) |

**Next step:** Waiting for TL approval. After approval, the data will be added to the database.
