import { Tabs } from 'expo-router';
import { StyleSheet, Platform, View } from 'react-native';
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
  { name: 'index',    label: 'Огляд',    icon: 'home-outline',          iconFocused: 'home' },
  { name: 'alarms',   label: 'Тривоги',  icon: 'warning-outline',       iconFocused: 'warning' },
  { name: 'map',      label: 'Укриття',  icon: 'shield-outline',        iconFocused: 'shield' },
  { name: 'outage',   label: 'Графік',   icon: 'flash-outline',         iconFocused: 'flash' },
  { name: 'settings', label: 'Профіль',  icon: 'person-circle-outline', iconFocused: 'person-circle' },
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
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', letterSpacing: 0.1, marginTop: -2 },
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
              <View style={tabIconContainer}>
                {focused && <View style={[tabIndicator, { backgroundColor: C.tabActive }]} />}
                <Ionicons name={focused ? tab.iconFocused : tab.icon} size={24} color={color} />
              </View>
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

// Icon wrapper with top indicator line
const tabIconContainer: import('react-native').ViewStyle = {
  alignItems: 'center',
  justifyContent: 'center',
  width: 48,
  paddingTop: 4,
};

const tabIndicator: import('react-native').ViewStyle = {
  position: 'absolute',
  top: 0,
  left: 6,
  right: 6,
  height: 2,
  borderRadius: 1,
};
