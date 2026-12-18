import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import { SchibstedGrotesk_700Bold, useFonts } from '@expo-google-fonts/schibsted-grotesk';

/** True once the app's fonts are ready (or failed to load, so the app still opens). */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    SchibstedGrotesk_700Bold,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
  });
  return loaded || !!error;
}
