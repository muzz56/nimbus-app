import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { toast } from '@/components/Toast';
import { Button, Chip, ListCard } from '@/components/ui';
import { ADD_ONS, type AddOnCategory } from '@/data/catalog';
import { useT } from '@/i18n';
import { fmtMoney } from '@/lib/format';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

const ICON: Record<AddOnCategory, string> = { data: 'cellular-outline', travel: 'airplane-outline', calling: 'globe-outline' };

export default function Shop() {
  const t = useT();
  const c = useColors();
  const { cart: saved, set } = useApp();
  // Ignore ids that are no longer in the catalogue (e.g. from an older saved state).
  const cart = saved.filter((id) => ADD_ONS.some((a) => a.id === id));
  const [filter, setFilter] = useState<'all' | AddOnCategory>('all');
  const [sort, setSort] = useState<'featured' | 'price'>('featured');

  const items = ADD_ONS.filter((a) => filter === 'all' || a.category === filter).sort((a, b) => (sort === 'price' ? a.price - b.price : 0));
  const total = cart.reduce((s, id) => s + (ADD_ONS.find((a) => a.id === id)?.price ?? 0), 0);
  const toggle = (id: string) => {
    if (!cart.includes(id)) return set({ cart: [...cart, id] });
    const name = t(ADD_ONS.find((a) => a.id === id)?.name ?? '');
    const before = cart;
    set({ cart: cart.filter((x) => x !== id) });
    toast(t('Removed {name}', { name }), 'ok', { label: t('Undo'), onPress: () => set({ cart: before }) });
  };

  const filters: { value: 'all' | AddOnCategory; label: string }[] = [
    { value: 'all', label: t('All') },
    { value: 'data', label: t('Data') },
    { value: 'travel', label: t('Travel') },
    { value: 'calling', label: t('Calling') },
  ];

  return (
    <Screen
      back
      title={t('Shop add-ons')}
      subtitle={t('Add-ons last until your next renewal.')}
      footer={
        <Button
          label={
            cart.length
              ? t(cart.length === 1 ? 'Checkout · 1 item · {total}' : 'Checkout · {n} items · {total}', {
                  n: cart.length,
                  total: fmtMoney(total),
                })
              : t('Add something to check out')
          }
          icon="bag-check-outline"
          disabled={!cart.length}
          onPress={() => router.push('/sub/checkout')}
        />
      }>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: space.sm }}
        accessibilityLabel={t('Filters')}>
        {filters.map((f) => (
          <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
        ))}
        <View style={{ width: 1, backgroundColor: c.lineStrong, marginHorizontal: 4, marginVertical: 8 }} />
        <Chip
          label={sort === 'price' ? t('Price: low to high') : t('Sort: featured')}
          selected={sort === 'price'}
          onPress={() => setSort(sort === 'price' ? 'featured' : 'price')}
        />
      </ScrollView>
      <Txt v="small" c="muted" accessibilityLiveRegion="polite">
        {t('{n} add-ons', { n: items.length })}
      </Txt>
      <ListCard>
        {items.map((a, i) => {
          const inCart = cart.includes(a.id);
          return (
            <View
              key={a.id}
              style={[
                styles.item,
                i < items.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
              ]}>
              <View style={[styles.tile, { backgroundColor: inCart ? c.brand : c.raised }]}>
                <Icon name={ICON[a.category]} c={inCart ? 'onBrand' : 'ink'} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
                  <Txt v="h3" style={{ flex: 1 }}>
                    {t(a.name)}
                  </Txt>
                  <Txt v="num" style={{ fontSize: 16, lineHeight: 22, fontFamily: 'InstrumentSans_600SemiBold' }}>
                    {fmtMoney(a.price)}
                  </Txt>
                </View>
                <Txt v="small" c="muted">
                  {t(a.description)}
                </Txt>
                <Button
                  small
                  variant={inCart ? 'ghost' : 'tonal'}
                  icon={inCart ? 'checkmark' : 'add'}
                  label={inCart ? t('In cart') : t('Add')}
                  a11yLabel={`${inCart ? t('In cart') : t('Add to cart')}: ${t(a.name)}`}
                  a11yHint={inCart ? t('Removes {name} from the cart', { name: t(a.name) }) : undefined}
                  onPress={() => toggle(a.id)}
                  style={{ alignSelf: 'flex-start', marginTop: space.sm, minHeight: 40, ...(inCart ? { marginLeft: -space.md } : null) }}
                />
              </View>
            </View>
          );
        })}
      </ListCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', padding: space.lg },
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
