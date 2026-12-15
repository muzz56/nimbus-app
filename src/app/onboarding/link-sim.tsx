import { LinkSimForm } from '@/components/LinkSimForm';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Card } from '@/components/ui';
import { getSource } from '@/data';
import { ensureQuote } from '@/data/session';
import { useT } from '@/i18n';
import { advance, TOTAL_STEPS } from '@/lib/flow';
import { useApp } from '@/store/app';

export default function LinkSim() {
  const t = useT();
  const set = useApp((s) => s.set);
  return (
    <Screen
      back
      step={{ n: 5, of: TOTAL_STEPS }}
      title={t('Link your SIM')}
      subtitle={t('Find the number under the barcode on the SIM card holder.')}>
      <Card tone="raised">
        <Txt v="small" c="muted">
          {t('Your SIM stays in the card until we confirm it. Then pop it into your phone.')}
        </Txt>
      </Card>
      <LinkSimForm
        cta={t('Link SIM')}
        onLinked={async (iccid) => {
          const source = await getSource();
          const quote = await source.selectSim((await ensureQuote()).id, 'link', iccid);
          set({ iccid, sim: 'link', quote });
          advance('/onboarding/number');
        }}
      />
    </Screen>
  );
}
