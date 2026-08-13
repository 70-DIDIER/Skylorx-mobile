import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

import { storageGet, storageSet } from '@/lib/storage';

/**
 * Mode d'apparence, aligné sur l'app web (clé de stockage `skylorx_theme`).
 *  - 'system' : suit le réglage du téléphone (comportement par défaut) ;
 *  - 'light' / 'dark' : forcé par l'utilisateur, persistant entre les sessions.
 */
export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedScheme = 'light' | 'dark';

const THEME_KEY = 'skylorx_theme';

interface ThemeModeContextValue {
  mode: ThemeMode;
  scheme: ResolvedScheme;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue>({
  mode: 'system',
  scheme: 'light',
  setMode: () => {},
  toggle: () => {},
});

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useRNColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [hydrated, setHydrated] = useState(false);

  // Restaure le choix persistant au démarrage.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await storageGet(THEME_KEY);
        if (active && (saved === 'light' || saved === 'dark' || saved === 'system')) {
          setModeState(saved);
        }
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void storageSet(THEME_KEY, next);
  }, []);

  const scheme: ResolvedScheme =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const toggle = useCallback(() => {
    setMode(scheme === 'dark' ? 'light' : 'dark');
  }, [scheme, setMode]);

  const value = useMemo<ThemeModeContextValue>(
    () => ({ mode, scheme, setMode, toggle }),
    [mode, scheme, setMode, toggle],
  );

  // Avoid hydration mismatch by not rendering children until hydrated
  if (!hydrated) {
    return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
  }

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  return useContext(ThemeModeContext);
}

/** Schéma résolu ('light' | 'dark') tenant compte du choix utilisateur. */
export function useResolvedScheme(): ResolvedScheme {
  return useContext(ThemeModeContext).scheme;
}
