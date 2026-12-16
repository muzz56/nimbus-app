import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import { create } from 'zustand';

import { haptic } from '@/lib/haptics';
import { motion, radius, shadow, space, useColors, useScheme } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';

/** ok: done; info: something you should know (no success check); bad: it failed. */
type Tone = 'ok' | 'info' | 'bad';
type Action = { label: string; onPress: () => void };
type ToastState = {
  msg: string | null;
  tone: Tone;
  action: Action | null;
  n: number;
  show: (msg: string, tone?: Tone, action?: Action) => void;
  hide: () => void;
};

export const useToast = create<ToastState>((set, get) => ({
  msg: null,
  tone: 'ok',
  action: null,
  n: 0,
  show: (msg, tone = 'ok', action) => set({ msg, tone, action: action ?? null, n: get().n + 1 }),
  hide: () => set({ msg: null, action: null }),
}));

/** Show a short confirmation. Pass an action (usually "Undo") to make it reversible. */
export const toast = (msg: string, tone?: Tone, action?: Action) => useToast.getState().show(msg, tone, action);

export function ToastHost() {
  const { msg, tone, action, n, hide } = useToast();
  const c = useColors();
  const dark = useScheme() === 'dark';
  useEffect(() => {
    if (!msg) return;
    // Undoable toasts stay a little longer so there's time to act.
    const id = setTimeout(hide, action ? 5000 : 3000);
    return () => clearTimeout(id);
  }, [msg, n, hide, action]);
  if (!msg) return null;
  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <Animated.View
        key={n}
        entering={FadeInDown.duration(motion.base).reduceMotion(ReduceMotion.System)}
        exiting={FadeOutDown.duration(motion.fast).reduceMotion(ReduceMotion.System)}
        accessibilityLiveRegion="polite"
        role="status"
        style={[styles.toast, shadow.float, { backgroundColor: dark ? c.lineStrong : c.ink }]}>
        <Icon
          name={tone === 'ok' ? 'checkmark-circle' : tone === 'info' ? 'information-circle' : 'alert-circle'}
          c={tone === 'ok' ? (dark ? 'success' : 'brand') : tone === 'info' ? (dark ? 'info' : 'bg') : 'danger'}
          stroke={2}
        />
        <Txt v="label" style={{ flex: 1, color: dark ? c.ink : c.bg }}>
          {msg}
        </Txt>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            hitSlop={8}
            onPress={() => {
              haptic.tap();
              action.onPress();
              hide();
            }}
            style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
            <Txt v="label" style={{ color: c.brand }}>
              {action.label}
            </Txt>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', bottom: 100, left: space.lg, right: space.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    minHeight: 52,
    maxWidth: 420,
    width: '100%',
  },
  action: { minHeight: 44, paddingHorizontal: space.md, justifyContent: 'center' },
});
