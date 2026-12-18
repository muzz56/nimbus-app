import { useState } from 'react';
import { View } from 'react-native';

import { PlanCard } from '@/components/PlanCard';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { toast } from '@/components/Toast';
import { Button, Notice, OrderSummary, Section, Segmented } from '@/components/ui';
import { PLANS, planById } from '@/data/catalog';
import { useLang, useT } from '@/i18n';
import { generic } from '@/lib/api';
import { daysUntil, fmtDate } from '@/lib/format';
import { goBack } from '@/lib/flow';
import { haptic } from '@/lib/haptics';
import { usePlan, useApp } from '@/store/app';
import { space } from '@/theme';

export default function ChangePlan() {
  const t = useT();
  const lang = useLang();
  const current = usePlan();
  const { renewalDate, balance, card, set, addTx } = useApp();
  const [selected, setSelected] = useState(current?.id ?? 'breeze');
  const [when, setWhen] = useState<'now' | 'renewal'>('now');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const next = planById(selected);
  const changed = next && current && next.id !== current.id;

  const days = daysUntil(renewalDate);
  const credit = current ? Math.round(((current.price * days) / 30) * 100) / 100 : 0;
  const charge = next ? Math.round(((next.price * days) / 30) * 100) / 100 : 0;
  const due = Math.max(0, charge - credit);
  const fromBalance = Math.min(balance, due);

  const lines =
    when === 'now'
      ? [
          { label: t('{plan}, {n} days left this cycle', { plan: next?.name ?? '', n: days }), amount: charge },
          { label: t('Credit for unused {plan} days', { plan: current?.name ?? '' }), amount: -credit },
          ...(fromBalance > 0 ? [{ label: t('Paid from balance'), amount: -fromBalance }] : []),
        ]
      : [
          {
            label: t('{plan}, starts {date}', { plan: next?.name ?? '', date: fmtDate(renewalDate, lang) }),
            amount: 0,
            note: t('Then {price} every 30 days', { price: `$${next?.price}` }),
          },
        ];

  const confirm = async () => {
    if (!next || !current) return;
    setBusy(true);
    await generic(900);
    if (when === 'now') {
      if (fromBalance > 0) addTx({ label: t('Plan change to {plan}', { plan: next.name }), amount: -fromBalance, method: t('Balance') });
      const credited = charge - credit;
      if (credited < 0) addTx({ label: t('Plan change credit'), amount: -credited, method: t('Credit') });
      set({ planId: next.id, pendingPlanId: null });
    } else {
      set({ pendingPlanId: next.id });
    }
    setBusy(false);
    setOpen(false);
    haptic.success();
    toast(when === 'now' ? t('You’re now on {plan}', { plan: next.name }) : t('{plan} starts at renewal', { plan: next.name }));
    goBack('/subscription');
  };

  return (
    <Screen
      sheet
      title={t('Change plan')}
      subtitle={t('Switch now and we credit the unused days, or switch at renewal.')}
      footer={
        <Button label={changed ? t('Review change') : t('Pick a different plan')} disabled={!changed} onPress={() => setOpen(true)} />
      }>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('Plans')} style={{ gap: space.md }}>
        {PLANS.map((p) => (
          <PlanCard key={p.id} plan={p} selected={selected === p.id} current={current?.id === p.id} onPress={() => setSelected(p.id)} />
        ))}
      </View>

      <Sheet open={open} onClose={() => setOpen(false)} title={t('Switch to {plan}', { plan: next?.name ?? '' })}>
        <Section title={t('When')}>
          <Segmented
            label={t('When')}
            value={when}
            onChange={setWhen}
            options={[
              { value: 'now', label: t('Now') },
              { value: 'renewal', label: t('At renewal') },
            ]}
          />
        </Section>
        <OrderSummary
          lines={lines}
          totalLabel={when === 'now' ? t('Charged to {card}', { card: card ? `•••• ${card.last4}` : t('card') }) : t('Due today')}
        />
        {when === 'now' && charge < credit ? (
          <Notice tone="success" icon="arrow-down-circle-outline" text={t('Moving to a smaller plan adds the difference to your balance.')} />
        ) : null}
        <Button label={t('Confirm change')} loading={busy} onPress={confirm} />
      </Sheet>
    </Screen>
  );
}
