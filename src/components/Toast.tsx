import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { create } from 'zustand';

import { radius, space, useColors } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';

type ToastState = { msg: string | null; tone: 'ok' | 'bad'; n: number; show: (msg: string, tone?: 'ok' | 'bad') => void; hide: () => void };

export const useToast = create<ToastState>((set, get) => ({
  msg: null,
  tone: 'ok',
  n: 0,
  show: (msg, tone = 'ok') => set({ msg, tone, n: get().n + 1 }),
  hide: () => set({ msg: null }),
}));

export const toast = (msg: string, tone?: 'ok' | 'bad') => useToast.getState().show(msg, tone);

export function ToastHost() {
  const { msg, tone, n, hide } = useToast();
  const c = useColors();
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(hide, 2800);
    return () => clearTimeout(id);
  }, [msg, n, hide]);
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View
        key={n}
        entering={FadeInUp}
        exiting={FadeOutUp}
        accessibilityLiveRegion="polite"
        role="status"
        style={[styles.toast, { backgroundColor: c.raised, borderColor: c[tone] }]}>
        <Icon name={tone === 'ok' ? 'checkmark-circle' : 'alert-circle'} c={tone} />
        <Txt v="small" style={{ flex: 1 }}>
          {msg}
        </Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 56, left: space.lg, right: space.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    maxWidth: 420,
    width: '100%',
  },
});
