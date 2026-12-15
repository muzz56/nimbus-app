import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { TxList } from '@/components/TxList';
import { Txt } from '@/components/Txt';
import { Card, Chip } from '@/components/ui';
import { useT } from '@/i18n';
import { fmtMoney } from '@/lib/format';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

export default function History() {
  const t = useT();
  const c = useColors();
  const txs = useApp((s) => s.txs);
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');
  const list = txs.filter((x) => filter === 'all' || (filter === 'in' ? x.amount > 0 : x.amount < 0));
  const added = txs.filter((x) => x.amount > 0).reduce((s, x) => s + x.amount, 0);
  const spent = txs.filter((x) => x.amount < 0).reduce((s, x) => s - x.amount, 0);
  return (
    <Screen back title={t('Payment history')}>
      <Card style={{ flexDirection: 'row', padding: 0 }}>
        {[
          { label: t('Money in'), value: added, tone: 'success' as const },
          { label: t('Money out'), value: spent, tone: 'ink' as const },
        ].map((x, i) => (
          <View
            key={x.label}
            style={[{ flex: 1, padding: space.lg, gap: 2 }, i === 0 && { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: c.line }]}>
            <Txt v="caption" c="muted">
              {x.label}
            </Txt>
            <Txt v="h3" c={x.tone} tabular style={{ fontSize: 18, lineHeight: 24 }}>
              {fmtMoney(x.value)}
            </Txt>
          </View>
        ))}
      </Card>
      <ScrollView horizontal contentContainerStyle={{ gap: space.sm }} showsHorizontalScrollIndicator={false}>
        <Chip label={t('All')} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label={t('Money in')} selected={filter === 'in'} onPress={() => setFilter('in')} />
        <Chip label={t('Money out')} selected={filter === 'out'} onPress={() => setFilter('out')} />
      </ScrollView>
      <TxList txs={list} />
    </Screen>
  );
}
