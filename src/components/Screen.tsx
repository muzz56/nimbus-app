import { Redirect, router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { radius, space, TOUCH, useColors } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';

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
};

export function Screen({ title, subtitle, back, step, footer, children, tab, headerRight, requireSignIn }: Props) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  const hasUser = useApp((s) => s.user !== null);
  const signedIn = useApp((s) => s.signedIn);
  // Onboarding steps depend on the ones before them. A deep link past them starts over at the right step.
  const needsUser = step ? step.n >= 2 : requireSignIn;
  const needsSignIn = step ? step.n >= 3 : requireSignIn;
  if (needsUser && !hasUser) return <Redirect href="/onboarding/auth" />;
  if (needsSignIn && !signedIn) return <Redirect href="/onboarding/otp" />;
  const goBack = () => {
    if (typeof back === 'function') return back();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {back || step || headerRight ? (
        <View style={[styles.top, { paddingTop: insets.top + space.sm }]}>
          {back ? (
            <Pressable
              onPress={goBack}
              accessibilityRole="button"
              accessibilityLabel={t('Back')}
              hitSlop={8}
              style={({ pressed }) => [styles.back, { backgroundColor: c.surface, borderColor: c.line }, pressed && { opacity: 0.7 }]}>
              <Icon name="chevron-back" size={22} />
            </Pressable>
          ) : null}
          {step ? (
            <View
              style={{ flex: 1, gap: 6 }}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={t('Step {n} of {of}', step)}
              accessibilityValue={{ min: 0, max: step.of, now: step.n }}>
              <Txt v="label" c="muted">
                {t('Step {n} of {of}', step)}
              </Txt>
              <View style={[styles.track, { backgroundColor: c.line }]}>
                <View style={[styles.fill, { backgroundColor: c.accent, width: `${(step.n / step.of) * 100}%` }]} />
              </View>
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {headerRight}
        </View>
      ) : (
        <View style={{ height: insets.top + space.lg }} />
      )}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.body, { paddingBottom: (tab ? space.xl : insets.bottom) + space.xl }]}
        keyboardShouldPersistTaps="handled">
        {title ? (
          <View style={{ gap: 6, marginBottom: space.sm }}>
            <Txt v="title">{title}</Txt>
            {subtitle ? <Txt c="muted">{subtitle}</Txt> : null}
          </View>
        ) : null}
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={[styles.footer, { paddingBottom: (tab ? 0 : insets.bottom) + space.lg, borderTopColor: c.line, backgroundColor: c.bg }]}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, paddingBottom: space.sm, minHeight: 56 },
  back: { width: TOUCH, height: TOUCH, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  body: { paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.lg },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
