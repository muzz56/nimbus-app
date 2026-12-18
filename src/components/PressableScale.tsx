import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { motion } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressInfo = { pressed: boolean; hovered: boolean };

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | ((s: PressInfo) => StyleProp<ViewStyle>);
  /** How far it shrinks while held; 1 turns the scale off (rows highlight instead). */
  scaleTo?: number;
};

/**
 * Pressable that dips slightly while held and springs back on release, on the UI thread.
 * Only transform changes, so it stays cheap on the web too. Reduce Motion turns it off.
 */
export function PressableScale({ style, scaleTo = motion.pressScale, onPressIn, onPressOut, onHoverIn, onHoverOut, disabled, ...rest }: Props) {
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const spring = { ...motion.press, reduceMotion: ReduceMotion.System };
  const resolved = typeof style === 'function' ? style({ pressed, hovered }) : style;
  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={(e) => {
        setPressed(true);
        if (scaleTo !== 1) scale.set(withSpring(scaleTo, spring));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        scale.set(withSpring(1, spring));
        onPressOut?.(e);
      }}
      onHoverIn={(e) => {
        setHovered(true);
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setHovered(false);
        onHoverOut?.(e);
      }}
      style={[resolved, animated]}
      {...rest}
    />
  );
}
