import type { ReactNode } from 'react';

/** On iOS and Android the app is the device. The web version adds a phone frame. */
export function DeviceFrame({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
