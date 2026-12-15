# api-contract

The mera-driver API contract, written once and turned into typed clients for every app.

```
apps/mera-driver-api/src/openapi.ts     builds the OpenAPI 3.1 document from the Zod schemas
        |
        v
packages/api-contract/mera-driver/openapi.json   committed contract (the single source for clients)
        |
        +--> packages/api-contract/mera-driver/schema.d.ts   TypeScript types (openapi-typescript)
        +--> apps/mera-driver-mobile/lib/data/api/            Dart client (swagger_parser + build_runner)
```

## Use it in the web app

```ts
import { createMeraDriverClient } from '@skylabs-monorepo/api-contract';

const api = createMeraDriverClient({ baseUrl: environment.apiUrl });
const { data, error } = await api.POST('/auth/otp/request', { body: { /* typed */ } });
```

Paths, parameters, request bodies and responses are checked at compile time. Prefer this client over a new hand-written `*-api.service.ts`, and move old services over when a feature slice touches them.

## Use it in the Flutter app

```dart
import 'package:dio/dio.dart';
import 'package:meradriver/data/api/export.dart';

final api = MeraDriverApi(Dio(), baseUrl: 'http://localhost:3334');
final response = await api.auth.postAuthOtpRequest(
  body: const OtpRequest(identifier: 'a@b.com', purpose: OtpPurpose.login),
);
```

Every API response is an envelope `{ data, error, meta? }`, with `error` null on success and `data` null on failure. The generated models decode both. Only the paths listed under `include_paths` in `apps/mera-driver-mobile/swagger_parser.yaml` are generated (today `/auth/**`). Add a path there when a feature needs it, and regenerate.

## Change the API

Rules for `openapi.ts` so that both clients stay correct:
- Build responses with `envelope(schema)`. It marks `data` and `error` as nullable with a union. A bare `.nullable()` on a named schema is dropped by the generator, so do not use it.
- Give shared shapes a name with `.openapi('Name')`, and add `tags: ['...']` to each path. Names and tags become the Dart class and client names.
- The Dart generator reads OpenAPI 3.1 null unions in its current version. `swagger_parser` 2.x needs Dart 3.13, so it is not used yet.

1. Change the route and its Zod schema in `apps/mera-driver-api`, and add or update its entry in `src/openapi.ts`. An endpoint that is not in `openapi.ts` is not in any client.
2. `npx nx run api-contract:generate` (writes `openapi.json` and `schema.d.ts`)
3. `npx nx run mera-driver-mobile:generate-api` (writes the Dart client)
4. Commit the code and the regenerated files together.

`npx nx run api-contract:check` fails when `openapi.json` or `schema.d.ts` is out of date and type-checks the package. `npx nx run mera-driver-mobile:check-api` regenerates the Dart client and fails if that changes any committed file. Run both in CI.

## Coverage

The contract covers the operations described in `openapi.ts` (147 operations on 94 paths at the time of writing). The API has more handlers than that. Document an endpoint in `openapi.ts` before a client needs it.
