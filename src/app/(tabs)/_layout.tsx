import { Redirect, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { TabBar } from '@/components/TabBar';
import { refreshAccount } from '@/data/session';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { useColors } from '@/theme';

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
  // Live sessions: pull fresh usage, balance and payments whenever the tabs open.
  useEffect(() => {
    refreshAccount();
  }, []);
  if (!activated || !signedIn) return <Redirect href="/" />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            tabBarAccessibilityLabel: t(tab.a11y),
            tabBarIcon: ({ focused }) => <Icon name={tab.icon} size={22} c={focused ? 'brandText' : 'subtle'} stroke={focused ? 2.25 : 1.75} />,
          }}
        />
      ))}
    </Tabs>
  );
}
