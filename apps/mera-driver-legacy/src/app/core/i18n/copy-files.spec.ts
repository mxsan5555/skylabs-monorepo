import { describe, it, expect } from 'vitest';
// The copy files are data in packages/i18n, not an Nx project, so the relative paths are intended.
/* eslint-disable @nx/enforce-module-boundaries */
import en from '../../../../../../packages/i18n/mera-driver/en.json';
import hi from '../../../../../../packages/i18n/mera-driver/hi.json';
import mr from '../../../../../../packages/i18n/mera-driver/mr.json';
/* eslint-enable @nx/enforce-module-boundaries */

type Copy = { [key: string]: string | Copy };

/** Flat list of dot keys, ignoring translator notes (`<key>.comment`). */
function keysOf(copy: Copy, prefix = ''): string[] {
  return Object.entries(copy).flatMap(([key, value]) =>
    typeof value === 'string' ? (key === 'comment' ? [] : [prefix + key]) : keysOf(value, `${prefix}${key}.`),
  );
}

function placeholders(copy: Copy, key: string): string[] {
  const value = key.split('.').reduce<string | Copy>((node, part) => (node as Copy)[part], copy) as string;
  return (value.match(/{{\s*\w+\s*}}/g) ?? []).sort();
}

describe('copy files', () => {
  const source = keysOf(en);

  for (const [code, copy] of [['hi', hi], ['mr', mr]] as const) {
    it(`${code}.json has exactly the keys of en.json`, () => {
      expect(keysOf(copy).sort()).toEqual([...source].sort());
    });

    it(`${code}.json has no empty values and keeps every {{variable}} of en.json`, () => {
      for (const key of source) {
        const text = key.split('.').reduce<string | Copy>((node, part) => (node as Copy)[part], copy) as string;
        expect(text.trim(), `${code}: ${key} is empty`).not.toBe('');
        expect(placeholders(copy, key), `${code}: ${key} variables`).toEqual(placeholders(en, key));
      }
    });
  }
});
