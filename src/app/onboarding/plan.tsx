import { useState } from 'react';
import { View } from 'react-native';

import { PlanCard } from '@/components/PlanCard';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui';
import { PLANS } from '@/data/catalog';
import { useT } from '@/i18n';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { useApp } from '@/store/app';
import { space } from '@/theme';

export default function PickPlan() {
  const t = useT();
  const { planId, set } = useApp();
  const [selected, setSelected] = useState(planId ?? 'breeze');
  return (
    <Screen
      back
      step={{ n: 4, of: TOTAL_STEPS }}
      title={t('Pick a plan')}
      subtitle={t('Prepaid, every 30 days. Switch any time.')}
      footer={
        <Button
          label={t('Continue')}
          onPress={() => {
            set({ planId: selected });
            advance('/onboarding/sim');
          }}
        />
      }>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('Plans')} style={{ gap: space.md }}>
        {PLANS.map((p) => (
          <PlanCard key={p.id} plan={p} selected={selected === p.id} onPress={() => setSelected(p.id)} />
        ))}
      </View>
    </Screen>
  );
}
