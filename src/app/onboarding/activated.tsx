import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { Celebration } from '@/components/Celebration';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { useT } from '@/i18n';
import { fmtPhone } from '@/lib/format';
import { useApp, usePlan } from '@/store/app';
import { space } from '@/theme';

export default function Activated() {
  const t = useT();
  const plan = usePlan();
  const { number, activate, sessionSource, set } = useApp();
  const go = () => {
    // Live API: the account was already synced. Offline demo: seed a believable account.
    if (sessionSource === 'api') set({ activated: true, resumeRoute: null, quote: null, order: null });
    else activate();
    router.replace('/subscription');
  };
  return (
    <Screen requireSignIn footer={<Button label={t('Go to my account')} iconRight="arrow-forward" onPress={go} />}>
      <Celebration label={t('You’re activated')} />
      <Animated.View entering={FadeInDown.delay(900).duration(250).reduceMotion(ReduceMotion.System)} style={{ gap: space.lg, alignItems: 'center' }}>
        <View style={{ gap: space.sm, alignItems: 'center' }}>
          <Txt v="display" center>
            {t('You’re on Nimbus!')}
          </Txt>
          <Txt c="muted" center style={{ maxWidth: 320 }}>
            {t('Your {plan} plan is active. Calls, texts and data are ready to go.', { plan: plan?.name ?? '' })}
          </Txt>
        </View>
        {number ? (
          <Card tone="brand" style={{ alignSelf: 'stretch' }}>
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Txt v="label" c="brandText">
                {t('Your number')}
              </Txt>
              <Txt v="title" tabular>
                {fmtPhone(number.value)}
              </Txt>
            </View>
          </Card>
        ) : null}
      </Animated.View>
    </Screen>
  );
}
