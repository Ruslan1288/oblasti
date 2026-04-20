import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Radius, Space } from '@/constants/spacing';

interface CardShellProps {
  children: React.ReactNode;
  coreColor: string;
  borderColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Double-Bezel card: outer shell (radius 24, padding 5, hairline border) wrapping
 * an inner core (radius 20). Implements the Soft Structuralism design principle.
 */
export function CardShell({ children, coreColor, borderColor, style }: CardShellProps) {
  const C = useTheme();
  return (
    <View
      style={[
        s.shell,
        { backgroundColor: C.surface, borderColor: borderColor ?? C.surfaceBorder },
        style,
      ]}
    >
      <View style={[s.core, { backgroundColor: coreColor }]}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  shell: {
    borderRadius: Radius.xxl,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.xl,
  },
  core: {
    borderRadius: Radius.xl,
    padding: Space.lg,
    gap: Space.sm,
    overflow: 'hidden',
  },
});
