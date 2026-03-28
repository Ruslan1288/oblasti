import { Tabs } from 'expo-router';
import { StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface TabConfig {
  name: string;
  label: string;
  icon: IoniconName;
  iconFocused: IoniconName;
}

const TABS: TabConfig[] = [
  { name: 'index', label: 'Головна', icon: 'home-outline', iconFocused: 'home' },
  { name: 'alarms', label: 'Тривоги', icon: 'warning-outline', iconFocused: 'warning' },
  { name: 'map', label: 'Карта', icon: 'map-outline', iconFocused: 'map' },
  { name: 'outage', label: 'Світло', icon: 'flash-outline', iconFocused: 'flash' },
  { name: 'settings', label: 'Більше', icon: 'menu-outline', iconFocused: 'menu' },
];

export default function TabsLayout() {
  const C = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.tabBg,
          borderTopColor: C.tabBorder,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: Platform.OS === 'ios' ? 83 : 60,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500', letterSpacing: 0.1 },
        tabBarActiveTintColor: C.tabActive,
        tabBarInactiveTintColor: C.tabInactive,
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ focused, color }) => (
              <Ionicons name={focused ? tab.iconFocused : tab.icon} size={24} color={color} />
            ),
          }}
        />
      ))}
      <Tabs.Screen
        name="weather-detail"
        options={{ href: null }}
      />
    </Tabs>
  );
}
