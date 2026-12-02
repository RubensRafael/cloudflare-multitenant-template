import { Settings, StickyNote } from 'lucide-react';
import type { ComponentType, ReactElement } from 'react';
import { Navigate } from 'react-router';

import type { FeatureKey } from '../../shared/features';
import { ForgotPasswordPage } from '../app/routes/auth/forgot-password.page';
import { LoginPage } from '../app/routes/auth/login.page';
import { ResetPasswordPage } from '../app/routes/auth/reset-password.page';
import { SettingsPage } from '../app/routes/settings/settings.page';
import { NotFoundPage } from '../app/routes/not-found.page';
import { NotesPage } from '../app/routes/notes/notes.page';

export interface AppRoute {
  path: string;
  element: ReactElement;
  /** When present, the route shows up in the sidebar menu. */
  label?: string;
  icon?: ComponentType<{ className?: string }>;
  /** Hidden from the menu for non-admins, and shows "restricted access" on the route itself. */
  adminOnly?: boolean;
  /** Hidden from the menu for a tenant without the feature, and shows "unavailable" on the route itself (see `RequireFeature`). */
  feature?: FeatureKey;
}

export const appRoutes: AppRoute[] = [
  { path: '/', element: <Navigate to="/notes" replace /> },
  { path: '/notes', element: <NotesPage />, label: 'Notes', icon: StickyNote },
  {
    path: '/settings',
    element: <SettingsPage />,
    label: 'Settings',
    icon: Settings,
    adminOnly: true,
  },
  { path: '*', element: <NotFoundPage /> },
];

export const authRoutes: AppRoute[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
];

export const navItems = appRoutes.filter((route): route is AppRoute & { label: string } =>
  Boolean(route.label),
);
