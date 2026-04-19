import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Radius } from '@/constants/spacing';

interface CardShellProps {
  children: React.ReactNode;
  /** Extra styles on the outer shell (e.g. marginBottom) */
  style?: StyleProp<ViewStyle>;
  /** Extra styles on the inner core */
  coreStyle?: StyleProp<ViewStyle>;
}

/**
 * Double-Bezel card: outer shell (radius 24, padding 5, hairline border)
 * wrapping an inner core (radius 20). Themed automatically.
 */
export function CardShell({ children, style, coreStyle }: CardShellProps) {
  const C = useTheme();
  return (
    <View style={[
      s.shell,
      { backgroundColor: C.surfaceElevated, borderColor: C.surfaceBorder },
      style,
    ]}>
      <View style={[
        s.core,
        { backgroundColor: C.surfaceElevated },
        coreStyle,
      ]}>
        {children}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  shell: {
    borderRadius: Radius.xxl,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  core: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
});
