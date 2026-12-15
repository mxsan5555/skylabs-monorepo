# Team guide: Mera Driver specs

How to continue the spec work. Read this first, then pick the next feature from section 4.

## 1. What this repo is

Business requirement specs for **Mera Driver**: pages and features, written before any code. Developers build from these specs.

| Item | Value |
|---|---|
| Repo | The skylabs monorepo, folder `docs/mera-driver/`. The spec work used to live in `github.com/mxsan5555/delete-sky-md` (archived, history only) |
| Working branch | Any feature branch from `main`, named like the existing ones |
| Target code | `apps/mera-driver` (Angular 21), `apps/mera-driver-api` (Express, Prisma, Zod, PostgreSQL) |
| Mobile | A Flutter app on the same API (planned as `apps/mera-driver-mobile`). It must give the same journey as the web |
| Services | Cloudflare R2 (private files), Railway (API, database), Vercel (web), Razorpay, Google Maps, Firebase push |

## 2. Folder layout

```
docs/mera-driver/
  roles.md                      roles, purpose, role-to-role CRUD (source of truth)
  TEAM-GUIDE.md                 this file
  <page>/
    <page>.md                   page spec
    <page>-source.md            the requester's original words, unedited
    <feature>/
      <feature>.md              feature spec
      <feature>-source.md       original words for the feature
.claude/
  commands/page.md              /page command
  commands/feature.md           /feature command
  templates/page-template.md    page format
  templates/feature-template.md feature format
```

## 3. How to write a spec

Use Claude Code in this folder.

| Step | Command | Result |
|---|---|---|
| New page | `/page <description>` | `docs/mera-driver/<page>/<page>.md` |
| Feature on a page | `/feature <page-slug> <feature-slug>` | `docs/mera-driver/<page>/<feature>/<feature>.md`, page updated |

Each command asks 6 rounds of questions, one at a time:
1. Roles
2. Features (or the feature's steps)
3. API and routing
4. Data, errors and validation
5. Must have and must not have
6. Reuse

Answer each round, or reply `skip` to turn it into an open question. Claude then shows a summary. Choose **Write the spec**.

### Rules every spec follows

1. **Roles come from `docs/mera-driver/roles.md` only.**
   - Never redefine a role in a spec.
   - If a role rule changes, update `roles.md`: bump its version and add a changelog row.
   - Keep `roles.md` to roles, purpose and CRUD. No feature details.
2. **Keep it short.**
   - Simple English, tables and bullets.
   - No repeated text, no analysis sections.
   - Answered questions go into the body. Only open questions stay in the list.
3. **Requirements vs ideas.** Your decisions are requirements. Claude's ideas go under "Claude recommendations" until you accept them.
4. **Original words.** The requester's text goes unedited into the `-source.md` file.
5. **Versions.**
   - Every change bumps `version`, sets `updated` and adds a changelog row.
   - A feature spec's `page:` line names the page version it matches.
6. **API style.** Routes at the root, no `/api/v1`. Zod validation on every endpoint. Masking and money calculations happen on the server only.
7. **Writing style.**
   - Active voice. No em dashes.
   - Banned words: delve, leverage, robust, seamless, furthermore, moreover.
   - Use numbers, not "many".
8. **Security.**
   - No secrets in the repo.
   - Keys go in environment variables.
   - HTTPS in production.
   - Input validation on every endpoint.

### Git rules

- **Commit message:** one line, `type(scope): Title`. Example: `docs(customer): Specify booking-request feature`. No body.
- **No AI attribution:** no "Co-Authored-By", no "Generated with".
- **One commit per finished piece of work.** Review the staged files before committing.
- **Access:** this repo pushes as `mxsan5555`. Ask the owner for access before pushing.

## 4. Where we are (2026-12-11)

### Page: Add a Driver (`docs/mera-driver/add-a-driver`, v2.1.0)

All 11 features are specified:
1. personal-details
2. document-upload
3. job-preferences
4. consent-and-fee
5. kyc-status-tracking
6. driver-activation
7. missing-document-reminders
8. document-expiry
9. application-refund
10. kyc-notifications
11. profile-change-requests

**Related pages still to spec with `/page`:**
- `driver-sign-in`: must support one login with a role switch to the customer role
- `driver-dashboard`
- `application-intake`
- `kyc-review`
- `change-request-queue`
- `driver-profile-view`
- `notification-log`
- `notification-templates`
- `driver-portal`

### Page: Customer (`docs/mera-driver/customer`, v1.1.0)

| # | Feature | Status | Next command |
|---|---|---|---|
| 1 | customer-sign-in | Specified | |
| 2 | customer-personal-details | **Next** | `/feature customer customer-personal-details` |
| 3 | customer-driver-preferences | Not started | `/feature customer customer-driver-preferences` |
| 4 | driver-search | Not started | `/feature customer driver-search` |
| 5 | booking-request | Not started | `/feature customer booking-request` |
| 6 | trip-tracking | Not started | `/feature customer trip-tracking` |
| 7 | waiting-charges | Not started | `/feature customer waiting-charges` |
| 8 | booking-cancellation-refund | Not started | `/feature customer booking-cancellation-refund` |
| 9 | booking-payment | Not started | `/feature customer booking-payment` |
| 10 | my-bookings | Not started | `/feature customer my-bookings` |
| 11 | driver-rating | Not started | `/feature customer driver-rating` |

Work in this order. Booking features depend on search, and payment depends on the pricing config.

### Decisions already made for Customer (do not ask again)

- **Fields:** Personal Details reuses the driver v2 field rules: optional last name and email, no religion, no UPI QR code. "Other" addresses are many, each with a label.
- **Access:**
  - Search is public.
  - Booking needs sign-in, a complete profile (name, photo, 1 address) and a verified email.
- **Booking:**
  - One driver per booking.
  - Only active, KYC-approved drivers appear in search.
  - Nearby drivers get the request by Firebase push, with SMS as the fallback. The first to accept wins.
- **Tracking:** live by WebSocket. Google Maps for maps and ETA.
- **Payment:** postpaid. Fare is distance + time.
- **Charges:** every amount is set in a pricing config that Admin and Super Admin can change. Defaults:

  | Case | Rule |
  |---|---|
  | Waiting | 5 free minutes, then ₹5 per minute |
  | Driver late start | 5 free minutes, then a ₹5 per minute penalty |
  | Customer late start | 5 free minutes, then a ₹5 per minute charge |

- **Cancellation:**

  | Case | Result |
  |---|---|
  | Customer cancels before accept | Free |
  | Customer cancels after accept, before arrival | Fixed fee |
  | Customer cancels after arrival or during the trip | Time used + fee |
  | Driver cancels before the start | Penalty |
  | Driver cancels a running trip | Time used + fee + penalty (who pays which part: open question 5) |

- **Out of scope:**
  - Company and Vendor bulk search (later).
  - Support editing customers. Support views only.
- **Platforms:** web and Flutter share one API and one journey.

## 5. Open items for the owner

Answer these before or during the next features:

1. **Customer page:**
   - GST rate
   - night charge
   - location retention
   - masked calls
   - driver cancels a running trip: who pays what
   - acceptance timeout and the "nearby" radius
2. **Notifications:** the Customer page list is not confirmed yet. Confirm per feature.
3. **Add a Driver:**
   - question 30: `unapproved` resubmission
   - question 31: unclaimed intake
   - question 32: Sales & Marketing Aadhaar view
   - question 12: Aadhaar legal review, required before release
4. **`roles.md`:** Vendor and Company permissions are TBD.
5. **Risk:** a customer's bank or UPI account can't be charged for cancellation without prior authorisation. The proposed fix is Razorpay UPI AutoPay or an e-mandate.

## 6. Before you start

1. Pull the branch. Check `git status`: the work from 2026-12-11 must already be committed and pushed.
2. Read `docs/mera-driver/roles.md`, `docs/mera-driver/customer/customer.md` and `docs/mera-driver/customer/customer-sign-in/customer-sign-in.md`. The sign-in spec is the best example of the expected format.
3. Run the next command from section 4.
