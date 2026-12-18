import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { motion, space, useColors } from '@/theme';

import { PressableScale } from './PressableScale';
import { Txt } from './Txt';

const PILL_W = 56;
const PILL_H = 32;

/**
 * The tab bar: a pill slides (spring, transform only) behind the active icon. Each tab is a
 * 56 px tall target with its label, and tapping the active tab does nothing new.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const count = state.routes.length;
  const tabW = width / count;
  const x = useSharedValue(0);
  const placed = useSharedValue(false);

  useEffect(() => {
    if (!tabW) return;
    const to = state.index * tabW + (tabW - PILL_W) / 2;
    if (!placed.value) {
      x.value = to;
      placed.value = true;
    } else x.value = withSpring(to, { ...motion.snap, reduceMotion: ReduceMotion.System });
  }, [state.index, tabW]); // eslint-disable-line react-hooks/exhaustive-deps

  const pill = useAnimatedStyle(() => ({ opacity: placed.value ? 1 : 0, transform: [{ translateX: x.value }] }));

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { backgroundColor: c.surface, borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, space.xs) }]}>
      <View style={styles.row} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View pointerEvents="none" style={[styles.pill, { backgroundColor: c.brandSoft }, pill]} />
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const focused = i === state.index;
          const label = typeof options.title === 'string' ? options.title : route.name;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              haptic.tap();
              navigateToTab(route.key);
            }
          };
          return (
            <PressableScale
              key={route.key}
              accessibilityRole="tab"
              aria-selected={focused}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              scaleTo={0.9}
              style={styles.tab}>
              <View style={styles.icon}>{options.tabBarIcon?.({ focused, color: focused ? c.brandText : c.subtle, size: 22 })}</View>
              <Txt v="caption" c={focused ? 'ink' : 'subtle'} numberOfLines={1} style={{ fontSize: 11, lineHeight: 14 }}>
                {label}
              </Txt>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  row: { flexDirection: 'row' },
  pill: { position: 'absolute', top: 0, left: 0, width: PILL_W, height: PILL_H, borderRadius: PILL_H / 2 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', gap: 2 },
  icon: { width: PILL_W, height: PILL_H, alignItems: 'center', justifyContent: 'center' },
});
