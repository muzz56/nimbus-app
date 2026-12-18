import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

/** On iOS and Android the app is the device. The web version adds a phone frame. */
export function DeviceFrame({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** The width the app is laid out at. */
export const useScreenWidth = () => useWindowDimensions().width;
