import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLang, useT } from '@/i18n';
import { fmtDate, fmtMoney, fmtRelative } from '@/lib/format';
import type { Tx } from '@/store/app';
import { space, useColors } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';
import { Button, EmptyState, ListCard } from './ui';

/** Pick an icon from what the transaction was for. */
function iconFor(tx: Tx) {
  const l = tx.label.toLowerCase();
  if (tx.method === 'Plan' || l.includes('plan')) return 'repeat';
  if (l.includes('voucher')) return 'ticket';
  if (l.includes('bonus') || l.includes('reward') || l.includes('promo')) return 'gift';
  if (l.includes('gb') || l.includes('roam') || l.includes('hotspot') || l.includes('calling')) return 'bag-add';
  return tx.amount > 0 ? 'arrow-down' : 'card';
}

export function TxList({ txs: raw }: { txs: Tx[] }) {
  const txs = [...raw].sort((a, b) => b.date.localeCompare(a.date));
  const t = useT();
  const lang = useLang();
  const c = useColors();
  if (!txs.length) {
    return (
      <EmptyState
        icon="time"
        title={t('No activity yet')}
        text={t('Top-ups, renewals and add-ons will show up here.')}
        action={<Button small variant="secondary" icon="add" label={t('Add funds')} onPress={() => router.push('/pay/add-funds')} />}
      />
    );
  }
  return (
    <ListCard>
      {txs.map((tx, i) => {
        const credit = tx.amount > 0;
        return (
          <View
            key={tx.id}
            accessible
            accessibilityLabel={`${tx.label}, ${fmtDate(tx.date, lang)}, ${credit ? t('added') : t('spent')} ${fmtMoney(Math.abs(tx.amount))}`}
            style={[styles.row, i < txs.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
            <View style={[styles.tile, { backgroundColor: credit ? c.successSoft : c.raised }]}>
              <Icon name={iconFor(tx)} size={18} c={credit ? 'success' : 'ink'} />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Txt v="body" numberOfLines={1} style={{ fontFamily: 'InstrumentSans_500Medium' }}>
                {t(tx.label)}
              </Txt>
              <Txt v="small" c="subtle" numberOfLines={1}>
                {fmtRelative(tx.date, lang)} · {tx.method}
              </Txt>
            </View>
            <Txt v="num" style={{ fontSize: 16 }} c={credit ? 'success' : 'ink'}>
              {credit ? '+' : '−'}
              {fmtMoney(Math.abs(tx.amount))}
            </Txt>
          </View>
        );
      })}
    </ListCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 64 },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
