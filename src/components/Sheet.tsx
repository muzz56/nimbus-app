import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { motion, radius, space, TOUCH, useColors, useScheme } from '@/theme';

import { Icon } from './Icon';
import { Portal } from './Portal';
import { PressableScale } from './PressableScale';
import { Txt } from './Txt';

/**
 * `fit`: as tall as its content, one resting point. `tall`: two resting points, nearly full
 * height and about 60% (drag or tap the handle to switch), for screens shown as sheets.
 */
type Detents = 'fit' | 'tall';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Runs after the close animation (route sheets go back here). */
  onClosed?: () => void;
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  detents?: Detents;
  /** Render in place instead of through the portal (a route that is itself a sheet). */
  inline?: boolean;
  children: ReactNode;
};

const TALL = 0.92;
const MEDIUM = 0.6;
const OFFSCREEN = 2000;

/**
 * Bottom sheet with a drag handle. It springs to its resting points, follows a drag on the
 * handle or title, and closes when dragged down far or fast enough. Escape closes it on the web.
 */
export function Sheet({ open, onClose, onClosed, title, subtitle, footer, detents = 'fit', inline, children }: Props) {
  const [mounted, setMounted] = useState(open);
  // Mount as soon as it opens; unmount after the close animation.
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;
  const body = (
    <SheetBody
      open={open}
      title={title}
      subtitle={subtitle}
      footer={footer}
      detents={detents}
      onClose={onClose}
      onClosed={() => {
        setMounted(false);
        onClosed?.();
      }}>
      {children}
    </SheetBody>
  );
  return inline ? body : <Portal>{body}</Portal>;
}

type BodyProps = Omit<Props, 'inline' | 'onClosed'> & { onClosed: () => void; detents: Detents };

function SheetBody({ open, title, subtitle, footer, detents, onClose, onClosed, children }: BodyProps) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  const [areaH, setAreaH] = useState(0);
  const dark = useScheme() === 'dark';
  const [panelH, setPanelH] = useState(0);
  const ty = useSharedValue(OFFSCREEN); // 0 = fully open; panelH = off screen
  const hidden = useSharedValue(OFFSCREEN);
  const start = useSharedValue(0);
  const at = useSharedValue(0); // index of the resting point it sits at

  const tall = detents === 'tall';
  const snaps = useMemo(() => (tall && areaH ? [0, Math.round(areaH * (TALL - MEDIUM))] : [0]), [tall, areaH]);
  const spring = { ...motion.snap, reduceMotion: ReduceMotion.System };

  const settle = (to: number) => ty.set(withSpring(to, spring));
  const dismiss = () => {
    ty.set(
      withSpring(hidden.get(), { ...spring, overshootClamping: true }, (done) => {
        if (done) runOnJS(onClosed)();
      }),
    );
  };

  // Open once the panel has a size; close (from wherever it is) when `open` turns false.
  useEffect(() => {
    if (!panelH) return;
    hidden.set(panelH);
    if (open) {
      if (ty.get() >= OFFSCREEN) ty.set(panelH);
      settle(snaps[at.get()] ?? 0);
    } else dismiss();
  }, [open, panelH, snaps]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          start.set(ty.get());
        },
        onPanResponderMove: (_, g) => {
          const next = start.get() + g.dy;
          // Past the top it resists instead of tearing away.
          ty.set(next < 0 ? next * 0.2 : next);
        },
        onPanResponderRelease: (_, g) => {
          const now = ty.get();
          const projected = now + g.vy * 180;
          const last = snaps[snaps.length - 1];
          if (g.vy > 1.1 || projected > last + (hidden.get() - last) * 0.45) {
            haptic.tap();
            onClose();
            return;
          }
          let best = 0;
          snaps.forEach((s, i) => {
            if (Math.abs(s - projected) < Math.abs(snaps[best] - projected)) best = i;
          });
          if (best !== at.get()) haptic.tap();
          at.set(best);
          settle(snaps[best]);
        },
        onPanResponderTerminate: () => settle(snaps[at.get()] ?? 0),
      }),
    [snaps, onClose], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const panelStyle = usePanelStyle(ty, panelH);
  const toggle = () => {
    at.set(at.get() === 0 ? 1 : 0);
    haptic.tap();
    settle(snaps[at.get()]);
  };

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)}>
      <Scrim ty={ty} hidden={hidden} onClose={onClose} />
      <Animated.View
        accessibilityViewIsModal
        role="dialog"
        aria-modal
        aria-label={title}
        onLayout={(e) => setPanelH(e.nativeEvent.layout.height)}
        style={[
          styles.panel,
          tall && areaH ? { height: areaH * TALL } : { maxHeight: '90%' },
          { backgroundColor: c.bg, paddingBottom: footer ? 0 : Math.max(insets.bottom, space.lg) },
          // In dark mode a hairline lifts the sheet's edge off the dimmed screen behind it.
          dark && { borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0, borderColor: c.lineStrong },
          panelStyle,
        ]}>
        <View {...pan.panHandlers} style={styles.drag}>
          {tall ? (
            <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={t('Resize sheet')} style={styles.handleHit}>
              <View style={[styles.handle, { backgroundColor: c.lineStrong }]} />
            </Pressable>
          ) : (
            <View style={styles.handleHit} aria-hidden>
              <View style={[styles.handle, { backgroundColor: c.lineStrong }]} />
            </View>
          )}
          <View style={styles.head}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="h2">{title}</Txt>
              {subtitle ? (
                <Txt v="small" c="muted">
                  {subtitle}
                </Txt>
              ) : null}
            </View>
            <PressableScale
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('Close')}
              style={(s) => [styles.close, { backgroundColor: s.pressed || s.hovered ? c.lineStrong : c.raised }]}>
              <Icon name="close" size={18} stroke={2.25} />
            </PressableScale>
          </View>
        </View>
        <ScrollView
          style={tall ? { flex: 1 } : undefined}
          contentContainerStyle={{ gap: space.md, paddingHorizontal: space.xl, paddingBottom: space.lg }}
          keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, { borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, space.lg) }]}>{footer}</View>
        ) : null}
      </Animated.View>
    </View>
  );
}

function usePanelStyle(ty: SharedValue<number>, panelH: number) {
  return useAnimatedStyle(() => ({ opacity: panelH ? 1 : 0, transform: [{ translateY: ty.value }] }));
}

/** Tap-to-dismiss only: the header's Close button is the one control screen readers and Tab reach. */
function Scrim({ ty, hidden, onClose }: { ty: SharedValue<number>; hidden: SharedValue<number>; onClose: () => void }) {
  const c = useColors();
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(ty.value, [0, hidden.value], [1, 0], Extrapolation.CLAMP),
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, style]}>
      <Pressable style={{ flex: 1 }} onPress={onClose} accessible={false} tabIndex={-1} aria-hidden />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  drag: { paddingHorizontal: space.xl, userSelect: 'none' } as never,
  // A 44 px tall target around the 5 px handle; the negative margin keeps the header close.
  handleHit: { height: 44, marginBottom: -14, alignItems: 'center', justifyContent: 'center', marginHorizontal: 80 },
  handle: { width: 36, height: 5, borderRadius: 3 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingBottom: space.md },
  close: { width: TOUCH - 4, height: TOUCH - 4, borderRadius: TOUCH, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
