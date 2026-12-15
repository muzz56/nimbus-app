import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { HELP_TOPICS } from '@/data/catalog';
import { useT } from '@/i18n';
import { space, useColors } from '@/theme';

export default function HelpTopic() {
  const t = useT();
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const topic = HELP_TOPICS.find((h) => h.id === id);
  const [voted, setVoted] = useState(false);

  if (!topic) {
    return (
      <Screen back title={t('Topic not found')}>
        <Button label={t('Back to support')} onPress={() => router.replace('/support')} />
      </Screen>
    );
  }
  return (
    <Screen back title={t(topic.title)}>
      <Card>
        {topic.body.map((line, i) => (
          <View key={line} style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.sm }}>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: c.raised,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Txt v="label">{i + 1}</Txt>
            </View>
            <Txt style={{ flex: 1 }}>{t(line)}</Txt>
          </View>
        ))}
      </Card>
      <Card>
        <Txt v="h3">{voted ? t('Thanks for the feedback!') : t('Was this helpful?')}</Txt>
        {!voted ? (
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
            {[t('Yes'), t('No')].map((label) => (
              <Button
                key={label}
                small
                variant="secondary"
                label={label}
                style={{ flex: 1 }}
                onPress={() => {
                  setVoted(true);
                  toast(t('Thanks for the feedback!'));
                }}
              />
            ))}
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}
