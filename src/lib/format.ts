const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const fmtMoney = (n: number) => money.format(n);

export const fmtDate = (iso: string, lang: 'en' | 'fr' = 'en') =>
  new Date(iso).toLocaleDateString(lang === 'fr' ? 'fr-CA' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

/** "Today", "Yesterday", "3 days ago", then a short date. */
export const fmtRelative = (iso: string, lang: 'en' | 'fr' = 'en') => {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(new Date(iso))) / 86_400_000);
  const fr = lang === 'fr';
  if (days <= 0) return fr ? 'Aujourd’hui' : 'Today';
  if (days === 1) return fr ? 'Hier' : 'Yesterday';
  if (days < 7) return fr ? `Il y a ${days} jours` : `${days} days ago`;
  return new Date(iso).toLocaleDateString(fr ? 'fr-CA' : 'en-US', { month: 'short', day: 'numeric' });
};

export const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));

export const addDays = (days: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

/** 4155550123 -> (415) 555-0123 */
export const fmtPhone = (digits: string) => {
  const d = digits.replace(/\D/g, '').slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
};

export const onlyDigits = (s: string) => s.replace(/\D/g, '');

export const fmtCard = (s: string) =>
  onlyDigits(s)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

export const fmtExpiry = (s: string) => {
  const d = onlyDigits(s).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export const uid = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString(36).slice(-3).toUpperCase()}`;
