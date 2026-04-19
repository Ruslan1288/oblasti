import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Space, Radius } from '@/constants/spacing';

interface EyebrowBadgeProps {
  label: string;
  color: string;
  /** Animated opacity value from usePulse — controls the dot pulsing */
  pulseOpacity: Animated.Value;
  /** Optional background override; defaults to color + '18' */
  backgroundColor?: string;
}

/**
 * Eyebrow badge: horizontal pill with a pulsing dot + uppercase label.
 * Caller controls pulse via usePulse() and passes the Animated.Value here.
 */
export function EyebrowBadge({ label, color, pulseOpacity, backgroundColor }: EyebrowBadgeProps) {
  return (
    <View style={[s.pill, { backgroundColor: backgroundColor ?? color + '18' }]}>
      <Animated.View style={[s.dot, { backgroundColor: color, opacity: pulseOpacity }]} />
      <Text style={[s.label, { color }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  pill: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Space.xs,
    paddingHorizontal: Space.sm + 2,
    paddingVertical:   Space.xs,
    borderRadius:      Radius.full,
    alignSelf:         'flex-start',
  },
  dot:   { width: 6, height: 6, borderRadius: 3 },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 1.0 },
});
