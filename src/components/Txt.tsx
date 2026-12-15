import { Text, type TextProps, type TextStyle } from 'react-native';

import { fonts, type Palette, useColors } from '@/theme';

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };
// The display face spaces badly with tabular figures, so only the text face gets them.
const DISPLAY = new Set(['amount', 'display', 'title', 'h2']);

/** Type scale from the brand spec. Display face for headings and amounts, text face for everything else. */
const variants = {
  amount: { fontFamily: fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -1.5 },
  display: { fontFamily: fonts.display, fontSize: 36, lineHeight: 40, letterSpacing: -1.1 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.7 },
  h2: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.12 },
  /** Figures in running text and tables: money, phone numbers, dates. */
  num: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, ...TABULAR },
  mono: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 20 },
} satisfies Record<string, TextStyle>;

export type TxtVariant = keyof typeof variants;

export type TxtProps = TextProps & {
  v?: TxtVariant;
  c?: keyof Palette;
  center?: boolean;
  /** Tabular figures for any variant. */
  tabular?: boolean;
};

export function Txt({ v = 'body', c = 'ink', center, tabular, style, ...rest }: TxtProps) {
  const colors = useColors();
  const role = v === 'display' || v === 'title' || v === 'h2' ? 'header' : undefined;
  return (
    <Text
      accessibilityRole={role}
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[variants[v], { color: colors[c] }, tabular && !DISPLAY.has(v) && TABULAR, center && { textAlign: 'center' }, style]}
    />
  );
}
