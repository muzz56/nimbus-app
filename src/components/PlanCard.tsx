import { View } from 'react-native';

import type { Plan } from '@/data/catalog';
import { useT } from '@/i18n';
import { space } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';
import { Choice } from './ui';

export function PlanCard({ plan, selected, onPress, current }: { plan: Plan; selected: boolean; onPress: () => void; current?: boolean }) {
  const t = useT();
  return (
    <Choice
      title={plan.name}
      subtitle={t(plan.tagline)}
      selected={selected}
      onPress={onPress}
      badge={current ? t('Current') : plan.popular ? t('Popular') : undefined}
      right={
        <View style={{ alignItems: 'flex-end' }}>
          <Txt v="h2">${plan.price}</Txt>
          <Txt v="small" c="muted">
            {t('/30 days')}
          </Txt>
        </View>
      }>
      <View style={{ gap: 4 }}>
        {plan.perks.map((p) => (
          <View key={p} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <Icon name="checkmark" size={16} c="ok" />
            <Txt v="small">{t(p)}</Txt>
          </View>
        ))}
      </View>
    </Choice>
  );
}
