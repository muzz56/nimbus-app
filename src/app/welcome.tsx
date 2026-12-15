import { router } from 'expo-router';
import { useRef, useState } from 'react';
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

import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { radius, space, TOUCH, useColors } from '@/theme';

const SLIDES = [
  {
    icon: 'cloud-outline',
    tone: 'accent',
    title: 'Mobile, minus the fuss',
    body: 'Prepaid plans with no contracts and no credit checks. Change or cancel any time.',
  },
  {
    icon: 'flash-outline',
    tone: 'warm',
    title: 'Set up in minutes',
    body: 'Pick a plan, install an eSIM and keep your number, all from your phone.',
  },
  {
    icon: 'pie-chart-outline',
    tone: 'ok',
    title: 'Everything in one place',
    body: 'Track usage, top up, shop add-ons and earn rewards in the app.',
  },
] as const;

export default function Welcome() {
  const t = useT();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const set = useApp((s) => s.set);
  const [w, setW] = useState(0);
  const [index, setIndex] = useState(0);
  const x = useSharedValue(0);
  const ref = useAnimatedRef<Animated.ScrollView>();
  const lastIndex = useRef(0);

  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });

  const finish = (mode: 'create' | 'signin') => {
    set({ seenWelcome: true });
    router.replace({ pathname: '/onboarding/auth', params: { mode } });
  };

  const goTo = (i: number) => {
    ref.current?.scrollTo({ x: i * w, animated: true });
    setIndex(i);
  };

  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom + space.lg }}>
      <View style={styles.top}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Logo size={32} />
          <Txt v="h3">Nimbus Mobile</Txt>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Skip intro')} onPress={() => finish('create')} style={styles.skip}>
          <Txt v="h3" c="accent">
            {t('Skip')}
          </Txt>
        </Pressable>
      </View>

      <View style={{ flex: 1 }} onLayout={onLayout}>
        {w > 0 ? (
          <Animated.ScrollView
            ref={ref}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / w);
              lastIndex.current = i;
              setIndex(i);
            }}
            onScrollEndDrag={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / w))}>
            {SLIDES.map((s, i) => (
              <View
                key={s.title}
                style={[styles.slide, { width: w }]}
                accessible
                accessibilityLabel={`${t(s.title)}. ${t(s.body)}`}
                aria-hidden={i !== index}>
                <Art i={i} x={x} w={w} icon={s.icon} tone={s.tone} />
                <Txt v="display" center>
                  {t(s.title)}
                </Txt>
                <Txt c="muted" center style={{ maxWidth: 320 }}>
                  {t(s.body)}
                </Txt>
              </View>
            ))}
          </Animated.ScrollView>
        ) : null}
      </View>

      <View style={styles.dots} accessibilityRole="tablist" accessibilityLabel={t('Intro slides')}>
        {SLIDES.map((s, i) => (
          <Pressable
            key={s.title}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === index }}
            accessibilityLabel={t('Slide {n} of {of}', { n: i + 1, of: SLIDES.length })}
            onPress={() => goTo(i)}
            style={styles.dotHit}>
            <Dot i={i} x={x} w={w} />
          </Pressable>
        ))}
      </View>

      <View style={{ paddingHorizontal: space.xl, gap: space.sm }}>
        <Button
          label={index === SLIDES.length - 1 ? t('Get started') : t('Next')}
          onPress={() => (index === SLIDES.length - 1 ? finish('create') : goTo(index + 1))}
        />
        <Button variant="ghost" label={t('I already have an account')} onPress={() => finish('signin')} />
      </View>
    </View>
  );
}

function Art({ i, x, w, icon, tone }: { i: number; x: SharedValue<number>; w: number; icon: string; tone: 'accent' | 'warm' | 'ok' }) {
  const c = useColors();
  const style = useAnimatedStyle(() => {
    const p = interpolate(x.value, [(i - 1) * w, i * w, (i + 1) * w], [-1, 0, 1]);
    return {
      transform: [{ translateX: p * -60 }, { rotate: `${p * -12}deg` }, { scale: 1 - Math.abs(p) * 0.25 }],
      opacity: 1 - Math.abs(p) * 0.6,
    };
  });
  return (
    <Animated.View style={[styles.art, { backgroundColor: c.surface, borderColor: c.line }, style]}>
      <View style={[styles.artInner, { backgroundColor: c.raised }]}>
        <Icon name={icon} size={88} c={tone} />
      </View>
      <View style={[styles.spark, { backgroundColor: c.warm, top: 26, right: 34 }]} />
      <View style={[styles.spark, { backgroundColor: c.sky, bottom: 40, left: 30, width: 10, height: 10 }]} />
    </Animated.View>
  );
}

function Dot({ i, x, w }: { i: number; x: SharedValue<number>; w: number }) {
  const c = useColors();
  const style = useAnimatedStyle(() => {
    const d = w ? Math.min(1, Math.abs(x.value / w - i)) : i === 0 ? 0 : 1;
    return { width: 8 + (1 - d) * 18, opacity: 0.4 + (1 - d) * 0.6 };
  });
  return <Animated.View style={[styles.dot, { backgroundColor: c.accent }, style]} />;
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.sm },
  skip: { minHeight: TOUCH, minWidth: TOUCH, justifyContent: 'center', alignItems: 'flex-end' },
  slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl, gap: space.lg },
  art: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.lg,
  },
  artInner: { width: 160, height: 160, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute', width: 16, height: 16, borderRadius: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginVertical: space.md },
  dotHit: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  dot: { height: 8, borderRadius: 4 },
});
