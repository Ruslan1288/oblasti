import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Space, Radius } from '@/constants/spacing';

interface QueryErrorProps {
  onRetry: () => void;
  message?: string;
}

export function QueryError({ onRetry, message }: QueryErrorProps) {
  const C = useTheme();
  return (
    <View style={[s.wrap, { backgroundColor: C.surfaceElevated, borderColor: C.surfaceBorder }]}>
      <Ionicons name="cloud-offline-outline" size={24} color={C.textSecondary} />
      <Text style={[s.text, { color: C.textSecondary }]}>
        {message ?? 'Не вдалось завантажити'}
      </Text>
      <TouchableOpacity
        style={[s.btn, { backgroundColor: C.blue + '18', borderColor: C.blue + '40' }]}
        onPress={onRetry}
      >
        <Text style={[s.btnText, { color: C.blue }]}>Спробувати знову</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.xl,
    alignItems: 'center',
    gap: Space.sm,
  },
  text: { fontSize: 14, textAlign: 'center' },
  btn: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: Space.xs,
  },
  btnText: { fontSize: 14, fontWeight: '600' },
});
