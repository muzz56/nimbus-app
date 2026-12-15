import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Button, Choice } from '@/components/ui';
import { useT } from '@/i18n';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { type SimChoice, useApp } from '@/store/app';
import { space } from '@/theme';

export default function Sim() {
  const t = useT();
  const { sim, set } = useApp();
  const [choice, setChoice] = useState<SimChoice>(sim ?? 'esim');

  const next = () => {
    set({ sim: choice });
    if (choice === 'link') router.push('/onboarding/link-sim');
    else advance('/onboarding/number');
  };

  return (
    <Screen
      back
      step={{ n: 5, of: TOTAL_STEPS }}
      title={t('How do you want your SIM?')}
      subtitle={t('An eSIM is the fastest way to get going.')}
      footer={<Button label={t('Continue')} onPress={next} />}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('SIM options')} style={{ gap: space.md }}>
        <Choice
          icon="qr-code-outline"
          title={t('eSIM')}
          subtitle={t('Download it to your phone in a few minutes. Free.')}
          badge={t('Fastest')}
          selected={choice === 'esim'}
          onPress={() => setChoice('esim')}
        />
        <Choice
          icon="mail-outline"
          title={t('Order a physical SIM')}
          subtitle={t('We ship it free in 2–3 business days.')}
          selected={choice === 'physical'}
          onPress={() => setChoice('physical')}
        />
        <Choice
          icon="barcode-outline"
          title={t('Link my SIM')}
          subtitle={t('Already have a Nimbus SIM card? Scan or type its number.')}
          selected={choice === 'link'}
          onPress={() => setChoice('link')}
        />
      </View>
    </Screen>
  );
}
