import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { useColors, useScheme } from '@/theme';

import { MARK, WORDMARK } from './brandPaths';

function useClipId() {
  return `nb-cloud-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

/** The signal-cloud bars, clipped to the cloud. Drawn in the 64-unit grid. */
function MarkBody({ fill, clipId }: { fill: string; clipId: string }) {
  return (
    <>
      <Defs>
        <ClipPath id={clipId}>
          {MARK.circles.map((c) => (
            <Circle key={c.cx} cx={c.cx} cy={c.cy} r={c.r} />
          ))}
          <Rect x={MARK.pill.x} y={MARK.pill.y} width={MARK.pill.width} height={MARK.pill.height} rx={MARK.pill.r} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        {MARK.bars.map((b) => (
          <Rect key={b.x} x={b.x} y={14} width={b.width} height={36} fill={fill} />
        ))}
      </G>
    </>
  );
}

/**
 * Nimbus Mobile mark: a cloud built from four signal bars.
 * Sunbreak on dark, ink on light, unless a colour is given. `tight` crops to the cloud itself.
 */
export function Logo({ size = 40, color, tight }: { size?: number; color?: string; tight?: boolean }) {
  const c = useColors();
  const scheme = useScheme();
  const clipId = useClipId();
  const fill = color ?? (scheme === 'dark' ? c.brand : c.ink);
  const b = MARK.bounds;
  const viewBox = tight ? `${b.x} ${b.y} ${b.width} ${b.height}` : '0 0 64 64';
  const w = tight ? (size * b.width) / b.height : size;
  return (
    <Svg width={w} height={size} viewBox={viewBox} accessibilityLabel="Nimbus Mobile" role="img">
      <MarkBody fill={fill} clipId={clipId} />
    </Svg>
  );
}

/** Mark + wordmark lockup. The cloud sits on the wordmark baseline at 76% of its height. */
export function Lockup({ height = 28, markColor, wordColor }: { height?: number; markColor?: string; wordColor?: string }) {
  const c = useColors();
  const scheme = useScheme();
  const clipId = useClipId();
  const k = (height * 0.76) / MARK.bounds.height; // mark units -> px
  const markW = MARK.bounds.width * k;
  const gap = height * 0.24;
  const wordW = (WORDMARK.width / WORDMARK.height) * height;
  const mark = markColor ?? (scheme === 'dark' ? c.brand : c.ink);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Nimbus Mobile"
      style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap }}>
      <Svg width={markW} height={MARK.bounds.height * k} viewBox={`${MARK.bounds.x} ${MARK.bounds.y} ${MARK.bounds.width} ${MARK.bounds.height}`}>
        <MarkBody fill={mark} clipId={clipId} />
      </Svg>
      <Svg width={wordW} height={height} viewBox={WORDMARK.viewBox}>
        <Path d={WORDMARK.d} fill={wordColor ?? c.ink} />
      </Svg>
    </View>
  );
}
