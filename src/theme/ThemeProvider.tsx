import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, useColorScheme, View } from 'react-native';

import { readTheme, saveTheme, type ThemePreference } from '@/db/repository';
import { palettes, type Palette } from './tokens';

type AppTheme = {
  colors: Palette;
  dark: boolean;
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => Promise<void>;
};

const ThemeContext = createContext<AppTheme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const systemTheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isSaving = useRef(false);
  const dark = (preference === null || preference === 'system' ? systemTheme : preference) === 'dark';
  const colors = dark ? palettes.dark : palettes.light;

  useEffect(() => {
    let active = true;
    readTheme(db).then(
      (value) => { if (active) setPreference(value); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [db, attempt]);

  async function updatePreference(value: ThemePreference) {
    if (isSaving.current) return;
    isSaving.current = true;
    try {
      await saveTheme(db, value);
      setPreference(value);
    } finally {
      isSaving.current = false;
    }
  }

  if (preference === null) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        {failed ? (
          <Pressable accessibilityRole="button" onPress={() => { setFailed(false); setAttempt(attempt + 1); }}>
            <Text style={{ color: colors.danger, padding: 16 }}>Couldn’t read settings. Tap to retry.</Text>
          </Pressable>
        ) : <ActivityIndicator accessibilityLabel="Loading settings" color={colors.accent} />}
      </View>
    );
  }

  return (
    <ThemeContext.Provider value={{ colors, dark, preference, setPreference: updatePreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('FitPilot theme is unavailable.');
  return value;
}
