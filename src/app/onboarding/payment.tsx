import { useState } from 'react';
import { View } from 'react-native';

import { CardFields, useCardForm } from '@/components/CardForm';
import { Screen } from '@/components/Screen';
import { Button, Checkbox, ErrorNotice, Field, Section } from '@/components/ui';
import { getSource } from '@/data';
import { ensureQuote } from '@/data/session';
import { useT } from '@/i18n';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { onlyDigits } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useAction } from '@/lib/useAction';
import { useApp } from '@/store/app';
import { space } from '@/theme';

export default function Payment() {
  const t = useT();
  const { user, sim, shipping, set, setSettings } = useApp();
  const form = useCardForm(user?.name ?? '');
  const needsShipping = sim === 'physical';
  const [ship, setShip] = useState({
    name: shipping?.name ?? user?.name ?? '',
    street: shipping?.street ?? '',
    city: shipping?.city ?? '',
    region: shipping?.region ?? '',
    postal: shipping?.postal ?? '',
  });
  const [autoPay, setAutoPay] = useState(true);
  const [touched, setTouched] = useState(false);
  const { busy, error, run } = useAction();

  const shipErr = {
    name: ship.name.trim().length < 2 ? t('Enter a name') : null,
    street: ship.street.trim().length < 4 ? t('Enter the street address') : null,
    city: ship.city.trim().length < 2 ? t('Enter the city') : null,
    region: !/^[A-Za-z]{2}$/.test(ship.region.trim()) ? t('2-letter state') : null,
    postal: !/^\d{5}$/.test(ship.postal.trim()) ? t('Use a 5-digit ZIP code') : null,
  };
  const shipValid = !needsShipping || Object.values(shipErr).every((e) => !e);

  const next = () => {
    setTouched(true);
    const ok = form.check();
    if (!ok || !shipValid) return haptic.error();
    const shipping = needsShipping ? { ...ship, region: ship.region.toUpperCase() } : null;
    run(async () => {
      const source = await getSource();
      let quoteId = (await ensureQuote()).id;
      if (shipping) quoteId = (await source.setShipping(quoteId, shipping)).id;
      // The full card number goes to the source once; the store keeps only brand and last 4.
      const { quote, card } = await source.setCard(quoteId, {
        number: form.rawNumber,
        expiry: form.fields.expiry,
        cvc: form.fields.cvc,
        holder: form.fields.holder,
      });
      set({ card, shipping, quote });
      setSettings({ autoPay });
      advance('/onboarding/review');
    });
  };

  const e = (k: keyof typeof shipErr) => (touched ? shipErr[k] : null);
  return (
    <Screen
      back
      step={{ n: 7, of: TOTAL_STEPS }}
      title={needsShipping ? t('Payment and shipping') : t('Payment')}
      subtitle={t('You won’t be charged until you place the order.')}
      footer={<Button label={error?.retryable ? t('Try again') : t('Review order')} loading={busy} onPress={next} />}>
      <ErrorNotice error={error} />
      <Section title={t('Card')}>
        <CardFields form={form} />
        <Checkbox
          checked={autoPay}
          onChange={setAutoPay}
          label={t('Top up automatically with this card when my balance is short at renewal')}
        />
      </Section>
      {needsShipping ? (
        <Section title={t('Ship my SIM to')}>
          <View style={{ gap: space.md }}>
            <Field
              label={t('Full name')}
              value={ship.name}
              onChangeText={(v) => setShip({ ...ship, name: v })}
              autoComplete="name"
              error={e('name')}
            />
            <Field
              label={t('Street address')}
              value={ship.street}
              onChangeText={(v) => setShip({ ...ship, street: v })}
              autoComplete="street-address"
              placeholder="12 Cirrus Lane, Apt 4"
              error={e('street')}
            />
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1.5 }}>
                <Field
                  label={t('City')}
                  value={ship.city}
                  onChangeText={(v) => setShip({ ...ship, city: v })}
                  placeholder="Austin"
                  error={e('city')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label={t('State')}
                  value={ship.region}
                  onChangeText={(v) => setShip({ ...ship, region: v.slice(0, 2).toUpperCase() })}
                  autoCapitalize="characters"
                  placeholder="TX"
                  error={e('region')}
                />
              </View>
            </View>
            <Field
              label={t('ZIP code')}
              value={ship.postal}
              onChangeText={(v) => setShip({ ...ship, postal: onlyDigits(v).slice(0, 5) })}
              keyboardType="number-pad"
              autoComplete="postal-code"
              placeholder="78701"
              error={e('postal')}
            />
            <Button
              small
              variant="ghost"
              label={t('Use a sample address')}
              onPress={() =>
                setShip({
                  name: ship.name || 'Alex Rivera',
                  street: '12 Cirrus Lane, Apt 4',
                  city: 'Austin',
                  region: 'TX',
                  postal: '78701',
                })
              }
            />
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}
