import { useEffect, useState } from 'react';

/**
 * Web: subsetted WOFF2 files from public/fonts (see scripts/subset-fonts.sh) instead of the
 * native TTFs. The production page declares and preloads them in its <head>, so they download
 * alongside the JavaScript; in development this hook adds the same @font-face rules itself.
 * The family names match the native ones, so styles don't change.
 */
const FAMILIES = [
  'SchibstedGrotesk_700Bold',
  'InstrumentSans_400Regular',
  'InstrumentSans_500Medium',
  'InstrumentSans_600SemiBold',
  'InstrumentSans_700Bold',
];
const BASE = process.env.EXPO_BASE_URL ?? '';
/** Waiting longer than this for a font costs more than showing the fallback. */
const MAX_WAIT_MS = 3000;

function declareFaces() {
  if (typeof document === 'undefined' || document.getElementById('nimbus-fonts')) return;
  const style = document.createElement('style');
  style.id = 'nimbus-fonts';
  style.textContent = FAMILIES.map(
    (f) => `@font-face{font-family:"${f}";src:url("${BASE}/fonts/${f}.woff2") format("woff2");font-display:swap}`,
  ).join('');
  document.head.appendChild(style);
}

const allLoaded = () => typeof document !== 'undefined' && FAMILIES.every((f) => document.fonts.check(`16px "${f}"`));

export function useAppFonts(): boolean {
  const [ready, setReady] = useState(allLoaded);
  useEffect(() => {
    if (ready) return;
    declareFaces();
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        setReady(true);
      }
    };
    const timer = setTimeout(finish, MAX_WAIT_MS);
    Promise.all(FAMILIES.map((f) => document.fonts.load(`16px "${f}"`)))
      .catch(() => undefined)
      .then(finish);
    return () => clearTimeout(timer);
  }, [ready]);
  return ready;
}
