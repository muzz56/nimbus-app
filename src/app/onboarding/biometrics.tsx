import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useBiometricPrompt } from '@/components/BiometricPrompt';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, Notice } from '@/components/ui';
import { useT } from '@/i18n';
import { type BiometricSupport, getBiometricSupport } from '@/lib/biometrics';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

export default function Biometrics() {
  const t = useT();
  const c = useColors();
  const { user, setSettings } = useApp();
  const [support, setSupport] = useState<BiometricSupport | null>(null);
  const [busy, setBusy] = useState(false);
  const { prompt, element } = useBiometricPrompt();

  useEffect(() => {
    getBiometricSupport().then(setSupport);
  }, []);

  const enable = async () => {
    setBusy(true);
    const ok = await prompt(t('Confirm it’s you to turn on quick sign-in'));
    setBusy(false);
    if (ok) {
      haptic.success();
      setSettings({ biometrics: true });
      toast(t('{label} is on', { label: support?.label ?? 'Biometrics' }));
      advance('/onboarding/plan');
    } else {
      toast(t('Biometrics not turned on'), 'bad');
    }
  };

  const skip = () => {
    setSettings({ biometrics: false });
    advance('/onboarding/plan');
  };

  const label = support?.label ?? t('Biometrics');
  return (
    <Screen
      step={{ n: 3, of: TOTAL_STEPS }}
      title={t('Hi {name}, sign in faster next time', { name: user?.name.split(' ')[0] ?? '' })}
      subtitle={t('Use {label} instead of your password when you open the app.', { label })}
      footer={
        <>
          <Button
            label={t('Turn on {label}', { label })}
            icon="finger-print"
            loading={busy}
            disabled={support ? !support.available : true}
            onPress={enable}
          />
          <Button variant="ghost" label={t('Not now')} onPress={skip} />
        </>
      }>
      <View style={{ alignItems: 'center', paddingVertical: space.xl }}>
        <View
          style={{
            width: 150,
            height: 150,
            borderRadius: 75,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.line,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="finger-print" size={80} c="accent" />
        </View>
      </View>
      <Card>
        {[
          ['lock-closed-outline', t('Your biometric data never leaves your phone.')],
          ['flash-outline', t('Open your account in one glance.')],
          ['settings-outline', t('Change this any time in Account.')],
        ].map(([icon, text]) => (
          <View key={text} style={{ flexDirection: 'row', gap: space.md, paddingVertical: 6, alignItems: 'center' }}>
            <Icon name={icon} c="accent" />
            <Txt v="small" style={{ flex: 1 }}>
              {text}
            </Txt>
          </View>
        ))}
      </Card>
      {support && !support.available ? (
        <Notice tone="info" text={t('This device has no biometrics set up. You can turn it on later in Account.')} />
      ) : null}
      {support?.simulated ? <Notice text={t('On the web this step is simulated.')} /> : null}
      {element}
    </Screen>
  );
}
