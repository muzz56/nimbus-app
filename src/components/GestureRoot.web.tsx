import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

/**
 * Web: no handler-driven gestures run here, and Gesture Handler's root is a plain View on the
 * web anyway. Using a View keeps the library (about 270 KB) out of the first-load chunks.
 */
export function GestureRoot({ style, children }: { style?: ViewStyle; children: ReactNode }) {
  return <View style={style}>{children}</View>;
}
