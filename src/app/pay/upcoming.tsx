import { router } from 'expo-router';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, ListCard, Notice, OrderSummary, Section, ToggleRow } from '@/components/ui';
import { planById } from '@/data/catalog';
import { useLang, useT } from '@/i18n';
import { daysUntil, fmtDate, fmtMoney } from '@/lib/format';
import { usePlan, useApp } from '@/store/app';

export default function Upcoming() {
  const t = useT();
  const lang = useLang();
  const current = usePlan();
  const { renewalDate, balance, card, settings, setSettings, promo, pendingPlanId } = useApp();
  const plan = planById(pendingPlanId) ?? current;
  const price = plan?.price ?? 0;
  const discount = promo?.code === 'WELCOME10' ? Math.round(price * 0.1 * 100) / 100 : 0;
  const due = price - discount;
  const fromBalance = Math.min(balance, due);
  const short = due - fromBalance;

  return (
    <Screen
      back
      title={t('Upcoming payment')}
      subtitle={t('{date} · in {n} days', { date: fmtDate(renewalDate, lang), n: daysUntil(renewalDate) })}>
      <OrderSummary
        title={t('Renewal on {date}', { date: fmtDate(renewalDate, lang) })}
        lines={[
          {
            label: t('{plan} plan, 30 days', { plan: plan?.name ?? '' }),
            amount: price,
            note: pendingPlanId ? t('Plan change takes effect') : undefined,
          },
          ...(discount ? [{ label: t('Promo WELCOME10'), amount: -discount }] : []),
          { label: t('From your balance'), amount: -fromBalance },
        ]}
        totalLabel={settings.autoPay ? t('Charged to {card}', { card: card ? `•••• ${card.last4}` : t('card') }) : t('Still to pay')}
      />
      {short > 0 && !settings.autoPay ? (
        <Notice
          tone="warning"
          text={t('Add {amount} before {date} or turn on auto-pay to avoid a pause in service.', {
            amount: fmtMoney(short),
            date: fmtDate(renewalDate, lang),
          })}
        />
      ) : null}
      <Section title={t('Settings')}>
        <ListCard>
          <ToggleRow
            icon="card-outline"
            title={t('Auto-pay')}
            subtitle={t('Top up from your card when the balance is short')}
            value={settings.autoPay}
            onChange={(v) => setSettings({ autoPay: v })}
          />
          <ToggleRow
            icon="repeat-outline"
            title={t('Auto-renew')}
            value={settings.autoRenew}
            onChange={(v) => setSettings({ autoRenew: v })}
            last
          />
        </ListCard>
      </Section>
      <Card>
        <View style={{ gap: 4 }}>
          <Txt v="label" c="muted">
            {t('Payment method')}
          </Txt>
          <Txt v="h3">{card ? `${card.brand} •••• ${card.last4}` : t('No card saved')}</Txt>
        </View>
        <Button
          small
          variant="ghost"
          label={t('Update card')}
          onPress={() => router.push('/pay/update-card')}
          style={{ alignSelf: 'flex-start', marginTop: 8 }}
        />
      </Card>
      {short > 0 ? <Button label={t('Add funds now')} icon="add" onPress={() => router.push('/pay/add-funds')} /> : null}
    </Screen>
  );
}
