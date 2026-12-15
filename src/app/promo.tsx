import { useState } from 'react';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, Field, Notice } from '@/components/ui';
import { useT } from '@/i18n';
import { ApiError, PROMO_HINT, type Promo, validatePromo } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/flow';
import { useApp } from '@/store/app';

/** Validate and apply a promo code. Reached from Subscription, Payment and add-on checkout. */
export default function PromoCode() {
  const t = useT();
  const { promo, set, addTx } = useApp();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<Promo | null>(null);

  const check = async () => {
    setError(null);
    setFound(null);
    if (!code.trim()) return setError(t('Enter a code'));
    setBusy(true);
    try {
      const p = await validatePromo(code);
      haptic.success();
      setFound(p);
    } catch (e) {
      haptic.error();
      setError(e instanceof ApiError ? t(e.message) : t('Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  const apply = () => {
    if (!found) return;
    if (found.kind === 'credit') {
      addTx({ label: t('Promo {code}', { code: found.code }), amount: found.value, method: t('Promo') });
      toast(t('{label} added to your balance', { label: t(found.label) }));
    } else {
      set({ promo: found });
      toast(t('{code} applied: {label}', { code: found.code, label: t(found.label) }));
    }
    goBack('/subscription');
  };

  return (
    <Screen back title={t('Promo code')} subtitle={t('Codes give you credit or a discount on your next purchase.')}>
      {promo ? (
        <Card tone="brand">
          <Txt v="label" c="muted">
            {t('Applied')}
          </Txt>
          <Txt v="h3">
            {promo.code} · {t(promo.label)}
          </Txt>
          <Button
            small
            variant="ghost"
            label={t('Remove')}
            onPress={() => set({ promo: null })}
            style={{ alignSelf: 'flex-start', marginTop: 8 }}
          />
        </Card>
      ) : null}
      <Field
        label={t('Promo code')}
        value={code}
        onChangeText={(s) => {
          setCode(s.toUpperCase());
          setFound(null);
          setError(null);
        }}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="CLOUD9"
        error={error}
        hint={t('Try {codes}', { codes: PROMO_HINT })}
        onSubmitEditing={check}
      />
      <Button variant={found ? 'secondary' : 'primary'} label={t('Validate')} loading={busy} onPress={check} />
      {found ? (
        <>
          <Notice tone="success" icon="checkmark-circle" text={t('{code} is valid: {label}', { code: found.code, label: t(found.label) })} />
          <Button label={t('Apply code')} onPress={apply} />
        </>
      ) : null}
    </Screen>
  );
}
