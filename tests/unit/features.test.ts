import { describe, expect, it } from 'vitest';

import { FEATURE_KEYS, FEATURES, hasFeature } from '../../src/shared/features';

describe('features', () => {
  it('the catalog is never empty and every entry has a name/description', () => {
    expect(FEATURE_KEYS.length).toBeGreaterThan(0);
    for (const key of FEATURE_KEYS) {
      expect(FEATURES[key].name).toBeTruthy();
      expect(FEATURES[key].description).toBeTruthy();
    }
  });

  describe('hasFeature', () => {
    it('fail closed: an empty list never enables anything', () => {
      expect(hasFeature([], 'CSV_EXPORT')).toBe(false);
    });

    it('enabled when the key is in the list', () => {
      expect(hasFeature(['CSV_EXPORT'], 'CSV_EXPORT')).toBe(true);
    });
  });
});
