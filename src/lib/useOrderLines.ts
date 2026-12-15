import { useT } from '@/i18n';
import { usePlan, useApp } from '@/store/app';

/** Line items for the activation order, shared by review and summary. */
export function useOrderLines() {
  const t = useT();
  const plan = usePlan();
  const sim = useApp((s) => s.sim);
  const quoteLines = useApp((s) => s.quote?.lines);
  // Live API: show exactly what the server will charge, tax included.
  if (quoteLines) return quoteLines;
  return [
    { label: t('{plan} plan, first 30 days', { plan: plan?.name ?? '' }), amount: plan?.price ?? 0 },
    {
      label: sim === 'physical' ? t('Physical SIM + shipping') : sim === 'link' ? t('Linked SIM') : t('eSIM'),
      amount: 0,
      note: sim === 'physical' ? t('Free 2–3 day shipping') : undefined,
    },
    { label: t('Activation fee'), amount: 10 },
    { label: t('Online activation discount'), amount: -10 },
  ];
}
