import { Tabs } from 'expo-router';
import { StyleSheet, Platform, View, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useRef } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useIsDark } from '@/hooks/useIsDark';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface TabConfig {
  name: string;
  label: string;
  icon: IoniconName;
  iconFocused: IoniconName;
}

const TABS: TabConfig[] = [
  { name: 'index',    label: 'Огляд',   icon: 'home-outline',          iconFocused: 'home' },
  { name: 'alarms',  label: 'Тривоги', icon: 'warning-outline',       iconFocused: 'warning' },
  { name: 'outage',  label: 'Графік',  icon: 'flash-outline',         iconFocused: 'flash' },
  { name: 'settings',label: 'Профіль', icon: 'person-circle-outline', iconFocused: 'person-circle' },
];

function TabIcon({ focused, color, icon, iconFocused, C }: {
  focused: boolean;
  color: string;
  icon: IoniconName;
  iconFocused: IoniconName;
  C: ReturnType<typeof useTheme>;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const pillScale = useRef(new Animated.Value(focused ? 1 : 0)).current;

  // Animate pill in/out
  Animated.spring(pillScale, {
    toValue: focused ? 1 : 0,
    useNativeDriver: true,
    speed: 20,
    bounciness: 8,
  }).start();

  return (
    <View style={styles.iconWrap}>
      {/* Spring pill indicator below icon */}
      <Animated.View
        style={[
          styles.pill,
          { backgroundColor: C.tabActive, transform: [{ scaleX: pillScale }, { scaleY: pillScale }] },
        ]}
      />
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={focused ? iconFocused : icon} size={24} color={color} />
      </Animated.View>
    </View>
  );
}

export default function TabsLayout() {
  const C = useTheme();
  const isDark = useIsDark();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
          borderTopWidth: StyleSheet.hairlineWidth,
          height: Platform.OS === 'ios' ? 83 : 60,
          paddingTop: 8,
          position: 'absolute',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.1,
          marginTop: -2,
        },
        tabBarActiveTintColor:   C.tabActive,
        tabBarInactiveTintColor: C.tabInactive,
        tabBarBackground: () => (
          <BlurView
            tint={isDark ? 'dark' : 'light'}
            intensity={85}
            style={StyleSheet.absoluteFill}
          />
        ),
      }}
      screenListeners={{
        tabPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ focused, color }) => (
              <TabIcon
                focused={focused}
                color={color}
                icon={tab.icon}
                iconFocused={tab.iconFocused}
                C={C}
              />
            ),
          }}
        />
      ))}
      <Tabs.Screen name="map"            options={{ href: null }} />
      <Tabs.Screen name="weather-detail" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems:    'center',
    justifyContent:'center',
    width:         48,
    paddingTop:    4,
    gap:           4,
  },
  pill: {
    width:        20,
    height:       3,
    borderRadius: 2,
    position:     'absolute',
    bottom:       -6,
  },
});
