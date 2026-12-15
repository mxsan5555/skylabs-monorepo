# mera-driver tests

## Run the tests

```bash
npx nx run mera-driver:test          # @angular/build:unit-test
npx nx run mera-driver-api:test      # Vitest + Supertest, Prisma mocked
npx nx run-many -t lint test build --projects=mera-driver,mera-driver-api,shared-ui
```

Run `npx nx run mera-driver:test` whenever `packages/shared-ui` changes.

## Rules

- Components that use `<md-*>` tags need `schemas: [CUSTOM_ELEMENTS_SCHEMA]`.
- Route tests: 401 without a token, 403 without the permission, 200 with it, 404 for another user's record on portal and assigned routes.
- Acceptance scenarios for each feature live in its spec (section 7). Every feature must pass the same table on the API, web and Flutter.

## Known failing specs

Baseline recorded 2026-10-17: **12 failing web specs** (app routes RBAC wiring, users "Login As", the drivers page with `rbac.permissionsCatalog is not a function`). Task X-01. The number must not grow.

The API audit on 2026-11-24 reported `mera-driver-api` at 702 passed and 1 skipped (see [the audit](./research/2026-11-24-api-architecture-audit.md)). Re-run the web tests on the new branch and update this list with the real current count.

## Role-isolation scenarios to keep as cross-role tests

These came from the old role specification. Each should become an automated test where it is not covered yet.

| Scenario | Expected |
|---|---|
| Verifier A opens verifier B's assigned driver by URL or API | Denied, including PDF, document and review endpoints |
| Driver reassigned from A to B | A loses access, B gets it |
| Driver reads another driver's own endpoint | Denied. Identity is resolved on the server |
| Customer changes a booking or customer id | Other customer's data denied |
| Support views a permitted booking | Related summary only, no private documents or totals |
| Admin hard-deletes ledger, KYC or audit history | Denied |
| Permission revoked while a token is active | API and refreshed menu reflect the removal |
| Edit granted without View | Permissions stay independent, GET still denied |
| Limited user opens a staff PDF or export | Denied |
| Super Admin clone, or removing the last Super Admin | Clone has no bypass, last owner protected |
| "Login As" preview, then a new tab or closing the tab | The new tab and the next visit use the real session |
| Sign out during or after a preview | Real tokens cleared, preview and bootstrap cleared |
