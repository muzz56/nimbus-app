import { Redirect, Tabs } from 'expo-router';

import { Icon } from '@/components/Icon';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { fonts, useColors } from '@/theme';

const TABS = [
  { name: 'subscription', title: 'Subscription', icon: 'pie-chart' },
  { name: 'payment', title: 'Payment', icon: 'wallet' },
  { name: 'rewards', title: 'Rewards', icon: 'gift' },
  { name: 'account', title: 'Account', icon: 'person-circle' },
  { name: 'support', title: 'Support', icon: 'help-buoy' },
] as const;

export default function TabLayout() {
  const t = useT();
  const c = useColors();
  const { activated, signedIn } = useApp();
  if (!activated || !signedIn) return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, minHeight: 60 },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 10, letterSpacing: -0.1 },
        tabBarItemStyle: { minHeight: 52, paddingHorizontal: 0 },
        sceneStyle: { backgroundColor: c.bg },
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            tabBarAccessibilityLabel: t(tab.title),
            tabBarIcon: ({ focused }) => (
              <Icon name={focused ? tab.icon : `${tab.icon}-outline`} size={24} c={focused ? 'accent' : 'muted'} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
