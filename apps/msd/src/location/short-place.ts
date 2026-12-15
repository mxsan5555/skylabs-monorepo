interface PlaceNames {
  label?: string | null;
  city?: string | null;
}

const looksLikeCode = (part: string) => /\d/.test(part);

/**
 * Short name of the visitor's place for headings: "{locality}, {city}" ("Talwandi, Jaipur"), else
 * the city, else the label's first segment. `null` when there is nothing to name. The full address
 * stays available as the `label` (e.g. for a `title` tooltip).
 */
export function shortPlaceName({ label, city }: PlaceNames): string | null {
  const cityName = city?.trim() || null;
  const parts = (label ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (cityName) {
    const at = parts.findIndex((part) => part.toLowerCase() === cityName.toLowerCase());
    const locality = at > 0 ? parts[at - 1] : undefined;
    return locality && !looksLikeCode(locality) ? `${locality}, ${cityName}` : cityName;
  }
  return parts[0] ?? null;
}
