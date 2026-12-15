import { Redirect, router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { GUTTER, radius, space, useColors } from '@/theme';

import { useOnline } from '@/lib/online';

import { Icon } from './Icon';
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
              hitSlop={4}
              style={(s: { pressed: boolean; hovered?: boolean }) => [
                styles.back,
                { backgroundColor: s.pressed || s.hovered ? c.lineStrong : c.raised },
              ]}>
              <Icon name="chevron-back" size={22} stroke={2} />
            </Pressable>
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
            <View style={{ flex: 1 }} />
          )}
          {headerRight}
          <SourceBadge />
        </View>
      ) : (
        // No back button or progress: a slim row that only carries the data-source badge.
        <View style={[styles.slim, { paddingTop: insets.top + space.sm }]}>
          <SourceBadge />
        </View>
      )}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.body, { paddingBottom: (tab ? space.xl : insets.bottom) + space.xl }]}
        keyboardShouldPersistTaps="handled">
        <OfflineBanner />
        {title ? (
          <View style={{ gap: space.sm, marginBottom: space.xs, maxWidth: 560 }}>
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

function OfflineBanner() {
  const t = useT();
  const online = useOnline();
  if (online) return null;
  return <Notice tone="warning" title={t('You’re offline')} text={t('Your plan still works. Changes you make here will save when you’re back online.')} />;
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingHorizontal: GUTTER, paddingBottom: space.sm, minHeight: 56 },
  slim: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: GUTTER, paddingBottom: space.xs },
  back: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  progress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  segments: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  body: { paddingHorizontal: GUTTER, paddingTop: space.md, gap: space.xl },
  footer: { paddingHorizontal: GUTTER, paddingTop: space.md, gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
