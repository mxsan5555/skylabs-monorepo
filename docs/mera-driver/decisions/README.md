# Decisions

One short file per decision: `YYYY-MM-DD-topic.md` with what was decided, why, and what it replaces. Open questions stay in the spec they belong to.

Decisions made on 2026-12-14 (to be written up as files when each is first needed):

| Decision | Short reason |
|---|---|
| Product name is mera-driver | One name for docs, code and tokens |
| Web (Angular) and mobile (Flutter) are two apps built side by side, sharing design tokens, the API contract, a component catalogue, the specs and the acceptance criteria | Components cannot be shared between Angular and Flutter |
| Flutter lives in the monorepo as `apps/mera-driver-mobile` | One PR across API, web and mobile |
| Staff use the Angular web portal only | Staff screens are desktop work |
| One seed colour `#1175BC` for both apps, tokens at `packages/design-tokens/mera-driver/` | Same look and feel |
| Phone OTP and email OTP both for register and sign-in | Users pick either |
| An accepted job locks the driver until `completed` or `cancelled` | A driver cannot be booked twice |
| Free tiers first, every outside service behind a port | Swap providers without a rewrite. See [system-design.md](../system-design.md) |

Decisions written up as files:

| File | Topic |
|---|---|
| [2026-12-28-app-set.md](./2026-12-28-app-set.md) | One Angular web app, one Flutter mobile app, legacy web app archived |
