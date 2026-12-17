import * as path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
import { parseOtpProvider, productionEnvProblems } from './env-checks';

// Loaded once, first thing, before any other module reads process.env.
// apps/msd-api/.env.local is never committed (see .gitignore); .env.example documents the shape.
//
// This intentionally does NOT rely on `__dirname` alone: under the Nx/webpack production
// build everything is bundled into a single dist/apps/msd-api/main.js, which changes
// __dirname's depth relative to the source tree. Try a couple of likely locations instead,
// In local development the selected env file is authoritative, so an inherited DATABASE_URL
// cannot silently point the API at another database. Production skips these files and uses
// platform-injected secrets.
if (process.env.NODE_ENV !== 'production') {
  const candidates = [
    path.join(__dirname, '../../.env.local'), // unbundled dev (src/config -> apps/msd-api)
    path.join(__dirname, '../../.env'), // fallback for checked-in local dev env files
    path.join(process.cwd(), 'apps/msd-api/.env.local'), // run from workspace root
    path.join(process.cwd(), 'apps/msd-api/.env'), // run from workspace root with fallback file
    path.join(process.cwd(), '.env.local'), // run from apps/msd-api itself
    path.join(process.cwd(), '.env'), // run from apps/msd-api itself with fallback file
  ];
  const envFile = candidates.find((p) => fs.existsSync(p));
  if (envFile) dotenv.config({ path: envFile, override: true });
}

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function envString(name: string, fallback = ''): string {
  const value = process.env[name];
  return value === undefined ? fallback : value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: optionalInt('PORT', 3333),

  databaseUrl: required('DATABASE_URL'),

  jwtSecret: required('JWT_SECRET'),
  jwtAccessTtlMinutes: optionalInt('JWT_ACCESS_TTL_MINUTES', 15),
  /** Rolling session length: every successful refresh re-issues a new session for this long
   *  from "now" (see token.service.ts#rotateRefreshToken calling issueRefreshSession again),
   *  so a user active at least once every 60 days never has to re-enter an OTP. */
  jwtRefreshTtlDays: optionalInt('JWT_REFRESH_TTL_DAYS', 60),

  otpExpiryMinutes: optionalInt('OTP_EXPIRY_MINUTES', 10),
  otpMaxAttempts: optionalInt('OTP_MAX_ATTEMPTS', 5),
  get otpProvider() {
    return parseOtpProvider(process.env.OTP_PROVIDER);
  },
  set otpProvider(value: string) {
    process.env.OTP_PROVIDER = String(value).trim();
  },
  get adminLoginOtp() {
    return envString('ADMIN_LOGIN_OTP');
  },
  set adminLoginOtp(value: string) {
    if (value === undefined || value === null || value === '') delete process.env.ADMIN_LOGIN_OTP;
    else process.env.ADMIN_LOGIN_OTP = String(value);
  },
  get memberLoginOtp() {
    return envString('MEMBER_LOGIN_OTP');
  },
  set memberLoginOtp(value: string) {
    if (value === undefined || value === null || value === '') delete process.env.MEMBER_LOGIN_OTP;
    else process.env.MEMBER_LOGIN_OTP = String(value);
  },
  get salesLoginOtp() {
    return envString('SALES_LOGIN_OTP');
  },
  set salesLoginOtp(value: string) {
    if (value === undefined || value === null || value === '') delete process.env.SALES_LOGIN_OTP;
    else process.env.SALES_LOGIN_OTP = String(value);
  },
  get marketingLoginOtp() {
    return envString('MARKETING_LOGIN_OTP');
  },
  set marketingLoginOtp(value: string) {
    if (value === undefined || value === null || value === '') delete process.env.MARKETING_LOGIN_OTP;
    else process.env.MARKETING_LOGIN_OTP = String(value);
  },
  get supportLoginOtp() {
    return envString('SUPPORT_LOGIN_OTP');
  },
  set supportLoginOtp(value: string) {
    if (value === undefined || value === null || value === '') delete process.env.SUPPORT_LOGIN_OTP;
    else process.env.SUPPORT_LOGIN_OTP = String(value);
  },
  get superAdminLoginMobile() {
    return envString('SUPERADMIN_LOGIN_MOBILE');
  },
  set superAdminLoginMobile(value: string) {
    if (value === undefined || value === null || value === '') delete process.env.SUPERADMIN_LOGIN_MOBILE;
    else process.env.SUPERADMIN_LOGIN_MOBILE = String(value);
  },
  get superAdminLoginOtp() {
    return envString('SUPERADMIN_LOGIN_OTP');
  },
  set superAdminLoginOtp(value: string) {
    if (value === undefined || value === null || value === '') delete process.env.SUPERADMIN_LOGIN_OTP;
    else process.env.SUPERADMIN_LOGIN_OTP = String(value);
  },
  otpRequestRateLimitPer10Min: optionalInt('OTP_REQUEST_RATE_LIMIT_PER_10_MIN', 5),
  /** OTP sends per identifier per hour, from any IP (stops IP rotation buying fresh codes). */
  otpIdentifierRateLimitPerHour: optionalInt('OTP_IDENTIFIER_RATE_LIMIT_PER_HOUR', 10),
  /** Local test contacts whose order notices are written to the console instead of delivered. */
  devOtpIdentifiers: (process.env.DEV_OTP_IDENTIFIERS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  /** Proxies in front of the API (Railway: 1). 0 locally, so a client cannot fake its IP. */
  trustProxyHops: optionalInt('TRUST_PROXY_HOPS', 0),
  /** Swagger UI at /docs: on outside production, off in production unless API_DOCS=true. */
  apiDocsEnabled: process.env.API_DOCS === 'true' || process.env.NODE_ENV !== 'production',
  /** One JSON log line per request (P2-10). On outside tests unless REQUEST_LOGGING=false. */
  requestLogging: process.env.REQUEST_LOGGING ? process.env.REQUEST_LOGGING === 'true' : process.env.NODE_ENV !== 'test',

  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  /** Comma list of Android / iOS OAuth client IDs whose ID tokens `POST /auth/google/mobile`
   *  accepts (the web `GOOGLE_CLIENT_ID` is always accepted too). */
  googleMobileClientIds: (process.env.GOOGLE_MOBILE_CLIENT_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  /** Shown to a suspended member so they know how to get their account back. */
  supportEmail: process.env.SUPPORT_EMAIL ?? '',
  supportPhone: process.env.SUPPORT_PHONE ?? '',
  /** 32 bytes, base64. Encrypts full Aadhaar and PAN numbers at rest. Optional in development. */
  fieldEncryptionKey: process.env.FIELD_ENCRYPTION_KEY ?? '',
  /** The storefront's public origin, for links in customer emails (order page). Defaults to the
   *  first CORS origin, which is the storefront in every environment we run. */
  publicSiteUrl: (process.env.PUBLIC_SITE_URL ?? '').trim().replace(/\/$/, ''),
  /** D38: an order SMS goes out only when its DLT template id is set; email always goes. */
  smsDltTemplateOrderConfirmed: process.env.SMS_DLT_TEMPLATE_ORDER_CONFIRMED ?? '',
  smsDltTemplatePaymentFailed: process.env.SMS_DLT_TEMPLATE_PAYMENT_FAILED ?? '',
  /** Shared with the Railway cron service; guards `/internal/jobs/*`. Unset disables the jobs (503). */
  cronSecret: process.env.CRON_SECRET ?? '',
  /** Secret mixed into the document number hash used for the duplicate check. */
  docHashPepper: process.env.DOC_HASH_PEPPER ?? '',
  googleCallbackUrl:
    process.env.GOOGLE_CALLBACK_URL ?? 'http://localhost:3333/api/v1/auth/google/callback',

  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:4200')
    .split(',')
    .map((s) => s.trim()),

  // SMS OTP delivery (ConnectExpress). Intentionally optional here — the OTP flow also
  // serves email identifiers, which don't need these — the provider itself validates
  // presence at send time and reports exactly which var is missing.
  smsApiUrl: process.env.SMS_API_URL ?? '',
  smsApiKey: process.env.SMS_API_KEY ?? '',
  smsSender: process.env.SMS_SENDER ?? '',

  // Email OTP delivery (SMTP). Same "optional here, validated at send time" rationale as
  // the SMS vars above.
  smtpHost: process.env.SMTP_HOST ?? '',
  smtpPort: optionalInt('SMTP_PORT', 587),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER ?? '',
  smtpPass: process.env.SMTP_PASS ?? '',
  emailFrom: process.env.EMAIL_FROM ?? '',

  // Razorpay (test mode). Same "optional here, validated at send time" rationale as SMS/SMTP —
  // payment.service.ts's Razorpay client construction is what actually requires these.
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? '',

  // Media storage (Deal/Product/Therapist/Vendor/Category/CMS images+video) → Cloudflare R2
  // (S3-compatible object storage). Optional here — validated at first upload by lib/media-storage
  // (the S3 client is constructed lazily), same "optional here, needed at use time" rationale as
  // the SMS/SMTP/Razorpay vars above. `R2_PUBLIC_BASE_URL` is the frontend's concern
  // (VITE_MEDIA_BASE_URL), not the API's — the API only needs the four upload credentials.
  r2AccountId: process.env.R2_ACCOUNT_ID ?? '',
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
  r2Bucket: process.env.R2_BUCKET ?? '',
  /** Private bucket for member KYC documents (no public access). Uploads fail until it is set. */
  r2PrivateBucket: process.env.R2_PRIVATE_BUCKET ?? '',
  r2PublicUrl: process.env.R2_PUBLIC_URL ?? '',

  // Google Maps Platform (PLANNING.md §4 Location, D40): Places (Autocomplete + Details) and
  // Geocoding only — ST-52 provisions the billing account/key, ST-53 is the one caller
  // (geo.service.ts/googlePlaces.provider.ts). Optional here, validated at call time (same
  // "optional here, needed at use time" rationale as the SMS/SMTP/Razorpay vars above) so the
  // API still boots in environments that don't need Location yet.
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY ?? '',
  /** Per-IP budget on the public `/geo/*` routes (PLANNING §4: "rate-limited per IP"). */
  geoRateLimitPerMinute: optionalInt('GEO_RATE_LIMIT_PER_MINUTE', 30),
};

// P2-09: production fails fast on weak or missing security settings instead of starting with
// them. The message names the variables only, never their values.
if (env.nodeEnv === 'production') {
  const problems = productionEnvProblems(process.env);
  if (problems.length > 0) throw new Error(`Unsafe production environment: ${problems.join('; ')}`);
}
