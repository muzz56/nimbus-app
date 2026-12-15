import { useState } from 'react';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Button, Field } from '@/components/ui';
import { useT } from '@/i18n';
import { generic } from '@/lib/api';
import { fmtPhone } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { isEmail } from '@/lib/validate';
import { goBack } from '@/lib/flow';
import { useApp } from '@/store/app';

export default function Profile() {
  const t = useT();
  const { user, number, set } = useApp();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const errors = { name: name.trim().length < 2 ? t('Enter your name') : null, email: !isEmail(email) ? t('Enter a valid email') : null };

  const save = async () => {
    setTouched(true);
    if (errors.name || errors.email) return haptic.error();
    setBusy(true);
    await generic(700);
    setBusy(false);
    set({ user: { name: name.trim(), email: email.trim() } });
    haptic.success();
    toast(t('Profile saved'));
    goBack('/account');
  };

  return (
    <Screen back title={t('Profile')} footer={<Button label={t('Save')} loading={busy} onPress={save} />}>
      <Field label={t('Full name')} value={name} onChangeText={setName} autoComplete="name" error={touched ? errors.name : null} />
      <Field
        label={t('Email')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        error={touched ? errors.email : null}
      />
      <Field
        label={t('Phone number')}
        value={number ? fmtPhone(number.value) : ''}
        editable={false}
        hint={t('Your number can’t be changed here.')}
      />
    </Screen>
  );
}
