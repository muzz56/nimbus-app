import { type ReactNode, useMemo } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { motion, space, useColors } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';

const ACTION_W = 96;
/** Read only from gesture and press handlers, never during render. */
const clock = () => Date.now();

type Props = {
  children: ReactNode;
  /** The action revealed by swiping left, e.g. "Remove". */
  actionLabel: string;
  /** Spoken name of the row's action, e.g. "Remove 5 GB data". */
  actionA11yLabel: string;
  onAction: () => void;
  last?: boolean;
};

/**
 * A list row that slides left to reveal one destructive action; a long swipe runs it. Screen
 * readers get the same action through the row's actions menu, and keyboard focus on the action
 * opens the row, so nothing depends on the gesture alone.
 */
export function SwipeRow({ children, actionLabel, actionA11yLabel, onAction, last }: Props) {
  const c = useColors();
  const x = useSharedValue(0);
  const base = useSharedValue(0);
  // When the last drag ended: on the web, the click that follows mouseup must not close the row.
  const releasedAt = useSharedValue(0);
  const spring = { ...motion.snap, reduceMotion: ReduceMotion.System };
  const to = (v: number) => x.set(withSpring(v, spring));

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderGrant: () => base.set(x.get()),
        onPanResponderMove: (_, g) => {
          const next = Math.min(0, base.get() + g.dx);
          // Past the action it resists, so a long swipe reads as a deliberate one.
          x.set(next < -ACTION_W ? -ACTION_W + (next + ACTION_W) * 0.5 : next);
        },
        onPanResponderRelease: (_, g) => {
          releasedAt.set(clock());
          const now = x.get();
          if (now < -ACTION_W * 1.25) {
            haptic.light();
            to(0);
            onAction();
          } else if (now < -ACTION_W / 2 || g.vx < -0.5) {
            haptic.tap();
            to(-ACTION_W);
          } else to(0);
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: () => to(0),
      }),
    [onAction], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const front = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={[styles.wrap, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
      <Pressable
        onPress={onAction}
        onFocus={() => to(-ACTION_W)}
        onBlur={() => to(0)}
        accessibilityRole="button"
        accessibilityLabel={actionA11yLabel}
        style={[styles.action, { backgroundColor: c.danger }]}>
        <Icon name="trash" size={18} c="bg" stroke={2.25} />
        <Txt v="caption" c="bg" style={{ fontSize: 12 }}>
          {actionLabel}
        </Txt>
      </Pressable>
      <Animated.View
        {...pan.panHandlers}
        accessible
        accessibilityActions={[{ name: 'activate', label: actionA11yLabel }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && onAction()}
        style={[styles.front, { backgroundColor: c.surface }, front]}>
        <Pressable onPress={() => clock() - releasedAt.get() > 300 && to(0)} style={styles.inner} accessible={false} tabIndex={-1}>
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  action: { position: 'absolute', top: 0, right: 0, bottom: 0, width: ACTION_W, alignItems: 'center', justifyContent: 'center', gap: 2 },
  front: { minHeight: 60 },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.md },
});
