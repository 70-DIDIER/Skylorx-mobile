import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { User } from '@/data/fake-data';
import { adaptUser } from '@/lib/adapters';
import { api } from '@/lib/api';
import { storageDelete, storageGet, storageSet, TOKEN_KEY, USER_KEY } from '@/lib/storage';

type AuthContextValue = {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restaure la session persistée au démarrage.
  useEffect(() => {
    (async () => {
      const [t, u] = await Promise.all([storageGet(TOKEN_KEY), storageGet(USER_KEY)]);
      if (t) {
        setToken(t);
        if (u) {
          try {
            setUser(JSON.parse(u) as User);
          } catch {
            /* ignore */
          }
        }
        // Rafraîchit le profil en arrière-plan (best-effort).
        api
          .getMe()
          .then((res) => {
            const raw = res.user ?? res;
            if (raw?.email) {
              const adapted = adaptUser(raw);
              setUser(adapted);
              storageSet(USER_KEY, JSON.stringify(adapted));
            }
          })
          .catch(() => {});
      }
      setIsLoading(false);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    const jwt = res.token ?? res.access_token;
    if (!jwt) throw new Error('Réponse du serveur invalide (token manquant).');
    const raw = res.user ?? res;
    const adapted = adaptUser({ ...raw, email: raw.email ?? email });
    await Promise.all([
      storageSet(TOKEN_KEY, jwt),
      storageSet(USER_KEY, JSON.stringify(adapted)),
    ]);
    setToken(jwt);
    setUser(adapted);
  }, []);

  const logout = useCallback(async () => {
    await Promise.all([storageDelete(TOKEN_KEY), storageDelete(USER_KEY)]);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, isLoading, login, logout }),
    [user, token, isLoading, login, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
