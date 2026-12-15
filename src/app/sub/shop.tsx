import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Chip } from '@/components/ui';
import { ADD_ONS, type AddOnCategory } from '@/data/catalog';
import { useT } from '@/i18n';
import { fmtMoney } from '@/lib/format';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

const ICON: Record<AddOnCategory, string> = { data: 'cellular-outline', travel: 'airplane-outline', calling: 'globe-outline' };

export default function Shop() {
  const t = useT();
  const c = useColors();
  const { cart, set } = useApp();
  const [filter, setFilter] = useState<'all' | AddOnCategory>('all');
  const [sort, setSort] = useState<'featured' | 'price'>('featured');

  const items = ADD_ONS.filter((a) => filter === 'all' || a.category === filter).sort((a, b) => (sort === 'price' ? a.price - b.price : 0));
  const total = cart.reduce((s, id) => s + (ADD_ONS.find((a) => a.id === id)?.price ?? 0), 0);
  const toggle = (id: string) => set({ cart: cart.includes(id) ? cart.filter((x) => x !== id) : [...cart, id] });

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
        <View style={{ width: 1, backgroundColor: c.line, marginHorizontal: 4 }} />
        <Chip
          label={sort === 'price' ? t('Price: low to high') : t('Sort: featured')}
          selected={sort === 'price'}
          onPress={() => setSort(sort === 'price' ? 'featured' : 'price')}
        />
      </ScrollView>
      <Txt v="small" c="muted" accessibilityLiveRegion="polite">
        {t('{n} add-ons', { n: items.length })}
      </Txt>
      {items.map((a) => {
        const inCart = cart.includes(a.id);
        return (
          <Card key={a.id} tone={inCart ? 'accent' : undefined}>
            <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: c.raised,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name={ICON[a.category]} c="accent" />
              </View>
              <View style={{ flex: 1 }}>
                <Txt v="h3">{t(a.name)}</Txt>
                <Txt v="small" c="muted">
                  {t(a.description)}
                </Txt>
              </View>
              <Txt v="h3">{fmtMoney(a.price)}</Txt>
            </View>
            <Button
              small
              variant={inCart ? 'secondary' : 'primary'}
              icon={inCart ? 'checkmark' : 'add'}
              label={inCart ? t('In cart') : t('Add to cart')}
              a11yLabel={`${inCart ? t('In cart') : t('Add to cart')}: ${t(a.name)}`}
              a11yHint={inCart ? t('Removes {name} from the cart', { name: t(a.name) }) : undefined}
              onPress={() => toggle(a.id)}
              style={{ marginTop: space.md }}
            />
          </Card>
        );
      })}
    </Screen>
  );
}
