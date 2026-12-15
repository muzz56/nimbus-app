import { useState } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { LinkSimForm } from '@/components/LinkSimForm';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, Choice, Notice, OrderSummary } from '@/components/ui';
import { useT } from '@/i18n';
import { ApiError, chargeCard, generic } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/flow';
import { useApp } from '@/store/app';
import { space } from '@/theme';

type Option = 'esim' | 'link' | 'replace';

export default function ChangeSim() {
  const t = useT();
  const { sim, iccid, card, set, addTx } = useApp();
  const [option, setOption] = useState<Option>(sim === 'esim' ? 'link' : 'esim');
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current =
    sim === 'esim'
      ? t('eSIM on this phone')
      : sim === 'physical'
        ? t('Physical SIM card')
        : t('Linked SIM •••{last}', { last: iccid?.slice(-4) ?? '' });
  const price = option === 'esim' ? 5 : option === 'replace' ? 5 : 0;

  const buy = async () => {
    setBusy(true);
    setError(null);
    try {
      await chargeCard(card?.last4 ?? '', price);
      if (option === 'esim') await generic(1400);
      addTx({ label: t('Card payment'), amount: price, method: card ? `${card.brand} •••• ${card.last4}` : 'Card' });
      addTx({ label: option === 'esim' ? t('eSIM purchase') : t('Replacement SIM'), amount: -price, method: t('Balance') });
      set({ sim: option === 'esim' ? 'esim' : 'physical', iccid: null });
      haptic.success();
      setSheet(false);
      toast(option === 'esim' ? t('eSIM installed and active') : t('Replacement SIM on its way'));
      goBack('/account');
    } catch (e) {
      haptic.error();
      setError(e instanceof ApiError ? t(e.message) : t('Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title={t('Change SIM')} subtitle={t('Switch to an eSIM, link a new SIM card or order a replacement.')}>
      <Card tone="raised">
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Icon name="hardware-chip-outline" c="accent" />
          <View>
            <Txt v="label" c="muted">
              {t('Current SIM')}
            </Txt>
            <Txt v="h3">{current}</Txt>
          </View>
        </View>
      </Card>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('SIM options')} style={{ gap: space.sm }}>
        <Choice
          icon="qr-code-outline"
          title={t('Buy an eSIM')}
          subtitle={t('$5 · installs in minutes')}
          selected={option === 'esim'}
          onPress={() => setOption('esim')}
        />
        <Choice
          icon="barcode-outline"
          title={t('Link a SIM card I have')}
          subtitle={t('Free · scan or type its number')}
          selected={option === 'link'}
          onPress={() => setOption('link')}
        />
        <Choice
          icon="mail-outline"
          title={t('Order a replacement SIM')}
          subtitle={t('$5 · ships in 2–3 days')}
          selected={option === 'replace'}
          onPress={() => setOption('replace')}
        />
      </View>
      {option === 'link' ? (
        <LinkSimForm
          cta={t('Link this SIM')}
          onLinked={(id) => {
            set({ sim: 'link', iccid: id });
            goBack('/account');
          }}
        />
      ) : (
        <Button label={option === 'esim' ? t('Buy eSIM') : t('Order SIM')} onPress={() => setSheet(true)} />
      )}
      <Notice text={t('Your number and plan stay the same. Your old SIM stops working once the new one is active.')} />

      <Sheet open={sheet} onClose={() => setSheet(false)} title={option === 'esim' ? t('Buy an eSIM') : t('Order a replacement SIM')}>
        <OrderSummary lines={[{ label: option === 'esim' ? t('eSIM') : t('Replacement SIM + shipping'), amount: price }]} />
        {error ? <Notice tone="danger" icon="alert-circle" text={error} /> : null}
        <Button label={t('Pay {amount}', { amount: `$${price}.00` })} icon="lock-closed" loading={busy} onPress={buy} />
      </Sheet>
    </Screen>
  );
}
