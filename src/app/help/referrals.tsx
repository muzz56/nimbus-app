import * as Clipboard from 'expo-clipboard';
import { Platform, Share, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, ListCard, Row, Section } from '@/components/ui';
import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

const FRIENDS = [
  { name: 'Jordan P.', status: 'Joined · $10 earned' },
  { name: 'Sam K.', status: 'Invited · waiting' },
];

export default function Referrals() {
  const t = useT();
  const c = useColors();
  const user = useApp((s) => s.user);
  const code = `NIMBUS-${(user?.name ?? 'FRIEND').split(' ')[0].toUpperCase().slice(0, 6)}${(user?.email.length ?? 7) * 7}`;
  const link = `https://nimbus.example/r/${code}`;
  const message = t('Join me on Nimbus Mobile and we both get $10 credit: {link}', { link });

  const share = async () => {
    haptic.light();
    try {
      if (Platform.OS === 'web') {
        const nav = globalThis.navigator as Navigator | undefined;
        if (nav?.share) {
          await nav.share({ title: 'Nimbus Mobile', text: message, url: link });
          return;
        }
        await Clipboard.setStringAsync(link);
        toast(t('Link copied'));
        return;
      }
      await Share.share({ message });
    } catch {
      // The user closed the share sheet.
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(link);
    haptic.success();
    toast(t('Link copied'));
  };

  return (
    <Screen back title={t('Refer a friend')} subtitle={t('Give $10, get $10 and 500 points for each friend who joins.')}>
      <Card tone="accent">
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Icon name="gift" size={40} c="warm" />
          <Txt v="label" c="muted">
            {t('Your referral link')}
          </Txt>
          <Txt v="mono" c="accent" selectable center>
            {link}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
          <Button small label={t('Share link')} icon="share-outline" onPress={share} style={{ flex: 1 }} />
          <Button small variant="secondary" label={t('Copy')} icon="copy-outline" onPress={copy} style={{ flex: 1 }} />
        </View>
      </Card>
      <Section title={t('Your referrals')}>
        <ListCard>
          {FRIENDS.map((f, i) => (
            <Row key={f.name} icon="person-outline" title={f.name} subtitle={t(f.status)} last={i === FRIENDS.length - 1} />
          ))}
        </ListCard>
      </Section>
      <View style={{ flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: 12, backgroundColor: c.surface }}>
        <Icon name="information-circle-outline" c="muted" />
        <Txt v="small" c="muted" style={{ flex: 1 }}>
          {t('Credit lands after your friend’s first renewal. Fictional programme: nothing is paid out.')}
        </Txt>
      </View>
    </Screen>
  );
}
