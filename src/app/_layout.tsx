import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DeviceFrame } from '@/components/DeviceFrame';
import { PortalHost } from '@/components/Portal';
import { ToastHost } from '@/components/Toast';
import { useHydrated } from '@/store/app';
import { useColors, useScheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    ...Ionicons.font,
  });
  const hydrated = useHydrated();
  const scheme = useScheme();
  const c = useColors();
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.style.backgroundColor = c.bg;
  }, [c.bg]);

  const nav = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <ThemeProvider
          value={{ ...nav, colors: { ...nav.colors, background: c.bg, card: c.surface, text: c.ink, border: c.line, primary: c.accent } }}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <DeviceFrame>
            <PortalHost>
              {ready ? (
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }}>
                  <Stack.Screen name="index" options={{ animation: 'fade' }} />
                  <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
                  <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                  <Stack.Screen name="onboarding/activated" options={{ animation: 'fade', gestureEnabled: false }} />
                </Stack>
              ) : (
                <View style={{ flex: 1, backgroundColor: c.bg }} />
              )}
              <ToastHost />
            </PortalHost>
          </DeviceFrame>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
