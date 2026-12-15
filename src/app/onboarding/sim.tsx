import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Button, Choice, ErrorNotice } from '@/components/ui';
import { getSource } from '@/data';
import { ensureQuote } from '@/data/session';
import { useT } from '@/i18n';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { useAction } from '@/lib/useAction';
import { type SimChoice, useApp } from '@/store/app';
import { space } from '@/theme';

export default function Sim() {
  const t = useT();
  const { sim, set } = useApp();
  const [choice, setChoice] = useState<SimChoice>(sim ?? 'esim');
  const { busy, error, setError, run } = useAction();

  const next = () => {
    // Linking checks the SIM number first; the link screen tells the quote.
    if (choice === 'link') {
      set({ sim: choice });
      return router.push('/onboarding/link-sim');
    }
    run(async () => {
      const source = await getSource();
      const quote = await source.selectSim((await ensureQuote()).id, choice);
      set({ sim: choice, quote, iccid: null });
      advance('/onboarding/number');
    });
  };
  const pick = (v: SimChoice) => {
    setChoice(v);
    setError(null);
  };

  return (
    <Screen
      back
      step={{ n: 5, of: TOTAL_STEPS }}
      title={t('How do you want your SIM?')}
      subtitle={t('An eSIM is the fastest way to get going.')}
      footer={<Button label={error?.retryable ? t('Try again') : t('Continue')} loading={busy} onPress={next} />}>
      <ErrorNotice error={error} />
      <View accessibilityRole="radiogroup" accessibilityLabel={t('SIM options')} style={{ gap: space.md }}>
        <Choice
          icon="qr-code-outline"
          title={t('eSIM')}
          subtitle={t('Download it to your phone in a few minutes. Free.')}
          badge={t('Fastest')}
          selected={choice === 'esim'}
          onPress={() => pick('esim')}
        />
        <Choice
          icon="mail-outline"
          title={t('Order a physical SIM')}
          subtitle={t('We ship it free in 2–3 business days.')}
          selected={choice === 'physical'}
          onPress={() => pick('physical')}
        />
        <Choice
          icon="barcode-outline"
          title={t('Link my SIM')}
          subtitle={t('Already have a Nimbus SIM card? Scan or type its number.')}
          selected={choice === 'link'}
          onPress={() => pick('link')}
        />
      </View>
    </Screen>
  );
}
