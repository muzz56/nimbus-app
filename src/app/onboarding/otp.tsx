import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputInstance, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, Checkbox, Notice } from '@/components/ui';
import { useT } from '@/i18n';
import { ApiError, sendOtp, verifyOtp } from '@/lib/api';
import { TOTAL_STEPS } from '@/lib/flow';
import { onlyDigits } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { fonts, radius, space, useColors } from '@/theme';

export default function Otp() {
  const t = useT();
  const c = useColors();
  const { smsConsent, set, activated } = useApp();
  const [consent, setConsent] = useState(smsConsent);
  const [phase, setPhase] = useState<'consent' | 'code'>('consent');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const input = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const send = async () => {
    setBusy(true);
    const res = await sendOtp();
    setBusy(false);
    set({ smsConsent: true });
    setSentTo(res.sentTo);
    setPhase('code');
    setCooldown(30);
    setTimeout(() => input.current?.focus(), 250);
  };

  const verify = async (value = code) => {
    setError(null);
    setBusy(true);
    try {
      await verifyOtp(value);
      haptic.success();
      set({ signedIn: true });
      if (activated) {
        router.replace('/subscription');
      } else {
        set({ resumeRoute: '/onboarding/biometrics' });
        router.push('/onboarding/biometrics');
      }
    } catch (e) {
      haptic.error();
      setError(e instanceof ApiError ? t(e.message) : t('Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  const onChange = (v: string) => {
    const d = onlyDigits(v).slice(0, 6);
    setCode(d);
    setError(null);
    if (d.length === 6) verify(d);
  };

  if (phase === 'consent') {
    return (
      <Screen
        back
        step={{ n: 2, of: TOTAL_STEPS }}
        title={t('Verify your phone')}
        subtitle={t('We text a one-time code to the phone you use today.')}
        footer={<Button label={t('Send code')} disabled={!consent} loading={busy} onPress={send} />}>
        <Card>
          <Txt v="h3">{t('Text message consent')}</Txt>
          <Txt v="small" c="muted" style={{ marginVertical: space.sm }}>
            {t(
              'Nimbus sends security codes and account alerts by SMS. Message and data rates may apply. Reply STOP to opt out of alerts at any time.',
            )}
          </Txt>
          <Checkbox checked={consent} onChange={setConsent} label={t('I agree to receive security codes and account texts from Nimbus.')} />
        </Card>
      </Screen>
    );
  }

  const cells = Array.from({ length: 6 }, (_, i) => code[i] ?? '');
  return (
    <Screen
      back={() => setPhase('consent')}
      step={{ n: 2, of: TOTAL_STEPS }}
      title={t('Enter the 6-digit code')}
      subtitle={t('Sent to {to}', { to: sentTo })}
      footer={<Button label={t('Verify')} disabled={code.length !== 6} loading={busy} onPress={() => verify()} />}>
      <Pressable
        onPress={() => input.current?.focus()}
        accessibilityLabel={t('Verification code')}
        importantForAccessibility="no-hide-descendants">
        <View style={styles.cells}>
          {cells.map((d, i) => (
            <View
              key={i}
              style={[styles.cell, { backgroundColor: c.surface, borderColor: error ? c.danger : i === code.length ? c.accent : c.line }]}>
              <Txt v="title">{d}</Txt>
            </View>
          ))}
        </View>
      </Pressable>
      <TextInput
        ref={input}
        value={code}
        onChangeText={onChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={6}
        accessibilityLabel={t('Verification code, 6 digits')}
        style={styles.hidden}
        autoFocus
        caretHidden
      />
      {error ? (
        <Txt v="small" c="danger" role="alert" accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : null}
      <Notice icon="key-outline" tone="brand" text={t('Demo hint: any 6 digits work, for example 123456.')} />
      <View style={styles.row}>
        <Txt v="small" c="muted">
          {t("Didn't get it?")}
        </Txt>
        <Button
          small
          variant="ghost"
          label={cooldown > 0 ? t('Resend in {s}s', { s: cooldown }) : t('Resend code')}
          disabled={cooldown > 0}
          onPress={async () => {
            await send();
            toast(t('New code sent'));
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cells: { flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  cell: {
    flex: 1,
    aspectRatio: 0.82,
    maxWidth: 56,
    borderWidth: 1.5,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1, fontFamily: fonts.regular },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
