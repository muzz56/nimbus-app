import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PlanCard } from '@/components/PlanCard';
import { Screen } from '@/components/Screen';
import { Button, Notice } from '@/components/ui';
import { PLANS } from '@/data/catalog';
import { getSource, SourceError } from '@/data';
import { syncAccount } from '@/data/session';
import { useT } from '@/i18n';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { space } from '@/theme';

export default function PickPlan() {
  const t = useT();
  const { planId, set } = useApp();
  const [selected, setSelected] = useState(planId ?? 'breeze');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SourceError | null>(null);

  const next = async () => {
    setBusy(true);
    setError(null);
    try {
      const source = await getSource();
      // A new plan means a new quote, and a new order attempt.
      const quote = await source.startActivation(selected);
      set({ planId: selected, quote, submitKey: null });
      advance('/onboarding/sim');
    } catch (e) {
      haptic.error();
      setError(e instanceof SourceError ? e : new SourceError('unknown', 'Something went wrong. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const toAccount = async () => {
    setBusy(true);
    try {
      if (await syncAccount()) router.replace('/subscription');
    } catch (e) {
      setError(e instanceof SourceError ? e : new SourceError('unknown', 'Something went wrong. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const ineligible = error?.kind === 'not_eligible';
  return (
    <Screen
      back
      step={{ n: 4, of: TOTAL_STEPS }}
      title={t('Pick a plan')}
      subtitle={t('Prepaid, every 30 days. Switch any time.')}
      footer={
        ineligible ? (
          <Button label={t('Go to my account')} iconRight="arrow-forward" loading={busy} onPress={toAccount} />
        ) : (
          <Button label={error ? t('Try again') : t('Continue')} icon={error ? 'refresh' : undefined} loading={busy} onPress={next} />
        )
      }>
      {error ? <Notice tone={ineligible ? 'info' : 'danger'} icon={ineligible ? undefined : 'alert-circle'} text={t(error.message)} /> : null}
      <View accessibilityRole="radiogroup" accessibilityLabel={t('Plans')} style={{ gap: space.md }}>
        {PLANS.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            selected={selected === p.id}
            onPress={() => {
              setSelected(p.id);
              if (!ineligible) setError(null);
            }}
          />
        ))}
      </View>
    </Screen>
  );
}
