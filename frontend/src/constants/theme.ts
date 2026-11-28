
/**
 * VoiceBridge application theme.
 * Primary colors: dark maroon, white, and cream.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#4A0000',
    background: '#F5EBD8',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EADCC5',
    textSecondary: '#6D5A50',
  },
  dark: {
    text: '#F5EBD8',
    background: '#4A0000',
    backgroundElement: '#700000',
    backgroundSelected: '#6D0000',
    textSecondary: '#EADCC5',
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
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({
  ios: 50,
  android: 80,
}) ?? 0;

export const MaxContentWidth = 800;
