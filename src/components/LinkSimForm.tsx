import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { getSource } from '@/data';
import { onlyDigits } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useAction } from '@/lib/useAction';
import { iccidError, SAMPLE_ICCID } from '@/lib/validate';
import { space } from '@/theme';

import { SimScanner } from './SimScanner';
import { toast } from './Toast';
import { Button, ErrorNotice, Field } from './ui';

/** Shared by onboarding and Account → Change SIM. */
/** Checks the SIM with the data source, then hands it to `onLinked` (which may call the source too). */
export function LinkSimForm({ onLinked, cta }: { onLinked: (iccid: string) => void | Promise<void>; cta: string }) {
  const t = useT();
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);
  const { busy, error, setError, run } = useAction();
  const err = iccidError(value);

  const submit = async (v = value) => {
    setTouched(true);
    if (iccidError(v)) return haptic.error();
    await run(async () => {
      const iccid = onlyDigits(v);
      const source = await getSource();
      await source.checkSim(iccid);
      await onLinked(iccid);
      haptic.success();
      toast(t('SIM linked'));
    });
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
        onChangeText={(s) => {
          setValue(onlyDigits(s).slice(0, 20));
          setError(null);
        }}
        keyboardType="number-pad"
        placeholder="8901 2601 2345 6789 012"
        hint={t('19 or 20 digits, starting with 89')}
        error={touched ? (err ? t(err) : null) : null}
      />
      <Button variant="ghost" small label={t('Use a sample SIM number')} onPress={() => setValue(SAMPLE_ICCID)} />
      <ErrorNotice error={error} />
      <Button label={error?.retryable ? t('Try again') : cta} loading={busy} onPress={() => submit()} />
    </View>
  );
}
