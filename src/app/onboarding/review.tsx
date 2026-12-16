import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Checkbox, ErrorNotice, OrderSummary } from '@/components/ui';
import { getSource, useDataSource } from '@/data';
import { ensureQuote, newIdempotencyKey } from '@/data/session';
import { useT } from '@/i18n';
import { TOTAL_STEPS } from '@/lib/flow';
import { fmtPhone } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useAction } from '@/lib/useAction';
import { useOrderLines } from '@/lib/useOrderLines';
import { usePlan, useApp } from '@/store/app';
import { space } from '@/theme';

export default function Review() {
  const t = useT();
  const plan = usePlan();
  const { sim, iccid, number, card, shipping, user, set, quote } = useApp();
  const lines = useOrderLines();
  const live = useDataSource((s) => s.kind === 'api');
  const [agree, setAgree] = useState(false);
  const [touched, setTouched] = useState(false);
  const { busy, error, run } = useAction();

  const place = () => {
    setTouched(true);
    if (!agree) return haptic.error();
    run(async () => {
      // One key per order attempt, saved before the call: a retry after a lost response
      // reuses it, so the API returns the same order instead of charging twice.
      const key = useApp.getState().submitKey ?? newIdempotencyKey();
      set({ submitKey: key });
      try {
        const source = await getSource();
        const order = await source.submitActivation((await ensureQuote()).id, key);
        haptic.success();
        set({ order, orderId: order.id, submitKey: null, resumeRoute: '/onboarding/summary' });
        router.replace('/onboarding/summary');
      } catch (e) {
        // A declined card ends this attempt; the next one (with another card) gets a new key.
        if ((e as { kind?: string }).kind === 'declined') set({ submitKey: null });
        throw e;
      }
    });
  };

  const simText =
    sim === 'esim'
      ? t('eSIM, installed in the app')
      : sim === 'physical'
        ? t('Physical SIM, shipped free')
        : t('Linked SIM •••{last}', { last: iccid?.slice(-4) ?? '' });
  const numText = !number
    ? ''
    : number.mode === 'new'
      ? live && !quote?.phoneNumber
        ? t('New number, assigned when your line activates')
        : t('New number {n}', { n: fmtPhone(quote?.phoneNumber ?? number.value) })
      : t('Transfer {n} from {p}', { n: fmtPhone(number.value), p: number.provider });

  return (
    <Screen
      back
      step={{ n: 8, of: TOTAL_STEPS }}
      title={t('Review your order')}
      footer={<Button label={error?.retryable ? t('Try again') : t('Place order')} icon={error?.retryable ? 'refresh' : 'lock-closed'} loading={busy} onPress={place} />}>
      <Card>
        <ReviewRow label={t('Account')} value={`${user?.name}\n${user?.email}`} />
        <ReviewRow
          label={t('Plan')}
          value={`${plan?.name} · ${plan?.dataGb ? `${plan.dataGb} GB` : t('Unlimited')}`}
          edit="/onboarding/plan"
        />
        <ReviewRow label={t('SIM')} value={simText} edit="/onboarding/sim" />
        <ReviewRow label={t('Number')} value={numText} edit="/onboarding/number" />
        <ReviewRow label={t('Payment')} value={card ? `${card.brand} •••• ${card.last4}` : ''} edit="/onboarding/payment" />
        {shipping ? (
          <ReviewRow
            label={t('Shipping')}
            value={`${shipping.street}\n${shipping.city}, ${shipping.region} ${shipping.postal}`}
            edit="/onboarding/payment"
            last
          />
        ) : null}
      </Card>
      <OrderSummary lines={lines} />
      <Checkbox checked={agree} onChange={setAgree} label={t('I agree to the Nimbus service terms and the 30-day renewal of my plan.')} />
      {touched && !agree ? (
        <Txt v="small" c="danger" role="alert">
          {t('Please accept the terms to place your order')}
        </Txt>
      ) : null}
      <ErrorNotice error={error} />
      {error?.kind === 'declined' ? (
        <Button variant="secondary" icon="card-outline" label={t('Use another card')} onPress={() => router.push('/onboarding/payment')} />
      ) : null}
    </Screen>
  );
}

function ReviewRow({ label, value, edit, last }: { label: string; value: string; edit?: string; last?: boolean }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: last ? 0 : 0 }}>
      <View style={{ flex: 1 }}>
        <Txt v="label" c="muted">
          {label}
        </Txt>
        <Txt v="small">{value}</Txt>
      </View>
      {edit ? (
        <Button small variant="ghost" label={t('Edit')} a11yHint={t('Edit {label}', { label })} onPress={() => router.push(edit as Href)} />
      ) : null}
    </View>
  );
}
