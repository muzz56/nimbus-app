import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Screen } from '@/components/Screen';
import { TxList } from '@/components/TxList';
import { Txt } from '@/components/Txt';
import { Card, Chip } from '@/components/ui';
import { useT } from '@/i18n';
import { fmtMoney } from '@/lib/format';
import { useApp } from '@/store/app';
import { space } from '@/theme';

export default function History() {
  const t = useT();
  const txs = useApp((s) => s.txs);
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');
  const list = txs.filter((x) => filter === 'all' || (filter === 'in' ? x.amount > 0 : x.amount < 0));
  const added = txs.filter((x) => x.amount > 0).reduce((s, x) => s + x.amount, 0);
  const spent = txs.filter((x) => x.amount < 0).reduce((s, x) => s - x.amount, 0);
  return (
    <Screen back title={t('Payment history')}>
      <Card>
        <Txt v="small" c="muted">
          {t('Added {in} · Spent {out}', { in: fmtMoney(added), out: fmtMoney(spent) })}
        </Txt>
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
