import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DeviceCard } from '@/components/DeviceCard';
import { Ring } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Amount, Badge, Button, Card, ListCard, Notice, Row, Section, SyncNotice } from '@/components/ui';
import { planById } from '@/data/catalog';
import { refreshAccount } from '@/data/session';
import { useLang, useT } from '@/i18n';
import { daysUntil, fmtDate, fmtMoney, fmtPhone } from '@/lib/format';
import { useApp, usePlan } from '@/store/app';
import { fonts, space, useColors } from '@/theme';

const HOTSPOT: Record<string, number> = { drizzle: 5, breeze: 10, gale: 25, storm: 50 };

function greeting(hour: number) {
  if (hour < 12) return 'Good morning, {name}';
  if (hour < 18) return 'Good afternoon, {name}';
  return 'Good evening, {name}';
}

/** Pull to refresh: re-reads the live account, and always shows the spinner long enough to see. */
const pullRefresh = () => Promise.all([refreshAccount(), new Promise((r) => setTimeout(r, 600))]);

export default function Subscription() {
  const t = useT();
  const c = useColors();
  const lang = useLang();
  const plan = usePlan();
  const { user, number, balance, renewalDate, usage, addOns, promo, appliedPromos, device, pendingPlanId, settings } = useApp();
  const days = daysUntil(renewalDate);
  const totalData = plan?.dataGb ? plan.dataGb + usage.bonusData : null;
  const left = totalData ? Math.max(0, Math.round((totalData - usage.dataUsed) * 10) / 10) : null;
  const hotspotCap = HOTSPOT[plan?.id ?? 'breeze'] ?? 10;
  const pending = planById(pendingPlanId);
  const due = (pending ?? plan)?.price ?? 0;
  const short = Math.max(0, Math.round((due - balance) * 100) / 100);
  const first = user?.name.split(' ')[0] ?? '';

  return (
    <Screen tab headerTitle={t('Plan')} onRefresh={pullRefresh}>
      <SyncNotice />
      <View style={{ gap: 2 }}>
        <Txt v="small" c="muted" tabular>
          {[plan?.name, number ? fmtPhone(number.value) : null].filter(Boolean).join(' · ')}
        </Txt>
        <Txt v="title">{t(greeting(new Date().getHours()), { name: first })}</Txt>
      </View>

      <View style={{ gap: space.md }}>
        <View style={{ gap: 4 }}>
          <Txt v="label" c="muted">
            {t('Balance')}
          </Txt>
          <Amount value={balance} size={48} label={t('Balance')} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
            <Txt v="small" c="muted" tabular>
              {t('Renews {date} · in {n} days', { date: fmtDate(renewalDate, lang), n: days })}
            </Txt>
            {short > 0 ? (
              <Badge label={t('{amount} short', { amount: fmtMoney(short) })} tone={settings.autoPay ? 'neutral' : 'warning'} />
            ) : (
              <Badge label={t('Covered')} tone="success" icon="checkmark" />
            )}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button small label={t('Add funds')} icon="add" onPress={() => router.push('/pay/add-funds')} style={{ flex: 1 }} />
          <Button small variant="secondary" label={t('Add data')} icon="bag-add" onPress={() => router.push('/sub/shop')} style={{ flex: 1 }} />
        </View>
      </View>

      <Section title={t('This cycle')}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl }}>
            <Ring
              size={124}
              stroke={12}
              progress={totalData ? usage.dataUsed / totalData : Math.min(1, usage.dataUsed / 100)}
              center={left !== null ? `${left}` : '∞'}
              sub={left !== null ? t('GB left') : t('Unlimited')}
              a11y={
                totalData
                  ? t('{used} of {total} GB data used', { used: usage.dataUsed, total: totalData })
                  : t('{used} GB used, unlimited data', { used: usage.dataUsed })
              }
            />
            <View style={{ flex: 1, gap: space.lg }}>
              <Meter
                label={t('Data used')}
                value={totalData ? `${usage.dataUsed} / ${totalData} GB` : `${usage.dataUsed} GB`}
                progress={totalData ? usage.dataUsed / totalData : 0.2}
                color={c.brand}
              />
              <Meter
                label={t('Hotspot')}
                value={`${usage.hotspotUsed} / ${hotspotCap} GB`}
                progress={usage.hotspotUsed / hotspotCap}
                color={c.info}
              />
              <Meter label={t('Cycle')} value={t('{n} days left', { n: days })} progress={(30 - days) / 30} color={c.muted} />
            </View>
          </View>
          <View style={[styles.split, { borderTopColor: c.line }]}>
            <Txt v="small" c="muted">
              {t('Talk and text')}
            </Txt>
            <Txt v="small" style={{ ...fonts.semibold }}>
              {t('Unlimited')}
            </Txt>
          </View>
          {usage.bonusData ? (
            <View style={[styles.split, { borderTopColor: c.line }]}>
              <Txt v="small" c="muted">
                {t('Bonus data')}
              </Txt>
              <Txt v="small" tabular c="success" style={{ ...fonts.semibold }}>
                +{usage.bonusData} GB
              </Txt>
            </View>
          ) : null}
        </Card>
      </Section>

      {pending ? (
        <Notice
          tone="info"
          icon="swap-vertical"
          text={t('Switching to {plan} on {date}.', { plan: pending.name, date: fmtDate(renewalDate, lang) })}
        />
      ) : null}

      {device ? (
        <Section title={t('Your phone')}>
          <DeviceCard device={device} />
        </Section>
      ) : null}

      <Section title={t('Manage')}>
        <ListCard>
          <Row
            icon="options-outline"
            title={t('Manage subscription')}
            subtitle={t('Renewal, auto-renew, auto-pay')}
            onPress={() => router.push('/sub/manage')}
          />
          <Row
            icon="swap-vertical-outline"
            title={t('Change plan')}
            subtitle={plan ? `${plan.name} · ${plan.dataGb ? `${plan.dataGb} GB` : t('Unlimited')} · ${fmtMoney(plan.price)}` : ''}
            onPress={() => router.push('/sub/change-plan')}
          />
          <Row
            icon="bag-add-outline"
            title={t('Shop add-ons')}
            subtitle={t('Data, roaming and calling')}
            onPress={() => router.push('/sub/shop')}
          />
          <Row icon="pricetag-outline" title={t('Promo code')} value={promo?.code ?? appliedPromos[0]?.code} onPress={() => router.push('/promo' as Href)} last />
        </ListCard>
      </Section>

      {addOns.length ? (
        <Section title={t('Active add-ons')}>
          <ListCard>
            {addOns.map((a, i) => (
              <Row
                key={`${a.id}-${a.at}`}
                icon="checkmark-circle-outline"
                title={t(a.name)}
                subtitle={t('Added {date}', { date: fmtDate(a.at, lang) })}
                last={i === addOns.length - 1}
              />
            ))}
          </ListCard>
        </Section>
      ) : null}
    </Screen>
  );
}

function Meter({ label, value, progress, color }: { label: string; value: string; progress: number; color: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel={`${label}, ${value}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
        <Txt v="caption" c="muted">
          {label}
        </Txt>
        <Txt v="caption" tabular>
          {value}
        </Txt>
      </View>
      <View style={[styles.track, { backgroundColor: c.raised }]}>
        <View style={[styles.fill, { width: `${Math.min(100, Math.max(2, progress * 100))}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  split: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space.lg,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
});
