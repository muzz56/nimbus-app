import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { SwipeRow } from '@/components/SwipeRow';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Choice, ListCard, Notice, OrderSummary, Section } from '@/components/ui';
import { ADD_ONS } from '@/data/catalog';
import { useT } from '@/i18n';
import { ApiError, chargeCard } from '@/lib/api';
import { fmtMoney } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { space } from '@/theme';

export default function Checkout() {
  const t = useT();
  const { cart, balance, card, promo, usage, addOns, set, addTx } = useApp();
  const items = cart.map((id) => ADD_ONS.find((a) => a.id === id)).filter((a) => !!a);
  const subtotal = items.reduce((s, a) => s + a.price, 0);
  const discount = promo?.code === 'SKYHIGH' ? Math.round(subtotal * 0.2 * 100) / 100 : 0;
  const total = subtotal - discount;
  const [method, setMethod] = useState<'balance' | 'card'>(balance >= total ? 'balance' : 'card');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = (id: string, name: string) => {
    const before = cart;
    set({ cart: cart.filter((x) => x !== id) });
    toast(t('Removed {name}', { name }), 'ok', { label: t('Undo'), onPress: () => set({ cart: before }) });
  };

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      if (method === 'card') await chargeCard(card?.last4 ?? '', total);
      else await new Promise((r) => setTimeout(r, 700));
      if (method === 'card') addTx({ label: t('Card payment'), amount: total, method: card ? `${card.brand} •••• ${card.last4}` : 'Card' });
      addTx({ label: t('Add-ons: {names}', { names: items.map((a) => t(a.name)).join(', ') }), amount: -total, method: t('Balance') });
      const now = new Date().toISOString();
      set({
        cart: [],
        addOns: [...items.map((a) => ({ id: a.id, name: a.name, at: now })), ...addOns],
        usage: { ...usage, bonusData: usage.bonusData + items.reduce((s, a) => s + (a.dataGb ?? 0), 0) },
        promo: discount ? null : promo,
      });
      haptic.success();
      toast(t('Add-ons are active'));
      router.dismissTo('/subscription');
    } catch (e) {
      haptic.error();
      setError(e instanceof ApiError ? t(e.message) : t('Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  if (!items.length) {
    return (
      <Screen back title={t('Checkout')}>
        <Txt c="muted">{t('Your cart is empty.')}</Txt>
        <Button label={t('Shop add-ons')} onPress={() => router.replace('/sub/shop')} />
      </Screen>
    );
  }

  return (
    <Screen
      back
      title={t('Checkout')}
      footer={<Button label={t('Pay {total}', { total: fmtMoney(total) })} icon="lock-closed" loading={busy} onPress={pay} />}>
      <Section title={t('In your cart')}>
        <ListCard>
          {items.map((a, i) => (
            <SwipeRow
              key={a.id}
              last={i === items.length - 1}
              actionLabel={t('Remove')}
              actionA11yLabel={t('Remove {name}', { name: t(a.name) })}
              onAction={() => remove(a.id, t(a.name))}>
              <View style={{ flex: 1 }}>
                <Txt v="h3">{t(a.name)}</Txt>
              </View>
              <Txt v="num">{fmtMoney(a.price)}</Txt>
            </SwipeRow>
          ))}
        </ListCard>
        <Txt v="caption" c="subtle" style={{ paddingHorizontal: space.xs }}>
          {t('Swipe an item left to remove it.')}
        </Txt>
      </Section>
      <OrderSummary
        lines={[
          ...items.map((a) => ({ label: t(a.name), amount: a.price })),
          ...(discount ? [{ label: t('Promo SKYHIGH (20% off add-ons)'), amount: -discount }] : []),
        ]}
      />
      {!promo ? (
        <Button small variant="ghost" icon="pricetag-outline" label={t('Have a promo code?')} onPress={() => router.push('/promo')} />
      ) : promo.code !== 'SKYHIGH' ? (
        <Notice text={t('Promo {code} doesn’t apply to add-ons.', { code: promo.code })} />
      ) : null}
      <Section title={t('Pay with')}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t('Pay with')} style={{ gap: space.sm }}>
          <Choice
            icon="wallet-outline"
            title={t('Account balance')}
            subtitle={
              balance >= total
                ? t('{amount} available', { amount: fmtMoney(balance) })
                : t('Not enough balance ({amount})', { amount: fmtMoney(balance) })
            }
            selected={method === 'balance'}
            onPress={() => (balance >= total ? setMethod('balance') : toast(t('Not enough balance. Add funds or pay by card.'), 'bad'))}
          />
          <Choice
            icon="card-outline"
            title={card ? `${card.brand} •••• ${card.last4}` : t('Card')}
            subtitle={t('Charged now')}
            selected={method === 'card'}
            onPress={() => setMethod('card')}
          />
        </View>
      </Section>
      {error ? <Notice tone="danger" icon="alert-circle" text={error} /> : null}
    </Screen>
  );
}
