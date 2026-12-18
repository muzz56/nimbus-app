import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DeviceFrame } from '@/components/DeviceFrame';
import { GestureRoot } from '@/components/GestureRoot';
import { PortalHost } from '@/components/Portal';
import { toast, ToastHost } from '@/components/Toast';
import { sessionEndedMessage, useDataSource, useSessionEnd, warmSource } from '@/data';
import { endLiveSession, guardSession } from '@/data/session';
import { translate } from '@/i18n';
import { useApp, useHydrated } from '@/store/app';
import { useColors, useScheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Start the API health check right away, in parallel with fonts and storage.
warmSource();

const SHEET_ROUTES = ['pay/add-funds', 'sub/change-plan', 'sub/shop'];
const SHEET_OPTIONS = { presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } } as const;

export default function RootLayout() {
  const hydrated = useHydrated();
  const scheme = useScheme();
  const c = useColors();
  const ready = hydrated;
  const sourceKind = useDataSource((s) => s.kind);

  useEffect(() => {
    // Wait for the navigator to mount before redirecting.
    if (!sourceKind || !ready) return;
    if (guardSession(sourceKind)) {
      toast(translate(useApp.getState().settings.language, 'You’re on live data now. Sign in again to continue.'), 'info');
      router.replace('/onboarding/auth');
    }
  }, [sourceKind, ready]);

  // A live session that can't be renewed (e.g. the demo sandbox ended): back to sign in.
  const sessionEndedAt = useSessionEnd((s) => s.at);
  useEffect(() => {
    if (!sessionEndedAt || !ready || !endLiveSession()) return;
    const { language } = useApp.getState().settings;
    toast(translate(language, sessionEndedMessage(useSessionEnd.getState().reason)), 'info');
    router.replace('/onboarding/auth?mode=signin');
  }, [sessionEndedAt, ready]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.style.backgroundColor = c.bg;
  }, [c.bg]);

  const nav = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <GestureRoot style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <ThemeProvider
          value={{ ...nav, colors: { ...nav.colors, background: c.bg, card: c.surface, text: c.ink, border: c.line, primary: c.brand } }}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <DeviceFrame>
            <PortalHost>
              {ready ? (
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }}>
                  <Stack.Screen name="index" options={{ animation: 'fade' }} />
                  <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
                  <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                  <Stack.Screen name="onboarding/activated" options={{ animation: 'fade', gestureEnabled: false }} />
                  {/* Shown as bottom sheets over the screen they open from (Screen's `sheet`). */}
                  {SHEET_ROUTES.map((name) => (
                    <Stack.Screen key={name} name={name} options={SHEET_OPTIONS} />
                  ))}
                </Stack>
              ) : (
                <View style={{ flex: 1, backgroundColor: c.bg }} />
              )}
              <ToastHost />
            </PortalHost>
          </DeviceFrame>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureRoot>
  );
}
