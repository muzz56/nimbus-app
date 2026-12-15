import { type ReactNode, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { radius, space, TOUCH, useColors } from '@/theme';

import { Icon } from './Icon';
import { Portal } from './Portal';
import { Txt } from './Txt';

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode };

/** Bottom sheet with a scrim. Escape closes it on the web. */
export function Sheet({ open, onClose, title, children }: Props) {
  const [mounted, setMounted] = useState(open);
  const p = useSharedValue(0);
  // Mount as soon as it opens; unmount after the close animation.
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) {
      p.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
    } else if (mounted) {
      p.value = withTiming(0, { duration: 200 }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;
  return (
    <Portal>
      <SheetBody p={p} title={title} onClose={onClose}>
        {children}
      </SheetBody>
    </Portal>
  );
}

function SheetBody({ p, title, onClose, children }: { p: { value: number }; title: string; onClose: () => void; children: ReactNode }) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.value) * 500 }] }));
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrim]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Close')} />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        role="dialog"
        aria-modal
        aria-label={title}
        style={[
          styles.panel,
          { backgroundColor: c.surface, borderColor: c.line, paddingBottom: Math.max(insets.bottom, space.lg) },
          panel,
        ]}>
        <View style={[styles.grabber, { backgroundColor: c.line }]} />
        <View style={styles.head}>
          <Txt v="h2" style={{ flex: 1 }}>
            {title}
          </Txt>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('Close')}
            style={[styles.close, { backgroundColor: c.raised }]}>
            <Icon name="close" size={20} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ gap: space.md, paddingBottom: space.sm }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '88%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: space.md, gap: space.md },
  close: { width: TOUCH - 4, height: TOUCH - 4, borderRadius: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
