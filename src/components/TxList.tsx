import { View } from 'react-native';

import { useLang, useT } from '@/i18n';
import { fmtDate, fmtMoney } from '@/lib/format';
import type { Tx } from '@/store/app';
import { space, useColors } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';
import { ListCard } from './ui';

export function TxList({ txs }: { txs: Tx[] }) {
  const t = useT();
  const lang = useLang();
  const c = useColors();
  if (!txs.length) {
    return (
      <Txt c="muted" center style={{ padding: space.xl }}>
        {t('No transactions yet.')}
      </Txt>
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
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              padding: space.lg,
              borderBottomWidth: i === txs.length - 1 ? 0 : 1,
              borderBottomColor: c.line,
            }}>
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: c.raised,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name={credit ? 'arrow-down' : 'arrow-up'} size={18} c={credit ? 'ok' : 'muted'} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="small" numberOfLines={2}>
                {tx.label}
              </Txt>
              <Txt v="small" c="muted">
                {fmtDate(tx.date, lang)} · {tx.method}
              </Txt>
            </View>
            <Txt v="mono" c={credit ? 'ok' : 'ink'}>
              {credit ? '+' : '−'}
              {fmtMoney(Math.abs(tx.amount))}
            </Txt>
          </View>
        );
      })}
    </ListCard>
  );
}
