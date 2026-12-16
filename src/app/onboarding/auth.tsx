import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Checkbox, Chip, Field, Notice, Segmented } from '@/components/ui';
import { getSource, SourceError, useDataSource } from '@/data';
import { holdSignInCode } from '@/data/session';
import { useT } from '@/i18n';
import { TOTAL_STEPS } from '@/lib/flow';
import { haptic } from '@/lib/haptics';
import { isEmail } from '@/lib/validate';
import { useApp } from '@/store/app';
import { space } from '@/theme';

/** Seeded customers on the live API (see the DemoUsers query). */
const DEMO_ACCOUNTS = [
  { email: 'alex@nimbus.example', label: 'Alex · active line' },
  { email: 'sam@nimbus.example', label: 'Sam · payment due' },
  { email: 'jo@nimbus.example', label: 'Jo · new customer' },
];

export default function Auth() {
  const t = useT();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { set, user, smsConsent } = useApp();
  const live = useDataSource((s) => s.kind === 'api');
  const [mode, setMode] = useState<'create' | 'signin'>(params.mode === 'signin' ? 'signin' : 'create');
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [texts, setTexts] = useState(smsConsent);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors = {
    name: mode === 'create' && name.trim().length < 2 ? t('Enter your name') : null,
    email: !isEmail(email) ? t('Enter a valid email') : null,
  };
  const valid = !errors.name && !errors.email;

  const submit = async () => {
    setTouched(true);
    setError(null);
    if (!valid) return haptic.error();
    setBusy(true);
    try {
      const source = await getSource();
      const res = await source.requestSignInCode(email);
      holdSignInCode(res.demoCode);
      set({ user: { name: mode === 'create' ? name.trim() : '', email: email.trim() }, smsConsent: texts });
      router.push({ pathname: '/onboarding/otp', params: { mode } });
    } catch (e) {
      haptic.error();
      setError(e instanceof SourceError ? t(e.message) : t('Something went wrong. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      back={() => router.replace('/welcome')}
      step={{ n: 1, of: TOTAL_STEPS }}
      title={mode === 'create' ? t('Create your account') : t('Welcome back')}
      subtitle={mode === 'create' ? t('It takes about a minute. No password needed.') : t('We’ll email you a code to sign in.')}
      footer={<Button label={t('Email me a code')} icon="mail-outline" loading={busy} onPress={submit} />}>
      <Segmented
        label={t('Account')}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setTouched(false);
          setError(null);
        }}
        options={[
          { value: 'create', label: t('Create account') },
          { value: 'signin', label: t('Sign in') },
        ]}
      />
      {mode === 'create' ? (
        <Field
          label={t('Full name')}
          value={name}
          onChangeText={setName}
          autoComplete="name"
          textContentType="name"
          placeholder="Alex Rivera"
          error={touched ? errors.name : null}
        />
      ) : null}
      <Field
        label={t('Email')}
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setError(null);
        }}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="alex@example.com"
        error={touched ? errors.email : null}
        onSubmitEditing={submit}
      />
      {mode === 'create' ? (
        <Checkbox checked={texts} onChange={setTexts} label={t('Text me account alerts, like a low balance before renewal. Optional.')} />
      ) : null}
      {mode === 'signin' && live ? (
        <View style={{ gap: space.sm }}>
          <Txt v="label" c="muted">
            {t('Try a demo account')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {DEMO_ACCOUNTS.map((a) => (
              <Chip key={a.email} label={t(a.label)} selected={email.trim() === a.email} onPress={() => setEmail(a.email)} />
            ))}
          </View>
        </View>
      ) : null}
      {error ? <Notice tone="danger" icon="alert-circle" text={error} /> : null}
      <Notice
        text={
          live
            ? t('Demo: codes are shown on the next screen instead of emailed. Any new email creates a fictional account.')
            : t('Demo: any email works. Nothing leaves your device.')
        }
      />
    </Screen>
  );
}
