export type LandmarkSource = 'manual';
export interface LandmarkFields {
  landmark: string | null;
  landmarkSource: LandmarkSource | null;
}

/**
 * Decides the `landmark`/`landmarkSource` pair for a vendor save. The landmark is typed by the
 * vendor (or staff) only: nothing is looked up or filled in automatically. Returns `{}` when the
 * update does not mention the landmark. The source is server-decided, never client-supplied.
 * (Old rows may still hold source "google" from an earlier version; they are left as they are
 * until someone edits the landmark.)
 */
export function resolveLandmark(opts: { input: { landmark?: string | null } }): Partial<LandmarkFields> {
  const { input } = opts;
  if (!('landmark' in input)) return {};
  const typed = typeof input.landmark === 'string' ? input.landmark.trim() : '';
  return typed ? { landmark: typed, landmarkSource: 'manual' } : { landmark: null, landmarkSource: null };
}
