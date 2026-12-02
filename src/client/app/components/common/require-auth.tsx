import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import type { FeatureKey } from '../../../../shared/features';
import { useAuth } from '../../hooks/use-auth';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return null;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

export function RequireGuest({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

/** Same criterion as `FeatureGate`, for a whole screen; it only avoids showing the screen — the backend (`requireFeature`) is what blocks. */
export function RequireFeature({
  feature,
  children,
}: {
  feature: FeatureKey;
  children: ReactNode;
}) {
  const { hasFeature } = useAuth();

  if (!hasFeature(feature)) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p>This feature is not available for your workspace.</p>
      </div>
    );
  }

  return <>{children}</>;
}

/** Admin-only; assumes it is already inside `RequireAuth`. It only hides the screen — the backend (`requireAdmin`) blocks the write. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (user?.role !== 'ADMIN') {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p>This page is restricted to administrators.</p>
      </div>
    );
  }

  return <>{children}</>;
}
