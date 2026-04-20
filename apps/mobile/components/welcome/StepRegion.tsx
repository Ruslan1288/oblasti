import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { Typography } from '@/constants/typography';
import { Space } from '@/constants/spacing';

interface Props {
  selectedOblastId: string;
  setSelectedOblastId: (id: string) => void;
  search: string;
  setSearch: (s: string) => void;
}

export function StepRegion({ selectedOblastId, setSelectedOblastId, search, setSearch }: Props) {
  const C = useTheme();
  const filtered = UKRAINE_OBLASTS.filter(
    (o) => search.trim() === '' || o.nameUk.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <View style={s.content}>
      <Text style={[s.eyebrow, { color: C.textMuted }]}>КРОК 1 З 3</Text>
      <Text style={[s.title, { color: C.textPrimary }]}>Ваш регіон</Text>

      <View style={[s.searchRow, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
        <Ionicons name="search-outline" size={16} color={C.textMuted} />
        <TextInput
          style={[s.searchInput, { color: C.textPrimary }]}
          placeholder="Пошук регіону..."
          placeholderTextColor={C.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={16} color={C.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(o) => o.id}
        style={[s.list, { borderColor: C.surfaceBorder }]}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => (
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.separator, marginLeft: 52 }} />
        )}
        renderItem={({ item }) => {
          const isSelected = selectedOblastId === item.id;
          return (
            <TouchableOpacity
              style={[s.regionRow, { backgroundColor: isSelected ? C.blueDim : C.surface }]}
              onPress={() => setSelectedOblastId(item.id)}
              activeOpacity={0.7}
            >
              <Text style={[Typography.body, { color: isSelected ? C.blue : C.textPrimary, flex: 1, fontWeight: isSelected ? '600' : '400' }]}>
                {item.nameUk}
              </Text>
              {isSelected && <Ionicons name="checkmark-circle" size={20} color={C.blue} />}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: Space.xl, paddingTop: Space.lg },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginBottom: Space.sm },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: Space.sm,
    borderRadius: 10, borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Space.md, paddingVertical: 9, marginBottom: Space.sm,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  list: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, flexGrow: 0, maxHeight: 360 },
  regionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Space.lg, paddingVertical: 13 },
});
