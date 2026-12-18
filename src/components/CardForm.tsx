import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { fmtCard, fmtExpiry, onlyDigits } from '@/lib/format';
import { cardBrand, expiryError, luhn, TEST_CARD } from '@/lib/validate';
import type { Card } from '@/store/app';
import { space } from '@/theme';

import { Button, Field, Notice } from './ui';

/** Card details live only in component state; the store keeps brand + last 4. */
export function useCardForm(name = '') {
  const t = useT();
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [holder, setHolder] = useState(name);
  const [zip, setZip] = useState('');
  const [touched, setTouched] = useState(false);

  const exp = expiryError(expiry);
  const errors = {
    number: !luhn(number) || onlyDigits(number).length < 15 ? t('Check the card number') : null,
    expiry: exp ? t(exp) : null,
    cvc: !/^\d{3,4}$/.test(cvc) ? t('3 or 4 digits') : null,
    holder: holder.trim().length < 2 ? t('Enter the name on the card') : null,
    zip: !/^\d{5}$/.test(zip) ? t('5-digit ZIP') : null,
  };
  const valid = Object.values(errors).every((e) => !e);

  return {
    fields: { number, expiry, cvc, holder, zip },
    set: { setNumber, setExpiry, setCvc, setHolder, setZip },
    errors,
    touched,
    valid,
    /** Marks the form as touched and returns whether it passes. */
    check: () => {
      setTouched(true);
      return valid;
    },
    fillTest: () => {
      setNumber(TEST_CARD);
      setExpiry('12/30');
      setCvc('123');
      setZip('78701');
      if (!holder) setHolder('Alex Rivera');
    },
    toCard: (): Card => ({ last4: onlyDigits(number).slice(-4), brand: cardBrand(number), name: holder.trim(), expiry }),
    rawNumber: number,
  };
}

export type CardFormState = ReturnType<typeof useCardForm>;

export function CardFields({ form }: { form: CardFormState }) {
  const t = useT();
  const { fields, set, errors, touched } = form;
  const e = (k: keyof typeof errors) => (touched ? errors[k] : null);
  return (
    <View style={{ gap: space.md }}>
      <Notice
        icon="card-outline"
        tone="brand"
        text={t('Use the test card 4242 4242 4242 4242, any future date and any CVC. Nothing is charged.')}
      />
      <Button small variant="secondary" icon="flash-outline" label={t('Fill in the test card')} onPress={form.fillTest} />
      <Field
        label={t('Card number')}
        value={fields.number}
        onChangeText={(s) => set.setNumber(fmtCard(s))}
        keyboardType="number-pad"
        autoComplete="cc-number"
        textContentType="creditCardNumber"
        placeholder="4242 4242 4242 4242"
        error={e('number')}
      />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {/* minWidth 0: a web input's intrinsic width would push the CVC field off a 375 px screen. */}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field
            label={t('Expiry')}
            value={fields.expiry}
            onChangeText={(s) => set.setExpiry(fmtExpiry(s))}
            keyboardType="number-pad"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            error={e('expiry')}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field
            label={t('CVC')}
            value={fields.cvc}
            onChangeText={(s) => set.setCvc(onlyDigits(s).slice(0, 4))}
            keyboardType="number-pad"
            autoComplete="cc-csc"
            secureTextEntry
            placeholder="123"
            error={e('cvc')}
          />
        </View>
      </View>
      <Field
        label={t('Name on card')}
        value={fields.holder}
        onChangeText={set.setHolder}
        autoComplete="cc-name"
        placeholder="Alex Rivera"
        error={e('holder')}
      />
      <Field
        label={t('Billing ZIP code')}
        value={fields.zip}
        onChangeText={(s) => set.setZip(onlyDigits(s).slice(0, 5))}
        keyboardType="number-pad"
        autoComplete="postal-code"
        placeholder="78701"
        error={e('zip')}
      />
    </View>
  );
}
