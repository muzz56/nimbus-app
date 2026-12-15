import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Checkbox, Choice, Field, Notice, Section } from '@/components/ui';
import { CARRIERS, LANDLINE_PROVIDERS } from '@/data/catalog';
import { useT } from '@/i18n';
import { getSource, useDataSource } from '@/data';
import { holdPortPin } from '@/data/session';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { fmtPhone, onlyDigits } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { toSourceError } from '@/lib/useAction';
import { phoneError } from '@/lib/validate';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

type Kind = 'mobile' | 'landline';

/**
 * Number transfer. Mobile: number → provider + account + PIN → holder → confirm.
 * Landline: number → provider + account → service address → confirm.
 */
export default function Port() {
  const t = useT();
  const { kind: rawKind } = useLocalSearchParams<{ kind?: string }>();
  const kind: Kind = rawKind === 'landline' ? 'landline' : 'mobile';
  const set = useApp((s) => s.set);
  const user = useApp((s) => s.user);
  // The API needs a PIN for every transfer, so live mode asks for one on landlines too.
  const live = useDataSource((s) => s.kind === 'api');
  const needsPin = kind === 'mobile' || live;

  const [sub, setSub] = useState(0);
  const [number, setNumber] = useState('');
  const [numErr, setNumErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  const [account, setAccount] = useState('');
  const [pin, setPin] = useState('');
  const [holder, setHolder] = useState(user?.name ?? '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postal, setPostal] = useState('');
  const [authorised, setAuthorised] = useState(false);
  const [touched, setTouched] = useState(false);

  const steps =
    kind === 'mobile'
      ? [t('Your number'), t('Current provider'), t('Account holder'), t('Confirm')]
      : [t('Your number'), t('Current provider'), t('Service address'), t('Confirm')];

  const fail = () => {
    setTouched(true);
    haptic.error();
  };
  const nextSub = () => {
    setTouched(false);
    setSub((s) => s + 1);
  };

  const validateNumber = async () => {
    const e = phoneError(number);
    if (e) {
      setNumErr(t(e));
      return haptic.error();
    }
    setNumErr(null);
    setChecking(true);
    try {
      const source = await getSource();
      await source.checkPortEligibility(number, kind);
      haptic.success();
      nextSub();
    } catch (err) {
      haptic.error();
      setNumErr(t(toSourceError(err).message));
    } finally {
      setChecking(false);
    }
  };

  const accountErr = onlyDigits(account).length < 6 ? t('Account numbers have at least 6 digits') : null;
  const pinErr = needsPin && !/^\d{4,6}$/.test(pin) ? t('Transfer PINs have 4 to 6 digits') : null;
  const holderErr = holder.trim().length < 2 ? t('Enter the name on the account') : null;
  const addrErr = {
    street: street.trim().length < 4 ? t('Enter the street address') : null,
    city: city.trim().length < 2 ? t('Enter the city') : null,
    postal: !/^\d{5}$/.test(postal.trim()) ? t('Use a 5-digit ZIP code') : null,
  };

  const onNext = () => {
    if (sub === 0) return validateNumber();
    if (sub === 1) {
      if (!provider || accountErr || pinErr) return fail();
      return nextSub();
    }
    if (sub === 2) {
      if (kind === 'mobile' ? holderErr : addrErr.street || addrErr.city || addrErr.postal || holderErr) return fail();
      return nextSub();
    }
    if (!authorised) return fail();
    // The PIN stays in memory until the transfer is submitted; it is never saved.
    if (pin) holdPortPin(pin);
    set({
      number: { mode: 'port', kind, value: onlyDigits(number), provider: provider ?? '', account: onlyDigits(account), holder: holder.trim() },
    });
    advance('/onboarding/payment');
  };

  return (
    <Screen
      back={sub > 0 ? () => setSub(sub - 1) : true}
      step={{ n: 6, of: TOTAL_STEPS }}
      title={kind === 'mobile' ? t('Transfer your mobile number') : t('Transfer your home phone number')}
      subtitle={`${sub + 1}/${steps.length} · ${steps[sub]}`}
      footer={<Button label={sub === steps.length - 1 ? t('Confirm transfer') : t('Continue')} loading={checking} onPress={onNext} />}>
      <View style={{ flexDirection: 'row', gap: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {steps.map((s, i) => (
          <StepPip key={s} on={i <= sub} />
        ))}
      </View>

      {sub === 0 ? (
        <>
          <Field
            label={kind === 'mobile' ? t('Mobile number to transfer') : t('Home phone number to transfer')}
            value={fmtPhone(number)}
            onChangeText={(s) => {
              setNumber(onlyDigits(s).slice(0, 10));
              setNumErr(null);
            }}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="(415) 555-0134"
            error={numErr}
            hint={t('We check it can be transferred before you continue.')}
            onSubmitEditing={validateNumber}
          />
          <Notice tone="brand" icon="bulb-outline" text={t('Demo: numbers ending in 0000 are not eligible, so you can see the error.')} />
        </>
      ) : null}

      {sub === 1 ? (
        <>
          <Section title={t('Who provides it today?')}>
            <View accessibilityRole="radiogroup" accessibilityLabel={t('Current provider')} style={{ gap: space.sm }}>
              {(kind === 'mobile' ? CARRIERS : LANDLINE_PROVIDERS).map((p) => (
                <Choice key={p} title={p === 'Other' ? t('Other') : p} selected={provider === p} onPress={() => setProvider(p)} />
              ))}
            </View>
            {touched && !provider ? (
              <Txt v="small" c="danger" role="alert">
                {t('Choose your current provider')}
              </Txt>
            ) : null}
          </Section>
          <Field
            label={t('Account number with them')}
            value={account}
            onChangeText={(s) => setAccount(onlyDigits(s).slice(0, 14))}
            keyboardType="number-pad"
            placeholder="123456789"
            hint={t('It’s on your bill or in their app.')}
            error={touched ? accountErr : null}
          />
          {needsPin ? (
            <Field
              label={kind === 'mobile' ? t('Transfer PIN') : t('Account PIN')}
              value={pin}
              onChangeText={(s) => setPin(onlyDigits(s).slice(0, 6))}
              keyboardType="number-pad"
              secureTextEntry
              placeholder="••••"
              hint={kind === 'mobile' ? t('Ask your current provider for a number transfer PIN.') : t('Your home phone provider can give you one: 4 to 6 digits.')}
              error={touched ? pinErr : null}
            />
          ) : null}
        </>
      ) : null}

      {sub === 2 ? (
        <>
          <Field
            label={t('Name on the account')}
            value={holder}
            onChangeText={setHolder}
            autoComplete="name"
            error={touched ? holderErr : null}
          />
          {kind === 'landline' ? (
            <>
              <Field
                label={t('Service address')}
                value={street}
                onChangeText={setStreet}
                autoComplete="street-address"
                placeholder="12 Cirrus Lane"
                error={touched ? addrErr.street : null}
              />
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <View style={{ flex: 1.4 }}>
                  <Field label={t('City')} value={city} onChangeText={setCity} placeholder="Austin" error={touched ? addrErr.city : null} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label={t('ZIP code')}
                    value={postal}
                    onChangeText={(s) => setPostal(onlyDigits(s).slice(0, 5))}
                    keyboardType="number-pad"
                    placeholder="78701"
                    error={touched ? addrErr.postal : null}
                  />
                </View>
              </View>
              <Notice text={t('Landline transfers need the address where the line is installed.')} />
            </>
          ) : (
            <Notice text={t('This must match the name your current provider has on file.')} />
          )}
        </>
      ) : null}

      {sub === 3 ? (
        <>
          <Card>
            {[
              [t('Number'), fmtPhone(number)],
              [t('Type'), kind === 'mobile' ? t('Mobile') : t('Landline')],
              [t('From'), provider ?? ''],
              [t('Account'), `•••${onlyDigits(account).slice(-3)}`],
              [t('Account holder'), holder],
              ...(kind === 'landline' ? [[t('Service address'), `${street}, ${city} ${postal}`]] : []),
              [t('Estimated time'), kind === 'mobile' ? t('About 15 minutes') : t('1–3 business days')],
            ].map(([k, v]) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, gap: space.md }}>
                <Txt v="small" c="muted">
                  {k}
                </Txt>
                <Txt v="small" style={{ flexShrink: 1, textAlign: 'right' }}>
                  {v}
                </Txt>
              </View>
            ))}
          </Card>
          <Checkbox
            checked={authorised}
            onChange={setAuthorised}
            label={t('I authorise Nimbus to transfer this number and I am the account holder or have their permission.')}
          />
          {touched && !authorised ? (
            <Txt v="small" c="danger" role="alert">
              {t('Please confirm to continue')}
            </Txt>
          ) : null}
          {kind === 'landline' ? (
            <Notice tone="info" text={t('You’ll get a temporary Nimbus number until the transfer finishes.')} />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function StepPip({ on }: { on: boolean }) {
  const c = useColors();
  return <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: on ? c.ink : c.raised }} />;
}
