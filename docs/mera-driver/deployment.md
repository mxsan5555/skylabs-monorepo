# mera-driver deployment

App-specific settings. Shared steps: `docs/DEPLOYMENT.md`. Hosting choices and free-tier notes: [system-design.md](./system-design.md).

## Vercel: `mera-driver` project

No environment variables. The API base is compile-time: set `apps/mera-driver/src/environments/environment.prod.ts` to `https://<mera-driver-api-railway-domain>` (no `/api/v1`) and commit. Output folder: `dist/apps/mera-driver/browser`.

## Railway: `mera-driver-api` service

| Variable | Value | Secret |
|---|---|:-:|
| `DATABASE_URL` | Neon direct string for db `mera_driver` (separate Neon project from msd) | yes |
| `NODE_ENV` | `production` | |
| `PORT` | `3334`, equal to the domain target port | |
| `JWT_SECRET` | fresh 64-char hex, different from msd-api's | yes |
| `JWT_ACCESS_TTL_MINUTES` / `JWT_REFRESH_TTL_DAYS` | `15` / `30` | |
| `OTP_EXPIRY_MINUTES` / `OTP_MAX_ATTEMPTS` | `10` / `5` | |
| `GOOGLE_CLIENT_ID` | OAuth client id (may stay blank if Google sign-in is unused) | |
| `GOOGLE_CLIENT_SECRET` | OAuth secret | yes |
| `GOOGLE_CALLBACK_URL` | `https://<mera-driver-api-railway-domain>/auth/google/callback` (no `/api/v1`) | |
| `CORS_ORIGINS` | exact Vercel origin(s), comma-separated (plural name) | |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` | email OTP sender | |
| `SMTP_PASS` | mail password | yes |
| `EMAIL_FROM` | sender name and address | |
| `SMS_API_URL` / `SMS_SENDER` / `SMS_OTP_TEMPLATE` | SMS OTP provider, sender id, DLT template | |
| `SMS_API_KEY` | SMS provider key | yes |

No Razorpay or R2 variables yet. Uploaded driver documents are served from the API's `/uploads` folder today. Move them to object storage (R2) before relying on Railway, because its disk is wiped on every redeploy.

## Mobile (Flutter)

Planned: Android builds from GitHub Actions on a `mobile-v*` tag, testers through Firebase App Distribution. See [system-design.md](./system-design.md) and the plan for `apps/mera-driver-mobile`.
