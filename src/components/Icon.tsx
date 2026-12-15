import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { type Palette, useColors } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Decorative by default: the control around it carries the label. */
export function Icon({ name, size = 22, c = 'ink' }: { name: string; size?: number; c?: keyof Palette }) {
  const colors = useColors();
  return (
    <Ionicons
      name={name as IconName}
      size={size}
      color={colors[c]}
      accessibilityElementsHidden
      importantForAccessibility="no"
      aria-hidden
    />
  );
}
