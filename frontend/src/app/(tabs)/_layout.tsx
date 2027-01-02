import { Tabs } from 'expo-router';
import { LayoutDashboard, SlidersHorizontal } from 'lucide-react-native';

import { useAppearance } from '@/lib/theme';

export default function TabsLayout() {
  const { palette } = useAppearance();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          height: 76,
          paddingHorizontal: '16%',
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveBackgroundColor: palette.soft,
        tabBarItemStyle: { borderRadius: 28, marginHorizontal: 4, overflow: 'hidden' },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Rooms',
          tabBarIcon: ({ color, size }) => (
            <LayoutDashboard color={color} size={size} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <SlidersHorizontal color={color} size={size} strokeWidth={2.2} />
          ),
        }}
      />
    </Tabs>
  );
}
