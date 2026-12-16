import { useState } from 'react';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, ErrorNotice, Field, ListCard, Notice, Row, Section } from '@/components/ui';
import { getSource, type SourceError } from '@/data';
import { syncAccount } from '@/data/session';
import { useLang, useT } from '@/i18n';
import { ApiError, PROMO_HINT, type Promo, validatePromo } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/flow';
import { fmtDate, fmtMoney } from '@/lib/format';
import { toSourceError } from '@/lib/useAction';
import { useApp } from '@/store/app';

/** Validate and apply a promo code. Reached from Subscription, Payment and add-on checkout. */
export default function PromoCode() {
  const live = useApp((s) => s.sessionSource === 'api');
  return live ? <LivePromo /> : <DevicePromo />;
}

/** Live API: the code is credited to the account in one step, once per account. */
function LivePromo() {
  const t = useT();
  const lang = useLang();
  const applied = useApp((s) => s.appliedPromos);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SourceError | null>(null);
  const [empty, setEmpty] = useState(false);

  const apply = async () => {
    setError(null);
    setEmpty(!code.trim());
    if (!code.trim() || busy) return;
    setBusy(true);
    try {
      const source = await getSource();
      const promo = await source.applyAccountPromo(code);
      // The balance changed on the server; a failed refresh only means older numbers on screen.
      await syncAccount().catch(() => undefined);
      haptic.success();
      toast(t('{code} applied: {amount} added to your balance', { code: promo.code, amount: fmtMoney(promo.credit) }));
      goBack('/subscription');
    } catch (e) {
      haptic.error();
      setError(toSourceError(e));
    } finally {
      setBusy(false);
    }
  };

  const fieldError = empty ? t('Enter a code') : error?.kind === 'invalid' ? t(error.message) : null;

  return (
    <Screen back title={t('Promo code')} subtitle={t('Codes add credit to your balance. Each code works once per account.')}>
      <Field
        label={t('Promo code')}
        value={code}
        onChangeText={(s) => {
          setCode(s.toUpperCase());
          setError(null);
          setEmpty(false);
        }}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="CLOUD9"
        error={fieldError}
        hint={t('Try {codes}', { codes: 'CLOUD9, SKYHIGH or WELCOME10' })}
        onSubmitEditing={apply}
      />
      {error && error.kind !== 'invalid' ? <ErrorNotice error={error} onRetry={apply} busy={busy} /> : null}
      <Button label={t('Apply code')} loading={busy} onPress={apply} />
      {applied.length ? (
        <Section title={t('Applied to your account')}>
          <ListCard>
            {applied.map((p, i) => (
              <Row
                key={`${p.code}-${p.appliedAt}`}
                icon="pricetag-outline"
                title={p.code}
                subtitle={t('Added {date}', { date: fmtDate(p.appliedAt, lang) })}
                value={`+${fmtMoney(p.credit)}`}
                last={i === applied.length - 1}
              />
            ))}
          </ListCard>
        </Section>
      ) : null}
    </Screen>
  );
}

function DevicePromo() {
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
