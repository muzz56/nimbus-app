import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { onlyDigits } from '@/lib/format';
import { radius, useColors } from '@/theme';

import { Txt } from './Txt';
import { Button, Card } from './ui';

/** Scans the barcode printed on a SIM card with expo-camera (iOS and Android). */
export function SimScanner({ onScan }: { onScan: (iccid: string) => void }) {
  const t = useT();
  const c = useColors();
  const [permission, request] = useCameraPermissions();
  const done = useRef(false);

  if (!permission) return null;
  if (!permission.granted) {
    return (
      <Card>
        <Txt v="h3">{t('Scan the barcode on your SIM card')}</Txt>
        <Txt v="small" c="muted" style={{ marginVertical: 8 }}>
          {t('Allow camera access to scan, or type the number below.')}
        </Txt>
        <Button variant="secondary" icon="camera-outline" label={t('Allow camera')} onPress={request} />
      </Card>
    );
  }

  return (
    <View style={[styles.wrap, { borderColor: c.line }]}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['code128', 'code39', 'ean13', 'qr', 'pdf417', 'datamatrix'] }}
        onBarcodeScanned={({ data }) => {
          const digits = onlyDigits(data);
          if (done.current || digits.length < 19) return;
          done.current = true;
          onScan(digits.slice(0, 20));
        }}
        accessibilityLabel={t('Camera viewfinder for the SIM barcode')}
      />
      <View pointerEvents="none" style={[styles.target, { borderColor: c.accent }]} />
      <View style={[styles.caption, { backgroundColor: c.scrim }]}>
        <Txt v="small" center>
          {t('Line up the barcode inside the box')}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 240, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  target: { width: '80%', height: 80, borderWidth: 2, borderRadius: radius.sm },
  caption: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 8 },
});
