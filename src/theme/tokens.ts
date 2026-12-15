import { Platform } from 'react-native';

/**
 * Nimbus Mobile brand tokens (brand spec v1.0). Sunbreak yellow on Storm neutrals.
 * Dark and light are designed separately, not inverted.
 *
 * Fills vs. selection: `brand` is the Sunbreak fill for primary actions and progress, in both themes.
 * `accent` is the selection and emphasis colour (checked boxes, selected cards, focus): Sunbreak in dark,
 * ink in light, because yellow on white fails non-text contrast.
 */
export const palettes = {
  dark: {
    bg: '#0B0D12',
    surface: '#13161D',
    raised: '#1B1F29',
    sunken: '#08090D',
    line: '#262B37',
    lineStrong: '#343B4B',
    ink: '#F4F5F7',
    muted: '#A2A8B7',
    subtle: '#7C8395',
    brand: '#FFC42E',
    brandPressed: '#F2B100',
    onBrand: '#14161B',
    brandText: '#FFC42E',
    brandSoft: 'rgba(255, 196, 46, 0.12)',
    accent: '#FFC42E',
    onAccent: '#14161B',
    secondary: '#262B37',
    onSecondary: '#F4F5F7',
    success: '#3DDC97',
    successSoft: 'rgba(61, 220, 151, 0.12)',
    warning: '#FF9F43',
    warningSoft: 'rgba(255, 159, 67, 0.12)',
    danger: '#FF6B6B',
    dangerSoft: 'rgba(255, 107, 107, 0.12)',
    info: '#5CB8FF',
    infoSoft: 'rgba(92, 184, 255, 0.12)',
    focus: '#FFC42E',
    scrim: 'rgba(4, 5, 8, 0.64)',
  },
  light: {
    bg: '#F4F5F7',
    surface: '#FFFFFF',
    raised: '#ECEEF2',
    sunken: '#E8EAEF',
    line: '#E1E4EA',
    lineStrong: '#CCD1DA',
    ink: '#12151C',
    muted: '#4F5666',
    subtle: '#646B7A',
    brand: '#FFC42E',
    brandPressed: '#F2B100',
    onBrand: '#14161B',
    brandText: '#8A5D00',
    brandSoft: '#FFF3CC',
    accent: '#12151C',
    onAccent: '#F4F5F7',
    secondary: '#12151C',
    onSecondary: '#F4F5F7',
    success: '#0B7F4E',
    successSoft: '#ECF8F2',
    warning: '#B45309',
    warningSoft: '#FEF5EA',
    danger: '#C92A2A',
    dangerSoft: '#FDEAEA',
    info: '#0B6BCB',
    infoSoft: '#E5F1FC',
    focus: '#12151C',
    scrim: 'rgba(18, 21, 28, 0.4)',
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

export const motion = {
  fast: 120,
  base: 180,
  slow: 250,
  spring: { damping: 22, stiffness: 260, mass: 0.9 },
} as const;

export const fonts = {
  display: 'SchibstedGrotesk_700Bold',
  displayHeavy: 'SchibstedGrotesk_800ExtraBold',
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semibold: 'InstrumentSans_600SemiBold',
  bold: 'InstrumentSans_700Bold',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  }) as string,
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
