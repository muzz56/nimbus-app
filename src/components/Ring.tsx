import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { type Palette, useColors } from '@/theme';

import { Txt } from './Txt';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  /** 0..1 */
  progress: number;
  size?: number;
  stroke?: number;
  color?: keyof Palette;
  center: string;
  caption: string;
  delay?: number;
  a11y: string;
};

export function Ring({ progress, size = 84, stroke = 9, color = 'accent', center, caption, delay = 0, a11y }: Props) {
  const c = useColors();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const p = useSharedValue(0);

  useEffect(() => {
    // Stagger with duration rather than withDelay, which can stall on a cold web load.
    p.value = withTiming(Math.min(1, Math.max(0, progress)), { duration: 1100 + delay * 2, easing: Easing.out(Easing.cubic) });
  }, [progress, delay, p]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - p.value) }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={a11y}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 6 }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.line} strokeWidth={stroke} fill="none" />
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={c[color]}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circ} ${circ}`}
            animatedProps={props}
          />
        </Svg>
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Txt v="h3" center>
            {center}
          </Txt>
        </View>
      </View>
      <Txt v="small" c="muted" center>
        {caption}
      </Txt>
    </View>
  );
}
