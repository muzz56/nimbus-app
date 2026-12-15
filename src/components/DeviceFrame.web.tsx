import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useT } from '@/i18n';
import { fonts, palettes, useColors } from '@/theme';

import { Icon } from './Icon';
import { Logo } from './Logo';
import { Txt } from './Txt';

const W = 390;
const H = 844;

/**
 * Wide screens get a centred phone with a short intro beside it. Phones and
 * narrow windows get the app full screen.
 */
export function DeviceFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const t = useT();
  const c = useColors();
  const framed = width >= 768 && height >= 560;
  if (!framed) return <View style={{ flex: 1 }}>{children}</View>;

  const scale = Math.min(1, (height - 48) / (H + 24));
  const wide = width >= 1100;
  const p = palettes.dark;
  return (
    <View style={[styles.stage, { backgroundColor: p.bg }]}>
      <View style={[styles.glow, { backgroundColor: p.accentStrong }]} />
      <View style={[styles.layout, { flexDirection: wide ? 'row' : 'column' }]}>
        {wide ? (
          <View style={styles.intro}>
            <Logo size={56} />
            <Txt v="display" style={{ color: p.ink, fontSize: 40, lineHeight: 44 }}>
              Nimbus
            </Txt>
            <Txt style={{ color: p.muted, maxWidth: 340 }}>
              {t(
                'A React Native self-care app for Nimbus Mobile, a fictional prepaid carrier. This is the same Expo code running in your browser through react-native-web.',
              )}
            </Txt>
            <View style={{ gap: 10, marginTop: 8 }}>
              {[
                ['phone-portrait-outline', t('Onboarding: sign in, OTP, plan, SIM, number, payment, eSIM')],
                ['grid-outline', t('Self-care tabs: usage, payments, rewards, account, support')],
                ['refresh-outline', t('Reset any time from Account → Reset demo')],
              ].map(([icon, label]) => (
                <View key={label} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', maxWidth: 360 }}>
                  <Icon name={icon} size={18} c="accent" />
                  <Txt v="small" style={{ color: p.ink, flex: 1 }}>
                    {label}
                  </Txt>
                </View>
              ))}
            </View>
            <Txt v="small" style={{ color: p.muted, marginTop: 12 }}>
              {t('Fictional brand and data.')}
            </Txt>
          </View>
        ) : null}
        <View style={{ width: W * scale, height: H * scale }}>
          <View style={[styles.phone, { width: W + 24, height: H + 24, transform: [{ scale }], transformOrigin: 'top left' } as never]}>
            <View style={[styles.screen, { backgroundColor: c.bg }]}>
              <StatusBarMock />
              <View style={{ flex: 1 }}>{children}</View>
              <View style={{ height: 22, justifyContent: 'center', alignItems: 'center' }}>
                <View style={[styles.homeBar, { backgroundColor: c.ink }]} />
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function StatusBarMock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/, '');
  return (
    <View style={styles.status} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Txt v="label" style={{ fontFamily: fonts.semibold, fontSize: 15 }}>
        {time}
      </Txt>
      <View style={styles.island} />
      <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
        <Icon name="cellular" size={15} c="ink" />
        <Icon name="wifi" size={15} c="ink" />
        <Icon name="battery-full" size={20} c="ink" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', minHeight: '100%' as never },
  glow: {
    position: 'absolute',
    width: 700,
    height: 700,
    borderRadius: 350,
    opacity: 0.18,
    top: -260,
    right: -200,
    filter: 'blur(80px)',
  } as never,
  layout: { alignItems: 'center', justifyContent: 'center', gap: 72 },
  intro: { width: 380, gap: 14 },
  phone: {
    padding: 12,
    borderRadius: 60,
    backgroundColor: '#05061A',
    borderWidth: 2,
    borderColor: '#2E3270',
    boxShadow: '0 40px 120px rgba(0,0,0,0.55)',
  } as never,
  screen: { flex: 1, borderRadius: 48, overflow: 'hidden' },
  status: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 30, paddingTop: 6 },
  island: { width: 110, height: 32, borderRadius: 20, backgroundColor: '#000' },
  homeBar: { width: 134, height: 5, borderRadius: 3, opacity: 0.5 },
});
