import { Platform } from 'react-native';

/**
 * Nimbus Mobile brand tokens (brand spec v2.1). Flare coral on Ash warm neutrals.
 * Dark and light are designed separately, not inverted.
 *
 * Fills vs. selection: `brand` is the Flare fill for primary actions and progress, in both themes,
 * always with dark `onBrand` text (white on coral fails AA). `accent` is the selection and emphasis
 * colour (checked boxes, selected cards): Flare in dark, ink in light. `brandText` is coral tuned for
 * text on each theme's background.
 */
export const palettes = {
  dark: {
    bg: '#151312',
    surface: '#1D1A18',
    raised: '#272321',
    sunken: '#0F0D0C',
    line: '#332E2B',
    lineStrong: '#443E3A',
    ink: '#F7F2EE',
    muted: '#B5ACA6',
    subtle: '#9A908B',
    brand: '#FF5A36',
    brandPressed: '#E8431F',
    onBrand: '#1A0D08',
    brandText: '#FF7A5C',
    brandSoft: 'rgba(255, 90, 54, 0.14)',
    accent: '#FF5A36',
    onAccent: '#1A0D08',
    secondary: '#2E2926',
    onSecondary: '#F7F2EE',
    success: '#3DD68C',
    successSoft: 'rgba(61, 214, 140, 0.12)',
    warning: '#F4B740',
    warningSoft: 'rgba(244, 183, 64, 0.12)',
    danger: '#FF6B8B',
    dangerSoft: 'rgba(255, 107, 139, 0.12)',
    info: '#6CB4FF',
    infoSoft: 'rgba(108, 180, 255, 0.12)',
    focus: '#FF7A5C',
    scrim: 'rgba(8, 6, 5, 0.66)',
  },
  light: {
    bg: '#F8F5F2',
    surface: '#FFFFFF',
    raised: '#F0EBE7',
    sunken: '#EAE4DF',
    line: '#E7E0DA',
    lineStrong: '#D2C9C2',
    ink: '#1E1A18',
    muted: '#5B534E',
    subtle: '#69605B',
    brand: '#FF5A36',
    brandPressed: '#E8431F',
    onBrand: '#1A0D08',
    brandText: '#B83718',
    brandSoft: '#FFEDE7',
    accent: '#1E1A18',
    onAccent: '#F8F5F2',
    secondary: '#1E1A18',
    onSecondary: '#F8F5F2',
    success: '#0A7547',
    successSoft: '#EAF6EF',
    warning: '#945700',
    warningSoft: '#FBF1E1',
    danger: '#C21F4B',
    dangerSoft: '#FCEBEF',
    info: '#0A64BE',
    infoSoft: '#E8F1FB',
    focus: '#1E1A18',
    scrim: 'rgba(30, 26, 24, 0.42)',
  },
} as const;

export type Palette = { [K in keyof (typeof palettes)['dark']]: string };
export type SchemeName = keyof typeof palettes;
export type Tone = 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** Text colour and soft background for each semantic tone. */
export function toneColors(c: Palette, tone: Tone): { fg: keyof Palette; bg: string } {
  switch (tone) {
    case 'brand':
      return { fg: 'brandText', bg: c.brandSoft };
    case 'success':
      return { fg: 'success', bg: c.successSoft };
    case 'warning':
      return { fg: 'warning', bg: c.warningSoft };
    case 'danger':
      return { fg: 'danger', bg: c.dangerSoft };
    case 'info':
      return { fg: 'info', bg: c.infoSoft };
    default:
      return { fg: 'muted', bg: c.raised };
  }
}

/** 4px base. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, x3: 40, x4: 48 } as const;
export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Screen gutter on phones. */
export const GUTTER = 20;

/** Minimum touch target (WCAG 2.5.5 / platform guidelines). */
export const TOUCH = 48;

/**
 * Motion: short, stiff springs that settle without a long bounce, like platform UI.
 * `press` is the scale-down on touch; `snap` moves sheets, indicators and headers.
 */
export const motion = {
  fast: 120,
  base: 180,
  slow: 250,
  spring: { damping: 26, stiffness: 420, mass: 0.8 },
  snap: { damping: 30, stiffness: 380, mass: 0.9 },
  press: { damping: 22, stiffness: 600, mass: 0.6 },
  pressScale: 0.96,
} as const;

/**
 * The system font: SF on Apple devices, Roboto on Android, Segoe UI on Windows. Nothing to
 * download, and it reads as part of the phone. Native platforms pick the family from the
 * weight; the web gets the same faces through the stack below.
 */
const SYSTEM = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const face = (fontWeight: '400' | '500' | '600' | '700' | '800') =>
  Platform.select({ web: { fontFamily: SYSTEM, fontWeight }, default: { fontWeight } }) as { fontFamily?: string; fontWeight: typeof fontWeight };

export const fonts = {
  display: face('700'),
  heavy: face('800'),
  regular: face('400'),
  medium: face('500'),
  semibold: face('600'),
  bold: face('700'),
  mono: {
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    }) as string,
  },
};

/** Light-mode elevation. Dark mode separates layers with surface steps and hairlines instead. */
export const shadow = {
  card: {
    shadowColor: '#12151C',
    shadowOpacity: 0.07,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  float: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
} as const;
