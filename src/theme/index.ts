import { useColorScheme } from 'react-native';

import { useApp } from '@/store/app';
import { palettes, type Palette, type SchemeName } from './tokens';

export * from './tokens';

/** Dark is the default; the user can switch to light or follow the system in Account. */
export function useScheme(): SchemeName {
  const pref = useApp((s) => s.settings.theme);
  const system = useColorScheme();
  if (pref === 'system') return system === 'light' ? 'light' : 'dark';
  return pref;
}

export function useColors(): Palette {
  return palettes[useScheme()];
}
