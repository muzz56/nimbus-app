import { type ReactNode, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useT } from '@/i18n';
import { fonts, palettes, space, useColors } from '@/theme';

import { Icon } from './Icon';
import { Lockup } from './Logo';
import { Txt } from './Txt';

const W = 390;
const H = 844;
const REPO = 'https://github.com/muzz56/nimbus-app';

// Keyboard focus ring for every interactive element on the web (react-native-web renders Pressables as focusable divs).
if (typeof document !== 'undefined' && !document.getElementById('nb-web-css')) {
  const el = document.createElement('style');
  el.id = 'nb-web-css';
  el.textContent = `
    [role="button"]:focus-visible, [role="tab"]:focus-visible, [role="radio"]:focus-visible, [role="checkbox"]:focus-visible,
    [role="switch"]:focus-visible, [role="link"]:focus-visible, a:focus-visible, [tabindex="0"]:focus-visible {
      outline: 2px solid var(--nb-focus, #FF7A5C) !important; outline-offset: 2px;
    }
    input:focus-visible { outline: none; }
    ::selection { background: rgba(255, 90, 54, 0.35); }
  `;
  document.head.appendChild(el);
}

const isFramed = (width: number, height: number) => width >= 768 && height >= 560;

/** The width the app is laid out at: the phone's screen in the frame, or the whole window. */
export function useScreenWidth() {
  const { width, height } = useWindowDimensions();
  return isFramed(width, height) ? W : width;
}

/**
 * Wide screens get a centred phone with a short intro beside it. Phones and
 * narrow windows get the app full screen.
 */
export function DeviceFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const t = useT();
  const c = useColors();
  useEffect(() => {
    document.documentElement.style.setProperty('--nb-focus', c.focus);
  }, [c.focus]);
  const framed = isFramed(width, height);
  if (!framed)
    return (
      <View role="main" style={{ flex: 1 }}>
        {children}
      </View>
    );

  const scale = Math.min(1, (height - 48) / (H + 24));
  const wide = width >= 1100;
  const p = palettes.dark;
  return (
    <View style={[styles.stage, { backgroundColor: p.sunken }]}>
      <View style={[styles.layout, { flexDirection: wide ? 'row' : 'column' }]}>
        {wide ? (
          <View style={styles.intro}>
            <Lockup height={26} markColor={p.brand} wordColor={p.ink} />
            <View style={{ gap: space.md, marginTop: space.x3 }}>
              <Txt v="caption" style={{ color: p.brand, fontFamily: fonts.semibold, letterSpacing: 0.4 }}>
                {t('React Native · Expo · iOS, Android and web')}
              </Txt>
              <Txt v="display" style={{ color: p.ink, fontSize: 44, lineHeight: 48, letterSpacing: -1.5 }}>
                {t('A carrier app, from sign-up to self-care.')}
              </Txt>
              <Txt style={{ color: p.muted, maxWidth: 400 }}>
                {t(
                  'Nimbus Mobile is a fictional prepaid carrier. This is its phone app, one Expo codebase, running in your browser through react-native-web.',
                )}
              </Txt>
            </View>
            <View style={{ gap: space.md, marginTop: space.xxl }}>
              <Txt v="label" style={{ color: p.ink }}>
                {t('Things to try')}
              </Txt>
              {[
                t('Create an account. Any 6-digit code works.'),
                t('Install the eSIM and watch it activate.'),
                t('Top up, shop add-ons or switch plans.'),
              ].map((label, i) => (
                <View key={label} style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start', maxWidth: 400 }}>
                  <View style={[styles.num, { borderColor: p.lineStrong }]}>
                    <Txt v="caption" tabular style={{ color: p.muted }}>
                      {i + 1}
                    </Txt>
                  </View>
                  <Txt v="small" style={{ color: p.ink, flex: 1, paddingTop: 2 }}>
                    {label}
                  </Txt>
                </View>
              ))}
            </View>
            <View style={[styles.footer, { borderTopColor: p.line }]}>
              <Txt v="caption" style={{ color: p.subtle, flex: 1 }}>
                {t('Fictional brand and data.')}
              </Txt>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={t('View the source on GitHub')}
                onPress={() => Linking.openURL(REPO)}
                style={(s: { pressed: boolean; hovered?: boolean }) => [styles.link, (s.hovered || s.pressed) && { backgroundColor: p.raised }]}>
                <Txt v="caption" style={{ color: p.ink, fontFamily: fonts.semibold }}>
                  {t('Source on GitHub')}
                </Txt>
                <Icon name="arrow-forward" size={14} c="muted" />
              </Pressable>
            </View>
          </View>
        ) : null}
        <View style={{ width: W * scale, height: H * scale }}>
          <View style={[styles.phone, { width: W + 24, height: H + 24, transform: [{ scale }], transformOrigin: 'top left' } as never]}>
            <View style={[styles.screen, { backgroundColor: c.bg }]}>
              <StatusBarMock />
              <View role="main" style={{ flex: 1 }}>
                {children}
              </View>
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
      <Txt v="label" tabular style={{ fontFamily: fonts.semibold, fontSize: 15 }}>
        {time}
      </Txt>
      <View style={styles.island} />
      <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
        <Icon name="cellular" size={16} c="ink" stroke={2.25} />
        <Icon name="wifi" size={16} c="ink" stroke={2.25} />
        <Icon name="battery-full" size={22} c="ink" stroke={1.75} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', minHeight: '100%' as never },
  layout: { alignItems: 'center', justifyContent: 'center', gap: 96 },
  intro: { width: 420 },
  num: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: space.x3, paddingTop: space.lg, borderTopWidth: 1, gap: space.md },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: space.md, borderRadius: 999 },
  phone: {
    padding: 11,
    borderRadius: 60,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#443E3A',
    boxShadow: '0 1px 0 rgba(255,255,255,0.06) inset, 0 50px 100px -20px rgba(0,0,0,0.8)',
  } as never,
  screen: { flex: 1, borderRadius: 49, overflow: 'hidden' },
  status: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 30, paddingTop: 6 },
  island: { width: 110, height: 32, borderRadius: 20, backgroundColor: '#000' },
  homeBar: { width: 134, height: 5, borderRadius: 3, opacity: 0.5 },
});
