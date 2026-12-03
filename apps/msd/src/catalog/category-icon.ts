import content from '../content.json';

const config = content.categoryIcons;
const bySlug = config.bySlug as Record<string, string>;

/**
 * The Material Symbols icon for a category, so the same category shows the same icon in the
 * mobile menu, home tiles and search suggestions. Matches the slug (an exact entry first, then a
 * keyword inside it, so `hair-spa` and `nails-lashes` still resolve); an unknown or missing slug
 * gets the default. The map lives in content.json.
 */
export function categoryIcon(slug?: string | null): string {
  const key = slug?.trim().toLowerCase();
  if (!key) return config.default;
  return bySlug[key] ?? config.keywords.find((k) => key.includes(k.match))?.icon ?? config.default;
}
