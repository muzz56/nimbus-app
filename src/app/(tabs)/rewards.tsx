import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Badge, Button, Card, ListCard, Row, Section } from '@/components/ui';
import { REWARDS, type Reward } from '@/data/catalog';
import { useT } from '@/i18n';
import { generic } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

const GOLD = 2000;

export default function Rewards() {
  const t = useT();
  const c = useColors();
  const { points, redeemed, usage, set, addTx } = useApp();
  const [picked, setPicked] = useState<Reward | null>(null);
  const [busy, setBusy] = useState(false);
  const tierProgress = Math.min(1, points / GOLD);

  const redeem = async () => {
    if (!picked) return;
    setBusy(true);
    await generic(700);
    set({ points: points - picked.cost, redeemed: [...redeemed, picked.id] });
    if (picked.id === 'r-data') set({ usage: { ...usage, bonusData: usage.bonusData + 2 } });
    if (picked.id === 'r-credit') addTx({ label: t('Reward: $5 credit'), amount: 5, method: t('Rewards') });
    setBusy(false);
    haptic.success();
    toast(t('Redeemed: {title}', { title: t(picked.title) }));
    setPicked(null);
  };

  return (
    <Screen tab title={t('Rewards')}>
      <View style={{ gap: space.md }}>
        <View style={{ gap: 4 }}>
          <Txt v="label" c="muted">
            {t('Points balance')}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
            <Txt v="amount" style={{ fontSize: 48, lineHeight: 52 }} accessibilityLabel={t('{n} points', { n: points })}>
              {points.toLocaleString()}
            </Txt>
            <Txt v="h3" c="muted">
              {t('pts')}
            </Txt>
          </View>
        </View>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Badge label={t('Silver')} tone="neutral" icon="star" />
            <Txt v="caption" c="muted" tabular>
              {Math.min(points, GOLD).toLocaleString()} / {GOLD.toLocaleString()}
            </Txt>
          </View>
          <View
            style={{ height: 6, borderRadius: 3, backgroundColor: c.raised, overflow: 'hidden', marginTop: space.md }}
            accessibilityRole="progressbar"
            accessibilityLabel={t('{n} points to Gold', { n: Math.max(0, GOLD - points) })}
            accessibilityValue={{ min: 0, max: GOLD, now: Math.min(points, GOLD) }}>
            <View style={{ width: `${tierProgress * 100}%`, height: 6, borderRadius: 3, backgroundColor: c.brand }} />
          </View>
          <Txt v="small" c="muted" style={{ marginTop: space.md }}>
            {points >= GOLD ? t('You’re Gold. Enjoy 2× points.') : t('{n} more points to reach Gold, where every dollar earns 2×.', { n: GOLD - points })}
          </Txt>
        </Card>
      </View>

      <Section title={t('Redeem')}>
        <ListCard>
          {REWARDS.map((r, i) => {
            const done = redeemed.includes(r.id);
            const afford = points >= r.cost;
            return (
              <View
                key={r.id}
                style={[
                  { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
                  i < REWARDS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
                ]}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={r.icon} c="ink" />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Txt v="h3">{t(r.title)}</Txt>
                  <Txt v="small" c="muted">
                    {t(r.detail)}
                  </Txt>
                </View>
                <Button
                  small
                  variant={done ? 'ghost' : 'tonal'}
                  icon={done ? 'checkmark' : undefined}
                  label={done ? t('Redeemed') : t('{n} pts', { n: r.cost })}
                  a11yLabel={`${t(r.title)}: ${done ? t('Redeemed') : t('{n} points', { n: r.cost })}`}
                  a11yHint={done ? undefined : afford ? t('Redeem {title}', { title: t(r.title) }) : t('Not enough points')}
                  disabled={done || !afford}
                  onPress={() => setPicked(r)}
                  style={{ minHeight: 40, paddingHorizontal: space.md }}
                />
              </View>
            );
          })}
        </ListCard>
      </Section>

      <Section title={t('Earn more')}>
        <ListCard>
          <Row
            icon="people-outline"
            title={t('Refer a friend')}
            subtitle={t('500 points each')}
            onPress={() => router.push('/help/referrals')}
          />
          <Row
            icon="chatbox-ellipses-outline"
            title={t('Take a 1-minute survey')}
            subtitle={t('100 points')}
            onPress={() => router.push('/help/survey')}
          />
          <Row icon="calendar-outline" title={t('Renew on time')} subtitle={t('50 points every cycle')} last />
        </ListCard>
      </Section>

      <Sheet open={!!picked} onClose={() => setPicked(null)} title={t('Redeem reward')}>
        <Txt v="h3">{picked ? t(picked.title) : ''}</Txt>
        <Txt c="muted">{picked ? t(picked.detail) : ''}</Txt>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt v="small">{t('Points after')}</Txt>
            <Txt v="h3">{picked ? (points - picked.cost).toLocaleString() : ''}</Txt>
          </View>
        </Card>
        <Button label={t('Redeem for {n} points', { n: picked?.cost ?? 0 })} loading={busy} onPress={redeem} />
      </Sheet>
    </Screen>
  );
}
