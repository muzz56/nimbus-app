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
          <Txt v="h2" style={{ fontSize: 24, lineHeight: 28 }}>
            ${plan.price}
          </Txt>
          <Txt v="caption" c="subtle">
            {t('/30 days')}
          </Txt>
        </View>
      }>
      <View style={{ gap: 6, paddingLeft: 2 }}>
        {plan.perks.map((p) => (
          <View key={p} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <Icon name="checkmark" size={15} c={selected ? 'success' : 'muted'} stroke={2.5} />
            <Txt v="small" c={selected ? 'ink' : 'muted'}>
              {t(p)}
            </Txt>
          </View>
        ))}
      </View>
    </Choice>
  );
}
