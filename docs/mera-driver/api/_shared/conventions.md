# Shared API conventions (proposed)

Every screen document builds on these. Base path and version prefix are **not** decided here; align with the backend when implementing.

## Response format

```json
{ "success": true, "data": {}, "meta": {} }
```

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Check the fields", "details": {} } }
```

## Data rules

- JSON, camelCase. Money: integer paise with `Paise` suffix. Time: ISO 8601 UTC; shown in Asia/Kolkata.
- Pagination: `cursor` + `limit` for feeds and histories; `page` + `limit` + `meta.total` where the screen shows a total (driver search).
- Sorting with `sort`, filtering with named query parameters. Unknown parameters are rejected.
- Critical writes (booking, payment, submission) require `Idempotency-Key`.

## Authentication and authorization

- Access token: short-lived JWT (15 minutes proposed). Refresh token: opaque, rotated, hashed at rest.
- Roles: `CUSTOMER`, `DRIVER` (one user may hold both). Support and admin roles are needed for KYC review and tickets, but no such screens were supplied.
- Every request checks role, account status, and **ownership** of the record. A record owned by someone else returns 404.
- Driver job endpoints also require an approved application.

## Security baseline (OWASP API Top 10)

- Schema validation on body, query and path; reject unknown fields (mass assignment).
- Parameterised queries through the ORM; escape user text on output.
- HTTPS only; CORS allow-list; CSRF protection wherever auth uses cookies.
- Rate limits per IP and per user; stricter on OTP, codes, search and geocoding.
- Response DTOs expose only the fields a screen needs.
- Secrets from environment configuration, never in code or logs.
- Audit log for authentication, KYC, payment, payout and booking state changes.

## Transactions and background work

- State changes use a conditional update on the current status, inside a transaction with their event and money rows.
- Outbox table or queue for push, SMS, email, payouts, expiry of offers and reconciliation. Jobs are idempotent with retry and a dead-letter list.
- Horizontal scaling: API stateless; rate limits, cache and pub/sub in a shared store.

## Observability

`X-Request-Id` on every request, structured logs, error tracking, latency and error-rate metrics per route, alerts on payment, OTP and job failures.
