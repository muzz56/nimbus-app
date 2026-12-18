import { router } from 'expo-router';
import { useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScreenWidth } from '@/components/DeviceFrame';
import { Icon } from '@/components/Icon';
import { Lockup } from '@/components/Logo';
import { SourceBadge } from '@/components/SourceBadge';
import { Txt } from '@/components/Txt';
import { Amount, Badge, Button, useCardStyle } from '@/components/ui';
import { PLANS } from '@/data/catalog';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { fonts, GUTTER, radius, space, TOUCH, useColors } from '@/theme';

const SLIDES = [
  { title: 'Mobile, minus the fuss.', body: 'Prepaid plans from $25. No contract, no credit check, cancel any time.' },
  { title: 'On your network in minutes.', body: 'Pick a plan, install an eSIM and keep your number, all from your phone.' },
  { title: 'Your plan at a glance.', body: 'See what’s left, top up in two taps and add data when you need it.' },
] as const;

export default function Welcome() {
  const t = useT();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const set = useApp((s) => s.set);
  const screenW = useScreenWidth();
  const [w, setW] = useState(0);
  const sw = w || screenW; // slide width: measured, or the screen's until then
  const [h, setH] = useState(0);
  const [index, setIndex] = useState(0);
  const x = useSharedValue(0);
  const ref = useAnimatedRef<Animated.ScrollView>();

  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });

  const finish = (mode: 'create' | 'signin') => {
    set({ seenWelcome: true });
    router.replace({ pathname: '/onboarding/auth', params: { mode } });
  };

  const goTo = (i: number) => {
    ref.current?.scrollTo({ x: i * sw, animated: true });
    setIndex(i);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    setW(e.nativeEvent.layout.width);
    setH(e.nativeEvent.layout.height);
  };
  const last = index === SLIDES.length - 1;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom + space.lg }}>
      <View style={styles.top}>
        <Lockup height={22} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <SourceBadge />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Skip intro')}
          onPress={() => finish('create')}
          style={(s: { pressed: boolean; hovered?: boolean }) => [styles.skip, (s.pressed || s.hovered) && { backgroundColor: c.raised }]}>
          <Txt v="label" c="muted">
            {t('Skip')}
          </Txt>
        </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }} onLayout={onLayout}>
        {/* Laid out at the screen width from the first frame, so the first heading paints with
            the page; onLayout then corrects the size if it differs. */}
        <Animated.ScrollView
          ref={ref}
          style={{ flex: 1 }}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / sw))}
          onScrollEndDrag={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / sw))}>
          {SLIDES.map((s, i) => (
            <View
              key={s.title}
              style={[styles.slide, h ? { width: sw, height: h } : { width: sw, flex: 1 }]}
              accessible
              accessibilityLabel={`${t(s.title)} ${t(s.body)}`}
              aria-hidden={i !== index}>
              <Parallax i={i} x={x} w={sw}>
                {i === 0 ? <PlansVignette /> : i === 1 ? <SetupVignette /> : <GlanceVignette />}
              </Parallax>
              <View style={{ gap: space.md }}>
                <Txt v="display">{t(s.title)}</Txt>
                <Txt c="muted" style={{ maxWidth: 340 }}>
                  {t(s.body)}
                </Txt>
              </View>
            </View>
          ))}
        </Animated.ScrollView>
      </View>

      <View style={styles.dots} accessibilityRole="tablist" accessibilityLabel={t('Intro slides')}>
        {SLIDES.map((s, i) => (
          <Pressable
            key={s.title}
            accessibilityRole="tab"
            aria-selected={i === index}
            accessibilityLabel={t('Slide {n} of {of}', { n: i + 1, of: SLIDES.length })}
            onPress={() => goTo(i)}
            style={styles.dotHit}>
            <Dot i={i} x={x} w={sw} />
          </Pressable>
        ))}
      </View>

      <View style={{ paddingHorizontal: GUTTER, gap: space.xs }}>
        <Button
          label={last ? t('Get started') : t('Next')}
          iconRight={last ? undefined : 'arrow-forward'}
          onPress={() => (last ? finish('create') : goTo(index + 1))}
        />
        <Button variant="ghost" label={t('I already have an account')} onPress={() => finish('signin')} />
      </View>
    </View>
  );
}

/** Slides drift a little with the swipe so the page change reads as one motion. */
function Parallax({ i, x, w, children }: { i: number; x: SharedValue<number>; w: number; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => {
    const p = interpolate(x.value, [(i - 1) * w, i * w, (i + 1) * w], [-1, 0, 1]);
    return { transform: [{ translateX: p * -48 }], opacity: 1 - Math.abs(p) * 0.7 };
  });
  return <Animated.View style={[styles.vignette, style]}>{children}</Animated.View>;
}

/* Product vignettes: real UI fragments, not decoration. */

function PlansVignette() {
  const c = useColors();
  const card = useCardStyle();
  const t = useT();
  return (
    <View style={{ gap: space.sm }} aria-hidden>
      {PLANS.slice(0, 3).map((p) => {
        const on = p.popular;
        return (
          <View
            key={p.id}
            style={[
              styles.planRow,
              card,
              on && { borderWidth: 2, borderColor: c.accent, marginHorizontal: -6, paddingHorizontal: space.lg + 6 },
            ]}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Txt v="h3">{p.name}</Txt>
                {on ? <Badge label={t('Popular')} tone="brand" /> : null}
              </View>
              <Txt v="small" c="muted" tabular>
                {p.dataGb} GB · {t('Unlimited talk and text')}
              </Txt>
            </View>
            <Txt v="h2" tabular>
              ${p.price}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

function SetupVignette() {
  const c = useColors();
  const card = useCardStyle();
  const t = useT();
  return (
    <View style={{ gap: space.sm }} aria-hidden>
      <View style={[styles.box, card, { gap: space.md }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={[styles.tile, { backgroundColor: c.brand }]}>
            <Icon name="cloud-download" size={20} c="onBrand" stroke={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="h3">{t('Installing eSIM')}</Txt>
            <Txt v="small" c="muted">
              {t('Keep the app open')}
            </Txt>
          </View>
          <Txt v="num" c="muted">
            75%
          </Txt>
        </View>
        <View style={[styles.bar, { backgroundColor: c.line }]}>
          <View style={[styles.barFill, { width: '75%', backgroundColor: c.brand }]} />
        </View>
      </View>
      <View style={[styles.box, card, { flexDirection: 'row', alignItems: 'center', gap: space.md }]}>
        <View style={[styles.tile, { backgroundColor: c.successSoft }]}>
          <Icon name="checkmark" size={20} c="success" stroke={2.5} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt v="small" c="muted">
            {t('Number reserved')}
          </Txt>
          <Txt v="h3" tabular>
            (512) 807-1981
          </Txt>
        </View>
      </View>
    </View>
  );
}

function GlanceVignette() {
  const c = useColors();
  const card = useCardStyle();
  const t = useT();
  return (
    <View style={[styles.box, card, { gap: space.lg }]} aria-hidden>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ gap: 2 }}>
          <Txt v="small" c="muted">
            {t('Balance')}
          </Txt>
          <Amount value={37.5} size={36} />
        </View>
        <Badge label={t('Renews Jan 2')} tone="neutral" />
      </View>
      {[
        { label: t('Data'), used: 15.2, of: 40, color: c.brand },
        { label: t('Hotspot'), used: 2.6, of: 10, color: c.info },
      ].map((u) => (
        <View key={u.label} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt v="small" style={{ fontFamily: fonts.medium }}>
              {u.label}
            </Txt>
            <Txt v="small" c="muted" tabular>
              {u.used} / {u.of} GB
            </Txt>
          </View>
          <View style={[styles.bar, { backgroundColor: c.line }]}>
            <View style={[styles.barFill, { width: `${(u.used / u.of) * 100}%`, backgroundColor: u.color }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Dot({ i, x, w }: { i: number; x: SharedValue<number>; w: number }) {
  const c = useColors();
  const style = useAnimatedStyle(() => {
    const d = w ? Math.min(1, Math.abs(x.value / w - i)) : i === 0 ? 0 : 1;
    return { width: 8 + (1 - d) * 16, backgroundColor: d < 0.5 ? c.brand : c.lineStrong };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: GUTTER, paddingRight: space.sm, paddingTop: space.sm },
  skip: { minHeight: TOUCH, minWidth: TOUCH, paddingHorizontal: space.md, justifyContent: 'center', alignItems: 'center', borderRadius: radius.pill },
  slide: { justifyContent: 'flex-end', paddingHorizontal: GUTTER, paddingBottom: space.xl, gap: space.xxl },
  vignette: { flex: 1, justifyContent: 'center', paddingVertical: space.lg },
  planRow: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md },
  box: { borderRadius: radius.lg, padding: space.lg },
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  dots: { flexDirection: 'row', paddingHorizontal: GUTTER - 12, marginBottom: space.md },
  // 44 px hit area; the negative margins keep the dots where a 32 px cell put them.
  dotHit: { minWidth: 44, minHeight: 44, margin: -6, alignItems: 'center', justifyContent: 'center' },
  dot: { height: 8, borderRadius: 4 },
});
