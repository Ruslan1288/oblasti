import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  SafeAreaView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/lib/store';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { OBLAST_GROUPS, CITY_GROUPS } from '@/constants/outage-groups';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';

const OBLAST_OPTIONS = [
  ...UKRAINE_OBLASTS.filter((o) => o.id !== 'crimea' && o.id !== 'sevastopol').map((o) => ({
    id: o.id,
    label: o.id === 'kyiv_city' ? 'Київ (місто)' : `${o.nameUk} область`,
  })),
];

const OPERATOR_URLS: Record<string, { label: string; url: string }> = {
  kyiv_city: { label: 'Yasno (ДТЕК КЕМ)', url: 'https://yasno.com.ua/check-address' },
  kyiv_oblast: { label: 'ДТЕК КРЕМ', url: 'https://www.dtek-krem.com.ua/ua/shutdowns' },
};

function googleSearchUrl(oblastLabel: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(`графік відключень світла ${oblastLabel}`)}`;
}

export { OBLAST_OPTIONS };

interface GroupWizardProps {
  onSave: (group: string, oblastId: string) => void;
}

export function GroupWizard({ onSave }: GroupWizardProps) {
  const C = useTheme();
  const { prefs } = useAppStore();

  const [oblastId, setOblastId] = useState(prefs.outageOblastId ?? 'kyiv_oblast');
  const [oblastModal, setOblastModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

  const isKyivCity = oblastId === 'kyiv_city';
  const groups = isKyivCity ? CITY_GROUPS : OBLAST_GROUPS;
  const oblastLabel = OBLAST_OPTIONS.find((o) => o.id === oblastId)?.label ?? 'Оберіть область';

  return (
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <View style={[s.iconShell, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}>
        <Ionicons name="flash" size={28} color={C.blue} />
      </View>
      <Text style={[s.eyebrow, { color: C.textMuted }]}>НАЛАШТУВАННЯ</Text>
      <Text style={[s.title, { color: C.textPrimary }]}>Графік відключень</Text>
      <Text style={[s.sub, { color: C.textSecondary }]}>Оберіть область і групу</Text>

      <Text style={[s.fieldLabel, { color: C.textMuted }]}>ОБЛАСТЬ</Text>
      <TouchableOpacity
        style={[s.pickerShell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
        onPress={() => setOblastModal(true)}
        activeOpacity={0.8}
      >
        <View style={[s.pickerCore, { backgroundColor: C.surface }]}>
          <Text style={[Typography.body, { color: C.textPrimary, flex: 1 }]}>{oblastLabel}</Text>
          <View style={[s.pickerChevron, { backgroundColor: C.surfaceBorder + '80' }]}>
            <Ionicons name="chevron-down" size={13} color={C.textMuted} />
          </View>
        </View>
      </TouchableOpacity>

      {(() => {
        const operator = OPERATOR_URLS[oblastId];
        const googleLink = { label: 'Пошук Google', url: googleSearchUrl(oblastLabel) };
        return [operator, googleLink].filter(Boolean).map((link) => (
          <TouchableOpacity
            key={link!.url}
            style={[s.linkRow, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}
            onPress={() => Linking.openURL(link!.url)}
            activeOpacity={0.7}
          >
            <View style={[s.linkIcon, { backgroundColor: C.blue + '18' }]}>
              <Ionicons name="open-outline" size={13} color={C.blue} />
            </View>
            <Text style={[s.linkText, { color: C.blue }]}>Дізнатись групу → {link!.label}</Text>
          </TouchableOpacity>
        ));
      })()}

      <Text style={[s.fieldLabel, { color: C.textMuted, marginTop: Space.xl }]}>
        ГРУПА ВІДКЛЮЧЕНЬ
      </Text>
      <View style={s.groupGrid}>
        {groups.map((g) => {
          const isSelected = selectedGroup === g;
          return (
            <TouchableOpacity
              key={g}
              style={[
                s.groupChip,
                isSelected
                  ? { backgroundColor: C.blue, borderColor: C.blue }
                  : { backgroundColor: C.surface, borderColor: C.surfaceBorder, ...Shadow.sm },
              ]}
              onPress={() => setSelectedGroup(isSelected ? null : g)}
              activeOpacity={0.7}
            >
              <Text style={[s.groupChipText, { color: isSelected ? '#fff' : C.textPrimary }]}>
                {g}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {selectedGroup && (
        <TouchableOpacity
          style={[s.savePill, { backgroundColor: C.blue }]}
          onPress={() => onSave(selectedGroup, oblastId)}
          activeOpacity={0.82}
        >
          <Text style={s.savePillText}>Зберегти групу {selectedGroup}</Text>
          <View style={[s.savePillIcon, { backgroundColor: C.glassWhite }]}>
            <Ionicons name="checkmark" size={14} color={C.blue} />
          </View>
        </TouchableOpacity>
      )}

      <View style={{ height: 48 }} />

      <Modal
        visible={oblastModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOblastModal(false)}
      >
        <SafeAreaView style={[s.modal, { backgroundColor: C.bg }]}>
          <View style={s.modalHandleWrap}>
            <View style={[s.modalHandle, { backgroundColor: C.surfaceBorder }]} />
          </View>
          <View style={[s.modalHeader, { borderBottomColor: C.separator }]}>
            <Text style={[Typography.h3, { color: C.textPrimary }]}>Оберіть область</Text>
            <TouchableOpacity
              onPress={() => setOblastModal(false)}
              style={[s.modalCloseBtn, { backgroundColor: C.surfaceBorder + '80' }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={16} color={C.textSecondary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={OBLAST_OPTIONS}
            keyExtractor={(o) => o.id}
            ItemSeparatorComponent={() => (
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  marginLeft: Space.xl,
                  backgroundColor: C.separator,
                }}
              />
            )}
            renderItem={({ item }) => {
              const isChosen = oblastId === item.id;
              return (
                <TouchableOpacity
                  style={[s.modalRow, isChosen && { backgroundColor: C.blueDim }]}
                  onPress={() => {
                    setOblastId(item.id);
                    setSelectedGroup(null);
                    setOblastModal(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      Typography.body,
                      {
                        color: isChosen ? C.blue : C.textPrimary,
                        flex: 1,
                        fontWeight: isChosen ? '600' : '400',
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {isChosen && <Ionicons name="checkmark" size={18} color={C.blue} />}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { padding: Space.xl, paddingTop: Space.lg, alignItems: 'center' },
  iconShell: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.lg,
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 6 },
  title: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5, marginBottom: 4 },
  sub: { fontSize: 14, marginBottom: Space.xl },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    alignSelf: 'flex-start',
    marginBottom: Space.sm,
  },
  pickerShell: {
    borderRadius: Radius.xl,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    width: '100%',
    marginBottom: Space.md,
  },
  pickerCore: {
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md + 2,
  },
  pickerChevron: {
    width: 24,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    width: '100%',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: Space.lg,
    marginBottom: Space.sm,
  },
  linkIcon: {
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: { fontSize: 13, fontWeight: '500', flex: 1 },
  groupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
    width: '100%',
    marginBottom: Space.lg,
  },
  groupChip: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    borderRadius: 999,
    borderWidth: 1,
    minWidth: 64,
    alignItems: 'center',
  },
  groupChipText: { fontSize: 14, fontWeight: '500' },
  savePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingLeft: Space.xl,
    paddingRight: 4,
    paddingVertical: 4,
    width: '100%',
    justifyContent: 'center',
    gap: Space.sm,
  },
  savePillText: { fontSize: 15, fontWeight: '600', color: '#fff', flex: 1, textAlign: 'center' },
  savePillIcon: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: { flex: 1 },
  modalHandleWrap: { alignItems: 'center', paddingTop: Space.sm },
  modalHandle: { width: 36, height: 4, borderRadius: 2 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.xl,
    paddingVertical: Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.xl,
    paddingVertical: Space.md + 2,
    minHeight: 50,
  },
});
