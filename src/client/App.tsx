import { Outlet, Route, Routes } from 'react-router';

import { AppShell } from './app/components/common/app-shell';
import {
  RequireAdmin,
  RequireAuth,
  RequireFeature,
  RequireGuest,
} from './app/components/common/require-auth';
import { Toaster } from './app/components/ui/sonner';
import { AuthProvider } from './app/hooks/use-auth';
import { SysAdminPage } from './app/routes/sys-admin/sys-admin.page';
import { appRoutes, authRoutes } from './config/routes';

function AppLayout() {
  return (
    <RequireAuth>
      <AppShell>
        <Outlet />
      </AppShell>
    </RequireAuth>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster richColors position="bottom-right" />
      <Routes>
        {/* Standalone mode, without RequireAuth/RequireGuest/AppShell -- it manages its own session. */}
        <Route path="/sys-admin" element={<SysAdminPage />} />
        {authRoutes.map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={<RequireGuest>{route.element}</RequireGuest>}
          />
        ))}
        <Route element={<AppLayout />}>
          {appRoutes.map((route) => {
            let element = route.element;
            if (route.feature) {
              element = <RequireFeature feature={route.feature}>{element}</RequireFeature>;
            }
            if (route.adminOnly) {
              element = <RequireAdmin>{element}</RequireAdmin>;
            }
            return <Route key={route.path} path={route.path} element={element} />;
          })}
        </Route>
      </Routes>
    </AuthProvider>
  );
}
