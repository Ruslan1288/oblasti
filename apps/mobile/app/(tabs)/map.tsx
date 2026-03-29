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
import { useAppStore } from '@/lib/store';
import { fetchSheltersNearby, type Shelter } from '@/lib/api';
import { DEFAULT_REGION } from '@/constants/api';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';

type ShelterFilter = 'all' | 'basement' | 'metro' | 'civil_defense' | 'accessible';

const FILTERS: { key: ShelterFilter; label: string; icon?: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { key: 'all',          label: 'Всі' },
  { key: 'basement',     label: 'Підвали',    icon: 'home-outline' },
  { key: 'metro',        label: 'Метро',      icon: 'train-outline' },
  { key: 'civil_defense',label: 'ЦЗ',         icon: 'shield-outline' },
  { key: 'accessible',   label: 'Доступні',   icon: 'accessibility-outline' },
];

function shelterTypeLabel(type: string): string {
  switch (type) {
    case 'basement':     return 'Підвальне укриття';
    case 'metro':        return 'Станція метро';
    case 'civil_defense':return 'Цивільна оборона';
    default:             return 'Укриття';
  }
}

export default function MapScreen() {
  const C = useTheme();
  const { prefs } = useAppStore();
  const mapRef  = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);

  const [userLocation,    setUserLocation]    = useState<{ lat: number; lon: number } | null>(null);
  const [filter,          setFilter]          = useState<ShelterFilter>('all');
  const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);

  const { data: shelters, isLoading } = useQuery({
    queryKey: ['shelters', userLocation?.lat, userLocation?.lon],
    queryFn:  () => userLocation ? fetchSheltersNearby(userLocation.lat, userLocation.lon, 3000) : Promise.resolve([]),
    enabled:  !!userLocation,
  });

  const locateUser = useCallback(async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;
      setUserLocation({ lat: latitude, lon: longitude });
      mapRef.current?.animateToRegion(
        { latitude, longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 600,
      );
    } finally {
      setLocationLoading(false);
    }
  }, []);

  const filteredShelters = (shelters ?? []).filter((sh) => {
    if (filter === 'all')        return true;
    if (filter === 'accessible') return sh.accessible;
    return sh.shelter_type === filter;
  });

  const openMaps = (shelter: Shelter) => {
    const url = Platform.OS === 'ios'
      ? `maps://maps.apple.com/?daddr=${shelter.lat},${shelter.lon}`
      : `geo:${shelter.lat},${shelter.lon}`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://maps.google.com/?daddr=${shelter.lat},${shelter.lon}`),
    );
  };

  // Dynamic map style matches app theme
  const mapStyle: 'light' | 'dark' = prefs.theme === 'dark' ? 'dark' : 'light';

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      <MapView
        ref={mapRef}
        style={s.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={DEFAULT_REGION}
        userInterfaceStyle={mapStyle}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {filteredShelters.map((sh) => (
          <Marker
            key={sh.id}
            coordinate={{ latitude: sh.lat, longitude: sh.lon }}
            onPress={() => { setSelectedShelter(sh); sheetRef.current?.snapToIndex(0); }}
            pinColor={sh.accessible ? C.safe : C.blue}
            title={sh.name}
          />
        ))}
      </MapView>

      {/* Filter chips */}
      <View style={[s.filterBar, { top: Platform.OS === 'ios' ? 56 : 36 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterScroll}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[
                  s.filterChip,
                  { backgroundColor: active ? C.blue : C.surface, borderColor: active ? C.blue : C.surfaceBorder },
                  Shadow.sm,
                ]}
                onPress={() => setFilter(f.key)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={f.label}
              >
                {f.icon && (
                  <Ionicons name={f.icon} size={13} color={active ? '#fff' : C.textSecondary} />
                )}
                <Text style={[Typography.label, { color: active ? '#fff' : C.textSecondary }]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Locate button */}
      <TouchableOpacity
        style={[s.locateBtn, { backgroundColor: C.blue }]}
        onPress={locateUser}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Визначити моє місцезнаходження"
      >
        {locationLoading
          ? <ActivityIndicator color="#fff" size="small" />
          : <Ionicons name="locate" size={22} color="#fff" />
        }
      </TouchableOpacity>

      {/* Loading pill */}
      {isLoading && userLocation && (
        <View style={[s.loadingPill, { backgroundColor: C.surface, borderColor: C.surfaceBorder }, Shadow.sm]}>
          <ActivityIndicator color={C.blue} size="small" />
          <Text style={[Typography.labelSm, { color: C.textSecondary }]}>Шукаємо укриття...</Text>
        </View>
      )}

      {/* Hint banner */}
      {!userLocation && (
        <View style={[s.hintBanner, { backgroundColor: C.surface, borderColor: C.surfaceBorder }, Shadow.sm]}>
          <Ionicons name="information-circle-outline" size={16} color={C.blue} />
          <Text style={[Typography.bodySm, { color: C.textSecondary, flex: 1 }]}>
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
            {/* Title row */}
            <View style={s.sheetHeader}>
              <Text style={[Typography.h3, { color: C.textPrimary, flex: 1 }]}>
                {selectedShelter.name}
              </Text>
              {selectedShelter.accessible && (
                <View style={[s.badge, { backgroundColor: C.safeDim, borderColor: C.safeBorder }]}>
                  <Ionicons name="accessibility" size={14} color={C.safe} />
                  <Text style={[Typography.labelSm, { color: C.safe }]}>Доступне</Text>
                </View>
              )}
            </View>

            {/* Address */}
            <View style={s.sheetMeta}>
              <Ionicons name="location-outline" size={14} color={C.textSecondary} />
              <Text style={[Typography.bodySm, { color: C.textSecondary, flex: 1 }]}>
                {selectedShelter.address}
              </Text>
            </View>

            {/* Stats */}
            <View style={s.sheetStats}>
              <View style={[s.statCell, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}>
                <Text style={[Typography.caption, { color: C.textMuted, marginBottom: Space.xs }]}>Тип</Text>
                <Text style={[Typography.bodySm, { color: C.textPrimary, fontWeight: '600' }]}>
                  {shelterTypeLabel(selectedShelter.shelter_type)}
                </Text>
              </View>
              {selectedShelter.capacity != null && (
                <View style={[s.statCell, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}>
                  <Text style={[Typography.caption, { color: C.textMuted, marginBottom: Space.xs }]}>Місткість</Text>
                  <Text style={[Typography.bodySm, { color: C.textPrimary, fontWeight: '600' }]}>
                    {selectedShelter.capacity} осіб
                  </Text>
                </View>
              )}
              {selectedShelter.distance_m != null && (
                <View style={[s.statCell, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}>
                  <Text style={[Typography.caption, { color: C.textMuted, marginBottom: Space.xs }]}>Відстань</Text>
                  <Text style={[Typography.bodySm, { color: C.textPrimary, fontWeight: '600' }]}>
                    {selectedShelter.distance_m < 1000
                      ? `${Math.round(selectedShelter.distance_m)} м`
                      : `${(selectedShelter.distance_m / 1000).toFixed(1)} км`}
                  </Text>
                </View>
              )}
            </View>

            {/* Actions */}
            <TouchableOpacity
              style={[s.primaryBtn, { backgroundColor: C.blue }]}
              onPress={() => openMaps(selectedShelter)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Прокласти маршрут до укриття"
            >
              <Ionicons name="navigate" size={18} color="#fff" />
              <Text style={[Typography.bodyLg, { color: '#fff', fontWeight: '600' }]}>Прокласти маршрут</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[s.secondaryBtn, { borderColor: C.surfaceBorder }]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Повідомити про проблему з укриттям"
            >
              <Ionicons name="flag-outline" size={18} color={C.textSecondary} />
              <Text style={[Typography.bodyLg, { color: C.textSecondary, fontWeight: '500' }]}>
                Повідомити про проблему
              </Text>
            </TouchableOpacity>
          </BottomSheetScrollView>
        )}
      </BottomSheet>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },
  map:       { flex: 1 },

  // Filter bar
  filterBar:    { position: 'absolute', left: 0, right: 0 },
  filterScroll: { paddingHorizontal: Space.lg, gap: Space.sm },
  filterChip: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Space.xs + 1,
    paddingHorizontal: Space.md,
    paddingVertical:   Space.sm,
    borderRadius:      Radius.full,
    borderWidth:       StyleSheet.hairlineWidth,
  },

  // Locate button
  locateBtn: {
    position:       'absolute',
    bottom:         200,
    right:          Space.lg,
    width:          52,
    height:         52,
    borderRadius:   26,
    alignItems:     'center',
    justifyContent: 'center',
    ...Shadow.md,
  },

  // Loading pill
  loadingPill: {
    position:       'absolute',
    top:            Platform.OS === 'ios' ? 110 : 90,
    alignSelf:      'center',
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Space.sm,
    borderRadius:   Radius.full,
    paddingHorizontal: Space.md,
    paddingVertical:   Space.sm,
    borderWidth:       StyleSheet.hairlineWidth,
  },

  // Hint banner
  hintBanner: {
    position:       'absolute',
    bottom:         200,
    left:           Space.lg,
    right:          72,
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Space.sm,
    borderRadius:   Radius.md,
    padding:        Space.md,
    borderWidth:    StyleSheet.hairlineWidth,
  },

  // Bottom sheet content
  sheetContent: { padding: Space.xl, paddingBottom: 48 },
  sheetHeader:  { flexDirection: 'row', alignItems: 'flex-start', gap: Space.md, marginBottom: Space.sm },
  badge: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Space.xs,
    borderRadius:   Radius.sm,
    paddingHorizontal: Space.sm,
    paddingVertical:   Space.xs,
    borderWidth:       StyleSheet.hairlineWidth,
  },
  sheetMeta:  { flexDirection: 'row', alignItems: 'center', gap: Space.xs, marginBottom: Space.lg },
  sheetStats: { flexDirection: 'row', gap: Space.md, marginBottom: Space.xl },
  statCell: {
    flex:         1,
    borderRadius: Radius.md,
    padding:      Space.md,
    borderWidth:  StyleSheet.hairlineWidth,
  },

  // Buttons
  primaryBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            Space.sm,
    borderRadius:   Radius.md,
    paddingVertical: Space.lg,
    marginBottom:    Space.sm,
  },
  secondaryBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            Space.sm,
    borderRadius:   Radius.md,
    paddingVertical: Space.lg,
    borderWidth:     StyleSheet.hairlineWidth,
  },
});
