import { Redirect, router } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, type HostInstance, KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { GUTTER, motion, radius, space, useColors } from '@/theme';

import { useOnline } from '@/lib/online';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Sheet } from './Sheet';
import { SourceBadge } from './SourceBadge';
import { Txt } from './Txt';
import { Notice } from './ui';

type Props = {
  title?: string;
  subtitle?: string;
  back?: boolean | (() => void);
  step?: { n: number; of: number };
  footer?: ReactNode;
  children: ReactNode;
  /** Tab screens sit above the tab bar, so they skip the bottom inset. */
  tab?: boolean;
  headerRight?: ReactNode;
  /** Onboarding screens after the code step: send the user back to sign in if they arrived by URL without an account. */
  requireSignIn?: boolean;
  /** Title for the compact header when the screen has no large title (it shows once scrolled). */
  headerTitle?: string;
  /** Show the screen as a bottom sheet over the previous one (its route uses a transparent modal). */
  sheet?: boolean;
  /** Pull to refresh: the native control on iOS and Android, a touch pull on the mobile web. */
  onRefresh?: () => Promise<unknown>;
};

const CLAMP = Extrapolation.CLAMP;
const PULL_TRIGGER = 64;

export function Screen({ title, subtitle, back, step, footer, children, tab, headerRight, requireSignIn, headerTitle, onRefresh, sheet }: Props) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  const y = useSharedValue(0);
  // Where the large title ends in the scroll content; the compact title takes over there.
  const [titleEnd, setTitleEnd] = useState(56);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const compact = useAnimatedStyle(() => {
    const p = interpolate(y.value, [titleEnd - 24, titleEnd], [0, 1], CLAMP);
    return { opacity: p, transform: [{ translateY: (1 - p) * 6 }] };
  });
  const hairline = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, 16], [0, 1], CLAMP) }));
  const large = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [titleEnd - 48, titleEnd - 12], [1, 0], CLAMP) }));
  const { busy, run, pull, wrapRef, contentStyle } = useRefresh(onRefresh);
  const hasUser = useApp((s) => s.user !== null);
  const signedIn = useApp((s) => s.signedIn);
  // Onboarding steps depend on the ones before them. A deep link past them starts over at the right step.
  const needsUser = step ? step.n >= 2 : requireSignIn;
  const needsSignIn = step ? step.n >= 3 : requireSignIn;
  if (needsUser && !hasUser) return <Redirect href="/onboarding/auth" />;
  if (needsSignIn && !signedIn) return <Redirect href="/onboarding/otp" />;
  if (sheet)
    return (
      <RouteSheet title={title ?? ''} subtitle={subtitle} footer={footer}>
        <OfflineBanner />
        {children}
      </RouteSheet>
    );
  const goBack = () => {
    if (typeof back === 'function') return back();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.top, { paddingTop: insets.top + space.xs, backgroundColor: c.bg }]}>
          {back ? (
            <PressableScale
              onPress={goBack}
              accessibilityRole="button"
              accessibilityLabel={t('Back')}
              style={(s) => [styles.back, { backgroundColor: s.pressed || s.hovered ? c.lineStrong : c.raised }]}>
              <Icon name="chevron-back" size={22} stroke={2} />
            </PressableScale>
          ) : null}
          {step ? (
            <View
              style={styles.progress}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={t('Step {n} of {of}', step)}
              accessibilityValue={{ min: 0, max: step.of, now: step.n }}>
              <View style={styles.segments}>
                {Array.from({ length: step.of }, (_, i) => (
                  <View key={i} style={[styles.segment, { backgroundColor: i < step.n ? c.brand : c.line }]} />
                ))}
              </View>
              <Txt v="caption" c="subtle" tabular>
                {t('{n} of {of}', step)}
              </Txt>
            </View>
          ) : (
            // The compact title: hidden while the large title is on screen, fades in as it scrolls away.
            <Animated.View style={[{ flex: 1 }, compact]} aria-hidden>
              {title || headerTitle ? (
                <Txt v="h3" numberOfLines={1} style={{ fontSize: 17 }}>
                  {title || headerTitle}
                </Txt>
              ) : null}
            </Animated.View>
          )}
          {headerRight}
          <SourceBadge />
          <Animated.View pointerEvents="none" style={[styles.hairline, { backgroundColor: c.line }, hairline]} />
      </View>
      <Animated.View style={[{ flex: 1 }, contentStyle]}>
        <View style={{ flex: 1 }} ref={wrapRef}>
        <Animated.ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.body, { paddingBottom: (tab ? space.xl : insets.bottom) + space.xl }]}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={
            onRefresh && Platform.OS !== 'web' ? (
              <RefreshControl refreshing={busy} onRefresh={run} tintColor={c.brand} colors={[c.brand]} />
            ) : undefined
          }>
          <OfflineBanner />
          {title ? (
            <Animated.View
              style={[{ gap: space.sm, marginBottom: space.xs, maxWidth: 560 }, large]}
              onLayout={(e) => setTitleEnd(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
              <Txt v="title">{title}</Txt>
              {subtitle ? <Txt c="muted">{subtitle}</Txt> : null}
            </Animated.View>
          ) : null}
          {children}
        </Animated.ScrollView>
        </View>
      </Animated.View>
      {onRefresh && Platform.OS === 'web' ? <PullIndicator pull={pull} busy={busy} top={insets.top + 56} /> : null}
      {footer ? (
        <View
          style={[styles.footer, { paddingBottom: (tab ? 0 : insets.bottom) + space.lg, borderTopColor: c.line, backgroundColor: c.bg }]}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/**
 * Pull to refresh. Native platforms use RefreshControl. On the web a touch pull at the top
 * of the list moves the content down (transform only) and shows a spinner; the listeners are
 * passive, and the browser's own overscroll is contained so the two don't fight.
 */
function useRefresh(onRefresh?: () => Promise<unknown>) {
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const pull = useSharedValue(0);
  const wrapRef = useRef<HostInstance>(null);
  const run = useCallback(async () => {
    if (!onRefresh || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onRefresh();
    } finally {
      busyRef.current = false;
      setBusy(false);
      pull.set(withSpring(0, { ...motion.snap, reduceMotion: ReduceMotion.System }));
    }
  }, [onRefresh, pull]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !onRefresh) return;
    const scroller = (wrapRef.current as unknown as HTMLElement | null)?.firstElementChild as HTMLElement | null;
    if (!scroller) return;
    scroller.style.overscrollBehaviorY = 'contain';
    let startY: number | null = null;
    const start = (e: TouchEvent) => {
      startY = scroller.scrollTop <= 0 && !busyRef.current ? e.touches[0].clientY : null;
    };
    const move = (e: TouchEvent) => {
      if (startY === null) return;
      if (scroller.scrollTop > 0) {
        startY = null;
        pull.set(0);
        return;
      }
      pull.set(Math.min(Math.max(0, e.touches[0].clientY - startY) * 0.5, PULL_TRIGGER * 1.5));
    };
    const end = () => {
      if (startY === null) return;
      startY = null;
      const spring = { ...motion.snap, reduceMotion: ReduceMotion.System };
      if (pull.get() >= PULL_TRIGGER) {
        pull.set(withSpring(PULL_TRIGGER * 0.75, spring));
        void run();
      } else pull.set(withSpring(0, spring));
    };
    scroller.addEventListener('touchstart', start, { passive: true });
    scroller.addEventListener('touchmove', move, { passive: true });
    scroller.addEventListener('touchend', end, { passive: true });
    scroller.addEventListener('touchcancel', end, { passive: true });
    return () => {
      scroller.removeEventListener('touchstart', start);
      scroller.removeEventListener('touchmove', move);
      scroller.removeEventListener('touchend', end);
      scroller.removeEventListener('touchcancel', end);
    };
  }, [onRefresh, run, pull]);

  const contentStyle = useAnimatedStyle(() => (pull.value ? { transform: [{ translateY: pull.value }] } : {}));
  return { busy, run, pull, wrapRef, contentStyle };
}

function PullIndicator({ pull, busy, top }: { pull: SharedValue<number>; busy: boolean; top: number }) {
  const c = useColors();
  const t = useT();
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(pull.value, [8, PULL_TRIGGER], [0, 1], CLAMP),
    transform: [{ translateY: pull.value * 0.6 - 8 }, { rotate: `${pull.value * 4}deg` }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.pull, { top, backgroundColor: c.raised }, style]}>
      {busy ? (
        <ActivityIndicator color={c.brand} accessibilityLabel={t('Refreshing')} />
      ) : (
        <Icon name="refresh" size={18} c="brandText" stroke={2.25} />
      )}
    </Animated.View>
  );
}

/** A route shown as a sheet: it slides up over the screen it was opened from and goes back when dismissed. */
function RouteSheet({ title, subtitle, footer, children }: { title: string; subtitle?: string; footer?: ReactNode; children: ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(true);
  // Opened by URL, with nothing underneath: show the app background behind the scrim.
  const [alone] = useState(() => !router.canGoBack());
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {alone ? <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} /> : null}
      <Sheet
        inline
        detents="tall"
        open={open}
        onClose={() => setOpen(false)}
        onClosed={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        title={title}
        subtitle={subtitle}
        footer={footer}>
        {children}
      </Sheet>
    </KeyboardAvoidingView>
  );
}

function OfflineBanner() {
  const t = useT();
  const online = useOnline();
  if (online) return null;
  return <Notice tone="warning" title={t('You’re offline')} text={t('Your plan still works. Changes you make here will save when you’re back online.')} />;
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: GUTTER, paddingBottom: space.xs, minHeight: 52, zIndex: 2 },
  hairline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
  pull: {
    position: 'absolute',
    alignSelf: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  progress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  segments: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  body: { paddingHorizontal: GUTTER, paddingTop: space.md, gap: space.xl },
  footer: { paddingHorizontal: GUTTER, paddingTop: space.md, gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
