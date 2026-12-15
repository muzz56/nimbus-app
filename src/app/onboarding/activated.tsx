import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Celebration } from '@/components/Celebration';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { useT } from '@/i18n';
import { fmtPhone } from '@/lib/format';
import { usePlan, useApp } from '@/store/app';
import { space } from '@/theme';

export default function Activated() {
  const t = useT();
  const plan = usePlan();
  const { number, activate } = useApp();
  const go = () => {
    activate();
    router.replace('/subscription');
  };
  return (
    <Screen requireSignIn footer={<Button label={t('Go to my account')} icon="arrow-forward" onPress={go} />}>
      <Celebration label={t('You’re activated')} />
      <Animated.View entering={FadeInDown.delay(400).duration(500)} style={{ gap: space.md }}>
        <Txt v="display" center>
          {t('You’re on Nimbus!')}
        </Txt>
        <Txt c="muted" center>
          {t('Your {plan} plan is active. Calls, texts and data are ready to go.', { plan: plan?.name ?? '' })}
        </Txt>
        {number ? (
          <Card tone="accent">
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Txt v="label" c="muted">
                {t('Your number')}
              </Txt>
              <Txt v="title">{fmtPhone(number.value)}</Txt>
            </View>
          </Card>
        ) : null}
      </Animated.View>
    </Screen>
  );
}
