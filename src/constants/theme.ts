/**
 * SKYLORX — Maison intelligente
 * Charte graphique alignée sur l'app web (SmartHouse) :
 * marque vert-teal #03624C, dark quasi-noir & light vert très clair.
 * Palette claire & sombre partageant les mêmes clés.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Brand = {
  green: '#03624C', // --brand (marque principale)
  greenDark: '#024737', // teinte foncée (blue-700 remappé)
  greenBright: '#04A077', // --brand-2 (accent lumineux)
  greenSoftLight: 'rgba(3, 98, 76, 0.07)', // --brand-bg (light)
  greenSoftDark: 'rgba(3, 98, 76, 0.14)', // --brand-bg (dark)
} as const;

export const Colors = {
  light: {
    text: '#0A1A13', // --text
    textSecondary: 'rgba(10, 26, 19, 0.58)', // --text-2
    textInverse: '#FFFFFF',
    background: '#F0F7F5', // --bg-page
    card: '#FFFFFF', // --bg-card
    backgroundElement: '#EAF3F0', // --bg-raised
    backgroundSelected: 'rgba(3, 98, 76, 0.10)',
    border: 'rgba(3, 98, 76, 0.10)', // --border
    primary: '#03624C', // --brand
    primaryDark: '#024737',
    primarySoft: 'rgba(3, 98, 76, 0.07)', // --brand-bg
    accent: '#036652', // --brand-2 (light)
    success: '#036652',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
    overlay: 'rgba(10, 26, 19, 0.35)',
  },
  dark: {
    text: '#F2F2F2', // --text
    textSecondary: 'rgba(242, 242, 242, 0.60)', // --text-2
    textInverse: '#FFFFFF',
    background: '#0C0C0C', // --bg-page
    card: '#141414', // --bg-card
    backgroundElement: '#1E1E1E', // --bg-raised
    backgroundSelected: 'rgba(3, 98, 76, 0.20)',
    border: 'rgba(255, 255, 255, 0.08)', // --border
    primary: '#03624C', // --brand
    primaryDark: '#024737',
    primarySoft: 'rgba(3, 98, 76, 0.14)', // --brand-bg
    accent: '#04A077', // --brand-2
    success: '#04A077',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
    overlay: 'rgba(0, 0, 0, 0.60)',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 24,
  six: 32,
  seven: 48,
  eight: 64,
} as const;

export const Radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
