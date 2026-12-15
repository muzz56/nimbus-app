import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { Button, Card, Field } from '@/components/ui';
import { SURVEY } from '@/data/catalog';
import { useT } from '@/i18n';
import { generic } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/flow';
import { useApp } from '@/store/app';
import { radius, space, useColors } from '@/theme';

const SCALE = [1, 2, 3, 4, 5];

export default function Survey() {
  const t = useT();
  const c = useColors();
  const { survey, points, set } = useApp();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const complete = SURVEY.every((q) => answers[q.id]);

  if (survey) {
    return (
      <Screen back title={t('Thanks!')}>
        <Txt c="muted">{t('You already shared your feedback. We read every response.')}</Txt>
        <Button label={t('Done')} onPress={() => goBack('/support')} />
      </Screen>
    );
  }

  const submit = async () => {
    setBusy(true);
    await generic(800);
    setBusy(false);
    set({ survey: answers, points: points + 100 });
    haptic.success();
    toast(t('Thanks! 100 points added'));
    goBack('/support');
  };

  return (
    <Screen
      back
      title={t('Quick survey')}
      subtitle={t('Two questions. Earn 100 points.')}
      footer={<Button label={t('Submit')} disabled={!complete} loading={busy} onPress={submit} />}>
      {SURVEY.map((q) => (
        <Card key={q.id}>
          <Txt v="h3" nativeID={`q-${q.id}`}>
            {t(q.question)}
          </Txt>
          <View
            accessibilityRole="radiogroup"
            aria-labelledby={`q-${q.id}`}
            style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
            {SCALE.map((n) => {
              const on = answers[q.id] === n;
              return (
                <Pressable
                  key={n}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={t('{n} out of 5', { n })}
                  onPress={() => {
                    haptic.tap();
                    setAnswers({ ...answers, [q.id]: n });
                  }}
                  style={{
                    flex: 1,
                    minHeight: 48,
                    borderRadius: radius.md,
                    borderWidth: 1.5,
                    borderColor: on ? c.accent : c.line,
                    backgroundColor: on ? c.accent : c.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Txt v="h3" c={on ? 'onAccent' : 'ink'}>
                    {n}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <Txt v="small" c="muted">
              {t('Not at all')}
            </Txt>
            <Txt v="small" c="muted">
              {t('Very')}
            </Txt>
          </View>
        </Card>
      ))}
      <Field
        label={t('Anything else? (optional)')}
        value={comment}
        onChangeText={setComment}
        multiline
        style={{ minHeight: 96, paddingTop: 14, textAlignVertical: 'top' }}
      />
    </Screen>
  );
}
