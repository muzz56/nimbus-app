import { Redirect, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { toast } from '@/components/Toast';
import { refreshAccount, useSync } from '@/data/session';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { fonts, useColors } from '@/theme';

const TABS = [
  { name: 'subscription', title: 'Plan', a11y: 'Subscription', icon: 'pie-chart' },
  { name: 'payment', title: 'Payment', a11y: 'Payment', icon: 'wallet' },
  { name: 'rewards', title: 'Rewards', a11y: 'Rewards', icon: 'gift' },
  { name: 'account', title: 'Account', a11y: 'Account', icon: 'person-circle' },
  { name: 'support', title: 'Help', a11y: 'Support', icon: 'help-buoy' },
] as const;

export default function TabLayout() {
  const t = useT();
  const c = useColors();
  const { activated, signedIn } = useApp();
  const syncError = useSync((s) => s.error);
  // Live sessions: pull fresh usage, balance and payments whenever the tabs open.
  useEffect(() => {
    refreshAccount();
  }, []);
  useEffect(() => {
    if (syncError?.kind === 'signed_out') toast(t(syncError.message));
  }, [syncError, t]);
  if (!activated || !signedIn) return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: c.subtle,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, minHeight: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11, marginTop: 2 },
        tabBarItemStyle: { minHeight: 52, paddingHorizontal: 0 },
        sceneStyle: { backgroundColor: c.bg },
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            tabBarAccessibilityLabel: t(tab.a11y),
            tabBarIcon: ({ focused }) => (
              <View
                style={{
                  width: 52,
                  height: 30,
                  borderRadius: 15,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: focused ? c.brandSoft : 'transparent',
                }}>
                <Icon name={tab.icon} size={22} c={focused ? 'brandText' : 'subtle'} stroke={focused ? 2.25 : 1.75} />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
