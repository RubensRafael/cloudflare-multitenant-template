import type { ReactNode } from 'react';

import type { FeatureKey } from '../../../../shared/features';
import { useAuth } from '../../hooks/use-auth';

/** UI gate only: what actually blocks the call is the backend (`requireFeature`). */
export function FeatureGate({ feature, children }: { feature: FeatureKey; children: ReactNode }) {
  const { hasFeature } = useAuth();

  if (!hasFeature(feature)) {
    return null;
  }

  return <>{children}</>;
}
