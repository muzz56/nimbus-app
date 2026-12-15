import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Button, Chip, Choice, Section, Segmented, Skeleton } from '@/components/ui';
import { AREA_CODES } from '@/data/catalog';
import { useT } from '@/i18n';
import { suggestNumbers } from '@/lib/api';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { fmtPhone } from '@/lib/format';
import { useApp } from '@/store/app';
import { space, useColors } from '@/theme';

export default function NumberStep() {
  const t = useT();
  const c = useColors();
  const set = useApp((s) => s.set);
  const [mode, setMode] = useState<'new' | 'port'>('new');
  const [area, setArea] = useState(AREA_CODES[2]);
  const [options, setOptions] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [batch, setBatch] = useState(0);
  const [portKind, setPortKind] = useState<'mobile' | 'landline'>('mobile');

  /** Asks for a fresh set of numbers; the effect below does the fetching. */
  const refresh = (ac = area) => {
    setLoading(true);
    setPicked(null);
    setArea(ac);
    setBatch((b) => b + 1);
  };

  useEffect(() => {
    let live = true;
    suggestNumbers(area).then((nums) => {
      if (!live) return;
      setOptions(nums);
      setPicked(nums[0]);
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [area, batch]);

  const next = () => {
    if (mode === 'port') return router.push({ pathname: '/onboarding/port', params: { kind: portKind } });
    if (!picked) return;
    set({ number: { mode: 'new', value: picked } });
    advance('/onboarding/payment');
  };

  return (
    <Screen
      back
      step={{ n: 6, of: TOTAL_STEPS }}
      title={t('Choose your number')}
      subtitle={t('Get a new number or bring the one you have.')}
      footer={<Button label={t('Continue')} disabled={mode === 'new' && !picked} onPress={next} />}>
      <Segmented
        label={t('Number options')}
        value={mode}
        onChange={setMode}
        options={[
          { value: 'new', label: t('New number') },
          { value: 'port', label: t('Keep my number') },
        ]}
      />
      {mode === 'new' ? (
        <>
          <Section title={t('Area code')}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              {AREA_CODES.map((ac) => (
                <Chip key={ac} label={ac} selected={ac === area} onPress={() => refresh(ac)} />
              ))}
            </ScrollView>
          </Section>
          <Section
            title={t('Pick one of these numbers')}
            action={<Button small variant="ghost" icon="refresh" label={t('More')} onPress={() => refresh()} disabled={loading} />}>
            {loading ? (
              <View style={{ gap: space.sm }} accessibilityRole="progressbar" accessibilityLabel={t('Finding numbers')}>
                {[0, 1, 2, 3].map((i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: 14, borderWidth: 1, borderColor: c.line }}>
                    <Skeleton w={36} h={36} r={10} />
                    <Skeleton w="45%" h={16} />
                  </View>
                ))}
              </View>
            ) : (
              <View accessibilityRole="radiogroup" accessibilityLabel={t('Suggested numbers')} style={{ gap: space.sm }}>
                {options.map((n) => (
                  <Choice key={n} icon="call-outline" title={fmtPhone(n)} selected={picked === n} onPress={() => setPicked(n)} />
                ))}
              </View>
            )}
          </Section>
        </>
      ) : (
        <Section title={t('What kind of number is it?')}>
          <View accessibilityRole="radiogroup" accessibilityLabel={t('Number type')} style={{ gap: space.sm }}>
            <Choice
              icon="phone-portrait-outline"
              title={t('Mobile number')}
              subtitle={t('Moves over in minutes. Keep your old SIM active until it does.')}
              selected={portKind === 'mobile'}
              onPress={() => setPortKind('mobile')}
            />
            <Choice
              icon="call-outline"
              title={t('Home phone (landline)')}
              subtitle={t('Takes 1–3 business days. You get a temporary number meanwhile.')}
              selected={portKind === 'landline'}
              onPress={() => setPortKind('landline')}
            />
          </View>
        </Section>
      )}
    </Screen>
  );
}
