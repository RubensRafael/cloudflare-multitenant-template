import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import type { LoggedInUserOutputType } from '../../../shared/dto';
import { hasFeature, type FeatureKey } from '../../../shared/features';
import { authApi } from '../api/auth.api';
import { usersApi } from '../api/users.api';
import { useApiLazyQuery, useApiMutation } from './use-api';

interface AuthContextValue {
  user: LoggedInUserOutputType | null;
  /** `true` only during the initial check (`GET /me` on boot) — never again after that. */
  loading: boolean;
  isAdmin: boolean;
  isSupervisor: boolean;
  hasFeature: (key: FeatureKey) => boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateCompanyName: (companyName: string) => Promise<void>;
  /** Re-reads `/me`, e.g. after a role change. */
  reloadSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Single source of the authenticated user; the session is an `httpOnly` cookie, there is never a token in JS. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LoggedInUserOutputType | null>(null);
  const [loading, setLoading] = useState(true);

  const { execute: checkSession } = useApiLazyQuery(authApi.me);
  // Silent: `login` shows an inline error and logout clears the local `user` even if it fails.
  const { mutate: authenticate } = useApiMutation(authApi.login, { silent: true });
  const { mutate: endSession } = useApiMutation(authApi.logout, { silent: true });
  const { mutate: saveCompanyName } = useApiMutation(usersApi.updateCompanyName);

  useEffect(() => {
    let active = true;

    checkSession()
      .then((data) => {
        if (active) {
          setUser(data);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('app:unauthorized', onLogout);
    return () => window.removeEventListener('app:unauthorized', onLogout);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const { user: loggedInUser } = await authenticate({ email, password });
      setUser(loggedInUser);
    },
    [authenticate],
  );

  const logout = useCallback(async () => {
    await endSession();
    setUser(null);
  }, [endSession]);

  const reloadSession = useCallback(async () => {
    setUser(await checkSession());
  }, [checkSession]);

  const updateCompanyName = useCallback(
    async (companyName: string) => {
      const setting = await saveCompanyName({ companyName });
      setUser((current) => (current ? { ...current, companyName: setting.companyName } : current));
    },
    [saveCompanyName],
  );

  const isAdmin = user?.role === 'ADMIN';
  const isSupervisor = user?.role === 'SUPERVISOR';
  const checkFeature = useCallback(
    (key: FeatureKey) => hasFeature(user?.features ?? [], key),
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        isSupervisor,
        hasFeature: checkFeature,
        login,
        logout,
        updateCompanyName,
        reloadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
