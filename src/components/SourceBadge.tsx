import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { API_HOST, apiIsHealthy, repickSource, useDataSource } from '@/data';
import { resetJourney, signOutEverywhere } from '@/data/session';
import { useLang, useT } from '@/i18n';
import { fmtRelative } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { radius, space, useColors } from '@/theme';

import { Sheet } from './Sheet';
import { toast } from './Toast';
import { Txt } from './Txt';
import { Button, Notice } from './ui';

/** Pulsing dot while the health check runs; steady once the source is known. */
function Dot({ color, pulse }: { color: string; pulse: boolean }) {
  const o = useSharedValue(1);
  useEffect(() => {
    o.value = pulse ? withRepeat(withTiming(0.35, { duration: 700, reduceMotion: ReduceMotion.System }), -1, true) : withTiming(1, { duration: 150 });
  }, [pulse]); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

/**
 * Says where the data on screen comes from: the live Nimbus API, or the offline demo
 * (on-device mocks). Tapping it explains why, and offers to reconnect when offline.
 */
export function SourceBadge() {
  const t = useT();
  const c = useColors();
  const { status, kind, reason } = useDataSource();
  const [open, setOpen] = useState(false);
  const checking = status === 'checking';
  const live = kind === 'api';
  const label = checking ? t('Connecting') : live ? t('Live API') : t('Offline demo');
  const dot = checking ? c.brand : live ? c.success : c.warning;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={checking}
        accessibilityRole="button"
        accessibilityLabel={t('Data source: {label}', { label })}
        accessibilityHint={t('Shows where this data comes from')}
        style={styles.hit}>
        {(s: { pressed: boolean; hovered?: boolean }) => (
          <View style={[styles.pill, { backgroundColor: s.pressed || s.hovered ? c.lineStrong : c.raised, borderColor: c.line }]}>
            <Dot color={dot} pulse={checking} />
            <Txt v="caption" c="muted" style={{ fontSize: 12 }} numberOfLines={1}>
              {label}
            </Txt>
          </View>
        )}
      </Pressable>
      <SourceSheet open={open} onClose={() => setOpen(false)} live={live} reason={reason} />
    </>
  );
}

function SourceSheet({ open, onClose, live, reason }: { open: boolean; onClose: () => void; live: boolean; reason: string | null }) {
  const t = useT();
  const lang = useLang();
  const checkedAt = useDataSource((s) => s.checkedAt);
  const signedIn = useApp((s) => s.signedIn);
  const [busy, setBusy] = useState(false);
  const [stillDown, setStillDown] = useState(false);

  const body = live
    ? t('Sign-in, plans, orders, usage and payments come from the Nimbus API at {host}. The same API runs the Activate web flow.', {
        host: API_HOST,
      })
    : reason === 'url'
      ? t('The address ends in ?mock=1, so this is the offline demo. Everything works and nothing leaves this device.')
      : reason === 'setting'
        ? t('You chose the offline demo in Account. Everything works and nothing leaves this device.')
        : t('We couldn’t reach the Nimbus API, so this is the offline demo. Everything works and nothing leaves this device.');

  const reconnect = async () => {
    setBusy(true);
    setStillDown(false);
    const ok = await apiIsHealthy();
    if (!ok) {
      // Said inside the sheet: a toast would sit on top of it.
      useDataSource.setState({ checkedAt: new Date().toISOString() });
      setBusy(false);
      setStillDown(true);
      haptic.error();
      return;
    }
    // A session started on the mocks doesn't exist on the API: start clean.
    if (signedIn) await signOutEverywhere();
    resetJourney();
    await repickSource();
    setBusy(false);
    haptic.success();
    onClose();
    toast(t('Connected to the live API'));
    if (signedIn) router.replace('/onboarding/auth');
  };

  return (
    <Sheet open={open} onClose={onClose} title={live ? t('Live API') : t('Offline demo')}>
      <View style={{ gap: space.lg }}>
        <Txt c="muted">{body}</Txt>
        {checkedAt ? (
          <Txt v="small" c="subtle">
            {t('Checked {when}', { when: fmtRelative(checkedAt, lang).toLowerCase() })} ·{' '}
            {new Date(checkedAt).toLocaleTimeString(lang === 'fr' ? 'fr-CA' : 'en-US', { hour: 'numeric', minute: '2-digit' })}
          </Txt>
        ) : null}
        {!live && reason === 'unreachable' ? (
          <>
            {stillDown ? <Notice tone="warning" text={t('Still can’t reach the API. You’re on the offline demo.')} /> : null}
            {signedIn ? <Notice text={t('Reconnecting signs you out, because offline demo accounts don’t exist on the API.')} /> : null}
            <Button label={t('Check again')} icon="refresh" loading={busy} onPress={reconnect} />
          </>
        ) : (
          <Button variant="secondary" label={t('Done')} onPress={onClose} />
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // A 44 px tall hit area around the 28 px pill; the negative margin keeps the header's height.
  hit: { minHeight: 44, marginVertical: -8, justifyContent: 'center', borderRadius: radius.pill },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
