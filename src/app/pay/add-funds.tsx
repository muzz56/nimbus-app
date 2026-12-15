import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Button, Chip, Field, Notice, OrderSummary, Row, ListCard, Section, Segmented } from '@/components/ui';
import { useT } from '@/i18n';
import { ApiError, chargeCard, redeemVoucher } from '@/lib/api';
import { fmtMoney, onlyDigits } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/flow';
import { useApp } from '@/store/app';
import { space } from '@/theme';

const AMOUNTS = [10, 25, 50, 75];

export default function AddFunds() {
  const t = useT();
  const params = useLocalSearchParams<{ method?: string }>();
  const { card, balance, addTx } = useApp();
  const [method, setMethod] = useState<'card' | 'voucher'>(params.method === 'voucher' ? 'voucher' : 'card');
  const [amount, setAmount] = useState(25);
  const [custom, setCustom] = useState('');
  const [pin, setPin] = useState('');
  const [voucher, setVoucher] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const value = custom ? Number(custom) : amount;
  const customErr = custom && (value < 5 || value > 200) ? t('Enter between $5 and $200') : null;

  const payCard = async () => {
    if (customErr || !value) return haptic.error();
    setBusy(true);
    setError(null);
    try {
      await chargeCard(card?.last4 ?? '', value);
      addTx({ label: t('Added funds'), amount: value, method: card ? `${card.brand} •••• ${card.last4}` : 'Card' });
      haptic.success();
      toast(t('{amount} added to your balance', { amount: fmtMoney(value) }));
      goBack('/payment');
    } catch (e) {
      haptic.error();
      setError(e instanceof ApiError ? t(e.message) : t('Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  const checkVoucher = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await redeemVoucher(pin);
      setVoucher(r.amount);
    } catch (e) {
      haptic.error();
      setError(e instanceof ApiError ? t(e.message) : t('Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  const redeem = () => {
    if (voucher == null) return;
    addTx({ label: t('Voucher •••{last}', { last: onlyDigits(pin).slice(-4) }), amount: voucher, method: t('Voucher') });
    haptic.success();
    toast(t('{amount} added to your balance', { amount: fmtMoney(voucher) }));
    goBack('/payment');
  };

  return (
    <Screen
      back
      title={t('Add funds')}
      subtitle={t('Current balance {amount}', { amount: fmtMoney(balance) })}
      footer={
        method === 'card' ? (
          <Button
            label={t('Pay {amount}', { amount: fmtMoney(value || 0) })}
            icon="lock-closed"
            loading={busy}
            disabled={!value || !!customErr}
            onPress={payCard}
          />
        ) : voucher == null ? (
          <Button label={t('Check voucher')} loading={busy} disabled={onlyDigits(pin).length !== 16} onPress={checkVoucher} />
        ) : (
          <Button label={t('Add {amount} to balance', { amount: fmtMoney(voucher) })} onPress={redeem} />
        )
      }>
      <Segmented
        label={t('Method')}
        value={method}
        onChange={(m) => {
          setMethod(m);
          setError(null);
        }}
        options={[
          { value: 'card', label: t('Card') },
          { value: 'voucher', label: t('Voucher') },
        ]}
      />
      {method === 'card' ? (
        <>
          <Section title={t('Amount')}>
            <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
              {AMOUNTS.map((a) => (
                <Chip
                  key={a}
                  label={fmtMoney(a)}
                  selected={!custom && amount === a}
                  onPress={() => {
                    setAmount(a);
                    setCustom('');
                  }}
                />
              ))}
            </View>
            <Field
              label={t('Or enter an amount')}
              value={custom}
              onChangeText={(s) => setCustom(onlyDigits(s).slice(0, 3))}
              keyboardType="number-pad"
              placeholder="40"
              error={customErr}
            />
          </Section>
          <Section title={t('Pay with')}>
            <ListCard>
              <Row
                icon="card-outline"
                title={card ? `${card.brand} •••• ${card.last4}` : t('No card saved')}
                subtitle={t('Change card')}
                onPress={() => router.push('/pay/update-card')}
                last
              />
            </ListCard>
          </Section>
          <OrderSummary lines={[{ label: t('Add to balance'), amount: value || 0 }]} />
        </>
      ) : (
        <>
          <Field
            label={t('Voucher PIN')}
            value={pin.replace(/(\d{4})(?=\d)/g, '$1 ')}
            onChangeText={(s) => {
              setPin(onlyDigits(s).slice(0, 16));
              setVoucher(null);
            }}
            keyboardType="number-pad"
            placeholder="1111 2222 3333 4444"
            hint={t('16 digits, printed on the back of the voucher.')}
          />
          <Button small variant="ghost" label={t('Use a sample voucher')} onPress={() => setPin('1111222233334444')} />
          {voucher != null ? (
            <OrderSummary
              title={t('Voucher summary')}
              lines={[{ label: t('Voucher value'), amount: voucher }]}
              totalLabel={t('Added to your balance')}
            />
          ) : null}
        </>
      )}
      {error ? <Notice tone="danger" icon="alert-circle" text={error} /> : null}
    </Screen>
  );
}
