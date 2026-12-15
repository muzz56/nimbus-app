import { router } from 'expo-router';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { TxList } from '@/components/TxList';
import { Txt } from '@/components/Txt';
import { Amount, Badge, Button, Card, ListCard, Row, Section, SyncNotice } from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { daysUntil, fmtDate, fmtMoney } from '@/lib/format';
import { useApp, usePlan } from '@/store/app';
import { space, useColors } from '@/theme';

export default function PaymentTab() {
  const t = useT();
  const c = useColors();
  const lang = useLang();
  const plan = usePlan();
  const { balance, renewalDate, card, txs, settings, promo } = useApp();
  const due = plan?.price ?? 0;
  const short = Math.max(0, Math.round((due - balance) * 100) / 100);
  const covered = Math.min(1, balance / Math.max(1, due));

  return (
    <Screen tab title={t('Payment')}>
      <SyncNotice />
      <View style={{ gap: space.md }}>
        <View style={{ gap: 4 }}>
          <Txt v="label" c="muted">
            {t('Balance')}
          </Txt>
          <Amount value={balance} size={48} label={t('Balance')} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button small label={t('Add funds')} icon="add" onPress={() => router.push('/pay/add-funds')} style={{ flex: 1 }} />
          <Button
            small
            variant="secondary"
            label={t('Voucher')}
            icon="ticket-outline"
            onPress={() => router.push({ pathname: '/pay/add-funds', params: { method: 'voucher' } })}
            style={{ flex: 1 }}
          />
        </View>
      </View>

      <Section title={t('Next renewal')}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="h2" tabular>
                {fmtMoney(due)}
              </Txt>
              <Txt v="small" c="muted" tabular>
                {t('{date} · in {n} days', { date: fmtDate(renewalDate, lang), n: daysUntil(renewalDate) })}
              </Txt>
            </View>
            {short === 0 ? (
              <Badge label={t('Covered')} tone="success" icon="checkmark" />
            ) : (
              <Badge label={t('{amount} short', { amount: fmtMoney(short) })} tone="warning" />
            )}
          </View>
          <View
            style={{ height: 6, borderRadius: 3, backgroundColor: c.raised, marginTop: space.lg, overflow: 'hidden' }}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('Balance covers {pct}% of your renewal', { pct: Math.round(covered * 100) })}>
            <View style={{ width: `${covered * 100}%`, height: 6, borderRadius: 3, backgroundColor: short ? c.warning : c.success }} />
          </View>
          <Txt v="small" c="muted" style={{ marginTop: space.md }}>
            {short === 0
              ? t('Your balance covers your next renewal.')
              : settings.autoPay
                ? t('Auto-pay will charge {amount} to your card.', { amount: fmtMoney(short) })
                : t('Add {amount} before renewal to keep your service.', { amount: fmtMoney(short) })}
          </Txt>
          <Button
            small
            variant="ghost"
            label={t('View details')}
            iconRight="chevron-forward"
            onPress={() => router.push('/pay/upcoming')}
            style={{ alignSelf: 'flex-start', marginTop: space.xs, marginLeft: -space.md }}
          />
        </Card>
      </Section>

      <Section
        title={t('Recent activity')}
        action={<Button small variant="ghost" label={t('See all')} onPress={() => router.push('/pay/history')} style={{ marginRight: -space.md }} />}>
        <TxList txs={txs.slice(0, 3)} />
      </Section>

      <Section title={t('Manage')}>
        <ListCard>
          <Row
            icon="card-outline"
            title={t('Payment card')}
            subtitle={card ? `${card.brand} •••• ${card.last4} · ${t('Expires {date}', { date: card.expiry })}` : t('No card saved')}
            onPress={() => router.push('/pay/update-card')}
          />
          <Row icon="time-outline" title={t('Payment history')} onPress={() => router.push('/pay/history')} />
          <Row icon="pricetag-outline" title={t('Promo code')} value={promo?.code} onPress={() => router.push('/promo')} last />
        </ListCard>
      </Section>
    </Screen>
  );
}
