import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Checkbox, Notice, OrderSummary } from '@/components/ui';
import { useT } from '@/i18n';
import { ApiError, chargeCard, placeOrder } from '@/lib/api';
import { TOTAL_STEPS } from '@/lib/flow';
import { fmtPhone } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useOrderLines } from '@/lib/useOrderLines';
import { usePlan, useApp } from '@/store/app';
import { space } from '@/theme';

export default function Review() {
  const t = useT();
  const plan = usePlan();
  const { sim, iccid, number, card, shipping, user, set } = useApp();
  const lines = useOrderLines();
  const [agree, setAgree] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = lines.reduce((s, l) => s + l.amount, 0);
  const place = async () => {
    setTouched(true);
    if (!agree) return haptic.error();
    setError(null);
    setBusy(true);
    try {
      await chargeCard(card?.last4 ?? '', total);
      const { orderId } = await placeOrder();
      haptic.success();
      set({ orderId, resumeRoute: '/onboarding/summary' });
      router.replace('/onboarding/summary');
    } catch (e) {
      haptic.error();
      setError(e instanceof ApiError ? t(e.message) : t('Something went wrong'));
    } finally {
      setBusy(false);
    }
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
      ? t('New number {n}', { n: fmtPhone(number.value) })
      : t('Transfer {n} from {p}', { n: fmtPhone(number.value), p: number.provider });

  return (
    <Screen
      back
      step={{ n: 8, of: TOTAL_STEPS }}
      title={t('Review your order')}
      footer={<Button label={t('Place order')} icon="lock-closed" loading={busy} onPress={place} />}>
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
      {error ? <Notice tone="danger" icon="alert-circle" text={error} /> : null}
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
