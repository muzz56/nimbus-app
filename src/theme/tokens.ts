import { Platform } from 'react-native';

/**
 * Nimbus Mobile brand tokens. The dark palette matches the Activate web demo;
 * the light palette is derived from it with contrast-checked accents.
 */
export const palettes = {
  dark: {
    bg: '#121433',
    surface: '#191C44',
    raised: '#20245A',
    line: '#2E3270',
    ink: '#ECEBFF',
    muted: '#A4A7D8',
    accent: '#B9A7FF',
    accentStrong: '#8F78FF',
    onAccent: '#121433',
    warm: '#FFC857',
    ok: '#7BE0AE',
    bad: '#FF9AA8',
    sky: '#7FD8FF',
    scrim: 'rgba(6, 7, 24, 0.72)',
  },
  light: {
    bg: '#F5F4FF',
    surface: '#FFFFFF',
    raised: '#ECE9FF',
    line: '#D9D5F3',
    ink: '#15173A',
    muted: '#555985',
    accent: '#5B3FE0',
    accentStrong: '#4A2FCC',
    onAccent: '#FFFFFF',
    warm: '#9A6100',
    ok: '#16784D',
    bad: '#B3263E',
    sky: '#0A6A9C',
    scrim: 'rgba(21, 23, 58, 0.5)',
  },
} as const;

export type Palette = { [K in keyof (typeof palettes)['dark']]: string };
export type SchemeName = keyof typeof palettes;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Minimum touch target (WCAG 2.5.5 / platform guidelines). */
export const TOUCH = 48;

export const fonts = {
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
  extrabold: 'BricolageGrotesque_800ExtraBold',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  }) as string,
};
