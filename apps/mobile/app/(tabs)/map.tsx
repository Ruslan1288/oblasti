import { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  ActivityIndicator,
  Platform,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import * as Location from 'expo-location';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { fetchSheltersNearby, type Shelter } from '@/lib/api';
import { DEFAULT_REGION } from '@/constants/api';

type ShelterFilter = 'all' | 'basement' | 'metro' | 'civil_defense' | 'accessible';
const FILTERS: { key: ShelterFilter; label: string }[] = [
  { key: 'all', label: 'Всі' },
  { key: 'basement', label: 'Підвали' },
  { key: 'metro', label: 'Метро' },
  { key: 'civil_defense', label: 'ЦЗ' },
  { key: 'accessible', label: '♿ Доступні' },
];

function shelterTypeLabel(type: string): string {
  switch (type) {
    case 'basement': return 'Підвальне укриття';
    case 'metro': return 'Станція метро';
    case 'civil_defense': return 'Цивільна оборона';
    default: return 'Укриття';
  }
}

export default function MapScreen() {
  const C = useTheme();
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);

  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [filter, setFilter] = useState<ShelterFilter>('all');
  const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);

  const { data: shelters, isLoading } = useQuery({
    queryKey: ['shelters', userLocation?.lat, userLocation?.lon],
    queryFn: () =>
      userLocation ? fetchSheltersNearby(userLocation.lat, userLocation.lon, 3000) : Promise.resolve([]),
    enabled: !!userLocation,
  });

  const locateUser = useCallback(async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;
      setUserLocation({ lat: latitude, lon: longitude });
      mapRef.current?.animateToRegion({ latitude, longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 600);
    } finally {
      setLocationLoading(false);
    }
  }, []);

  const filteredShelters = (shelters ?? []).filter((s) => {
    if (filter === 'all') return true;
    if (filter === 'accessible') return s.accessible;
    return s.shelter_type === filter;
  });

  const openMaps = (shelter: Shelter) => {
    const url = Platform.OS === 'ios'
      ? `maps://maps.apple.com/?daddr=${shelter.lat},${shelter.lon}`
      : `geo:${shelter.lat},${shelter.lon}`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://maps.google.com/?daddr=${shelter.lat},${shelter.lon}`)
    );
  };

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      <MapView
        ref={mapRef}
        style={s.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={DEFAULT_REGION}
        userInterfaceStyle="dark"
        showsUserLocation
        showsMyLocationButton={false}
      >
        {filteredShelters.map((sh) => (
          <Marker
            key={sh.id}
            coordinate={{ latitude: sh.lat, longitude: sh.lon }}
            onPress={() => { setSelectedShelter(sh); sheetRef.current?.snapToIndex(0); }}
            pinColor={sh.accessible ? '#1A7F37' : '#0969DA'}
            title={sh.name}
          />
        ))}
      </MapView>

      {/* Filters */}
      <View style={[s.filterBar, { top: Platform.OS === 'ios' ? 56 : 36 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterScroll}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[
                s.filterChip,
                { backgroundColor: C.overlay, borderColor: C.surfaceBorder },
                filter === f.key && { backgroundColor: C.blue, borderColor: C.blue },
              ]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[s.filterText, { color: filter === f.key ? '#fff' : C.textSecondary }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Locate button */}
      <TouchableOpacity style={[s.locateBtn, { backgroundColor: C.blue }]} onPress={locateUser} activeOpacity={0.85}>
        {locationLoading
          ? <ActivityIndicator color="#fff" size="small" />
          : <Ionicons name="locate" size={22} color="#fff" />
        }
      </TouchableOpacity>

      {isLoading && userLocation && (
        <View style={[s.loadingPill, { backgroundColor: C.overlay, borderColor: C.surfaceBorder }]}>
          <ActivityIndicator color={C.blue} size="small" />
          <Text style={[s.loadingPillText, { color: C.textSecondary }]}>Шукаємо укриття...</Text>
        </View>
      )}

      {!userLocation && (
        <View style={[s.hintBanner, { backgroundColor: C.overlay, borderColor: C.surfaceBorder }]}>
          <Ionicons name="information-circle-outline" size={16} color={C.textSecondary} />
          <Text style={[s.hintText, { color: C.textSecondary }]}>
            Натисніть кнопку геолокації для пошуку укриттів поруч
          </Text>
        </View>
      )}

      {/* Bottom sheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={['45%', '75%']}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: C.surface }}
        handleIndicatorStyle={{ backgroundColor: C.surfaceBorder }}
        onClose={() => setSelectedShelter(null)}
      >
        {selectedShelter && (
          <BottomSheetScrollView contentContainerStyle={s.sheetContent}>
            <View style={s.sheetHeader}>
              <Text style={[s.sheetTitle, { color: C.textPrimary }]}>{selectedShelter.name}</Text>
              {selectedShelter.accessible && (
                <View style={[s.badge, { backgroundColor: C.safeDim, borderColor: C.safeBorder }]}>
                  <Text style={s.badgeText}>♿</Text>
                </View>
              )}
            </View>
            <View style={s.sheetMeta}>
              <Ionicons name="location-outline" size={14} color={C.textSecondary} />
              <Text style={[s.sheetAddress, { color: C.textSecondary }]}>{selectedShelter.address}</Text>
            </View>
            <View style={s.sheetStats}>
              <View style={[s.statCell, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}>
                <Text style={[s.statLabel, { color: C.textMuted }]}>Тип</Text>
                <Text style={[s.statValue, { color: C.textPrimary }]}>{shelterTypeLabel(selectedShelter.shelter_type)}</Text>
              </View>
              {selectedShelter.capacity != null && (
                <View style={[s.statCell, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}>
                  <Text style={[s.statLabel, { color: C.textMuted }]}>Місткість</Text>
                  <Text style={[s.statValue, { color: C.textPrimary }]}>{selectedShelter.capacity} осіб</Text>
                </View>
              )}
              {selectedShelter.distance_m != null && (
                <View style={[s.statCell, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}>
                  <Text style={[s.statLabel, { color: C.textMuted }]}>Відстань</Text>
                  <Text style={[s.statValue, { color: C.textPrimary }]}>
                    {selectedShelter.distance_m < 1000
                      ? `${Math.round(selectedShelter.distance_m)} м`
                      : `${(selectedShelter.distance_m / 1000).toFixed(1)} км`}
                  </Text>
                </View>
              )}
            </View>
            <TouchableOpacity style={[s.primaryBtn, { backgroundColor: C.blue }]} onPress={() => openMaps(selectedShelter)} activeOpacity={0.85}>
              <Ionicons name="navigate" size={18} color="#fff" />
              <Text style={s.primaryBtnText}>Прокласти маршрут</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.secondaryBtn, { borderColor: C.surfaceBorder }]} activeOpacity={0.7}>
              <Ionicons name="flag-outline" size={18} color={C.textSecondary} />
              <Text style={[s.secondaryBtnText, { color: C.textSecondary }]}>Повідомити про проблему</Text>
            </TouchableOpacity>
          </BottomSheetScrollView>
        )}
      </BottomSheet>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  filterBar: { position: 'absolute', left: 0, right: 0 },
  filterScroll: { paddingHorizontal: 16, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  filterText: { fontSize: 13, fontWeight: '500' },
  locateBtn: {
    position: 'absolute', bottom: 200, right: 16,
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  loadingPill: {
    position: 'absolute', top: Platform.OS === 'ios' ? 110 : 90, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: StyleSheet.hairlineWidth,
  },
  loadingPillText: { fontSize: 13 },
  hintBanner: {
    position: 'absolute', bottom: 200, left: 16, right: 72,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 10, padding: 12, borderWidth: StyleSheet.hairlineWidth,
  },
  hintText: { flex: 1, fontSize: 12, lineHeight: 16 },
  sheetContent: { padding: 20, paddingBottom: 40 },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 6 },
  sheetTitle: { flex: 1, fontSize: 18, fontWeight: '700', lineHeight: 24 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: StyleSheet.hairlineWidth },
  badgeText: { fontSize: 14 },
  sheetMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  sheetAddress: { flex: 1, fontSize: 13 },
  sheetStats: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCell: { flex: 1, borderRadius: 10, padding: 12, borderWidth: StyleSheet.hairlineWidth },
  statLabel: { fontSize: 11, marginBottom: 4 },
  statValue: { fontSize: 14, fontWeight: '600' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, padding: 15, marginBottom: 10 },
  primaryBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, padding: 15, borderWidth: StyleSheet.hairlineWidth },
  secondaryBtnText: { fontSize: 15, fontWeight: '500' },
});
