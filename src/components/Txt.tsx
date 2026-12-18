import { Text, type TextProps, type TextStyle } from 'react-native';

import { fonts, type Palette, useColors } from '@/theme';

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/** Type scale on the system font: a heavy large title, bold headings, regular text. */
const variants = {
  amount: { ...fonts.bold, fontSize: 44, lineHeight: 50, letterSpacing: -1.2, ...TABULAR },
  display: { ...fonts.heavy, fontSize: 36, lineHeight: 42, letterSpacing: -0.9 },
  title: { ...fonts.heavy, fontSize: 32, lineHeight: 38, letterSpacing: -0.7 },
  h2: { ...fonts.bold, fontSize: 20, lineHeight: 25, letterSpacing: -0.3 },
  h3: { ...fonts.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.1 },
  body: { ...fonts.regular, fontSize: 16, lineHeight: 23 },
  small: { ...fonts.regular, fontSize: 14, lineHeight: 19 },
  label: { ...fonts.semibold, fontSize: 14, lineHeight: 19 },
  caption: { ...fonts.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  /** Figures in running text and tables: money, phone numbers, dates. */
  num: { ...fonts.medium, fontSize: 15, lineHeight: 20, ...TABULAR },
  mono: { ...fonts.mono, fontSize: 14, lineHeight: 20 },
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
      style={[variants[v], { color: colors[c] }, tabular && TABULAR, center && { textAlign: 'center' }, style]}
    />
  );
}
