import { useT } from '@/i18n';

import { Notice } from './ui';

/** The web build skips the camera: SIM numbers are typed in instead. */
export function SimScanner(_: { onScan: (iccid: string) => void }) {
  const t = useT();
  return (
    <Notice
      icon="camera-outline"
      text={t('Barcode scanning uses the camera in the iOS and Android app. On the web, type the number printed under the barcode.')}
    />
  );
}
