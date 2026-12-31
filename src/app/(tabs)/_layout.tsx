import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';

import type { IconName } from '@/components/ui';
import { useAppTheme } from '@/theme/ThemeProvider';

const tabs: { route: string; title: string; icon: IconName }[] = [
  { route: 'index', title: 'Home', icon: 'home-outline' },
  { route: 'workouts', title: 'Workouts', icon: 'barbell-outline' },
  { route: 'planner', title: 'Planner', icon: 'calendar-outline' },
  { route: 'progress', title: 'Progress', icon: 'stats-chart-outline' },
  { route: 'profile', title: 'Profile', icon: 'person-outline' },
];

export default function TabLayout() {
  const { colors } = useAppTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      tabBarActiveTintColor: colors.accent,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
    }}>
      {tabs.map(({ route, title, icon }) => (
        <Tabs.Screen key={route} name={route} options={{
          title,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name={icon} color={focused ? colors.accent : colors.muted} size={size} />
          ),
        }} />
      ))}
    </Tabs>
  );
}
