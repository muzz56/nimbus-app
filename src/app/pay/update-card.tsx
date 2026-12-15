import { useState } from 'react';

import { useBiometricPrompt } from '@/components/BiometricPrompt';
import { CardFields, useCardForm } from '@/components/CardForm';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { useT } from '@/i18n';
import { generic } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/flow';
import { useApp } from '@/store/app';

export default function UpdateCard() {
  const t = useT();
  const { card, user, set, settings } = useApp();
  const form = useCardForm(card?.name ?? user?.name ?? '');
  const [busy, setBusy] = useState(false);
  const { prompt, element } = useBiometricPrompt();

  const save = async () => {
    if (!form.check()) return haptic.error();
    if (settings.biometrics) {
      const ok = await prompt(t('Confirm it’s you to change your card'));
      if (!ok) return;
    }
    setBusy(true);
    await generic(800);
    setBusy(false);
    set({ card: form.toCard() });
    haptic.success();
    toast(t('Card updated'));
    goBack('/payment');
  };

  return (
    <Screen back title={t('Update card')} footer={<Button label={t('Save card')} loading={busy} onPress={save} />}>
      {card ? (
        <Card tone="raised">
          <Txt v="label" c="muted">
            {t('Current card')}
          </Txt>
          <Txt v="h3">
            {card.brand} •••• {card.last4} · {card.expiry}
          </Txt>
        </Card>
      ) : null}
      <CardFields form={form} />
      {element}
    </Screen>
  );
}
