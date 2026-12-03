import { describe, it, expect } from 'vitest';
import content from '../content.json';
import { categoryIcon } from './category-icon';

describe('categoryIcon', () => {
  it('maps known slugs to their meaningful icon', () => {
    expect(categoryIcon('massage')).toBe('massage');
    expect(categoryIcon('spa-retreats')).toBe('spa');
    expect(categoryIcon('hair-nails')).toBe('content_cut');
    expect(categoryIcon('skin-beauty')).toBe('face_3');
    expect(categoryIcon('therapy')).toBe('healing');
  });

  it('resolves unlisted slugs by keyword, the first match winning', () => {
    expect(categoryIcon('nails-lashes')).toBe('back_hand');
    expect(categoryIcon('hair-spa-treatment')).toBe('content_cut');
    expect(categoryIcon('spa-wellness')).toBe('spa');
    expect(categoryIcon('Deep-Tissue-Massage')).toBe('massage');
  });

  it('falls back to the default for unknown, empty or missing slugs', () => {
    const fallback = content.categoryIcons.default;
    expect(categoryIcon('zzz')).toBe(fallback);
    expect(categoryIcon('')).toBe(fallback);
    expect(categoryIcon(undefined)).toBe(fallback);
    expect(categoryIcon(null)).toBe(fallback);
  });

  it('only uses icons that exist in the installed Material Symbols font', async () => {
    const { readFileSync } = await import('node:fs');
    const { createRequire } = await import('node:module');
    const dts = readFileSync(createRequire(import.meta.url).resolve('material-symbols/index.d.ts'), 'utf8');
    const icons = new Set([
      content.categoryIcons.default,
      ...Object.values(content.categoryIcons.bySlug),
      ...content.categoryIcons.keywords.map((k) => k.icon),
    ]);
    for (const icon of icons) expect(dts, icon).toContain(`"${icon}"`);
  });
});
