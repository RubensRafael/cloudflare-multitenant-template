import { z } from 'zod';

import { FEATURE_KEYS, type FeatureKey } from '../features';

/** The tuple assertion must be `FeatureKey` (not `string`), otherwise zod infers a loose `string`. */
export const FeatureKeyEnum = z.enum(FEATURE_KEYS as [FeatureKey, ...FeatureKey[]]);

export type FeatureCatalogItemOutput = {
  key: FeatureKeyEnumType;
  name: string;
  description: string;
};

export const FeatureToggleInput = z.object({
  enabled: z.boolean(),
});

export type FeatureKeyEnumType = z.infer<typeof FeatureKeyEnum>;
export type FeatureCatalogItemOutputType = FeatureCatalogItemOutput;
export type FeatureToggleInputType = z.infer<typeof FeatureToggleInput>;
