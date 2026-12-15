import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/Screen';
import { Button, Field, Notice, Segmented } from '@/components/ui';
import { useT } from '@/i18n';
import { signIn } from '@/lib/api';
import { TOTAL_STEPS } from '@/lib/flow';
import { haptic } from '@/lib/haptics';
import { isEmail } from '@/lib/validate';
import { useApp } from '@/store/app';

export default function Auth() {
  const t = useT();
  const params = useLocalSearchParams<{ mode?: string }>();
  const set = useApp((s) => s.set);
  const [mode, setMode] = useState<'create' | 'signin'>(params.mode === 'signin' ? 'signin' : 'create');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const errors = {
    name: mode === 'create' && name.trim().length < 2 ? t('Enter your name') : null,
    email: !isEmail(email) ? t('Enter a valid email') : null,
    password: password.length < 8 ? t('Use at least 8 characters') : null,
  };
  const valid = !errors.name && !errors.email && !errors.password;

  const submit = async () => {
    setTouched(true);
    if (!valid) return haptic.error();
    setBusy(true);
    const res = await signIn(email);
    setBusy(false);
    set({ user: { name: mode === 'create' ? name.trim() : res.name, email: email.trim() } });
    router.push('/onboarding/otp');
  };

  return (
    <Screen
      back={() => router.replace('/welcome')}
      step={{ n: 1, of: TOTAL_STEPS }}
      title={mode === 'create' ? t('Create your account') : t('Welcome back')}
      subtitle={mode === 'create' ? t('It takes about a minute.') : t('Sign in to manage your plan.')}
      footer={<Button label={mode === 'create' ? t('Create account') : t('Sign in')} loading={busy} onPress={submit} />}>
      <Segmented
        label={t('Account')}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setTouched(false);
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
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="alex@example.com"
        error={touched ? errors.email : null}
      />
      <Field
        label={t('Password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!show}
        autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
        textContentType={mode === 'create' ? 'newPassword' : 'password'}
        placeholder="••••••••"
        error={touched ? errors.password : null}
        onSubmitEditing={submit}
        right={
          <Button
            small
            variant="ghost"
            label={show ? t('Hide') : t('Show')}
            onPress={() => setShow(!show)}
            a11yHint={t('Shows or hides the password')}
          />
        }
      />
      <Notice text={t('Demo: any email and any 8+ character password work. Nothing leaves your device.')} />
    </Screen>
  );
}
