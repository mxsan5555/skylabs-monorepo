import { showSnackbar } from '../snackbar/snackbar';

/** Copy shown when a save would change nothing. */
export const NO_CHANGES_MESSAGE = 'No changes to save.';

export interface ChangeOptions {
  /** Compare arrays as sets (id lists such as `therapistIds`) instead of by position. */
  unordered?: boolean;
}

/**
 * Canonical form of a value for comparison: `null` / `undefined` / blank strings collapse to
 * `''`, strings are trimmed, numbers and booleans compare as their string form (form inputs hold
 * strings, server rows hold numbers), object keys are ordered and empty entries dropped.
 */
function normalize(value: unknown, options: ChangeOptions): unknown {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value instanceof Set) return normalize([...value], { ...options, unordered: true });
  if (Array.isArray(value)) {
    const items = value.map((item) => normalize(item, options));
    return options.unordered ? items.map((item) => JSON.stringify(item)).sort() : items;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => [key, normalize(entry, options)] as const)
      .filter(([, entry]) => entry !== '' && !(Array.isArray(entry) && entry.length === 0))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return Object.fromEntries(entries);
  }
  return value;
}

/**
 * True when `current` differs from `original` in a way a user would call a change. Compares
 * values, not input events, so editing a field and restoring it reads as unchanged. Pass `keys`
 * to compare only those fields (e.g. the visible section of a tabbed form).
 */
export function hasChanges(current: unknown, original: unknown, keys?: readonly string[], options: ChangeOptions = {}): boolean {
  const pick = (source: unknown) => {
    if (!keys || typeof source !== 'object' || source === null) return source;
    const record = source as Record<string, unknown>;
    return Object.fromEntries(keys.map((key) => [key, record[key]]));
  };
  return JSON.stringify(normalize(pick(current), options)) !== JSON.stringify(normalize(pick(original), options));
}

/**
 * Guard for a save handler: when nothing changed, shows "No changes to save." on the app's snackbar
 * and returns `true` so the caller returns before calling the API. `original` must come from
 * the loaded server entity (through the form's own mapper), so it follows async loads and saves.
 */
export function skipIfUnchanged(current: unknown, original: unknown, keys?: readonly string[], options: ChangeOptions = {}): boolean {
  return skipUnless(hasChanges(current, original, keys, options));
}

/** "No changes to save." on the app's one snackbar (`showSnackbar` from `snackbar/snackbar.tsx`), `success` variant. */
export function showNoChanges(): void {
  showSnackbar(NO_CHANGES_MESSAGE, { variant: 'success' });
}

/** Same guard for a form that combines several comparisons (`hasChanges(a) || hasChanges(b, …)`). */
export function skipUnless(changed: boolean): boolean {
  if (changed) return false;
  showNoChanges();
  return true;
}
