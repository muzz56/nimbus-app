import { useEffect, useMemo } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useColors } from '@/theme';

import { Icon } from './Icon';

const PIECES = 28;

/** Activation burst: a springy check, pulsing rings and confetti. Respects reduced motion. */
export function Celebration({ label }: { label: string }) {
  const c = useColors();
  const reduced = useReducedMotion();
  const pop = useSharedValue(reduced ? 1 : 0);
  const pulse = useSharedValue(0);
  const burst = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility?.(label);
    if (reduced) return;
    pop.value = withSequence(withTiming(0, { duration: 80 }), withSpring(1, { damping: 7, stiffness: 140 }));
    burst.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) });
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
  }, [reduced, label, pop, burst, pulse]);

  const colors = [c.accent, c.warm, c.ok, c.sky, c.bad];
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * Math.PI * 2 + (i % 3) * 0.2;
        const dist = 90 + ((i * 37) % 70);
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          rot: (i * 47) % 360,
          color: colors[i % colors.length],
          w: i % 2 ? 8 : 12,
        };
      }),
    [c.accent], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 0.9 }] }));

  return (
    <View style={styles.wrap} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Animated.View style={[styles.ring, { borderColor: c.accent }, ringStyle]} />
      {pieces.map((p, i) => (
        <Piece key={i} {...p} burst={burst} />
      ))}
      <Animated.View style={[styles.check, { backgroundColor: c.ok }, checkStyle]}>
        <Icon name="checkmark" size={64} c="onAccent" />
      </Animated.View>
    </View>
  );
}

function Piece({
  dx,
  dy,
  rot,
  color,
  w,
  burst,
}: {
  dx: number;
  dy: number;
  rot: number;
  color: string;
  w: number;
  burst: { value: number };
}) {
  const style = useAnimatedStyle(() => {
    const t = burst.value;
    return {
      opacity: t < 0.05 ? 0 : 1 - Math.max(0, (t - 0.6) / 0.4),
      transform: [{ translateX: dx * t }, { translateY: dy * t + 40 * t * t }, { rotate: `${rot * t * 2}deg` }],
    };
  });
  return <Animated.View style={[styles.piece, { backgroundColor: color, width: w, height: w / 2 + 4 }, style]} />;
}

const styles = StyleSheet.create({
  wrap: { height: 260, alignItems: 'center', justifyContent: 'center' },
  check: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 3 },
  piece: { position: 'absolute', borderRadius: 2 },
});
