import { type Href, router } from 'expo-router';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { Ring } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Badge, Button, Card, ListCard, Row, Section } from '@/components/ui';
import { planById } from '@/data/catalog';
import { useLang, useT } from '@/i18n';
import { daysUntil, fmtDate, fmtMoney, fmtPhone } from '@/lib/format';
import { usePlan, useApp } from '@/store/app';
import { space } from '@/theme';

const HOTSPOT: Record<string, number> = { drizzle: 5, breeze: 10, gale: 25, storm: 50 };

export default function Subscription() {
  const t = useT();
  const lang = useLang();
  const plan = usePlan();
  const { user, number, balance, renewalDate, usage, addOns, promo, pendingPlanId } = useApp();
  const days = daysUntil(renewalDate);
  const totalData = plan?.dataGb ? plan.dataGb + usage.bonusData : null;
  const hotspotCap = HOTSPOT[plan?.id ?? 'breeze'] ?? 10;
  const pending = planById(pendingPlanId);

  return (
    <Screen tab headerRight={<Logo size={36} />}>
      <View style={{ gap: 4 }}>
        <Txt v="title">{t('Hi {name}', { name: user?.name.split(' ')[0] ?? '' })}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
          <Txt c="muted">{number ? fmtPhone(number.value) : ''}</Txt>
          <Badge label={`${plan?.name ?? ''} · ${fmtMoney(plan?.price ?? 0)}`} tone="accent" />
        </View>
      </View>

      <Card tone="raised">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }}>
          <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 170 }}>
            <Txt v="label" c="muted">
              {t('Balance')}
            </Txt>
            <Txt v="display">{fmtMoney(balance)}</Txt>
            <Txt v="small" c="muted">
              {t('Renews {date} · in {n} days', { date: fmtDate(renewalDate, lang), n: days })}
            </Txt>
          </View>
          <Button small label={t('Add funds')} icon="add" onPress={() => router.push('/pay/add-funds')} />
        </View>
      </Card>

      <Section title={t('Usage this cycle')}>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
            <Ring
              progress={totalData ? usage.dataUsed / totalData : Math.min(1, usage.dataUsed / 100)}
              center={`${usage.dataUsed}`}
              caption={totalData ? t('of {n} GB data', { n: totalData }) : t('GB · unlimited')}
              a11y={
                totalData
                  ? t('{used} of {total} GB data used', { used: usage.dataUsed, total: totalData })
                  : t('{used} GB used, unlimited data', { used: usage.dataUsed })
              }
            />
            <Ring
              progress={usage.hotspotUsed / hotspotCap}
              color="sky"
              delay={150}
              center={`${usage.hotspotUsed}`}
              caption={t('of {n} GB hotspot', { n: hotspotCap })}
              a11y={t('{used} of {total} GB hotspot used', { used: usage.hotspotUsed, total: hotspotCap })}
            />
            <Ring
              progress={(30 - days) / 30}
              color="warm"
              delay={300}
              center={`${days}`}
              caption={t('days left')}
              a11y={t('{n} days left in this cycle', { n: days })}
            />
          </View>
          <View style={{ marginTop: space.lg, gap: 2 }}>
            {[
              ['call-outline', t('Talk'), t('Unlimited')],
              ['chatbubble-outline', t('Text'), t('Unlimited')],
              [
                'cellular-outline',
                t('Data'),
                totalData ? t('{left} GB left', { left: Math.max(0, Math.round((totalData - usage.dataUsed) * 10) / 10) }) : t('Unlimited'),
              ],
              ...(usage.bonusData ? [['add-circle-outline', t('Bonus data'), `+${usage.bonusData} GB`]] : []),
            ].map(([icon, k, v]) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6 }}>
                <Icon name={icon} size={18} c="muted" />
                <Txt v="small" style={{ flex: 1 }}>
                  {k}
                </Txt>
                <Txt v="small" c="muted">
                  {v}
                </Txt>
              </View>
            ))}
          </View>
        </Card>
      </Section>

      {pending ? (
        <Card tone="accent">
          <Txt v="small">{t('Switching to {plan} on {date}.', { plan: pending.name, date: fmtDate(renewalDate, lang) })}</Txt>
        </Card>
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
            subtitle={plan ? `${plan.name} · ${plan.dataGb ? `${plan.dataGb} GB` : t('Unlimited')}` : ''}
            onPress={() => router.push('/sub/change-plan')}
          />
          <Row
            icon="bag-add-outline"
            title={t('Shop add-ons')}
            subtitle={t('Data, roaming and calling')}
            onPress={() => router.push('/sub/shop')}
          />
          <Row icon="pricetag-outline" title={t('Promo code')} value={promo?.code} onPress={() => router.push('/promo' as Href)} last />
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
