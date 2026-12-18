import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useT } from '@/i18n';
import { authenticate } from '@/lib/biometrics';
import { useColors } from '@/theme';

import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Txt } from './Txt';
import { Button } from './ui';

/**
 * Device: the real expo-local-authentication prompt.
 * Web: a simulated Face ID sheet that "scans" and succeeds (or can be cancelled).
 */
export function useBiometricPrompt() {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [phase, setPhase] = useState<'scan' | 'ok'>('scan');
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const prompt = useCallback(async (why: string) => {
    if (Platform.OS !== 'web') {
      try {
        return await authenticate(why);
      } catch {
        return false;
      }
    }
    setReason(why);
    setPhase('scan');
    setOpen(true);
    return new Promise<boolean>((res) => {
      resolver.current = res;
    });
  }, []);

  const done = (ok: boolean) => {
    setOpen(false);
    resolver.current?.(ok);
    resolver.current = null;
  };

  const element = <SimulatedFaceId open={open} reason={reason} onDone={done} state={phase} setState={setPhase} />;
  return { prompt, element };
}

function SimulatedFaceId({
  open,
  reason,
  onDone,
  state,
  setState,
}: {
  open: boolean;
  reason: string;
  onDone: (ok: boolean) => void;
  state: 'scan' | 'ok';
  setState: (s: 'scan' | 'ok') => void;
}) {
  const t = useT();
  const c = useColors();
  const scan = useSharedValue(0);

  useEffect(() => {
    if (!open) return;
    scan.value = 0;
    scan.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }), -1, true);
    const a = setTimeout(() => setState('ok'), 1600);
    const b = setTimeout(() => onDone(true), 2300);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const line = useAnimatedStyle(() => ({ transform: [{ translateY: -40 + scan.value * 80 }] }));

  return (
    <Sheet open={open} onClose={() => onDone(false)} title={t('Face ID (simulated)')}>
      <View style={{ alignItems: 'center', gap: 12, paddingVertical: 8 }}>
        <View
          style={{
            width: 120,
            height: 120,
            borderRadius: 28,
            borderWidth: 2,
            borderColor: state === 'ok' ? c.success : c.accent,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}>
          <Icon name={state === 'ok' ? 'checkmark-circle' : 'scan-outline'} size={64} c={state === 'ok' ? 'success' : 'accent'} />
          {state === 'scan' ? (
            <Animated.View style={[{ position: 'absolute', left: 10, right: 10, height: 2, backgroundColor: c.accent }, line]} />
          ) : null}
        </View>
        <Txt v="h3" accessibilityLiveRegion="polite">
          {state === 'ok' ? t('Recognised') : t('Looking for your face…')}
        </Txt>
        <Txt v="small" c="muted" center>
          {reason}
        </Txt>
        <Txt v="small" c="muted" center>
          {t(
            'The browser has no biometric API here, so this is simulated. On a phone the app uses the real Face ID or fingerprint prompt.',
          )}
        </Txt>
        <Button variant="secondary" label={t('Cancel')} onPress={() => onDone(false)} style={{ alignSelf: 'stretch' }} />
      </View>
    </Sheet>
  );
}
