import { useCallback } from 'react';

import { useApp } from '@/store/app';
import { fr } from './fr';

/**
 * English strings are the keys. French lookups fall back to English, so a
 * missing translation never breaks the UI. `{name}` placeholders are filled from `vars`.
 */
export function translate(lang: 'en' | 'fr', key: string, vars?: Record<string, string | number>) {
  let out = lang === 'fr' ? (fr[key] ?? key) : key;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

export function useT() {
  const lang = useApp((s) => s.settings.language);
  return useCallback((key: string, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
}

export const useLang = () => useApp((s) => s.settings.language);
