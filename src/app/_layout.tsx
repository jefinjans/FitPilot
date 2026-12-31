import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router/react-navigation';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { activateReminderPresentation } from '@/features/reminders';
import { WorkoutProvider, useWorkouts } from '@/features/WorkoutProvider';
import { migrateDatabase } from '@/db/migrate';
import { ThemeProvider, useAppTheme } from '@/theme/ThemeProvider';
import { palettes } from '@/theme/tokens';

function Navigation() {
  const { colors, dark } = useAppTheme();
  const { data } = useWorkouts();
  const theme = dark ? DarkTheme : DefaultTheme;
  const remindersEnabled = data.settings.reminderTime !== null;
  useEffect(() => {
    if (remindersEnabled) void activateReminderPresentation().catch(() => undefined);
  }, [remindersEnabled]);
  return (
    <NavigationThemeProvider value={{
      ...theme,
      colors: { ...theme.colors, background: colors.background, card: colors.surface, text: colors.text,
        border: colors.border, primary: colors.accent },
    }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={!data.profile}><Stack.Screen name="onboarding" /></Stack.Protected>
        <Stack.Protected guard={Boolean(data.profile)}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="preferences" />
          <Stack.Screen name="exercise/[id]" />
          <Stack.Screen name="routine" />
          <Stack.Screen name="workout/[id]" />
          <Stack.Screen name="session/[id]" />
        </Stack.Protected>
      </Stack>
    </NavigationThemeProvider>
  );
}

function Loading() {
  return (
    <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}>
      <ActivityIndicator color={palettes.dark.accent} accessible={false} />
    </View>
  );
}

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: palettes.dark.background, padding: 24, gap: 16, justifyContent: 'center' }}>
        <StatusBar style="light" />
        <Text accessibilityRole="header" style={{ color: palettes.dark.text, fontSize: 24 }}>Couldn’t open FitPilot</Text>
        <Text style={{ color: palettes.dark.muted, fontSize: 16 }}>Try opening the app again.</Text>
        <Pressable accessibilityRole="button" onPress={() => { void retry(); }} style={{ paddingVertical: 14 }}>
          <Text style={{ color: palettes.dark.accent, fontSize: 16, fontWeight: '700' }}>Retry</Text>
        </Pressable>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

async function initializeDatabase(db: SQLiteDatabase) {
  try {
    await migrateDatabase(db);
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}

export default function RootLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: palettes.dark.background }}>
      <Loading />
      <SQLiteProvider databaseName="fitpilot.db" onInit={initializeDatabase}>
        <ThemeProvider>
          <WorkoutProvider><Navigation /></WorkoutProvider>
        </ThemeProvider>
      </SQLiteProvider>
    </View>
  );
}
