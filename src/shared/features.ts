/** Single source of the per-tenant features (backend and frontend). The key is a `String` in the database (not an enum): a new feature needs no migration. */
export const FEATURES = {
  CSV_EXPORT: {
    name: 'CSV export of notes',
    description:
      'Lets the tenant export its notes as CSV (example of a feature enabled per tenant).',
  },
} as const;

export type FeatureKey = keyof typeof FEATURES;

export const FEATURE_KEYS = Object.keys(FEATURES) as FeatureKey[];

/** Pure on purpose: it runs the same on the backend (`assertFeature`) and on the client (`AuthProvider.hasFeature`). */
export function hasFeature(features: readonly FeatureKey[], key: FeatureKey): boolean {
  return features.includes(key);
}
