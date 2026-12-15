# api-contract

The mera-driver API contract, written once and turned into typed clients for every app.

```
apps/mera-driver-api/src/openapi.ts     builds the OpenAPI 3.1 document from the Zod schemas
        |
        v
packages/api-contract/mera-driver/openapi.json   committed contract (the single source for clients)
        |
        +--> packages/api-contract/mera-driver/schema.d.ts   TypeScript types (openapi-typescript)
        +--> Dart client for the Flutter app                  (see below)
```

## Use it in the web app

```ts
import { createMeraDriverClient } from '@skylabs-monorepo/api-contract';

const api = createMeraDriverClient({ baseUrl: environment.apiUrl });
const { data, error } = await api.POST('/auth/otp/request', { body: { /* typed */ } });
```

Paths, parameters, request bodies and responses are checked at compile time. Prefer this client over a new hand-written `*-api.service.ts`, and move old services over when a feature slice touches them.

## Change the API

1. Change the route and its Zod schema in `apps/mera-driver-api`, and add or update its entry in `src/openapi.ts`. An endpoint that is not in `openapi.ts` is not in any client.
2. `npx nx run api-contract:generate`
3. Commit the code and the regenerated files together.

`npx nx run api-contract:check` fails when `openapi.json` or `schema.d.ts` is out of date and type-checks the package. Run it in CI.

## Coverage

The contract covers the operations described in `openapi.ts` (147 operations on 94 paths at the time of writing). The API has more handlers than that. Document an endpoint in `openapi.ts` before a client needs it.
