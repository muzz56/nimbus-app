import { Text, type TextProps, type TextStyle } from 'react-native';

import { fonts, type Palette, useColors } from '@/theme';

const variants = {
  display: { fontFamily: fonts.extrabold, fontSize: 34, lineHeight: 38, letterSpacing: -0.6 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 31, letterSpacing: -0.4 },
  h2: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 24 },
  h3: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, letterSpacing: 0.3 },
  mono: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 19 },
} satisfies Record<string, TextStyle>;

export type TxtProps = TextProps & {
  v?: keyof typeof variants;
  c?: keyof Palette;
  center?: boolean;
};

export function Txt({ v = 'body', c = 'ink', center, style, ...rest }: TxtProps) {
  const colors = useColors();
  const role = v === 'display' || v === 'title' || v === 'h2' ? 'header' : undefined;
  return (
    <Text
      accessibilityRole={role}
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[variants[v], { color: colors[c] }, center && { textAlign: 'center' }, style]}
    />
  );
}
