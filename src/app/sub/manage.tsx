import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PlanCard } from '@/components/PlanCard';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, ListCard, Notice, OrderSummary, Row, Section, ToggleRow } from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { generic } from '@/lib/api';
import { addDays, daysUntil, fmtDate } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { usePlan, useApp } from '@/store/app';

export default function ManageSubscription() {
  const t = useT();
  const lang = useLang();
  const plan = usePlan();
  const { renewalDate, cycleStart, balance, settings, setSettings, addTx, set, promo } = useApp();
  const [renewOpen, setRenewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const price = plan?.price ?? 0;
  const discount = promo?.code === 'WELCOME10' ? Math.round(price * 0.1 * 100) / 100 : 0;
  const due = price - discount;
  const short = Math.max(0, due - balance);

  const renewNow = async () => {
    setBusy(true);
    await generic(900);
    setBusy(false);
    if (short > 0) {
      addTx({ label: t('Auto top-up for renewal'), amount: short, method: 'Card' });
    }
    addTx({ label: t('{plan} plan renewal', { plan: plan?.name ?? '' }), amount: -due, method: t('Balance') });
    set({
      renewalDate: addDays(30, new Date(renewalDate)),
      promo: promo?.code === 'WELCOME10' ? null : promo,
    });
    haptic.success();
    setRenewOpen(false);
    toast(t('Renewed. Next renewal {date}', { date: fmtDate(addDays(30, new Date(renewalDate)), lang) }));
  };

  return (
    <Screen back title={t('Manage subscription')}>
      {plan ? <PlanCard plan={plan} selected onPress={() => router.push('/sub/change-plan')} current /> : null}
      <Card>
        {[
          [t('Cycle started'), fmtDate(cycleStart, lang)],
          [t('Renews on'), fmtDate(renewalDate, lang)],
          [t('Days left'), String(daysUntil(renewalDate))],
        ].map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
            <Txt v="small" c="muted">
              {k}
            </Txt>
            <Txt v="h3">{v}</Txt>
          </View>
        ))}
      </Card>
      <Section title={t('Settings')}>
        <ListCard>
          <ToggleRow
            icon="repeat-outline"
            title={t('Auto-renew')}
            subtitle={settings.autoRenew ? t('Your plan renews every 30 days') : t('Your plan stops on the renewal date')}
            value={settings.autoRenew}
            onChange={(v) => {
              setSettings({ autoRenew: v });
              toast(v ? t('Auto-renew is on') : t('Auto-renew is off'));
            }}
          />
          <ToggleRow
            icon="card-outline"
            title={t('Auto-pay')}
            subtitle={t('Top up from your card when the balance is short')}
            value={settings.autoPay}
            onChange={(v) => setSettings({ autoPay: v })}
            last
          />
        </ListCard>
      </Section>
      <Section title={t('Actions')}>
        <ListCard>
          <Row
            icon="flash-outline"
            title={t('Renew early')}
            subtitle={t('Start a new 30-day cycle on top of this one')}
            onPress={() => setRenewOpen(true)}
          />
          <Row icon="swap-vertical-outline" title={t('Change plan')} onPress={() => router.push('/sub/change-plan')} />
          <Row icon="bag-add-outline" title={t('Shop add-ons')} onPress={() => router.push('/sub/shop')} last />
        </ListCard>
      </Section>
      {!settings.autoRenew ? (
        <Notice
          tone="warning"
          text={t('With auto-renew off, your service pauses on {date} until you renew.', { date: fmtDate(renewalDate, lang) })}
        />
      ) : null}

      <Sheet open={renewOpen} onClose={() => setRenewOpen(false)} title={t('Renew early')}>
        <OrderSummary
          lines={[
            { label: t('{plan} plan, 30 days', { plan: plan?.name ?? '' }), amount: price },
            ...(discount ? [{ label: t('Promo WELCOME10'), amount: -discount }] : []),
            { label: t('Paid from balance'), amount: -Math.min(balance, due) },
          ]}
          totalLabel={t('Charged to card')}
        />
        <Button label={t('Confirm renewal')} loading={busy} onPress={renewNow} />
      </Sheet>
    </Screen>
  );
}
