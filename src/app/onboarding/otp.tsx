import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputInstance, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Notice } from '@/components/ui';
import { getSource, SourceError } from '@/data';
import { clearAccountData, holdSignInCode, peekSignInCode, syncAccount } from '@/data/session';
import { useT } from '@/i18n';
import { TOTAL_STEPS } from '@/lib/flow';
import { onlyDigits } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { fonts, radius, space, useColors } from '@/theme';

export default function Otp() {
  const t = useT();
  const c = useColors();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { user, set } = useApp();
  const [demoCode, setDemoCode] = useState<string | null>(peekSignInCode());
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [error, setError] = useState<SourceError | null>(null);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(30);
  const input = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const resend = async () => {
    if (!user) return;
    setSending(true);
    setError(null);
    try {
      const source = await getSource();
      const res = await source.requestSignInCode(user.email);
      holdSignInCode(res.demoCode);
      setDemoCode(res.demoCode);
      setCode('');
      setCooldown(30);
      toast(t('New code sent'));
      setTimeout(() => input.current?.focus(), 100);
    } catch (e) {
      haptic.error();
      setError(e instanceof SourceError ? e : new SourceError('unknown', 'Something went wrong. Try again.'));
    } finally {
      setSending(false);
    }
  };

  const verify = async (value = code) => {
    if (!user) return;
    setCodeError(null);
    setError(null);
    setBusy(true);
    try {
      const source = await getSource();
      const res = await source.verifySignInCode(user.email, value, params.mode === 'create' ? user.name : undefined);
      haptic.success();
      if (source.kind === 'api') {
        // A different customer may have used this device before: start from a clean slate.
        clearAccountData();
        set({ user: { name: res.name, email: res.email }, signedIn: true, sessionSource: 'api' });
        if (res.hasLine && (await syncAccount())) return router.replace('/subscription');
      } else {
        set({ user: { name: res.name || user.name, email: res.email }, signedIn: true, sessionSource: 'mock' });
        if (useApp.getState().activated) return router.replace('/subscription');
      }
      set({ resumeRoute: '/onboarding/biometrics' });
      router.push('/onboarding/biometrics');
    } catch (e) {
      haptic.error();
      const err = e instanceof SourceError ? e : new SourceError('unknown', 'Something went wrong. Try again.');
      if (err.kind === 'invalid') setCodeError(t(err.message));
      else setError(err);
    } finally {
      setBusy(false);
    }
  };

  const onChange = (v: string) => {
    const d = onlyDigits(v).slice(0, 6);
    setCode(d);
    setCodeError(null);
    if (d.length === 6) verify(d);
  };

  const cells = Array.from({ length: 6 }, (_, i) => code[i] ?? '');
  return (
    <Screen
      back
      step={{ n: 2, of: TOTAL_STEPS }}
      title={t('Check your email')}
      subtitle={t('Enter the 6-digit code we sent to {to}.', { to: user?.email ?? '' })}
      footer={<Button label={t('Verify')} disabled={code.length !== 6} loading={busy} onPress={() => verify()} />}>
      <Pressable onPress={() => input.current?.focus()} accessibilityLabel={t('Verification code')} importantForAccessibility="no-hide-descendants">
        <View style={styles.cells}>
          {cells.map((d, i) => (
            <View
              key={i}
              style={[styles.cell, { backgroundColor: c.surface, borderColor: codeError ? c.danger : i === code.length ? c.accent : c.line }]}>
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
      {codeError ? (
        <Txt v="small" c="danger" role="alert" accessibilityLiveRegion="polite">
          {codeError}
        </Txt>
      ) : null}
      {error ? (
        <View style={{ gap: space.sm }}>
          <Notice tone="danger" icon="alert-circle" text={t(error.message)} />
          {error.retryable ? <Button variant="secondary" icon="refresh" label={t('Try again')} loading={busy} onPress={() => verify()} /> : null}
        </View>
      ) : null}
      {demoCode ? (
        <View style={[styles.demo, { backgroundColor: c.brandSoft }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="label" c="brandText">
              {t('Demo code')}
            </Txt>
            <Txt v="num" style={{ letterSpacing: 2 }} accessibilityLabel={t('Demo code {code}', { code: demoCode.split('').join(' ') })}>
              {demoCode}
            </Txt>
          </View>
          <Button small variant="tonal" label={t('Fill it in')} onPress={() => onChange(demoCode)} disabled={busy} />
        </View>
      ) : (
        <Notice icon="key-outline" text={t('Lost the code? Ask for a new one below.')} />
      )}
      <View style={styles.row}>
        <Txt v="small" c="muted">
          {t("Didn't get it?")}
        </Txt>
        <Button
          small
          variant="ghost"
          label={cooldown > 0 ? t('Resend in {s}s', { s: cooldown }) : t('Resend code')}
          disabled={cooldown > 0}
          loading={sending}
          onPress={resend}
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
  demo: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.md },
});
