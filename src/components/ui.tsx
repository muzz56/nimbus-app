import { forwardRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { useT } from '@/i18n';
import { fmtMoney } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { fonts, type Palette, radius, space, TOUCH, useColors } from '@/theme';

import { Icon } from './Icon';
import { Txt } from './Txt';

/* ------------------------------------------------------------------ Button */

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
  a11yHint?: string;
  /** Overrides the spoken label when several buttons share the same text. */
  a11yLabel?: string;
};

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, small, style, a11yHint, a11yLabel }: ButtonProps) {
  const c = useColors();
  const off = disabled || loading;
  const bg = { primary: c.accent, secondary: c.raised, ghost: 'transparent', danger: 'transparent' }[variant];
  const fg: keyof Palette = variant === 'primary' ? 'onAccent' : variant === 'danger' ? 'bad' : variant === 'ghost' ? 'accent' : 'ink';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityHint={a11yHint}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: bg },
        variant === 'secondary' && { borderWidth: 1, borderColor: c.line },
        variant === 'danger' && { borderWidth: 1, borderColor: c.bad },
        off && { opacity: 0.5 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={c[fg]} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={20} c={fg} /> : null}
          <Txt v="h3" c={fg} numberOfLines={1}>
            {label}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Card */

export function Card({ children, style, tone }: { children: ReactNode; style?: ViewStyle; tone?: 'raised' | 'accent' }) {
  const c = useColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: tone === 'raised' ? c.raised : c.surface, borderColor: tone === 'accent' ? c.accent : c.line },
        style,
      ]}>
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------ Field */

type FieldProps = TextInputProps & { label: string; error?: string | null; hint?: string; right?: ReactNode };

export const Field = forwardRef<TextInputInstance, FieldProps>(function Field({ label, error, hint, right, style, ...rest }, ref) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Txt v="label" c="muted">
        {label}
      </Txt>
      <View style={[styles.inputWrap, { backgroundColor: c.surface, borderColor: error ? c.bad : c.line }]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          aria-invalid={!!error}
          placeholderTextColor={c.muted}
          selectionColor={c.accent}
          style={[styles.input, { color: c.ink }, style]}
          {...rest}
        />
        {right}
      </View>
      {error ? (
        <Txt v="small" c="bad" accessibilityLiveRegion="polite" role="alert">
          {error}
        </Txt>
      ) : hint ? (
        <Txt v="small" c="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
});

/* ------------------------------------------------------------------ Choice (radio card) */

type ChoiceProps = {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  icon?: string;
  right?: ReactNode;
  badge?: string;
  children?: ReactNode;
};

export function Choice({ title, subtitle, selected, onPress, icon, right, badge, children }: ChoiceProps) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[title, subtitle, badge].filter(Boolean).join(', ')}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.choice,
        { backgroundColor: selected ? c.raised : c.surface, borderColor: selected ? c.accent : c.line },
        pressed && { opacity: 0.9 },
      ]}>
      <View style={styles.rowCenter}>
        {icon ? (
          <View style={[styles.iconBubble, { backgroundColor: c.raised }]}>
            <Icon name={icon} c="accent" />
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={[styles.rowCenter, { gap: space.sm }]}>
            <Txt v="h3">{title}</Txt>
            {badge ? <Badge label={badge} /> : null}
          </View>
          {subtitle ? (
            <Txt v="small" c="muted">
              {subtitle}
            </Txt>
          ) : null}
        </View>
        {right}
        <View style={[styles.radio, { borderColor: selected ? c.accent : c.muted }]}>
          {selected ? <View style={[styles.radioDot, { backgroundColor: c.accent }]} /> : null}
        </View>
      </View>
      {children}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Rows */

type RowProps = {
  title: string;
  subtitle?: string;
  icon?: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
};

export function Row({ title, subtitle, icon, value, onPress, danger, last }: RowProps) {
  const c = useColors();
  const content = (
    <>
      {icon ? <Icon name={icon} c={danger ? 'bad' : 'accent'} /> : null}
      <View style={{ flex: 1 }}>
        <Txt v="h3" c={danger ? 'bad' : 'ink'}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="small" c="muted">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {value ? (
        <Txt v="small" c="muted">
          {value}
        </Txt>
      ) : null}
      {onPress ? <Icon name="chevron-forward" size={18} c="muted" /> : null}
    </>
  );
  const style = [styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }];
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [style, pressed && { backgroundColor: c.raised }]}>
      {content}
    </Pressable>
  );
}

export function ToggleRow({
  title,
  subtitle,
  icon,
  value,
  onChange,
  last,
}: {
  title: string;
  subtitle?: string;
  icon?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  const c = useColors();
  return (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
      {icon ? <Icon name={icon} c="accent" /> : null}
      <View style={{ flex: 1 }}>
        <Txt v="h3">{title}</Txt>
        {subtitle ? (
          <Txt v="small" c="muted">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={title}
        accessibilityHint={subtitle}
        value={value}
        onValueChange={(v) => {
          haptic.tap();
          onChange(v);
        }}
        trackColor={{ false: c.line, true: c.accentStrong }}
        thumbColor={value ? c.ink : c.muted}
        {...({ activeThumbColor: c.ink } as object)}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ Checkbox */

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onChange(!checked);
      }}
      style={[styles.rowCenter, { gap: space.md, minHeight: TOUCH, alignItems: 'flex-start', paddingVertical: space.sm }]}>
      <View style={[styles.box, { borderColor: checked ? c.accent : c.muted, backgroundColor: checked ? c.accent : 'transparent' }]}>
        {checked ? <Icon name="checkmark" size={16} c="onAccent" /> : null}
      </View>
      <Txt v="small" style={{ flex: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Chips & segmented */

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[styles.chip, { backgroundColor: selected ? c.accent : c.surface, borderColor: selected ? c.accent : c.line }]}>
      <Txt v="label" c={selected ? 'onAccent' : 'ink'}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const c = useColors();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.segment, { backgroundColor: c.surface, borderColor: c.line }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.label}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={[styles.segItem, on && { backgroundColor: c.raised, borderColor: c.accent, borderWidth: 1 }]}>
            <Txt v="label" c={on ? 'ink' : 'muted'}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ Small bits */

export function Badge({ label, tone = 'warm' }: { label: string; tone?: keyof Palette }) {
  const c = useColors();
  return (
    <View style={[styles.badge, { borderColor: c[tone] }]}>
      <Txt v="label" c={tone} style={{ fontSize: 11, lineHeight: 14 }}>
        {label}
      </Txt>
    </View>
  );
}

export function Notice({ text, tone = 'sky', icon = 'information-circle' }: { text: string; tone?: keyof Palette; icon?: string }) {
  const c = useColors();
  return (
    <View style={[styles.notice, { borderColor: c[tone], backgroundColor: c.surface }]}>
      <Icon name={icon} size={20} c={tone} />
      <Txt v="small" style={{ flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

export function Section({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      {title ? (
        <View style={[styles.rowCenter, { justifyContent: 'space-between' }]}>
          <Txt v="label" c="muted" accessibilityRole="header">
            {title.toUpperCase()}
          </Txt>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function ListCard({ children }: { children: ReactNode }) {
  const c = useColors();
  return <View style={[styles.listCard, { backgroundColor: c.surface, borderColor: c.line }]}>{children}</View>;
}

export type SummaryLine = { label: string; amount: number; note?: string };

export function OrderSummary({ lines, totalLabel, title }: { lines: SummaryLine[]; totalLabel?: string; title?: string }) {
  const t = useT();
  const c = useColors();
  const total = lines.reduce((s, l) => s + l.amount, 0);
  return (
    <Card>
      <Txt v="h3" style={{ marginBottom: space.sm }}>
        {title ?? t('Order summary')}
      </Txt>
      {lines.map((l) => (
        <View key={l.label} style={styles.sumLine}>
          <View style={{ flex: 1 }}>
            <Txt v="small">{l.label}</Txt>
            {l.note ? (
              <Txt v="small" c="muted">
                {l.note}
              </Txt>
            ) : null}
          </View>
          <Txt v="mono" c={l.amount < 0 ? 'ok' : 'ink'}>
            {l.amount < 0 ? `−${fmtMoney(-l.amount)}` : fmtMoney(l.amount)}
          </Txt>
        </View>
      ))}
      <View style={[styles.sumLine, { borderTopWidth: 1, borderTopColor: c.line, marginTop: space.sm, paddingTop: space.md }]}>
        <Txt v="h3" style={{ flex: 1 }}>
          {totalLabel ?? t('Total today')}
        </Txt>
        <Txt v="h2" accessibilityLabel={`${totalLabel ?? t('Total today')} ${fmtMoney(Math.max(0, total))}`}>
          {fmtMoney(Math.max(0, total))}
        </Txt>
      </View>
      <Txt v="small" c="muted" style={{ marginTop: space.xs }}>
        {t('Demo only. No real payment is taken.')}
      </Txt>
    </Card>
  );
}

export const Gap = ({ h = space.lg }: { h?: number }) => <View style={{ height: h }} />;

const styles = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  btnSmall: { minHeight: TOUCH - 4, paddingHorizontal: space.lg },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, paddingRight: space.sm },
  input: { flex: 1, minHeight: 52, paddingHorizontal: space.lg, fontSize: 17, fontFamily: fonts.medium, outlineStyle: 'none' } as never,
  choice: { borderWidth: 1.5, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  iconBubble: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg, paddingVertical: space.sm },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  chip: {
    minHeight: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.pill, padding: 4, gap: 4 },
  segItem: { flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  badge: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  notice: { flexDirection: 'row', gap: space.md, borderWidth: 1, borderRadius: radius.md, padding: space.md, alignItems: 'flex-start' },
  listCard: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  sumLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: 6 },
});
