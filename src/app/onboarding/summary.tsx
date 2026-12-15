import { router } from 'expo-router';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Notice, OrderSummary } from '@/components/ui';
import { useT } from '@/i18n';
import { fmtPhone } from '@/lib/format';
import { useOrderLines } from '@/lib/useOrderLines';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

export default function Summary() {
  const t = useT();
  const c = useColors();
  const { orderId, order, sim, number, user, set } = useApp();
  const orderNumber = order?.number ?? orderId ?? '';
  const lines = useOrderLines();

  const next = () => {
    set({ resumeRoute: '/onboarding/esim' });
    router.replace('/onboarding/esim');
  };

  return (
    <Screen
      requireSignIn
      footer={
        <Button
          label={sim === 'esim' ? t('Install my eSIM') : sim === 'physical' ? t('Track my SIM') : t('Activate my SIM')}
          icon={sim === 'esim' ? 'download-outline' : sim === 'physical' ? 'truck' : 'flash-outline'}
          onPress={next}
        />
      }>
      <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.lg }}>
        <View
          style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            backgroundColor: c.surface,
            borderColor: c.success,
            borderWidth: 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="bag-check-outline" size={40} c="success" />
        </View>
        <Txt v="title" center>
          {t('Order placed')}
        </Txt>
        <Txt c="muted" center>
          {t('Thanks, {name}. A receipt is on its way to {email}.', { name: user?.name.split(' ')[0] ?? '', email: user?.email ?? '' })}
        </Txt>
        <Txt v="num" c="brandText" accessibilityLabel={t('Order number {id}', { id: orderNumber })}>
          {orderNumber}
        </Txt>
      </View>
      <OrderSummary lines={lines} totalLabel={t('Paid')} />
      <Card>
        <Txt v="h3">{t('What happens next')}</Txt>
        <View style={{ gap: space.sm, marginTop: space.sm }}>
          {(sim === 'esim'
            ? [t('Install your eSIM on this phone (Wi-Fi on).'), t('We check it’s connected.'), t('Your number goes live.')]
            : sim === 'physical'
              ? [
                  t('Your SIM ships today and arrives in 2–3 business days.'),
                  t('Pop it in and come back here.'),
                  t('Your number goes live.'),
                ]
              : [t('Put the linked SIM in your phone.'), t('We check it’s connected.'), t('Your number goes live.')]
          ).map((s, i) => (
            <View key={s} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: c.raised,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Txt v="label">{i + 1}</Txt>
              </View>
              <Txt v="small" style={{ flex: 1 }}>
                {s}
              </Txt>
            </View>
          ))}
        </View>
      </Card>
      {number?.mode === 'port' ? (
        <Notice text={t('Transfer of {n} starts once your SIM is active.', { n: fmtPhone(number.value) })} />
      ) : null}
      {sim === 'physical' ? (
        <Notice tone="brand" icon="bulb-outline" text={t('Demo: shipping is sped up, so your SIM “arrives” in under a minute.')} />
      ) : null}
    </Screen>
  );
}
