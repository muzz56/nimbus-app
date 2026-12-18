import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, ErrorNotice, Notice, Skeleton } from '@/components/ui';
import { getSource, type OrderView, type SourceError } from '@/data';
import { syncAccount, takePortPin } from '@/data/session';
import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { toSourceError, useAction } from '@/lib/useAction';
import { useApp } from '@/store/app';
import { radius, space, useColors } from '@/theme';

type StepState = 'done' | 'current' | 'todo' | 'failed';
type Step = { key: string; label: string; detail?: string; state: StepState };

/** Turns the order into the timeline for this kind of SIM. */
function stepsFor(order: OrderView | null, sim: string | null, t: (k: string, v?: Record<string, string | number>) => string): Step[] {
  const s = order?.status ?? 'PLACED';
  const done = order?.status === 'COMPLETED';
  const at = (keys: string[], i: number): StepState => {
    const reached = keys.indexOf(s);
    if (done || reached > i) return 'done';
    return reached === i ? 'current' : 'todo';
  };
  if (sim === 'physical') {
    const keys = ['PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'COMPLETED'];
    return [
      { key: 'placed', label: t('Order placed'), state: order ? 'done' : 'current' },
      { key: 'packing', label: t('Packing your SIM'), state: at(keys, 1) },
      {
        key: 'shipped',
        label: t('On its way'),
        detail: order?.tracking?.status && s === 'SHIPPED' ? t(trackingLabel(order.tracking.status)) : undefined,
        state: at(keys, 2),
      },
      { key: 'delivered', label: t('Delivered'), state: at(keys, 3) },
      { key: 'live', label: t('Line active'), state: done ? 'done' : 'todo' },
    ];
  }
  if (sim === 'link') {
    return [
      { key: 'placed', label: t('Order placed'), state: order ? 'done' : 'current' },
      { key: 'check', label: t('Checking your SIM'), state: done ? 'done' : order ? 'current' : 'todo' },
      { key: 'live', label: t('Line active'), state: done ? 'done' : 'todo' },
    ];
  }
  const e = order?.esim;
  const failed = e?.status === 'FAILED';
  return [
    { key: 'placed', label: t('Order placed'), state: order ? 'done' : 'current' },
    { key: 'prep', label: t('Preparing your eSIM'), state: e ? 'done' : order ? 'current' : 'todo' },
    {
      key: 'download',
      label: t('Downloading to this phone'),
      detail: e && !failed && e.status !== 'INSTALLED' ? `${e.progress}%` : undefined,
      state: failed ? 'failed' : e?.status === 'INSTALLED' ? 'done' : e ? 'current' : 'todo',
    },
    { key: 'live', label: t('Line active'), state: done && !failed ? 'done' : 'todo' },
  ];
}

const trackingLabel = (status: string) =>
  ({ LABEL_CREATED: 'Label created', IN_TRANSIT: 'In transit', OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered' })[status] ?? status;

/** Coral ring that breathes on the current step; respects Reduce Motion. */
function Pulse() {
  const c = useColors();
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withRepeat(withTiming(0.4, { duration: 800, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }), -1, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ opacity: s.value }));
  return (
    <View style={[styles.node, { borderColor: c.brand, borderWidth: 2 }]}>
      <Animated.View style={[styles.core, { backgroundColor: c.brand }, style]} />
    </View>
  );
}

function Timeline({ steps }: { steps: Step[] }) {
  const t = useT();
  const c = useColors();
  const stateLabel = { done: t('done'), current: t('in progress'), todo: t('not started'), failed: t('failed') };
  return (
    <View accessibilityRole="list">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <View
            key={step.key}
            style={styles.stepRow}
            accessible
            accessibilityLabel={`${step.label}${step.detail ? `, ${step.detail}` : ''}, ${stateLabel[step.state]}`}>
            <View style={styles.rail}>
              {step.state === 'done' ? (
                <View style={[styles.node, { backgroundColor: c.success }]}>
                  <Icon name="checkmark" size={14} stroke={3} c="onBrand" />
                </View>
              ) : step.state === 'current' ? (
                <Pulse />
              ) : step.state === 'failed' ? (
                <View style={[styles.node, { backgroundColor: c.danger }]}>
                  <Icon name="close" size={14} stroke={3} c="onBrand" />
                </View>
              ) : (
                <View style={[styles.node, { borderColor: c.lineStrong, borderWidth: 2 }]} />
              )}
              {!last ? <View style={[styles.stem, { backgroundColor: step.state === 'done' ? c.success : c.line }]} /> : null}
            </View>
            <View style={[styles.stepText, { paddingBottom: last ? 0 : space.lg }]}>
              <Txt v="body" c={step.state === 'todo' ? 'subtle' : 'ink'}>
                {step.label}
              </Txt>
              {step.detail ? (
                <Txt v="small" c={step.state === 'current' ? 'brandText' : 'muted'} tabular>
                  {step.detail}
                </Txt>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Follows the activation order until the line is live: over SSE on the live API (polling
 * when SSE can't stream), or a scripted timeline in the offline demo.
 */
export default function OrderTracker() {
  const t = useT();
  const c = useColors();
  const { sim, orderId, order: saved, number, user, settings, set } = useApp();
  const isEsim = sim === 'esim' || sim === null;
  const [order, setOrder] = useState<OrderView | null>(saved);
  const [watchError, setWatchError] = useState<SourceError | null>(null);
  const [round, setRound] = useState(0);
  const finishing = useAction();
  const retry = useAction();
  const finished = useRef(false);
  const progress = useSharedValue(saved?.esim?.progress ?? 0);
  // The fill is full width and slides in from the left: transform only, no layout per frame.
  const [trackW, setTrackW] = useState(0);
  const bar = useAnimatedStyle(() => ({
    // Hidden until the track is measured, so it never flashes full.
    opacity: trackW ? 1 : 0,
    transform: [{ translateX: -trackW * (1 - progress.value / 100) }],
  }));

  /** Once the line is live: pull the real account, start any number transfer, then celebrate. */
  const finish = useCallback(() => {
    finishing.run(async () => {
      const source = await getSource();
      if (source.kind === 'api') {
        if (!settings.autoPay) await source.setAutopay(false).catch(() => undefined);
        if (number?.mode === 'port') {
          const pin = takePortPin();
          if (pin) {
            await source.submitPort({
              kind: number.kind,
              phoneNumber: number.value,
              provider: number.provider,
              accountNumber: number.account,
              holderName: number.holder ?? user?.name ?? '',
              pin,
            });
          }
        }
        await syncAccount();
      }
      haptic.success();
      router.replace('/onboarding/activated');
    });
  }, [finishing, number, settings.autoPay, user?.name]);

  useEffect(() => {
    if (!orderId) return;
    let stop = () => {};
    let alive = true;
    getSource().then((source) => {
      if (!alive) return;
      stop = source.watchOrder(
        orderId,
        (o) => {
          setOrder(o);
          set({ order: o });
          if (o.esim) progress.value = withTiming(o.esim.progress, { duration: 600, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System });
          const esimOk = !o.esim || o.esim.status === 'INSTALLED';
          if (o.status === 'COMPLETED' && esimOk && !finished.current) {
            finished.current = true;
            finish();
          }
        },
        (e) => setWatchError(toSourceError(e)),
      );
    });
    return () => {
      alive = false;
      stop();
    };
  }, [orderId, round]); // eslint-disable-line react-hooks/exhaustive-deps

  const steps = stepsFor(order, sim, t);
  const esimFailed = order?.esim?.status === 'FAILED';
  const orderFailed = order?.status === 'FAILED' || order?.status === 'CANCELLED';
  const done = order?.status === 'COMPLETED' && !esimFailed;

  const retryInstall = () =>
    retry.run(async () => {
      const source = await getSource();
      await source.retryEsim(orderId ?? '');
      finished.current = false;
      setRound((r) => r + 1);
    });

  const headline = orderFailed
    ? t('We couldn’t complete your order')
    : esimFailed
      ? t('The eSIM didn’t install')
      : done
        ? t('Your line is live')
        : !order
          ? t('Connecting to your order…')
          : isEsim
            ? order.esim?.status === 'DOWNLOADING'
              ? t('Downloading your eSIM…')
              : t('Preparing your eSIM…')
            : sim === 'physical'
              ? order.status === 'SHIPPED'
                ? t('Your SIM is on its way')
                : order.status === 'DELIVERED'
                  ? t('Your SIM has arrived')
                  : t('Packing your SIM…')
              : t('Checking your SIM…');

  return (
    <Screen
      requireSignIn
      title={isEsim ? t('Setting up your eSIM') : sim === 'physical' ? t('Tracking your SIM') : t('Activating your SIM')}
      subtitle={order ? t('Order {n}', { n: order.number }) : undefined}
      footer={
        esimFailed ? (
          <Button label={t('Try the install again')} icon="refresh" loading={retry.busy} onPress={retryInstall} />
        ) : orderFailed ? (
          <Button variant="secondary" label={t('Start over')} onPress={() => router.replace('/onboarding/plan')} />
        ) : finishing.error ? (
          <Button label={t('Try again')} icon="refresh" loading={finishing.busy} onPress={finish} />
        ) : (
          // Progress lives in the card above; the button stays quiet until there's something to do.
          <Button
            label={done ? t('Continue') : t('Waiting for your line')}
            loading={finishing.busy}
            disabled={!done}
            onPress={finish}
            iconRight={done ? 'arrow-forward' : undefined}
          />
        )
      }>
      <Card>
        <View style={{ gap: space.lg }}>
          <View style={styles.head}>
            <View style={[styles.tile, { backgroundColor: esimFailed || orderFailed ? c.dangerSoft : done ? c.successSoft : c.brandSoft }]}>
              <Icon
                name={isEsim ? 'cloud-download' : sim === 'physical' ? 'truck' : 'hardware-chip'}
                size={28}
                c={esimFailed || orderFailed ? 'danger' : done ? 'success' : 'brandText'}
              />
            </View>
            <Txt v="h2" style={{ flex: 1 }} accessibilityLiveRegion="polite">
              {headline}
            </Txt>
          </View>
          {isEsim && order?.esim && !esimFailed ? (
            <View
              style={[styles.track, { backgroundColor: c.line }]}
              onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
              accessibilityRole="progressbar"
              accessibilityLabel={t('Install progress')}
              accessibilityValue={{ min: 0, max: 100, now: order.esim.progress }}>
              <Animated.View style={[styles.fill, { backgroundColor: done ? c.success : c.brand }, bar]} />
            </View>
          ) : null}
          {order ? (
            <Timeline steps={steps} />
          ) : (
            <View style={{ gap: space.lg }} accessibilityLabel={t('Loading order status')}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={styles.head}>
                  <Skeleton w={22} h={22} r={11} />
                  <Skeleton w={i === 1 ? '55%' : '40%'} h={14} />
                </View>
              ))}
            </View>
          )}
        </View>
      </Card>

      {esimFailed ? (
        <Notice tone="danger" text={t(order?.esim?.failureReason ?? 'The download stopped before it finished. Stay on Wi-Fi and try again.')} />
      ) : null}
      {orderFailed ? <Notice tone="danger" text={t('Nothing was charged for this order. Start over, or contact us from Help once you’re set up.')} /> : null}
      <ErrorNotice error={retry.error} />
      <ErrorNotice error={finishing.error} />
      <ErrorNotice
        error={watchError}
        onRetry={() => {
          setWatchError(null);
          setRound((r) => r + 1);
        }}
      />
      {!done && !esimFailed && !orderFailed && !watchError ? (
        <Txt v="small" c="subtle">
          {isEsim ? t('Stay on Wi-Fi and keep the app open. Updates arrive on their own.') : t('Updates arrive on their own. You can leave this screen open.')}
        </Txt>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tile: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, width: '100%', borderRadius: 4 },
  stepRow: { flexDirection: 'row', gap: space.md },
  rail: { width: 22, alignItems: 'center' },
  node: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  core: { width: 10, height: 10, borderRadius: 5 },
  stem: { width: 2, flex: 1, marginVertical: 2, borderRadius: 1, minHeight: 12 },
  stepText: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
});
