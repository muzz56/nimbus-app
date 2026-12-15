import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, ListCard, Row, Section } from '@/components/ui';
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
      <Card tone="raised">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="star" size={28} c="warm" />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="label" c="muted">
              {t('Points balance')}
            </Txt>
            <Txt v="display" accessibilityLabel={t('{n} points', { n: points })}>
              {points.toLocaleString()}
            </Txt>
          </View>
        </View>
        <View style={{ marginTop: space.lg, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt v="label">{t('Silver')}</Txt>
            <Txt v="label" c="warm">
              {t('Gold')}
            </Txt>
          </View>
          <View
            style={{ height: 8, borderRadius: 4, backgroundColor: c.line, overflow: 'hidden' }}
            accessibilityRole="progressbar"
            accessibilityLabel={t('{n} points to Gold', { n: Math.max(0, GOLD - points) })}
            accessibilityValue={{ min: 0, max: GOLD, now: Math.min(points, GOLD) }}>
            <View style={{ width: `${tierProgress * 100}%`, height: 8, backgroundColor: c.warm }} />
          </View>
          <Txt v="small" c="muted">
            {points >= GOLD ? t('You’re Gold. Enjoy 2× points.') : t('{n} more points to reach Gold', { n: GOLD - points })}
          </Txt>
        </View>
      </Card>

      <Section title={t('Redeem')}>
        {REWARDS.map((r) => {
          const done = redeemed.includes(r.id);
          const afford = points >= r.cost;
          return (
            <Card key={r.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: c.raised,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name={`${r.icon}-outline`} c="accent" />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt v="h3">{t(r.title)}</Txt>
                  <Txt v="small" c="muted">
                    {t(r.detail)}
                  </Txt>
                </View>
                <Button
                  small
                  variant={done ? 'secondary' : 'primary'}
                  label={done ? t('Redeemed') : t('{n} pts', { n: r.cost })}
                  a11yLabel={`${t(r.title)}: ${done ? t('Redeemed') : t('{n} points', { n: r.cost })}`}
                  a11yHint={done ? undefined : afford ? t('Redeem {title}', { title: t(r.title) }) : t('Not enough points')}
                  disabled={done || !afford}
                  onPress={() => setPicked(r)}
                />
              </View>
            </Card>
          );
        })}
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
