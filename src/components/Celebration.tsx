import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Rect } from 'react-native-svg';

import { useColors } from '@/theme';

import { MARK } from './brandPaths';
import { Icon } from './Icon';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const DURATION = 1400;

/**
 * Activation moment: the four bars of the Nimbus mark rise one after another, like signal
 * coming in, then a check confirms it. Plays once. Reduced motion shows the end state.
 */
export function Celebration({ label }: { label: string }) {
  const c = useColors();
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility?.(label);
    if (reduced) return;
    // One timeline drives every piece, so nothing depends on withDelay (which can stall on a cold web load).
    t.value = withTiming(1, { duration: DURATION, easing: Easing.linear });
  }, [reduced, label, t]);

  const checkStyle = useAnimatedStyle(() => {
    const p = interpolate(t.value, [0.62, 0.8, 0.9], [0, 1.12, 1], 'clamp');
    return { opacity: Math.min(1, p * 2), transform: [{ scale: p }] };
  });
  const ringStyle = useAnimatedStyle(() => {
    const p = interpolate(t.value, [0.7, 1], [0, 1], 'clamp');
    return { opacity: 0.5 * (1 - p), transform: [{ scale: 1 + p * 0.5 }] };
  });

  return (
    <View style={styles.wrap} accessible accessibilityRole="image" accessibilityLabel={label}>
      <View style={styles.markBox}>
        <Svg width={180} height={112} viewBox={`${MARK.bounds.x} ${MARK.bounds.y} ${MARK.bounds.width} ${MARK.bounds.height}`}>
          <Defs>
            <ClipPath id="nb-celebrate">
              {MARK.circles.map((m) => (
                <Circle key={m.cx} cx={m.cx} cy={m.cy} r={m.r} />
              ))}
              <Rect x={MARK.pill.x} y={MARK.pill.y} width={MARK.pill.width} height={MARK.pill.height} rx={MARK.pill.r} />
            </ClipPath>
          </Defs>
          <G clipPath="url(#nb-celebrate)">
            {MARK.bars.map((b, i) => (
              <Bar key={b.x} x={b.x} width={b.width} index={i} t={t} track={c.raised} fill={c.brand} />
            ))}
          </G>
        </Svg>
        <View style={styles.badgeAnchor}>
          <Animated.View style={[styles.ring, { borderColor: c.success }, ringStyle]} />
          <Animated.View style={[styles.check, { backgroundColor: c.success, borderColor: c.bg }, checkStyle]}>
            <Icon name="checkmark" size={26} c="bg" stroke={3} />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

function Bar({
  x,
  width,
  index,
  t,
  track,
  fill,
}: {
  x: number;
  width: number;
  index: number;
  t: { value: number };
  track: string;
  fill: string;
}) {
  const props = useAnimatedProps(() => {
    const start = index * 0.12;
    const p = interpolate(t.value, [start, start + 0.32], [0, 1], 'clamp');
    const eased = 1 - Math.pow(1 - p, 3);
    const h = 36 * eased;
    return { y: 50 - h, height: h };
  });
  return (
    <>
      <Rect x={x} y={14} width={width} height={36} fill={track} />
      <AnimatedRect x={x} width={width} fill={fill} animatedProps={props} />
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 220, alignItems: 'center', justifyContent: 'center' },
  markBox: { width: 180, height: 112 },
  badgeAnchor: { position: 'absolute', right: -10, bottom: -14, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  check: { width: 52, height: 52, borderRadius: 26, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 52, height: 52, borderRadius: 26, borderWidth: 2 },
});
