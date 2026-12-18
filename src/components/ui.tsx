import { forwardRef, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  type HostInstance,
  type PressableStateCallbackType,
  StyleSheet,
  Switch,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { refreshAccount, useSync } from '@/data/session';
import { useT } from '@/i18n';
import { fmtMoney } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { fonts, motion, type Palette, radius, shadow, space, type Tone, toneColors, TOUCH, useColors, useScheme } from '@/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Txt } from './Txt';

/** react-native-web adds hovered/focused to the Pressable state. */
type PressState = PressableStateCallbackType & { hovered?: boolean; focused?: boolean };

/* ------------------------------------------------------------------ Button */

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'tonal' | 'ghost' | 'danger';
  icon?: string;
  /** Icon after the label (e.g. a forward arrow). */
  iconRight?: string;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
  a11yHint?: string;
  /** Overrides the spoken label when several buttons share the same text. */
  a11yLabel?: string;
};

export function Button({ label, onPress, variant = 'primary', icon, iconRight, loading, disabled, small, style, a11yHint, a11yLabel }: ButtonProps) {
  const c = useColors();
  const off = disabled || loading;
  const bg = { primary: c.brand, secondary: c.secondary, tonal: c.raised, ghost: 'transparent', danger: c.dangerSoft }[variant];
  const bgPressed = { primary: c.brandPressed, secondary: c.lineStrong, tonal: c.lineStrong, ghost: c.raised, danger: c.dangerSoft }[variant];
  const dim = disabled && !loading;
  const fg: keyof Palette = dim ? 'subtle' : ({ primary: 'onBrand', secondary: 'onSecondary', tonal: 'ink', ghost: 'brandText', danger: 'danger' }[variant] as keyof Palette);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityHint={a11yHint}
      aria-busy={!!loading}
      disabled={off}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={(s) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: dim ? (variant === 'ghost' ? 'transparent' : c.raised) : s.pressed || s.hovered ? bgPressed : bg },
        variant === 'ghost' && { paddingHorizontal: small ? space.md : space.lg },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={c[fg]} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={small ? 18 : 20} c={fg} stroke={2} /> : null}
          <Txt v="h3" c={fg} numberOfLines={1} style={small && { fontSize: 15 }}>
            {label}
          </Txt>
          {iconRight ? <Icon name={iconRight} size={small ? 18 : 20} c={fg} stroke={2} /> : null}
        </>
      )}
    </PressableScale>
  );
}

/* ------------------------------------------------------------------ Card */

/** Grouped content. Dark: surface + hairline. Light: white + soft shadow. */
export function useCardStyle(tone?: 'raised' | 'brand' | 'selected'): ViewStyle {
  const c = useColors();
  const dark = useScheme() === 'dark';
  if (tone === 'brand') return { backgroundColor: c.brandSoft, borderWidth: 0 };
  if (tone === 'raised') return { backgroundColor: c.raised, borderWidth: 0 };
  if (tone === 'selected') return { backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.accent };
  // Grouped like platform settings: a tinted surface in dark mode (no outline), white on a soft shadow in light.
  return dark ? { backgroundColor: c.surface, borderWidth: 0 } : { backgroundColor: c.surface, borderWidth: 0, ...shadow.card };
}

export function Card({ children, style, tone }: { children: ReactNode; style?: ViewStyle; tone?: 'raised' | 'brand' | 'selected' }) {
  const toneStyle = useCardStyle(tone);
  return <View style={[styles.card, toneStyle, style]}>{children}</View>;
}

/* ------------------------------------------------------------------ Field */

type FieldProps = TextInputProps & { label: string; error?: string | null; hint?: string; right?: ReactNode };

export const Field = forwardRef<TextInputInstance, FieldProps>(function Field({ label, error, hint, right, style, onFocus, onBlur, ...rest }, ref) {
  const c = useColors();
  const dark = useScheme() === 'dark';
  const [focused, setFocused] = useState(false);
  const border = error ? c.danger : focused ? c.accent : dark ? c.line : c.lineStrong;
  const locked = rest.editable === false;
  return (
    <View style={{ gap: 6 }}>
      <Txt v="label" c="muted">
        {label}
      </Txt>
      <View
        style={[
          styles.inputWrap,
          { backgroundColor: dark ? c.raised : c.surface, borderColor: border, borderWidth: focused || error ? 1.5 : 1 },
          locked && { backgroundColor: 'transparent', borderColor: c.line, borderStyle: 'dashed' },
        ]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          aria-invalid={!!error}
          placeholderTextColor={c.subtle}
          selectionColor={c.accent}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: locked ? c.muted : c.ink }, style]}
          {...rest}
        />
        {locked ? <Icon name="lock-closed" size={16} c="subtle" /> : right}
      </View>
      {error ? (
        <View style={[styles.rowCenter, { gap: 6 }]}>
          <Icon name="alert-circle" size={16} c="danger" />
          <Txt v="small" c="danger" accessibilityLiveRegion="polite" role="alert" style={{ flex: 1 }}>
            {error}
          </Txt>
        </View>
      ) : hint ? (
        <Txt v="small" c="subtle">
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
  const base = useCardStyle();
  return (
    <PressableScale
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityLabel={[title, subtitle, badge].filter(Boolean).join(', ')}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      scaleTo={0.98}
      style={(s) => [
        styles.choice,
        base,
        selected && { borderWidth: 2, borderColor: c.accent, padding: space.lg - 2 },
        !selected && s.hovered && { borderColor: c.lineStrong },
      ]}>
      <View style={styles.rowCenter}>
        {icon ? (
          <View style={[styles.iconTile, { backgroundColor: selected ? c.brand : c.raised }]}>
            <Icon name={icon} c={selected ? 'onBrand' : 'ink'} />
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={[styles.rowCenter, { gap: space.sm }]}>
            <Txt v="h3">{title}</Txt>
            {badge ? <Badge label={badge} tone="brand" /> : null}
          </View>
          {subtitle ? (
            <Txt v="small" c="muted">
              {subtitle}
            </Txt>
          ) : null}
        </View>
        {right}
        <Radio on={selected} />
      </View>
      {children}
    </PressableScale>
  );
}

export function Radio({ on }: { on: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.radio, { borderColor: on ? c.accent : c.lineStrong, backgroundColor: on ? c.accent : 'transparent' }]}>
      {on ? <View style={[styles.radioDot, { backgroundColor: c.onAccent }]} /> : null}
    </View>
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

function IconTile({ name, danger }: { name: string; danger?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.rowTile, { backgroundColor: danger ? c.dangerSoft : c.raised }]}>
      <Icon name={name} size={18} c={danger ? 'danger' : 'ink'} />
    </View>
  );
}

/** Row separator, inset to start under the text when the row has an icon tile. */
function Divider({ inset }: { inset: boolean }) {
  const c = useColors();
  return <View pointerEvents="none" style={[styles.divider, { left: inset ? space.lg + 36 + space.md : space.lg, backgroundColor: c.line }]} />;
}

export function Row({ title, subtitle, icon, value, onPress, danger, last }: RowProps) {
  const c = useColors();
  const content = (
    <>
      {icon ? <IconTile name={icon} danger={danger} /> : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="h3" c={danger ? 'danger' : 'ink'} style={{ ...fonts.medium }}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="small" c="muted" numberOfLines={2}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {value ? (
        <Txt v="num" c="muted">
          {value}
        </Txt>
      ) : null}
      {onPress ? <Icon name="chevron-forward" size={18} c="subtle" /> : null}
    </>
  );
  const divider = last ? null : <Divider inset={!!icon} />;
  if (!onPress)
    return (
      <View style={styles.row}>
        {content}
        {divider}
      </View>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={(s: PressState) => [styles.row, (s.pressed || s.hovered) && { backgroundColor: c.raised }]}>
      {content}
      {divider}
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
  const switchRef = useRef<HostInstance>(null);
  useEffect(() => {
    // The row is the control. On web the Switch's own input would still take Tab focus and clicks.
    if (Platform.OS === 'web') (switchRef.current as unknown as HTMLElement | null)?.setAttribute('inert', '');
  }, []);
  // The whole row toggles, so the tap target is the 60 px row, not the 40x20 web switch.
  return (
    <Pressable
      accessibilityRole="switch"
      aria-checked={value}
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      onPress={() => {
        haptic.tap();
        onChange(!value);
      }}
      // react-native-web presses only buttons on Space; a switch should toggle on it too.
      {...({
        onKeyDown: (e: { key: string; preventDefault: () => void }) => {
          if (e.key !== ' ') return;
          e.preventDefault();
          haptic.tap();
          onChange(!value);
        },
      } as object)}
      style={(s: PressState) => [
        styles.row,
        (s.pressed || s.hovered) && { backgroundColor: c.raised },
      ]}>
      {icon ? <IconTile name={icon} /> : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="h3" style={{ ...fonts.medium }}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="small" c="muted">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      <View ref={switchRef} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch
          value={value}
          trackColor={{ false: c.lineStrong, true: c.success }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={c.lineStrong}
          {...({ activeThumbColor: '#FFFFFF' } as object)}
        />
      </View>
      {last ? null : <Divider inset={!!icon} />}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Checkbox */

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={checked}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onChange(!checked);
      }}
      style={[styles.rowCenter, { gap: space.md, minHeight: TOUCH, alignItems: 'flex-start', paddingVertical: space.sm }]}>
      <View style={[styles.box, { borderColor: checked ? c.accent : c.lineStrong, backgroundColor: checked ? c.accent : 'transparent' }]}>
        {checked ? <Icon name="checkmark" size={16} c="onAccent" stroke={3} /> : null}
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
    <PressableScale
      accessibilityRole="button"
      aria-pressed={selected}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={(s) => [
        styles.chip,
        {
          backgroundColor: selected ? c.accent : s.hovered || s.pressed ? c.lineStrong : c.raised,
        },
      ]}>
      <Txt v="label" tabular c={selected ? 'onAccent' : 'ink'}>
        {label}
      </Txt>
    </PressableScale>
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
  const dark = useScheme() === 'dark';
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  // The selection is one thumb that springs between options (transform only).
  const itemW = width ? (width - SEG_PAD * 2 - SEG_GAP * (options.length - 1)) / options.length : 0;
  const x = useSharedValue(0);
  const placed = useSharedValue(false);
  useEffect(() => {
    if (!itemW) return;
    const to = index * (itemW + SEG_GAP);
    if (!placed.value) {
      x.value = to;
      placed.value = true;
    } else x.value = withSpring(to, { ...motion.snap, reduceMotion: ReduceMotion.System });
  }, [index, itemW]); // eslint-disable-line react-hooks/exhaustive-deps
  const thumb = useAnimatedStyle(() => ({ opacity: placed.value ? 1 : 0, transform: [{ translateX: x.value }] }));
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.segment, { backgroundColor: dark ? c.sunken : c.raised }]}>
      {itemW ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.segThumb, { width: itemW, backgroundColor: dark ? c.lineStrong : c.surface }, !dark && shadow.card, thumb]}
        />
      ) : null}
      {options.map((o, i) => {
        const on = i === index;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            aria-selected={on}
            accessibilityLabel={o.label}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={[styles.segItem, on && !itemW && { backgroundColor: dark ? c.lineStrong : c.surface }]}>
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

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: string }) {
  const c = useColors();
  const { fg, bg } = toneColors(c, tone);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={12} c={fg} stroke={2.25} /> : null}
      <Txt v="caption" tabular c={fg} style={{ ...fonts.semibold }}>
        {label}
      </Txt>
    </View>
  );
}

const NOTICE_ICON: Record<Tone, string> = {
  brand: 'bulb',
  info: 'information-circle',
  success: 'checkmark-circle',
  warning: 'alert-circle',
  danger: 'alert-circle',
  neutral: 'information-circle',
};

export function Notice({ text, tone = 'info', icon, title }: { text: string; tone?: Tone; icon?: string; title?: string }) {
  const c = useColors();
  const { fg, bg } = toneColors(c, tone);
  return (
    <View
      style={[styles.notice, { backgroundColor: bg }]}
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'danger' ? 'polite' : undefined}>
      <Icon name={icon ?? NOTICE_ICON[tone]} size={18} c={fg} stroke={2} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Txt v="label">{title}</Txt> : null}
        <Txt v="small" c={title ? 'muted' : 'ink'}>
          {text}
        </Txt>
      </View>
    </View>
  );
}

/**
 * A failed data-source call: what happened, in plain words, plus a retry when trying
 * again can help. Pass `onRetry` only when the footer button isn't already the retry.
 */
export function ErrorNotice({ error, onRetry, busy }: { error: { message: string; retryable?: boolean } | null; onRetry?: () => void; busy?: boolean }) {
  const t = useT();
  if (!error) return null;
  return (
    <View style={{ gap: space.sm }}>
      <Notice tone="danger" icon="alert-circle" text={t(error.message)} />
      {onRetry && error.retryable ? <Button small variant="secondary" icon="refresh" label={t('Try again')} loading={busy} onPress={onRetry} /> : null}
    </View>
  );
}

/** Shown on the self-care tabs when refreshing account data from the API fails. */
export function SyncNotice() {
  const t = useT();
  const { status, error } = useSync();
  if (status !== 'error' || !error || error.kind === 'signed_out') return null;
  return (
    <View style={{ gap: space.sm }}>
      <Notice tone="warning" title={t('Showing your last saved details')} text={t(error.message)} />
      <Button small variant="secondary" icon="refresh" label={t('Refresh')} onPress={refreshAccount} />
    </View>
  );
}

/** Section heading: sentence case, quiet, with an optional trailing action. */
export function Section({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      {title ? (
        <View style={[styles.rowCenter, { justifyContent: 'space-between', minHeight: 24, paddingHorizontal: space.xs }]}>
          <Txt v="label" c="muted" accessibilityRole="header">
            {title}
          </Txt>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function ListCard({ children }: { children: ReactNode }) {
  const toneStyle = useCardStyle();
  return <View style={[styles.listCard, toneStyle]}>{children}</View>;
}

/** Money with a small top-aligned currency sign and quieter cents. */
export function Amount({ value, size = 44, c = 'ink', label }: { value: number; size?: number; c?: keyof Palette; label?: string }) {
  const colors = useColors();
  const neg = value < 0;
  const [whole, cents] = Math.abs(value).toFixed(2).split('.');
  const wholeFmt = Number(whole).toLocaleString('en-US');
  const small = Math.round(size * 0.5);
  return (
    <View
      accessible
      accessibilityLabel={`${label ? `${label} ` : ''}${neg ? '−' : ''}${fmtMoney(Math.abs(value))}`}
      style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      <Txt v="amount" c={c} style={{ fontSize: small, lineHeight: small * 1.25, marginTop: size * 0.1, marginRight: 1 }}>
        {neg ? '−$' : '$'}
      </Txt>
      <Txt v="amount" c={c} style={{ fontSize: size, lineHeight: size * 1.08 }}>
        {wholeFmt}
      </Txt>
      <Txt v="amount" style={{ fontSize: small, lineHeight: small * 1.25, marginTop: size * 0.1, color: colors.subtle }}>
        .{cents}
      </Txt>
    </View>
  );
}

/** A static placeholder block shaped like the content it stands in for. */
export function Skeleton({ w = '100%', h = 16, r = radius.xs, style }: { w?: number | `${number}%`; h?: number; r?: number; style?: ViewStyle }) {
  const c = useColors();
  return <View style={[{ width: w, height: h, borderRadius: r, backgroundColor: c.raised }, style]} />;
}

/** Empty list: what's missing, why it matters, one action. */
export function EmptyState({ icon, title, text, action }: { icon: string; title: string; text: string; action?: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ alignItems: 'flex-start', gap: space.sm, paddingVertical: space.lg }}>
      <View style={[styles.rowTile, { width: 44, height: 44, borderRadius: 12, backgroundColor: c.raised }]}>
        <Icon name={icon} size={22} c="muted" />
      </View>
      <Txt v="h3">{title}</Txt>
      <Txt v="small" c="muted">
        {text}
      </Txt>
      {action}
    </View>
  );
}

export type SummaryLine = { label: string; amount: number; note?: string };

export function OrderSummary({ lines, totalLabel, title }: { lines: SummaryLine[]; totalLabel?: string; title?: string }) {
  const t = useT();
  const c = useColors();
  const total = lines.reduce((s, l) => s + l.amount, 0);
  return (
    <Card>
      <Txt v="label" c="muted" style={{ marginBottom: space.sm }}>
        {title ?? t('Order summary')}
      </Txt>
      {lines.map((l) => (
        <View key={l.label} style={styles.sumLine}>
          <View style={{ flex: 1 }}>
            <Txt v="body">{l.label}</Txt>
            {l.note ? (
              <Txt v="small" c="subtle">
                {l.note}
              </Txt>
            ) : null}
          </View>
          <Txt v="num" style={{ fontSize: 16, lineHeight: 24 }} c={l.amount < 0 ? 'success' : 'ink'}>
            {l.amount < 0 ? `−${fmtMoney(-l.amount)}` : fmtMoney(l.amount)}
          </Txt>
        </View>
      ))}
      <View style={[styles.sumLine, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.lineStrong, marginTop: space.sm, paddingTop: space.md }]}>
        <Txt v="h3" style={{ flex: 1 }}>
          {totalLabel ?? t('Total today')}
        </Txt>
        <Txt v="h2" tabular accessibilityLabel={`${totalLabel ?? t('Total today')} ${fmtMoney(Math.max(0, total))}`}>
          {fmtMoney(Math.max(0, total))}
        </Txt>
      </View>
      <Txt v="caption" c="subtle" style={{ marginTop: space.xs }}>
        {t('Demo only. No real payment is taken.')}
      </Txt>
    </Card>
  );
}

export const Gap = ({ h = space.lg }: { h?: number }) => <View style={{ height: h }} />;

const SEG_PAD = 3;
const SEG_GAP = 3;

const styles = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  btnSmall: { minHeight: 44, paddingHorizontal: space.lg },
  card: { borderRadius: radius.lg, padding: space.lg },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.sm, paddingRight: space.sm },
  input: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: space.lg, fontSize: 17, ...fonts.medium, outlineStyle: 'none' } as never,
  choice: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  iconTile: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 8, height: 8, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.md },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  chip: { minHeight: 44, paddingHorizontal: space.lg, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderRadius: radius.md, padding: SEG_PAD, gap: SEG_GAP },
  segThumb: { position: 'absolute', top: SEG_PAD, bottom: SEG_PAD, left: SEG_PAD, borderRadius: radius.sm + 1 },
  segItem: { flex: 1, minHeight: 44, borderRadius: radius.sm + 1, alignItems: 'center', justifyContent: 'center' },
  divider: { position: 'absolute', right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.xs, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  notice: { flexDirection: 'row', gap: space.md, borderRadius: radius.md, padding: space.md, paddingRight: space.lg, alignItems: 'flex-start' },
  listCard: { borderRadius: radius.lg, overflow: 'hidden' },
  sumLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: 6 },
});
