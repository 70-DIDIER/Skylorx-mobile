/**
 * Retourne la palette active en tenant compte du mode choisi par
 * l'utilisateur (Système / Clair / Sombre) — voir `@/store/theme-store`.
 * Learn more: https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useResolvedScheme } from '@/store/theme-store';

export function useTheme() {
  const scheme = useResolvedScheme();
  return Colors[scheme];
}
