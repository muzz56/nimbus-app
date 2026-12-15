import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { generic } from '@/lib/api';
import { onlyDigits } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { iccidError, SAMPLE_ICCID } from '@/lib/validate';
import { space } from '@/theme';

import { SimScanner } from './SimScanner';
import { toast } from './Toast';
import { Button, Field } from './ui';

/** Shared by onboarding and Account → Change SIM. */
export function LinkSimForm({ onLinked, cta }: { onLinked: (iccid: string) => void; cta: string }) {
  const t = useT();
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const err = iccidError(value);

  const submit = async (v = value) => {
    setTouched(true);
    if (iccidError(v)) return haptic.error();
    setBusy(true);
    await generic(900);
    setBusy(false);
    haptic.success();
    toast(t('SIM linked'));
    onLinked(onlyDigits(v));
  };

  return (
    <View style={{ gap: space.lg }}>
      <SimScanner
        onScan={(iccid) => {
          setValue(iccid);
          toast(t('Barcode scanned'));
          submit(iccid);
        }}
      />
      <Field
        label={t('SIM card number (ICCID)')}
        value={value.replace(/(\d{4})(?=\d)/g, '$1 ')}
        onChangeText={(s) => setValue(onlyDigits(s).slice(0, 20))}
        keyboardType="number-pad"
        placeholder="8901 2601 2345 6789 012"
        hint={t('19 or 20 digits, starting with 89')}
        error={touched ? (err ? t(err) : null) : null}
      />
      <Button variant="ghost" small label={t('Use a sample SIM number')} onPress={() => setValue(SAMPLE_ICCID)} />
      <Button label={cta} loading={busy} onPress={() => submit()} />
    </View>
  );
}
