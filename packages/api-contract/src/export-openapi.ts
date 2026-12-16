// Writes (or with --check, verifies) the mera-driver API contract file from the Zod schemas.
//
//   tsx packages/api-contract/src/export-openapi.ts [--check]
//
// The OpenAPI document is built by apps/mera-driver-api/src/openapi.ts. The result is committed
// as packages/api-contract/mera-driver/openapi.json, and every client is generated from that file.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateOpenApiDocument } from '../../../apps/mera-driver-api/src/openapi';

const target = resolve(__dirname, '../mera-driver/openapi.json');
const content = `${JSON.stringify(generateOpenApiDocument(), null, 2)}\n`;
const current = existsSync(target) ? readFileSync(target, 'utf8') : null;

if (process.argv.includes('--check')) {
  if (current !== content) {
    console.error('[api-contract] openapi.json is out of date. Run: npx nx run api-contract:generate');
    process.exit(1);
  }
  console.log('[api-contract] openapi.json is up to date');
} else if (current !== content) {
  writeFileSync(target, content);
  console.log('[api-contract] wrote packages/api-contract/mera-driver/openapi.json');
} else {
  console.log('[api-contract] openapi.json already up to date');
}
