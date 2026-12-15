---
doc: System design (simple, free tier, swappable)
version: 1.1.0
updated: 2026-12-14
---

# System design

Goal: build and test on free tiers, grow later by changing settings, not code. Every outside service sits behind a small interface (a "port"), so swapping a provider means writing one adapter and changing one environment variable.

Statuses and flows are defined in the feature specs under `docs/mera-driver/customer`. This file does not repeat them.

Prices and limits below were checked on 2026-12-14 from web search and change often. Recheck the pricing link before relying on a number.

## 1. Stack

| Part | Choice | Free-tier note |
|---|---|---|
| API | Node.js, Express, Zod, OpenAPI generated from the Zod schemas | |
| Database | PostgreSQL through Prisma, plain Postgres features only | Host decided in section 4 |
| Maps | Google Maps (Routes API) behind `MapsPort` | 10,000 free requests a month for each Routes Essentials SKU. A billing account is required. Set a budget alert and restrict the key |
| Files | Cloudflare R2, private bucket, signed links | Free: 10 GB storage, 1 million writes, 10 million reads a month, no egress fee |
| API hosting | Railway | Terms unclear: official docs say Free gives $5 usage a month, other pages say $1, and a new-account rule may require a paid plan. Check the pricing page first. Fallback: Render or Fly.io, same Dockerfile |
| Web hosting | Vercel | Hobby is personal and non-commercial only. Fine for development. A real launch needs Pro, or move the web app to Cloudflare Pages |
| Code and CI | GitHub, GitHub Actions | Free |
| Payments | Razorpay | No monthly fee, a fee per transaction. Test mode is free. Live mode needs business KYC |
| Push | Firebase Cloud Messaging (FCM) | No-cost product on the Spark plan, no card needed. No FCM quota figure found, check the page |
| Email | Resend | Free: 3,000 emails a month, capped at 100 a day (sent and received both count) |
| Errors | Sentry | Developer plan free: 5,000 errors a month, 1 user. Over-quota behaviour unconfirmed |

## 2. Swappable design

One folder of interfaces, one folder of adapters, one environment variable per port.

| Port | Used for | Adapter now | Swap later to |
|---|---|---|---|
| `MapsPort` | ETA, route, distance, geocode | Google Routes | Mapbox, Ola Maps, OSRM |
| `StoragePort` | KYC documents | R2 through the S3 SDK (endpoint from env) | AWS S3, Backblaze, Supabase Storage |
| `PaymentPort` | orders, refunds, webhook check | Razorpay | Cashfree, Stripe |
| `NotifyPort` | push, email, in-app | FCM, Resend | OneSignal, Amazon SES, Brevo |
| `JobPort` | expiry timers, reminders | pg-boss (a table in Postgres) | BullMQ on Redis |
| `CachePort` | rate limits, search cache | In-memory | Upstash Redis |
| `RealtimePort` | live location and status | WebSocket in the API process | Redis pub/sub across servers |

Rules:
- Feature code imports a port, never a provider SDK.
- Settings only come from environment variables (`DATABASE_URL`, `STORAGE_ENDPOINT`, `MAPS_PROVIDER`). Nothing provider-specific in the database schema.
- The API ships as one Dockerfile, so any host that runs a container works.
- Every adapter has a fake for tests, so tests never call a paid service.

## 3. Core design decisions

| Topic | Decision |
|---|---|
| Driver lock | An accepted job locks the driver until `completed` or `cancelled`. A database rule (a unique partial index on the driver for the statuses `accepted` to `in progress`) makes a double lock impossible. Accept runs in one transaction. Other pending requests to that driver expire. Search hides locked drivers |
| State machine | One function holds the allowed moves. Anything else returns 409 |
| Idempotency | An `idempotency_keys` table. Used for booking create, cancel, payment create and the ₹500 enrollment fee. Webhooks dedupe on event id |
| Location | One `driver_last_location` row per driver, updated in place. Trip trail in `booking_locations`, about every 5 seconds |
| Nearby | PIN, locality and state tiers, plus a straight-line distance for Right now. PostGIS later |
| Real-time | One WebSocket route, with the 10-second refresh fallback |
| Rate limits | OTP, sign-in, search, cancel. In-memory now |
| Config | Every amount and limit comes from [pricing-config](./pricing-config/pricing-config.md) |

## 4. Accounts

| Account | Why | Needed | Free? | Create | Pricing |
|---|---|---|---|---|---|
| GitHub | Code, CI | Now | Yes | https://github.com/signup | https://github.com/pricing |
| Cloudflare | R2 storage, later DNS and CDN | Now | Yes | https://dash.cloudflare.com/sign-up | https://developers.cloudflare.com/r2/pricing/ |
| Google Cloud | Maps keys | Now | Free caps per SKU, card and billing account required | https://console.cloud.google.com | https://developers.google.com/maps/billing-and-pricing/pricing |
| Razorpay | Payments, test mode first | Now | No monthly fee | https://dashboard.razorpay.com/signup | https://razorpay.com/pricing/ |
| Resend | Verification and receipt emails | When sign-up is built | Yes, with the 100 a day cap | https://resend.com/signup | https://resend.com/pricing |
| Railway | API, jobs, maybe Postgres | After checking its terms | Unclear | https://railway.com | https://railway.com/pricing |
| Vercel | Angular web app | When the web app deploys | Hobby, non-commercial | https://vercel.com/signup | https://vercel.com/pricing |
| Firebase | Push (FCM) | When the driver accept flow is tested on phones | Yes | https://console.firebase.google.com | https://firebase.google.com/pricing |
| Sentry | Error tracking | Optional, at the start of testing | Yes, 1 user | https://sentry.io/signup/ | https://sentry.io/pricing |
| Domain registrar | API, web and email domain | Before real users | Paid, small | | |
| Apple and Google Play developer | Flutter app release | Later | Paid | | |

Suggested order: GitHub, Cloudflare, Google Cloud, Razorpay, Resend. Then the host after checking terms. Firebase and Sentry later.

Database: start with Railway Postgres if the free credit holds. If not, use Neon (https://neon.tech) or Supabase (https://supabase.com/pricing) free Postgres, which have size limits and idle pauses. Only `DATABASE_URL` changes, so switching costs one export and import.

Sign-up cautions:
- Google Cloud: create a budget alert straight after setup, and restrict the Maps key to the server address.
- Razorpay: live mode needs business KYC, which can take days. Start it early.

## 5. Why each outside service is in the plan

| Service | Reason in this app | When |
|---|---|---|
| Resend | A customer needs a verified email before booking. Sign-in codes, receipts and KYC notices go by email | When sign-up is built |
| Firebase | A driver has 10 minutes to answer a request. If the app is closed, in-app notices do not reach them. Push also covers "driver on the way" and "arrived" (booking-request question 4) | When the driver accept flow reaches real phones. Until then, in-app notices and the 10-second refresh |
| Sentry | Shows crashes and failed requests with a stack trace | Optional. Server logs are enough early |

## 6. Email decision

- **Use Resend free for development.** The 100 a day cap is the real limit. With about 500 drivers and 5,000 customers it will be passed in real use.
- **Before real users:** move to Resend paid (about $20 a month for 50,000 emails) or Amazon SES (about $1 to $1.60 per 10,000 emails, needs an AWS account and a verified domain). It is one adapter behind `NotifyPort`.
- **Sendy (https://sendy.co) is not used.** It is a self-hosted PHP and MySQL newsletter tool for bulk campaigns. It costs a $69 one-time license per domain, plus Amazon SES, plus a server (about $10 to $40 a month by one source). Its docs for one-off transactional sends were not confirmed. It does not fit verification codes and receipts. It could sit on top of SES later if the business wants marketing newsletters.
- **Gmail SMTP:** development only, never for real users.
- **Brevo:** a possible alternative with a free daily allowance (about 300 a day, not verified).

## 7. Estimates (assumptions for one launch city)

| Item | Estimate |
|---|---|
| Users | 500 drivers, 5,000 customers, a few staff |
| Bookings | About 200 a day, 50 trips at peak |
| Location writes | About 10 a second at peak trips, up to 50 a second with 500 drivers Online |
| Trail storage | About 70 KB per hour of trip. About 14 MB a day, about 5 GB a year |
| KYC files | About 500 drivers x 6 files x 1 MB = about 3 GB, inside the R2 free 10 GB |
| Maps calls | ETA every 45 seconds per active trip. 50 trips x 80 calls an hour could pass 10,000 a month quickly, so cache and recalculate only when the driver moves |

Targets: search under 500 ms and other calls under 300 ms at the 95th percentile. Uptime 99.5% to start. Strict consistency for money, status and the driver lock. Ratings and search can lag a little.

## 8. What breaks first (and the fix, later)

| Order | Problem | Fix |
|---|---|---|
| 1 | Google Maps free cap and cost | ETA caching, straight-line fallback, budget alert. Swap `MapsPort` if needed |
| 2 | Free hosting limits (sleep, CPU, memory) | Move the Dockerfile to a paid small plan |
| 3 | Resend 100 a day cap | Resend paid or Amazon SES |
| 4 | One server holds all WebSocket connections | Redis pub/sub, then a second server |
| 5 | Location table growth | Monthly partitions, retention rule |
| 6 | Search speed at 100x | PostGIS, short result cache |

## 9. Left for later

PostGIS or Redis GEO, Redis, a second server, offline mode and optimistic UI in the apps, map marker clustering, a virus scan on uploads, a read replica, a newsletter tool.

## 10. Open items

1. Confirm Railway's current free terms before choosing the API and database host.
2. A job accepted for a far-future date hides the driver until it ends (booking-request question 3). Confirm.
3. The `driver-portal` spec (Online toggle, accept screen) does not exist yet.
4. Phone OTP: SMS in India needs DLT registration and costs money. The specs should use email OTP for now. Confirm.
5. Sentry: confirm what happens past 5,000 errors a month.

## 11. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-14 | First version: stack, ports and adapters, accounts, estimates, scale plan |
| 1.1.0 | 2026-12-14 | Free-tier limits for Firebase, Resend and Sentry, sign-up and pricing links, why each service is needed, email decision (Sendy not used) |
