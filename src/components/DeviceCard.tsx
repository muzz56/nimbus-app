import { StyleSheet, View } from 'react-native';

import { useLang, useT } from '@/i18n';
import { fmtDate, fmtMoney } from '@/lib/format';
import type { LineDevice } from '@/store/app';
import { radius, space, useColors } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';
import { Card } from './ui';

/** "Glacier · 256 GB": the finish and storage, whichever the API sent. */
export const deviceDetails = (d: LineDevice) => [d.color, d.storage].filter(Boolean).join(' · ');

/** The phone on the customer's line (live API), with what's left to pay on it. */
export function DeviceCard({ device }: { device: LineDevice }) {
  const t = useT();
  const lang = useLang();
  const c = useColors();
  const f = device.financing;
  const details = deviceDetails(device);
  const payLine = f
    ? f.monthsLeft > 0
      ? t('{monthly}/mo · {n} payments left ({remaining})', { monthly: fmtMoney(f.monthly), n: String(f.monthsLeft), remaining: fmtMoney(f.remaining) })
      : t('Paid off')
    : t('Paid in full');

  return (
    <Card>
      <View
        style={styles.row}
        accessible
        accessibilityLabel={[t('Your phone'), device.name, details, payLine].filter(Boolean).join(', ')}>
        <View style={[styles.tile, { backgroundColor: c.brandSoft }]}>
          <Icon name="phone-portrait" size={22} c="brandText" />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="h3">{device.name}</Txt>
          {details ? (
            <View style={styles.details}>
              {device.hex ? <View style={[styles.swatch, { backgroundColor: device.hex, borderColor: c.subtle }]} /> : null}
              <Txt v="small" c="muted">
                {details}
              </Txt>
            </View>
          ) : null}
          <Txt v="small" c="muted">
            {payLine}
          </Txt>
          {device.since ? (
            <Txt v="small" c="subtle">
              {t('Since {date}', { date: fmtDate(device.since, lang) })}
            </Txt>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tile: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
});
