import Svg, { Path, Rect } from 'react-native-svg';

/** Nimbus Mobile mark: a cloud with a spark. Shared with the Activate web demo. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Nimbus Mobile" role="img">
      <Rect width={64} height={64} rx={16} fill="#20245A" />
      <Path d="M19 42a9 9 0 0 1 1.6-17.9A12 12 0 0 1 44 26a8 8 0 0 1 1 16Z" fill="#B9A7FF" />
      <Path d="M33 29l-6 9h5l-2 7 7-10h-5l1-6Z" fill="#FFC857" />
    </Svg>
  );
}
