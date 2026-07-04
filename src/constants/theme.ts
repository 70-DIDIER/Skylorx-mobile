/**
 * SKYLORX — Maison intelligente
 * Charte graphique basée sur le logo (vert maison connectée).
 * Palette claire & sombre partageant les mêmes clés.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Brand = {
  green: '#1B7A43',
  greenDark: '#14532D',
  greenBright: '#22A559',
  greenSoftLight: '#E3F2E9',
  greenSoftDark: '#16301F',
} as const;

export const Colors = {
  light: {
    text: '#0F1A14',
    textSecondary: '#5B6B61',
    textInverse: '#FFFFFF',
    background: '#F3F7F4',
    card: '#FFFFFF',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E3EFE8',
    border: '#E6ECE8',
    primary: '#1B7A43',
    primaryDark: '#14532D',
    primarySoft: '#E3F2E9',
    accent: '#2E8B57',
    success: '#1B9E4B',
    warning: '#E0A106',
    danger: '#DC2626',
    info: '#2563EB',
    overlay: 'rgba(15, 26, 20, 0.45)',
  },
  dark: {
    text: '#ECF3EE',
    textSecondary: '#9DB0A4',
    textInverse: '#0C140F',
    background: '#0C140F',
    card: '#15211A',
    backgroundElement: '#15211A',
    backgroundSelected: '#1E2E24',
    border: '#223029',
    primary: '#2FA85F',
    primaryDark: '#1B7A43',
    primarySoft: '#16301F',
    accent: '#3FB873',
    success: '#33B86A',
    warning: '#F0B72A',
    danger: '#F05252',
    info: '#5B8DEF',
    overlay: 'rgba(0, 0, 0, 0.55)',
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
