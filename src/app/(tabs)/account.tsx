import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { useBiometricPrompt } from '@/components/BiometricPrompt';
import { Screen } from '@/components/Screen';
import { deviceDetails } from '@/components/DeviceCard';
import { Sheet } from '@/components/Sheet';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, ListCard, Row, Section, Segmented, ToggleRow } from '@/components/ui';
import { getSource, repickSource, useDataSource } from '@/data';
import { resetJourney, signOutEverywhere } from '@/data/session';
import { useT } from '@/i18n';
import { getBiometricSupport } from '@/lib/biometrics';
import { fmtPhone } from '@/lib/format';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

export default function Account() {
  const t = useT();
  const c = useColors();
  const { user, number, sim, iccid, settings, setSettings, resetDemo, sessionSource, device } = useApp();
  const live = sessionSource === 'api';
  const sourceKind = useDataSource((s) => s.kind);
  const [confirm, setConfirm] = useState<'logout' | 'reset' | 'source' | null>(null);
  const [busy, setBusy] = useState(false);
  const wantsMock = settings.dataSource === 'mock';
  const { prompt, element } = useBiometricPrompt();
  const initials = (user?.name ?? 'N')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const toggleBiometrics = async (on: boolean) => {
    if (!on) return setSettings({ biometrics: false });
    const support = await getBiometricSupport();
    if (!support.available) return toast(t('No biometrics set up on this device'), 'bad');
    const ok = await prompt(t('Confirm it’s you to turn on quick sign-in'));
    if (ok) {
      setSettings({ biometrics: true });
      toast(t('{label} is on', { label: support.label }));
    }
  };

  const simLabel =
    sim === 'esim' ? t('eSIM') : sim === 'physical' ? t('Physical SIM') : t('SIM •••{last}', { last: iccid?.slice(-4) ?? '' });

  return (
    <Screen tab title={t('Account')}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            <Txt v="h2" c="onAccent">
              {initials}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="h3">{user?.name}</Txt>
            <Txt v="small" c="muted" numberOfLines={1}>
              {user?.email}
            </Txt>
            <Txt v="small" c="muted">
              {number ? fmtPhone(number.value) : ''}
            </Txt>
          </View>
          <Button small variant="secondary" label={t('Edit')} a11yHint={t('Edit profile')} onPress={() => router.push('/me/profile')} />
        </View>
      </Card>

      <Section title={t('SIM')}>
        <ListCard>
          <Row
            icon="hardware-chip-outline"
            title={t('Change SIM or buy an eSIM')}
            subtitle={simLabel}
            onPress={() => router.push('/me/sim')}
            last={!device}
          />
          {device ? (
            <Row icon="phone-portrait-outline" title={device.name} subtitle={deviceDetails(device) || t('Your phone')} last />
          ) : null}
        </ListCard>
      </Section>

      <Section title={t('Preferences')}>
        <ListCard>
          <ToggleRow
            icon="finger-print"
            title={t('Biometric sign-in')}
            subtitle={Platform.OS === 'web' ? t('Simulated on the web') : undefined}
            value={settings.biometrics}
            onChange={toggleBiometrics}
          />
          <ToggleRow
            icon="notifications-outline"
            title={t('Notifications')}
            subtitle={t('Usage alerts and renewal reminders')}
            value={settings.notifications}
            onChange={(v) => setSettings({ notifications: v })}
            last
          />
        </ListCard>
        <Card>
          <Txt v="label" c="muted" style={{ marginBottom: space.sm }}>
            {t('Language')}
          </Txt>
          <Segmented
            label={t('Language')}
            value={settings.language}
            onChange={(language) => setSettings({ language })}
            options={[
              { value: 'en', label: 'English' },
              { value: 'fr', label: 'Français' },
            ]}
          />
          <Txt v="label" c="muted" style={{ marginVertical: space.sm }}>
            {t('Appearance')}
          </Txt>
          <Segmented
            label={t('Appearance')}
            value={settings.theme}
            onChange={(theme) => setSettings({ theme })}
            options={[
              { value: 'dark', label: t('Dark') },
              { value: 'light', label: t('Light') },
              { value: 'system', label: t('System') },
            ]}
          />
        </Card>
      </Section>

      <Section title={t('Demo data')}>
        <Card>
          <Txt v="small" c="muted" style={{ marginBottom: space.md }}>
            {sourceKind === 'api'
              ? t('You’re on the live Nimbus API, shared with the Activate web demo. Accounts and orders are fictional.')
              : t('You’re on the offline demo. Everything runs on this device.')}
          </Txt>
          <Segmented
            label={t('Data source')}
            value={wantsMock ? 'mock' : 'auto'}
            onChange={() => setConfirm('source')}
            options={[
              { value: 'auto', label: t('Live API') },
              { value: 'mock', label: t('Offline demo') },
            ]}
          />
        </Card>
      </Section>

      <Section title={t('More')}>
        <ListCard>
          <Row icon="people-outline" title={t('Refer a friend')} onPress={() => router.push('/help/referrals')} />
          <Row icon="chatbox-ellipses-outline" title={t('Tell us how we’re doing')} onPress={() => router.push('/help/survey')} />
          <Row
            icon="information-circle-outline"
            title={t('App version')}
            value={`${Constants.expoConfig?.version ?? '1.0.0'} (${Platform.OS})`}
          />
          <Row icon="log-out-outline" title={t('Log out')} onPress={() => setConfirm('logout')} />
          <Row
            icon="refresh-outline"
            title={t('Reset demo')}
            subtitle={t('Clear all data and start from the welcome screen')}
            danger
            onPress={() => setConfirm('reset')}
            last
          />
        </ListCard>
      </Section>

      <Sheet open={confirm === 'logout'} onClose={() => setConfirm(null)} title={t('Log out?')}>
        <Txt c="muted">
          {live
            ? t('Sign back in any time with a code sent to {email}.', { email: user?.email ?? '' })
            : t('Sign back in with any email. Your demo account stays on this device.')}
        </Txt>
        <Button
          label={t('Log out')}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            await signOutEverywhere();
            setBusy(false);
            setConfirm(null);
            router.replace({ pathname: '/onboarding/auth', params: { mode: 'signin' } });
          }}
        />
        <Button variant="secondary" label={t('Cancel')} onPress={() => setConfirm(null)} />
      </Sheet>
      <Sheet open={confirm === 'reset'} onClose={() => setConfirm(null)} title={t('Reset the demo?')}>
        <Txt c="muted">
          {live
            ? t('This clears this device and signs you out. Seeded demo accounts, like Alex and Sam, also go back to how they started on the API.')
            : t('This clears your account, plan, payments and settings on this device.')}
        </Txt>
        <Button
          variant="danger"
          label={t('Reset demo')}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            const source = await getSource();
            await source.resetDemo();
            await signOutEverywhere();
            setBusy(false);
            setConfirm(null);
            router.replace('/welcome');
            setTimeout(resetDemo, 50);
          }}
        />
        <Button variant="secondary" label={t('Cancel')} onPress={() => setConfirm(null)} />
      </Sheet>
      <Sheet
        open={confirm === 'source'}
        onClose={() => setConfirm(null)}
        title={wantsMock ? t('Switch to the live API?') : t('Switch to the offline demo?')}>
        <Txt c="muted">
          {wantsMock
            ? t('The app will use the Nimbus API when it can reach it. You’ll be signed out and start again from the welcome screen.')
            : t('The app will use on-device data only, even when the API is reachable. You’ll be signed out and start again from the welcome screen.')}
        </Txt>
        <Button
          label={wantsMock ? t('Use the live API') : t('Use the offline demo')}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            await signOutEverywhere();
            resetJourney();
            resetDemo();
            setSettings({ dataSource: wantsMock ? 'auto' : 'mock' });
            await repickSource();
            setBusy(false);
            setConfirm(null);
            router.replace('/welcome');
          }}
        />
        <Button variant="secondary" label={t('Cancel')} onPress={() => setConfirm(null)} />
      </Sheet>
      {element}
    </Screen>
  );
}
