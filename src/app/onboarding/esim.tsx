import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Notice } from '@/components/ui';
import { useT } from '@/i18n';
import { checkEsimStatus } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { radius, space, useColors } from '@/theme';

type Phase = 'intro' | 'installing' | 'check' | 'checking' | 'pending';

/** eSIM install (or physical SIM check) with a status poll that needs one retry. */
export default function EsimInstall() {
  const t = useT();
  const c = useColors();
  const sim = useApp((s) => s.sim);
  const isEsim = sim === 'esim' || sim === null;
  const [phase, setPhase] = useState<Phase>(isEsim ? 'intro' : 'check');
  const progress = useSharedValue(0);
  const first = useRef(true);

  const bar = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const install = () => {
    setPhase('installing');
    progress.value = withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) });
  };

  useEffect(() => {
    if (phase !== 'installing') return;
    const id = setTimeout(() => {
      haptic.light();
      setPhase('check');
    }, 2700);
    return () => clearTimeout(id);
  }, [phase]);

  const check = async () => {
    setPhase('checking');
    const status = await checkEsimStatus(first.current);
    first.current = false;
    if (status === 'activated') {
      haptic.success();
      router.replace('/onboarding/activated');
    } else {
      haptic.error();
      setPhase('pending');
    }
  };

  return (
    <Screen
      requireSignIn
      title={isEsim ? t('Install your eSIM') : t('Activate your SIM')}
      subtitle={isEsim ? t('Stay on Wi-Fi and keep the app open.') : t('Put the SIM in your phone and restart it.')}
      footer={
        phase === 'intro' ? (
          <Button label={t('Install eSIM')} icon="download-outline" onPress={install} />
        ) : phase === 'installing' ? (
          <Button label={t('Installing…')} loading />
        ) : (
          <Button
            label={phase === 'pending' ? t('Check again') : t('Check status')}
            icon="refresh"
            loading={phase === 'checking'}
            onPress={check}
          />
        )
      }>
      <Card>
        <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.lg }}>
          <View
            style={{
              width: 110,
              height: 110,
              borderRadius: radius.xl,
              backgroundColor: c.raised,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name={isEsim ? 'cloud-download-outline' : 'hardware-chip-outline'}
              size={56}
              c={phase === 'pending' ? 'warning' : 'accent'}
            />
          </View>
          <Txt v="h2" center accessibilityLiveRegion="polite">
            {phase === 'intro'
              ? t('Ready to install')
              : phase === 'installing'
                ? t('Downloading your eSIM profile…')
                : phase === 'checking'
                  ? t('Checking with the network…')
                  : phase === 'pending'
                    ? t('Not installed yet')
                    : isEsim
                      ? t('eSIM downloaded')
                      : t('Waiting for your SIM')}
          </Txt>
          {phase === 'installing' || phase === 'check' || phase === 'checking' ? (
            <View
              style={{ alignSelf: 'stretch', height: 8, borderRadius: 4, backgroundColor: c.line, overflow: 'hidden' }}
              accessibilityRole="progressbar"
              accessibilityLabel={t('Install progress')}>
              <Animated.View
                style={[
                  { height: 8, borderRadius: 4, backgroundColor: phase === 'installing' ? c.accent : c.success },
                  isEsim ? bar : { width: '100%' },
                ]}
              />
            </View>
          ) : null}
        </View>
      </Card>

      {phase === 'pending' ? (
        <Notice
          tone="warning"
          icon="time-outline"
          text={t('Your phone hasn’t connected to Nimbus yet. This can take a minute. Check that Airplane mode is off, then check again.')}
        />
      ) : null}

      {phase === 'intro' ? (
        <Card>
          <Txt v="h3">{t('Before you start')}</Txt>
          {[t('Connect to Wi-Fi'), t('Keep your old SIM in until you’re done'), t('Don’t delete the eSIM once installed')].map((s) => (
            <View key={s} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', marginTop: space.sm }}>
              <Icon name="checkmark-circle-outline" size={20} c="success" />
              <Txt v="small">{s}</Txt>
            </View>
          ))}
        </Card>
      ) : null}
      {phase === 'check' ? (
        <Notice
          tone="brand"
          icon="bulb-outline"
          text={t('Demo: the first status check says “not installed yet”; the retry activates you.')}
        />
      ) : null}
    </Screen>
  );
}
