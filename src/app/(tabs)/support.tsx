import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, Field, ListCard, Row, Section } from '@/components/ui';
import { HELP_TOPICS } from '@/data/catalog';
import { useT } from '@/i18n';
import { generic } from '@/lib/api';
import { space, useColors } from '@/theme';

export default function Support() {
  const t = useT();
  const c = useColors();
  const [q, setQ] = useState('');
  const [contact, setContact] = useState(false);
  const [chatSent, setChatSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const topics = HELP_TOPICS.filter(
    (h) => !q || `${t(h.title)} ${h.body.map((b) => t(b)).join(' ')}`.toLowerCase().includes(q.toLowerCase()),
  );

  const startChat = async () => {
    setBusy(true);
    await generic(900);
    setBusy(false);
    setChatSent(true);
  };

  return (
    <Screen tab title={t('Support')} subtitle={t('Answers in a tap, people when you need them.')}>
      <Field label={t('Search help')} value={q} onChangeText={setQ} placeholder={t('eSIM, roaming, payments…')} autoCorrect={false} />
      <Section title={t('Help topics')}>
        <ListCard>
          {topics.map((h, i) => (
            <Row
              key={h.id}
              icon={`${h.icon}-outline`}
              title={t(h.title)}
              onPress={() => router.push(`/help/${h.id}` as Href)}
              last={i === topics.length - 1}
            />
          ))}
          {!topics.length ? (
            <Txt c="muted" style={{ padding: space.lg }}>
              {t('No topics match “{q}”.', { q })}
            </Txt>
          ) : null}
        </ListCard>
      </Section>

      <Card tone="raised">
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Icon name="headset-outline" size={28} c="accent" />
          <View style={{ flex: 1 }}>
            <Txt v="h3">{t('Still stuck?')}</Txt>
            <Txt v="small" c="muted">
              {t('Chat, call or email the Nimbus team.')}
            </Txt>
          </View>
        </View>
        <Button label={t('Contact us')} icon="chatbubbles-outline" onPress={() => setContact(true)} style={{ marginTop: space.md }} />
      </Card>

      <Section title={t('More')}>
        <ListCard>
          <Row
            icon="gift-outline"
            title={t('Refer a friend')}
            subtitle={t('You both get $10')}
            onPress={() => router.push('/help/referrals')}
          />
          <Row
            icon="chatbox-ellipses-outline"
            title={t('Quick survey')}
            subtitle={t('2 questions, 100 points')}
            onPress={() => router.push('/help/survey')}
            last
          />
        </ListCard>
      </Section>

      <Sheet
        open={contact}
        onClose={() => {
          setContact(false);
          setChatSent(false);
        }}
        title={t('Contact us')}>
        {chatSent ? (
          <Card tone="brand">
            <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
              <Icon name="checkmark-circle" c="success" />
              <Txt v="small" style={{ flex: 1 }} accessibilityLiveRegion="polite">
                {t('You’re in the queue. An agent usually replies in about 2 minutes. (Demo: nobody will reply.)')}
              </Txt>
            </View>
          </Card>
        ) : null}
        <ListCard>
          <Row icon="chatbubbles-outline" title={t('Chat with us')} subtitle={t('8am–10pm, every day')} onPress={startChat} />
          <Row
            icon="call-outline"
            title={t('Call 611')}
            subtitle={t('From your Nimbus phone, free')}
            onPress={() => (Platform.OS === 'web' ? toast(t('Dial 611 from your Nimbus phone')) : Linking.openURL('tel:611'))}
          />
          <Row
            icon="mail-outline"
            title={t('Email')}
            subtitle="help@nimbus.example"
            onPress={() => toast(t('Demo: email is not sent anywhere'))}
          />
          <Row
            icon="people-outline"
            title={t('Community forum')}
            subtitle={t('Ask other members')}
            onPress={() => toast(t('The forum is fictional too'))}
            last
          />
        </ListCard>
        {busy ? (
          <Txt v="small" c="muted" center>
            {t('Connecting…')}
          </Txt>
        ) : null}
        <View style={{ height: 1, backgroundColor: c.line }} />
        <Txt v="small" c="muted" center>
          {t('Fictional brand and data.')}
        </Txt>
      </Sheet>
    </Screen>
  );
}
